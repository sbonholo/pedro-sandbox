import * as T from 'three'
import {fin,later} from './sdf.js'
const {lerp,clamp}=T.MathUtils
const V=(x,y,z)=>new T.Vector3(x,y,z), C=h=>new T.Color(h)
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
// Extra bones: 13 eyelids 14 lower beak 15 comb and wattles
// Bones: 0 body 1 neck1 2 neck2 3 head 4 wingL 5 wingR 6 tail 7 thighL 8 shankL 9 footL 10 thighR 11 shankR 12 footR
export const BREEDS={
 red:{name:'Rhode Island Red',egg:'brown',base:'#7c2d12',tip:'#a8471d',neck:'#b5561f',tail:'#1d1a1c',prim:'#5d2210',price:35,eggV:4,lay:1},
 leghorn:{name:'White Leghorn',egg:'white',base:'#d9d3c6',tip:'#fbf8f0',neck:'#fdfaf2',tail:'#f4efe4',prim:'#eee8dc',price:40,eggV:4,lay:1.35},
 buff:{name:'Buff Orpington',egg:'cream',base:'#b56f22',tip:'#dc9a45',neck:'#e3a653',tail:'#b87a30',prim:'#c78738',price:60,eggV:6,lay:1},
 barred:{name:'Barred Rock',egg:'brown',base:'#2b2d33',tip:'#d5d6d8',neck:'#cfd0d3',tail:'#8d9097',prim:'#6b6e76',bar:1,price:75,eggV:6,lay:1.1},
 black:{name:'Black Australorp',egg:'brown',base:'#0f1216',tip:'#1c2a2a',neck:'#1d2f2d',tail:'#10201d',prim:'#12161a',price:95,eggV:8,lay:1.3},
 laced:{name:'Silver Laced Wyandotte',egg:'cream',base:'#e9e6df',tip:'#f3f1ec',neck:'#d9d6cf',tail:'#1b1c20',prim:'#b9b6b0',lace:'#17181c',price:140,eggV:11,lay:1},
 easter:{name:'Ameraucana',egg:'blue',base:'#6e4a28',tip:'#b98a52',neck:'#c9853a',tail:'#2b2622',prim:'#7e5a36',lace:'#4a3018',price:200,eggV:15,lay:1},
 // rare: only from an egg with the right mother and father
 choc:{name:'Chocolate Orpington',mix:['buff','black'],odds:.4,egg:'cream',base:'#3f2416',tip:'#74452b',neck:'#5e3622',tail:'#33201a',prim:'#4a2c1c',price:170,eggV:12,lay:1.05},
 splash:{name:'Blue Splash',mix:['leghorn','black'],odds:.4,egg:'white',base:'#b4bcc8',tip:'#eef0f3',neck:'#8f9db0',tail:'#75869b',prim:'#a4afbe',lace:'#66778e',price:190,eggV:13,lay:1.2},
 golden:{name:'Golden Laced',mix:['laced','red'],odds:.35,egg:'cream',base:'#a85a1a',tip:'#e0923a',neck:'#c9721f',tail:'#17171a',prim:'#8a4a18',lace:'#17130f',price:240,eggV:16,lay:1},
 olive:{name:'Olive Egger',mix:['easter','red'],odds:.35,egg:'olive',base:'#3a3020',tip:'#85734a',neck:'#a3712c',tail:'#1b221c',prim:'#54462a',lace:'#241d12',price:260,eggV:19,lay:1.05},
 mille:{name:'Mille Fleur',mix:['buff','barred'],odds:.3,egg:'pink',base:'#a4551d',tip:'#fff4e0',neck:'#c77a35',tail:'#2a211b',prim:'#8f4f22',price:300,eggV:22,lay:1},
 lav:{name:'Lavender Pearl',mix:['easter','leghorn'],odds:.3,egg:'blue',base:'#8784a0',tip:'#cfcce2',neck:'#b3afcc',tail:'#726e8c',prim:'#9995b2',price:320,eggV:23,lay:1},
 night:{name:'Midnight',mix:['black','barred'],odds:.2,dk:1,egg:'pink',base:'#07070b',tip:'#1a2836',neck:'#142231',tail:'#0a1a22',prim:'#0b0b10',price:450,eggV:32,lay:1},
 sunrise:{name:'Golden Sunrise',odds:.015,egg:'gold',base:'#c97f10',tip:'#ffd84a',neck:'#ffe58a',tail:'#e88a1c',prim:'#e0a020',price:950,eggV:75,lay:1},
}
export class Buf{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.si=[];this.sw=[];this.i=[]}
 v(p,n,c,b,u){const k=this.p.length/3;this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);u?this.u.push(u[0],u[1]):this.u.push(.985,.5);
  this.si.push(b[0],b[1]??0,0,0);this.sw.push(b[2]??1,1-(b[2]??1),0,0);return k}
 geo(){const P=this.p,N=this.n,I=this.i;for(let k=0;k<I.length;k+=3){const[a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3],e=[0,1,2].map(j=>P[b+j]-P[a+j]),f=[0,1,2].map(j=>P[c+j]-P[a+j]);const d=(e[1]*f[2]-e[2]*f[1])*(N[a]+N[b]+N[c])+(e[2]*f[0]-e[0]*f[2])*(N[a+1]+N[b+1]+N[c+1])+(e[0]*f[1]-e[1]*f[0])*(N[a+2]+N[b+2]+N[c+2]);if(d<0){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}}
  const g=new T.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));f('skinWeight',this.sw,4);g.setIndex(this.i);return g}
}
function tube_(b,pts,col,bone,seg=8){ // pts: [Vector3, rx, ry?]
 const rows=[];for(let k=0;k<pts.length;k++){const p=pts[k][0],a=pts[Math.max(0,k-1)][0],c=pts[Math.min(pts.length-1,k+1)][0];
  const t=c.clone().sub(a).normalize();let s=V(1,0,0).addScaledVector(t,-t.x);if(s.lengthSq()<.02)s=V(0,0,1).addScaledVector(t,-t.z);s.normalize();const u=t.clone().cross(s);
  const r=[];for(let j=0;j<=seg;j++){const q=j/seg*Math.PI*2,n=s.clone().multiplyScalar(Math.cos(q)/(pts[k][1]+1e-3)).addScaledVector(u,Math.sin(q)/((pts[k][2]??pts[k][1])+1e-3)).normalize();
   const pos=p.clone().addScaledVector(s,Math.cos(q)*pts[k][1]).addScaledVector(u,Math.sin(q)*(pts[k][2]??pts[k][1]));
   r.push(b.v(pos,n,typeof col=='function'?col(k/(pts.length-1),q):col,typeof bone=='function'?bone(k/(pts.length-1)):bone))}rows.push(r)}
 for(let k=0;k<rows.length-1;k++)for(let j=0;j<seg;j++){const[a,c]=[rows[k],rows[k+1]];b.i.push(a[j],a[j+1],c[j],a[j+1],c[j+1],c[j])}
}
function ball_(b,c,r,col,bone,w=10,h=7){const g=new T.SphereGeometry(1,w,h),p=g.attributes.position,s=b.p.length/3;
 for(let k=0;k<p.count;k++){const d=V(p.getX(k),p.getY(k),p.getZ(k));b.v(V(c.x+d.x*r.x,c.y+d.y*r.y,c.z+d.z*r.z),V(d.x/r.x,d.y/r.y,d.z/r.z).normalize(),typeof col=='function'?col(d):col,bone)}
 for(const q of g.index.array)b.i.push(q+s)}
export {tube_ as tube,ball_ as ball}
function feather(b,pos,dir,nor,len,wid,lift,curve,col,bone){
 dir=dir.clone().normalize();const side=dir.clone().cross(nor).normalize();
 const at=(r,s)=>pos.clone().addScaledVector(dir,len*r).addScaledVector(side,s*wid*.5).addScaledVector(nor,.006+lift*len*r-curve*len*r*r-Math.abs(s)*wid*.12);
 const nn=(r,s)=>nor.clone().addScaledVector(dir,.35*r-.1).addScaledVector(side,s*.45).normalize();
 const q=(r,s,e)=>b.v(at(r,s),nn(r,s),col(r,e),bone,[.47+s*.45,1-r]);
 const o=q(0,0,0),a=q(.4,-.88,1),m=q(.42,0,0),c=q(.4,.88,1),d=q(.78,-.84,1),e=q(.8,0,0),f=q(.78,.84,1),tl=q(.96,-.46,1),t=q(1.03,0,1),tr=q(.96,.46,1);
 b.i.push(o,m,a,o,c,m,a,m,d,m,e,d,m,c,e,c,f,e,d,e,tl,e,t,tl,e,tr,t,e,f,tr)}
// a long curved plume with a spine, for a rooster's tail
function plume(b,pts,w,col,bone){const n=pts.length,id=[];for(let k=0;k<n;k++){const p=pts[k],a=pts[Math.max(0,k-1)],c=pts[Math.min(n-1,k+1)],t=c.clone().sub(a).normalize(),up=V(0,t.z,-t.y).normalize(),s=k/(n-1),ww=w*Math.sin(Math.min(1,s*2.2+.18)*1.5708)*(1-s**3*.9),sx=Math.sign(p.x)||1;
  id.push([b.v(p.clone().addScaledVector(up,ww),V(sx,.25,0).normalize(),col(s,1),bone,[.04,1-s]),b.v(p.clone().add(V(sx*ww*.28,0,0)),V(sx,0,0),col(s,0),bone,[.47,1-s]),b.v(p.clone().addScaledVector(up,-ww),V(sx,-.25,0).normalize(),col(s,1),bone,[.9,1-s])])}
 for(let k=0;k<n-1;k++){const A=id[k],B=id[k+1];b.i.push(A[0],B[0],A[1],A[1],B[0],B[1],A[1],B[1],A[2],A[2],B[1],B[2])}}

const HEN=[[-.45,.70,.012,.012,0],[-.40,.675,.06,.065,0],[-.31,.625,.135,.14,0],[-.17,.565,.2,.2,0],[0,.535,.232,.232,0],[.14,.55,.222,.225,0],[.25,.61,.172,.185,.1],[.315,.695,.118,.13,.6],[.345,.785,.083,.092,1.2],[.36,.865,.063,.069,2],[.378,.93,.056,.062,2.7],[.408,.972,.05,.052,3],[.448,.972,.03,.03,3],[.468,.965,.006,.006,3]]
const COCK=[[-.45,.78,.012,.012,0],[-.40,.745,.06,.065,0],[-.31,.68,.13,.14,0],[-.17,.61,.19,.19,0],[0,.585,.222,.218,0],[.14,.61,.216,.222,0],[.24,.69,.17,.185,.1],[.295,.79,.13,.14,.6],[.32,.895,.1,.105,1.2],[.335,.985,.074,.08,2],[.355,1.055,.06,.066,2.7],[.388,1.1,.053,.055,3],[.43,1.1,.032,.032,3],[.45,1.093,.006,.006,3]]
const CHICK=[[-.30,.60,.01,.01,0],[-.26,.58,.09,.09,0],[-.16,.54,.18,.17,0],[-.02,.52,.215,.205,0],[.11,.54,.2,.2,0],[.2,.61,.15,.16,.3],[.23,.69,.13,.13,1],[.24,.76,.135,.13,2],[.25,.84,.14,.135,2.8],[.29,.905,.125,.115,3],[.35,.91,.085,.08,3],[.395,.895,.01,.01,3]]
function rig(kind){const c=kind=='cock',k=kind=='chick',hy=c?.5:.45;
 return{hip:V(0,hy,-.02),hipX:k?.09:.105,n1:k?V(0,.62,.17):c?V(0,.74,.2):V(0,.66,.24),n2:k?V(0,.70,.21):c?V(0,.88,.3):V(0,.78,.33),hd:k?V(0,.78,.23):c?V(0,1.03,.345):V(0,.9,.365),
  hock:V(0,.235+(c?.03:0),-.1),ankle:V(0,.028,-.005),wing:k?V(.17,.6,.1):V(.19,c?.7:.645,.15),tail:k?V(0,.58,-.26):V(0,c?.74:.665,-.36),lid:k?V(0,.93,.35):c?V(0,1.112,.418):V(0,.984,.436),jaw:k?V(0,.9,.36):c?V(0,1.088,.44):V(0,.96,.458),comb:k?V(0,.91,.35):c?V(0,1.11,.42):V(0,.98,.435)}}
export function* buildGen(breed,kind,detail){ // kind hen|cock|chick, detail 1|0, or 2 for far away
 seed=1234;const far=detail==2;if(far)detail=0;const ball=(b,c,r,col,bone,w=10,h=7)=>ball_(b,c,r,col,bone,far?Math.min(w,6):w,far?Math.min(h,4):h),tube=(b,p,c,bn,s=8)=>tube_(b,p,c,bn,far?Math.min(s,4):s);const B=BREEDS[breed],b=new Buf(),R=rig(kind),S={hen:HEN,cock:COCK,chick:CHICK}[kind],N=S.length-1,chick=kind=='chick',cock=kind=='cock';
 const cs=(t,i)=>{const s=clamp(t,0,1)*N,k=Math.min(N-1,Math.floor(s)),f=s-k,a=S[Math.max(0,k-1)][i],p=S[k][i],q=S[k+1][i],d=S[Math.min(N,k+2)][i];
  return i==4?lerp(p,q,f):.5*((2*p)+(-a+q)*f+(2*a-5*p+4*q-d)*f*f+(-a+3*p-3*q+d)*f*f*f)};
 const P=t=>V(0,cs(t,1),cs(t,0)),Tn=t=>P(Math.min(1,t+.01)).sub(P(Math.max(0,t-.01))).normalize();
 const bw=t=>{const w=clamp(cs(t,4),0,3),k=Math.min(2,Math.floor(w));return[k,k+1,1-(w-k)]};
 const sf=(t,q)=>{const T_=Tn(t),U=V(0,T_.z,-T_.y),rx=Math.max(.004,cs(t,2)),ry=Math.max(.004,cs(t,3)),c=Math.cos(q),s=Math.sin(q);
  return{p:P(t).add(V(c*rx,0,0)).addScaledVector(U,s*ry),n:V(c/rx,0,0).addScaledVector(U,s/ry).normalize(),d:T_.negate(),rx,ry}},fd=(t,q)=>sf(Math.max(0,t-.035),q).p.sub(sf(t,q).p).normalize();
 const base=C(B.base),tip=C(B.tip),neck=C(B.neck),tail=C(cock?(['leghorn','sunrise','lav','splash','night'].includes(breed)?B.tail:'#0d1f1c'):B.tail),prim=C(B.prim),red=C(B.dk?'#17121a':'#b3140f'),skin=C(B.dk?'#1d161f':'#c22a1c'),dark=C('#141416');
 const yel=C(B.dk?'#17151a':breed=='laced'?'#e8c24a':breed=='splash'||breed=='lav'?'#8f98a3':'#f0cf58'),cb=C(breed=='black'||B.dk?'#2a2628':'#e6c15a'),lc2=breed=='laced'||breed=='golden';
 const col=(reg,t=0)=>{const j=.86+rnd()*.24,k=rnd();return(r,e)=>{let c;
  if(chick)c=C(B.dk?'#15131a':breed=='black'||breed=='barred'||breed=='choc'?'#3a352c':breed=='red'||breed=='golden'||breed=='mille'?'#c98436':breed=='lav'||breed=='splash'?'#b9bcc9':'#ffc832').lerp(C(B.dk?'#2b2a38':'#ffe27a'),r*.5);
  else if(reg=='tail')c=tail.clone().lerp(C(cock?(breed=='sunrise'?'#ffcf3a':B.dk?'#1b3f5e':'#1f5a48'):'#ffffff'),cock?r*.55*k:.05);
  else if(reg=='neck')c=neck.clone().multiplyScalar(.55+.5*r);
  else if(reg=='prim')c=prim.clone().multiplyScalar(.75+.35*r);
  else c=base.clone().lerp(tip,r*.85).multiplyScalar(.7+.35*r);
  if(cock&&reg=='neck'&&!B.bar&&!['leghorn','black','night','lav','splash','sunrise'].includes(breed))c.lerp(C(breed=='laced'?'#f4f0e4':'#e08a2a'),.55);
  if(!chick&&B.bar)c=(r<.2||(r>.6&&r<.9))?C('#24262c'):C('#c9cbd0');
  if(!chick&&B.lace&&reg!='tail'&&reg!='fluff'&&e)c.lerp(C(B.lace),lc2?.9:.55);
  if(reg=='fluff')c.lerp(C('#ffffff'),.08);
  return c.multiplyScalar(j)}};
 // body skin under the feathers
 const rows=detail?30:far?13:18,seg=detail?16:far?8:10,ids=[],cc=col('body');
 for(let k=0;k<=rows;k++){const t=k/rows,r=[];for(let j=0;j<=seg;j++){const q=j/seg*Math.PI*2,s=sf(t,q),w=cs(t,4);let c=w>.5?neck.clone().multiplyScalar(.7):base.clone().lerp(tip,.4).multiplyScalar(.7);
   if(chick)c=C(B.dk?'#1a1820':breed=='lav'||breed=='splash'?'#b9bcc9':breed=='red'||breed=='golden'||breed=='mille'?'#d99a3e':breed=='black'||breed=='barred'||breed=='choc'?'#4a4338':'#ffc832');else if(w>2.55&&s.p.z>S[N-3][0]-.015)c=skin.clone().multiplyScalar(.85+.2*Math.sin(j*9));r.push(b.v(s.p,s.n,c,bw(t)))}ids.push(r)}
 for(let k=0;k<rows;k++)for(let j=0;j<seg;j++){const a=ids[k],c=ids[k+1];b.i.push(a[j],c[j],a[j+1],a[j+1],c[j],c[j+1])}
 // body feathers, overlapping from head back to tail
 const step=detail?.036:far?.15:.075;let t=chick?.97:.86;const spacing=detail?1:1.9;let row=0;
 while(t>.03){yield;const rad=Math.max(cs(t,2),cs(t,3)),w=cs(t,4),nk=w>.35;const fw=(nk?.034+rad*.1:.045+rad*.13)*(detail?1:far?3.2:1.8)*(chick?.62:1),fl=(nk?(cock?.15:.1)+rad*.1:.075+rad*.24)*(chick?.5:1)*(detail?1:far?2.1:1.25);
  const n=Math.max(5,Math.ceil(2*Math.PI*rad/(fw*.72)));
  for(let j=0;j<n;j++){const q=(j+(row%2)*.5+(rnd()-.5)*.35)/n*Math.PI*2,s=sf(t+(rnd()-.5)*.006,q);if(!nk&&Math.abs(s.p.x)>.2&&s.p.y>.5&&s.p.z<.1&&s.p.z>-.2&&!chick)continue;
   const under=s.n.y<-.35&&s.p.z<0;const D_=fd(t,q);if((w>1.8&&D_.z>.05)||(w>1.9&&Math.abs(D_.x)>.4))continue;feather(b,s.p,D_,s.n,fl*(.85+rnd()*.3),fw*(.9+rnd()*.25),chick?.28:under?.16:(nk?.11:.085)+rnd()*.05,.05,col(under?'fluff':nk?'neck':'body'),bw(t))}
  const L=P(t).distanceTo(P(t-.01))/.01;t-=step*spacing*.9*(nk?.75:1)/Math.max(L,.2);row++}
 // wings
 for(const sd of[1,-1]){const bone=[sd>0?4:5],cy=R.wing.y-(chick?.05:.075),cz=chick?0:-.045,rx=chick?.045:.034,ry=chick?.08:.125,rz=chick?.13:.225,x0=sd*(chick?.175:cock?.19:.2);
  ball(b,V(x0,cy,cz),V(rx,ry,rz),base.clone().lerp(tip,chick?0:.45).multiplyScalar(chick?1.6:.85),bone,10,7);
  yield;const wr=detail?8:far?2:4,wc=detail?6:far?2:3;for(let a=0;a<wr;a++)for(let c=0;c<wc;c++){const u=1-(a+.3)/wr*1.75,v=((c+.5+(a%2)*.4)/wc*2-1)*.92,ins=1-Math.min(.95,u*u*.7+v*v*.8);
    const p=V(x0+sd*.045*Math.sqrt(ins),cy+v*ry*Math.sqrt(1-u*u*.6),cz+u*rz),n=V(sd,v*.35,u*.12).normalize();
    feather(b,p,V(sd*.02,-.1-v*.08,-1),n,(chick?.06:.1+a*.006)*(detail?1:far?2.4:1.5),(chick?.04:.062)*(detail?1:far?2.6:1.7),.05,.06,col('body'),bone)}
  if(!chick)for(let k=0;k<(detail?9:5);k++){const f=k/(detail?8:4);feather(b,V(x0+sd*(.036-f*.012),cy+.07-f*.14,cz-.07-f*.015),V(-sd*.1,-.02+(.5-f)*-.22,-1),V(sd,.12,-.05).normalize(),.31-f*.08,.055,.015,.05,col('prim'),bone)}
 }
 // tail
 if(!chick){const n=detail?14:8;for(let k=0;k<n;k++){const f=(k/(n-1)-.5)*2,sd=Math.sign(f)||1,a=Math.abs(f),up=cock?1.05-a*.75:.95-a*.62;
   feather(b,V(sd*a*.035,R.tail.y+.02-a*.03,R.tail.z+.02),V(sd*(.08+a*.24),up,-1),V(sd,.18+(1-a)*.2,.1).normalize(),cock?.32:.27+(1-a)*.05,.085,.0,.02,col('tail'),[6])}
  if(cock){const sc=C(breed=='leghorn'?'#f4efe4':breed=='sunrise'?'#e08a18':breed=='lav'||breed=='splash'?'#8b93a8':B.bar?'#777b84':'#0c211d'),gl=C(breed=='leghorn'?'#ffffff':breed=='sunrise'?'#ffd24a':breed=='lav'||breed=='splash'?'#c5cbe0':B.bar?'#c9cbd0':'#2f8c72'),nn=detail?16:8;
   for(let k=0;k<nn;k++){const sd=k%2?1:-1,q=Math.floor(k/2),L=(.66-q*.052)*(1-rnd()*.08),lift=.6+rnd()*.14,pts=[],j=.8+rnd()*.35;for(let m=0;m<=(detail?9:5);m++){const s=m/(detail?9:5);pts.push(V(sd*(.016+q*.013+s*.05+s*s*q*.012),R.tail.y+.03-q*.022+Math.sin(s*2.55)*L*lift,R.tail.z-.01-s*L*.86))}
    plume(b,pts,.03-q*.0015,(s,e)=>sc.clone().lerp(gl,(e?.15:.55)*j*(.3+.7*Math.sin(s*3.14))),[6])}}}
 // head
 const hx=S[N-2],hy=hx[1],hz=hx[0],H=[3];const bs=chick?1.05:1;
 tube(b,[[V(0,hy+.004,hz+.02),.024*bs,.022*bs],[V(0,hy+.003,hz+.05),.018,.019],[V(0,hy-.006,hz+.08),.009,.012],[V(0,hy-.02,hz+.098),.001,.002]],q=>cb.clone().multiplyScalar(.8+.3*q),H,8);
 tube(b,[[V(0,hy-.014,hz+.02),.019,.012],[V(0,hy-.017,hz+.05),.013,.009],[V(0,hy-.02,hz+.078),.001,.002]],cb.clone().multiplyScalar(.7),[14],8);
 const ex=chick?.108:.0475,ey=hy+(chick?.02:.012),ez=hz-(chick?.0:.012),er=chick?.026:.0155;
 for(const sd of[1,-1]){ball(b,V(sd*(ex-.004),ey,ez),V(.012,er*1.35,er*1.45),chick?C('#c99a34'):skin,H,10,6);
  ball(b,V(sd*ex,ey,ez),V(er*.72,er,er),d=>{const f=d.x*sd;return f>.72?C('#050505'):f>.3?C(chick?'#1a1210':'#c8641a'):C('#2a0f08')},H,14,12);ball(b,V(sd*(ex+er*.1),ey,ez),V(er*.82,er*1.2,er*1.25),chick?C('#c99a34'):skin.clone().lerp(C('#d9a58c'),B.dk?0:.35),[13],10,8);
  ball(b,V(sd*(ex+er*.62),ey+er*.42,ez+er*.3),V(.003,.0035,.0035),C('#ffffff'),H,5,4);
  if(!chick){ball(b,V(sd*.043,hy-.014,hz-.045),V(.01,.017,.012),C(B.egg=='white'?'#efe6da':'#b8231a'),H,8,6);
   const wl=cock?.058:.032;ball(b,V(sd*.014,hy-.032-wl*.75,hz+.022),V(.0075,wl,.021+(cock?.006:0)),d=>red.clone().multiplyScalar(.85+d.y*.15),[15],9,8)}}
 if(!chick){const k=cock?1.75:1,sh=new T.Shape(),z0=-.075*k*.8,z1=.03;sh.moveTo(z1+.012,-.012);const pk=[[.02,.024],[.0,.042],[-.022,.052],[-.045,.05],[-.066,.038]];sh.lineTo(z1+.01,.008*k);
  pk.forEach(([z,y],i)=>{sh.lineTo((z+.008)*k*.9,y*.52*k);sh.quadraticCurveTo(z*k*.9,y*1.05*k,(z-.007)*k*.9,y*k);sh.lineTo((z-.013)*k*.9,y*.5*k)});sh.quadraticCurveTo(z0-.02,.02*k,z0-.004,-.02);sh.lineTo(z1+.012,-.012);
  const g=new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:4}),p=g.attributes.position,n=g.attributes.normal,s=b.p.length/3;
  for(let i=0;i<p.count;i++)b.v(V(p.getZ(i)-.004+Math.sin(p.getX(i)*40)*.004,hy+.044+p.getY(i),hz-.01+p.getX(i)),V(n.getZ(i),n.getY(i),n.getX(i)),red.clone().multiplyScalar(.8+p.getY(i)*5),[15]);
  for(let i=0;i<p.count;i+=3)b.i.push(s+i,s+i+2,s+i+1)}
 // legs
 for(const sd of[1,-1]){const x=sd*R.hipX,th=sd>0?7:10,hk=R.hock,an=R.ankle,h=R.hip;
  const pts=[[V(x*.95,h.y+.07,.02),chick?.05:.07,.095],[V(x,h.y-.02,-.01),chick?.045:.068,.088],[V(x,lerp(h.y,hk.y,.62),-.06),.042,.052],[V(x,hk.y+.015,hk.z+.008),.017,.019]];
  tube(b,pts,chick?C(B.dk?'#1a1820':'#f2b830'):base.clone().multiplyScalar(.8),[th],10);
  yield;const fr=detail?7:far?0:3;for(let a=0;a<fr;a++)for(let j=0;j<8;j++){const f=a/fr*.86,q=(j+(a%2)*.5)/8*6.283,p=pts[0][0].clone().lerp(pts[3][0],f),r=lerp(.07,.02,f)*(chick?.75:1);
    const n=V(Math.cos(q),.1,Math.sin(q)).normalize();feather(b,p.addScaledVector(n,r),V(0,-1,-.3),n,.075*(1-f*.35),.05*(1-f*.4)*(detail?1:1.5),.1,.05,col('fluff'),[th])}
  const lc=q=>yel.clone().multiplyScalar(.82+.18*Math.sin(q*60));const r0=chick?.013:cock?.0155:.0135;
  tube(b,[[V(x,hk.y+.03,hk.z+.012),r0*1.1],[V(x,hk.y,hk.z),r0*1.35],[V(x,lerp(hk.y,an.y,.3),lerp(hk.z,an.z,.3)),r0],[V(x,lerp(hk.y,an.y,.65),lerp(hk.z,an.z,.65)),r0*.95],[V(x,an.y,an.z),r0*1.25]],lc,[th+1],8);
  if(cock)tube(b,[[V(x-sd*.005,.1,-.045),.008],[V(x-sd*.02,.105,-.085),.001]],cb,[th+1],6);
  for(const[ang,L]of[[-.5,.105],[0,.13],[.5,.105],[Math.PI-.25*sd,.055]]){const dx=Math.sin(ang),dz=Math.cos(ang),q=(f,y)=>V(x+dx*L*f,y,an.z+dz*L*f);
   tube(b,[[q(0,an.y),r0*.95],[q(.35,.022),r0*.72],[q(.7,.015),r0*.68],[q(.85,.013),r0*.5]],lc,[th+2],6);tube(b,[[q(.84,.014),r0*.42],[q(1.05,.003),.0015]],C('#6b5a3a'),[th+2],5)}}
 yield;return b.geo()}
let mat;export function chickenMat(){if(mat)return mat;const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);
 for(let i=0;i<150;i++){const y=i/150*150-10;for(const s of[-1,1]){x.strokeStyle=`rgba(0,0,0,${.05+Math.random()*.2})`;x.lineWidth=1;x.beginPath();x.moveTo(60,y);x.lineTo(60+s*58,y-24);x.stroke()}}
 x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=2.5;x.beginPath();x.moveTo(60,0);x.lineTo(60,128);x.stroke();x.fillStyle='#fff';x.fillRect(120,0,8,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;mat=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:.66,metalness:0,side:T.DoubleSide});mat.onBeforeCompile=rim;return mat}
const rim=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6)*.34*hemisphereLights[0].skyColor;\n#include <opaque_fragment>')};
const cache={};export const geoFor=(b,k,d)=>cache[b+k+d]??=fin(buildGen(b,k,d));const bGen=function*(b,k,d){return cache[b+k+d]??=yield* buildGen(b,k,d)};export const warmB=(b,k,d)=>later('b'+b+k+d,()=>bGen(b,k,d))
const TAU=Math.PI*2,D=(a,b)=>Math.atan2(b.z-a.z,a.y-b.y);
export class Bird{
 constructor(breed,kind){this.breed=breed;this.kind=kind;const R=this.R=rig(kind),bn=this.b=Array.from({length:16},()=>new T.Bone());
  this.mesh=new T.SkinnedMesh(geoFor(breed,kind,0),chickenMat().clone());this.mesh.material.onBeforeCompile=rim;{const v=.9+Math.random()*.16;this.mesh.material.color.setRGB(v*(.98+Math.random()*.05),v,v*(.95+Math.random()*.06))}this.teen=1;this.bl=1+Math.random()*4;this.mv=0;this.tr=0;this.wb=0;this.wv=0;this.sd=Math.random()<.5?1:-1;const put=(i,p,par,pp)=>{bn[i].position.copy(p).sub(pp);par.add(bn[i])},O=V(0,0,0),h=R.hip;
  put(0,h,this.mesh,O);put(1,R.n1,bn[0],h);put(2,R.n2,bn[1],R.n1);put(3,R.hd,bn[2],R.n2);put(4,R.wing,bn[0],h);put(5,V(-R.wing.x,R.wing.y,R.wing.z),bn[0],h);put(6,R.tail,bn[0],h);put(13,R.lid,bn[3],R.hd);put(14,R.jaw,bn[3],R.hd);put(15,R.comb,bn[3],R.hd);
  for(const[i,s]of[[7,1],[10,-1]]){const x=s*R.hipX,X=p=>V(x,p.y,p.z);put(i,X(h),bn[0],h);put(i+1,X(R.hock),bn[i],X(h));put(i+2,X(R.ankle),bn[i+1],X(R.hock))}
  this.mesh.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(bn));this.mesh.boundingSphere=new T.Sphere(V(0,.5,0),1.1);this.mesh.castShadow=this.mesh.receiveShadow=true;
  this.L1=R.hip.distanceTo(R.hock);this.L2=R.hock.distanceTo(R.ankle);this.a1=D(R.hip,R.hock);this.a2=D(R.hock,R.ankle);
  this.ph=Math.random();this.s={peck:0,sit:0,yaw:0,pitch:0,flap:0,preen:0,sleep:0,crow:0,dust:0,alert:0,scratch:0,roll:0,stretch:0,shake:0,sun:0,jaw:0,tuck:0,fluff:0};this.want={...this.s};this.t=Math.random()*9;this.lod=0}
 setLod(d,now){if(d==this.lod)return;if(!now&&!cache[this.breed+this.kind+d])return warmB(this.breed,this.kind,d);this.lod=d;this.mesh.geometry=geoFor(this.breed,this.kind,d)}
 pose(dt,speed){ // speed in model units per second, with the size it is drawn at taken out, so planted feet stay planted
  const s=this.s,w=this.want,b=this.b,R=this.R;this.t+=dt;const t=this.t,chick=this.kind=='chick';
  for(const k in s)s[k]+=(w[k]-s[k])*Math.min(1,dt*(k=='peck'?14:k=='jaw'?22:k=='shake'?12:k=='yaw'||k=='pitch'?11:k=='flap'?9:4.5));
  const yw=this.mesh.rotation.y;let dy_=yw-(this.yw??yw);dy_=((dy_+Math.PI*3)%TAU)-Math.PI;this.yw=yw;this.tr+=((dt>0?Math.min(4,Math.abs(dy_)/dt):0)-this.tr)*Math.min(1,dt*8);
  this.mv+=(Math.min(1,speed/.16)-this.mv)*Math.min(1,dt*9);const mv=this.mv,lift=Math.max(mv,Math.min(1,this.tr*.7)*(1-s.sit)),run=clamp((speed-2)/3,0,1),st=lerp(.27*clamp(.3+speed*1.1,0,1),.52,run)*(chick?.8:1);
  this.ph=(this.ph+dt*(.56*speed/st*Math.min(1,mv*1.2)+Math.min(1.9,this.tr*.75)*(1-mv)))%1;
  const p2=(this.ph*2)%1,o=(p2<.68?lerp(1,-1,p2/.68):lerp(-1,1,(p2-.68)/.32))*mv*(1-s.peck),rs=1.7+(chick?1.6:0)+run*3,br=Math.sin(t*(s.sleep>.4?1.25:rs)),ba=.008+.013*s.sleep+.008*s.sit;
  const shk=s.shake*Math.sin(t*41),pitch=s.peck*.56-s.crow*.38-s.alert*.14+run*.2-s.sit*.05-s.stretch*-.12;
  const by=R.hip.y-.018-s.sit*.27-s.peck*.03+Math.abs(Math.sin(this.ph*TAU))*.018*mv+br*.005*(1-mv)+s.alert*.012-s.tuck*.03;
  const pf=1+br*ba+s.fluff*.075+s.shake*.05;b[0].scale.set(pf,1+(pf-1)*.7,1);
  b[0].position.y=by;b[0].rotation.set(pitch,Math.sin(this.ph*TAU)*.05*mv+shk*.1,Math.sin(this.ph*TAU)*.055*mv+s.roll+s.dust*Math.sin(t*9)*.28+shk*.12+s.stretch*this.sd*.16+s.sun*.42*this.sd);
  const py=s.preen*1.25,sl=s.sleep;
  b[1].rotation.set(s.peck*1.02+o*.24+run*.3-s.crow*.05-s.alert*.1+s.preen*.1-sl*.55+s.stretch*.25,py+s.yaw*.3-shk*.12,0);
  b[2].rotation.set(s.peck*.5-o*.06+s.preen*.9-s.crow*.15+sl*.2,py*.7+s.yaw*.35,0);
  b[3].rotation.set(-s.peck*.52-o*.18-pitch*(1-s.peck)*.8-run*.3+s.pitch-s.crow*.55+s.preen*.5+(s.preen>.4?Math.sin(t*15)*.1:0)+sl*.75,s.yaw*.6+py*.35-shk*.35,s.yaw*.12+shk*.25);
  const fl=s.flap*Math.sin(t*26),wd=s.dust*Math.sin(t*17)*.5,sL=s.stretch*(this.sd>0?1:0)+s.sun*(this.sd>0?.75:0),sR=s.stretch*(this.sd>0?0:1)+s.sun*(this.sd>0?0:.75),rw=run*.16+Math.abs(shk)*.35;
  b[4].rotation.set(sL*.35,s.flap*.35+sL*.75,s.flap*.95+fl*.75+Math.abs(wd)+s.sit*.04+rw+sL*.95);b[5].rotation.set(sR*.35,-s.flap*.35-sR*.75,-s.flap*.95-fl*.75-Math.abs(wd)-s.sit*.04-rw-sR*.95);
  const tn=this.teen;b[6].rotation.set(Math.sin(t*1.3)*.03-s.alert*.15+s.peck*.12+s.sit*.1+br*.012,Math.sin(this.ph*TAU)*.08*mv+shk*.4,0);b[6].scale.setScalar(lerp(.5,1,tn));b[3].scale.setScalar(lerp(chick?1.1:1.2,1,tn));
  // eyes, beak, and a comb that wobbles when the head moves
  this.bl-=dt;if(this.bl<-.13)this.bl=1.4+Math.random()*4.5;const ld=Math.max(sl>.45?1:0,this.bl<0?1:0,s.dust*.6);this.ld=(this.ld||0)+(ld-(this.ld||0))*Math.min(1,dt*30);b[13].scale.setScalar(.55+.45*this.ld);
  b[14].rotation.x=s.jaw*.5+(s.crow>.4?.42:0)+(s.peck>.5?Math.max(0,Math.sin(t*20))*.22:0);
  const hv=b[1].rotation.x+b[2].rotation.x+b[3].rotation.y;this.wv+=((hv-(this.hv??hv))*-9-this.wb*190-this.wv*9)*Math.min(.03,dt);this.hv=hv;this.wb=clamp(this.wb+this.wv*Math.min(.03,dt)*3,-.35,.35);b[15].rotation.set(this.wb*.7,0,this.wb+shk*.3);b[15].scale.setScalar(lerp(.3,1,tn));
  for(const[i,off,sd]of[[7,0,1],[10,.5,-1]]){let p=(this.ph+off)%1,z,y=0,tp=0;if(p<.56)z=lerp(st/2,-st/2,p/.56);else{const f=(p-.56)/.44;z=lerp(-st/2,st/2,f*f*(3-2*f));y=Math.sin(f*Math.PI)*(.03+.045*Math.min(1,speed*2)+run*.07);tp=Math.sin(f*Math.PI)*.8}
   z*=mv;y*=lift;tp*=lift;if(s.scratch>.05&&i==(Math.floor(t*.7)%2?7:10)){const q=(t*2.6)%1;z+=s.scratch*lerp(.14,-.18,q);y+=s.scratch*(q<.3?.07:.012);tp+=.3*s.scratch}
   if(sd==this.sd){z-=s.stretch*.2;y+=s.stretch*.05;tp+=s.stretch*.9}if(s.tuck>.02){y+=s.tuck*.13;z-=s.tuck*.05;tp+=s.tuck*.9}if(s.dust>.1){z+=s.dust*Math.sin(t*11+off*6)*.05}
   z+=R.ankle.z+s.sit*.05;y+=R.ankle.y;const hz=R.hip.z,dy=by-y,dz=z-hz,d=clamp(Math.hypot(dy,dz),Math.abs(this.L1-this.L2)+.02,this.L1+this.L2-.002),aD=Math.atan2(dz,dy);
   const A1=aD-Math.acos(clamp((this.L1**2+d*d-this.L2**2)/(2*this.L1*d),-1,1)),hky=by-Math.cos(A1)*this.L1,hkz=hz+Math.sin(A1)*this.L1,ty=by-Math.cos(aD)*d,tz=hz+Math.sin(aD)*d,A2=Math.atan2(tz-hkz,hky-ty);
   const r1=-(A1-this.a1),r2=-(A2-this.a2);b[i].rotation.x=r1-pitch;b[i+1].rotation.x=r2-r1;b[i+2].rotation.x=-r2+tp}
 }}
