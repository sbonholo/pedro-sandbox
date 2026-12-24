// Turns the track maths into things you can see: metal deck, red and blue edge lights, walls,
// gantries, boost pads, recharge strips, rocks, drifting debris and energy barriers.
import * as THREE from '../three.js';
import { mergeGeometries as mergeAll } from '../../vendor/addons/utils/BufferGeometryUtils.js';
// A track may have none of some kind of object (no energy curtains, say): merging nothing gives an empty shape.
const mergeGeometries = (list) => (list.length ? mergeAll(list) : new THREE.BufferGeometry());
import { rockGeometry, rockMaterial } from '../world/rocks.js';
import { rng, noise3 } from '../core/util.js';

const CYAN = [0.45, 1.9, 2.7], AMBER = [3.0, 1.45, 0.14], WHITE = [2.1, 2.4, 2.9];
const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _P = new THREE.Vector3(), _R = new THREE.Vector3(), _N = new THREE.Vector3();

function canvasTex(w, h, draw, data) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  return t;
}

// Like strip(), but cut into k lanes, so a wide road stays smooth where the track twists.
function wideStrip(td, i0, i1, vLen, k) {
  const list = [];
  for (let q = 0; q < k; q++) {
    const g = strip(td, i0, i1, (i, o) => { const w = td.hw[i]; o[0] = w * (2 * q / k - 1); o[1] = 0; o[2] = w * (2 * (q + 1) / k - 1); o[3] = 0; }, vLen);
    const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, (q + uv.getX(j)) / k);
    list.push(g);
  }
  return mergeGeometries(list);
}

// A ribbon that follows the track from sample i0 to i1. prof() gives the two edges as (d, height) pairs.
function strip(td, i0, i1, prof, vLen, relV) {
  const n = td.n, cnt = i1 - i0 + 1;
  const pos = new Float32Array(cnt * 6), uv = new Float32Array(cnt * 4), idx = [];
  const o = [0, 0, 0, 0];
  for (let j = 0; j < cnt; j++) {
    const i = (((i0 + j) % n) + n) % n;
    prof(i, o);
    const P = td.pos[i], R = td.R[i], N = td.N[i];
    o[1] += td.lift[i]; o[3] += td.lift[i];
    pos[j * 6] = P.x + R.x * o[0] + N.x * o[1]; pos[j * 6 + 1] = P.y + R.y * o[0] + N.y * o[1]; pos[j * 6 + 2] = P.z + R.z * o[0] + N.z * o[1];
    pos[j * 6 + 3] = P.x + R.x * o[2] + N.x * o[3]; pos[j * 6 + 4] = P.y + R.y * o[2] + N.y * o[3]; pos[j * 6 + 5] = P.z + R.z * o[2] + N.z * o[3];
    const v = relV ? (j / (cnt - 1)) * relV : ((i0 + j) * td.ds) / vLen;
    uv[j * 4] = 0; uv[j * 4 + 1] = v; uv[j * 4 + 2] = 1; uv[j * 4 + 3] = v;
    if (j < cnt - 1 && !td.gap[i]) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function frameM(td, i, m) {
  i = ((i % td.n) + td.n) % td.n;
  m.makeBasis(td.R[i], td.N[i], _t.copy(td.T[i]).negate());
  m.setPosition(td.pos[i]);
  return m;
}
function paint(g, c) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// Local axes at a track sample: x = right, y = up from the road, z = backward.
function box(list, m, w, h, d, x, y, z, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z); g.applyMatrix4(m);
  if (color) paint(g, color);
  list.push(g);
}

// Road surface: long ribbed steel planks, heavy dark channels, scuffs and thin lane lines.
// The channels sit at fixed places across the road, so they read as speed lines when the ship moves.
const CHANNELS = [[0.09, 0.012], [0.235, 0.02], [0.39, 0.009], [0.47, 0.016], [0.53, 0.016], [0.61, 0.009], [0.765, 0.02], [0.91, 0.012]];
function drawDeck(g, w, h) {
  const rnd = rng(11);
  g.fillStyle = '#6d7584'; g.fillRect(0, 0, w, h);
  let x = 0;
  while (x < w) { // planks of different tones, cut at different lengths
    const pw = w / 16 * (rnd() < 0.3 ? 2 : 1);
    let y = -rnd() * h * 0.4;
    while (y < h) {
      const ph = h * (0.2 + rnd() * 0.4), v = rnd();
      g.fillStyle = v > 0.5 ? `rgba(255,250,240,${(v - 0.5) * 0.24})` : `rgba(10,16,34,${(0.5 - v) * 0.6})`;
      g.fillRect(x, y, pw, ph);
      g.fillStyle = 'rgba(8,10,18,.65)'; g.fillRect(x, y, pw, 3);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + 3, pw, 1.5);
      y += ph;
    }
    g.fillStyle = 'rgba(8,10,18,.6)'; g.fillRect(x, 0, 2, h);
    x += pw;
  }
  for (let i = 0; i < w; i += 8) { g.fillStyle = `rgba(8,10,18,${0.16 + rnd() * 0.2})`; g.fillRect(i, 0, 3, h); g.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.1})`; g.fillRect(i + 4, 0, 2, h); }
  for (let i = 0; i < 7000; i++) { g.fillStyle = rnd() < 0.4 ? `rgba(255,255,255,${rnd() * 0.1})` : `rgba(0,0,0,${rnd() * 0.16})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 4); }
  g.fillStyle = 'rgba(6,9,18,.5)'; for (let y = h / 8; y < h; y += h / 4) { g.fillRect(0, y, w, 6); for (let i = 12; i < w; i += 32) { g.fillRect(i, y - 12, 5, 5); g.fillRect(i, y + 13, 5, 5); } } // cross beams and bolts
  for (const [u, k] of CHANNELS) {
    g.fillStyle = 'rgba(9,11,18,.88)'; g.fillRect((u - k / 2) * w, 0, k * w, h);
    g.fillStyle = 'rgba(210,220,240,.35)'; g.fillRect((u + k / 2) * w, 0, 2, h);
    g.fillStyle = 'rgba(120,130,150,.5)'; for (let y = 0; y < h; y += h / 16) g.fillRect((u - k / 2) * w, y, k * w, 5);
  }
  g.fillStyle = 'rgba(245,250,255,.85)';
  for (const u of [0.315, 0.685]) g.fillRect(u * w - 2.5, 0, 5, h);
}
function drawDeckBump(g, w, h) {
  g.fillStyle = '#909090'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 4) { g.fillStyle = '#6c6c6c'; g.fillRect(i, 0, 2, h); }
  for (const [u, k] of CHANNELS) { g.fillStyle = '#1c1c1c'; g.fillRect((u - k / 2) * w, 0, k * w, h); }
}
// The same road smeared along the direction of travel. It fades in with speed, which looks like motion blur
// on the road and costs almost nothing.
function smear(src) {
  let c = src;
  for (let h = src.height; h > 4; h /= 2) {
    const d = document.createElement('canvas'); d.width = src.width; d.height = h / 2;
    const g = d.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, d.width, d.height); c = d;
  }
  return c;
}

// Where the sun reaches the road: rocks near the road throw their shadow across it. Worked out once per track into
// a picture (across the road by along the road) that the road and barriers use to dim the sunlight.
const SUN_W = 48;
function bakeSun(td, sunDir, casters) {
  const rows = Math.min(4096, td.n), out = new Uint8Array(SUN_W * rows * 4);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), rnd = rng(404);
  const list = casters.slice();
  // Loose rubble drifting high above the road, so there is always a broken pattern of light and shade.
  for (let s = 60; s < td.L; s += 16 + rnd() * 34) {
    const i = Math.min(td.n - 1, Math.floor(s / td.ds)), r = 2.5 + rnd() * 11;
    list.push({ c: td.pos[i].clone().addScaledVector(td.R[i], (rnd() * 2 - 1) * 19).addScaledVector(sunDir, 70 + rnd() * 60), r, loose: true });
  }
  for (let y = 0; y < rows; y++) {
    const i = Math.min(td.n - 1, Math.floor((y / rows) * td.n)), P = td.pos[i], R = td.R[i], hw = td.hw[i] + 1.5;
    const hit = [];
    for (const k of list) {
      q.subVectors(k.c, P); const t = q.dot(sunDir);
      if (t < 0 || t > 1500) continue;
      const reach = k.r * 1.25 + hw + 2;
      if (q.lengthSq() - t * t < reach * reach) hit.push(k);
    }
    for (let x = 0; x < SUN_W; x++) {
      let v = 1;
      p.copy(P).addScaledVector(R, ((x + 0.5) / SUN_W * 2 - 1) * hw);
      for (const k of hit) {
        q.subVectors(k.c, p); const t = q.dot(sunDir);
        q.addScaledVector(sunDir, -t);
        const d = q.length(), f = 3 / Math.max(k.r, 1);
        const edge = k.r * (1 + 0.32 * noise3(q.x * 0.16 * f + k.r, q.y * 0.16 * f, q.z * 0.16 * f) + 0.12 * noise3(q.x * 0.6 * f, q.y * 0.6 * f + k.r, q.z * 0.6 * f));
        const soft = 0.7 + t * 0.004;
        v = Math.min(v, Math.max(0, Math.min(1, (d - edge) / soft + 0.5)));
        if (v <= 0) break;
      }
      const o = (y * SUN_W + x) * 4; out[o] = out[o + 1] = out[o + 2] = Math.round(v * 255); out[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(out, SUN_W, rows);
  tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

export function buildTrackMesh(td, opts) {
  const group = new THREE.Group();
  const n = td.n, aniso = opts.aniso || 4;
  const idxOf = (s) => Math.round(s / td.ds);

  // ---------- materials ----------
  // Edge colour of this track: painted barrier blocks and the light line at their foot.
  const EDGE = opts.edge || [1.0, 0.13, 0.025];
  const HOT = [EDGE[0] * 2.8, EDGE[1] * 2.8, EDGE[2] * 2.8];
  const RED = HOT, BLUE = HOT;
  const deckTex = canvasTex(1024, 1024, drawDeck); deckTex.anisotropy = aniso;
  const bumpTex = canvasTex(256, 512, drawDeckBump, true); bumpTex.anisotropy = Math.min(aniso, 4);
  const blurTex = new THREE.CanvasTexture(smear(deckTex.image)); blurTex.wrapS = blurTex.wrapT = THREE.RepeatWrapping; blurTex.colorSpace = THREE.SRGBColorSpace; blurTex.anisotropy = aniso;
  const sunTex = bakeSun(td, opts.sunDir, opts.casters || []);
  const speed = { value: 0 };
  // Makes a material use the baked sun picture. vLen = metres per texture repeat; across = where on the road (0..1).
  const sunlit = (mat, vLen, across, extra) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uSunMap = { value: sunTex }; sh.uniforms.uSpeed = speed; sh.uniforms.uBlurMap = { value: blurTex };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSunMap, uBlurMap; uniform float uSpeed;')
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
          `getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= texture2D(uSunMap, vec2(${across}, vMapUv.y * ${(vLen / td.L).toFixed(9)})).r;`));
      if (extra) sh.fragmentShader = extra(sh.fragmentShader);
    };
    mat.customProgramCacheKey = () => across + vLen + td.id + !!extra;
    return mat;
  };
  const sunlitNone = (map) => new THREE.MeshStandardMaterial({ map, metalness: 0.3, roughness: 0.6 });
  const deckLen = td.L / Math.round(td.L / 32);
  const deckMat = sunlit(opts.simple ? new THREE.MeshLambertMaterial({ map: deckTex, color: 0xc8ccd6 }) : new THREE.MeshStandardMaterial({ map: deckTex, bumpMap: opts.lite ? null : bumpTex, bumpScale: 1.2, metalness: 0.22, roughness: 0.64, envMapIntensity: 0.8 }), deckLen, 'vMapUv.x', (f) => f
    // Near the ship the road smears into streaks; further ahead it stays sharp.
    .replace('#include <map_fragment>', `#include <map_fragment>
      { float near = 1.0 - smoothstep(14.0, 75.0, length(vViewPosition));
        vec4 bl = texture2D(uBlurMap, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, bl.rgb * (0.55 + bl.rgb * 0.9), uSpeed * near); }`));
  const wallTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#2a3142'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#141925'; g.fillRect(0, 0, w, 3); g.fillRect(0, 30, w, 2);
    g.fillStyle = '#4a556c'; g.fillRect(0, 3, w, 1); g.fillRect(8, 12, 20, 6); g.fillRect(40, 42, 14, 10);
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, metalness: 0.85, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  const dashTex = canvasTex(8, 64, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h * 0.68);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.12, '#fff'); gr.addColorStop(0.88, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.68);
  });
  const basic = (c, map) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2]), map: map || null, side: THREE.DoubleSide });
  const redMat = basic(RED, dashTex), blueMat = basic(BLUE, dashTex), amberMat = basic(AMBER, dashTex);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = (geo, mat, order) => { const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; if (order) mesh.renderOrder = order; group.add(mesh); return mesh; };
  const additive = (c, map, opacity) => new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(c[0], c[1], c[2]), map, transparent: true, opacity: opacity == null ? 1 : opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });

  // ---------- deck, walls, edge lights ----------
  // Without a bridge, b0..b1 is an empty stretch just past the end, so the deck runs all the way round.
  const br = td.feat.bridge, b0 = br ? idxOf(br.s0) : n + 2, b1 = br ? idxOf(br.s1) : n + 1;
  const hw = td.hw;
  add(wideStrip(td, b1, b0 + n, deckLen, 12), deckMat);
  const wallLen = td.L / Math.round(td.L / 6);
  const walls = [
    strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 2.1; o[1] = 1.25; o[2] = -hw[i] - 1.25; o[3] = 1.25; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 2.1; o[1] = -1.7; o[2] = -hw[i] - 2.1; o[3] = 1.25; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = hw[i] + 1.25; o[1] = 1.25; o[2] = hw[i] + 2.1; o[3] = 1.25; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = hw[i] + 2.1; o[1] = 1.25; o[2] = hw[i] + 2.1; o[3] = -1.7; }, wallLen),
    strip(td, b1, b0 + n, (i, o) => { o[0] = hw[i] + 2.1; o[1] = -1.7; o[2] = -hw[i] - 2.1; o[3] = -1.7; }, wallLen),
  ];
  // Sloped barriers painted in worn colour and white blocks.
  const css = (k) => `rgb(${EDGE.map((v) => Math.round(255 * Math.pow(Math.min(1, v * k), 1 / 2.2))).join(',')})`;
  const curbTex = canvasTex(128, 512, (g, w, h) => {
    const rnd2 = rng(31);
    g.fillStyle = css(0.8); g.fillRect(0, 0, w, h / 2); g.fillStyle = '#e9ecf0'; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd2() < 0.75 ? `rgba(14,16,24,${rnd2() * 0.17})` : `rgba(255,255,255,${rnd2() * 0.14})`; g.fillRect(rnd2() * w, rnd2() * h, 1 + rnd2() * 5, 30 + rnd2() * 150); }
    const lo = g.createLinearGradient(0, 0, w, 0); lo.addColorStop(0, 'rgba(10,12,22,.45)'); lo.addColorStop(0.35, 'rgba(10,12,22,0)'); g.fillStyle = lo; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,12,20,.85)'; for (let y = 0; y < h; y += h / 2) g.fillRect(0, y, w, 4);
    g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  });
  curbTex.anisotropy = aniso;
  const dashLen = td.L / Math.round(td.L / 9), curbLen = td.L / Math.round(td.L / 14);
  for (const g of [-1, 1]) {
    const mat = sunlit(new (opts.lite ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ map: curbTex, emissiveMap: curbTex, emissive: 0xffffff, emissiveIntensity: opts.lite ? 0.24 : 0.14, side: THREE.DoubleSide }), curbLen, g < 0 ? '0.02' : '0.98');
    add(strip(td, 0, n, (i, o) => { const a = g * hw[i], c = g * (hw[i] + 1.25); if (g < 0) { o[0] = c; o[1] = 1.25; o[2] = a; o[3] = 0; } else { o[0] = a; o[1] = 0; o[2] = c; o[3] = 1.25; } }, curbLen), mat);
  }
  add(strip(td, 0, n, (i, o) => { o[0] = -hw[i] + 0.06; o[1] = 0.04; o[2] = -hw[i] + 0.34; o[3] = 0.04; }, dashLen), redMat);
  add(strip(td, 0, n, (i, o) => { o[0] = hw[i] - 0.34; o[1] = 0.04; o[2] = hw[i] - 0.06; o[3] = 0.04; }, dashLen), blueMat);
  const RAIL = EDGE.map((v) => v * 1.5);
  const rails = [
    paint(strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 1.42; o[1] = 1.28; o[2] = -hw[i] - 1.26; o[3] = 1.28; }, 1), RAIL),
    paint(strip(td, 0, n, (i, o) => { o[0] = hw[i] + 1.26; o[1] = 1.28; o[2] = hw[i] + 1.42; o[3] = 1.28; }, 1), RAIL),
  ];

  // Bridge: open grating you can see space through.
  const grateTex = canvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#5a6272'; g.fillRect(0, 0, w, 11); g.fillRect(0, 0, 11, h);
    g.fillStyle = '#8f9bb0'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    g.fillStyle = '#c9952a'; g.fillRect(24, 4, 16, 3);
  });
  grateTex.anisotropy = aniso; grateTex.repeat.set(18, 1);
  const grateMat = new THREE.MeshStandardMaterial({ map: grateTex, alphaTest: 0.5, metalness: 0.9, roughness: 0.42, side: THREE.DoubleSide });
  if (br) {
    add(strip(td, b0, b1, (i, o) => { o[0] = -hw[i]; o[1] = 0; o[2] = hw[i]; o[3] = 0; }, 1.6), grateMat);
    add(strip(td, b0, b1, (i, o) => { o[0] = -hw[i] + 1.3; o[1] = 0.045; o[2] = -hw[i] + 1.8; o[3] = 0.045; }, dashLen / 3), amberMat);
    add(strip(td, b0, b1, (i, o) => { o[0] = hw[i] - 1.8; o[1] = 0.045; o[2] = hw[i] - 1.3; o[3] = 0.045; }, dashLen / 3), amberMat);
  }

  // ---------- structure: supports, gantries, signs ----------
  const metal = [], glow = [];
  const inTwist = (i) => td.feat.twists.some((t) => i * td.ds > t.s0 - 20 && i * td.ds < t.s1 + 20);
  const nearGap = (i, before, after) => td.feat.jumps.some((j) => i > j.i0 - before && i < j.i1 + after);
  for (let i = 8; i < n; i += 15) {
    if (nearGap(i, 13, 2)) continue;
    frameM(td, i, _m);
    if (i > b0 - 2 && i < b1 + 2) {
      box(metal, _m, hw[i] * 2 + 2.4, 0.28, 0.28, 0, -0.5, 0); box(metal, _m, 0.28, 0.28, 44, -hw[i] * 0.5, -0.5, 0); box(metal, _m, 0.28, 0.28, 44, hw[i] * 0.5, -0.5, 0);
      continue;
    }
    box(metal, _m, hw[i] * 2 + 2.4, 0.9, 1.7, 0, -2.15, 0);
    box(metal, _m, 3, 2.2, 3, 0, -3.6, 0);
    const cone = new THREE.ConeGeometry(1.5, 4, 8); cone.rotateX(Math.PI); cone.translate(0, -6.7, 0); cone.applyMatrix4(_m); metal.push(cone);
    box(glow, _m, 3.4, 0.22, 3.4, 0, -4.75, 0, CYAN);
    box(glow, _m, 0.5, 0.5, 0.5, 0, -8.8, 0, CYAN);
  }
  const arch = (i, H, full) => {
    frameM(td, i, _m);
    const w = hw[i] + 1.75;
    box(metal, _m, 0.75, H + 1.7, 0.75, -w, (H - 1.7) / 2, 0); box(metal, _m, 0.75, H + 1.7, 0.75, w, (H - 1.7) / 2, 0);
    box(metal, _m, w * 2 + 0.75, 0.75, 0.95, 0, H, 0);
    if (full) box(metal, _m, w * 2 + 0.75, 0.6, 0.95, 0, -2.4, 0);
    box(glow, _m, w * 2 - 2.4, 0.16, 0.3, 0, H - 0.48, 0, WHITE);
    box(glow, _m, 0.2, H - 2.4, 0.22, -w + 0.45, H / 2, 0, RED); box(glow, _m, 0.2, H - 2.4, 0.22, w - 0.45, H / 2, 0, BLUE);
  };
  for (let i = 30; i < n - 12; i += inTwist(i) ? 14 : 60) if (!nearGap(i, 6, 90)) arch(i, 9.5, inTwist(i));
  // Start and finish gantry with a banner.
  frameM(td, 0, _m);
  { const w = hw[0] + 2.2;
    box(metal, _m, 1.3, 15, 1.3, -w, 5.8, 0); box(metal, _m, 1.3, 15, 1.3, w, 5.8, 0); box(metal, _m, w * 2 + 1.3, 1.2, 1.5, 0, 13.4, 0);
    box(glow, _m, 0.3, 11, 0.3, -w + 0.8, 6.5, 0, RED); box(glow, _m, 0.3, 11, 0.3, w - 0.8, 6.5, 0, BLUE); }
  const bannerTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#04070f'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2 === 0) { g.fillStyle = '#e8f1ff'; g.fillRect(x * 32, y * 32, 32, 32); g.fillRect(w - 192 + x * 32, y * 32, 32, 32); }
    g.fillStyle = '#9fe6ff'; g.font = '800 64px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ZERO GRAVITY RACING', w / 2, h / 2 + 4, w - 440);
    g.fillStyle = '#ff4a5a'; g.fillRect(200, 6, w - 400, 5); g.fillStyle = '#3a8cff'; g.fillRect(200, h - 11, w - 400, 5);
  });
  bannerTex.anisotropy = aniso;
  { const g = new THREE.PlaneGeometry(hw[0] * 2 + 1.6, 3.4); g.translate(0, 11, 0.1); g.applyMatrix4(_m);
    add(g, new THREE.MeshBasicMaterial({ map: bannerTex, color: new THREE.Color().setRGB(1.7, 1.7, 1.7), side: THREE.DoubleSide })); }
  const checker = canvasTex(64, 64, (g) => { g.fillStyle = '#0a0d14'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f2f6ff'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); });
  checker.repeat.set(14, 1); checker.anisotropy = aniso;
  add(strip(td, -1, 1, (i, o) => { o[0] = -hw[i] + 1.2; o[1] = 0.035; o[2] = hw[i] - 1.2; o[3] = 0.035; }, 0, 1.5),
    new THREE.MeshBasicMaterial({ map: checker, color: new THREE.Color().setRGB(1.1, 1.1, 1.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

  // ---------- jumps: glowing ramp, torn road ends, loose pieces and light hoops to fly through ----------
  const signPanel = (i, text, sub) => {
    const tex = canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffb627';
      for (const x0 of [0, w - 190]) for (let k = 0; k < 4; k++) { const x = x0 + 8 + k * 48; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 44, 0); g.lineTo(x + 66, 0); g.lineTo(x + 22, h); g.fill(); }
      g.fillStyle = '#05070d'; g.fillRect(200, 0, w - 400, h);
      g.fillStyle = '#ffd24a'; g.font = '800 104px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6, w - 420);
    });
    tex.anisotropy = aniso;
    i = ((i % n) + n) % n;
    frameM(td, i, _m);
    const w = hw[i] + 1.75;
    box(metal, _m, 0.9, 12.7, 0.9, -w, 4.6, 0); box(metal, _m, 0.9, 12.7, 0.9, w, 4.6, 0); box(metal, _m, w * 2 + 0.9, 0.7, 1.1, 0, 11, 0); box(metal, _m, w * 2 + 0.9, 0.5, 0.9, 0, 7.1, 0);
    const g = new THREE.PlaneGeometry(w * 2 - 0.6, 3.4); g.translate(0, 9.1, 0.3); g.applyMatrix4(_m);
    add(g, new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color().setRGB(1.9, 1.9, 1.9), side: THREE.DoubleSide }));
  };
  const rampTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, h * 0.7); g.lineTo(w / 2, h * 0.15); g.lineTo(w, h * 0.7); g.lineTo(w, h * 0.92); g.lineTo(w / 2, h * 0.37); g.lineTo(0, h * 0.92); g.fill();
  });
  const rampMat = additive([2.6, 1.15, 0.12], rampTex, 0.9);
  const hoopMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.4, 1.5, 3.2), fog: false });
  const junk = [];
  const jr = rng(909), je = new THREE.Euler(), jq = new THREE.Quaternion(), jv = new THREE.Vector3(), js = new THREE.Vector3(1, 1, 1), jm = new THREE.Matrix4();
  for (const j of td.feat.jumps) {
    signPanel(j.i0 - 38, 'JUMP');
    const ramp = strip(td, j.i0 - 13, j.i0, (i, o) => { o[0] = -hw[i] + 1; o[1] = 0.06; o[2] = hw[i] - 1; o[3] = 0.06; }, 0, 2.5);
    { const uv = ramp.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 3); }
    add(ramp, rampMat, 2);
    for (const [i, face, up] of [[j.i0, -1, td.lift[j.i0]], [j.i1, 1, 0]]) {
      // The torn end of the road: a dark cut face, bent girders sticking out, and a hot broken edge.
      frameM(td, i, _m);
      const w = hw[i];
      box(metal, _m, w * 2 + 4, 1.6, 0.5, 0, up - 0.88, -face * -0.1);
      box(glow, _m, w * 2, 0.12, 0.16, 0, up + 0.02, 0, face < 0 ? AMBER : CYAN);
      box(glow, _m, w * 2 + 3, 0.18, 0.2, 0, up - 0.9, face * 0.3, HOT);
      for (let k = 0; k < 17; k++) {
        const len = 1.5 + jr() * 6.5, x = (k / 16 * 2 - 1) * (w + 1) + (jr() - 0.5), g = new THREE.BoxGeometry(0.18 + jr() * 0.9, 0.12 + jr() * 0.3, len);
        g.rotateX((jr() - 0.6) * 0.5 * -face); g.rotateY((jr() - 0.5) * 0.5); g.translate(x, up - 0.4 - jr() * 1.2, face * len * 0.45); g.applyMatrix4(_m); metal.push(g);
      }
    }
    // Pieces of road hanging in the gap, all well below the flight path.
    for (let k = 0; k < 34; k++) {
      const i = j.i0 + 1 + Math.floor(jr() * (j.i1 - j.i0 - 1)), big = k < 12;
      frameM(td, i % n, _m);
      const g = new THREE.BoxGeometry(big ? 3 + jr() * 6 : 0.5 + jr() * 1.8, big ? 0.7 : 0.3 + jr() * 0.6, big ? 3 + jr() * 7 : 0.5 + jr() * 2.4);
      jq.setFromEuler(je.set((jr() - 0.5) * 2.4, jr() * 6, (jr() - 0.5) * 2.4));
      jm.compose(jv.set((jr() * 2 - 1) * (hw[i % n] + 5), -4.5 - jr() * 15, (jr() - 0.5) * 3), jq, js);
      g.applyMatrix4(jm); g.applyMatrix4(_m); junk.push(g);
      if (big && k % 3 === 0) { const e = new THREE.BoxGeometry(2.4, 0.14, 0.14); e.applyMatrix4(jm); e.translate(0, 0.4, 0); e.applyMatrix4(_m); glow.push(paint(e, HOT)); }
    }
    // Hoops along the arc a ship flies at racing speed.
    for (const f of [0.24, 0.5, 0.76]) {
      const t = f * j.dur, i = (j.i0 + Math.round((t * 138) / td.ds)) % n;
      frameM(td, i, _m);
      const y = td.lift[j.i0] + j.up * t - 0.5 * j.g * t * t + 1;
      const g = new THREE.TorusGeometry(13, 0.22, 8, 56); g.translate(0, y, 0); g.applyMatrix4(_m); add(g, hoopMat);
    }
  }
  if (junk.length) add(mergeGeometries(junk), sunlitNone(deckTex));
  for (const d of td.feat.drops) signPanel(idxOf(d.s0) - (td.def.gp ? 6 : 40), 'HOLD ON');

  // ---------- race circuit dressing: start lights, grid boxes, kerbs, grandstands, pits, boards ----------
  const lamps = [];
  let crowdTex = null;
  if (td.def.gp) {
    frameM(td, 0, _m);
    box(metal, _m, 15, 2.5, 0.8, 0, 7.6, 0.4);
    for (let k = 0; k < 5; k++) {
      const m = new THREE.MeshBasicMaterial({ color: 0x1a0406 }), g = new THREE.CircleGeometry(0.95, 24);
      g.translate((k - 2) * 2.8, 7.6, 0.85); g.applyMatrix4(_m); add(g, m); lamps.push(m);
    }
    const white = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.95, 0.97, 1.0), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    const paintList = [];
    for (let k = 0; k < 10; k++) {
      const q = td.grid(k), at = td.index(q.dist);
      frameM(td, at, _m);
      const bar = (w, l, x, z) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); g.translate(q.d + x, 0.05, z); g.applyMatrix4(_m); paintList.push(g); };
      bar(5.4, 0.35, 0, -4.4); bar(0.3, 2.4, -2.55, -3.2); bar(0.3, 2.4, 2.55, -3.2);
    }
    add(mergeGeometries(paintList), white, 1);
    // Red and white kerbs on the inside of every real corner.
    const kerbTex = canvasTex(32, 64, (g, w, h) => { g.fillStyle = '#d81420'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f3f4f6'; g.fillRect(0, h / 2, w, h / 2); });
    kerbTex.anisotropy = aniso;
    const kerbs = [], K0 = 1 / 420;
    for (let i = 0; i < n; i++) if (Math.abs(td.kappa[i]) > K0 && !(Math.abs(td.kappa[(i + n - 1) % n]) > K0)) {
      let j = i; const sg = Math.sign(td.kappa[i]);
      while (j < i + n && Math.abs(td.kappa[j % n]) > K0 && Math.sign(td.kappa[j % n]) === sg) j++;
      if (j - i > 8) kerbs.push(strip(td, i, j, (q, o) => { const w = 2.5 * Math.min(1, (Math.abs(td.kappa[q]) / K0 - 1) * 1.6 + 0.05), e = hw[q] - 0.4; if (sg > 0) { o[0] = e - w; o[2] = e; } else { o[0] = -e; o[2] = -e + w; } o[1] = o[3] = 0.045; }, 5));
    }
    if (kerbs.length) add(mergeGeometries(kerbs), new THREE.MeshLambertMaterial({ map: kerbTex, emissive: 0xffffff, emissiveMap: kerbTex, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 1);
    // Grandstands full of people, and pit garages opposite the start.
    crowdTex = canvasTex(1024, 512, (g, w, h) => {
      const cr = rng(71), cols = ['#e8384a', '#ffd23c', '#3aa0ff', '#f4f6fa', '#ff8a2a', '#43c978', '#b05cff', '#1c2740', '#f2b8c6'], rows = 11;
      g.fillStyle = '#10141f'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < rows; y++) {
        const y0 = (y * h) / rows, rh = h / rows;
        g.fillStyle = y % 2 ? '#2b3448' : '#343f56'; g.fillRect(0, y0 + rh * 0.72, w, rh * 0.28);
        for (let x = 6; x < w; x += 17) if (cr() < 0.9) {
          const up = cr() * rh * 0.16;
          g.fillStyle = cols[Math.floor(cr() * cols.length)]; g.fillRect(x - 6, y0 + rh * 0.38 - up, 12, rh * 0.42);
          g.fillStyle = ['#f0c8a0', '#c68e62', '#7d5136', '#e6b48a'][Math.floor(cr() * 4)]; g.beginPath(); g.arc(x, y0 + rh * 0.27 - up, 5, 0, 7); g.fill();
        }
      }
    });
    crowdTex.anisotropy = aniso;
    const pitTex = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#d7dce6'; g.fillRect(0, 0, w, h); g.fillStyle = '#18202f'; g.fillRect(0, 0, w, h * 0.3);
      g.font = '800 46px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const cols = ['#e8384a', '#3aa0ff', '#ffb627', '#43c978', '#b05cff', '#ff7a2a'];
      for (let k = 0; k < 6; k++) { const x = (k * w) / 6; g.fillStyle = cols[k]; g.fillRect(x + 8, h * 0.3, w / 6 - 16, 12); g.fillStyle = '#0b0f18'; g.fillRect(x + 16, h * 0.4, w / 6 - 32, h * 0.6); g.fillStyle = 'rgba(255,240,205,.92)'; g.fillRect(x + 28, h * 0.45, w / 6 - 56, 12); g.fillStyle = '#eef3ff'; g.fillText(String(k + 1), x + w / 12, h * 0.16); }
    });
    const seats = [], pits = [];
    for (const q of td.stands) {
      frameM(td, q.i, _m);
      const sg = q.side, x0 = hw[q.i] + 8, L = 45;
      if (q.pit) {
        const g = new THREE.PlaneGeometry(L, 9); g.rotateY(-Math.PI / 2); g.translate(x0, 4.4, 0); g.applyMatrix4(_m); pits.push(g);
        box(metal, _m, 14, 9.4, L, x0 + 7.2, 4.4, 0); box(metal, _m, 17, 0.5, L + 1, x0 + 5.4, 9.4, 0); box(glow, _m, 0.2, 0.25, L, x0 - 3, 9.2, 0, WHITE);
        continue;
      }
      // The seats are one sloping picture; blocks underneath hold it up and a roof hangs over it.
      const g = new THREE.PlaneGeometry(L, 21); g.rotateX(-Math.PI / 2 + 0.6); g.rotateY(sg > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(sg * (x0 + 8.8), 8.6, 0); g.applyMatrix4(_m); seats.push(g);
      box(metal, _m, 0.6, 3.4, L, sg * (x0 - 0.2), 1.1, 0); box(metal, _m, 0.8, 18, L, sg * (x0 + 18.4), 8, 0); box(metal, _m, 19, 0.7, L, sg * (x0 + 9), -0.7, 0);
      box(metal, _m, 17, 0.45, L + 1, sg * (x0 + 11.5), 20.5, 0); box(glow, _m, 0.25, 0.3, L + 1, sg * (x0 + 3), 20.4, 0, HOT);
      for (const z of [-L / 2 + 1, L / 2 - 1]) box(metal, _m, 0.5, 21, 0.5, sg * (x0 + 17.5), 10, z);
    }
    if (seats.length) add(mergeGeometries(seats), new THREE.MeshLambertMaterial({ map: crowdTex, emissive: 0xffffff, emissiveMap: crowdTex, emissiveIntensity: 0.32, side: THREE.DoubleSide }));
    if (pits.length) add(mergeGeometries(pits), new THREE.MeshLambertMaterial({ map: pitTex, emissive: 0xffffff, emissiveMap: pitTex, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    // Boards along the barriers, with made-up space brands.
    const ads = ['ORBIT FUEL', 'NOVA TYRES', 'COMET ENERGY', 'ZERO G RACING', 'STARLANE', 'PULSAR AUDIO'], adCol = ['#0d1b3e', '#b3121f', '#0a5a3c', '#11131a', '#5a1a8a', '#b85a08'];
    const adTex = canvasTex(1024, 768, (g, w, h) => {
      g.font = '800 92px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ads.forEach((t, k) => { const y = k * 128; g.fillStyle = adCol[k]; g.fillRect(0, y, w, 128); g.fillStyle = '#fff'; g.fillRect(0, y + 6, w, 5); g.fillRect(0, y + 117, w, 5); g.fillText(t, w / 2, y + 68, w - 60); });
    });
    adTex.anisotropy = aniso;
    const boards = [];
    for (let i = 20, k = 0; i < n - 6; i += 27, k++) {
      if (nearGap(i, 16, 4)) continue;
      const sg = k % 2 ? 1 : -1, row = k % 6;
      frameM(td, i, _m);
      const g = new THREE.PlaneGeometry(15, 1.9), uv = g.attributes.uv;
      for (let q = 0; q < uv.count; q++) uv.setY(q, 1 - (row + 1 - uv.getY(q)) / 6);
      g.rotateY(sg > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(sg * (hw[i] + 2.5), 2.5, 0); g.applyMatrix4(_m); boards.push(g);
    }
    add(mergeGeometries(boards), new THREE.MeshLambertMaterial({ map: adTex, emissive: 0xffffff, emissiveMap: adTex, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  }
  // lit = how many red lights are on (0 to 5); go = all green.
  function lights(lit, go) { lamps.forEach((m, k) => { if (go) m.color.setRGB(0.2, 3.2, 0.7); else if (k < lit) m.color.setRGB(4.2, 0.12, 0.1); else m.color.setRGB(0.1, 0.015, 0.02); }); }

  // Checkpoint gates with a see-through light curtain.
  const scanTex = canvasTex(8, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#777' : '#fff'; g.fillRect(0, y, w, 3); } });
  scanTex.repeat.set(1, 3);
  const holoMat = additive(CYAN, scanTex, 0.16);
  const holo = [];
  for (const s of td.feat.checkpoints) {
    const i = idxOf(s);
    if (nearGap(i, 8, 90)) continue; // nothing stands in a flight path
    arch(i, 10.5, false);
    frameM(td, i, _m);
    const g = new THREE.PlaneGeometry(hw[i] * 2, 9.4); g.translate(0, 5, 0); g.applyMatrix4(_m); holo.push(g);
  }
  add(mergeGeometries(holo), holoMat, 3);

  // Arrow boards on the outside of sharp turns.
  const arrowTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffc13a'; g.lineWidth = 20; g.lineJoin = 'miter';
    for (let k = 0; k < 3; k++) { const x = 40 + k * 70; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 44, h / 2); g.lineTo(x, h - 18); g.stroke(); }
  });
  const signs = [];
  let sharp = false;
  for (let i = 0; i < n; i++) {
    const k = td.kappa[i], now = Math.abs(k) > 1 / 172;
    if (now && !sharp) {
      for (const off of [-24, -10, 4, 16]) {
        const j = (i + off + n) % n, right = k > 0;
        frameM(td, j, _m);
        const g = new THREE.PlaneGeometry(5.6, 2.8);
        if (!right) g.scale(-1, 1, 1);
        g.translate((right ? -1 : 1) * (hw[j] + 2.9), 3.4, 0); g.applyMatrix4(_m); signs.push(g);
        box(metal, _m, 0.3, 3.4, 0.3, (right ? -1 : 1) * (hw[j] + 2.9), 0.6, 0.1);
      }
    }
    sharp = now;
  }
  if (signs.length) add(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: arrowTex, color: new THREE.Color().setRGB(2.2, 2.2, 2.2), side: THREE.DoubleSide }));

  // ---------- island in the split section ----------
  let i0 = -1, i1 = -1;
  for (let i = 0; i < n; i++) if (td.isl[i] > 0) { if (i0 < 0) i0 = i; i1 = i; }
  if (i0 >= 0) {
    const isl = td.isl, top = (i) => Math.max(isl[i] - 0.45, 0);
    walls.push(
      strip(td, i0, i1, (i, o) => { o[0] = -isl[i]; o[1] = 0; o[2] = -top(i); o[3] = 1.4; }, wallLen),
      strip(td, i0, i1, (i, o) => { o[0] = -top(i); o[1] = 1.4; o[2] = top(i); o[3] = 1.4; }, wallLen),
      strip(td, i0, i1, (i, o) => { o[0] = top(i); o[1] = 1.4; o[2] = isl[i]; o[3] = 0; }, wallLen),
    );
    add(strip(td, i0, i1, (i, o) => { o[0] = -isl[i] - 0.8; o[1] = 0.04; o[2] = -isl[i] - 0.2; o[3] = 0.04; }, dashLen / 2), amberMat);
    add(strip(td, i0, i1, (i, o) => { o[0] = isl[i] + 0.2; o[1] = 0.04; o[2] = isl[i] + 0.8; o[3] = 0.04; }, dashLen / 2), amberMat);
    rails.push(paint(strip(td, i0, i1, (i, o) => { o[0] = -0.14; o[1] = 1.44; o[2] = 0.14; o[3] = 1.44; }, 1), [1.6, 0.8, 0.1]));
    const splitTex = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffc13a'; g.lineWidth = 18; g.lineJoin = 'miter';
      for (const dir of [-1, 1]) for (let k = 0; k < 2; k++) { const x = w / 2 + dir * (30 + k * 46); g.beginPath(); g.moveTo(x, 20); g.lineTo(x + dir * 40, h / 2); g.lineTo(x, h - 20); g.stroke(); }
    });
    for (const [i, face] of [[i0 - 2, 1], [i1 + 2, -1]]) {
      frameM(td, i, _m);
      box(metal, _m, 0.6, 7, 0.6, 0, 3.5, 0); box(glow, _m, 0.8, 0.5, 0.8, 0, 7.2, 0, AMBER);
      if (face > 0) { const g = new THREE.PlaneGeometry(6, 3); g.translate(0, 5, 0.4); g.applyMatrix4(_m); add(g, new THREE.MeshBasicMaterial({ map: splitTex, color: new THREE.Color().setRGB(2.2, 2.2, 2.2), side: THREE.DoubleSide })); }
    }
  }

  // ---------- boost pads and recharge strips ----------
  const chevTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0.1, '#fff'); gr.addColorStop(0.9, '#8fa6c8');
    g.fillStyle = gr; // one bold arrow per repeat, pointing the way the race goes
    g.beginPath(); g.moveTo(6, h * 0.62); g.lineTo(w / 2, h * 0.08); g.lineTo(w - 6, h * 0.62); g.lineTo(w - 6, h * 0.94); g.lineTo(w / 2, h * 0.42); g.lineTo(6, h * 0.94); g.fill();
  });
  const padMat = additive([0.55, 1.5, 3.0], chevTex, 0.95);
  const pads = td.feat.pads.map((p) => strip(td, Math.floor(p.s0 / td.ds), Math.ceil(p.s1 / td.ds), (i, o) => { o[0] = p.d0; o[1] = 0.05; o[2] = p.d1; o[3] = 0.05; }, 0, Math.max(3, Math.round((p.s1 - p.s0) / 5.5))));
  const padGlow = td.feat.pads.map((p) => strip(td, Math.floor(p.s0 / td.ds) - 2, Math.ceil(p.s1 / td.ds) + 2, (i, o) => { o[0] = p.d0 - 4; o[1] = 0.045; o[2] = p.d1 + 4; o[3] = 0.045; }, 0, 1));
  const poolTex = canvasTex(64, 64, (g) => { const q2 = g.createRadialGradient(32, 32, 0, 32, 32, 32); q2.addColorStop(0, '#fff'); q2.addColorStop(1, '#000'); g.fillStyle = q2; g.fillRect(0, 0, 64, 64); });
  add(mergeGeometries(padGlow), additive([0.05, 0.14, 0.75], poolTex, 0.9), 2);
  add(mergeGeometries(pads), padMat, 2);
  const rechTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#060606'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(27, 12, 10, 40); g.fillRect(12, 27, 40, 10);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
  });
  rechTex.repeat.set(2, 1);
  const rechMat = additive([0.2, 1.9, 0.9], rechTex, 0.7);
  const rech = td.feat.recharge.map((z) => strip(td, Math.floor(z.s0 / td.ds), Math.ceil(z.s1 / td.ds), (i, o) => { o[0] = z.d0; o[1] = 0.05; o[2] = z.d1; o[3] = 0.05; }, 0, Math.round((z.s1 - z.s0) / 4.5)));
  add(mergeGeometries(rech), rechMat, 2);

  // ---------- rocks on the road, with red warning beacons ----------
  const rockMat = rockMaterial();
  const rocks = new THREE.InstancedMesh(rockGeometry(7, 77), rockMat, td.feat.rocks.length);
  const beacons = [];
  const rnd = rng(5);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mm = new THREE.Matrix4();
  td.feat.rocks.forEach((rk, k) => {
    td.frame(rk.s, _P, null, _R, _N);
    _P.addScaledVector(_R, rk.d).addScaledVector(_N, rk.r * 0.42);
    q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6));
    mm.compose(_P, q, sc.set(rk.r * 0.92, rk.r * 0.8, rk.r * 0.92));
    rocks.setMatrixAt(k, mm);
    frameM(td, td.index(rk.s), _m);
    box(metal, _m, 0.14, rk.r * 1.5 + 2, 0.14, rk.d, rk.r * 0.75 + 1, 0);
    const b = new THREE.SphereGeometry(0.42, 10, 8); b.translate(rk.d, rk.r * 1.5 + 2.2, 0); b.applyMatrix4(_m); beacons.push(b);
  });
  rocks.instanceMatrix.needsUpdate = true; rocks.frustumCulled = false;
  group.add(rocks);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(mergeGeometries(beacons), beaconMat);

  // Drifting debris (moves across the road).
  const moverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1, emissive: new THREE.Color().setRGB(0.55, 0.16, 0.02) });
  const haloTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const movers = td.feat.movers.map((mv, k) => {
    const mesh = new THREE.Mesh(rockGeometry(5, 91 + k), moverMat);
    mesh.scale.setScalar(mv.r * 0.9);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color().setRGB(3, 1.1, 0.15), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    halo.scale.setScalar(4.4); mesh.add(halo);
    group.add(mesh);
    return { mv, mesh, spin: 0.6 + k * 0.25 };
  });

  // Energy barriers hanging from a low gantry.
  const barTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = '#fff'; g.fillRect(0, y, w, 5); g.fillStyle = '#888'; g.fillRect(0, y + 8, w, 2); }
    g.fillStyle = '#bbb'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
  });
  barTex.repeat.set(3, 1.5);
  const barMat = additive([3.2, 0.25, 0.75], barTex, 0.62);
  const bars = [];
  for (const b of td.feat.barriers) {
    const i = td.index(b.s);
    arch(i, 7, false);
    frameM(td, i, _m);
    const g = new THREE.PlaneGeometry(b.d1 - b.d0, 6.2); g.translate((b.d0 + b.d1) / 2, 3.3, 0); g.applyMatrix4(_m); bars.push(g);
    box(glow, _m, b.d1 - b.d0, 0.3, 0.4, (b.d0 + b.d1) / 2, 6.5, 0, [3.2, 0.3, 0.8]);
    box(glow, _m, 0.3, 6.4, 0.3, b.side < 0 ? b.d1 : b.d0, 3.3, 0, [3.2, 0.3, 0.8]);
  }
  add(mergeGeometries(bars), barMat, 3);

  add(mergeGeometries(walls), wallMat);
  add(mergeGeometries(metal), new THREE.MeshStandardMaterial({ color: 0x232a39, metalness: 0.85, roughness: 0.46, envMapIntensity: 0.9 }));
  add(mergeGeometries(glow), glowMat);
  add(mergeGeometries(rails), glowMat);

  // ---------- per-frame animation ----------
  function tick(time, simTime, sf = 0) {
    speed.value = Math.max(0, Math.min(0.88, (sf - 0.15) * 1.25)); deckMat.bumpScale = 1.2 - speed.value;
    chevTex.offset.y = -((time * 1.4) % 1);
    if (crowdTex) crowdTex.offset.y = 0.006 * Math.abs(Math.sin(time * 5.2));
    rampTex.offset.y = -((time * 1.6) % 1);
    barTex.offset.y = (time * 0.7) % 1;
    const pulse = 0.75 + 0.25 * Math.sin(time * 5);
    rechMat.opacity = 0.5 + 0.25 * pulse;
    holoMat.opacity = 0.11 + 0.06 * pulse;
    const blink = (time * 1.6) % 1 < 0.55 ? 3.6 : 0.5;
    beaconMat.color.setRGB(blink, blink * 0.08, blink * 0.06);
    for (const o of movers) {
      const d = td.moverD(o.mv, simTime);
      td.frame(o.mv.s, _P, null, _R, _N);
      o.mesh.position.copy(_P).addScaledVector(_R, d).addScaledVector(_N, o.mv.r * 0.75);
      o.mesh.rotation.set(time * o.spin, time * o.spin * 0.7, 0);
    }
  }
  tick(0, 0);
  return { group, tick, lights };
}
