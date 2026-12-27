import * as T from 'three';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const tex=(c,srgb)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
function normal(c,k=2){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data,o=cv(w,h),g=o.getContext('2d'),d=g.createImageData(w,h);
 const H=(x,y)=>s[(((y+h)%h)*w+((x+w)%w))*4]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(H(x-1,y)-H(x+1,y))*k,ny=(H(x,y+1)-H(x,y-1))*k,l=1/Math.hypot(nx,ny,1),i=(y*w+x)*4;d.data[i]=(nx*l*.5+.5)*255;d.data[i+1]=(ny*l*.5+.5)*255;d.data[i+2]=(l*.5+.5)*255;d.data[i+3]=255}
 g.putImageData(d,0,0);return tex(o)}
function grime(g,w,h,n,dark,streak){for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=10+R()*70,a=R()*dark;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const G=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);G.addColorStop(0,`rgba(40,26,16,${a})`);G.addColorStop(1,'rgba(40,26,16,0)');g.fillStyle=G;g.fillRect(x+ox-r,y+oy-r,2*r,2*r)}}
 for(let i=0;i<streak;i++){const x=R()*w,y=R()*h*.7,l=40+R()*180;const G=g.createLinearGradient(0,y,0,y+l);G.addColorStop(0,`rgba(96,48,20,${.12+R()*.2})`);G.addColorStop(1,'rgba(96,48,20,0)');g.fillStyle=G;g.fillRect(x,y,2+R()*6,l)}}
function scratch(g,w,h,n){for(let i=0;i<n;i++){g.strokeStyle=`rgba(255,255,255,${R()*.13})`;g.lineWidth=.5+R();g.beginPath();const x=R()*w,y=R()*h;g.moveTo(x,y);g.lineTo(x+(R()-.5)*70,y+(R()-.5)*24);g.stroke()}}
export function make(){
 const o={};
 {// diamond plate
  const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#555';g.fillRect(0,0,256,256);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){g.save();g.translate(i*64+32,j*64+32);g.rotate((i+j)%2?.78:-.78);const G=g.createLinearGradient(0,-9,0,9);G.addColorStop(0,'#555');G.addColorStop(.5,'#fff');G.addColorStop(1,'#555');g.fillStyle=G;g.beginPath();g.ellipse(0,0,25,8,0,0,7);g.fill();g.restore()}
  o.deckN=normal(c,2.4);
  const d=cv(512,512),k=d.getContext('2d');k.fillStyle='#fff';k.fillRect(0,0,512,512);grime(k,512,512,30,.3,0);scratch(k,512,512,160);o.deck=tex(d,true)}
 {// riveted panels
  const c=cv(1024,1024),g=c.getContext('2d'),d=cv(1024,1024),k=d.getContext('2d');g.fillStyle='#999';g.fillRect(0,0,1024,1024);k.fillStyle='#fff';k.fillRect(0,0,1024,1024);
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*256+(r%2)*128,y=r*256;for(const X of[x,x-1024]){const v=228+R()*27|0;k.fillStyle=`rgb(${v},${v},${v})`;k.fillRect(X,y,256,256);g.fillStyle='#222';g.fillRect(X,y,256,5);g.fillRect(X,y,5,256);
   k.fillStyle='rgba(20,20,20,.5)';k.fillRect(X,y,256,4);k.fillRect(X,y,4,256);
   for(let i=0;i<8;i++)for(const[a,b]of[[i*32+16,20],[i*32+16,238],[20,i*32+16],[238,i*32+16]]){const G=g.createRadialGradient(X+a,y+b,0,X+a,y+b,7);G.addColorStop(0,'#fff');G.addColorStop(1,'#999');g.fillStyle=G;g.beginPath();g.arc(X+a,y+b,7,0,7);g.fill();k.fillStyle='rgba(0,0,0,.16)';k.beginPath();k.arc(X+a,y+b+3,7,0,7);k.fill()}}}
  grime(k,1024,1024,60,.34,60);scratch(k,1024,1024,260);o.panel=tex(d,true);o.panelN=normal(c,2.2)}
 {// hall wall: brick piers + tall windows
  const w=1024,h=1024,d=cv(w,h),k=d.getContext('2d'),e=cv(w,h),m=e.getContext('2d');k.fillStyle='#b9b4aa';k.fillRect(0,0,w,h);m.fillStyle='#000';m.fillRect(0,0,w,h);
  for(let y=0;y<64;y++)for(let x=0;x<33;x++){const v=170+R()*55|0;k.fillStyle=`rgb(${v},${v-6},${v-14})`;k.fillRect(x*32-(y%2)*16+1,y*16+1,30,14)}
  grime(k,w,h,60,.4,70);
  for(let i=0;i<2;i++){const x=i*512+116,y=170,W=280,H=640;k.fillStyle='#2b3033';k.beginPath();k.roundRect(x-18,y-18,W+36,H+36,[150,150,6,6]);k.fill();
   m.save();m.beginPath();m.roundRect(x,y,W,H,[134,134,2,2]);m.clip();for(let a=0;a<4;a++)for(let b=0;b<9;b++){const v=R()<.12?70:165+R()*90|0;m.fillStyle=`rgb(${v},${v},${v})`;m.fillRect(x+a*70+4,y+b*71+4,62,63)}m.restore();
   k.fillStyle='#c9c2b4';k.fillRect(x-34,y+H+18,W+68,20)}
  k.fillStyle='#3a4144';k.fillRect(0,0,w,34);k.fillRect(0,900,w,40);for(let i=0;i<32;i++){k.fillStyle='#677';k.beginPath();k.arc(i*32+16,17,6,0,7);k.arc(i*32+16,920,6,0,7);k.fill()}
  o.wall=tex(d,true);o.wallE=tex(e,true)}
 {const c=cv(256,64),g=c.getContext('2d');g.fillStyle='#f4b81c';g.fillRect(0,0,256,64);g.fillStyle='#1c1d1f';for(let i=-1;i<5;i++){g.beginPath();g.moveTo(i*64,64);g.lineTo(i*64+32,64);g.lineTo(i*64+96,0);g.lineTo(i*64+64,0);g.fill()}scratch(g,256,64,40);grime(g,256,64,8,.3,0);o.hazard=tex(c,true)}
 {const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#33363a';g.fillRect(0,0,256,256);for(let i=0;i<8;i++){g.fillStyle='#24262a';g.fillRect(i*32,0,5,256)}g.strokeStyle='#f0b21c';g.lineWidth=15;for(let i=0;i<2;i++){g.beginPath();g.moveTo(i*128+34,70);g.lineTo(i*128+84,128);g.lineTo(i*128+34,186);g.stroke()}scratch(g,256,256,60);o.belt=tex(c,true)}
 {const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#b98448';g.fillRect(0,0,256,256);for(let i=0;i<4;i++){g.fillStyle=['#c28d50','#a97439','#bd8747','#b07b3f'][i];g.fillRect(0,i*64,256,61);for(let j=0;j<16;j++){g.strokeStyle='rgba(70,38,12,.25)';g.beginPath();const y=i*64+R()*60;g.moveTo(0,y);g.bezierCurveTo(80,y+5,170,y-5,256,y);g.stroke()}g.fillStyle='rgba(40,20,5,.7)';g.fillRect(0,i*64+60,256,4)}
  g.fillStyle='#7d5226';g.fillRect(0,0,28,256);g.fillRect(228,0,28,256);g.fillStyle='#ddd';for(let i=0;i<4;i++)for(const x of[14,242]){g.beginPath();g.arc(x,i*64+30,4,0,7);g.fill()}o.wood=tex(c,true)}
 return o}
