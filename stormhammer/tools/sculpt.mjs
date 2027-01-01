// Sculpts every 3D model as a soft clay shape, bakes shade and colour into it, writes art/models.bin.gz
import fs from 'fs';import {gzipSync} from 'fflate';
const {min,max,abs,sin,cos,sqrt,hypot,floor,PI}=Math,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647-1e6|0)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const n3=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 return mix(mix(mix(h3(i,j,k),h3(i+1,j,k),a),mix(h3(i,j+1,k),h3(i+1,j+1,k),a),b),mix(mix(h3(i,j,k+1),h3(i+1,j,k+1),a),mix(h3(i,j+1,k+1),h3(i+1,j+1,k+1),a),b),c)};
const fbm=(x,y,z)=>n3(x,y,z)*.55+n3(x*2.1,y*2.1,z*2.1)*.3+n3(x*4.3,y*4.3,z*4.3)*.15;
// ---- shapes
const sph=(x,y,z,r)=>p=>hypot(p[0]-x,p[1]-y,p[2]-z)-r;
const ell=(x,y,z,a,b,c)=>p=>{const X=(p[0]-x),Y=(p[1]-y),Z=(p[2]-z),k0=hypot(X/a,Y/b,Z/c),k1=hypot(X/a/a,Y/b/b,Z/c/c);return k1<1e-6?-min(a,b,c):k0*(k0-1)/k1};
const box=(x,y,z,a,b,c,r=.02)=>p=>{const X=abs(p[0]-x)-a+r,Y=abs(p[1]-y)-b+r,Z=abs(p[2]-z)-c+r;return hypot(max(X,0),max(Y,0),max(Z,0))+min(max(X,Y,Z),0)-r};
const cone=(ax,ay,az,bx,by,bz,r1,r2=r1)=>p=>{const X=bx-ax,Y=by-ay,Z=bz-az,t=clamp(((p[0]-ax)*X+(p[1]-ay)*Y+(p[2]-az)*Z)/(X*X+Y*Y+Z*Z));return hypot(p[0]-ax-X*t,p[1]-ay-Y*t,p[2]-az-Z*t)-mix(r1,r2,t)};
const tor=(y,R,r,sx=1,sz=1,ry=1)=>p=>hypot(hypot(p[0]/sx,p[2]/sz)-R,(p[1]-y)/ry)-r;
const cyl=(y0,y1,r0,r1,rd=.01)=>p=>{const t=clamp((p[1]-y0)/(y1-y0)),d=hypot(p[0],p[2])-mix(r0,r1,t)+rd,e=max(y0-p[1],p[1]-y1)+rd;return hypot(max(d,0),max(e,0))+min(max(d,e),0)-rd};
const rot=(f,ax,a,o=[0,0,0])=>{const c=cos(a),s=sin(a),[i,j]=ax==='x'?[1,2]:ax==='y'?[2,0]:[0,1];return p=>{const q=[p[0]-o[0],p[1]-o[1],p[2]-o[2]],u=q[i],v=q[j];q[i]=c*u+s*v;q[j]=-s*u+c*v;q[0]+=o[0];q[1]+=o[1];q[2]+=o[2];return f(q)}};
const sx=f=>p=>f([abs(p[0]),p[1],p[2]]);
const inter=(a,b)=>p=>max(a(p),b(p)),cut=(a,b)=>p=>max(a(p),-b(p));
const shell=(f,t)=>p=>abs(f(p))-t;
function rock(x,y,z,a,b,c,seed,n=15,sq=.05){const R=rng(seed),D=[];for(let i=0;i<n;i++){const u=1-2*(i+.5)/n,t=i*2.39996+R()*.7,q=sqrt(1-u*u);D.push([q*cos(t),u,q*sin(t),.78+R()*.2])}
 return p=>{const X=(p[0]-x)/a,Y=(p[1]-y)/b,Z=(p[2]-z)/c;let s=0;const k=18;for(const d of D)s+=Math.exp(k*(X*d[0]+Y*d[1]+Z*d[2]-d[3]));return Math.log(s)/k*min(a,b,c)+(fbm(p[0]*5/a*.5+seed,p[1]*5,p[2]*5)-.5)*sq*min(a,b,c)}}
// ---- a model is a list of [shape, colour, options]; options: m metal, r rough, e glow, t realm tint, k softness, sub cut
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const IV=0xc9d3e6,GO=0xffc23d,CO=0x2456c8,DK=0x28304a,CY=0x7fe9ff,LE=0x6b3f26,ST=0x8d8892,SD=0x4b4752,MT={m:.55,r:.34},GD={m:.75,r:.3},CL={m:0,r:.9},GL={e:1,r:.4};
const sdf=L=>p=>{let d=1e9;for(const s of L){const v=s[0](p),o=s[2]||{};if(o.sub){d=max(d,-v);continue}const k=o.k||0;if(k){const h=max(k-abs(d-v),0)/k;d=min(d,v)-h*h*k*.25}else d=min(d,v)}return d};
function matAt(L,p){let d=1e9,b=L[0];for(const s of L){if(s[2]?.sub){if(-s[0](p)>-.012&&s[2].paint)b=s;continue}const v=s[0](p);if(v<d-.0005){d=v;b=s}}return b}
function mesh(name,L,B,cell,opt={}){
 const f=sdf(L),[x0,y0,z0,x1,y1,z1]=B,nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil((y1-y0)/cell)+1,nz=Math.ceil((z1-z0)/cell)+1,G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)G[id(i,j,k)]=f([x0+i*cell,y0+j*cell,z0+k*cell]);
 const V=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],C=[0,1,2,3,4,5,6,7].map(c=>[c&1,c>>1&1,c>>2&1]),E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;const g=[];for(let c=0;c<8;c++){g[c]=G[id(i+C[c][0],j+C[c][1],k+C[c][2])];if(g[c]<0)m|=1<<c}if(m===0||m===255)continue;
  let X=0,Y=0,Z=0,n=0;for(const[a,b]of E)if((g[a]<0)!==(g[b]<0)){const t=g[a]/(g[a]-g[b]);X+=mix(C[a][0],C[b][0],t);Y+=mix(C[a][1],C[b][1],t);Z+=mix(C[a][2],C[b][2],t);n++}
  V[id(i,j,k)]=P.length;P.push([x0+(i+X/n)*cell,y0+(j+Y/n)*cell,z0+(k+Z/n)*cell])}
 const q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
  if(s!==G[id(i+1,j,k)]<0)q(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j-1,k)],V[id(i,j,k)],!s);
  if(s!==G[id(i,j+1,k)]<0)q(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k-1)],V[id(i,j,k)],!s);
  if(s!==G[id(i,j,k+1)]<0)q(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i-1,j,k)],V[id(i,j,k)],!s)}
 const N=P.length,pos=new Float32Array(N*3),nor=new Int8Array(N*3),col=new Uint8Array(N*3),pm=new Uint8Array(N*4),e=cell*.55,sc=opt.ao||cell*9;
 const grad=(p,e)=>{const a=f([p[0]+e,p[1],p[2]])-f([p[0]-e,p[1],p[2]]),b=f([p[0],p[1]+e,p[2]])-f([p[0],p[1]-e,p[2]]),c=f([p[0],p[1],p[2]+e])-f([p[0],p[1],p[2]-e]),l=hypot(a,b,c)||1;return[a/l,b/l,c/l,l/(2*e)]};
 P.forEach((p,i)=>{let g=grad(p,e);const d=clamp(f(p)/max(g[3],.5),-cell*.5,cell*.5);p[0]-=g[0]*d;p[1]-=g[1]*d;p[2]-=g[2]*d;g=grad(p,e);
  let ao=0,w=1,ws=0;for(let s=1;s<=5;s++){const h=sc*s/5;ao+=w*clamp(f([p[0]+g[0]*h,p[1]+g[1]*h,p[2]+g[2]*h])/h);ws+=w;w*=.8}ao=ss(0,.95,ao/ws);
  let c=[0,0,0];const o={r:0,m:0,e:0,t:0},J=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],jn=J.length;for(const q of J){const P=[0,1,2].map(j=>p[j]+q[j]*cell*.6),s=matAt(L,P),z={r:.75,m:0,e:0,t:0,...s[2]},h=hex(typeof s[1]==='function'?s[1](P,g,z):s[1]);for(let j=0;j<3;j++)c[j]+=h[j]/jn;for(const k in o)o[k]+=z[k]/jn}
  const sh=(.38+.62*ao)*(opt.grad?mix(opt.grad,1,clamp((p[1]-y0)/(y1-y0))):1);c=c.map((v,j)=>clamp(v*mix(mix(sh,1,j===2?.14:0),1,o.e)));
  pos.set(p,i*3);for(let j=0;j<3;j++){nor[i*3+j]=Math.round(g[j]*127);col[i*3+j]=Math.round(c[j]*255)}pm.set([o.m,o.r,o.e,o.t].map(v=>Math.round(clamp(v)*255)),i*4)});
 const qp=new Uint16Array(N*3),S=[x1-x0,y1-y0,z1-z0];for(let i=0;i<N;i++)for(let j=0;j<3;j++)qp[i*3+j]=Math.round(clamp((pos[i*3+j]-B[j])/S[j])*65535);
 const ix=N<65536?new Uint16Array(I):new Uint32Array(I);console.log(name,N,I.length/3);M.push({name,N,I:I.length,w:N<65536?2:4,B,bufs:[qp,nor,col,pm,ix]})}
const M=[];
// ---- HERO
const fur=(y,R,r,sxx,sz,am)=>p=>tor(y,R,r,sxx,sz)(p)+(n3(p[0]*34,p[1]*20,p[2]*34)-.5)*am;
mesh('h_torso',[
 [ell(0,.315,0,.235,.19,.18),IV,MT],[ell(0,.1,0,.155,.15,.125),DK,{...CL,k:.03}],
 [p=>{const a=Math.atan2(p[0],p[2]);return cyl(-.13,.05,.25,.165,.02)([p[0]*(1+.05*cos(a*8)),p[1],p[2]*(1+.05*cos(a*8))])},CO,CL],
 [p=>{const a=Math.atan2(p[0],p[2]);return cyl(-.145,-.095,.262,.248,.014)([p[0]*(1+.05*cos(a*8)),p[1],p[2]*(1+.05*cos(a*8))])},GO,GD],
 [tor(.05,.165,.034,1,.86),LE,{r:.6}],[box(0,.05,.16,.055,.048,.03,.015),GO,GD],
 [inter(shell(ell(0,.315,0,.24,.195,.185),.02),p=>abs(p[1]-.2-.45*abs(p[0]))-.024),GO,GD],
 [rot(box(0,.33,.19,.052,.052,.035,.014),'z',PI/4,[0,.33,.19]),GO,GD],[rot(box(0,.33,.205,.034,.034,.035,.01),'z',PI/4,[0,.33,.205]),CY,GL],
 [fur(.49,.145,.07,1.2,1,.03),0xf6efe2,CL]],[-.4,-.28,-.34,.4,.64,.34],.0125);
const zig=p=>{const x=abs(p[0])-.02;let d=1e9;const S=[[.0,.56,.12,.0,.72,.0],[0,.72,0,0,.64,-.05],[0,.64,-.05,0,.8,-.24]];for(let i=0;i<3;i++){const s=S[i];d=min(d,cone(...s,[.06,.05,.05][i],[.045,.05,.008][i])(p))}return max(d,x)};
mesh('h_head',[
 [ell(0,.3,0,.29,.285,.285),IV,MT],
 [inter(shell(ell(0,.3,0,.29,.285,.285),.02),p=>min(max(abs(p[1]-.3)-.082,.04-p[2]),max(abs(p[0])-.03,abs(p[1]-.17)-.13,-p[2]))),0x10131f,{sub:1,paint:1}],
 [ell(0,.3,0,.268,.263,.263),0x0c0f1a,{r:.5}],
 [sx(rot(box(.105,.3,.25,.062,.032,.03,.016),'z',-.25,[.105,.3,.25])),CY,GL],
 [inter(shell(ell(0,.3,0,.298,.293,.293),.022),p=>min(max(abs(p[1]-.41)-.027,-.05-p[2]),abs(p[1]-.035)-.05,max(abs(p[0])-.032,.4-p[1]))),GO,GD],
 [sx(p=>{const q=[p[1]-.3,p[0]-.285,p[2]+.02];return cyl(-.03,.035,.1,.082,.015)(q)}),GO,GD],[sx(sph(.315,.3,-.02,.045)),CO,{r:.4,m:.3}],
 [zig,CY,{e:.55,r:.3}]],[-.4,-.03,-.34,.4,.85,.36],.0125);
mesh('h_armU',[[cone(0,0,0,0,-.24,0,.075,.07),DK,CL],[cut(ell(.02,.03,0,.155,.145,.15),p=>p[1]+.045),IV,MT],[inter(shell(ell(.02,.03,0,.158,.148,.153),.02),p=>abs(p[1]+.035)-.028),GO,GD],[sph(.1,.12,0,.035),GO,GD]],[-.2,-.34,-.2,.22,.22,.2],.0125);
mesh('h_armL',[[cone(0,0,0,0,-.16,0,.072,.092),IV,MT],[p=>tor(-.165,.088,.02)(p),GO,GD],[p=>tor(-.02,.07,.018)(p),GO,GD],[ell(0,-.235,0,.085,.08,.088),LE,{r:.7}],[p=>{let d=1e9;for(let i=0;i<3;i++)d=min(d,sph(0,-.2-.045*i,.075,.03)(p));return d},LE,{r:.7,k:.01}]],[-.14,-.35,-.14,.14,.1,.15],.0115);
mesh('h_legU',[[cone(0,.02,0,0,-.2,0,.105,.088),DK,CL]],[-.14,-.32,-.14,.14,.15,.14],.016);
mesh('h_legL',[[cone(0,0,0,0,-.17,0,.08,.098),IV,MT],[ell(0,-.24,.055,.105,.085,.165),IV,{...MT,k:.07}],[inter(ell(0,-.25,.055,.118,.09,.18),p=>p[1]+.262),LE,{r:.8}],[cut(ell(0,-.24,.055,.112,.092,.172),p=>-(p[2]-.14)),GO,GD],[p=>tor(-.0,.088,.024)(p),GO,GD],[sph(0,.0,.085,.045),GO,GD]],[-.16,-.33,-.18,.16,.12,.26],.0125);
// ---- HAMMERS (handle along y, grip at 0)
const ham=(n,head,gl,hnd=0x5a3626)=>mesh('ham_'+n,[[cyl(-.22,.5,.028,.032,.01),hnd,{r:.7}],[p=>max(cyl(-.2,.16,.038,.038,.008)(p),abs(((p[1]*16+Math.atan2(p[0],p[2])/PI/2)%1+1)%1-.5)*.06-.016),0x2a2030,CL],[sph(0,-.235,0,.05),GO,GD],[tor(.36,.04,.02),GO,GD],...head,...gl],[-.46,-.32,-.3,.46,.95,.3],.0185);
const bolt=(e=1,z=.155)=>[p=>{const q=[p[0],p[1]-.58,abs(p[2])-z];let d=min(cone(.06,.1,0,-.04,.0,0,.02)(q),cone(-.04,0,0,.05,.005,0,.02)(q),cone(.05,.005,0,-.06,-.1,0,.02,.01)(q));return d},CY,{e,r:.3}];
ham('storm',[[box(0,.58,0,.3,.155,.155,.045),0xb9c4d6,{m:.75,r:.33}],[sx(box(.245,.58,0,.045,.178,.178,.03)),GO,GD],[box(0,.58,0,.05,.172,.172,.02),0x7a8599,{m:.8,r:.35}]],[bolt(1,.172)]);
ham('frost',[[rock(0,.58,0,.36,.21,.2,5,16,.03),0x9fdcf7,{r:.12,m:.1,e:.16}],[sx(rot(cone(.26,.6,0,.42,.68,0,.09,.004),'z',0)),0xd8f5ff,{r:.1,e:.25}],[cone(0,.7,0,0,.9,0,.07,.004),0xd8f5ff,{r:.1,e:.25}]],[bolt(1,.19)]);
ham('ember',[[rock(0,.58,0,.37,.22,.22,9,13,.08),p=>abs(fbm(p[0]*7+3,p[1]*7,p[2]*7)-.5)<.03?0xffffff:0x3a2a2c,{r:.8}],[sx(tor(.58,9,.01)),GO,GD]],[[p=>abs(fbm(p[0]*7+3,p[1]*7,p[2]*7)-.5)*.3-.004+max(0,rock(0,.58,0,.37,.22,.22,9,13,.08)(p)-.004)*3,0xff9a3c,{e:1}]]);
ham('void',[[sx(cone(.05,.58,0,.34,.58,0,.1,.19)),0x3b2466,{r:.25,m:.5,k:.05}],[sx(p=>{const q=[p[1]-.58,p[0]-.3,p[2]];return tor(0,.19,.03)(q)}),0xb47bff,{m:.8,r:.25}]],[[sph(0,.58,0,.15),0xd9a8ff,{e:1}]]);
ham('sun',[[p=>{const a=Math.atan2(p[1]-.58,p[0]);return box(0,.58,0,.3,.17,.16,.05)(p)},GO,GD],[sx(p=>{const q=[p[1]-.58,p[0]-.3,p[2]],a=Math.atan2(q[0],q[2]);return cyl(-.03,.06,.2+.05*max(0,cos(a*8)),.17+.05*max(0,cos(a*8)),.015)(q)}),0xffe9ad,{m:.8,r:.25}]],[[p=>min(tor(.58,9,.01)(p),ell(0,.58,0,.1,.1,.19)(p)),0xfff0a0,{e:1}]]);
// ---- ENEMIES
const crack=(s,w=.022,hi=ST,K=1)=>(p,g,o)=>{const v=abs(fbm(p[0]*1.9/K+s,p[1]*1.9/K,p[2]*1.9/K)-.48);const ce=g[1]<.8?ss(w*.95,w*.4,v):0;if(ce>.5){o.e=ce;return 0xffffff}if(ce>0)o.e=ce*.6;const mo=g[1]+(fbm(p[0]*6,p[1]*6,p[2]*6+s)-.5)*1.1;if(mo>.62){o.t=ss(.62,.72,mo);o.r=.95}const b=.82+.36*fbm(p[0]*9,p[1]*9+s,p[2]*9),c=hex(hi).map(x=>clamp(x*b));return(Math.round(c[0]*255)<<16)|(Math.round(c[1]*255)<<8)|Math.round(c[2]*255)};
const R0={r:.85};
const eyes=(y,z,x,a,b)=>[sx(rot(ell(x,y,z,a,b,a),'z',-.35,[x,y,z])),0xffffff,GL];
mesh('g_body',[[rock(0,.5,0,.58,.55,.5,3,16,.08),crack(1),R0],[rock(0,.34,.3,.42,.24,.26,7,13,.08),crack(4),{...R0,k:.03}],[sx(rock(.2,.84,.24,.24,.12,.2,12,12,.08)),crack(6),{...R0,k:.02}],[ell(0,.62,.47,.34,.1,.1),0x0c0a10,{sub:1,paint:1,r:1}],eyes(.62,.4,.15,.06,.075),
 [sx(cone(.15,.47,.5,.16,.62,.56,.05,.006)),0xd9cdb8,{r:.5}]],[-.72,-.1,-.62,.72,1.12,.72],.04);
mesh('g_arm',[[rock(0,-.14,0,.16,.22,.17,21,12,.1),crack(2),R0],[rock(0,-.5,.03,.25,.27,.26,23,14,.1),crack(3),R0]],[-.32,-.84,-.32,.32,.14,.36],.04);
mesh('g_leg',[[rock(0,-.06,0,.17,.2,.18,31,12,.1),crack(5),R0],[rock(0,-.24,.05,.2,.11,.25,33,12,.1),crack(7),R0]],[-.26,-.4,-.26,.26,.2,.36],.042);
mesh('w_helm',[[cut(ell(0,.66,0,.58,.5,.54),p=>max(p[1]-.72,-p[2]+.1)),0x7a86a6,{m:.5,r:.42}],[inter(shell(ell(0,.66,0,.59,.51,.55),.03),p=>min(abs(p[0])-.05,abs(p[1]-.74)-.045)),GO,GD],[sx(cone(.5,.9,0,.82,1.2,.05,.12,.01)),0xe5d8c0,{r:.5}]],[-.95,.5,-.68,.95,1.35,.7],.045);
mesh('w_shield',[[inter(ell(0,0,-.55,.85,.95,.72),box(0,0,.05,.62,.8,.2,.1)),0x7f8cab,{m:.45,r:.45}],[inter(shell(ell(0,0,-.55,.87,.97,.74),.035),cut(box(0,0,.05,.66,.84,.3,.1),box(0,0,.05,.53,.71,.4,.1))),GO,GD],[ell(0,0,.17,.17,.17,.12),0xffffff,GL],[tor(9,.1,.01),GO,GD],[p=>{const q=[p[0],p[2]-.17,p[1]];return tor(0,.19,.035)(q)},GO,GD]],[-.75,-.95,-.3,.75,.95,.4],.045);
mesh('s_body',[[rock(0,.34,0,.3,.24,.36,41,14,.06),crack(11,.02,0x77709a),R0],[rock(0,.36,.3,.2,.17,.2,43,12,.06),crack(12,.02,0x77709a),R0],eyes(.4,.43,.085,.045,.05),...[[0,.5,-.1,0,.95,-.22,.11],[.14,.46,-.15,.32,.78,-.3,.085],[-.14,.46,-.15,-.32,.78,-.3,.085],[0,.46,-.26,0,.72,-.55,.09]].map(a=>[cone(...a,.006),0xffffff,{e:.75,r:.15}]),[sx(cone(.07,.28,.46,.05,.2,.6,.035,.005)),0xe5d8c0,{r:.5}]],[-.45,.05,-.66,.45,1.02,.7],.032);
mesh('s_leg',[[cone(0,0,0,.26,.16,0,.06,.05),0x77709a,R0],[cone(.26,.16,0,.42,-.3,0,.055,.008),0x6a6480,{r:.6}]],[-.1,-.38,-.1,.52,.28,.1],.028);
mesh('x_body',[[inter(ell(0,.1,-.2,.5,.66,.52),box(0,.1,.2,.6,.8,.24,.08)),crack(14,.014,0xb8a98c),{r:.7}],[sx(rot(ell(.17,.2,.34,.115,.07,.1),'z',-.4,[.17,.2,.34])),0x0c0a10,{sub:1,paint:1}],[sx(ell(.17,.2,.26,.06,.06,.05)),0xffffff,GL],[ell(0,-.2,.34,.13,.17,.1),0x0c0a10,{sub:1,paint:1}],[ell(0,-.2,.22,.1,.14,.05),0xffffff,{e:.6}],[box(0,.06,.34,.05,.16,.06,.03),0xa3936f,{r:.7}],[inter(shell(ell(0,.1,-.2,.52,.68,.54),.035),box(0,.52,.2,.5,.045,.35,.02)),GO,GD],
 [sx(cone(.3,.55,.1,.62,.92,.0,.11,.05)),0x3a3448,{r:.5}],[sx(cone(.62,.92,0,.5,1.28,-.02,.055,.006)),0x3a3448,{r:.5,k:.03}],[cone(0,-.4,.05,0,-.85,-.05,.2,.01),0x3a2f55,{r:.9,k:.1}]],[-.78,-.9,-.2,.78,1.34,.5],.038);
mesh('x_shard',[[rock(0,0,0,.1,.26,.1,51,10,.02),0xffffff,{e:.7,r:.1}]],[-.14,-.32,-.14,.14,.32,.14],.04);
mesh('b_body',[[rock(0,.75,-.05,1.0,.8,.74,61,20,.07),crack(21,.02,ST,2),R0],[rock(0,.05,0,.56,.42,.48,63,14,.08),crack(22,.02,ST,2),{...R0,k:.05}],[sx(rock(.72,1.22,-.05,.46,.36,.44,65,14,.08)),crack(24,.018,ST,2),{...R0,k:.03}],[rock(0,.62,.52,.4,.34,.2,67,10,.05),0xffffff,{e:.55}],[sx(rock(.27,.62,.56,.2,.46,.2,69,12,.08)),crack(25,.012,ST,2),R0],
 ...[[-.5,1.4,-.35],[.45,1.5,-.3],[0,1.5,-.5],[.8,1.5,-.1],[-.85,1.45,-.1]].map((a,i)=>[cone(a[0]*.9,a[1]-.3,a[2],a[0]*1.15,a[1]+.35+.1*(i%2),a[2]-.2,.15,.008),0xffffff,{e:.6,r:.15}])],[-1.35,-.42,-1.0,1.35,2.05,.95],.055);
mesh('b_head',[[rock(0,.2,.05,.42,.36,.4,71,15,.07),crack(31,.016,ST,2),R0],[rock(0,.0,.2,.36,.2,.3,73,12,.07),crack(32,.016,ST,2),{...R0,k:.02}],[rock(0,.36,.28,.4,.11,.18,75,10,.08),crack(33,.01,ST,2),R0],[ell(0,.22,.42,.3,.08,.1),0x0c0a10,{sub:1,paint:1}],eyes(.22,.36,.14,.07,.05),[sx(cone(.3,.35,0,.62,.6,.05,.14,.1)),0xcfc2a8,{r:.45}],[sx(cone(.62,.6,.05,.66,1.0,.2,.1,.01)),0xe9dfc9,{r:.4,k:.05}],[sx(cone(.13,.1,.44,.15,.27,.5,.045,.005)),0xe9dfc9,{r:.4}]],[-.85,-.28,-.5,.85,1.08,.7],.03);
mesh('b_armU',[[rock(0,-.32,0,.3,.42,.32,81,14,.09),crack(41,.02,ST,2),R0]],[-.4,-.82,-.42,.4,.16,.42],.04);
mesh('b_armL',[[rock(0,-.22,0,.34,.36,.35,83,14,.09),crack(42,.022,ST,2),R0],[rock(0,-.68,.06,.46,.38,.46,85,16,.08),crack(43,.022,ST,2),R0]],[-.56,-1.14,-.5,.56,.18,.62],.042);
mesh('b_leg',[[rock(0,-.2,0,.32,.4,.34,91,14,.09),crack(44,.02,ST,2),R0],[rock(0,-.58,.08,.38,.2,.46,93,14,.08),crack(45,.02,ST,2),R0]],[-.48,-.84,-.5,.48,.24,.66],.042);
// ---- WORLD
const stone=s=>(p,g,o)=>{const mo=g[1]+(fbm(p[0]*3,p[1]*3,p[2]*3+s)-.5)*1.2;if(mo>.6){o.t=ss(.6,.75,mo)}const b=.85+.3*fbm(p[0]*5,p[1]*5+s,p[2]*5),c=hex(0xcfc4b4).map(x=>clamp(x*b));return(Math.round(c[0]*255)<<16)|(Math.round(c[1]*255)<<8)|Math.round(c[2]*255)};
const flute=(r,p)=>{const a=Math.atan2(p[0],p[2]);return r-.035*pow8(abs(cos(a*6)))},pow8=v=>v**4;
const col=(h,brk,s)=>[[box(0,.14,0,.62,.14,.62,.04),stone(s),R0],[tor(.34,.46,.09),stone(s),R0],[p=>{let d=max(hypot(p[0],p[2])-flute(.46-.03*p[1]/4,p),p[1]-h,.3-p[1]);if(brk)d=max(d,p[1]-h+.45*(fbm(p[0]*2.2+s,1,p[2]*2.2)*2-.6)+p[0]*.5);return d+(fbm(p[0]*6,p[1]*6,p[2]*6)-.5)*.03+max(0,.05-abs(((p[1]-.3)%1.15+1.15)%1.15-.02))*.6},stone(s),R0]];
mesh('p_col',[...col(4.1,0,1),[tor(4.05,.44,.08),stone(1),R0],[cyl(4.1,4.35,.45,.66,.04),stone(1),R0],[box(0,4.5,0,.72,.16,.72,.05),stone(1),R0]],[-.9,-.1,-.9,.9,4.8,.9],.1,{ao:.5});
mesh('p_colb',col(2.3,1,5),[-.9,-.1,-.9,.9,2.9,.9],.1,{ao:.5});
mesh('p_rock',[[rock(0,.35,0,.9,.75,.8,101,16,.1),stone(7),R0],[rock(.75,.15,.35,.5,.42,.5,103,13,.1),stone(8),R0],[rock(-.6,.1,.5,.35,.3,.35,105,12,.1),stone(9),R0]],[-1.1,-.5,-1.0,1.4,1.3,1.1],.095,{ao:.5});
mesh('p_cry',[...[[0,-.2,0,.1,1.7,.05,.3],[.3,-.2,.1,.85,1.05,.25,.2],[-.3,-.2,0,-.75,1.15,.15,.21],[.05,-.2,.3,.2,.8,.75,.16],[0,-.2,-.3,-.15,.95,-.7,.17]].map(a=>[p=>{const c=cone(...a,.02)(p);return c+.03*abs(sin(Math.atan2(p[0]-a[0],p[2]-a[2])*3))},0xffffff,{e:.42,r:.08}])],[-1.1,-.3,-.95,1.2,1.85,1.1],.07);
const leaf=(x,y,z,r,s)=>p=>hypot(p[0]-x,(p[1]-y)*1.15,p[2]-z)-r+(n3(p[0]*5+s,p[1]*5,p[2]*5)-.5)*.34+(n3(p[0]*13,p[1]*13,p[2]*13+s)-.5)*.17;
const lc=(p,g,o)=>{o.t=1;o.r=.95;const v=clamp(.5+.5*g[1]+.35*(n3(p[0]*9,p[1]*9,p[2]*9)-.5));return Math.round(110+145*v)*0x10101};
mesh('p_tree',[[cone(0,-.2,0,.12,1.3,.05,.27,.16),0x6a452f,{r:.95}],[cone(.12,1.3,.05,-.25,2.1,0,.15,.08),0x6a452f,{r:.95,k:.05}],[cone(.12,1.2,.05,.7,2,.1,.12,.07),0x6a452f,{r:.95,k:.05}],[leaf(0,2.9,0,1.05,1),lc],[leaf(.85,2.3,.15,.75,2),lc],[leaf(-.8,2.35,.1,.78,3),lc],[leaf(.1,2.35,.75,.65,4),lc],[leaf(0,2.4,-.7,.68,5),lc]],[-1.9,-.25,-1.75,1.9,4.2,1.75],.15,{ao:.9});
const isl=p=>{const r=hypot(p[0],p[2]),a=Math.atan2(p[0],p[2]),w=1+.05*sin(a*3+1)+.035*sin(a*7),n=fbm(p[0]*.16+4,p[1]*.1,p[2]*.16)*2-1,t=clamp(-p[1]/17),R=17.6*w*(1-t**.85)*(1+n*.35*t**.3)+(1-t)*.0;const v=abs(n3(p[0]*.55,p[1]*.18,p[2]*.55)-.5)*2;return max((r-R)*.75+v*1.1*ss(0,.06,t)+(fbm(p[0]*.9,p[1]*.9,p[2]*.9)-.5)*1.1*ss(0,.05,t),p[1])};
mesh('p_isle',[[isl,(p,g,o)=>{const edge=ss(-1.4,-.2,p[1]+(fbm(p[0],p[1],p[2])-.5)*1.5);if(edge>.5){o.t=1;return 0xd0d0d0}const b=.75+.5*fbm(p[0]*.6,p[1]*1.6,p[2]*.6),c=hex(0xa08b80).map(x=>clamp(x*b));return(Math.round(c[0]*255)<<16)|(Math.round(c[1]*255)<<8)|Math.round(c[2]*255)},R0]],[-20,-17.5,-20,20,.4,20],.6,{ao:3});
// small far away copies
mesh('q_isle',[[isl,(p,g,o)=>{if(p[1]>-1){o.t=1;return 0xd0d0d0}const b=.75+.5*fbm(p[0]*.6,p[1]*1.6,p[2]*.6);return Math.round(150*b)*0x10000+Math.round(128*b)*0x100+Math.round(120*b)},R0]],[-20,-17.5,-20,20,.8,20],1.3,{ao:4});
mesh('q_tree',[[cone(0,-.2,0,0,2,.05,.27,.16),0x6a452f,{r:.95}],[leaf(0,2.9,0,1.05,1),lc],[leaf(.85,2.3,.15,.75,2),lc],[leaf(-.8,2.35,.1,.78,3),lc]],[-1.9,-.3,-1.75,1.9,4.2,1.75],.3,{ao:.9});
mesh('q_col',[[box(0,.14,0,.62,.14,.62,.04),stone(1),R0],[cyl(0,4.2,.46,.36,.03),stone(1),R0],[box(0,4.4,0,.72,.25,.72,.05),stone(1),R0]],[-1,-.2,-1,1,4.9,1],.24,{ao:.5});
// ---- pack
const head=JSON.stringify(M.map(({bufs,...m})=>m)),hb=Buffer.from(head),parts=[Buffer.from(new Uint32Array([hb.length]).buffer),hb];for(const m of M)for(const b of m.bufs)parts.push(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const raw=Buffer.concat(parts),gz=gzipSync(raw,{level:9});fs.writeFileSync('art/models.bin.gz',gz);console.log('KB',raw.length>>10,gz.length>>10,'verts',M.reduce((a,m)=>a+m.N,0));
