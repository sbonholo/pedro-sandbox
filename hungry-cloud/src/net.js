// Real people: everyone who has the game open shares one live room. Each player's state travels in their
// PRESENCE ("this is me right now"), so it works for everyone the platform lets in.
//   ph 'menu' | 'play', m map, r round id (the time it was made), t seconds played, j when they joined
//   x z vx vz xp, n name number, k look number, dc times swallowed, by who did it, lt how much they lost
//   b  what is already eaten (bits, base64). Everybody adds up everybody's bits, so late joiners see the same map.
//   bo the bots, sent only by the host (the player who joined first)
// Nothing here is trusted: every number is checked before the game uses it.
export const num = (v, lo, hi, d = 0) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
export const int = (v, lo, hi, d = 0) => Math.round(num(v, lo, hi, d));
export class Net {
  constructor() { this.ns = null; this.peers = []; this.me = ''; this.last = {}; this.onChange = null; }
  async init() {
    try { this.ns = await window.claude?.use?.('room') ?? null; } catch { this.ns = null; }
    if (!this.ns) return;
    try { this.ns.onPeers(c => this.take(c.peers), () => { this.ns = null; this.peers = []; this.onChange?.(); }); } catch { this.ns = null; }
  }
  take(all) { const me = all.find(p => p.sameTab); if (me) this.me = me.peer; this.peers = all.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && typeof p.presence.m === 'string'); this.onChange?.(); }
  send(o) { if (!this.ns) return; const d = {}; let n = 0; for (const k in o) { const s = JSON.stringify(o[k]); if (this.last[k] !== s) { this.last[k] = s; d[k] = o[k]; n++; } } if (n) this.ns.presence(d).catch(() => {}); }
  playing(map) { return this.peers.filter(p => p.presence.ph === 'play' && p.presence.m === map); }
}
export const pack = u => btoa(String.fromCharCode(...u));
export function unpack(s, len) { try { if (typeof s !== 'string' || s.length > 2200) return null; const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return u.length === len ? u : null; } catch { return null; } }
