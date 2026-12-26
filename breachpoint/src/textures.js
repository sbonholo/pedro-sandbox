// Every surface in the game is painted here in code: no image files. Each surface gets a colour picture,
// a bump picture (normal map) and a roughness picture, so light plays on it like the real material.
import * as THREE from 'three';
let seed=7;export const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const setSeed=s=>{seed=s>>>0};
const N=512,layers=[];
function noiseLayer(freq,oct){const o=new Float32Array(N*N);let amp=.5,tot=0;for(let k=0;k<oct;k++,freq*=2,amp*=.5){tot+=amp;const L=new Float32Array(freq*freq);for(let i=0;i<L.length;i++)L[i]=rnd();const s=freq/N;
 const xi=new Int32Array(N),xf=new Float32Array(N);for(let x=0;x<N;x++){const f=x*s;xi[x]=f|0;const t=f-xi[x];xf[x]=t*t*(3-2*t)}
 for(let y=0;y<N;y++){const a=xi[y]*freq,b=((xi[y]+1)%freq)*freq,v=xf[y];for(let x=0;x<N;x++){const i=xi[x],j=(i+1)%freq,u=xf[x];const p=L[a+i]+(L[a+j]-L[a+i])*u,q=L[b+i]+(L[b+j]-L[b+i])*u;o[y*N+x]+=(p+(q-p)*v)*amp}}}
 for(let i=0;i<o.length;i++)o[i]/=tot;return o}
const S=(l,x,y)=>layers[l][((y&511)<<9)|(x&511)];
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let aniso=4;
// fn(x,y,o) fills o = [r,g,b,height,roughness]
function pbr(w,h,fn,strength){const c=new Uint8ClampedArray(w*h*4),r=new Uint8ClampedArray(w*h*4),n=new Uint8ClampedArray(w*h*4),H=new Float32Array(w*h),o=[0,0,0,0,0];
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){fn(x,y,o);const j=i*4;c[j]=o[0];c[j+1]=o[1];c[j+2]=o[2];c[j+3]=255;H[i]=o[3];r[j]=r[j+2]=0;r[j+1]=o[4]*255;r[j+3]=255}
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const dx=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*strength,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*strength,l=1/Math.hypot(dx,dy,1),j=i*4;n[j]=(-dx*l*.5+.5)*255;n[j+1]=(-dy*l*.5+.5)*255;n[j+2]=(l*.5+.5)*255;n[j+3]=255}
 const mk=(d,srgb)=>{const t=new THREE.DataTexture(d,w,h);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return{map:mk(c,1),normalMap:mk(n),roughnessMap:mk(r)}}
const canvasTex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};

export async function makeTextures(hi,an,step){aniso=an;setSeed(11);
 for(const[f,o]of[[4,5],[8,5],[32,4],[3,3],[128,2]])layers.push(noiseLayer(f,o));await step(.1);
 const T={},Q=hi?1024:512,k=1024/Q,P=(x)=>(x*k)|0;   // P: pixel -> noise coordinate, so both sizes look the same
 // plaster: 4 m. Pale, so each house can tint it. Trowel marks, hairline cracks, patches where it has fallen off.
 T.plaster=pbr(Q,Q,(x,y,o)=>{const X=P(x)>>1,Y=P(y)>>1,big=S(0,X,Y),mid=S(1,X+90,Y),fine=S(4,P(x),P(y)),sm=S(2,X,Y);
  const pe=big*.5+mid*.3+sm*.2,p=ss(.635,.65,pe),edge=ss(.6,.635,pe)*(1-p),cr=Math.abs(S(1,X+200,Y+77)-.5)<.005&&big>.5?1:0,st=ss(.5,.75,S(1,(X*3+40)&511,(Y/7)|0))*.07;
  let b=(.9+fine*.13)*(1-st)*(1-.12*ss(.35,.6,mid));if(p>.5)b*=.66+sm*.3;else b*=1-edge*.15;if(cr)b*=.55;
  o[0]=(p>.5?214:238)*b;o[1]=(p>.5?200:234)*b;o[2]=(p>.5?182:226)*b;o[3]=(1-p)*.8+edge*.25+sm*.18+fine*.1-cr*.5;o[4]=p>.5?.97:.86},hi?2.4:1.8);await step(.2);
 // dressed stone blocks: 2.4 m, courses 30 cm high
 T.stone=pbr(Q,Q,(x,y,o)=>{const u=x/Q*4,v=y/Q*8,row=Math.floor(v),uu=u+(row&1)*.5,bx=Math.floor(uu),fx=uu-bx,fy=v-row,e=Math.min(fx*2,(1-fx)*2,fy,1-fy),g=ss(.015,.06,e),id=S(2,bx*37+row*11,row*53+bx*7),X=P(x),Y=P(y),mid=S(1,X,Y),fine=S(4,X,Y),chis=S(2,X*2,Y*2);
  const b=mix(.68,1,g)*(.88+id*.18)*(.9+fine*.14)*(1-.18*ss(.5,.75,mid));o[0]=214*b;o[1]=206*b;o[2]=192*b;o[3]=g*.9+chis*.25+(id-.5)*.2;o[4]=mix(.95,.72+fine*.15,g)},2.6);await step(.3);
 // cobblestones: 3 m, stones about 12 cm, laid a little unevenly
 {const C=24,px=new Float32Array(C*C),pz=new Float32Array(C*C),pid=new Float32Array(C*C);for(let i=0;i<C*C;i++){px[i]=.2+rnd()*.6;pz[i]=.2+rnd()*.6;pid[i]=rnd()}
 T.cobble=pbr(Q,Q,(x,y,o)=>{const u=x/Q*C,v=y/Q*C,cx=Math.floor(u),cy=Math.floor(v);let f1=9,f2=9,idn=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=(cx+i+C)%C,b=(cy+j+C)%C,q=b*C+a,dx=cx+i+px[q]-u,dy=cy+j+pz[q]-v,d=Math.max(Math.abs(dx),Math.abs(dy))*.6+Math.hypot(dx,dy)*.4;if(d<f1){f2=f1;f1=d;idn=pid[q]}else if(d<f2)f2=d}
  const e=f2-f1,g=ss(.03,.16,e),dome=ss(.0,.5,e),X=P(x),Y=P(y),fine=S(4,X,Y),mid=S(1,X,Y),big=S(0,X>>1,Y>>1),moss=ss(.6,.75,big)*(1-g);
  const b=mix(.5,1,g)*(.72+idn*.36)*(.9+fine*.16)*(1-.2*ss(.45,.7,mid)),warm=idn>.5?1:0;o[0]=mix((warm?158:140)*b,60,moss*.5);o[1]=mix((warm?142:132)*b,64,moss*.5);o[2]=mix((warm?120:122)*b,40,moss*.5);o[3]=g*.5+dome*.6+fine*.06;o[4]=mix(.96,.5+fine*.25+idn*.12,g)},hi?3.4:2.6)}await step(.45);
 // plaza slabs: 3.2 m, slabs 80 by 40 cm, worn smooth
 T.pavers=pbr(Q,Q,(x,y,o)=>{const u=x/Q*4,v=y/Q*8,row=Math.floor(v),uu=u+(row&1)*.5,bx=Math.floor(uu),fx=uu-bx,fy=v-row,e=Math.min(fx*2,(1-fx)*2,fy,1-fy),g=ss(.008,.03,e),id=S(2,bx*41+row*13,row*29+bx*5),X=P(x),Y=P(y),mid=S(1,X,Y),fine=S(4,X,Y),big=S(0,X>>1,Y>>1);
  const b=mix(.42,1,g)*(.8+id*.3)*(.92+fine*.12)*(1-.22*ss(.5,.72,big));o[0]=186*b;o[1]=176*b;o[2]=160*b;o[3]=g*.7+(id-.5)*.25+fine*.05;o[4]=mix(.95,.42+mid*.25+fine*.1,g)},2.2);await step(.55);
 // roof: 2 m of clay barrel tiles
 {const W=512;T.roof=pbr(W,W,(x,y,o)=>{const u=x/W*8,v=y/W*5,col=Math.floor(u),fu=u-col,row=Math.floor(v+(col&1)*.5),fv=v+(col&1)*.5-row,id=S(2,col*31+row*17,row*43+col*3),fine=S(4,x*2,y*2),mid=S(1,x,y),big=S(0,x,y),moss=ss(.62,.75,big*.6+mid*.4);
  const h=Math.sin(fu*Math.PI)*.7+fv*.5,sh=mix(.55,1,ss(0,.14,fu)*ss(1,.86,fu))*mix(.6,1,ss(.0,.12,fv)),b=sh*(.72+id*.45)*(.9+fine*.16);
  o[0]=mix(196*b,74,moss*.7);o[1]=mix((id>.7?118:98)*b,84,moss*.7);o[2]=mix(66*b,44,moss*.7);o[3]=h;o[4]=.82+fine*.12},2.4)}
 // planks: 1.6 m, boards 16 cm wide running up and down
 {const W=512;T.wood=pbr(W,W,(x,y,o)=>{const pl=Math.floor(x/W*10),fx=x/W*10-pl,g=S(1,(x/3|0)+pl*91,(y>>2)+pl*37),r=S(2,(x>>1)+pl*13,y>>3),fine=S(4,x,y),gap=ss(.0,.06,Math.min(fx,1-fx)),kn=ss(.8,.86,S(1,x+pl*50,(y>>1)+pl*77));
  const b=mix(.35,1,gap)*(.7+g*.32+(r-.5)*.3)*(1-kn*.4)*(.94+fine*.1);o[0]=220*b;o[1]=212*b;o[2]=200*b;o[3]=gap*.8+g*.3+r*.3;o[4]=.7+fine*.2},1.8)}
 // painted metal with rust
 {const W=512;T.metal=pbr(W,W,(x,y,o)=>{const big=S(0,x,y),mid=S(1,x+77,y),fine=S(4,x,y),ch=ss(.63,.67,big*.55+mid*.45);const b=(.88+fine*.14);
  if(ch>.5){const r=.5+S(2,x,y)*.6;o[0]=150*r;o[1]=92*r;o[2]=60*r;o[3]=.2+S(2,x,y)*.3;o[4]=.95}else{o[0]=o[1]=o[2]=224*b;o[3]=.7+fine*.05;o[4]=.42+mid*.25}},1.4)}
 // cloth weave (awnings, sandbags, canopies)
 {const W=256;T.cloth=pbr(W,W,(x,y,o)=>{const wv=(((x>>1)+(y>>1))&1)*.1,f=S(0,x*2,y*2),m=S(1,x*2,y*2),b=.82+wv+(f-.5)*.2;o[0]=226*b;o[1]=222*b;o[2]=214*b;o[3]=wv*3+m*.5;o[4]=.95},1.2)}
 // shutter slats: 50 cm, ten slats
 {const W=256;T.louver=pbr(W,W,(x,y,o)=>{const fv=(y/W*10)%1,fine=S(4,x*2,y*2),g=S(1,x,y>>3),b=mix(.55,1,ss(0,.3,fv))*(.86+g*.2+fine*.08),fr=Math.min(x,W-x)<10?1:0;o[0]=o[1]=o[2]=(fr?215:228)*(fr?.9+fine*.1:b);o[3]=fr?1.2:fv;o[4]=.72},3)}
 await step(.7);
 const nd=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++){nd[i*4]=layers[0][i]*255;nd[i*4+1]=layers[1][i]*255;nd[i*4+2]=layers[4][i]*255;nd[i*4+3]=layers[2][i]*255}
 T.noise=new THREE.DataTexture(nd,N,N);T.noise.wrapS=T.noise.wrapT=THREE.RepeatWrapping;T.noise.magFilter=THREE.LinearFilter;T.noise.minFilter=THREE.LinearMipmapLinearFilter;T.noise.generateMipmaps=true;T.noise.needsUpdate=true;
 // window glass, four kinds side by side: clean and dark, curtain behind, cracked, boarded up. Second picture says how shiny each part is.
 {const draw=(g,rough)=>{const cell=(i,f)=>{g.save();g.translate((i%2)*256,(i>>1)*256);g.beginPath();g.rect(0,0,256,256);g.clip();f();g.restore()};
  const glass=()=>{if(rough){g.fillStyle='#232323';g.fillRect(0,0,256,256);g.fillStyle='rgba(120,120,120,.5)';for(let i=0;i<50;i++)g.fillRect(rnd()*256,rnd()*256,rnd()*60,1+rnd()*3)}else{const s=g.createLinearGradient(0,0,0,256);s.addColorStop(0,'#0a0d10');s.addColorStop(1,'#15191c');g.fillStyle=s;g.fillRect(0,0,256,256);g.fillStyle='rgba(150,140,120,.12)';for(let i=0;i<60;i++)g.fillRect(rnd()*256,rnd()*256,rnd()*70,1+rnd()*3)}};
  cell(0,glass);
  cell(1,()=>{glass();g.fillStyle=rough?'#d8d8d8':'#9a917f';g.beginPath();g.moveTo(0,0);g.lineTo(256,0);g.lineTo(256,150);for(let x=256;x>=0;x-=16)g.lineTo(x,150+Math.sin(x*.2)*8+(x%32?10:0));g.closePath();g.fill();if(!rough){g.strokeStyle='rgba(60,54,44,.5)';g.lineWidth=3;for(let x=10;x<256;x+=22){g.beginPath();g.moveTo(x,0);g.lineTo(x+rnd()*8-4,150);g.stroke()}}});
  cell(2,()=>{glass();g.strokeStyle=rough?'#aaa':'rgba(200,210,220,.5)';g.lineWidth=1.5;const cx=90+rnd()*80,cy=90+rnd()*80;for(let i=0;i<11;i++){const a=i/11*6.28+rnd()*.4;g.beginPath();g.moveTo(cx,cy);let x=cx,y=cy;for(let s=0;s<6;s++){x+=Math.cos(a+rnd()*.5-.25)*34;y+=Math.sin(a+rnd()*.5-.25)*34;g.lineTo(x,y)}g.stroke()}g.fillStyle=rough?'#fff':'#020203';g.beginPath();for(let i=0;i<9;i++){const a=i/9*6.28,r=22+rnd()*30;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.fill()});
  cell(3,()=>{g.fillStyle=rough?'#f0f0f0':'#0b0b0b';g.fillRect(0,0,256,256);for(let i=0;i<6;i++){const y=i*44-6+rnd()*8;g.save();g.translate(128,y+20);g.rotate((rnd()-.5)*.09);g.fillStyle=rough?'#e8e8e8':`rgb(${118+rnd()*30|0},${92+rnd()*24|0},${62+rnd()*18|0})`;g.fillRect(-140,-18,280,36);if(!rough){g.strokeStyle='rgba(40,28,16,.4)';for(let k=0;k<5;k++){g.beginPath();g.moveTo(-140,-14+k*7+rnd()*3);g.lineTo(140,-14+k*7+rnd()*3);g.stroke()}g.fillStyle='#2a2622';g.fillRect(-110,-3,5,5);g.fillRect(104,-3,5,5)}g.restore()}})};
  T.glass=canvasTex(512,512,g=>draw(g,0));setSeed(91);T.glassR=canvasTex(512,512,g=>draw(g,1),false)}
 // a clump of leaves (with see-through gaps) for trees, ivy and dead shrubs
 T.leaf=canvasTex(256,256,g=>{for(let i=0;i<150;i++){const x=128+(rnd()-.5)*210,y=128+(rnd()-.5)*210,d=Math.hypot(x-128,y-128);if(d>118)continue;g.save();g.translate(x,y);g.rotate(rnd()*6.28);const t=rnd();g.fillStyle=t<.4?`rgb(${150+rnd()*60|0},${92+rnd()*40|0},${24+rnd()*20|0})`:t<.75?`rgb(${118+rnd()*40|0},${110+rnd()*30|0},${40+rnd()*20|0})`:`rgb(${96+rnd()*30|0},${52+rnd()*20|0},${26+rnd()*14|0})`;g.beginPath();g.ellipse(0,0,7+rnd()*7,3.5+rnd()*3,0,0,7);g.fill();g.restore()}});
 await step(.85);
 // shop signs, posters, notices and the big A and B, all on one sheet. Cells: 0-9 signs (512x100), then 256x256 squares.
 T.signs=canvasTex(1024,1024,g=>{const F='"Chakra Petch","Barlow Condensed",sans-serif',names=[['PANETTERIA','#5a2b1b','#e9d9b4'],['CAFFÈ AURORA','#1d3a34','#e7d9a8'],['FARMACIA','#e9e3d2','#2f6b46'],['LIBRERIA','#2b2a3a','#d9c79a'],['HOTEL CENTRALE','#6b1d22','#ead9a6'],['TABACCHI','#20303f','#e8e2cf'],['OROLOGIAIO','#3b2f1e','#d8b96a'],['MACELLERIA','#e7dfcc','#7a2020'],['FIORI','#34452a','#ecdfc0'],['OSTERIA DEL PONTE','#3a2418','#e2c98c']];
  names.forEach(([n,bg,fg],i)=>{const x=(i%2)*512,y=(i>>1)*100;g.fillStyle=bg;g.fillRect(x,y,512,100);g.strokeStyle=fg;g.globalAlpha=.7;g.lineWidth=3;g.strokeRect(x+10,y+10,492,80);g.globalAlpha=1;g.fillStyle=fg;g.font=`700 56px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,x+256,y+53,440);for(let q=0;q<70;q++){g.fillStyle=`rgba(20,16,12,${rnd()*.35})`;g.fillRect(x+rnd()*512,y+rnd()*100,rnd()*40,rnd()*5)}});
  const sq=(i,f)=>{g.save();g.translate((i%4)*256,512+(i>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip();f();g.restore()};
  for(const[i,L,c]of[[0,'A','#d8552f'],[1,'B','#d8552f']])sq(i,()=>{g.strokeStyle=c;g.lineWidth=14;g.strokeRect(22,22,212,212);g.fillStyle=c;g.font=`700 200px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(L,128,140);g.globalCompositeOperation='destination-out';for(let q=0;q<260;q++){g.fillStyle=`rgba(0,0,0,${rnd()*.6})`;g.fillRect(rnd()*256,rnd()*256,rnd()*14,rnd()*4)}});
  sq(2,()=>{g.fillStyle='#d9c9a0';g.fillRect(18,10,220,236);g.fillStyle='#7d1c1c';g.font=`700 40px ${F}`;g.textAlign='center';g.fillText('ZONA',128,64);g.fillText('EVACUATA',128,106);g.fillStyle='#2c2620';g.font=`500 17px ${F}`;['Ordinanza n. 41','Vietato l\'accesso','oltre questo punto.','Il Prefetto'].forEach((t,k)=>g.fillText(t,128,146+k*24));g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(238,246);g.lineTo(170,246);g.lineTo(238,190);g.fill();for(let q=0;q<90;q++){g.fillStyle=`rgba(0,0,0,${rnd()*.5})`;g.fillRect(rnd()*256,rnd()*256,rnd()*18,rnd()*3)}});
  sq(3,()=>{g.fillStyle='#b8ab8c';g.fillRect(24,16,208,224);g.fillStyle='#22364a';g.fillRect(40,34,176,96);g.fillStyle='#e3c568';g.beginPath();g.arc(128,82,30,0,7);g.fill();g.fillStyle='#22364a';g.font=`700 30px ${F}`;g.textAlign='center';g.fillText('FESTA D\'ESTATE',128,170,180);g.font=`500 18px ${F}`;g.fillText('Piazza Vecchia · 14 agosto',128,204,180);g.globalCompositeOperation='destination-out';for(let q=0;q<140;q++){g.fillStyle=`rgba(0,0,0,${rnd()*.55})`;g.fillRect(rnd()*256,rnd()*256,rnd()*22,rnd()*5)}});
  sq(4,()=>{g.strokeStyle='rgba(28,30,34,.85)';g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(30,170);g.bezierCurveTo(60,40,110,220,140,90);g.bezierCurveTo(160,20,210,200,232,70);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(40,214);g.lineTo(220,196);g.stroke()});
  sq(5,()=>{g.fillStyle='rgba(214,206,186,.9)';g.font=`700 64px ${F}`;g.textAlign='center';g.save();g.translate(128,128);g.rotate(-.12);g.fillText('TORNEREMO',0,0,236);g.restore();g.globalCompositeOperation='destination-out';for(let q=0;q<200;q++){g.fillStyle=`rgba(0,0,0,${rnd()*.5})`;g.fillRect(rnd()*256,rnd()*256,rnd()*12,rnd()*4)}});
  sq(6,()=>{for(let q=0;q<26;q++){const x=128+(rnd()-.5)*150,y=128+(rnd()-.5)*150,r=30+rnd()*60,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(18,14,10,.3)');gr.addColorStop(1,'rgba(18,14,10,0)');g.fillStyle=gr;g.fillRect(0,0,256,256)}});
  sq(7,()=>{g.strokeStyle='rgba(20,17,14,.9)';let q=[[128,250,-1.57,5]];while(q.length){let[x,y,a,w]=q.pop();while(w>.6&&y>0){const nx=x+Math.cos(a)*9,ny=y+Math.sin(a)*9;g.lineWidth=w*.5;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=(rnd()-.5)*.7;w*=.955;if(rnd()<.09)q.push([x,y,a+(rnd()<.5?-.8:.8),w*.6])}}})});
 // soft round shadow, soft glow
 T.blob=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
 T.edge=canvasTex(8,64,g=>{const r=g.createLinearGradient(0,0,0,64);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.4,'rgba(0,0,0,.22)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,8,64)});
 return T}
