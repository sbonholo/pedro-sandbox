import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export {T};
export const Dp=2.6,F=1.3;
const rnd=(s=>()=>(s=s*16807%2147483647)/2147483647);
/* ---------- textures, all painted here ---------- */
export function cnv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function tx(c,srgb=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
function specks(x,w,h,n,cols,a,s,r){for(let i=0;i<n;i++){x.globalAlpha=a*(.3+r()*.7);x.fillStyle=cols[r()*cols.length|0];const q=s*(.3+r());for(const ox of[0,w,-w])for(const oy of[0,h,-h]){}x.fillRect(r()*w,r()*h,q,q)}x.globalAlpha=1}
function blots(x,w,h,n,cols,a,s,r){for(let i=0;i<n;i++){const px=r()*w,py=r()*h,q=s*(.4+r()),c=cols[r()*cols.length|0];for(const ox of[0,w,-w])for(const oy of[0,h,-h]){if(px+ox<-q||px+ox>w+q||py+oy<-q||py+oy>h+q)continue;const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,q);g.addColorStop(0,c);g.addColorStop(1,c+'00');x.globalAlpha=a;x.fillStyle=g;x.fillRect(px+ox-q,py+oy-q,q*2,q*2)}}x.globalAlpha=1}
export const TX={};
function textures(){
 const r=rnd(42);
 TX.con=tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#c9c5bb';x.fillRect(0,0,w,h);blots(x,w,h,34,['#a9a59b','#dedad0','#b7b0a2'],.35,60,r);specks(x,w,h,1500,['#8f8b82','#e6e2d8'],.3,2.4,r);x.strokeStyle='rgba(90,86,78,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(0,128);x.lineTo(256,128);x.stroke();x.fillStyle='rgba(70,66,60,.5)';for(const p of[64,192])for(const q of[40,216]){x.beginPath();x.arc(p,q,3,0,7);x.fill()}}));
 const brick=(base,mort,vary)=>cnv(512,512,(x,w,h)=>{x.fillStyle=mort;x.fillRect(0,0,w,h);const R=8,N=4,bh=h/R,bw=w/N;for(let j=0;j<R;j++)for(let i=-1;i<N;i++){const a=(i+(j%2?.5:0))*bw+3,b=j*bh+3;x.fillStyle=vary?['#c8683f','#bd5c35','#d17548','#c2633b','#b95831'][(((i+N)%N)*3+j*2)%5]:base;x.fillRect(a,b,bw-6,bh-6);if(i<0&&j%2)x.fillRect(a+w,b,bw-6,bh-6);x.fillStyle=vary?'rgba(90,35,15,.22)':'#aaa';for(let k=1;k<5;k++){x.fillRect(a,b+k*(bh-6)/5,bw-6,2.5);if(i<0&&j%2)x.fillRect(a+w,b+k*(bh-6)/5,bw-6,2.5)}}if(vary)specks(x,w,h,1600,['#7d3517','#eaa27c','#cbb9a4'],.25,3,r)});
 TX.brk=tx(brick('#fff','#b9ada0',true));TX.brkB=tx(brick('#fff','#444',false),false);
 TX.pla=tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#f6f4ef';x.fillRect(0,0,w,h);blots(x,w,h,20,['#e6e2d8','#ffffff'],.3,70,r);specks(x,w,h,2200,['#d8d4ca','#ffffff'],.35,1.8,r)}));
 TX.soil=tx(cnv(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);x.fillStyle='#b98d70';x.fillRect(0,0,w,h);blots(x,w,h,60,['#a97c60','#c79c7e','#b08468','#cda588'],.45,90,r);for(let i=0;i<7;i++){x.fillStyle=i%2?'rgba(60,32,18,.16)':'rgba(214,160,112,.14)';x.beginPath();const y=i*73;x.moveTo(0,y);for(let a=0;a<=w;a+=32)x.lineTo(a,y+Math.sin(a/w*12.566+i)*7);for(let a=w;a>=0;a-=32)x.lineTo(a,y+26+Math.sin(a/w*12.566+i*2)*6);x.fill()}specks(x,w,h,900,['#9a6f55','#d8b397'],.3,3.4,r);for(let i=0;i<34;i++){x.fillStyle=['#a5785c','#d0a98c','#98705a'][i%3];x.beginPath();x.ellipse(r()*w,r()*h,3+r()*8,2+r()*5,r()*3,0,7);x.fill()}}));
 TX.dirt=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#b58f69';x.fillRect(0,0,w,h);blots(x,w,h,60,['#98734f','#c9a680','#a57e59'],.5,80,r);specks(x,w,h,3000,['#7d5c3e','#dcc09c'],.35,3,r)}));
 TX.grass=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#6d9148';x.fillRect(0,0,w,h);blots(x,w,h,60,['#557a38','#86a758','#97ad5f'],.45,80,r);for(let i=0;i<5000;i++){x.strokeStyle=['#4b6e30','#8bae58','#6a9044'][i%3];x.globalAlpha=.5;const a=r()*w,b=r()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+r()*4-2,b-5);x.stroke()}x.globalAlpha=1}));
 TX.sand=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#e2c48d';x.fillRect(0,0,w,h);blots(x,w,h,50,['#cfae74','#f0d8a6','#d6b67e'],.5,90,r);specks(x,w,h,2600,['#b8955c','#f8e6bd'],.3,2.6,r)}));
 TX.cob=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#8f8b84';x.fillRect(0,0,w,h);for(let j=0;j<32;j++)for(let i=-1;i<33;i++){const v=205+r()*40|0;x.fillStyle=`rgb(${v},${v-4},${v-11})`;x.beginPath();x.roundRect(i*16+(j%2)*8+1,j*16+1,14,14,4);x.fill()}}));
 TX.deck=tx(cnv(256,256,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=['#a87848','#b4834f','#9c6e40'][i%3];x.fillRect(0,i*32,w,30);x.fillStyle='#5a3a1e';x.fillRect(0,i*32+30,w,2)}specks(x,w,h,900,['#7c5229','#cfa06a'],.3,5,r)}));
 TX.gls=tx(cnv(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d9f0f8');g.addColorStop(.45,'#7fb3c8');g.addColorStop(1,'#335f74');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.34)';for(const[a,b]of[[30,46],[96,14],[170,60]]){x.beginPath();x.moveTo(a+60,0);x.lineTo(a+60+b,0);x.lineTo(a-60+b,h);x.lineTo(a-60,h);x.fill()}}));
 TX.azu=tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#f3f6f8';x.fillRect(0,0,w,h);const S=64;for(let j=0;j<4;j++)for(let i=0;i<4;i++){x.save();x.translate(i*S+32,j*S+32);x.rotate(((i*3+j*5)%4)*Math.PI/2);x.fillStyle='#1f63a6';x.beginPath();x.moveTo(-32,-32);x.arc(-32,-32,40,0,Math.PI/2);x.fill();x.fillStyle='#f3f6f8';x.beginPath();x.moveTo(-32,-32);x.arc(-32,-32,22,0,Math.PI/2);x.fill();x.fillStyle='#5fa0d2';x.beginPath();x.moveTo(32,32);x.arc(32,32,18,Math.PI,Math.PI*1.5);x.fill();x.restore();x.strokeStyle='rgba(120,130,140,.5)';x.lineWidth=1.5;x.strokeRect(i*S,j*S,S,S)}}));
 TX.wins=[0,1,2].map(k=>tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);const n=k===1?2:4;for(let j=0;j<4;j++)for(let i=0;i<n;i++){const cw=w/n,a=i*cw,b=j*64;if(k===2){x.fillStyle='#8fb4c6';x.fillRect(a+3,b+6,cw-6,50)}else{x.fillStyle='#d8d8d4';x.fillRect(a+cw*.16,b+10,cw*.68,44);x.fillStyle=['#6f8f9f','#7f9dab','#5f7f90'][(i*5+j*3)%3];x.fillRect(a+cw*.22,b+14,cw*.56,34)}x.fillStyle='rgba(0,0,0,.1)';x.fillRect(a,b+61,cw,3)}})));
}
function skyTex(stops,cloud,shade,seed){return tx(cnv(2048,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);for(const[a,c]of stops)g.addColorStop(a,c);x.fillStyle=g;x.fillRect(0,0,w,h);const r=rnd(seed);for(let i=0;i<34;i++){const px=r()*w,py=h*(.2+r()*.27),s=.35+(.5-py/h)*2+r()*.5;for(let pass=0;pass<2;pass++)for(let k=0;k<16;k++){const a=(k/15-.5)*2,q=(1-a*a)*46*s+9,cx=px+a*130*s,cy=py-(1-a*a)*18*s*((k*7%5)/4)+(pass?-6*s:6*s),gg=x.createRadialGradient(cx,cy,0,cx,cy,q);gg.addColorStop(0,(pass?cloud:shade)+'70');gg.addColorStop(1,(pass?cloud:shade)+'00');x.fillStyle=gg;for(const o of[0,w,-w])if(cx+o>-q&&cx+o<w+q){x.save();x.translate(o,0);x.fillRect(cx-q,cy-q,q*2,q*2);x.restore()}}}}))}
/* ---------- geometry helpers ---------- */
export function bx(w,h,d,x,y,z,col='#fff',k=1){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return fin(g,col,k)}
export function fin(g,col='#fff',k=1){if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),c=new Float32Array(p.count*3),q=new T.Color(col);for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));u[i*2]=(ax>.6?p.getZ(i):p.getX(i))*k;u[i*2+1]=(ay>.6?p.getZ(i):p.getY(i))*k;c[i*3]=q.r;c[i*3+1]=q.g;c[i*3+2]=q.b}g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(c,3));return g}
export function bar(ax,ay,az,bx_,by,bz,t,col){const a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx_,by,bz),l=a.distanceTo(b),g=new T.BoxGeometry(t,l,t);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate((ax+bx_)/2,(ay+by)/2,(az+bz)/2);return fin(g,col)}
export const cyl=(r,h,x,y,z,col,s=10)=>{const g=new T.CylinderGeometry(r,r,h,s);g.translate(x,y,z);return fin(g,col)};
export const mg=a=>mergeGeometries(a);
/* wall with one opening */
const holed=(z,d,x0,x1,y0,y1,a0,a1,b0,b1,col)=>[bx(a0-x0,y1-y0,d,(x0+a0)/2,(y0+y1)/2,z,col),bx(x1-a1,y1-y0,d,(a1+x1)/2,(y0+y1)/2,z,col),...(b0>y0?[bx(a1-a0,b0-y0,d,(a0+a1)/2,(y0+b0)/2,z,col)]:[]),bx(a1-a0,y1-b1,d,(a0+a1)/2,(b1+y1)/2,z,col)];
const frame=(a0,a1,b0,b1,z,col,mid=true)=>{const t=.028,w=a1-a0,h=b1-b0,mx=(a0+a1)/2,my=(b0+b1)/2;return[bx(w,t,.06,mx,b0+t/2,z,col),bx(w,t,.06,mx,b1-t/2,z,col),bx(t,h,.06,a0+t/2,my,z,col),bx(t,h,.06,a1-t/2,my,z,col),...(mid?[bx(t,h,.05,mx,my,z,col)]:[])]};
export const M={};
function materials(){const S=(o)=>new T.MeshStandardMaterial({vertexColors:true,roughness:.9,...o});
 M.con=S({map:TX.con,bumpMap:TX.con,bumpScale:.6});M.brk=S({map:TX.brk,bumpMap:TX.brkB,bumpScale:1.6,roughness:.95});M.pla=S({map:TX.pla,roughness:.85});M.met=S({roughness:.45,metalness:.5});M.pnt=S({roughness:.6});M.mat=S({roughness:.95});
 M.gls=S({map:TX.gls,roughness:.12,metalness:.3,envMapIntensity:1.1});M.azu=S({map:TX.azu,roughness:.3});M.brd=S({map:TX.brk,bumpMap:TX.brkB,bumpScale:1.6,color:'#b98a80'});M.lit=S({map:TX.gls,roughness:.14,metalness:.3,emissive:'#ffc873',emissiveIntensity:0,envMapIntensity:1.4});M.rail=new T.MeshStandardMaterial({color:'#bfe0e6',transparent:true,opacity:.38,roughness:.05,metalness:.3,vertexColors:true});M.deck=S({map:TX.deck});M.wd=S({map:TX.deck,roughness:.7});M.soil=S({map:TX.soil,bumpMap:TX.soil,bumpScale:2,roughness:1});M.dirt=S({map:TX.dirt,roughness:1});M.grass=S({map:TX.grass,roughness:1});M.fld=S({map:TX.grass,roughness:1});M.road=S({color:'#5b6066',map:TX.con});M.leaf=S({roughness:.9,flatShading:true});M.wins=TX.wins.map(t=>S({map:t,roughness:.75}))}
/* ---------- building modules: name -> [[material, geometry, tinted]] ---------- */
export const MOD={};
function modules(){
 const reb='#8a4b2c',W='#ffffff';
 MOD.fnd=[['con',mg([bx(1,.93,Dp,0,.465,0,'#cfcac0'),bx(1,.07,Dp+.06,0,.965,.0,W)])]];
 MOD.mesh=[['met',mg([...[-.35,-.12,.12,.35].map(x=>bx(.02,.02,Dp-.2,x,1.03,0,reb)),...[-1,-.6,-.2,.2,.6,1].map(z=>bx(1,.02,.02,0,1.05,z,reb))])]];
 /* cut stone, laid in three courses */
 {const a=[],h=1/3;for(let j=0;j<3;j++){const w=j%2?[[-.5,.0],[.0,.5]]:[[-.5,-.22],[-.22,.24],[.24,.5]];for(const[x0,x1]of w)a.push(bx(x1-x0-.018,h-.018,Dp-.02,(x0+x1)/2,j*h+h/2,0,['#fff','#ece7de','#f8f3ea'][(j+a.length)%3]));a.push(bx(.985,h,Dp-.09,0,j*h+h/2,0,'#8f8778'))}MOD.blk=[['pla',mg(a),1]]}
 /* steel frame with a deck */
 {const a=[];for(const z of[F-.14,-F+.14]){for(const x of[-.43,.43])a.push(bx(.12,.9,.05,x,.45,z-.06,W),bx(.12,.9,.05,x,.45,z+.06,W),bx(.04,.9,.1,x,.45,z,W));a.push(bx(1,.05,.14,0,.9,z,W),bx(1,.05,.14,0,.74,z,W),bx(1,.12,.04,0,.82,z,W),bar(-.4,.06,z,.4,.72,z,.05,W))}MOD.stl=[['pnt',mg(a),1],['con',mg([bx(1,.08,Dp,0,.96,0,'#d8d4ca')])]]}
 /* open iron lattice */
 {const a=[];for(const z of[F-.06,-F+.06]){for(const x of[-.45,.45])a.push(bx(.1,1,.1,x,.5,z,W));for(const y of[.05,.95])a.push(bx(1,.1,.1,0,y,z,W));a.push(bar(-.42,.08,z,.42,.92,z,.06,W),bar(.42,.08,z,-.42,.92,z,.06,W))}for(const x of[-.45,.45])for(const y of[.05,.95])a.push(bx(.08,.08,Dp-.1,x,y,0,W));MOD.lat=[['pnt',mg(a),1]]}
 /* reinforced concrete */
 {const a=[bx(1,.14,Dp,0,.93,0,W)];for(const z of[F-.17,-F+.17])for(const x of[-.42,.42])a.push(bx(.16,.87,.26,x,.43,z,'#efece6'));a.push(bx(.7,.86,.06,0,.43,F-.2,'#cfcac0'));MOD.str=[['con',mg(a),1]]}
 /* timber centring that holds whatever is built over an opening */
 {const a=[];for(const z of[F-.25,-F+.3]){for(const x of[-.4,.4])a.push(bx(.07,.94,.07,x,.47,z));a.push(bar(-.4,.05,z,.4,.9,z,.05),bx(1,.06,.09,0,.95,z))}a.push(bx(1,.03,Dp-.4,0,.985,0));MOD.cim=[['deck',mg(a)]]}
}
/* instanced drawing of modules */
export class Pool{constructor(parent,cap,shadow=true){this.p=parent;this.cap=cap;this.m={};this.sh=shadow;this.o=new T.Matrix4();this.c=new T.Color()}
 begin(){for(const k in this.m)for(const q of this.m[k])q.count=0}
 put(k,x,y,z,t1,t2,U=1,V=1){let L=this.m[k];if(!L){L=this.m[k]=MOD[k].map(([mt,g,t])=>{const q=new T.InstancedMesh(g,M[mt],this.cap);q.count=0;q.castShadow=mt!=='rail'&&this.sh;q.receiveShadow=true;q.frustumCulled=false;q.userData.t=t;if(t)q.setColorAt(0,this.c.set('#fff'));this.p.add(q);return q})}
  this.o.makeScale(U,V,1).setPosition(x,y,z);for(const q of L){if(q.count>=this.cap)continue;q.setMatrixAt(q.count,this.o);const t=q.userData.t;if(t)q.setColorAt(q.count,this.c.set(t===2?t2:t1));q.count++}}
 end(){for(const k in this.m)for(const q of this.m[k]){q.visible=q.count>0;q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}}}
/* ---------- the world ---------- */
export function makeWorld(canvas){
 const ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.95;ren.shadowMap.enabled=true;ren.localClippingEnabled=true;ren.setClearColor(0,0);ren.shadowMap.type=T.PCFSoftShadowMap;
 const sc=new T.Scene();sc.fog=new T.Fog('#c9dfe8',48,190);const cam=new T.PerspectiveCamera(24,1,1,900);
 textures();materials();modules();
 const dayT=skyTex([[0,'#2f7fc4'],[.3,'#6fb1dd'],[.47,'#cfe6ee'],[.5,'#e9efe6'],[1,'#a59a86']],'#ffffff','#d3e2ec',7),duskT=skyTex([[0,'#17254f'],[.25,'#3d4a86'],[.4,'#b0708f'],[.47,'#ff9d62'],[.5,'#ffc98a'],[1,'#40364a']],'#ffb38a','#6a5583',19);
 const dome=(t,r,o)=>{const m=new T.Mesh(new T.SphereGeometry(r,40,20),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false,transparent:o,opacity:o?0:1,toneMapped:false}));m.renderOrder=-10+(o?1:0);m.rotation.y=1.2;return m};
 const day=dome(dayT,420,false),dusk=dome(duskT,410,true);sc.add(day,dusk);
 const pm=new T.PMREMGenerator(ren),es=new T.Scene();es.add(dome(dayT,100,false));const sunb=new T.Mesh(new T.SphereGeometry(7,16,8),new T.MeshBasicMaterial({color:new T.Color(30,27,20)}));sunb.position.set(45,60,55);es.add(sunb);for(let i=0;i<14;i++){const b=new T.Mesh(new T.BoxGeometry(9,14+i*3%17,9),new T.MeshBasicMaterial({color:['#8c9aa0','#b3a794','#74858d'][i%3]}));b.position.set(Math.sin(i*.45-3)*70,-6,Math.cos(i*.45-3)*70*-1);es.add(b)}sc.environment=pm.fromScene(es,.01).texture;sc.environmentIntensity=.55;
 const hemi=new T.HemisphereLight('#cfe6ff','#a98663',.75);sc.add(hemi);const sun=new T.DirectionalLight('#ffeccb',3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;const sc_=sun.shadow.camera;sc_.left=-13;sc_.right=13;sc_.top=15;sc_.bottom=-15;sc_.near=1;sc_.far=80;sc.add(sun,sun.target);
 const add=(g,m,cs=true)=>{const q=new T.Mesh(g,m);q.castShadow=cs;q.receiveShadow=true;sc.add(q);return q};
 /* ground, cut open like an architect's section */
 let gnd=null;function ground(Fd,done,th='city'){const f_={sand:[TX.sand,'#ffffff'],grass:[TX.grass,'#ffffff'],pave:[TX.con,'#c9c8c6'],cob:[TX.cob,'#e6ddd0'],rock:[TX.sand,'#d8d0c0']}[th];M.fld.map=f_[0];M.fld.color.set(f_[1]);if(gnd){sc.remove(gnd);gnd.traverse(o=>o.geometry?.dispose())}gnd=new T.Group();const S=(w,h,d,x,y,z,m,k)=>{const q=new T.Mesh(bx(w,h,d,x,y,z,'#fff',k),m);q.receiveShadow=true;gnd.add(q)};
  const dd=done?170:16;S(170,24,dd,-91,-12.01,F-dd/2,M.soil,.16);S(170,24,dd,91,-12.01,F-dd/2,M.soil,.16);S(12,24,dd,0,-12-Fd,F-dd/2,M.soil,.16);S(12,Fd,done?60:12,0,-Fd/2-.01,done?-F-30:-F-6,M.soil,.16);
  const g2=done?M.fld:M.dirt;S(20,.05,16,-16,.0,F-8,g2,.2);S(20,.05,16,16,.0,F-8,g2,.2);S(12,.05,13.4,0,0,F-Dp-6.7,g2,.2);if(done){S(330,.04,160,0,-.0,F-95.5,M.fld,.12);for(const q of[-1,1])S(150,.04,16.2,q*101,0,F-8,M.fld,.12)}
  if(done){S(12.1,.2,Dp+.1,0,-.1,0,M.fld,.12);S(330,.4,300,0,-.2,F+150,M.fld,.12)}
  const pil=[];for(let i=0;i<12;i++){const g=new T.CylinderGeometry(.17,.17,7,12);g.translate(i-5.5,-Fd-3.5,F-.05);pil.push(fin(g,'#d6d1c6'))}const pm=new T.Mesh(mg(pil),M.con);pm.receiveShadow=true;gnd.add(pm);
  if(!done){const sh=[];for(const s of[-1,1])for(let i=0;i<4;i++)sh.push(bx(.1,Fd+.35,.5,s*6.06,-Fd/2+.17,F-.35-i*.6,i%2?'#77838b':'#8a969e'));gnd.add(new T.Mesh(mg(sh),M.met))}
  sc.add(gnd)}
 const tm=new T.Matrix4(),up=new T.Vector3(0,1,0);
 /* far ground, only for the painted background */
 const plain=new T.Mesh(bx(330,.04,190,0,-.03,F-93,'#fff',.12),M.fld);plain.receiveShadow=true;plain.visible=false;sc.add(plain);
 /* site fence, truck, skip */
 const site=new T.Group();sc.add(site);const sm=(a,m)=>{const q=new T.Mesh(mg(a),m);q.castShadow=q.receiveShadow=true;site.add(q);return q};
 {const a=[];for(let i=0;i<30;i++)a.push(bx(.92,.78,.05,-14+i*.96,.42,-5.6,i%4===1?'#c9d6de':'#eef2f4'),bx(.06,.9,.08,-14.48+i*.96,.45,-5.64,'#aab7bf'));sm(a,M.pnt)}
 {const a=[];for(let i=0;i<4;i++)for(let j=0;j<3;j++)a.push(bx(.4,.13,.6,6.1+i*.42,.09+j*.14,-2.6,['#c8683f','#b95831'][(i+j)%2]));for(let i=0;i<7;i++)a.push(bx(2,.04,.04,-8.8,.06+(i>>2)*.05,-2-(i%4)*.09,'#8a4b2c'));sm(a,M.pnt)}
 const truck=new T.Group();{const q=(a,m)=>{const z=new T.Mesh(mg(a),m);z.castShadow=z.receiveShadow=true;truck.add(z);return z};q([bx(.62,.66,.86,-1.15,.55,0,'#d8432d'),bx(2.6,.12,.7,-.1,.28,0,'#3b434a'),bx(.2,.5,.6,1.05,.55,0,'#d8d8d4')],M.pnt);q([bx(.05,.28,.7,-1.46,.68,0)],M.gls);const wh=[];for(const x of[-1.1,.35,.85])for(const z of[-.36,.36]){const g=new T.CylinderGeometry(.21,.21,.14,16);g.rotateX(Math.PI/2);g.translate(x,.21,z);wh.push(fin(g,'#22262a'))}q(wh,M.mat);const dr=[];const g=new T.LatheGeometry([[0,-.95],[.3,-.95],[.52,-.35],[.5,.2],[.22,.85],[0,.85]].map(p=>new T.Vector2(...p)),20);dr.push(fin(g,'#efe9dc'));for(let i=0;i<14;i++){const t=i/13,a=t*7,y=-.85+t*1.5,rad=y<-.35?.3+(y+.95)*.37:y<.2?.53:.53-(y-.2)*.45;dr.push(bx(.16,.13,.05,Math.sin(a)*rad,y,Math.cos(a)*rad,'#f0a81c'))}const d=q(dr.map(g=>g.index?g.toNonIndexed():g),M.pnt);d.rotation.z=-1.32;d.position.set(.12,.92,0);truck.drum=d}truck.position.set(10,0,-.2);site.add(truck);
 /* tower crane */
 const Y='#f2b01e',crane=new T.Group();sc.add(crane);const seg=[];{const s=.24;for(const x of[-s,s])for(const z of[-s,s])seg.push(bx(.06,1,.06,x,.5,z,Y));for(const z of[-s,s])seg.push(bar(-s,0,z,s,.5,z,.035,Y),bar(s,.5,z,-s,1,z,.035,Y));for(const x of[-s,s])seg.push(bar(x,0,-s,x,.5,s,.035,Y),bar(x,.5,s,x,1,-s,.035,Y))}
 const mast=new T.InstancedMesh(mg(seg),M.pnt,90);mast.castShadow=true;mast.frustumCulled=false;for(let i=0;i<90;i++)mast.setMatrixAt(i,tm.makeTranslation(-6.95,i,-.5));crane.add(mast);
 const jib=new T.Group();{const a=[],x0=-3.2,x1=15.4;for(const z of[-.2,.2])a.push(bx(x1-x0,.05,.05,(x0+x1)/2,0,z,Y));a.push(bx(x1-.2,.05,.05,x1/2+.1,.42,0,Y));for(let x=.2;x<x1-.3;x+=.6)for(const z of[-.2,.2])a.push(bar(x,0,z,x+.3,.42,0,.028,Y),bar(x+.3,.42,0,x+.6,0,z,.028,Y));a.push(bar(0,0,0,0,1.5,0,.09,Y),bar(0,1.5,0,6.5,.42,0,.03,'#444'),bar(0,1.5,0,-2.8,0,0,.03,'#444'),bx(.9,.7,.5,-2.7,-.25,0,'#a8a49a'));const q=new T.Mesh(mg(a),M.pnt);q.castShadow=true;jib.add(q);}jib.position.set(-6.95,12,-.5);crane.add(jib);
 const box=new T.Group();{const q=(a,m)=>{const z=new T.Mesh(mg(a),m);z.castShadow=true;box.add(z)};q([bx(1.5,.1,1.3,0,.05,0,'#d8432d'),bx(1.62,.12,1.42,0,1.62,0,'#d8432d'),bx(1.5,.42,.07,0,.3,.62,'#ffc42e'),bx(1.5,.05,.08,0,.53,.62,'#14263a'),bx(1.5,1.5,.07,0,.8,-.62,'#dfe8ec'),...[-.71,.71].flatMap(x=>[bx(.07,1.5,.07,x,.85,.62,'#14263a'),bx(.07,1.5,.07,x,.85,-.62,'#14263a')]),bx(.5,.08,.4,0,.5,-.25,'#3a4650'),bx(.5,.6,.08,0,.8,-.42,'#3a4650'),bx(.3,.16,.05,-.3,.3,.66,'#14263a')],M.pnt)}crane.add(box);
 const trol=new T.Mesh(mg([bx(.6,.1,.5,0,-.08,0,'#d8432d'),bx(.12,.1,.12,0,-.18,0,'#333')]),M.pnt);crane.add(trol);const mkc=()=>{const c=new T.Mesh(new T.BoxGeometry(.05,1,.05),new T.MeshStandardMaterial({color:'#23282d',roughness:.6}));c.castShadow=true;crane.add(c);return c},cab=mkc(),sl=[mkc(),mkc(),mkc(),mkc()];const hook=new T.Mesh(mg([bx(.2,.2,.16,0,.12,0,'#d8432d'),bx(.1,.12,.1,0,0,0,'#333')]),M.pnt);crane.add(hook);
 const q1=new T.Vector3(),q2=new T.Vector3(),lineTo=(m,ax,ay,az,bx,by,bz)=>{q1.set(ax,ay,az);q2.set(bx,by,bz);const l=q1.distanceTo(q2);m.scale.y=l;m.position.copy(q1).add(q2).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,q2.sub(q1).normalize())};
 /* scaffold */
 const sg=[];{const c='#9aa6ae';for(const x of[-.32,.32])for(const z of[-.45,.45])sg.push(bx(.045,1,.045,x,.5,z,c));for(const z of[-.45,.45])sg.push(bar(-.32,0,z,.32,1,z,.03,c),bx(.7,.03,.03,0,.45,z,c));sg.push(bx(.03,.03,.9,-.32,.45,0,c),bx(.03,.03,.9,.32,.45,0,c),bx(.74,.05,1.0,0,.02,0,'#c08a4e'))}
 const sca=new T.InstancedMesh(mg(sg),M.pnt,120);sca.castShadow=sca.receiveShadow=true;sca.frustumCulled=false;site.add(sca);
 function scaffold(h){let n=0;for(let l=0;l<h;l++)sca.setMatrixAt(n++,tm.makeTranslation(6.62,l,.75));sca.count=n;sca.visible=n>0;sca.instanceMatrix.needsUpdate=true}
 /* workers */
 /* jointed workers: legs, body, two arms, a tool; helmets tell the trades apart */
 const sph=(r,x,y,z,c,o=6.3,q=3.2)=>{const g=new T.SphereGeometry(r,16,12,0,6.3,0,o>6?3.2:o);g.translate(x,y,z);return fin(g,c)},
 leg=mg([bx(.1,.27,.12,0,-.135,0,'#27405e'),bx(.11,.07,.18,0,-.275,.025,'#4a3020')]),
 body=(v,hat)=>mg([bx(.27,.29,.17,0,.145,0,v),bx(.275,.035,.175,0,.07,0,'#fdfbc4'),bx(.275,.035,.175,0,.17,0,'#fdfbc4'),bx(.035,.29,.176,-.08,.145,0,'#fdfbc4'),bx(.035,.29,.176,.08,.145,0,'#fdfbc4'),bx(.28,.05,.18,0,.0,0,'#5a3a22'),sph(.095,0,.385,0,'#b87a55'),bx(.03,.03,.03,0,.375,.1,'#a56a47'),bx(.02,.02,.01,-.035,.4,.09,'#222'),bx(.02,.02,.01,.035,.4,.09,'#222'),sph(.12,0,.405,0,hat,1.6),bx(.19,.02,.27,0,.412,.035,hat),bx(.03,.025,.2,0,.52,-.01,hat)]),
 arm=v=>mg([bx(.08,.2,.09,0,-.08,0,v),bx(.065,.1,.07,0,-.21,0,'#b87a55'),bx(.08,.07,.085,0,-.275,0,'#f2e2b8')]),
 TOOL={ham:()=>mg([bx(.035,.035,.3,0,-.29,.12,'#a9713d'),bx(.07,.15,.08,0,-.29,.27,'#59636b')]),weld:()=>mg([bx(.04,.04,.26,0,-.29,.12,'#333c44'),bx(.02,.02,.12,0,-.29,.29,'#e8b23a')]),sho:()=>mg([bx(.03,.03,.62,0,-.28,.16,'#a9713d'),bx(.17,.03,.2,0,-.28,.54,'#7d8890')]),flag:()=>mg([bx(.025,.025,.34,0,-.29,.15,'#eee'),bx(.2,.012,.17,.09,-.29,.24,'#e2281a')])};
 const mkW=(v,hat,tool)=>{const g=new T.Group(),q=(k,x,y)=>{const m=new T.Mesh(k,M.mat);m.position.set(x,y,0);m.castShadow=true;g.add(m);return m},A=arm(v);g.b=q(body(v,hat),0,.31);g.k=q(leg,-.075,.31);g.j=q(leg,.075,.31);g.l=q(A,-.18,.57);g.r=q(A,.18,.57);if(tool){const t=new T.Mesh(TOOL[tool](),M.mat);t.castShadow=true;g.r.add(t)}sc.add(g);return g};
 const O='#ff6a1a',Yl='#d8e81f',men=[mkW(Yl,'#ffffff'),mkW(O,'#ffd21f','sho'),mkW(O,'#ffd21f','ham'),mkW(Yl,'#2f8fe0','weld'),mkW(O,'#e2281a','sho')],fixer=mkW(O,'#ffd21f','ham');
 /* the hanging platform of the two finishers */
 const lift=new T.Mesh(mg([bx(3,.08,.8,0,-.04,0,'#d99a4e'),bx(3,.1,.05,0,-.05,.4,'#e2452b'),bx(3,.045,.045,0,.62,.38,'#ffc42e'),bx(3,.035,.035,0,.33,.38,'#ffc42e'),...[-1.48,-.5,.5,1.48].map(x=>bx(.045,.66,.045,x,.3,.38,'#ffc42e')),...[-1.48,1.48].flatMap(x=>[bx(.05,.05,.8,x,.62,0,'#ffc42e'),bx(.13,.2,.13,x,.72,0,'#3a4650')])]),M.pnt);lift.castShadow=true;sc.add(lift);
 const cradle=new T.Mesh(mg([bx(.9,.05,.4,0,-.03,0,'#c08a4e'),bx(.9,.03,.03,0,.32,.2,'#9aa6ae'),bx(.03,.36,.03,-.44,.15,.2,'#9aa6ae'),bx(.03,.36,.03,.44,.15,.2,'#9aa6ae'),bx(.02,.9,.02,-.44,.45,0,'#333'),bx(.02,.9,.02,.44,.45,0,'#333')]),M.pnt);fixer.add(cradle);
 /* work marks */
 const cellT=tx(cnv(64,64,(x,w,h)=>{x.fillStyle='rgba(255,255,255,.55)';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=5;x.setLineDash([10,6]);x.strokeRect(3,3,58,58)}));
 const flat=(col,o,z,dt=true)=>{const m=new T.InstancedMesh(new T.PlaneGeometry(.96,.96),new T.MeshBasicMaterial({color:col,map:cellT,transparent:true,opacity:o,depthTest:dt,depthWrite:false,toneMapped:false,fog:false}),900);m.count=0;m.frustumCulled=false;m.renderOrder=z;sc.add(m);return m};
 const todo=flat('#1273d8',.7,4),far=flat('#2f7fc4',.2,3),gOk=flat('#ffffff',.72,6,false),gBad=flat('#ff2a12',.42,6,false),bad=flat('#ff2a12',.55,5,false);
 const edge=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.95,depthTest:false,depthWrite:false,toneMapped:false,fog:false}),60);edge.count=0;edge.frustumCulled=false;edge.renderOrder=7;edge.setColorAt(0,new T.Color('#fff'));sc.add(edge);
 const cells=(m,a,z,U,V)=>{a=a.slice(0,900);a.forEach(([x,y],i)=>m.setMatrixAt(i,tm.makeScale(U,V,1).setPosition((x+.5)*U-6,(y+.5)*V,z)));m.count=a.length;m.instanceMatrix.needsUpdate=true};
 const lane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.34,depthWrite:false,fog:false,toneMapped:false}));lane.renderOrder=1;sc.add(lane);
 const E1=new T.Color('#ffffff'),E2=new T.Color('#ff3a20');function edges(a,z){let n=0;for(const[x,y,w,h,b]of a){if(n>=60)break;edge.setMatrixAt(n,tm.makeScale(w,h,1).setPosition(x,y,z));edge.setColorAt(n,b?E2:E1);n++}edge.count=n;edge.instanceMatrix.needsUpdate=true;edge.instanceColor.needsUpdate=true}
 /* bits: dust and rubble */
 const bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:1}),160);bits.count=0;bits.frustumCulled=false;bits.castShadow=true;bits.setColorAt(0,E1);sc.add(bits);const bc=new T.Color(),bq=new T.Quaternion(),be=new T.Euler();
 function drawBits(P){let n=0;for(const p of P){if(n>=160)break;const s=p.s*Math.min(1,p.t*3);bits.setMatrixAt(n,tm.compose(q1.set(p.x,p.y,p.z),bq.setFromEuler(be.set(p.t*p.w,p.t*p.w*.7,0)),q2.set(s,s,s)));bits.setColorAt(n,bc.set(p.c));n++}bits.count=n;bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
 /* light mood: 0 morning, .5 afternoon, 1 dusk */
 const cA=new T.Color('#ffeccb'),cB=new T.Color('#ff9a5a'),fA=new T.Color('#c9dfe8'),fB=new T.Color('#b9929c');
 function mood(k,ty){const e=Math.max(0,Math.min(1,(k-.35)/.65));dusk.material.opacity=e;sun.color.copy(cA).lerp(cB,e);sun.intensity=3.1-1.75*e;hemi.intensity=.75-.3*e;sc.environmentIntensity=.6-.2*e;sc.fog.color.copy(fA).lerp(fB,e);M.lit.emissiveIntensity=Math.max(0,(e-.35)*1.6);const a=.75+k*.35;sun.target.position.set(0,ty,0);sun.position.set(Math.sin(a)*24,ty+22-12*k,Math.cos(a)*24)}
 return{day,dusk,plain,box,gnd:()=>gnd,fA,cA,lane,ren,sc,cam,ground,site,truck,crane,mast,jib,trol,cab,sl,hook,lineTo,scaffold,men,fixer,lift,todo,far,gOk,gBad,bad,cells,edges,drawBits,mood,sun};
}
