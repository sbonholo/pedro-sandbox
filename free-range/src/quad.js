// Four-legged animals: cows, the fox and the farm dog share one skeleton and one walking brain.
import * as T from 'three'
import {Buf,tube,ball} from './chicken.js'
import {shape,skinGen,weighGen,fin,later} from './sdf.js'
const {lerp,clamp}=T.MathUtils,V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),TAU=Math.PI*2
// bones: 0 body 1 neck 2 head | 3-5 front left 6-8 front right 9-11 back left 12-14 back right | 15 tail 16-17 ears 18 eyelids 19 jaw 20 tail end
const n3=(x,y,z)=>Math.sin(x*1.9+Math.sin(z*2.3+1)*1.4)*Math.cos(z*2.1+Math.sin(y*2.7)*1.2)+.55*Math.sin(x*4.3+z*3.7+y*5.1)+.25*Math.sin(x*11+y*9)*Math.cos(z*12)
export const COWS={holstein:{name:'Holstein',price:250,milk:26,body:'#f4f0e8',patch:'#17161a',nose:'#caa092'},jersey:{name:'Jersey',price:340,milk:34,body:'#b9763c',belly:'#e2c199',dark:'#5a3218',nose:'#2a211d'},swiss:{name:'Brown Swiss',price:460,milk:44,body:'#8d8073',belly:'#c9bfae',dark:'#4c4239',nose:'#2b2725'}}
const CW={S:[[-.88,1.13,.02,.02,0],[-.85,1.11,.14,.16,0],[-.76,1.08,.235,.25,0],[-.55,1.04,.285,.305,0],[-.25,.98,.315,.35,0],[.1,.97,.315,.36,0],[.4,1.0,.275,.35,0],[.58,1.05,.215,.31,.1],[.72,1.14,.155,.245,.5],[.86,1.25,.118,.185,1],[.97,1.34,.1,.15,1.5],[1.05,1.4,.1,.132,1.9],[1.14,1.39,.108,.128,2],[1.25,1.31,.09,.105,2],[1.37,1.21,.07,.083,2],[1.46,1.13,.074,.078,2],[1.52,1.08,.058,.058,2],[1.545,1.06,.01,.01,2]],
 body:1.0,neck:[1.12,.62],head:[1.4,1.04],F:{x:.16,z:.46,h:.86,ky:.45,kz:.49,ay:.09,az:.46,r:[.115,.07,.056,.04,.046]},B:{x:.17,z:-.6,h:.95,ky:.5,kz:-.74,ay:.09,az:-.66,r:[.15,.095,.052,.042,.048]},tail:[1.2,-.87],ear:[.08,1.42,1.03],lid:[1.325,1.2],jaw:[1.13,1.2],tl2:.36,foot:'hoof',st:[.62,1.5],lie:.5,graze:[1.62,-.78,.06]}
const K9={S:[[-.41,.5,.01,.01,0],[-.385,.495,.065,.075,0],[-.3,.478,.1,.112,0],[-.1,.458,.1,.115,0],[.1,.445,.112,.142,0],[.23,.458,.105,.142,0],[.31,.505,.08,.108,.3],[.37,.575,.066,.083,1],[.42,.645,.066,.075,1.7],[.475,.675,.069,.07,2],[.54,.664,.054,.055,2],[.6,.64,.033,.036,2],[.67,.626,.025,.027,2],[.705,.62,.006,.006,2]],
 body:.46,neck:[.48,.28],head:[.65,.42],F:{x:.07,z:.2,h:.42,ky:.23,kz:.18,ay:.03,az:.2,r:[.055,.034,.026,.02,.024]},B:{x:.075,z:-.29,h:.45,ky:.19,kz:-.38,ay:.03,az:-.33,r:[.075,.05,.024,.02,.024]},tail:[.5,-.39],ear:[.045,.715,.455],lid:[.684,.548],jaw:[.63,.5],tl2:.12,foot:'paw',st:[.34,.95],lie:.3,graze:[1.0,-.3,.12]}
// a calf is short, leggy and big-headed; a bull is heavy in the neck and shoulders
const CF={...CW,dz:-.2,S:CW.S.map(([z,y,a,b,w])=>z>.6?[z-.2,y,a*(w>1.6?1.04:.86),b*(w>1.6?1.04:.84),w]:[z*.86,y+.01,a*.72,b*.74,w]),neck:[1.12,.46],head:[1.4,.84],F:{...CW.F,x:.125,z:.38,kz:.41,az:.38,r:CW.F.r.map(r=>r*.84)},B:{...CW.B,x:.13,z:-.5,kz:-.64,az:-.56,r:CW.B.r.map(r=>r*.82)},tail:[1.17,-.74]}
const BL={...CW,S:CW.S.map(([z,y,a,b,w])=>z>.2&&w<1.7?[z,y+.03,a*1.24,b*1.13,w]:[z,y,a*1.04,b*1.02,w]),F:{...CW.F,x:.19,r:CW.F.r.map(r=>r*1.15)},B:{...CW.B,r:CW.B.r.map(r=>r*1.08)}}
// a cat is a slim dog with a short face, a round head and a long tail
const CT={...K9,S:K9.S.map(([z,y,a,b,w])=>z>.5?[.5+(z-.5)*.42,y-.004,a*(w>1.9?1.02:1),b*1.02,w]:w>1.2?[z,y,a*1.02,b*.98,w]:[z,y,a*.8,b*.78,w]),F:{...K9.F,x:.055,r:K9.F.r.map(r=>r*.78)},B:{...K9.B,x:.06,r:K9.B.r.map(r=>r*.78)},lid:[.68,.49],jaw:[.63,.48],lie:.42}
export const CATS=[['#c8722c','#7e3c12'],['#7d7f86','#43454c'],['#17161a','#17161a']]
const SPEC={cow:CW,calf:CF,bull:BL,fox:K9,dog:K9,cat:CT}
// a thin cupped leaf with a front and a back, for ears
function leaf(b,root,dir,wide,len,w,o){const nrm=dir.clone().cross(wide).normalize(),nu=8,nv=6,th=o.th||.006;for(const side of[1,-1]){const id=[];for(let i=0;i<=nu;i++){const u=i/nu,rw=[];for(let j=0;j<=nv;j++){const v=j/nv*2-1,ww=w*o.shape(u),cp=(o.cup||0)*v*v*ww;
   const p=root.clone().addScaledVector(dir,len*u).addScaledVector(wide,ww*v).addScaledVector(nrm,side*th*(1-u*.6)*(1-v*v*.85)+cp);if(o.bend)p.addScaledVector(o.bend,u*u);
   const n=nrm.clone().multiplyScalar(side).addScaledVector(wide,-v*.5*side*(o.cup?1:0)).normalize(),e=Math.max(Math.abs(v),u>.82?1:0,u<.08?1:0);rw.push(b.v(p,n,side>0?o.out.clone().lerp(o.inn,sst(.85,.45,e)):o.out,o.bone))}id.push(rw)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const A=id[i],B=id[i+1];b.i.push(A[j],B[j],A[j+1],A[j+1],B[j],B[j+1])}}}
// the point where a ray from p along d leaves the skin
const onSkin=(M,p,d,rad=.03)=>{let best=-1e9;for(let i=0;i<M.n;i++){const x=M.pos[i*3]-p.x,y=M.pos[i*3+1]-p.y,z=M.pos[i*3+2]-p.z,t=x*d.x+y*d.y+z*d.z;if(t>best&&x*x+y*y+z*z-t*t<rad*rad)best=t}return p.clone().addScaledVector(d,best>-1e8?best:0)}
// ---------- sculpted bodies
const MB=b=>b>=3&&b<=8?(b<6?b+3:b-3):b>=9&&b<=14?(b<12?b+3:b-3):b==16?17:b==17?16:b,mirB=bn=>typeof bn=='number'?MB(bn):Array.isArray(bn)?bn.map(([b,w])=>[MB(b),w]):{...bn,a:MB(bn.a),b:MB(bn.b)}
const soft=list=>{const P=[];for(const o of list){P.push(shape(o));if(o.m)P.push(shape({...o,a:[-o.a[0],o.a[1],o.a[2]],b:o.b&&[-o.b[0],o.b[1],o.b[2]],bn:mirB(o.bn??0)}))}return P}
const sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function bovine(kind,sp){const L=[],calf=kind=='calf',bull=kind=='bull',zs=calf?.86:1,ws=calf?.74:bull?1.12:1,hs=calf?.76:bull?1.05:1,ls=calf?.8:bull?1.13:1,F=sp.F,B=sp.B;
 const ell=(c,r,bn=0,o)=>L.push({a:c,ra:r,bn,...o}),seg=(a,b,ra,rb,bn=0,o)=>L.push({a,b,ra,rb,bn,...o}),ty=y=>1+(y-1)*hs+(calf?.01:0),tp=(x,y,z)=>[x*ws,ty(y),z*zs],tr=(rx,ry,rz)=>[rx*ws,ry*hs,rz*zs];
 ell(tp(0,.95,-.13),tr(.33,.375,.52));ell(tp(0,.975,.33),tr(.255,.365,.31));                       // barrel, chest
 seg(tp(0,1.28,.46),tp(0,1.262,-.76),[.08*ws,.066],[.075*ws,.06],0,{k:1.3});                        // spine
 ell(tp(0,1.075,-.62),tr(.25,.25,.3));ell(tp(.2,1.262,-.5),[.058,.045,.085],0,{m:1,k:1.5});ell(tp(.105,1.2,-.9),[.048,.05,.055],0,{m:1,k:1.5}); // pelvis, hooks, pins
 ell(tp(0,.76,.5),tr(.125,.16,.17));                                                                // brisket
 ell(tp(.18,1,.42),tr(.085,.27,.17),[[0,.8],[3,.2]],{m:1});ell(tp(.185,.96,-.6),tr(.105,.28,.21),[[0,.8],[9,.2]],{m:1}); // shoulder, thigh
 if(kind=='cow')ell([0,.61,-.43],[.142,.125,.19],0,{tag:'ud'});
 if(bull){ell(tp(0,1.33,.42),tr(.14,.13,.24));ell([0,.65,-.28],[.045,.07,.055],0,{tag:'ud'})}
 const[ny,nz]=sp.neck,[hy,hz]=sp.head,nw=bull?1.32:calf?.9:1,nr={a:0,b:1,t0:.05,t1:.6};
 seg([0,ny-.04,nz-.05],[0,hy-.08,hz-.075],[.15*ws*nw,.275*hs*nw],[.093*nw,.15*nw],nr);
 if(!calf)seg([0,ny-.37*hs,nz+.02],[0,hy-.31,hz-.2],[.028*nw,.075],[.024,.05],nr,{k:1.2});          // dewlap
 // the head, measured along the face (s) and out from it (q)
 const hp=(s,q,x=0)=>[x,hy-.57*s+.82*q,hz+.82*s+.57*q],hr=-.6065,ms=calf?.86:1,hw=bull?1.1:1;
 seg(hp(.02,0),hp(.22,0),[.112*hw,.112],[.104*hw,.108],2,{tag:'hd'});seg(hp(.22,-.004),hp(.43*ms,-.008),[.1*hw,.105],[.074,.078],2,{tag:'hd'});
 ell(hp(.468*ms,-.012),[.077,.06,.056],2,{rot:hr,tag:'mz'});ell(hp(.2,-.07),[.092*hw,.08,.125],2,{rot:hr,tag:'hd'});
 seg(hp(.2,-.105),hp(.44*ms,-.068),[.06,.04],[.058,.033],[[19,.75],[2,.25]],{tag:'jw'});
 ell(hp(.15,.07,.078*hw),[.03,.02,.04],2,{rot:hr,m:1,k:1.6,tag:'hd'});ell(hp(-.005,.078),[.085*hw,.035,.045],2,{rot:hr,k:1.4,tag:'hd'});
 for(const[G,i,front]of[[F,3,1],[B,9,0]]){const x=G.x,r=(a,b)=>[a*ls,b*ls];
  const up={a:0,b:i,t0:.0,t1:.42};if(front){seg([x,G.h+.02,G.z],[x,G.ky+.04,G.kz],r(.07,.095),r(.046,.054),up,{m:1});ell([x,G.ky,G.kz+.004],[.05*ls,.062*ls,.056*ls],[[i,.5],[i+1,.5]],{m:1,k:1.3})}
  else{seg([x,G.h+.02,G.z+.03],[x,G.ky+.07,G.kz+.015],r(.088,.17),r(.047,.07),up,{m:1});ell([x,G.ky,G.kz],[.045*ls,.066*ls,.058*ls],[[i,.5],[i+1,.5]],{m:1,k:1.3});ell([x,G.ky+.045,G.kz-.045],[.03*ls,.05*ls,.032*ls],[[i,.6],[i+1,.4]],{m:1,k:1.5})}
  seg([x,G.ky-.045,G.kz+(front?0:.008)],[x,G.ay+.035,G.az],r(.036,.041),r(.035,.04),i+1,{m:1});ell([x,G.ay+.012,G.az-.004],[.044*ls,.046*ls,.05*ls],[[i+1,.5],[i+2,.5]],{m:1,k:1.3});
  seg([x,G.ay,G.az+.005],[x,.052,G.az+.034],r(.039,.04),r(.044,.047),i+2,{m:1})}
 return{L,box:[-.42*Math.max(1,ws),0,calf?-.95:-1.02,.42*Math.max(1,ws),1.66,calf?1.42:1.62],h:.025,k:30,hp,ms,hw,ls}}
const n3b=(x,y,z)=>Math.sin(x*1.9+Math.sin(z*2.3+1)*1.4)*Math.cos(z*2.1+Math.sin(y*2.7)*1.2)+.55*Math.sin(x*4.3+z*3.7+y*5.1)+.25*Math.sin(x*11+y*9)*Math.cos(z*12)
function* paintCow(kind,va,sp,M,W,D){const B=COWS[['holstein','jersey','swiss'][va%3]],o={x:va*7.3+1,z:va*3.1},[hy,hz]=sp.head,n=M.n,col=new Float32Array(n*3),c2=new Float32Array(n*3),pat=new Float32Array(n),c=new T.Color(),k=new T.Color(),F=sp.F,Bk=sp.B;
 const body=C(B.patch?'#f1ede4':B.body),belly=C(B.belly||'#fff'),dark=C(B.dark||'#000'),pink=C('#cf958a'),blk=C('#18171b'),nose=C(B.nose);
 for(let i=0;i<n;i++){if(i%700==0)yield;const x=M.pos[i*3],y=M.pos[i*3+1],z=M.pos[i*3+2],nyv=M.nor[i*3+1],hd=W.tg.hd[i]+W.tg.mz[i]+W.tg.jw[i],mz=W.tg.mz[i],ud=W.tg.ud[i],s=-(y-hy)*.57+(z-hz)*.82,front=z>0,G=front?F:Bk;let p=0;
  if(B.patch){c.copy(body);k.copy(blk);let v=n3b((x+o.x)*1.25,y,(z+o.z)*1.45)+(y-1)*.7;p=.5+(v-.18)*3;p=Math.min(p,.5+(y-(G.ky+.1))*5);
   {const ph=Math.min(1,.5+(Math.abs(x)-(.02+Math.max(0,s)*.12+(va%2)*.012))*14,.5-(s/D.ms-.37)*12);p=lerp(p,ph,clamp((hd-.15)/.7,0,1))}
   if(ud>.25)p=Math.min(p,.5-(ud-.25)*8);c.lerp(pink,Math.max(sst(.15,.45,mz)*sst(.41,.47,s/D.ms)*.95,sst(.2,.6,ud)));if(mz>.3&&s/D.ms>.44){const m=n3b(x*23+o.x,y*21,z*22);c.lerp(blk,sst(.5,.9,m)*.45)}}
  else{c.copy(body);c.lerp(belly,clamp(-nyv*.9-.15,0,.75)*(y<1?1:0));const dk=clamp(sst(.1,.5,hd)*.35+sst(.2,.75,z)*sst(1.25,.85,y)*.3+sst(G.ky+.12,G.ky-.1,y)*.5+sst(-.5,-.85,z)*.18+clamp(nyv*.25,0,.2),0,.75);c.lerp(dark,dk);
   if(va%3==2)c.lerp(belly,sst(1.2,1.3,y)*.25*(hd<.3?1:0));const ring=sst(.3,.42,s/D.ms)*sst(.35,.9,hd)*(1-sst(.5,.8,mz));c.lerp(belly,ring*.8);c.lerp(nose,sst(.15,.4,mz)*sst(.425,.475,s/D.ms));if(ud>.2)c.lerp(C('#d9a58e'),sst(.2,.6,ud)*.8);k.copy(c)}
  const jl=W.tg.jw[i],ml=clamp(1-Math.abs(jl-.42)/.07,0,1)*sst(.27,.34,s)*sst(.3,.6,hd);const g=1-ml*.5;col[i*3]=c.r*g;col[i*3+1]=c.g*g;col[i*3+2]=c.b*g;c2[i*3]=k.r;c2[i*3+1]=k.g;c2[i*3+2]=k.b;pat[i]=clamp(p,0,1)}
 // hard and thin parts
 yield;const b=new Buf(),H=[2],hp=D.hp,calf=kind=='calf',bull=kind=='bull',P3=a=>V(a[0],a[1],a[2]),earC=B.patch?blk:body.clone().lerp(dark,.45),ls=D.ls;
 for(const[G,i]of[[F,3],[F,6],[Bk,9],[Bk,12]]){const x=(i==3||i==9?1:-1)*G.x;for(const s of[-1,1]){tube(b,[[V(x+s*.02*ls,G.ay-.022,G.az+.012),.03*ls,.036*ls],[V(x+s*.023*ls,.05,G.az+.026),.033*ls,.047*ls],[V(x+s*.025*ls,.012,G.az+.04),.036*ls,.058*ls],[V(x+s*.025*ls,0,G.az+.04),.03*ls,.052*ls],[V(x+s*.025*ls,0,G.az+.04),.001]],t=>C('#3a322c').lerp(C('#17130f'),t),[i+2],10);
   ball(b,V(x+s*.024*ls,G.ay+.004,G.az-.05),V(.014*ls,.02*ls,.016*ls),C('#221c18'),[i+2],7,5)}}
 for(const s of[-1,1]){const er=[s>0?16:17];
  leaf(b,P3(hp(.035,-.012,s*.092*D.hw)),V(s,-.2,-.12).normalize(),V(0,s*.82,s*.57),.235,.068,{shape:u=>Math.sin(Math.min(1,u*1.12+.13)*Math.PI)**.6*(1-u*.2),cup:.28,bend:V(0,-.05,-.02),out:earC,inn:C('#d2a08c'),bone:er,th:.009});
  if(!calf)tube(b,[[P3(hp(-.02,.085,s*.065)),.024],[P3(hp(-.045,.115,s*(bull?.14:.115))),.019],[P3(hp(-.03,.165,s*(bull?.2:.15))),.012],[P3(hp(.01,.2,s*(bull?.21:.15))),.002]],t=>C('#d9cdb6').lerp(C('#2e2822'),t*t),H,8);
  const ey=onSkin(M,P3(hp(.178,.034,0)),V(s,0,0),.02).add(V(-s*.014,0,0));ball(b,ey,V(.026,.026,.026),d=>{const f=d.x*s;return f>.82?C('#050404'):f>.25?C('#2a1608'):C('#0d0907')},H,14,12);ball(b,ey.clone().add(V(s*.021,.012,.009)),V(.0045,.0055,.0055),C('#ffffff'),H,6,5);
  ball(b,ey.clone().add(V(s*.001,.001,0)),V(.0295,.03,.03),B.patch?blk:body.clone().lerp(dark,.5),[18],12,9);
  const dd=V(0,-.57,.82);ball(b,onSkin(M,P3(hp(.3,.006,s*.034)),dd,.012).addScaledVector(dd,-.006),V(.014,.017,.011),C('#150e0d'),H,8,6)}
 const[ty,tz]=sp.tail,sw=C(B.patch?'#efe9dd':'#241a14'),tc=B.patch?C('#eee9e0'):body.clone().multiplyScalar(.9);
 tube(b,[[V(0,ty-.02,tz+.05),.032],[V(0,ty-.06,tz-.05),.026],[V(0,ty-.3,tz-.09),.016],[V(0,ty-.6,tz-.08),.012]],tc,t=>[15,20,1-sst(.25,.55,t)],8);
 for(let j=0;j<7;j++){const a=j*.9,r=j?.016:0;tube(b,[[V(Math.cos(a)*r*.5,ty-.58,tz-.08+Math.sin(a)*r*.5),.014],[V(Math.cos(a)*r,ty-.7,tz-.08+Math.sin(a)*r),.02],[V(Math.cos(a)*r*1.5,ty-.83,tz-.075+Math.sin(a)*r*1.5),.014],[V(Math.cos(a)*r*1.8,ty-.95-(j%3)*.02,tz-.07+Math.sin(a)*r*1.8),.002]],sw,[20],6)}
 if(kind=='cow')for(const sx of[-1,1])for(const z of[-.35,-.5])tube(b,[[V(sx*.062,.53,z),.02],[V(sx*.065,.475,z),.016],[V(sx*.065,.448,z),.008]],C('#d19f8d'),[0],7);
 return{col,c2,pat,b}}
export const QD={k:1};
const shp={};function* shapeGen(kind,lod){if(shp[kind+lod])return shp[kind+lod];const sp=SPEC[kind],D=K9S.includes(kind)?canine(kind,sp):bovine(kind,sp),P=soft(D.L),M=yield* skinGen(P,D.box,D.h*(lod==2?3.1:lod?(D.h>.02?QD.k:1):1.85),D.k),tg={};for(const t of['hd','mz','jw','ud','ns','tl','pw'])tg[t]=new Float32Array(M.n);const W=yield* weighGen(P,M,D.k*.75,(i,x,y,z,t)=>{for(const q in tg)tg[q][i]=t[q]||0});W.tg=tg;return shp[kind+lod]={D,M,W}}
function* buildGen(kind,va,lod=1){const sp=SPEC[kind],{D,M,W}=yield* shapeGen(kind,lod);yield;const R=yield* (K9S.includes(kind)?paintK9:paintCow)(kind,va,sp,M,W,D),b=R.b;yield;b.geo();yield;const n=M.n,m=b.p.length/3,N=n+m,g=new T.BufferGeometry(),A=(a,b_,s)=>{const o=new Float32Array(N*s);o.set(a);o.set(b_,n*s);return o};
 g.setAttribute('position',new T.BufferAttribute(A(M.pos,b.p,3),3));g.setAttribute('normal',new T.BufferAttribute(A(M.nor,b.n,3),3));g.setAttribute('color',new T.BufferAttribute(A(R.col,b.c,3),3));g.setAttribute('c2',new T.BufferAttribute(A(R.c2,b.c,3),3));g.setAttribute('pat',new T.BufferAttribute(A(R.pat,new Float32Array(m),1),1));
 const si=new Uint16Array(N*4);si.set(W.si);si.set(b.si,n*4);g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(A(W.sw,b.sw,4),4));
 const ix=new Uint32Array(M.idx.length+b.i.length);ix.set(M.idx);for(let i=0;i<b.i.length;i++)ix[M.idx.length+i]=b.i[i]+n;g.setIndex(new T.BufferAttribute(ix,1));return g}

const K9S=['dog','fox','cat']
function canine(kind,sp){const L=[],cat=kind=='cat',fox=kind=='fox',dog=kind=='dog',F=sp.F,B=sp.B,ws=cat?.93:fox?.9:1.1,[ty,tz]=sp.tail;
 const ell=(c,r,bn=0,o)=>L.push({a:c,ra:r,bn,...o}),seg=(a,b,ra,rb,bn=0,o)=>L.push({a,b,ra,rb,bn,...o}),nr={a:0,b:1,t0:.05,t1:.7};
 ell([0,.448,.135],[.102*ws,cat?.125:dog?.165:.15,.165]);seg([0,.468,.08],[0,.485,-.2],[.097*ws,cat?.115:dog?.138:.124],[.088*ws,cat?.105:dog?.118:.105]);ell([0,.488,-.29],[.09*ws,cat?.1:dog?.11:.1,.118]);
 ell([F.x,.44,.18],[.042*ws,.1,.068],[[0,.8],[3,.2]],{m:1});ell([B.x,.42,-.3],[.05*ws,.118,.095],[[0,.75],[9,.25]],{m:1});
 seg([0,.5,.22],[0,.632,.398],[.076*ws,cat?.085:dog?.1:.09],[cat?.058:dog?.064:.056,cat?.06:dog?.07:.064],nr);if(dog)ell([0,.48,.262],[.108,.125,.09],[[0,.6],[1,.4]],{rot:.6});
 if(cat){ell([0,.672,.462],[.064,.058,.062],2,{tag:'hd'});ell([.036,.646,.498],[.03,.026,.03],2,{m:1,tag:'hd'});ell([0,.642,.542],[.03,.023,.03],2,{tag:'mz'});ell([0,.652,.572],[.011,.009,.009],2,{tag:'ns',k:1.6});ell([0,.626,.532],[.022,.014,.024],[[19,.7],[2,.3]],{tag:'jw'})}
 else{const mw=fox?.8:1,ml=fox?.03:0;ell([0,.674,.468],[.066*(fox?.9:1),.06,.07],2,{tag:'hd'});ell([0,.652,.5],[.062*(fox?.9:1),.043,.052],2,{tag:'hd'});ell([.03,.692,.512],[.02,.015,.025],2,{m:1,k:1.5,tag:'hd'});
  seg([0,.654,.515],[0,.64,.635+ml],[.038*mw,.035],[.027*mw,.024],2,{tag:'mz'});ell([0,.645,.657+ml],[.017,.015,.015],2,{tag:'ns',k:1.4});seg([0,.627,.515],[0,.618,.625+ml],[.03*mw,.015],[.021*mw,.011],[[19,.75],[2,.25]],{tag:'jw'});
  if(fox)ell([.045,.652,.49],[.03,.028,.03],2,{m:1,tag:'hd'})}
 const lr=cat?.92:fox?.88:1.08;for(const[G,i,front]of[[F,3,1],[B,9,0]]){const x=G.x,r=(a,b)=>[a*lr,b*lr],pz=G.az+(front?.022:.022);
  const up={a:0,b:i,t0:0,t1:.42};if(front){seg([x,G.h+.01,G.z],[x,G.ky+.015,G.kz+.002],r(.036,.047),r(.023,.027),up,{m:1});ell([x,G.ky,G.kz],[.022*lr,.026*lr,.024*lr],[[i,.5],[i+1,.5]],{m:1,k:1.3})}
  else{seg([x,G.h,G.z+.01],[x,G.ky+.025,G.kz+.01],r(.044,.08),r(.023,.03),up,{m:1});ell([x,G.ky,G.kz],[.02*lr,.028*lr,.026*lr],[[i,.5],[i+1,.5]],{m:1,k:1.3})}
  seg([x,G.ky-.015,G.kz+.002],[x,G.ay+.03,G.az-.002],r(.021,.023),r(.019,.021),i+1,{m:1});ell([x,G.ay+.015,G.az],[.02*lr,.022*lr,.022*lr],[[i+1,.5],[i+2,.5]],{m:1,k:1.3});ell([x,.022,pz],[.025*lr,.021,.038*lr],i+2,{m:1,tag:'pw'})}
 const tb={a:15,b:20,t0:.1,t1:.9};
 if(cat){const q=[[.01,.02,.021],[.02,-.08,.021],[-.03,-.2,.02],[-.09,-.32,.019],[-.06,-.43,.018],[0,-.5,.015],[.015,-.535,.011]];for(let i=0;i<6;i++){const a=q[i],b=q[i+1];seg([0,ty+a[0],tz+a[1]],[0,ty+b[0],tz+b[1]],[a[2],a[2]],[b[2],b[2]],i<1?15:i<3?tb:20,{tag:'tl'})}}
 else{const f=fox?1.55:1,l=fox?1.22:1;seg([0,ty,tz+.03],[0,ty-.09*l,tz-.17*l],[.026,.028],[.042*f,.046*f],15,{tag:'tl'});seg([0,ty-.09*l,tz-.17*l],[0,ty-.19*l,tz-.33*l],[.042*f,.046*f],[.036*f,.04*f],tb,{tag:'tl'});ell([0,ty-.225*l,tz-.39*l],[.027*f,.03*f,.045*f],20,{rot:.5,tag:'tl'})}
 return{L,box:[-.2,0,fox?-1.0:cat?-.97:-.86,.2,.78,.74],h:.0125,k:62,lr}}
function* paintK9(kind,va,sp,M,W,D){const n=M.n,col=new Float32Array(n*3),c2=new Float32Array(n*3),pat=new Float32Array(n),c=new T.Color(),k=new T.Color(),cat=kind=='cat',fox=kind=='fox',F=sp.F,Bk=sp.B,[ty,tz]=sp.tail,tg=W.tg,wt=C('#f4efe6'),blk=C('#1b1a1d');
 const ct=cat?CATS[va%3]:null,base=C(cat?ct[0]:fox?'#c75a1b':'#1b1a1d'),st=cat?C(ct[0]).lerp(C(ct[1]),.72):wt,tux=cat&&va%3==2,pk=C('#d58e86');
 for(let i=0;i<n;i++){if(i%700==0)yield;const x=M.pos[i*3],y=M.pos[i*3+1],z=M.pos[i*3+2],ny=M.nor[i*3+1],ax=Math.abs(x),hd=tg.hd[i]+tg.mz[i]+tg.jw[i]+tg.ns[i],mz=tg.mz[i]+tg.jw[i],ns=tg.ns[i],tl=tg.tl[i],pw=tg.pw[i],front=z>-.05;let p=0;c.copy(base);k.copy(st);
  if(kind=='dog'){const nh=clamp(1.3-hd*2.6,0,1);p=Math.max(lerp(-1,Math.max(Math.min(.5+(.013+Math.max(0,z-.47)*.12-ax)*26,.5+(y-.652)*26),.5+(z-.575)*22),clamp((hd-.15)/.7,0,1)),(.5+(.05-Math.abs(z-.31-(y-.5)*.8))*18)*nh,(.5+(z-.17)*16+(.47-y)*14-.5)*nh,.5+((front?.27:.15)-y)*16,(.5+((tz-.3)-z)*16)*clamp(tl*2,0,1),(.5+(-ny-.72)*4)*nh*clamp(1.5-tl*3,0,1)*(y<.43?1:0));c.lerp(blk,sst(.5,.9,ns));if(ns>.5)p=0}
  else if(fox){c.multiplyScalar(1-clamp(ny,0,1)*.16);const w=Math.max(sst(-.25,-.65,ny)*(y<.5&&tl<.3?1:0),sst(.2,.3,z)*sst(.47,.4,y)*(hd<.4?1:0),hd>.4?sst(.66,.645,y)*sst(.46,.5,z):0,tl>.4?sst(tz-.4,tz-.47,z):0);c.lerp(wt,w*.95);c.lerp(C('#1d1614'),Math.max(sst(front?.22:.19,front?.14:.11,y)*(tl<.3?1:0),sst(.5,.9,ns)));k.copy(c)}
  else{const top=ny>-.4,wob=Math.sin(y*37+z*9)*.9+Math.sin(ax*52+z*13)*.5,sf=tl>.5?Math.sin(z*70):y<.3&&hd<.2?Math.sin(y*95+z*10):hd>.5?Math.sin(ax*150+z*24)*(y>.69?1:.1):Math.sin(z*74+wob+ax*26)-.25+.35*Math.sin(z*19+y*31);p=tux?0:.5+(sf-.42)*.9*(top?1:0);
   const w=Math.max(sst(.5,.85,mz)*(y<.66?1:0),sst(.3,.7,pw),sst(-.35,-.7,ny)*(y<.47&&tl<.3?1:0)*(va%3==1?.5:1),tux||va%3==0?sst(.17,.24,z)*sst(.49,.43,y)*(hd<.4?1:0):0);c.lerp(wt,w);k.lerp(wt,w);c.lerp(pk,sst(.45,.9,ns));if(ns>.4)p=0}
  const g=1;col[i*3]=c.r*g;col[i*3+1]=c.g*g;col[i*3+2]=c.b*g;c2[i*3]=k.r;c2[i*3+1]=k.g;c2[i*3+2]=k.b;pat[i]=clamp(p,0,1)}
 yield;const b=new Buf(),H=[2];for(const s of[-1,1]){const er=[s>0?16:17],rr=cat?.0155:.012,ed=cat?V(s*.5,0,.866):V(s*.72,0,.69),ey=onSkin(M,V(0,cat?.684:.685,cat?.47:.49),ed,.012).addScaledVector(ed,-rr*.5);
  ball(b,ey,V(rr,rr,rr),d=>{const f=d.z*ed.z+d.x*ed.x;return cat?(Math.abs(d.x*ed.z-d.z*ed.x)<.22&&f>.3?C('#060505'):f>.2?C(va%3==2?'#d9c23a':'#93b13d'):C('#2a2a1a')):f>.75?C('#050404'):f>.2?C(fox?'#b8741c':'#5a3418'):C('#120c08')},H,14,12);ball(b,ey.clone().addScaledVector(ed,rr*.8).add(V(0,rr*.45,0)),V(rr*.2,rr*.24,rr*.24),C('#ffffff'),H,6,5);
  ball(b,ey.clone().add(V(0,0,.0005)),V(rr*1.14,rr*1.16,rr*1.16),cat?base:fox?base:blk,[18],11,8);
  if(cat)leaf(b,V(s*.03,.712,.452),V(s*.32,1,-.05).normalize(),V(s,-.25,.25).normalize(),.075,.034,{shape:u=>(1-u)**.75*1+.03,cup:.3,out:base,inn:C('#dba79c'),bone:er,th:.006});
  else if(fox)leaf(b,V(s*.034,.71,.45),V(s*.22,1,-.06).normalize(),V(s,-.2,.3).normalize(),.125,.04,{shape:u=>(1-u)**.8+.03,cup:.3,out:C('#221714'),inn:C('#e9d9c4'),bone:er,th:.006});
  else leaf(b,V(s*.04,.705,.452),V(s*.42,1,.0).normalize(),V(s,-.4,.35).normalize(),.085,.036,{shape:u=>(1-u)**.7+.04,cup:.3,bend:V(s*.012,-.03,.035),out:blk,inn:C('#3a2f33'),bone:er,th:.007})}
 if(cat)for(const s of[-1,1])for(let j=0;j<3;j++)tube(b,[[V(s*.022,.642-j*.004,.56),.0012],[V(s*(.06+j*.004),.648-j*.012,.555),.0009],[V(s*(.09+j*.004),.646-j*.02,.535),.0004]],C('#f4f0ea'),H,4);
 return{col,c2,pat,b}}
const cache={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide,envMapIntensity:.7});
// short hair: fine streaks that follow the body, with a soft light edge
mat.onBeforeCompile=s=>{s.vertexShader='varying vec3 hP;attribute vec3 c2;attribute float pat;varying vec3 vC2;varying float vPat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhP=position;vC2=c2;vPat=pat;');s.fragmentShader=`varying vec3 hP;varying vec3 vC2;varying float vPat;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat pw=max(fwidth(vPat)*.9,.003);diffuseColor.rgb=mix(diffuseColor.rgb,vC2,smoothstep(.5-pw,.5+pw,vPat));float hf=hn(vec2(hP.y*150.+hP.x*120.,hP.z*22.))*.6+hn(vec2(hP.y*310.+hP.x*260.,hP.z*46.))*.4;float hd=clamp(1.4-length(vViewPosition)*.05,0.,1.)*clamp(1.6-fwidth(hP.y*150.+hP.x*120.)*1.1,0.,1.);diffuseColor.rgb*=mix(1.,.85+hf*.3,hd);').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*.22*hemisphereLights[0].skyColor;\n#include <opaque_fragment>')};
const norm=(k,v,l)=>{if(K9S.includes(k)){if(!l)l=1}else if(v%3)v%=3;return[k,v,l]},keyQ=a=>a.join('|'),geoGen=function*(a){const k=keyQ(a);return cache[k]??=yield* buildGen(...a)},geoQ=(k,v,l)=>{const a=norm(k,v,l);return cache[keyQ(a)]??=fin(buildGen(...a))};const D=(ay,az,by,bz)=>Math.atan2(bz-az,ay-by);
export class Quad{constructor(kind,va=0){const sp=this.sp=SPEC[kind],bn=this.b=Array.from({length:21},()=>new T.Bone());this.kind=kind;this.va=va;this.lod=K9S.includes(kind)?1:0;this.mesh=new T.SkinnedMesh(geoQ(kind,va,this.lod),mat);const put=(i,p,q,pp)=>{bn[i].position.copy(p).sub(pp);q.add(bn[i])},O=V(0,0,0),b0=V(0,sp.body,0);
  put(0,b0,this.mesh,O);const nk=V(0,...sp.neck),hd=V(0,...sp.head);put(1,nk,bn[0],b0);put(2,hd,bn[1],nk);this.L=[];
  for(const[i,L,s]of[[3,sp.F,1],[6,sp.F,-1],[9,sp.B,1],[12,sp.B,-1]]){const x=s*L.x,h=V(x,L.h,L.z),k=V(x,L.ky,L.kz),a=V(x,L.ay,L.az);put(i,h,bn[0],b0);put(i+1,k,bn[i],h);put(i+2,a,bn[i+1],k);this.L.push({i,L,f:L===sp.F,l1:h.distanceTo(k),l2:k.distanceTo(a),a1:D(L.h,L.z,L.ky,L.kz),a2:D(L.ky,L.kz,L.ay,L.az)})}
  put(15,V(0,...sp.tail),bn[0],b0);{const z=sp.dz||0,e=sp.ear;put(16,V(e[0],e[1],e[2]+z),bn[2],hd);put(17,V(-e[0],e[1],e[2]+z),bn[2],hd);put(18,V(0,sp.lid[0],sp.lid[1]+z),bn[2],hd);put(19,V(0,sp.jaw[0],sp.jaw[1]+z),bn[2],hd);put(20,V(0,sp.tail[0]-sp.tl2,sp.tail[1]-(sp.foot=='hoof'?.09:.22)),bn[15],V(0,...sp.tail))}this.mesh.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(bn));this.mesh.boundingSphere=new T.Sphere(V(0,sp.body,.2),sp.body*1.7);this.mesh.castShadow=this.mesh.receiveShadow=true;
  if(kind=='calf')bn[2].scale.setScalar(1.14);this.ph=Math.random();this.t=Math.random()*9;this.bl=1+Math.random()*4;this.ef=[0,0];this.et=1;this.lf=this.lb=0;this.mv=0;this.tr=0;this.sw=0;this.s={graze:0,lie:0,yaw:0,pitch:0,wag:0,crouch:0,chew:0,sit:0,sleep:0,rub:0,open:0};this.want={...this.s}}
 setLod(l,now){if(l==this.lod)return;const a=norm(this.kind,this.va,l),k=keyQ(a);if(!cache[k]&&!now)return later(k,()=>geoGen(a));this.lod=l;this.mesh.geometry=now?geoQ(this.kind,this.va,l):cache[k]}
 pose(dt,v){const s=this.s,b=this.b,sp=this.sp,hoof=sp.foot=='hoof';this.t+=dt;const t=this.t;for(const k in s)s[k]+=((this.want[k]||0)-s[k])*Math.min(1,dt*(k=='yaw'?5:3.2));
  const yw=this.mesh.rotation.y;let dy_=yw-(this.yw??yw);dy_=((dy_+Math.PI*3)%TAU)-Math.PI;this.yw=yw;this.tr+=((dt>0?Math.min(3,Math.abs(dy_)/dt):0)-this.tr)*Math.min(1,dt*7);
  // lying down goes knees first; getting up goes back legs first, like a real cow
  const lw=this.want.lie||0,lr=hoof?1.15:2.6;this.lf+=clamp((lw>.5?1:this.lb<.35?0:this.lf)-this.lf,-dt*lr,dt*lr);this.lb+=clamp((lw>.5?(this.lf>.6?1:this.lb):0)-this.lb,-dt*lr,dt*lr);const sm=x=>x*x*(3-2*x),lf=sm(this.lf),lb=sm(this.lb),lie=(lf+lb)/2;
  this.mv+=(Math.min(1,v/(sp.st[0]*.28))-this.mv)*Math.min(1,dt*7);const mv=this.mv,lift=Math.max(mv,Math.min(1,this.tr*1.1)*(1-lie)),run=clamp((v-sp.st[0]*2.4)/(sp.st[1]*2),0,1),st=lerp(sp.st[0]*clamp(.35+v/sp.st[0]*.55,0,1),sp.st[1],run),du=lerp(.64,.45,run);this.ph=(this.ph+dt*(v*du/st*Math.min(1,mv*1.2)+Math.min(.8,this.tr*.6)*(1-mv)))%1;
  const br=Math.sin(t*(lie>.5?1.1:1.5+run*3)),drop=lie*sp.body*sp.lie+s.crouch*sp.body*.16+s.sit*sp.body*.13,bob=Math.sin(this.ph*TAU*2)*.012*sp.body*mv*(1+run*3),by=sp.body-drop+bob-.012*sp.body,pitch=s.graze*sp.graze[2]+Math.sin(this.ph*TAU)*.09*run-s.sit*.42+(lf-lb)*.24;
  b[0].scale.set(1+br*(.007+lie*.008),1+br*.004,1);b[0].position.y=by;b[0].rotation.set(pitch,0,Math.sin(this.ph*TAU)*.025*mv+lie*.05+(s.rub||0)*Math.sin(t*4)*.07);const gz=s.graze,ch=Math.sin(t*5)*.03*s.chew,nod=Math.sin(this.ph*TAU*2+.5)*.05*mv;
  b[1].rotation.set(gz*sp.graze[0]+nod-s.crouch*-.35+lie*-.05+s.pitch*.5-pitch*.6*(1-gz)+br*.008,s.yaw*.5,0);b[2].rotation.set(gz*sp.graze[1]+ch-nod*.5-s.crouch*.3+s.pitch*.6,s.yaw*.6,s.chew*Math.sin(t*2.5)*.03);
  // tail with a lazy tip, ears that flick, eyes that blink, a jaw that chews sideways
  const wg=s.wag>.3,ts=Math.sin(t*(wg?13:1.7))*(s.wag*.7+(hoof?.34:.2)*Math.max(0,Math.sin(t*.37)));this.sw+=(ts-this.sw)*Math.min(1,dt*(wg?9:3));b[15].rotation.set(run*.9+s.crouch*.3+Math.sin(t*.9)*.05,0,ts);b[20].rotation.set(run*.3+Math.sin(t*1.1)*.06,0,(this.sw-ts)*1.3+Math.sin(t*.8)*.06);
  if((this.et-=dt)<0){const k=Math.random()<.5?0:1;this.ef[k]=1;this.et=.5+Math.random()*3.5}for(const k of[0,1]){this.ef[k]=Math.max(0,this.ef[k]-dt*2.6);const f=Math.sin(this.ef[k]*Math.PI*3)*this.ef[k]*.5,q=k?-1:1;b[16+k].rotation.set(f*.4+run*.3,q*(s.yaw*q>0?.1:-.12)+f*.5,q*(f*.8-lie*.12-s.graze*.15))}
  this.bl-=dt;if(this.bl<-.16)this.bl=1.8+Math.random()*5;const ld=this.bl<0||s.sleep>.5?1:0;this.ld=(this.ld||0)+(ld-(this.ld||0))*Math.min(1,dt*26);b[18].scale.setScalar(.6+.4*this.ld);
  b[19].position.x=s.chew*Math.sin(t*5)*.013*sp.body;b[19].rotation.x=s.chew*(.06+.06*Math.sin(t*5+1.2))+(s.open||0)*.32;
  const off=run>.35?[0,.5,.5,0]:[.25,.75,0,.5];this.L.forEach((q,n)=>{const{L,i,f}=q,le=f?lf:lb;let p=(this.ph+off[n])%1,z,y=0,tp=0;if(p<du)z=lerp(st/2,-st/2,p/du);else{const e=(p-du)/(1-du);z=lerp(-st/2,st/2,e*e*(3-2*e));y=Math.sin(e*Math.PI)*sp.body*(.045+.055*Math.min(1,v/sp.st[0])+run*.14);tp=Math.sin(e*Math.PI)*.7}z*=mv;y*=lift;tp*=lift;
   z+=L.az+le*(f?.12:.3)*sp.body+(f?0:s.sit*.1);y+=L.ay+le*.02;const c=Math.cos(pitch),sn=Math.sin(pitch),ry=L.h-sp.body,hy=by+ry*c-L.z*sn,hz=ry*sn+L.z*c,dy=hy-y,dz=z-hz,d=clamp(Math.hypot(dy,dz),Math.abs(q.l1-q.l2)+.03,q.l1+q.l2-.003),aD=Math.atan2(dz,dy),e=Math.acos(clamp((q.l1**2+d*d-q.l2**2)/(2*q.l1*d),-1,1)),A1=f?aD+e:aD-e,ky=hy-Math.cos(A1)*q.l1,kz=hz+Math.sin(A1)*q.l1,A2=Math.atan2(hz+Math.sin(aD)*d-kz,ky-(hy-Math.cos(aD)*d)),r1=-(A1-q.a1),r2=-(A2-q.a2);b[i].rotation.x=r1-pitch;b[i+1].rotation.x=r2-r1;b[i+2].rotation.x=-r2+tp})}}

export const warmQ=(k,v,l)=>{const a=norm(k,v,l);later(keyQ(a),()=>geoGen(a))}
