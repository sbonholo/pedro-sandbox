import * as THREE from 'three';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const TAU=Math.PI*2, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const P=new Uint8Array(512);{const r=rng(77),a=[...Array(256).keys()];for(let i=255;i;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)P[i]=a[i&255]}
const f5=t=>t*t*(3-2*t);
// value noise with optional period (tileable)
export function vn(x,y,p=256){let xi=Math.floor(x),yi=Math.floor(y);const fx=f5(x-xi),fy=f5(y-yi);const m=(n)=>((n%p)+p)%p&255;const a=m(xi),b=m(xi+1),c=m(yi),d=m(yi+1);
 const A=P[P[a]+c],B=P[P[b]+c],C=P[P[a]+d],D=P[P[b]+d];return ((A+(B-A)*fx)*(1-fy)+(C+(D-C)*fx)*fy)/255}
export function fbm(x,y,o=4,p=256){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn(x,y,p);n+=a;x*=2;y*=2;p=Math.min(256,p*2);a*=.5}return s/n}
export const h2=(x,y)=>P[P[x&255]+(y&255)]/255;
// tileable worley: returns [f1, id, f2]
export function worley(x,y,p){const xi=Math.floor(x),yi=Math.floor(y);let f1=9,f2=9,id=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=((xi+i)%p+p)%p,b=((yi+j)%p+p)%p;const h=P[P[a]+b],g=P[P[a+37&255]+b];
 const dx=xi+i+h/255-x,dy=yi+j+g/255-y,d=Math.sqrt(dx*dx+dy*dy);if(d<f1){f2=f1;f1=d;id=P[h+g&511]/255}else if(d<f2)f2=d}return[f1,id,f2]}
export let MAXANISO=4; export const setAniso=v=>MAXANISO=v;
function dataTex(d,n,srgb){const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=MAXANISO;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
// one texture carries: rg = normal xy, b = albedo luminance, a = cavity/height
export function detailTex(n,hf,af,str){const H=new Float32Array(n*n),d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=hf(x/n,y/n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,l=H[y*n+(x+n-1)%n],r=H[y*n+(x+1)%n],u=H[((y+n-1)%n)*n+x],w=H[((y+1)%n)*n+x];
  let nx=(l-r)*str,ny=(u-w)*str;const k=1/Math.sqrt(nx*nx+ny*ny+1);d[i*4]=127.5+nx*k*127;d[i*4+1]=127.5+ny*k*127;d[i*4+2]=clamp(af(x/n,y/n,H[i]),0,1)*255;d[i*4+3]=clamp(H[i],0,1)*255}
 return dataTex(d,n,false)}
export function soilTex(n){return detailTex(n,(u,v)=>{let h=fbm(u*8,v*8,5,8)*.55;const a=worley(u*14,v*14,14),b=worley(u*34,v*34,34);
   if(a[1]>.62)h+=Math.max(0,.42-a[0])*1.0;h+=Math.max(0,.45-b[0])*.42*b[1];h+=vn(u*128,v*128,128)*.13+vn(u*64,v*64,64)*.1;return h},
  (u,v,h)=>{const a=worley(u*14,v*14,14),b=worley(u*34,v*34,34);let c=.34+h*.62;if(a[1]>.62&&a[0]<.36)c+=.16*(a[1]-.5);c+=(b[1]-.5)*.16;c*=.86+.28*fbm(u*4+9,v*4,3,4);return c},n/64)}
export function rockTex(n){return detailTex(n,(u,v)=>{const w=worley(u*6,v*6,6);return fbm(u*6,v*6,6,6)*.7+Math.min(.25,(w[2]-w[0])*.6)+vn(u*96,v*96,96)*.07},(u,v,h)=>.25+h*.62+(vn(u*160,v*160,160)-.5)*.14,n/56)}
export function barkTex(n){return detailTex(n,(u,v)=>{const w=worley(u*14+fbm(u*4,v*4,3,4)*1.2,v*3,42);const a=vn(u*22,v*5,110);return clamp((w[2]-w[0])*1.1,0,.6)+a*.25+fbm(u*16,v*16,4,16)*.25},(u,v,h)=>.12+h*.75,n/40)}
export function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function ctex(w,h,f,srgb=true){const t=new THREE.CanvasTexture(cv(w,h,f));if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=MAXANISO;return t}
export const softDot=()=>ctex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
export function leafTex(kind){return ctex(256,256,(g)=>{g.translate(128,250);const lob=kind===1,rnd=rng(kind*9+3);g.beginPath();
  const pts=[];const N=60;for(let i=0;i<=N;i++){const t=i/N,y=-t*236;let w=Math.sin(Math.pow(t,.8)*Math.PI)*(kind===2?46:86);if(lob)w*=.62+.45*Math.abs(Math.sin(t*Math.PI*4.2+.4));else w*=1+.05*Math.sin(t*90);pts.push([w,y])}
  g.moveTo(0,0);for(const p of pts)g.lineTo(p[0],p[1]);for(const p of pts.reverse())g.lineTo(-p[0],p[1]);g.closePath();g.save();g.clip();
  const c=g.createLinearGradient(-90,0,90,-200);c.addColorStop(0,'#c9c0a8');c.addColorStop(.5,'#efe6cf');c.addColorStop(1,'#b8ad94');g.fillStyle=c;g.fillRect(-128,-256,256,260);
  for(let i=0;i<240;i++){g.fillStyle=`rgba(${rnd()<.5?'60,40,20':'255,250,230'},${rnd()*.13})`;g.beginPath();g.arc(rnd()*256-128,-rnd()*250,rnd()*16,0,7);g.fill()}
  g.strokeStyle='rgba(70,50,28,.55)';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(0,-232);g.stroke();for(let i=1;i<10;i++){const y=-i*23;for(const s of[-1,1]){g.lineWidth=2.2;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(s*40,y-18,s*92,y-54);g.stroke();g.lineWidth=.8;for(let k=1;k<5;k++){g.beginPath();g.moveTo(s*k*18,y-k*9);g.lineTo(s*(k*18+14),y-k*9+10);g.stroke()}}}g.restore()})}
