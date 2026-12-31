// Every texture is painted by code: colour, bumps, roughness and bare metal where the paint has chipped.
import * as T from 'three';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,k)=>a+(b-a)*k;
function noise(n,s){const g=new Float32Array(n*n);for(let i=0;i<g.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;g[i]=s/4294967296}const M=n-1;
 return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),p=(j&M)*n,q=((j+1)&M)*n,k=i&M,l=(i+1)&M;return(g[p+k]*(1-a)+g[p+l]*a)*(1-b)+(g[q+k]*(1-a)+g[q+l]*a)*b}}
const N=noise(256,11),N2=noise(256,97),fb=(u,v,f)=>N(u*f,v*f)*.5+N2(u*f*2,v*f*2)*.3+N(u*f*4,v*f*4)*.2;
const dt=(d,w,h,srgb)=>{const t=new T.DataTexture(d,w,h);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
function bake(w,h,fn,bump){const H=new Float32Array(w*h),al=new Uint8Array(w*h*4),nm=new Uint8Array(w*h*4),rm=new Uint8Array(w*h*4),o={};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;o.r=o.g=o.b=1;o.h=0;o.ro=.5;o.me=0;fn(x/w,y/h,o);H[i]=o.h;al[k]=cl(o.r)*255;al[k+1]=cl(o.g)*255;al[k+2]=cl(o.b)*255;al[k+3]=255;rm[k]=255;rm[k+1]=cl(o.ro)*255;rm[k+2]=cl(o.me)*255;rm[k+3]=255}
 const W=w-1,Q=h-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,dx=(H[y*w+((x+1)&W)]-H[y*w+((x-1)&W)])*bump,dy=(H[((y+1)&Q)*w+x]-H[((y-1)&Q)*w+x])*bump,l=1/Math.hypot(dx,dy,1);nm[k]=(-dx*l*.5+.5)*255;nm[k+1]=(-dy*l*.5+.5)*255;nm[k+2]=(l*.5+.5)*255;nm[k+3]=255}
 return{map:dt(al,w,h,1),normalMap:dt(nm,w,h),roughnessMap:dt(rm,w,h)}}
const set=(o,k)=>{o.r=k;o.g=k;o.b=k};
function chip(o,c){if(c<=0)return;o.r=mix(o.r,.5,c);o.g=mix(o.g,.47,c);o.b=mix(o.b,.45,c);o.me=mix(o.me,.85,c);o.ro=mix(o.ro,.38,c);o.h-=c*.35}
const cvt=(c,srgb)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
function fromCanvas(c,bump,ro=.7,me=0,ink=true){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data;return bake(w,h,(u,v,o)=>{const k=((h-1-Math.round(v*h)+h)%h*w+Math.round(u*w)%w)*4;o.r=s[k]/255;o.g=s[k+1]/255;o.b=s[k+2]/255;o.h=(o.r+o.g+o.b)/3;o.ro=ro+.15*(N(u*64,v*64)-.5);o.me=me},bump)}
export function make(){
 const o={};
 // enamel paint: soft brushing, chips and scratches
 o.paint=bake(512,512,(u,v,p)=>{const a=fb(u,v,8),b=N2(u*4,v*4),f=N(u*128,v*128);set(p,.9+.1*a+.05*b-.03*f);p.h=f*.05+a*.1;p.ro=.3+.22*a+.08*f;const c=sm(.79,.83,fb(u+.37,v+.11,16)*.75+b*.25);chip(p,c);const s=N(u*8+v*3,v*256)*N2(u*16,v*8);if(s>.72){set(p,p.r*1.08);p.h-=.15;p.ro=.6}},3);
 // brushed steel
 o.steel=bake(256,256,(u,v,p)=>{const a=N(u*4,v*256),b=fb(u,v,8);set(p,.76+.16*a+.12*b);p.h=a*.12;p.ro=.24+.2*a+.22*b;p.me=.95},1.5);
 // aged copper and brass
 o.copper=bake(512,512,(u,v,p)=>{const a=fb(u,v,8),b=N(u*128,v*128),g=sm(.56,.72,fb(u+.5,v+.2,6));set(p,.8+.22*a);p.r=mix(p.r,.62,g*.5);p.g=mix(p.g,.95,g*.5);p.b=mix(p.b,1,g*.5);p.h=a*.35+b*.05;p.ro=.26+.22*a+g*.25;p.me=.95-g*.5},3);
 // chequer plate: worn bright on the raised bars, dirt in between
 o.deck=bake(512,512,(u,v,p)=>{const x=u*4,y=v*4,i=Math.floor(x),j=Math.floor(y),q=x-i-.5,r=y-j-.5,s=(i+j)%2?1:-1,a=(q+r*s)*.7071,b=(r-q*s)*.7071,l=1-sm(.7,1,Math.hypot(a/.4,b/.115)),d=fb(u,v,8),f=N(u*128,v*128);
  set(p,.84+.12*d-.04*f);const e=1-sm(1,1.7,Math.hypot(a/.4,b/.115));set(p,p.r*(1-.2*e*(1-l)));p.h=l+f*.04;p.ro=.5+.2*d;if(l>.5){const w=sm(.4,.62,N2(u*48,v*48)*.5+d*.5);set(p,mix(p.r*1.05,.9,w*.5));p.me=w*.55;p.ro=.32}else chip(p,sm(.78,.82,d)*.5)},2.6);
 // riveted tower plates with seams, rivet shadows and rust runs
 o.panel=bake(1024,1024,(u,v,p)=>{const y=v*4,j=Math.floor(y),x=u*4+(j%2)*.5,i=Math.floor(x),q=x-i,r=y-j,tone=N(i%4*17.3+3.5,j*9.7+1.5),e=Math.min(q,1-q,r,1-r),d=fb(u,v,8),f=N(u*256,v*256),big=N2(u*4,v*4);
  set(p,.82+.13*tone+.1*d-.03*f);p.h=sm(0,.022,e)*1.2+f*.04+d*.12;p.ro=.38+.26*d;set(p,p.r*(.45+.55*sm(0,.03,e)));
  if(e>.018&&e<.04)set(p,p.r*1.12);
  const near=(a,b)=>{const m=Math.min(b,1-b);return m<.12};let rd=9;const g=.125,gx=(Math.floor(q/g)+.5)*g,gy=(Math.floor(r/g)+.5)*g;
  if(near(0,r))rd=Math.min(rd,Math.hypot(q-gx,Math.min(r,1-r)-.075));if(near(0,q))rd=Math.min(rd,Math.hypot(r-gy,Math.min(q,1-q)-.075));
  if(rd<.05){const k=1-sm(.018,.03,rd);p.h+=k*1.3;set(p,p.r*(1-.28*(sm(.024,.03,rd)*(1-sm(.03,.05,rd)))));if(k>.6)set(p,p.r*1.06)}
  // rust runs down from the top rivets
  const col=N(gx*61+i*7.1,j*13.7+.5),fall=(1-r)/( .25+.6*col),st=(col>.66?.8:0)*(1-sm(.0,1,fall))*(1-sm(.008,.03+.02*fall,Math.abs(q-gx+(N(v*32,gx*50)-.5)*.02)))*sm(.05,.09,1-r);
  p.r=mix(p.r,.62,st*.6);p.g=mix(p.g,.36,st*.6);p.b=mix(p.b,.2,st*.6);p.ro=mix(p.ro,.9,st);
  chip(p,sm(.76,.8,fb(u+.3,v+.6,16)*.7+big*.3)*.9)},2.4);
 {const c=cv(512,128),g=c.getContext('2d');g.fillStyle='#ffc21c';g.fillRect(0,0,512,128);g.fillStyle='#1d1c22';for(let i=-1;i<5;i++){g.beginPath();g.moveTo(i*128,128);g.lineTo(i*128+64,128);g.lineTo(i*128+192,0);g.lineTo(i*128+128,0);g.fill()}
  const s=g.getImageData(0,0,512,128).data;o.hazard=bake(512,128,(u,v,p)=>{const k=((127-Math.floor(v*128))*512+Math.floor(u*512))*4,d=fb(u,v,8);p.r=s[k]/255*(.88+.14*d);p.g=s[k+1]/255*(.88+.14*d);p.b=s[k+2]/255*(.88+.14*d);p.ro=.35+.25*d;p.h=d*.2;chip(p,sm(.66,.72,fb(u*2+.2,v,12)))},2)}
 {const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#4b4d55';g.fillRect(0,0,256,256);for(let i=0;i<8;i++){g.fillStyle='#17181c';g.fillRect(i*32,0,7,256);g.fillStyle='#5d606a';g.fillRect(i*32+7,0,3,256)}g.strokeStyle='#ffbe1e';g.lineWidth=17;g.lineJoin='round';for(let i=0;i<2;i++){g.beginPath();g.moveTo(i*128+34,66);g.lineTo(i*128+88,128);g.lineTo(i*128+34,190);g.stroke()}o.belt=fromCanvas(c,1.6,.72)}
 // planks
 o.wood=bake(512,512,(u,v,p)=>{const j=Math.floor(v*4),r=v*4-j,e=Math.min(r,1-r),w=N(u*6+j*31,v*4),gr=N(u*10+j*13,v*140+w*7)*.6+N2(u*24,v*256)*.4,kn=Math.hypot((u-.2-.17*j%1)*3,(r-.5)*.8),k=.72+.3*gr+(j%2?.06:-.04),s=sm(0,.05,e);
  p.r=.84*k*s;p.g=.57*k*s;p.b=.31*k*s;p.h=s*1.1+gr*.35;p.ro=.62+.2*gr;const kk=1-sm(.03,.1,kn);p.r*=1-.45*kk;p.g*=1-.5*kk;p.b*=1-.55*kk;
  const X=Math.min(u,1-u);if(X<.12){const d=fb(u,v,8);p.r=.42+.1*d;p.g=.46+.1*d;p.b=.52+.1*d;p.me=.8;p.ro=.4;p.h=1.8;const y=(v*8)%1,rv=Math.hypot((X-.06)*8,(y-.5));if(rv<.2){p.h+=1-rv*4;p.r*=1.25;p.g*=1.25;p.b*=1.25}if(X>.108)set(p,.2)}},2.2);
 {// hall wall: brick piers with tall arched openings on to the sky (alpha = hole)
  const W=1024,H=1024,d=cv(W,H),k=d.getContext('2d'),e=cv(W,H),m=e.getContext('2d');k.fillStyle='#7a5a48';k.fillRect(0,0,W,H);m.fillStyle='#000';m.fillRect(0,0,W,H);
  for(let y=0;y<64;y++)for(let x=0;x<33;x++){const v=.78+R()*.3,h=R();k.fillStyle=`rgb(${(h<.2?200:178)*v|0},${(h<.2?150:112)*v|0},${(h<.2?116:82)*v|0})`;k.fillRect(x*32-(y%2)*16+1,y*16+1,30,14);k.fillStyle='rgba(255,230,200,.13)';k.fillRect(x*32-(y%2)*16+1,y*16+1,30,3)}
  for(let i=0;i<70;i++){const x=R()*W,y=R()*H,r=40+R()*120,G=k.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,`rgba(40,20,20,${R()*.35})`);G.addColorStop(1,'rgba(40,20,20,0)');k.fillStyle=G;k.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<2;i++){const x=i*512+66,y=110,w=380,h=750;k.fillStyle='rgba(30,14,14,.45)';k.beginPath();k.roundRect(x-34,y-30,w+68,h+66,[216,216,4,4]);k.fill();k.fillStyle='#d9c6a4';k.beginPath();k.roundRect(x-24,y-24,w+48,h+48,[210,210,4,4]);k.fill();
   k.strokeStyle='rgba(90,60,40,.6)';k.lineWidth=2;for(let a=0;a<=12;a++){const q=Math.PI*a/12,cx=x+w/2,cy=y+w/2;k.beginPath();k.moveTo(cx-Math.cos(q)*w/2,cy-Math.sin(q)*w/2);k.lineTo(cx-Math.cos(q)*(w/2+24),cy-Math.sin(q)*(w/2+24));k.stroke()}
   k.save();k.beginPath();k.roundRect(x,y,w,h,[190,190,2,2]);k.clip();k.clearRect(x,y,w,h);
   for(let a=0;a<5;a++)for(let b=0;b<9;b++)if(R()<.13){const X=x+a*76,Y=y+b*84;k.fillStyle='#cfe6ee';k.fillRect(X,Y,76,84);k.fillStyle='rgba(255,255,255,.5)';k.beginPath();k.moveTo(X,Y+60);k.lineTo(X+50,Y);k.lineTo(X+70,Y);k.lineTo(X,Y+82);k.fill();m.fillStyle='#777';m.fillRect(X,Y,76,84)}
   k.fillStyle='#2c3b46';for(let a=0;a<=5;a++)k.fillRect(x+a*76-(a%5?3:6),y,a%5?6:12,h);for(let b=0;b<=9;b++)k.fillRect(x,y+b*84-(b%3?3:7),w,b%3?6:14);k.fillStyle='rgba(255,255,255,.22)';for(let a=1;a<5;a++)k.fillRect(x+a*76-3,y,2,h);k.restore();
   k.strokeStyle='#2c3b46';k.lineWidth=12;k.beginPath();k.roundRect(x,y,w,h,[190,190,2,2]);k.stroke();k.fillStyle='#e6d6b6';k.fillRect(x-40,y+h+14,w+80,22);k.fillStyle='rgba(40,20,20,.4)';k.fillRect(x-40,y+h+36,w+80,10)}
  k.fillStyle='#40515c';k.fillRect(0,0,W,46);k.fillRect(0,940,W,56);k.fillStyle='#62798a';k.fillRect(0,40,W,6);k.fillRect(0,940,W,7);for(let i=0;i<32;i++)for(const y of[22,970]){k.fillStyle='#1f2a31';k.beginPath();k.arc(i*32+16,y+2,8,0,7);k.fill();k.fillStyle='#8fa7b6';k.beginPath();k.arc(i*32+16,y,7,0,7);k.fill()}
  o.wall=cvt(d,true);o.wallE=cvt(e,true)}
 return o}
