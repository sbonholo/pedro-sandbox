// The leaderboard shared by everyone who opens the game (the Artifact's `db` store).
// Each player has one document, times/<their id>, holding their best Speed Run time for every course:
//   { b: { "run_<arena>": seconds, "daily_<date>": seconds }, at }
// Everyone reads all of them; each player writes only their own (rules declared at publish).
// Outside the Artifact viewer, or when the store is not available, the game keeps working with this device's times only.


export const boardKey = (arena, daily) => (daily ? 'daily_' + daily : 'run_' + arena);

const okTime = (t) => typeof t === 'number' && isFinite(t) && t > 8 && t < 3600;

export class Board {
  constructor() {
    this.db = null; this.user = null; this.me = null;
    this.docs = [];
    this.state = 'off'; // off | loading | slow | live | error
    this.onChange = null;
    this.chain = Promise.resolve();
    this.canWrite = true;
  }

  // Never awaited by the game: the board lights up when (and if) the store answers.
  async start() {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    let db = null, user = null;
    try { [db, user] = await Promise.all([c.use('db'), c.use('user')]); } catch (e) { db = null; }
    this.user = user;
    if (!db) { this.state = 'off'; this.changed(); return; }
    this.db = db;
    try { this.me = user ? await user.id() : null; } catch (e) { this.me = null; }
    try { if (user && (await user.can('data.write')) === false) this.canWrite = false; } catch (e) { /* keep trying writes */ }
    this.state = 'loading'; this.changed();
    const timer = setTimeout(() => { if (this.state === 'loading') { this.state = 'slow'; this.changed(); } }, 10000);
    try {
      this.unsub = db.collection('times').onSnapshot((snap) => {
        if (!snap.metadata.fromCache) clearTimeout(timer);
        this.docs = snap.docs.filter((d) => d.exists).map((d) => {
          const body = d.data() || {}, b = {};
          if (body.b && typeof body.b === 'object') for (const k in body.b) if (okTime(body.b[k])) b[k] = body.b[k];
          return { id: d.id, b };
        });
        this.state = snap.metadata.fromCache ? (this.state === 'slow' ? 'slow' : 'loading') : 'live';
        this.changed();
      }, () => { clearTimeout(timer); this.state = 'error'; this.changed(); });
    } catch (e) { clearTimeout(timer); this.state = 'error'; this.changed(); }
  }

  changed() { if (this.onChange) this.onChange(); }
  get shared() { return this.db && (this.state === 'live' || this.state === 'slow' || this.state === 'loading'); }

  // Best time per player on one board, fastest first.
  top(key, n = 10) {
    return this.docs.filter((d) => okTime(d.b[key])).map((d) => ({ id: d.id, t: d.b[key], me: d.id === this.me }))
      .sort((a, b) => a.t - b.t).slice(0, n);
  }
  rankOf(key) {
    const all = this.top(key, 1000), i = all.findIndex((r) => r.me);
    return i < 0 ? null : { place: i + 1, of: all.length };
  }

  // Saves any of these times that beat this player's own best. One write at a time.
  submit(times) {
    if (!this.db || !this.me || !this.canWrite) return;
    this.chain = this.chain.then(async () => {
      const mine = (this.docs.find((d) => d.id === this.me) || { b: {} }).b, merged = {};
      const cut = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 10);
      for (const k in mine) if (!k.startsWith('daily_') || k.slice(6) >= cut) merged[k] = mine[k]; // forget old daily courses
      let changed = false;
      for (const k in times) {
        const t = Math.round(times[k] * 1000) / 1000;
        if (okTime(t) && !(merged[k] <= t)) { merged[k] = t; changed = true; }
      }
      if (!changed) return;
      try {
        await this.db.doc('times/' + this.me).set({ b: merged, at: new Date().toISOString() });
      } catch (e) {
        if (e && e.code === 'invalid_argument') this.canWrite = false;
      }
    });
  }

  // Display names for a list of player ids. Never stored: looked up every time the board is drawn.
  async names(ids) {
    if (!this.user || !ids.length) return {};
    try { return await this.user.profiles(ids); } catch (e) { return {}; }
  }
}
