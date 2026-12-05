// The four arenas and the speed-run courses, as lists of pieces. No graphics here: the view reads the same pieces.
//
// Every arena returns { pieces, spawns, killY, zones, events, final, water, theme, size, cam }.
//   zones  : parts that collapse for good, in order. `at` is seconds on the collapse clock, `wipe` how long it takes.
//   final  : the zone that is left for the last players.
//   events : which surprise events the director may pick here.
//   water  : (clock) => water height, for arenas with a tide.
import { Deck, Sweeper, Pusher, Jet, Presser, Fallers, Block, Motion } from './pieces.js';
import { sectorPoly, ngon } from './shapes.js';
import { TAU, lerp } from '../core/util.js';

const box = (hx, hy, hz) => ({ kind: 'box', hx, hy, hz });
const cyl = (r, hy) => ({ kind: 'cyl', r, hy });
const prism = (poly, hy) => ({ kind: 'prism', poly, hy });

function ring(P, o) {
  const out = [], step = TAU / o.n, a0 = o.a0 || 0;
  for (let i = 0; i < o.n; i++) {
    const s = sectorPoly(o.r0, o.r1, a0 + i * step, a0 + (i + 1) * step, Math.max(1, Math.ceil(step * o.r1 / 2.4)));
    const mid = a0 + (i + 0.5) * step, wide = o.r1 - o.r0 > 7;
    const nodes = wide ? [[Math.cos(mid) * -2.3, Math.sin(mid) * -2.3], [Math.cos(mid) * 2.3, Math.sin(mid) * 2.3]] : [[0, 0]];
    const d = new Deck({
      shape: prism(s.poly, o.hy || 0.5), pos: [s.cx, o.y, s.cz], zone: o.zone, order: o.orderFn ? o.orderFn(i) : i, rank: o.rank || 0, tile: o.tile !== false, nodes,
      vis: { mat: o.glass && o.glass(i) ? 'glass' : (o.mat || 'floor'), ring: true, ang: mid, r0: o.r0, r1: o.r1, alt: i % 2 }, ttlFn: o.ttlFn,
    });
    d.ang = mid; P.push(d); out.push(d);
  }
  return out;
}

const polar = (r, a, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];

// =============================================================================================== THE VERTICAL
function vertical(rnd) {
  const P = [], dirA = rnd.chance(0.5) ? 1 : -1;
  P.push(new Block({ shape: cyl(4.2, 40), pos: [0, -2, 0], vis: { kind: 'tower' } }));
  // Top ring: everyone starts here. It goes first.
  const off = rnd() * TAU;
  ring(P, { y: 26, r0: 6, r1: 14, n: 8, zone: 'c', rank: 0, a0: off, mat: 'floor', glass: (i) => i % 4 === 2 });
  for (let k = 0; k < 4; k++) {
    const a = off + (k + 0.5) * TAU / 4, c = Math.cos(a), s = Math.sin(a);
    P.push(new Deck({ shape: prism(ngon(2.7, 6, a), 0.45), pos: [c * 18.7, 25, s * 18.7], zone: 'c', order: 8 + k, rank: 0.3, motion: Motion.slide(c * 3, 0, s * 3, 8, k / 4), vis: { mat: 'pad' } }));
  }
  // Middle ring with the carousel and the first tower arm.
  ring(P, { y: 13, r0: 12, r1: 23, n: 12, zone: 'b', rank: 1.2, a0: off * 0.5, glass: (i) => i % 3 === 1 });
  for (let k = 0; k < 3; k++) {
    const a = k * TAU / 3;
    P.push(new Deck({ shape: box(1.9, 0.4, 3.9), pos: [Math.cos(a) * 8.3, 13.06, Math.sin(a) * 8.3], yaw: Math.PI / 2 - a, zone: 'b', order: 14 + k, rank: 1.4, danger: 0.8, motion: Motion.orbit(0, 0, 8.3, 0.26 * dirA, a), vis: { mat: 'pad', arm: true } }));
  }
  P.push(new Sweeper({ pos: [0, 13, 0], w: 0.4 * -dirA, inner: 4.6, noHub: true, zone: 'b', order: 99, bars: [{ len: 18.2, ang: 0 }, { len: 18.2, hi: true, ang: Math.PI }] }));
  // Lifts between the bottom floor and the middle ring.
  for (let k = 0; k < 2; k++) {
    const a = off + Math.PI / 4 + k * Math.PI;
    P.push(new Deck({ shape: cyl(2.4, 0.4), pos: polar(25.2, a, 0.05), zone: 'a1', order: 20, rank: 1, motion: Motion.slide(0, 13, 0, 15, k * 0.5, 0.2), vis: { mat: 'elev' } }));
  }
  // Bottom floor: an outer ring that goes, and the inner ring where it ends.
  ring(P, { y: 0, r0: 16, r1: 22.6, n: 12, zone: 'a1', rank: 2.2, a0: off, mat: 'floor2', glass: (i) => i % 6 === 3 });
  ring(P, { y: 0, r0: 7, r1: 16, n: 8, zone: 'a2', rank: 3.4, a0: off + TAU / 16 });
  P.push(new Sweeper({ pos: [0, 0, 0], w: 0.38 * dirA, inner: 4.6, noHub: true, bars: [{ len: 17.6, ang: Math.PI / 2 }, { len: 17.6, hi: true, ang: Math.PI * 1.5 }, { len: 11.2, ang: 0, from: 150 }] }));
  const spawns = [];
  for (let i = 0; i < 20; i++) { const a = off + i / 20 * TAU, r = i % 2 ? 11.6 : 8.6; spawns.push([Math.cos(a) * r, 26, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI]); }
  return {
    theme: 'vertical', pieces: P, spawns, killY: -15, size: 30, top: 26,
    zones: [{ id: 'c', at: 30, wipe: 12, label: 'Top ring' }, { id: 'b', at: 78, wipe: 16, label: 'Middle ring' }, { id: 'a1', at: 126, wipe: 14, label: 'Outer floor' }],
    final: 'a2', events: { tiles: 3, purge: 2, debris: 3, reverse: 1.5, overdrive: 1.5 },
    cam: { c: [0, 14, 0], r: 46, h: 22 },
  };
}

// =============================================================================================== THE INDUSTRIAL
function industrial(rnd) {
  const P = [], sgn = rnd.chance(0.5) ? 1 : -1;
  const gearNodes = [[0, 3.2], [4.6, 0], [-4.6, 0], [0, 5.2], [0, -4.8]];
  const gears = [-16.6, 0, 16.6].map((x, i) => {
    const d = new Deck({ shape: cyl(8.3, 0.7), pos: [x, 0, 0], zone: i === 1 ? 'core' : 'g1', order: i, rank: i === 1 ? 3.4 : 2.4, danger: 0.6, motion: Motion.spin((i % 2 ? -1 : 1) * 0.3 * sgn), nodes: gearNodes, vis: { mat: 'gear', teeth: 22 } });
    P.push(d); return d;
  });
  P.push(new Sweeper({ pos: [0, 0, 0], parent: gears[1], w: 0.85 * -sgn, hubR: 0.9, bars: [{ len: 6.6, ang: 0, from: 10 }, { len: 6.6, hi: true, ang: Math.PI, from: 10 }, { len: 6.6, ang: Math.PI / 2, from: 150 }] }));
  P.push(new Sweeper({ pos: [0, 0, 0], parent: gears[0], w: 0.7 * sgn, bars: [{ len: 6.2, ang: 1, from: 22 }] }));
  P.push(new Sweeper({ pos: [0, 0, 0], parent: gears[2], w: -0.7 * sgn, bars: [{ len: 6.2, hi: true, ang: 2, from: 22 }] }));
  P.push(new Jet({ pos: [0, 0, 0], parent: gears[1], off: [0, 5], r: 1.5, power: 13.5, period: 8.5, phase: 0.2, kind: 'steam', zone: 'core' }));
  P.push(new Jet({ pos: [0, 0, 0], parent: gears[1], off: [0, -5], r: 1.5, power: 13.5, period: 8.5, phase: 0.7, kind: 'steam', zone: 'core' }));
  for (const side of [-1, 1]) {
    const z = side * 15.2;
    // conveyors from the gears out to the catwalk
    [-16.6, 0, 16.6].forEach((x, i) => P.push(new Deck({ shape: box(2.1, 0.45, 2.75), pos: [x, 0.03, side * 10.45], zone: 'cat', order: 6 + i * 0.3, rank: 1, belt: (i === 1 ? -1 : 1) * side * 3.4, vis: { mat: 'belt' } })));
    const segs = [];
    for (let i = 0; i < 11; i++) {
      const frag = i % 2 === 1;
      const d = new Deck({ shape: box(2.3, 0.3, 2.0), pos: [-23 + i * 4.6, 0, z], zone: 'cat', order: 5 - Math.abs(i - 5), rank: 0.8, tile: true, fragile: frag ? 0.9 : 0, respawn: 6, vis: { mat: frag ? 'grate' : 'floor2', walk: true } });
      P.push(d); segs.push(d);
    }
    P.push(new Pusher({ a: [-22.6, 0, z], b: [22.6, 0, z], width: 3.8, period: 22, phase: side > 0 ? 0 : 0.5, zone: 'cat', parent: segs[5] }));
    for (const i of [2, 8]) P.push(new Presser({ pos: [-23 + i * 4.6, 0, z], hx: 1.7, hz: 1.7, period: 6.4, phase: i * 0.11 + (side > 0 ? 0 : 0.5), parent: segs[i], zone: 'cat' }));
    for (const i of [4, 6]) P.push(new Jet({ pos: [0, 0, 0], parent: segs[i], off: [0, -side * 1.6], r: 1.7, dir: [0, 0, side], power: 17, period: 7.5, phase: i * 0.2, zone: 'cat' }));
    for (const sx of [-1, 1]) P.push(new Deck({ shape: box(2.6, 0.5, 3.0), pos: [sx * 27.9, 0, side * 12.3], zone: 'cat', order: 0, rank: 0.8, vis: { mat: 'floor' } }));
  }
  for (const sx of [-1, 1]) [-6.2, 0, 6.2].forEach((z, i) => P.push(new Deck({ shape: box(2.6, 0.6, 3.1), pos: [sx * 27.9, -1.2, z], zone: 'hyd', order: i, rank: 1.6, tile: true, danger: 0.4, motion: Motion.slide(0, 3.4, 0, 9, i / 3 + (sx > 0 ? 0.5 : 0), 0.2), vis: { mat: 'elev', piston: true } })));
  const spawns = [];
  gears.forEach((g, gi) => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + gi; spawns.push([g.pos[0] + Math.cos(a) * 5, 0, Math.sin(a) * 5, a]); } });
  // the rest start on the quiet ends of the catwalks and the corner pads: no press, steam jet or pusher there
  for (const [x, z] of [[23, 15.2], [-23, -15.2], [27.9, 12.3], [-27.9, -12.3], [-27.9, 12.3]]) spawns.push([x, 0, z, 0]);
  return {
    theme: 'industrial', pieces: P, spawns, killY: -13, size: 34, top: 4,
    zones: [{ id: 'cat', at: 34, wipe: 16, label: 'Catwalks' }, { id: 'hyd', at: 76, wipe: 9, label: 'Hydraulic pads' }, { id: 'g1', at: 116, wipe: 14, label: 'Outer gears' }],
    final: 'core', events: { debris: 3, overdrive: 2, reverse: 2, tiles: 1.5, purge: 1 },
    cam: { c: [0, 2, 0], r: 44, h: 20 },
  };
}

// =============================================================================================== THE SKYLINE
function skyline(rnd) {
  const P = [], R = 3;
  let n = 0;
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const s = -q - r; if (Math.abs(s) > 2) continue;
    const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)), x = R * Math.sqrt(3) * (q + r / 2), z = R * 1.5 * r;
    P.push(new Deck({ shape: prism(ngon(R, 6, Math.PI / 6), 0.5), pos: [x, 0, z], zone: 'p' + dist, order: (Math.atan2(z, x) + Math.PI) / TAU * 12, rank: 4 - dist * 0.7, tile: true, vis: { mat: (q - r + 30) % 3 === 0 ? 'floor2' : 'floor', hex: true, alt: n++ % 2 } }));
  }
  P.push(new Sweeper({ pos: [0, 0, 0], w: 0.52 * (rnd.chance(0.5) ? 1 : -1), hubR: 0.9, bars: [{ len: 7.6, ang: 0, from: 46 }, { len: 7.6, hi: true, ang: Math.PI, from: 78 }] }));
  const ys = [1.2, -0.8, 2.0, 0.4, -1.2, 1.6], order = rnd.shuffle([0, 1, 2, 3, 4, 5]);
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, c = Math.cos(a), s = Math.sin(a), y = ys[k], rock = k % 2 === 1, ord = order[k];
    P.push(new Deck({
      shape: prism(ngon(6.5, 8, Math.PI / 8 + a), 0.6), pos: [c * 28, y, s * 28], zone: 'mid', order: ord, rank: 1.2, tiltAxis: [-s, c],
      motion: rock ? Motion.rock(0.4, 13, k / 6) : null, nodes: [[0, 0], [-c * 3, -s * 3], [c * 2.5, s * 2.5]], vis: { mat: 'island', alt: k % 2 },
    }));
    if (!rock) {
      P.push(new Deck({ shape: box(1.7, 0.35, 2.6), pos: [c * 15.7, y * 0.5, s * 15.7], yaw: Math.PI / 2 - a, zone: 'mid', order: ord + 0.55, rank: 1, danger: 0.5, motion: Motion.slide(c * 3.6, 0, s * 3.6, 7.5, k / 6), vis: { mat: 'bridge' } }));
    } else {
      const tilt = Math.atan2(y, 9);
      for (let j = 0; j < 3; j++) { const rr = 14.5 + j * 3; P.push(new Deck({ shape: box(1.5, 0.22, 1.5), pos: [c * rr, y * (j * 2 + 1) / 6, s * rr], yaw: Math.PI / 2 - a, tiltAxis: [-s, c], tilt, zone: 'mid', order: ord + 0.55, rank: 0.8, fragile: 0.85, respawn: 5, vis: { mat: 'glass', plank: true } })); }
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + k * TAU / 6;
    P.push(new Deck({ shape: cyl(3.4, 0.5), pos: [Math.cos(a) * 42, k % 2 ? 2.2 : 1.0, Math.sin(a) * 42], zone: 'outer', order: k, rank: 0, danger: 1, motion: Motion.orbit(0, 0, 42, 0.05, a, false), vis: { mat: 'pad' } }));
  }
  const spawns = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 9 : 5.2; spawns.push([Math.cos(a) * r, 0, Math.sin(a) * r, a]); }
  // only the islands that stay level: a rocking one can already be tipped over when the match starts
  for (let k = 0; k < 6; k += 2) { const a = k * TAU / 6; spawns.push([Math.cos(a) * 28, ys[k], Math.sin(a) * 28, a + Math.PI]); }
  for (let k = 0; k < 3; k++) { const a = 0.26 + k * TAU / 3; spawns.push([Math.cos(a) * 7.4, 0, Math.sin(a) * 7.4, a]); }
  spawns.push([Math.cos(0.5) * 2.2, 0, Math.sin(0.5) * 2.2, 0], [Math.cos(3.6) * 2.2, 0, Math.sin(3.6) * 2.2, 0]);
  return {
    theme: 'skyline', pieces: P, spawns, killY: -20, size: 46, top: 3,
    zones: [{ id: 'p2', at: 28, wipe: 24, label: 'Plaza edge' }, { id: 'outer', at: 58, wipe: 8, label: 'Outer pads' }, { id: 'mid', at: 80, wipe: 42, label: 'Islands' }, { id: 'p1', at: 136, wipe: 16, label: 'Plaza' }],
    final: 'p0', events: { gust: 4, tiles: 2.5, purge: 1.5, debris: 1.2 },
    cam: { c: [0, 1, 0], r: 58, h: 20 },
  };
}

// =============================================================================================== THE AQUA DOME
const TIDE = [[0, -2.4], [24, -2.4], [32, 0.9], [44, 0.9], [52, -1.4], [70, -1.4], [80, 1.1], [100, 1.1], [112, 3.1], [130, 3.1], [140, 1.1], [156, 1.1], [168, 3.2], [1e9, 3.2]];
export function tideAt(c) {
  for (let i = 1; i < TIDE.length; i++) if (c < TIDE[i][0]) { const a = TIDE[i - 1], b = TIDE[i], k = (c - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], k * k * (3 - 2 * k)); }
  return TIDE[TIDE.length - 1][1];
}
function aqua(rnd) {
  const P = [], off = rnd() * TAU;
  const flood = (y) => (t, M) => (M ? M.floodIn(y) : Infinity);
  const t0 = ring(P, { y: 0, r0: 12, r1: 20, n: 12, zone: 't0', rank: 0.3, a0: off, hy: 0.6, mat: 'floor2', ttlFn: flood(0), glass: (i) => i % 4 === 1 });
  const t1 = ring(P, { y: 2.2, r0: 6, r1: 12, n: 8, zone: 't1', rank: 1.8, a0: off, hy: 1.3, ttlFn: flood(2.2) });
  const top = new Deck({ shape: cyl(6.6, 1.4), pos: [0, 4.4, 0], zone: 't2', rank: 3.2, danger: 1, nodes: [[0, 3.6], [3.4, -1.6], [-3.4, -1.6], [0, -4.4], [4.4, 2.6], [-4.4, 2.6]], vis: { mat: 'top' } });
  P.push(top);
  P.push(new Sweeper({ pos: [0, 4.4, 0], parent: top, w: 0.78 * (rnd.chance(0.5) ? 1 : -1), bars: [{ len: 5.7, ang: 0 }, { len: 5.7, hi: true, ang: Math.PI, from: 118 }] }));
  P.push(new Sweeper({ pos: [0, 2.2, 0], w: -0.46, inner: 6.9, noHub: true, bars: [{ len: 5, ang: 0, from: 38 }, { len: 5, hi: true, ang: Math.PI, from: 60 }] }));
  for (let k = 0; k < 3; k++) {
    const a = off + Math.PI / 2 + k * TAU / 3, c = Math.cos(a), s = Math.sin(a);
    P.push(new Deck({ shape: box(1.5, 0.15, 9.4), pos: [c * 20.9, 3.4, s * 20.9], yaw: Math.PI / 2 - a, tiltAxis: [-s, c], tilt: Math.atan2(2.4, 18.6), zone: 'tower', order: k + 0.6, rank: 1, nodes: [[0, -6], [0, 0], [0, 6]], vis: { mat: 'glass', tunnel: true }, ttlFn: flood(3.2) }));
    P.push(new Deck({ shape: prism(ngon(4.4, 6, a), 0.6), pos: [c * 34, 4.6, s * 34], zone: 'tower', order: k, rank: 1.5, vis: { mat: 'tower' } }));
    const b = off + Math.PI / 6 + k * TAU / 3;
    P.push(new Deck({ shape: cyl(4.2, 0.5), pos: [Math.cos(b) * 26.2, 1.0, Math.sin(b) * 26.2], zone: 'disc', rank: 0.7, danger: 1, motion: Motion.spin(k % 2 ? 0.5 : -0.5), ttlFn: flood(1.0), nodes: [[0, 0], [2.4, 0], [-2.4, 0]], vis: { mat: 'disc' } }));
  }
  for (let k = 0; k < 6; k++) {
    const a = off + k * TAU / 6;
    P.push(new Deck({ shape: cyl(2.5, 0.3), pos: polar(24.5, a, -0.9), zone: 'lily', rank: 0.5, danger: 1.2, fragile: 3.5, respawn: 5, motion: Motion.float(0.45, -0.9, 0.1, k), vis: { mat: 'lily' } }));
  }
  for (let k = 0; k < 4; k++) P.push(new Jet({ pos: [0, 0, 0], parent: t0[k * 3 + 1], off: [0, 0], r: 1.6, power: 14.5, period: 9, phase: k / 4, kind: 'geyser', zone: 't0' }));
  for (let k = 0; k < 2; k++) P.push(new Jet({ pos: [0, 0, 0], parent: t1[k * 4 + 2], off: [0, 0], r: 1.5, power: 12, period: 10, phase: k / 2 + 0.2, kind: 'geyser', zone: 't1' }));
  const spawns = [];
  for (let i = 0; i < 12; i++) { const a = off + (i + 0.5) / 12 * TAU; spawns.push([Math.cos(a) * 17.6, 0, Math.sin(a) * 17.6, a + Math.PI]); }
  for (let i = 0; i < 8; i++) { const a = off + (i + 0.25) / 8 * TAU; spawns.push([Math.cos(a) * 9, 2.2, Math.sin(a) * 9, a + Math.PI]); }
  return {
    theme: 'aqua', pieces: P, spawns, killY: -7, size: 38, top: 6, water: tideAt, endAt: 172,
    zones: [{ id: 'tower', at: 144, wipe: 12, label: 'Outer towers' }],
    final: 't2', events: { surge: 3, debris: 2, reverse: 1.5, overdrive: 1.5, tiles: 1 },
    cam: { c: [0, 2, 0], r: 48, h: 17 },
  };
}

// =============================================================================================== SPEED RUN
// A straight course along +z made of obstacle sections with a rest pad (checkpoint) between them.
function course(rnd, theme) {
  const P = [], st = { z: 0, y: 0, seq: 0, cp: 0 };
  const deck = (o) => { const d = new Deck(Object.assign({ seq: st.seq++, rank: 0 }, o)); P.push(d); return d; };
  const rest = (len = 4.6) => { deck({ shape: box(4, 0.5, len / 2), pos: [0, st.y, st.z + len / 2], checkpoint: ++st.cp, vis: { mat: 'floor2', rest: true } }); st.z += len; };
  const S = {
    gaps() {
      for (let i = 0; i < 4; i++) { st.z += rnd.range(2.9, 4.1); deck({ shape: box(2, 0.5, 2), pos: [rnd.range(-1.8, 1.8), st.y + (i % 2 ? 0.5 : 0), st.z + 2], vis: { mat: 'pad' } }); st.z += 4; }
      st.z += 3;
    },
    sweep() {
      const d = deck({ shape: box(3.5, 0.5, 11), pos: [0, st.y, st.z + 11], nodes: [[0, -10], [rnd.range(-2, 2), -3.5], [rnd.range(-2, 2), 3.5], [0, 10]], vis: { mat: 'floor' } });
      [-7, 0, 7].forEach((z, i) => P.push(new Sweeper({ pos: [0, 0, 0], parent: d, off: [0, z], w: (i % 2 ? -1 : 1) * 1.5, ang: i * 1.3, bars: i === 1 ? [{ len: 3, hi: true, ang: 0 }, { len: 3, hi: true, ang: Math.PI }] : [{ len: 3, ang: 0 }, { len: 3, ang: Math.PI }] })));
      st.z += 22;
    },
    belt() {
      deck({ shape: box(3, 0.45, 9), pos: [0, st.y, st.z + 9], belt: -4, nodes: [[0, -7.5], [0, -2.5], [0, 2.5], [0, 7.5]], vis: { mat: 'belt' } });
      for (const z of [-5, 0, 5]) P.push(new Block({ shape: box(3, 0.45, 0.25), pos: [0, st.y + 0.45, st.z + 9 + z], walk: true, vis: { kind: 'hurdle' } }));
      st.z += 18;
    },
    tiles() {
      for (let r = 0; r < 7; r++) { const s0 = st.seq; for (let c = -1; c <= 1; c++) { st.seq = s0; deck({ shape: box(1.2, 0.35, 1.2), pos: [c * 2.4, st.y, st.z + 1.2 + r * 2.4], fragile: 0.55, respawn: 4, vis: { mat: 'glass', plank: true } }); } }
      st.z += 16.8;
    },
    spin() {
      for (let i = 0; i < 3; i++) {
        st.z += 1.5;
        const d = deck({ shape: cyl(3.3, 0.5), pos: [0, st.y, st.z + 3.3], motion: Motion.spin(i % 2 ? -1.1 : 1.1), danger: 1, vis: { mat: 'disc' } });
        if (i === 1) P.push(new Sweeper({ pos: [0, 0, 0], parent: d, w: 1.5, bars: [{ len: 2.6, ang: 0 }] }));
        st.z += 6.6;
      }
      st.z += 1.5;
    },
    climb() {
      for (let i = 1; i <= 3; i++) { deck({ shape: box(3.5, 1.2, 2.4), pos: [0, st.y + i * 2.1, st.z + 2.4], vis: { mat: 'floor', step: true } }); st.z += 4.8; }
      st.y += 6.3;
      // and back down a slide
      const L = 8, a = 0.38, drop = 2 * L * Math.sin(a);
      deck({ shape: box(3, 0.3, L), pos: [0, st.y - drop / 2, st.z + L * Math.cos(a)], tiltAxis: [1, 0], tilt: a, nodes: [[0, -6], [0, 6]], vis: { mat: 'floor2', ramp: true } });
      st.z += 2 * L * Math.cos(a); st.y -= drop;
    },
    shift() {
      for (let i = 0; i < 3; i++) { st.z += i ? 1.6 : 1.9; deck({ shape: box(1.9, 0.4, 1.8), pos: [-3.2, st.y, st.z + 1.8], motion: Motion.slide(6.4, 0, 0, [5, 4.2, 5.6][i], rnd()), danger: 0.5, vis: { mat: 'bridge' } }); st.z += 3.6; }
      st.z += 1.9;
    },
    duck() {
      deck({ shape: box(3, 0.5, 9), pos: [0, st.y, st.z + 9], nodes: [[0, -7.6], [0, -1.5], [0, 4.4], [0, 8]], vis: { mat: 'floor' } });
      for (const z of [-6, 0, 6]) P.push(new Block({ shape: box(3, 0.3, 0.3), pos: [0, st.y + 1.5, st.z + 9 + z], vis: { kind: 'beam' } }));
      for (const z of [-3, 3]) P.push(new Block({ shape: box(3, 0.45, 0.25), pos: [0, st.y + 0.45, st.z + 9 + z], walk: true, vis: { kind: 'hurdle' } }));
      st.z += 18;
    },
    tilt() {
      for (let i = 0; i < 3; i++) { st.z += 1.2; deck({ shape: box(3, 0.4, 2.8), pos: [0, st.y, st.z + 2.8], tiltAxis: i % 2 ? [1, 0] : [0, 1], motion: Motion.rock(0.36, 6, i / 3), vis: { mat: 'island' } }); st.z += 5.6; }
      st.z += 1.2;
    },
    bridge() {
      for (let i = 0; i < 8; i++) { deck({ shape: box(1.3, 0.22, 1.0), pos: [0, st.y, st.z + 1], fragile: 0.4, respawn: 3.5, vis: { mat: 'glass', plank: true } }); st.z += 2; }
    },
    press() {
      const d = deck({ shape: box(3, 0.5, 9), pos: [0, st.y, st.z + 9], nodes: [[0, -8.2], [0, -2.75], [0, 2.75], [0, 8.2]], vis: { mat: 'floor' } });
      [-5.5, 0, 5.5].forEach((z, i) => P.push(new Presser({ pos: [0, st.y, st.z + 9 + z], hx: 3, hz: 1.45, period: 4.4, phase: i * 0.37, parent: d })));
      st.z += 18;
    },
    steam() {
      const d = deck({ shape: box(2.6, 0.5, 8), pos: [0, st.y, st.z + 8], nodes: [[0, -7], [0, -2.6], [0, 2.6], [0, 7]], vis: { mat: 'floor2' } });
      [-5, 0, 5].forEach((z, i) => P.push(new Jet({ pos: [0, 0, 0], parent: d, off: [i % 2 ? 2.2 : -2.2, z], r: 1.8, dir: [i % 2 ? -1 : 1, 0, 0], power: 19, period: 3.4, phase: i * 0.33, dur: 0.9 })));
      st.z += 16;
    },
  };
  deck({ shape: box(4.2, 0.5, 4.6), pos: [0, 0, 4.6], checkpoint: ++st.cp, nodes: [[0, 3.6]], vis: { mat: 'floor2', rest: true, start: true } }); st.z = 9.2;
  const pool = rnd.shuffle(Object.keys(S)).slice(0, 9);
  for (const k of pool) { S[k](); rest(); }
  const fin = deck({ shape: box(4.2, 0.5, 3.5), pos: [0, st.y, st.z + 3.5 + 2.8], finish: true, vis: { mat: 'floor', finish: true } });
  st.z += 9.8;
  const spawns = [];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); spawns.push([[0, -1.6, 1.6, -3.2, 3.2][c], 0, 7 - r * 1.7, 0]); }
  return { theme, pieces: P, spawns, killY: -16, size: 20, top: 8, zones: [], final: '', events: {}, course: { sections: pool, length: st.z, finishZ: fin.pos[2] }, cam: { c: [0, 2, st.z / 2], r: 30, h: 16 } };
}

export const ARENAS = {
  vertical: { id: 'vertical', name: 'The Vertical', blurb: 'Three rings stacked up a tower. The top goes first.', build: vertical },
  industrial: { id: 'industrial', name: 'The Industrial', blurb: 'Gears, belts and stamping presses over a deep pit.', build: industrial },
  skyline: { id: 'skyline', name: 'The Skyline', blurb: 'Islands above the clouds. Mind the wind.', build: skyline },
  aqua: { id: 'aqua', name: 'The Aqua Dome', blurb: 'The tide keeps rising. Climb or swim for it.', build: aqua },
};
export const ARENA_ORDER = ['vertical', 'industrial', 'skyline', 'aqua'];

export function buildArena(id, rnd, mode) {
  const A = mode === 'speed' ? course(rnd, id) : ARENAS[id].build(rnd);
  A.id = id; A.fallers = new Fallers(); A.pieces.push(A.fallers);
  // everyone starts facing the middle of the arena (or down the course)
  if (mode !== 'speed') for (const s of A.spawns) s[3] = Math.hypot(s[0], s[2]) > 3 ? Math.atan2(-s[0], -s[2]) : 0;
  return A;
}
