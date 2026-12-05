/* ---------- surface helpers (scene space: the runner is always at z = 0, forward is -z) ---------- */
const _sf = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
function surf(d, th, h, out) {
  const o = frameAt(d, _sf), c = Math.cos(th), s = Math.sin(th), rr = R + h;
  return out.set(o.p.x + (o.n.x * c + o.b.x * s) * rr, o.p.y + (o.n.y * c + o.b.y * s) * rr, (o.n.z * c + o.b.z * s) * rr - (d - G.d));
}
const mkFrame = () => ({ pos: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3() });
function surfFrame(d, th, h, o) {
  const f = frameAt(d, _sf), c = Math.cos(th), s = Math.sin(th), rr = R + h;
  o.up.set(f.n.x * c + f.b.x * s, f.n.y * c + f.b.y * s, f.n.z * c + f.b.z * s);
  o.right.set(f.b.x * c - f.n.x * s, f.b.y * c - f.n.y * s, f.b.z * c - f.n.z * s);
  o.fwd.copy(f.t);
  o.pos.set(f.p.x + o.up.x * rr, f.p.y + o.up.y * rr, o.up.z * rr - (d - G.d));
  return o;
}
const _v2 = new THREE.Vector2();
const _v3a = new THREE.Vector3(), _v3b = new THREE.Vector3(), _v3c = new THREE.Vector3();
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _col = new THREE.Color(), _col2 = new THREE.Color();
const Z_AXIS = new THREE.Vector3(0, 0, 1), Y_AXIS = new THREE.Vector3(0, 1, 0);

/* ---------- renderer ---------- */
const canvas = $('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
} catch (err) {
  const b = $('bootmsg');
  if (b) { b.dataset.fixed = '1'; b.textContent = 'This device could not start 3D graphics. Try a different browser.'; }
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x05060f, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2600);
let viewPortrait = false, needRender = true;

const QUALITY = {
  high:   { pr: 2,   bloom: true,  blur: true,  msaa: 4, sky: 2048, streaks: 240, dust: 520, props: 1.0 },
  medium: { pr: 1.5, bloom: true,  blur: true,  msaa: 0, sky: 1536, streaks: 180, dust: 360, props: 0.8 },
  fast:   { pr: 1,   bloom: false, blur: false, msaa: 0, sky: 1024, streaks: 110, dust: 200, props: 0.55 },
};
let qLevel = 'high';
function pickQuality() {
  const forced = QS.get('q');
  if (QUALITY[forced]) return forced;
  if (QUALITY[S.set.quality]) return S.set.quality;
  if (QUALITY[S.set.autoLevel]) return S.set.autoLevel;
  return IS_TOUCH ? 'medium' : 'high';
}
const Q = () => QUALITY[qLevel];

/* ---------- post-processing: bloom, then speed blur, shockwave ripple, heat shimmer and a little colour split ---------- */
const U_TIME_REF = { value: 0 };
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uBlur: { value: 0 }, uCA: { value: 0 }, uWarp: { value: 0 },
    uShockR: { value: 9 }, uShockS: { value: 0 }, uHaze: { value: 0 }, uTime: U_TIME_REF, uAspect: { value: 1.7 }, uTint: { value: new THREE.Color(0, 0, 0) }, uHero: { value: new THREE.Vector2(0.5, 0.35) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uCenter; uniform float uBlur; uniform float uCA; uniform float uWarp;
    uniform float uShockR; uniform float uShockS; uniform float uHaze; uniform float uTime; uniform float uAspect; uniform vec3 uTint; uniform vec2 uHero; varying vec2 vUv;
    void main(){
      vec2 dir = vUv - uCenter; float dist = length(dir);
      vec2 uv = vUv - dir*uWarp*(0.35 - dist*dist);
      // a shockwave ring that ripples outward across the screen
      float dl = length(vec2(dir.x*uAspect, dir.y)); float sh = dl - uShockR;
      float ring = exp(-min(sh*sh*120.0, 30.0))*uShockS;
      uv -= (dir/max(dist, 1e-4))*ring*0.035;
      // the air shimmers at the edges at extreme speed
      float edge = smoothstep(0.22, 0.7, dist);
      uv += vec2(sin(vUv.y*64.0 + uTime*21.0), cos(vUv.x*52.0 - uTime*17.0))*uHaze*0.0024*edge;
      // blur grows toward the edges, and the runner's own patch of screen stays sharp
      float amt = uBlur*smoothstep(0.05, 0.75, dist)*(0.2 + 0.8*smoothstep(0.06, 0.3, length((vUv - uHero)*vec2(uAspect, 1.0))));
      vec3 acc = vec3(0.0); float tw = 0.0;
      for(int i = 0; i < 8; i++){ float t = float(i)/7.0; float w = 1.0 - t*0.55; acc += texture2D(tDiffuse, uv - dir*amt*t*0.34).rgb*w; tw += w; }
      vec3 col = acc/tw;
      float ca = (uCA + uBlur*0.4)*dist*0.022;
      col.r = mix(col.r, texture2D(tDiffuse, uv - dir*ca).r, 0.65);
      col.b = mix(col.b, texture2D(tDiffuse, uv + dir*ca).b, 0.65);
      col += vec3(1.0, 0.95, 0.82)*ring*0.3 + uTint*edge;
      gl_FragColor = vec4(col, 1.0);
    }`,
};
let composer = null, bloomPass = null, finalPass = null;
function buildComposer() {
  if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); if (bloomPass) bloomPass.dispose(); composer = null; bloomPass = null; finalPass = null; }
  if (!Q().bloom) return;
  composer = new EffectComposer(renderer);
  if (Q().msaa) { composer.renderTarget1.samples = Q().msaa; composer.renderTarget2.samples = Q().msaa; }
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.42, 1.0);
  composer.addPass(bloomPass);
  finalPass = new ShaderPass(FinalShader);
  composer.addPass(finalPass);
  composer.addPass(new OutputPass());
}

/* ---------- fog + lights (colours come from the universe) ---------- */
const fogU = { uFogColor: { value: new THREE.Color(0x1c0b3c) }, uFogNear: { value: 150 }, uFogFar: { value: 640 } };
scene.fog = new THREE.Fog(0x1c0b3c, 150, 640);
const hemi = new THREE.HemisphereLight(0xa48cff, 0x2a0a44, 1.2); scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xffffff, 1.6); keyLight.position.set(-60, 80, 30); scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x5ad0ff, 1.1); rimLight.position.set(70, 30, -60); scene.add(rimLight);

/* ---------- sky: painted once per universe into a texture, then shown on a dome ---------- */
const SKY_FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uBot; uniform vec3 uNebA; uniform vec3 uNebB;
uniform float uNeb; uniform float uSide; uniform float uSeed; uniform float uMode;
float hash31(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0 - 2.0*f);
  float a = mix(mix(hash31(i), hash31(i + vec3(1.0,0.0,0.0)), f.x), mix(hash31(i + vec3(0.0,1.0,0.0)), hash31(i + vec3(1.0,1.0,0.0)), f.x), f.y);
  float b = mix(mix(hash31(i + vec3(0.0,0.0,1.0)), hash31(i + vec3(1.0,0.0,1.0)), f.x), mix(hash31(i + vec3(0.0,1.0,1.0)), hash31(i + vec3(1.0,1.0,1.0)), f.x), f.y);
  return mix(a, b, f.z);
}
float fbm(vec3 p){ float a = 0.5; float s = 0.0; for(int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
uniform float uFar; uniform float uStarAmt;
float h11(float n){ return fract(sin(n*127.1 + 3.7)*43758.5453); }
float ridge(float lon, float f, float s){
  vec3 p = vec3(cos(lon)*f, sin(lon)*f, s); float h = 0.0; float a = 0.5;
  for(int i = 0; i < 4; i++){ float n = vnoise(p); h += a*(1.0 - abs(2.0*n - 1.0)); p = p*2.13 + vec3(3.1, 1.7, 0.4); a *= 0.5; }
  return h;
}
float hill(float lon, float f, float s){ vec3 p = vec3(cos(lon)*f, sin(lon)*f, s); return vnoise(p)*0.6 + vnoise(p*2.3 + 5.0)*0.28 + vnoise(p*5.1 + 9.0)*0.12; }
float adiff(float a, float b){ float d = a - b; return atan(sin(d), cos(d)); }
// a row of towers around the horizon: x = building, y = lit window
vec2 skyline(float a, float y, float N, float base, float hmin, float hmax, float sd){
  float cell = floor(a*N); float fx = fract(a*N); float r = h11(cell + sd);
  float top = base + hmin + hmax*r*r + step(0.9, r)*hmax*0.45;
  float inside = (1.0 - smoothstep(top - 0.002, top + 0.002, y))*step(0.07, fx)*step(fx, 0.93);
  vec2 wf = vec2(fract(fx*5.0), fract((y - base)*150.0));
  float lit = step(0.66, hash31(vec3(floor(fx*5.0), floor((y - base)*150.0), cell + sd)));
  lit *= step(0.2, wf.x)*step(wf.x, 0.8)*step(0.25, wf.y)*step(wf.y, 0.8);
  return vec2(inside, lit*inside);
}
// a row of crystal spires: x = inside, y = facet shade, z = distance below the edge, w = height up the spire
vec4 spires(float a, float y, float N, float base, float hmin, float hmax, float sd){
  float cell = floor(a*N); float fx = fract(a*N); float r = h11(cell + sd); float tip = 0.3 + 0.4*h11(cell + sd + 9.0);
  float prof = fx < tip ? fx/tip : (1.0 - fx)/(1.0 - tip);
  float top = base + (hmin + hmax*r*r)*prof - (1.0 - prof)*0.05;
  float inside = 1.0 - smoothstep(top - 0.003, top + 0.003, y);
  return vec4(inside, fx < tip ? 0.55 : 1.0, max(top - y, 0.0), clamp((y - base + 0.1)/(hmax + 0.1), 0.0, 1.0));
}
void main(){
  float lon = (vUv.x - 0.5)*6.28318530718; float lat = (vUv.y - 0.5)*3.14159265359;
  vec3 dir = vec3(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon));
  float y = dir.y;
  vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.32, y));
  col = mix(col, uTop, smoothstep(0.22, 0.85, y));
  col = mix(uBot, col, smoothstep(-0.55, 0.02, y));
  col += uHor*exp(-y*y*38.0)*0.12;
  vec3 q = dir*2.1 + vec3(uSeed*3.1, uSeed*1.7, -uSeed*2.3);
  float w1 = fbm(q*1.15 + 3.0);
  float w2 = fbm(q*1.6 - 5.0 + w1*2.2);
  float n = fbm(q*1.05 + vec3(w1, w2, w1 - w2)*2.3);
  float cloud = smoothstep(0.36, 0.70, n);
  float fil = smoothstep(0.40, 0.70, fbm(q*3.3 + w2*3.2)); fil *= fil;
  float side = mix(1.0, smoothstep(-0.30, 0.50, dir.x), uSide);
  vec3 nc = mix(uNebA, uNebB, smoothstep(0.34, 0.62, w2));
  col += nc*(cloud*0.68 + fil*cloud*0.38 + fil*0.09)*uNeb*side;
  col += vec3(1.0, 0.92, 1.0)*pow(cloud*fil, 2.0)*0.4*uNeb*side;
  if(uMode < 0.5){
    float left = 1.0 - smoothstep(-0.55, 0.25, dir.x);
    float yy = (y + 0.02)/0.16;
    col += uHor*exp(-yy*yy)*left*0.4;
  } else if(uMode > 2.5 && uMode < 3.5){
    float band = fbm(vec3(lon*2.2, 1.0, uSeed));
    float curt = pow(0.5 + 0.5*sin(lon*34.0 + fbm(vec3(lon*5.0, y*3.0, 2.0))*9.0), 3.0);
    float ya = (y - 0.34)/0.22;
    float hh = exp(-ya*ya);
    col += mix(uNebA, uNebB, band)*smoothstep(0.35, 0.7, band)*curt*hh*1.3;
  } else if(uMode > 3.5 && uMode < 4.5){
    vec3 sd = normalize(vec3(0.0, 0.16, -1.0));
    float ang = acos(clamp(dot(dir, sd), -1.0, 1.0));
    float disc = 1.0 - smoothstep(0.30, 0.31, ang);
    float sy = (dir.y - sd.y)/0.30;
    float stripes = min(1.0, step(0.0, sy) + step(0.25, fract((sy + 1.0)*7.0)));
    vec3 sunc = mix(vec3(1.0, 0.25, 0.65), vec3(1.0, 0.9, 0.3), smoothstep(-0.8, 0.9, sy));
    col = mix(col, sunc*1.0, disc*stripes);
    col += vec3(1.0, 0.3, 0.7)*exp(-ang*ang*7.0)*0.16;
  } else if(uMode > 4.5 && uMode < 5.5){
    float r = acos(clamp(-dir.z, -1.0, 1.0));
    float a = atan(dir.y, dir.x + 1e-5);
    float sp = sin(a*3.0 + log(r + 0.06)*5.5 + fbm(dir*3.0)*4.0);
    float sp2 = sin(a*5.0 - log(r + 0.06)*8.0 + 1.3);
    float fall = exp(-r*r*0.55);
    col += mix(uNebA, uNebB, 0.5 + 0.5*sp2)*(0.5 + 0.5*sp)*fall*0.4;
    col += vec3(1.0, 0.9, 0.75)*exp(-r*r*22.0)*0.7;
  } else if(uMode > 5.5 && uMode < 6.5){
    // divine: a sun high ahead with rays fanning out, and a bright band of cloud on the horizon
    vec3 sd = normalize(vec3(0.0, 0.62, -0.78));
    float ang = acos(clamp(dot(dir, sd), -1.0, 1.0));
    float az = atan(dir.x, dir.y*0.78 + dir.z*0.62 + 1e-5);
    float rr = 0.5 + 0.5*sin(az*14.0 + fbm(vec3(az*2.0, 1.0, uSeed))*5.0);
    col += vec3(1.0, 0.88, 0.6)*rr*rr*rr*exp(-ang*1.6)*0.2;
    col += vec3(1.0, 0.9, 0.7)*exp(-ang*ang*12.0)*0.6;
    float cy = (y + 0.05)/0.2;
    float cb = smoothstep(0.42, 0.75, fbm(vec3(lon*1.6, y*7.0, uSeed)))*exp(-cy*cy);
    col = mix(col, vec3(0.85, 0.72, 0.52), cb*0.45);
  } else if(uMode > 6.5 && uMode < 7.5){
    // dark matter: a black hole that swallows the stars, with a thin burning ring and a tilted disc of light
    vec3 bd = normalize(vec3(0.42, 0.34, -0.84));
    float ang = acos(clamp(dot(dir, bd), -1.0, 1.0));
    float dx = dot(dir, normalize(vec3(bd.z, 0.0, -bd.x))); float dy = dir.y - bd.y;
    float el = length(vec2(dx, dy*4.5));
    float de = (el - 0.36)/0.1; float disc = exp(-de*de)*(0.6 + 0.4*sin(dx*30.0 + uSeed));
    float rg = (ang - 0.2)/0.022; float ringB = exp(-rg*rg);
    float ha = (ang - 0.3)/0.13;
    col += uNebA*exp(-ha*ha)*0.3;
    col *= smoothstep(0.172, 0.2, ang);
    col += mix(uNebB, vec3(1.0, 0.9, 0.8), 0.65)*ringB*1.2 + mix(uNebA, vec3(1.0, 0.8, 0.9), 0.4)*disc*0.8;
  } else if(uMode > 8.5){
    // inferno: the glow of a sea of fire below, with dark smoke climbing out of it
    float gy = (y + 0.38)/0.34;
    col += vec3(1.0, 0.3, 0.04)*exp(-gy*gy)*0.42*(0.55 + 0.45*fbm(vec3(lon*3.0, y*4.0, uSeed)));
    float smoke = smoothstep(0.45, 0.8, fbm(vec3(lon*2.0, y*3.0 - 1.0, uSeed + 4.0)));
    col *= 1.0 - smoke*0.5*smoothstep(-0.1, 0.5, y);
  }
  // ---- a band of faint stars and dust across the sky ----
  float aa = lon*0.15915494309 + 0.5;
  {
    float bd = dot(dir, normalize(vec3(0.3, 0.8, 0.52))); float band = exp(-bd*bd*16.0);
    float dust = fbm(dir*5.0 + 2.0);
    col += mix(uNebB, vec3(1.0), 0.45)*band*dust*dust*0.2*uStarAmt;
    col += vec3(1.0, 0.96, 0.9)*smoothstep(0.84, 0.97, vnoise(dir*150.0))*band*0.5*uStarAmt;
  }
  // ---- far scenery on the horizon and the ground far below, different in each universe ----
  float fadeS = smoothstep(-0.1, -0.4, y);
  vec2 fp = dir.xz/max(-y, 0.05);
  if(uFar > 0.5 && uFar < 1.5){
    // city: two rows of far towers with lit windows, and street lights below
    vec2 s1 = skyline(aa, y, 150.0, -0.03, 0.03, 0.13, uSeed*7.0 + 1.0);
    vec2 s2 = skyline(aa + 0.0031, y, 84.0, -0.08, 0.02, 0.11, uSeed*7.0 + 40.0);
    float wfade = smoothstep(-0.32, -0.06, y);
    col = mix(col, mix(uBot, uHor, 0.34), s1.x);
    col += mix(vec3(1.0, 0.8, 0.5), vec3(0.4, 0.9, 1.0), h11(floor(aa*150.0)))*s1.y*0.3*wfade;
    col = mix(col, uBot*1.4 + vec3(0.01, 0.0, 0.03), s2.x);
    col += mix(vec3(1.0, 0.75, 0.45), vec3(1.0, 0.35, 0.8), h11(floor(aa*84.0) + 3.0))*s2.y*0.65*wfade;
    vec2 gq = abs(fract(fp*1.5) - 0.5);
    float st = 1.0 - smoothstep(0.0, 0.05, min(gq.x, gq.y));
    col += mix(uHor, vec3(1.0, 0.7, 0.4), 0.4)*st*fadeS*0.3*(0.4 + 0.6*vnoise(vec3(fp*0.7, 3.0)));
  } else if(uFar > 1.5 && uFar < 2.5){
    // frozen: two snowy mountain ranges and a cracked sea of ice
    float m1 = -0.03 + 0.22*ridge(lon, 2.2, uSeed + 1.0);
    float sl1 = ridge(lon + 0.03, 2.2, uSeed + 1.0) - ridge(lon - 0.03, 2.2, uSeed + 1.0);
    float in1 = 1.0 - smoothstep(m1 - 0.003, m1 + 0.003, y);
    float st1 = vnoise(vec3(cos(lon)*46.0, sin(lon)*46.0, y*9.0));
    vec3 c1 = mix(vec3(0.06, 0.15, 0.28)*(0.75 + 0.5*st1), vec3(0.72, 0.9, 1.0)*(0.5 + 0.5*clamp(sl1*14.0, -1.0, 1.0)), smoothstep(0.02 + 0.05*st1, 0.0, m1 - y)*0.9);
    col = mix(col, mix(c1, uHor, 0.3), in1);
    float m2 = -0.1 + 0.16*ridge(lon + 1.3, 3.6, uSeed + 7.0);
    float sl2 = ridge(lon + 1.33, 3.6, uSeed + 7.0) - ridge(lon + 1.27, 3.6, uSeed + 7.0);
    float in2 = 1.0 - smoothstep(m2 - 0.003, m2 + 0.003, y);
    float st2 = vnoise(vec3(cos(lon)*60.0, sin(lon)*60.0, y*12.0 + 4.0));
    vec3 c2 = mix(vec3(0.025, 0.08, 0.17)*(0.7 + 0.6*st2), vec3(0.6, 0.82, 1.0)*(0.5 + 0.5*clamp(sl2*14.0, -1.0, 1.0)), smoothstep(0.015 + 0.04*st2, 0.0, m2 - y)*0.85);
    col = mix(col, c2, in2);
    float cr = abs(vnoise(vec3(fp*2.2, 1.0)) - 0.5); float cr2 = abs(vnoise(vec3(fp*5.5, 4.0)) - 0.5);
    float crack = (1.0 - smoothstep(0.0, 0.035, cr)) + 0.5*(1.0 - smoothstep(0.0, 0.03, cr2));
    vec3 ice = mix(vec3(0.02, 0.07, 0.14), vec3(0.08, 0.24, 0.38), vnoise(vec3(fp*0.6, 2.0)));
    col = mix(col, ice, smoothstep(-0.12, -0.2, y)*0.85);
    col += vec3(0.5, 0.85, 1.0)*crack*fadeS*0.28;
  } else if(uFar > 2.5 && uFar < 3.5){
    // crystal: glowing spires, small ones far away and giants nearer
    vec4 a1 = spires(aa, y, 52.0, -0.05, 0.03, 0.16, uSeed*3.0 + 2.0);
    col = mix(col, mix(uNebB*0.12, uNebA*0.3, a1.w)*a1.y + col*0.25, a1.x*0.85);
    col += uNebA*exp(-a1.z*90.0)*a1.x*0.4;
    vec4 a2 = spires(aa + 0.011, y, 34.0, -0.1, 0.05, 0.34, uSeed*3.0 + 30.0);
    float sheen = 0.75 + 0.5*vnoise(vec3(aa*400.0, y*14.0, 3.0));
    col = mix(col, mix(uNebB*0.1, uNebA*0.42, a2.w*a2.w)*a2.y*sheen + col*0.12, a2.x*0.94);
    col += mix(uNebA, vec3(1.0), 0.45)*exp(-a2.z*110.0)*a2.x*0.7;
    col = mix(col, uBot + uNebA*0.05*vnoise(vec3(fp*1.4, 2.0)), smoothstep(-0.12, -0.24, y)*0.8);
    col += uNebA*smoothstep(0.78, 0.95, vnoise(vec3(fp*2.6, 7.0)))*fadeS*0.5;
  } else if(uFar > 3.5 && uFar < 4.5){
    // inferno: black peaks veined with lava, a burning volcano, and a sea of fire
    float dl = adiff(lon, -1.2);
    float cone = min(0.27 - abs(dl)*0.62, 0.215 + abs(dl)*0.5);
    float m = max(-0.05 + 0.2*ridge(lon, 2.3, uSeed + 2.0), cone);
    float inM = 1.0 - smoothstep(m - 0.003, m + 0.003, y);
    col = mix(col, vec3(0.045, 0.012, 0.008) + vec3(0.14, 0.035, 0.01)*smoothstep(0.1, 0.0, m - y), inM);
    float lv = abs(vnoise(vec3(cos(lon)*10.0, sin(lon)*10.0, y*16.0 + uSeed)) - 0.5);
    col += vec3(1.0, 0.33, 0.04)*(1.0 - smoothstep(0.0, 0.03, lv))*smoothstep(0.02, 0.14, m - y)*inM*0.9;
    float cy = y - 0.225;
    col += vec3(1.0, 0.36, 0.06)*exp(-(dl*dl*70.0 + cy*cy*260.0))*0.9*(1.0 - inM*0.6);
    col += vec3(1.0, 0.3, 0.05)*exp(-dl*dl*45.0 - max(y - 0.22, 0.0)*5.0)*step(0.22, y)*0.28*(0.6 + 0.4*fbm(vec3(dl*9.0, y*7.0, uSeed)));
    float c = abs(fbm(vec3(fp*0.9, uSeed)) - 0.5);
    col = mix(col, vec3(0.05, 0.012, 0.006), smoothstep(-0.1, -0.22, y)*0.9);
    col += vec3(1.0, 0.32, 0.04)*(1.0 - smoothstep(0.0, 0.05, c))*fadeS*0.9;
  } else if(uFar > 4.5 && uFar < 5.5){
    // ancient: far dunes, five pyramids, and rippled sand nearer
    float d1 = -0.03 + 0.09*hill(lon, 3.0, uSeed + 1.0);
    col = mix(col, mix(uHor*0.5, uBot, 0.25), 1.0 - smoothstep(d1 - 0.003, d1 + 0.003, y));
    for(int i = 0; i < 5; i++){
      float fi = float(i);
      float dd = adiff(lon, -1.57 + (fi - 2.0)*0.95 + (h11(fi + uSeed*5.0) - 0.5)*0.5);
      float top = -0.035 + 0.1 + 0.14*h11(fi*3.0 + 1.0 + uSeed) - abs(dd)*0.85;
      float inP = (1.0 - smoothstep(top - 0.003, top + 0.003, y))*step(-0.2, y);
      vec3 pc = (dd < 0.0 ? uHor*0.72 : uHor*0.27)*(0.86 + 0.14*step(0.5, fract(y*70.0)));
      col = mix(col, pc, inP);
    }
    float d2 = -0.1 + 0.12*hill(lon + 2.0, 2.0, uSeed + 3.0);
    float rip = 0.8 + 0.4*vnoise(vec3(cos(lon)*30.0, sin(lon)*30.0, y*90.0));
    col = mix(col, mix(uHor*0.26, uBot, 0.4)*rip, 1.0 - smoothstep(d2 - 0.003, d2 + 0.003, y));
  } else if(uFar > 5.5 && uFar < 6.5){
    // meteor storm: broken black spires, and craters still glowing on the ground
    float m = -0.05 + 0.17*ridge(lon, 3.4, uSeed + 4.0) + 0.07*ridge(lon + 0.4, 11.0, uSeed + 9.0);
    float inM = 1.0 - smoothstep(m - 0.003, m + 0.003, y);
    col = mix(col, vec3(0.03, 0.01, 0.008) + uHor*0.22*smoothstep(0.06, 0.0, m - y), inM);
    float lv = abs(vnoise(vec3(cos(lon)*8.0, sin(lon)*8.0, y*12.0 + uSeed)) - 0.5);
    col += vec3(1.0, 0.4, 0.08)*(1.0 - smoothstep(0.0, 0.02, lv))*smoothstep(0.03, 0.16, m - y)*inM*0.5*smoothstep(-0.14, -0.08, y);
    col = mix(col, vec3(0.04, 0.012, 0.008), smoothstep(-0.1, -0.22, y)*0.9);
    col += vec3(1.0, 0.4, 0.08)*smoothstep(0.72, 0.92, vnoise(vec3(fp*0.8, 2.0)))*fadeS*0.8;
  } else if(uFar > 6.5 && uFar < 7.5){
    // divine: towers of cloud on the horizon and a golden sea of cloud below
    float t = -0.03 + 0.13*hill(lon, 4.0, uSeed + 2.0) + 0.035*vnoise(vec3(cos(lon)*26.0, sin(lon)*26.0, y*34.0));
    float inC = 1.0 - smoothstep(t - 0.02, t + 0.01, y);
    col = mix(col, mix(vec3(0.42, 0.31, 0.24), vec3(0.95, 0.84, 0.66), smoothstep(0.16, 0.0, t - y)), inC*0.9);
    float cs = fbm(vec3(fp*0.55, uSeed + 3.0));
    col = mix(col, mix(vec3(0.3, 0.21, 0.17), vec3(0.74, 0.6, 0.44), smoothstep(0.3, 0.72, cs)), smoothstep(-0.06, -0.2, y)*0.92);
  } else if(uFar > 7.5 && uFar < 8.5){
    // glitch: wireframe mountains and a neon grid floor
    float cell = floor(aa*30.0); float fx = fract(aa*30.0); float r = h11(cell + uSeed*9.0);
    float top = -0.04 + (0.03 + 0.17*r*r)*(1.0 - abs(2.0*fx - 1.0));
    float inW = (1.0 - smoothstep(top - 0.002, top + 0.002, y))*step(-0.06, y);
    col = mix(col, vec3(0.03, 0.0, 0.08), inW*0.92);
    col += vec3(0.2, 0.9, 1.0)*exp(-abs(y - top)*380.0)*0.9;
    col += vec3(1.0, 0.25, 0.7)*inW*step(0.88, fract((top - y)*55.0))*0.3;
    vec2 gq = abs(fract(fp*0.8) - 0.5);
    float ln = 1.0 - smoothstep(0.0, 0.035 + 0.01*length(fp), min(gq.x, gq.y));
    col = mix(col, vec3(0.02, 0.0, 0.06), smoothstep(-0.04, -0.1, y)*0.9);
    col += mix(vec3(1.0, 0.2, 0.7), vec3(0.2, 0.9, 1.0), smoothstep(-0.1, -0.6, y))*ln*smoothstep(-0.03, -0.3, y)*0.8;
  }
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}`;
const skyBakeMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uNebA: { value: new THREE.Color() }, uNebB: { value: new THREE.Color() }, uNeb: { value: 1 }, uSide: { value: 0 }, uSeed: { value: 0 }, uMode: { value: 0 }, uFar: { value: 0 }, uStarAmt: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false,
});
const skyBakeScene = new THREE.Scene();
const skyBakeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyBakeMat);
skyBakeQuad.frustumCulled = false; skyBakeScene.add(skyBakeQuad);
const skyBakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function makeSkyRT(w) {
  const rt = new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  rt.texture.minFilter = THREE.LinearFilter; rt.texture.magFilter = THREE.LinearFilter;
  rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.wrapT = THREE.ClampToEdgeWrapping;
  return rt;
}
// which far scenery the sky painter adds for a universe
const FAR_SCENE = { city: 1, frozen: 2, crystal: 3, inferno: 4, ancient: 5, meteor: 6, divine: 7, glitch: 8 };
let skyRT = null, envRT = makeSkyRT(256), envMap = null;
const pmrem = new THREE.PMREMGenerator(renderer);
function bakeSky(rt, u, hue, seed) {
  const sk = u.sky, U = skyBakeMat.uniforms;
  const set = (uni, hex) => { uni.value.set(hex); if (hue) uni.value.offsetHSL(hue, 0, 0); };
  set(U.uTop, sk.top); set(U.uMid, sk.mid); set(U.uHor, sk.hor); set(U.uBot, sk.bot); set(U.uNebA, sk.nebA); set(U.uNebB, sk.nebB);
  U.uNeb.value = sk.neb; U.uSide.value = sk.side; U.uSeed.value = seed; U.uMode.value = u.mode; U.uFar.value = FAR_SCENE[u.id] || 0; U.uStarAmt.value = sk.stars;
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(skyBakeScene, skyBakeCam); renderer.setRenderTarget(prev);
}
const skyMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, uGain: { value: 1 } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `uniform sampler2D tA; uniform float uGain; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir);
      vec2 uv = vec2(atan(d.z, d.x + 1e-6)*0.15915494309 + 0.5, asin(clamp(d.y, -1.0, 1.0))*0.31830988618 + 0.5);
      gl_FragColor = vec4(texture2D(tA, uv).rgb*uGain, 1.0);
      ${GLSL_OUT}
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat);
skyDome.frustumCulled = false; skyDome.renderOrder = -100; scene.add(skyDome);

/* crisp stars on top of the painted sky */
const starsU = { uPx: { value: 1 }, uAmt: { value: 1 }, uTime: { value: 0 }, uLow: { value: -2 } };   // uLow: stars below this height are hidden by far scenery
const stars = (() => {
  const n = 1500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), rng = mulberry(77);
  for (let i = 0; i < n; i++) {
    const z = rng() * 2 - 1, a = rng() * TAU, r = Math.sqrt(1 - z * z);
    pos[i * 3] = r * Math.cos(a); pos[i * 3 + 1] = z; pos[i * 3 + 2] = r * Math.sin(a);
    const t = rng(), b = 0.6 + rng() * 1.8;
    col[i * 3] = (0.75 + 0.25 * t) * b; col[i * 3 + 1] = (0.8 + 0.1 * rng()) * b; col[i * 3 + 2] = (1.0 - 0.25 * t) * b;
    siz[i] = 0.9 + Math.pow(rng(), 6) * 3.2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: starsU,
    vertexShader: `attribute vec3 aCol; attribute float aSize; uniform float uPx; uniform float uAmt; uniform float uTime; uniform float uLow; varying vec3 vCol;
      void main(){ float tw = 0.75 + 0.25*sin(uTime*2.0 + position.x*91.0 + position.y*57.0);
        vCol = aCol*uAmt*tw*smoothstep(uLow - 0.06, uLow + 0.05, position.y); vec4 p = projectionMatrix * viewMatrix * vec4(position*100.0 + cameraPosition, 1.0); gl_Position = p.xyww; gl_PointSize = aSize*uPx; }`,
    fragmentShader: `varying vec3 vCol; void main(){ vec2 c = gl_PointCoord - 0.5; float a = 1.0 - smoothstep(0.1, 0.5, length(c)); gl_FragColor = vec4(clamp(vCol, 0.0, 4.0)*a, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -99; scene.add(p); return p;
})();

/* a far planet that sits still in the sky */
const skyGroup = new THREE.Group(); scene.add(skyGroup);
const planetMat = new THREE.ShaderMaterial({
  uniforms: { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uRim: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(-0.5, 0.6, 0.6).normalize() } },
  vertexShader: `varying vec3 vN; varying vec3 vWN; varying vec3 vW; void main(){ vN = normal; vWN = normalize(mat3(modelMatrix)*normal); vec4 wp = modelMatrix*vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }`,
  fragmentShader: `uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uRim; uniform vec3 uSun; varying vec3 vN; varying vec3 vWN; varying vec3 vW;
    float ph(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
    float pn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0 - 2.0*f);
      return mix(mix(mix(ph(i), ph(i + vec3(1.0,0.0,0.0)), f.x), mix(ph(i + vec3(0.0,1.0,0.0)), ph(i + vec3(1.0,1.0,0.0)), f.x), f.y),
                 mix(mix(ph(i + vec3(0.0,0.0,1.0)), ph(i + vec3(1.0,0.0,1.0)), f.x), mix(ph(i + vec3(0.0,1.0,1.0)), ph(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z); }
    void main(){ vec3 n = normalize(vWN); vec3 o = normalize(vN);
      float turb = pn(o*3.0 + 7.0)*0.6 + pn(o*7.0 + 2.0)*0.3 + pn(o*16.0)*0.1;
      float lat = o.y + (turb - 0.5)*0.22;
      float b = 0.5 + 0.5*sin(lat*11.0 + sin(lat*4.3)*2.0);
      b = mix(b, pn(vec3(o.x*2.0, lat*24.0, o.z*2.0)), 0.4);                       // fine streaks along the bands
      vec2 sv = vec2(atan(o.z, o.x) - 0.6, (o.y + 0.28)*2.6); float storm = exp(-dot(sv, sv)*22.0);
      vec3 base = mix(uC1, uC2, smoothstep(0.2, 0.8, b)); base = mix(base, mix(uC2, vec3(1.0), 0.3), storm*0.7);
      float l = smoothstep(-0.12, 0.5, dot(n, uSun));
      float fr = clamp(1.0 - dot(n, normalize(cameraPosition - vW)), 0.0, 1.0);
      vec3 col = base*(0.035 + 1.05*l) + uRim*(fr*fr*fr)*(0.18 + 1.1*l);
      gl_FragColor = vec4(col, 1.0); ${GLSL_OUT} }`,
  fog: false,
});
const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), planetMat); skyGroup.add(planet);
const planetRing = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.3, 96, 1), new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(0xa8875f) } },
  vertexShader: `varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uColor; varying float vR;
    void main(){ float t = (vR - 1.35)/0.95;
      float a = 0.55 + 0.45*sin(t*42.0 + sin(t*9.0)*3.0); a *= 0.6 + 0.4*sin(t*150.0);
      a *= smoothstep(0.0, 0.06, t)*smoothstep(1.0, 0.9, t)*(1.0 - 0.85*smoothstep(0.03, 0.0, abs(t - 0.56)));   // one clear gap
      gl_FragColor = vec4(uColor*(0.7 + 0.5*t), a*0.62); ${GLSL_OUT} }`,
  transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
}));
planetRing.rotation.set(1.25, 0.3, 0); planet.add(planetRing);
const moonMat = planetMat.clone();
moonMat.uniforms.uC1.value.set(0x6a6a7a); moonMat.uniforms.uC2.value.set(0xb8b8c8); moonMat.uniforms.uRim.value.set(0xd8d8f0);
const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), moonMat); skyGroup.add(moon);

/* ---------- surface detail: procedural texture for rock, carved stone and metal, added to a standard material ---------- */
function surfDetail(mat, kind = 'rock') {
  const body = {
    rock: `float dn = dnoise(dp)*0.55 + dnoise(dp*2.7)*0.3 + dnoise(dp*7.1)*0.15;
      float vein = smoothstep(0.43, 0.5, dn)*smoothstep(0.57, 0.5, dn);
      diffuseColor.rgb *= (0.62 + 0.75*dn)*(1.0 - 0.35*vein);`,
    stone: `float dn = dnoise(dp*2.2)*0.6 + dnoise(dp*6.0)*0.4;
      float course = fract(vObjP.y*0.9); float vein = 1.0 - smoothstep(0.0, 0.06, course)*smoothstep(1.0, 0.94, course);
      diffuseColor.rgb *= (1.0 - 0.3*vein)*(0.76 + 0.48*dn);`,
    metal: `float dn = dnoise(vec3(vObjP.x*9.0, vObjP.y*0.7, vObjP.z*9.0) + vObjSeed*5.0); float vein = 0.0;
      diffuseColor.rgb *= 0.82 + 0.36*dn;`,
  }[kind === 'lava' ? 'rock' : kind];
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP; varying float vObjSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vObjP = position*vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vObjSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719)))*43758.5453);
        #else
          vObjP = position; vObjSeed = 0.0;
        #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vObjP; varying float vObjSeed;
        float dhash(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
        float dnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0 - 2.0*f);
          return mix(mix(mix(dhash(i), dhash(i + vec3(1.0,0.0,0.0)), f.x), mix(dhash(i + vec3(0.0,1.0,0.0)), dhash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
                     mix(mix(dhash(i + vec3(0.0,0.0,1.0)), dhash(i + vec3(1.0,0.0,1.0)), f.x), mix(dhash(i + vec3(0.0,1.0,1.0)), dhash(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 dp = vObjP*0.55 + vObjSeed*17.0;
        ${body}`);
    // lava rock: the glow gathers in the cracks instead of covering the whole stone
    if (kind === 'lava') sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.3 + 3.2*vein;');
  };
  mat.customProgramCacheKey = () => 'surf-' + kind;
  return mat;
}
