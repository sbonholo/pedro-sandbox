// Sculpts every person in the game from soft shapes (like clay sausages and balls), wraps each one in a
// smooth skin, paints it, and works out which bone moves each point. Output: gen/<name>.bin
import fs from 'fs';
import {BONES,CAST} from './src/rig.js';
const NB=BONES.length,fr=x=>x-Math.floor(x),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const hash=(i,j,k)=>fr(Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453);
const n3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w),L=(p,q,t)=>p+(q-p)*t;
 return L(L(L(hash(i,j,k),hash(i+1,j,k),a),L(hash(i,j+1,k),hash(i+1,j+1,k),a),b),L(L(hash(i,j,k+1),hash(i+1,j,k+1),a),L(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c)};
const fbm=(x,y,z)=>n3(x,y,z)*.55+n3(x*2.1+7,y*2.1,z*2.1)*.3+n3(x*4.3,y*4.3+3,z*4.3)*.15;
const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const ell=(x,y,z,c,r)=>(Math.hypot((x-c[0])/r[0],(y-c[1])/r[1],(z-c[2])/r[2])-1)*Math.min(r[0],r[1],r[2]);
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

// ---- one person, described as a list of shapes. o = what makes this person different ----
function human(o){const P=[],g=o.g??1,tg=o.tg??g,sh=o.sh??1,top=o.top??'top',bot=o.bot??'bot';
 const cap=(b,a,c,r1,r2=r1,k=.04,col='skin',mat=0)=>P.push({b,a,c,r1,r2,k,col,mat});
 const el=(b,a,r,k=.03,col='skin',mat=0)=>P.push({b,a,r,k,col,mat,e:1});
 // hips, belly, chest, shoulders, upper back
 cap(0,[0,.94,0],[0,1.04,-.005],.1*tg,.098*tg,.05,bot,1);cap(0,[-.075*(o.hip??1),.95,0],[.075*(o.hip??1),.95,0],.088*tg,.088*tg,.05,bot,1);
 cap(1,[0,1.04,-.005],[0,1.22,-.012],.098*tg,.108*tg,.05,top,1);if(o.belly)el(1,[0,1.12,.045],[.125+o.belly*.5,.15,.1+o.belly],.07,top,1);
 cap(2,[0,1.24,-.015],[0,1.41,-.022],.118*tg,.124*tg,.06,top,1);cap(2,[-.07*sh,1.36,.005],[.07*sh,1.36,.005],.1*tg,.1*tg,.06,top,1);
 cap(2,[-.15*sh,1.455,-.022],[.15*sh,1.455,-.022],.058*tg,.058*tg,.05,top,1);cap(2,[0,1.43,-.07],[0,1.26,-.085],.06*tg,.05*tg,.05,top,1);
 // neck and head
 const nk=o.neck??1;cap(3,[0,1.46,-.022],[0,1.585,0],.05*nk,.046*nk,.035);
 el(4,[0,1.7,-.012],[.08,.094,.098],.03);cap(4,[0,1.668,.034],[0,1.632,.048],.06,.052,.03);
 cap(4,[-.038,1.693,.077],[.038,1.693,.077],.017,.017,.02);
 if(o.nose!==0){cap(4,[0,1.678,.091],[0,1.645,.111],.0095,.0135,.012);el(4,[0,1.642,.103],[.017,.009,.012],.01)}
 for(const s of[1,-1]){el(4,[s*.047,1.655,.05],[.028,.028,.03],.03);el(4,[s*.084,1.662,-.004],[.011,.027,.019],.012);
  cap(5,[s*.06,1.64,0],[s*.04,1.594,.042],.017,.02,.02)}
 cap(5,[-.034,1.597,.046],[.034,1.597,.046],.029,.029,.025);el(5,[0,1.584,.066],[.03,.023,.025],.02);
 for(const s of[1,-1]){const A=s>0?6:9,L=s>0?12:15,up=o.sleeve=='none'?'skin':top,um=o.sleeve=='none'?0:1,fo=o.sleeve=='long'?top:'skin',fm=o.sleeve=='long'?1:0;
  // arm: shoulder, upper arm, elbow, forearm, palm, four curled fingers and a thumb
  el(A,[s*.19,1.445,-.02],[.062*tg,.06*tg,.06*tg],.04,up,um);cap(A,[s*.188,1.435,-.02],[s*.25,1.17,-.03],.05*g,.041*g,.035,up,um);
  el(A+1,[s*.25,1.17,-.034],[.04*g,.042*g,.04*g],.03,fo,fm);cap(A+1,[s*.25,1.17,-.03],[s*.287,.945,.015],.04*g,.029*g,.03,fo,fm);
  if(o.cuff)cap(A+1,[s*.283,.97,.01],[s*.288,.94,.016],.034*g,.034*g,.012,fo,fm);
  el(A+2,[s*.293,.888,.03],[.017,.044,.039],.02);
  for(let i=0;i<4;i++){const z=.003+i*.0185,K=[s*.298,.85,z],M=[s*.288,.803,z+.004],T=[s*.266,.778,z+.006];cap(A+2,K,M,.0102,.0093,.009);cap(A+2,M,T,.0093,.0078,.008)}
  cap(A+2,[s*.287,.9,.058],[s*.275,.852,.078],.0125,.01,.01);
  // leg: thigh, knee, shin, calf, then a boot or a bare foot
  const low=o.shorts?'skin':bot,lm=o.shorts?0:1;
  cap(L,[s*.095,.93,0],[s*.105,.5,.015],.08*g,.056*g,.045,bot,1);el(L+1,[s*.105,.5,.032],[.05*g,.055*g,.05*g],.03,low,lm);
  cap(L+1,[s*.105,.5,.015],[s*.11,.11,-.015],.053*g,.039*g,.035,low,lm);el(L+1,[s*.107,.36,-.022],[.044*g,.09,.05*g],.04,low,lm);
  if(o.bare&&(o.bare==2||s>0)){cap(L+2,[s*.11,.055,-.03],[s*.116,.03,.115],.035,.026,.025);el(L+2,[s*.11,.05,-.045],[.03,.036,.034],.02);for(let i=0;i<5;i++)el(L+2,[s*(.116+(i-2)*.016),.02,.145-Math.abs(i-1.5)*.009],[.0085,.0085,.014],.008)}
  else{cap(L+2,[s*.11,.062,-.045],[s*.116,.045,.125],.046,.04,.03,'shoe',2);el(L+2,[s*.11,.04,-.05],[.043,.04,.045],.02,'shoe',2);cap(L+1,[s*.109,.2,-.012],[s*.11,.11,-.015],.048,.046,.02,'shoe',2)}}
 if(o.build)o.build(cap,el);return P}

// ---- turn the shapes into a skin ----
function sculpt(o,out){const P=human(o),N=P.length,D=new Float64Array(N),pal=o.pal,Z=o.zombie;
 const seg=(p,x,y,z)=>{if(p.e)return ell(x,y,z,p.a,p.r);const bx=p.c[0]-p.a[0],by=p.c[1]-p.a[1],bz=p.c[2]-p.a[2],ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2],bb=bx*bx+by*by+bz*bz;let h=bb?(ax*bx+ay*by+az*bz)/bb:0;h=h<0?0:h>1?1:h;return Math.hypot(ax-bx*h,ay-by*h,az-bz*h)-(p.r1+(p.r2-p.r1)*h)};
 const eyeR=Z?[.021,.017,.022]:[.0135,.0075,.011],mouth=o.mouth??(Z?[.034,.013,.04]:[.026,.0022,.02]);
 // everything that is cut out of the head and body: eye sockets, mouth, nose hole, sunken cheeks, wounds
 const holes=(x,y,z)=>{const ax=Math.abs(x);let d=Math.min(ell(ax,y,z,[.032,1.673,.084],eyeR),ell(x,y,z,[0,1.613,.074],mouth));
  if(o.nose===0)d=Math.min(d,ell(ax,y,z,[.007,1.655,.098],[.008,.017,.02]));
  if(o.wounds)for(const w of o.wounds)d=Math.min(d,ell(x,y,z,w,[w[3],w[4],w[5]]));return d};
 const soft=(x,y,z)=>{const ax=Math.abs(x);let d=9;if(Z){d=Math.min(ell(ax,y,z,[.058,1.632,.064],[.017,.026,.02]),ell(ax,y,z,[.082,1.7,.04],[.014,.03,.03]))}return d};
 function sdf(x,y,z,fill){let d=9,m=9,mi=0;for(let i=0;i<N;i++){const e=seg(P[i],x,y,z);if(fill)D[i]=e;if(e<m){m=e;mi=i}const k=P[i].k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
  const p=P[mi];
  if(p.mat==1){const f=fbm(x*9,y*5,z*9);d+=.0045*(f-.5)+.0028*Math.sin((y*1.3+f*.5)*70+x*23)*ss(.3,.7,fbm(x*4+3,y*4,z*4))}   // cloth folds
  else if(p.mat==0)d+=(Z?.0032:.0008)*(fbm(x*26,y*26,z*26)-.5);                                                          // skin
  if(o.ribs){const r=o.ribs,q=Math.hypot((x-r[0])/r[3],(y-r[1])/r[4]);if(q<1&&z*Math.sign(r[2])>0){const w=(1-q)**.6,s=Math.sin((y+Math.abs(x)*.35)*105);d+=w*(.012-(s>0?.011*s**1.4:.004*s))}} // ribs showing
  if(Z)d=smax(d,-soft(x,y,z),.03);d=smax(d,-holes(x,y,z),.011);if(o.extra)d=o.extra(x,y,z,d);return d}
 // paint: start from the colour of the nearest shape, then add what this person has on them
 function paint(x,y,z){let m=9,mi=0;for(let i=0;i<N;i++)if(D[i]<m){m=D[i];mi=i}const p=P[mi];let c=pal[p.col].slice(),mat=p.mat;
  if(o.paint){const r=o.paint(x,y,z,p.col,c,mat);if(r){c=r[0];mat=r[1]}}
  if(mat==1)c=c.map(v=>v*(.84+.3*fbm(x*14,y*14,z*14)));
  if(Z){ // rot, dirt and old blood
   if(mat==0){const b=fbm(x*7,y*7+2,z*7),v=fbm(x*23,y*23,z*23);c=mixc(c,[.25,.27,.2],ss(.42,.7,b)*.7);c=mixc(c,[.2,.12,.16],ss(.58,.72,v)*.55);if(Math.abs(fbm(x*11+5,y*11,z*11)-.5)<.012)c=mixc(c,[.12,.13,.2],.7)}
   else c=mixc(c,[.11,.09,.07],ss(.4,.75,fbm(x*5,y*3+9,z*5))*.75);
   let bl=0;for(const b of o.blood||[])bl=Math.max(bl,cl(1-ell(x,y,z,b,[b[3],b[4],b[5]])/.05)*b[6]);bl*=.55+.9*fbm(x*17,y*9,z*17);
   if(bl>.42){c=mixc(c,[.2,.018,.014],cl((bl-.42)*4));if(bl>.7)mat=3}}
  const hd=holes(x,y,z),hm=Z?.016:.0035;if(hd<hm){const t=cl(1-hd/hm);c=mixc(c,Z?[.13,.012,.01]:[.1,.05,.05],t);if(t>.5)mat=Z?3:mat}
  if(o.ribs){const r=o.ribs,q=Math.hypot((x-r[0])/r[3],(y-r[1])/r[4]);if(q<1&&z*Math.sign(r[2])>0){const s=Math.sin((y+Math.abs(x)*.35)*105),w=cl((1-q)*3);c=mixc(c,s>.15?[.6,.55,.42]:[.16,.02,.02],w);mat=s>.15?0:3}}
  return[c,mat]}
 const h=o.h||.0105,x0=-.44,y0=-.02,z0=-.26,nx=Math.ceil(.88/h),ny=Math.ceil(1.88/h),nz=Math.ceil(.56/h),C=4,G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 const cx=Math.ceil((nx-1)/C)+1,cy=Math.ceil((ny-1)/C)+1,cz=Math.ceil((nz-1)/C)+1,Q=new Float32Array(cx*cy*cz),qi=(i,j,k)=>i+cx*(j+cy*k);
 for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)Q[qi(i,j,k)]=sdf(x0+i*C*h,y0+j*C*h,z0+k*C*h);
 const band=C*h*1.8+.03;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=i/C|0,b=j/C|0,c=k/C|0;let m=9,v=0;for(let q=0;q<8;q++){const e=Q[qi(Math.min(cx-1,a+(q&1)),Math.min(cy-1,b+(q>>1&1)),Math.min(cz-1,c+(q>>2)))];if(Math.abs(e)<m){m=Math.abs(e);v=e}}
  G[id(i,j,k)]=m>band?v:sdf(x0+i*h,y0+j*h,z0+k*h)}
 const vi=new Int32Array(nx*ny*nz).fill(-1),V=[],T=[];
 const E=[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,X=0,Y=0,Zz=0;for(const[a,b,c,d,e,f]of E){const p=G[id(i+a,j+b,k+c)],q=G[id(i+d,j+e,k+f)];if((p<0)!==(q<0)){const t=p/(p-q);X+=a+(d-a)*t;Y+=b+(e-b)*t;Zz+=c+(f-c)*t;n++}}
  if(n){vi[id(i,j,k)]=V.length;V.push([x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Zz/n)*h])}}
 const q=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
  if(s!==(G[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
  if(s!==(G[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
  if(s!==(G[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
 const n=V.length;if(n>65535)throw new Error(o.id+': too many points '+n);const B=Buffer.alloc(8+n*16+T.length*2+1);B.writeUInt32LE(n,0);B.writeUInt32LE(T.length,4);let p=8;const X2=[];
 for(const v of V){B.writeInt16LE(Math.round(v[0]*16000),p);B.writeInt16LE(Math.round(v[1]*16000),p+2);B.writeInt16LE(Math.round(v[2]*16000),p+4);p+=6}
 for(const[x,y,z]of V){const e=.003;let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),c=sdf(x,y,z+e)-sdf(x,y,z-e);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
  let ao=0;for(const s of[.012,.035,.08])ao+=Math.max(0,s-sdf(x+a*s,y+b*s,z+c*s))/s;ao=1-Math.min(1,ao/2.1);
  sdf(x,y,z,1);const[col,mat]=paint(x,y,z);
  B.writeInt8(Math.round(a*127),p);B.writeInt8(Math.round(b*127),p+1);B.writeInt8(Math.round(c*127),p+2);for(let k=0;k<3;k++)B[p+3+k]=Math.round(255*cl(col[k]));B[p+6]=Math.round(255*ao);B[p+7]=mat;
  const W=new Float64Array(NB);for(let i=0;i<N;i++)W[P[i].b]=Math.max(W[P[i].b],Math.exp(-Math.max(0,D[i])*52));
  let i1=0;for(let i=1;i<NB;i++)if(W[i]>W[i1])i1=i;let i2=i1?0:1;for(let i=0;i<NB;i++)if(i!==i1&&W[i]>W[i2])i2=i;
  let w=W[i1]/(W[i1]+W[i2]);w=Math.min(1,.5+(w-.5)*1.2);B[p+8]=i1;B[p+9]=Math.min(255,Math.round(w*255));X2.push(i2);p+=10}
 if(p&1)p++;for(const t of T){B.writeUInt16LE(t,p);p+=2}
 fs.writeFileSync(out,Buffer.concat([B.subarray(0,p),Buffer.from(X2)]));console.log(o.id,n,'points',T.length/3,'triangles')}

// ---- the cast ----
const SK=[.66,.46,.35],DEAD=[.5,.52,.44];
const PEOPLE={
 // Jonah: tow truck driver. Grey hoodie, orange work vest with silver bands, jeans, boots, dark cap.
 hero:{id:'hero',h:.0092,g:1.02,tg:1.03,sleeve:'long',cuff:1,pal:{skin:SK,top:[.2,.21,.23],bot:[.085,.11,.19],shoe:[.07,.05,.04],vest:[.2,.21,.23],cap:[.045,.05,.075],hair:[.05,.04,.035],gear:[.05,.05,.05]},
  build(cap,el){cap(1,[0,1.06,-.005],[0,1.22,-.012],.108,.118,.03,'vest',1);cap(2,[0,1.24,-.015],[0,1.4,-.022],.13,.134,.03,'vest',1);cap(2,[-.072,1.36,.006],[.072,1.36,.006],.111,.111,.03,'vest',1);cap(2,[-.11,1.462,-.022],[.11,1.462,-.022],.06,.06,.02,'vest',1);
   el(3,[0,1.5,-.075],[.09,.058,.05],.04,'top',1);el(4,[0,1.735,-.012],[.089,.066,.104],.012,'cap',1);el(4,[0,1.726,.105],[.07,.0085,.062],.012,'cap',1);el(4,[0,1.66,-.07],[.07,.05,.04],.02,'hair',1);
   el(15,[-.185,.86,.0],[.026,.075,.05],.015,'gear',2);el(0,[0,1.035,-.003],[.117,.022,.112],.01,'gear',2)},
  paint(x,y,z,col,c,mat){if(col=='skin'&&y>1.57&&y<1.66&&z>-.02&&Math.abs(y-1.613)>.004)return[mixc(c,[.34,.25,.2],ss(1.662,1.625,y)*.45),0];return null}},
 // thin man in a torn check shirt. His left side is open to the ribs, his jaw hangs, one shoe is gone.
 walker:{id:'walker',zombie:1,h:.0118,g:.86,tg:.9,sleeve:'short',nose:0,bare:1,pal:{skin:DEAD,top:[.34,.18,.16],bot:[.16,.15,.13],shoe:[.06,.05,.045]},
  mouth:[.036,.02,.045],ribs:[.085,1.3,.1,.075,.11],wounds:[[-.2,1.36,.02,.03,.05,.03],[.03,1.71,.085,.03,.02,.02]],
  blood:[[0,1.58,.08,.06,.07,.05,1],[0,1.4,.11,.09,.13,.05,.8],[.29,.88,.03,.05,.09,.05,.9],[-.29,.88,.03,.05,.09,.05,.9],[.09,1.28,.1,.1,.12,.06,1]],
  paint(x,y,z,col,c){if(col=='top'){const k=(Math.sin(x*95)>.55?1:0)+(Math.sin(y*95)>.55?1:0);if(fbm(x*6+1,y*6,z*6)>.62&&y<1.25)return[DEAD,0];return[c.map(v=>v*(1-.3*k)),1]}return null}},
 // woman with long black hair over her face, in a stained pale night dress, barefoot. Half her face is gone.
 widow:{id:'widow',zombie:1,h:.0118,g:.8,tg:.84,sh:.88,hip:1.12,sleeve:'none',shorts:1,bare:2,nose:1,pal:{skin:[.56,.57,.52],top:[.6,.58,.5],bot:[.58,.56,.48],shoe:[0,0,0]},
  wounds:[[.05,1.645,.06,.03,.035,.03],[.12,1.02,.09,.035,.05,.03],[-.26,1.1,.0,.025,.05,.03]],
  blood:[[.04,1.62,.08,.06,.08,.05,1],[0,1.32,.1,.1,.2,.06,.9],[.1,1.02,.1,.09,.12,.06,1],[.29,.88,.03,.05,.1,.05,1],[-.29,.88,.03,.05,.1,.05,1],[0,.9,.09,.1,.1,.05,.5]],
  build(cap,el){for(const s of[1,-1])cap(s>0?12:15,[s*.095,.93,0],[s*.103,.62,.012],.092,.085,.05,'bot',1)}},
 // huge man in mechanic's overalls. Bald, thick neck, a bite out of his shoulder. Slow and very hard to stop.
 brute:{id:'brute',zombie:1,h:.0125,g:1.18,tg:1.2,sh:1.05,neck:1.25,belly:.07,sleeve:'short',nose:1,pal:{skin:[.5,.48,.42],top:[.36,.34,.3],bot:[.13,.19,.26],shoe:[.05,.045,.04]},
  wounds:[[.17,1.5,.02,.05,.04,.05],[-.05,1.72,.07,.025,.02,.02]],
  blood:[[0,1.58,.08,.07,.07,.05,1],[.17,1.46,.02,.1,.12,.09,1],[0,1.2,.15,.14,.16,.08,.7],[.3,.88,.03,.06,.1,.06,1],[-.3,.88,.03,.06,.1,.06,1]],
  paint(x,y,z,col,c){if(col=='top'&&((z>0&&y<1.36&&Math.abs(x)<.105)||(Math.abs(Math.abs(x)-.075)<.022&&y>=1.36)||y<1.14))return[[.13,.19,.26],1];return null}},
 // lean and fast, in a dark hooded top. You see teeth and two pale eyes inside the hood, and not much else.
 runner:{id:'runner',zombie:1,h:.0118,g:.9,tg:.92,sleeve:'long',nose:0,bare:0,pal:{skin:[.46,.47,.42],top:[.075,.08,.09],bot:[.1,.1,.11],shoe:[.2,.2,.19]},
  mouth:[.04,.024,.045],wounds:[[.27,1.1,-.02,.03,.06,.03],[-.1,.7,.05,.03,.06,.03]],
  blood:[[0,1.6,.08,.07,.06,.05,1],[0,1.42,.1,.08,.1,.05,.8],[.29,.88,.03,.05,.1,.05,1],[-.29,.88,.03,.05,.1,.05,1],[-.1,.7,.05,.07,.12,.06,1]],
  build(cap,el){el(4,[0,1.7,-.022],[.1,.112,.112],.02,'top',1);el(3,[0,1.52,-.05],[.095,.07,.07],.04,'top',1)},
  extra(x,y,z,d){return smax(d,-ell(x,y,z,[0,1.66,.085],[.066,.082,.075]),.012)*1+0>d&&y>1.56?Math.max(d,-ell(x,y,z,[0,1.66,.085],[.066,.082,.075])):d}}};
// the hood is hollow at the front: put the face back inside it
{const R=PEOPLE.runner,face=(x,y,z)=>{const ax=Math.abs(x);let d=Math.min(ell(x,y,z,[0,1.69,0],[.072,.085,.086]),ell(x,y,z,[0,1.64,.04],[.052,.05,.045]),ell(x,y,z,[0,1.6,.045],[.04,.03,.03]));
  d=Math.max(d,-ell(ax,y,z,[.032,1.673,.084],[.021,.017,.022]));return Math.max(d,-ell(x,y,z,[0,1.613,.074],R.mouth))};
 R.extra=(x,y,z,d)=>{if(y<1.55||z<-.02)return d;const cut=-ell(x,y,z,[0,1.662,.09],[.064,.08,.08]);return Math.min(Math.max(d,cut),face(x,y,z))};
 const p0=R.paint;R.paint=(x,y,z,col,c)=>{if(y>1.57&&z>.0&&ell(x,y,z,[0,1.662,.09],[.068,.084,.084])<0)return[[.46,.47,.42],0];return null}}
export function bakeAll(dir='gen',force){fs.mkdirSync(dir,{recursive:true});for(const c of CAST){const f=`${dir}/${c.id}.bin`;if(force||!fs.existsSync(f))sculpt(PEOPLE[c.id],f)}}
if((process.argv[1]||'').endsWith('bake.mjs'))bakeAll('gen',1);
