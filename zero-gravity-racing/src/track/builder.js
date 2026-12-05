// Turns a drawing into a track that is safe to race. No graphics here, so it runs in Node for testing.
//
// A design is { name, loop, opts }:
//   loop: 24 points [u, v] (0..1, top-down, as drawn) going once round the track
//   opts: { size: 'short'|'medium'|'long', hills: 'flat'|'rolling'|'big', cork: true|false,
//           obstacles: 'none'|'some'|'lots', sky: one of the built-in track ids }
// makeTrackDef() always gives the same track for the same design, on every device, so friends racing a
// custom track get the identical road, and the leaderboard can keep its times under one id.
import { buildTrackData } from './data.js';
import { TRACKS } from './tracks.js';

export const K = 24; // control points in a custom track
export const OPTS = {
  size: ['short', 'medium', 'long'], hills: ['flat', 'rolling', 'big'], cork: [true, false],
  obstacles: ['none', 'some', 'lots'], sky: TRACKS.map((t) => t.id),
};
export const DEFAULT_OPTS = { size: 'medium', hills: 'rolling', cork: true, obstacles: 'some', sky: 'highway' };
const LENGTH = { short: 3600, medium: 5200, long: 7600 };
const HILLS = { flat: 0, rolling: 45, big: 105 };
const OBST = { none: [0, 0, 0], some: [6, 2, 2], lots: [11, 4, 4] };
const MIN_RADIUS = 125; // metres: the tightest turn the AI and a beginner can take at speed

const TAU = Math.PI * 2;
const r3 = (x) => Math.round(x * 1000) / 1000;

// Closed path through pts, resampled to `count` evenly spaced points.
function resample(pts, count) {
  const n = pts.length, cum = [0];
  for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = cum[n], out = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const t = (k / count) * total;
    while (cum[j + 1] < t) j++;
    const a = pts[j], b = pts[(j + 1) % n], f = (t - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return { out, total };
}

// A finger drawing ([u, v] points) to a smooth loop of K points. Returns { loop } or { error }.
export function strokeToLoop(stroke) {
  const pts = [];
  for (const p of stroke) {
    if (!Array.isArray(p) || !isFinite(p[0]) || !isFinite(p[1])) continue;
    const q = [Math.min(1, Math.max(0, p[0])), Math.min(1, Math.max(0, p[1]))];
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.004) pts.push(q);
  }
  if (pts.length < 8) return { error: 'Draw a longer line: go all the way round and back to the start.' };
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (const [u, v] of pts) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
  if (Math.max(x1 - x0, y1 - y0) < 0.3) return { error: 'Draw a bigger loop: use most of the box.' };
  if (Math.min(x1 - x0, y1 - y0) < 0.08) return { error: 'That is a straight line. Draw a loop that goes round and comes back.' };
  let { out } = resample(pts, 96);
  // Smooth out wobbles from the finger, then keep K points.
  for (let pass = 0; pass < 6; pass++) {
    out = out.map((p, i) => {
      const a = out[(i + 95) % 96], b = out[(i + 1) % 96];
      return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25];
    });
  }
  const loop = resample(out, K).out.map(([u, v]) => [r3(u), r3(v)]);
  return { loop };
}

// Ready-made shapes to start from.
export function presetLoop(kind, seed = 1) {
  const pts = [];
  for (let k = 0; k < K; k++) {
    const a = (k / K) * TAU;
    let u, v;
    if (kind === 'oval') { u = 0.5 + 0.4 * Math.cos(a); v = 0.5 + 0.24 * Math.sin(a); }
    else if (kind === 'eight') { u = 0.5 + 0.4 * Math.sin(a); v = 0.5 + 0.34 * Math.sin(a) * Math.cos(a); }
    else if (kind === 'bean') { const r = 0.32 + 0.09 * Math.cos(2 * a) - 0.05 * Math.sin(a); u = 0.5 + r * Math.cos(a) * 1.15; v = 0.5 + r * Math.sin(a) * 0.95; }
    else {
      // Random: a wobbly loop, different for every seed.
      let s = seed * 9301 + 49297;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      const w = [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()];
      const r = 0.3 + 0.07 * Math.sin(2 * a + w[0] * 6) + 0.06 * Math.sin(3 * a + w[1] * 6) + 0.035 * Math.sin(5 * a + w[2] * 6);
      u = 0.5 + r * Math.cos(a) * (1.05 + w[3] * 0.25); v = 0.5 + r * Math.sin(a) * (0.85 + w[4] * 0.2);
    }
    pts.push([r3(Math.min(0.97, Math.max(0.03, u))), r3(Math.min(0.97, Math.max(0.03, v)))]);
  }
  return pts;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function cleanOpts(o) {
  const out = {};
  for (const k in OPTS) out[k] = OPTS[k].includes(o && o[k]) ? o[k] : DEFAULT_OPTS[k];
  return out;
}
export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} '\-!.]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'My Track';

// The track definition for a design. Returns { def, info } or { error }.
export function makeTrackDef(design) {
  const loop = Array.isArray(design.loop) ? design.loop.slice(0, K) : [];
  if (loop.length !== K || loop.some((p) => !Array.isArray(p) || !isFinite(p[0]) || !isFinite(p[1]))) return { error: 'This track is damaged. Draw it again.' };
  const opts = cleanOpts(design.opts), name = cleanName(design.name);
  const id = 'c' + hash(JSON.stringify([loop, opts]));
  const seed = parseInt(hash(id), 36) % 100000;

  // Start where the road is straightest, so the grid and the start line are on a straight.
  let best = 0, bestTurn = 1e9;
  for (let k = 0; k < K; k++) {
    let turn = 0;
    for (let j = -2; j <= 1; j++) {
      const a = loop[(k + j + K) % K], b = loop[(k + j + 1 + K) % K], c = loop[(k + j + 2 + K) % K];
      const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      turn += Math.abs(((t2 - t1 + 3 * Math.PI) % TAU) - Math.PI);
    }
    if (turn < bestTurn) { bestTurn = turn; best = k; }
  }
  const pts = loop.map((_, i) => loop[(i + best) % K].slice());
  let per = 0;
  for (let i = 0; i < K; i++) per += Math.hypot(pts[(i + 1) % K][0] - pts[i][0], pts[(i + 1) % K][1] - pts[i][1]);
  let scale = LENGTH[opts.size] / per;
  const phase = (seed % 628) / 100;
  let amp = HILLS[opts.hills];
  const lift = new Array(K).fill(0); // extra height for bridges where the road crosses itself
  const [nr, nm, nb] = OBST[opts.obstacles];
  const sky = TRACKS.find((t) => t.id === opts.sky) || TRACKS[0];

  let def = null, td = null, bridges = 0, problem = null;
  let rounds = 0;
  for (let attempt = 0; attempt < 40; attempt++) {
    const ctrl = pts.map(([u, v], k) => {
      const a = (k / K) * TAU;
      const y = amp * (0.6 * Math.sin(2 * a + phase) + 0.4 * Math.sin(3 * a + 2 * phase)) - amp * 0.6 * Math.sin(phase) - amp * 0.4 * Math.sin(2 * phase);
      return [Math.round((u - 0.5) * scale), Math.round(y + lift[k]), Math.round((v - 0.5) * scale)];
    });
    def = { id, name, custom: true, auto: true, seed, rocks: nr, movers: nm, barriers: nb, blurb: 'A track you built.', ctrl, feat: {}, theme: sky.theme, design: { name, loop, opts } };
    td = buildTrackData(def);
    problem = null;

    // 1. Turns too tight: make the whole track bigger (that widens every turn).
    // 1. Turns too tight: round off that corner of the drawing (a little each time). If that is not
    //    enough, make the whole track a bit bigger, which widens every turn.
    let minR = 1e9, minI = 0;
    for (let i = 0; i < td.n; i++) { const r = 1 / Math.max(Math.abs(td.kappa[i]), 1e-6); if (r < minR) { minR = r; minI = i; } }
    if (minR < MIN_RADIUS) {
      if (rounds < 24) {
        const k = Math.round((minI / td.n) * K) % K;
        for (const [j, w] of [[k, 0.55], [(k + 1) % K, 0.3], [(k + K - 1) % K, 0.3]]) {
          const a = pts[(j + K - 1) % K], b = pts[(j + 1) % K];
          pts[j] = [pts[j][0] * (1 - w) + (a[0] + b[0]) * 0.5 * w, pts[j][1] * (1 - w) + (a[1] + b[1]) * 0.5 * w];
        }
        rounds++;
        per = 0;
        for (let i = 0; i < K; i++) per += Math.hypot(pts[(i + 1) % K][0] - pts[i][0], pts[(i + 1) % K][1] - pts[i][1]);
        scale = Math.max(scale, LENGTH[opts.size] / per);
        continue;
      }
      if (scale * per > LENGTH[opts.size] * 1.6) { problem = 'tight'; break; }
      scale *= Math.min(1.25, (MIN_RADIUS + 8) / minR);
      continue;
    }

    // 2. Too steep: flatten the hills a little.
    let maxSlope = 0;
    for (let i = 0; i < td.n; i++) maxSlope = Math.max(maxSlope, Math.abs(td.slope[i]));
    if (maxSlope > 0.3) { amp *= 0.75; for (let k = 0; k < K; k++) lift[k] *= 0.9; continue; }

    // 3. The road crosses itself: lift the later part into a bridge over the earlier one.
    let fixed = false;
    for (let i = 0; i < td.n && !fixed; i += 3) {
      for (let j = i + 50; j < td.n; j += 3) {
        if (td.n - j + i < 50) continue;
        const a = td.pos[i], b = td.pos[j];
        if (Math.hypot(a.x - b.x, a.z - b.z) < 48 && Math.abs(a.y - b.y) < 60) {
          const k = Math.round((j / td.n) * K) % K;
          const up = b.y >= a.y ? 1 : -1;
          lift[k] += up * 75; lift[(k + 1) % K] += up * 38; lift[(k + K - 1) % K] += up * 38;
          bridges++; fixed = true; break;
        }
      }
    }
    if (fixed) continue;
    break;
  }
  if (problem === 'tight') return { error: 'The turns are too tight. Draw smoother curves.' };
  // Anything still crossing after all the tries cannot be raced safely.
  for (let i = 0; i < td.n; i += 3) for (let j = i + 50; j < td.n; j += 3) {
    if (td.n - j + i < 50) continue;
    const a = td.pos[i], b = td.pos[j];
    if (Math.hypot(a.x - b.x, a.z - b.z) < 40 && Math.abs(a.y - b.y) < 40) return { error: 'The road crosses itself too many times. Try a simpler shape.' };
  }

  // Corkscrew: on the straightest 270 metres, away from the start.
  if (opts.cork) {
    const span = Math.round(270 / td.ds);
    let bestI = -1, bestK = 1e9;
    for (let i = Math.round(td.n * 0.08); i < td.n * 0.9 - span; i += 4) {
      let k = 0;
      for (let j = i; j < i + span; j += 3) k = Math.max(k, Math.abs(td.kappa[j]));
      if (k < bestK) { bestK = k; bestI = i; }
    }
    if (bestI >= 0) def.feat.twists = [{ a: bestI / td.n, b: (bestI + span) / td.n, turns: seed % 2 ? 1 : -1 }];
  }
  // The Planetary Ring sky puts its planet under the track it belongs to: move it under this one.
  if (sky.theme.planets.some((p) => p.near)) {
    let cx = 0, cz = 0, minY = 1e9;
    for (const c of def.ctrl) { cx += c[0] / K; cz += c[2] / K; minY = Math.min(minY, c[1]); }
    def.theme = { ...sky.theme, planets: sky.theme.planets.map((p) => (p.near ? { ...p, at: [cx, minY - 1550, cz] } : p)) };
  }
  td = buildTrackData(def);
  return { def, td, info: { km: td.L / 1000, bridges: Math.min(bridges, 9), cork: !!(def.feat.twists && def.feat.twists.length) } };
}

// Short form of a design, small enough to send to friends in a race start (numbers only, checked on arrival).
export function packDesign(d) {
  return { n: cleanName(d.name), l: d.loop.flat().map((x) => Math.round(x * 1000)), o: Object.keys(OPTS).map((k) => OPTS[k].indexOf(d.opts[k])) };
}
export function unpackDesign(p) {
  if (!p || !Array.isArray(p.l) || p.l.length !== K * 2 || !Array.isArray(p.o)) return null;
  const loop = [];
  for (let i = 0; i < K; i++) {
    const u = p.l[i * 2], v = p.l[i * 2 + 1];
    if (typeof u !== 'number' || typeof v !== 'number' || !isFinite(u) || !isFinite(v)) return null;
    loop.push([Math.min(1, Math.max(0, u / 1000)), Math.min(1, Math.max(0, v / 1000))]);
  }
  const opts = {};
  Object.keys(OPTS).forEach((k, i) => { opts[k] = OPTS[k][p.o[i] | 0] ?? DEFAULT_OPTS[k]; });
  return { name: cleanName(p.n), loop, opts };
}
