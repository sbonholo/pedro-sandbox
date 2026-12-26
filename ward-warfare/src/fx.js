// Effects: sparks, smoke, dust, fire and blood (Parts), and the marks they leave behind: bullet holes, scorch marks, blood (Marks).
import * as THREE from 'three';
const R=Math.random,rr=(a,b)=>a+R()*(b-a);

/* ---------- particles: one cloud of little squares that always face you, all drawn in one go ---------- */
const N=720;
export class Parts{
 // lite: how bright it is where you stand (smoke, dust and blood do not glow, so they get darker in the dark)
 constructor(scene,fog,lite){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  this.a=new Float32Array(N*4);this.c=new Float32Array(N*4);this.k=new Float32Array(N*2);
  g.setAttribute('a',this.ia=new THREE.InstancedBufferAttribute(this.a,4));   // place and size
  g.setAttribute('c',this.ic=new THREE.InstancedBufferAttribute(this.c,4));   // colour (already multiplied by how solid it is) and how solid it is
  g.setAttribute('k',this.ik=new THREE.InstancedBufferAttribute(this.k,2));   // hard or soft edge, turn
  for(const t of[this.ia,this.ic,this.ik])t.setUsage(THREE.DynamicDrawUsage);g.instanceCount=0;this.g=g;
  // glowing particles add light (alpha 0), smoke and blood cover what is behind them (alpha > 0). One blend mode does both.
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,uniforms:{fog:{value:fog},lite},
   vertexShader:`attribute vec4 a;attribute vec4 c;attribute vec2 k;uniform float fog,lite;varying vec4 vC;varying vec2 vU;varying float vH;void main(){vH=k.x;float s=sin(k.y),o=cos(k.y);vec2 p=position.xy;vU=p;p=vec2(p.x*o-p.y*s,p.x*s+p.y*o)*a.w;vec4 mv=viewMatrix*vec4(a.xyz,1.);mv.xy+=p;float f=exp(-fog*fog*mv.z*mv.z)*(c.a>0.?.2+.3*lite:1.);vC=vec4(c.rgb*f,c.a);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying vec4 vC;varying vec2 vU;varying float vH;void main(){float r=vH>.5?max(abs(vU.x),abs(vU.y)*1.7):length(vU);float f=1.-smoothstep(min(vH,.9),1.,r);if(f<.004)discard;gl_FragColor=vC*f;}`}));
  this.m.frustumCulled=false;this.m.renderOrder=6;scene.add(this.m);this.p=[]}
 // one particle. col = [r,g,b]. al = 0 glows, al > 0 is smoke, dust or blood. grav pulls it down (negative: it rises). drag slows it. hard = sharp edge (above .5 it is a chip, not a ball). floor = it lands on the floor.
 add(x,y,z,vx,vy,vz,life,s0,s1,col,al=0,grav=0,drag=0,hard=0,floor=0){if(this.p.length>=N)this.p.shift();this.p.push({x,y,z,vx,vy,vz,t:0,life,s0,s1,r:col[0],g:col[1],b:col[2],al,grav,drag,hard,floor,rot:R()*6.28})}
 // a burst of n particles round a direction. o = {p, d (direction), sp [speed from, to], cone (0 = straight, 1 = every way), up, life [from, to], s [start size, end size], col, al, grav, drag, hard, floor}
 burst(n,o){const d=o.d||[0,1,0],c=o.cone??1;for(let i=0;i<n;i++){let x=rr(-1,1),y=rr(-1,1),z=rr(-1,1);const l=Math.hypot(x,y,z)||1;x=d[0]*(1-c)+x/l*c;y=d[1]*(1-c)+y/l*c;z=d[2]*(1-c)+z/l*c;const sp=rr(o.sp[0],o.sp[1]),j=o.j||0;
  this.add(o.p[0]+rr(-j,j),o.p[1]+rr(-j,j),o.p[2]+rr(-j,j),x*sp,y*sp+(o.up||0),z*sp,rr(o.life[0],o.life[1]),o.s[0]*rr(.7,1.3),o.s[1]*rr(.7,1.3),o.col,o.al||0,o.grav||0,o.drag||0,o.hard||0,o.floor||0)}}
 tick(dt){const p=this.p,a=this.a,c=this.c,k=this.k;let n=0;for(let i=0;i<p.length;i++){const q=p[i];q.t+=dt;if(q.t>=q.life)continue;const dr=Math.max(0,1-q.drag*dt);q.vx*=dr;q.vy=q.vy*dr-q.grav*dt;q.vz*=dr;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
   if(q.floor&&q.y<.03){q.y=.03;q.vy=-q.vy*.25;q.vx*=.4;q.vz*=.4}
   const u=q.t/q.life,f=q.al?Math.min(1,u*10)*(1-u)*q.al:(1-u)*(1-u*u),m=f;a[n*4]=q.x;a[n*4+1]=q.y;a[n*4+2]=q.z;a[n*4+3]=q.s0+(q.s1-q.s0)*u;c[n*4]=q.r*m;c[n*4+1]=q.g*m;c[n*4+2]=q.b*m;c[n*4+3]=q.al?f:0;k[n*2]=q.hard;k[n*2+1]=q.rot;p[n++]=q}
  p.length=n;this.g.instanceCount=n;this.ia.needsUpdate=this.ic.needsUpdate=this.ik.needsUpdate=true}
 clear(){this.p.length=0;this.g.instanceCount=0}}

/* ---------- marks ---------- */
// One picture with 8 squares: 0-3 blood splats, 4 bullet hole, 5 scorch mark, 6 blood pool, 7 chipped hole in wood.
const CELL=128;
function drawMarks(){const c=document.createElement('canvas');c.width=CELL*4;c.height=CELL*2;const g=c.getContext('2d');
 const cell=(i,f)=>{g.save();g.translate((i%4)*CELL+CELL/2,(i>>2)*CELL+CELL/2);g.beginPath();g.rect(-CELL/2,-CELL/2,CELL,CELL);g.clip();f();g.restore()},dot=(x,y,r)=>{g.beginPath();g.arc(x,y,Math.max(.4,r),0,7);g.fill()};
 for(let i=0;i<4;i++)cell(i,()=>{g.fillStyle='#5e0709';for(let k=0;k<16;k++){const a=R()*6.28,d=R()*R()*20;dot(Math.cos(a)*d,Math.sin(a)*d,rr(7,17))}          // the middle
  for(let k=0;k<9+i*3;k++){const a=R()*6.28,l=rr(22,56);for(let s=0;s<1;s+=.05){const d=16+(l-16)*s;dot(Math.cos(a)*d,Math.sin(a)*d,(1-s)*rr(2.5,4.5)*(.4+R()*.6))}dot(Math.cos(a)*l,Math.sin(a)*l,rr(1.5,4))}   // streaks flying out
  for(let k=0;k<26;k++){const a=R()*6.28,d=rr(20,60);dot(Math.cos(a)*d,Math.sin(a)*d,rr(.6,2.2))}g.fillStyle='#3d0305';for(let k=0;k<6;k++){const a=R()*6.28,d=R()*12;dot(Math.cos(a)*d,Math.sin(a)*d,rr(4,9))}});
 cell(4,()=>{let r=g.createRadialGradient(0,0,0,0,0,56);r.addColorStop(0,'rgba(8,8,8,1)');r.addColorStop(.2,'rgba(10,10,10,.95)');r.addColorStop(.34,'rgba(40,38,34,.6)');r.addColorStop(1,'rgba(40,38,34,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128);g.fillStyle='rgba(200,196,186,.55)';for(let k=0;k<26;k++){const a=R()*6.28,d=rr(15,27);dot(Math.cos(a)*d,Math.sin(a)*d,rr(1,3.4))}g.fillStyle='#050505';dot(0,0,11)});
 cell(5,()=>{const r=g.createRadialGradient(0,0,0,0,0,62);r.addColorStop(0,'rgba(3,3,3,1)');r.addColorStop(.45,'rgba(6,5,5,.94)');r.addColorStop(.8,'rgba(12,10,9,.4)');r.addColorStop(1,'rgba(12,10,9,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128);g.strokeStyle='rgba(4,4,4,.5)';for(let k=0;k<34;k++){const a=R()*6.28,l=rr(30,60);g.lineWidth=rr(1,4);g.beginPath();g.moveTo(Math.cos(a)*12,Math.sin(a)*12);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.stroke()}});
 cell(6,()=>{g.fillStyle='#4f0508';for(let k=0;k<22;k++){const a=R()*6.28,d=R()*26;dot(Math.cos(a)*d,Math.sin(a)*d,rr(14,26))}g.fillStyle='#3a0305';for(let k=0;k<9;k++){const a=R()*6.28,d=R()*16;dot(Math.cos(a)*d,Math.sin(a)*d,rr(8,16))}});
 cell(7,()=>{g.fillStyle='rgba(206,176,128,.9)';for(let k=0;k<16;k++){const a=R()*6.28,l=rr(14,34);g.save();g.rotate(a);g.fillRect(6,-rr(1,2.6),l,rr(2,5));g.restore()}g.fillStyle='#070605';dot(0,0,10)});
 return c}
const MAX=84,Zp=new THREE.Vector3(0,0,1),nv=new THREE.Vector3();
export class Marks{
 constructor(scene,lit,aniso){this.scene=scene;const c=this.canvas=drawMarks(),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;
  const mk=r=>lit(new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:r,metalness:0,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{grime:0,ao:0});this.wet=mk(.42);this.dry=mk(.95);
  this.geo=[];for(let i=0;i<8;i++){const g=new THREE.PlaneGeometry(1,1),u=g.attributes.uv,x=(i%4)/4,y=1-((i>>2)+1)/2;for(let k=0;k<4;k++)u.setXY(k,x+.004+u.getX(k)*.242,y+.008+u.getY(k)*.484);this.geo.push(g)}this.list=[]}
 // i = which picture, p = where, n = which way the wall or floor faces, size in metres. grow = seconds to spread out (a pool).
 add(i,p,n,size,life=40,grow=0){const m=new THREE.Mesh(this.geo[i],i<4||i==6?this.wet:this.dry);m.position.set(p[0]+n[0]*.012,p[1]+n[1]*.012,p[2]+n[2]*.012);m.quaternion.setFromUnitVectors(Zp,nv.set(n[0],n[1],n[2]));m.rotateZ(R()*6.28);m.scale.setScalar(size*(grow?.2:1));m.renderOrder=3;this.scene.add(m);
  this.list.push({m,t:0,life,size,grow});if(this.list.length>MAX)this.scene.remove(this.list.shift().m)}
 tick(dt){const l=this.list;for(let i=l.length-1;i>=0;i--){const q=l[i];q.t+=dt;if(q.grow&&q.t<q.grow){const u=q.t/q.grow;q.m.scale.setScalar(q.size*(.2+.8*(1-(1-u)*(1-u))))}if(q.t>q.life){const u=(q.t-q.life)/.6;if(u>=1){this.scene.remove(q.m);l.splice(i,1)}else q.m.scale.setScalar(q.size*(1-u))}}}
 clear(){for(const q of this.list)this.scene.remove(q.m);this.list.length=0}
 // one of the blood splats as a picture for the screen
 url(i){const c=document.createElement('canvas');c.width=c.height=CELL;c.getContext('2d').drawImage(this.canvas,-(i%4)*CELL,-(i>>2)*CELL);return c.toDataURL()}}

// the flash at the end of a gun: a bright middle with flames shooting out
export function flashTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);const r=g.createRadialGradient(0,0,0,0,0,26);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,238,196,.65)');r.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128);g.globalCompositeOperation='lighter';
 for(let i=0;i<7;i++){const a=i/7*6.283+R()*.5,l=rr(30,62),w=rr(4,10);g.save();g.rotate(a);const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,'rgba(255,244,212,.95)');q.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,-w);g.lineTo(l,0);g.lineTo(0,w);g.fill();g.restore()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
