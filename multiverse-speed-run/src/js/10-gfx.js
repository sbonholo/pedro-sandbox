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
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}`;
const skyBakeMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uNebA: { value: new THREE.Color() }, uNebB: { value: new THREE.Color() }, uNeb: { value: 1 }, uSide: { value: 0 }, uSeed: { value: 0 }, uMode: { value: 0 } },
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
let skyRT = null, envRT = makeSkyRT(256), envMap = null;
const pmrem = new THREE.PMREMGenerator(renderer);
function bakeSky(rt, u, hue, seed) {
  const sk = u.sky, U = skyBakeMat.uniforms;
  const set = (uni, hex) => { uni.value.set(hex); if (hue) uni.value.offsetHSL(hue, 0, 0); };
  set(U.uTop, sk.top); set(U.uMid, sk.mid); set(U.uHor, sk.hor); set(U.uBot, sk.bot); set(U.uNebA, sk.nebA); set(U.uNebB, sk.nebB);
  U.uNeb.value = sk.neb; U.uSide.value = sk.side; U.uSeed.value = seed; U.uMode.value = u.mode;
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
const starsU = { uPx: { value: 1 }, uAmt: { value: 1 }, uTime: { value: 0 } };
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
    vertexShader: `attribute vec3 aCol; attribute float aSize; uniform float uPx; uniform float uAmt; uniform float uTime; varying vec3 vCol;
      void main(){ float tw = 0.75 + 0.25*sin(uTime*2.0 + position.x*91.0 + position.y*57.0);
        vCol = aCol*uAmt*tw; vec4 p = projectionMatrix * viewMatrix * vec4(position*100.0 + cameraPosition, 1.0); gl_Position = p.xyww; gl_PointSize = aSize*uPx; }`,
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
    void main(){ vec3 n = normalize(vWN); float b = sin(vN.y*13.0 + sin(vN.x*3.0 + vN.z*2.0)*1.3);
      vec3 base = mix(uC1, uC2, 0.5 + 0.5*b); float l = max(dot(n, uSun), 0.0);
      float rim = pow(clamp(1.0 - dot(n, normalize(cameraPosition - vW)), 0.0, 1.0), 2.6);
      vec3 col = base*(0.05 + 1.0*l) + uRim*rim*(0.2 + 0.9*l);
      gl_FragColor = vec4(col, 1.0); ${GLSL_OUT} }`,
  fog: false,
});
const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), planetMat); skyGroup.add(planet);
const planetRing = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.25, 72), new THREE.MeshBasicMaterial({ color: 0xa8875f, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false }));
planetRing.rotation.set(1.25, 0.3, 0); planet.add(planetRing);
const moonMat = planetMat.clone();
moonMat.uniforms.uC1.value.set(0x6a6a7a); moonMat.uniforms.uC2.value.set(0xb8b8c8); moonMat.uniforms.uRim.value.set(0xd8d8f0);
const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), moonMat); skyGroup.add(moon);
