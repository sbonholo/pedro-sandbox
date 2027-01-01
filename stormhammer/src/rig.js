// How everyone moves. Poses are made from simple angles, blended smoothly.
import {THREE,damp,lerp,clamp,TAU} from './gfx.js';
const G=(p,x=0,y=0,z=0)=>{const o=new THREE.Group();o.position.set(x,y,z);p&&p.add(o);return o};const {sin,cos,abs,max,min,PI}=Math;
export function makeHero(g){
 const root=G(g.scene),hips=G(root,0,.52,0),torso=G(hips);torso.add(g.mk('h_torso',g.mHero));const head=G(torso,0,.49,0);head.add(g.mk('h_head',g.mHero));
 const arm=s=>{const u=G(torso,s*.275,.42,0),m=g.mk('h_armU',g.mHero);m.scale.x=s;u.add(m);const l=G(u,0,-.235,0);l.add(g.mk('h_armL',g.mHero));return{u,l}},leg=s=>{const u=G(hips,s*.115,-.03,0);u.add(g.mk('h_legU',g.mHero));const l=G(u,0,-.185,0);l.add(g.mk('h_legL',g.mHero));return{u,l}};
 const L=arm(1),R=arm(-1),l=leg(1),r=leg(-1),hand=G(R.l,0,-.235,0);hand.rotation.set(1.15,0,0);const cape=g.cape();
 const h={root,hips,torso,head,hand,cape,ph:0,run:0,A:{}};const A=h.A,K=['tx','ty','tz','hx','hy','lx','lz','le','rx','rz','re','lu','lk','ru','rk','y','hr'];K.forEach(k=>A[k]=0);
 h.pose=(dt,s)=>{// s: run 0..1, act, at (0..1), hold
  h.run=damp(h.run,s.run,12,dt);const q=h.run;h.ph+=dt*(s.run>0.05?11.5*lerp(.8,1,q):0);const a=h.ph,S=sin(a),br=sin(g.time*2.1);
  const T={tx:.06+q*.2,ty:S*.14*q,tz:0,hx:-.02-q*.12+br*.015,hy:-S*.1*q,lx:S*.95*q+.05,lz:.16+.03*br,le:-.25-.75*q,rx:-S*.8*q-(s.hold?.15:0),rz:-.16-.03*br,re:-.35-.6*q,lu:-S*1.0*q,lk:max(0,cos(a))*1.25*q+.03,ru:S*1.0*q,rk:max(0,-cos(a))*1.25*q+.03,y:abs(cos(a))*.07*q+br*.006,hr:1.15};let k=18;
  if(s.act==='throw'){k=60;const t=s.at;if(t<.35){Object.assign(T,{rx:-3.0,rz:-.5,re:-.9,ty:-.75,tx:-.12,lx:-1.1,le:-.2,lz:.5})}else{k=42;Object.assign(T,{rx:-1.05,rz:.35,re:-.05,ty:.75,tx:.42,lx:.9,lz:.5,hy:-.5})}}
  else if(s.act==='reach'){k=22;Object.assign(T,{rx:-1.5,re:-.08,rz:-.2,ty:.35,tx:q*.12-.04})}
  else if(s.act==='catch'){k=46;const t=1-s.at;Object.assign(T,{rx:-1.3+.9*t*.5,re:-1.2*t-.2,ty:-.55*t,tx:-.22*t})}
  else if(s.act==='dash'){k=40;Object.assign(T,{tx:.95,hx:-.6,lx:1.3,rx:1.2,le:-.2,re:-.3,lu:-.9,lk:.9,ru:.7,rk:.5,y:-.1})}
  else if(s.act==='storm'){k=26;if(s.at<.6)Object.assign(T,{rx:-3.05,re:-.05,rz:.05,tx:-.18,hx:-.35,lx:.5,lz:.8,lu:-.5,lk:1,ru:.25,rk:.8});else{k=70;Object.assign(T,{rx:-.55,re:0,tx:.95,hx:-.3,lx:.8,lz:.9,lu:-1.2,lk:1.3,ru:.5,rk:1,y:-.2})}}
  else if(s.act==='hurt'){k=40;Object.assign(T,{tx:-.4,hx:.3,lx:-.8,rx:-.8,lz:.8,rz:-.8})}
  else if(s.act==='dead'){k=8;Object.assign(T,{tx:1.1,hx:.6,lx:-.5,rx:-.4,le:-.4,lu:-1.5,lk:2.3,ru:-1.5,rk:2.3,y:-.27})}
  else if(s.act==='win'){k=14;Object.assign(T,{rx:-2.55+.05*br,rz:-.75,re:-.55,hr:2.55,tx:-.05,hx:-.06,ty:-.12,lz:.62,lx:.25,le:-1.5,lu:-.14,ru:.1})}
  for(const n of K)A[n]=damp(A[n],T[n],k,dt);
  torso.rotation.set(A.tx,A.ty,A.tz);head.rotation.set(A.hx,A.hy,0);L.u.rotation.set(A.lx,0,A.lz);L.l.rotation.x=A.le;R.u.rotation.set(A.rx,0,A.rz);R.l.rotation.x=A.re;l.u.rotation.x=A.lu;l.l.rotation.x=A.lk;r.u.rotation.x=A.ru;r.l.rotation.x=A.rk;hips.position.y=.52+A.y;hand.rotation.x=A.hr;
  root.updateMatrixWorld(true);cape.step(dt,torso.matrixWorld,root.position.y<.01?0:-9)};return h}
const P=(p,n,x,y,z)=>{const o=G(p,x,y,z);o.part=n;return o};
export function makeFoe(t){const root=G(null),f={root,parts:[]},b=f.body=P(root,t==='brute'||t==='boss'?'b_body':t==='skitter'?'s_body':t==='hexer'?'x_body':'g_body');
 if(t==='grunt'||t==='bulwark'){b.position.y=.3;f.aL=P(b,'g_arm',.6,.72,.05);f.aR=P(b,'g_arm',-.6,.72,.05);f.lL=P(root,'g_leg',.25,.36,0);f.lR=P(root,'g_leg',-.25,.36,0);if(t==='bulwark'){P(b,'w_helm',0,0,0);f.sh=P(root,'w_shield',0,.86,.78);f.sh.scale.setScalar(.82)}}
 if(t==='skitter'){b.position.y=.1;f.legs=[[1,.2],[1,-.18],[-1,.2],[-1,-.18]].map(([s,z])=>{const o=G(b,s*.2,.22,z);const q=P(o,'s_leg');o.rotation.y=(s>0?0:PI)+(-z*s*2);return q})}
 if(t==='hexer'){b.position.y=1.25;f.orb=G(root,0,1.35,0);f.sd=[0,1,2,3].map(i=>P(f.orb,'x_shard'))}
 if(t==='brute'||t==='boss'){b.position.y=1.08;f.hd=P(b,'b_head',0,1.18,.58);f.uL=P(b,'b_armU',1.12,1.02,0);f.uR=P(b,'b_armU',-1.12,1.02,0);f.fL=P(f.uL,'b_armL',0,-.58,0);f.fR=P(f.uR,'b_armL',0,-.58,0);f.lL=P(root,'b_leg',.42,.82,0);f.lR=P(root,'b_leg',-.42,.82,0)}
 root.traverse(o=>{if(o.part)f.parts.push(o)});return f}
// e: walk 0..1, ph phase, w wind-up 0..1, hit 0..1 strike, rise 0..1
export function poseFoe(t,f,e,T){const S=sin(e.ph),w=e.w,h=e.strike,b=f.body,q=e.walk;
 if(t==='grunt'||t==='bulwark'){b.rotation.set(.1*q-.35*w+.65*h,S*.12*q,cos(e.ph)*.09*q);b.position.y=.3+abs(S)*.07*q+sin(T*2+e.s)*.015;const u=-2.5*w,d=-.5*h;f.aL.rotation.set(-S*.7*q+u+d,0,.22+.2*w);f.aR.rotation.set(S*.7*q+u+d,0,-.22-.2*w);f.lL.rotation.x=S*.8*q;f.lR.rotation.x=-S*.8*q;if(f.sh){f.sh.position.set(0,.86+abs(S)*.05*q+w*.25,.8-w*.25+h*.45);f.sh.rotation.x=-.08-w*.5+h*.2;f.aL.rotation.x=f.aR.rotation.x=-1.1}}
 else if(t==='skitter'){b.position.y=.1+e.air-.1*w;b.rotation.x=-.35*w+(e.air>.05?-.3:0);f.legs.forEach((l,i)=>{const p=e.ph*1.8+(i===0||i===3?0:PI);l.rotation.set(0,sin(p)*.45*q,max(0,cos(p))*.4*q-.25*w+e.air*.5)})}
 else if(t==='hexer'){b.position.y=1.25+sin(T*1.8+e.s)*.13;b.rotation.set(.12-.3*w+.4*h,sin(T+e.s)*.12,sin(T*1.3+e.s)*.07);f.orb.rotation.y=T*1.5+e.s+w*5;f.sd.forEach((s,i)=>{const a=i*TAU/4,r=.95-.35*w;s.position.set(cos(a)*r,sin(T*2+i)*.15,sin(a)*r);s.rotation.set(0,0,.3+w)})}
 else{b.rotation.set(.1+.05*q-.3*w+.55*h,S*.1*q,cos(e.ph)*.06*q);b.position.y=1.08+abs(S)*.08*q+sin(T*1.5+e.s)*.03-.25*h;f.hd.rotation.set(-.1+.25*w-.2*h,sin(T*.7+e.s)*.15,0);const u=-2.7*w,d=-.9*h;f.uL.rotation.set(-S*.5*q+u+d,0,.2+.3*w);f.uR.rotation.set(S*.5*q+u+d,0,-.2-.3*w);f.fL.rotation.x=f.fR.rotation.x=-.35-.3*w+.2*h;f.lL.rotation.x=S*.5*q;f.lR.rotation.x=-S*.5*q}}
