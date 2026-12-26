// The things standing in the streets of OLD DISTRICT: abandoned cars and a van, crates, barrels, sandbags, market
// stalls, the fountain, trees, lamp posts, benches, cafe tables. Where each one stands is in shared/map.js.
import * as THREE from 'three';
const lin=(hex,k=1)=>{const c=new THREE.Color(hex);return[c.r*k,c.g*k,c.b*k]},mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
let rs=3;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];
const PAINT=['#7d2a22','#3d5a73','#d4c9a8','#56633c'].map(c=>lin(c,.8)),WOOD=['#8a6a45','#7a5c3c','#9a7a52','#6e5238'].map(c=>lin(c));

export function buildProps(B,MAP,T){B.chunk='p';
 // a little frame for each thing, so its parts can be placed by their own measurements
 const frame=(x,z,ry)=>{const M0=B.mat(x,0,z,ry).clone(),f={g:(mat,geo,lx,ly,lz,col,ry2=0,rx=0,rz=0,keep)=>B.geo(mat,geo,new THREE.Matrix4().multiplyMatrices(M0,B.mat(lx,ly,lz,ry2,rx,rz)),col,keep),
  box:(mat,lx,ly,lz,w,h,d,col,ry2=0,rx=0,rz=0)=>f.g(mat,new THREE.BoxGeometry(w,h,d),lx,ly+h/2,lz,col,ry2,rx,rz),cyl:(mat,lx,ly,lz,r1,r2,h,col,n=12,rx=0,rz=0)=>f.g(mat,new THREE.CylinderGeometry(r1,r2,h,n),lx,ly+h/2,lz,col,0,rx,rz),
  lathe:(mat,lx,ly,lz,pts,col,n=20)=>f.g(mat,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n),lx,ly,lz,col)};return f};
 const shade=(x,z,w,d,ry=0)=>B.geo('blob',new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),B.mat(x,.016,z,ry),[1,1,1],true);

 const crate=(f,lx,ly,lz,s,h,ry=0)=>{const c=pick(WOOD),e=mul(c,.72),t=.07;f.box('wood',lx,ly,lz,s-.05,h-.02,s-.05,c,ry);const o=s/2-.012;
  for(const[ax,az]of[[1,0],[-1,0],[0,1],[0,-1]]){const cs=Math.cos(ry),sn=Math.sin(ry),px=(ax*o)*cs+(az*o)*sn,pz=-(ax*o)*sn+(az*o)*cs,yy=ry+(ax?Math.PI/2:0);
   f.box('wood',lx+px,ly,lz+pz,s,t,.03,e,yy);f.box('wood',lx+px,ly+h-t,lz+pz,s,t,.03,e,yy);f.box('wood',lx+px,ly+h/2-.035,lz+pz,Math.hypot(s,h)-.16,t,.026,e,yy,0,Math.atan2(h,s))}
  for(const[ax,az]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const cs=Math.cos(ry),sn=Math.sin(ry);f.box('wood',lx+(ax*o)*cs+(az*o)*sn,ly,lz-(ax*o)*sn+(az*o)*cs,t,h,t,e,ry)}};
 const barrel=(f,lx,lz,c,tip)=>{const p=[[0,0],[.29,0],[.3,.02],[.3,.3],[.316,.32],[.3,.34],[.3,.6],[.316,.62],[.3,.64],[.3,.9],[.29,.92],[.27,.92],[.27,.88],[0,.88]];if(tip)f.g('paint',new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),18),lx,.3,lz,c,rnd()*3,0,Math.PI/2);else f.lathe('paint',lx,0,lz,p,c,18)};
 const wheel=(f,lx,ly,lz,r,w)=>{f.g('rubber',new THREE.CylinderGeometry(r,r,w,18),lx,ly,lz,[.03,.03,.032],0,Math.PI/2);f.g('metal',new THREE.CylinderGeometry(r*.56,r*.56,w+.012,14),lx,ly,lz,[.42,.42,.44],0,Math.PI/2);f.g('rubber',new THREE.CylinderGeometry(r*.2,r*.2,w+.03,8),lx,ly,lz,[.1,.1,.1],0,Math.PI/2)};

 // car or van: a side outline with wheel arches cut out, pushed out to the width of the body, then glass, lights and wheels
 const car=(x,z,ry,col,van)=>{const f=frame(x,z,ry),Wd=van?1.9:1.6,ax=van?1.5:1.22,ar=van?.42:.36,by=van?.36:.3,s=new THREE.Shape();
  const top=van?[[-2.38,.5],[-2.4,2],[-2.3,2.16],[.9,2.18],[1.25,2.05],[1.75,1.22],[2.34,1.04],[2.4,.5]]:[[-1.92,.42],[-1.94,.7],[-1.86,.86],[-1.5,.92],[-1.05,1.36],[.25,1.38],[.85,.92],[1.75,.8],[1.93,.66],[1.94,.42]];
  top.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const e=top[top.length-1][0];s.lineTo(e-.04,by);s.lineTo(ax+ar,by);s.absarc(ax,by,ar,0,Math.PI,false);s.lineTo(-ax+ar,by);s.absarc(-ax,by,ar,0,Math.PI,false);s.lineTo(-e+.04,by);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:Wd-.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:3,curveSegments:10});g.translate(0,0,-(Wd-.12)/2);f.g('paint',g,0,0,0,col);
  const zs=Wd/2+.004,glass=(pts,side)=>{const P=pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),gg=new THREE.BufferGeometry().setFromPoints(side?[P[0],P[1],P[2],P[0],P[2],P[3]]:[P[0],P[2],P[1],P[0],P[3],P[2]]);gg.computeVertexNormals();gg.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(12),2));f.g('carGlass',gg,0,0,0,[1,1,1],0,0,0,true)};
  const slant=(a,b,k0,k1)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*.064,ny=dx/l*.064,p=k=>[a[0]+dx*k+nx,a[1]+dy*k+Math.abs(ny)],q0=p(k0),q1=p(k1),zz=Wd/2-.16;glass([[q0[0],q0[1],zz],[q0[0],q0[1],-zz],[q1[0],q1[1],-zz],[q1[0],q1[1],zz]],dx*dy<0?1:0)};
  if(van){for(const sd of[1,-1])glass([[.95,1.32,sd*zs],[1.62,1.32,sd*zs],[1.3,1.95,sd*zs],[.95,1.95,sd*zs]],sd>0);slant([1.25,2.05],[1.75,1.22],.1,.9);for(const sd of[1,-1])f.box('rubber',-.6,1.1,sd*(zs+.003),.04,.9,.006,[.05,.05,.05])}
  else{for(const sd of[1,-1])glass([[-1,.96,sd*zs],[.64,.96,sd*zs],[.22,1.31,sd*zs],[-1.02,1.31,sd*zs]],sd>0),f.box('paint',-.3,.96,sd*(zs+.003),.07,.36,.006,mul(col,.7));slant([.25,1.38],[.85,.92],.1,.92);slant([-1.5,.92],[-1.05,1.36],.12,.9)}
  const fx=e,hy=van?.86:.62;for(const sd of[1,-1]){f.box('metal',fx-.03,hy-.07,sd*(Wd/2-.3),.06,.14,.26,[.75,.75,.7]);f.box('paint',-fx+.03,hy-.05,sd*(Wd/2-.26),.06,.12,.22,[.35,.03,.03])}
  f.box('rubber',fx-.02,by+.02,0,.1,.14,Wd-.1,[.06,.06,.065]);f.box('rubber',-fx+.02,by+.02,0,.1,.14,Wd-.1,[.06,.06,.065]);
  for(const wx of[ax,-ax])for(const sd of[1,-1])wheel(f,wx,by+.02,sd*(Wd/2-.1),ar-.045,.2);shade(x,z,(van?4.8:3.9)*1.25,Wd*1.7,ry)};

 const sandbags=(x,z,ry,l)=>{const f=frame(x,z,ry),g=new THREE.SphereGeometry(1,10,6),n=Math.round(l/.52);for(let L=0;L<5;L++){const rows=L<3?2:1;for(let r=0;r<rows;r++)for(let i=0;i<n-(L&1);i++){const c=mul(lin(pick(['#a8956c','#9a8a66','#b3a27c','#8f8262'])),rr(.85,1.05));
    f.g('cloth',g,-l/2+.27+i*.52+(L&1)*.26+rr(-.03,.03),.1+L*.185,rows>1?(r?.17:-.17)+rr(-.02,.02):rr(-.05,.05),c,rr(-.12,.12),rr(-.06,.06),rr(-.06,.06));}}
  shade(x,z,l*1.3,1.6,ry)};
 // sandbags are spheres squashed into bag shapes: do the squash by scaling their matrix
 const squash=B.geo.bind(B);B.geo=(mat,g,m,col,keep)=>{if(g.type=='SphereGeometry'&&mat=='cloth')m=m.clone().scale(new THREE.Vector3(.3,.115,.2));squash(mat,g,m,col,keep)};

 for(const p of MAP.props){rs=(p.x*131+p.z*977)|0;rnd();const{k,x,z,q}=p,ry=q*Math.PI/2+(k=='car'||k=='van'?p.jit*.4:k=='sandbags'||k=='barrier'||k=='balustrade'||k=='stall'?0:p.jit),f=frame(x,z,ry);
  if(k=='car'||k=='van')car(x,z,ry,PAINT[p.c%4],k=='van');
  else if(k=='crateL'){crate(f,0,0,0,1.2,1.2);shade(x,z,2.2,2.2)}else if(k=='crateS'){crate(f,0,0,0,.8,.8);shade(x,z,1.5,1.5)}
  else if(k=='crateT'){crate(f,0,0,0,1.2,1.2);crate(f,0,1.2,0,1.1,1.1,.2);shade(x,z,2.3,2.3)}else if(k=='crateW'){crate(f,-.62,0,0,1.2,1.2);crate(f,.62,0,0,1.2,1.2);crate(f,-.5,1.2,0,.8,.8,.3);shade(x,z,3.6,2.2,ry)}
  else if(k=='barrels'){const cs=[lin('#3f5a6e',.7),lin('#6d3a2a',.8),lin('#56603c',.8)];barrel(f,-.36,-.22,cs[0]);barrel(f,.36,-.22,cs[1]);barrel(f,0,.38,cs[2]);shade(x,z,2.4,2.4)}
  else if(k=='sandbags')sandbags(x,z,ry,p.l||3);
  else if(k=='barrier'){const s=new THREE.Shape();[[-.31,0],[.31,0],[.31,.2],[.13,.5],[.1,.95],[-.1,.95],[-.13,.5],[-.31,.2]].forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1]));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:2.1,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:2});g.translate(0,0,-1.05);f.g('stone',g,0,0,0,[.62,.61,.58],Math.PI/2);shade(x,z,2.9,1.5,ry)}
  else if(k=='cart'){const c=pick(WOOD),d=mul(c,.7);f.box('wood',0,.62,0,2,.08,1,c);for(const s of[1,-1]){f.box('wood',0,.7,s*.5,2,.3,.05,d);f.g('wood',new THREE.TorusGeometry(.44,.04,6,18),-.1,.46,s*.6,d);f.cyl('wood',-.1,.4,s*.6,.07,.07,.12,d,8,Math.PI/2);for(let i=0;i<4;i++)f.box('wood',-.1,.44,s*.6,.84,.04,.03,d,0,0,i*Math.PI/4);f.box('wood',1.45,.6,s*.38,1,.05,.05,d,0,0,-.12)}
   f.box('wood',.9,0,0,.07,.62,.07,d);f.g('cloth',new THREE.SphereGeometry(1,10,6),-.4,.84,.1,lin('#9a8b6a'),.4);f.g('cloth',new THREE.SphereGeometry(1,10,6),.2,.82,-.12,lin('#8d8062'),-.5);crate(f,.5,.7,.2,.5,.42,.3);shade(x,z,3,1.9,ry)}
  else if(k=='stall'){const c=pick(WOOD),A=[lin('#a8342c'),lin('#e3d6b6'),lin('#2f5d4a')][p.c%3],A2=lin('#e3d6b6',.9);f.box('wood',0,.88,0,2.4,.07,1.2,c);f.box('wood',0,.2,.56,2.36,.68,.04,mul(c,.8));for(const sx of[-1.15,1.15])for(const sz of[-.56,.56])f.box('wood',sx,0,sz,.07,2.35,.07,mul(c,.7));
   for(let i=0;i<8;i++){const u0=-1.4+i*.35,M0=B.mat(x,0,z,ry).clone(),P=(lx,ly,lz)=>{const v=new THREE.Vector3(lx,ly,lz).applyMatrix4(M0);return[v.x,v.y,v.z]},col=i&1?A2:A;B.q('cloth',P(u0,2.2,.95),P(u0+.35,2.2,.95),P(u0+.35,2.5,-.75),P(u0,2.5,-.75),col);B.q('cloth',P(u0,1.98,.95),P(u0+.35,1.98,.95),P(u0+.35,2.2,.95),P(u0,2.2,.95),col)}
   crate(f,-.7,.95,0,.55,.3,.1);crate(f,.1,.95,.1,.55,.3,-.15);f.box('wood',.85,.95,-.1,.5,.12,.4,mul(c,.9));shade(x,z,3.6,2.6,ry)}
  else if(k=='kiosk'){const g=lin('#2f4b3c');f.g('paint',new THREE.CylinderGeometry(1.12,1.12,2.3,8),0,1.15,0,g,Math.PI/8);f.g('paint',new THREE.CylinderGeometry(1.2,1.2,.16,8),0,.08,0,mul(g,.7),Math.PI/8);f.g('paint',new THREE.ConeGeometry(1.5,.62,8),0,2.6,0,mul(g,.75),Math.PI/8);f.g('paint',new THREE.SphereGeometry(.12,10,8),0,2.96,0,lin('#b89b4e'));
   for(const[sz,i]of[[1,3],[-1,2]]){const M0=B.mat(x,0,z,ry).clone(),P=(lx,ly,lz)=>{const v=new THREE.Vector3(lx,ly,lz).applyMatrix4(M0);return[v.x,v.y,v.z]},u=i*.25;B.q('sign',P(-.4*sz,.9,1.045*sz),P(.4*sz,.9,1.045*sz),P(.4*sz,1.7,1.045*sz),P(-.4*sz,1.7,1.045*sz),[1,1,1],[[u,.25],[u+.25,.25],[u+.25,.5],[u,.5]])}shade(x,z,3.4,3.4)}
  else if(k=='bench'){const c=lin('#5b4a36'),ir=[.08,.08,.09];for(const sx of[-.75,.75]){f.box('iron',sx,0,0,.05,.44,.5,ir);f.box('iron',sx,.44,.2,.05,.42,.05,ir,0,-.2)}for(const sz of[-.16,0,.16])f.box('wood',0,.44,sz,1.8,.035,.13,c);for(const sy of[.6,.76])f.box('wood',0,sy,.24+(sy-.6)*.2,1.8,.11,.03,c,0,-.2);shade(x,z,2.5,1.2,ry)}
  else if(k=='table'){const c=lin('#3d5a4a',.9);f.lathe('paint',0,0,0,[[.24,0],[.24,.03],[.04,.06],[.03,.7],[.42,.71],[.42,.74],[0,.74]],c,18);for(const a of[.6+rnd(),3.6+rnd()]){const cx=Math.cos(a)*.78,cz=Math.sin(a)*.78;f.cyl('paint',cx,.43,cz,.2,.2,.03,c,14);for(let i=0;i<4;i++)f.cyl('iron',cx+Math.cos(i*1.57+.78)*.16,0,cz+Math.sin(i*1.57+.78)*.16,.012,.012,.44,[.1,.1,.1],6);
    f.g('iron',new THREE.TorusGeometry(.19,.012,6,14,Math.PI),cx+Math.cos(a)*.17,.52,cz+Math.sin(a)*.17,[.1,.1,.1],-a+Math.PI/2);f.cyl('iron',cx+Math.cos(a)*.17,.44,cz+Math.sin(a)*.17,.012,.012,.1,[.1,.1,.1],6)}shade(x,z,2,2)}
  else if(k=='lamp'){const c=[.07,.085,.075];f.lathe('iron',0,0,0,[[.17,0],[.17,.1],[.12,.16],[.1,.52],[.075,.62],[.055,3.62],[.08,3.68],[.05,3.76],[.05,3.82]],c,14);f.g('carGlass',new THREE.CylinderGeometry(.2,.13,.36,6),0,4.02,0,[1,1,1]);f.g('iron',new THREE.ConeGeometry(.27,.2,6),0,4.3,0,c);f.g('iron',new THREE.SphereGeometry(.05,8,6),0,4.44,0,c);f.box('iron',0,3.4,0,.7,.03,.03,c);shade(x,z,1,1)}
  else if(k=='tree'){const bark=lin('#4a3b2e');f.lathe('stone',0,0,0,[[.72,0],[1.05,0],[1.05,.3],[.94,.3],[.94,.2],[.72,.2]],lin('#cfc4ae'),20);f.cyl('plaster',0,.01,0,.94,.94,.18,[.16,.12,.09],16);f.cyl('wood',0,0,0,.19,.29,2.7,bark,10);
   for(let i=0;i<6;i++){const a=i*1.05+rnd(),t=.5+rnd()*.5;f.g('wood',new THREE.CylinderGeometry(.04,.13,2.6,6).translate(0,1.3,0),0,2.4+rnd()*.3,0,bark,a,t)}
   const M0=B.mat(x,0,z,0).clone();for(let i=0;i<44;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*2.6,y=3.5+rnd()*2.6,s=.8+rnd()*.7,ya=rnd()*3.14,cx=Math.cos(a)*r,cz=Math.sin(a)*r,ux=Math.cos(ya)*s,uz=Math.sin(ya)*s,tl=(rnd()-.5)*.8,c=mul([1,1,1],.7+rnd()*.5);
    B.q('leaf',[x+cx-ux,y-s,z+cz-uz],[x+cx+ux,y-s,z+cz+uz],[x+cx+ux+tl,y+s,z+cz+uz],[x+cx-ux+tl,y+s,z+cz-uz],c,[[0,0],[1,0],[1,1],[0,1]])}
   for(let i=0;i<7;i++){const a=rnd()*6.283,r=1.2+rnd()*3,s=.5+rnd()*.5,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;B.q('leaf',[cx-s,.02,cz+s],[cx+s,.02,cz+s],[cx+s,.02,cz-s],[cx-s,.02,cz-s],[.7,.6,.5],[[0,0],[1,0],[1,1],[0,1]])}}
  else if(k=='planter'){f.lathe('stone',0,0,0,[[0,0],[.34,0],[.42,.1],[.5,.55],[.52,.66],[.44,.66],[.42,.58],[0,.58]],lin('#b98a64'),16);for(let i=0;i<5;i++){const a=rnd()*3.14,s=.3+rnd()*.2;B.q('leaf',[x-Math.cos(a)*s,.55,z-Math.sin(a)*s],[x+Math.cos(a)*s,.55,z+Math.sin(a)*s],[x+Math.cos(a)*s,.55+s*2,z+Math.sin(a)*s],[x-Math.cos(a)*s,.55+s*2,z-Math.sin(a)*s],[.6,.5,.35],[[0,0],[1,0],[1,1],[0,1]])}shade(x,z,1.8,1.8)}
  else if(k=='well'){const st=lin('#cbbfa6'),w=lin('#5a4632');f.lathe('stone',0,0,0,[[.8,0],[1.05,0],[1.05,.8],[1,.9],[.78,.9],[.78,.35],[0,.35]],st,22);f.cyl('water',0,.3,0,.78,.78,.08,[1,1,1],20);for(const s of[1,-1])f.box('wood',s*.95,.8,0,.12,1.6,.12,w);f.box('wood',0,2.3,0,2.2,.12,.14,w);f.cyl('wood',0,1.95,0,.07,.07,1.8,w,8,0,Math.PI/2);f.box('roof',0,2.42,0,2.5,.08,1.1,[1,1,1],0,.5);f.box('roof',0,2.42,0,2.5,.08,1.1,[1,1,1],0,-.5);shade(x,z,3,3)}
  else if(k=='fountain'){const st=lin('#d2c7b0');f.lathe('stone',0,0,0,[[2.5,0],[3.3,0],[3.32,.46],[3.2,.62],[2.96,.62],[2.9,.5],[2.9,.18],[0,.18]],st,40);f.cyl('water',0,.4,0,2.9,2.9,.06,[1,1,1],40);
   f.lathe('stone',0,0,0,[[.8,.18],[.8,.46],[.6,.6],[.42,.86],[.36,1.5],[.46,1.74],[.36,1.9],[.5,2.05],[1.35,2.3],[1.5,2.42],[1.5,2.5],[1.38,2.5],[.4,2.38],[.26,2.5],[.2,3],[.3,3.16],[.3,3.24],[.16,3.36],[.22,3.7],[.12,3.9],[0,4.15]],st,32);f.cyl('water',0,2.44,0,1.36,1.36,.04,[1,1,1],24)}
  else if(k=='bollard'){f.lathe('stone',0,0,0,[[.14,0],[.14,.08],[.1,.12],[.09,.62],[.12,.66],[.12,.72],[.07,.8],[0,.82]],lin('#bfb49c'),12)}
  else if(k=='balustrade'){const st=lin('#d6cbb4'),l=p.l;f.box('stone',0,0,0,l,.14,.34,st);f.box('stone',0,.93,0,l,.12,.36,st);for(const s of[-1,1])f.box('stone',s*(l/2-.17),0,0,.34,1.05,.34,st);const n=Math.floor((l-.6)/.3);for(let i=0;i<n;i++)f.lathe('stone',-l/2+.45+i*(l-.9)/(n-1||1),.14,0,[[.07,0],[.07,.05],[.045,.1],[.085,.32],[.05,.6],[.07,.74],[.07,.79]],st,8);shade(x,z,l*1.1,1.2,ry)}
  else if(k=='pallets'){for(let L=0;L<3;L++){const c=mul(pick(WOOD),.9),y=L*.15,t=(rnd()-.5)*.12;for(let i=0;i<5;i++)f.box('wood',0,y+.1,-.44+i*.22,1.2,.03,.14,c,t);for(const sx of[-.5,0,.5])f.box('wood',sx*Math.cos(t),y,-sx*Math.sin(t),.1,.1,1,mul(c,.7),t)}shade(x,z,2,1.8)}
  else if(k=='rubble'){for(let i=0;i<18;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*1.1,s=.14+rnd()*.3*(1-r/1.4),c=rnd()<.3?lin('#9a5a3c',.8):mul(lin(pick(['#b5ab98','#c9b48c','#8f8778'])),.9);f.g(rnd()<.3?'plaster':'stone',new THREE.DodecahedronGeometry(s,0),Math.cos(a)*r,s*.5,Math.sin(a)*r,c,rnd()*6,rnd()*6,rnd()*6)}
   for(let i=0;i<3;i++)f.box('wood',rr(-.6,.6),.12+i*.08,rr(-.6,.6),1.2+rnd(),.05,.14,pick(WOOD),rnd()*6,rr(-.2,.2));shade(x,z,3.2,3.2)}}
 B.geo=squash}
