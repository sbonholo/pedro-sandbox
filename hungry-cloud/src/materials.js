import * as THREE from 'three';

/* one small noise picture gives every surface its grain (cheap on phones) */
export const noiseTex = (() => {
  const S = 256, d = new Uint8Array(S * S * 4); let a = 99; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const layer = c => { const g = Float32Array.from({ length: c * c }, r); return (x, y) => { const u = x / S * c, v = y / S * c, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), G = (p, q) => g[(q % c) * c + p % c]; return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; }; };
  const L = [4, 8, 16, 32, 64, 128].map(layer), nrm = v => Math.max(0, Math.min(255, (v - 0.5) * 1.75 * 255 + 128));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = L.map(f => f(x, y)), o = (y * S + x) * 4; d[o] = nrm(v[0] * 0.5 + v[1] * 0.27 + v[2] * 0.14 + v[3] * 0.09); d[o + 1] = nrm(v[2] * 0.5 + v[3] * 0.3 + v[4] * 0.2); d[o + 2] = nrm(v[4] * 0.55 + v[5] * 0.45); d[o + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
// uniforms shared by every material
export const U = { uTime: { value: 0 }, uN: { value: noiseTex }, uCloud: { value: new THREE.Vector3() }, uR: { value: 1 }, uCut: { value: 1 }, uShore: { value: -999 }, uDeep: { value: new THREE.Color() }, uShal: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff') }, uStorm: { value: 0 }, uWet: { value: 0 } };
const WAVE = `uniform float uTime; float wave(vec2 p){ return .22*sin(p.x*.24+uTime*1.1)+.16*sin(p.y*.31+uTime*1.35)+.09*sin((p.x+p.y)*.55+uTime*1.8); }`;
const BUMP = `vec3 bmp(vec3 N, vec3 P, float h, float s){ vec3 dx=dFdx(P), dy=dFdy(P); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-s*g); }`;
// surface kinds, painted on the models in models.js
export const K = { PLAIN: 0, GLASS: 1, GLOW: 2, BRICK: 3, WALL: 4, ROOF: 5, LEAF: 6, WOOD: 7, PAINT: 8, METAL: 9, ROCK: 10, GRASS: 11, SAND: 12, FACADE: 13, ASPHALT: 14, PAVE: 15 };
const SURFACE = ground => `#include <color_fragment>
  int id=int(vM.x+.5); vec3 c=diffuseColor.rgb; float gR=.82,gM=0.,gH=0.,gB=0.; vec3 gE=vec3(0.);
  vec3 an=abs(vLN); vec2 q=${ground ? 'an.y>.6?vWP.xz:vec2(vWP.x+vWP.z,vWP.y)' : 'an.y>.6?vLP.xz:(an.x>an.z?vLP.zy:vLP.xy)'}; float dist=length(vViewPosition), nearK=clamp(1.-dist/90.,0.,1.);
  vec4 n1=texture2D(uN,q*.037+vSeed), n2=texture2D(uN,q*.21+vSeed.yx);
  if(id==0){ c*=.86+.26*n2.r; gH=n2.g*.02; gB=1.; }
  else if(id==1){ vec2 w=floor(q*.7+vSeed*40.); float k=fract(sin(dot(w,vec2(12.9,78.2)))*43758.5); c=mix(vec3(.17,.23,.28),vec3(.34,.42,.48),k)*(.8+.5*n1.r); gR=.05+.05*n2.r; gM=.78; }
  else if(id==2){ gE=c*.9; }
  else if(id==3){ vec2 b=q/vec2(.62,.24); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b), w=fwidth(b); float fade=clamp(1.6-max(w.x,w.y)*3.,0.,1.); float m=smoothstep(.0,.07+w.x,f.x)*smoothstep(1.,.93-w.x,f.x)*smoothstep(0.,.14+w.y,f.y)*smoothstep(1.,.86-w.y,f.y); float t=fract(sin(dot(floor(b),vec2(41.3,289.1)))*4375.5); vec3 bc=c*(.72+.5*t)*(.85+.3*n2.g); c=mix(c*.95,mix(vec3(.55,.52,.48),bc,m),fade); c*=.82+.32*n1.r; gH=m*.03*fade; gB=1.; gR=.9; }
  else if(id==4){ float st=texture2D(uN,vec2(q.x*.23+vSeed.x,q.y*.018)).g; c*=.74+.3*st+.16*n2.g; c*=.9+.12*n1.r; c*=mix(.72,1.,smoothstep(0.,1.6,vLP.y+n2.r)); gH=n2.b*.015; gB=1.; gR=.88; }
  else if(id==5){ vec2 b=vec2(q.x/.55,q.y/.38); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b); float t=fract(sin(dot(floor(b),vec2(17.3,91.7)))*4375.5), fd=clamp(1.5-fwidth(b.y)*2.5,0.,1.); c*=mix(.95,(.7+.45*t)*(.62+.38*smoothstep(0.,.3,f.y)),fd); c*=.8+.35*n1.r; gH=f.y*.05*fd; gB=1.; gR=.9; }
  else if(id==6){ vec4 l=texture2D(uN,q*.33+vSeed), l2=texture2D(uN,q*.95+vSeed.yx); float k=l.b*.55+l2.g*.45; c*=mix(.34,1.45,smoothstep(.2,.85,k)); c=mix(c,c*vec3(1.25,1.12,.6),smoothstep(.6,.95,n1.r)*.5); gH=k*.34; gB=1.; gR=.72; float fr=abs(dot(normalize(vNormal),normalize(vViewPosition))); if(k>fr*1.9+.32) discard; }
  else if(id==7){ float g=texture2D(uN,vec2(q.x*.9,q.y*.07)+vSeed).g*.5+texture2D(uN,vec2(q.x*.07,q.y*.9)+vSeed).g*.5; c*=.62+.7*g; gH=g*.03; gB=1.; gR=.8; }
  else if(id==8){ c*=.92+.14*n2.b*nearK; float dirt=smoothstep(.9,.2,vLP.y+n2.r*.5); c=mix(c,vec3(.32,.28,.24)*.6,dirt*.35); gR=mix(.2,.75,dirt*.6); gM=.12; }
  else if(id==9){ c*=.75+.4*n2.g; gR=.38+.25*n2.r; gM=.55; }
  else if(id==10){ float k=n2.r*.5+texture2D(uN,q*.6).g*.5; c*=.5+.85*k; gH=k*.3; gB=1.; gR=.93; }
  else if(id==11){ vec4 g=texture2D(uN,q*.55), g2=texture2D(uN,q*1.7), g3=texture2D(uN,q*.012); c*=mix(.62,1.34,g.b*.5+g2.b*.5); c=mix(c,vec3(.42,.38,.16)*.9,smoothstep(.55,.9,g3.r)*.5+smoothstep(.72,.95,n2.r)*.25); gH=(g.b+g2.b)*.05; gB=1.; gR=.95; }
  else if(id==12){ vec4 g=texture2D(uN,q*.9); float rp=sin(q.y*2.4+q.x*.5+n2.r*9.)*.5+.5; c*=.84+.14*g.b+.1*n1.r+.06*rp; c=mix(c,c*.8,smoothstep(.62,.9,n2.g)*.4); gH=rp*.035+g.b*.03; gB=1.; gR=.95; }
  else if(id==13){ vec2 b=vLP.xz; if(an.y<.6){ vec2 w=q/vec2(2.7,3.3); vec2 f=fract(w), wd=fwidth(w); float m=smoothstep(.2,.2+wd.x,f.x)*smoothstep(.8,.8-wd.x,f.x)*smoothstep(.24,.24+wd.y,f.y)*smoothstep(.82,.82-wd.y,f.y)*step(1.,w.y); float k=fract(sin(dot(floor(w)+vSeed*9.,vec2(12.9,78.2)))*43758.5); c*=.75+.35*n2.g; c=mix(c,mix(vec3(.1,.14,.18),vec3(.3,.38,.44),k),m); gR=mix(.85,.12,m); gM=m*.6; if(k>.93) gE=vec3(.9,.65,.3)*m*.5; } else c=mix(c,vec3(.42),.6)*(.7+.5*n2.r); }
  else if(id==14){ vec4 g=texture2D(uN,q*1.3); float cr=smoothstep(.035,.0,abs(n2.r-.5))*smoothstep(.55,.75,n1.r); c*=.72+.42*g.b+.22*n1.r-.1; c*=1.-.55*cr; c=mix(c,c*.72,smoothstep(.6,.63,n1.g)*.5); gH=g.b*.02; gB=1.; gR=.9; float pd=smoothstep(.52,.72,n1.r)*uWet; gR=mix(gR,.06,pd); c*=1.-.35*max(pd,uWet*.5); gB*=1.-pd; }
  else if(id==15){ vec4 g=texture2D(uN,q*.8); c*=.76+.22*g.b+.2*n1.r+.06*n2.g; c=mix(c,c*.7,smoothstep(.66,.9,n2.r)*.45); gH=g.b*.015; gB=1.; gR=mix(.88,.4,uWet); c*=1.-.25*uWet; }
  ${ground ? '' : `if(uCut>.5 && vWP.y>uR*.3+.3){ vec3 ab=uCloud-cameraPosition; float L=length(ab); vec3 d=ab/L, ap=vWP-cameraPosition; float t=dot(ap,d); if(t<L-uR*.4){ float k=smoothstep(uR*1.35+.8,uR*1.8+1.3,length(ap-d*t)); if(k<.98 && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.96+.02) discard; } }`}
  diffuseColor.rgb=c;`;
const cache = {};
function make(key, { float = false, ground = false } = {}) {
  if (cache[key]) return cache[key];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aM; varying vec2 vM; varying vec3 vWP,vLP,vLN; varying vec2 vSeed;\n${WAVE}`)
      .replace('#include <color_vertex>', `vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif(aM.y>.5) vColor *= instanceColor;\n#endif\nvM = aM;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLN=normal; vSeed=vec2(0.); vLP=position;\n#ifdef USE_INSTANCING\n vSeed=fract(vec2(instanceMatrix[3].x*.137,instanceMatrix[3].z*.171)); vLP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n${float ? 'transformed.y += wave(instanceMatrix[3].xz)/max(length(instanceMatrix[1].xyz),.05);' : ''}\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; varying vec3 vWP,vLP,vLN; varying vec2 vSeed; uniform vec3 uCloud; uniform float uR,uCut,uWet; uniform sampler2D uN;\n${BUMP}`)
      .replace('#include <color_fragment>', SURFACE(ground))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=gR;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor=gM;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(gB>.0&&nearK>.0) normal=bmp(normal,-vViewPosition,gH,gB*nearK);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += gE;`);
  };
  m.customProgramCacheKey = () => key;
  return cache[key] = m;
}
export const stdMat = ground => ground ? make('ground', { ground: true }) : make('std');
export const floatMat = () => make('float', { float: true });

export function waterMat(map, key) {
  U.uShore.value = map.shoreZ ?? -999;
  U.uDeep.value.set(key === 'ocean' ? '#0d3d57' : '#0c4a5e'); U.uShal.value.set(key === 'ocean' ? '#1f7088' : '#2f9c98');
  const m = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, envMapIntensity: 1.25, transparent: key === 'beach' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop;\n${WAVE}\n#ifdef USE_INSTANCING\n#define IM instanceMatrix\n#else\n#define IM mat4(1.)\n#endif`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vTop=step(-1.,position.y); {vec2 p=(modelMatrix*IM*vec4(position,1.)).xz; float e=.6; if(vTop>.5) objectNormal=normalize(vec3(wave(p-vec2(e,0.))-wave(p+vec2(e,0.)),2.*e,wave(p-vec2(0.,e))-wave(p+vec2(0.,e))));}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; if(vTop>.5) transformed.y+=wave((modelMatrix*IM*vec4(position,1.)).xz); vWP=(modelMatrix*IM*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop; uniform float uTime,uShore,uStorm; uniform vec3 uDeep,uShal; uniform sampler2D uN;\n${BUMP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vWP.xz; vec4 a1=texture2D(uN,p*.031+uTime*vec2(.006,.004)), a2=texture2D(uN,p*.083-uTime*vec2(.011,.007)), a3=texture2D(uN,p*.29+uTime*vec2(.03,-.02));
        float big=a1.r, wv=a2.r*.6+a3.g*.4; float dep=uShore>-900.?smoothstep(uShore+2.,uShore+46.,p.y+big*14.):.4+.6*big;
        vec3 col=mix(uShal,uDeep,dep); col*=.86+.28*wv; float gF=0.;
        float cap=smoothstep(.7,.9,a2.g*.6+a3.g*.4)*smoothstep(.5,.75,big)*(.25+.75*uStorm); col=mix(col,vec3(.82,.88,.9),cap*.7); gF=cap;
        if(uShore>-900.){ float e=p.y-uShore+1.2+1.7*sin(p.x*.13)+.9*sin(p.x*.31+1.)+1.3*sin(uTime*.8); float tx=a3.g*.6+a2.b*.4; float f=smoothstep(2.8,0.,abs(e))*smoothstep(.2,.6,tx+.25); f=max(f,smoothstep(1.5,0.,abs(e-6.-1.8*sin(uTime*.55+p.x*.05)))*smoothstep(.42,.7,tx)); f=max(f,smoothstep(1.8,0.,abs(e-14.-2.*sin(uTime*.42+p.x*.03)))*smoothstep(.5,.8,tx)*.8); col=mix(col,vec3(.93,.96,.96),f*.85); gF=max(gF,f); diffuseColor.a=clamp(max(smoothstep(-1.5,11.,e)*.85+.08,f*.9),0.,1.)*step(-6.,e); diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(8.,20.,e)); }
        if(vTop<.5) col=uDeep*.8; col*=1.-.3*uStorm; diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(.09,.7,gF);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nfloat nk=clamp(1.-length(vViewPosition)/260.,.12,1.); if(vTop>.5) normal=bmp(normal,-vViewPosition,(a1.g*.9+wv*.35)*.75,nk);`);
  };
  m.customProgramCacheKey = () => 'water';
  return m;
}
