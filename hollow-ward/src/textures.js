// Every surface in the game is painted here in code: no image files.
import * as THREE from 'three';
let seed=7;export const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const setSeed=s=>{seed=s>>>0};
const N=512,layers=[];
function noiseLayer(freq,oct){const o=new Float32Array(N*N);let amp=.5,tot=0;for(let k=0;k<oct;k++,freq*=2,amp*=.5){tot+=amp;const L=new Float32Array(freq*freq);for(let i=0;i<L.length;i++)L[i]=rnd();const s=freq/N;
 const xi=new Int32Array(N),xf=new Float32Array(N);for(let x=0;x<N;x++){const f=x*s;xi[x]=f|0;const t=f-xi[x];xf[x]=t*t*(3-2*t)}
 for(let y=0;y<N;y++){const a=xi[y]*freq,b=((xi[y]+1)%freq)*freq,v=xf[y];for(let x=0;x<N;x++){const i=xi[x],j=(i+1)%freq,u=xf[x];const p=L[a+i]+(L[a+j]-L[a+i])*u,q=L[b+i]+(L[b+j]-L[b+i])*u;o[y*N+x]+=(p+(q-p)*v)*amp}}}
 for(let i=0;i<o.length;i++)o[i]/=tot;return o}
const S=(l,x,y)=>{const L=layers[l];return L[((y&511)<<9)|(x&511)]};
const Sb=(l,x,y)=>{const L=layers[l],x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,r0=(y0&511)<<9,r1=((y0+1)&511)<<9,c0=x0&511,c1=(x0+1)&511,a=L[r0|c0],b=L[r0|c1],c=L[r1|c0],d=L[r1|c1];return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy};
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
let aniso=4;
function pbr(w,h,fn,strength){const c=new Uint8ClampedArray(w*h*4),r=new Uint8ClampedArray(w*h*4),n=new Uint8ClampedArray(w*h*4),H=new Float32Array(w*h),o=[0,0,0,0,0];
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){fn(x,y,o);const j=i*4;c[j]=o[0];c[j+1]=o[1];c[j+2]=o[2];c[j+3]=255;H[i]=o[3];r[j]=r[j+2]=0;r[j+1]=o[4]*255;r[j+3]=255}
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const dx=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*strength,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*strength,l=1/Math.hypot(dx,dy,1),j=i*4;n[j]=(-dx*l*.5+.5)*255;n[j+1]=(-dy*l*.5+.5)*255;n[j+2]=(l*.5+.5)*255;n[j+3]=255}
 const mk=(d,srgb)=>{const t=new THREE.DataTexture(d,w,h);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return{map:mk(c,1),normalMap:mk(n),roughnessMap:mk(r)}}
export async function makeTextures(hi,an,step){aniso=an;setSeed(7);
 for(const[f,o]of[[4,5],[8,5],[32,4],[3,3],[128,2]])layers.push(noiseLayer(f,o));await step(.12);
 const T={},Q=hi?2:1;
 // wall: 6 m wide, 2.9 m tall. Tiles below, peeling plaster above. y=0 is the floor.
 {const W=1024*Q,HH=512*Q,k=Q;T.wall=pbr(W,HH,(x,y,o)=>{const u=x/W*6,v=y/HH*2.9,X=x/k,Y=y/k,big=Sb(0,X,Y),mid=Sb(1,X+90,Y),fine=S(4,x,y),drip=Sb(1,X*3+40,Y/9);
  if(v<1.36){const tx=u/.15,ty=v/.1511,fx=tx-Math.floor(tx),fy=ty-Math.floor(ty),e=Math.min(fx,1-fx,fy,1-fy),g=ss(.02,.05,e),id=S(2,Math.floor(tx)*37+11,Math.floor(ty)*53+5),broken=id>.71?1:0;
   let b=mix(.42,1,g)*(.86+id*.24)*(1-.3*ss(.55,.8,big))*(1-.55*ss(.5,.0,v)*ss(.3,.7,mid));b*=.95+fine*.1;if(broken&&g>.5)b*=.62+fine*.3;
   if(v>1.21&&v<1.36){o[0]=66*b;o[1]=92*b;o[2]=88*b}else{o[0]=(196-20*mid)*b;o[1]=(204-10*mid)*b;o[2]=(186-34*mid)*b}
   o[3]=g*.9-broken*.5+fine*.05+(id-.5)*.12;o[4]=broken?.85:mix(.85,.2+mid*.3+(1-ss(.0,.5,v))*.2,g)}
  else{const th=.6-.07*ss(2.15,2.9,v)-.035*ss(1.75,1.36,v),pe=big*.42+mid*.36+Sb(2,X,Y)*.22,p=ss(th,th+.012,pe),edge=ss(th-.03,th,pe)*(1-p),cr=Math.abs(Sb(1,X+200,Y+77)-.5)<.0045&&big>.5?1:0;
   const st=ss(.5,.72,drip)*ss(1.3,2.8,v)*.45,mold=ss(.6,.75,Sb(2,X+70,Y+20)*.5+mid*.5)*ss(1.9,2.9,v)*.4;let b=(.9+fine*.14)*(1-st)*(1-mold)*(1-.28*ss(2.5,2.9,v));
   if(p>.5){b*=.62+Sb(2,X,Y)*.36;o[0]=142*b;o[1]=136*b;o[2]=124*b}else{b*=1-edge*.12;o[0]=(205-24*mid)*b;o[1]=(203-20*mid)*b;o[2]=(182-28*mid)*b}
   if(cr)o[0]*=.45,o[1]*=.45,o[2]*=.45;o[3]=(1-p)*.7+edge*.3+Sb(2,X,Y)*.22+fine*.12-cr*.6+.5;o[4]=p>.5?.95:.72-st*.3}},2.2)}await step(.34);
 // floor: 3 m of old checked vinyl
 {const W=512*Q;T.floor=pbr(W,W,(x,y,o)=>{const k=Q,u=x/W*3/.375,v=y/W*3/.375,iu=Math.floor(u),iv=Math.floor(v),fu=u-iu,fv=v-iv,e=Math.min(fu,1-fu,fv,1-fv),g=ss(.004,.018,e),X=x/k|0,Y=y/k|0,big=S(0,X+130,Y+30),mid=S(1,X,Y+200),fine=S(4,x,y),id=S(2,iu*61+9,iv*47+3),c=(iu+iv)&1;
  const wear=ss(.5,.72,big),dirt=ss(.45,.75,mid);let b=(.82+id*.26)*mix(.5,1,g)*(1-dirt*.42)*(.92+fine*.16);const scr=Math.abs(S(1,X*2+Y,Y*2)-.5)<.006?.8:1;b*=scr;
  if(c){o[0]=mix(172,148,wear)*b;o[1]=mix(170,142,wear)*b;o[2]=mix(150,122,wear)*b}else{o[0]=mix(78,96,wear)*b;o[1]=mix(98,102,wear)*b;o[2]=mix(92,90,wear)*b}
  o[3]=g*.6+(id-.5)*.16+mid*.18+fine*.05;o[4]=mix(.5,.16+dirt*.55+wear*.25+fine*.1,g)},1.7)}await step(.5);
 {const W=512;T.ceil=pbr(W,W,(x,y,o)=>{const u=x/W*2,v=y/W*2,fu=u-Math.floor(u),fv=v-Math.floor(v),e=Math.min(fu,1-fu,fv,1-fv),fr=1-ss(.018,.024,e),big=S(0,x+300,y),mid=S(1,x,y),fine=S(4,x*2,y*2),hole=S(4,x*3,y*3)>.7?1:0,st=ss(.585,.66,big*.7+mid*.3)*.85;
  const b=(.8+mid*.25);if(fr>.5){o[0]=120*b;o[1]=122*b;o[2]=116*b;o[3]=.9;o[4]=.6}else{const d=b*(1-hole*.28);o[0]=mix(168,112,st)*d;o[1]=mix(164,86,st)*d;o[2]=mix(150,56,st)*d;o[3]=.3+fine*.2-hole*.25;o[4]=.95}},2)}await step(.6);
 {const W=512;T.metal=pbr(W,W,(x,y,o)=>{const big=S(0,x,y),mid=S(1,x+77,y),fine=S(4,x,y),ch=ss(.635,.66,big*.55+mid*.45)*.9,br=S(2,x*2,(y/12)|0);const b=(.88+fine*.16)*(.9+br*.12);
  if(ch>.45){const r=.5+S(2,x,y)*.6;o[0]=104*r;o[1]=74*r;o[2]=54*r;o[3]=.25+S(2,x,y)*.3;o[4]=.92}else{o[0]=o[1]=o[2]=222*b;o[3]=.7+fine*.05;o[4]=.34+mid*.28}},1.6)}
 {const W=512;T.wood=pbr(W,W,(x,y,o)=>{const g=S(1,(x/14)|0,y),r=S(2,(x/5)|0,y*2),mid=S(0,x,y),fine=S(4,x,y),b=.62+g*.42+(r-.5)*.4;o[0]=214*b;o[1]=206*b;o[2]=196*b;const d=ss(.62,.7,mid)*.35;o[0]*=1-d;o[1]*=1-d;o[2]*=1-d;o[3]=g*.4+r*.4;o[4]=.55+fine*.3},1.5)}await step(.72);
 {const W=512;T.cloth=pbr(W,W,(x,y,o)=>{const wv=((x>>1)+(y>>1)&1)*.1,f=S(0,x,y),m=S(1,x,y),fold=Math.sin((f*9+m*2)*3.1),b=.8+wv+fold*.06,st=ss(.58,.66,S(1,x+40,y+310))*.32;o[0]=220*b*(1-st*.8);o[1]=216*b*(1-st);o[2]=204*b*(1-st*1.25);o[3]=fold*.8+wv;o[4]=.96},1.6)}
 {const W=1024;T.skin=pbr(W,W,(x,y,o)=>{const X=x>>1,Y=y>>1,big=S(0,X,Y),mid=S(1,X+31,Y+77),sm=S(2,x,y),fine=S(4,x,y),vein=Math.max(1-ss(0,.016,Math.abs(S(0,X+19,Y+7)-.5)),(1-ss(0,.011,Math.abs(S(1,X+140,Y+60)-.5)))*.65),blotch=ss(.5,.68,big*.6+mid*.4),wr=1-ss(0,.07,Math.abs(S(2,x,y*3)-.5)),pore=fine>.72?1:0,wet=ss(.55,.7,S(1,X+300,Y+210)),sore=ss(.7,.76,S(1,X+90,Y+400)*.6+S(2,x+50,y)*.4);
  let r=mix(216,150,blotch*.7),g=mix(205,126,blotch*.7),b=mix(196,146,blotch*.7);r=mix(r,70,vein*.62);g=mix(g,88,vein*.62);b=mix(b,104,vein*.62);r=mix(r,96,sore);g=mix(g,34,sore);b=mix(b,30,sore);const k=(.86+sm*.2+(fine-.5)*.1)*(1-wr*.09)*(1-pore*.14);
  o[0]=r*k;o[1]=g*k;o[2]=b*k;o[3]=sm*.45+fine*.25-wr*.2-pore*.3+vein*.25-sore*.3;o[4]=mix(.6,.17,Math.max(wet,sore))+fine*.12+wr*.15},3)}await step(.8);
 const nd=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++){nd[i*4]=layers[0][i]*255;nd[i*4+1]=layers[1][i]*255;nd[i*4+2]=layers[4][i]*255;nd[i*4+3]=255}
 T.noise=new THREE.DataTexture(nd,N,N);T.noise.wrapS=T.noise.wrapT=THREE.RepeatWrapping;T.noise.magFilter=THREE.LinearFilter;T.noise.minFilter=THREE.LinearMipmapLinearFilter;T.noise.generateMipmaps=true;T.noise.needsUpdate=true;
 return T}
const canvasTex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
export const signTexture=names=>canvasTex(1024,1024,(g,w)=>{names.forEach((n,i)=>{const x=(i%2)*512,y=(i>>1)*80;g.fillStyle='#143a3c';g.fillRect(x,y,512,80);g.strokeStyle='#cfd8c8';g.lineWidth=3;g.strokeRect(x+7,y+7,498,66);g.fillStyle='#dfe6d6';g.font='600 46px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n.toUpperCase(),x+256,y+43,470);for(let k=0;k<60;k++){g.fillStyle=`rgba(10,18,16,${rnd()*.5})`;g.fillRect(x+rnd()*512,y+rnd()*80,rnd()*26,rnd()*4)}})});
// 4x4 grid of marks for walls and floors
export const decalTexture=()=>canvasTex(1024,1024,g=>{const cell=(i,f)=>{g.save();g.translate((i%4)*256,(i>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip();f();g.restore()};
 const blob=(x,y,r,c,n=26)=>{for(let i=0;i<n;i++){const a=rnd()*6.28,d=rnd()*r*.6,q=r*(.2+rnd()*.45),gr=g.createRadialGradient(x+Math.cos(a)*d,y+Math.sin(a)*d,0,x+Math.cos(a)*d,y+Math.sin(a)*d,q);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,256,256)}};
 for(let i=0;i<4;i++)cell(i,()=>blob(128,128,100,`rgba(${16+i*4},${13+i*2},9,.24)`));
 for(let i=4;i<6;i++)cell(i,()=>{for(let k=0;k<4;k++){g.strokeStyle='rgba(20,16,12,.85)';g.lineCap='round';const x=70+k*34+rnd()*8;for(let s=0;s<22;s++){g.lineWidth=7*Math.sin((s+1)/23*3.14);g.beginPath();g.moveTo(x+s*2+rnd()*2,24+s*9.4);g.lineTo(x+(s+1)*2+rnd()*2,24+(s+1)*9.4);g.stroke()}}});
 for(let i=6;i<8;i++)cell(i,()=>{g.fillStyle='rgba(22,17,13,.72)';g.translate(128,150);g.rotate(rnd()*.6-.3);g.beginPath();g.ellipse(0,20,36,42,0,0,7);g.fill();for(let k=0;k<5;k++){g.save();g.rotate(-.75+k*.36);g.beginPath();g.ellipse(0,-58-(k==2?14:0)+(k==0?22:0),9,40,0,0,7);g.fill();g.restore()}g.fillRect(-18,50,5,60);g.fillRect(8,55,4,44)});
 const words=['IT HEARS\nYOU RUN','UNDER\nTHE BED','TURN OFF\nYOUR LIGHT','DO NOT\nLOOK UP','IT IS\nAWAKE','RUN'];
 words.forEach((w,i)=>cell(8+i,()=>{g.fillStyle='rgba(26,18,14,.86)';g.textAlign='center';g.textBaseline='middle';const l=w.split('\n');g.font=`800 ${l.length>1?60:110}px "Barlow Condensed",sans-serif`;l.forEach((t,k)=>{[...t].forEach((ch,j)=>{g.save();g.translate(128+(j-(t.length-1)/2)*(l.length>1?26:50),(l.length>1?88+k*78:128)+rnd()*8);g.rotate(rnd()*.24-.12);g.fillText(ch,0,0);g.restore()})});for(let k=0;k<9;k++)g.fillRect(30+rnd()*196,110+rnd()*40,3,20+rnd()*70)}));
 cell(14,()=>{g.strokeStyle='rgba(18,16,14,.9)';let q=[[128,250,-1.57,6]];while(q.length){let[x,y,a,w]=q.pop();while(w>.6&&y>0){const nx=x+Math.cos(a)*9,ny=y+Math.sin(a)*9;g.lineWidth=w*.55;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=(rnd()-.5)*.7;w*=.955;if(rnd()<.09)q.push([x,y,a+(rnd()<.5?-.8:.8),w*.6])}}});
 cell(15,()=>{const c=['#8a4b45','#4d6d86','#8b7a3b','#50724f'];g.lineWidth=5;g.lineCap='round';for(let k=0;k<4;k++){g.strokeStyle=c[k];const x=38+k*60,h=k==2?70:36;g.beginPath();g.arc(x,150-h,13,0,7);g.moveTo(x,163-h);g.lineTo(x,205-h/3);g.lineTo(x-12,235);g.moveTo(x,205-h/3);g.lineTo(x+12,235);g.moveTo(x-20,180-h/2);g.lineTo(x+20,180-h/2);if(k==2){g.moveTo(x-20,180-h/2);g.lineTo(x-26,232);g.moveTo(x+20,180-h/2);g.lineTo(x+26,232)}g.stroke()}})});
export const windowTexture=()=>canvasTex(256,320,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#1b2a44');s.addColorStop(.6,'#5d7da6');s.addColorStop(1,'#2a3a52');g.fillStyle=s;g.fillRect(0,0,w,h);const m=g.createRadialGradient(180,70,0,180,70,90);m.addColorStop(0,'#e9f1ff');m.addColorStop(.2,'#b9cdec');m.addColorStop(1,'rgba(90,120,170,0)');g.fillStyle=m;g.fillRect(0,0,w,h);g.strokeStyle='#05080d';for(let t=0;t<5;t++){let q=[[20+t*54,h,-1.57,9]];while(q.length){let[x,y,a,l]=q.pop();while(l>.7){const nx=x+Math.cos(a)*8,ny=y+Math.sin(a)*8;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=(rnd()-.5)*.35;l*=.95;if(rnd()<.17)q.push([x,y,a+(rnd()<.5?-.7:.7),l*.65])}}}
 g.fillStyle='rgba(200,215,235,.14)';for(let i=0;i<200;i++)g.fillRect(rnd()*w,rnd()*h,1.5,4+rnd()*22);g.fillStyle='#0b0f12';for(let i=0;i<=4;i++)g.fillRect(i*62-3,0,7,h);g.fillRect(0,154,w,9);g.fillRect(0,0,w,5);g.fillRect(0,h-5,w,5)});
export const moonTexture=()=>canvasTex(256,256,(g,w,h)=>{g.filter='blur(7px)';g.fillStyle='#8fb0e0';for(let i=0;i<4;i++)for(let j=0;j<2;j++)g.fillRect(40+i*46,34+j*98,34,82);g.filter='none'});
export const cookieTexture=()=>canvasTex(512,512,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);const r=g.createRadialGradient(256,256,0,256,256,250);r.addColorStop(0,'#fff');r.addColorStop(.18,'#f4efe2');r.addColorStop(.34,'#a9a392');r.addColorStop(.4,'#b7b09e');r.addColorStop(.46,'#6f6a5e');r.addColorStop(.8,'#2c2a25');r.addColorStop(.97,'#0b0a09');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,w,w);g.globalAlpha=.12;for(let i=0;i<5;i++){g.strokeStyle=i&1?'#000':'#fff';g.lineWidth=5;g.beginPath();g.arc(256+rnd()*14,256+rnd()*14,40+i*32,0,7);g.stroke()}});
export const glowTexture=()=>canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
