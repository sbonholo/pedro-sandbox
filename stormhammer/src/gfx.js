// Everything you see: light, sky, the island, sculpted models, lightning, sparks.
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {gunzipSync} from 'fflate';
export {THREE};
export const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const C=(h,m=1)=>new THREE.Color(h).multiplyScalar(m),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const TONE='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const NOISE='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;w*=.5;}return a;}';
export const REALMS=[
 {name:'Sunset Isles',top:0x23408f,mid:0xff9d6e,bot:0xffc79a,cl:0xffd9bd,cs:0x9a5f95,sun:[-.62,.42,-.66],sunC:0xffc58a,sunI:4.4,sky:0x8fa4ff,gnd:0x7a5a58,hemi:1.25,g1:0x3f8a3c,g2:0xa9cf52,dirt:0x93693f,st:0xd6c3a2,tint:0x6fa23c,leaf:0xf0894a,glow:[3.2,1.05,.22],rune:[.25,1.5,2.4],grass:1,env:.55,par:'leaf'},
 {name:'Frost Peak',top:0x1a3f86,mid:0x9fd3f2,bot:0xe3f3ff,cl:0xffffff,cs:0x86a9d6,sun:[.55,.5,-.6],sunC:0xfff0d8,sunI:3.2,sky:0xa9ccff,gnd:0x8ea6c6,hemi:1.15,g1:0xb9cfe6,g2:0xf3f8ff,dirt:0x8fa5bf,st:0x8d9db5,tint:0xeaf4ff,leaf:0xe6f3ff,glow:[.3,1.5,3.2],rune:[.3,1.4,2.8],grass:.22,env:.6,par:'snow'},
 {name:'Ember Forge',top:0x1a0f24,mid:0x8a2f1e,bot:0xd9501c,cl:0xff7a3a,cs:0x3a1620,sun:[-.5,.55,-.5],sunC:0xff9a62,sunI:2.7,sky:0x7a5aa0,gnd:0x8a3014,hemi:1.0,g1:0x2c2226,g2:0x5b4038,dirt:0x3a2a28,st:0x75656a,tint:0x4a3a3e,leaf:0xc4381c,glow:[3.3,.8,.12],rune:[3,.9,.16],grass:0,env:.5,par:'ember'},
 {name:'Void Garden',top:0x0d0b33,mid:0x5b35b8,bot:0x2a7fb0,cl:0xb48cff,cs:0x2c1f6e,sun:[.5,.6,-.55],sunC:0xffe2c8,sunI:3.6,sky:0x9aa0e8,gnd:0x4a3a70,hemi:.95,g1:0x1f4a68,g2:0x5a49b0,dirt:0x3a3060,st:0x9c98a8,tint:0x3fa39a,leaf:0xb565ff,glow:[2.1,.3,2.3],rune:[.5,1.5,2.2],grass:1,env:.6,par:'mote'}];

export async function createGfx(canvas,app,A){
 const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.0;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.3,600);scene.fog=new THREE.FogExp2(0xffffff,.006);
 const g={r,scene,cam,time:0,q:2};
 // ---- models
 const raw=gunzipSync(A.models),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);let o=new Uint32Array(buf,0,1)[0];const list=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,o)));o+=4;const geo={};
 const take=(T,n)=>{const s=buf.slice(o,o+n*T.BYTES_PER_ELEMENT);o+=n*T.BYTES_PER_ELEMENT;return new T(s)};
 for(const m of list){const G=geo[m.name]=new THREE.BufferGeometry(),q=take(Uint16Array,m.N*3),p=new Float32Array(m.N*3),B=m.B;for(let i=0;i<p.length;i++)p[i]=B[i%3]+q[i]/65535*(B[i%3+3]-B[i%3]);
  G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(take(Int8Array,m.N*3),3,true));G.setAttribute('color',new THREE.BufferAttribute(take(Uint8Array,m.N*3),3,true));G.setAttribute('pm',new THREE.BufferAttribute(take(Uint8Array,m.N*4),4,true));G.setIndex(new THREE.BufferAttribute(take(m.w===2?Uint16Array:Uint32Array,m.I),1))}
 g.geo=geo;
 // ---- shared clay material
 const U={uTint:{value:C(0xffffff)},uGlow:{value:new THREE.Vector3(1,1,1)},uRim:{value:C(0xffffff)},uT:{value:0}};
 const clay=(own={})=>{const u={...U,uF:{value:V(0,0,0)},...own},m=new THREE.MeshStandardMaterial({vertexColors:true});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 pm;varying vec4 vP;varying vec3 vF;\n#ifdef USE_INSTANCING\nattribute vec3 iF;\n#else\nuniform vec3 uF;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=pm;\n#ifdef USE_INSTANCING\nvF=iF;\n#else\nvF=uF;\n#endif');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vP;varying vec3 vF;uniform vec3 uTint,uGlow,uRim;uniform float uT;')
    .replace('#include <color_fragment>','vec3 bc=pow(vColor,vec3(2.2));bc=mix(bc,uTint*(.25+1.5*dot(vColor,vec3(.33))*dot(vColor,vec3(.33))),vP.w);diffuseColor.rgb=mix(bc*(1.-vP.z*.7),vec3(.35,.7,1.),vF.y*.7);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vP.y,.15,vF.y*.7);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vP.x;')
    .replace('#include <emissivemap_fragment>','vec3 em=pow(vColor,vec3(2.2))*uGlow*vP.z*(1.+vF.z*1.6);float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=em*(1.-vF.y*.6)+uRim*fr*.3+vec3(1.5,1.45,1.4)*vF.x;')};
  m.u=u;return m};
 const mWorld=clay(),mHero=clay({uGlow:{value:V(1.6,2.0,2.3)}}),mFoe=clay(),mHam=clay({uGlow:{value:V(1.5,1.5,1.5)}});g.mHero=mHero;g.mHam=mHam;
 const mk=(n,m,cast=true)=>{const x=new THREE.Mesh(geo[n],m);x.castShadow=cast;x.receiveShadow=true;return x};g.mk=mk;
 // ---- light
 const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:5,far:95});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1);scene.add(hemi);const bl=new THREE.PointLight(0x6fd8ff,0,11,1.6);bl.position.y=1.5;scene.add(bl);g.hamLight=bl;
 // ---- sky, cloud sea
 const su={top:{value:C(0)},mid:{value:C(0)},bot:{value:C(0)},cl:{value:C(0)},cs:{value:C(0)},sd:{value:V(0,1,0)},sc:{value:C(0)},t:U.uT,fl:{value:0}};g.sky=su;
 const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:su,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;}',
  fragmentShader:'uniform vec3 top,mid,bot,cl,cs,sd,sc;uniform float t,fl;varying vec3 d;'+NOISE+'void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(mid,top,pow(clamp(y*1.25,0.,1.),.6));c=mix(c,bot,smoothstep(.06,-.12,y));float s=max(dot(n,sd),0.);if(y>-.05){vec2 p=n.xz/(abs(y)+.22)*1.5+t*.008;float a=fb(p),b=fb(p+sd.xz*.22);float m=smoothstep(.46,.74,a)*smoothstep(-.02,.16,y);vec3 q=mix(cs,cl,clamp(.55+(a-b)*3.2,0.,1.));q+=sc*pow(s,6.)*.5;c=mix(c,q,m*.9);}c+=sc*(pow(s,7.)*.28+pow(s,90.)*.8+smoothstep(.9985,.9992,s)*6.);vec3 g=floor(n*210.);float h=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);c+=step(.9975,h)*smoothstep(.1,.03,dot(top,vec3(.5)))*clamp(y*3.,0.,1.)*1.2;c+=cl*fl*.5;gl_FragColor=vec4(c,1.);'+TONE+'}'});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),skyM);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(900,900).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:su,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'uniform vec3 top,mid,bot,cl,cs,sd,sc;uniform float t,fl;varying vec3 w;'+NOISE+'void main(){vec2 p=w.xz*.028+vec2(t*.012,t*.006);float a=fb(p+fb(p*1.7)*.9),b=fb(p+sd.xz*.16+fb(p*1.7+.2)*.9);vec3 c=mix(cs,cl,clamp(.42+(a-b)*2.6+a*.35,0.,1.));c=mix(mix(cs,top,.35),c,smoothstep(.18,.55,a));float D=length(w-cameraPosition);vec3 v=normalize(w-cameraPosition);float s=max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(sd.x,0.,sd.z))),0.);c+=sc*pow(s,8.)*.25*smoothstep(20.,200.,D);c=mix(c,bot,1.-exp(-D*D*.00006));c+=cl*fl*.35;gl_FragColor=vec4(c,1.);'+TONE+'}'}));
 sea.position.y=-13;scene.add(sea);
 // ---- floor
 const tl=new THREE.TextureLoader(),load=u=>new Promise((y,n)=>tl.load(u,t=>{t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;y(t)},undefined,()=>n(Error('picture'))));
 const [tG,tN]=await Promise.all([load(A.ground),load(A.groundn)]);
 const fu={tG:{value:tG},tN:{value:tN},g1:{value:C(0)},g2:{value:C(0)},di:{value:C(0)},st:{value:C(0)},ru:{value:V(0,0,0)},pulse:{value:.4},uT:U.uT,lava:{value:0}};g.floor=fu;
 const fm=new THREE.MeshStandardMaterial({roughness:.9});fm.onBeforeCompile=s=>{Object.assign(s.uniforms,fu);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wP;uniform sampler2D tG,tN;uniform vec3 g1,g2,di,st,ru;uniform float pulse,uT,lava;'+NOISE)
   .replace('#include <color_fragment>','vec2 fuv=vec2(wP.x,-wP.z)/40.+.5;vec3 gt=texture2D(tG,fuv).rgb;float nz=n2(wP.xz*7.)*.5+n2(wP.xz*19.)*.5;vec3 gr=mix(g1,g2,clamp(gt.r*1.15-.1+(nz-.5)*.3,0.,1.));float dm=smoothstep(.34,.16,gt.r+nz*.12);gr=mix(gr,di*(.7+nz*.6),dm*.7);vec3 sn=st*(.35+gt.r*1.0)*(.86+nz*.28);diffuseColor.rgb=mix(gr,sn,gt.g);float lv=lava*(1.-gt.g)*smoothstep(.09,.0,abs(n2(wP.xz*.45)+n2(wP.xz*1.1)*.5-.75))*smoothstep(7.5,10.,length(wP.xz));diffuseColor.rgb*=1.-lv*.8;')
   .replace('#include <normal_fragment_maps>','vec3 tn=texture2D(tN,fuv).rgb*2.-1.;normal=normalize((viewMatrix*vec4(normalize(vec3(tn.x*1.3,max(tn.z,.2),tn.y*1.3)),0.)).xyz);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.96,.62+.25*nz,gt.g);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=ru*gt.b*(pulse+.18*sin(uT*2.+length(wP.xz)*1.5))+vec3(4.,.8,.08)*lv*(.65+.35*sin(uT+wP.x));')};
 const floor=new THREE.Mesh(new THREE.CircleGeometry(17.4,72).rotateX(-Math.PI/2),fm);floor.receiveShadow=true;floor.position.y=.01;scene.add(floor);
 const isle=mk('p_isle',mWorld,false);isle.position.y=-.02;scene.add(isle);
 // ---- props
 const props=new THREE.Group();scene.add(props);
 const inst=(n,m,max,cast=true)=>{const G=geo[n].clone();G.setAttribute('iF',new THREE.InstancedBufferAttribute(new Float32Array(max*3),3));const x=new THREE.InstancedMesh(G,m,max);x.castShadow=cast;x.receiveShadow=true;x.frustumCulled=false;x.count=0;scene.add(x);return x};
 const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S3=V(1,1,1),P3=V(0,0,0);
 const put=(m,x,y,z,s,ry=0,rx=0,rz=0)=>{M4.compose(P3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S3.setScalar(s));m.setMatrixAt(m.count++,M4)};
 const pc={};for(const[n,k]of[['p_col',14],['p_colb',10],['p_rock',34],['p_cry',20],['p_tree',18]])pc[n]=inst(n,n==='p_cry'?mFoe:n==='p_tree'?(g.mTree=clay({uTint:{value:C(0xffffff)}})):mWorld,k,n!=='p_rock');
 const far=[];for(let i=0;i<11;i++){const a=-Math.PI*.5+(i-5)*.36+.1,d=48+(i*37%50),s=.22+(i*13%7)*.05,f=new THREE.Group();const b=mk('q_isle',mWorld,false);b.scale.set(s,s*.9,s);f.add(b);for(let j=0;j<4;j++){const t=new THREE.Mesh(geo[j%2?'q_col':'q_tree'],j%2?mWorld:g.mTree),q=j*2.1+i;t.position.set(Math.cos(q)*s*9,0,Math.sin(q)*s*9);t.scale.setScalar(.8+.4*(j%3)/2);f.add(t)}f.position.set(Math.cos(a)*d,-7+(i*29%17),Math.sin(a)*d);f.y0=f.position.y;scene.add(f);far.push(f)}
 function dress(i){const R=i;let s=i*99+7;const rr=(a=1,b)=>{s=(s*16807)%2147483647;const v=s/2147483647;return b===undefined?v*a:a+v*(b-a)};rr();for(const k in pc)pc[k].count=0;
  const at=(a,d)=>[Math.cos(a)*d,0,Math.sin(a)*d];
  for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.42+rr(-.05,.05),p=at(a,16.1);k%3===1?put(pc.p_colb,...p,rr(.9,1.1),rr(6)):put(pc.p_col,...p,rr(.85,1.05),rr(6),rr(-.03,.03),rr(-.03,.03))}
  for(let k=0;k<4;k++){const a=Math.PI/2+(k-1.5)*.75+rr(-.2,.2);put(pc.p_colb,...at(a,16.6),rr(.5,.7),rr(6))}
  for(let k=0;k<26;k++){const a=rr(TAU),f=Math.sin(a)>.3;put(pc.p_rock,...at(a,rr(15.9,17.2)),rr(.35,f?.6:1.1),rr(6))}
  const tr=[11,7,4,10][R];for(let k=0;k<tr;k++){const a=-Math.PI/2+rr(-1.75,1.75);put(pc.p_tree,...at(a,rr(16.6,17.3)),rr(.7,1.15),rr(6))}
  const cr=[3,12,11,16][R];for(let k=0;k<cr;k++){const a=rr(TAU);put(pc.p_cry,...at(a,rr(15.8,17)),rr(.35,Math.sin(a)>.2?.5:1.1),rr(6))}
  for(const k in pc){pc[k].instanceMatrix.needsUpdate=true}}
 // ---- grass
 const GN=12000,bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.035,0,0,.035,0,0,-.025,.5,0,.025,.5,0,0,1,0]),3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0]),3));bg.setIndex([0,1,2,2,1,3,2,3,4]);
 const gu={uT:U.uT,g1:fu.g1,g2:fu.g2,uH:{value:V(0,0,0)},uW:{value:new THREE.Vector4(0,0,0,0)}};g.wind=gu.uW;const gm=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.85});gm.onBeforeCompile=s=>{Object.assign(s.uniforms,gu);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;uniform vec3 uH;uniform vec4 uW;varying float vY;varying float vR;').replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>','vec3 transformed=position;vY=position.y;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vR=fract(sin(o.x*91.+o.z*37.)*437.);').replace('#include <project_vertex>','vec4 mw=instanceMatrix*vec4(transformed,1.);float b=vY*vY;mw.x+=b*(.13*sin(uT*1.9+o.x*.55+o.z*.3)+.06*sin(uT*4.1+o.x*2.));mw.z+=b*.08*sin(uT*1.5+o.z*.7);vec2 dh=o.xz-uH.xz;float l=length(dh);float pu=smoothstep(1.,.2,l);mw.xz+=dh/max(l,.1)*pu*b*.45;mw.y-=pu*b*.22;vec2 dw=o.xz-uW.xy;float lw=length(dw);float wv=exp(-pow(lw-uW.z,2.)*1.2)*uW.w;mw.xz+=dw/max(lw,.1)*wv*b*.6;mw.y-=wv*b*.2;vec4 mvPosition=viewMatrix*mw;gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>','vec4 worldPosition=vec4((instanceMatrix*vec4(position,1.)).xyz,1.);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;varying float vR;uniform vec3 g1,g2;').replace('#include <color_fragment>','diffuseColor.rgb=mix(g1*.55,mix(g2,g2*vec3(1.35,1.2,.75),vR),vY)*(.8+.45*vR);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 const grass=new THREE.InstancedMesh(bg,gm,GN);grass.receiveShadow=true;grass.frustumCulled=false;scene.add(grass);
 // read the painted floor so grass grows only where there is no stone
 {const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(tG.image,0,0,256,256);const d=x.getImageData(0,0,256,256).data;let n=0,t=0;while(n<GN&&t++<90000){const a=rand(TAU),q=Math.sqrt(rand())*17.1,X=Math.cos(a)*q,Z=Math.sin(a)*q,i=((Z/40+.5)*256|0)*256+((X/40+.5)*256|0);if(d[i*4+1]>60)continue;const l=d[i*4]/255;if(l<.2&&Math.random()<.7)continue;const edge=q>15.2?1.5:1;M4.compose(P3.set(X,0,Z),Q.setFromEuler(E.set(rand(-.25,.25),rand(TAU),rand(-.25,.25))),S3.set(rand(.8,1.4),rand(.16,.36)*edge*(.7+l*.6),1));grass.setMatrixAt(n++,M4)}g.gn=n}
 // ---- realm switch
 const pm=new THREE.PMREMGenerator(r);let envRT=null;
 g.realm=i=>{const R=REALMS[i];g.R=R;su.top.value.set(R.top);su.mid.value.set(R.mid);su.bot.value.set(R.bot);su.cl.value.set(R.cl);su.cs.value.set(R.cs);su.sd.value.set(...R.sun).normalize();su.sc.value.set(R.sunC);
  sun.color.set(R.sunC);sun.intensity=R.sunI;hemi.color.set(R.sky);hemi.groundColor.set(R.gnd);hemi.intensity=R.hemi;scene.fog.color.set(R.bot);U.uTint.value.set(R.tint);U.uGlow.value.set(...R.glow);U.uRim.value.set(R.mid).multiplyScalar(.9);g.mTree.u.uTint.value.set(R.leaf);
  fu.g1.value.set(R.g1);fu.g2.value.set(R.g2);fu.di.value.set(R.dirt);fu.st.value.set(R.st);fu.ru.value.set(...R.rune);fu.lava.value=i===2?1:0;g.gc=g.gn*R.grass|0;grass.count=g.gc*(g.q?1:.5)|0;dress(i);
  const es=new THREE.Scene(),m=new THREE.Mesh(sky.geometry,skyM);m.frustumCulled=false;es.add(m);const tmp=pm.fromScene(es,.03,.1,10);scene.environment=tmp.texture;scene.environmentIntensity=R.env;envRT?.dispose();envRT=tmp};
 // ---- instanced foe parts
 const foe={};for(const[n,k]of[['g_body',16],['g_arm',34],['g_leg',34],['w_helm',8],['w_shield',8],['s_body',14],['s_leg',56],['x_body',8],['x_shard',32],['b_body',4],['b_head',4],['b_armU',8],['b_armL',8],['b_leg',8]])foe[n]=inst(n,mFoe,k);
 g.foeBegin=()=>{for(const k in foe)foe[k].count=0};
 g.foePart=(n,mat,f)=>{const m=foe[n];if(m.count>=m.instanceMatrix.count)return;const i=m.count++;m.setMatrixAt(i,mat);m.geometry.attributes.iF.setXYZ(i,f.x,f.y,f.z)};
 g.foeEnd=()=>{for(const k in foe){const m=foe[k];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.geometry.attributes.iF.needsUpdate=true}}};
 // ---- rubble
 const RB=130,rub=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.16,0),new THREE.MeshStandardMaterial({color:0x6a6570,roughness:.85,flatShading:true}),RB);rub.castShadow=true;rub.frustumCulled=false;rub.count=RB;scene.add(rub);const ru=[...Array(RB)].map(()=>({l:0,p:V(0,-50,0),v:V(0,0,0),r:V(0,0,0),s:1}));let ri=0;
 g.rubble=(p,n,sp=5,s=1)=>{for(let i=0;i<n;i++){const q=ru[ri=(ri+1)%RB];q.l=rand(1.2,2.2);q.p.set(p.x+rand(-.4,.4)*s,rand(.2,1)*s,p.z+rand(-.4,.4)*s);const a=rand(TAU);q.v.set(Math.cos(a)*rand(sp),rand(3,7),Math.sin(a)*rand(sp));q.s=rand(.5,1.6)*s}};
 // ---- particles (sparks and dust)
 const mkP=(max,add)=>{const a={n:max,i:0,p:new Float32Array(max*3),c:new Float32Array(max*4),z:new Float32Array(max),d:[...Array(max)].map(()=>({l:0}))},G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(a.p,3));G.setAttribute('col',new THREE.BufferAttribute(a.c,4));G.setAttribute('size',new THREE.BufferAttribute(a.z,1));
  a.m=new THREE.ShaderMaterial({uniforms:{sc:{value:300}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute float size;attribute vec4 col;varying vec4 vC;uniform float sc;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*sc/max(-mv.z,.1),300.);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float a='+(add?'smoothstep(.5,.0,d);a*=a':'smoothstep(.5,.15,d)*(.75+.5*(-q.y))')+';a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);'+TONE+'}'});
  const pts=new THREE.Points(G,a.m);pts.frustumCulled=false;pts.renderOrder=6;scene.add(pts);a.g=G;return a};
 const spk=mkP(700,true),dst=mkP(260,false);
 const emit=(a,x,y,z,vx,vy,vz,l,s0,s1,c,al=1,gr=0,dr=1)=>{const d=a.d[a.i=(a.i+1)%a.n];Object.assign(d,{l,m:l,x,y,z,vx,vy,vz,s0,s1,c,al,gr,dr})};
 g.spark=(...a)=>emit(spk,...a);g.dust=(...a)=>emit(dst,...a);
 g.burst=(p,n,sp,c,s=.22,l=.5,y=.8)=>{for(let i=0;i<n;i++){const a=rand(TAU),b=rand(-.3,1.3),v=rand(.3,1)*sp;emit(spk,p.x,p.y??y,p.z,Math.cos(a)*Math.cos(b)*v,Math.sin(b)*v,Math.sin(a)*Math.cos(b)*v,rand(.5,1)*l,s,0,c,1,9,2.2)}};
 g.puff=(p,n,sp,s=.9,col)=>{const c=col||[g.fuC.r,g.fuC.g,g.fuC.b];for(let i=0;i<n;i++){const a=rand(TAU),v=rand(.4,1)*sp;emit(dst,p.x+Math.cos(a)*.3,rand(.1,.4),p.z+Math.sin(a)*.3,Math.cos(a)*v,rand(.3,1.3),Math.sin(a)*v,rand(.5,1),s*.4,s*rand(1,1.6),c,.34,0,3)}};g.fuC=C(0xcdbfae);
 const upd=(a,dt)=>{for(let i=0;i<a.n;i++){const d=a.d[i];if(d.l<=0){a.z[i]=0;continue}d.l-=dt;const t=1-Math.max(d.l,0)/d.m,k=Math.exp(-d.dr*dt);d.vx*=k;d.vz*=k;d.vy=d.vy*k-d.gr*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.y<.05&&d.gr>0){d.y=.05;d.vy*=-.4}a.p[i*3]=d.x;a.p[i*3+1]=d.y;a.p[i*3+2]=d.z;a.c[i*4]=d.c[0];a.c[i*4+1]=d.c[1];a.c[i*4+2]=d.c[2];a.c[i*4+3]=d.al*(1-t*t);a.z[i]=d.l>0?lerp(d.s0,d.s1,t):0}for(const k of['position','col','size'])a.g.attributes[k].needsUpdate=true};
 // ---- lightning and trails: ribbons that face the camera
 const RV=2600,rp=new Float32Array(RV*3),rc=new Float32Array(RV*4),ruv=new Float32Array(RV),rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('col',new THREE.BufferAttribute(rc,4));rg.setAttribute('e',new THREE.BufferAttribute(ruv,1));{const ix=[];for(let i=0;i<RV-2;i+=2)ix.push(i,i+1,i+2,i+2,i+1,i+3);rg.setIndex(ix)}
 const rib=new THREE.Mesh(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 col;attribute float e;varying vec4 c;varying float v;void main(){c=col;v=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;varying float v;void main(){float a=1.-abs(v);a=a*a*.6+smoothstep(.65,.9,a)*1.6;gl_FragColor=vec4(c.rgb*a,c.a*min(a,1.));'+TONE+'}'}));rib.frustumCulled=false;rib.renderOrder=7;scene.add(rib);
 const bolts=[];g.trail=[];g.trailC=[.5,1.6,2.6];let rn=0;const d1=V(0,0,0),d2=V(0,0,0),d3=V(0,0,0);
 g.bolt=(a,b,w=.16,l=.22,c=[1.2,3,5],j=.5)=>{if(bolts.length>30)bolts.shift();bolts.push({a:a.clone(),b:b.clone(),w,l,m:l,c,j,pts:null,t:0})};
 const strip=(pts,wf,c,af)=>{const n=pts.length;if(rn+n*2+2>RV)return;for(let i=0;i<n;i++){const p=pts[i];d1.subVectors(pts[Math.min(i+1,n-1)],pts[Math.max(i-1,0)]);d2.subVectors(cam.position,p);d3.crossVectors(d1,d2).normalize().multiplyScalar(wf(i/(n-1)));const a=af(i/(n-1));for(const s of[1,-1]){const k=rn++;rp[k*3]=p.x+d3.x*s;rp[k*3+1]=p.y+d3.y*s;rp[k*3+2]=p.z+d3.z*s;rc[k*4]=c[0];rc[k*4+1]=c[1];rc[k*4+2]=c[2];rc[k*4+3]=i===0||i===n-1?0:a;ruv[k]=s}}
  // a hidden joint keeps strips apart
  for(let q=0;q<2;q++){const k=rn++;rp[k*3]=rp[(k-1)*3];rp[k*3+1]=-500;rp[k*3+2]=0;rc[k*4+3]=0;ruv[k]=0}};
 const ribbons=dt=>{rn=0;for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.l-=dt;b.t-=dt;if(b.l<=0){bolts.splice(i,1);continue}if(!b.pts||b.t<=0){b.t=.045;const L=b.a.distanceTo(b.b),n=clamp(L*1.6|0,5,16);b.pts=[];for(let k=0;k<=n;k++){const t=k/n,f=Math.sin(t*Math.PI)**.5*b.j;b.pts.push(V(lerp(b.a.x,b.b.x,t)+rand(-f,f),lerp(b.a.y,b.b.y,t)+rand(-f,f)*.7,lerp(b.a.z,b.b.z,t)+rand(-f,f)))}}const k=b.l/b.m;strip(b.pts,()=>b.w*(.5+k*.5),b.c,()=>k)}
  if(g.trail.length>2)strip(g.trail,t=>.34*t*(g.trailW||1),g.trailC,t=>t*.8);rg.setDrawRange(0,Math.max(0,(rn-2)*3));for(const k of['position','col','e'])rg.attributes[k].needsUpdate=true};
 // ---- floor marks: shock rings, danger circles, portals
 const marks=[...Array(26)].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{k:{value:0},t:{value:0},c:{value:V(1,1,1)},ty:{value:0},T:U.uT},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;uniform float t,ty,T;uniform vec3 c;'+NOISE+'void main(){float r=length(u),a=atan(u.y,u.x),v=0.;if(ty<.5){float R=.08+.88*(1.-pow(1.-t,2.5));v=exp(-pow((r-R)*16.,2.))*(.6+.8*n2(vec2(a*6.,t*5.)))+smoothstep(R,0.,r)*.12;v*=1.-t;}else if(ty<1.5){v=smoothstep(.93,.95,r)*smoothstep(1.,.98,r)*1.2+step(r,t*.95)*.28+.1*step(r,.95);v*=smoothstep(0.,.12,t);}else{float s=n2(vec2(a*3.+T*3.+r*6.,r*5.-T*4.));v=smoothstep(.95,.35,r)*(.3+s*1.1)*sin(min(t,1.)*3.14);}gl_FragColor=vec4(c*v,min(v,1.));'+TONE+'}'}));m.visible=false;m.position.y=.05;m.renderOrder=4;scene.add(m);return m});
 g.mark=(ty,x,z,R,d,c)=>{const m=marks.find(m=>!m.visible)||marks[0];m.visible=true;m.L=m.D=d;m.position.x=x;m.position.z=z;m.position.y=.04+Math.random()*.03;m.scale.setScalar(R);m.material.uniforms.ty.value=ty;m.material.uniforms.c.value.set(...c);m.material.uniforms.t.value=0;return m};
 // ---- orbs, coins, hearts
 const orbs=[...Array(24)].map(()=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.24,2),new THREE.MeshBasicMaterial({color:0xffffff}));m.visible=false;scene.add(m);return m});g.orbs=orbs;
 const cg=new THREE.CylinderGeometry(.2,.2,.06,20).rotateX(Math.PI/2),coins=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0xffc23a,metalness:.9,roughness:.25,emissive:0xff9a10,emissiveIntensity:.35}),90);coins.castShadow=true;coins.frustumCulled=false;coins.count=0;scene.add(coins);g.coins=coins;
 {const s=new THREE.Shape();s.moveTo(0,-.3);s.bezierCurveTo(-.5,.05,-.3,.4,0,.18);s.bezierCurveTo(.3,.4,.5,.05,0,-.3);const hg=new THREE.ExtrudeGeometry(s,{depth:.1,bevelSize:.05,bevelThickness:.06,bevelSegments:4}).center();g.heart=()=>{const m=new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:0xff2f55,roughness:.25,emissive:0xff1040,emissiveIntensity:.5}));m.castShadow=true;scene.add(m);return m}}
 // ---- weather
 const amb=dt=>{const h=cam.target||V(0,0,0),p=g.R?.par;if(!p||Math.random()>dt*26)return;const x=h.x+rand(-14,14),z=h.z+rand(-14,10);if(p==='snow')g.dust(x,rand(6,9),z,rand(-.6,.2),-1.2,.3,6,.09,.09,[1,1,1],.9,0,0);else if(p==='ember')g.spark(x,0,z,rand(-.4,.4),rand(.8,2),rand(-.4,.4),4,.11,.02,[4,1,.15],1,0,0);else if(p==='mote')g.spark(x,rand(.2,3),z,rand(-.3,.3),.25,rand(-.3,.3),4,.16,.05,pick([[1.4,.5,2.6],[.3,1.6,2]]),.9,0,0);else g.dust(x,rand(3,6),z,1.1,-.5,.4,6,.13,.13,pick([[.95,.42,.12],[1,.62,.2],[.85,.25,.12]]),.95,0,0)};
 // ---- picture finish
 let comp,bloom,grade;const mkComp=s=>{comp?.dispose();comp=new EffectComposer(r,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:s}));comp.addPass(new RenderPass(scene,cam));comp.addPass(bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.55,.95));comp.addPass(new OutputPass());
  comp.addPass(grade=new ShaderPass({uniforms:{tDiffuse:{value:null},hurt:{value:0},hit:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D tDiffuse;uniform float hurt,hit;void main(){vec2 q=u-.5;float e=dot(q,q);vec2 o=q*e*hit*.06;vec3 c=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.28);c*=1.-e*.75;c=mix(c,vec3(.75,.05,.08),smoothstep(.12,.55,e)*hurt);gl_FragColor=vec4(c,1.);}'}))};
 g.fx={hurt:0,hit:0,flash:0};let W=1,H=1;
 g.size=()=>{W=Math.max(1,app.clientWidth);H=Math.max(1,app.clientHeight);const pr=Math.min(window.devicePixelRatio||1,[1,1.5,2][g.q]);g.pr=pr;r.setPixelRatio(pr);r.setSize(W,H,false);comp.setPixelRatio(pr);comp.setSize(W,H);cam.aspect=W/H;g.W=W;g.H=H};
 g.quality=q=>{g.q=q;mkComp(q===2?4:q===1?2:0);const s=q?2048:1024;if(sun.shadow.mapSize.x!==s){sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null}if(g.gc!==undefined)grass.count=g.gc*(q?1:.5)|0;g.size()};
 const sd=V(0,0,0);
 g.render=(dt,hero)=>{g.time+=dt;U.uT.value=g.time;gu.uH.value.copy(hero);const sv=su.sd.value;sun.target.position.set(clamp(hero.x*.5,-5,5),0,clamp(hero.z*.5-2,-6,5));sun.position.copy(sun.target.position).addScaledVector(sd.copy(sv),48);
  for(const f of far){f.position.y=f.y0+Math.sin(g.time*.3+f.y0)*.8}amb(dt);upd(spk,dt);upd(dst,dt);
  for(const q of ru){if(q.l<=-1)continue;q.l-=dt;q.v.y-=18*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.1){q.p.y=.1;q.v.y*=-.35;q.v.x*=.7;q.v.z*=.7}q.r.x+=q.v.z*dt*3;q.r.z-=q.v.x*dt*3;if(q.l<=-1)q.p.y=-50}
  ru.forEach((q,i)=>{M4.compose(q.p,Q.setFromEuler(E.set(q.r.x,0,q.r.z)),S3.setScalar(q.s*clamp(q.l*2+1)));rub.setMatrixAt(i,M4)});rub.instanceMatrix.needsUpdate=true;
  for(const m of marks)if(m.visible){m.L-=dt;if(m.L<=0)m.visible=false;m.material.uniforms.t.value=1-m.L/m.D}
  if(gu.uW.value.w>0){gu.uW.value.z+=dt*16;gu.uW.value.w=Math.max(0,gu.uW.value.w-dt*1.1)}
  ribbons(dt);const sc=H*g.pr/(2*Math.tan(cam.fov*Math.PI/360));spk.m.uniforms.sc.value=dst.m.uniforms.sc.value=sc;
  g.fx.flash=Math.max(0,g.fx.flash-dt*4);su.fl.value=g.fx.flash;hemi.intensity=g.R.hemi*(1+g.fx.flash*1.4);g.fx.hurt=Math.max(0,g.fx.hurt-dt*1.6);g.fx.hit=Math.max(0,g.fx.hit-dt*5);grade.uniforms.hurt.value=g.fx.hurt;grade.uniforms.hit.value=g.fx.hit;if(!g.blind)comp.render()};
 // ---- cape: real cloth, little points tied with strings
 g.cape=()=>{const X=7,Y=8,n=X*Y,P=[],O=[],G=new THREE.PlaneGeometry(1,1,X-1,Y-1),mt=new THREE.MeshStandardMaterial({color:0xffa31f,roughness:.8,side:THREE.DoubleSide});const m=new THREE.Mesh(G,mt);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);for(let i=0;i<n;i++){P.push(V(0,0,0));O.push(V(0,0,0))}let init=false;const a=V(0,0,0);
  m.step=(dt,mat,ground=0)=>{const pin=i=>a.set((i/(X-1)-.5)*.4,.47-.03*Math.abs(i-3),-.17).applyMatrix4(mat);dt=Math.min(dt,.033);if(!dt)return;
   if(!init||pin(3).distanceTo(P[3])>3){init=true;for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const k=j*X+i;P[k].copy(pin(i));P[k].y-=j*.12;O[k].copy(P[k])}}
   for(let k=X;k<n;k++){const p=P[k],o=O[k],vx=(p.x-o.x)*.94,vy=(p.y-o.y)*.94,vz=(p.z-o.z)*.94;o.copy(p);const w=Math.sin(g.time*3+p.x*2+k*.4);p.x+=vx+(.8+w*.9)*dt*dt*2.2;p.y+=vy-9*dt*dt;p.z+=vz+(w*.8-.6)*dt*dt*2}
   const bx=mat.elements[12],by=mat.elements[13],bz=mat.elements[14];
   for(let it=0;it<5;it++){for(let i=0;i<X;i++)P[i].copy(pin(i));const tie=(k,q,L)=>{a.subVectors(P[q],P[k]);const d=a.length()||.001,f=(d-L)/d;const pk=k<X;if(pk){if(q>=X)P[q].addScaledVector(a,-f)}else{P[k].addScaledVector(a,f*.5);P[q].addScaledVector(a,-f*.5)}};
    for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const k=j*X+i;if(j<Y-1)tie(k,k+X,.118);if(i<X-1&&j)tie(k,k+1,.066+j*.008)}
    for(let k=X;k<n;k++){const p=P[k];let dx=p.x-bx,dz=p.z-bz,d=Math.hypot(dx,dz);if(d<.27&&p.y<by+.5){d=d||.01;p.x=bx+dx/d*.27;p.z=bz+dz/d*.27}if(p.y<ground+.04)p.y=ground+.04}}
   const q=G.attributes.position;for(let k=0;k<n;k++)q.setXYZ(k,P[k].x,P[k].y,P[k].z);q.needsUpdate=true;G.computeVertexNormals()};return m};
 mkComp(4);return g}
