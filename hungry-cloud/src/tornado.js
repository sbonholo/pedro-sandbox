// One tornado: spinning funnel, face, hat, flying bits and the circle on the ground.
import * as THREE from 'three';
import { U } from './materials.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const H = 2.55, SPLIT = 0.66, WIDE = 0.95; // height, where the round top starts, widest radius
export function prof(h) { if (h < SPLIT) { const u = h / SPLIT; return 0.13 + (WIDE - 0.13) * (0.78 * u * u * (3 - 2 * u) + 0.22 * u); } const u = (h - SPLIT) / (1 - SPLIT); return WIDE * Math.sqrt(Math.max(0, 1 - u * u)); }

// the real funnel: how wide it is at height h (0 ground, 1 top), in circle sizes
export const FH = 2.75; export const funnel = h => 0.13 + 0.6 * Math.pow(h, 1.3);
export const LOOKS = {
  classic: { n: 'Classic', s: 0, top: '#ffffff', bot: '#6fa3e6' },
  santa: { n: 'Santa', s: 0, top: '#ffffff', bot: '#7f9fe0', hat: 'santa' },
  real: { n: 'Real wind', s: 0, top: '#cfc6b8', bot: '#5a5148', real: true },
  candy: { n: 'Cotton candy', s: 1, top: '#ffd9ee', bot: '#e06fb4', hat: 'bow' },
  storm: { n: 'Storm', s: 3, top: '#99a5c4', bot: '#333b5c', brows: true, bolt: 1 },
  cool: { n: 'Cool', s: 5, top: '#d8fff0', bot: '#35b39a', hat: 'shades' },
  rainbow: { n: 'Rainbow', s: 7, top: '#ffffff', bot: '#9d86e6', rain: 1 },
  king: { n: 'King', s: 9, top: '#fff0b0', bot: '#dd8f1f', hat: 'crown' },
  // rivals only
  sand: { n: 'Sand', s: 99, top: '#ffe2ac', bot: '#c98a3f' }, lava: { n: 'Lava', s: 99, top: '#ffc08a', bot: '#d63a2c', brows: true }, lime: { n: 'Lime', s: 99, top: '#e4ffb0', bot: '#5da832' }, grape: { n: 'Grape', s: 99, top: '#e2ccff', bot: '#7a48c9', hat: 'bow' }, ice: { n: 'Ice', s: 99, top: '#e6fbff', bot: '#2ba9d6', hat: 'shades' },
};
export const LOOK_KEYS = Object.keys(LOOKS);

const geo = (() => {
  const NU = 60, rows = []; for (let i = 0; i <= 34; i++) rows.push(i / 34 * SPLIT); for (let i = 1; i <= 16; i++) rows.push(SPLIT + (1 - SPLIT) * Math.sin(i / 16 * PI / 2));
  const pos = [], th = [], idx = []; for (const h of rows) for (let j = 0; j <= NU; j++) { const a = j / NU * PI * 2, r = prof(h); pos.push(Math.sin(a) * r, h * H, Math.cos(a) * r); th.push(a, h); }
  const w = NU + 1; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < NU; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(th, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
})();
const SHAPE = `uniform float uTime,uSpin,uWob;
  float prf(float h){ if(h<${SPLIT}){ float u=h/${SPLIT}; return .13+${(WIDE - 0.13).toFixed(3)}*(.78*u*u*(3.-2.*u)+.22*u); } float u=(h-${SPLIT})/${(1 - SPLIT).toFixed(3)}; return ${WIDE}*sqrt(max(0.,1.-u*u)); }
  float fmask(vec2 t){ float a=mod(t.x+3.14159,6.28318)-3.14159; return smoothstep(1.05,.55,length(vec2(a,(t.y-.8)*4.8))); }
  float lobe(vec2 t){ return abs(sin(t.x*1.5+t.y*17.-uSpin)); }`;
function mat() {
  return new THREE.ShaderMaterial({ transparent: true,
    uniforms: { uTime: U.uTime, uSun: U.uSun, uSunC: U.uSunC, uSpin: { value: 0 }, uWob: { value: 0 }, uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uRain: { value: 0 }, uFlash: { value: 0 }, uGhost: { value: 0 } },
    vertexShader: `attribute vec2 aT; varying vec2 vT; varying vec3 vN,vW; ${SHAPE}
      vec3 P(vec2 t){ float r=prf(t.y); float m=fmask(t); float lo=lobe(t); r+=(.03+.13*r)*(lo-.72)*(1.-.88*m)*smoothstep(1.,.93,t.y); r*=1.+uWob*.05*sin(t.y*14.-uTime*18.);
        float k=1.-smoothstep(0.,.75,t.y); vec2 c=vec2(sin(t.y*5.-uTime*3.1),cos(t.y*4.3-uTime*2.7))*.085*k*smoothstep(0.,.12,t.y); return vec3(c.x+sin(t.x)*r,t.y*${H},c.y+cos(t.x)*r); }
      void main(){ vT=aT; vec3 p=P(aT); vec3 a=P(aT+vec2(.05,0.)), b=P(vec2(aT.x,min(aT.y+.012,1.))), b2=P(vec2(aT.x,max(aT.y-.012,0.))); vec3 n=cross(a-p,b-b2); n=length(n)<1e-6?vec3(0.,1.,0.):normalize(n); if(aT.y>.985) n=vec3(0.,1.,0.);
      vN=normalize(mat3(modelMatrix)*n); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vT; varying vec3 vN,vW; uniform vec3 uTop,uBot,uSun,uSunC; uniform float uRain,uFlash,uGhost; ${SHAPE}
      vec3 hsv(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      void main(){ if(uGhost>.5 && mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5 && sin(uTime*16.)>0.) discard;
      vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float d=smoothstep(.05,.95,dot(N,normalize(uSun))*.5+.5), m=fmask(vT), lo=lobe(vT);
      float fine=.5+.5*sin(vT.x*6.+vT.y*52.-uSpin*2.6); float cr=mix(smoothstep(0.,.62,lo),1.,m*.92); float hi=mix(smoothstep(.55,1.,lo)*(.75+.25*fine),.86,m);
      vec3 top=uTop; if(uRain>.5) top=mix(vec3(1.),hsv(fract(vT.y*1.15+vT.x*.159-uTime*.08)),.55);
      vec3 c=mix(uBot*.72,uBot,cr); c=mix(c,top,clamp(hi*(.42+.62*d)+.18*smoothstep(.4,1.,vT.y)*cr,0.,1.)); c*=mix(vec3(1.),uSunC,.2*d); c*=.86+.2*d; c*=mix(.72,1.,smoothstep(0.,.3,vT.y));
      c+=pow(1.-max(dot(N,V),0.),2.8)*.28*(.35+d)+uFlash*vec3(.9,.95,1.); gl_FragColor=vec4(c,mix(.42,1.,smoothstep(.28,.62,vT.y)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
/* layers of swirling dust; the noise picture gives the streaks */
const NUr = 40, NVr = 22, shellG = (() => { const pos = [], t = [], idx = []; for (let i = 0; i <= NVr; i++) for (let j = 0; j <= NUr; j++) { const h = i / NVr, a = j / NUr * PI * 2, r = funnel(h); pos.push(Math.sin(a) * r, h * FH, Math.cos(a) * r); t.push(a, h); } const w = NUr + 1; for (let i = 0; i < NVr; i++) for (let j = 0; j < NUr; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); return g; })();
function shell(o) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uN: U.uN, uSun: U.uSun, uSunC: U.uSunC, uStorm: U.uStorm, uK: { value: o.k }, uSk: { value: o.skirt ? 1 : 0 }, uSeed: { value: o.seed }, ...o.u },
    vertexShader: `attribute vec2 aT; varying vec2 vT; varying vec3 vN,vV; uniform float uTime,uK,uSk,uSeed; uniform sampler2D uN;
      vec3 P(vec2 t){ if(uSk>.5){ float r=.2+.95*t.y; return vec3(sin(t.x)*r,.5*uK*sin(3.1416*pow(t.y,.55))+.02,cos(t.x)*r); }
        float r=(.13+.6*pow(t.y,1.3))*uK; r*=1.+.16*sin(t.x*2.+t.y*7.-uTime*5.+uSeed)*t.y+.08*sin(t.x*3.-t.y*11.-uTime*7.); vec2 c=vec2(sin(t.y*3.4-uTime*1.15+uSeed),cos(t.y*2.9-uTime*.93+uSeed))*.2*t.y*(1.15-.4*t.y); return vec3(c.x+sin(t.x)*r,t.y*${FH},c.y+cos(t.x)*r); }
      void main(){ vT=aT; vec3 p=P(aT),a=P(aT+vec2(.08,0.)),b=P(aT+vec2(0.,.03)); vN=normalize(mat3(modelMatrix)*cross(a-p,b-p)); vec4 w=modelMatrix*vec4(p,1.); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vT; varying vec3 vN,vV; uniform sampler2D uN; uniform vec3 uTop,uBot,uSun,uSunC; uniform float uTime,uK,uSk,uSeed,uA,uRain,uGlow,uFlash,uStorm,uGhost;
      vec3 hsv(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      void main(){ float u=vT.x/6.28318, h=vT.y, sp=uTime*(uSk>.5?.42:.62+.25*(1.-h));
      vec2 q=uSk>.5?vec2(u*3.+sp,h*.5-uTime*.12+uSeed):vec2(u*2.+sp+h*1.25,h*.85-uTime*.2+uSeed*.37); vec4 a=texture2D(uN,q), b=texture2D(uN,vec2(u*4.+sp*1.7+h*2.6,h*2.1-uTime*.33)); vec4 f=texture2D(uN,vec2(u*7.+sp*2.6+h*4.5,h*1.3));
      float n=a.r*.5+b.g*.33+f.g*.17; vec3 N=normalize(vN),V=normalize(vV); float fr=abs(dot(N,V));
      float al=smoothstep(.22,.66,n)*.92; float edge=smoothstep(.0,.38,fr);
      float v=uSk>.5?smoothstep(0.,.12,h)*smoothstep(1.,.35,h):smoothstep(0.,.03,h)*smoothstep(1.,.62,h)*(1.-.25*h);
      al*=edge*v*uA; float lit=dot(N*(gl_FrontFacing?1.:-1.),normalize(uSun))*.5+.5; vec3 top=uTop; if(uRain>.5) top=mix(vec3(.9),hsv(fract(h*1.1+u-uTime*.1)),.7);
      vec3 c=mix(uBot,top,clamp(n*1.25+lit*.5-.52,0.,1.)); c*=mix(vec3(.55,.6,.68),uSunC*1.05,lit)*(1.-.28*uStorm); c+=uTop*uGlow*n*(1.4-h)+uFlash*vec3(.8,.87,1.);
      if(uGhost>.5) al*=.35+.3*sin(uTime*14.); gl_FragColor=vec4(c,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  return m;
}
/* the circle: dark swirl inside, coloured growth meter around the edge */
const discG = new THREE.PlaneGeometry(2.3, 2.3); discG.rotateX(-PI / 2);
function disc() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color('#ffd23f') }, uP: { value: 0 }, uK: { value: 0 }, uMe: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 p; void main(){ p=vec2(position.x,-position.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform vec3 uC; uniform float uTime,uP,uK,uMe,uA; void main(){ float r=length(p), w=max(fwidth(r),.0008), a=atan(p.x,p.y); float ed=mix(.055,.085,uMe)+uK*.05;
      float ins=smoothstep(1.-ed,1.-ed-w,r); float sw=.5+.5*sin(a*4.+log(r+.05)*9.+uTime*7.); vec4 c=vec4(mix(vec3(.05,.08,.2),vec3(.75,.88,1.),smoothstep(.72,1.,sw)*.55*r),ins*(.5-.3*r)*mix(.6,1.,uMe));
      float rim=smoothstep(1.+w,1.,r)*smoothstep(1.-ed-w,1.-ed,r); float f=(a+3.14159)/6.28318; f=1.-f; float full=step(fract(f+.5),uP); vec3 rc=mix(mix(uC*.35+.05,vec3(1.),.55*(1.-uMe)*0.),uC,max(full,1.-uMe)); c=mix(c,vec4(rc+uK*.5,1.),rim*mix(mix(.55,1.,full),1.,1.-uMe));
      float o=smoothstep(1.06,1.,r)*step(1.,r); c=mix(c,vec4(.06,.12,.25,1.),o*.35*(1.-rim)); if(c.a<.01) discard; gl_FragColor=vec4(c.rgb,c.a*uA);
      #include <colorspace_fragment>
      }` });
}

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }), ball = new THREE.SphereGeometry(1, 18, 12);
const M = { dk: std('#1d2440', { roughness: 0.15 }), wh: new THREE.MeshBasicMaterial({ color: '#fff' }), pk: new THREE.MeshBasicMaterial({ color: '#ff8fa9', transparent: true, opacity: 0.8, depthWrite: false }), m1: new THREE.MeshBasicMaterial({ color: '#7a1f3d' }), m2: new THREE.MeshBasicMaterial({ color: '#ff7d93' }), red: std('#d92f36', { roughness: 0.8 }), sn: std('#fff', { roughness: 0.95 }), bow: std('#ff4f8b'), gl: std('#14161f', { roughness: 0.08, metalness: 0.3 }), au: std('#ffc62e', { roughness: 0.22, metalness: 0.75, side: THREE.DoubleSide }), rb: std('#e8395a', { roughness: 0.1 }), sw: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), bit: std('#a9865f', { roughness: 0.9 }), bit2: std('#5f8f46', { roughness: 0.9 }) };
const cheekG = new THREE.CircleGeometry(0.1, 18), smileG = new THREE.TorusGeometry(0.1, 0.02, 8, 18, PI), browG = new THREE.BoxGeometry(0.24, 0.055, 0.05), swG = [0.5, 0.8, 1.08].map((r, i) => new THREE.TorusGeometry(r, 0.022, 5, 30, 1.5 + i * 0.35)), bitG = new THREE.BoxGeometry(0.09, 0.06, 0.07);
const add = (p, g, m, x, y, z, s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); p.add(o); return o; };
const HATS = {
  santa(g) { let x = 0, y = 0, a = 0; for (let i = 0; i < 6; i++) { const r = 0.36 * (1 - i / 6.6), c = add(g, new THREE.CylinderGeometry(r * 0.82, r, 0.17, 18), M.red, x, y + 0.08, 0); c.rotation.z = -a; a += 0.2; x += Math.sin(a) * 0.14; y += Math.cos(a) * 0.14; } add(g, ball, M.sn, x + 0.05, y - 0.02, 0, [0.12, 0.12, 0.12]); add(g, new THREE.TorusGeometry(0.36, 0.095, 10, 24), M.sn, 0, 0, 0).rotation.x = PI / 2; g.position.set(0.05, H - 0.03, 0); g.rotation.set(0.12, 0, -0.14); },
  bow(g) { for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(0.2, 0.34, 16), M.bow, s * 0.18, 0, 0, [1, 1, 0.55]).rotation.z = s * PI / 2; add(g, ball, M.bow, 0, 0, 0, [0.1, 0.1, 0.1]); g.position.set(0.4, H - 0.02, 0.2); g.rotation.set(0.3, 0, -0.4); },
  shades(g) { for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.19, 0.17, 0.05, 24), M.gl, s * 0.24, 0, -Math.abs(s) * 0.02, [1, 1, 0.8]).rotation.set(PI / 2, 0, -s * 0.2); add(g, new THREE.BoxGeometry(0.62, 0.05, 0.05), M.gl, 0, 0.075, 0.02); on(g, 0, 0.57, 0.1); },
  crown(g) { add(g, new THREE.CylinderGeometry(0.4, 0.35, 0.2, 24, 1, true), M.au, 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(g, new THREE.ConeGeometry(0.1, 0.24, 8), M.au, Math.sin(a) * 0.38, 0.2, Math.cos(a) * 0.38); add(g, ball, M.rb, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4, [0.05, 0.05, 0.05]); } g.position.set(0, H + 0.02, 0); g.rotation.set(0.1, 0, -0.08); },
};
// put something on the round top: az = left/right, el = up
const RY = H * (1 - SPLIT), CY = H * SPLIT, nv = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
function on(o, az, el, out = 0) { const c = Math.cos(el), s = Math.sin(el); nv.set(Math.sin(az) * c / WIDE, s / RY, Math.cos(az) * c / WIDE).normalize(); o.position.set(Math.sin(az) * c * WIDE, CY + s * RY, Math.cos(az) * c * WIDE).addScaledVector(nv, out); o.rotation.set(-Math.asin(nv.y), Math.atan2(nv.x, nv.z), 0, 'YXZ'); return o; }
void Z;

export class Tornado {
  constructor(scene) {
    this.scene = scene; this.sq = this.sv = this.kick = 0; this.r = new THREE.Group(); const u = this.u = { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uA: { value: 0.8 }, uRain: { value: 0 }, uGlow: { value: 0 }, uFlash: { value: 0 }, uGhost: { value: 0 } }, seed = Math.random() * 9;
    [[{ k: 0.45 }, 1], [{ k: 0.78 }, 2], [{ k: 1.12 }, 3], [{ k: 0.42, skirt: true }, 4]].forEach(([o, i]) => { const m = new THREE.Mesh(shellG, shell({ ...o, seed: seed + i, u })); m.frustumCulled = false; m.renderOrder = 5 + i * 0.1; this.r.add(m); });
    const sh = this.shadow = new THREE.Mesh(shellG, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.castShadow = true; sh.scale.set(0.62, 0.95, 0.62); sh.frustumCulled = false; this.r.add(sh);
    this.disc = new THREE.Mesh(discG, disc()); this.disc.renderOrder = 2; this.disc.frustumCulled = false; scene.add(this.r, this.disc);
  }
  flash() { this.u.uFlash.value = 1; if (this.mat) this.mat.uniforms.uFlash.value = 1; }
  toonBody() {
    const scene = this.scene; this.g = new THREE.Group(); this.mat = mat(); const b = this.body = new THREE.Mesh(geo, this.mat); b.castShadow = true; b.frustumCulled = false; b.renderOrder = 5; this.g.add(b);
    scene.add(this.g);
    this.face = new THREE.Group(); this.g.add(this.face); this.eyes = []; this.hats = {}; this.spin = Math.random() * 9; this.blink = 1 + Math.random() * 3;
    for (const s of [-1, 1]) { const e = new THREE.Group(); add(e, ball, M.dk, 0, 0, 0, [0.105, 0.15, 0.055]); add(e, ball, M.wh, 0.03, 0.06, 0.047, [0.04, 0.05, 0.016]); add(e, ball, M.wh, -0.03, -0.055, 0.047, [0.018, 0.022, 0.011]); this.face.add(on(e, s * 0.3, 0.56, 0.0)); this.eyes.push(e); this.face.add(on(add(this.face, cheekG, M.pk, 0, 0, 0, [1.1, 0.75, 1]), s * 0.56, 0.3, 0.025)); }
    this.mouth = new THREE.Group(); add(this.mouth, ball, M.m1, 0, 0, 0, [0.16, 0.16, 0.04]); add(this.mouth, ball, M.m2, 0, -0.07, 0.022, [0.1, 0.065, 0.03]); this.face.add(on(this.mouth, 0, 0.3, 0.012));
    const sm = this.smile = new THREE.Group(); add(sm, smileG, M.dk, 0, 0.05, 0).rotation.z = PI; this.face.add(on(sm, 0, 0.3, 0.02));
    this.brows = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Group(); add(w, browG, M.dk, 0, 0, 0).rotation.z = s * 0.4; this.brows.add(on(w, s * 0.3, 0.83, 0.03)); } this.face.add(this.brows);
    for (const k in HATS) { const g = new THREE.Group(); HATS[k](g); this.hats[k] = g; this.g.add(g); }
    this.arcs = swG.map((g, i) => { const w = new THREE.Group(), t = add(w, g, M.sw, 0, [0.35, 0.8, 1.2][i], 0); t.rotation.x = PI / 2 + 0.1 * (i - 1); this.g.add(w); return w; });
    this.bits = []; for (let i = 0; i < 7; i++) this.bits.push(add(this.g, bitG, i % 3 ? M.bit : M.bit2, 0, 0, 0));
  }
  look(k, color) {
    const L = LOOKS[k] || LOOKS.classic, D = this.disc.material.uniforms; this.L = L; this.toon = !L.real; this.top = this.toon ? 1.62 : FH; D.uC.value.set(color); D.uMe.value = color === '#ffd23f' ? 1 : 0; this.r.visible = !this.toon;
    const u = this.u; u.uTop.value.set(L.top); u.uBot.value.set(L.bot); u.uRain.value = L.rain || 0; u.uGlow.value = L.glow || 0;
    if (this.toon) { if (!this.g) this.toonBody(); const m = this.mat.uniforms; m.uTop.value.set(L.top); m.uBot.value.set(L.bot); m.uRain.value = L.rain || 0; for (const h in this.hats) this.hats[h].visible = h === L.hat; this.brows.visible = !!L.brows; } if (this.g) this.g.visible = this.toon;
  }
  // s: {x,y,z,R,vx,vz,p growth 0..1, eating, happy, scared, menu, yaw, ghost, hide, k, S circle, gy ground height, a how solid}
  update(dt, s) {
    const { R } = s, t = U.uTime.value; const body = this.toon ? this.g : this.r; body.visible = !s.hide; this.disc.visible = !s.hide && !s.menu; if (s.hide) return;
    this.sv += (-this.sq * 190 - this.sv * 13) * dt; this.sq = clamp(this.sq + this.sv * dt, -0.3, 0.36); this.kick *= Math.exp(-dt * 6);
    const L = Math.max(1, R * 0.35), f = Math.min(1, dt * 8), sq = this.sq * (this.toon ? 1 : 0.5), k = R * (this.toon ? (s.menu ? 0.95 : 0.64) : 1) * (s.k ?? 1); body.position.set(s.x, s.y, s.z); body.scale.set(k * (1 - sq * 0.45), k * (1 + sq * 0.8), k * (1 - sq * 0.45));
    body.rotation.x = lerp(body.rotation.x, s.menu ? 0 : -0.15 + clamp(s.vz * 0.012 / L, -0.2, 0.2), f); body.rotation.z = lerp(body.rotation.z, s.menu ? 0 : clamp(-s.vx * 0.018 / L, -0.26, 0.26), f);
    const fl = this.u.uFlash; fl.value *= Math.exp(-dt * 7); if (this.L.bolt && Math.random() < dt * 0.9) fl.value = 0.6; this.u.uGhost.value = s.ghost ? 1 : 0; this.u.uA.value = s.a ?? 0.85;
    if (this.toon) { const u = this.mat.uniforms, sp = Math.hypot(s.vx, s.vz) / Math.max(1, R * 0.4); this.spin += dt * (5.2 + Math.min(4, sp * 0.25) + (s.eating ? 2.5 : 0)); u.uSpin.value = this.spin; u.uWob.value = Math.min(1, Math.abs(this.sv) * 0.12); u.uFlash.value *= Math.exp(-dt * 7); u.uGhost.value = s.ghost ? 1 : 0; body.rotation.y = s.menu ? s.yaw : lerp(body.rotation.y, clamp(s.vx * 0.05 / L, -0.45, 0.45), f);
      this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3; const op = s.scared ? 0.55 : s.eating ? 0.7 + 0.5 * Math.abs(Math.sin(t * 15)) : s.happy || s.menu ? 0.9 : 0; this.mouth.visible = op > 0; this.smile.visible = !op; this.mouth.scale.set(s.scared ? 0.7 : 1.1, op, 1); for (const e of this.eyes) e.scale.setScalar(s.scared ? 1.18 : 1), e.scale.y *= this.blink < 0 ? 0.12 : 1;
      this.arcs.forEach((a, i) => { a.rotation.y = -t * (7 - i * 1.3) + i * 2; }); this.bits.forEach((b, i) => { const h = 0.12 + ((i * 0.137 + t * 0.11 * (1 + i % 2)) % 0.75), r = prof(h) * 1.12 + 0.12, a = -t * (6 - h * 3) + i * 2.3; b.position.set(Math.sin(a) * r, h * H, Math.cos(a) * r); b.rotation.set(t * 5 + i, t * 4, 0); }); }
    const S = s.S * (1 + this.kick * 0.05), D = this.disc.material.uniforms; this.disc.position.set(s.x, s.gy + 0.012 * R, s.z); this.disc.scale.set(S, 1, S); D.uP.value = s.p; D.uK.value = this.kick;
  }
  dispose() { this.r.children.forEach(m => m.material.dispose()); this.r.removeFromParent(); this.g?.removeFromParent(); this.mat?.dispose(); this.disc.removeFromParent(); this.disc.material.dispose(); }
}
