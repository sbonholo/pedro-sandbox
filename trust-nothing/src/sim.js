// Pure game rules for Trust Nothing (no drawing here, so levels can be tested on their own).
export const W = 480, H = 270, PW = 14, PH = 18, DT = 1 / 120, SPEED = 125, JUMP = 335, GRAV = 950;
const EASE = { lin: (k) => k, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), io: (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)) };
const hit = (ax, ay, aw, ah, b) => ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
export function initLevel(L) {
  const st = { t: 0, g: 1, rev: 0, dead: 0, won: 0, why: '', flags: {}, say: '', sayT: -9, ev: [], q: [], order: [], o: {}, trig: (L.trigs || []).map(() => 0),
    p: { x: L.spawn[0], y: L.spawn[1], vx: 0, vy: 0, on: 0, coy: 0, buf: 0, jh: 0, face: 1, stand: '' },
    door: { x: L.door[0], y: L.door[1], w: 18, h: 26, off: 0, tw: null, mx: 0, my: 0 } };
  let n = 0; const add = (s, k) => { const id = s.id || '_' + n++; st.o[id] = { id, k, x: s.x, y: s.y, w: s.w, h: s.h, off: s.off ? 1 : 0, fake: s.fake ? 1 : 0, hid: s.hid ? 1 : 0, dir: s.dir || 'up', tw: null, mx: 0, my: 0 }; st.order.push(id); };
  for (const s of L.solids) add(s, 'solid'); for (const s of L.spikes || []) add(s, 'spike');
  return st;
}
function run(st, a) {
  const o = a[1] === 'door' ? st.door : st.o[a[1]];
  switch (a[0]) {
    case 'move': o.tw = { x0: o.x, y0: o.y, dx: a[2], dy: a[3], t0: st.t, dur: Math.max(a[4], DT), e: a[5] || 'io' }; st.ev.push('move'); break;
    case 'tp': o.x = a[2]; o.y = a[3]; st.ev.push('tp'); break;
    case 'show': o.off = 0; st.ev.push('show:' + a[1]); break;
    case 'hide': o.off = 1; break;
    case 'flip': st.g *= -1; st.p.on = 0; st.ev.push('flip'); break;
    case 'rev': st.rev ^= 1; st.ev.push('rev'); break;
    case 'flag': st.flags[a[1]] = 1; break;
    case 'say': st.say = a[1]; st.sayT = st.t; break;
    case 'shake': st.ev.push('shake'); break;
  }
}
function tw(o, t) { if (!o.tw) { o.mx = o.my = 0; return; } const k = Math.min(1, (t - o.tw.t0) / o.tw.dur), e = EASE[o.tw.e](k), nx = o.tw.x0 + o.tw.dx * e, ny = o.tw.y0 + o.tw.dy * e; o.mx = nx - o.x; o.my = ny - o.y; o.x = nx; o.y = ny; if (k >= 1) o.tw = null; }
export function step(st, L, inp) {
  if (st.dead || st.won) return; st.t += DT; st.ev.length = 0;
  for (let i = st.q.length - 1; i >= 0; i--) if (st.t >= st.q[i].at) { const a = st.q[i].a; st.q.splice(i, 1); run(st, a); }
  const p = st.p, g = st.g; tw(st.door, st.t);
  for (const id of st.order) { const o = st.o[id]; tw(o, st.t); if (o.off || o.k !== 'solid' || o.fake || (!o.mx && !o.my)) continue; if (p.stand === id) { p.x += o.mx; p.y += o.my; } else if (hit(p.x, p.y, PW, PH, o)) { if (o.my * g > 0 && p.on) { st.dead = 1; st.why = 'crush'; return; } p.x += o.mx; p.y += o.my; } }
  const ix = inp.x * (st.rev ? -1 : 1), tv = ix * SPEED, acc = (p.on ? 1700 : 1100) * DT; p.vx += Math.max(-acc, Math.min(acc, tv - p.vx)); if (ix) p.face = ix;
  p.buf = inp.j && !p.jh ? 0.1 : Math.max(0, p.buf - DT); p.jh = inp.j ? 1 : 0; p.coy = p.on ? 0.08 : Math.max(0, p.coy - DT);
  if (p.buf > 0 && p.coy > 0) { p.vy = -JUMP * g; p.buf = 0; p.coy = 0; p.on = 0; st.ev.push('jump'); }
  if (!inp.j && p.vy * g < -130) p.vy = -130 * g;
  p.vy = Math.max(-540, Math.min(540, p.vy + GRAV * g * DT));
  const x0 = p.x; p.x += p.vx * DT;
  for (const id of st.order) { const o = st.o[id]; if (o.off || o.fake || o.k !== 'solid' || !hit(p.x, p.y, PW, PH, o)) continue; if (x0 + PW <= o.x + 0.01) { p.x = o.x - PW; p.vx = 0; } else if (x0 >= o.x + o.w - 0.01) { p.x = o.x + o.w; p.vx = 0; } }
  if (p.x < 0) { p.x = 0; p.vx = 0; } if (p.x > W - PW) { p.x = W - PW; p.vx = 0; }
  const was = p.on, y0 = p.y; p.y += p.vy * DT; p.on = 0; p.stand = '';
  for (const id of st.order) {
    const o = st.o[id]; if (o.off || o.fake || o.k !== 'solid' || !hit(p.x, p.y, PW, PH, o)) continue;
    if (y0 + PH <= o.y + 0.01) { p.y = o.y - PH; if (g > 0) { p.on = 1; p.stand = id; } } else if (y0 >= o.y + o.h - 0.01) { p.y = o.y + o.h; if (g < 0) { p.on = 1; p.stand = id; } } else if (p.y + PH - o.y <= 7) { p.y = o.y - PH; if (g > 0) { p.on = 1; p.stand = id; } } else if (o.y + o.h - p.y <= 7) { p.y = o.y + o.h; if (g < 0) { p.on = 1; p.stand = id; } } else { st.dead = 1; st.why = 'crush'; return; }
    if (p.on && !was && Math.abs(p.vy) > 200) st.ev.push('land'); p.vy = 0;
  }
  if (p.y > H + 30 || p.y < -50) { st.dead = 1; st.why = 'fall'; return; }
  for (const id of st.order) { const o = st.o[id]; if (o.off || o.k !== 'spike') continue; if (p.x < o.x + o.w - 2 && p.x + PW > o.x + 2 && p.y < o.y + o.h - 2 && p.y + PH > o.y + 2) { st.dead = 1; st.why = 'spike'; return; } }
  const d = st.door; if (!d.off && !d.tw && p.x < d.x + d.w - 4 && p.x + PW > d.x + 4 && p.y < d.y + d.h - 3 && p.y + PH > d.y + 3) { st.won = 1; return; }
  const T = L.trigs || []; for (let i = 0; i < T.length; i++) { const z = T[i]; if (st.trig[i] || (z.need && !st.flags[z.need]) || !hit(p.x, p.y, PW, PH, z)) continue; st.trig[i] = 1; st.ev.push('trig'); for (const a of z.acts) { if (a[0] > 0) st.q.push({ at: st.t + a[0], a: a.slice(1) }); else run(st, a.slice(1)); } }
}
