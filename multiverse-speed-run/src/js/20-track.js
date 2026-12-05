/* ---------- the energy tube ---------- */
// Shared uniforms. uD is the runner's distance wrapped to the path period.
const U_D = { value: 0 }, U_TIME = U_TIME_REF, U_SPEEDN = { value: 0 }, U_FAR = { value: 480 }, U_PX = { value: 600 };
const MARKS = 10, HOLES = 3;

// A strip of rings along the path. position.x = distance ahead of the runner, position.y = angle around the tube.
function makePathStrip(dMin, dMax, step, radial) {
  const nd = Math.floor((dMax - dMin) / step) + 1, pos = new Float32Array(nd * (radial + 1) * 3), idx = [];
  let k = 0;
  for (let i = 0; i < nd; i++) {
    const d = dMin + i * step;
    for (let j = 0; j <= radial; j++) { pos[k++] = d; pos[k++] = -Math.PI + (TAU * j) / radial; pos[k++] = 0; }
  }
  for (let i = 0; i < nd - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + 1, c = a + radial + 1, e = c + 1;
    idx.push(a, b, c, b, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
const PATH_VERT = `
uniform float uD; uniform float uR;
varying float vAD; varying float vPhi; varying vec3 vN; varying vec3 vW;
${GLSL_PATH}
void main(){
  float aD = position.x; float aPhi = position.y;
  vec3 Pc; vec3 T; vec3 N; vec3 B; pathFrame(uD + aD, Pc, T, N, B);
  vec3 radial = N*cos(aPhi) + B*sin(aPhi);
  vec3 wp = vec3(Pc.x, Pc.y, -aD) + radial*uR;
  vN = radial; vW = wp; vAD = aD; vPhi = aPhi;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const tubeU = {
  uD: U_D, uTime: U_TIME, uSpeedN: U_SPEEDN, uFar: U_FAR, uR: { value: R }, uTheta: { value: 0 },
  uAura: { value: new THREE.Color(0x49e6ff) }, uAuraPow: { value: 1 }, uHot: { value: 0 },
  uGlass: { value: new THREE.Color(0x0a2f7a) }, uGrid: { value: new THREE.Color(0x38e9ff) }, uGrid2: { value: new THREE.Color(0x2e6dff) }, uRing: { value: new THREE.Color(0xffa52a) },
  uMarks: { value: Array.from({ length: MARKS }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uFogColor: fogU.uFogColor, tSky: { value: null }, uBoost: { value: 0 },
  uHoles: { value: Array.from({ length: HOLES }, () => new THREE.Vector4(0, 0, 0, 0)) },
};
const TUBE_FRAG = `
#define MARKS ${MARKS}
#define HOLES ${HOLES}
uniform float uD; uniform float uTime; uniform float uR; uniform float uTheta; uniform float uAuraPow; uniform float uSpeedN; uniform float uFar; uniform float uHot; uniform float uBoost;
uniform vec3 uGlass; uniform vec3 uGrid; uniform vec3 uGrid2; uniform vec3 uRing; uniform vec3 uAura; uniform vec3 uFogColor;
uniform vec4 uMarks[MARKS]; uniform vec4 uHoles[HOLES]; uniform sampler2D tSky;
varying float vAD; varying float vPhi; varying vec3 vN; varying vec3 vW;
float aaLine(float x, float w){ float f = abs(fract(x - 0.5) - 0.5); float a = max(fwidth(x), 1e-5); float l = 1.0 - smoothstep(w, w + a*1.5, f); return l*(1.0 - smoothstep(0.22, 0.6, a)); }
void main(){
  // With multisampling the interpolated values can overshoot wildly at the surface edges, so clamp them first.
  float aD = clamp(vAD, -130.0, 520.0); float aPh = clamp(vPhi, -3.2, 3.2);
  vec3 V = normalize(cameraPosition - vW);
  vec3 N = normalize(vN);
  float nv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = (1.0 - nv)*(1.0 - nv);
  float dAbs = uD + aD;
  float gu = aaLine(dAbs/10.0, 0.012 + uSpeedN*0.018);
  float gv = aaLine(aPh/0.2617993878, 0.024);
  // packets of energy race along the long grid lines, faster as the runner speeds up
  float lineId = floor(aPh/0.2617993878 + 0.5);
  float pk = 0.5 + 0.5*sin(dAbs*0.21 - uTime*(8.0 + uSpeedN*12.0) + lineId*2.4);
  pk = pk*pk; pk = pk*pk;
  float grid = max(gu*(1.0 - uSpeedN*0.4), gv);
  float gridE = max(gu*(1.0 - uSpeedN*0.4), gv*(0.75 + pk*(1.5 - 0.9*min(uSpeedN, 1.0))));
  // gold energy rings every 40 units; the ones the runner has just crossed flare up
  float rc = (fract(dAbs/40.0 - 0.5) - 0.5)*40.0;
  float ringRel = aD - rc;
  float ad = abs(rc);
  float ringCore = 1.0 - smoothstep(0.42, 0.45 + fwidth(dAbs)*1.5, ad);
  float ringGlow = exp(-ad*ad*0.45);
  float passed = 1.0 - smoothstep(-0.5, 1.5, ringRel);
  float pulse = passed*exp(min(ringRel, 2.0)*0.12);
  float ah = (ringRel - 8.0)*0.2;
  float ahead = exp(-ah*ah);
  float ringA = clamp(ringCore + ringGlow*0.3, 0.0, 1.0);
  // aura reflection and a soft contact shadow under the runner
  float lat = (aPh - uTheta)*uR;
  float sy = aD > 0.0 ? aD*aD*0.22 : aD*aD*0.022;
  float refl = exp(-(lat*lat*0.45 + sy))*uAuraPow;
  float shadow = exp(-(lat*lat*1.5 + aD*aD*1.1));
  // landing marks for falling hazards
  float mk = 0.0; float mkR = 0.0;
  for(int i = 0; i < MARKS; i++){
    vec4 m = uMarks[i];
    if(m.z > 0.0){
      float dd = aD - m.x; float ll = (aPh - m.y)*uR; float r = sqrt(dd*dd + ll*ll);
      float fall = clamp(m.w, 0.0, 1.0);
      float rr = m.z*(1.0 + (1.0 - fall)*1.5);
      float w = fwidth(r)*1.5 + 0.03;
      float rg = 1.0 - smoothstep(0.24, 0.24 + w, abs(r - rr));
      float inner = (1.0 - smoothstep(m.z*0.7, m.z, r))*(0.62 + 0.36*fall);
      float blink = mix(0.72 + 0.28*sin(uTime*16.0 + float(i)*1.7), 1.0, step(1.0, m.w));
      mk = max(mk, max(rg, inner)*blink); mkR = max(mkR, rg*blink);
    }
  }
  // collapsing floor: a cracked, flickering panel first (w < 1), then a real hole (w = 1)
  float holeA = 0.0; float holeE = 0.0; float holeW = 0.0;
  for(int i = 0; i < HOLES; i++){
    vec4 h = uHoles[i];
    if(h.z > 0.0){
      float wide = step(1.5, h.w); float hw = h.w - 2.0*wide;
      float sd = max(abs(aD - h.x) - h.z, abs(aPh - h.y)*uR - 1.85 - wide*1.98);
      float inside = 1.0 - smoothstep(-0.08, 0.08, sd);
      float open = step(0.999, hw);
      holeA = max(holeA, inside*open);
      holeE = max(holeE, (1.0 - smoothstep(0.0, 0.45, abs(sd)))*mix(0.55 + 0.45*sin(uTime*22.0 + float(i)), 1.0, open));
      float crack = step(0.82, fract(aD*0.9 + aPh*uR*0.7)) + step(0.86, fract(aD*0.6 - aPh*uR*1.1));
      holeW = max(holeW, inside*(1.0 - open)*(0.25 + 0.75*clamp(crack, 0.0, 1.0))*(0.3 + 0.7*hw));
    }
  }
  float front = float(OUTER);
  // glass: a dark tinted body, the sky mirrored in it at glancing angles, and a hard highlight from the key light
  vec3 Rv = reflect(-V, N);
  vec2 ruv = vec2(atan(Rv.z, Rv.x + 1e-6)*0.15915494309 + 0.5, asin(clamp(Rv.y, -1.0, 1.0))*0.31830988618 + 0.5);
  vec3 env = texture2D(tSky, ruv).rgb;
  float spec = max(dot(reflect(-normalize(vec3(-0.5, 0.75, 0.3)), N), V), 0.0);
  spec = spec*spec; spec = spec*spec; spec = spec*spec; spec = spec*spec; spec = spec*spec;
  vec3 col = uGlass*(0.3 + 0.75*fres);
  col += env*(0.12 + fres*1.1)*(0.55 + 0.45*front);
  col += uGrid2*fres*0.5;
  col += vec3(1.0)*spec*0.6*front;
  col += uGrid*gridE*(0.85 + 0.6*uHot + 0.6*uBoost);
  col = mix(col, uRing*(0.95 + pulse*(1.3 - 0.9*min(uSpeedN, 1.0)) + ahead*0.6 + uBoost*0.4), ringA);
  col += uAura*refl*0.42*front;
  col *= 1.0 - 0.55*shadow*front;
  // the glass darkens in a pool around and ahead of the runner, more so at speed, so the runner never melts into the glow
  float pool = exp(-(lat*lat*0.09 + aD*aD*(aD > 0.0 ? 0.0035 : 0.05)));
  float poolK = (0.22 + 0.5*min(uSpeedN, 1.0))*pool;
  col *= 1.0 - poolK;
  col = mix(col, mix(vec3(1.5, 0.05, 0.03), vec3(2.6, 0.14, 0.07), mkR), mk*front);
  col = mix(col, vec3(1.9, 0.3, 0.04), clamp(holeW, 0.0, 1.0)*0.8);
  col = mix(col, vec3(2.6, 0.5, 0.06), clamp(holeE, 0.0, 1.0));
  float alpha = 0.2 + fres*0.5 + grid*0.6 + ringCore*0.9 + ringGlow*0.25 + refl*0.18*front + mk*front + spec*0.5*front + holeW*0.4 + poolK*0.7;
  #if OUTER == 0
    col = col*0.5 + uGrid*0.05*(0.6 + 0.4*sin(dAbs*0.09 - uTime*6.0)); alpha *= 0.55;
  #endif
  alpha = mix(alpha, 0.0, holeA); alpha = max(alpha, holeE*0.9);
  float fade = (1.0 - smoothstep(uFar*0.70, uFar, aD))*smoothstep(-120.0, -96.0, aD);
  col = mix(col, uFogColor, smoothstep(uFar*0.35, uFar, aD)*0.5);
  gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(40.0)), clamp(alpha, 0.0, 0.96)*fade);
  ${GLSL_OUT}
}`;
// Drawn in two passes: the inside of the far wall first, then the outer wall the runner stands on.
// (ShaderMaterial does not do this by itself for see-through double-sided surfaces.)
const mkTubeMat = (outer) => new THREE.ShaderMaterial({
  uniforms: tubeU, vertexShader: PATH_VERT, fragmentShader: TUBE_FRAG, defines: { OUTER: outer ? 1 : 0 },
  transparent: true, depthWrite: false, side: outer ? THREE.FrontSide : THREE.BackSide,
});
const tubeGeo = makePathStrip(-120, 500, 4, 40);
const tubeInner = new THREE.Mesh(tubeGeo, mkTubeMat(false));
tubeInner.frustumCulled = false; tubeInner.renderOrder = 1; scene.add(tubeInner);
const tube = new THREE.Mesh(tubeGeo, mkTubeMat(true));
tube.frustumCulled = false; tube.renderOrder = 2; scene.add(tube);

// a stream of energy running through the middle of the tube
const coreMat = new THREE.ShaderMaterial({
  uniforms: { uD: U_D, uTime: U_TIME, uFar: U_FAR, uR: { value: 1.25 }, uGrid: tubeU.uGrid, uBoost: tubeU.uBoost, uSpeedN: U_SPEEDN },
  vertexShader: PATH_VERT,
  fragmentShader: `
uniform float uD; uniform float uTime; uniform float uFar; uniform float uBoost; uniform float uSpeedN; uniform vec3 uGrid;
varying float vAD; varying float vPhi;
void main(){
  float aD = clamp(vAD, -130.0, 520.0);
  float dAbs = uD + aD;
  float f = sin(dAbs*${gf(TAU * 80 / L)} - uTime*(16.0 + uSpeedN*14.0) + sin(vPhi*2.0 + dAbs*${gf(TAU * 17 / L)})*2.2);
  float b = 0.5 + 0.5*f; b = b*b*b*b*b;
  float w = 0.5 + 0.5*sin(dAbs*${gf(TAU * 21 / L)} - uTime*5.0);
  float b2 = 0.4 + 0.6*w*w;
  float fade = (1.0 - smoothstep(uFar*0.6, uFar, aD))*smoothstep(-120.0, -96.0, aD);
  vec3 col = mix(uGrid, vec3(1.0), b*0.6)*(0.3 + b*1.5 + uBoost*0.5)*b2;
  gl_FragColor = vec4(col, fade*(0.22 + 0.6*b));
  ${GLSL_OUT}
}`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const tubeCore = new THREE.Mesh(makePathStrip(-120, 500, 6, 10), coreMat);
tubeCore.frustumCulled = false; tubeCore.renderOrder = 0; scene.add(tubeCore);
// three strands of light that spiral forward inside the glass
const flowMat = new THREE.ShaderMaterial({
  uniforms: { uD: U_D, uTime: U_TIME, uFar: U_FAR, uR: { value: 3.4 }, uGrid: tubeU.uGrid, uGrid2: tubeU.uGrid2, uBoost: tubeU.uBoost, uSpeedN: U_SPEEDN },
  vertexShader: PATH_VERT,
  fragmentShader: `
uniform float uD; uniform float uTime; uniform float uFar; uniform float uBoost; uniform float uSpeedN; uniform vec3 uGrid; uniform vec3 uGrid2;
varying float vAD; varying float vPhi;
void main(){
  float aD = clamp(vAD, -130.0, 520.0); float aPh = clamp(vPhi, -3.2, 3.2);
  float dAbs = uD + aD;
  float band = fract(aPh*0.4774648 + dAbs*${gf(40 / L)} - uTime*(0.5 + uSpeedN*0.9));
  float x = abs(band - 0.5);
  float line = 1.0 - smoothstep(0.012, 0.05, x);
  float glow = (1.0 - smoothstep(0.0, 0.2, x))*0.22;
  float run = 0.5 + 0.5*sin(dAbs*0.12 - uTime*(11.0 + uSpeedN*16.0) + aPh*3.0); run = run*run*run;
  float fade = (1.0 - smoothstep(uFar*0.5, uFar*0.9, aD))*smoothstep(-110.0, -90.0, aD);
  float a = (line*(0.3 + 0.7*run) + glow)*fade*(0.42 + 0.4*uBoost + 0.2*uSpeedN);
  gl_FragColor = vec4(mix(uGrid2, uGrid, run)*a*1.3 + vec3(1.0)*line*run*a*0.6, a);
  ${GLSL_OUT}
}`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const tubeFlow = new THREE.Mesh(makePathStrip(-110, 420, 6, 18), flowMat);
tubeFlow.frustumCulled = false; tubeFlow.renderOrder = 0; scene.add(tubeFlow);

/* ---------- speed streaks that rush past ---------- */
const MAX_STREAKS = 240;
const streakU = { uD: U_D, uTravel: { value: 0 }, uSpeedN: U_SPEEDN, uColor: { value: new THREE.Color(0xa8e4ff) } };
const streaks = (() => {
  const n = MAX_STREAKS, seed = new Float32Array(n * 4 * 4), corner = new Float32Array(n * 4 * 2), pos = new Float32Array(n * 4 * 3), idx = [], rng = mulberry(4242);
  for (let i = 0; i < n; i++) {
    const s = [rng(), rng(), rng(), rng()];
    for (let v = 0; v < 4; v++) {
      seed.set(s, (i * 4 + v) * 4);
      corner[(i * 4 + v) * 2] = v < 2 ? 0 : 1;        // 0 = head (near), 1 = tail (far)
      corner[(i * 4 + v) * 2 + 1] = v % 2 ? 1 : -1;
    }
    const o = i * 4; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: streakU,
    vertexShader: `
uniform float uD; uniform float uTravel; uniform float uSpeedN;
attribute vec4 aSeed; attribute vec2 aCorner; varying float vA;
${GLSL_PATH}
void main(){
  float span = 440.0;
  float rel = mod(aSeed.x*span - uTravel, span) - 50.0;
  float len = (3.0 + aSeed.w*10.0)*(0.2 + uSpeedN*2.4);
  float r = 9.0 + aSeed.z*34.0;
  float ang = aSeed.y*6.2831853;
  vec3 P0; vec3 T0; vec3 N0; vec3 B0; pathFrame(uD + rel, P0, T0, N0, B0);
  vec3 w0 = vec3(P0.x, P0.y, -rel) + (N0*cos(ang) + B0*sin(ang))*r;
  float rel1 = rel + len;
  vec3 P1; vec3 T1; vec3 N1; vec3 B1; pathFrame(uD + rel1, P1, T1, N1, B1);
  vec3 w1 = vec3(P1.x, P1.y, -rel1) + (N1*cos(ang) + B1*sin(ang))*r;
  vec4 v0 = viewMatrix*vec4(w0, 1.0); vec4 v1 = viewMatrix*vec4(w1, 1.0);
  vec3 mid = mix(v0.xyz, v1.xyz, aCorner.x);
  vec3 sidev = normalize(cross(normalize(v1.xyz - v0.xyz), normalize(mid)));
  vec3 vp = mid + sidev*aCorner.y*(0.045 + aSeed.w*0.07);
  vA = (1.0 - aCorner.x)*smoothstep(-50.0, -12.0, rel)*(1.0 - smoothstep(300.0, 385.0, rel))*(0.15 + 0.85*uSpeedN);
  gl_Position = projectionMatrix*vec4(vp, 1.0);
}`,
    fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ float a = clamp(vA, 0.0, 1.0); gl_FragColor = vec4(uColor*a*1.1, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh); return mesh;
})();

/* ---------- drifting stardust around the track ---------- */
const MAX_DUST = 520;
const dustU = { uD: U_D, uTravel: { value: 0 }, uTime: U_TIME, uPx: U_PX, uC1: { value: new THREE.Color(0xff6ad5) }, uC2: { value: new THREE.Color(0x7ad7ff) } };
const dust = (() => {
  const n = MAX_DUST, seed = new Float32Array(n * 4), pos = new Float32Array(n * 3), rng = mulberry(909);
  for (let i = 0; i < n * 4; i++) seed[i] = rng();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: dustU,
    vertexShader: `
uniform float uD; uniform float uTravel; uniform float uTime; uniform float uPx;
attribute vec4 aSeed; varying float vA; varying float vMix;
${GLSL_PATH}
void main(){
  float span = 460.0;
  float rel = mod(aSeed.x*span - uTravel, span) - 40.0;
  float ang = aSeed.y*6.2831853 + uTime*0.05*(aSeed.w - 0.5);
  float r = 8.5 + aSeed.z*aSeed.z*60.0;
  vec3 Pc; vec3 T; vec3 N; vec3 B; pathFrame(uD + rel, Pc, T, N, B);
  vec3 wp = vec3(Pc.x, Pc.y, -rel) + (N*cos(ang) + B*sin(ang))*r;
  vec4 mv = viewMatrix*vec4(wp, 1.0);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = clamp((0.10 + aSeed.w*0.24)*uPx/max(-mv.z, 0.1), 1.0, 22.0);
  vA = smoothstep(-40.0, -15.0, rel)*(1.0 - smoothstep(330.0, 420.0, rel))*(0.6 + 0.4*sin(uTime*3.0 + aSeed.x*50.0));
  vMix = aSeed.w;
}`,
    fragmentShader: `uniform vec3 uC1; uniform vec3 uC2; varying float vA; varying float vMix;
      void main(){ vec2 c = gl_PointCoord - 0.5; float a = (1.0 - smoothstep(0.08, 0.5, length(c)))*clamp(vA, 0.0, 1.0); gl_FragColor = vec4(mix(uC1, uC2, clamp(vMix, 0.0, 1.0))*a*1.5, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; scene.add(p); return p;
})();

/* ---------- the vortex ahead: the barrier into the next universe ---------- */
const vortexU = { uTime: U_TIME, uPow: { value: 0.3 }, uTear: { value: 0 }, uColA: { value: new THREE.Color(0x3a5cff) }, uColB: { value: new THREE.Color(0x9ae6ff) } };
const vortex = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  uniforms: vortexU,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `
uniform float uTime; uniform float uPow; uniform float uTear; uniform vec3 uColA; uniform vec3 uColB; varying vec2 vUv;
void main(){
  vec2 p = vUv*2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x + 1e-5);
  float sw = a*3.0 + log(r + 0.03)*5.0 - uTime*2.2;
  float arms = 0.5 + 0.5*sin(sw);
  float arms2 = 0.5 + 0.5*sin(sw*2.0 + 1.7 + uTime*1.3);
  float fall = exp(-r*r*3.2);
  float core = exp(-r*r*(38.0 - 28.0*uTear));
  float re = (r - 0.42 - 0.2*uTear)*7.0;
  float ringE = exp(-re*re);
  float j = sin(a*9.0 + sin(r*23.0 + uTime*7.0)*1.4 + sin(a*27.0)*0.6);
  float crack = pow(abs(j), 30.0)*smoothstep(0.08, 0.4, r)*(1.0 - smoothstep(0.55, 1.0, r))*uTear;
  vec3 col = mix(uColA, uColB, arms2)*(arms*0.8 + 0.2)*fall*1.5;
  col += vec3(1.0, 0.97, 0.9)*core*(2.2 + 2.2*uTear);
  col += uColB*ringE*0.8;
  col += vec3(1.0)*crack*3.0;
  float alpha = clamp(fall*0.9 + core + crack, 0.0, 1.0)*(1.0 - smoothstep(0.85, 1.0, r))*uPow;
  gl_FragColor = vec4(col*alpha, alpha);
  ${GLSL_OUT}
}`,
  transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
}));
vortex.frustumCulled = false; vortex.renderOrder = -50; scene.add(vortex);

/* ---------- neon floor grid (Glitch Grid universe only) ---------- */
const floorU = { uD: U_D, uTime: U_TIME, uC1: { value: new THREE.Color(0xff4fc3) }, uC2: { value: new THREE.Color(0x35e8ff) } };
const floorGrid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  uniforms: floorU,
  vertexShader: `varying vec3 vW; void main(){ vec4 wp = modelMatrix*vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }`,
  fragmentShader: `
uniform float uD; uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; varying vec3 vW;
float ln(float x){ float f = abs(fract(x - 0.5) - 0.5); float a = max(fwidth(x), 1e-5); return (1.0 - smoothstep(0.03, 0.03 + a*1.5, f))*(1.0 - smoothstep(0.2, 0.55, a)); }
void main(){
  float gx = vW.x/24.0; float gz = (uD - vW.z)/24.0;
  float g = max(ln(gx), ln(gz));
  float dist = length(vW.xz - cameraPosition.xz);
  float fade = 1.0 - smoothstep(120.0, 900.0, dist);
  vec3 col = mix(uC1, uC2, 0.5 + 0.5*sin(gz*0.35 - uTime*0.6))*g*0.75;
  gl_FragColor = vec4(col*fade, g*fade);
  ${GLSL_OUT}
}`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
}));
floorGrid.rotation.x = -Math.PI / 2; floorGrid.scale.set(2600, 2600, 1); floorGrid.frustumCulled = false; floorGrid.renderOrder = -40; floorGrid.visible = false;
scene.add(floorGrid);
