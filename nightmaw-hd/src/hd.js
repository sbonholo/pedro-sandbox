// HD pipeline: quality levels, 3D noise, volumetric clouds, volumetric fog with light shafts, contact shadows, reflections, lens streaks
import * as T from 'three';
import { NOISE, SUN, pass, blit, skyUniforms as SK } from './gfx.js';
export const TIERS = [
  { name: 'Low', pr: 1.25, maxPx: .75e6, shEvery: 2, det: 0, cloud: 384, cSteps: 20, slices: 48, fogDiv: 6, fogSteps: 7, ao: 0, ssr: 0, pom: 0, parts: 24, waves: 18, wtile: 128, streak: 1, shadow: 1536, plants: .35, msaa: 2 },
  { name: 'Medium', pr: 1.4, maxPx: 1e6, shEvery: 2, det: 0, cloud: 512, cSteps: 30, slices: 48, fogDiv: 4, fogSteps: 11, ao: 0, ssr: 13, pom: 0, parts: 48, waves: 26, wtile: 128, streak: 1, shadow: 2048, plants: .65, msaa: 2 },
  { name: 'High', pr: 1.75, maxPx: 1.6e6, shEvery: 1, det: 1, cloud: 896, cSteps: 48, slices: 64, fogDiv: 3, fogSteps: 18, ao: 1, ssr: 24, pom: 1, parts: 80, waves: 36, wtile: 256, streak: 1, shadow: 3072, plants: 1, msaa: 4 }];
const v3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
export const HD = { tPrev: { value: null }, pVP: { value: new T.Matrix4 }, uSsr: { value: 0 }, uPom: { value: 0 } };

// Reflections: walk the reflected ray through last frame's picture and depth, then sharpen the hit
export const SSR = `uniform sampler2D tPrev;uniform mat4 pVP;uniform float uSsr;
vec4 ssr(vec3 p,vec3 r,float j){if(uSsr<1.)return vec4(0.);float t=.12+.1*j,st=.16,pt=0.;vec4 q;vec2 uv=vec2(0.);float hit=0.;
 for(int i=0;i<24;i++){if(float(i)>=uSsr)break;q=pVP*vec4(p+r*t,1.);if(q.w<.1)break;uv=q.xy/q.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;float d=textureLod(tPrev,uv,0.).a;
  if(d<q.w-.02){if(q.w-d<st*2.2+.25){hit=1.;break;}}pt=t;t+=st;st*=uSsr>20.?1.24:1.46;}
 if(hit>0.){float a=pt,b=t;for(int i=0;i<4;i++){float m=(a+b)*.5;q=pVP*vec4(p+r*m,1.);uv=q.xy/q.w*.5+.5;if(textureLod(tPrev,uv,0.).a<q.w-.02)b=m;else a=m;}}
 else{q=pVP*vec4(p+r*400.,1.);if(q.w<.1)return vec4(0.);uv=q.xy/q.w*.5+.5;if(textureLod(tPrev,uv,0.).a<300.)return vec4(0.);hit=1.;}
 vec2 e=smoothstep(vec2(0.),vec2(.09),uv)*smoothstep(vec2(1.),vec2(.91),uv);return vec4(min(textureLod(tPrev,uv,0.).rgb,vec3(9.)),hit*e.x*e.y);}`;

export function bakeNoise(R) {
  const n = 64, rt = new T.WebGL3DRenderTarget(n, n, n, { depthBuffer: false }); const x = rt.texture; x.minFilter = x.magFilter = T.LinearFilter; x.wrapS = x.wrapT = x.wrapR = T.RepeatWrapping; x.generateMipmaps = false;
  const m = pass(`uniform float z;vec3 h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
  float w(vec3 p,float r){p*=r;vec3 i=floor(p),f=fract(p);float d=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);vec3 o=g+h(mod(i+g,r))-f;d=min(d,dot(o,o));}return 1.-min(1.,sqrt(d));}
  float v(vec3 p,float r){p*=r;vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  #define G(a) h(mod(i+a,r)+7.).x
  return mix(mix(mix(G(vec3(0)),G(vec3(1,0,0)),f.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),f.x),f.y),mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),f.x),mix(G(vec3(0,1,1)),G(vec3(1)),f.x),f.y),f.z);}
  void main(){vec3 p=vec3(vUv,z);float a=v(p,4.)*.53+v(p,8.)*.27+v(p,16.)*.2;float b=w(p,4.)*.65+w(p,8.)*.35,c=w(p,8.)*.6+w(p,16.)*.4;gl_FragColor=vec4(clamp((a-.5)*1.5+.5,0.,1.),b,c,v(p,16.)*.6+v(p,32.)*.4);}`, { z: { value: 0 } }); m.blending = T.NoBlending;
  for (let i = 0; i < n; i++) { m.uniforms.z.value = (i + .5) / n; blit3(R, m, rt, i); } R.setRenderTarget(null); m.dispose(); return x; }
const qs = new T.Scene(), qm = new T.Mesh(new T.PlaneGeometry(2, 2)), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); qm.frustumCulled = false; qs.add(qm); function blit3(R, m, rt, l) { qm.material = m; R.setRenderTarget(rt, l); R.render(qs, qc); }

// Volumetric clouds, marched into a dome picture a slice at a time so each frame stays cheap
export function makeClouds(R, noise) {
  const mk = s => { const r = new T.WebGLRenderTarget(s, s, { type: T.HalfFloatType, depthBuffer: false }); r.scissorTest = true; return r; }; let rt = [], S = 0, sl = 0, tier = TIERS[0], cyc = 0;
  const mat = pass(`uniform highp sampler3D n3;uniform vec3 top,mid,sunC,cloud;uniform float w,cover,thick;uniform int N;uniform vec2 jit;const vec3 L=${v3(SUN)};
  float den(vec3 p,float h,float fine){vec3 q=p+vec3(w,0.,w*.35);float cv=texture(n3,vec3(q.xz*.021,.37)).r;vec4 a=texture(n3,q*vec3(.115,.16,.115));float b=a.r*.55+a.g*.45;
   float pr=smoothstep(0.,.14,h)*smoothstep(1.,.3+.5*cv,h);float d=b*pr-(1.-cover)-(1.-cv)*.42+.17;if(d<=0.)return 0.;if(fine>.5){vec4 e=texture(n3,q*vec3(.62,.7,.62)+a.rgb*.06);d-=(1.-(e.b*.7+e.g*.3))*.24*(1.-.5*h);}return clamp(d*3.2,0.,1.);}
  void main(){vec2 u=(vUv-.5)*2.04;float r2=dot(u,u);vec3 d=vec3(u.x*2.,1.-r2,u.y*2.)/(1.+r2);if(d.y<-.03){gl_FragColor=vec4(0.,0.,0.,1.);return;}float y=max(d.y,.0)+.012;
   const float E=420.,H0=1.5,H1=3.6;float a=sqrt(E*E*y*y+2.*E*H0+H0*H0)-E*y,b=sqrt(E*E*y*y+2.*E*H1+H1*H1)-E*y;b=min(b,a+7.);float st=(b-a)/float(N);float j=.5+.45*(fract(52.98*fract(dot(gl_FragCoord.xy+jit,vec2(.0671,.00584))))-.5);
   float mu=dot(d,L);float g1=.76,g2=-.2;float ph=mix((1.-g2*g2)/pow(1.+g2*g2-2.*g2*mu,1.5),(1.-g1*g1)/pow(1.+g1*g1-2.*g1*mu,1.5),.5)*.24;float T0=1.;vec3 s=vec3(0.);
   for(int i=0;i<N;i++){float t=a+st*(float(i)+j);vec3 p=d*t;float hh=(p.y+t*t*(1.-d.y*d.y)/(2.*E)-H0)/(H1-H0);float x=den(p,hh,1.);if(x>.001){float o=0.,l=.13;for(int k=0;k<4;k++){vec3 q=p+L*l*(1.+float(k));float h2=hh+L.y*l*(1.+float(k))/(H1-H0);if(h2<1.)o+=den(q,h2,0.)*l;l*=1.75;}
     o*=thick;float be=exp(-o*2.1)+.28*exp(-o*.42)+.09*exp(-o*.12);float pw=1.-.55*exp(-x*7.);vec3 am=mix(cloud*.55,mix(mid,top,.35)*.9,smoothstep(0.,.9,hh));vec3 li=sunC*be*ph*pw*2.1+am;float e=exp(-x*st*thick*2.4);s+=T0*(1.-e)*li;T0*=e;if(T0<.02)break;}}
   float f=smoothstep(-.005,.13,d.y);gl_FragColor=vec4(s*f,mix(1.,T0,f));}`, { n3: { value: noise }, top: SK.top, mid: SK.mid, sunC: SK.sunC, cloud: SK.cloud, w: { value: 0 }, cover: { value: .6 }, thick: { value: 3 }, N: { value: 20 }, jit: { value: new T.Vector2 } }); mat.blending = T.NoBlending;
  const draw = (r, y, h) => { r.scissor.set(0, y, S, h); blit(R, mat, r); };
  const o = { mat, setTier(t) { tier = t; mat.uniforms.N.value = t.cSteps; if (t.cloud !== S) { rt.forEach(r => r.dispose()); S = t.cloud; rt = [mk(S), mk(S), mk(S)]; sl = 0; } }, look(c, th) { mat.uniforms.cover.value = c; mat.uniforms.thick.value = th; },
    full(t) { mat.uniforms.w.value = t * .02; draw(rt[0], 0, S); draw(rt[1], 0, S); sl = 0; SK.cA.value = rt[0].texture; SK.cB.value = rt[1].texture; SK.cX.value = 0; },
    tick(t) { if (!sl) { cyc = t + .6; mat.uniforms.jit.value.set(Math.random() * 97 | 0, Math.random() * 89 | 0); mat.uniforms.w.value = cyc * .02; } const h = Math.ceil(S / tier.slices); draw(rt[2], sl * h, h); sl++; SK.cX.value = Math.min(1, sl / tier.slices); if (sl >= tier.slices) { rt = [rt[1], rt[2], rt[0]]; sl = 0; SK.cA.value = rt[0].texture; SK.cB.value = rt[1].texture; SK.cX.value = 0; } } };
  return o; }

// Everything that happens to the picture between drawing the world and drawing the gun
export function makeAir(R, noise, main) {
  const H = T.HalfFloatType, o = { type: H, depthBuffer: false }, near = { type: H, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const cap = [new T.WebGLRenderTarget(4, 4, o), new T.WebGLRenderTarget(4, 4, o)], fog = new T.WebGLRenderTarget(4, 4, near), fog2 = new T.WebGLRenderTarget(4, 4, near), ao = new T.WebGLRenderTarget(4, 4, near), ao2 = new T.WebGLRenderTarget(4, 4, near); let W = 4, Hh = 4, tier = TIERS[0], c = 0;
  const nf = { value: new T.Vector2(.08, 1600) }, tC = { value: null }, iP = { value: new T.Matrix4 }, camP = { value: new T.Vector3 }, px = { value: new T.Vector2 }, P = { value: new T.Vector4 };
  const mCap = pass(`uniform sampler2D t;uniform highp sampler2D z;uniform vec2 nf;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;float d=texelFetch(z,p,0).r;gl_FragColor=vec4(texture2D(t,vUv).rgb,min(nf.x*nf.y/(nf.y-d*(nf.y-nf.x)),1000.));}`, { t: { value: main.texture }, z: { value: main.depthTexture }, nf });
  const mFog = pass(`#include <packing>
  uniform sampler2D tC,sm;uniform highp sampler3D n3;uniform mat4 iVP,sM;uniform vec3 camP,fwd,sunC,fogC,amb;uniform float uT,dens,smOn,sunK;uniform int N;uniform vec4 vent[5];uniform vec4 bolt;uniform vec3 boltC;const vec3 L=${v3(SUN)};
  void main(){float dz=texture2D(tC,vUv).a;vec4 q=iVP*vec4(vUv*2.-1.,.5,1.);vec3 r=normalize(q.xyz/q.w-camP);float far=min(dz/max(dot(r,fwd),.2),46.);float j=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
   float mu=dot(r,L);float g=.7;float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.30+.13;vec3 s=vec3(0.);float T0=1.,pt=0.;
   for(int i=0;i<N;i++){float f=(float(i)+1.)/float(N);float t1=far*f*f*(.35)+far*f*.65,dt=t1-pt;float t=pt+dt*j;pt=t1;vec3 p=camP+r*t;float y=max(p.y+.4,0.);
    float n=texture(n3,p*vec3(.052,.11,.052)+vec3(uT*.013,-uT*.006,uT*.005)).r,n2=texture(n3,p*.17+vec3(-uT*.02,uT*.012,0.)).g;float x=dens*(exp(-y*.62)*smoothstep(.28,.85,n*.7+n2*.45)*2.1+exp(-y*.085)*.16);
    for(int k=0;k<5;k++){vec3 e=p-vent[k].xyz;if(e.y>-.3&&e.y<8.){float w=.45+e.y*.27;e.xz+=vec2(sin(e.y*.8-uT*.9+float(k)*2.),cos(e.y*.7-uT*.7))*.10*e.y;float a=exp(-dot(e.xz,e.xz)/(w*w));if(a>.02){float m=texture(n3,vec3(p.xz*.23,p.y*.16-uT*.19+float(k)*.3)).r*texture(n3,vec3(p.xz*.5,p.y*.36-uT*.38)).g;x+=vent[k].w*a*smoothstep(.12,.5,m)*smoothstep(8.,2.,e.y)*smoothstep(-.3,.4,e.y);}}}
    float lit=1.;if(smOn>.5){vec4 h=sM*vec4(p,1.);vec3 u=h.xyz/h.w;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&u.z<1.)lit=step(u.z-.0012,unpackRGBAToDepth(texture2D(sm,u.xy)));}
    vec3 bl=p-bolt.xyz;vec3 li=sunC*lit*ph*sunK+amb+boltC*bolt.w/(1.+dot(bl,bl)*1.6);float e=exp(-x*dt);s+=T0*(1.-e)*li;T0*=e;}
   gl_FragColor=vec4(s,T0);}`, { tC, sm: { value: null }, n3: { value: noise }, iVP: iP, sM: { value: new T.Matrix4 }, camP, fwd: { value: new T.Vector3 }, sunC: { value: new T.Color }, fogC: SK.fogC, amb: { value: new T.Color }, uT: SK.t, dens: { value: .05 }, smOn: { value: 0 }, sunK: { value: 1 }, N: { value: 8 }, vent: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, -99, 0, 0)) }, bolt: { value: new T.Vector4 }, boltC: { value: new T.Color } });
  const blur = pass(`uniform sampler2D t,tC;uniform vec2 px;void main(){float d=texture2D(tC,vUv).a;vec4 s=vec4(0.);float w=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec2 u=vUv+(vec2(x,y)+.5)*px;float a=1./(1.+abs(texture2D(tC,u).a-d)*(18./(d+1.)));a*=a;s+=texture2D(t,u)*a;w+=a;}gl_FragColor=s/w;}`, { t: { value: null }, tC, px });
  const mAo = pass(`uniform sampler2D tC;uniform vec2 px;uniform vec4 P;vec3 V(vec2 u){float d=texture2D(tC,u).a;return vec3((u*2.-1.)*P.xy*d,-d);}
  void main(){vec3 p=V(vUv);if(-p.z>40.){gl_FragColor=vec4(1.);return;}vec3 a=V(vUv+vec2(px.x,0.))-p,b=p-V(vUv-vec2(px.x,0.)),c=V(vUv+vec2(0.,px.y))-p,e=p-V(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   vec2 g=mod(floor(gl_FragCoord.xy),4.);float j=(g.x+g.y*4.)/16.+.03;float R=min(.55/-p.z/P.y*.5,.16),s=0.;for(int i=0;i<9;i++){float f=(float(i)+j)/9.,k=float(i)*2.399+j*6.283;vec3 v=V(vUv+vec2(cos(k)*P.z,sin(k))*R*f)-p;float l=dot(v,v);s+=max(0.,dot(v,n)-.02+p.z*.0015)/(l+.03)*step(l,1.);}
   gl_FragColor=vec4(mix(pow(max(0.,1.-s*.17),1.5),1.,smoothstep(18.,40.,-p.z)));}`, { tC, px, P });
  const comp = pass(`uniform sampler2D f,a,tC;uniform highp sampler2D z;uniform vec2 nf,fs,as;uniform float aoOn;
  vec4 up(sampler2D t,vec2 s,float d){vec2 p=vUv*s-.5,i=floor(p),q=p-i;vec4 r=vec4(0.);float w=0.;for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec2 u=(i+o+.5)/s;float b=mix(1.-q.x,q.x,o.x)*mix(1.-q.y,q.y,o.y)+.002;b/=.0005*d+abs(texture2D(tC,u).a-d)+.001;r+=texture2D(t,u)*b;w+=b;}return r/w;}
  void main(){float e=texelFetch(z,ivec2(gl_FragCoord.xy),0).r;float d=min(nf.x*nf.y/(nf.y-e*(nf.y-nf.x)),1000.);vec4 v=up(f,fs,d);float k=1.;if(aoOn>.5&&d<40.){k=up(a,as,d).r;k=mix(k,1.,smoothstep(.7,2.4,dot(texture2D(tC,vUv).rgb,vec3(.33))));}gl_FragColor=vec4(v.rgb,v.a*k);}`, { f: { value: fog2.texture }, a: { value: ao2.texture }, tC, z: { value: main.depthTexture }, nf, fs: { value: new T.Vector2 }, as: { value: new T.Vector2 }, aoOn: { value: 0 } });
  for (const m of [mCap, mFog, blur, mAo]) m.blending = T.NoBlending; Object.assign(comp, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor });
  const vp = new T.Matrix4;
  return { fog: mFog.uniforms, comp, nf: nf.value, setTier(t) { tier = t; HD.uSsr.value = t.ssr; HD.uPom.value = t.pom; mFog.uniforms.N.value = t.fogSteps; comp.uniforms.aoOn.value = t.ao; },
    size(w, h) { W = w; Hh = h; const s = (r, d) => r.setSize(Math.max(2, w / d | 0), Math.max(2, h / d | 0)); cap.forEach(r => s(r, 2)); s(fog, tier.fogDiv); s(fog2, tier.fogDiv); s(ao, tier.ao ? 2 : 64); s(ao2, tier.ao ? 2 : 64); comp.uniforms.fs.value.set(fog.width, fog.height); comp.uniforms.as.value.set(ao.width, ao.height); mCap.uniforms.t.value = main.texture; mCap.uniforms.z.value = comp.uniforms.z.value = main.depthTexture; },
    run(cam, sun) { nf.value.set(cam.near, cam.far); c ^= 1; blit(R, mCap, cap[c]); tC.value = cap[c].texture; vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); iP.value.copy(vp).invert(); camP.value.copy(cam.position); cam.getWorldDirection(mFog.uniforms.fwd.value); const m = sun.shadow.map; mFog.uniforms.sm.value = m ? m.texture : null; mFog.uniforms.smOn.value = m ? 1 : 0; mFog.uniforms.sM.value.copy(sun.shadow.matrix);
      blit(R, mFog, fog); px.value.set(1 / fog.width, 1 / fog.height); blur.uniforms.t.value = fog.texture; blit(R, blur, fog2);
      if (tier.ao) { px.value.set(1 / ao.width, 1 / ao.height); P.value.set(cam.aspect * Math.tan(cam.fov * Math.PI / 360), Math.tan(cam.fov * Math.PI / 360), 1 / cam.aspect, 0); blit(R, mAo, ao); blur.uniforms.t.value = ao.texture; blit(R, blur, ao2); }
      HD.tPrev.value = cap[c].texture; HD.pVP.value.copy(vp); } }; }
