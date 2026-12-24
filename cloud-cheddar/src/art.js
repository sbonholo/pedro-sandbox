import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const R=.95, W=.62;
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};

function wood(cracks){
  const S=1024,[c,g]=cv(S),[b,h]=cv(S),n=8,pw=S/n;
  h.fillStyle='#999';h.fillRect(0,0,S,S);
  const cols=['#a9794f','#b58559','#9c6d46','#ad7e55','#a27248','#ba8b60','#a47650','#b08052'];
  for(let i=0;i<n;i++){
    const j0=(i*.37%1)*S*.5,cuts=[j0,j0+S*.5];
    for(let k=0;k<2;k++){
      const y0=cuts[k],len=S*.5,x=i*pw;
      for(const off of [0,-S]){
        const y=y0+off;
        g.save();g.beginPath();g.rect(x,y,pw,len);g.clip();
        g.fillStyle=cols[(i*3+k*5)%8];g.fillRect(x,y,pw,len);
        // the grain is seeded so the wrapped copy matches
        let s=i*17+k*91+3;const r=()=>(s=(s*16807)%2147483647)/2147483647;
        for(let q=0;q<46;q++){
          const gx=x+r()*pw,a=r()*7,f=.006+r()*.01,p=r()*6;
          g.strokeStyle=r()>.35?`rgba(74,40,20,${.07+r()*.17})`:`rgba(255,222,176,${.05+r()*.12})`;
          g.lineWidth=.8+r()*2.2;g.beginPath();
          for(let yy=0;yy<=len;yy+=16)g.lineTo(gx+Math.sin(yy*f+p)*a,y+yy);g.stroke();
        }
        if(r()>.35){const kx=x+pw*(.3+r()*.4),ky=y+len*(.25+r()*.5);
          for(let q=7;q>0;q--){g.strokeStyle=`rgba(70,36,18,${.34-q*.035})`;g.lineWidth=2.4;g.beginPath();g.ellipse(kx,ky,q*3.6,q*8,0,0,7);g.stroke()}
          g.fillStyle='rgba(60,30,14,.7)';g.beginPath();g.ellipse(kx,ky,4,8,0,0,7);g.fill()}
        const e=g.createLinearGradient(x,0,x+pw,0);e.addColorStop(0,'rgba(40,18,8,.5)');e.addColorStop(.06,'rgba(255,230,190,.16)');e.addColorStop(.12,'rgba(0,0,0,0)');e.addColorStop(.93,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(40,18,8,.55)');
        g.fillStyle=e;g.fillRect(x,y,pw,len);
        g.restore();
        g.fillStyle='#3a1f12';g.fillRect(x,y-2,pw,5);g.fillRect(x-1.5,y,3.5,len);
        h.fillStyle='#111';h.fillRect(x,y-3,pw,7);h.fillRect(x-3,y,6,len);
        for(const nx of [.2,.8])for(const ny of [22,len-22]){g.fillStyle='#2c1a12';g.beginPath();g.arc(x+pw*nx,y+ny,5,0,7);g.fill();g.fillStyle='rgba(255,235,210,.5)';g.beginPath();g.arc(x+pw*nx-1.5,y+ny-1.5,1.6,0,7);g.fill()}
      }
    }
  }
  if(cracks){for(let q=0;q<26;q++){let x=rnd(S),y=rnd(S),a=rnd(6.3);
    for(const [ctx,st] of [[g,'rgba(30,14,8,.9)'],[h,'#000']]){ctx.strokeStyle=st;ctx.lineWidth=rnd(3,8);ctx.lineJoin='bevel';ctx.beginPath();ctx.moveTo(x,y);let X=x,Y=y,A=a;for(let k=0;k<7;k++){A+=Math.sin(q*9+k*5)*1.1;X+=Math.cos(A)*34;Y+=Math.sin(A)*34;ctx.lineTo(X,Y)}ctx.stroke()}}}
  const bt=new T.CanvasTexture(b);bt.wrapS=bt.wrapT=T.RepeatWrapping;
  return{map:tex(c,1),bumpMap:bt};
}
function jelly(){const[c,g]=cv(256);g.fillStyle='#e23b3b';g.fillRect(0,0,256,256);g.fillStyle='#fff3e2';for(const[x,y]of[[64,64],[192,192]]){g.beginPath();g.arc(x,y,34,0,7);g.fill()}return tex(c,1)}

export const SKINS=[
 {id:'cheddar',name:'Cheddar',cost:0,face:'#f3b235',rim:'#e29a22',band:'#6d3219',ink:'#f0b858',hole:'#c97c14',holes:16},
 {id:'gouda',name:'Gouda',cost:25,face:'#ffd36b',rim:'#c9302b',band:'#a81f22',ink:'#ffe3a1',hole:'#dfa334',holes:7},
 {id:'swiss',name:'Swiss',cost:60,face:'#fbe9a8',rim:'#efd584',band:'#2f6fb0',ink:'#fff7d8',hole:'#c9a548',holes:30},
 {id:'blue',name:'Blue',cost:120,face:'#f1eedf',rim:'#d8d6c8',band:'#3b5a86',ink:'#eef3ff',hole:'#5a7fae',holes:34},
 {id:'gold',name:'Solid gold',cost:250,face:'#ffcf3d',rim:'#ffb81f',band:'#8a4b00',ink:'#fff2b0',hole:'#d88e00',holes:12,metal:1}];
function face(k){const[c,g]=cv(512);const r=g.createRadialGradient(200,180,30,256,256,262);r.addColorStop(0,'#fff6');r.addColorStop(1,'#0000');
  g.fillStyle=k.face;g.fillRect(0,0,512,512);g.fillStyle=r;g.fillRect(0,0,512,512);
  let s=k.name.length*77+5;const q=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<k.holes;i++){const a=q()*6.3,d=Math.sqrt(q())*205,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d,z=k.id==='blue'?6+q()*16:12+q()*28;
    g.fillStyle=k.hole;g.beginPath();g.ellipse(x,y,z,z*(.75+q()*.25),q()*3,0,7);g.fill();
    g.save();g.clip();g.fillStyle='rgba(60,20,0,.35)';g.beginPath();g.arc(x-z*.25,y-z*.3,z*.95,0,7);g.fill();g.restore();
    g.strokeStyle='rgba(255,250,215,.55)';g.lineWidth=2.5;g.beginPath();g.arc(x,y,z+1,.4,2.2);g.stroke()}
  g.strokeStyle=k.rim;g.lineWidth=22;g.beginPath();g.arc(256,256,247,0,7);g.stroke();return tex(c)}
function rim(k){const[c,g]=cv(2048,256);g.fillStyle=k.rim;g.fillRect(0,0,2048,256);
  for(let i=0;i<500;i++){g.fillStyle=Math.random()>.5?'rgba(255,240,190,.16)':'rgba(90,40,0,.12)';g.beginPath();g.ellipse(rnd(2048),rnd(256),rnd(2,14),rnd(2,6),0,0,7);g.fill()}
  g.fillStyle=k.band;g.fillRect(0,62,2048,132);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(0,62,2048,8);
  g.fillStyle=k.ink;g.font='900 92px Chango, Impact, sans-serif';g.textBaseline='middle';g.textAlign='center';
  for(let i=0;i<4;i++){g.fillText('PEDRO',256+i*512-40,132);g.beginPath();g.moveTo(450+i*512,164);g.lineTo(500+i*512,132);g.lineTo(500+i*512,164);g.fill()}
  return tex(c,1)}
export function wheel(){
  const g=new T.Group(),p=[],hw=W/2,b=.1;
  for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push(new T.Vector2(R-b+Math.sin(a)*b,-hw+b-Math.cos(a)*b))}
  for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push(new T.Vector2(R-b+Math.cos(a)*b,hw-b+Math.sin(a)*b))}
  const L=new T.LatheGeometry(p,56),uv=L.attributes.uv,po=L.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setY(i,(po.getY(i)+hw)/W);
  const rm=new T.MeshStandardMaterial({roughness:.5}),fm=new T.MeshStandardMaterial({roughness:.55});
  const m=new T.Mesh(L,rm);g.add(m);
  for(const s of[1,-1]){const f=new T.Mesh(new T.CircleGeometry(R-b+.005,56),fm);f.rotation.x=-s*Math.PI/2;f.position.y=s*(hw);g.add(f)}
  g.traverse(o=>o.castShadow=o.isMesh);g.rotation.z=Math.PI/2;
  const spin=new T.Group();spin.add(g);
  const cache={};
  spin.userData.skin=k=>{const t=cache[k.id]||=[rim(k),face(k)];rm.map=t[0];fm.map=t[1];for(const x of[rm,fm]){x.metalness=k.metal?.75:0;x.roughness=k.metal?.25:.52;x.needsUpdate=true}};
  return spin}

const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o});
export function mouse(){
  const fur=M('#f5f1ec'),pink=M('#ee9f98',{roughness:.6}),red=M('#cf2330'),white=M('#fff4ea'),dark=M('#17120f',{roughness:.12}),brass=M('#c98f35',{metalness:.7,roughness:.3}),glass=M('#4b9fd0',{roughness:.05,metalness:.3}),strap=M('#5b3524');
  const g=new T.Group(),tilt=new T.Group();g.add(tilt);
  const add=(p,geo,mat,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;p.add(m);return m};
  const S=new T.SphereGeometry(1,28,20);
  const prof=new T.SplineCurve([[.02,.1],[.27,.13],[.41,.36],[.37,.62],[.25,.86],[.12,.99],[.01,1]].map(a=>new T.Vector2(...a))).getPoints(22);
  const body=new T.Group();tilt.add(body);
  add(body,new T.LatheGeometry(prof,28),fur);
  const head=new T.Group();head.position.y=.98;body.add(head);
  add(head,S,fur,0,.28,0,.46,.42,.45);add(head,S,fur,0,.17,-.36,.22,.17,.25);add(head,S,pink,0,.23,-.61,.07,.055,.05);
  add(head,new T.BoxGeometry(.1,.1,.03),white,0,.03,-.54);
  const eyes=new T.Group();head.add(eyes);eyes.position.y=.33;
  for(const s of[1,-1]){add(eyes,S,dark,s*.18,0,-.385,.075,.1,.05);add(eyes,S,M('#fff',{emissive:'#fff',emissiveIntensity:.5}),s*.18-.025,.04,-.428,.024);
    add(head,S,M('#f7b9ae'),s*.3,.14,-.3,.07,.045,.03);
    for(let i=0;i<3;i++){const w=add(head,new T.CylinderGeometry(.006,.003,.36,4),white,s*.32,.17+i*.035-.03,-.44);w.rotation.z=Math.PI/2+s*(i-1)*.22;w.castShadow=false}}
  const ears=[1,-1].map(s=>{const e=new T.Group();e.position.set(s*.3,.55,.06);e.rotation.z=-s*.55;head.add(e);add(e,S,fur,0,.24,0,.32,.32,.09);add(e,S,pink,0,.24,-.045,.23,.23,.07);return e});
  const gog=new T.Group();gog.position.set(0,.36,0);gog.rotation.x=.38;head.add(gog);
  const st=add(gog,new T.TorusGeometry(.445,.035,8,40),strap);st.rotation.x=Math.PI/2;st.scale.set(1.02,1,1.6);
  for(const s of[1,-1]){const o=new T.Group();o.position.set(s*.155,.03,-.43);o.rotation.set(-.15,-s*.3,0);gog.add(o);const q=add(o,new T.CylinderGeometry(.135,.145,.09,24),brass);q.rotation.x=Math.PI/2;const l=add(o,S,glass,0,0,-.035,.115,.115,.04);l.castShadow=false}
  const sc=add(body,new T.TorusGeometry(.25,.1,12,28),red,0,.93,.01);sc.rotation.x=Math.PI/2+.08;sc.scale.set(1.08,1.08,1.15);
  const scarf=[0,1].map(k=>{let p=new T.Group();p.position.set(.08-k*.17,.9,.3);body.add(p);if(!k)add(p,S,red,-.08,0,0,.1);const segs=[];
    for(let i=0;i<5;i++){const s=new T.Group();if(i)s.position.y=-.125;add(s,new T.BoxGeometry(.15,.135,.045),i%2&&i>1?white:red,0,-.065,0);p.add(s);segs.push(s);p=s}return segs});
  const tail=[];{let p=new T.Group();p.position.set(0,.27,.36);body.add(p);for(let i=0;i<11;i++){const s=new T.Group();if(i)s.position.z=.125;const r=.048*(1-i*.065);const c=add(s,new T.CapsuleGeometry(r,.11,3,8),pink,0,0,.06);c.rotation.x=Math.PI/2;p.add(s);tail.push(s);p=s}}
  const arms=[1,-1].map(s=>{const a=new T.Group();a.position.set(s*.25,.76,0);body.add(a);const c=add(a,new T.CapsuleGeometry(.085,.24,4,12),fur,0,-.17,0);c.scale.x=1.1;add(a,S,pink,0,-.38,0,.085,.095,.085);add(a,S,pink,-s*.02,-.38,-.09,.035,.05,.035);return a});
  const feet=[1,-1].map(s=>{const f=new T.Group();f.position.x=s*.17;tilt.add(f);add(f,S,pink,0,.06,-.05,.115,.065,.19);add(f,new T.CapsuleGeometry(.09,.14,3,10),fur,0,.18,.02);return f});
  return{g,tilt,body,head,eyes,ears,scarf,tail,arms,feet}}

// ---------- platforms
const matTop={},mats=()=>{if(matTop.wood)return matTop;const w=wood(0),k=wood(1);
  matTop.wood=new T.MeshStandardMaterial({...w,bumpScale:2.2,roughness:.72});
  matTop.crumble=new T.MeshStandardMaterial({...k,bumpScale:3,roughness:.9,color:'#cdbfb2'});
  matTop.butter=new T.MeshStandardMaterial({color:'#ffd95a',roughness:.12,envMapIntensity:1.4});
  matTop.spring=new T.MeshStandardMaterial({map:jelly(),roughness:.35});
  matTop.vc=new T.MeshStandardMaterial({vertexColors:true,roughness:.75});
  matTop.lamp=new T.MeshStandardMaterial({color:'#ffd27a',emissive:'#ffab3d',emissiveIntensity:2.2});
  matTop.flagOff=new T.MeshStandardMaterial({color:'#b9b3ad',side:2});matTop.flagOn=new T.MeshStandardMaterial({color:'#f7b52c',side:2,roughness:.6});
  matTop.pin=new T.MeshStandardMaterial({color:'#dcae73',roughness:.5});matTop.red=new T.MeshStandardMaterial({color:'#cf2b33',roughness:.45});return matTop};
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const box=(w,h,d,x,y,z,c)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
function slab(w,d,h,rep){ // chamfered board with metre-true texture
  const s=new T.Shape(),r=Math.min(.12,w*.1);s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.lineTo(w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.lineTo(w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.lineTo(-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:h-.08,bevelThickness:.04,bevelSize:.04,bevelOffset:-.04,bevelSegments:2,curveSegments:1});
  g.rotateX(-Math.PI/2);g.translate(0,-h+.04,0);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ox=Math.floor(rnd(8))/8,oz=rnd();
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);Math.abs(n.getY(i))>.5?u.setXY(i,x/rep+ox,z/rep+oz):u.setXY(i,(Math.abs(n.getX(i))>.5?z:x)/rep+ox,y/rep)}return g}
const STR=['#2f6cab','#b5272d','#d79b26'];
export function platform(p){
  const m=mats(),g=new T.Group(),w=p.hw*2,d=p.hd*2,thin=p.type==='narrow',H=thin?.35:.95,parts=[];
  const top=new T.Mesh(slab(w,d,p.type==='spring'?.34:.22,p.type==='spring'?1.4:6),m[p.type==='pin'?'wood':p.type]||m.wood);top.castShadow=top.receiveShadow=true;g.add(top);p.top=top;
  const c1='#54301f',c2='#41241a',st=STR[p.i%3];
  parts.push(box(w-.12,H,d-.12,0,-.2-H/2,0,c1),box(w-.02,.12,d-.02,0,-.2-H+.02,0,c2));
  if(!thin){for(const s of[1,-1]){parts.push(box(w*.86,.2,.05,0,-.42,s*(d/2-.05),st),box(.05,.2,d*.86,s*(w/2-.05),-.42,0,st))}
    parts.push(box(w*.5,.4,d*.5,0,-1.5,0,c2))}
  if(p.type==='check'){
    const n=6,x=w/2-.35;
    for(const s of[1,-1])for(let i=0;i<=n;i++){const z=-d/2+.4+i*(d-.8)/n,end=i===0||i===n,h=end?1.9:.85;
      parts.push(paint(new T.CylinderGeometry(.04,.06,h,7).translate(s*x,h/2,z),'#2b211d'),paint(new T.SphereGeometry(end?.05:.09,8,6).translate(s*x,h,z),'#2b211d'));
      if(end){const l=new T.Mesh(new T.SphereGeometry(.13,12,10),m.lamp);l.position.set(s*x,2,z);g.add(l)}
      if(i<n){const z2=-d/2+.4+(i+1)*(d-.8)/n,q=new T.QuadraticBezierCurve3(new T.Vector3(s*x,.8,z),new T.Vector3(s*x,.42,(z+z2)/2),new T.Vector3(s*x,.8,z2));parts.push(paint(new T.TubeGeometry(q,8,.025,5),'#a5763f'))}}
    parts.push(paint(new T.CylinderGeometry(.06,.08,4.2,10).translate(-x+.5,2.1,-d/2+.9),'#f0e6d8'));
    const f=new T.Shape();f.moveTo(0,0);f.lineTo(1.7,.5);f.lineTo(0,1.05);f.closePath();
    p.flag=new T.Mesh(new T.ExtrudeGeometry(f,{depth:.05,bevelEnabled:false}),m.flagOff);p.flag.position.set(-x+.54,1.2,-d/2+.9);p.flag.castShadow=true;g.add(p.flag)}
  const b=new T.Mesh(mergeGeometries(parts.map(q=>{q.deleteAttribute('uv');return q})),m.vc);b.castShadow=b.receiveShadow=true;g.add(b);
  if(p.type==='spring'){const q=new T.Mesh(new T.TorusGeometry(Math.min(p.hw,p.hd)*.62,.05,8,40),m.lamp);q.rotation.x=Math.PI/2;q.position.y=.02;g.add(q)}
  if(p.type==='pin'){const a=new T.Group();a.position.y=.95;const L=p.pinL,c=new T.CatmullRomCurve3([]);
    const pts=[[0,-L],[.09,-L],[.13,-L+.25],[.09,-L+.6],[.1,-L+.62],[.3,-L+.72],[.32,0],[.3,L-.72],[.1,L-.62],[.09,L-.6],[.13,L-.25],[.09,L],[0,L]].map(v=>new T.Vector2(...v));
    const r=new T.Mesh(new T.LatheGeometry(pts,20),m.pin);r.rotation.z=Math.PI/2;r.castShadow=true;a.add(r);
    for(const s of[1,-1]){const h=new T.Mesh(new T.CylinderGeometry(.135,.135,.5,14),m.red);h.rotation.z=Math.PI/2;h.position.x=s*(L-.3);h.castShadow=true;a.add(h)}
    g.add(a);p.pin=a;p.roller=r;const po=new T.Mesh(new T.CylinderGeometry(.14,.3,.95,14),m.red);po.position.y=.47;po.castShadow=true;g.add(po)}
  return g}
export const flagOn=(p)=>{p.flag.material=mats().flagOn};

export function crumbGeo(){const s=new T.Shape();s.moveTo(-.34,-.2);s.lineTo(.36,-.2);s.lineTo(.36,.22);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.26,bevelThickness:.03,bevelSize:.03,bevelSegments:2});g.translate(0,0,-.13);return g}
export function balloon(a,b){const g=new T.Group(),pts=new T.SplineCurve([[.5,-3.6],[1.4,-2.2],[2.9,0],[2.6,2],[1.2,3.2],[.01,3.5]].map(v=>new T.Vector2(...v))).getPoints(20);
  const geo=new T.LatheGeometry(pts,24).toNonIndexed(),p=geo.attributes.position,c=new Float32Array(p.count*3),A=new T.Color(a),B=new T.Color(b);
  for(let i=0;i<p.count;i+=3){const x=p.getX(i)+p.getX(i+1)+p.getX(i+2),z=p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),k=Math.floor((Math.atan2(x,z)+Math.PI)/(Math.PI/6))%2?A:B;for(let j=0;j<3;j++)k.toArray(c,(i+j)*3)}
  geo.setAttribute('color',new T.BufferAttribute(c,3));g.add(new T.Mesh(geo,mats().vc),new T.Mesh(paint(new T.CylinderGeometry(.55,.45,.8,10).translate(0,-5.2,0),'#7a4a2a'),mats().vc));return g}

// ---------- sky and cloud sea
export function noiseTex(){const N=256,d=new Uint16Array(N*N),lat=[];
  const oct=[[4,.5],[8,.27],[16,.14],[32,.07],[64,.03]];for(const[f]of oct){const a=[];for(let i=0;i<f*f;i++)a.push(Math.random());lat.push(a)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;oct.forEach(([f,w],k)=>{const u=x/N*f,t=y/N*f,i=u|0,j=t|0;let a=u-i,b=t-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);const L=lat[k],q=(m,n)=>L[(n%f)*f+m%f];v+=w*((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)});d[y*N+x]=T.DataUtils.toHalfFloat(v)}
  const t=new T.DataTexture(d,N,N,T.RedFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
export const U={hor:{value:new T.Color()},zen:{value:new T.Color()},lit:{value:new T.Color()},shd:{value:new T.Color()},sunC:{value:new T.Color()},sun:{value:new T.Vector3(-.5,.8,-.6).normalize()},t:{value:0},star:{value:0},off:{value:new T.Vector2()},nz:{value:null}};
export function sky(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`varying vec3 d;uniform vec3 hor,zen,sunC,sun;uniform float star;uniform sampler2D nz;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,zen,1.-exp(-y*3.2));vec3 sd=normalize(vec3(sun.x,.22,sun.z));float s=max(dot(n,sd),0.);c+=sunC*(pow(s,350.)*1.6+pow(s,22.)*.22+pow(s,5.)*.1);
 vec2 q=n.xz/(y+.18);float w=texture2D(nz,q*.09).r*.6+texture2D(nz,q*vec2(.21,.33)).r*.4;c=mix(c,mix(hor,vec3(1.),.4),smoothstep(.52,.72,w)*.5*smoothstep(.02,.3,y)*(1.-star*.7));
 if(star>.01){vec2 g=n.xz/(y+.6)*70.;vec2 i=floor(g);float r=h(i);float k=smoothstep(.12,0.,length(fract(g)-.5))*step(.955,r);c+=k*star*smoothstep(.05,.3,y);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const s=new T.Mesh(new T.SphereGeometry(10,32,20),m);s.frustumCulled=false;s.renderOrder=-10;return s}
export function clouds(){
 const H=`uniform sampler2D nz;uniform float t;uniform vec2 off;float hh(vec2 p,float f){vec2 a=p+vec2(t*1.1,t*.5);float v=textureLod(nz,a/430.,0.).r*.62+textureLod(nz,(a+t*.4)/137.,0.).r*.27;v+=mix(.5,textureLod(nz,(a-t*.3)/43.,0.).r,f)*.14;v=clamp((v-.34)/.36,0.,1.);return v*v*(3.-2.*v);}`;
 const m=new T.ShaderMaterial({fog:false,uniforms:U,vertexShader:H+`varying vec2 w;varying float dist;void main(){vec3 p=position;w=p.xz+off;p.y+=hh(w,1.)*11.;vec4 v=modelViewMatrix*vec4(p,1.);dist=length(v.xyz);gl_Position=projectionMatrix*v;}`,
 fragmentShader:H+`varying vec2 w;varying float dist;uniform vec3 hor,lit,shd,sunC,sun;void main(){float f=1.-smoothstep(60.,170.,dist);float e=mix(5.,1.3,f);float a=hh(w,f),b=hh(w+vec2(e,0.),f),c=hh(w+vec2(0.,e),f);vec3 n=normalize(vec3((a-b)*11./e,1.,(a-c)*11./e));
 float l=clamp(dot(n,normalize(vec3(sun.x,.55,sun.z)))*1.25-.22,0.,1.);float k=smoothstep(.18,1.,l*.62+a*.46);vec3 col=mix(shd,lit,k);col+=sunC*pow(l,6.)*.09;col=mix(col,shd*.8,smoothstep(.45,0.,a)*.7);
 col=mix(col,hor,smoothstep(60.,330.,dist)*.96);gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 // rings get wider with distance, so near clouds are detailed
 const g=new T.PlaneGeometry(2,2,150,150).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=v=>Math.sign(v)*(Math.abs(v)*110+Math.pow(Math.abs(v),4)*330);p.setXYZ(i,q(x),0,q(z))}
 const o=new T.Mesh(g,m);o.frustumCulled=false;return o}
