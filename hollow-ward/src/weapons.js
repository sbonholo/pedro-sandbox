// The three weapons, modelled like old, used, beaten-up things: a notched sword with rust blooms and a worn leather grip,
// a chipped kitchen knife with a cracked wooden handle, and a length of rusty water pipe hammered flat into a point.
// Every weapon lies along +x with the hand at x = 0. Sizes in metres.
import * as THREE from 'three';
import {lit,U} from './level.js';
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let sd=11;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;

/* ---------- how worn metal, leather and wood look ---------- */
// k: 1 blade steel, 2 rusty iron, 3 cloth or leather wrap, 4 wood, 5 old fittings (guard, pommel, rivets). 0 = plain colour.
const WEAR=`
vec4 wearC(vec3 o,vec3 base,float k){vec2 q=o.xy+o.z*vec2(.37,.61);
 float big=texture2D(uNoise,q*5.+.13).r,mid=texture2D(uNoise,q*7.+.71).g,fine=texture2D(uNoise,q*6.3+.29).b,sc=texture2D(uNoise,vec2(o.x*.07+o.z*.9,o.y*3.1+o.z*2.7)).b;
 vec3 c=base;float r=.5;
 if(k<.5){}
 else if(k<1.5){c*=(.55+.85*sc)*(.85+.3*fine);float st=smoothstep(.5,.62,big);c=mix(c,c*vec3(.3,.27,.25),st*.75); // long scratches, dark stains
  float ru=smoothstep(.54,.64,mid*.6+big*.4)*smoothstep(.3,.56,fine+.08);c=mix(c,vec3(.24,.095,.04)*(.5+1.1*fine),ru*.92);                     // rust blooms
  float bl=smoothstep(.58,.68,big*.5+mid*.5)*smoothstep(.2,.55,o.x);c=mix(c,vec3(.13,.03,.025),bl*.7);r=mix(.2,.86,max(max(st*.7,ru),bl*.6))+(1.-sc)*.1;} // something dried dark near the tip
 else if(k<2.5){float ru=smoothstep(.4,.56,mid*.5+big*.5);c=mix(base*(.5+.6*fine),vec3(.2,.085,.04)*(.45+1.1*fine),ru);c=mix(c,vec3(.36,.16,.06),smoothstep(.6,.7,big)*ru*.45);
  float bare=smoothstep(.56,.68,sc)*(1.-.6*ru);c=mix(c,vec3(.42,.43,.44),bare*.55);r=mix(.45,.95,ru)-bare*.25;}                                  // rust, with bare metal where it scraped
 else if(k<3.5){c=base*(.5+.9*fine);c=mix(c,c*.35,smoothstep(.45,.6,big));c=mix(c,base*1.5+.04,smoothstep(.62,.72,mid)*.6);r=.9;}             // dirty, dark with sweat, frayed pale
 else if(k<4.5){float g=texture2D(uNoise,vec2(o.x*.5,o.y*9.+o.z*7.)).g;c=base*(.45+1.1*g);c*=1.-.6*smoothstep(.6,.66,sc);c=mix(c,c*.45,smoothstep(.5,.64,big));r=.72;} // wood grain, cracks, grime
 else{c=base*(.6+.7*fine);c=mix(c,vec3(.08,.14,.1),smoothstep(.52,.64,big)*.7);r=.4+.4*big;}                                                    // tarnish
 return vec4(c,clamp(r,.08,1.));}`;
const cache={};
// material for a weapon lying in the world or in a friend's hand
export function wearStd(c,k=0){const key='s'+k+c.join();if(cache[key])return cache[key];const m=lit(new THREE.MeshStandardMaterial({color:new THREE.Color(...c),roughness:.5,metalness:k==1?.6:k==2||k==5?.35:0,side:THREE.DoubleSide}),{grime:0,ao:0}),base=m.onBeforeCompile;
 m.onBeforeCompile=s=>{base(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <normal_pars_fragment>','#include <normal_pars_fragment>\nvarying vec3 vO;'+WEAR).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n{vec4 w=wearC(vO,diffuseColor.rgb,${k}.);diffuseColor.rgb=w.rgb;roughnessFactor=w.a;}`)};
 m.customProgramCacheKey=()=>'wear'+k;return cache[key]=m}
// material for the weapon in your own hand. light = {value}: how bright it is where you stand.
export function wearView(c,k,light){const key='v'+k+c.join();if(cache[key])return cache[key];return cache[key]=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(...c)},l:light,uNoise:U.uNoise},
 vertexShader:'varying vec3 n,p,vO;void main(){vO=position;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);p=v.xyz;gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform vec3 c;uniform float l;uniform sampler2D uNoise;varying vec3 n,p,vO;${WEAR}
 void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 v=normalize(-p);vec4 w=wearC(vO,c,${k}.);float d=max(dot(m,normalize(vec3(-.35,.8,.45))),0.),e=max(dot(m,v),0.),gl=1.-w.a;vec3 h=normalize(v+normalize(vec3(-.3,.9,.2)));
  gl_FragColor=vec4(w.rgb*(.26+d*1.65)*l+vec3(.95)*pow(max(dot(m,h),0.),mix(10.,150.,gl))*l*gl*.9+vec3(.25,.3,.36)*pow(1.-e,3.)*l*.25*(.25+gl),1.);}`})}

/* ---------- shapes ---------- */
// two skins (facing +z and -z) stretched over a grid. f(u,v,side) gives the point.
function skin(nx,ny,f){const pos=[],idx=[];for(const s of[1,-1]){const o=pos.length/3;for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)pos.push(...f(i/nx,j/ny,s));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=o+i*(ny+1)+j,b=a+ny+1;s>0?idx.push(a,b,a+1,b,b+1,a+1):idx.push(a,a+1,b,b,a+1,b+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
// notches knocked out of an edge: [where along the blade, how deep, how wide]
const nicks=(n,a,b,deep,wide)=>Array.from({length:n},()=>[lerp(a,b,rn()),deep*(.35+rn()*.65),wide*(.6+rn()*.8)]),bite=(list,x)=>{let d=0;for(const[p,dp,w]of list)d=Math.max(d,dp*Math.max(0,1-Math.abs(x-p)/w));return d};
// a tube along x (from x0 to x1) whose radius and squash can change along the way. r(u,angle) -> [radius in y, radius in z, shift in y]
function tube(x0,x1,nx,na,r){const g=new THREE.CylinderGeometry(1,1,1,na,nx,true).rotateZ(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,a=Math.atan2(p.getZ(i),p.getY(i)),q=r(u,a);p.setXYZ(i,lerp(x0,x1,u),Math.cos(a)*q[0]+(q[2]||0),Math.sin(a)*q[1])}g.computeVertexNormals();return g}
// strips wound round a handle
const wrap=(x0,x1,ry,rz,turns,ridge)=>tube(x0,x1,56,22,(u,a)=>{const k=1+ridge*Math.pow(.5+.5*Math.sin(a+u*turns*6.283),3)+ridge*.5*Math.sin(u*31+a*3);return[ry*k*(1+.08*Math.sin(u*3.14)),rz*k*(1+.08*Math.sin(u*3.14))]});
const dent=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1-k*(.5+.5*Math.sin(x*310+y*170)*Math.sin(z*260+x*90));p.setXYZ(i,x*s,y*s,z*s)}g.computeVertexNormals();return g};

export function weaponModel(t,mk){sd=t=='sword'?11:t=='knife'?23:37;const g=new THREE.Group(),add=(geo,c,k,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mk(c,k));m.position.set(x,y,z);g.add(m);return m};
 const STEEL=[.5,.51,.52],IRON=[.2,.19,.18];
 if(t=='sword'){ // an old arming sword: notched edges, a shallow groove down the middle, bent guard, leather grip coming loose
  const L=.78,top=nicks(7,.1,.72,.0045,.012),bot=nicks(6,.08,.7,.005,.011),hw=u=>u<.8?lerp(.0235,.0165,u/.8):.0165*Math.pow(1-(u-.8)/.2,.8)*(1-.25*ss(.93,1,u));
  add(skin(190,8,(u,v,s)=>{const x=u*L,h=hw(u),yt=h-bite(top,x)*ss(0,.05,1-u),yb=-h+bite(bot,x)*ss(0,.05,1-u),y=lerp(yb,yt,v)+.0035*ss(.9,1,u),q=v*2-1,T=lerp(.0026,.0011,u),full=u<.64?.0011*Math.exp(-((y/.0052)**2))*ss(0,.04,u)*ss(.64,.56,u):0;
   return[x,y,s*Math.max(.00012,T*(1-Math.pow(Math.abs(q),1.5))-full)*(Math.abs(q)==1?0:1)+.004*Math.sin(u*Math.PI)*u]}),STEEL,1);
  const guard=new THREE.LatheGeometry([...Array(25)].map((_,i)=>{const y=lerp(-.1,.1,i/24),a=Math.abs(y);return new THREE.Vector2(i==0||i==24?.0005:.0075+.006*Math.exp(-((y/.022)**2))+.0045*ss(.07,.096,a),y)}),12),gp=guard.attributes.position;
  for(let i=0;i<gp.count;i++){const y=gp.getY(i);gp.setX(i,gp.getX(i)*.85+y*y*1.5+(y>0?y*.09:0));gp.setZ(i,gp.getZ(i)*1.25)}guard.computeVertexNormals();add(guard,IRON,2,-.006);
  add(wrap(-.168,-.014,.0145,.0118,9,.11),[.15,.085,.05],3);const tail=add(new THREE.BoxGeometry(.05,.0012,.008),[.15,.085,.05],3,-.15,-.02,.006);tail.rotation.z=1.1;          // the grip, and a strap that has come undone
  add(dent(new THREE.SphereGeometry(.026,16,12).scale(.72,1,.82),.05),IRON,2,-.185);add(new THREE.CylinderGeometry(.006,.008,.01,8).rotateZ(Math.PI/2),IRON,2,-.207)}
 if(t=='knife'){ // a big kitchen knife: chipped edge, cracked wooden handle held together with tape
  const L=.2,ch=nicks(4,.03,.16,.003,.006),sp=u=>(u<.55?.017:.017-.015*Math.pow((u-.55)/.45,2)),ed=u=>-.017*(1-Math.pow(Math.max(0,u-.45)/.55,2.3))*.98;
  add(skin(70,10,(u,v,s)=>{const x=u*L,t2=ss(.93,1,u),ys=lerp(sp(u),.0012,t2),ye=lerp(ed(u)+bite(ch,x),.0006,t2),T=lerp(.0017,.0006,u),f=Math.min(Math.pow(v,.8),(1-v)/.09);return[x,lerp(ye,ys,v),s*T*Math.max(0,f)+.0025*ss(.8,1,u)]}),STEEL,1);
  add(new THREE.BoxGeometry(.012,.036,.02),STEEL,1,-.004,-.001);
  const hs=new THREE.Shape();hs.moveTo(-.008,-.014);hs.bezierCurveTo(-.04,-.02,-.08,-.012,-.118,-.02);hs.bezierCurveTo(-.128,-.012,-.128,.006,-.12,.013);hs.lineTo(-.008,.014);hs.closePath();
  add(new THREE.ExtrudeGeometry(hs,{depth:.012,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:3,curveSegments:14}).translate(0,0,-.006),[.19,.1,.055],4);
  add(new THREE.BoxGeometry(.112,.0035,.0045),STEEL,1,-.064,.0155);for(const x of[-.03,-.064,-.1])add(new THREE.CylinderGeometry(.0034,.0034,.0215,10).rotateX(Math.PI/2),[.38,.3,.15],5,x,-.002);
  add(wrap(-.1,-.066,.0208,.0128,3,.025),[.06,.06,.065],3,0,-.002)}
 if(t=='stick'){ // a rusty water pipe: thread on one end, a joint, the other end hammered flat and sharp. A dirty bandage for a grip.
  const dents=[...Array(7)].map(()=>[.3+rn()*.5,rn()*6.28,.12+rn()*.2]);
  add(tube(-.175,-.128,44,14,u=>{const r=.0145*(1+.09*Math.sin(u*56.5));return[r,r]}),IRON,2);                                                                                   // the thread it hung on the wall by
  add(tube(-.13,.955,116,16,(u,a)=>{let r=.0145;for(const[du,da,dk]of dents)r*=1-dk*Math.exp(-(((u-du)/.018)**2))*Math.max(0,Math.cos(a-da))**3;
    if(u>.26&&u<.3)r=.0195/Math.cos((((a%1.0472)+1.0472)%1.0472)-.5236)*.92;const t2=cl((u-.84)/.16,0,1),e=t2*t2*(3-2*t2);return[r*lerp(1,1.45,Math.sin(Math.min(1,t2*1.8)*1.5708))*(1-Math.pow(t2,1.7))+(t2>0?.0004:0),r*lerp(1,.14,e),.005*e]}),IRON,2);
  add(new THREE.CircleGeometry(.0105,12).rotateY(-Math.PI/2),[.01,.01,.01],0,-.1752);
  add(wrap(-.13,.09,.0178,.0178,8,.1),[.36,.33,.26],3);const tail=add(new THREE.BoxGeometry(.075,.001,.014),[.36,.33,.26],3,-.1,-.036,.004);tail.rotation.z=1.25}
 return g}
