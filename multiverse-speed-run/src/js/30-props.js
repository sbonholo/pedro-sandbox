/* ---------- scenery: instanced props that scroll past (buildings, rocks, crystals, neon cubes, gates) ---------- */
G.dBase = 0;                                   // props live in a group that is re-based every L units to keep numbers small
const world = new THREE.Group(); scene.add(world);

const INST_VERT = `
varying vec3 vL; varying vec3 vS; varying vec3 vNo; varying vec3 vCol; varying vec3 vW; varying float vFogD; varying float vId;
void main(){
  #ifdef USE_INSTANCING
    mat4 im = instanceMatrix;
  #else
    mat4 im = mat4(1.0);
  #endif
  vec3 sc = vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz));
  vS = sc; vL = position*sc; vNo = normal;
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #else
    vCol = vec3(1.0);
  #endif
  vId = fract(sin(dot(im[3].xy, vec2(12.9898, 78.233)))*43758.5453);
  vec4 wp = modelMatrix*im*vec4(position, 1.0);
  vW = wp.xyz;
  vec4 mv = viewMatrix*wp; vFogD = -mv.z; gl_Position = projectionMatrix*mv;
}`;

const buildingMat = new THREE.ShaderMaterial({
  uniforms: { ...fogU, uTime: U_TIME },
  vertexShader: INST_VERT,
  fragmentShader: `
${GLSL_FOG_PARS} uniform float uTime;
varying vec3 vL; varying vec3 vS; varying vec3 vNo; varying vec3 vCol; varying vec3 vW; varying float vFogD; varying float vId;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y)*p3.z); }
void main(){
  vec3 an = abs(vNo); vec3 hs = vS*0.5;
  float dx = hs.x - abs(vL.x); float dz = hs.z - abs(vL.z); float dTop = -vL.y;
  float w = 0.3 + vFogD*0.003;
  float ex = 1.0 - smoothstep(w*0.5, w, dx); float ez = 1.0 - smoothstep(w*0.5, w, dz); float et = 1.0 - smoothstep(w*0.5, w, dTop);
  float edge; vec2 uv;
  if(an.y > 0.5){ edge = max(ex, ez); uv = vL.xz; }
  else if(an.x > 0.5){ edge = max(ez, et); uv = vec2(vL.z, vL.y); }
  else { edge = max(ex, et); uv = vec2(vL.x, vL.y); }
  vec3 col = mix(vec3(0.012, 0.014, 0.035), vec3(0.05, 0.055, 0.11), clamp(1.0 + vL.y/90.0, 0.0, 1.0));
  if(an.x > 0.5) col *= 0.72;
  if(an.y < 0.5){
    vec2 cs = vec2(3.4, 4.6);
    vec2 cell = floor(uv/cs); vec2 f = fract(uv/cs);
    float win = step(0.2, f.x)*step(f.x, 0.8)*step(0.22, f.y)*step(f.y, 0.72);
    float r = h21(cell + vId*91.7);
    float aa = 1.0 - smoothstep(0.15, 0.45, max(fwidth(uv.x/cs.x), fwidth(uv.y/cs.y)));
    vec3 wc = mix(vCol, vec3(1.0, 0.85, 0.6), step(0.86, r));
    col += wc*win*step(0.68, r)*0.5*aa + vCol*0.04*(1.0 - aa);
    float by = -(18.0 + vId*60.0);
    col += vCol*(1.0 - smoothstep(0.7, 1.0, abs(vL.y - by)))*1.1;
    // a tall neon strip and a big animated sign on the wider towers
    float far = 1.0 - smoothstep(260.0, 520.0, vFogD);
    float sx = abs(uv.x - (vId - 0.5)*hs.x*1.2);
    col += vCol.gbr*(1.0 - smoothstep(0.25, 0.6, sx))*step(vL.y, -6.0)*step(-150.0, vL.y)*0.55*far*step(0.35, vId);
    vec2 sg = vec2(uv.x + (vId - 0.5)*4.0, vL.y + 34.0 + vId*40.0)/vec2(min(hs.x, hs.z)*0.62, 11.0);
    if(abs(sg.x) < 1.0 && abs(sg.y) < 1.0 && hs.x > 8.0){
      float bars = step(0.45, fract(sg.y*3.0 - uTime*(0.6 + vId) + step(0.0, sg.x)*0.5));
      float frame = step(0.86, max(abs(sg.x), abs(sg.y)));
      col = mix(col, mix(vCol.brg, vec3(1.0), 0.25)*(0.25 + 0.75*bars)*1.25, (1.0 - frame)*0.85*far) + vCol*frame*1.4*far;
    }
  } else {
    float bd = length(vL.xz);
    col += vec3(2.2, 0.12, 0.1)*(1.0 - smoothstep(0.5, 1.2, bd))*step(0.5, fract(uTime*0.7 + vId*5.0));
  }
  col += vCol*edge*1.5;
  float ff = smoothstep(uFogNear, uFogFar, vFogD);
  float hf = 1.0 - smoothstep(-170.0, -40.0, vW.y);
  col = mix(col, uFogColor, clamp(max(ff, hf), 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
  ${GLSL_OUT}
}`,
});

const wireMat = new THREE.ShaderMaterial({
  uniforms: { ...fogU, uTime: U_TIME },
  vertexShader: INST_VERT,
  fragmentShader: `
${GLSL_FOG_PARS} uniform float uTime;
varying vec3 vL; varying vec3 vS; varying vec3 vNo; varying vec3 vCol; varying float vFogD; varying float vId;
void main(){
  vec3 an = abs(vNo); vec3 dd = vS*0.5 - abs(vL);
  float w = 0.05*min(vS.x, min(vS.y, vS.z)) + 0.06;
  vec3 e = 1.0 - smoothstep(vec3(w*0.5), vec3(w), dd);
  float edge = an.x > 0.5 ? max(e.y, e.z) : (an.y > 0.5 ? max(e.x, e.z) : max(e.x, e.y));
  float flick = 0.7 + 0.3*step(0.35, fract(uTime*2.0 + vId*7.0));
  float ff = 1.0 - smoothstep(uFogNear, uFogFar, vFogD);
  float a = (edge*0.95 + 0.05)*ff*flick;
  gl_FragColor = vec4(vCol*(edge*2.0 + 0.1)*ff*flick, a);
  ${GLSL_OUT}
}`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});

// Faceted, glowing crystal look. Used for scenery crystals, gems and crystal hazards.
const CRYSTAL_VERT = `
varying vec3 vW; varying vec3 vCol; varying float vFogD;
void main(){
  #ifdef USE_INSTANCING
    vec4 wp = modelMatrix*instanceMatrix*vec4(position, 1.0);
  #else
    vec4 wp = modelMatrix*vec4(position, 1.0);
  #endif
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #else
    vCol = vec3(1.0);
  #endif
  vW = wp.xyz; vec4 mv = viewMatrix*wp; vFogD = -mv.z; gl_Position = projectionMatrix*mv;
}`;
const CRYSTAL_FRAG = `
${GLSL_FOG_PARS} uniform float uGain; uniform float uAlpha; uniform vec3 uTint;
varying vec3 vW; varying vec3 vCol; varying float vFogD;
void main(){
  vec3 cr = cross(dFdx(vW), dFdy(vW));
  vec3 n = cr/max(length(cr), 1e-7);
  vec3 V = normalize(cameraPosition - vW);
  float fres = clamp(1.0 - abs(dot(n, V)), 0.0, 1.0); fres *= fres;
  float lit = 0.5 + 0.5*dot(n, normalize(vec3(0.3, 0.8, 0.45)));
  float spark = pow(max(dot(reflect(-V, n), normalize(vec3(-0.4, 0.7, 0.5))), 0.0), 20.0);
  vec3 base = vCol*uTint;
  vec3 col = base*(0.3 + 0.85*lit)*uGain + base*fres*1.1*uGain + vec3(1.0)*spark*0.9;
  float a = clamp(uAlpha + fres*0.35 + spark, 0.0, 1.0);
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vFogD));
  gl_FragColor = vec4(col, a);
  ${GLSL_OUT}
}`;
function makeCrystalMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogU, uGain: { value: o.gain ?? 1 }, uAlpha: { value: o.alpha ?? 0.8 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) } },
    vertexShader: CRYSTAL_VERT, fragmentShader: CRYSTAL_FRAG, transparent: true, depthWrite: true,
  });
}

function rockGeo(seed, detail = 1, amp = 0.34) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719 + seed) * 43758.5453, n = k - Math.floor(k);
    const n2 = Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 - seed) * Math.sin(v.z * 3.3 + seed * 0.5);
    v.multiplyScalar(1 + (n - 0.5) * amp + n2 * amp * 0.9);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const crystalGeo = new THREE.LatheGeometry([new THREE.Vector2(0, -0.9), new THREE.Vector2(0.4, -0.5), new THREE.Vector2(0.5, 0.3), new THREE.Vector2(0, 1.25)], 6);

const ZERO_M4 = new THREE.Matrix4().makeScale(0, 0, 0);
class InstPool {
  constructor(geo, mat, cap) {
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.free = []; this.dirty = true; this.cdirty = true;
    for (let i = cap - 1; i >= 0; i--) { this.free.push(i); this.mesh.setMatrixAt(i, ZERO_M4); this.mesh.setColorAt(i, _col.set(0xffffff)); }
    world.add(this.mesh);
  }
  add(pos, quat, scale, color) {
    const i = this.free.pop();
    if (i === undefined) return -1;
    this.mesh.setMatrixAt(i, _m4.compose(pos, quat, scale));
    if (color) { this.mesh.setColorAt(i, color); this.cdirty = true; }
    this.dirty = true;
    return i;
  }
  remove(i) { this.mesh.setMatrixAt(i, ZERO_M4); this.free.push(i); this.dirty = true; }
  shiftZ(dz) { const a = this.mesh.instanceMatrix.array; for (let i = 14; i < a.length; i += 16) a[i] += dz; this.dirty = true; }
  flush() {
    if (this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false; }
    if (this.cdirty) { this.mesh.instanceColor.needsUpdate = true; this.cdirty = false; }
  }
}
const P_BUILD = new InstPool(new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), buildingMat, 210);
const P_ROCK = new InstPool(rockGeo(3.7, 1), surfDetail(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true }), 'rock'), 150);
const P_CRYS = new InstPool(crystalGeo, makeCrystalMat({ gain: 0.62, alpha: 0.8 }), 260);
const P_WIRE = new InstPool(new THREE.BoxGeometry(1, 1, 1), wireMat, 150);
const P_GATE = new InstPool(new THREE.TorusGeometry(17, 0.7, 6, 44), new THREE.MeshBasicMaterial({ color: 0xffffff }), 14);
// glowing orbs: a dark or bright ball with a rim of light in the instance colour (dark matter, fire, light)
const orbMat = new THREE.ShaderMaterial({
  uniforms: { ...fogU },
  vertexShader: `varying vec3 vWN; varying vec3 vW; varying vec3 vCol; varying float vFogD;
    void main(){
      #ifdef USE_INSTANCING
        mat4 im = instanceMatrix;
      #else
        mat4 im = mat4(1.0);
      #endif
      #ifdef USE_INSTANCING_COLOR
        vCol = instanceColor;
      #else
        vCol = vec3(1.0);
      #endif
      vec4 wp = modelMatrix*im*vec4(position, 1.0); vW = wp.xyz; vWN = normalize(mat3(modelMatrix*im)*normal);
      vec4 mv = viewMatrix*wp; vFogD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `${GLSL_FOG_PARS} varying vec3 vWN; varying vec3 vW; varying vec3 vCol; varying float vFogD;
    void main(){ float f = clamp(1.0 - abs(dot(normalize(vWN), normalize(cameraPosition - vW))), 0.0, 1.0);
      vec3 col = clamp(vCol, 0.0, 12.0)*(f*f*1.5 + 0.035);
      col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vFogD)*0.85);
      gl_FragColor = vec4(col, 1.0); ${GLSL_OUT} }`,
});
const stoneMat = () => surfDetail(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.05, flatShading: true }), 'stone');
const P_ROCK2 = new InstPool(rockGeo(9.1, 0, 0.5), surfDetail(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, flatShading: true }), 'rock'), 110);
const P_ORB = new InstPool(new THREE.SphereGeometry(1, 20, 12), orbMat, 70);
// a fluted column with a square cap; its top sits at the placed point and it reaches far down
const pillarGeo = (() => {
  const shaft = new THREE.CylinderGeometry(0.42, 0.46, 1, 10, 1).translate(0, -0.5, 0).toNonIndexed();
  const cap = new THREE.BoxGeometry(1.15, 0.02, 1.15).translate(0, -0.01, 0).toNonIndexed();
  const g = new THREE.BufferGeometry(), a = shaft.attributes, c = cap.attributes;
  for (const k of ['position', 'normal']) { const arr = new Float32Array(a[k].count * 3 + c[k].count * 3); arr.set(a[k].array, 0); arr.set(c[k].array, a[k].count * 3); g.setAttribute(k, new THREE.BufferAttribute(arr, 3)); }
  return g;
})();
const P_PILLAR = new InstPool(pillarGeo, stoneMat(), 90);
const P_PYR = new InstPool(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), stoneMat(), 60);
const ALL_POOLS = [P_BUILD, P_ROCK, P_ROCK2, P_CRYS, P_WIRE, P_GATE, P_ORB, P_PILLAR, P_PYR];
P_CRYS.mesh.renderOrder = 0;

const CELL = 26;
const props = { cells: new Map(), cMin: 0, cMax: -1 };
const _pp = new THREE.Vector3(), _ps = new THREE.Vector3(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler();
function placeProp(list, pool, d, x, y, sx, sy, sz, rx, ry, rz, color) {
  _pp.set(x, y, -(d - G.dBase)); _pq.setFromEuler(_pe.set(rx, ry, rz)); _ps.set(sx, sy, sz);
  const i = pool.add(_pp, _pq, _ps, color);
  if (i >= 0) list.push([pool, i]);
}
const PAL = {
  city: ['#ff3fb4', '#8a5cff', '#35e8ff', '#ff5ad0'],
  cityRock: ['#6a5a8a', '#4a4a6a'], cityCrys: ['#2dffb0', '#35b8ff', '#4ad8ff'],
  space: ['#8a8496', '#6a6474', '#9a8a80', '#5a5a6e'], spaceCrys: ['#35b8ff', '#8a6cff', '#2dffd0'],
  meteor: ['#4a2418', '#3a1a12', '#5a3020'], meteorCrys: ['#ff6a1a', '#ffb02a', '#ff3b1a'],
  crystal: ['#2dffb0', '#35b8ff', '#8a6cff', '#5affe0', '#3dff8a'],
  glitch: ['#ff4fc3', '#35e8ff', '#ffe45a', '#8a5cff'],
  core: ['#fff3d0', '#ffd27a', '#ffffff'],
  ice: ['#9fd8f0', '#6ab8e8', '#c8ecff', '#7a98e0'], snow: ['#9fb4cc', '#8298b4', '#b8c8dc'],
  lavaRock: ['#2a1410', '#3a1a12', '#1a0c0a'], fire: ['#ff5a12', '#ffb02a', '#ff2a0a'],
  sand: ['#d8b880', '#c8a064', '#e8cc98', '#b08a58'], glyph: ['#5af0ff', '#ffe08a'],
  voidRock: ['#1a1030', '#120a24', '#221440'], voidGlow: ['#b03cff', '#35e8ff', '#ff4fc3'],
  marble: ['#b8a888', '#a89474', '#c8bc9c'], gold: ['#ffc23a', '#ffd870', '#e8a82a'],
  starlight: ['#c8e6ff', '#ff9ae8', '#ffffff'], blood: ['#ff2a5a', '#b03cff'],
};
function spawnCell(c) {
  const u = G.theme, hue = G.themeHue, dens = Q().props;
  const rng = mulberry((c * 2654435761 + Math.floor(G.themeSeed * 977) + 13) >>> 0);
  const list = [], d0 = c * CELL;
  const pickCol = (arr, gain = 1) => { _col.set(arr[(rng() * arr.length) | 0]); if (hue) _col.offsetHSL(hue, 0, 0); if (gain !== 1) _col.multiplyScalar(gain); return _col; };
  const sideOf = () => (rng() < 0.5 ? -1 : 1);
  const rock = (side, pal, minDist, maxDist, maxSize, pool = P_ROCK) => {
    const d = d0 + rng() * CELL, s = 1.8 + rng() * rng() * maxSize, dist = minDist + s + rng() * rng() * (maxDist - minDist);
    const x = pathX(d) + side * dist, y = pathY(d) + (rng() - 0.5) * (40 + dist * 0.8);
    placeProp(list, pool, d, x, y, s * (0.7 + rng() * 0.6), s * (0.6 + rng() * 0.5), s * (0.7 + rng() * 0.6), rng() * TAU, rng() * TAU, rng() * TAU, pickCol(pal));
    // big rocks drag a few small ones along
    if (s > 7 && dens > 0.7) for (let k = 0; k < 3; k++) { const q = 0.7 + rng() * 1.4; placeProp(list, P_ROCK2, d + (rng() - 0.5) * s * 2.6, x + (rng() - 0.5) * s * 3, y + (rng() - 0.5) * s * 3, q, q * 0.8, q, rng() * TAU, rng() * TAU, 0, pickCol(pal)); }
  };
  const crys = (side, pal, minDist, maxDist, maxSize, gain = 1) => {
    const d = d0 + rng() * CELL, s = 1.6 + rng() * rng() * maxSize, dist = minDist + s * 0.6 + rng() * (maxDist - minDist);
    const x = pathX(d) + side * dist, y = pathY(d) + (rng() - 0.55) * (30 + dist * 0.6), rx = (rng() - 0.5) * 1.1, rz = (rng() - 0.5) * 1.1;
    placeProp(list, P_CRYS, d, x, y, s * (0.6 + rng() * 0.5), s * (1.3 + rng() * 1.3), s * (0.6 + rng() * 0.5), rx, rng() * TAU, rz, pickCol(pal, gain));
    // crystals grow in clusters
    if (s > 3 && dens > 0.7) for (let k = 0; k < 2; k++) { const q = s * (0.3 + rng() * 0.3); placeProp(list, P_CRYS, d + (rng() - 0.5) * s, x + (rng() - 0.5) * s * 1.2, y - s * 0.4, q * 0.7, q * 1.6, q * 0.7, rx + (rng() - 0.5) * 1.2, rng() * TAU, rz + (rng() - 0.5) * 1.2, pickCol(pal, gain)); }
  };
  const orb = (side, pal, minDist, maxDist, maxSize, gain) => {
    const d = d0 + rng() * CELL, s = 1.2 + rng() * rng() * maxSize, dist = minDist + s + rng() * (maxDist - minDist);
    placeProp(list, P_ORB, d, pathX(d) + side * dist, pathY(d) + (rng() - 0.5) * (50 + dist * 0.6), s, s, s, 0, 0, 0, pickCol(pal, gain));
  };
  const pillar = (side, pal, minDist, maxDist, wide) => {
    const d = d0 + rng() * CELL, w = (3 + rng() * 5) * wide, dist = minDist + w + rng() * (maxDist - minDist);
    placeProp(list, P_PILLAR, d, pathX(d) + side * dist, pathY(d) + (-10 + rng() * 60), w, 300, w, 0, rng() * TAU, 0, pickCol(pal));
  };
  const gate = (pal, gain, every) => {
    if (c % every !== 0) return;
    const f = frameAt(d0, _sf);
    _pp.set(f.p.x, f.p.y, -(d0 - G.dBase)); _pq.setFromUnitVectors(Z_AXIS, f.t); _ps.set(1, 1, 1);
    const i = P_GATE.add(_pp, _pq, _ps, pickCol(pal, gain));
    if (i >= 0) list.push([P_GATE, i]);
  };
  switch (u.id) {
    case 'city': {
      const rows = [[36, 20], [74, 36], [128, 70]];
      for (let r = 0; r < 3; r++) {
        if (rng() > 0.55 + 0.4 * dens) continue;
        const d = d0 + rng() * CELL, k = 1 + r * 0.3, w = (13 + rng() * 14) * k, dp = (13 + rng() * 14) * k, dist = rows[r][0] + rng() * rows[r][1];
        const top = pathY(d) + (-14 + rng() * 46) + r * rng() * 46, x = pathX(d) - dist - w * 0.5, ry = (rng() - 0.5) * 0.5;
        placeProp(list, P_BUILD, d, x, top, w, 340, dp, 0, ry, 0, pickCol(PAL.city));
        if (rng() < 0.4 * dens) { const sh = 14 + rng() * 34; placeProp(list, P_BUILD, d, x + (rng() - 0.5) * w * 0.4, top + sh, 1.1, sh, 1.1, 0, ry, 0, _col); }   // antenna
        else if (rng() < 0.3 * dens) { const sw = w * 0.45; placeProp(list, P_BUILD, d, x, top + 9 + rng() * 10, sw, 22, sw, 0, ry, 0, _col); }                          // stepped crown
      }
      if (rng() < 0.36 * dens) rock(1, PAL.cityRock, 26, 150, 9);
      if (rng() < 0.3 * dens) crys(1, PAL.cityCrys, 26, 130, 8);
      break;
    }
    case 'space':
      for (let k = 0; k < 3; k++) if (rng() < dens) rock(sideOf(), PAL.space, 22, 190, 17);
      if (rng() < 0.5 * dens) rock(sideOf(), PAL.space, 18, 90, 2.5, P_ROCK2);
      if (rng() < 0.45 * dens) crys(sideOf(), PAL.spaceCrys, 26, 140, 7);
      break;
    case 'meteor':
      for (let k = 0; k < 2; k++) if (rng() < dens) rock(sideOf(), PAL.meteor, 22, 170, 20);
      for (let k = 0; k < 2; k++) if (rng() < 0.6 * dens) crys(sideOf(), PAL.meteorCrys, 24, 150, 5, 1.6);
      if (rng() < 0.3 * dens) orb(sideOf(), PAL.fire, 30, 160, 3, 5);
      break;
    case 'frozen':
      for (let k = 0; k < 3; k++) if (rng() < dens) crys(sideOf(), PAL.ice, 22, 170, 22, 0.9);
      if (rng() < 0.7 * dens) rock(sideOf(), PAL.snow, 24, 170, 12);
      if (rng() < 0.4 * dens) rock(sideOf(), PAL.snow, 18, 80, 2, P_ROCK2);
      gate(PAL.ice, 0.45, 9);
      break;
    case 'crystal':
      for (let k = 0; k < 3; k++) if (rng() < dens) crys(sideOf(), PAL.crystal, 24, 170, 26);
      if (rng() < 0.25 * dens) rock(sideOf(), PAL.space, 30, 160, 8);
      break;
    case 'inferno':
      for (let k = 0; k < 2; k++) if (rng() < dens) rock(sideOf(), PAL.lavaRock, 22, 170, 18);
      for (let k = 0; k < 2; k++) if (rng() < 0.8 * dens) crys(sideOf(), PAL.fire, 22, 150, 9, 1.4);
      for (let k = 0; k < 2; k++) if (rng() < 0.6 * dens) orb(sideOf(), PAL.fire, 24, 170, 4.5, 3.5);
      break;
    case 'glitch':
      for (let k = 0; k < 3; k++) {
        if (rng() > dens) continue;
        const d = d0 + rng() * CELL, s = 4 + rng() * rng() * 18, side = sideOf(), dist = 24 + s + rng() * 150;
        placeProp(list, P_WIRE, d, pathX(d) + side * dist, pathY(d) + (rng() - 0.5) * 90, s, s * (0.5 + rng() * 1.6), s, rng() * 0.8, rng() * TAU, rng() * 0.8, pickCol(PAL.glitch));
      }
      break;
    case 'ancient': {
      for (let k = 0; k < 2; k++) if (rng() < 0.8 * dens) pillar(sideOf(), PAL.sand, 26, 150, 1);
      if (rng() < 0.45 * dens) {                                          // a floating monument: two pyramids tip to tip, with a glowing heart
        const d = d0 + rng() * CELL, s = 9 + rng() * 22, side = sideOf(), x = pathX(d) + side * (40 + s + rng() * 130), y = pathY(d) + (rng() - 0.4) * 80, ry = rng() * TAU;
        placeProp(list, P_PYR, d, x, y + s * 0.62, s, s * 1.2, s, 0, ry, 0, pickCol(PAL.sand));
        placeProp(list, P_PYR, d, x, y - s * 0.62, s, s * 1.2, s, Math.PI, ry, 0, pickCol(PAL.sand));
        placeProp(list, P_ORB, d, x, y, s * 0.16, s * 0.16, s * 0.16, 0, 0, 0, pickCol(PAL.glyph, 7));
      }
      if (rng() < 0.5 * dens) rock(sideOf(), PAL.sand, 24, 160, 7, P_ROCK2);
      gate(PAL.sand, 0.9, 11);
      break;
    }
    case 'dark':
      for (let k = 0; k < 2; k++) if (rng() < 0.9 * dens) orb(sideOf(), PAL.voidGlow, 24, 180, 13, 2.6);
      for (let k = 0; k < 2; k++) if (rng() < 0.7 * dens) rock(sideOf(), PAL.voidRock, 22, 170, 12);
      if (rng() < 0.5 * dens) { const d = d0 + rng() * CELL, s = 3 + rng() * 10, side = sideOf(); placeProp(list, P_WIRE, d, pathX(d) + side * (30 + s + rng() * 140), pathY(d) + (rng() - 0.5) * 90, s, s, s, rng(), rng() * TAU, rng(), pickCol(PAL.voidGlow, 0.6)); }
      gate(PAL.voidGlow, 0.9, 13);
      break;
    case 'divine':
      for (let k = 0; k < 2; k++) if (rng() < 0.9 * dens) pillar(sideOf(), PAL.marble, 28, 150, 1.5);
      for (let k = 0; k < 2; k++) if (rng() < 0.6 * dens) orb(sideOf(), PAL.gold, 24, 170, 3.5, 3);
      if (rng() < 0.4 * dens) crys(sideOf(), PAL.gold, 26, 150, 8, 1.1);
      gate(PAL.gold, 0.8, 6);
      break;
    case 'core':
      gate(PAL.core, 0.5, 4);
      for (let k = 0; k < 2; k++) if (rng() < 0.8 * dens) crys(sideOf(), PAL.core, 24, 150, 6, 1.5);
      if (rng() < 0.4 * dens) orb(sideOf(), PAL.core, 26, 160, 4, 3);
      break;
    case 'vault':
      gate(PAL.gold, 0.8, 5);
      for (let k = 0; k < 3; k++) if (rng() < dens) crys(sideOf(), PAL.gold, 22, 140, 9, 1.2);
      if (rng() < 0.6) orb(sideOf(), PAL.gold, 24, 150, 3, 3);
      break;
    case 'starlight':
      for (let k = 0; k < 3; k++) if (rng() < dens) orb(sideOf(), PAL.starlight, 22, 190, 2.5, 3.5);
      if (rng() < 0.6 * dens) crys(sideOf(), PAL.starlight, 24, 150, 10, 1.0);
      gate(PAL.starlight, 0.7, 7);
      break;
    case 'gauntlet':
      for (let k = 0; k < 2; k++) if (rng() < dens) rock(sideOf(), PAL.voidRock, 20, 150, 14);
      for (let k = 0; k < 2; k++) if (rng() < 0.8 * dens) crys(sideOf(), PAL.blood, 22, 150, 12, 1.5);
      gate(PAL.blood, 0.9, 5);
      break;
  }
  props.cells.set(c, list);
}
function propsFlush() { for (const p of ALL_POOLS) p.flush(); }
function propsReset() {
  for (const list of props.cells.values()) for (const it of list) it[0].remove(it[1]);
  props.cells.clear();
  props.cMin = Math.floor((G.d - (G.state === 'menu' ? 420 : 90)) / CELL); props.cMax = props.cMin - 1;
  propsUpdate(999);
}
function propsUpdate(maxNew = 3) {
  // keep numbers small: when the runner is a full path period past the base, move the base forward
  if (G.d - G.dBase > L) { G.dBase += L; for (const p of ALL_POOLS) p.shiftZ(L); }
  world.position.z = G.d - G.dBase;
  const want = Math.floor((G.d + 600) / CELL);
  let n = 0;
  while (props.cMax < want && n < maxNew) { props.cMax++; spawnCell(props.cMax); n++; }
  const dead = Math.floor((G.d - (G.state === 'menu' ? 420 : 90)) / CELL);
  while (props.cMin < dead && props.cMin <= props.cMax) {
    const list = props.cells.get(props.cMin);
    if (list) { for (const it of list) it[0].remove(it[1]); props.cells.delete(props.cMin); }
    props.cMin++;
  }
  propsFlush();
}
