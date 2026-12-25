// Every surface is computed pixel by pixel: colour, relief and shine. No image files.
import * as T from 'three';
const PR=new Uint8Array(512);{let s=77;for(let i=0;i<256;i++)PR[i]=i;for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1),t=PR[i];PR[i]=PR[j];PR[j]=t}for(let i=0;i<256;i++)PR[i+256]=PR[i]}
export function vn(x,y){const X=Math.floor(x),Y=Math.floor(y);let a=x-X,b=y-Y;a=a*a*(3-2*a);b=b*b*(3-2*b);const i=X&255,j=Y&255,p=PR[i],q=PR[i+1];return((PR[p+j]*(1-a)+PR[q+j]*a)*(1-b)+(PR[p+j+1]*(1-a)+PR[q+j+1]*a)*b)/255}
export const fbm=(x,y,o=4)=>{let v=0,a=.5,n=0;for(let i=0;i<o;i++){v+=a*vn(x,y);n+=a;x=x*2.03+17;y=y*2.03+9;a*=.5}return v/n};
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function wrap(c,color,rep=true){const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
export function normalMap(h,w,H,k,rep=true){const c=cv(w,H),g=c.getContext('2d'),I=g.createImageData(w,H),d=I.data;
  for(let y=0;y<H;y++)for(let x=0;x<w;x++){const l=h[y*w+(x?x-1:w-1)],r=h[y*w+(x<w-1?x+1:0)],u=h[(y?y-1:H-1)*w+x],b=h[(y<H-1?y+1:0)*w+x];const nx=(l-r)*k,ny=(b-u)*k,q=1/Math.sqrt(nx*nx+ny*ny+1),i=(y*w+x)*4;d[i]=(nx*q*.5+.5)*255;d[i+1]=(ny*q*.5+.5)*255;d[i+2]=(q*.5+.5)*255;d[i+3]=255}
  g.putImageData(I,0,0);return wrap(c,false,rep)}

let baseWood;
export function wood(cracks){
  const S=1024,h=new Float32Array(S*S);let px,ro;
  if(!baseWood){px=new Uint8ClampedArray(S*S*4);ro=new Uint8ClampedArray(S*S*4);
    const rs=n=>{const s=Math.sin(n*127.1+3.7)*43758.5;return s-Math.floor(s)};
    for(let i=0;i<8;i++){const j0=Math.floor((i*.37%1)*512);for(let k=0;k<2;k++){
      const sd=i*2+k,a=rs(sd),tone=rs(sd+40),grey=rs(sd+80),off=rs(sd+120)*1.4-.7,fr=3+rs(sd+7)*4,kn=rs(sd+11)>.45,ku=.25+rs(sd+12)*.5,kv=.15+rs(sd+13)*.7;
      for(let yy=0;yy<512;yy++){const y=(j0+k*512+yy)%S,v=yy/512;for(let xx=0;xx<128;xx++){
        const x=i*128+xx,u=xx/128,gx=u+sd*9.3,gy=v*4+sd*3.1;
        const wp=vn(gx*2.2,gy*.9);let dk=9;let r=(u-.5+off)*fr+wp*2.6+Math.pow(Math.abs(u-.5),2)*v*3;
        if(kn){const du=(u-ku)*.75,dv=(v-kv)*3*.62;dk=Math.sqrt(du*du+dv*dv)/.045;r+=2.4*Math.exp(-dk*dk*.12)}
        let ring=.5+.5*Math.sin(r*6.283+vn(gx*7,gy*2)*2.4);ring=ring*ring*(3-2*ring);
        const f=vn(gx*52,gy*2.6),f2=vn(gx*118,gy*7),we=fbm(gx*1.6,gy*.7,3);
        let t=ring*.12+f*.26+f2*.1+vn(gx*14,gy*1.3)*.22;t=t*.8+tone*.36+.06;
        t=.2+t*.7;let R=mix(104,218,t),G=mix(66,166,t),B=mix(40,115,t);const gr=cl(we*1.5-.45)*(.2+grey*.5);R=mix(R,150*(.55+t*.6),gr);G=mix(G,137*(.55+t*.6),gr);B=mix(B,120*(.55+t*.6),gr);
        let H=t*.5+f2*.12,rough=.6+.28*(1-ring)+gr*.15;
        if(dk<9){const q=Math.exp(-dk*dk*1.1);R=mix(R,58,q*.85);G=mix(G,31,q*.85);B=mix(B,17,q*.85);H-=q*.25;if(dk<1.6){const z=.5+.5*Math.sin(dk*13);R*=.8+z*.2;G*=.8+z*.2;B*=.8+z*.2}}
        const ck=vn(gx*30,gy*1.1+50);if(ck<.05&&we>.55){const q=sm(.13,.05,ck);R*=1-q*.55;G*=1-q*.55;B*=1-q*.55;H-=q*.5}
        const ex=Math.min(xx,127-xx),ey=Math.min(yy,511-yy),e=Math.min(ex,ey);
        const wob=1.3+vn(yy*.05+sd*5,xx*.05)*1.2;
        if(e<8){H-=Math.pow(1-e/8,2)*1.5;const q=1-Math.pow(1-e/8,2)*.35;R*=q;G*=q;B*=q}if(e<wob){R*=.16;G*=.13;B*=.11;H-=1;rough=1}
        for(const nu of[24,103])for(const nv of[20,491]){const q=Math.hypot(xx-nu,yy-nv);if(q<26&&q>=4.6){const s=Math.pow(1-q/26,2)*.55*(yy>nv?1:.7);R*=1-s*.55;G*=1-s*.7;B*=1-s*.72}
          if(q<4.6){const m=60+vn(xx*.9,yy*.9)*70+(yy-nv<-1?45:0);R=m*1.05;G=m*.97;B=m*.92;H=.75-q*.07;rough=.38}else if(q<6.4)H-=.5}
        const o=(y*S+x)*4;px[o]=R*1.04;px[o+1]=G*1.02;px[o+2]=B;px[o+3]=255;h[y*S+x]=H;ro[o]=ro[o+1]=ro[o+2]=cl(rough)*255;ro[o+3]=255}}}}
    baseWood={px,ro,h}}
  ({px,ro}=baseWood);if(cracks)h.set(baseWood.h);const H=cracks?h:baseWood.h;
  const c=cv(S),g=c.getContext('2d'),I=new ImageData(new Uint8ClampedArray(px),S,S);
  if(cracks){const m=cv(S),q=m.getContext('2d');q.strokeStyle='#fff';q.lineJoin='bevel';let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let n=0;n<34;n++){let X=r()*S,Y=r()*S,A=r()*6.3;q.lineWidth=3+r()*7;q.beginPath();q.moveTo(X,Y);for(let k=0;k<9;k++){A+=(r()-.5)*1.7;X+=Math.cos(A)*26;Y+=Math.sin(A)*26;q.lineTo(X,Y);q.lineWidth*=.97}q.stroke()}
    const M=q.getImageData(0,0,S,S).data;for(let i=0;i<S*S;i++){const k=M[i*4]/255,o=i*4;if(k>0){I.data[o]*=1-k*.88;I.data[o+1]*=1-k*.9;I.data[o+2]*=1-k*.92;h[i]-=k*1.6}I.data[o]*=.86;I.data[o+1]*=.85;I.data[o+2]*=.86}}
  g.putImageData(I,0,0);const rc=cv(S);rc.getContext('2d').putImageData(new ImageData(ro,S,S),0,0);
  return{map:wrap(c,true),normalMap:normalMap(H,S,S,cracks?3:2.3),roughnessMap:wrap(rc)}}

const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]};
export function cheeseFace(k){const S=512,h=new Float32Array(S*S),c=cv(S),g=c.getContext('2d'),I=g.createImageData(S,S),d=I.data,F=hex(k.face),Q=hex(k.hole),M=hex(k.rim),H=[];
  let s=k.name.length*77+5;const r=()=>(s=(s*16807)%2147483647)/2147483647,bl=k.id==='blue';
  for(let i=0,t=0;i<k.holes&&t<900;t++){const a=r()*6.3,q=Math.sqrt(r())*200,z=bl?5+r()*13:9+Math.pow(r(),2)*34,x=256+Math.cos(a)*q,y=256+Math.sin(a)*q;if(H.some(o=>Math.hypot(o[0]-x,o[1]-y)<o[2]+z+4))continue;H.push([x,y,z,.78+r()*.22,r()*3]);i++}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const n=fbm(x*.02,y*.02,4),f=vn(x*.35,y*.35),i=(y*S+x)*4;let H0=n*2.2+f*.35,b=.86+n*.22+f*.05,R=F[0]*b,G=F[1]*b,B=F[2]*(b*.96);
    if(bl){const v=Math.abs(fbm(x*.016+9,y*.016,4)-.5),q=sm(.045,.0,v)*sm(.35,.6,vn(x*.012,y*.012));R=mix(R,Q[0],q*.8);G=mix(G,Q[1],q*.8);B=mix(B,Q[2],q*.8);H0-=q*3}
    for(const o of H){const X=x-o[0],Y=y-o[1];if(Math.abs(X)>o[2]+5||Math.abs(Y)>o[2]+5)continue;const ca=Math.cos(o[4]),sa=Math.sin(o[4]),e=Math.hypot(X*ca+Y*sa,(Y*ca-X*sa)/o[3])/o[2]+(vn(x*.12,y*.12)-.5)*.12;
      if(e<1){const w=Math.sqrt(1-e*e);H0-=w*o[2]*.62;const sh=cl(.42+(Y/o[2])*.34+(X/o[2])*.16+(1-w)*.3);R=mix(Q[0]*.5,F[0]*1.02,sh);G=mix(Q[1]*.45,F[1]*.98,sh);B=mix(Q[2]*.4,F[2]*.85,sh)}
      else if(e<1.14){const q=1-(e-1)/.14;R=mix(R,Math.min(255,F[0]*1.12+14),q*.6);G=mix(G,Math.min(255,F[1]*1.12+14),q*.6);B=mix(B,Math.min(255,F[2]*1.15+20),q*.5);H0+=q*.8}}
    const q=Math.hypot(x-256,y-256),e=sm(232,246,q+(n-.5)*14);R=mix(R,M[0]*.9,e);G=mix(G,M[1]*.86,e);B=mix(B,M[2]*.8,e);d[i]=R;d[i+1]=G;d[i+2]=B;d[i+3]=255;h[y*S+x]=H0}
  g.putImageData(I,0,0);
  // Pedro's badge in the middle
  g.fillStyle=k.band;g.beginPath();g.arc(256,256,82,0,7);g.fill();g.lineWidth=5;g.strokeStyle=k.ink;g.beginPath();g.arc(256,256,72,0,7);g.stroke();g.fillStyle=k.ink;g.font='900 106px Chango, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('P',258,262);for(let y=170;y<342;y++)for(let x=170;x<342;x++){const q=Math.hypot(x-256,y-256);if(q<82)h[y*S+x]=-3*sm(82,78,q)}
  return{map:wrap(c,true,false),normalMap:normalMap(h,S,S,.55,false)}}
export function cheeseRim(k){const w=2048,H=256,c=cv(w,H),g=c.getContext('2d'),m=cv(w,H),q=m.getContext('2d');
  q.fillStyle='#000';q.fillRect(0,0,w,H);q.fillStyle='#fff';q.font='900 92px Chango, Impact, sans-serif';q.textBaseline='middle';q.textAlign='center';for(let i=0;i<4;i++){q.fillText('PEDRO',256+i*512-40,132);q.beginPath();q.moveTo(450+i*512,164);q.lineTo(500+i*512,132);q.lineTo(500+i*512,164);q.fill()}
  const M=q.getImageData(0,0,w,H).data,I=g.createImageData(w,H),d=I.data,h=new Float32Array(w*H),A=hex(k.rim),B=hex(k.band),K=hex(k.ink);
  for(let y=0;y<H;y++)for(let x=0;x<w;x++){const sx=Math.min(1,Math.min(x,w-x)/90),n=mix(.5,fbm(x*.018,y*.03,4),sx),f=mix(.5,vn(x*.28,y*.3),sx),wv=(n-.5)*7,on=y>62+wv&&y<194+wv,o=(y*w+x)*4,t=M[o]/255*(sm(.2,.42,vn(x*.09,y*.09)+.2)),b=.74+n*.44+f*.12;
    let C=on?B:A,z=n*1.6+f*.5;if(on)z-=1;let R=C[0]*b,G=C[1]*b,U=C[2]*b;if(t>0){R=mix(R,K[0]*b,t);G=mix(G,K[1]*b,t);U=mix(U,K[2]*b,t);z-=t*1.1}
    const spk=vn(x*.6,y*.6);if(!on&&spk>.86){R*=.8;G*=.74;U*=.66;z-=.5}d[o]=R;d[o+1]=G;d[o+2]=U;d[o+3]=255;h[y*w+x]=z}
  g.putImageData(I,0,0);return{map:wrap(c,true),normalMap:normalMap(h,w,H,.9)}}

export function knit(){const S=128,h=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x%16/16,v=(y+Math.abs(u-.5)*22)%12/12;h[y*S+x]=Math.sin(v*3.1416)*1.6*Math.sin(Math.abs(u-.5)*2*3.1416*.5+.6)+vn(x*.9,y*.9)*.5}return normalMap(h,S,S,1.2)}
export function peel(){const S=256,h=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const s=Math.min(1,Math.min(x,S-x)/20);h[y*S+x]=-Math.pow(vn(x*.22,y*.22),3)*3*s}return normalMap(h,S,S,1.4)}
export function jelly(){const S=256,c=cv(S),g=c.getContext('2d');g.fillStyle='#c62a2e';g.fillRect(0,0,S,S);g.fillStyle='#f3e6d3';for(const[x,y]of[[64,64],[192,192]]){g.beginPath();g.arc(x,y,32,0,7);g.fill()}
  const I=g.getImageData(0,0,S,S);for(let i=0;i<S*S;i++){const b=.86+vn((i%S)*.8,(i/S|0)*.8)*.2;for(let k=0;k<3;k++)I.data[i*4+k]*=b}g.putImageData(I,0,0);return wrap(c,true)}
// soft puff: r = light, a = body
export function puffTex(){const S=192,c=cv(S),g=c.getContext('2d'),I=g.createImageData(S,S),d=I.data;const D=(x,y)=>{const X=(x/S-.5)*2,Y=(y/S-.5)*2,r=Math.hypot(X,Y*1.08);const n=fbm(x*.034+3,y*.034+8,5);return cl((1-r)*1.7+(n-.5)*1.5-.12)};
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const r=Math.hypot(x/S-.5,y/S-.5)*2,a=D(x,y),b=D(x-9,y-13),i=(y*S+x)*4;const L=cl(.62+(a-b)*1.1-(y/S-.45)*.75);d[i]=d[i+1]=d[i+2]=L*255;d[i+3]=sm(.04,.62,a)*sm(1,.78,r)*255}
  g.putImageData(I,0,0);const t=wrap(c,false,false);t.premultiplyAlpha=false;return t}

// fur: thin shells around a shape, each keeping only the tips of the hairs
const furs=[];export let furN=14;
export function lowFur(){furN=5;for(const m of furs)m.count=5}
export function fur(geo,color,{len=.05,dens=46,n=14,vc=false,droop=.35,rough=.95,lo=.8}={}){
  const m=new T.MeshStandardMaterial({color,roughness:rough,vertexColors:vc,alphaToCoverage:true});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vL,vA;varying vec3 vQ;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vA=normalize(mat3(modelMatrix)*objectNormal).y;vL=(float(gl_InstanceID)+1.)/${n.toFixed(1)};vQ=position*${dens.toFixed(1)};transformed+=objectNormal*${len.toFixed(4)}*vL;transformed.y-=${(len*droop).toFixed(4)}*vL*vL;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying float vL,vA;varying vec3 vQ;float fh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}`).replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 q=vQ+vec3(0.,vL*.9,0.);vec3 c=floor(q);float h=fh(c);float d=length(fract(q)-.5);float r=(1.-vL)*.72+.1;float keep=smoothstep(r+.2,r-.05,d)*smoothstep(.4+h*.65,.3+h*.6,vL);diffuseColor.a*=keep;if(diffuseColor.a<.1)discard;
   float patchy=.9+.1*sin(vQ.x*.13+vQ.y*.21)*sin(vQ.z*.17);diffuseColor.rgb*=mix(${lo.toFixed(2)},1.04,sqrt(vL))*(.96+h*.05)*patchy*mix(.6,1.04,smoothstep(-.75,.7,vA));}`)};
  m.customProgramCacheKey=()=>'fur'+[len,dens,n,droop,lo].join();
  const o=new T.InstancedMesh(geo,m,n),I=new T.Matrix4();for(let i=0;i<n;i++)o.setMatrixAt(i,I);o.count=Math.min(n,furN);o.frustumCulled=false;o.receiveShadow=true;furs.push(o);return o}
export const dropFur=o=>{const i=furs.indexOf(o);if(i>=0)furs.splice(i,1)};
