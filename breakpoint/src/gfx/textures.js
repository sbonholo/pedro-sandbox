// Every texture in the game is made here, in code, when the game loads: colour, bumps (normal map), and one
// packed map for shadowing in creases, roughness and metal. Nothing is downloaded. All of them tile seamlessly.
// Sizes follow the texture quality setting (256, 512 or 1024 pixels).
import * as THREE from '../three.js';

// ---- tileable noise fields ------------------------------------------------------------------------------------
function hash(n) { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }

function vnoise(S, cx, cy, seed) {
  const lat = new Float32Array(cx * cy);
  for (let i = 0; i < lat.length; i++) lat[i] = hash(i * 7349 + seed * 9173 + 11);
  const out = new Float32Array(S * S), x0 = new Int32Array(S), x1 = new Int32Array(S), tx = new Float32Array(S);
  for (let x = 0; x < S; x++) { const f = x / S * cx, i = Math.floor(f), t = f - i; x0[x] = i % cx; x1[x] = (i + 1) % cx; tx[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < S; y++) {
    const f = y / S * cy, j = Math.floor(f), t = f - j, ty = t * t * (3 - 2 * t), r0 = (j % cy) * cx, r1 = ((j + 1) % cy) * cx, o = y * S;
    for (let x = 0; x < S; x++) { const a = lat[r0 + x0[x]], b = lat[r0 + x1[x]], c = lat[r1 + x0[x]], d = lat[r1 + x1[x]], k = tx[x]; out[o + x] = (a + (b - a) * k) * (1 - ty) + (c + (d - c) * k) * ty; }
  }
  return out;
}
function fbm(S, c, oct, seed) {
  const out = new Float32Array(S * S); let amp = 0.5, tot = 0;
  for (let o = 0; o < oct && c <= S / 2; o++, c *= 2, amp *= 0.5) { const n = vnoise(S, c, c, seed + o * 31); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
// Thin random lines (scratches) and soft blobs (smudges), drawn with the 2D canvas and read back as a field 0..1.
function drawn(S, kind, seed) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  let s = seed; const R = () => hash(s++);
  if (kind === 'scratch') {
    g.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = R() * S, y = R() * S, a = (R() < 0.7 ? R() * 0.5 - 0.25 : R() * 6.28), l = (20 + R() * 130) * S / 1024, w = (0.6 + R() * 1.3) * S / 1024;
      g.strokeStyle = `rgba(255,255,255,${0.25 + R() * 0.6})`; g.lineWidth = w;
      for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
  } else {
    for (let i = 0; i < 46; i++) {
      const x = R() * S, y = R() * S, r = (18 + R() * 70) * S / 1024, al = 0.12 + R() * 0.3;
      for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(255,255,255,${al})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * (0.5 + R() * 0.5), R() * 3, 0, 6.3); g.fill();
      }
    }
  }
  const d = g.getImageData(0, 0, S, S).data, out = new Float32Array(S * S);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255;
  return out;
}

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fr = (x) => x - Math.floor(x);
const toS = new Uint8Array(4096); // linear 0..1 to sRGB byte
for (let i = 0; i < 4096; i++) { const l = i / 4095; toS[i] = Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055)); }

function tex(data, S, srgb, aniso) {
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

// The recipes. Each is called once per pixel with p = { x, y, u, v (0..1), i } and writes o = { r, g, b, h, ro, me, ao, em, a }.
function recipes(S, F) {
  const { n1, n2, n3, sx, sy, scr, smu } = F, px = 1024 / S;
  return {
    // brushed aluminium panels with seams and bolts
    alu(p, o) {
      const s = sx[p.i], u = fr(p.u * 2), v = fr(p.v * 2), e = Math.min(u, 1 - u, v, 1 - v) * S / 2 * px;
      const seam = 1 - sm(1.5, 5, e), bx = Math.min(u, 1 - u) * S / 2 * px - 26, by = Math.min(v, 1 - v) * S / 2 * px - 26, bd = Math.hypot(bx, by), bolt = 1 - sm(7, 9.5, bd);
      const c = 0.62 + (s - 0.5) * 0.07 + (n1[p.i] - 0.5) * 0.05 - seam * 0.4 + bolt * 0.08;
      o.r = c * 0.98; o.g = c * 0.995; o.b = c * 1.02; o.h = s * 0.035 - seam * 0.9 + bolt * 0.6 - sm(9.5, 12, bd) * (1 - sm(12, 14, bd)) * 0.1 - scr[p.i] * 0.08;
      o.ro = 0.4 + (s - 0.5) * 0.1 + scr[p.i] * 0.12 + seam * 0.3 + smu[p.i] * 0.14 + (n1[p.i] - 0.5) * 0.08; o.me = 1; o.ao = 1 - seam * 0.55;
    },
    // stainless steel: fine cross scratches, smudges and fingerprints
    steel(p, o) {
      const s = sx[p.i] * 0.5 + sy[p.i] * 0.5, c = 0.6 + (s - 0.5) * 0.08 + (n1[p.i] - 0.5) * 0.04;
      o.r = c; o.g = c * 1.005; o.b = c * 1.02; o.h = s * 0.05 - scr[p.i] * 0.15; o.ro = 0.15 + smu[p.i] * 0.3 + scr[p.i] * 0.2 + (s - 0.5) * 0.08; o.me = 1; o.ao = 1;
    },
    // diamond tread plate: worn shiny tops, dirt in the low parts
    plate(p, o) {
      const n = 8, gu = p.u * n, gv = p.v * n, iu = Math.floor(gu), iv = Math.floor(gv), fu = gu - iu - 0.5, fv = gv - iv - 0.5, dir = (iu + iv) % 2 ? 1 : -1;
      const a = (fu + fv * dir) * 0.7071, b = (-fu * dir + fv) * 0.7071, d = (a / 0.4) * (a / 0.4) + (b / 0.11) * (b / 0.11), up = d < 1 ? Math.sqrt(1 - d) : 0, t = sm(0.25, 0.9, up);
      const dirt = n2[p.i] * (1 - t), c = 0.36 + (n1[p.i] - 0.5) * 0.08 + t * 0.22 - dirt * 0.14;
      o.r = c * 1.0; o.g = c * 0.99; o.b = c * 0.97; o.h = up * 0.9 + n3[p.i] * 0.04; o.ro = 0.55 - t * 0.3 + dirt * 0.3 + scr[p.i] * 0.1; o.me = 1; o.ao = 0.7 + up * 0.3;
    },
    // painted metal (white, so each use can tint it): orange peel, a few chips and scratches down to the metal
    paint(p, o) {
      const chip = Math.max(sm(0.45, 0.8, scr[p.i]), sm(0.7, 0.76, n2[p.i]) * sm(0.52, 0.6, n1[p.i]));
      const c = 0.9 + (n1[p.i] - 0.5) * 0.07;
      o.r = c - chip * 0.5; o.g = c - chip * 0.5; o.b = c - chip * 0.48; o.h = n3[p.i] * 0.07 - chip * 0.35; o.ro = 0.4 + (n2[p.i] - 0.5) * 0.14 + smu[p.i] * 0.08; o.me = chip; o.ao = 1;
    },
    rubber(p, o) {
      const c = 0.03 + n2[p.i] * 0.02; o.r = o.g = o.b = c; o.h = n3[p.i] * 0.5 + hash(p.i) * 0.2; o.ro = 0.86 + n2[p.i] * 0.1; o.me = 0; o.ao = 1;
    },
    // concrete with pores, soft stains and expansion joints
    concrete(p, o) {
      const pore = hash(p.i * 3 + 5) > 0.988 ? 1 : 0, e = Math.min(p.u, 1 - p.u, p.v, 1 - p.v, Math.abs(p.u - 0.5), Math.abs(p.v - 0.5)) * S * px, joint = 1 - sm(1.5, 4.5, e);
      const stain = sm(0.3, 0.6, n1[p.i]), c = 0.34 + stain * 0.2 + (n2[p.i] - 0.5) * 0.12 + (n3[p.i] - 0.5) * 0.06 - pore * 0.15 - joint * 0.2;
      o.r = c * 1.02; o.g = c; o.b = c * 0.96; o.h = n2[p.i] * 0.25 + n3[p.i] * 0.15 - pore * 0.6 - joint; o.ro = 0.8 + n2[p.i] * 0.15 - smu[p.i] * 0.1; o.me = 0; o.ao = 1 - joint * 0.5 - pore * 0.3;
    },
    // polished white marble with grey veins, in 2 m slabs
    marble(p, o) {
      const w = n1[p.i] * 2.4 + n2[p.i] * 0.5, v1 = Math.abs(Math.sin((p.u * 2 + p.v + w) * Math.PI)), v2 = Math.abs(Math.sin((p.v * 3 - p.u + w * 1.7 + 0.3) * Math.PI));
      const vein = (1 - sm(0, 0.07, v1)) * 0.8 + (1 - sm(0, 0.035, v2)) * 0.45, cloud = (n1[p.i] - 0.5) * 0.12;
      const u = fr(p.u * 2), v = fr(p.v * 2), e = Math.min(u, 1 - u, v, 1 - v) * S / 2 * px, joint = 1 - sm(1, 3, e);
      const k = Math.min(1, vein);
      o.r = 0.88 + cloud - k * 0.5 - joint * 0.4; o.g = 0.88 + cloud - k * 0.49 - joint * 0.4; o.b = 0.87 + cloud - k * 0.44 - joint * 0.38;
      o.h = -joint * 0.8 - k * 0.04; o.ro = 0.09 + n2[p.i] * 0.07 + k * 0.12 + joint * 0.5 + smu[p.i] * 0.1; o.me = 0; o.ao = 1 - joint * 0.4;
    },
    // carbon fibre: 2/2 twill weave under a clear coat
    carbon(p, o) {
      const n = 32, gu = p.u * n, gv = p.v * n, iu = Math.floor(gu), iv = Math.floor(gv), warp = ((iu + iv) % 4 + 4) % 4 < 2;
      const f = warp ? fr(gv) : fr(gu), along = warp ? fr(gu * 6) : fr(gv * 6), tow = Math.sin(f * Math.PI);
      const c = 0.025 + tow * (warp ? 0.05 : 0.025) + (along - 0.5) * 0.008;
      o.r = c; o.g = c; o.b = c * 1.08; o.h = tow * 0.6 + along * 0.05; o.ro = (warp ? 0.28 : 0.5) + (1 - tow) * 0.2; o.me = 0.3; o.ao = 0.75 + tow * 0.25;
    },
    plastic(p, o) { o.r = o.g = o.b = 0.94 + (n1[p.i] - 0.5) * 0.04; o.h = n3[p.i] * 0.06; o.ro = 0.3 + n2[p.i] * 0.08 + smu[p.i] * 0.12 + scr[p.i] * 0.1; o.me = 0; o.ao = 1; },
    // woven fabric (white, tinted per use)
    fabric(p, o) {
      const n = 96, gu = p.u * n, gv = p.v * n, iu = Math.floor(gu), iv = Math.floor(gv), over = (iu + iv) % 2 === 0;
      const t = over ? Math.sin(fr(gu) * Math.PI) : Math.sin(fr(gv) * Math.PI), c = 0.9 + t * 0.07 + (hash(iu * 131 + iv * 71) - 0.5) * 0.04;
      o.r = o.g = o.b = c; o.h = t * (over ? 1 : 0.7); o.ro = 0.9; o.me = 0; o.ao = 0.7 + t * 0.3;
    },
    // steel grating you can see through
    grate(p, o) {
      const n = 8, fu = fr(p.u * n), fv = fr(p.v * n), bar = fu < 0.2 ? 1 : 0, rod = fv < 0.13 ? 1 : 0, on = bar || rod;
      const c = 0.2 + (n1[p.i] - 0.5) * 0.08 + bar * 0.08; o.r = c; o.g = c; o.b = c * 1.03; o.h = bar ? Math.sin(fu / 0.2 * Math.PI) : rod ? Math.sin(fv / 0.13 * Math.PI) * 0.6 : 0;
      o.ro = 0.48 + n2[p.i] * 0.2; o.me = 1; o.ao = 1; o.a = on ? 1 : 0;
    },
    // lit panel: a grid of soft light cells in a dark frame
    panel(p, o) {
      const n = 4, fu = fr(p.u * n) - 0.5, fv = fr(p.v * n) - 0.5, d = Math.max(Math.abs(fu), Math.abs(fv)), lit = 1 - sm(0.4, 0.44, d), dots = 0.9 + 0.1 * Math.sin(p.u * S * 0.8) * Math.sin(p.v * S * 0.8);
      const c = lit ? 0.8 : 0.07 + n2[p.i] * 0.04; o.r = o.g = o.b = c; o.h = -lit * 0.3 + (1 - lit) * n3[p.i] * 0.1; o.ro = lit ? 0.22 : 0.5; o.me = lit ? 0 : 1; o.ao = 1 - (1 - lit) * sm(0.44, 0.5, d) * 0.3;
      o.em = lit * (0.82 + 0.18 * (1 - d / 0.44)) * dots;
    },
    // hazard stripes: worn yellow and black paint
    hazard(p, o) {
      const s = fr((p.u + p.v) * 4) < 0.5, wear = sm(0.6, 0.85, n2[p.i]) * 0.6 + sm(0.4, 0.8, scr[p.i]), w = Math.min(1, wear);
      const r = s ? 0.92 : 0.03, g = s ? 0.62 : 0.03, b = s ? 0.02 : 0.035;
      o.r = r + (0.3 - r) * w * 0.7; o.g = g + (0.3 - g) * w * 0.7; o.b = b + (0.31 - b) * w * 0.7; o.h = n3[p.i] * 0.06 - w * 0.3; o.ro = 0.45 + n2[p.i] * 0.15; o.me = w * 0.8; o.ao = 1;
    },
    // small glazed pool tiles with grout (near white, tinted per use)
    mosaic(p, o) {
      const n = 16, gu = p.u * n, gv = p.v * n, iu = Math.floor(gu), iv = Math.floor(gv), fu = fr(gu) - 0.5, fv = fr(gv) - 0.5, d = Math.max(Math.abs(fu), Math.abs(fv)), grout = sm(0.43, 0.47, d);
      const k = hash(iu * 57 + iv * 113 + 3), shade = 0.62 + k * 0.36, dark = k > 0.88 ? 0.55 : 1;
      o.r = (shade * dark) * (1 - grout) + 0.5 * grout; o.g = (shade * (0.96 + k * 0.04) * dark) * (1 - grout) + 0.5 * grout; o.b = shade * (1 - grout) + 0.48 * grout;
      o.h = (1 - grout) * (0.8 - d * d * 1.2) + (hash(iu * 7 + iv * 3) - 0.5) * 0.15 * (1 - grout); o.ro = 0.1 + grout * 0.75 + n2[p.i] * 0.05; o.me = 0; o.ao = 1 - grout * 0.45;
    },
    // conveyor belt: black rubber with raised chevrons
    belt(p, o) {
      const v = fr(p.v * 4 + Math.abs(p.u - 0.5) * 1.6), rib = sm(0.0, 0.06, v) * (1 - sm(0.2, 0.26, v)), edge = Math.min(p.u, 1 - p.u) < 0.06 ? 1 : 0;
      const c = 0.028 + rib * 0.035 + n2[p.i] * 0.015 + edge * 0.04; o.r = o.g = o.b = c; o.h = rib * 0.8 + n3[p.i] * 0.15 - edge * 0.2; o.ro = 0.8 - rib * 0.15 + n2[p.i] * 0.1; o.me = 0; o.ao = 0.8 + rib * 0.2;
    },
    // clean glass with a few smudges (only the roughness matters)
    smudge(p, o) { o.r = o.g = o.b = 1; o.h = 0; o.ro = 0.03 + smu[p.i] * 0.3 + scr[p.i] * 0.12; o.me = 0; o.ao = 1; },
  };
}

// Names, strength of the bumps, and how many metres one repeat of the texture covers.
const SPECS = {
  alu: [3, 4], steel: [1.2, 3], plate: [5, 2], paint: [1.5, 3], rubber: [2, 1], concrete: [3, 4], marble: [1.6, 4], carbon: [2.5, 1.6], plastic: [1, 2], fabric: [1.1, 0.5],
  grate: [4, 1.2], panel: [2, 2], hazard: [1.5, 2], mosaic: [3.5, 2], belt: [4, 2.6], smudge: [0, 3],
};
const HALF = { rubber: 1, plastic: 1, fabric: 1, smudge: 1, steel: 1 }; // these look the same at half size

export async function makeTextures(S, aniso, onStep) {
  const lib = {}, fields = {};
  const fieldsFor = (s) => fields[s] || (fields[s] = { n1: fbm(s, 4, 5, 1), n2: fbm(s, 16, 4, 2), n3: fbm(s, Math.min(96, s / 4), 2, 3), sx: vnoise(s, 6, s / 2, 4), sy: vnoise(s, s / 2, 6, 5), scr: drawn(s, 'scratch', 77), smu: drawn(s, 'smudge', 99) });
  const names = Object.keys(SPECS);
  let k = 0;
  for (const name of names) {
    const s = HALF[name] ? Math.max(128, S / 2) : S, fn = recipes(s, fieldsFor(s))[name], N = s * s;
    const col = new Uint8Array(N * 4), nor = new Uint8Array(N * 4), orm = new Uint8Array(N * 4), H = new Float32Array(N);
    const p = { x: 0, y: 0, u: 0, v: 0, i: 0 }, o = { r: 0, g: 0, b: 0, h: 0, ro: 0.5, me: 0, ao: 1, em: 0, a: 1 };
    let em = null, hasA = false;
    for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i++) {
      p.x = x; p.y = y; p.u = (x + 0.5) / s; p.v = (y + 0.5) / s; p.i = i; o.em = 0; o.a = 1;
      fn(p, o);
      const j = i * 4;
      col[j] = toS[Math.min(4095, Math.max(0, o.r * 4095 | 0))]; col[j + 1] = toS[Math.min(4095, Math.max(0, o.g * 4095 | 0))]; col[j + 2] = toS[Math.min(4095, Math.max(0, o.b * 4095 | 0))]; col[j + 3] = o.a * 255;
      orm[j] = Math.min(255, Math.max(0, o.ao * 255)); orm[j + 1] = Math.min(255, Math.max(10, o.ro * 255)); orm[j + 2] = Math.min(255, Math.max(0, o.me * 255)); orm[j + 3] = 255;
      H[i] = o.h;
      if (o.em > 0) { if (!em) em = new Uint8Array(N * 4); const e = toS[Math.min(4095, o.em * 4095 | 0)]; em[j] = em[j + 1] = em[j + 2] = e; em[j + 3] = 255; }
      if (o.a < 1) hasA = true;
    }
    const str = SPECS[name][0] * s / 512;
    for (let y = 0, i = 0; y < s; y++) {
      const yu = ((y + 1) % s) * s, yd = ((y + s - 1) % s) * s;
      for (let x = 0; x < s; x++, i++) {
        const dx = (H[y * s + (x + 1) % s] - H[y * s + (x + s - 1) % s]) * str, dy = (H[yu + x] - H[yd + x]) * str, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), j = i * 4;
        nor[j] = (-dx * l * 0.5 + 0.5) * 255; nor[j + 1] = (-dy * l * 0.5 + 0.5) * 255; nor[j + 2] = (l * 0.5 + 0.5) * 255; nor[j + 3] = 255;
      }
    }
    const rep = 1 / SPECS[name][1], T = { map: tex(col, s, true, aniso), normalMap: SPECS[name][0] ? tex(nor, s, false, aniso) : null, orm: tex(orm, s, false, aniso), emissiveMap: em ? tex(em, s, true, aniso) : null, alpha: hasA, size: SPECS[name][1] };
    for (const key of ['map', 'normalMap', 'orm', 'emissiveMap']) if (T[key]) T[key].repeat.set(rep, rep);
    lib[name] = T;
    if (onStep) { onStep(++k / names.length); await new Promise((r) => setTimeout(r, 0)); }
  }
  return lib;
}

export function disposeTextures(lib) { for (const n in lib) for (const key of ['map', 'normalMap', 'orm', 'emissiveMap']) if (lib[n][key]) lib[n][key].dispose(); }

// A small canvas texture helper for one-off pictures (sky gradients, glows, labels).
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
