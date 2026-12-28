import * as T from 'three';
const NU=56,NV=36;
const prof=u=>{ // tail 0 -> nose 1
  const a=Math.pow(Math.sin(Math.PI*Math.min(1,Math.pow(u,1.25)*.5/.62*1.0)),1); // unused shape helper
  const pts=[[0,.12],[.08,.2],[.2,.42],[.35,.82],[.5,1.15],[.65,1.32],[.78,1.3],[.88,1.08],[.95,.72],[.985,.4],[1,.02]];
  let i=0;while(u>pts[i+1][0])i++;const p0=pts[Math.max(0,i-1)][1],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)][1],t=(u-p1[0])/(p2[0]-p1[0]);
  return .5*(2*p1[1]+(p2[1]-p0)*t+(2*p0-5*p1[1]+4*p2[1]-p3)*t*t+(3*p1[1]-p0-3*p2[1]+p3)*t*t*t)};
const X=u=>-3.3+u*5.7;
export function paint(sk){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),W=1024,H=512; // v: 0 = back, .5 = belly, wraps
  x.fillStyle=sk.back;x.fillRect(0,0,W,H);
  if(sk.stars){const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#5a1fae');g.addColorStop(.5,'#2a1766');g.addColorStop(1,'#1f3fa8');x.fillStyle=g;x.fillRect(0,0,W,H)}
  const both=f=>{f(1);x.save();x.translate(0,H);x.scale(1,-1);f(-1);x.restore()};
  both(()=>{ // belly edge
    x.fillStyle=sk.belly;x.beginPath();x.moveTo(W*.1,H/2);x.bezierCurveTo(W*.2,H*.42,W*.28,H*.30,W*.40,H*.36);x.bezierCurveTo(W*.5,H*.42,W*.55,H*.40,W*.66,H*.36);x.bezierCurveTo(W*.8,H*.30,W*.9,H*.29,W,H*.27);x.lineTo(W,H/2);x.closePath();x.fill();
    if(sk.saddle){x.fillStyle=sk.saddle;x.globalAlpha=.85;x.beginPath();x.ellipse(W*.44,H*.02,W*.09,H*.09,0,0,7);x.fill();x.globalAlpha=1}
    if(sk.patch){x.fillStyle=sk.patch;x.beginPath();x.ellipse(W*.80,H*.165,W*.052,H*.05,.12,0,7);x.fill()}
    if(sk.spots){x.fillStyle=sk.spots;for(let i=0;i<16;i++){x.beginPath();x.ellipse(W*(.2+(i*.137)%.6),H*(.03+(i*.071)%.2),8+(i*7)%22,6+(i*5)%14,0,0,7);x.fill()}}
    if(sk.gills){x.strokeStyle='#3c5160';x.lineWidth=5;for(let i=0;i<4;i++){x.beginPath();x.moveTo(W*(.62+i*.018),H*.2);x.lineTo(W*(.61+i*.018),H*.29);x.stroke()}}
    if(sk.stars){x.fillStyle='#fff';for(let i=0;i<70;i++){x.beginPath();x.arc((i*197)%W,(i*83)%(H/2),1.5+(i%4),0,7);x.fill()}}
    x.fillStyle='rgba(255,110,130,.55)';x.beginPath();x.ellipse(W*.862,H*.292,W*.02,H*.026,0,0,7);x.fill();
    x.strokeStyle='#3a2440';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(W*.885,H*.285);x.bezierCurveTo(W*.915,H*.345,W*.95,H*.33,W*.99,H*.315);x.stroke()});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapT=T.RepeatWrapping;return t}
function fin(pts,th,mat){const s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){const p=pts[i];p.length===4?s.quadraticCurveTo(...p):s.lineTo(...p)}const g=new T.ExtrudeGeometry(s,{depth:th*.3,bevelEnabled:true,bevelSize:th*.55,bevelThickness:th*.5,bevelSegments:3,curveSegments:10});g.translate(0,0,-th*.15);return new T.Mesh(g,mat)}
export function makeOrca(){
  const root=new T.Group(),g=new T.BufferGeometry(),n=(NU+1)*(NV+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[],rad=[];
  for(let i=0;i<=NU;i++){const u=i/NU,uu=1-Math.pow(1-u,1.25);rad.push([uu,Math.max(.01,prof(uu)),(prof(Math.min(1,uu+.01))-prof(Math.max(0,uu-.01)))/(.02*5.7)]);for(let j=0;j<=NV;j++){const k=i*(NV+1)+j;uv[k*2]=uu;uv[k*2+1]=1-j/NV;if(i<NU&&j<NV)idx.push(k,k+1,k+NV+1,k+1,k+NV+2,k+NV+1)}}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);
  const rim=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rm=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=vec3(.55,.62,.85)*rm*.75;\n#include <opaque_fragment>')};return m};
  const bm=rim(new T.MeshPhongMaterial({specular:'#9fb4e0',shininess:55,side:T.DoubleSide})),fm=rim(new T.MeshPhongMaterial({specular:'#9fb4e0',shininess:50}));
  const body=new T.Mesh(g,bm);body.frustumCulled=false;root.add(body);
  const dors=fin([[-.75,0],[-.9,1.0,-1.05,1.75],[-.1,1.35,.75,0],[0,-.3,-.75,0]],.2,fm),pl=fin([[-.45,0],[-1.1,-1.2,-1.35,-2.15],[-.3,-2.1,.5,-.1],[0,.2,-.45,0]],.2,fm),pr=pl.clone();
  const fl=new T.Group();for(const s of[-1,1]){const f=fin([[.35,0],[-.1,.8,-1.0,1.75],[-1.25,1.0,-.75,0],[-.2,-.2,.35,0]],.18,fm);f.rotation.x=s*Math.PI/2;fl.add(f)}
  root.add(dors,pl,pr,fl);
  const eyes=[];const ew=new T.MeshPhongMaterial({color:'#140f26',shininess:120,specular:'#ffffff'}),hw=new T.MeshBasicMaterial({color:'#fff'});
  for(const s of[-1,1]){const e=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.27,18,14),ew);b.scale.set(.9,1.12,.55);const h=new T.Mesh(new T.SphereGeometry(.095,8,8),hw);h.position.set(.07,.12,.13*s);const h2=new T.Mesh(new T.SphereGeometry(.05,8,8),hw);h2.position.set(-.08,-.1,.13*s);e.add(b,h,h2);e.userData.s=s;root.add(e);eyes.push(e)}
  const horn=new T.Mesh(new T.ConeGeometry(.17,2.3,10),new T.MeshPhongMaterial({color:'#ffe9a8',shininess:80}));horn.rotation.z=-Math.PI/2+.25;root.add(horn);
  const fr=new T.Group(),frm=new T.MeshPhongMaterial();for(const s of[-1,1])for(let i=0;i<3;i++){const c=new T.Mesh(new T.CapsuleGeometry(.12,1.1,4,8),frm);c.position.set(-.55-i*.05,.75-i*.55,s*1.35);c.rotation.set(s*(.75+i*.45),0,.75);fr.add(c)}root.add(fr);
  const cache={},sp=[];
  const at=(u,c,s,f,th)=>{let k=0;const x=X(u);const y=bend(u,c,s,f);return[x,y]};
  let S=0,C=0,F=0; const bend=u=>{const q=1-u;return C*(q-.35)*(q-.35)*2.6*Math.sign(q-.35>0?1:.6)+Math.sin(F-q*2.6)*S*q*q*1.15};
  return {root,setSkin(i,sk){if(!cache[i])cache[i]=paint(sk);bm.map=cache[i];bm.needsUpdate=true;fm.color.set(sk.back);horn.visible=!!sk.horn;fr.visible=!!sk.frills;frm.color.set(sk.frills||'#fff');dors.scale.setScalar(sk.gills?1.25:1);bm.emissive.set(sk.stars?'#3a1f8a':'#000000')},
   update(t,o){ // o: swim amount, curve, phase, blink, dizzy
    S=o.swim;C=o.curve;F=o.phase;
    for(let i=0;i<=NU;i++){const[u,r,dr]=rad[i],x=X(u),y=bend(u),d=(bend(u+.004)-bend(u-.004))/(.008*5.7),l=1/Math.hypot(1,d),tx=l,ty=d*l;
      for(let j=0;j<=NV;j++){const k=(i*(NV+1)+j)*3,a=j/NV*Math.PI*2,c=Math.cos(a),s=Math.sin(a),ry=r*(c<0?.92:1.0),rz=r*1.04,ny=c*ry,nz=s*rz;
        pos[k]=x-ty*ny;pos[k+1]=y+tx*ny;pos[k+2]=nz; const m=c,mz=s;let nx=-ty*m-tx*dr,nyy=tx*m-ty*dr,L=1/Math.hypot(nx,nyy,mz);nor[k]=nx*L;nor[k+1]=nyy*L;nor[k+2]=mz*L}}
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
    const pl2=(m,u,off,z)=>{const d=(bend(u+.01)-bend(u-.01))/(.02*5.7);m.position.set(X(u)-d*off,bend(u)+off,z);return Math.atan(d)};
    dors.rotation.z=pl2(dors,.5,1.0,0);const fp=Math.sin(o.phase*.5)*.18+(o.flap||0);
    pl.rotation.set(-.75-fp,0,pl2(pl,.62,-.5,.95));pr.rotation.set(.75+fp,0,pl2(pr,.62,-.5,-.95));
    fl.rotation.z=pl2(fl,.03,0,0)+Math.cos(F-2.6)*S*.55;
    for(const e of eyes){const s=e.userData.s;pl2(e,.862,.16,s*1.12);e.scale.set(1,o.blink?.12:1,1);e.rotation.y=-s*.0}
    pl2(horn,1,.35,0);horn.position.x+=.75;pl2(fr,.8,.3,0);
   }};
}
