// Race circuits made the way real ones are drawn: straights joined by round corners.
// circuit() takes corner points [x, z, radius] and returns everything a track definition needs: the control
// points in 3D and the special sections (drops, jumps, corkscrews), each put on a straight long enough for it.
// Pure maths, and the same input always gives the same track.
import { rng, clamp } from '../core/util.js';

const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };

// Corner points to a list of pieces (lines and arcs) going once round.
function pieces(poly) {
  const n = poly.length, dir = [], len = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    len.push(l); dir.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
  }
  const turn = [], tan = [], R = poly.map((p) => p[2]);
  for (let i = 0; i < n; i++) {
    const d1 = dir[(i + n - 1) % n], d2 = dir[i];
    turn.push(Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]));
    tan.push(Math.tan(Math.abs(turn[i]) / 2));
  }
  // Two corners on one straight may not eat more than most of it.
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, use = R[i] * tan[i] + R[j] * tan[j], max = len[i] * 0.94;
    if (use > max) { const f = max / use; R[i] *= f; R[j] *= f; }
  }
  const out = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, t0 = R[i] * tan[i], t1 = R[j] * tan[j], l = len[i] - t0 - t1;
    out.push({ line: true, edge: i, s0: s, s1: s + l, x: poly[i][0] + dir[i][0] * t0, z: poly[i][1] + dir[i][1] * t0, d: dir[i] });
    s += l;
    const al = R[j] * Math.abs(turn[j]);
    out.push({ line: false, corner: j, s0: s, s1: s + al, x: poly[j][0] - dir[i][0] * t1, z: poly[j][1] - dir[i][1] * t1, d: dir[i], R: R[j], sg: Math.sign(turn[j]) });
    s += al;
  }
  return { list: out, L: s, minR: Math.min(...R) };
}
function pointAt(P, s) {
  s = ((s % P.L) + P.L) % P.L;
  const p = P.list.find((q) => s < q.s1) || P.list[P.list.length - 1], t = s - p.s0;
  if (p.line) return [p.x + p.d[0] * t, p.z + p.d[1] * t];
  const a = t / p.R, nx = -p.d[1] * p.sg, nz = p.d[0] * p.sg; // towards the centre of the corner
  const f = Math.sin(a) * p.R, c = (1 - Math.cos(a)) * p.R;
  return [p.x + p.d[0] * f + nx * c, p.z + p.d[1] * f + nz * c];
}

// o: { poly, scale, mirror, reverse, tight, seed, drops, drop (metres), jumps, gap (metres), snakes, twists, narrows, hills }
export function circuit(o) {
  const rnd = rng(o.seed || 1), sc = o.scale || 1;
  let poly = o.poly.map(([x, z, r]) => [x * sc * (o.mirror ? -1 : 1), z * sc, Math.max(72, r * sc * (o.tight || 1))]);
  if (o.reverse) poly.reverse();
  let P = pieces(poly);
  const lines = () => P.list.filter((q) => q.line).sort((a, b) => (b.s1 - b.s0) - (a.s1 - a.s0));
  // The longest straight holds the start. The next longest ones get the drops, and the corner after a drop becomes a giant one.
  const home = lines()[0].edge;
  const dropEdges = lines().slice(1, 1 + (o.drops || 0)).map((q) => q.edge);
  for (const e of dropEdges) { const c = (e + 1) % poly.length; poly[c] = [poly[c][0], poly[c][1], Math.max(poly[c][2] * 1.7, 170)]; }
  P = pieces(poly);
  const homeLine = P.list.find((q) => q.line && q.edge === home), start = homeLine.s0 + Math.min(150, (homeLine.s1 - homeLine.s0) * 0.3);
  const rel = (s) => (((s - start) % P.L) + P.L) % P.L; // metres after the start line

  // Free straight road, in metres after the start line.
  let free = [];
  for (const q of P.list) if (q.line) {
    if (q.edge === home) { free.push({ a: 230, b: rel(q.s1) }); continue; }
    free.push({ a: rel(q.s0), b: rel(q.s0) + q.s1 - q.s0, edge: q.edge });
  }
  const take = (need, near) => { // cut a stretch of `need` metres out of a free straight
    const fit = free.filter((f) => f.b - f.a >= need);
    if (!fit.length) return null;
    fit.sort((a, b) => (b.b - b.a) - (a.b - a.a));
    const f = near || fit[Math.floor(rnd() * Math.min(3, fit.length))];
    const a = f.a + (f.b - f.a - need) * rnd() * 0.6, got = { a, b: a + need };
    free = free.filter((g) => g !== f); free.push({ a: f.a, b: a - 20 }, { a: a + need + 20, b: f.b });
    return got;
  };

  const drops = [];
  for (const e of dropEdges) {
    const f = free.find((g) => g.edge === e);
    if (!f) continue;
    const b = f.b + 25, w = Math.min(f.b - f.a + 25, (o.drop || 200) * 1.6), H = w / 1.6;
    if (H < 60) continue;
    drops.push({ a: b - w, b, H });
    free = free.filter((g) => g !== f); if (b - w - f.a > 80) free.push({ a: f.a, b: b - w - 40 });
  }
  const jumps = [], twists = [], loops = [];
  // Loop-the-loops need 122 metres of straight road on each side (see addLoops in data.js).
  for (let i = 0; i < (o.loops || 0); i++) { const t = take(300); if (t) loops.push({ s: t.a + 123, side: rnd() < 0.5 ? 1 : -1, r: 44 + rnd() * 14 }); }
  for (let i = 0; i < (o.jumps || 0); i++) {
    const len = Math.max(60, (o.gap || 90) * (0.85 + rnd() * 0.3)), keep = free;
    // A boosted ship flies about 500 metres, so two jumps closer than that would drop it into the second hole.
    for (let go = 0; go < 14; go++) {
      const t = take(105 + len + 90) || take(100 + len + 20);
      if (!t) break;
      const at = t.a + 100;
      if (jumps.every((j) => { const g = Math.abs(j.s - at); return Math.min(g, P.L - g) > 560; }) && loops.every((l) => { const g = (l.s - at + P.L) % P.L; return g > 430; })) { jumps.push({ s: at, len, up: 17 + len * 0.072, g: 25 }); break; }
      free = keep;
    }
  }
  // Snakes: a straight that swings left, right, left. bend = the tightest radius in it.
  const snakes = [], thin = [];
  for (let i = 0; i < (o.snakes || 0); i++) {
    const swings = rnd() < 0.5 ? 1 : 1.5, wave = 250, t = take(wave * swings + 40) || take(wave + 20);
    if (t) { const w = t.b - t.a, c = w > 330 ? 1.5 : 1, lam = w / c; snakes.push({ a: t.a, w, c, amp: (rnd() < 0.5 ? -1 : 1) * (lam / 6.283) ** 2 / (o.bend || 110) }); }
  }
  for (let i = 0; i < (o.twists || 0); i++) { const t = take(270) || take(230); if (t) twists.push({ a: t.a, b: t.b, turns: rnd() < 0.5 ? 1 : -1 }); }

  for (let i = 0; i < (o.narrows || 0); i++) { const t = take(210) || take(150); if (t) thin.push(t); }
  // The plan of the road, s metres after the start line.
  const plan = (s) => {
    const q = pointAt(P, s + start);
    for (const w of snakes) if (s > w.a && s < w.a + w.w) {
      const u = (s - w.a) / w.w, e = pointAt(P, s + start + 1), dx = e[0] - q[0], dz = e[1] - q[1], l = Math.hypot(dx, dz) || 1;
      const off = w.amp * Math.sin(6.2832 * w.c * u) * smoother(Math.min(u, 1 - u) * 5);
      return [q[0] - (dz / l) * off, q[1] + (dx / l) * off];
    }
    return q;
  };

  // Height: gentle hills, and for every drop a slow climb all the way round to its top.
  const hill = o.hills == null ? 14 : o.hills, p1 = rnd() * 6.28, p2 = rnd() * 6.28;
  const height = (s) => {
    const a = (s / P.L) * Math.PI * 2;
    let y = hill * (Math.sin(2 * a + p1) + 0.6 * Math.sin(3 * a + p2));
    for (const d of drops) {
      const w = d.b - d.a, t = (((s - d.a) % P.L) + P.L) % P.L;
      y += t < w ? d.H * (0.5 - smoother(t / w)) : d.H * (-0.5 + (t - w) / (P.L - w));
    }
    return y;
  };
  const y0 = height(0);
  // Distances along the finished 3D road, to turn metres on the plan into fractions of a lap.
  const M = Math.round(P.L / 5), cum = [0];
  let last = null;
  for (let i = 0; i <= M; i++) {
    const s = (i / M) * P.L, q = plan(s), y = height(s);
    if (last) cum.push(cum[i - 1] + Math.hypot(q[0] - last[0], q[1] - last[1], y - last[2]));
    last = [q[0], q[1], y];
  }
  const frac = (s) => { const u = clamp(s / P.L, 0, 1) * M, i = Math.min(M - 1, Math.floor(u)); return (cum[i] + (cum[i + 1] - cum[i]) * (u - i)) / cum[M]; };

  const count = Math.round(P.L / 26), ctrl = [];
  const org = pointAt(P, start);
  for (let i = 0; i < count; i++) { const s = (i / count) * P.L, q = plan(s); ctrl.push([q[0] - org[0], height(s) - y0, q[1] - org[1]]); }
  const addPads = [];
  for (const j of jumps) addPads.push({ f: frac(j.s - 92), d: -6 }, { f: frac(j.s - 92), d: 6 });
  for (const d of drops) addPads.push({ f: frac(d.a + (d.b - d.a) * 0.2), d: 0 }, { f: frac(d.a + (d.b - d.a) * 0.5), d: 0 });
  return {
    ctrl, minR: P.minR,
    feat: {
      twists: twists.map((t) => ({ a: frac(t.a), b: frac(t.b), turns: t.turns })),
      jumps: jumps.map((j) => ({ f: frac(j.s), len: j.len, up: j.up, g: j.g })),
      drops: drops.map((d) => ({ a: frac(d.a), b: frac(d.b) })),
      loops: loops.map((l) => ({ f: frac(l.s), side: l.side, r: l.r })),
      narrow: thin.map((t) => ({ a: frac(t.a + 30), b: frac(t.b - 30), hw: o.thin || 10 })),
      addPads,
    },
    info: { drops: drops.map((d) => Math.round(d.H)), jumps: jumps.length, loops: loops.length, twists: twists.length, snakes: snakes.length, narrows: thin.length },
  };
}

// Our own circuits, as corner points [x, z, corner radius] in metres.
export const SHAPES = [
  // Long straight, tight right, esses, back section.
  [[-700, 0, 140], [800, 0, 120], [1000, 420, 90], [560, 520, 110], [420, 900, 130], [-150, 760, 110], [-380, 1100, 120], [-900, 900, 160], [-1000, 350, 200]],
  // Hairpins stacked on top of each other.
  [[-900, 0, 90], [900, 0, 92], [900, 270, 92], [-300, 330, 100], [-300, 660, 100], [850, 660, 110], [700, 1080, 160], [-900, 1030, 200]],
  // Three huge straights.
  [[-1000, 0, 220], [1000, 0, 180], [900, 500, 160], [250, 700, 200], [100, 1250, 180], [-450, 1150, 160], [-650, 600, 180]],
  // Twisty star.
  [[-800, 0, 120], [700, 0, 120], [1150, 350, 110], [750, 700, 100], [1050, 1150, 120], [350, 1250, 110], [150, 800, 110], [-350, 900, 110], [-500, 1350, 110], [-1050, 1150, 130], [-750, 550, 140]],
  // Speedway with a chicane.
  [[-1100, 850, 260], [-1100, 0, 260], [-150, 0, 130], [50, 170, 130], [420, 170, 130], [620, 0, 130], [1250, 0, 260], [1250, 850, 260]],
  // Towers: up one side, down the next.
  [[-750, 0, 120], [650, 0, 130], [650, 950, 110], [250, 950, 110], [250, 370, 110], [-170, 370, 110], [-170, 1050, 110], [-750, 1050, 130]],
  // Arrowhead.
  [[-900, 0, 150], [850, -100, 110], [500, 450, 95], [1100, 800, 140], [700, 1250, 150], [-100, 900, 150], [-600, 1200, 130], [-1050, 650, 170]],
];
