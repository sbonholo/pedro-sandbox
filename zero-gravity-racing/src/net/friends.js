// Racing friends with a code. Uses the Artifact's live `room`: one player makes a race and gets a 5-letter
// code, friends type it in, and everyone who typed it shares a named room ("zg-<code>"), up to 10 players.
//
// Everything travels in each player's PRESENCE (the room's "this is me right now" object), never in events,
// so it works for everyone the platform lets into the room:
//   all players:  { look: [design, paint, engine], ph: 'lobby' | 'race' | 'done', r: race number,
//                   x: distance raced (m), d: across the road (m), a: nose angle, sl: slide, st: steer,
//                   sp: speed (m/s), f: flags (1 boost, 2 drift, 4 pad, 8 hit), dd: barrel roll -1/0/1,
//                   lap, fin: finish time (s) or null,
//                   pn: number of the newest pause this player knows of, pr: the pause this player agreed to end,
//                   pf: the pause this player ended without waiting for everyone }
//   the host also: { h: 1, cfg: { track, laps, name }, go: { n, track, laps, order: [peer, ...], d: built track or null } }
// A new `go.n` from the host starts a race for every player listed in `order` (the grid, front to back).
// Nothing here is trusted: every field is checked before the game uses it.

import { DESIGNS } from '../ships/ship.js';

export const MAX_PLAYERS = 10;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1, which are easy to mix up
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[IO01]/g, '').slice(0, 5);
const num = (v, lo, hi, dflt = 0) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);

export class Friends {
  constructor() {
    this.ns = null; this.user = null; this.room = null;
    this.code = null; this.host = false; this.peers = [];
    this.available = false; this.ready = false;
    this.onChange = null; this.onError = null;
    this.raceN = 0; this.mine = {};
  }

  async init() {
    const c = window.claude;
    if (c && typeof c.use === 'function') {
      try { [this.ns, this.user] = await Promise.all([c.use('room'), c.use('user')]); } catch (e) { this.ns = null; }
    }
    this.available = !!this.ns; this.ready = true;
    this.changed();
  }
  changed() { if (this.onChange) this.onChange(); }

  // ----- joining and leaving -----
  newCode() { let s = ''; for (let i = 0; i < 5; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)]; return s; }

  async create(base) {
    await this.enter(this.newCode(), true, base);
  }

  // Joins a friend's race. Resolves when it is clear whether there is a race with this code and room in it.
  async join(code, base) {
    code = cleanCode(code);
    if (code.length !== 5) throw new Error('short');
    await this.enter(code, false, base);
    // Others answer over a second or two: wait for the host to show up.
    const t0 = Date.now();
    while (Date.now() - t0 < 5000 && !this.hostPeer()) await new Promise((r) => setTimeout(r, 200));
    if (!this.hostPeer()) { await this.leave(); throw new Error('nohost'); }
    if (this.others().length >= MAX_PLAYERS) { await this.leave(); throw new Error('full'); }
  }

  async enter(code, host, base) {
    if (!this.ns) throw new Error('unavailable');
    if (this.room) await this.leave();
    let room;
    try { room = await this.ns.join('zg-' + code.toLowerCase()); } catch (e) { throw new Error(e && e.code === 'not_permitted' ? 'denied' : 'unreachable'); }
    this.room = room; this.code = code; this.host = host; this.peers = room.peers();
    this.mine = {};
    this.unsub = room.onPeers((ch) => { this.peers = ch.peers; this.changed(); }, () => { this.lost(); });
    this.send({ ...base, ph: 'lobby', h: host ? 1 : null, go: null, fin: null });
    this.changed();
  }

  lost() {
    this.room = null; this.code = null; this.host = false; this.peers = [];
    if (this.onError) this.onError('lost');
    this.changed();
  }

  async leave() {
    const room = this.room;
    this.room = null; this.code = null; this.host = false; this.peers = []; this.mine = {};
    if (this.unsub) { this.unsub(); this.unsub = null; }
    if (room) { try { await room.leave(); } catch (e) { /* already gone */ } }
    this.changed();
  }

  // Sets fields in this player's presence. Only fields that changed are sent.
  send(patch) {
    if (!this.room) return;
    const out = {};
    let any = false;
    for (const k in patch) if (JSON.stringify(this.mine[k]) !== JSON.stringify(patch[k])) { out[k] = patch[k]; this.mine[k] = patch[k]; any = true; }
    if (any) {
      const room = this.room;
      room.presence(out).catch(() => { // dropped: forget it was sent, and send what is still missing a moment later
        for (const k in out) if (this.mine[k] === out[k]) delete this.mine[k];
        setTimeout(() => {
          if (this.room !== room) return;
          const again = {};
          for (const k in out) if (!(k in this.mine)) again[k] = out[k];
          this.send(again);
        }, 600);
      });
    }
  }

  // ----- who is here -----
  me() { return this.peers.find((p) => p.sameTab) || null; }
  others() { return this.peers.filter((p) => !p.sameTab && p.kind === 'viewer'); }
  // The host is the player who made the race. If two claim it, the same one wins on every screen.
  hostPeer() {
    if (this.host) return this.me();
    const hs = this.others().filter((p) => p.presence && p.presence.h === 1).sort((a, b) => (a.peer < b.peer ? -1 : 1));
    return hs[0] || null;
  }
  config() {
    const h = this.hostPeer(), c = h && h.presence && h.presence.cfg;
    return c && typeof c === 'object' ? { track: String(c.track || '').slice(0, 24), laps: num(c.laps, 1, 10, 3), name: typeof c.name === 'string' ? c.name.slice(0, 20) : '' } : null;
  }
  // The host's current race order, if any: { n, track, laps, order }.
  goOrder() {
    const h = this.hostPeer(), g = h && h.presence && h.presence.go;
    if (!g || typeof g !== 'object' || !Array.isArray(g.order)) return null;
    return { n: num(g.n, 0, 1e9), track: String(g.track || '').slice(0, 24), laps: num(g.laps, 1, 10, 3), order: g.order.filter((x) => typeof x === 'string').slice(0, MAX_PLAYERS), d: g.d && typeof g.d === 'object' ? g.d : null };
  }

  // Host: start a race for the players here now (first 10, host first).
  // d: the packed design of a track the host built (friends do not have it), or null.
  start(track, laps, d) {
    if (!this.host || !this.room) return null;
    const me = this.me();
    if (!me) return null;
    const order = [me.peer, ...this.others().map((p) => p.peer)].slice(0, MAX_PLAYERS);
    const go = { n: Date.now() % 1e9, track, laps, order, d: d || null };
    this.send({ go });
    return go;
  }

  // A remote player's race state, checked and clamped.
  state(p) {
    const s = p.presence || {};
    const look = Array.isArray(s.look) ? s.look : [];
    return {
      look: { design: num(look[0], 0, DESIGNS.length - 1) | 0, paint: num(look[1], 0, 7) | 0, engine: num(look[2], 0, 4) | 0 },
      ph: s.ph === 'race' || s.ph === 'done' ? s.ph : 'lobby', r: num(s.r, 0, 1e9),
      x: num(s.x, -500, 2e6), d: num(s.d, -30, 30), a: num(s.a, -1.6, 1.6), sl: num(s.sl, -1, 1), st: num(s.st, -1, 1),
      sp: num(s.sp, 0, 400), f: num(s.f, 0, 15) | 0, dd: num(s.dd, -1, 1) | 0, lap: num(s.lap, 0, 20) | 0,
      h: num(s.y, -80, 60), au: num(s.au, 0, 1), tk: num(s.tk, -1, 1) | 0,
      pn: num(s.pn, 0, 1e6) | 0, pr: num(s.pr, 0, 1e6) | 0, pf: num(s.pf, 0, 1e6) | 0,
      // th: this player's newest thrown asteroid [number, distance, across, speed, target player]. hb: who hit them last [number, player].
      th: Array.isArray(s.th) ? { n: num(s.th[0], 0, 1e6) | 0, x: num(s.th[1], -500, 2e6), d: num(s.th[2], -30, 30), v: num(s.th[3], 0, 500), to: String(s.th[4] || '') } : null,
      hb: Array.isArray(s.hb) ? { n: num(s.hb[0], 0, 1e6) | 0, by: String(s.hb[1] || '') } : null,
      fin: typeof s.fin === 'number' && isFinite(s.fin) && s.fin > 0 ? s.fin : null,
    };
  }

  // Display names for players, looked up each time (never stored).
  async names(peers) {
    const ids = peers.map((p) => p.by).filter(Boolean);
    let ps = {};
    if (this.user && ids.length) { try { ps = await this.user.profiles(ids); } catch (e) { ps = {}; } }
    const out = {};
    peers.forEach((p, i) => { out[p.peer] = p.sameTab ? 'You' : (p.by && ps[p.by] && ps[p.by].name) || 'Player ' + (i + 1); });
    return out;
  }
}
