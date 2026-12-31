// Graphics engine: shared light/fog, baked textures, wave spectrum, clouds, reflections, post effects.
import * as THREE from 'three';
import {ZONES} from './data.js';
import skyDay from '../art/sky_day.webp';import skySunset from '../art/sky_sunset.webp';import skyIce from '../art/sky_ice.webp';import skyCastle from '../art/sky_castle.webp';import skyMagic from '../art/sky_magic.webp';
const V=THREE.Vector3,C=h=>new THREE.Color(h);
export const U={time:{value:0}};
export const env={};for(const k of['top','mid','low','sun','fog','leaf','leaf2','far','water','shallow','light','amb'])env[k]=C(ZONES[0][k]);
env.li=ZONES[0].li;env.ai=ZONES[0].ai;env.star=0;
// painted skies (Sky Archer's): the picture each zone uses, where its sun sits in it (su,sv), which row is the horizon (hz) and how much sky it spans (vs degrees)
const SKIES=[[skyDay,.718,.108,.66,44],[skySunset,.328,.534,.665,44],[skyIce,.242,.181,.74,44],[skyCastle,.619,.23,.645,44],[skyMagic,.506,.169,.635,44]].map(([src,su,sv,hz,vs])=>{vs*=Math.PI/180;return{src,su,sv,hz,vs,hs:vs*16/9,se:(hz-sv)*vs,tex:new THREE.Texture(),top:new THREE.Color()}});
env.se=SKIES[0].se;
const zc=ZONES.map((z,i)=>({...Object.fromEntries(Object.entries(z).map(([k,v])=>[k,typeof v==='number'&&!['li','ai','star'].includes(k)?C(v):v])),se:SKIES[i].se}));
const mixEnv=(i,k)=>{const z=zc[i%zc.length];for(const n in env){if(env[n].isColor)env[n].lerp(z[n],k);else env[n]+=(z[n]-env[n])*k}};
export const sunDir=new V(.34,.3,-.9).normalize();
// the pictures are inside the page; wait for them, then read each one's own colours (its top edge, and the haze where the clouds meet the horizon)
export const ready=Promise.all(SKIES.map((s,i)=>new Promise(res=>{const im=new Image();im.onload=im.onerror=()=>res(im);im.src=s.src}).then(im=>{
 // a phone short on memory gets a smaller copy; if a picture cannot be read at all, paint a plain gradient in the zone's colours so the game still starts
 let src=im;const ok=im.naturalWidth>0,lo=(navigator.deviceMemory||8)<=3;if(!ok||lo){const c=document.createElement('canvas');c.width=ok?1280:8;c.height=ok?720:128;const x=c.getContext('2d');if(ok)x.drawImage(im,0,0,1280,720);else{const z=ZONES[i],g=x.createLinearGradient(0,0,0,128),h=n=>'#'+n.toString(16).padStart(6,'0');g.addColorStop(0,h(z.top));g.addColorStop(s.hz*.75,h(z.mid));g.addColorStop(s.hz,h(z.low));g.addColorStop(1,h(z.fog));x.fillStyle=g;x.fillRect(0,0,8,128)}src=c}
 const t=s.tex;t.image=src;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.MirroredRepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
 const c=document.createElement('canvas');c.width=32;c.height=64;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,32,64);const d=x.getImageData(0,0,32,64).data,avg=(y0,y1,o)=>{let r=0,g=0,b=0,n=0;for(let y=y0;y<y1;y++)for(let q=0;q<32;q++){const k=(y*32+q)*4;r+=d[k];g+=d[k+1];b+=d[k+2];n++}return o.setRGB(r/n/255,g/n/255,b/n/255,THREE.SRGBColorSpace)};
 avg(0,2,s.top);const h=Math.round(s.hz*64);zc[i].fog.lerp(avg(h,h+6,new THREE.Color()),.72)}))).then(()=>mixEnv(0,1));
// ---------- quality levels
export const TIERS=[
 {name:'High',dpr:2,aa:4,refl:.5,rEvery:1,vol:12,rays:1,streak:1,bed:1,plants:1,petals:70,drops:1.6,shadow:2048,fur:12,lens:1},
 {name:'Medium',dpr:1.5,aa:4,refl:.34,rEvery:2,vol:7,rays:1,streak:1,bed:1,plants:.8,petals:40,drops:1.25,shadow:1024,fur:9,lens:.7},
 {name:'Low',dpr:1,aa:2,refl:0,rEvery:0,vol:0,rays:0,streak:0,bed:0,plants:.55,petals:16,drops:1,shadow:512,fur:6,lens:0},
];
// ---------- shared GLSL
export const HASH=`uint uh(uvec3 x){x*=uvec3(1597334673u,3812015801u,2798796415u);uint n=(x.x^x.y^x.z)*1597334673u;return n^(n>>15);}
float h3(ivec3 p){return float(uh(uvec3(p))>>8)*(1./16777215.);}
float ns(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(ivec3(i,0)),h3(ivec3(i+ivec2(1,0),0)),f.x),mix(h3(ivec3(i+ivec2(0,1),0)),h3(ivec3(i+ivec2(1,1),0)),f.x),f.y);}
float n3(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);ivec2 o=ivec2(0,1);return mix(mix(mix(h3(i),h3(i+o.yxx),f.x),mix(h3(i+o.xyx),h3(i+o.yyx),f.x),f.y),mix(mix(h3(i+o.xxy),h3(i+o.yxy),f.x),mix(h3(i+o.xyy),h3(i+o.yyy),f.x),f.y),f.z);}
`;
export const FU={uT:U.time,uSun:{value:sunDir},uSunC:{value:env.sun},uFog:{value:env.fog},uMist:{value:.02}};
const FOGFN=`uniform float uT,uMist;uniform vec3 uSun,uSunC,uFog;
float fgn(vec2 p){return .5+.25*(sin(p.x+sin(p.y*1.3+uT*.21))+sin(p.y*.9-uT*.17+sin(p.x*.8)));}
vec3 fogMix(vec3 c,vec3 w){vec3 r=w-cameraPosition;float d=length(r);vec3 v=r/d;float f=1.-exp(-pow(max(d-24.,0.)*.0094,1.6));
 float a=max(cameraPosition.y,0.)*.34,b=max(w.y,0.)*.34,e=b-a;float hf=abs(e)<.02?exp(-a):(exp(-a)-exp(-b))/e;
 float m=1.-exp(-hf*max(d-22.,0.)*uMist*(.2+1.4*fgn(w.xz*.09)));
 vec3 fc=mix(uFog,uSunC,pow(max(dot(v,uSun),0.),7.)*.5);return mix(c,fc,clamp(1.-(1.-f)*(1.-m),0.,.97));}
`;
export {FOGFN};
// every built-in material now gets height fog with drifting mist and sun scatter
const SC=THREE.ShaderChunk;
SC.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFW;\n#endif';
SC.fog_vertex='#ifdef USE_FOG\nvFW=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;\n#endif';
SC.fog_pars_fragment='#ifdef USE_FOG\nvarying vec3 vFW;\n'+FOGFN+'#endif';
SC.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=fogMix(gl_FragColor.rgb,vFW);\n#endif';
THREE.Material.prototype.onBeforeCompile=s=>{Object.assign(s.uniforms,FU)};
// ---------- PBR textures, painted by code
function noiseTile(n,seed){const g=new Float32Array(n*n);let a=seed;for(let i=0;i<g.length;i++){a=(a*1664525+1013904223)>>>0;g[i]=a/4294967296}return(x,y)=>{x=((x%n)+n)%n;y=((y%n)+n)%n;const i=x|0,j=y|0,u=x-i,v=y-j,I=(i+1)%n,J=(j+1)%n,a=u*u*(3-2*u),b=v*v*(3-2*v);return(g[j*n+i]*(1-a)+g[j*n+I]*a)*(1-b)+(g[J*n+i]*(1-a)+g[J*n+I]*a)*b}}
function maps(w,h,fn,bump){const H=new Float32Array(w*h),al=new Uint8Array(w*h*4),nm=new Uint8Array(w*h*4),ro=new Uint8Array(w*h*4),o={};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;fn(x/w,y/h,o);H[i]=o.h;al[i*4]=Math.min(255,o.r*200);al[i*4+1]=Math.min(255,o.g*200);al[i*4+2]=Math.min(255,o.b*200);al[i*4+3]=255;ro[i*4]=Math.min(255,o.ao*255);ro[i*4+1]=Math.min(255,o.ro*255);ro[i*4+3]=255}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(H[y*w+Math.min(w-1,x+1)]-H[y*w+Math.max(0,x-1)])*bump,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*bump,l=1/Math.hypot(dx,dy,1);nm[i*4]=(-dx*l*.5+.5)*255;nm[i*4+1]=(-dy*l*.5+.5)*255;nm[i*4+2]=(l*.5+.5)*255;nm[i*4+3]=255}
 const T=(d,s)=>{const t=new THREE.DataTexture(d,w,h);t.wrapT=t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.LinearSRGBColorSpace;t.needsUpdate=true;return t};
 return{map:T(al,1),normalMap:T(nm),rm:T(ro)}}
const A=noiseTile(64,11),B=noiseTile(64,97),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
// left half: leaf with midrib and veins. right half: stalk fibres
export const plantTex=maps(512,512,(u,v,o)=>{
 if(u<.5){const x=Math.abs(u*4-1),rib=1-sm(.02,.075,x),p=v*8-x*1.7+100,f=Math.abs(p-Math.floor(p)-.5)*2,ve=sm(.82,.98,f)*(1-x*.5),c=A(u*90,v*64),d=B(u*26,v*13),q=B(u*220,v*110);
  o.h=.5*(1-f*f)*.5-rib*.5-ve*.32+c*.06+q*.04;const k=.86+.24*d+.1*c+ve*.24+rib*.4-sm(.75,1,x)*.12;o.r=k*(.97+.18*d+rib*.12);o.g=k*1.04;o.b=k*(.86-.1*d);o.ao=.8+.2*(1-f);o.ro=.38+.2*c+.14*d+ve*.1}
 else{const x=(u-.5)*2,c=A(x*64,v*8),d=B(x*16,v*16),n=Math.abs((v*2)%1-.5)*2,r=sm(.9,1,n);o.h=c*.3+r*.6;const k=.75+.3*c+.22*d-r*.2;o.r=k*1.04;o.g=k;o.b=k*.86;o.ao=1-r*.3;o.ro=.5+.3*c}},3.2);
export const padTex=maps(512,512,(u,v,o)=>{const x=u*2-1,y=v*2-1,r=Math.hypot(x,y),a=Math.atan2(y,x)/6.2832+.5,p=a*22+Math.sin(r*7)*.12,f=Math.abs(p-Math.floor(p)-.5)*2,ve=sm(.86,.99,f)*sm(1,.3,r-.1),ce=A(u*48,v*48),d=B(u*12,v*12),gx=u*17,gy=v*17,ix=Math.floor(gx),iy=Math.floor(gy),R=.12+.2*B(ix*7.3,iy*3.1),dq=Math.hypot(gx-ix-.5,gy-iy-.5),dr=B(ix*3.7,iy*9.1)>.62?sm(R,R*.7,dq):0,ring=sm(.86,.97,r);
 o.h=.22*(1-f*f)-ve*.3+ce*.07+dr*.5+ring*.35;const k=.84+.2*d+.1*ce+ve*.3+dr*.12;o.r=k*(.95+ring*.55+.15*d);o.g=k*(1.03-ring*.12);o.b=k*(.8+ring*.12);o.ao=1-ve*.15;o.ro=dr>.3?.04:.3+.2*ce+.1*d},4);
export const pbr=(T,o={})=>({map:T.map,normalMap:T.normalMap,roughnessMap:T.rm,aoMap:null,color:0xffffff,...o});
// ---------- ocean spectrum: Phillips spectrum + inverse FFT, 64 x 64
const N=64,TL=26;const h0=new Float32Array(N*N*4),om=new Float32Array(N*N),kxA=new Float32Array(N*N),kzA=new Float32Array(N*N);let nrm=1;
{let a=77;const r=()=>{a=(a*1664525+1013904223)>>>0;return Math.max(1e-6,a/4294967296)},ga=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.2832*r()),g=9.81,Lw=2.1,ph=(x,z)=>{const k2=x*x+z*z;if(k2<1e-8)return 0;const k=Math.sqrt(k2),d=(x*.86+z*.5)/k;return Math.exp(-1/(k2*Lw*Lw))/(k2*k2)*(d*d*.8+.2)*Math.exp(-k2*.012)};let s=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,x=(i<N/2?i:i-N)*6.2832/TL,z=(j<N/2?j:j-N)*6.2832/TL,p=Math.sqrt(ph(x,z)/2);kxA[q]=x;kzA[q]=z;om[q]=Math.sqrt(g*Math.hypot(x,z))*.62;h0[q*4]=ga()*p;h0[q*4+1]=ga()*p}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,m=((N-j)%N)*N+(N-i)%N;h0[q*4+2]=h0[m*4];h0[q*4+3]=-h0[m*4+1];s+=(h0[q*4]**2+h0[q*4+1]**2)*2*(kxA[q]**2+kzA[q]**2)}nrm=.17/Math.sqrt(s)}
const cs=Array.from({length:N/2},(_,i)=>Math.cos(6.2832*i/N)),sn=Array.from({length:N/2},(_,i)=>Math.sin(6.2832*i/N)),rev=Array.from({length:N},(_,i)=>{let r=0;for(let b=0;b<6;b++)r|=((i>>b)&1)<<(5-b);return r});
function fft1(R,I,o,s){for(let i=0;i<N;i++){const j=rev[i];if(j>i){const a=o+i*s,b=o+j*s;let t=R[a];R[a]=R[b];R[b]=t;t=I[a];I[a]=I[b];I[b]=t}}for(let L=2;L<=N;L<<=1){const h=L>>1,st=N/L;for(let i=0;i<N;i+=L)for(let k=0;k<h;k++){const a=o+(i+k)*s,b=a+h*s,c=cs[k*st],d=sn[k*st],x=R[b]*c-I[b]*d,y=R[b]*d+I[b]*c;R[b]=R[a]-x;I[b]=I[a]-y;R[a]+=x;I[a]+=y}}}
const fft2=(R,I)=>{for(let i=0;i<N;i++)fft1(R,I,i*N,1);for(let i=0;i<N;i++)fft1(R,I,i,N)};
const ar=new Float32Array(N*N),ai=new Float32Array(N*N),br=new Float32Array(N*N),bi=new Float32Array(N*N),wd=new Uint16Array(N*N*4);
export const waveTex=new THREE.DataTexture(wd,N,N,THREE.RGBAFormat,THREE.HalfFloatType);waveTex.wrapS=waveTex.wrapT=THREE.RepeatWrapping;waveTex.minFilter=waveTex.magFilter=THREE.LinearFilter;
export function waves(t){for(let q=0;q<N*N;q++){const w=om[q]*t,c=Math.cos(w)*nrm,s=Math.sin(w)*nrm,o=q*4,x=(h0[o]+h0[o+2])*c-(h0[o+1]-h0[o+3])*s,y=(h0[o+1]+h0[o+3])*c+(h0[o]-h0[o+2])*s;const kx=kxA[q],kz=kzA[q];
  // A = height + i*slopeX, B = slopeZ  (slope = i k h)
  ar[q]=x-kx*x;ai[q]=y-kx*y;br[q]=-kz*y;bi[q]=kz*x}
 fft2(ar,ai);fft2(br,bi);const hf=THREE.DataUtils.toHalfFloat;for(let q=0;q<N*N;q++){const o=q*4;wd[o]=hf(ar[q]);wd[o+1]=hf(ai[q]);wd[o+2]=hf(br[q]);wd[o+3]=0}waveTex.needsUpdate=true}
export const WAVE_L=TL;
// ---------- sky: painted pictures, one per zone, fading into each other
const RT=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,...o});
const sk={a:0,b:0,k:0};
export const SKU={a:{value:env.top},b:{value:env.mid},c:{value:env.low},s:FU.uSunC,sd:FU.uSun,st:{value:0},t:U.time,pA:{value:SKIES[0].tex},pB:{value:SKIES[0].tex},pM:{value:0},mA:{value:new THREE.Vector4()},mB:{value:new THREE.Vector4()},tA:{value:SKIES[0].top},tB:{value:SKIES[0].top}};
export const SKY=`uniform vec3 a,b,c,s,sd,tA,tB;uniform float st,t,pM;uniform sampler2D pA,pB;uniform vec4 mA,mB;
vec3 skyG(vec3 n){float y=n.y;vec3 k=mix(c,b,smoothstep(-.02,.2,y));return mix(k,a,smoothstep(.16,.62,y));}
vec3 skyP(sampler2D p,vec4 m,vec3 tc,vec3 n){float az=atan(n.x,-n.z),el=asin(clamp(n.y,-1.,1.));vec2 uv=vec2(.5+(az-m.x)*m.z,1.-(m.y-el)*m.w);return mix(texture2D(p,vec2(uv.x,clamp(uv.y,.004,.996))).rgb,tc,smoothstep(.9,1.1,uv.y));}
vec3 sky(vec3 n,float disc){vec3 k=skyP(pA,mA,tA,n);if(pM>.004)k=mix(k,skyP(pB,mB,tB,n),pM);float q=max(dot(n,sd),0.);
 return k+s*(pow(q,2400.)*1.7+pow(q,280.)*.32+pow(q,22.)*.06)*disc*.25*(1.-.55*st);}`;
// point the sun where the picture has it; narrow screens pull it toward the middle so it stays in view
export function skyAim(po){const az=Math.atan2(.36-.2*po,.9),el=env.se,ce=Math.cos(el);sunDir.set(Math.sin(az)*ce,Math.sin(el),-Math.cos(az)*ce);
 for(const[u,i]of[[SKU.mA,sk.a],[SKU.mB,sk.b]]){const z=SKIES[i];u.value.set(az-(z.su-.5)*z.hs,z.hz*z.vs,1/z.hs,1/z.vs)}
 SKU.pA.value=SKIES[sk.a].tex;SKU.pB.value=SKIES[sk.b].tex;SKU.tA.value=SKIES[sk.a].top;SKU.tB.value=SKIES[sk.b].top;SKU.pM.value=sk.a===sk.b?0:sk.k}
const FSV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsG=new THREE.PlaneGeometry(2,2),fsM=new THREE.Mesh(fsG),fsS=new THREE.Scene(),fsC=new THREE.Camera();fsM.frustumCulled=false;fsS.add(fsM);
const mat=(f,u,o={})=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader:'varying vec2 v;'+f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...o});
let R;const pass=(m,t)=>{fsM.material=m;R.setRenderTarget(t);R.autoClear=false;R.render(fsS,fsC);R.autoClear=true};
// ---------- image based light, one per zone
const pm=[];let envI=0,envK=1;
function bakeEnv(){const g=new THREE.PMREMGenerator(R),s=new THREE.Scene();const m=new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({side:1,uniforms:{...SKU,w:{value:env.water},sh:{value:env.shallow}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 w,sh;'+HASH+SKY+'void main(){vec3 n=normalize(d);vec3 k=sky(vec3(n.xy,n.z>0.?-n.z:n.z),4.);if(n.z>0.)k=mix(skyG(n),k,.3)+s*pow(max(dot(n,normalize(vec3(.35,.8,.5))),0.),24.)*2.5;if(n.y<0.)k=mix(c*.8,mix(w,sh,.55),smoothstep(0.,-.25,n.y));gl_FragColor=vec4(k,1.);}'}));s.add(m);
 for(let i=0;i<zc.length;i++){mixEnv(i,1);sk.a=sk.b=i;skyAim(0);SKU.st.value=env.star;pm.push(g.fromScene(s,.03,1,100).texture)}mixEnv(0,1);sk.a=sk.b=0;skyAim(0);g.dispose();m.geometry.dispose()}
export function blendZone(i,k,dt=.016){mixEnv(i,k);{const j=i%SKIES.length;if(j!==sk.b){if(sk.k>.5)sk.a=sk.b;sk.b=j;sk.k=0}sk.k+=(1-sk.k)*k;if(sk.k>.997)sk.a=sk.b}const j=i%pm.length;if(!pm.length)return;if(j!==envI){envK-=dt*2.2;if(envK<=.25){envI=j}}else envK=Math.min(1,envK+dt*1.6);G.sc.environment=pm[envI];G.sc.environmentIntensity=.62*envK*(1-env.star*.1)}
// ---------- ink outlines (the sculpted look): a dark shell just outside each solid shape, and a rim around flat ones
export const OL={value:new THREE.Vector2(.03,.002)},INK=C(0x1c1642);
const olF=`uniform vec3 oc;varying vec3 vFW;${FOGFN}void main(){gl_FragColor=vec4(fogMix(oc,vFW),1.);}`,olC={},olU=w=>({...FU,ol:OL,ow:{value:w},oc:{value:INK}});
export const olMat=(w=1)=>olC[w]??=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:olU(w),fragmentShader:olF,vertexShader:`uniform vec2 ol;uniform float ow;varying vec3 vFW;void main(){vec3 n=normal;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 mv=modelViewMatrix*p;n=normalize(normalMatrix*n);mv.xyz+=n*(ol.x+ol.y*-mv.z)*ow;vFW=transpose(mat3(viewMatrix))*mv.xyz+cameraPosition;gl_Position=projectionMatrix*mv;}`});
export function hull(m,w=1,geo){const h=new THREE.Mesh(geo||m.geometry,olMat(w));h.frustumCulled=false;h.userData.ol=1;m.add(h);return h}
// flat things (petals, pads, wings): the same shape pushed outward from its middle on screen, and a little further away
export function halo(m,w=1,cy=0,back=.3){const h=new THREE.Mesh(m.geometry,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...olU(w),oo:{value:new THREE.Vector2(cy,back)}},fragmentShader:olF,vertexShader:`uniform vec2 ol,oo;uniform float ow;varying vec3 vFW;void main(){vec4 mv=modelViewMatrix*vec4(position,1.),c=modelViewMatrix*vec4(0.,oo.x,0.,1.);vec2 d=mv.xy-c.xy;float l=length(d);mv.xy+=d/max(l,1e-4)*(ol.x+ol.y*-mv.z)*ow*smoothstep(0.,.3,l);mv.z-=oo.y;vFW=transpose(mat3(viewMatrix))*mv.xyz+cameraPosition;gl_Position=projectionMatrix*mv;}`}));h.frustumCulled=false;h.userData.ol=1;m.add(h);return h}
export const inkMat=new THREE.MeshBasicMaterial({color:INK});
// ---------- the frame
const texM=new THREE.Matrix4(),rc=new THREE.PerspectiveCamera(),pl=new THREE.Plane(),cp4=new THREE.Vector4(),q4=new THREE.Vector4(),up=new V(0,1,0),z0=new V(),dv=new V();
export const refl={tex:{value:null},m:{value:texM},on:{value:0}};
const PU={d:{value:null},x:{value:null},sun:{value:new THREE.Vector2()},asp:{value:1},ip:{value:new THREE.Matrix4()},cw:{value:new THREE.Matrix4()},cpn:{value:new V()},steps:{value:12},rk:{value:1},nt:{value:1}};
export const G={tier:0,scale:1,sc:null,hide:[],w:4,h:4,onTier:null,
 init(r,sc){R=r;this.sc=sc;bakeEnv();R.setRenderTarget(null);waves(0)},
 q(){return TIERS[this.tier]},
 lean(){return this.tier===2&&this.scale<.8},
 size(w,h,dpr){this.ch=h;const q=this.q(),p=Math.min(dpr,q.dpr)*this.scale;R.setPixelRatio(p);R.setSize(w,h,false);const W=this.w=Math.max(8,Math.floor(w*p)),H=this.h=Math.max(8,Math.floor(h*p));
  for(const k in this.rt||{})for(const t of[].concat(this.rt[k]||[])){t.depthTexture?.dispose();t.dispose()}
  const f=n=>[Math.max(4,W/n|0),Math.max(4,H/n|0)],dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
  R.shadowMap.autoUpdate=!this.lean();const main=RT(W,H,{samples:this.lean()?0:q.aa,depthBuffer:true,depthTexture:dt});this.rt={main,bl:[2,4,8,16,32].map(n=>RT(...f(n))),vol:q.vol?RT(...f(4)):null,ray:q.rays?[RT(...f(4)),RT(...f(4))]:null,st:q.streak?[RT(...f(8)),RT(...f(8))]:null,ref:q.refl?RT(Math.max(4,W*q.refl|0),Math.max(4,H*q.refl|0),{depthBuffer:true}):null};
  refl.tex.value=this.rt.ref?.texture||null;refl.on.value=0},
 mirror(cam){const r=this.rt.ref;rc.fov=Math.min(80,cam.fov*1.06);rc.aspect=cam.aspect;rc.near=.1;rc.far=420;rc.updateProjectionMatrix();cam.getWorldDirection(dv);rc.position.set(cam.position.x,-cam.position.y,cam.position.z);rc.up.set(0,1,0);z0.set(cam.position.x+dv.x,-(cam.position.y+dv.y),cam.position.z+dv.z);rc.lookAt(z0);rc.updateMatrixWorld();
  texM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  pl.setFromNormalAndCoplanarPoint(up,z0.set(0,.02,0)).applyMatrix4(rc.matrixWorldInverse);cp4.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=rc.projectionMatrix,e=P.elements;q4.set((Math.sign(cp4.x)+e[8])/e[0],(Math.sign(cp4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp4.multiplyScalar(2/cp4.dot(q4));e[2]=cp4.x;e[6]=cp4.y;e[10]=cp4.z+1;e[14]=cp4.w;rc.projectionMatrixInverse.copy(P).invert();
  const vis=this.hide.map(o=>o.visible);this.hide.forEach(o=>o.visible=false);const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(r);R.setClearColor(0,0);R.clear();R.render(this.sc,rc);R.shadowMap.autoUpdate=au;this.hide.forEach((o,i)=>o.visible=vis[i]);refl.on.value=1},
 render(cam,fr){const q=this.q(),r=this.rt;SKU.st.value=env.star;FU.uMist.value=.013;PU.nt.value=1-env.star*.72;
  if(this.tier<2||fr%2===0)waves(U.time.value);OL.value.y=Math.min(2.4,Math.max(1.3,this.ch/470))*2*Math.tan(cam.fov*.00873)/this.ch;
  if(r.ref&&(refl.on.value===0||fr%q.rEvery===0))this.mirror(cam);
  R.setRenderTarget(r.main);R.setClearColor(env.fog,1);R.clear();R.render(this.sc,cam);
  const u=PU;u.d.value=r.main.depthTexture;u.asp.value=cam.aspect;dv.copy(sunDir).multiplyScalar(300).add(cam.position).project(cam);u.sun.value.set(dv.x*.5+.5,dv.y*.5+.5);u.rk.value=cl(1.5-Math.max(Math.abs(dv.x),Math.abs(dv.y))*.55);
  const T=r.main.texture;
  if(r.vol){u.ip.value.copy(cam.projectionMatrixInverse);u.cw.value.copy(cam.matrixWorld);u.cpn.value.copy(cam.position);u.steps.value=q.vol;pass(volM,r.vol)}
  if(r.ray){u.x.value=T;pass(maskM,r.ray[0]);u.x.value=r.ray[0].texture;rayM.uniforms.len.value=.62;pass(rayM,r.ray[1]);u.x.value=r.ray[1].texture;rayM.uniforms.len.value=.07;pass(rayM,r.ray[0])}
  downM.uniforms.x.value=T;downM.uniforms.px.value.set(1/this.w,1/this.h);downM.uniforms.th.value=1;pass(downM,r.bl[0]);downM.uniforms.th.value=0;
  for(let i=1;i<5;i++){const a=r.bl[i-1];downM.uniforms.x.value=a.texture;downM.uniforms.px.value.set(1/a.width,1/a.height);pass(downM,r.bl[i])}
  if(r.st){const s=streakM.uniforms;s.x.value=r.bl[1].texture;s.th.value=1;s.w.value=1.5/r.st[0].width;pass(streakM,r.st[0]);s.th.value=0;s.x.value=r.st[0].texture;s.w.value=6/r.st[0].width;pass(streakM,r.st[1]);s.x.value=r.st[1].texture;s.w.value=20/r.st[0].width;pass(streakM,r.st[0])}
  for(let i=4;i>0;i--){const a=r.bl[i];upM.uniforms.x.value=a.texture;upM.uniforms.px.value.set(1/a.width,1/a.height);pass(upM,r.bl[i-1])}
  const f=finM.uniforms;f.x.value=T;f.bl.value=r.bl[0].texture;f.vol.value=r.vol?.texture||null;f.ray.value=r.ray?.[0].texture||null;f.stk.value=r.st?.[0].texture||null;f.on.value.set(r.vol?1:0,r.ray?1:0,r.st?1:0,q.lens);if(r.vol)f.vp.value.set(1/r.vol.width,1/r.vol.height);pass(finM,null)}
};
const volM=mat(HASH+`uniform sampler2D d;uniform mat4 ip,cw;uniform vec3 cpn,uSun,uSunC,uFog;uniform float uT,steps;
void main(){float z=texture2D(d,v).r;vec4 p=ip*vec4(v*2.-1.,z*2.-1.,1.);p.xyz/=p.w;vec3 w=(cw*vec4(p.xyz,1.)).xyz-cpn;float D=length(w);vec3 r=w/D;
 float a=14.,b=min(D,120.);if(abs(r.y)>1e-4){float t0=(6.5-cpn.y)/r.y,t1=(0.-cpn.y)/r.y;if(cpn.y>6.5){if(r.y>=0.)b=0.;else{a=max(a,t0);b=min(b,t1);}}else b=min(b,r.y>0.?t0:t1);}if(r.z<0.)a=max(a,(-6.-cpn.z)/r.z);else b=0.;
 vec4 o=vec4(0.);if(b>a){float s=(b-a)/steps,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),T=1.;float ph=.62+1.5*pow(max(dot(r,uSun),0.),5.);
  for(float i=0.;i<steps;i++){vec3 q=cpn+r*(a+(i+j)*s);vec3 k=q*vec3(.13,.3,.17)+vec3(uT*.09,-uT*.16,uT*.03);float n=n3(k)*.66+n3(k*2.3+4.)*.34;float dn=smoothstep(.42,.86,n)*exp(-q.y*.42)*smoothstep(-6.,-15.,q.z);float e=1.-exp(-dn*s*.085);o.rgb+=T*e*mix(uFog,uSunC,.35)*ph;T*=1.-e;}
  o.a=1.-T;}gl_FragColor=o;}`,{d:PU.d,ip:PU.ip,cw:PU.cw,cpn:PU.cpn,steps:PU.steps,...FU});
const maskM=mat(`uniform sampler2D x,d;uniform vec2 sun;uniform float asp;void main(){float z=texture2D(d,v).r;vec3 c=min(texture2D(x,v).rgb,vec3(3.));vec2 e=(v-sun)*vec2(asp,1.);float g=smoothstep(.75,.0,length(e));gl_FragColor=vec4(c*smoothstep(.8,1.9,dot(c,vec3(.33)))*step(.99995,z)*g*g,1.);}`,{x:PU.x,d:PU.d,sun:PU.sun,asp:PU.asp});
const rayM=mat(`uniform sampler2D x;uniform vec2 sun;uniform float len;void main(){vec2 s=(sun-v)*len/14.;vec2 p=v;vec3 c=vec3(0.);float w=1.,W=0.;p+=s*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));for(int i=0;i<14;i++){c+=texture2D(x,p).rgb*w;W+=w;w*=.955;p+=s;}gl_FragColor=vec4(c/W,1.);}`,{x:PU.x,sun:PU.sun,len:{value:.6}});
const downM=mat(`uniform sampler2D x;uniform vec2 px;uniform float th;vec3 g(vec2 o){vec3 c=min(texture2D(x,v+o*px).rgb,vec3(12.));if(th>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.86,1.5,l);c/=1.+.25*l;}return c;}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}`,{x:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
const upM=mat(`uniform sampler2D x;uniform vec2 px;void main(){vec3 c=texture2D(x,v).rgb*.25;vec2 o=px*1.1;c+=(texture2D(x,v+o*vec2(1.,1.)).rgb+texture2D(x,v+o*vec2(-1.,1.)).rgb+texture2D(x,v+o*vec2(1.,-1.)).rgb+texture2D(x,v-o).rgb)*.1875;gl_FragColor=vec4(c*.85,1.);}`,{x:{value:null},px:{value:new THREE.Vector2()}},{blending:THREE.AdditiveBlending,transparent:true});
const streakM=mat(`uniform sampler2D x;uniform float w,th;vec3 g(float o){vec3 c=texture2D(x,v+vec2(o*w,0.)).rgb;if(th>.5)c*=smoothstep(.55,1.3,max(c.r,max(c.g,c.b)));return c;}void main(){gl_FragColor=vec4(g(0.)*.28+(g(1.)+g(-1.))*.2+(g(2.)+g(-2.))*.11+(g(3.)+g(-3.))*.05,1.);}`,{x:{value:null},w:{value:0},th:{value:0}});
const finM=mat(`uniform sampler2D x,bl,vol,ray,stk;uniform vec4 on;uniform vec2 sun,vp;uniform float asp,rk,nt;uniform vec3 uSunC;
void main(){vec2 e=v-.5;float r2=dot(e,e);vec3 c;if(on.w>.01){vec2 o=e*r2*.0035*on.w;c=vec3(texture2D(x,v+o).r,texture2D(x,v).g,texture2D(x,v-o).b);}else c=texture2D(x,v).rgb;
 if(on.x>.5){vec4 m=(texture2D(vol,v+vp*vec2(.7,.3))+texture2D(vol,v+vp*vec2(-.3,.7))+texture2D(vol,v+vp*vec2(-.7,-.3))+texture2D(vol,v+vp*vec2(.3,-.7)))*.25;m*=mix(.55,.8,nt);c=c*(1.-m.a)+m.rgb*mix(.6,1.,nt);}
 if(on.y>.5){vec3 g=texture2D(ray,v).rgb;c+=max(g-.05,0.)*rk*.42*nt*(1.-.45*clamp(dot(c,vec3(.33)),0.,1.));}
 c+=texture2D(bl,v).rgb*.11;
 if(on.z>.5){vec3 k=texture2D(stk,v).rgb;c+=k*vec3(.5,.72,1.15)*.55*on.w;
  vec2 d=sun-.5;vec2 g1=(v-(.5-d*.55))*vec2(asp,1.)/vec2(.085,.036),g2=(v-(.5-d*1.05))*vec2(asp,1.)/vec2(.15,.058),g3=(v-(.5+d*.35))*vec2(asp,1.)/vec2(.05,.02);
  c+=(vec3(.35,.7,1.)*smoothstep(1.,.75,length(g1))*.035+vec3(1.,.6,.35)*smoothstep(1.,.8,length(g2))*.028+vec3(.6,1.,.8)*smoothstep(1.,.6,length(g3))*.03)*on.w*rk;}
 c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.14);c=max(c,0.);c*=mix(.86,1.,smoothstep(0.,.45,dot(c,vec3(.33))));c*=1.-r2*.42;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;}`,{x:{value:null},bl:{value:null},vol:{value:null},ray:{value:null},stk:{value:null},on:{value:new THREE.Vector4()},sun:PU.sun,vp:{value:new THREE.Vector2()},asp:PU.asp,rk:PU.rk,uSunC:FU.uSunC,nt:PU.nt},{toneMapped:true});
