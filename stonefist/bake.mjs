// Bakes the apes: signed-distance sculpt -> surface nets -> skin weights, fur maps, AO. Output: src/apes.js
import fs from 'fs';
const V=(x,y,z)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),nrm=a=>{const l=len(a)||1;return mul(a,1/l)};
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const D=nrm([.727,-.686,0]),N=[-.686,-.727,0];
const S=[.37,1.62,-.01],E=add(S,mul(D,.52)),W=add(E,mul(D,.51)),FA=add(W,mul(D,.135)),FB=add(FA,add(mul(D,.075),mul(N,.012)));
export const J={pelvis:[0,.92,0],spine:[0,1.12,-.02],chest:[0,1.38,-.02],neck:[0,1.72,.02],head:[0,1.84,.10],jaw:[0,1.845,.125],
 uarmL:S,farmL:E,handL:W,fAL:FA,fBL:FB,thighL:[.17,.88,0],shinL:[.23,.49,.05],footL:[.24,.10,-.02]};
const mir=p=>[-p[0],p[1],p[2]];
for(const k of Object.keys(J))if(k.endsWith('L'))J[k.slice(0,-1)+'R']=mir(J[k]);
const PAR={pelvis:null,spine:'pelvis',chest:'spine',neck:'chest',head:'neck',jaw:'head',uarm:'chest',farm:'uarm',hand:'farm',fA:'hand',fB:'fA',thigh:'pelvis',shin:'thigh',foot:'shin'};
const NAMES=['pelvis','spine','chest','neck','head','jaw','uarmL','farmL','handL','fAL','fBL','thighL','shinL','footL','uarmR','farmR','handR','fAR','fBR','thighR','shinR','footR'];
const parent=n=>{const s=/[LR]$/.test(n)?n.slice(-1):'',b=s?n.slice(0,-1):n,p=PAR[b];if(!p)return -1;return NAMES.indexOf(p+s)>=0?NAMES.indexOf(p+s):NAMES.indexOf(p)};
function build(o){
 const P=[],C=[];const HC=[0,1.93,.13];const h=(x,y,z)=>add(HC,mul([x,y,z],o.head));
 const cap=(bone,a,b,ra,rb,x={})=>P.push({t:0,bone,a,b,ra,rb,k:.05,R:.13,fur:.5,fl:nrm(sub(b,a)),...x});
 const ell=(bone,c,r,x={})=>P.push({t:1,bone,c,r,k:.06,R:.13,fur:.5,fl:[0,-1,-.15],...x});
 const both=f=>{f('L',p=>p);f('R',mir)};
 ell('pelvis',[0,.95,-.02],[.25,.19,.2]);
 ell('spine',[0,1.16,.045*o.belly],[.285*o.belly,.25,.235*o.belly],{fur:.4,k:.1});
 ell('chest',[0,1.44,0],[.36*o.wide,.30,.245],{fur:.55,k:.1});
 ell('chest',[0,1.62,-.10],[.32*o.wide,.17,.17],{fur:.8,k:.1,fl:[0,-.6,-.6]});
 both((s,m)=>{
  ell('chest',m([.15*o.wide,1.50,.165]),[.165*o.wide,.125,.10],{fur:.1,k:.045});
  ell('chest',m([.27*o.wide,1.36,-.05]),[.13,.24,.17],{fur:.55,k:.08});
  cap('chest',[0,1.79,-.04],m([.31,1.68,-.04]),.12,.105,{fur:.8,k:.09,fl:m([.3,-.5,-.6])});
  ell('pelvis',m([.125,.87,-.09]),[.145,.15,.14],{k:.08});
  const u='uarm'+s,f='farm'+s,ha='hand'+s;const p=v=>m(v),al=t=>p(add(S,mul(D,t)));
  ell(u,p([.43,1.60,-.01]),[.165*o.arm,.175*o.arm,.165*o.arm],{fur:.75,k:.09,fl:m([.5,-.8,-.1])});
  cap(u,p(S),p(E),.13*o.arm,.098*o.arm,{fur:.6,k:.07});
  ell(u,m(add(add(S,mul(D,.24)),[0,0,.055])),[.10*o.arm,.10*o.arm,.085*o.arm],{fur:.5,k:.07,fl:m(D)});
  ell(u,m(add(add(S,mul(D,.27)),[0,0,-.06])),[.10*o.arm,.10*o.arm,.085*o.arm],{fur:.65,k:.07,fl:m(D)});
  cap(f,p(E),p(W),.10*o.arm,.068*o.arm,{fur:.95,k:.06});
  ell(f,m(add(E,mul(D,.15))),[.128*o.arm,.128*o.arm,.122*o.arm],{fur:.9,k:.08,fl:m(D)});
  // hand
  for(const z of[-.034,0,.034])cap(ha,m(add(W,[0,0,z*.6])),m(add(FA,[0,0,z*1.15])),.046,.040,{fur:.25,k:.03,R:.06});
  [-.056,-.019,.019,.055].forEach((z,i)=>{const L=[.88,1.03,1,.9][i],a=add(FA,[0,0,z]),b=add(add(a,mul(D,.078*L)),mul(N,.014)),c=add(add(b,mul(D,.068*L)),mul(N,.026));
   cap('fA'+s,m(a),m(b),.0275,.0245,{fur:0,k:.012,R:.035});cap('fB'+s,m(b),m(c),.0245,.020,{fur:0,k:.01,R:.03});
   P.push({t:1,bone:'fA'+s,c:m(add(a,mul(N,-.012))),r:[.026,.026,.024],k:.014,R:.03,fur:0,fl:m(D)})});
  cap(ha,m(add(add(W,mul(D,.03)),[0,0,.045])),m(add(add(W,mul(D,.10)),[0,0,.093])),.032,.024,{fur:0,k:.025,R:.03});
  cap(ha,m(add(add(W,mul(D,.10)),[0,0,.093])),m(add(add(add(W,mul(D,.155)),mul(N,.02)),[0,0,.10])),.024,.018,{fur:0,k:.012,R:.03});
  // leg
  cap('thigh'+s,m(J.thighL),m(J.shinL),.155,.10,{k:.08});ell('thigh'+s,m([.205,.70,.05]),[.115,.17,.115],{k:.08});
  cap('shin'+s,m(J.shinL),m([.24,.13,-.02]),.098,.062,{fur:.65,k:.06});ell('shin'+s,m([.235,.36,-.02]),[.09,.14,.095],{fur:.6,k:.07});
  cap('foot'+s,m([.235,.065,-.075]),m([.225,.05,.12]),.058,.042,{fur:.12,k:.04,R:.06});cap('foot'+s,m([.245,.065,-.06]),m([.285,.045,.11]),.055,.040,{fur:.12,k:.04,R:.06});
  [.215,.245,.275,.302].forEach((x,i)=>cap('foot'+s,m([x,.042,.12]),m([x*1.03,.03,.205-i*.014]),.024,.019,{fur:0,k:.012,R:.04}));
  cap('foot'+s,m([.20,.045,.03]),m([.155,.03,.125]),.03,.024,{fur:0,k:.02,R:.04});
 });
 cap('neck',[0,1.66,-.05],[0,1.87,.04],.18,.145,{fur:.8,k:.09,fl:[0,-.7,-.5]});
 // head
 const H=o.head,he=(c,r,x)=>ell('head',h(...c),mul(r,H),{k:.03,R:.05,fur:.45,fl:[0,-.35,-1],...x}),hc=(a,b,ra,rb,x)=>cap('head',h(...a),h(...b),ra*H,rb*H,{k:.02,R:.05,fur:0,fl:[0,-.3,-1],...x});
 he([0,.035,-.02],[.128,.14,.168],{k:.05});
 hc([0,.185*o.crest,-.035],[0,.11*o.crest,-.165],.05,.07,{k:.07,fur:.5});
 hc([-.074,.064,.126],[.074,.064,.126],.036,.036,{k:.026,fur:.05});
 both((s,m)=>{hc(m([.04,.060,.142]),m([.108,.034,.098]),.028,.024,{k:.018});
  he(m([.080,-.040,.098]),[.048,.045,.052],{fur:.05,k:.04});
  he(m([.098,-.085,.012]),[.052,.09,.088],{fur:.7,k:.05,fl:m([.1,-.9,-.5])});
  he(m([.035,-.040,.186]),[.036,.027,.030],{fur:0,k:.014});
  he(m([.146,.005,-.015]),[.013,.032,.025],{fur:0,k:.01,R:.02});
  cap('jaw',h(...m([.088,-.115,.0])),h(...m([.052,-.178,.135])),.040*H,.034*H,{fur:.45,k:.03,R:.022,fl:[0,-.7,-.7]});
 });
 hc([0,.045,.138],[0,-.025,.186],.020,.026,{k:.02});
 he([0,-.090,.128],[.090,.052,.088],{fur:0,k:.03});
 he([0,-.104,.170],[.068,.034,.050],{fur:0,k:.02});
 P.push({t:1,bone:'jaw',c:h(0,-.186,.135),r:mul([.066,.032,.062],H),k:.018,R:.022,fur:.15,fl:[0,-.7,-.7]});
 P.push({t:1,bone:'jaw',c:h(0,-.170,.176),r:mul([.054,.024,.032],H),k:.014,R:.018,fur:0,fl:[0,-.7,-.7]});
 both((s,m)=>{C.push({c:h(...m([.047,.020,.172])),r:mul([.029,.021,.040],H),k:.014});C.push({c:h(...m([.031,-.050,.218])),r:mul([.0155,.011,.020],H),k:.006})});
 const mouth={c:h(0,-.146,.135),r:mul([.072,.0085,.105],H),k:.005};C.push(mouth);
 const Q=P.map(p=>({...p,bi:NAMES.indexOf(p.bone)}));
 const pd=(p,x,y,z)=>{if(p.t===0){const a=p.a,b=p.b,bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const q=cl((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return Math.hypot(px-bx*q,py-by*q,pz-bz*q)-(p.ra+(p.rb-p.ra)*q)}
  const c=p.c,r=p.r,px=x-c[0],py=y-c[1],pz=z-c[2],k0=Math.hypot(px/r[0],py/r[1],pz/r[2]),k1=Math.hypot(px/r[0]**2,py/r[1]**2,pz/r[2]**2);return k1<1e-6?-Math.min(...r):k0*(k0-1)/k1};
 const f=(x,y,z)=>{let d=1e3;for(const p of Q){const e=pd(p,x,y,z);if(e>d+p.k)continue;const q=Math.max(p.k-Math.abs(d-e),0)/p.k;d=Math.min(d,e)-q*q*p.k*.25}
  for(const c of C){const e=-pd({t:1,...c},x,y,z);if(e<d-c.k)continue;const q=Math.max(c.k-Math.abs(d-e),0)/c.k;d=Math.max(d,e)+q*q*c.k*.25}
  // muscle and wrinkle relief
  return d};
 const grad=(p,e=.004)=>nrm([f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)]);
 // regions
 const hd=p=>ss(0,1,0)||(p[1]-1.80)+(p[2]-.05)*.35; // >0 head
 const hn=p=>{const q=[Math.abs(p[0]),p[1],p[2]];return dot(sub(q,W),D)+.02}; // >0 hand
 const verts=[],tris=[];
 function net(lo,hi,c,keep){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/c)+1),nx=n[0],ny=n[1],nz=n[2],g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=f(lo[0]+i*c,lo[1]+j*c,lo[2]+k*c);
  const vi=new Int32Array(nx*ny*nz).fill(-1);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let s=[0,0,0],m=0;const q=[];for(let a=0;a<8;a++)q.push(g[id(i+(a&1),j+(a>>1&1),k+(a>>2))]);
   let neg=0;for(const v of q)if(v<0)neg++;if(neg===0||neg===8)continue;
   for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const u=q[a],v=q[a|b];if((u<0)!==(v<0)){const t=u/(u-v);s[0]+=(a&1)+(b===1?t:0);s[1]+=(a>>1&1)+(b===2?t:0);s[2]+=(a>>2)+(b===4?t:0);m++}}
   let p=[lo[0]+(i+s[0]/m)*c,lo[1]+(j+s[1]/m)*c,lo[2]+(k+s[2]/m)*c];for(let r=0;r<2;r++){const G=grad(p),d=cl(f(...p),-c*.4,c*.4);p=sub(p,mul(G,d))}
   vi[id(i,j,k)]=verts.length;verts.push(p)}
  const quad=(a,b,c2,d,flip)=>{if(a<0||b<0||c2<0||d<0)return;const m=mul(add(add(verts[a],verts[b]),add(verts[c2],verts[d])),.25);if(!keep(m,c))return;
   if(flip)tris.push([a,c2,b],[a,d,c2]);else tris.push([a,b,c2],[a,c2,d])};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=g[id(i,j,k)]<0;
   if(a!==(g[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!a);
   if(a!==(g[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!a);
   if(a!==(g[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!a)}}
 const c=o.cell;
 net([-1.45,-.05,-.5],[1.45,2.05,.6],c[0],(p,s)=>hd(p)<s*.6&&hn(p)<s*.6);
 net([-.32,1.55,-.35],[.32,2.32,.55],c[1],p=>hd(p)>0);
 for(const s of[1,-1]){const a=add(W,mul(D,-.1)),x=[a[0]*s,(W[0]+.42)*s].sort((p,q)=>p-q);net([x[0],W[1]-.42,-.2],[x[1],W[1]+.17,.2],c[2],p=>hn(p)>0&&Math.sign(p[0])===s)}
 // attributes
 const at=verts.map(p=>{const n=grad(p);const ds=Q.map(q=>pd(q,...p));let mn=1e9,mi=0;ds.forEach((d,i)=>{if(d<mn){mn=d;mi=i}});
  const w=new Map();let fu=0,fw=0,fl=[0,0,0];
  Q.forEach((q,i)=>{const R=Math.min(q.R,Q[mi].R),a=1-(ds[i]-mn)/R;if(a<=0)return;const v=a*a;w.set(q.bi,Math.max(w.get(q.bi)||0,v));fu+=q.fur*v*v;fw+=v*v;fl=add(fl,mul(q.fl,v*v))});
  let W4=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),t=W4.reduce((s,a)=>s+a[1],0);W4=W4.map(([b,v])=>[b,v/t]);while(W4.length<4)W4.push([0,0]);
  let fur=fu/fw;const q=mul(sub(p,HC),1/H);const main=Q[mi].bone;
  if(main==='head'||main==='jaw'){const face=ss(.03,.085,q[2]-Math.abs(q[0])*.55+.02)*(1-ss(.06,.10,q[1]-q[2]*.15));fur*=1-face}
  if(main==='chest'||main==='spine')fur*=1-.9*ss(.35,.75,n[2])*ss(1.18,1.36,p[1])*(1-ss(1.62,1.72,p[1]))*(1-ss(.24,.34,Math.abs(p[0])));
  if(/^hand/.test(main))fur*=ss(-.1,.5,-(n[0]*Math.sign(p[0])*N[0]+n[1]*N[1]));
  if(/^foot/.test(main))fur*=ss(.2,.7,n[1]);
  const up=ss(1.40,1.75,p[1]),bk=ss(.15,-.35,n[2]);
  const ax=Math.abs(p[0]);let mane=o.mane?Math.max((main==='head'?.5*ss(.075,.03,Math.abs(q[0]))*ss(.09,.15,q[1]+Math.max(0,-q[2])*.45):0),(/chest|neck|spine|pelvis/.test(main)?ss(.10+.16*ss(1.2,1.6,p[1]),.03,ax)*bk*ss(.85,1.0,p[1]):0))
   :(/chest|spine|pelvis/.test(main)?ss(.1,-.4,n[2])*ss(1.70,1.55,p[1]):/thigh/.test(main)?.5*ss(.1,-.4,n[2]):0);
  let ao=1,k=1;for(let i=1;i<=5;i++){const e=i*.022;ao-=(e-f(...add(p,mul(n,e))))*k*7;k*=.62}
  const md=pd({t:1,...mouth},...p);const mth=(main==='head'||main==='jaw')?ss(.004,-.0005,md)*ss(-.004,-.014,mn):0;
  fl=sub(fl,mul(n,dot(fl,n)));fl=nrm(fl);
  return{n,W4,m:[fur*(1-mth),mane,cl(ao,.12,1),mth],fl}});
 // split by dominant axis for strand mapping
 const map=new Map(),out=[],idx=[];
 for(const t of tris){let n=[0,0,0];for(const v of t)n=add(n,at[v].n);const a=n.map(Math.abs),ax=a[0]>a[1]?(a[0]>a[2]?0:2):(a[1]>a[2]?1:2);
  for(const v of t){const key=v*3+ax;let i=map.get(key);if(i===undefined){i=out.length;map.set(key,i);const p=verts[v];out.push({p,a:at[v],uv:ax===0?[p[2],p[1]]:ax===1?[p[0],p[2]]:[p[0],p[1]]})}idx.push(i)}}
 const nV=out.length,B=[];const q16=v=>Math.round(cl(v/2.5,-1,1)*32767),q8=v=>Math.round(cl(v,-1,1)*127),u8=v=>Math.round(cl(v)*255);
 const pos=new Int16Array(nV*3),nor=new Int8Array(nV*3),flo=new Int8Array(nV*3),si=new Uint8Array(nV*4),sw=new Uint8Array(nV*4),am=new Uint8Array(nV*4),uv=new Int16Array(nV*2);
 out.forEach((v,i)=>{for(let k=0;k<3;k++){pos[i*3+k]=q16(v.p[k]);nor[i*3+k]=q8(v.a.n[k]);flo[i*3+k]=q8(v.a.fl[k])}let s=0;for(let k=0;k<4;k++){si[i*4+k]=v.a.W4[k][0];const w=k?u8(v.a.W4[k][1]):0;sw[i*4+k]=w;s+=w;am[i*4+k]=u8(v.a.m[k])}sw[i*4]=255-Math.min(255,s);uv[i*2]=q16(v.uv[0]);uv[i*2+1]=q16(v.uv[1])});
 const b64=a=>Buffer.from(a.buffer).toString('base64');
 console.log(o.name,nV,'verts',idx.length/3,'tris');
 return{pos:b64(pos),nor:b64(nor),flo:b64(flo),si:b64(si),sw:b64(sw),am:b64(am),uv:b64(uv),idx:b64(nV>65535?new Uint32Array(idx):new Uint16Array(idx)),head:H,HC};
}
const hero=build({name:'hero',wide:1.06,arm:1.08,belly:.93,head:1.0,crest:.92,mane:1,cell:[.026,.0088,.0135]});
const rival=build({name:'rival',wide:.98,arm:.98,belly:1.12,head:1.04,crest:1.12,mane:0,cell:[.038,.0145,.021]});
fs.writeFileSync('src/apes.js','export default '+JSON.stringify({names:NAMES,parents:NAMES.map(parent),joints:NAMES.map(n=>J[n]),hero,rival}));
console.log((fs.statSync('src/apes.js').size/1024|0)+'KB');
