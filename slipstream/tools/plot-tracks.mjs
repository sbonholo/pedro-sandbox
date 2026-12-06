// Checks every track's shape: length, tightest bend, height range, closest approach of two road
// parts that are far apart along the lap (must stay apart so barriers never overlap), and writes
// a top-down SVG per track to dist/. Run: node tools/plot-tracks.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { TRACKS } from '../src/sim/tracks.js';
import { Track } from '../src/sim/track.js';

mkdirSync('dist', { recursive: true });
let ok = true;
for (const def of TRACKS) {
  const t = new Track(def);
  let minR = Infinity, minRi = 0;
  for (let i = 0; i < t.N; i++) { const r = 1 / Math.abs(t.curvSmooth[i] || 1e-9); if (r < minR) { minR = r; minRi = i; } }
  let ymin = Infinity, ymax = -Infinity, maxSlope = 0;
  for (let i = 0; i < t.N; i++) { ymin = Math.min(ymin, t.y[i]); ymax = Math.max(ymax, t.y[i]); maxSlope = Math.max(maxSlope, Math.abs(t.slope[i])); }
  // closest approach between road parts at least 60 m apart along the lap
  let close = Infinity, ca = 0, cb = 0;
  for (let i = 0; i < t.N; i += 2) for (let j = i + 30; j < t.N; j += 2) {
    const lapGap = Math.min(j - i, t.N - (j - i)) * t.step;
    if (lapGap < 60) continue;
    const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]) - t.hw[i] - t.hw[j];
    if (d < close) { close = d; ca = i; cb = j; }
  }
  const bad = close < 14 || minR < 11;
  if (bad) ok = false;
  console.log(`${def.id.padEnd(12)} ${t.length.toFixed(0)} m, ${t.N} samples, tightest R ${minR.toFixed(1)} m at ${(minRi * t.step).toFixed(0)} m, height ${ymin.toFixed(0)}..${ymax.toFixed(0)} m, steepest ${(maxSlope * 100).toFixed(1)}%, closest other road ${close.toFixed(1)} m (at ${(ca * t.step).toFixed(0)}/${(cb * t.step).toFixed(0)}), corners ${t.corners.length}${bad ? '  <-- CHECK' : ''}`);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.N; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
  const pad = 30, W = maxx - minx + pad * 2, H = maxz - minz + pad * 2;
  const P = (i, d = 0) => `${(t.x[i] + t.fz[i] * d - minx + pad).toFixed(1)},${(maxz - (t.z[i] - t.fx[i] * d) + pad).toFixed(1)}`;
  let left = '', right = '', ctr = '';
  for (let i = 0; i <= t.N; i++) { const k = i % t.N; left += P(k, t.hw[k]) + ' '; right += P(k, -t.hw[k]) + ' '; ctr += P(k) + ' '; }
  const corners = t.corners.map((c) => `<circle cx="${P(c.a).split(',')[0]}" cy="${P(c.a).split(',')[1]}" r="4" fill="${c.dir > 0 ? '#0a0' : '#a00'}"/>`).join('');
  writeFileSync(`dist/track-${def.id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="background:#fff">
<polyline points="${left}" fill="none" stroke="#333" stroke-width="1.5"/><polyline points="${right}" fill="none" stroke="#333" stroke-width="1.5"/>
<polyline points="${ctr}" fill="none" stroke="#39f" stroke-width="1" stroke-dasharray="4 4"/>${corners}
<circle cx="${P(0).split(',')[0]}" cy="${P(0).split(',')[1]}" r="6" fill="#f80"/></svg>`);
}
process.exit(ok ? 0 : 1);
