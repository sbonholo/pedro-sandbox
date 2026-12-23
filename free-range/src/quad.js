// Four-legged animals: cows, the fox and the farm dog share one skeleton and one walking brain.
import * as T from 'three'
import {Buf,tube,ball} from './chicken.js'
const {lerp,clamp}=T.MathUtils,V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),TAU=Math.PI*2
// bones: 0 body 1 neck 2 head | 3-5 front left 6-8 front right 9-11 back left 12-14 back right | 15 tail
const n3=(x,y,z)=>Math.sin(x*1.9+Math.sin(z*2.3+1)*1.4)*Math.cos(z*2.1+Math.sin(y*2.7)*1.2)+.55*Math.sin(x*4.3+z*3.7+y*5.1)+.25*Math.sin(x*11+y*9)*Math.cos(z*12)
export const COWS={holstein:{name:'Holstein',price:250,milk:26,body:'#f4f0e8',patch:'#17161a',nose:'#caa092'},jersey:{name:'Jersey',price:340,milk:34,body:'#b9763c',belly:'#e2c199',dark:'#5a3218',nose:'#2a211d'},swiss:{name:'Brown Swiss',price:460,milk:44,body:'#8d8073',belly:'#c9bfae',dark:'#4c4239',nose:'#2b2725'}}
const CW={S:[[-.88,1.13,.02,.02,0],[-.85,1.11,.14,.16,0],[-.76,1.08,.235,.25,0],[-.55,1.04,.285,.305,0],[-.25,.98,.315,.35,0],[.1,.97,.315,.36,0],[.4,1.0,.275,.35,0],[.58,1.05,.215,.31,.1],[.72,1.14,.155,.245,.5],[.86,1.25,.118,.185,1],[.97,1.34,.1,.15,1.5],[1.05,1.4,.1,.132,1.9],[1.14,1.39,.108,.128,2],[1.25,1.31,.09,.105,2],[1.37,1.21,.07,.083,2],[1.46,1.13,.074,.078,2],[1.52,1.08,.058,.058,2],[1.545,1.06,.01,.01,2]],
 body:1.0,neck:[1.12,.62],head:[1.4,1.04],F:{x:.16,z:.46,h:.86,ky:.45,kz:.49,ay:.09,az:.46,r:[.115,.07,.056,.04,.046]},B:{x:.17,z:-.6,h:.95,ky:.5,kz:-.74,ay:.09,az:-.66,r:[.15,.095,.052,.042,.048]},tail:[1.2,-.87],foot:'hoof',st:[.62,1.5],lie:.5,graze:[1.62,-.78,.06]}
const K9={S:[[-.41,.5,.01,.01,0],[-.385,.495,.065,.075,0],[-.3,.478,.1,.112,0],[-.1,.458,.1,.115,0],[.1,.445,.112,.142,0],[.23,.458,.105,.142,0],[.31,.505,.08,.108,.3],[.37,.575,.066,.083,1],[.42,.645,.066,.075,1.7],[.475,.675,.069,.07,2],[.54,.664,.054,.055,2],[.6,.64,.033,.036,2],[.67,.626,.025,.027,2],[.705,.62,.006,.006,2]],
 body:.46,neck:[.48,.28],head:[.65,.42],F:{x:.07,z:.2,h:.42,ky:.23,kz:.18,ay:.03,az:.2,r:[.055,.034,.026,.02,.024]},B:{x:.075,z:-.29,h:.45,ky:.19,kz:-.38,ay:.03,az:-.33,r:[.075,.05,.024,.02,.024]},tail:[.5,-.39],foot:'paw',st:[.34,.95],lie:.3,graze:[1.0,-.3,.12]}
// a calf is short, leggy and big-headed; a bull is heavy in the neck and shoulders
const CF={...CW,dz:-.2,S:CW.S.map(([z,y,a,b,w])=>z>.6?[z-.2,y,a*(w>1.6?1.04:.86),b*(w>1.6?1.04:.84),w]:[z*.86,y+.01,a*.72,b*.74,w]),neck:[1.12,.46],head:[1.4,.84],F:{...CW.F,x:.125,z:.38,kz:.41,az:.38,r:CW.F.r.map(r=>r*.84)},B:{...CW.B,x:.13,z:-.5,kz:-.64,az:-.56,r:CW.B.r.map(r=>r*.82)},tail:[1.17,-.74]}
const BL={...CW,S:CW.S.map(([z,y,a,b,w])=>z>.2&&w<1.7?[z,y+.03,a*1.24,b*1.13,w]:[z,y,a*1.04,b*1.02,w]),F:{...CW.F,x:.19,r:CW.F.r.map(r=>r*1.15)},B:{...CW.B,r:CW.B.r.map(r=>r*1.08)}}
const SPEC={cow:CW,calf:CF,bull:BL,fox:K9,dog:K9}
function build(kind,va){const sp=SPEC[kind],b=new Buf(),S=sp.S,N=S.length-1,cow=kind=='cow'||kind=='calf'||kind=='bull',dz=sp.dz||0,o={x:va*7.3+1,z:va*3.1};
 const cs=(t,i)=>{const s=clamp(t,0,1)*N,k=Math.min(N-1,Math.floor(s)),f=s-k,a=S[Math.max(0,k-1)][i],p=S[k][i],q=S[k+1][i],d=S[Math.min(N,k+2)][i];return i==4?lerp(p,q,f):.5*((2*p)+(-a+q)*f+(2*a-5*p+4*q-d)*f*f+(-a+3*p-3*q+d)*f*f*f)};
 const B=cow?COWS[['holstein','jersey','swiss'][va%3]]:null,c1=C(cow?B.body:kind=='fox'?'#c4591c':'#1b1a1d'),wt=C(cow?'#f4f0e8':'#f6f1e8');
 const col=(p,n,w)=>{let c=c1.clone();const g=.93+.07*Math.sin(p.x*61+p.z*83)*Math.sin(p.y*71);
  if(cow){if(B.patch){let v=n3((p.x+o.x)*1.25,p.y,(p.z+o.z)*1.45)+(p.y-1)*.7;if(w>1.6)v=Math.abs(p.x)<.034+Math.max(0,1.36-p.y)*.1?-1:p.z-dz<1.47?1:-1;c.lerp(C(B.patch),T.MathUtils.smoothstep(v,.12,.24))}else{c.lerp(C(B.belly),clamp(-n.y*.9-.1,0,.8));c.lerp(C(B.dark),clamp((w-.6)*.35,0,.5)+clamp(n.y*.35,0,.3))}
   if(p.z-dz>1.44)c=C(B.nose).lerp(C(B.belly||B.nose),p.z-dz<1.47?.7:0);if(n.y<-.55&&w<.1&&p.z<0&&p.z>-.55&&!B.patch)c.lerp(C('#dca994'),.3)}
  else if(kind=='fox'){if(n.y<-.3&&w<2)c.lerp(wt,.9);if(w>=1.7&&(p.y<.655||(p.z>.5&&n.y<.35&&Math.abs(n.x)>.35)))c.lerp(wt,.92);if(n.y>.6&&w<1)c.multiplyScalar(.82)}
  else{if(w>.25&&w<1.35)c=wt.clone();if(p.z>.16&&n.y<-.05&&w<.4)c=wt.clone();if(w>=1.7&&(Math.abs(p.x)<.014+(p.z-.45)*.05||p.z>.61))c=wt.clone()}
  return c.multiplyScalar(g)};
 const rows=cow?76:46,seg=cow?36:22,ids=[];for(let k=0;k<=rows;k++){const t=k/rows,P=V(0,cs(t,1),cs(t,0)),q0=Math.max(0,t-.012),q1=Math.min(1,t+.012),T_=V(0,cs(q1,1)-cs(q0,1),cs(q1,0)-cs(q0,0)).normalize(),U=V(0,T_.z,-T_.y),rx=Math.max(.004,cs(t,2)),ry=Math.max(.004,cs(t,3)),w=clamp(cs(t,4),0,2),bk=Math.min(1,Math.floor(w)),r=[];
  for(let j=0;j<=seg;j++){const a=j/seg*TAU,c=Math.cos(a),s=Math.sin(a),e=cow&&w<.2?.86:1,cx=Math.sign(c)*Math.abs(c)**e,sy=Math.sign(s)*Math.abs(s)**e;let y=sy*ry;if(cow&&w<.1&&s>.6&&Math.abs(c)<.25)y+=.014*(1-Math.abs(c)*4);const p=P.clone().add(V(cx*rx,0,0)).addScaledVector(U,y),n=V(c/rx,0,0).addScaledVector(U,s/ry).normalize();r.push(b.v(p,n,col(p,n,w),[bk,bk+1,1-(w-bk)]))}ids.push(r)}
 for(let k=0;k<rows;k++)for(let j=0;j<seg;j++){const a=ids[k],c=ids[k+1];b.i.push(a[j],c[j],a[j+1],a[j+1],c[j],c[j+1])}
 const H=[2],leg=(L,i,sd,front)=>{const x=sd*L.x,r=L.r,lc=t=>p=>0;const cc=(y)=>{const p=V(x+sd*r[0],y,L.z);if(cow){if(B.patch){const v=y<L.ky+.08?-1:n3((p.x+o.x)*1.25,y,(L.z+o.z)*1.45);return c1.clone().lerp(C(B.patch),T.MathUtils.smoothstep(v,.12,.24))}return c1.clone().lerp(C(B.dark),y<L.ky?.35:.05)}return kind=='fox'?(y<L.ky+.02?C('#1d1614'):c1.clone()):(y<L.ky+(front?.06:-.02)?wt.clone():c1.clone())};
  const top=L.h+(cow?.12:.05),pts=[[V(x*.8,top,L.z),r[0]*.8,r[0]*1.25],[V(x,L.h-.02,L.z),r[0],r[0]*1.35],[V(x,lerp(L.h,L.ky,.55),lerp(L.z,L.kz,.55)),r[1],r[1]*1.2]];
  tube(b,[...pts,[V(x,L.ky+.02,L.kz),r[2],r[2]*1.1]],k=>cc(lerp(top,L.ky,k)),[i],12);const m=L.ky-L.ay;
  tube(b,[[V(x,L.ky+.05,L.kz),r[2]*.95,r[2]*1.05],[V(x,L.ky,L.kz),r[2]*1.04,r[2]*1.12],[V(x,L.ky-m*.35,lerp(L.kz,L.az,.35)),r[3]*1.05],[V(x,L.ky-m*.75,lerp(L.kz,L.az,.75)),r[3]],[V(x,L.ay+.01,L.az),r[4]]],k=>cc(lerp(L.ky,L.ay,k)-.02),[i+1],10);
  if(cow){for(const s of[-1,1])tube(b,[[V(x+s*.022,L.ay+.03,L.az+.005),.034,.04],[V(x+s*.024,.05,L.az+.02),.036,.05],[V(x+s*.024,0,L.az+.035),.038,.058],[V(x+s*.024,-.002,L.az+.035),.001]],C('#2c2622'),[i+2],8)}
  else{ball(b,V(x,.028,L.az+.025),V(.03,.026,.045),kind=='fox'?C('#1a1413'):wt,[i+2],10,7)}};
 leg(sp.F,3,1,1);leg(sp.F,6,-1,1);leg(sp.B,9,1,0);leg(sp.B,12,-1,0);
 const[ty,tz]=sp.tail;
 if(cow){tube(b,[[V(0,ty-.02,tz+.03),.03],[V(0,ty-.05,tz-.05),.026],[V(0,ty-.3,tz-.09),.017],[V(0,ty-.6,tz-.08),.013],[V(0,ty-.66,tz-.08),.028],[V(0,ty-.8,tz-.075),.034],[V(0,ty-.94,tz-.07),.004]],t=>t>.62?C(B.patch?'#efe9dd':'#2a1d15'):c1.clone().multiplyScalar(.95),[15],8);
  const pk=C('#e6b3a2'),h0=b.p.length/3;if(kind=='cow')ball(b,V(0,.655,-.4),V(.135,.12,.17),pk,[0],14,10);if(kind=='cow')for(const sx of[-1,1])for(const z of[-.32,-.46])tube(b,[[V(sx*.06,.6,z),.018],[V(sx*.063,.54,z),.016],[V(sx*.063,.515,z),.009]],pk.clone().multiplyScalar(.9),[0],7);
  for(const s of[-1,1]){tube(b,[[V(s*.08,1.42,1.05),.02,.014],[V(s*.15,1.42,1.02),.028,.05],[V(s*.22,1.4,1.0),.022,.055],[V(s*.285,1.375,.99),.004,.012]],t=>(B.patch?C(B.patch):c1.clone().multiplyScalar(.75)).lerp(C('#d9a796'),t>.3&&t<.8?.12:0),H,8);if(kind!='calf')tube(b,[[V(s*.055,1.49,1.08),.02],[V(s*.1,1.55,1.08),.016],[V(s*.125,1.61,1.1),.01],[V(s*.12,1.655,1.12),.002]],t=>C('#d8ccb4').lerp(C('#3b332b'),t*.8),H,7);
   ball(b,V(s*.098,1.325,1.2),V(.012,.026,.03),C(B.patch?'#17161a':'#3a2415'),H,10,7);ball(b,V(s*.101,1.325,1.203),V(.012,.02,.022),C('#0b0706'),H,12,9);ball(b,V(s*.112,1.334,1.211),V(.003,.005,.005),C('#fff'),H,5,4);ball(b,V(s*.038,1.115,1.507),V(.014,.017,.016),C('#1c1210'),H,8,6)}
  tube(b,[[V(-.05,1.055,1.46),.004],[V(0,1.03,1.49),.007],[V(.05,1.055,1.46),.004]],C('#3a2420'),H,5);if(dz)for(let k=h0;k<b.p.length/3;k++)b.p[k*3+2]+=dz}
 else{const fx=kind=='fox',r=fx?.058:.036,L=fx?.5:.4;tube(b,[[V(0,ty,tz+.03),r*.45],[V(0,ty-.03,tz-.06),r*.75],[V(0,ty-.1,tz-.18),r],[V(0,ty-.17,tz-.3),r*1.02],[V(0,ty-.22,tz-L*.86),r*.75],[V(0,ty-.23,tz-L),.004]],t=>(t>.74?wt.clone():c1.clone()).multiplyScalar(.94),[15],12);
  for(const s of[-1,1]){const eh=fx?.105:.075;tube(b,[[V(s*.043,.715,.455),.03,.02],[V(s*.05,.715+eh*.55,.45),.021,.012],[V(s*.054,.715+eh,fx?.452:.47),.002,.002]],t=>fx&&t>.5?C('#241815'):fx?c1:C('#1b1a1d'),H,7);
   ball(b,V(s*.05,.684,.548),V(.011,.0125,.0135),C(fx?'#b8741c':'#4a2a14'),H,10,8);ball(b,V(s*.0555,.684,.553),V(.007,.0085,.009),C('#070504'),H,8,6);ball(b,V(s*.0615,.688,.557),V(.0018,.0025,.0025),C('#fff'),H,5,4)}
  ball(b,V(0,.63,.704),V(.013,.011,.012),C('#0c0a0a'),H,9,7)}
 return b.geo()}
const cache={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide,envMapIntensity:.7});
const D=(ay,az,by,bz)=>Math.atan2(bz-az,ay-by);
export class Quad{constructor(kind,va=0){const sp=this.sp=SPEC[kind],bn=this.b=Array.from({length:16},()=>new T.Bone());this.mesh=new T.SkinnedMesh(cache[kind+va]??=build(kind,va),mat);const put=(i,p,q,pp)=>{bn[i].position.copy(p).sub(pp);q.add(bn[i])},O=V(0,0,0),b0=V(0,sp.body,0);
  put(0,b0,this.mesh,O);const nk=V(0,...sp.neck),hd=V(0,...sp.head);put(1,nk,bn[0],b0);put(2,hd,bn[1],nk);this.L=[];
  for(const[i,L,s]of[[3,sp.F,1],[6,sp.F,-1],[9,sp.B,1],[12,sp.B,-1]]){const x=s*L.x,h=V(x,L.h,L.z),k=V(x,L.ky,L.kz),a=V(x,L.ay,L.az);put(i,h,bn[0],b0);put(i+1,k,bn[i],h);put(i+2,a,bn[i+1],k);this.L.push({i,L,f:L===sp.F,l1:h.distanceTo(k),l2:k.distanceTo(a),a1:D(L.h,L.z,L.ky,L.kz),a2:D(L.ky,L.kz,L.ay,L.az)})}
  put(15,V(0,...sp.tail),bn[0],b0);this.mesh.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(bn));this.mesh.boundingSphere=new T.Sphere(V(0,sp.body,.2),sp.body*1.7);this.mesh.castShadow=this.mesh.receiveShadow=true;
  if(kind=='calf')bn[2].scale.setScalar(1.14);this.ph=Math.random();this.t=Math.random()*9;this.s={graze:0,lie:0,yaw:0,pitch:0,wag:0,crouch:0,chew:0,sit:0};this.want={...this.s}}
 pose(dt,v){const s=this.s,b=this.b,sp=this.sp;this.t+=dt;const t=this.t;for(const k in s)s[k]+=((this.want[k]||0)-s[k])*Math.min(1,dt*(k=='yaw'?5:3.2));
  const mv=Math.min(1,v/(sp.st[0]*.8)),run=clamp((v-sp.st[0]*2.4)/(sp.st[1]*2),0,1),st=lerp(sp.st[0],sp.st[1],run),du=lerp(.64,.45,run);this.ph=(this.ph+dt*v*du/st)%1;
  const lie=s.lie,drop=lie*sp.body*sp.lie+s.crouch*sp.body*.16+s.sit*sp.body*.13,bob=Math.sin(this.ph*TAU*2)*.012*sp.body*mv*(1+run*3),by=sp.body-drop+bob-.012*sp.body,pitch=s.graze*sp.graze[2]+Math.sin(this.ph*TAU)*.09*run-s.sit*.42;
  b[0].position.y=by;b[0].rotation.set(pitch,0,Math.sin(this.ph*TAU)*.025*mv+lie*.05);const gz=s.graze,ch=Math.sin(t*5)*.03*s.chew;
  b[1].rotation.set(gz*sp.graze[0]+Math.sin(this.ph*TAU*2)*.045*mv-s.crouch*-.35+lie*-.05+s.pitch*.5-pitch*.6*(1-gz),s.yaw*.5,0);b[2].rotation.set(gz*sp.graze[1]+ch-s.crouch*.3+s.pitch*.6,s.yaw*.6,s.chew*Math.sin(t*2.5)*.03);
  b[15].rotation.set(run*.9+s.crouch*.3+Math.sin(t*.9)*.05,0,Math.sin(t*(s.wag>.3?13:1.7))*(s.wag*.7+.22*Math.max(0,Math.sin(t*.37))));
  const off=run>.35?[0,.5,.5,0]:[.25,.75,0,.5];this.L.forEach((q,n)=>{const{L,i,f}=q;let p=(this.ph+off[n])%1,z,y=0,tp=0;if(p<du)z=lerp(st/2,-st/2,p/du);else{const e=(p-du)/(1-du);z=lerp(-st/2,st/2,e*e*(3-2*e));y=Math.sin(e*Math.PI)*sp.body*(.1+run*.14);tp=Math.sin(e*Math.PI)*.7}z*=mv;y*=mv;tp*=mv;
   z+=L.az+lie*(f?.12:.3)*sp.body+(f?0:s.sit*.1);y+=L.ay+lie*.02;const c=Math.cos(pitch),sn=Math.sin(pitch),ry=L.h-sp.body,hy=by+ry*c-L.z*sn,hz=ry*sn+L.z*c,dy=hy-y,dz=z-hz,d=clamp(Math.hypot(dy,dz),Math.abs(q.l1-q.l2)+.03,q.l1+q.l2-.003),aD=Math.atan2(dz,dy),e=Math.acos(clamp((q.l1**2+d*d-q.l2**2)/(2*q.l1*d),-1,1)),A1=f?aD+e:aD-e,ky=hy-Math.cos(A1)*q.l1,kz=hz+Math.sin(A1)*q.l1,A2=Math.atan2(hz+Math.sin(aD)*d-kz,ky-(hy-Math.cos(aD)*d)),r1=-(A1-q.a1),r2=-(A2-q.a2);b[i].rotation.x=r1-pitch;b[i+1].rotation.x=r2-r1;b[i+2].rotation.x=-r2+tp})}}
