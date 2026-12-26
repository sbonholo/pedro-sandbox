// Makes gen/*.bin: the two kinds of operator and the first-person hands.
// The bodies are the MakeHuman base body (CC0, tools/mh) dressed here: clothes are the skin pushed out a little and
// creased, boots are the feet wrapped in a boot shape, and the hard gear (helmet, vest, pouches, pack) is sculpted
// from soft shapes and fixed to the bones.
// What each point is made of: 1 jacket, 2 gear, 3 headgear, 4 gloves and boots, 5 lens, 6 mask or scarf, 7 trousers,
// 8 accent, 9 pack, 10 skin, 11 white of the eye, 12 hair, brows and pupils, 13 lips.
// Run with: node tools/bake.mjs   (build.mjs runs it when a file in gen/ is missing)
import fs from 'fs';
import {loadHuman,OUR} from './human.mjs';
import {shapes,sculpt,field,join,pack} from './sculpt.mjs';
const SOLE=.03,bi=n=>OUR.indexOf(n),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)||1));
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// turn p round the line through o along axis a (unit) by angle t
function rot(p,o,a,t){const v=sub(p,o),c=Math.cos(t),s=Math.sin(t),d=dot(a,v),x=cross(a,v);return[o[0]+v[0]*c+x[0]*s+a[0]*d*(1-c),o[1]+v[1]*c+x[1]*s+a[1]*d*(1-c),o[2]+v[2]*c+x[2]*s+a[2]*d*(1-c)]}
// smooth lumpy noise, 0..1
const hsh=(i,j,k)=>{let h=(i*374761393+j*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
function n3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w),L=(p,q,t)=>p+(q-p)*t;
 return L(L(L(hsh(i,j,k),hsh(i+1,j,k),a),L(hsh(i,j+1,k),hsh(i+1,j+1,k),a),b),L(L(hsh(i,j,k+1),hsh(i+1,j,k+1),a),L(hsh(i,j+1,k+1),hsh(i+1,j+1,k+1),a),b),c)}

/* ---------- the body ---------- */
// curl: how far the fingers close, per hand: {L:[thumb,index,middle,ring,little], R:[...]} each 0..1.3
function human(curl={L:[.5,.8,.85,.9,.95],R:[.5,.8,.85,.9,.95]}){const H=loadHuman({muscle:.75,ideal:.6}),P=H.P,NV=H.NV;
 for(let i=0;i<NV;i++)P[i*3+1]+=SOLE;for(const k in H.J)H.J[k][1]+=SOLE;for(const k in H.R)H.R[k]=[H.R[k][0],H.R[k][1]+SOLE,H.R[k][2]];
 // fingers: each joint turns toward the palm
 for(const S of['L','R']){const hd=n=>H.head(n+'.'+S),tl=n=>H.tail(n+'.'+S),wr=hd('wrist'),fd=norm(sub(hd('finger3-1'),wr)),side=norm(sub(hd('finger5-1'),hd('finger2-1')));let pn=norm(cross(fd,side));if(S=='L')pn=mul(pn,-1);(H.hands=H.hands||{})[S]={f:fd,n:norm(sub(pn,mul(fd,dot(pn,fd))))};   // palm side
  const M={};for(let f=1;f<=5;f++){const c=curl[S][f-1],j=[hd(`finger${f}-1`),hd(`finger${f}-2`),hd(`finger${f}-3`)],d=norm(sub(j[1],j[0]));let ax=norm(cross(d,pn));const ang=f==1?[.25*c,.45*c,.6*c]:[1.05*c,1.25*c,.75*c];
   if(f==1)ax=norm(add(mul(ax,.5),mul(norm(sub(hd('finger2-1'),wr)),S=='R'?.8:-.8)));   // the thumb swings across the palm
   const q=[];let jo=j.map(p=>p.slice());for(let s=0;s<3;s++){q.push({o:jo[s].slice(),a:ax,t:ang[s]});for(let k=s+1;k<3;k++)jo[k]=rot(jo[k],jo[s],ax,ang[s])}
   // a point on part s is turned by joint s, then s-1, ... (the joints further out were already moved by the ones before)
   for(let s=0;s<3;s++)M[`finger${f}-${s+1}.${S}`]=p=>{let r=p;for(let k=s;k>=0;k--)r=rot(r,j[k],ax,ang[k]);return r}}
  const acc=new Map();for(const b in M)for(const[v,w]of H.MW[b]||[]){const p=[P[v*3],P[v*3+1],P[v*3+2]],r=M[b](p),a=acc.get(v)||[0,0,0,0];a[0]+=(r[0]-p[0])*w;a[1]+=(r[1]-p[1])*w;a[2]+=(r[2]-p[2])*w;a[3]+=w;acc.set(v,a)}
  for(const[v,a]of acc){P[v*3]+=a[0];P[v*3+1]+=a[1];P[v*3+2]+=a[2]}}
 return H}
// smooth normals of a triangle list
function normals(pos,idx,n){const N=new Float32Array(n*3);for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2],ux=pos[b*3]-pos[a*3],uy=pos[b*3+1]-pos[a*3+1],uz=pos[b*3+2]-pos[a*3+2],vx=pos[c*3]-pos[a*3],vy=pos[c*3+1]-pos[a*3+1],vz=pos[c*3+2]-pos[a*3+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const v of[a,b,c]){N[v*3]+=x;N[v*3+1]+=y;N[v*3+2]+=z}}for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l}return N}
// a boot round a foot: sole, toe box, heel, shaft up the shin
function bootField(H,S){const s=S=='L'?-1:1,an=H.R[S=='L'?'footL':'footR'],sh=H.R[S=='L'?'shinL':'shinR'],x=an[0],up=norm(sub(sh,an)),top=add(an,mul(up,.21)),A=shapes();
 A.cap(0,[x+s*.004,.066,an[2]+.03],[x+s*.006,.06,an[2]-.168],.05,.043,.03);A.box(0,[x+s*.005,.024,an[2]-.07],[.045,.01,.13],.016,.014);A.box(0,[x+s*.004,.03,an[2]+.035],[.038,.016,.026],.016,.012);
 A.cap(0,[an[0],an[1]-.012,an[2]+.004],top,.053,.058,.03);
 const f=field(A.P),line=[[x+s*.006,.058,an[2]-.16],[x+s*.004,.062,an[2]+.02],[an[0],an[1],an[2]+.004],top];
 // the nearest point of the boot's middle line
 const mid=p=>{let b=null,bd=9;for(let k=0;k<3;k++){const a=line[k],d=sub(line[k+1],a),t=Math.max(0,Math.min(1,dot(sub(p,a),d)/dot(d,d))),q=add(a,mul(d,t)),e=len(sub(p,q));if(e<bd){bd=e;b=q}}return b};
 return{f,wrap:p=>{const c=mid(p),d=norm(sub(p,c));let lo=0,hi=.22;for(let k=0;k<22;k++){const m=(lo+hi)/2;if(f(c[0]+d[0]*m,c[1]+d[1]*m,c[2]+d[2]*m)<0)lo=m;else hi=m}return add(c,mul(d,lo))},
  grad:p=>{const e=.002,g=[f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)];return norm(g)}}}
// kind: 0 Vanguard, 1 Aegis. Returns a mesh in the format of sculpt()
function body(H,kind,gear){const P=H.P,NV=H.NV,W=H.W,R=H.R,use=new Int32Array(NV).fill(-1);let n=0;const idx=[];
 H.F.forEach((f,i)=>{const g=H.FG[i];if(g!='body'&&g!='helper-l-eye'&&g!='helper-r-eye')return;for(const v of f)if(use[v]<0)use[v]=n++;for(let k=2;k<f.length;k++)idx.push(use[f[0]],use[f[k-1]],use[f[k]])});
 const src=new Int32Array(n);for(let v=0;v<NV;v++)if(use[v]>=0)src[use[v]]=v;
 const pos=new Float32Array(n*3),mt=new Uint8Array(n),bw=new Float32Array(n*4),bix=new Uint8Array(n*4),ao=new Float32Array(n).fill(1),dark=new Float32Array(n).fill(1);for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[i*3+k]=P[src[i]*3+k];
 const N0=normals(pos,idx,n),eyeL=H.J['eye.L____head'],eyeR=H.J['eye.R____head'],lip=new Float32Array(NV);for(const b in H.MW)if(/^oris/.test(b))for(const[v,w]of H.MW[b])lip[v]+=w;
 const bootL=bootField(H,'L'),bootR=bootField(H,'R'),gf=field(gear),fixN=new Map();
 for(let i=0;i<n;i++){const v=src[i],w=W[v],x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],wl=w[11]+w[12]+w[13]+w[14]+w[15]+w[16],hand=w[7]+w[10],foot=w[13]+w[16],hd=w[3]+w[4],arm=w[5]+w[6]+w[8]+w[9],isEye=H.eye[v];let m=1,off=0;
  // weights: keep the four strongest
  const o=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4);let t=0;for(const k of o)t+=w[k];if(isEye){bix[i*4]=4;bw[i*4]=1}else o.forEach((k,j)=>{bix[i*4+j]=k;bw[i*4+j]=w[k]/(t||1)});
  if(isEye){const E=x<0?eyeL:eyeR,d=[x-E[0],y-E[1],z-E[2]],r=len(d)||1,c=-d[2]/r;m=c>.955?12:c>.86?14:11}
  else if(hd>.5){m=10;const E=x<0?eyeL:eyeR,ax=Math.abs(x),dy=y-E[1];
   if(lip[v]>.8&&dy<-.057&&dy>-.077&&ax<.026&&z<-.145)m=13;
   const brow=ss(.006,.012,ax)*(1-ss(.05,.06,ax))*ss(.0165+ax*.05,.0205+ax*.05,dy)*(1-ss(.026+ax*.03,.031+ax*.03,dy))*ss(-.118,-.128,z);dark[i]=1-.78*brow;                 // brows
   if(kind==0){const top=ss(E[1]+.058,E[1]+.07,y+Math.min(0,z+.09)*.35),back=ss(-.045,-.02,z)*ss(E[1]-.05,E[1]-.03,y+Math.max(0,z)*.5),side=ss(-.1,-.075,z)*ss(.06,.07,ax)*ss(E[1]-.012,E[1]+.004,y)*(1-ss(-.045,-.02,z));
    dark[i]*=1-.86*Math.max(top,back,side);const jaw=ss(-.045,-.07,dy)*(1-ss(-.1,-.13,dy))*ss(-.06,-.1,z)*(m==13?0:1);dark[i]*=1-.22*jaw}                                            // cropped hair, a shadow of beard
   else{const open=Math.abs(dy-.004)<.027&&z<-.085&&ax<.082;if(!open){m=6;off=.004;dark[i]=1}}}                                                                                // balaclava with the eyes left open
  else if(hand>.5){m=4;off=.0035}
  else if(foot>.45||((w[12]+w[15]+foot)>.5&&y<.335)){m=4}
  else if(wl>.5||(w[0]>.3&&y<1.045)){m=7;off=.012+.012*ss(.45,.8,y)*(1-ss(.98,1.06,y)*.5)+.016*(1-ss(.34,.43,y))}
  else{m=1;off=arm>.5?.013:.019;if(hd>.25&&y>R.neck[1]+.02){m=kind?6:10;off=kind?.004:0}}
  // creases in cloth
  if(m==1||m==7){const f1=n3(x*16+3,y*8,z*16),f2=n3(x*38,y*19+7,z*38),rd=1-Math.abs(2*f1-1);off+=(rd*rd*.008+f2*.003-.004)*(m==7?1.15:1)}
  if(m==4&&hand<=.5){const B=x<0?bootL:bootR,p=B.wrap([x,y,z]);pos.set(p,i*3);fixN.set(i,B.grad(p))}
  else{pos[i*3]=x+N0[i*3]*off;pos[i*3+1]=y+N0[i*3+1]*off;pos[i*3+2]=z+N0[i*3+2]*off}
  // what lies under hard gear is pulled in so it never shows through
  if(m==1||m==7){const d=gf(pos[i*3],pos[i*3+1],pos[i*3+2]);if(d<.002){const k=Math.min(.014,.004-d*.5);pos[i*3]-=N0[i*3]*k;pos[i*3+1]-=N0[i*3+1]*k;pos[i*3+2]-=N0[i*3+2]*k}}
  mt[i]=m}
 const nrm=normals(pos,idx,n);for(const[i,g]of fixN)nrm.set(g,i*3);
 // shade where another part of the body is close: a rough body of rods stands in for the real one
 const C=shapes(),seg=(a,b,r1,r2)=>C.cap(0,R[a],R[b],r1,r2,.02);seg('hips','spine',.14,.13);seg('spine','chest',.13,.15);C.cap(0,R.chest,[0,R.neck[1]-.06,R.neck[2]+.02],.16,.17,.02);seg('neck','head',.055,.06);C.ell(0,[0,R.head[1]+.075,R.head[2]-.02],[.085,.11,.1],.02);
 for(const s of['L','R']){seg('arm'+s,'fore'+s,.056,.048);seg('fore'+s,'hand'+s,.044,.03);seg('leg'+s,'shin'+s,.092,.062);seg('shin'+s,'foot'+s,.058,.04)}const pf=field(C.P);
 for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],a=nrm[i*3],b=nrm[i*3+1],c=nrm[i*3+2];let o=0;for(const s of[.03,.07,.13]){const d0=pf(x,y,z),d=pf(x+a*s,y+b*s,z+c*s);o+=Math.max(0,s-(d-Math.min(d0,0)))/s}
  const g=gf(x+a*.03,y+b*.03,z+c*.03);ao[i]=Math.max(.02,Math.max(.25,(1-Math.min(1,o/2.6))*(.82+.18*(b*.5+.5))*(g<.03?.55+.45*Math.max(0,g)/.03:1))*dark[i])}
 return{n,pos,nrm,ao,mt,bi:bix,bw,idx}}

/* ---------- hard gear, fitted to the body's joints ---------- */
function gearFor(H,kind){const S=shapes(),{cap,ell,box}=S,R=H.R,B=bi,cy=R.chest[1],hy=R.head[1],hz=R.head[2];
 // belt, holster on the right thigh
 ell(B('hips'),[0,R.hips[1]+.045,R.hips[2]-.02],[.165,.026,.132],.012,2);for(const s of[-1,1])box(B('hips'),[s*.155,R.hips[1]+.02,R.hips[2]+.0],[.016,.038,.032],.01,.008);
 {const a=R.legR,b=R.shinR,d=norm(sub(b,a)),p=add(a,mul(d,.13));box(B('legR'),[p[0]+.094,p[1],p[2]-.005],[.018,.07,.042],.012,.01);ell(B('legR'),[p[0]+.005,p[1]-.02,p[2]],[.1,.013,.098],.006,2)}
 // knee pads
 for(const s of['L','R']){const k=R['shin'+s];box(B('shin'+s),[k[0],k[1]-.006,k[2]-.088],[.042,.054,.016],.022,.012)}
 if(kind){ // AEGIS: plate carrier with magazine pouches, radio, helmet with ear cups, goggles
  box(B('chest'),[0,cy+.165,-.128],[.118,.14,.014],.034,.02);box(B('chest'),[0,cy+.165,.092],[.12,.145,.014],.034,.02);ell(B('chest'),[0,cy+.06,-.02],[.178,.06,.135],.016,2);
  for(const s of[-1,1])cap(B('chest'),[s*.095,cy+.285,-.105],[s*.098,cy+.33,-.01],.026,.026,.012,2),cap(B('chest'),[s*.098,cy+.33,-.01],[s*.095,cy+.285,.085],.026,.026,.012,2);
  for(const x of[-.086,0,.086])box(B('chest'),[x,cy+.06,-.168],[.03,.056,.02],.01,.006),box(B('chest'),[x,cy+.113,-.172],[.026,.008,.02],.004,.003);
  box(B('chest'),[0,cy+.225,-.152],[.062,.03,.008],.008,.006);box(B('chest'),[0,cy+.227,-.162],[.04,.016,.003],.003,.002,8);
  box(B('chest'),[-.165,cy+.15,-.04],[.02,.06,.03],.008,.008);cap(B('chest'),[-.165,cy+.21,-.04],[-.17,cy+.36,-.02],.006,.004,.004,2);box(B('chest'),[0,cy+.16,.135],[.088,.115,.028],.025,.014,9);box(B('chest'),[0,cy+.255,.166],[.05,.02,.004],.004,.003,8);
  ell(B('head'),[0,hy+.122,hz+.006],[.104,.07,.122],.012,3);ell(B('head'),[0,hy+.09,hz+.036],[.105,.066,.095],.012,3);ell(B('head'),[0,hy+.083,hz+.004],[.107,.012,.124],.005,3);box(B('head'),[0,hy+.16,hz-.108],[.018,.014,.012],.006,.006);
  for(const s of[-1,1])ell(B('head'),[s*.098,hy+.04,hz+.015],[.022,.042,.036],.008,2),box(B('head'),[s*.107,hy+.1,hz+.02],[.004,.012,.05],.003,.003,2);cap(B('head'),[.098,hy+.035,hz-.01],[.05,hy-.02,hz-.1],.006,.006,.004,2);
  box(B('head'),[0,hy+.043,hz-.098],[.062,.021,.012],.014,.006,5);ell(B('head'),[0,hy+.043,hz-.012],[.093,.018,.098],.006,2)}
 else{ // VANGUARD: chest rig with four pouches, harness, small pack, scarf round the neck, knit cap
  box(B('chest'),[0,cy+.1,-.142],[.12,.05,.014],.012,.01);for(const x of[-.086,-.029,.029,.086])box(B('chest'),[x,cy+.105,-.166],[.022,.048,.014],.008,.005),box(B('chest'),[x,cy+.15,-.168],[.02,.007,.014],.004,.003);
  for(const s of[-1,1])cap(B('chest'),[s*.092,cy+.14,-.135],[s*.09,cy+.29,-.1],.02,.022,.01,2),cap(B('chest'),[s*.09,cy+.29,-.1],[s*.092,cy+.335,-.005],.023,.023,.012,2),cap(B('chest'),[s*.092,cy+.335,-.005],[s*.09,cy+.29,.09],.023,.023,.012,2);
  box(B('chest'),[.096,cy+.23,-.135],[.018,.026,.01],.006,.005,8);ell(B('spine'),[0,R.spine[1]+.1,-.02],[.165,.02,.132],.01,2);
  box(B('chest'),[0,cy+.14,.15],[.09,.115,.036],.034,.02,9);ell(B('chest'),[0,cy+.265,.145],[.096,.04,.058],.02,9);box(B('chest'),[0,cy+.09,.2],[.058,.056,.01],.016,.01,9);box(B('chest'),[0,cy+.215,.192],[.04,.026,.005],.005,.004,8);
  cap(B('neck'),[-.034,R.neck[1]-.006,R.neck[2]-.012],[.034,R.neck[1]-.006,R.neck[2]-.012],.066,.066,.03,6);ell(B('neck'),[0,R.neck[1]-.03,R.neck[2]+.03],[.098,.034,.088],.03,6);
  ell(B('head'),[0,hy+.12,hz+.0],[.093,.056,.107],.014,3);ell(B('head'),[0,hy+.085,hz+.034],[.094,.062,.086],.014,3);ell(B('head'),[0,hy+.076,hz+.004],[.096,.012,.108],.005,3)}
 return S.P}
function operator(kind){const H=human(),G=gearFor(H,kind),b=body(H,kind,G),g=sculpt(G,[-.45,.4,-.32,.45,1.98,.36],.013,OUR.length);return{H,mesh:join(b,g)}}

/* ---------- your own hands, as you see them holding the weapon ---------- */
// S: which arm. curl: how far each finger closes. f, n: where the knuckles and the palm should point on the weapon (-z forward, +y up, +x right).
// at: where the middle of the palm sits. elbow: which way the forearm leaves the wrist. The origin is the weapon's grip (or front grip).
function fpHand(S,curl,f,n,at,elbow){const H=human({L:curl,R:curl}),P=H.P,W=H.W,hb=bi('hand'+S),fb=bi('fore'+S),ab=bi('arm'+S),use=new Int32Array(H.NV).fill(-1);let m=0;const idx=[];
 const keep=v=>W[v][hb]+W[v][fb]+W[v][ab]>.5&&W[v][ab]<.75;H.F.forEach((q,i)=>{if(H.FG[i]!='body'||!q.every(keep))return;for(const v of q)if(use[v]<0)use[v]=m++;for(let k=2;k<q.length;k++)idx.push(use[q[0]],use[q[k-1]],use[q[k]])});
 const src=new Int32Array(m);for(let v=0;v<H.NV;v++)if(use[v]>=0)src[use[v]]=v;const pos=new Float32Array(m*3),mt=new Uint8Array(m),wf=new Float32Array(m);for(let i=0;i<m;i++){for(let k=0;k<3;k++)pos[i*3+k]=P[src[i]*3+k];wf[i]=W[src[i]][fb]+W[src[i]][ab]}
 // clothes first, in the pose the body was made in
 const N0=normals(pos,idx,m);for(let i=0;i<m;i++){const g=wf[i]<.5,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let off=.0032;mt[i]=4;if(!g){mt[i]=1;const f1=n3(x*16+3,y*8,z*16),f2=n3(x*38,y*19+7,z*38),rd=1-Math.abs(2*f1-1);off=.013+rd*rd*.007+f2*.003-.004}for(let k=0;k<3;k++)pos[i*3+k]+=N0[i*3+k]*off}
 // then the whole arm is turned so the hand lies on the weapon
 const h=H.hands[S],wr=H.R['hand'+S],B=(a,b)=>{const F=norm(a),N=norm(sub(b,mul(F,dot(b,F))));return[F,N,cross(F,N)]},b0=B(h.f,h.n),b1=B(f,n),turn=p=>{const d=sub(p,wr),c=[dot(d,b0[0]),dot(d,b0[1]),dot(d,b0[2])];return add(add(mul(b1[0],c[0]),mul(b1[1],c[1])),mul(b1[2],c[2]))};
 const palm=add(mul(b1[0],.082),mul(b1[1],.03)),sh=sub(at,palm),el0=norm(turn(H.R['fore'+S])),e1=norm(elbow),ax=norm(cross(el0,e1)),ang=Math.acos(Math.max(-1,Math.min(1,dot(el0,e1))));
 for(let i=0;i<m;i++){let p=turn([pos[i*3],pos[i*3+1],pos[i*3+2]]);const k=ss(.15,.85,wf[i]);if(k>0&&ang>1e-4){const r=rot(p,[0,0,0],ax,ang);p=add(p,mul(sub(r,p),k))}pos.set(add(p,sh),i*3)}
 const nrm=normals(pos,idx,m),ao=new Float32Array(m),sum=new Float32Array(m*3),cnt=new Float32Array(m);for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){const a=idx[i+k],b=idx[i+(k+1)%3];for(let c=0;c<3;c++){sum[a*3+c]+=pos[b*3+c];sum[b*3+c]+=pos[a*3+c]}cnt[a]++;cnt[b]++}
 for(let i=0;i<m;i++){let c=0;for(let k=0;k<3;k++)c+=(sum[i*3+k]/cnt[i]-pos[i*3+k])*nrm[i*3+k];ao[i]=Math.max(.35,Math.min(1,.86-c*(mt[i]==4?140:40)))}
 return{n:m,pos,nrm,ao,mt,bi:new Uint8Array(m*4),bw:new Float32Array(m*4).map((_,i)=>i%4?0:1),idx}}
const FP={handR:()=>fpHand('R',[.55,.5,1,1.05,1.1],[0,.42,-1],[-1,.05,0],[.006,-.012,.012],[.3,-.52,.8]),
 handL:()=>fpHand('L',[.3,.62,.66,.68,.7],[1,.18,-.5],[.25,1,.1],[-.004,-.034,.0],[-.5,-.5,.7]),
 handS:()=>fpHand('L',[.5,.95,1,1.05,1.05],[.55,.3,-1],[1,-.1,.3],[-.03,-.016,-.002],[-.52,-.42,.74]),
 handK:()=>fpHand('R',[.7,1.1,1.15,1.15,1.15],[-.2,.72,-.66],[-1,0,-.1],[.012,-.004,.0],[.3,-.6,.74])};

export function bakeAll(force){fs.mkdirSync('gen',{recursive:true});let H=null;
 for(const[name,kind]of[['vanguard',0],['aegis',1]]){const f=`gen/${name}.bin`;if(!force&&fs.existsSync(f))continue;const o=operator(kind);H=o.H;const b=pack(o.mesh);fs.writeFileSync(f,b);console.log(name,o.mesh.n,'points',o.mesh.idx.length/3,'triangles',(b.length/1024|0)+' KB')}
 for(const name in FP){const f=`gen/${name}.bin`;if(!force&&fs.existsSync(f))continue;const mesh=FP[name](),b=pack(mesh);fs.writeFileSync(f,b);console.log(name,mesh.n,'points',mesh.idx.length/3,'triangles',(b.length/1024|0)+' KB')}
 if(H){const r=H.R,f=v=>+v.toFixed(4),par={hips:-1,spine:0,chest:1,neck:2,head:3,armL:2,foreL:5,handL:6,armR:2,foreR:8,handR:9,legL:0,shinL:11,footL:12,legR:0,shinR:14,footR:15};
  fs.writeFileSync('src/srig.js',"// The operator's skeleton: name, parent, and where each joint is when standing at rest (arms a little away from\n// the body, forearms forward). Faces -z, R is +x. Written by tools/bake.mjs from the body it bakes.\nexport const BONES="+JSON.stringify(OUR.map(n=>[n,par[n],f(r[n][0]),f(r[n][1]),f(r[n][2])]))+";\n// each hand at rest: f = from the wrist toward the knuckles, n = out of the palm\nexport const HANDS="+JSON.stringify({L:{f:H.hands.L.f.map(f),n:H.hands.L.n.map(f)},R:{f:H.hands.R.f.map(f),n:H.hands.R.n.map(f)}})+";\n")}}
if((process.argv[1]||'').endsWith('bake.mjs'))bakeAll(true);
