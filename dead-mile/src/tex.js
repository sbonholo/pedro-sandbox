// Every surface in the game is painted here in code: no image files.
import * as THREE from 'three';
let seed=11;export const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};export const setSeed=s=>{seed=s>>>0};
const N=512,layers=[];
function noiseLayer(freq,oct){const o=new Float32Array(N*N);let amp=.5,tot=0;for(let k=0;k<oct;k++,freq*=2,amp*=.5){tot+=amp;const L=new Float32Array(freq*freq);for(let i=0;i<L.length;i++)L[i]=rnd();const s=freq/N;
 const xi=new Int32Array(N),xf=new Float32Array(N);for(let x=0;x<N;x++){const f=x*s;xi[x]=f|0;const t=f-xi[x];xf[x]=t*t*(3-2*t)}
 for(let y=0;y<N;y++){const a=xi[y]*freq,b=((xi[y]+1)%freq)*freq,v=xf[y];for(let x=0;x<N;x++){const i=xi[x],j=(i+1)%freq,u=xf[x];const p=L[a+i]+(L[a+j]-L[a+i])*u,q=L[b+i]+(L[b+j]-L[b+i])*u;o[y*N+x]+=(p+(q-p)*v)*amp}}}
 for(let i=0;i<o.length;i++)o[i]/=tot;return o}
const S=(l,x,y)=>layers[l][((y&511)<<9)|(x&511)];
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let aniso=4;
function pbr(w,h,fn,strength){const c=new Uint8ClampedArray(w*h*4),r=new Uint8ClampedArray(w*h*4),n=new Uint8ClampedArray(w*h*4),H=new Float32Array(w*h),o=[0,0,0,0,0];
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){fn(x,y,o);const j=i*4;c[j]=o[0];c[j+1]=o[1];c[j+2]=o[2];c[j+3]=255;H[i]=o[3];r[j]=r[j+2]=0;r[j+1]=o[4]*255;r[j+3]=255}
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const dx=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*strength,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*strength,l=1/Math.hypot(dx,dy,1),j=i*4;n[j]=(-dx*l*.5+.5)*255;n[j+1]=(-dy*l*.5+.5)*255;n[j+2]=(l*.5+.5)*255;n[j+3]=255}
 const mk=(d,srgb)=>{const t=new THREE.DataTexture(d,w,h);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return{map:mk(c,1),normalMap:mk(n),roughnessMap:mk(r)}}
export const canvasTex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
export async function makeTextures(an,step=async()=>{}){aniso=an;setSeed(11);for(const[f,o]of[[4,5],[8,5],[32,4],[3,3],[128,2]])layers.push(noiseLayer(f,o));await step(.1);const T={},W=512;
 T.grain=pbr(256,256,(x,y,o)=>{o[0]=o[1]=o[2]=128;o[3]=S(4,x*2,y*2)*.5+S(2,x*2,y*2)*.5+(((x>>1)+(y>>1))&1)*.12;o[4]=1},2.2).normalMap;
 // road: dark stone chips, cracks, tar patches, and low wet spots that shine
 T.asphalt=pbr(W,W,(x,y,o)=>{const big=S(0,x,y),mid=S(1,x+70,y),fine=S(4,x,y),f2=S(2,x*2,y*2),cr=Math.abs(S(1,x+200,y+77)-.5)<.0055&&big>.42?1:0,patch=ss(.63,.65,S(0,x+50,y+300)),wet=ss(.56,.68,big*.6+mid*.4);
  let b=44+26*mid+(fine>.76?34:fine<.22?-12:0)*(1-patch)+f2*14;b*=1-.3*patch-.22*wet;if(cr)b*=.35;o[0]=b;o[1]=b*1.0;o[2]=b*1.04;o[3]=fine*.5+f2*.3-cr*.9-wet*.25+patch*.1;o[4]=mix(.92,.12,wet)*(patch?.75:1)},2.4);await step(.2);
 T.concrete=pbr(W,W,(x,y,o)=>{const u=x/W*2,v=y/W*2,fu=u-Math.floor(u),fv=v-Math.floor(v),e=Math.min(fu,1-fu,fv,1-fv),j=ss(.006,.02,e),big=S(0,x+9,y+90),mid=S(1,x,y),fine=S(4,x,y),st=ss(.5,.75,big),cr=Math.abs(S(1,x+310,y+40)-.5)<.004&&big<.5?1:0;
  const b=(118+40*mid+fine*22)*(1-.35*st)*mix(.5,1,j)*(cr?.5:1);o[0]=b;o[1]=b*.98;o[2]=b*.93;o[3]=j*.8+fine*.3-cr*.6;o[4]=.82+fine*.15},2);
 T.brick=pbr(W,W,(x,y,o)=>{const row=Math.floor(y/32),bx=(x+(row&1)*64)%128,by=y%32,e=Math.min(bx,128-bx,by,32-by),m=ss(1.5,4.5,e),id=S(2,Math.floor((x+(row&1)*64)/128)*37+3,row*53+7),big=S(0,x,y),fine=S(4,x,y),soot=ss(.45,.8,big);
  if(m<.5){const b=96+fine*40;o[0]=b;o[1]=b*.97;o[2]=b*.9}else{const b=(.72+id*.5)*(1-soot*.45)*(.9+fine*.2);o[0]=120*b;o[1]=58*b;o[2]=44*b}o[3]=m*.8+fine*.25+(id-.5)*.2;o[4]=.9},2.2);await step(.32);
 T.planks=pbr(W,W,(x,y,o)=>{const bw=64,bi=Math.floor(x/bw),fx=x%bw,e=Math.min(fx,bw-fx),gap=ss(.8,2.6,e),g=S(1,bi*91+(x>>3),y>>0),r=S(2,x*2,(y>>4)+bi*17),mid=S(0,x,y),fine=S(4,x,y),id=S(2,bi*61,5),b=(.55+g*.4+(r-.5)*.3)*(.8+id*.35)*mix(.3,1,gap);
  const nail=(Math.hypot(fx-32,(y%256)-30)<3)?1:0;o[0]=mix(138,96,mid)*b;o[1]=mix(128,84,mid)*b;o[2]=mix(112,70,mid)*b;if(nail){o[0]=o[1]=o[2]=30}o[3]=gap*.7+g*.3+r*.3-nail*.3;o[4]=.86},1.9);
 T.siding=pbr(W,W,(x,y,o)=>{const by=y%64,lip=ss(0,6,by)*ss(64,58,by),big=S(0,x,y),mid=S(1,x+33,y*3),fine=S(4,x,y),peel=ss(.57,.6,big*.5+mid*.5),b=(.82+fine*.14)*mix(.45,1,lip)*(1-.25*ss(.4,.9,S(0,x+200,y+17)));
  if(peel>.5){const w=.5+S(2,x*3,y)*.4;o[0]=120*w;o[1]=104*w;o[2]=86*w}else{o[0]=214*b;o[1]=210*b;o[2]=196*b}o[3]=by/64*.8+(1-peel)*.25+fine*.1;o[4]=peel>.5?.95:.7},2);await step(.44);
 T.rust=pbr(W,W,(x,y,o)=>{const rib=Math.sin(x/W*Math.PI*2*16)*.5+.5,big=S(0,x,y),mid=S(1,x+77,y),fine=S(4,x,y),ru=ss(.5,.62,big*.55+mid*.45),b=(.6+rib*.4)*(.88+fine*.2);
  if(ru>.4){const r=.5+S(2,x,y)*.6;o[0]=mix(150,118*r,ru)*b;o[1]=mix(152,66*r,ru)*b;o[2]=mix(150,40*r,ru)*b}else{o[0]=150*b;o[1]=154*b;o[2]=152*b}o[3]=rib*.9+fine*.1-ru*.1;o[4]=mix(.42,.95,ru)},2.4);
 T.metal=pbr(W,W,(x,y,o)=>{const big=S(0,x,y),mid=S(1,x+77,y),fine=S(4,x,y),ch=ss(.64,.67,big*.55+mid*.45),sc=Math.abs(S(1,x*2+y,y)-.5)<.004?.7:1,b=(.86+fine*.18)*sc;
  if(ch>.5){const r=.5+S(2,x,y)*.6;o[0]=110*r;o[1]=70*r;o[2]=46*r;o[4]=.95}else{o[0]=o[1]=o[2]=224*b;o[4]=.32+mid*.3}o[3]=.6-ch*.3+fine*.06},1.5);await step(.56);
 // ground off the road: dirt, dead grass, patches of green
 T.dirt=pbr(W,W,(x,y,o)=>{const big=S(0,x,y),mid=S(1,x+5,y+60),sm=S(2,x,y),fine=S(4,x,y),gr=ss(.42,.6,big*.6+sm*.4),st=fine>.8?1:0,b=.7+sm*.4+fine*.2;
  o[0]=mix(88,70,gr)*b;o[1]=mix(72,84,gr)*b;o[2]=mix(50,40,gr)*b;if(st){o[0]+=30;o[1]+=30;o[2]+=28}o[3]=sm*.6+fine*.5+st*.3;o[4]=.97},2.6);
 T.gravel=pbr(W,W,(x,y,o)=>{const sm=S(2,x*2,y*2),fine=S(4,x,y),f3=S(4,x*2+90,y*2),mid=S(1,x,y),b=70+70*fine*f3*2+sm*40+mid*20;o[0]=b;o[1]=b*.96;o[2]=b*.88;o[3]=fine*f3*2+sm*.3;o[4]=.95},3);
 T.bark=pbr(256,256,(x,y,o)=>{const g=S(1,x*4,y>>1),r=S(2,x*3,y),fine=S(4,x*2,y*2),b=.35+g*.5+r*.3;o[0]=78*b;o[1]=64*b;o[2]=52*b;o[3]=g*.9+r*.4+fine*.1;o[4]=.95},3);await step(.66);
 // things with no thickness, drawn on see-through cards
 T.glow=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
 T.puff=canvasTex(128,128,g=>{for(let i=0;i<26;i++){const x=64+(rnd()-.5)*56,y=64+(rnd()-.5)*56,q=14+rnd()*26,r=g.createRadialGradient(x,y,0,x,y,q);r.addColorStop(0,'rgba(255,255,255,.2)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}});
 T.flash=canvasTex(128,128,g=>{g.translate(64,64);for(let i=0;i<9;i++){g.rotate(rnd()*6.3);const l=30+rnd()*32,gr=g.createLinearGradient(0,0,l,0);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(1,'rgba(255,150,40,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-7);g.lineTo(l,0);g.lineTo(0,7);g.fill()}const r=g.createRadialGradient(0,0,0,0,0,26);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128)});
 T.grass=canvasTex(256,128,(g,w,h)=>{for(let i=0;i<150;i++){const x=10+rnd()*(w-20),l=30+rnd()*88,lean=(rnd()-.5)*46,c=rnd();g.strokeStyle=`rgb(${70+c*70|0},${78+c*52|0},${34+c*26|0})`;g.lineWidth=1.2+rnd()*2.2;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+lean*.2,h-l*.6,x+lean,h-l);g.stroke()}});
 T.corn=canvasTex(256,512,(g,w,h)=>{for(let k=0;k<3;k++){const x=50+k*78+rnd()*20;g.strokeStyle='#5d5a32';g.lineWidth=7;g.beginPath();g.moveTo(x,h);g.lineTo(x+(rnd()-.5)*18,26);g.stroke();for(let i=0;i<9;i++){const y=h-40-i*48-rnd()*20,d=i&1?1:-1,l=60+rnd()*50,c=rnd();g.fillStyle=`rgb(${96+c*60|0},${100+c*36|0},${44+c*20|0})`;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+d*l*.5,y-50,x+d*l,y+20+rnd()*40);g.quadraticCurveTo(x+d*l*.45,y-22,x,y+12);g.fill()}}});
 T.treeline=canvasTex(2048,256,(g,w,h)=>{g.fillStyle='#000';for(let i=0;i<150;i++){const x=rnd()*w,t=80+rnd()*150,b=16+rnd()*26;if(rnd()<.7){g.beginPath();for(let k=0;k<7;k++){const y=h-t+k*t/7,q=b*(k+1)/7;g.moveTo(x,y-10);g.lineTo(x-q,y+t/7+4);g.lineTo(x+q,y+t/7+4)}g.fill()}else{let q=[[x,h,-1.57,6]];g.strokeStyle='#000';while(q.length){let[px,py,a,l]=q.pop();while(l>.7){const nx=px+Math.cos(a)*9,ny=py+Math.sin(a)*9;g.lineWidth=l;g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();px=nx;py=ny;a+=(rnd()-.5)*.4;l*=.94;if(rnd()<.16)q.push([px,py,a+(rnd()<.5?-.7:.7),l*.65])}}}}g.fillRect(0,h-26,w,26)});
 T.chain=canvasTex(128,128,(g,w)=>{g.strokeStyle='#9aa0a0';g.lineWidth=2.2;for(let i=-w;i<w*2;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+w,w);g.stroke();g.beginPath();g.moveTo(i+w,0);g.lineTo(i,w);g.stroke()}});T.chain.wrapS=T.chain.wrapT=THREE.RepeatWrapping;
 T.spatter=canvasTex(256,256,g=>{for(let k=0;k<4;k++){const cx=64+(k%2)*128,cy=64+(k>>1)*128;for(let i=0;i<40;i++){const a=rnd()*6.3,d=rnd()*rnd()*52,q=2+rnd()*rnd()*17;g.fillStyle=`rgba(${34+rnd()*26|0},${3+rnd()*4|0},3,${.5+rnd()*.45})`;g.beginPath();g.ellipse(cx+Math.cos(a)*d,cy+Math.sin(a)*d,q,q*(.5+rnd()*.5),a,0,7);g.fill()}}});
 const nd=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++){nd[i*4]=layers[0][i]*255;nd[i*4+1]=layers[1][i]*255;nd[i*4+2]=layers[4][i]*255;nd[i*4+3]=255}
 T.noise=new THREE.DataTexture(nd,N,N);T.noise.wrapS=T.noise.wrapT=THREE.RepeatWrapping;T.noise.magFilter=THREE.LinearFilter;T.noise.minFilter=THREE.LinearMipmapLinearFilter;T.noise.generateMipmaps=true;T.noise.needsUpdate=true;await step(.74);return T}
// the front of a building: wall, windows (some lit, some boarded, some smashed), a door and a painted sign
export function facade(o){return canvasTex(512,512,(g,w,h)=>{setSeed(o.seed||3);const[r,gg,b]=o.wall;g.fillStyle=`rgb(${r},${gg},${b})`;g.fillRect(0,0,w,h);
 if(o.brick){for(let y=0;y<h;y+=14)for(let x=(y/14&1)*20-20;x<w;x+=40){const c=.75+rnd()*.4;g.fillStyle=`rgb(${r*c|0},${gg*c|0},${b*c|0})`;g.fillRect(x+1,y+1,38,12)}}else for(let y=0;y<h;y+=22){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,y,w,2)}
 for(let i=0;i<260;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.16})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*60,2+rnd()*10)}
 const fl=o.floors||2,fh=h/fl,cols=o.cols||3;for(let f=0;f<fl;f++){const y0=f*fh,ground=f==fl-1;for(let c=0;c<cols;c++){const cw=w/cols,x=c*cw+cw*.16,ww=cw*.68,y=y0+fh*(ground?.3:.22),wh=fh*(ground?.42:.5),door=ground&&c==(o.door??1);
   if(door){g.fillStyle='#17140f';g.fillRect(x+ww*.12,y0+fh*.26,ww*.76,fh*.74);g.fillStyle='#2b241b';g.fillRect(x+ww*.18,y0+fh*.31,ww*.64,fh*.69);g.fillStyle='#8a7a50';g.fillRect(x+ww*.7,y0+fh*.66,7,7);continue}
   g.fillStyle='#d9d4c4';g.fillRect(x-5,y-5,ww+10,wh+10);const k=rnd(),lit=o.lit&&k>.8;g.fillStyle=lit?'#ffd98a':'#0b0f14';g.fillRect(x,y,ww,wh);
   if(!lit){const s=g.createLinearGradient(x,y,x+ww,y+wh);s.addColorStop(0,'rgba(90,110,140,.22)');s.addColorStop(.5,'rgba(20,30,40,0)');g.fillStyle=s;g.fillRect(x,y,ww,wh)}
   if(k<.3){g.fillStyle='#5a4a36';for(let p=0;p<4;p++){g.save();g.translate(x+ww/2,y+wh*(.15+p*.24));g.rotate((rnd()-.5)*.2);g.fillRect(-ww*.6,-wh*.07,ww*1.2,wh*.14);g.restore()}}
   else if(k<.5){g.fillStyle='#020304';g.beginPath();g.moveTo(x+ww*.2,y+wh);for(let p=0;p<7;p++)g.lineTo(x+ww*(.15+p*.12),y+wh*(.2+rnd()*.5));g.lineTo(x+ww*.9,y+wh);g.fill()}
   g.fillStyle='#d9d4c4';g.fillRect(x+ww/2-2,y,4,wh);g.fillRect(x,y+wh/2-2,ww,4)}}
 if(o.sign){const y=h-h/fl*1.02;g.fillStyle=o.signBg||'#1d2b33';g.fillRect(w*.06,y-26,w*.88,52);g.fillStyle=o.signFg||'#e9e2cc';g.font='700 40px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(o.sign,w/2,y+2,w*.82)}
 const d=g.createLinearGradient(0,h*.7,0,h);d.addColorStop(0,'rgba(0,0,0,0)');d.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=d;g.fillRect(0,0,w,h)})}
export const signTex=(text,bg='#0e4a2e',fg='#f1efe4',w=512,h=128)=>canvasTex(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const L=text.split('\n');g.font=`700 ${L.length>1?44:62}px "Barlow Condensed",sans-serif`;L.forEach((t,i)=>g.fillText(t,w/2,h/2+(i-(L.length-1)/2)*48+3,w-40));for(let i=0;i<70;i++){g.fillStyle=`rgba(40,22,10,${rnd()*.35})`;g.fillRect(rnd()*w,rnd()*h,rnd()*30,rnd()*5)}});
