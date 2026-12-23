import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export {T};
export const Dp=2.6,F=1.3;
const rnd=(s=>()=>(s=s*16807%2147483647)/2147483647);
/* ---------- textures, all painted here ---------- */
function cnv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tx(c,srgb=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
function specks(x,w,h,n,cols,a,s,r){for(let i=0;i<n;i++){x.globalAlpha=a*(.3+r()*.7);x.fillStyle=cols[r()*cols.length|0];const q=s*(.3+r());for(const ox of[0,w,-w])for(const oy of[0,h,-h]){}x.fillRect(r()*w,r()*h,q,q)}x.globalAlpha=1}
function blots(x,w,h,n,cols,a,s,r){for(let i=0;i<n;i++){const px=r()*w,py=r()*h,q=s*(.4+r()),c=cols[r()*cols.length|0];for(const ox of[0,w,-w])for(const oy of[0,h,-h]){if(px+ox<-q||px+ox>w+q||py+oy<-q||py+oy>h+q)continue;const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,q);g.addColorStop(0,c);g.addColorStop(1,c+'00');x.globalAlpha=a;x.fillStyle=g;x.fillRect(px+ox-q,py+oy-q,q*2,q*2)}}x.globalAlpha=1}
const TX={};
function textures(){
 const r=rnd(42);
 TX.con=tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#c9c5bb';x.fillRect(0,0,w,h);blots(x,w,h,34,['#a9a59b','#dedad0','#b7b0a2'],.35,60,r);specks(x,w,h,1500,['#8f8b82','#e6e2d8'],.3,2.4,r);x.strokeStyle='rgba(90,86,78,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(0,128);x.lineTo(256,128);x.stroke();x.fillStyle='rgba(70,66,60,.5)';for(const p of[64,192])for(const q of[40,216]){x.beginPath();x.arc(p,q,3,0,7);x.fill()}}));
 const brick=(base,mort,vary)=>cnv(512,512,(x,w,h)=>{x.fillStyle=mort;x.fillRect(0,0,w,h);const R=8,N=4,bh=h/R,bw=w/N;for(let j=0;j<R;j++)for(let i=-1;i<N;i++){const a=(i+(j%2?.5:0))*bw+3,b=j*bh+3;x.fillStyle=vary?['#c8683f','#bd5c35','#d17548','#c2633b','#b95831'][(((i+N)%N)*3+j*2)%5]:base;x.fillRect(a,b,bw-6,bh-6);if(i<0&&j%2)x.fillRect(a+w,b,bw-6,bh-6);x.fillStyle=vary?'rgba(90,35,15,.22)':'#aaa';for(let k=1;k<5;k++){x.fillRect(a,b+k*(bh-6)/5,bw-6,2.5);if(i<0&&j%2)x.fillRect(a+w,b+k*(bh-6)/5,bw-6,2.5)}}if(vary)specks(x,w,h,1600,['#7d3517','#eaa27c','#cbb9a4'],.25,3,r)});
 TX.brk=tx(brick('#fff','#b9ada0',true));TX.brkB=tx(brick('#fff','#444',false),false);
 TX.pla=tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#f6f4ef';x.fillRect(0,0,w,h);blots(x,w,h,20,['#e6e2d8','#ffffff'],.3,70,r);specks(x,w,h,2200,['#d8d4ca','#ffffff'],.35,1.8,r)}));
 TX.soil=tx(cnv(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);x.fillStyle='#8d5a3b';x.fillRect(0,0,w,h);blots(x,w,h,60,['#6d4128','#a56e49','#7c4c30','#b07a52'],.45,90,r);for(let i=0;i<7;i++){x.fillStyle=i%2?'rgba(60,32,18,.16)':'rgba(214,160,112,.14)';x.beginPath();const y=i*73;x.moveTo(0,y);for(let a=0;a<=w;a+=32)x.lineTo(a,y+Math.sin(a/w*12.566+i)*7);for(let a=w;a>=0;a-=32)x.lineTo(a,y+26+Math.sin(a/w*12.566+i*2)*6);x.fill()}specks(x,w,h,2600,['#4b2a18','#c99a72','#5e3821'],.4,3.4,r);for(let i=0;i<60;i++){x.fillStyle=['#a89584','#8b7666','#bfae9c'][i%3];x.beginPath();x.ellipse(r()*w,r()*h,3+r()*8,2+r()*5,r()*3,0,7);x.fill()}}));
 TX.dirt=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#b58f69';x.fillRect(0,0,w,h);blots(x,w,h,60,['#98734f','#c9a680','#a57e59'],.5,80,r);specks(x,w,h,3000,['#7d5c3e','#dcc09c'],.35,3,r)}));
 TX.grass=tx(cnv(512,512,(x,w,h)=>{x.fillStyle='#6d9148';x.fillRect(0,0,w,h);blots(x,w,h,60,['#557a38','#86a758','#97ad5f'],.45,80,r);for(let i=0;i<5000;i++){x.strokeStyle=['#4b6e30','#8bae58','#6a9044'][i%3];x.globalAlpha=.5;const a=r()*w,b=r()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+r()*4-2,b-5);x.stroke()}x.globalAlpha=1}));
 TX.deck=tx(cnv(256,256,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=['#a87848','#b4834f','#9c6e40'][i%3];x.fillRect(0,i*32,w,30);x.fillStyle='#5a3a1e';x.fillRect(0,i*32+30,w,2)}specks(x,w,h,900,['#7c5229','#cfa06a'],.3,5,r)}));
 TX.wins=[0,1,2].map(k=>tx(cnv(256,256,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);const n=k===1?2:4;for(let j=0;j<4;j++)for(let i=0;i<n;i++){const cw=w/n,a=i*cw,b=j*64;if(k===2){x.fillStyle='#8fb4c6';x.fillRect(a+3,b+6,cw-6,50)}else{x.fillStyle='#d8d8d4';x.fillRect(a+cw*.16,b+10,cw*.68,44);x.fillStyle=['#6f8f9f','#7f9dab','#5f7f90'][(i*5+j*3)%3];x.fillRect(a+cw*.22,b+14,cw*.56,34)}x.fillStyle='rgba(0,0,0,.1)';x.fillRect(a,b+61,cw,3)}})));
}
function skyTex(stops,cloud,shade,seed){return tx(cnv(2048,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);for(const[a,c]of stops)g.addColorStop(a,c);x.fillStyle=g;x.fillRect(0,0,w,h);const r=rnd(seed);for(let i=0;i<34;i++){const px=r()*w,py=h*(.2+r()*.27),s=.35+(.5-py/h)*2+r()*.5;for(let pass=0;pass<2;pass++)for(let k=0;k<16;k++){const a=(k/15-.5)*2,q=(1-a*a)*46*s+9,cx=px+a*130*s,cy=py-(1-a*a)*18*s*((k*7%5)/4)+(pass?-6*s:6*s),gg=x.createRadialGradient(cx,cy,0,cx,cy,q);gg.addColorStop(0,(pass?cloud:shade)+'70');gg.addColorStop(1,(pass?cloud:shade)+'00');x.fillStyle=gg;for(const o of[0,w,-w])if(cx+o>-q&&cx+o<w+q){x.save();x.translate(o,0);x.fillRect(cx-q,cy-q,q*2,q*2);x.restore()}}}}))}
/* ---------- geometry helpers ---------- */
function bx(w,h,d,x,y,z,col='#fff',k=1){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return fin(g,col,k)}
function fin(g,col='#fff',k=1){if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),c=new Float32Array(p.count*3),q=new T.Color(col);for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));u[i*2]=(ax>.6?p.getZ(i):p.getX(i))*k;u[i*2+1]=(ay>.6?p.getZ(i):p.getY(i))*k;c[i*3]=q.r;c[i*3+1]=q.g;c[i*3+2]=q.b}g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(c,3));return g}
function bar(ax,ay,az,bx_,by,bz,t,col){const a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx_,by,bz),l=a.distanceTo(b),g=new T.BoxGeometry(t,l,t);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate((ax+bx_)/2,(ay+by)/2,(az+bz)/2);return fin(g,col)}
const cyl=(r,h,x,y,z,col,s=10)=>{const g=new T.CylinderGeometry(r,r,h,s);g.translate(x,y,z);return fin(g,col)};
const mg=a=>mergeGeometries(a);
/* wall with one opening */
const holed=(z,d,x0,x1,y0,y1,a0,a1,b0,b1,col)=>[bx(a0-x0,y1-y0,d,(x0+a0)/2,(y0+y1)/2,z,col),bx(x1-a1,y1-y0,d,(a1+x1)/2,(y0+y1)/2,z,col),...(b0>y0?[bx(a1-a0,b0-y0,d,(a0+a1)/2,(y0+b0)/2,z,col)]:[]),bx(a1-a0,y1-b1,d,(a0+a1)/2,(b1+y1)/2,z,col)];
const frame=(a0,a1,b0,b1,z,col,mid=true)=>{const t=.028,w=a1-a0,h=b1-b0,mx=(a0+a1)/2,my=(b0+b1)/2;return[bx(w,t,.06,mx,b0+t/2,z,col),bx(w,t,.06,mx,b1-t/2,z,col),bx(t,h,.06,a0+t/2,my,z,col),bx(t,h,.06,a1-t/2,my,z,col),...(mid?[bx(t,h,.05,mx,my,z,col)]:[])]};
export const M={};
function materials(){const S=(o)=>new T.MeshStandardMaterial({vertexColors:true,roughness:.9,...o});
 M.con=S({map:TX.con,bumpMap:TX.con,bumpScale:.6});M.brk=S({map:TX.brk,bumpMap:TX.brkB,bumpScale:1.6,roughness:.95});M.pla=S({map:TX.pla,roughness:.85});M.met=S({roughness:.45,metalness:.5});M.pnt=S({roughness:.6});M.mat=S({roughness:.95});
 M.gls=S({color:'#7fa9b8',roughness:.06,metalness:.92,envMapIntensity:1.5});M.lit=S({color:'#86aebb',roughness:.08,metalness:.85,emissive:'#ffc873',emissiveIntensity:0,envMapIntensity:1.4});M.rail=new T.MeshStandardMaterial({color:'#bfe0e6',transparent:true,opacity:.38,roughness:.05,metalness:.3,vertexColors:true});M.deck=S({map:TX.deck});M.soil=S({map:TX.soil,bumpMap:TX.soil,bumpScale:2,roughness:1});M.dirt=S({map:TX.dirt,roughness:1});M.grass=S({map:TX.grass,roughness:1});M.road=S({color:'#5b6066',map:TX.con});M.leaf=S({roughness:.9,flatShading:true});M.wins=TX.wins.map(t=>S({map:t,roughness:.75}))}
/* ---------- building modules: name -> [[material, geometry, tinted]] ---------- */
export const MOD={};
function modules(){
 const c1='#ffffff',reb='#8a4b2c';
 MOD.fnd=[['con',mg([bx(1,.93,Dp,0,.465,0,'#cfcac0'),bx(1,.07,Dp+.06,0,.965,.0,'#ffffff')])]];
 const reb4=(y,h)=>{const a=[];for(const z of[F-.22,F-.1,-F+.16])for(const x of[-.46,-.4,.4,.46])a.push(bx(.018,h,.018,x,y+h/2,z,reb));return mg(a)};
 MOD.reb=[['met',reb4(1,.26)]];
 MOD.mesh=[['met',mg([...[-.35,-.12,.12,.35].map(x=>bx(.02,.02,Dp-.2,x,1.03,0,reb)),...[-1,-.6,-.2,.2,.6,1].map(z=>bx(1,.02,.02,0,1.05,z,reb)),...[-.35,-.12,.12,.35].map(x=>bx(.02,.2,.02,x,1.1,F-.12,reb))])]];
 const col=[];for(const z of[F-.17,-F+.17])for(const s of[-1,1])col.push(bx(.1,.84,.22,s*.45,.42,z,'#e4e0d6'));
 MOD.str=[['con',mg([...col,bx(1,.13,Dp,0,.935,0,c1),bx(1,.1,.18,0,.82,F-.16,'#dcd8ce'),bx(1,.1,.18,0,.82,-F+.16,'#c4c0b6')])]];
 const prop=[];for(const x of[-.22,.02,.25])for(const z of[F-.3,-.1]){prop.push(cyl(.02,.76,x,.42,z,'#e8a51c',6),bx(.1,.02,.1,x,.02,z,'#c98a10'),bx(.1,.02,.1,x,.79,z,'#c98a10'))}
 MOD.prop=[['met',mg(prop)],['deck',mg([bx(1,.05,.1,0,.835,F-.02,'#e0b27a'),bx(.98,.03,Dp-.3,0,.86,0,'#e0b27a')])]];
 const wz=F-.15;
 MOD.brk0=[['brk',mg([bx(.8,.77,.13,0,.385,wz)])]];
 MOD.brk1=[['brk',mg(holed(wz,.13,-.4,.4,0,.77,-.23,.23,.25,.66,c1))],['con',mg([bx(.56,.05,.15,0,.685,wz,c1),bx(.52,.035,.17,0,.24,wz,c1)])]];
 MOD.brk2=[['brk',mg(holed(wz,.13,-.4,.4,0,.77,-.25,.25,0,.68,c1))],['con',mg([bx(.6,.05,.15,0,.7,wz,c1)])]];
 MOD.brf=[['con',mg([bx(.1,1,.15,-.45,.5,wz,'#e4e0d6'),bx(.1,1,.15,.45,.5,wz,'#e4e0d6'),bx(1,.23,.15,0,.885,wz,'#fff')])]];
 for(const s of[-1,1])MOD['brs'+s]=[['brk',mg([bx(.09,.84,Dp-.56,s*.445,.42,0)])]];
 MOD.inn=[['mat',mg([bx(1,.86,.04,0,.43,-.2,'#3b3d40')])]];
 MOD.bbk=[['brk',mg([bx(.9,.84,.08,0,.42,-F+.1)])]];
 const pz=F-.0,trim=[bx(1.0,.05,.14,0,.965,pz+.0,'#ffffff')];
 for(const L of['gls','lit']){const n=L==='lit'?'L':'';
  MOD['fw'+n]=[['pla',mg(holed(pz-.02,.09,-.5,.5,0,.94,-.24,.24,.24,.7,c1)),1],['pla',mg([...trim,bx(.56,.03,.14,0,.235,pz,'#fff')])],['met',mg(frame(-.24,.24,.24,.7,pz-.02,'#f2f2ee'))],[L,mg([bx(.46,.44,.02,0,.47,pz-.04)])]];
  MOD['fb'+n]=[['pla',mg(holed(pz-.02,.09,-.5,.5,0,.94,-.3,.3,.03,.74,c1)),1],['pla',mg([...trim,bx(.94,.07,.46,0,.02,pz+.22,'#fff')])],['met',mg([...frame(-.3,.3,.03,.74,pz-.02,'#e9e9e4'),bx(.94,.03,.03,0,.36,pz+.43,'#d5d9da'),...[-.46,0,.46].map(x=>bx(.022,.32,.022,x,.2,pz+.43,'#d5d9da')),bx(.022,.03,.42,-.46,.36,pz+.22,'#d5d9da'),bx(.022,.03,.42,.46,.36,pz+.22,'#d5d9da')])],['rail',mg([bx(.9,.26,.012,0,.2,pz+.43),bx(.012,.26,.4,.46,.2,pz+.22),bx(.012,.26,.4,-.46,.2,pz+.22)])],[L,mg([bx(.58,.7,.02,0,.38,pz-.04)])]];
  MOD['fg'+n]=[['met',mg([bx(1,.05,.1,0,.975,pz,'#dfe5e8'),bx(1,.03,.08,0,.3,pz,'#dfe5e8'),...[-.49,0,.49].map(x=>bx(.03,1,.08,x,.5,pz,'#dfe5e8'))])],[L,mg([bx(1,1,.05,0,.5,pz-.03)])]];
 }
 MOD.fp=[['pla',mg([bx(1,.94,.09,0,.47,pz-.02)]),1],['pla',mg(trim)],['pla',mg([bx(.44,.94,.07,0,.47,pz+.04)]),2]];
 MOD.fd=[['pla',mg([bx(1,.2,.09,0,.84,pz-.02,'#fff'),bx(1,.05,.14,0,.965,pz,'#fff')]),1],['met',mg([...frame(-.48,.48,0,.74,pz,'#5a5148'),bx(1.02,.05,.7,0,.78,pz+.33,'#6b5a48')])],['lit',mg([bx(.96,.74,.03,0,.37,pz-.02)])]];
 for(const s of[-1,1]){MOD['fs'+s]=[['pla',mg([bx(.05,.94,Dp+.03,s*.52,.47,-.0)]),1],['pla',mg([bx(.09,.05,Dp+.06,s*.53,.965,0,'#fff')])],['met',mg([-.55,.45].map(z=>bx(.03,.44,.46,s*.545,.47,z,'#eeeeea')))],['gls',mg([-.55,.45].map(z=>bx(.03,.38,.4,s*.552,.47,z)))]];
  MOD['fq'+s]=[['met',mg([bx(.06,.05,Dp+.04,s*.53,.975,0,'#dfe5e8'),bx(.06,.03,Dp+.04,s*.53,.3,0,'#dfe5e8'),...[-1.25,-.4,.4,1.25].map(z=>bx(.06,1,.03,s*.53,.5,z,'#dfe5e8'))])],['gls',mg([bx(.04,1,Dp,s*.515,.5,0)])]]}
 /* roof */
 const plant=(x,z,s,c)=>{const g=new T.IcosahedronGeometry(s,1);g.translate(x,.3+s*.5,z);return fin(g,c)};
 MOD.rf=[['deck',mg([bx(1,.08,Dp-.2,0,.05,0,'#ffffff')])],['pla',mg([bx(1,.3,.1,0,.15,F-.05,'#fff'),bx(1,.04,.16,0,.32,F-.05,'#ececec'),bx(1,.3,.1,0,.15,-F+.05,'#fff'),bx(.74,.22,.26,0,.19,F-.28,'#d9cbb5')])],['leaf',mg([plant(-.24,F-.28,.15,'#4f8f3e'),plant(.02,F-.28,.19,'#64a548'),plant(.26,F-.28,.14,'#3f7d38')])],['met',mg([bx(1,.025,.03,0,.52,F-.05,'#cfd4d6'),bx(.025,.22,.025,-.4,.42,F-.05,'#cfd4d6'),bx(.025,.22,.025,.4,.42,F-.05,'#cfd4d6')])]];
 for(const s of[-1,1])MOD['rs'+s]=[['pla',mg([bx(.1,.3,Dp,s*.46,.15,0,'#fff'),bx(.16,.04,Dp,s*.46,.32,0,'#ececec')])]];
 MOD.mr=[['pla',mg([bx(1,.92,1.5,0,.46,-.1,'#fff')]),1],['con',mg([bx(1.0,.08,1.66,0,.96,-.1,'#fff')])],['met',mg([bx(.5,.3,.03,0,.55,.66,'#8e979b'),...[0,1,2,3].map(i=>bx(.46,.025,.05,0,.45+i*.07,.67,'#c5cccf'))])]];
 MOD.tank=[['pnt',mg([cyl(.62,.8,-1.0,1.42,-.1,'#4c8fbf',24),cyl(.68,.08,-1.0,1.84,-.1,'#3b769f',24),...[-1.4,-.6].map(x=>bx(.1,.06,1.1,x,1.02,-.1,'#ddd'))])],['met',mg([cyl(.03,2.6,1.1,2.3,0,'#e8e8e8',8),...[0,1,2,3].map(i=>bx(.7-i*.13,.03,.03,1.1,2.1+i*.42,0,'#d8432d')),bx(.05,.05,.05,1.1,3.62,0,'#ff3020')])]];
}
/* instanced drawing of modules */
export class Pool{constructor(parent,cap,shadow=true){this.p=parent;this.cap=cap;this.m={};this.sh=shadow;this.o=new T.Matrix4();this.c=new T.Color()}
 begin(){for(const k in this.m)for(const q of this.m[k])q.count=0}
 put(k,x,y,z,t1,t2){let L=this.m[k];if(!L){L=this.m[k]=MOD[k].map(([mt,g,t])=>{const q=new T.InstancedMesh(g,M[mt],this.cap);q.count=0;q.castShadow=mt!=='rail'&&this.sh;q.receiveShadow=true;q.frustumCulled=false;q.userData.t=t;if(t)q.setColorAt(0,this.c.set('#fff'));this.p.add(q);return q})}
  this.o.makeTranslation(x,y,z);for(const q of L){if(q.count>=this.cap)continue;q.setMatrixAt(q.count,this.o);const t=q.userData.t;if(t)q.setColorAt(q.count,this.c.set(t===2?t2:t1));q.count++}}
 end(){for(const k in this.m)for(const q of this.m[k]){q.visible=q.count>0;q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}}}
/* ---------- the world ---------- */
export function makeWorld(canvas){
 const ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.95;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
 const sc=new T.Scene();sc.fog=new T.Fog('#c9dfe8',48,190);const cam=new T.PerspectiveCamera(24,1,1,900);
 textures();materials();modules();
 const dayT=skyTex([[0,'#2f7fc4'],[.3,'#6fb1dd'],[.47,'#cfe6ee'],[.5,'#e9efe6'],[1,'#a59a86']],'#ffffff','#a9bccb',7),duskT=skyTex([[0,'#17254f'],[.25,'#3d4a86'],[.4,'#b0708f'],[.47,'#ff9d62'],[.5,'#ffc98a'],[1,'#40364a']],'#ffb38a','#6a5583',19);
 const dome=(t,r,o)=>{const m=new T.Mesh(new T.SphereGeometry(r,40,20),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false,transparent:o,opacity:o?0:1,toneMapped:false}));m.renderOrder=-10+(o?1:0);m.rotation.y=1.2;return m};
 const day=dome(dayT,420,false),dusk=dome(duskT,410,true);sc.add(day,dusk);
 const pm=new T.PMREMGenerator(ren),es=new T.Scene();es.add(dome(dayT,100,false));const sunb=new T.Mesh(new T.SphereGeometry(7,16,8),new T.MeshBasicMaterial({color:new T.Color(30,27,20)}));sunb.position.set(45,60,55);es.add(sunb);for(let i=0;i<14;i++){const b=new T.Mesh(new T.BoxGeometry(9,14+i*3%17,9),new T.MeshBasicMaterial({color:['#8c9aa0','#b3a794','#74858d'][i%3]}));b.position.set(Math.sin(i*.45-3)*70,-6,Math.cos(i*.45-3)*70*-1);es.add(b)}sc.environment=pm.fromScene(es,.01).texture;sc.environmentIntensity=.55;
 const hemi=new T.HemisphereLight('#cfe6ff','#a98663',.75);sc.add(hemi);const sun=new T.DirectionalLight('#ffeccb',3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;const sc_=sun.shadow.camera;sc_.left=-13;sc_.right=13;sc_.top=15;sc_.bottom=-15;sc_.near=1;sc_.far=80;sc.add(sun,sun.target);
 const add=(g,m,cs=true)=>{const q=new T.Mesh(g,m);q.castShadow=cs;q.receiveShadow=true;sc.add(q);return q};
 /* ground, cut open like an architect's section */
 let gnd=null;function ground(Fd,done){if(gnd){sc.remove(gnd);gnd.traverse(o=>o.geometry?.dispose())}gnd=new T.Group();const S=(w,h,d,x,y,z,m,k)=>{const q=new T.Mesh(bx(w,h,d,x,y,z,'#fff',k),m);q.receiveShadow=true;gnd.add(q)};
  S(70,24,70,-39,-12.01,F-35,M.soil,.16);S(70,24,70,39,-12.01,F-35,M.soil,.16);S(8,24,70,0,-12-Fd,F-35-.0,M.soil,.16);S(8,Fd,60,0,-Fd/2-.01,-F-30,M.soil,.16);
  const g2=done?M.grass:M.dirt;S(20,.05,16,-14,.0,F-8,g2,.2);S(20,.05,16,14,.0,F-8,g2,.2);S(8,.05,13.4,0,0,F-Dp-6.7,g2,.2);S(148,.04,56,0,-.0,F-44,M.grass,.12);
  if(done){S(150,.4,2.4,0,-.2,F+1.2,M.con,.5);S(150,.3,7,0,-.2,F+5.9,M.road,.3);S(150,.4,30,0,-.2,F+24.4,M.con,.5);const p=[];for(let i=-20;i<21;i++)p.push(bx(1.5,.02,.12,i*3.4,-.04,F+5.9,'#fff'));for(const[x,c,z]of[[-7.5,'#c8372d',3.6],[6.8,'#2f6fa8',3.6],[2.2,'#e9e9e6',8]]){p.push(bx(1.9,.3,.8,x,.2,F+z,c),bx(1.05,.26,.72,x-.05,.46,F+z,'#2a3a44'),bx(.95,.05,.7,x-.05,.6,F+z,c));for(const a of[-.6,.6])for(const b of[-.36,.36]){const g=new T.CylinderGeometry(.15,.15,.1,12);g.rotateX(Math.PI/2);g.translate(x+a,.07,F+z+b);p.push(fin(g,'#1b1e21'))}}const cq=new T.Mesh(mg(p),M.pnt);cq.castShadow=cq.receiveShadow=true;gnd.add(cq)}
  const pil=[];for(let i=0;i<8;i++){const g=new T.CylinderGeometry(.17,.17,7,12);g.translate(i-3.5,-Fd-3.5,F-.05);pil.push(fin(g,'#d6d1c6'))}const pm=new T.Mesh(mg(pil),M.con);pm.receiveShadow=true;gnd.add(pm);
  if(!done){const sh=[];for(const s of[-1,1])for(let i=0;i<4;i++)sh.push(bx(.1,Fd+.35,.5,s*4.06,-Fd/2+.17,F-.35-i*.6,i%2?'#77838b':'#8a969e'));gnd.add(new T.Mesh(mg(sh),M.met))}
  sc.add(gnd)}
 /* surroundings */
 const r=rnd(11),B=[[],[],[]],pal=['#e9dcc6','#d9c3ab','#cfd8d6','#e6cdbb','#c5d2d8','#efe7d8','#d3b8a4'];
 for(let row=0;row<4;row++){let x=-100;while(x<100){const w=4+r()*5,h=(row===0?2+r()*3:row===1?3+r()*5:5+r()*11),k=r()*3|0,z=-40-row*20-r()*6,c=pal[r()*7|0];const hh=Math.round(h);B[k].push(bx(w,hh,6,x+w/2,hh/2,z,c,.5));if(r()>.5)B[k].push(bx(w*.4,1.2,3,x+w/2,hh+.6,z,c,.5));x+=w+(row?1:3)+r()*4}}
 B.forEach((b,k)=>add(mg(b),M.wins[k],false));
 const hl=[];for(const[x,z,a,b]of[[-70,-140,42,36],[-20,-155,34,50],[38,-150,46,34],[85,-135,36,44],[-115,-130,40,30],[125,-140,44,32]]){const g=new T.SphereGeometry(1,28,16);const p=g.attributes.position;for(let i=0;i<p.count;i++){const n=1+.06*Math.sin(p.getX(i)*9+x)+.05*Math.cos(p.getY(i)*11);p.setXYZ(i,p.getX(i)*a*n,p.getY(i)*b*n,p.getZ(i)*24)}g.computeVertexNormals();g.translate(x,-3,z);hl.push(fin(g,'#5f8a62'))}add(mg(hl),M.mat,false);
 const treeG=(()=>{const a=[cyl(.09,1.1,0,.55,0,'#6b4a30',7)],q=rnd(3);for(const[x,y,z,s,c]of[[0,1.55,0,.62,'#4c8a3b'],[.42,1.3,.15,.44,'#5f9d45'],[-.42,1.35,-.1,.46,'#417a35'],[.05,2.0,-.05,.42,'#6cab4d'],[-.12,1.25,.4,.38,'#559440']]){const g=new T.IcosahedronGeometry(s,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.16*Math.sin(p.getX(i)*23+p.getY(i)*17+p.getZ(i)*19);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();g.translate(x,y,z);a.push(fin(g,c))}return mg(a.map(g=>g.index?g.toNonIndexed():g))})();
 const trees=new T.InstancedMesh(treeG,M.mat,60),tm=new T.Matrix4(),tq=new T.Quaternion(),up=new T.Vector3(0,1,0);let tn=0;const tree=(x,z,s)=>{trees.setMatrixAt(tn++,tm.compose(new T.Vector3(x,0,z),tq.setFromAxisAngle(up,x*3),new T.Vector3(s,s,s)))};for(let i=0;i<26;i++)tree(-52+i*4.1+r()*2,-14.5-r()*3,1+r()*.7);tree(-7.4,-.6,1.15);tree(9.4,-1.4,1.3);tree(-10.5,-3,1.5);tree(13,-3.4,1.2);const treeSite=tn;for(const[x,z]of[[-5.4,.2],[5.5,.3],[-6.6,-4],[6.7,-4.4]])tree(x,z,.95);trees.count=treeSite;trees.castShadow=trees.receiveShadow=true;trees.frustumCulled=false;sc.add(trees);
 /* site fence, truck, skip */
 const site=new T.Group();sc.add(site);const sm=(a,m)=>{const q=new T.Mesh(mg(a),m);q.castShadow=q.receiveShadow=true;site.add(q);return q};
 {const a=[];for(let i=0;i<30;i++)a.push(bx(.92,.78,.05,-14+i*.96,.42,-5.6,i%4===1?'#e2452b':'#f1ede2'),bx(.06,.9,.08,-14.48+i*.96,.45,-5.64,'#8b7a63'));sm(a,M.pnt)}
 {const a=[];for(let i=0;i<4;i++)for(let j=0;j<3;j++)a.push(bx(.4,.13,.6,6.1+i*.42,.09+j*.14,-2.6,['#c8683f','#b95831'][(i+j)%2]));for(let i=0;i<7;i++)a.push(bx(2,.04,.04,-8.8,.06+(i>>2)*.05,-2-(i%4)*.09,'#8a4b2c'));sm(a,M.pnt)}
 const truck=new T.Group();{const q=(a,m)=>{const z=new T.Mesh(mg(a),m);z.castShadow=z.receiveShadow=true;truck.add(z);return z};q([bx(.62,.66,.86,-1.15,.55,0,'#d8432d'),bx(2.6,.12,.7,-.1,.28,0,'#3b434a'),bx(.2,.5,.6,1.05,.55,0,'#d8d8d4')],M.pnt);q([bx(.05,.28,.7,-1.46,.68,0)],M.gls);const wh=[];for(const x of[-1.1,.35,.85])for(const z of[-.36,.36]){const g=new T.CylinderGeometry(.21,.21,.14,16);g.rotateX(Math.PI/2);g.translate(x,.21,z);wh.push(fin(g,'#22262a'))}q(wh,M.mat);const dr=[];const g=new T.LatheGeometry([[0,-.95],[.3,-.95],[.52,-.35],[.5,.2],[.22,.85],[0,.85]].map(p=>new T.Vector2(...p)),20);dr.push(fin(g,'#efe9dc'));for(let i=0;i<14;i++){const t=i/13,a=t*7,y=-.85+t*1.5,rad=y<-.35?.3+(y+.95)*.37:y<.2?.53:.53-(y-.2)*.45;dr.push(bx(.16,.13,.05,Math.sin(a)*rad,y,Math.cos(a)*rad,'#f0a81c'))}const d=q(dr.map(g=>g.index?g.toNonIndexed():g),M.pnt);d.rotation.z=-1.32;d.position.set(.12,.92,0);truck.drum=d}truck.position.set(7.6,0,-.2);site.add(truck);
 /* tower crane */
 const Y='#f2b01e',crane=new T.Group();sc.add(crane);const seg=[];{const s=.24;for(const x of[-s,s])for(const z of[-s,s])seg.push(bx(.06,1,.06,x,.5,z,Y));for(const z of[-s,s])seg.push(bar(-s,0,z,s,.5,z,.035,Y),bar(s,.5,z,-s,1,z,.035,Y));for(const x of[-s,s])seg.push(bar(x,0,-s,x,.5,s,.035,Y),bar(x,.5,s,x,1,-s,.035,Y))}
 const mast=new T.InstancedMesh(mg(seg),M.pnt,90);mast.castShadow=true;mast.frustumCulled=false;for(let i=0;i<90;i++)mast.setMatrixAt(i,tm.makeTranslation(-5.35,i,-.5));crane.add(mast);
 const jib=new T.Group();{const a=[],x0=-3.2,x1=11.2;for(const z of[-.2,.2])a.push(bx(x1-x0,.05,.05,(x0+x1)/2,0,z,Y));a.push(bx(x1-.2,.05,.05,x1/2+.1,.42,0,Y));for(let x=.2;x<x1-.3;x+=.6)for(const z of[-.2,.2])a.push(bar(x,0,z,x+.3,.42,0,.028,Y),bar(x+.3,.42,0,x+.6,0,z,.028,Y));a.push(bar(0,0,0,0,1.5,0,.09,Y),bar(0,1.5,0,6.5,.42,0,.03,'#444'),bar(0,1.5,0,-2.8,0,0,.03,'#444'),bx(.9,.7,.5,-2.7,-.25,0,'#a8a49a'),bx(.5,.55,.5,.32,-.36,.42,'#f7f3e8'));const q=new T.Mesh(mg(a),M.pnt);q.castShadow=true;jib.add(q);const w=new T.Mesh(bx(.52,.3,.4,.34,-.3,.5),M.gls);jib.add(w)}jib.position.set(-5.35,12,-.5);crane.add(jib);
 const trol=new T.Mesh(mg([bx(.6,.1,.5,0,-.08,0,'#d8432d'),bx(.12,.1,.12,0,-.18,0,'#333')]),M.pnt);crane.add(trol);const mkc=()=>{const c=new T.Mesh(new T.BoxGeometry(.03,1,.03),new T.MeshStandardMaterial({color:'#23282d',roughness:.6}));c.castShadow=true;crane.add(c);return c},cab=mkc(),sl=[mkc(),mkc(),mkc(),mkc()];const hook=new T.Mesh(mg([bx(.2,.2,.16,0,.12,0,'#d8432d'),bx(.1,.12,.1,0,0,0,'#333')]),M.pnt);crane.add(hook);
 const q1=new T.Vector3(),q2=new T.Vector3(),lineTo=(m,ax,ay,az,bx,by,bz)=>{q1.set(ax,ay,az);q2.set(bx,by,bz);const l=q1.distanceTo(q2);m.scale.y=l;m.position.copy(q1).add(q2).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,q2.sub(q1).normalize())};
 /* scaffold */
 const sg=[];{const c='#9aa6ae';for(const x of[-.32,.32])for(const z of[-.45,.45])sg.push(bx(.045,1,.045,x,.5,z,c));for(const z of[-.45,.45])sg.push(bar(-.32,0,z,.32,1,z,.03,c),bx(.7,.03,.03,0,.45,z,c));sg.push(bx(.03,.03,.9,-.32,.45,0,c),bx(.03,.03,.9,.32,.45,0,c),bx(.74,.05,1.0,0,.02,0,'#c08a4e'))}
 const sca=new T.InstancedMesh(mg(sg),M.pnt,120);sca.castShadow=sca.receiveShadow=true;sca.frustumCulled=false;site.add(sca);
 function scaffold(h){let n=0;for(let l=0;l<h;l++)for(const s of[-1,1])sca.setMatrixAt(n++,tm.makeTranslation(s*4.6,l,.75));sca.count=n;sca.visible=n>0;sca.instanceMatrix.needsUpdate=true}
 /* workers */
 const wb=mg([bx(.09,.24,.1,-.06,.12,0,'#28415f'),bx(.09,.24,.1,.06,.12,0,'#28415f'),bx(.1,.05,.15,-.06,.02,.02,'#3a2a1e'),bx(.1,.05,.15,.06,.02,.02,'#3a2a1e'),bx(.24,.25,.14,0,.36,0,'#ff6f1f'),bx(.245,.035,.145,0,.33,0,'#f7f7a8'),bx(.245,.035,.145,0,.42,0,'#f7f7a8'),(()=>{const g=new T.SphereGeometry(.075,12,10);g.translate(0,.555,0);return fin(g,'#9a6544')})(),(()=>{const g=new T.SphereGeometry(.095,14,8,0,6.3,0,1.6);g.translate(0,.57,0);return fin(g,'#ffd21f')})(),bx(.14,.015,.2,0,.575,.05,'#ffd21f')]),wa=mg([bx(.06,.22,.07,0,-.1,0,'#ff6f1f'),bx(.05,.07,.06,0,-.23,0,'#9a6544')]);
 const mkW=()=>{const g=new T.Group(),b=new T.Mesh(wb,M.mat),l=new T.Mesh(wa,M.mat),q=new T.Mesh(wa,M.mat);l.position.set(-.155,.46,0);q.position.set(.155,.46,0);for(const m of[b,l,q])m.castShadow=true;g.add(b,l,q);g.l=l;g.r=q;sc.add(g);return g};
 const men=Array.from({length:5},mkW),fixer=mkW();const cradle=new T.Mesh(mg([bx(.9,.05,.4,0,-.03,0,'#c08a4e'),bx(.9,.03,.03,0,.32,.2,'#9aa6ae'),bx(.03,.36,.03,-.44,.15,.2,'#9aa6ae'),bx(.03,.36,.03,.44,.15,.2,'#9aa6ae'),bx(.015,14,.015,-.44,7,0,'#333'),bx(.015,14,.015,.44,7,0,'#333')]),M.pnt);fixer.add(cradle);
 /* work marks */
 const cellT=tx(cnv(64,64,(x,w,h)=>{x.fillStyle='rgba(255,255,255,.55)';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=5;x.setLineDash([10,6]);x.strokeRect(3,3,58,58)}));
 const flat=(col,o,z,dt=true)=>{const m=new T.InstancedMesh(new T.PlaneGeometry(.96,.96),new T.MeshBasicMaterial({color:col,map:cellT,transparent:true,opacity:o,depthTest:dt,depthWrite:false,toneMapped:false,fog:false}),90);m.count=0;m.frustumCulled=false;m.renderOrder=z;sc.add(m);return m};
 const todo=flat('#1f9dff',.5,4),far=flat('#ffffff',.13,3),gOk=flat('#ffffff',.5,6,false),gBad=flat('#ff2a12',.42,6,false),bad=flat('#ff2a12',.55,5,false);
 const edge=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.95,depthTest:false,depthWrite:false,toneMapped:false,fog:false}),60);edge.count=0;edge.frustumCulled=false;edge.renderOrder=7;edge.setColorAt(0,new T.Color('#fff'));sc.add(edge);
 const cells=(m,a,z)=>{a=a.slice(0,90);a.forEach(([x,y],i)=>m.setMatrixAt(i,tm.makeTranslation(x-3.5,y+.5,z)));m.count=a.length;m.instanceMatrix.needsUpdate=true};
 const E1=new T.Color('#ffffff'),E2=new T.Color('#ff3a20');function edges(a,z){let n=0;for(const[x,y,w,h,b]of a){if(n>=60)break;edge.setMatrixAt(n,tm.makeScale(w,h,1).setPosition(x-4,y,z));edge.setColorAt(n,b?E2:E1);n++}edge.count=n;edge.instanceMatrix.needsUpdate=true;edge.instanceColor.needsUpdate=true}
 /* bits: dust and rubble */
 const bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:1}),160);bits.count=0;bits.frustumCulled=false;bits.castShadow=true;bits.setColorAt(0,E1);sc.add(bits);const bc=new T.Color(),bq=new T.Quaternion(),be=new T.Euler();
 function drawBits(P){let n=0;for(const p of P){if(n>=160)break;const s=p.s*Math.min(1,p.t*3);bits.setMatrixAt(n,tm.compose(q1.set(p.x,p.y,p.z),bq.setFromEuler(be.set(p.t*p.w,p.t*p.w*.7,0)),q2.set(s,s,s)));bits.setColorAt(n,bc.set(p.c));n++}bits.count=n;bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
 /* light mood: 0 morning, .5 afternoon, 1 dusk */
 const cA=new T.Color('#ffeccb'),cB=new T.Color('#ff9a5a'),fA=new T.Color('#c9dfe8'),fB=new T.Color('#b9929c');
 function mood(k,ty){const e=Math.max(0,Math.min(1,(k-.35)/.65));dusk.material.opacity=e;sun.color.copy(cA).lerp(cB,e);sun.intensity=3.1-1.75*e;hemi.intensity=.75-.3*e;sc.environmentIntensity=.55-.2*e;sc.fog.color.copy(fA).lerp(fB,e);M.lit.emissiveIntensity=Math.max(0,(e-.35)*1.6);const a=.75+k*.35;sun.target.position.set(0,ty,0);sun.position.set(Math.sin(a)*24,ty+22-12*k,Math.cos(a)*24)}
 return{ren,sc,cam,ground,site,truck,crane,mast,jib,trol,cab,sl,hook,lineTo,scaffold,men,fixer,todo,far,gOk,gBad,bad,cells,edges,drawBits,mood,trees,treeSite,sun};
}
