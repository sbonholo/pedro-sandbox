/* ===== RIG: every fighter is moved by a pose, a short list of numbers, so any punch, swing or flip can be written down and blended ===== */
const PK=['hx','hy','rot','ln','hd','fx','fy','ft','nx','ny','nt','na','nr','fa','fr','w','sq'];
const HR=[0,-23.6,0,0,0,7,-2.7,0,-7.5,-2.7,0,1.2,18,1.2,18,0,0];
const mkp=(base,o)=>{const p=base.slice();for(const k in o||{})p[PK.indexOf(k)]=o[k];return p};
const hn=(x,y)=>({na:Math.atan2(y+49.5,x+5),nr:Math.hypot(x+5,y+49.5)}),hf=(x,y)=>({fa:Math.atan2(y+48.5,x-4.5),fr:Math.hypot(x-4.5,y+48.5)});
const HZ=1.17;
/* where a hat sits on each head: x, y, size */
const HATY={bao:[-1.5,-69],kit:[-1.5,-69],mika:[-1.5,-71],croak:[-1,-75.5,.8],knight:[-2,-72,.95],ranger:[-2,-73],viking:[-1,-71],ember:[-1.5,-71],bones:[-2.5,-74],volt:[-1,-70.5],jaws:[-2.5,-71],luma:[-1.5,-69.5],pip:[-1.5,-70.5],rex:[-4,-71]};
const RIG=(()=>{
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v;
/* what each figure holds. len: how far the weapon reaches past the hand, two: gap to the second hand */
const WP={fist:{s:null,len:9,mid:0},wrap:{s:'w_wrap',len:22,mid:8,fist:1,dual:1},dagger:{s:'w_dagger',len:25,mid:6,dual:1},sword:{s:'sw3',len:37,mid:9},blade:{s:'sword',len:32,mid:8},gsword:{s:'sw5',len:40,mid:9},big:{s:'sword2',len:40,mid:10},hammer:{s:'w_hammer',len:43,mid:20,two:-7},axe:{s:'w_axe',len:36,mid:16,two:-6},spear:{s:'w_spear',len:53,mid:26,two:17},scythe:{s:'w_scythe',len:44,mid:16,two:-13},anchor:{s:'w_anchor',len:40,mid:18,two:-7},pop:{s:'w_pop',len:42,mid:20,two:-6},wand:{s:'w_wand',len:28,mid:6},bow:{s:null,len:14,mid:2,bow:1}};
const J={x:0,y:0};
function joint(ax,ay,bx,by,l1,l2,s){const dx=bx-ax,dy=by-ay,d=cl(Math.hypot(dx,dy),Math.abs(l1-l2)+.2,l1+l2-.05),q=Math.atan2(dy,dx)+s*Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));J.x=ax+Math.cos(q)*l1;J.y=ay+Math.sin(q)*l1;return J}
const BLN=[21,21.5,20.5,24.5,21,21,21.5,23,22,22.5,22.5,24],BRN=[0,1.5,5.5,2,5,2.5,3,4,4,4,4,5];
function limb(c,a,b,ax,ay,ex,ey,bx,by,l1,l2){c.save();c.translate(ax,ay);c.rotate(Math.atan2(ey-ay,ex-ax));c.scale(Math.max(.6,Math.hypot(ex-ax,ey-ay)/l1),1);GFX.spr(c,a);c.restore();c.save();c.translate(ex,ey);c.rotate(Math.atan2(by-ey,bx-ex));c.scale(Math.max(.65,Math.hypot(bx-ex,by-ey)/l2),1);GFX.spr(c,b);c.restore()}
function leg(c,P,hx,hy,ax,ay){const dx=ax-hx,dy=ay-hy,d=Math.hypot(dx,dy);let k=1;if(d>22.9){k=Math.min(1.45,d/22.9);ax=hx+dx/d*22.9*k;ay=hy+dy/d*22.9*k}const j=joint(hx,hy,ax,ay,11.5*k,11.5*k,-1),kx=j.x,ky=j.y;GFX.at(c,P+'thigh',hx,hy,Math.atan2(ky-hy,kx-hx)-PI/2,1,k);GFX.at(c,P+'shin',kx,ky,Math.atan2(ay-ky,ax-kx)-PI/2,1+(k-1)*.6,k)}
/* joints of a pose in its own space (facing right, feet at 0,0) */
function kin(p,W){const cs=Math.cos(p[3]),sn=Math.sin(p[3]),hx=p[0],hy=p[1],oy=hy+23.6,T=(x,y)=>{x-=0;y=y+23.6;return[hx+x*cs-y*sn,hy+x*sn+y*cs]};
 const sn0=[-5,-49.5],sf0=[4.5,-48.5],nr=Math.min(p[12],38),hN=[sn0[0]+Math.cos(p[11])*nr,sn0[1]+Math.sin(p[11])*nr];let hF;const w=p[15];
 if(W.two){hF=[hN[0]+Math.cos(w)*W.two,hN[1]+Math.sin(w)*W.two];const dx=hF[0]-sf0[0],dy=hF[1]-sf0[1],d=Math.hypot(dx,dy);if(d>25.4){hF[0]=sf0[0]+dx/d*25.4;hF[1]=sf0[1]+dy/d*25.4}}else{const fr=Math.min(p[14],38);hF=[sf0[0]+Math.cos(p[13])*fr,sf0[1]+Math.sin(p[13])*fr]}
 return{T,hN,hF,sn0,sf0,oy}}
/* where the weapon is right now, in the world. f: x,y,face,z */
function tip(p,W,f,out,far){const k=kin(p,W),h=far?k.hF:k.hN,w=far&&W.dual?p[13]:W.fist||!W.s?(far?p[13]:p[11]):p[15],q=(r)=>{const a=k.T(h[0]+Math.cos(w)*r,h[1]+Math.sin(w)*r);let x=a[0],y=a[1]+32;const c=Math.cos(p[2]),s=Math.sin(p[2]);return[f.x+(x*c-y*s)*f.z*f.face,f.y+(x*s+y*c-32)*f.z]};const m=f.wz||1;out[0]=q(W.mid*m);out[1]=q(W.len*m);return out}
function draw(c,L,p,o){const P=L.id+'_';if(!GFX.has(P+'head')||!GFX.has('w_wrap'))return false;const z=o.z,W=L.W,px0=GFX.px,T=o.T||0;GFX.px=px0*z;
 c.save();c.translate(o.x,o.y);c.scale(z*o.face,z);const q=p[16];if(q)c.scale(1-q*.5,1+q);if(p[2]){c.translate(0,-32);c.rotate(p[2]);c.translate(0,32)}
 const body=ov=>{const k=kin(p,W),hx=p[0],hy=p[1];
  const inT=()=>{c.translate(hx,hy);c.rotate(p[3]);c.translate(0,23.6)};
  c.save();inT();const wl=cl(o.wind||0,-1.2,1.2);
  if(L.cape&&GFX.F[P+'cape']){c.save();c.translate(-2,-52);c.rotate(Math.max(-.35,wl*.75+.06*Math.sin(T*(3+5*Math.abs(wl))))-p[3]*.6);c.transform(1,0,Math.sin(T*(3+6*Math.abs(wl))+1)*.05*(1+1.5*Math.abs(wl)),1,0,0);c.translate(2,52);GFX.spr(c,P+'cape');c.restore()}
  if(L.tail){c.save();c.translate(-5,-27);c.rotate(.12*Math.sin(T*3.2)+wl*.5+.1);GFX.spr(c,P+'tail');c.restore()}
  /* far arm */
  const hf=k.hF,m1=Math.max(1,Math.hypot(hf[0]-4.5,hf[1]+48.5)/25.4),ej=joint(4.5,-48.5,hf[0],hf[1],12.6*m1,13*m1,1),ex=ej.x,ey=ej.y;
  if(W.bow){const b=L.bow,a=p[15],ca=Math.cos(a),sa=Math.sin(a),dr=o.dr||0,sx=1+.5*dr,tx=(-7.5+BRN[b])*sx,tz=BLN[b]*(1-.12*dr),pull=7+16*dr;c.save();c.translate(hf[0],hf[1]);c.rotate(a);c.save();c.scale(sx,1-.12*dr);GFX.spr(c,'bow'+b);c.restore();c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(tx,-tz);c.lineTo(-pull,0);c.lineTo(tx,tz);c.strokeStyle='rgba(30,16,40,.6)';c.lineWidth=1.6;c.stroke();c.strokeStyle='#fffaf0';c.lineWidth=.8;c.stroke();if(dr>.05)GFX.arrow(c,34-pull,0,0,o.fcol||'#7dff9a');c.restore()}
  if(W.dual&&W.s){c.save();c.translate(hf[0],hf[1]);c.rotate(W.fist?Math.atan2(hf[1]-ey,hf[0]-ex):p[13]);if(W.fist)c.translate(-14.4,0);if(o.wz){c.scale(o.wz,o.wz)}if(!W.fist)GFX.spr(c,W.s);c.restore()}
  limb(c,P+'uarm',P+'farm',4.5,-48.5,ex,ey,hf[0],hf[1],12.6,13);
  if(W.fist){c.save();c.translate(ex,ey);c.rotate(Math.atan2(hf[1]-ey,hf[0]-ex));if(o.wz>1){c.translate(14,0);c.scale(o.wz,o.wz);c.translate(-14,0)}GFX.spr(c,W.s);c.restore()}
  if(o.shield)GFX.at(c,o.shield,hf[0]+2,hf[1]+4,0,1);
  c.restore();
  leg(c,P,hx*.6+1.8+Math.sin(p[3])*0,hy,p[5],p[6],p[7]);leg(c,P,hx*.6-1.8,hy,p[8],p[9],p[10]);
  c.save();inT();GFX.spr(c,P+'torso');
  c.save();c.translate(0,-55);c.rotate(p[4]-p[3]*.45);c.translate(0,55);const hk=o.face2&&GFX.F[P+'head'+o.face2]?P+'head'+o.face2:P+'head';c.save();c.translate(0,-55);c.scale(HZ,HZ);c.translate(0,55);GFX.spr(c,hk);if(o.hat){const h=HATY[L.b||L.id]||[0,-70];c.translate(h[0],h[1]);if(h[2])c.scale(h[2],h[2]);GFX.spr(c,'hat_'+o.hat)}c.restore();c.restore();
  /* near arm and weapon */
  const h=k.hN,m2=Math.max(1,Math.hypot(h[0]+5,h[1]+49.5)/25.7),nj=joint(-5,-49.5,h[0],h[1],13*m2,13*m2,1),nx=nj.x,ny=nj.y;
  if(W.s&&!W.fist&&!o.empty){c.save();c.translate(h[0],h[1]);c.rotate(p[15]);const m=o.wz||1;if(m!==1)c.scale(m,m);if(o.flip)c.scale(1,-1);if(o.wglow&&!ov)GFX.light(c,W.len*.6,0,26,o.wglow,.6);GFX.spr(c,W.s);c.restore()}
  limb(c,P+'uarm',P+'farm',-5,-49.5,nx,ny,h[0],h[1],13,13);
  if(W.fist){c.save();c.translate(nx,ny);c.rotate(Math.atan2(h[1]-ny,h[0]-nx));if(o.wz>1){c.translate(14,0);c.scale(o.wz,o.wz);c.translate(-14,0)}GFX.spr(c,W.s);c.restore()}
  c.restore()};
 body(0);if(o.flash>0){const A=c.globalAlpha,g=c.globalCompositeOperation;c.globalCompositeOperation='lighter';c.globalAlpha=A*Math.min(1,o.flash);body(1);if(o.flash>.8)body(1);c.globalCompositeOperation=g;c.globalAlpha=A}
 c.restore();GFX.px=px0;return true}
return{WP,kin,tip,draw,joint}})();
/* ===== POSES ===== */
const AN=(()=>{const A={};
const G={fist:mkp(HR,{hy:-22.2,ln:.1,fx:9,nx:-9,...hn(10,-44),...hf(19,-46)}),
 blade:mkp(HR,{hy:-22.6,ln:.05,fx:8.5,nx:-8.5,...hn(8,-35),...hf(15,-41),w:-.85}),
 heavy:mkp(HR,{hy:-22.4,ln:.02,fx:9,nx:-9.5,...hn(9,-38),...hf(4,-34),w:-2.62}),
 pole:mkp(HR,{hy:-22.2,ln:.08,fx:10,nx:-9.5,...hn(-1,-36),...hf(16,-38),w:-.22}),
 bow:mkp(HR,{hy:-22.8,ln:.02,fx:8.5,nx:-8.5,...hn(4,-36),...hf(19,-38),w:.35})};
A.G=G;
/* moving about */
A.run=(g,ph,k,st)=>{const p=g.slice(),c1=Math.cos(ph),s1=Math.sin(ph),S=14*k;p[0]=2*k;p[1]=-22.4+Math.abs(s1)*1.8*k-1.2*k;p[3]=.3*k+g[3]*(1-k);p[4]=-.12*k;p[5]=c1*S+1;p[6]=-2.7-Math.max(0,s1)*11*k;p[8]=-c1*S+1;p[9]=-2.7-Math.max(0,-s1)*11*k;
 if(st==='fist'){p[11]=1.35-c1*1.15*k;p[12]=17;p[13]=1.35+c1*1.15*k;p[14]=17}else if(st==='heavy'){p[11]=1.5-c1*.12;p[12]=18;p[15]=-2.75+s1*.08}else if(st==='pole'){p[11]=1.5-c1*.15;p[15]=.1+s1*.06}else if(st==='blade'){p[11]=2.1-c1*.35*k;p[12]=20;p[15]=2.5-c1*.12;p[13]=1.35+c1*1.1*k;p[14]=17}else{p[11]=1.35-c1*1.1*k;p[12]=17;p[13]=.9+c1*.3;p[15]=.6}return p};
A.up=g=>mkp(g,{hy:-24,ln:.1,hd:-.15,fx:7,fy:-11,nx:-8,ny:-3,fa:-.35,fr:20});
A.fall=g=>mkp(g,{hy:-23,ln:-.04,hd:.12,fx:9,fy:-6,nx:-8,ny:-7.5,fa:-.9,fr:21});
A.land=g=>mkp(g,{hy:-16,ln:.3,fx:11,nx:-11,sq:-.08});
A.crouch=g=>mkp(g,{hy:-15,ln:.36,hd:-.22,fx:11,nx:-11});
A.tuck=g=>mkp(g,{hy:-19,ln:.75,hd:.35,fx:8,fy:-14,nx:1,ny:-13,na:.95,nr:15,fa:1.2,fr:13});
A.hurt=g=>mkp(g,{hy:-21,ln:-.5,hd:-.42,hx:-4,fx:12,fy:-4,nx:-6,na:.1,nr:19,fa:-.35,fr:20,w:.6});
A.fly=g=>mkp(g,{hy:-23,ln:-.35,hd:-.3,fx:14,fy:-15,nx:7,ny:-9,na:-.5,nr:21,fa:-.9,fr:21,w:-1.2});
A.hang=g=>mkp(g,{hy:-22,ln:-.1,hd:-.2,fx:4,fy:-1,nx:-3,ny:1,na:-1.25,nr:25,fa:-.75,fr:24,w:-2.8});
A.block=g=>mkp(g,{hy:-20,ln:.12,fx:11,nx:-10,na:.1,nr:15,fa:-.1,fr:19,w:-1.45});
A.win=(g,st,t)=>{const b=Math.abs(Math.sin(t*4.2));return mkp(g,{hy:-23.6+b*.6,ln:-.1,hd:-.2,na:-2.05-.1*b,nr:24,w:st==='bow'?.2:-1.75+.1*Math.sin(t*4),fa:st==='bow'?-1.3:1.9,fr:st==='bow'?24:16,fx:6,nx:-7})};
A.lift=g=>mkp(g,{hy:-24.6,ln:-.18,hd:-.35,na:-2.05,nr:24,fa:-1.05,fr:24,w:-1.62,fx:6,nx:-6});
/* attacks: a = drawn back, b = the hit, c = where it ends. s = whole turns of the body during the hit */
const F=G.fist,B=G.blade,H=G.heavy,P=G.pole,W=G.bow,M=(g,o)=>mkp(g,o);
A.fist={j1:{a:M(F,{ln:-.06,fa:.75,fr:9,hx:-1}),b:M(F,{hx:4,ln:.24,fa:0,fr:31,na:.75,nr:13,fx:13})},
 j2:{a:M(F,{ln:.16,na:2.7,nr:14,hx:0,fa:.3,fr:18}),b:M(F,{hx:6,ln:.4,na:-.12,nr:33,fa:1.7,fr:12,fx:14,nx:-12,nt:.5})},
 j3:{a:M(F,{hy:-16,ln:.5,na:1.9,nr:20,fa:.4,fr:16,fx:12}),b:M(F,{hx:6,hy:-25,ln:-.1,hd:-.3,na:-1.05,nr:31,fa:2,fr:14,fx:11,nx:-10,ny:-5}),far:0},
 sm:{a:M(F,{hx:-6,hy:-17.5,ln:-.42,hd:.3,na:2.95,nr:24,fa:-.15,fr:20,fx:11,nx:-14}),b:M(F,{hx:13,hy:-18.5,ln:.62,hd:-.2,na:-.35,nr:37,fa:2.5,fr:18,fx:22,nx:-13,nt:.6})},
 da:{a:M(F,{hy:-19,ln:.3,fx:6,fy:-8}),b:M(F,{hx:-2,hy:-20,rot:-.62,ln:-.05,fx:30,fy:-16,nx:4,ny:-14,na:2.2,nr:20,fa:1.7,fr:16}),foot:1},
 up:{a:M(F,{hy:-14.5,ln:.35,na:1.7,nr:18,fa:.8,fr:15,fx:10}),b:M(F,{hx:2,hy:-26.5,ln:-.12,hd:-.5,na:-1.45,nr:35,fa:1.7,fr:15,fx:6,fy:-7,nx:-7,ny:-3})},
 dn:{a:M(F,{hy:-14,ln:.4,fx:2,na:2,nr:18}),b:M(F,{hx:-5,hy:-12.5,ln:-.4,hd:.2,fx:28,fy:-4,nx:-9,na:2.4,nr:22,fa:-.4,fr:18}),foot:1},
 an:{a:M(F,{hy:-22,ln:.3,fx:4,fy:-12,nx:-2,ny:-10}),b:M(F,{hy:-22,ln:-.3,fx:29,fy:-22,nx:-18,ny:-11,na:2.3,nr:20,fa:-.7,fr:20}),foot:1,s:1},
 au:{a:M(F,{hy:-20,ln:.4,fx:6,fy:-9}),b:M(F,{hy:-24,ln:-.3,fx:20,fy:-44,nx:-6,ny:-5,na:1.8,nr:19,fa:.2,fr:20}),foot:1,s:-1},
 ad:{a:M(F,{hy:-25,ln:.1,fx:7,fy:-16,nx:2,ny:-17,na:-1.4,nr:20,fa:-1.2,fr:20}),b:M(F,{hy:-23,ln:.05,fx:3,fy:6,nx:-3,ny:5,na:-2.1,nr:24,fa:-.8,fr:24,hd:.3}),foot:1}};
const slash=g=>({j1:{a:M(g,{ln:-.1,na:-2.1,nr:21,w:-2.5,hx:-1,fa:.3,fr:16}),b:M(g,{hx:4,ln:.26,na:.45,nr:24,w:.55,fx:13,fa:1.9,fr:15})},
 j2:{a:M(g,{ln:.24,na:1.5,nr:20,w:2.1,hx:1,fa:.4,fr:16}),b:M(g,{hx:6,ln:.02,na:-.85,nr:24.5,w:-1.05,fx:14,nx:-11,fa:2,fr:14})},
 j3:{a:M(g,{hx:-3,hy:-20,ln:-.28,na:2.9,nr:22,w:3.1,fa:-.1,fr:20}),b:M(g,{hx:10,hy:-19,ln:.42,na:-.12,nr:25.6,w:-.06,fx:19,nx:-13,fa:2.6,fr:18})},
 sm:{a:M(g,{hx:-6,hy:-18,ln:-.42,hd:.25,na:-2.5,nr:24,w:-3.1,fa:-.1,fr:20,fx:11,nx:-13}),b:M(g,{hx:12,hy:-17.5,ln:.58,hd:-.2,na:.62,nr:25.6,w:.75,fx:21,nx:-13,fa:2.5,fr:18})},
 da:{a:M(g,{hy:-19,ln:.2,na:2.6,nr:20,w:2.9}),b:M(g,{hx:10,hy:-17,ln:.55,na:-.2,nr:25.6,w:-.15,fx:21,nx:-14,fa:2.6,fr:18})},
 up:{a:M(g,{hy:-15,ln:.3,na:1.3,nr:22,w:1.1,fa:.7,fr:15}),b:M(g,{hx:1,hy:-26,ln:-.2,hd:-.45,na:-1.75,nr:25,w:-2.05,fx:6,fy:-6,nx:-7,ny:-3,fa:1.6,fr:15})},
 dn:{a:M(g,{hy:-14,ln:.35,na:2.3,nr:20,w:2.7}),b:M(g,{hx:4,hy:-13,ln:.45,na:.75,nr:24,w:.28,fx:16,nx:-12,fa:2.4,fr:18})},
 an:{a:M(g,{hy:-22,ln:.1,na:-2.2,nr:21,w:-2.4,fx:6,fy:-12,nx:-6,ny:-10}),b:M(g,{hy:-22,ln:.2,na:.6,nr:24,w:.8,fx:9,fy:-12,nx:-9,ny:-9,fa:2.3,fr:18}),s:1},
 au:{a:M(g,{hy:-20,ln:.2,na:1.2,nr:20,w:.9,fx:6,fy:-9}),b:M(g,{hy:-24,ln:-.25,hd:-.3,na:-1.9,nr:25,w:-2.3,fx:8,fy:-10,nx:-8,ny:-6}),},
 ad:{a:M(g,{hy:-25,ln:0,na:-1.7,nr:24,w:-1.6,fx:7,fy:-15,nx:0,ny:-14}),b:M(g,{hy:-23,ln:.3,hd:.3,na:1.25,nr:24,w:1.5,fx:5,fy:-15,nx:-7,ny:-12,fa:-.9,fr:22})}});
A.blade=slash(B);A.heavy=slash(H);
/* two hands need a wider, slower arc */
Object.assign(A.heavy,{j1:{a:M(H,{hx:-2,ln:-.22,na:-2.3,nr:20,w:-2.7}),b:M(H,{hx:5,ln:.34,na:.55,nr:23,w:.4,fx:14})},
 j2:{a:M(H,{ln:.2,na:1.7,nr:19,w:2.4}),b:M(H,{hx:6,ln:-.05,na:-.7,nr:23,w:-.95,fx:14,nx:-11})},
 sm:{a:M(H,{hx:-7,hy:-18,ln:-.5,hd:.3,na:-2.2,nr:23,w:-2.9,fx:11,nx:-14}),b:M(H,{hx:11,hy:-16.5,ln:.62,hd:-.25,na:.7,nr:24,w:.62,fx:21,nx:-13})},
 an:{a:M(H,{hy:-22,ln:.1,na:-1.9,nr:21,w:-2.1,fx:7,fy:-12,nx:-6,ny:-10}),b:M(H,{hy:-22,ln:.25,na:.4,nr:23,w:.5,fx:9,fy:-12,nx:-9,ny:-9}),s:1}});
A.pole={j1:{a:M(P,{hx:-3,ln:-.08,na:2.6,nr:16,w:-.05}),b:M(P,{hx:7,ln:.24,na:.25,nr:22,w:-.03,fx:15,nx:-11})},
 j2:{a:M(P,{hx:-1,ln:0,na:2.5,nr:17,w:-.25}),b:M(P,{hx:9,ln:.3,na:.05,nr:24,w:-.22,fx:17,nx:-12})},
 j3:{a:M(P,{hx:-3,hy:-19,ln:-.2,na:-2.4,nr:20,w:-2.5}),b:M(P,{hx:8,hy:-19,ln:.4,na:.6,nr:23,w:.5,fx:17,nx:-13})},
 sm:{a:M(P,{hx:-8,hy:-17,ln:-.3,hd:.2,na:2.75,nr:22,w:-.08,fx:11,nx:-15}),b:M(P,{hx:15,hy:-16.5,ln:.55,hd:-.25,na:-.4,nr:25.6,w:-.55,fx:24,nx:-13})},
 da:{a:M(P,{hy:-18,ln:.2,na:2.6,nr:18,w:0}),b:M(P,{hx:13,hy:-17,ln:.5,na:-.3,nr:25,w:-.42,fx:22,nx:-14})},
 up:{a:M(P,{hy:-15,ln:.25,na:1.7,nr:18,w:-1.2}),b:M(P,{hy:-26.5,ln:-.1,hd:-.45,na:-1.3,nr:23,w:-1.5,fx:6,fy:-6,nx:-7,ny:-3})},
 dn:{a:M(P,{hy:-14,ln:.3,na:2.5,nr:18,w:.5}),b:M(P,{hx:6,hy:-13,ln:.4,na:.6,nr:22,w:-.12,fx:17,nx:-12})},
 an:{a:M(P,{hy:-22,na:.9,nr:15,w:-1.4,fx:6,fy:-12,nx:-6,ny:-10}),b:M(P,{hy:-22,na:.9,nr:16,w:4.9,fx:9,fy:-12,nx:-8,ny:-9})},
 au:{a:M(P,{hy:-20,ln:.1,na:1.4,nr:18,w:-1.3,fx:6,fy:-9}),b:M(P,{hy:-24,ln:-.1,hd:-.4,na:-1.35,nr:24,w:-1.57,fx:5,fy:-8,nx:-6,ny:-5})},
 ad:{a:M(P,{hy:-25,ln:0,na:-1.2,nr:20,w:1.4,fx:7,fy:-16,nx:0,ny:-15}),b:M(P,{hy:-23,ln:.15,hd:.35,na:.95,nr:19,w:1.57,fx:6,fy:-15,nx:-5,ny:-13})}};
/* the archer kicks and swings the bow */
A.bow={};for(const k in A.fist){const m=A.fist[k],q={};for(const s in m){if(Array.isArray(m[s])){q[s]=m[s].slice();if(m.foot){q[s][13]=W[13]+(s==='b'?-.5:0);q[s][14]=W[14];q[s][15]=s==='b'?-.2:.4}}else q[s]=m[s]}A.bow[k]=q}
A.bow.j1={a:M(W,{hy:-21,ln:-.05,fx:6,fy:-15,nx:-6}),b:M(W,{hx:2,hy:-22.5,ln:-.22,fx:32,fy:-27,nx:-5,na:2.1,nr:19}),foot:1};
A.bow.j2={a:M(W,{hy:-20,ln:.1,fx:8,nx:-2,ny:-12}),b:M(W,{hx:2,hy:-22,ln:-.4,fx:30,fy:-42,nx:-5,na:2.1,nr:20,fa:.9}),foot:1};
A.bow.j3={a:M(W,{ln:-.2,fa:-1.6,fr:20,w:-1.6}),b:M(W,{hx:8,hy:-20,ln:.4,fa:.25,fr:25,w:.6,fx:17,nx:-12,na:2.6,nr:18}),far:1};
A.bow.sm={a:M(W,{hx:-5,hy:-18,ln:-.2,fx:6,fy:-12,nx:-10}),b:M(W,{hx:6,hy:-21,ln:-.62,fx:35,fy:-30,nx:-4,na:2.4,nr:22,fa:1.3,fr:20}),foot:1};
A.bow.up={a:M(W,{hy:-15,ln:.3,fx:8,nx:-8}),b:M(W,{hy:-24,ln:-.55,hd:.1,fx:19,fy:-52,nx:-5,na:2.3,nr:20,fa:1.6,fr:16}),foot:1};
A.shot=(g,a)=>mkp(g,{hy:-22,ln:-.05-a*.12,fx:11,nx:-10,na:a*.6+.02,nr:12,fa:a,fr:24.5,w:a});
return A})();
const lerpP=(o,a,b,t)=>{for(let i=0;i<17;i++)o[i]=a[i]+(b[i]-a[i])*t;return o};
