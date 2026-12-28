import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ZONES} from './data.js';
export const U={time:{value:0},wind:{value:1}};
const C=h=>new THREE.Color(h), rnd=(a,b)=>a+Math.random()*(b-a);
export const env={};for(const k of['top','mid','low','sun','fog','leaf','leaf2','far','water','shallow','light','amb'])env[k]=C(ZONES[0][k]);
env.li=ZONES[0].li;env.ai=ZONES[0].ai;env.star=0;
const zc=ZONES.map(z=>Object.fromEntries(Object.entries(z).map(([k,v])=>[k,typeof v==='number'&&!['li','ai','star'].includes(k)?C(v):v])));
export function blendZone(i,k){const z=zc[i%zc.length];for(const n in env){if(env[n].isColor)env[n].lerp(z[n],k);else env[n]+=(z[n]-env[n])*k}}
function paint(g,fn){const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=fn(p.getX(i),p.getY(i),p.getZ(i),i);c.set(v,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
const NI=g=>g.index?g.toNonIndexed():g;
// one bent leaf, base at origin, growing up then drooping toward +x
export function leaf(len,wid,droop,seg=9){const g=new THREE.PlaneGeometry(1,1,4,seg);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)+.5,v=p.getX(i)*2;const w=Math.pow(Math.sin(Math.PI*Math.pow(u,.72)),.8)*wid;const a=droop*u;
  const r=len*u;p.setXYZ(i,Math.sin(a)*r-Math.abs(v)*w*.12,Math.cos(a)*r+Math.abs(v)*w*.14,v*w)}
  g.computeVertexNormals();const cs=[];for(let i=0;i<p.count;i++){const v=Math.abs((i%5)/2-1),u=1-Math.floor(i/5)/seg;const k=.62+.45*u+(v<.1?.22:0)-(v>.9?.05:0);cs.push(k,k,k)}g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));return g}
function bush(n,len,wid,d0,d1){const a=[];for(let i=0;i<n;i++){const g=leaf(len*rnd(.65,1.1),wid*rnd(.8,1.15),rnd(d0,d1));g.rotateY(i/n*6.283+rnd(-.3,.3));a.push(NI(g))}return mergeGeometries(a)}
function stalk(h,r,n,ll,lw){const cv=new THREE.CatmullRomCurve3([0,.33,.66,1].map((u,i)=>new THREE.Vector3(i?rnd(-2,2):0,h*u,i?rnd(-1,1):0)));const a=[NI(paint(new THREE.TubeGeometry(cv,20,r,8),(x,y)=>{const k=.5+.35*y/h;return[k,k,k]}))];
  for(let i=0;i<n;i++){const u=(i+.8)/(n+.4),q=cv.getPoint(u),g=leaf(ll*rnd(.7,1.1)*(1.15-u*.35),lw,rnd(1.1,1.9));g.rotateY(i*2.4+rnd(-.3,.3));g.translate(q.x,q.y,q.z);a.push(NI(g))}
  a.forEach(g=>g.deleteAttribute('uv'));return mergeGeometries(a)}
function sway(m,amt){m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.2; float hh=max(0.,position.y); transformed.x+=sin(uT*1.3+ph+position.y*.12)*${amt.toFixed(4)}*hh; transformed.y+=sin(uT*1.9+ph+position.x)*${(amt*.35).toFixed(4)}*length(position.xz);`)};return m}
// instances that wrap around the camera so the garden never ends
class Scatter{constructor(sc,geo,mat,n,W,f){this.W=W;this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.it=[];this.o=new THREE.Object3D();for(let i=0;i<n;i++){const t=f(i,(i+rnd(.15,.85))/n*W-W/2);this.it.push(t);this.put(i);if(t.c)this.m.setColorAt(i,t.c)}sc.add(this.m)}
 put(i){const t=this.it[i],o=this.o;o.position.set(t.x,t.y,t.z);o.rotation.set(t.rx||0,t.ry||0,t.rz||0);o.scale.setScalar(t.s);if(t.sy)o.scale.y=t.sy;o.updateMatrix();this.m.setMatrixAt(i,o.matrix);this.m.instanceMatrix.needsUpdate=true}
 update(cx){for(let i=0;i<this.it.length;i++){const t=this.it[i];let k=0;while(t.x<cx-this.W/2){t.x+=this.W;k=1}while(t.x>cx+this.W/2){t.x-=this.W;k=1}if(k)this.put(i)}}}
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.7)*.08;}`;
export class World{
 constructor(sc){
  this.sc=sc;sc.fog=new THREE.Fog(env.fog,34,150);sc.fog.color=env.fog;
  this.hemi=new THREE.HemisphereLight(0xffffff,0x335544,1.5);this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);const c=this.sun.shadow.camera;c.left=c.bottom=-17;c.right=c.top=17;c.near=1;c.far=70;this.sun.shadow.bias=-.0008;this.sun.shadow.normalBias=.04;sc.add(this.hemi,this.sun,this.sun.target);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:{a:{value:env.top},b:{value:env.mid},c:{value:env.low},s:{value:env.sun},st:{value:0},t:U.time,ox:{value:0}},
   vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform vec3 a,b,c,s;uniform float st,t,ox;${NOISE}
   void main(){vec3 n=normalize(d);float y=n.y;vec3 k=mix(c,b,smoothstep(-.02,.2,y));k=mix(k,a,smoothstep(.16,.62,y));
   vec3 sd=normalize(vec3(.34,.27,-.9));float q=dot(n,sd);k+=s*(smoothstep(.9965,.9975,q)*.9+pow(max(q,0.),90.)*.42+pow(max(q,0.),9.)*.2);
   vec2 u=vec2(n.x/(abs(n.z)+.3)+ox,y*2.6);float f=smoothstep(.5,.78,fb(u*vec2(2.4,4.2)+vec2(t*.008,0.)))*smoothstep(.03,.14,y)*(1.-smoothstep(.4,.75,y));k=mix(k,mix(c,vec3(1.),.45),f*.6*(1.-st*.6));
   if(st>.05){vec2 g=u*46.;vec2 i=floor(g);float r=h2(i);float w=smoothstep(.12,.0,length(fract(g)-.5))*step(.93,r);k+=w*st*(.5+.5*sin(t*2.+r*90.))*smoothstep(.06,.3,y)*1.3;}
   gl_FragColor=vec4(k,1.);}`}));sc.add(this.sky);
  this.rip=Array.from({length:8},()=>new THREE.Vector3(0,0,-99));this.ri=0;
  this.water=new THREE.Mesh(new THREE.PlaneGeometry(420,260,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{t:U.time,w:{value:env.water},s:{value:env.shallow},lo:{value:env.low},mi:{value:env.mid},su:{value:env.sun},fg:{value:env.fog},r:{value:this.rip},fx:{value:0},fy:{value:5}},
   vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`varying vec3 p;uniform float t,fx,fy;uniform vec3 w,s,lo,mi,su,fg,r[8];${NOISE}
   void main(){vec3 V=normalize(cameraPosition-p);float ds=length(cameraPosition-p);float fd=exp(-ds*.012);
   vec2 q=p.xz*.32;vec2 n=vec2(ns(q+vec2(t*.5,t*.2))-ns(q*1.1+vec2(4.,-t*.4)),ns(q+vec2(9.,t*.45))-ns(q*1.2+vec2(-t*.3,2.)))*.34;
   n+=vec2(ns(q*3.4+t*.7)-.5,ns(q*3.4-t*.6+5.)-.5)*.16*fd;float rg=0.;
   for(int i=0;i<8;i++){float a=t-r[i].z;if(a<2.6&&a>0.){float d=distance(p.xz,r[i].xy);float k=exp(-pow((d-a*6.),2.)*1.3)*(1.-a/2.6);rg+=k;n+=normalize(p.xz-r[i].xy+.001)*k*.5*sin((d-a*6.)*3.);}}
   vec3 N=normalize(vec3(n.x,1.,n.y));float f=.06+.94*pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);
   vec3 rf=mix(lo,mi,smoothstep(.0,.45,R.y));vec3 L=normalize(vec3(.34,.27,-.9));float sp=pow(max(dot(R,L),0.),180.)*2.2+pow(max(dot(R,L),0.),18.)*.3;
   float de=smoothstep(0.,1.,fb(p.xz*.07));vec3 k=mix(w,s,de*.55+.12);k=mix(k,rf,clamp(f,0.,.86));k+=su*sp;k+=rg*.35*lo;
   float ca=pow(1.-abs(ns(p.xz*.8+t*.35)-ns(p.xz*.8-t*.3+8.)),9.);k+=s*ca*.22*fd;
   float sh=smoothstep(1.9,.4,length((p.xz-vec2(fx,0.))*vec2(1.,1.35)))*smoothstep(22.,2.,fy)*.45;k*=1.-sh;
   k=mix(k,fg,smoothstep(45.,150.,ds));gl_FragColor=vec4(k,1.);}`}));sc.add(this.water);
  const S=THREE.MeshStandardMaterial,vc={vertexColors:true,side:2,roughness:.62};
  this.mL=sway(new S({...vc}),.012);this.mL2=sway(new S({...vc}),.01);this.mF=new S({roughness:1});this.mR=sway(new S({...vc}),.03);this.mFg=sway(new S({...vc,roughness:.9}),.03);
  const tint=()=>{const v=rnd(.78,1.18);return new THREE.Color(v*rnd(.92,1.08),v,v*rnd(.9,1.1))};
  this.sets=[
   new Scatter(sc,new THREE.SphereGeometry(1,28,16),this.mF,16,360,(i,x)=>({x,y:-6,z:rnd(-125,-82),s:rnd(20,34),sy:rnd(15,34),c:tint()})),
   new Scatter(sc,stalk(44,.7,9,11,2.4),this.mL2,15,230,(i,x)=>({x,y:-1,z:rnd(-70,-40),s:rnd(.8,1.25),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,stalk(36,.45,8,8,1.9),this.mL,11,150,(i,x)=>({x,y:-1,z:rnd(-34,-18),s:rnd(.8,1.15),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,bush(9,9,1.5,.35,1.5),this.mL,20,170,(i,x)=>({x,y:-.6,z:rnd(-36,-13),s:rnd(.6,1.25),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,bush(8,5,.32,.05,.6),this.mR,26,130,(i,x)=>({x,y:-.4,z:rnd(-16,-7),s:rnd(.7,1.25),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,bush(7,4.2,.4,.2,1.1),this.mFg,7,95,(i,x)=>({x,y:-.8,z:rnd(9,13),s:rnd(.7,1),ry:rnd(0,6),c:tint()})),
  ];
  // mushrooms with glowing spots
  const cap=paint(NI(new THREE.SphereGeometry(2.6,28,14,0,6.283,0,1.5).scale(1,.72,1).translate(0,6.4,0)),(x,y)=>[1,.3+.1*(y-6),.38]);
  const st=paint(NI(new THREE.CylinderGeometry(.42,.7,6.8,14).translate(0,3.2,0)),()=>[1,.94,.84]);const gl=paint(NI(new THREE.CylinderGeometry(2.55,.6,.5,28).translate(0,6.35,0)),()=>[1,.78,.7]);
  const dots=[];for(let i=0;i<9;i++){const a=i*2.4,e=.25+(i%3)*.38,g=new THREE.SphereGeometry(.34-(i%3)*.05,10,8).scale(1,.5,1).translate(Math.sin(e)*Math.cos(a)*2.6,6.42+Math.cos(e)*1.88,Math.sin(e)*Math.sin(a)*2.6);dots.push(paint(NI(g),()=>[1.6,1.5,1.2]))}
  const mg=mergeGeometries([cap,st,gl,...dots]);this.mM=new S({vertexColors:true,roughness:.4,emissive:0xffffff,emissiveIntensity:0});this.mM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb*smoothstep(1.,1.4,vColor.r)+vColor.rgb*.18;')};
  this.sets.push(new Scatter(sc,mg,this.mM,12,170,(i,x)=>({x,y:-.6,z:rnd(-30,-11),s:rnd(.5,1.35),ry:rnd(0,6),rz:rnd(-.1,.1),c:C([0xffffff,0xffc7ee,0xc9d6ff][i%3])})));
  // background lily pads
  this.mP=new S({color:0xffffff,vertexColors:true,roughness:.45,side:2});this.padGeo=padGeo();
  this.sets.push(new Scatter(sc,this.padGeo,this.mP,34,150,(i,x)=>({x,y:.03+i*.001,z:i%5?rnd(-26,-4.5):rnd(4.5,9),s:rnd(.7,2.1),ry:rnd(0,6),c:tint()})));
  this.lotus=lotusGeo();this.mLo=new S({vertexColors:true,roughness:.4,side:2,emissive:0xffffff,emissiveIntensity:.12});
  this.sets.push(new Scatter(sc,this.lotus,this.mLo,13,150,(i,x)=>({x,y:.15,z:rnd(-22,-5),s:rnd(.8,1.5),ry:rnd(0,6),c:C([0xffffff,0xffb7dd,0xfff0b8][i%3])})));
  // floating motes / fireflies
  const n=130,pp=new Float32Array(n*3),se=new Float32Array(n);for(let i=0;i<n;i++){pp.set([rnd(0,90),rnd(.5,26),rnd(-26,9)],i*3);se[i]=Math.random()}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('se',new THREE.BufferAttribute(se,1));
  this.motes=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:2,uniforms:{t:U.time,cx:{value:0},c:{value:C(0xffe9a0)},k:{value:.5},px:{value:1}},vertexShader:'attribute float se;uniform float t,cx,px;varying float a;void main(){vec3 p=position;p.x=mod(p.x+sin(t*.4+se*40.)*2.+t*(se-.5)-cx+45.,90.)-45.+cx;p.y+=sin(t*.7+se*70.)*1.2;a=.35+.65*pow(.5+.5*sin(t*(1.+se*2.)+se*50.),2.);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*(3.+5.*se)*34./-v.z;}',fragmentShader:'uniform vec3 c;uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*1.6,smoothstep(.5,.0,d)*a*k);}'}));this.motes.frustumCulled=false;sc.add(this.motes);
 }
 ripple(x,z=0){this.rip[this.ri++%8].set(x,z,U.time.value)}
 update(cx,cam,fx,fy){
  this.sky.position.copy(cam.position);this.sky.material.uniforms.st.value=env.star;this.sky.material.uniforms.ox.value=cx*.0006;
  this.water.position.x=cx;const w=this.water.material.uniforms;w.fx.value=fx;w.fy.value=fy;
  this.hemi.color.copy(env.amb);this.hemi.groundColor.copy(env.shallow).multiplyScalar(.6);this.hemi.intensity=env.ai;this.sun.color.copy(env.light);this.sun.intensity=env.li;
  this.sun.position.set(fx+12,30,16);this.sun.target.position.set(fx+3,5,0);
  this.mL.color.copy(env.leaf);this.mL2.color.copy(env.leaf2);this.mF.color.copy(env.far);this.mR.color.copy(env.leaf).lerp(env.shallow,.35);this.mFg.color.copy(env.leaf2).multiplyScalar(.45);
  this.mP.color.copy(env.leaf).lerp(_g,.35);this.mM.emissiveIntensity=.12+env.star*1.1;this.motes.material.uniforms.cx.value=cx;this.motes.material.uniforms.k.value=.4+env.star*.6;
  for(const s of this.sets)s.update(cx);
 }
}
const _g=C(0x5fd86a);
export function padGeo(){const g=new THREE.CircleGeometry(1,40,.22,5.84).rotateX(-Math.PI/2);const p=g.attributes.position;const q=new THREE.RingGeometry(.02,1,40,5,.22,5.84).rotateX(-Math.PI/2);const pp=q.attributes.position,c=[];for(let i=0;i<pp.count;i++){const x=pp.getX(i),z=pp.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);pp.setY(i,r>.9?.09:.015+.02*Math.sin(a*9)*r);const v=Math.abs(Math.sin(a*6));const k=(v<.16?1.3:.92)+(r>.9?.25:0)-r*.1;c.push(k,k,k*.95)}q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));q.computeVertexNormals();return q}
function lotusGeo(){const a=[];for(let r=0;r<3;r++)for(let i=0;i<8;i++){const g=leaf(1.15-r*.2,.3,.95-r*.42,5);const p=g.attributes.position,c=[];for(let k=0;k<p.count;k++){const u=Math.min(1,p.getY(k)/.9);c.push(1,.62+.38*(1-u),.78+.2*(1-u))}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.rotateY(i/8*6.283+r*.4);a.push(NI(g))}
 a.push(paint(NI(new THREE.SphereGeometry(.22,10,8).translate(0,.2,0)),()=>[1.3,1,.25]));a.forEach(g=>g.deleteAttribute('uv'));return mergeGeometries(a)}
// flower lantern the tongue sticks to
export function makeAnchor(kind){
 const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,col={bloom:0xff6fa5,moth:0x8f7bff,brittle:0xc98a4a,boost:0xffc531}[kind];
 const body=new THREE.Group();g.add(body);g.userData.body=body;
 if(kind==='moth'){const m=new S({color:0xf3e9ff,roughness:.7});const b=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.7,6,14),m);b.rotation.z=1.57;body.add(b);
  const wm=new S({color:0xb79bff,side:2,roughness:.5,emissive:0x6a3fff,emissiveIntensity:.5});g.userData.w=[-1,1].map(d=>{const h=new THREE.Group();const a=leaf(2.6,.95,.2,6);a.rotateY(1.57);const w=new THREE.Mesh(a,wm);h.add(w);const a2=leaf(1.7,.7,.3,6);a2.rotateY(1.57);const w2=new THREE.Mesh(a2,wm);w2.rotation.z=.9;h.add(w2);h.position.y=.2;h.userData.d=d;body.add(h);return h});
  [-1,1].forEach(d=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new S({color:0x15122a,roughness:.1}));e.position.set(.72,.12,d*.22);body.add(e)});
 }else{
  const pm=new S({color:col,side:2,roughness:.42,clearcoat:.4,emissive:col,emissiveIntensity:.6});const n=kind==='brittle'?5:8,ps=[],vl=[];
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){const l=leaf(1.55-r*.35,.52,kind==='brittle'?1.1:1.35,6);l.rotateY(i/n*6.283+r*.4);l.rotateX(Math.PI);ps.push(l)}const pt=new THREE.Mesh(mergeGeometries(ps),pm);pt.castShadow=true;body.add(pt);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),new S({color:0xfff2b0,emissive:kind==='boost'?0xffb000:0xffdf7a,emissiveIntensity:kind==='brittle'?.35:1.5,roughness:.3}));bulb.position.y=-.35;body.add(bulb);
  const cup=new THREE.Mesh(new THREE.SphereGeometry(.45,16,10,0,6.283,0,1.6),new S({color:0x4fae4a,roughness:.6}));cup.position.y=-.02;body.add(cup);
  const cv=new THREE.CatmullRomCurve3([[0,0,0],[.25,5,-.3],[-.5,12,-1.5],[1.2,30,-5]].map(a=>new THREE.Vector3(...a)));g.add(new THREE.Mesh(new THREE.TubeGeometry(cv,18,.11,6),new S({color:0x3f8f48,roughness:.7})));
  [3.2,6.5,10].forEach((y,i)=>{const l=leaf(1.5,.4,1.6,5),c=cv.getPoint(y/30*1.2);l.rotateY(i*2.6);l.translate(c.x,c.y,c.z);vl.push(l)});g.add(new THREE.Mesh(mergeGeometries(vl),new S({color:0x5cc455,side:2,roughness:.6})));
 }
 return g}
export function makeBee(){const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,y=new S({color:0xffc21a,roughness:.4,clearcoat:.5}),k=new S({color:0x24180f,roughness:.5}),b=new THREE.Group();g.add(b);
 const s=(r,m,x,yy,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);o.position.set(x,yy,z);o.scale.set(sx,sy,sz);o.castShadow=true;b.add(o);return o};
 s(.8,y,0,0,0,1.18,.95,.95);[-.1,.42].forEach(x=>{const t=new THREE.Mesh(new THREE.TorusGeometry(x<0?.74:.66,.12,10,26),k);t.rotation.y=1.57;t.position.x=x;b.add(t)});
 const st=new THREE.Mesh(new THREE.ConeGeometry(.16,.55,10),k);st.rotation.z=-1.57;st.position.x=1.12;b.add(st);
 const w=new S({color:0xffffff,roughness:.2});[-1,1].forEach(d=>{s(.2,w,-.72,.2,d*.32,.7,1,1);s(.11,k,-.86,.18,d*.31);const br=new THREE.Mesh(new THREE.BoxGeometry(.08,.07,.36),k);br.position.set(-.78,.45,d*.3);br.rotation.x=d*.55;b.add(br)});
 const wm=new THREE.MeshBasicMaterial({color:0xe9f7ff,transparent:true,opacity:.55,side:2,depthWrite:false});g.userData.w=[-1,1].map(d=>{const p=new THREE.Mesh(new THREE.CircleGeometry(.7,18).scale(.5,1,1).translate(0,.65,0),wm);p.position.set(.05,.65,d*.15);p.userData.d=d;b.add(p);return p});return g}
export function makeFish(){const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,m=new S({color:0x2a6f8f,roughness:.35,clearcoat:.8}),bl=new S({color:0xd8efe0,roughness:.5}),r=new S({color:0xa01f3f,roughness:.6}),w=new S({color:0xffffff,roughness:.2}),k=new S({color:0x0c0f18,roughness:.1});
 const add=(ge,ma,x,y,z,p=g)=>{const o=new THREE.Mesh(ge,ma);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
 add(new THREE.SphereGeometry(2,28,20).scale(.95,1.9,.85),m,0,-3.3,0);add(new THREE.SphereGeometry(1.85,24,16).scale(.85,1.75,.82),bl,.35,-3.4,.15);
 const j=[];[-1,1].forEach(d=>{const h=new THREE.Group();h.position.set(0,-1.2,0);g.add(h);const o=add(new THREE.SphereGeometry(1.75,24,14,0,6.283,0,1.57).scale(.62,1.5,.95),d<0?m:bl,d*.35,0,0,h);add(new THREE.SphereGeometry(1.5,20,12,0,6.283,0,1.57).scale(.5,1.4,.9),r,d*.16,.02,0,h);for(let i=0;i<7;i++){const a=(i/6-.5)*2.4;const t=add(new THREE.ConeGeometry(.16,.5,8),w,d*-.02,1.55+Math.cos(a)*.75,Math.sin(a)*1.25,h);t.rotation.z=d*.9}h.userData.d=d;j.push(h)});
 [-1,1].forEach(d=>{const e=add(new THREE.SphereGeometry(.42,16,12),w,-.75,.15,d*1.05,j[0]);add(new THREE.SphereGeometry(.22,12,10),k,-.95,.25,d*1.36,j[0])});
 [-1,1].forEach(d=>{const f=add(leaf(2.6,.8,.6,6),new S({color:0xff8f4a,side:2,roughness:.5}),0,-3,d*1.4);f.rotation.set(d*1.9,0,0)});g.userData.j=j;return g}
