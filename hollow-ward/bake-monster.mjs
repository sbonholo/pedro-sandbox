// Sculpts the monster from soft shapes (bones, ribs, tendons, knuckles), turns it into one smooth
// skin and works out which bone moves each point. Output: gen/monster0.bin (floor 1) to gen/monster2.bin (floor 3)
import fs from 'fs';
import {rig,TH,TI,ARMS,HORNS} from './src/rig.js';
// v: which monster, 0 to 2
export function bake(out,v=0){const{BONES,HEADS}=rig(v);const NB=BONES.length,bi=n=>BONES.findIndex(b=>b[0]==n);
const P=[];const cap=(b,a,c,r1,r2=r1,k=.05)=>P.push({b,a,c,r1,r2,k}),ball=(b,a,r,k=.03)=>cap(b,a,a,r,r,k);
// pelvis, waist, ribcage, shoulders
cap(0,[0,1.1,0],[0,1.2,-.01],.1,.08);cap(0,[-.09,1.12,0],[.09,1.12,0],.074);
cap(1,[0,1.2,-.01],[0,1.42,-.02],.068,.092);cap(2,[0,1.45,-.02],[0,1.72,-.045],.118,.138,.07);cap(2,[-.07,1.6,-.01],[.07,1.6,-.01],.112,.112,.07);
cap(2,[-.19,1.83,-.03],[.19,1.83,-.03],.054,.054,.06);cap(2,[0,1.8,-.08],[0,1.45,-.12],.045,.03,.04);
{const w=[.11,.08,.17,.08,.1,.08,.07,.2][v];cap(2,[-w,1.85,-.02],[w,1.85,-.02],.052,.052,.05)} // wider top of the chest, to carry two necks
for(const H of HEADS){const N=bi(H.n),K=bi(H.h),J=bi(H.j),hc=(b,a,c,r1,r2=r1,k=.05)=>cap(b,TH(H,a),TH(H,c),r1*H.s,r2*H.s,k*H.s),hb=(b,a,r,k=.03)=>hc(b,a,a,r,r,k);
 hc(N,[0,1.8,-.035],[0,2.04,.04],.05,.044,.05);hc(N,[.05,1.84,0],[.02,2.02,.06],.016,.014,.02);hc(N,[-.05,1.84,0],[-.02,2.02,.06],.016,.014,.02);hb(N,[0,1.935,.046],.018,.02);
 hc(K,[0,2.12,.05],[0,2.27,-.01],.1,.116,.04);hb(K,[0,2.265,-.045],.108,.05);hc(K,[0,2.17,.09],[0,2.09,.12],.08,.06,.04);
 hc(K,[-.055,2.207,.127],[.055,2.207,.127],.024,.024,.03);hc(K,[0,2.19,.143],[0,2.137,.169],.013,.016,.02);hc(K,[-.045,2.087,.128],[.045,2.087,.128],.03,.03,.03);
 for(const s of[1,-1]){hb(K,[s*.067,2.136,.104],.03);hc(J,[s*.068,2.07,.065],[s*.046*H.m,1.93-(H.m-1)*.2,.12],.025,.024,.025)}hc(J,[-.04*H.m,1.915-(H.m-1)*.2,.136],[.04*H.m,1.915-(H.m-1)*.2,.136],.028,.028,.025)}
// bone spikes down the back
for(let i=0;i<7;i++){const y=1.27+i*.085,l=(.075+.05*Math.sin(i*1.3+1)**2)*[1,.45,1.25,.2,.7,1.9,.12,1.5][v];cap(i<3?1:2,[0,y,-.085-(i>2?.03:0)],[0,y+.035,-.1-(i>2?.03:0)-l],.02,.0035,.018)}
for(const s of[1,-1]){const A=s>0?6:9,L=s>0?12:15;
 cap(0,[s*.135,1.17,-.01],[s*.07,1.238,.046],.028,.021,.03); // cheekbone, hip crest
 cap(2,[s*.025,1.846,.056],[s*.2,1.866,.0],.016,.014,.02);cap(2,[s*.07,1.77,-.125],[s*.15,1.62,-.135],.032,.022,.035); // collar bone, shoulder blade
 ball(A,[s*.216,1.815,-.02],.058,.04);cap(A,[s*.21,1.82,-.02],[s*.33,1.6,-.03],.046,.039);cap(A,[s*.33,1.6,-.03],[s*.44,1.36,-.04],.039,.03);
 ball(A+1,[s*.442,1.357,-.047],.037);cap(A+1,[s*.44,1.36,-.04],[s*.5,1.18,-.02],.032,.037);cap(A+1,[s*.5,1.18,-.02],[s*.6,.88,.02],.037,.021);cap(A+1,[s*.47,1.3,-.01],[s*.59,.92,.035],.012,.01,.02);
 ball(A+2,[s*.6,.886,.02],.027);cap(A+2,[s*.6,.88,.02],[s*.635,.77,.035],.027,.033,.03);
 [[-.035,.045,.35],[-.012,.055,.44],[.014,.045,.42],[.036,.03,.33]].forEach(([dx,,l],i)=>{const x=s*.635+s*dx*.4,z=.035+(i-1.5)*.024,kx=x+s*(.02+dx*.4),ky=.77-l*.45,tx=kx-s*.014,ty=.77-l;
  ball(A+2,[x,.767,z],.017,.012);cap(A+2,[x,.765,z],[kx,ky,z+.022],.0135,.012,.016);ball(A+2,[kx,ky,z+.022],.0155,.01);cap(A+2,[kx,ky,z+.022],[(kx+tx)/2,(ky+ty)/2+.01,z+.02],.012,.0095,.01);cap(A+2,[(kx+tx)/2,(ky+ty)/2+.01,z+.02],[tx,ty,z+.004],.0095,.003,.008)});
 cap(A+2,[s*.61,.83,.05],[s*.588,.75,.082],.015,.012,.016);cap(A+2,[s*.588,.75,.082],[s*.578,.69,.09],.012,.004,.01);
 cap(L,[s*.1,1.1,0],[s*.14,.8,.025],.075,.053);cap(L,[s*.14,.8,.025],[s*.15,.6,.03],.053,.04);ball(L+1,[s*.15,.602,.056],.045);
 cap(L+1,[s*.15,.6,.035],[s*.155,.42,-.012],.041,.046);cap(L+1,[s*.155,.42,-.012],[s*.16,.09,-.02],.046,.023);cap(L+1,[s*.152,.56,.062],[s*.16,.14,.002],.015,.011,.02);
 ball(L+2,[s*.183,.1,-.022],.02,.015);ball(L+2,[s*.138,.105,-.022],.02,.015);cap(L+2,[s*.16,.06,-.05],[s*.165,.035,.13],.032,.026,.03);
 for(let i=0;i<4;i++)cap(L+2,[s*(.14+i*.017),.03,.12],[s*(.132+i*.024),.016,.205-Math.abs(i-1)*.012],.015,.007,.012)}
// floor 2: a second pair of thin arms reaching out of the chest
if(ARMS(v))for(const s of[1,-1]){const A=BONES.findIndex(b=>b[0]==(s>0?'arm2L':'arm2R'));ball(A,[s*.15,1.56,.07],.045,.04);cap(A,[s*.15,1.56,.07],[s*.24,1.34,.34],.03,.022);ball(A+1,[s*.24,1.34,.34],.028);cap(A+1,[s*.24,1.34,.34],[s*.19,1.4,.64],.024,.015);ball(A+2,[s*.19,1.4,.65],.026);
 for(let i=0;i<4;i++){const a=(i-1.5)*.5,x=s*.19+Math.sin(a)*.03,y=1.4+Math.cos(a)*.012;cap(A+2,[x,y,.66],[x+Math.sin(a)*.05,y+.03,.76],.011,.009,.012);cap(A+2,[x+Math.sin(a)*.05,y+.03,.76],[x+Math.sin(a)*.055,y-.03,.86-Math.abs(a)*.03],.009,.0025,.008)}}
// floor 3: horns on the middle head, and shoulder spikes
if(v==4){ball(1,[0,1.31,.05],.15,.08);cap(1,[-.05,1.26,.06],[.05,1.26,.06],.13,.13,.07)} // full of water
if(v==5)for(const s of[1,-1]){const A=s>0?6:9;for(const[p,q,r,b]of[[[.22,1.85,-.03],[.27,2.12,-.06],.03,A],[[.28,1.76,-.04],[.42,1.97,-.09],.026,A],[[.17,1.86,-.05],[.16,2.05,-.12],.024,2],[[.36,1.55,-.05],[.5,1.66,-.15],.022,A],[[.46,1.33,-.05],[.56,1.4,-.2],.024,A+1],[[.52,1.13,-.03],[.64,1.17,-.16],.02,A+1]])cap(b,[s*p[0],p[1],p[2]],[s*q[0],q[1],q[2]],r,.003,.014)} // ice
if(HORNS(v)){const H=HEADS[0],K=bi('head');for(const s of[1,-1]){const h=[[.06,2.32,.03],[.15,2.41,.01],[.225,2.43,-.03],[.265,2.5,-.05]].map(p=>TH(H,[s*p[0],p[1]-.02,p[2]]));cap(K,h[0],h[1],.03,.024,.03);cap(K,h[1],h[2],.024,.016,.012);cap(K,h[2],h[3],.016,.004,.01);cap(K,h[1],TH(H,[s*.12,2.5,.03]),.014,.003,.01);const A=s>0?6:9;cap(A,[s*.22,1.85,-.03],[s*.31,1.99,-.08],.028,.004,.02);cap(A,[s*.28,1.75,-.05],[s*.39,1.86,-.1],.022,.003,.02);cap(A+1,[s*.45,1.36,-.06],[s*.49,1.44,-.19],.022,.003,.02)}}
const chestMouth=(x,y,z)=>ARMS(v)?ell(x,y,z,0,1.52,.125,.04+.012*Math.sin(y*60),.17,.085):9;
const N=P.length,D=new Float64Array(N);
const seg=(p,x,y,z)=>{const bx=p.c[0]-p.a[0],by=p.c[1]-p.a[1],bz=p.c[2]-p.a[2],ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2],bb=bx*bx+by*by+bz*bz;let h=bb?(ax*bx+ay*by+az*bz)/bb:0;h=h<0?0:h>1?1:h;return Math.hypot(ax-bx*h,ay-by*h,az-bz*h)-(p.r1+(p.r2-p.r1)*h)};
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>(Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz)-1)*Math.min(rx,ry,rz);
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25},ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const HOLES=(x,y,z)=>{let d=chestMouth(x,y,z);for(const H of HEADS){const[a,b,c]=TI(H,x,y,z),m=H.m;d=Math.min(d,H.s*Math.min(ell(a,b,c,0,2.012-(m-1)*.1,.165,.054*m,.086*m,.09),H.eye=='none'?9:ell(Math.abs(a),b,c,.047,2.166,.16,.037,.036,.046)))}return d};
function sdf(x,y,z,fill){let d=9;for(let i=0;i<N;i++){const e=seg(P[i],x,y,z);if(fill)D[i]=e;const k=P[i].k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
 const ax=Math.abs(x);
 if(y>1.28&&y<1.8&&z>-.1){const m=Math.min(1,(y-1.28)*9,(1.8-y)*9)*Math.min(1,ax*16),r=Math.sin((y+ax*.5)*112);d-=m*(r>0?.0085*r**1.5:.004*r)}          // ribs
 if(z>.02&&y>1.5&&y<1.82)d-=.006*Math.exp(-((ax/.018)**2))*Math.min(1,(y-1.5)*10,(1.82-y)*12);                                                    // breastbone
 if(z<-.06&&y>1.15&&y<1.97&&ax<.05)d-=.014*Math.max(0,Math.sin(y*82))*(1-ax/.05);                                                                 // backbone
 d+=.0026*Math.sin(x*61+y*23)*Math.sin(y*47+z*30)*Math.sin(z*71-x*19)+.0011*Math.sin(x*173+z*91)*Math.sin(y*151-x*37)*Math.sin(z*197+y*61);        // uneven skin
 if(v!=4)d=smax(d,-ell(x,y,z,0,1.335,.115,.085,.13,.07),.05);                                                                                              // hollow belly
 if(ARMS(v)&&z>-.02)d=smax(d,-chestMouth(x,y,z),.014);
 if(y>1.8)for(const H of HEADS){const[a,b,c]=TI(H,x,y,z),aa=Math.abs(a),m=H.m,S=H.s;d=smax(d,-S*ell(aa,b,c,.108,2.2,.07,.03,.05,.05),.03);d=smax(d,-S*ell(aa,b,c,.078,2.056,.118,.03,.046,.044),.025);          // temples, cheeks
  d=smax(d,-S*ell(a,b,c,0,2.012-(m-1)*.1,.165,.054*m,.086*m,.09),.012);if(H.eye!='none')d=smax(d,-S*ell(aa,b,c,.047,2.166,.16,.037,.036,.046),.012);d=smax(d,-S*ell(aa,b,c,.012,2.118,.168,.007,.013,.02),.006)} // mouth, eyes, nose
 return d}
const dark=(x,y,z)=>Math.min(1,Math.max(0,1-HOLES(x,y,z)/.02));
{const X2=[],h=.0115,x0=-.81,y0=-.03,z0=-.25,nx=142,ny=v>1?236:222,nz=ARMS(v)?102:46,C=4;const G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 // coarse pass first, so the fine pass only works near the skin
 const cx=Math.ceil((nx-1)/C)+1,cy=Math.ceil((ny-1)/C)+1,cz=Math.ceil((nz-1)/C)+1,Q=new Float32Array(cx*cy*cz),qi=(i,j,k)=>i+cx*(j+cy*k);
 for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)Q[qi(i,j,k)]=sdf(x0+i*C*h,y0+j*C*h,z0+k*C*h);
 const band=C*h*1.8+.03;let fine=0;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=i/C|0,b=j/C|0,c=k/C|0;let m=9,v=0;for(let q=0;q<8;q++){const e=Q[qi(Math.min(cx-1,a+(q&1)),Math.min(cy-1,b+(q>>1&1)),Math.min(cz-1,c+(q>>2)))];if(Math.abs(e)<m){m=Math.abs(e);v=e}}
  if(m>band)G[id(i,j,k)]=v;else{G[id(i,j,k)]=sdf(x0+i*h,y0+j*h,z0+k*h);fine++}}
 const vi=new Int32Array(nx*ny*nz).fill(-1),V=[],T=[];
 const E=[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,X=0,Y=0,Z=0;for(const[a,b,c,d,e,f]of E){const p=G[id(i+a,j+b,k+c)],q=G[id(i+d,j+e,k+f)];if((p<0)!==(q<0)){const t=p/(p-q);X+=a+(d-a)*t;Y+=b+(e-b)*t;Z+=c+(f-c)*t;n++}}
  if(n){vi[id(i,j,k)]=V.length;V.push([x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h])}}
 const q=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
  if(s!==(G[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
  if(s!==(G[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
  if(s!==(G[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
 const n=V.length;if(n>65535)throw new Error('too many points: '+n);const B=Buffer.alloc(8+n*13+T.length*2+1);B.writeUInt32LE(n,0);B.writeUInt32LE(T.length,4);let o=8;
 for(const v of V){B.writeInt16LE(Math.round(v[0]*8000),o);B.writeInt16LE(Math.round(v[1]*8000),o+2);B.writeInt16LE(Math.round(v[2]*8000),o+4);o+=6}
 for(const[x,y,z]of V){const e=.003;let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),c=sdf(x,y,z+e)-sdf(x,y,z-e);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
  let ao=0;for(const s of[.015,.04,.09])ao+=Math.max(0,s-sdf(x+a*s,y+b*s,z+c*s))/s;ao=1-Math.min(1,ao/2.1);
  B.writeInt8(Math.round(a*127),o);B.writeInt8(Math.round(b*127),o+1);B.writeInt8(Math.round(c*127),o+2);B[o+3]=Math.round(255*ao);B[o+4]=Math.round(255*dark(x,y,z));
  sdf(x,y,z,1);const W=new Float64Array(NB);for(let i=0;i<N;i++)W[P[i].b]=Math.max(W[P[i].b],Math.exp(-Math.max(0,D[i])*46));
  let i1=0;for(let i=1;i<NB;i++)if(W[i]>W[i1])i1=i;let i2=i1?0:1;for(let i=0;i<NB;i++)if(i!==i1&&W[i]>W[i2])i2=i;
  let w=W[i1]/(W[i1]+W[i2]);w=Math.min(1,.5+(w-.5)*1.15);B[o+5]=i1;B[o+6]=Math.min(254,Math.round(w*255));X2.push(i2);o+=7}
 if(o&1)o++;for(const t of T){B.writeUInt16LE(t,o);o+=2}
 fs.writeFileSync(out,Buffer.concat([B.subarray(0,o),Buffer.from(X2)]));console.log('monster',v,n,'points',T.length/3,'triangles',(fine/G.length*100).toFixed(0)+'% fine')}
}
if(process.argv[1].endsWith('bake-monster.mjs')){fs.mkdirSync('gen',{recursive:true});for(const v of[0,1,2,3,4,5,6,7])bake(`gen/monster${v}.bin`,v)}
