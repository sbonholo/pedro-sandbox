import * as T from 'three';
import {part,merge,M,patch,time,qpos,C,flowerGeo,mushroomGeo,blade,gradient} from './world.js';
import {clamp,lerp,smooth,R} from './util.js';
import {props} from './extras.js';
import {castle,ball,gumdrop} from './things.js';
// ---------- layout: five places joined by gates
export const CIR=[[-40,-58,15],[0,-58,17],[0,-19,17],[0,22,17],[40,16,16],[-40,16,16],[40,-58,15]]; // 0 king, 1 moon, 2 forest, 3 home, 4 picnic
export const NAMES=['Beetle Throne','Moon Garden','Whisper Woods','Home Meadow','Picnic Blanket','Sandy Shore','Candy Hollow'];
const CAP=[[15,20,27,18.5,3.6],[0,10,0,-6,2.1],[0,-32,0,-45,3.6],[-13,-58,-29,-58,3.6],[-15,20,-27,18.5,3.6],[13,-58,29,-58,3.6]];
const segD=(x,z,a,b,c,d)=>{const e=c-a,f=d-b,t=clamp(((x-a)*e+(z-b)*f)/(e*e+f*f),0,1);return Math.hypot(x-a-e*t,z-b-f*t)};
export function sdf(x,z){let m=1e9;for(const c of CIR){const d=Math.hypot(x-c[0],z-c[1])-c[2];if(d<m)m=d}for(const c of CAP){const d=segD(x,z,c[0],c[1],c[2],c[3])-c[4];if(d<m)m=d}return m}
export const HOME={x:0,z:26};
export const gates={twig:false,bridge:false,wall:false,thorn:false,shell:false,candy:false};
export const GATE={twig:[20.5,19],bridge:[0,2],wall:[0,-38.5],thorn:[-20.5,-58],shell:[-20.5,19],candy:[20.5,-58]};
export const region=(x,z)=>{let b=0,m=1e9;CIR.forEach((c,i)=>{const d=Math.hypot(x-c[0],z-c[1])-c[2];if(d<m){m=d;b=i}});return b};
const EDGE=[[0,1,[-28,-58],[-14,-58]],[1,2,[0,-44],[0,-33]],[2,3,[0,-5],[0,8.5]],[3,4,[16,20],[25,18.6]],[3,5,[-16,20],[-25,18.6]],[1,6,[14,-58],[28,-58]]];
const WAY=CIR.map((_,a)=>{const w={[a]:[]},qu=[a];while(qu.length){const c=qu.shift();for(const[x,y,p,q]of EDGE){if(x===c&&!w[y]){w[y]=[...w[c],p,q];qu.push(y)}else if(y===c&&!w[x]){w[x]=[...w[c],q,p];qu.push(x)}}}return w});
export function route(ax,az,bx,bz){const a=region(ax,az),b=region(bx,bz),o=WAY[a][b].slice();while(o.length){const h=o[0],n=o[1]||[bx,bz];if(Math.hypot(ax-h[0],az-h[1])<2.2||Math.hypot(ax-n[0],az-n[1])<Math.hypot(h[0]-n[0],h[1]-n[1]))o.shift();else break}o.push([bx,bz]);return o}
export const cols=[];
export function confine(p,r){for(let k=0;k<2;k++){const d=sdf(p.x,p.z)+r;if(d>0){const e=.05,gx=(sdf(p.x+e,p.z)-sdf(p.x-e,p.z))/(2*e),gz=(sdf(p.x,p.z+e)-sdf(p.x,p.z-e))/(2*e),l=Math.hypot(gx,gz)||1;p.x-=gx/l*d;p.z-=gz/l*d}}
 if(!gates.twig&&p.z>6&&p.x>10&&p.x<20.5+r+1.2&&p.x>19.2-r)p.x=19.2-r;if(!gates.bridge&&Math.abs(p.x)<9&&p.z<5.6+r&&p.z>2)p.z=5.6+r;if(!gates.wall&&p.z<-36.6+r&&p.z>-39)p.z=-36.6+r;if(!gates.shell&&p.z>6&&p.x<-19.2+r&&p.x>-22)p.x=-19.2+r;if(!gates.candy&&p.z<-45&&p.x>19-r&&p.x<22)p.x=19-r;if(!gates.thorn&&p.z<-45&&p.x<-18.8+r&&p.x>-21)p.x=-18.8+r}
export function solid(p,r){for(const c of cols){const dx=p.x-c.x,dz=p.z-c.z,q=c.r+r;if(dx>q||dx<-q||dz>q||dz<-q)continue;const d=Math.hypot(dx,dz);if(d<q&&d>.001){p.x+=dx/d*(q-d)+dz/d*.004;p.z+=dz/d*(q-d)-dx/d*.004}}}
// ---------- ground
const zs=x=>2-.004*x*x;export const WATER=-.62;
export function ground(x,z){const d=sdf(x,z),h=.34*Math.sin(x*.21+1)*Math.cos(z*.17)+.18*Math.sin(x*.4+z*.3),pk=smooth(17,13,Math.hypot((x-40)*.95,z-16)),t=Math.abs(z-zs(x)),w=smooth(3.5,1.5,t);const hill=1.5*smooth(3.6,.7,Math.hypot(x-HOME.x,z-HOME.z-3));return lerp((h*(1-.85*pk))*smooth(2.2,7,Math.abs(z+38.5)),-1.75,w)+(d>1?Math.min(4,(d-1)**2*.02)*(1-w):0)+hill}
export const height=(x,z)=>gates.bridge&&Math.abs(x)<1.7&&z>-2.6&&z<6.4?Math.max(lerp(ground(x,z),.42,smooth(0,.6,Math.min(z+2.6,6.4-z))),ground(x,z)):ground(x,z);
const PATH=[[0,22,0,8],[0,8,0,-58],[0,-58,-40,-58],[0,20,16,20],[16,20,25,18.5],[25,18.5,31,17],[0,20,-16,20],[-16,20,-25,18.5],[-25,18.5,-34,17],[0,-58,33,-58]];
const nz=(x,z)=>Math.sin(x*1.1+z*.7)*.35+Math.sin(x*.47-z*1.3)*.3;
const pathD=(x,z)=>{let m=1e9;for(const p of PATH)m=Math.min(m,segD(x,z,...p));return m+nz(x,z)*.7};
const PAL=[['#5a3d4a','#96603f','#4a2838'],['#24584f','#3f8a6c','#4b4a78'],['#2c7d48','#63b765','#80694c'],['#5aa52c','#93cf45','#c89a62'],['#63a530','#a9d150','#cfa368'],['#e8c582','#f8e2ac','#d6ac6c'],['#5fcf9f','#a4ecc4','#ff9fc6']].map(a=>a.map(C));
export function weights(x,z){const w=CIR.map(c=>Math.exp(-Math.max(0,Math.hypot(x-c[0],z-c[1])-c[2]*.8)*.42)+1e-6),s=w.reduce((a,b)=>a+b);return w.map(v=>v/s)}
const SZ=150,CX=0,CZ=-18,N=384;
function bake(){const h=new Uint16Array(N*N*4),c=new Uint16Array(N*N*4),f=T.DataUtils.toHalfFloat,k=new T.Color(),d=new T.Color();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=CX-SZ/2+(i+.5)/N*SZ,z=CZ-SZ/2+(j+.5)/N*SZ,o=(j*N+i)*4,s=sdf(x,z),p=smooth(2.1,1.1,pathD(x,z))*smooth(1.5,-.5,s),w=weights(x,z);
  const n=.5+.5*Math.sin(x*.55+2)*Math.sin(z*.48)+.25*Math.sin(x*1.3-z*.9),bl=Math.max(Math.abs((x-40)*.96+(z-16)*.28),Math.abs((z-16)*.96-(x-40)*.28)),nb=smooth(9.6,10.4,bl),wa=smooth(3.3,4.2,Math.abs(z-zs(x))),hm=smooth(2.6,4,Math.hypot(x-HOME.x,z-HOME.z-2.4));
  k.setRGB(0,0,0);d.setRGB(0,0,0);w.forEach((v,q)=>{const t=clamp(n,0,1);k.r+=v*lerp(PAL[q][0].r,PAL[q][1].r,t);k.g+=v*lerp(PAL[q][0].g,PAL[q][1].g,t);k.b+=v*lerp(PAL[q][0].b,PAL[q][1].b,t);d.r+=v*PAL[q][2].r;d.g+=v*PAL[q][2].g;d.b+=v*PAL[q][2].b});k.lerp(d,Math.max(p*.92,(1-wa)*.85,(1-hm)*.9));
  const gh=s>.4?.9+.5*clamp(s*.2,0,1):lerp(.34,.62,smooth(-3,.4,s))*(.7+.5*clamp(n,0,1));h[o]=f(ground(x,z));h[o+1]=f(gh*(Math.hypot(x+40,z-16)<16.5&&s<.4?smooth(.8,1.1,n):1)*(1-p)*nb*wa*hm*smooth(1.2,2,Math.abs(z+38.5)));h[o+2]=f(p);h[o+3]=f(1);c[o]=f(k.r);c[o+1]=f(k.g);c[o+2]=f(k.b);c[o+3]=f(1)}
 const mk=a=>{const t=new T.DataTexture(a,N,N,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};return[mk(h),mk(c)]}
const GL='float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}float cloud(vec2 p,float t){float n=ns(p*.05+t*.035)*.65+ns(p*.13+t*.05)*.35;return mix(.7,1.08,smoothstep(.36,.6,n));}';
const vm=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.55,...o});
const inst=(g,m,n,sh=true)=>{const o=new T.InstancedMesh(g,m,n);o.castShadow=sh;o.receiveShadow=true;return o};
const swayV='uniform float uT;uniform float uA;',sway=`{vec4 wp=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float hh=max(position.y,0.);float w=sin(uT*1.4+wp.x*.35+wp.z*.28)*.6+sin(uT*2.9+wp.x*.9)*.22;transformed.x+=w*hh*hh*uA;transformed.z+=w*hh*hh*uA*.5;}`;
const swayMat=(m,k,a)=>patch(m,k,{vd:swayV,vb:sway,u:{uT:time,uA:{value:a}}});
export function build(scene,blades){const g=new T.Group();scene.add(g);const [tH,tC]=bake(),O=new T.Object3D(),col=new T.Color();const U={tH:{value:tH},tC:{value:tC},uT:time,uQ:qpos};
 const uv=`vec2((X.x-(${(CX-SZ/2).toFixed(1)}))/${SZ}.,(X.y-(${(CZ-SZ/2).toFixed(1)}))/${SZ}.)`;
 const gg=new T.PlaneGeometry(SZ,SZ,230,230);gg.rotateX(-Math.PI/2);{const p=gg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+CX,z=p.getZ(i)+CZ;p.setXYZ(i,x,ground(x,z),z)}gg.computeVertexNormals()}
 const gm=patch(new T.MeshStandardMaterial({roughness:.93}),'land',{u:U,vd:'varying vec3 vW;',vb:'vW=position;',fd:'varying vec3 vW;uniform sampler2D tH,tC;uniform float uT;'+GL,
  fb:`{vec2 X=vW.xz;vec2 u=${uv};vec3 c=texture2D(tC,u).rgb;vec4 d=texture2D(tH,u);c*=.8+.34*ns(X*1.7)*ns(X*.6+4.)+.22*ns(X*9.);float peb=smoothstep(.74,.8,ns(X*4.3))*d.b;c+=peb*.09;c*=1.-.25*smoothstep(.6,.72,ns(X*2.6+9.))*d.b;
  vec2 q=mat2(.96,-.28,.28,.96)*(X-vec2(40.,16.));float e=max(abs(q.x),abs(q.y));if(e<10.){vec2 t=q/2.5;vec2 s=step(.5,fract(t));vec3 r=vec3(.80,.045,.07);float k=s.x+s.y;vec3 b=k<.5?vec3(.93,.90,.84):k<1.5?mix(vec3(.93,.9,.84),r,.52):r;float th=sin(q.x*70.)*sin(q.y*70.);b*=.93+.07*th;b*=.9+.14*ns(X*.7);float hem=smoothstep(.09,.04,abs(e-9.55));b=mix(b,vec3(.93,.9,.84)*(.8+.2*step(.5,fract((q.x+q.y)*3.))),hem);b*=smoothstep(10.,9.86,e)*.35+.65;c=b;}
  c=mix(c,c*vec3(.45,.5,.5),smoothstep(-.35,-.75,vW.y));diffuseColor.rgb=c*cloud(X,uT);}`});
 const gr=new T.Mesh(gg,gm);gr.receiveShadow=true;g.add(gr);
 {const far=new T.Mesh(new T.PlaneGeometry(800,800).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#4f8a3c',roughness:1}));far.position.y=-2.4;g.add(far)}
 // endless grass that follows the camera, planted by the GPU
 {const b=new T.BufferGeometry();const vs=[],ix=[];const L=4;for(let i=0;i<=L;i++){const t=i/L,w=i===L?0:.055*(1-t*t*.75);if(i<L)vs.push(-w,t,0,w,t,0);else vs.push(0,1,0)}for(let i=0;i<L-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}ix.push(L*2-2,L*2-1,L*2);const ig=new T.InstancedBufferGeometry();ig.setAttribute('position',new T.Float32BufferAttribute(vs,3));ig.setAttribute('normal',new T.Float32BufferAttribute(new Array(vs.length).fill(0).map((_,i)=>i%3===1?1:0),3));ig.setIndex(ix);const o=new Float32Array(blades*4);for(let i=0;i<blades;i++)o.set([Math.random(),Math.random(),Math.random()*6.283,Math.random()],i*4);ig.setAttribute('of',new T.InstancedBufferAttribute(o,4));ig.instanceCount=blades;
  const mt=patch(new T.MeshLambertMaterial({side:T.DoubleSide}),'field',{u:{...U,uC:{value:new T.Vector2()}},vd:'attribute vec4 of;uniform sampler2D tH;uniform float uT;uniform vec3 uQ;uniform vec2 uC;varying vec3 vG;varying vec2 vX;',
   vb:`{float S=46.;vec2 X=uC+(fract(of.xy-uC/S)-.5)*S;vX=X;vec2 u=${uv};vec4 d=texture2D(tH,u);float edge=smoothstep(.5,.4,max(abs(X.x-uC.x),abs(X.y-uC.y))/S);float H=d.g*(.55+.9*of.w)*edge*step(.09,d.g);float c=cos(of.z),s=sin(of.z);float t=position.y;vec3 p=vec3(position.x*c*(.7+H*1.1),0.,position.x*s*(.7+H*1.1));
   float w=sin(uT*1.7+X.x*.45+X.y*.3)*.5+sin(uT*3.3+X.x*1.1-X.y*.6)*.18+.25;vec2 bd=vec2(-s,c)*(.25+.35*of.w)+vec2(w,w*.4)*.55;vec2 q=X-uQ.xz;float l=length(q);bd+=q/(l+.01)*smoothstep(1.7,.3,l)*1.6*step(uQ.y,d.r+1.4);
   p.xz+=bd*H*t*t;p.y=H*t*(1.-.22*dot(bd,bd)*t);transformed=vec3(X.x,d.r-.02,X.y)+p*step(.02,H);vG=vec3(t,of.w,H);}`,
   fd:'varying vec3 vG;varying vec2 vX;uniform sampler2D tC;uniform float uT;'+GL,fb:`{vec2 X=vX;vec3 c=texture2D(tC,${uv}).rgb;c*=.8+.34*ns(X*1.7)*ns(X*.6+4.);vec3 tip=c*1.55+vec3(.05,.07,.0);c=mix(c*.62,tip,vG.x*(.75+.35*vG.y));diffuseColor.rgb=c*cloud(X,uT);}`});
  const o2=mt.onBeforeCompile;mt.onBeforeCompile=s=>{o2(s);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');mt.sh=s};
  const m=new T.Mesh(ig,mt);m.frustumCulled=false;m.receiveShadow=true;g.add(m);g.field=m}
 // tall jungle around each place, in culled groups
 const bg=gradient(blade(.95,1,.38,7),'#ffffff','#ffffff',1),GC=[['#6b2f45','#d9884a'],['#17484d','#63c79a'],['#1f6b3c','#86d472'],['#3f8f22','#a9df4e'],['#4c9426','#c4de55'],['#3f8a4a','#c9dd7a'],['#3fbf95','#c8ffdc']],PT=[['#ff8a3c','#c65bff'],['#8ff0ff','#d8b3ff'],['#ff9fce','#ffffff'],['#ffffff','#ffd1e6','#ffe27a'],['#ff7a5c','#fff1b0'],['#ff8f6b','#ffffff'],['#ff8fc4','#ffe56b','#b79bff']];
 const near=(x,z)=>sdf(x,z-5)<0||sdf(x,z-10)<0||sdf(x,z-15)<-3;
 CIR.forEach((c,r)=>{const night=r===1||r===0,pts=[];for(let i=0,t=0;i<150&&t<9000;t++){const a=R(6.283),q=c[2]+R(.9,12),x=c[0]+Math.cos(a)*q,z=c[1]+Math.sin(a)*q,s=sdf(x,z);if(s<.9||Math.abs(z-zs(x))<3.6||Math.abs(z+38.5)<2.2)continue;pts.push([x,z,s]);i++}
  const geo=gradient(blade(.95,1,.38,7),GC[r][0],GC[r][1],1),b=inst(geo,swayMat(vm({side:T.DoubleSide,roughness:.5}),'jung',.09),pts.length);pts.forEach(([x,z,s],i)=>{const lo=near(x,z),h=lo?R(1.1,2.1):R(3.2,5)+Math.min(5,s*.6);O.position.set(x,ground(x,z)-.1,z);O.rotation.set(0,R(6.3),0);O.scale.set(lo?R(.4,.7):R(.7,1.25),h,h*.6);O.updateMatrix();b.setMatrixAt(i,O.matrix);b.setColorAt(i,col.setScalar(R(.72,1.1)))});g.add(b);
  PT[r].forEach(p=>{const n=9,f=inst(flowerGeo(p),swayMat(vm({emissive:night?C(p).multiplyScalar(.2):0}),'flow',.018),n);for(let i=0,t=0;i<n&&t<999;t++){const a=R(6.283),q=c[2]+R(.7,7),x=c[0]+Math.cos(a)*q,z=c[1]+Math.sin(a)*q;if(sdf(x,z)<.7||Math.abs(z-zs(x))<3.4||Math.abs(z+38.5)<2)continue;const s=near(x,z)?R(.45,.7):R(1.2,2.3);O.position.set(x,ground(x,z)-.05,z);O.rotation.set(R(-.1,.1),R(6.3),R(-.1,.1));O.scale.setScalar(s);O.updateMatrix();f.setMatrixAt(i++,O.matrix)}g.add(f)});
  // stones
  const pg=new T.SphereGeometry(1,20,14);{const p=pg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.12*Math.sin(x*3+y*2)+.08*Math.sin(z*4+1);p.setXYZ(i,x*k,y*k*.72,z*k)}pg.computeVertexNormals()}
  const ps=inst(pg,new T.MeshStandardMaterial({roughness:.8}),20);for(let i=0,t=0;i<20&&t<2000;t++){const inn=i<3,a=R(6.283),q=inn?R(5,c[2]-3):c[2]+R(.3,1.3),x=c[0]+Math.cos(a)*q,z=c[1]+Math.sin(a)*q,s=inn?R(.55,.9):R(.45,1.25),sd=sdf(x,z);if(inn?(pathD(x,z)<3.4||r===4&&Math.hypot(x-40,z-16)<13||r===0||r>4||cols.some(k=>Math.hypot(k.x-x,k.z-z)<4)):sd<s*.75||Math.abs(z-zs(x))<3.2||Math.abs(z+38.5)<2)continue;if(inn)cols.push({x,z,r:s*1.05});O.position.set(x,ground(x,z)+s*.22,z);O.rotation.set(0,R(6.3),0);O.scale.setScalar(s);O.updateMatrix();ps.setMatrixAt(i,O.matrix);ps.setColorAt(i,col.set(['#6d5566','#66779f','#a9a99c','#c9c0b4','#d2c4ad','#d9c7a4','#ffb3d4'][r]).multiplyScalar(R(.75,1.1)));i++}g.add(ps)});
 // mushrooms you can bounce on, and glowing giants
 const shrooms=[];const put=(x,z,s,cap,em,bounce)=>{const m=new T.Mesh(mushroomGeo(cap),vm({roughness:.32,emissive:em?C(em):0,emissiveIntensity:1}));m.position.set(x,ground(x,z)-.05,z);m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;g.add(m);if(bounce)shrooms.push({x,z,m,s,sq:0,v:0,y:m.position.y});return m};
 for(const [x,z] of [[-10,17],[9,11],[-9,-23],[8,-11]])put(x,z,1,'#ef3f45',0,1);for(const [x,z,c,e] of [[-9,-52,'#36c9d6','#14707e'],[10,-60,'#b65bff','#4a1c86'],[4,-69,'#36c9d6','#14707e']])put(x,z,1,c,e,1);
 [[-20,-66,3.4],[17,-68,4],[22,-49,3],[-15,-76,4.2],[9,-79,4.6],[-54,-70,3.4],[-34,-76,3.6]].forEach(([x,z,s],i)=>put(x,z,s,i%2?'#b65bff':'#36c9d6',i%2?'#4a1c86':'#14707e'));[[-20,30,2.4],[21,31,2.8],[-19,-26,3],[20,-14,2.6]].forEach(([x,z,s])=>put(x,z,s,'#ef3f45'));
 // sandcastles and candy
 const deco=(geo,mat,list)=>{const m=inst(geo,mat,list.length);list.forEach(([x,z,s,r],i)=>{O.position.set(x,ground(x,z)-.04,z);O.rotation.set(0,x*1.7,0);O.scale.setScalar(s);O.updateMatrix();m.setMatrixAt(i,O.matrix);if(r&&sdf(x,z)<0)cols.push({x,z,r:r*s})});g.add(m)};
 deco(castle(),vm({roughness:.95}),[[-48,7,1,2.1],[-60,20,1.7],[-34,-1.5,.8]]);deco(ball(),vm({roughness:.25}),[[-31,24.5,1,1.05],[-52,33,1.8]]);deco(props.star(),vm({roughness:.7}),[[-38,8,.7],[-46,24,.6],[-35,28,.75],[-52,14,.6],[-30,12,.55],[-57,9,1.4]]);
 deco(props.lolly(),vm({roughness:.2}),[[33,-50,1,.35],[47,-66,1.05,.35],[36,-68,.9,.35],[57,-56,2],[50,-75,2.4],[30,-74,2],[56,-68,1.7],[27,-49,1.3]]);deco(gumdrop(),vm({roughness:.45}),[[49,-52,.9,1],[31,-63,.8,1],[43,-70,.9,1],[55,-49,1.7],[38,-76,1.6],[58,-62,1.5],[46,-41,1.4]]);
 // stream
 const wg=new T.PlaneGeometry(SZ,14,120,8);wg.rotateX(-Math.PI/2);{const p=wg.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i),WATER,p.getZ(i)+zs(p.getX(i)))}
 const wm=new T.ShaderMaterial({transparent:true,uniforms:{...U,sky:{value:C('#9fdcf4')},sun:{value:C('#fff')},fogColor:{value:C('#fff')},fogNear:{value:34},fogFar:{value:90}},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform sampler2D tH;uniform float uT,fogNear,fogFar;uniform vec3 sky,sun,fogColor;${GL}float hh(vec2 p){return ns(p*1.1+vec2(uT*.9,0.))+.6*ns(p*2.6+vec2(uT*1.5,uT*.3))+.3*ns(p*6.+vec2(uT*2.1,-uT*.4));}
  void main(){vec2 X=w.xz;float dep=w.y-texture2D(tH,${uv}).r;if(dep<0.)discard;vec2 e=vec2(.06,0.);float a=hh(X);vec3 n=normalize(vec3(a-hh(X+e),.34,a-hh(X+e.yx)));vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(vec3(.10,.50,.50),vec3(.01,.16,.26),smoothstep(0.,1.,dep));c=mix(c,sky,.18+.6*f);vec3 h=normalize(v+normalize(vec3(11.,19.,12.)));c+=sun*pow(max(dot(n,h),0.),220.)*1.6;float fo=smoothstep(.26,.05,dep+.12*sin(uT*2.+X.x*2.)*ns(X*3.));fo=max(fo,smoothstep(.78,.84,ns(X*vec2(1.2,4.)+vec2(uT*1.4,0.)))*.35);c=mix(c,vec3(.95,1.,1.),fo*.85);float al=mix(.62,.93,smoothstep(0.,.7,dep));al=max(al,fo);float d=length(cameraPosition-w);c=mix(c,fogColor,smoothstep(fogNear,fogFar,d));gl_FragColor=vec4(c,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});const wt=new T.Mesh(wg,wm);wt.frustumCulled=false;g.add(wt);g.water=wm;
 const lp=inst(new T.CylinderGeometry(1,.95,.08,26,1,false,.35,5.6),new T.MeshStandardMaterial({color:'#3fa85a',roughness:.45,side:T.DoubleSide}),16);g.pads=[];for(let i=0;i<16;i++){const x=(i%2?1:-1)*R(4,30),z=zs(x)+R(-1.2,1.2),s=R(.4,.85);O.position.set(x,WATER+.05,z);O.rotation.set(0,R(6),0);O.scale.setScalar(s);O.updateMatrix();lp.setMatrixAt(i,O.matrix)}g.add(lp);
 // anthill
 const hl=new T.Group();hl.position.set(HOME.x,ground(HOME.x,HOME.z),HOME.z);const pr=[[2.75,-.3],[2.5,.35],[2,1.05],[1.45,1.8],[1.02,2.35],[.86,2.55],[.66,2.5],[.55,2.1],[.5,1.5]].map(p=>new T.Vector2(...p)),lg=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(26),44);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*5+y*4)+.04*Math.sin(z*7-y*3);p.setXYZ(i,x*k,y,z*k)}lg.computeVertexNormals()}
 const hm=patch(new T.MeshStandardMaterial({color:'#c08850',roughness:.95,side:T.DoubleSide}),'hill',{vd:'varying vec3 vP;',vb:'vP=position;',fd:'varying vec3 vP;'+GL,fb:'diffuseColor.rgb*=.72+.3*ns(vP.xz*3.+vP.y*4.)+.28*ns(vP.xy*13.+vP.z*9.);diffuseColor.rgb*=mix(.25,1.,smoothstep(.45,.75,length(vP.xz))+step(vP.y,2.));'}),hh=new T.Mesh(lg,hm);hh.castShadow=hh.receiveShadow=true;hl.add(hh);
 // little banner on the hill
 const pole=new T.Mesh(new T.CylinderGeometry(.04,.05,1.7,8),new T.MeshStandardMaterial({color:'#8a5a30'}));pole.position.set(.95,3,0);pole.rotation.z=-.12;pole.castShadow=true;const fg=new T.PlaneGeometry(1.1,.6,14,4);fg.translate(.55,0,0);const flag=new T.Mesh(fg,patch(new T.MeshStandardMaterial({color:'#ee4f6b',side:T.DoubleSide,roughness:.7}),'flag',{vd:'uniform float uT;',vb:'transformed.z+=sin(uT*6.-position.x*5.)*.12*position.x;transformed.y+=sin(uT*4.-position.x*3.)*.05*position.x;',u:{uT:time}}));flag.position.set(1.05,3.55,0);flag.castShadow=true;hl.add(pole,flag);g.add(hl);cols.push({x:HOME.x,z:HOME.z,r:2.3});g.hill=hh;
 // garden wall with a part that can fall
 const bk=['#b9ab9c','#a4988d','#cdbfae','#9c8f80'],BW=1.7,BH=.86,bm=patch(new T.MeshStandardMaterial({roughness:.85}),'brk',{vd:'varying vec3 vP;varying vec3 vN2;',vb:'vP=(instanceMatrix*vec4(position,1.)).xyz;vN2=normal;',fd:'varying vec3 vP;varying vec3 vN2;'+GL,fb:'diffuseColor.rgb*=.74+.26*ns(vP.xy*2.4+vP.z)+.2*ns(vP.xy*11.+vP.z*7.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.3,.09),smoothstep(.45,.75,ns(vP.xz*1.6+vP.y))*smoothstep(.2,.9,vN2.y+.25*ns(vP.xy*5.)));'});
 const list=[],fall=[];for(let r=0;r<6;r++)for(let i=-20;i<=20;i++){const x=(i+(r%2)*.5)*BW,b=[x,(r+.5)*BH-.05,-38.5+R(-.06,.06),R(-.03,.03)];(Math.abs(x)<3.3?fall:list).push(b)}
 const bx=roundBox(BW*.97,BH*.96,1.5),wl=inst(bx,bm,list.length),wf=inst(bx,bm,fall.length);const setB=(m,i,b)=>{O.position.set(b[0],b[1],b[2]);O.rotation.set(0,b[3],0);O.scale.setScalar(1);O.updateMatrix();m.setMatrixAt(i,O.matrix)};list.forEach((b,i)=>{setB(wl,i,b);wl.setColorAt(i,col.set(bk[i*7%4]).multiplyScalar(R(.9,1.08)))});fall.forEach((b,i)=>{setB(wf,i,b);wf.setColorAt(i,col.set(bk[i*5%4]).multiplyScalar(R(.9,1.08)))});wf.frustumCulled=false;g.add(wl,wf);g.fall={m:wf,b:fall.map(b=>({x:b[0],y:b[1],z:b[2],a:b[3],vx:0,vy:0,vz:0,r:0,vr:0,t:0}))};
 return {g,shrooms}}
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const roundBox=(w,h,d)=>new RoundedBoxGeometry(w,h,d,3,.14);
export const MOOD=[
 {top:'#4a2560',hor:'#ff9668',bok:'#ffb46a',sun:'#ffb070',si:3.1,sky:'#c88ad0',gr:'#7a4a48',hi:1.15,night:0,env:.6,fog:30,bl:.32},
 {top:'#0f1c4d',hor:'#3f5fa8',bok:'#9fe8ff',sun:'#b9ccff',si:2.9,sky:'#8fa8ff',gr:'#3b7280',hi:1.75,night:1,env:.75,fog:28,bl:.46},
 {top:'#4d9fae',hor:'#d3efc6',bok:'#f4ffd8',sun:'#fff3c4',si:2.9,sky:'#cdeee0',gr:'#4f8a50',hi:1.05,night:0,env:.6,fog:27,bl:.24},
 {top:'#4aa8ee',hor:'#dcf3c8',bok:'#fff7c0',sun:'#fff0cf',si:3.2,sky:'#cfeaff',gr:'#7da04a',hi:1.1,night:0,env:.62,fog:36,bl:.2},
 {top:'#58b4ea',hor:'#ffe6b4',bok:'#fff0c0',sun:'#ffe2a8',si:3.1,sky:'#ffeccd',gr:'#a08a4a',hi:1.05,night:0,env:.62,fog:36,bl:.16},
 {top:'#2fa9e8',hor:'#dff7ff',bok:'#ffffff',sun:'#fff0cf',si:2.7,sky:'#d6f2ff',gr:'#d9b878',hi:.85,night:0,env:.6,fog:38,bl:.08},
 {top:'#7fcdf0',hor:'#ffd2e8',bok:'#ffffff',sun:'#ffeed6',si:2.5,sky:'#ffe0f0',gr:'#9fe0c4',hi:.8,night:0,env:.62,fog:34,bl:.08}];
