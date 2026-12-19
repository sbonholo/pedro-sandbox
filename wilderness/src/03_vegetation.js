// ===================== SPATIAL GRID (colliders + interactables) =====================
const GRID_C = 8, GRID_N = WORLD / GRID_C;
const grid = new Array(GRID_N * GRID_N);
let gridStamp = 1;
function gcell(v) { return clamp(Math.floor((v + HALF) / GRID_C), 0, GRID_N - 1); }
function gridAdd(o) {
  const ext = o.ext || 0; o._cells = [];
  for (let j = gcell(o.z - ext); j <= gcell(o.z + ext); j++) for (let i = gcell(o.x - ext); i <= gcell(o.x + ext); i++) { const k = j * GRID_N + i; (grid[k] || (grid[k] = [])).push(o); o._cells.push(k); }
}
function gridRemove(o) { if (!o._cells) return; for (const k of o._cells) { const a = grid[k]; if (!a) continue; const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } o._cells = null; }
function gridQuery(x, z, r, out) {
  out.length = 0; const st = ++gridStamp;
  for (let j = gcell(z - r); j <= gcell(z + r); j++) for (let i = gcell(x - r); i <= gcell(x + r); i++) {
    const a = grid[j * GRID_N + i]; if (!a) continue; for (const o of a) { if (o._q === st) continue; o._q = st; out.push(o); }
  }
  return out;
}

// ===================== WIND / FOLIAGE SHADERS =====================
function addWind(mat, k = 1, flutter = 1, translucent = false) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: G.uniforms.uTime, uWind: G.uniforms.uWind, uWindDir: G.uniforms.uWindDir, uSunDir: G.uniforms.uSunDir, uSunCol: G.uniforms.uSunCol, uSnow: G.uniforms.uSnow, uNight: G.uniforms.uNight });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind; uniform vec2 uWindDir; varying float vUpN; varying vec3 vLP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip; float isc=1.; vec3 wl;
      #ifdef USE_INSTANCING
        ip=instanceMatrix[3].xyz; mat3 im=mat3(instanceMatrix); isc=length(im[0]); wl=transpose(im)*vec3(uWindDir.x,0.,uWindDir.y)/(isc*isc+1e-4);
      #else
        ip=modelMatrix[3].xyz; wl=transpose(mat3(modelMatrix))*vec3(uWindDir.x,0.,uWindDir.y);
      #endif
        float hf=max(transformed.y,0.)*isc; float ph=uTime*1.1+ip.x*.05+ip.z*.043;
        float g=(sin(ph)*.6+sin(ph*2.7+1.3)*.25+.6)*uWind;
        transformed+=wl*hf*hf*.0035*g*${k.toFixed(3)};
        transformed+=vec3(sin(uTime*5.3+position.x*3.+position.z*2.1+ip.x),sin(uTime*4.1+position.y*3.+ip.z)*.5,cos(uTime*5.7+position.z*3.))*.03*${flutter.toFixed(3)}*uWind*smoothstep(.4,2.5,hf)/max(isc,.2);
        vUpN=objectNormal.y; vLP=position; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE_GLSL + 'uniform vec3 uSunDir,uSunCol; uniform float uSnow,uNight; varying float vUpN; varying vec3 vLP;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (translucent ? 'diffuseColor.rgb*=.72+.5*vnoise(vLP.xz*2.6+vLP.y*1.9)*vnoise(vLP.zy*1.3+3.);' : '') + '\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),uSnow*smoothstep(.2,.7,vUpN)*.85);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (translucent ? `{ vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float bl=pow(max(dot(-normalize(vViewPosition),sv),0.),5.);
         totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*(bl*.9+.07)*(1.-uNight); }` : ''));
  };
  mat.customProgramCacheKey = () => 'wind' + k + '_' + flutter + translucent;
  return mat;
}

// ===================== PROCEDURAL TEXTURES =====================
function barkTextures(base, light, birch = false) {
  const w = 128, h = 256; const hf = (x, y) => birch ? (N1(x / 40, y / 6) > .55 ? 0 : 1) * .6 + N2(x / 5, y / 30) * .2 : Math.abs(N1(x / 10, y / 60)) * .8 + N2(x / 3, y / 9) * .25;
  const map = canvasTex(w, h, (g) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = hf(x, y); const i = (y * w + x) * 4; let t = clamp(v, 0, 1);
      let r, gg, b;
      if (birch) { const dark = N1(x / 22, y / 3.5) > .62 && N1(x / 7 + 3, y / 9) > .1 ? .2 : 1; r = .8 + t * .17; gg = r * .97; b = r * .92; if (dark < 1) { r = .16; gg = .15; b = .14; } }
      else { r = lerp(base[0], light[0], t); gg = lerp(base[1], light[1], t); b = lerp(base[2], light[2], t); }
      im.data[i] = r * 255; im.data[i + 1] = gg * 255; im.data[i + 2] = b * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  const nrm = heightToNormalTex(w, h, hf, 3);
  return { map, nrm };
}

// ===================== GEOMETRY BUILDERS =====================
function cylAlong(r0, r1, len, rs = 7, hs = 3, open = true) { const g = new THREE.CylinderGeometry(r1, r0, len, rs, hs, open); g.translate(0, len / 2, 0); return g; }
function placeBranch(g, tilt, yaw, x, y, z) { g.rotateZ(-tilt); g.rotateY(yaw); g.translate(x, y, z); return g; }
function finishFoliage(geo, cx, cy, cz, y0, y1, maxR, normalBlend = .65, dark = .5) {
  const P = geo.attributes.position, Nn = geo.attributes.normal; const col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) - cx, y = P.getY(i) - cy, z = P.getZ(i) - cz; const l = Math.hypot(x, y, z) || 1;
    const nx = lerp(Nn.getX(i), x / l, normalBlend), ny = lerp(Nn.getY(i), y / l, normalBlend), nz = lerp(Nn.getZ(i), z / l, normalBlend); const nl = Math.hypot(nx, ny, nz);
    Nn.setXYZ(i, nx / nl, ny / nl, nz / nl);
    const ao = (dark + (1 - dark) * smoothstep(y0, y1, P.getY(i))) * (.72 + .28 * clamp(l / maxR, 0, 1)) * (1 + N3(P.getX(i) * 1.7, P.getZ(i) * 1.7 + P.getY(i)) * .1);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = ao;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}
function blob(r, detail, x, y, z, seed, squash = .85) { const g = weld(new THREE.IcosahedronGeometry(r, detail)); noisify(g, r * .28, 1.1 / r, seed, 1); g.scale(1, squash, 1); g.translate(x, y, z); return g; }

function makeOak(seed, giant = false) {
  const rnd = mulberry32(seed); const H = (giant ? 6.5 : 4.4) + rnd() * 1.3; const R0 = giant ? .95 : .5;
  const trunk = new THREE.CylinderGeometry(R0 * .55, R0, H, 14, 10, true); trunk.translate(0, H / 2, 0);
  const P = trunk.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const th = Math.atan2(z, x); const t = y / H;
    const flare = 1 + Math.pow(Math.max(0, 1 - y / (giant ? 2.2 : 1.3)), 2) * (.8 + .6 * Math.cos(th * 5 + seed));
    const nn = 1 + N3(th * 2.2, y * 1.1 + seed) * .09;
    P.setXYZ(i, x * flare * nn + Math.sin(t * 2 + seed) * .3 * t, y, z * flare * nn + Math.cos(t * 1.7 + seed * 2) * .25 * t);
  }
  trunk.computeVertexNormals(); shadeByHeight(trunk, new THREE.Color(.42, .42, .42), new THREE.Color(1, 1, 1), 0, 2.4);
  const tparts = [trunk], leaves = [];
  const nb = 4 + (rnd() * 2 | 0) + (giant ? 2 : 0);
  const topX = Math.sin(2 + seed) * .3, topZ = Math.cos(1.7 + seed * 2) * .25;
  for (let k = 0; k < nb; k++) {
    const yaw = k / nb * TAU + rnd() * .6, tilt = .65 + rnd() * .4, L = (giant ? 3.6 : 2.1) + rnd() * 1.3, y0 = H * (.6 + rnd() * .3);
    const b = cylAlong(R0 * .34, R0 * .12, L, 6, 2); placeBranch(b, tilt, yaw, topX * .8, y0, topZ * .8); shadeByHeight(b, new THREE.Color(.8, .8, .8), new THREE.Color(1, 1, 1), 0, 9); tparts.push(b);
    const ex = topX + Math.cos(yaw) * Math.sin(tilt) * L, ez = topZ - Math.sin(yaw) * Math.sin(tilt) * L, ey = y0 + Math.cos(tilt) * L;
    const r = (giant ? 2.6 : 1.55) + rnd() * .7; leaves.push(blob(r, giant ? 2 : 1, ex, ey + r * .25, ez, seed + k * 7));
  }
  const cy = H + (giant ? 2.6 : 1.4); const cr = giant ? 3.6 : 2.3;
  leaves.push(blob(cr, 1, topX, cy, topZ, seed + 99));
  for (let k = 0; k < 3; k++) { const a = rnd() * TAU; leaves.push(blob(cr * .75, 1, topX + Math.cos(a) * cr * .7, cy - .4 + rnd(), topZ + Math.sin(a) * cr * .7, seed + 40 + k)); }
  const lg = mergeGeos(leaves); lg.computeBoundingBox(); const bb = lg.boundingBox;
  finishFoliage(lg, topX, cy - .5, topZ, bb.min.y, bb.max.y, (bb.max.x - bb.min.x) * .5, .65, .42);
  return { trunk: mergeGeos(tparts), leaves: lg, r: R0 * .85, h: bb.max.y };
}
function makePine(seed) {
  const rnd = mulberry32(seed); const H = 9 + rnd() * 3;
  const trunk = cylAlong(.36, .07, H, 9, 4); shadeByHeight(trunk, new THREE.Color(.5, .5, .5), new THREE.Color(1, 1, 1), 0, 2);
  const tiers = []; const nT = 6;
  for (let k = 0; k < nT; k++) {
    const t = k / (nT - 1), y = 2.1 + t * (H - 2.6), r = lerp(2.7, .55, t) * (.9 + rnd() * .2), hh = lerp(2.8, 1.6, t);
    const c = new THREE.ConeGeometry(r, hh, 11, 3, true); const P = c.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const vy = P.getY(i), x = P.getX(i), z = P.getZ(i); const bot = vy < -hh * .45; const th = Math.atan2(z, x);
      const j = 1 + N3(th * 3 + k, seed) * .14 + (bot ? Math.sin(th * 11 + k) * .07 : 0);
      P.setXYZ(i, x * j, vy - (bot ? (.25 + .2 * Math.abs(Math.sin(th * 5.5 + k))) : 0), z * j);
    }
    c.computeVertexNormals(); c.translate(0, y + hh / 2, 0); tiers.push(c);
  }
  const lg = mergeGeos(tiers); finishFoliage(lg, 0, H * .5, 0, 1.5, H + 1, 2.6, .35, .45);
  return { trunk: mergeGeos([trunk]), leaves: lg, r: .38, h: H + 1 };
}
function makeBirch(seed) {
  const rnd = mulberry32(seed); const H = 6.5 + rnd() * 1.5; const lean = (rnd() - .5) * .12;
  const trunk = cylAlong(.24, .1, H, 8, 6); trunk.rotateZ(lean); shadeByHeight(trunk, new THREE.Color(.6, .6, .6), new THREE.Color(1, 1, 1), 0, 1.5);
  const leaves = []; const tx = Math.sin(lean) * -H;
  for (let k = 0; k < 7; k++) { const t = k / 6; const y = H * (.5 + t * .5); const a = rnd() * TAU, rr = (1 - t) * 1.2 + .3; const r = .9 + rnd() * .5;
    leaves.push(blob(r, 1, tx * (y / H) + Math.cos(a) * rr, y, Math.sin(a) * rr, seed + k * 3, .9)); }
  const lg = mergeGeos(leaves); lg.computeBoundingBox(); finishFoliage(lg, tx * .8, H * .75, 0, H * .45, H + 1.4, 2, .6, .5);
  return { trunk: mergeGeos([trunk]), leaves: lg, r: .24, h: H + 1.4 };
}
function makeDead(seed) {
  const rnd = mulberry32(seed); const H = 5 + rnd() * 2; const parts = [cylAlong(.4, .12, H, 8, 5)];
  for (let k = 0; k < 5; k++) { const L = 1 + rnd() * 1.8; const b = cylAlong(.12, .03, L, 5, 1); placeBranch(b, .6 + rnd() * .6, rnd() * TAU, 0, H * (.45 + rnd() * .5), 0); parts.push(b); }
  const g = mergeGeos(parts); noisify(g, .05, 2, seed); shadeByHeight(g, new THREE.Color(.45, .45, .45), new THREE.Color(.85, .85, .85), 0, 2); return { trunk: g, leaves: null, r: .38, h: H };
}
function makeBush(seed, r = .7) {
  const rnd = mulberry32(seed); const bl = [];
  for (let k = 0; k < 4; k++) { const a = rnd() * TAU, d = rnd() * r * .7; bl.push(blob(r * (.55 + rnd() * .35), 1, Math.cos(a) * d, r * .55 + rnd() * r * .3, Math.sin(a) * d, seed + k, .8)); }
  const g = mergeGeos(bl); finishFoliage(g, 0, r * .4, 0, 0, r * 1.4, r, .7, .45); return g;
}
function makeFern(seed) {
  const rnd = mulberry32(seed); const verts = [], idx = [], cols = [];
  const nF = 7;
  for (let f = 0; f < nF; f++) {
    const yaw = f / nF * TAU + rnd() * .4, L = .7 + rnd() * .45, segs = 7, base = verts.length / 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, d = t * L, y = Math.sin(t * 2.3) * .45 * L - t * t * .25, w = Math.sin(t * Math.PI) * .16 * (1 - t * .3);
      const cx = Math.cos(yaw), cz = Math.sin(yaw);
      verts.push(cx * d - cz * w, y, cz * d + cx * w, cx * d + cz * w, y, cz * d - cx * w, cx * (d + .03), y + .03, cz * (d + .03));
      const c = .5 + t * .5; cols.push(c, c, c, c, c, c, c * 1.1, c * 1.1, c * 1.1);
      if (s < segs) { const a = base + s * 3, b = a + 3; idx.push(a, b, a + 2, a + 2, b, a + 1, a, a + 2, b + 2, b + 2, a + 2, b + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  const Nn = g.attributes.normal; for (let i = 0; i < Nn.count; i++) Nn.setXYZ(i, Nn.getX(i) * .3, 1, Nn.getZ(i) * .3); g.normalizeNormals?.(); return g;
}
function makeFlower() {
  const stem = cylAlong(.012, .008, .4, 4, 1); shadeByHeight(stem, new THREE.Color(.15, .35, .08), new THREE.Color(.2, .45, .1), 0, .4);
  const petals = new THREE.IcosahedronGeometry(.07, 0); petals.scale(1.4, .5, 1.4); petals.translate(0, .42, 0);
  const center = new THREE.IcosahedronGeometry(.03, 0); center.translate(0, .45, 0);
  const leaf = new THREE.PlaneGeometry(.06, .16); leaf.rotateX(-.9); leaf.translate(.03, .12, .05);
  return mergeGeos([{ geo: stem }, { geo: petals, color: new THREE.Color(1, 1, 1) }, { geo: center, color: new THREE.Color(1, .85, .3) }, { geo: leaf, color: new THREE.Color(.2, .42, .1) }]);
}
function makeRock(seed, mossy = true) {
  const g = weld(new THREE.IcosahedronGeometry(1, 2)); noisify(g, .32, 1.3, seed * 3.1); g.scale(1, .68, 1.05); g.translate(0, .25, 0); g.computeVertexNormals();
  const P = g.attributes.position, Nn = g.attributes.normal; const col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const n = .75 + N1(P.getX(i) * 3 + seed, P.getZ(i) * 3 + P.getY(i) * 2) * .2; const m = mossy ? smoothstep(.45, .8, Nn.getY(i) + N2(P.getX(i) * 2, P.getZ(i) * 2) * .25) : 0;
    col[i * 3] = lerp(.52 * n, .18, m); col[i * 3 + 1] = lerp(.5 * n, .32, m); col[i * 3 + 2] = lerp(.47 * n, .1, m); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
function makeGrassClump(blades = 7) {
  const verts = [], uvs = [], idx = []; const rnd = mulberry32(77);
  for (let b = 0; b < blades; b++) {
    const a = rnd() * TAU, d = rnd() * .22, ox = Math.cos(a) * d, oz = Math.sin(a) * d, yaw = rnd() * TAU, h = .55 + rnd() * .5, w = .045 + rnd() * .025, bend = .15 + rnd() * .3;
    const cx = Math.cos(yaw), cz = Math.sin(yaw), base = verts.length / 3, segs = 4;
    for (let s = 0; s <= segs; s++) { const t = s / segs, y = t * h, ww = w * (1 - t * .92), fwd = t * t * bend;
      verts.push(ox - cz * ww + cx * fwd, y, oz + cx * ww + cz * fwd, ox + cz * ww + cx * fwd, y, oz - cx * ww + cz * fwd); uvs.push(0, t, 1, t);
      if (s < segs) { const i0 = base + s * 2; idx.push(i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const n = new Float32Array(verts.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(idx); return g;
}

// ===================== INSTANCED SCATTER WITH CHUNKS =====================
const CHUNKS = [];
class Scatter {
  constructor(name, parts, chunk = 100, drawMul = 1) { this.name = name; this.parts = parts; this.chunk = chunk; this.drawMul = drawMul; this.items = []; }
  add(x, y, z, ry, s, color, data) { const it = Object.assign({ i: this.items.length, x, y, z, ry, s, k: 1, color, alive: true, sc: this }, data); this.items.push(it); return it; }
  build() {
    const buckets = new Map(), C = this.chunk;
    for (const it of this.items) { const key = Math.floor((it.x + HALF) / C) + ',' + Math.floor((it.z + HALF) / C); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(it); }
    for (const [key, list] of buckets) {
      const [ci, cj] = key.split(',').map(Number);
      const ch = { x: -HALF + (ci + .5) * C, z: -HALF + (cj + .5) * C, r: C * .75, meshes: [], drawMul: this.drawMul };
      for (const p of this.parts) {
        const m = new THREE.InstancedMesh(p.geo, p.mat, list.length); m.castShadow = !!p.shadow; m.receiveShadow = p.receive !== false;
        list.forEach((it, li) => { it.mi = li; it.ch = ch; this.writeMatrix(m, it); if (it.color && p.color !== false) m.setColorAt(li, p.colorFn ? p.colorFn(it.color) : it.color); });
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.computeBoundingSphere(); m.frustumCulled = true; ch.meshes.push(m); G.scene.add(m);
      }
      CHUNKS.push(ch);
    }
  }
  writeMatrix(m, it) { const s = it.alive ? it.s * it.k : 0; _m1.compose(_v1.set(it.x, it.y, it.z), _q1.setFromAxisAngle(UP, it.ry), _v2.set(s, s, s)); m.setMatrixAt(it.mi, _m1); }
  refresh(it) { for (const m of it.ch.meshes) { this.writeMatrix(m, it); m.instanceMatrix.needsUpdate = true; } }
}
function updateChunks(cx, cz) {
  const dd = Q().draw;
  for (const ch of CHUNKS) { const d = Math.hypot(ch.x - cx, ch.z - cz) - ch.r; const v = d < dd * ch.drawMul; for (const m of ch.meshes) m.visible = v; }
}

// ===================== VEGETATION + RESOURCES =====================
const RES = { trees: [], rocks: [], bushes: [], pickups: [] };
const VEG = {};
let leafMat, barkMat, birchMat, pineBarkMat, grassMat, fernMat, rockMat, flowerMat, plantMat;
function isBlocked(x, z, extra = 0) {
  for (const L of LANDMARKS) { if (L.id === 'lake' || L.id === 'marsh') continue; const r = (L.flat || L.r) + extra; if ((x - L.x) ** 2 + (z - L.z) ** 2 < r * r) return true; }
  return false;
}
async function buildVegetation(progress) {
  leafMat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }), 1, 1, true);
  const ob = barkTextures([.17, .12, .08], [.42, .33, .24]); barkMat = addWind(new THREE.MeshStandardMaterial({ map: ob.map, normalMap: ob.nrm, vertexColors: true, roughness: .95 }), 1, 0);
  const bb = barkTextures(0, 0, true); birchMat = addWind(new THREE.MeshStandardMaterial({ map: bb.map, normalMap: bb.nrm, vertexColors: true, roughness: .8 }), 1, 0);
  const pb = barkTextures([.2, .13, .09], [.38, .26, .18]); pineBarkMat = addWind(new THREE.MeshStandardMaterial({ map: pb.map, normalMap: pb.nrm, vertexColors: true, roughness: .95 }), 1, 0);
  [ob, bb, pb].forEach(t => { t.map.repeat.set(2, 3); t.nrm.repeat.set(2, 3); });
  fernMat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), 6, 1.5, true);
  flowerMat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }), 10, 2);
  plantMat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), 6, 1.5, true);
  rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: false });
  rockMat.onBeforeCompile = (sh) => { sh.uniforms.uSnow = G.uniforms.uSnow; sh.uniforms.uWet = G.uniforms.uWet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUpN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUpN=objectNormal.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow,uWet; varying float vUpN;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.6,uWet); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.97),uSnow*smoothstep(.3,.7,vUpN));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,uWet);'); };

  // geometry variants
  const oakA = makeOak(11), oakB = makeOak(23), giant = makeOak(71, true), pineA = makePine(5), pineB = makePine(9), birch = makeBirch(3), dead = makeDead(13);
  const T = (g, bark) => [{ geo: g.trunk, mat: bark, shadow: true, color: false }, ...(g.leaves ? [{ geo: g.leaves, mat: leafMat, shadow: true }] : [])];
  VEG.oakA = new Scatter('oakA', T(oakA, barkMat), 200); VEG.oakB = new Scatter('oakB', T(oakB, barkMat), 200); VEG.giant = new Scatter('giant', T(giant, barkMat), 200, 1.3);
  VEG.pineA = new Scatter('pineA', T(pineA, pineBarkMat), 200); VEG.pineB = new Scatter('pineB', T(pineB, pineBarkMat), 200);
  VEG.birch = new Scatter('birch', T(birch, birchMat), 200); VEG.dead = new Scatter('dead', T(dead, barkMat), 200);
  const TD = { oakA, oakB, giant, pineA, pineB, birch, dead };
  progress(.3); await yieldFrame();

  const rnd = mulberry32(2024);
  const hueOak = [new THREE.Color(.36, .6, .16), new THREE.Color(.3, .55, .14), new THREE.Color(.42, .62, .18), new THREE.Color(.28, .5, .17)];
  const huePine = [new THREE.Color(.18, .36, .2), new THREE.Color(.16, .32, .19), new THREE.Color(.2, .4, .22)];
  const hueBirch = [new THREE.Color(.55, .7, .22), new THREE.Color(.62, .68, .2)];
  const autumn = [new THREE.Color(.75, .45, .12), new THREE.Color(.8, .6, .15)];
  const nrm = new THREE.Vector3();
  // ---- Trees ----
  const step = 6.2;
  for (let z = -BOUND; z < BOUND; z += step) {
    for (let x = -BOUND; x < BOUND; x += step) {
      const px = x + (rnd() - .5) * step * .9, pz = z + (rnd() - .5) * step * .9;
      const h = getH(px, pz); if (waterDepth(px, pz) > -.6) continue; if (isBlocked(px, pz, 3)) continue; if (trailMask(px, pz) > .2) continue;
      getNormal(px, pz, nrm); if (nrm.y < .78) continue;
      if (Math.hypot(px - SPAWN.x, pz - SPAWN.z) < 14) continue;
      const forest = smoothstep(-.15, .35, fbm(px * .0065 + 50, pz * .0065 - 20, 3)) * .85 + .1;
      const alpine = clamp(smoothstep(-80, -110, pz) * .7 + smoothstep(22, 45, h) * .8, 0, 1);
      const ancient = smoothstep(.15, .45, fbm(px * .004 - 90, pz * .004 + 30, 2)) * (1 - alpine);
      let p = forest * (.42 + ancient * .25); if (h > 58) p *= .2;
      if (rnd() > p) continue;
      const r2 = rnd(); let kind;
      if (ancient > .5 && rnd() < .035) kind = 'giant';
      else if (r2 < .03) kind = 'dead';
      else if (rnd() < alpine * .9 + .12) kind = rnd() < .5 ? 'pineA' : 'pineB';
      else if (rnd() < .14 + (waterDepth(px, pz) > -6 ? .3 : 0)) kind = 'birch';
      else kind = rnd() < .5 ? 'oakA' : 'oakB';
      const s = kind === 'giant' ? 1.7 + rnd() * .5 : (.8 + rnd() * .45) * (1 + ancient * .25);
      let col = kind.startsWith('pine') ? huePine[rnd() * 3 | 0] : kind === 'birch' ? hueBirch[rnd() * 2 | 0] : hueOak[rnd() * 4 | 0];
      if (!kind.startsWith('pine') && rnd() < .05) col = autumn[rnd() * 2 | 0];
      col = col.clone().multiplyScalar(.9 + rnd() * .2);
      const td = TD[kind];
      const it = VEG[kind].add(px, h - .15, pz, rnd() * TAU, s, col, { kind: 'tree', tk: kind, r: td.r * s, hp: kind === 'giant' ? 14 : kind === 'dead' ? 3 : 6, wood: kind === 'giant' ? 10 : kind === 'dead' ? 2 : 4, height: td.h * s });
      it.solid = true; it.maxHp = it.hp; RES.trees.push(it); it.rid = RES.trees.length - 1; gridAdd(it);
    }
    if (((z + BOUND) / step | 0) % 12 === 0) { progress(.3 + (z + BOUND) / (2 * BOUND) * .3); await yieldFrame(); }
  }
  VEG.treeDefs = TD;
  for (const k of ['oakA', 'oakB', 'giant', 'pineA', 'pineB', 'birch', 'dead']) VEG[k].build();
  // stumps (global pool)
  const stumpG = cylAlong(.5, .42, .5, 10, 1, false); shadeByHeight(stumpG, new THREE.Color(.6, .6, .6), new THREE.Color(1, 1, 1), 0, .5);
  VEG.stumps = new THREE.InstancedMesh(stumpG, barkMat, 500); VEG.stumps.count = 0; VEG.stumps.castShadow = true; VEG.stumps.frustumCulled = false; G.scene.add(VEG.stumps); VEG.stumpList = [];
  progress(.62); await yieldFrame();

  // ---- Undergrowth & resources ----
  const bushG = makeBush(3), bushG2 = makeBush(8, .9), fernG = makeFern(4), flowerG = makeFlower();
  VEG.bush = new Scatter('bush', [{ geo: bushG, mat: leafMat, shadow: true }], 100, .6); VEG.bush2 = new Scatter('bush2', [{ geo: bushG2, mat: leafMat, shadow: true }], 100, .6);
  VEG.fern = new Scatter('fern', [{ geo: fernG, mat: fernMat }], 100, .45); VEG.flower = new Scatter('flower', [{ geo: flowerG, mat: flowerMat }], 100, .4);
  // berry bushes (interactive)
  const berryG = mergeGeos(Array.from({ length: 14 }, (_, k) => { const a = k * 2.4, r = .35 + (k % 3) * .12; const g = new THREE.IcosahedronGeometry(.07, 1); g.translate(Math.cos(a) * r, .45 + (k % 4) * .14, Math.sin(a) * r); return g; }));
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xb01830, roughness: .35 });
  VEG.berry = new Scatter('berry', [{ geo: makeBush(31, .65), mat: leafMat, shadow: true }, { geo: berryG, mat: berryMat, color: false }], 100, .6);
  // rocks (minable)
  const rockGs = [makeRock(1), makeRock(2), makeRock(3, false)];
  VEG.rocks = rockGs.map((g, i) => new Scatter('rock' + i, [{ geo: g, mat: rockMat, shadow: true }], 100, .9));
  // pickups
  const stickG = mergeGeos([xf(cylAlong(.03, .022, 1.1, 5, 2), 0, .04, 0, 0, 0, Math.PI / 2), xf(cylAlong(.018, .01, .35, 4, 1), .2, .04, 0, 0, .7, Math.PI / 2.4)]); shadeByHeight(stickG, new THREE.Color(.42, .3, .18), new THREE.Color(.5, .36, .22), 0, .1);
  const stoneG = makeRock(9, false); stoneG.scale(.18, .18, .18);
  const flintG = new THREE.OctahedronGeometry(.13, 0); flintG.scale(1, .55, 1.3); flintG.translate(0, .05, 0); const flintC = new Float32Array(flintG.attributes.position.count * 3).fill(.18); flintG.setAttribute('color', new THREE.BufferAttribute(flintC, 3));
  const fiberG = (() => { const g = makeGrassClump(11); g.scale(1.3, 1.5, 1.3); const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const t = g.attributes.uv.getY(i); c[i * 3] = .35 + t * .45; c[i * 3 + 1] = .45 + t * .35; c[i * 3 + 2] = .12; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const herbLeaf = xf(makeFern(9), 0, 0, 0, 0, 0, 0, .45); herbLeaf.deleteAttribute('color');
  const herbG = mergeGeos([{ geo: herbLeaf, color: new THREE.Color(.22, .45, .16) }, ...Array.from({ length: 5 }, (_, k) => ({ geo: xf(new THREE.IcosahedronGeometry(.05, 0), Math.cos(k * 1.3) * .15, .3 + k * .02, Math.sin(k * 1.3) * .15), color: new THREE.Color(.62, .35, .85) }))]);
  const mushG = mergeGeos([{ geo: cylAlong(.035, .03, .12, 6, 1), color: new THREE.Color(.92, .88, .8) }, { geo: xf(new THREE.SphereGeometry(.09, 9, 5, 0, TAU, 0, Math.PI / 2), 0, .1, 0, 0, 0, 0, 1, .7, 1), color: new THREE.Color(1, 1, 1) }]);
  const pk = (name, geo, mat, dm = .35) => new Scatter(name, [{ geo, mat, shadow: false }], 100, dm);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  VEG.stick = pk('stick', stickG, solidMat); VEG.stone = pk('stone', stoneG, rockMat); VEG.flint = pk('flint', flintG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }));
  VEG.fiber = pk('fiber', fiberG, plantMat, .5); VEG.herb = pk('herb', herbG, plantMat); VEG.mush = pk('mush', mushG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }));
  const mushCols = { brown: new THREE.Color(.55, .38, .22), red: new THREE.Color(.85, .12, .1) };
  const flowerCols = [new THREE.Color(.95, .95, .9), new THREE.Color(.95, .8, .2), new THREE.Color(.75, .45, .95), new THREE.Color(.95, .45, .55), new THREE.Color(.4, .6, 1)];
  let lastY = 0;
  const N = 9000;
  for (let n = 0; n < N; n++) {
    const px = (rnd() * 2 - 1) * BOUND, pz = (rnd() * 2 - 1) * BOUND; const h = getH(px, pz);
    const wd = waterDepth(px, pz); if (wd > -.15) continue; if (isBlocked(px, pz, 1)) continue; getNormal(px, pz, nrm); if (nrm.y < .8) continue;
    const tm = trailMask(px, pz); if (tm > .3) continue;
    const forest = smoothstep(-.15, .35, fbm(px * .0065 + 50, pz * .0065 - 20, 3)); const r = rnd();
    const ry = rnd() * TAU;
    if (h > 55) { if (r < .2) VEG.rocks[2].add(px, h - .3, pz, ry, .5 + rnd(), null); continue; }
    if (r < .17) (rnd() < .5 ? VEG.bush : VEG.bush2).add(px, h - .1, pz, ry, .7 + rnd() * .7, hueOak[rnd() * 4 | 0].clone().multiplyScalar(.85 + rnd() * .3));
    else if (r < .37) { if (forest > .3) VEG.fern.add(px, h, pz, ry, .8 + rnd() * .7, huePine[0].clone().lerp(hueOak[2], rnd())); }
    else if (r < .58) { if (forest < .6) for (let f = 0; f < 4; f++) { const fx = px + (rnd() - .5) * 3, fz = pz + (rnd() - .5) * 3; VEG.flower.add(fx, getH(fx, fz), fz, rnd() * TAU, .7 + rnd() * .6, flowerCols[n % 5]); } }
    else if (r < .6) { const it = VEG.berry.add(px, h - .05, pz, ry, .9 + rnd() * .3, hueOak[1].clone(), { kind: 'bush', r: .5 }); RES.bushes.push(it); it.rid = RES.bushes.length - 1; it.solid = false; gridAdd(it); }
    else if (r < .66) { const v = rnd() * 3 | 0; const s = v === 2 ? .5 + rnd() * .6 : .55 + rnd() * 1.5; const it = VEG.rocks[v].add(px, h - .15 * s, pz, ry, s, null, { kind: 'rock', r: s * .92, hp: Math.ceil(2 + s * 3), maxHp: 0, solid: s > .7, ore: false }); it.maxHp = it.hp; RES.rocks.push(it); it.rid = RES.rocks.length - 1; gridAdd(it); }
    else if (r < .71) addPickup(VEG.stick, 'stick', px, h, pz, ry);
    else if (r < .75) addPickup(VEG.stone, 'stone', px, h, pz, ry);
    else if (r < .765) addPickup(VEG.flint, 'flint', px, h, pz, ry);
    else if (r < .81) { if (forest < .7) addPickup(VEG.fiber, 'fiber', px, h - .02, pz, ry, .9 + rnd() * .3); }
    else if (r < .825) { if (wd > -5 || forest > .5) addPickup(VEG.herb, 'herb', px, h, pz, ry, 1.1); }
    else if (r < .85) { if (forest > .35) { const red = rnd() < .3; addPickup(VEG.mush, red ? 'mushred' : 'mushroom', px, h - .01, pz, ry, .9 + rnd() * .5, red ? mushCols.red : mushCols.brown); } }
    if (n % 1500 === 0) { progress(.62 + n / N * .3); await yieldFrame(); }
  }
  // starter guarantees near spawn
  const sp = [[3, 2, 'stick'], [-3, 4, 'stick'], [5, -3, 'stick'], [-6, -2, 'stone'], [6, 5, 'stone'], [-4, 7, 'stone'], [8, 1, 'fiber'], [-8, 3, 'fiber'], [1, 9, 'fiber'], [9, -6, 'flint']];
  for (const [dx, dz, k] of sp) { const x = SPAWN.x + dx * 1.3, z = SPAWN.z + dz * 1.3; addPickup(VEG[k], k, x, getH(x, z), z, dx); }
  const ns = { stick: 0 }; void ns; void lastY;
  for (const k of ['bush', 'bush2', 'fern', 'flower', 'berry', 'stick', 'stone', 'flint', 'fiber', 'herb', 'mush']) VEG[k].build();
  VEG.rocks.forEach(r => r.build());
  progress(.95);
}
function addPickup(sc, kind, x, y, z, ry, s = 1, color) { const it = sc.add(x, y, z, ry, s, color || null, { kind: 'pickup', item: kind, r: .4 }); RES.pickups.push(it); it.rid = RES.pickups.length - 1; gridAdd(it); return it; }
function hideRes(it, respawnDays) { it.alive = false; it.respawn = worldTime() + respawnDays; it.sc.refresh(it); }
function showRes(it) { it.alive = true; it.k = 1; it.respawn = 0; if (it.kind === 'rock') it.hp = it.maxHp; if (it.kind === 'tree') it.hp = it.maxHp || it.hp; it.sc.refresh(it); }
function addStump(it) { const i = VEG.stumpList.length < 500 ? VEG.stumpList.length : 0; VEG.stumpList[i] = it; it.stump = i; _m1.compose(_v1.set(it.x, it.y, it.z), _q1.identity(), _v2.set(it.s * (it.r / it.s) * 1.6, it.s * .9, it.s * (it.r / it.s) * 1.6)); VEG.stumps.setMatrixAt(i, _m1); VEG.stumps.count = Math.max(VEG.stumps.count, i + 1); VEG.stumps.instanceMatrix.needsUpdate = true; }
function removeStump(it) { if (it.stump == null) return; _m1.makeScale(0, 0, 0); VEG.stumps.setMatrixAt(it.stump, _m1); VEG.stumps.instanceMatrix.needsUpdate = true; VEG.stumpList[it.stump] = null; it.stump = null; }
function respawnTick() {
  const now = worldTime(); const p = PL.pos;
  for (const list of [RES.trees, RES.rocks, RES.bushes, RES.pickups]) for (const it of list) {
    if (it.alive && !it.picked || !it.respawn || it.respawn > now) continue;
    if ((it.x - p.x) ** 2 + (it.z - p.z) ** 2 < 45 * 45) continue; // never pop in near the player
    if (it.kind === 'bush') { it.picked = false; it.respawn = 0; setBerries(it, true); continue; }
    if (it.kind === 'tree') removeStump(it);
    showRes(it);
  }
}
function setBerries(it, on) { it.picked = !on; const m = it.ch.meshes[1]; _m1.compose(_v1.set(it.x, it.y, it.z), _q1.setFromAxisAngle(UP, it.ry), _v2.setScalar(on ? it.s : 0)); m.setMatrixAt(it.mi, _m1); m.instanceMatrix.needsUpdate = true; }

// ===================== STREAMED GRASS =====================
const GRASS = { size: 24, map: new Map(), pool: [], geo: null, max: 0 };
function buildGrassMat() {
  grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: G.uniforms.uTime, uWind: G.uniforms.uWind, uWindDir: G.uniforms.uWindDir, uPlayer: G.uniforms.uPlayer, uSnow: G.uniforms.uSnow, uWet: G.uniforms.uWet, uSunCol: G.uniforms.uSunCol, uNight: G.uniforms.uNight, uSunDir: G.uniforms.uSunDir });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE_GLSL + 'uniform float uTime,uWind; uniform vec2 uWindDir; uniform vec3 uPlayer; varying float vH; varying vec3 vGW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {vec3 ip=instanceMatrix[3].xyz; float t=uv.y; vH=t;
      vec4 wp=instanceMatrix*vec4(transformed,1.); vGW=wp.xyz;
      float n=vnoise(wp.xz*.08+uTime*vec2(.35,.12)*(.5+uWind));
      float sway=(sin(uTime*1.8+wp.x*.2+wp.z*.13)*.35+n*1.1)*uWind;
      vec2 push=vec2(0.); vec2 dp=wp.xz-uPlayer.xz; float dl=length(dp); if(dl<1.3){ push=normalize(dp+1e-4)*(1.-dl/1.3)*.55; }
      vec2 off=(uWindDir*sway*.45+push)*t*t;
      mat3 im=mat3(instanceMatrix); float sc=length(im[0]);
      transformed+=transpose(im)*vec3(off.x,-dot(off,off)*.4,off.y)/(sc*sc);}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE_GLSL + 'uniform float uSnow,uWet,uNight; uniform vec3 uSunCol,uSunDir; varying float vH; varying vec3 vGW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float pn=vnoise(vGW.xz*.06), pn2=vnoise(vGW.xz*.5);
      vec3 base=mix(vec3(.1,.2,.05),vec3(.15,.26,.06),pn);
      vec3 tip=mix(vec3(.34,.52,.13),vec3(.52,.56,.2),smoothstep(.5,.9,vnoise(vGW.xz*.011))*.8);
      tip=mix(tip,vec3(.24,.44,.11),pn2*.5);
      diffuseColor.rgb=mix(base,tip,smoothstep(0.,1.,vH)); diffuseColor.rgb*=mix(1.,.7,uWet);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.97),uSnow*smoothstep(.3,1.,vH));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float bl=pow(max(dot(-normalize(vViewPosition),sv),0.),4.);
        totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*bl*vH*.8*(1.-uNight); }`);
  };
  grassMat.customProgramCacheKey = () => 'grass';
  GRASS.geo = makeGrassClump(7);
}
function grassChunkFill(mesh, ci, cj) {
  const C = GRASS.size, x0 = -HALF + ci * C, z0 = -HALF + cj * C; const rnd = mulberry32(ci * 7919 + cj * 104729);
  const dens = 1.9 * Q().grass * S.grassMul; const target = Math.min(GRASS.max, Math.floor(C * C * dens)); let n = 0;
  for (let k = 0; k < target * 1.6 && n < target; k++) {
    const x = x0 + rnd() * C, z = z0 + rnd() * C; const s = .5 + rnd() * .45, ry = rnd() * TAU;
    if (Math.abs(x) > BOUND + 10 || Math.abs(z) > BOUND + 10) continue;
    const h = getH(x, z); if (waterLevel(x, z) > h - .25) continue; if (h > 54) continue;
    const e = 1.2; const sl = Math.abs(getH(x + e, z) - getH(x - e, z)) + Math.abs(getH(x, z + e) - getH(x, z - e)); if (sl > 1.4) continue;
    if (trailMask(x, z) > .35) continue; if (structureCovers(x, z)) continue; if (noGrassZone(x, z)) continue;
    const meadow = 1 - smoothstep(-.1, .45, fbm(x * .0065 + 50, z * .0065 - 20, 3)) * .65; if (rnd() > meadow) continue;
    _m1.compose(_v1.set(x, h - .03, z), _q1.setFromAxisAngle(UP, ry), _v2.set(s, s * (.75 + rnd() * .55), s)); mesh.setMatrixAt(n++, _m1);
  }
  mesh.count = n; mesh.userData.full = n; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
}
function noGrassZone(x, z) { const C = PROPS.cave; if (C && (x - C.x) ** 2 + (z - C.z) ** 2 < (C.R + .5) ** 2) return true; for (const id of ['cabin', 'ruins']) { const L = LANDMARKS.find(l => l.id === id); const r = id === 'ruins' ? 11.5 : 4.2; if ((x - L.x) ** 2 + (z - L.z) ** 2 < r * r) return true; } return false; }
function updateGrass(px, pz, force = false) {
  const C = GRASS.size, R = 78 * Math.sqrt(Math.min(1.3, Q().grass * S.grassMul)) + 10; const ci0 = Math.floor((px - R + HALF) / C), ci1 = Math.floor((px + R + HALF) / C), cj0 = Math.floor((pz - R + HALF) / C), cj1 = Math.floor((pz + R + HALF) / C);
  const keep = new Set();
  for (let cj = cj0; cj <= cj1; cj++) for (let ci = ci0; ci <= ci1; ci++) {
    const cx = -HALF + (ci + .5) * C, cz = -HALF + (cj + .5) * C; const d = Math.hypot(cx - px, cz - pz); if (d > R) continue;
    const key = ci * 1000 + cj; keep.add(key); let m = GRASS.map.get(key);
    if (!m || force) {
      if (!m) { m = GRASS.pool.pop(); if (!m) { m = new THREE.InstancedMesh(GRASS.geo, grassMat, GRASS.max); m.receiveShadow = true; m.castShadow = false; G.scene.add(m); } GRASS.map.set(key, m); }
      m.visible = true; grassChunkFill(m, ci, cj);
    }
    const lod = 1 - smoothstep(R * .45, R, d) * .7; m.count = Math.max(0, Math.floor(m.userData.full * lod));
  }
  for (const [key, m] of GRASS.map) if (!keep.has(key)) { m.visible = false; GRASS.map.delete(key); GRASS.pool.push(m); }
}
function refreshGrassAt(x, z) { const C = GRASS.size; const ci = Math.floor((x + HALF) / C), cj = Math.floor((z + HALF) / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const m = GRASS.map.get((ci + a) * 1000 + cj + b); if (m) grassChunkFill(m, ci + a, cj + b); } }
