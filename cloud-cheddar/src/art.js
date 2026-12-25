import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const R=.95, W=.62;
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
import {wood,cheeseFace,cheeseRim,knit,peel,jelly,puffTex} from './tex.js';
export const SKINS=[
 {id:'cheddar',name:'Cheddar',cost:0,face:'#f3b235',rim:'#e29a22',band:'#6d3219',ink:'#f0b858',hole:'#c97c14',holes:16},
 {id:'gouda',name:'Gouda',cost:25,face:'#ffd36b',rim:'#c9302b',band:'#a81f22',ink:'#ffe3a1',hole:'#dfa334',holes:7},
 {id:'swiss',name:'Swiss',cost:60,face:'#fbe9a8',rim:'#efd584',band:'#2f6fb0',ink:'#fff7d8',hole:'#c9a548',holes:30},
 {id:'blue',name:'Blue',cost:120,face:'#f1eedf',rim:'#d8d6c8',band:'#3b5a86',ink:'#eef3ff',hole:'#5a7fae',holes:34},
 {id:'gold',name:'Solid gold',cost:250,face:'#ffcf3d',rim:'#ffb81f',band:'#8a4b00',ink:'#fff2b0',hole:'#d88e00',holes:12,metal:1}];
export function wheel(){
  const g=new T.Group(),p=[],hw=W/2,b=.1;
  for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push(new T.Vector2(R-b+Math.sin(a)*b,-hw+b-Math.cos(a)*b))}
  for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push(new T.Vector2(R-b+Math.cos(a)*b,hw-b+Math.sin(a)*b))}
  const L=new T.LatheGeometry(p,56),uv=L.attributes.uv,po=L.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setY(i,(po.getY(i)+hw)/W);
  const rm=new T.MeshPhysicalMaterial({roughness:.5,clearcoat:.55,clearcoatRoughness:.38}),fm=new T.MeshPhysicalMaterial({roughness:.6,clearcoat:.18,clearcoatRoughness:.5});
  const m=new T.Mesh(L,rm);g.add(m);
  for(const s of[1,-1]){const f=new T.Mesh(new T.CircleGeometry(R-b+.005,56),fm);f.rotation.x=-s*Math.PI/2;f.position.y=s*(hw);g.add(f)}
  g.traverse(o=>o.castShadow=o.isMesh);g.rotation.z=Math.PI/2;
  const spin=new T.Group();spin.add(g);
  const cache={};
  spin.userData.skin=k=>{const t=cache[k.id]||=[cheeseRim(k),cheeseFace(k)];Object.assign(rm,t[0]);Object.assign(fm,t[1]);fm.emissive.set(k.face);fm.emissiveMap=t[1].map;fm.emissiveIntensity=k.metal?0:.09;for(const x of[rm,fm]){x.metalness=k.metal?.85:0;x.roughness=k.metal?.26:.56;x.needsUpdate=true}};
  return spin}

const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o});
// smooth clay with a soft light along the edges, so he pops out from the sky
const clay=c=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:.72,sheen:.25,sheenColor:'#ffe6c4',sheenRoughness:.6,clearcoat:.06,emissive:'#5a3b22',emissiveIntensity:.13});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float k=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=vec3(1.,.86,.66)*k*.2;}')};return m};
// scarf cloth: red wool with cream stripes and a fringe
function scarfTex(){const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.fillStyle='#d01f2b';g.fillRect(0,0,64,232);g.fillStyle='#fff3e2';for(const y of[150,176,202])g.fillRect(0,y,64,13);for(let i=0;i<9;i++){g.fillStyle=i%2?'#fff3e2':'#d01f2b';g.fillRect(i*7.2+1,230,4.6,26)}g.globalAlpha=.1;g.fillStyle='#000';for(let y=0;y<232;y+=5)g.fillRect(0,y,64,1.6);g.globalAlpha=.16;for(const x of[14,32,50])g.fillRect(x,0,3,232);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function mouse(){
  const fur=clay('#e4cfae'),pink=new T.MeshPhysicalMaterial({color:'#e39a92',roughness:.5,sheen:.7,sheenColor:'#ffd6cf',emissive:'#8a2f2a',emissiveIntensity:.16}),kn=knit(),red=new T.MeshPhysicalMaterial({color:'#b81d28',roughness:.95,normalMap:kn,sheen:1,sheenColor:'#ff8d86',sheenRoughness:.5}),white=new T.MeshPhysicalMaterial({color:'#eee2d2',roughness:.95,normalMap:kn,sheen:.6}),dark=M('#17120f',{roughness:.12}),brass=M('#c98f35',{metalness:.7,roughness:.3}),glass=M('#4b9fd0',{roughness:.05,metalness:.3}),strap=M('#5b3524');
  const g=new T.Group(),tilt=new T.Group();g.add(tilt);
  const add=(p,geo,mat,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;p.add(m);return m};
  const S=new T.SphereGeometry(1,40,28);
  const prof=new T.SplineCurve([[.02,.09],[.24,.11],[.37,.27],[.385,.5],[.33,.76],[.2,.98],[.01,1]].map(a=>new T.Vector2(...a))).getPoints(30);
  const body=new T.Group();tilt.add(body);
  add(body,new T.LatheGeometry(prof,40),fur);
  const head=new T.Group();head.position.y=.96;head.scale.setScalar(1.13);body.add(head);
  add(head,S,fur,0,.29,.01,.46,.45,.45);add(head,S,fur,0,.17,-.34,.23,.18,.27);add(head,S,pink,0,.23,-.61,.07,.055,.05);
  add(head,new T.BoxGeometry(.1,.1,.03),white,0,.03,-.54);
  const eyes=new T.Group();head.add(eyes);eyes.position.set(0,.33,-.045);
  for(const s of[1,-1]){add(eyes,S,dark,s*.18,0,-.385,.075,.1,.05);add(eyes,S,M('#fff',{emissive:'#fff',emissiveIntensity:.5}),s*.18-.025,.04,-.428,.024);
    add(head,S,M('#f7b9ae'),s*.3,.14,-.3,.07,.045,.03);
    for(let i=0;i<3;i++){const w=add(head,new T.CylinderGeometry(.006,.003,.36,4),white,s*.32,.17+i*.035-.03,-.44);w.rotation.z=Math.PI/2+s*(i-1)*.22;w.castShadow=false}}
  const ears=[1,-1].map(s=>{const e=new T.Group();e.userData.ear=1;e.position.set(s*.31,.56,.05);e.rotation.z=-s*.6;head.add(e);add(e,S,fur,0,.23,0,.3,.31,.115);add(e,S,pink,0,.23,-.085,.215,.225,.06);return e});
  const gog=new T.Group();gog.position.set(0,.36,0);gog.rotation.x=.38;head.add(gog);
  const st=add(gog,new T.TorusGeometry(.445,.035,8,40),strap);st.rotation.x=Math.PI/2;st.scale.set(1.02,1,1.6);
  for(const s of[1,-1]){const o=new T.Group();o.position.set(s*.155,.03,-.43);o.rotation.set(-.15,-s*.3,0);gog.add(o);const q=add(o,new T.CylinderGeometry(.135,.145,.09,24),brass);q.rotation.x=Math.PI/2;const l=add(o,S,glass,0,0,-.035,.115,.115,.04);l.castShadow=false}
  {const q=new T.SplineCurve([[.2,.15],[.29,.15],[.37,.05],[.41,-.07],[.4,-.12],[.35,-.1],[.27,-.02]].map(a=>new T.Vector2(...a))).getPoints(18),L=new T.LatheGeometry(q,56),a=L.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),w=Math.atan2(x,z),d=Math.max(0,.1-y),k=1+Math.sin(w*5+y*16)*.022+Math.sin(w*9-y*24)*.016,b=Math.max(0,Math.cos(w+.75));a.setXYZ(i,x*k,y-d*b*b*.75,z*k)}L.computeVertexNormals();
    const m=red.clone();m.side=2;const o=add(body,L,m,0,.86,.0);o.rotation.set(.05,0,.1)}
  const scarf=[0,1].map(k=>{let p=new T.Group();p.position.set(-.2-k*.07,.8,.33-k*.03);p.rotation.y=-.35-k*.35;body.add(p);if(!k)add(p,S,red,-.02,.0,.01,.1,.085,.08);const segs=[];
    for(let i=0;i<5;i++){const s=new T.Group();if(i)s.position.y=-.125;p.add(s);segs.push(s);p=s}return segs});
  const cloth=scarfTex(),ribs=scarf.map(c=>{const n=20,g=new T.PlaneGeometry(1,1,2,n),m=new T.Mesh(g,new T.MeshPhysicalMaterial({map:cloth,side:2,roughness:.9,sheen:.7,sheenColor:'#ff9d95',alphaTest:.5}));m.castShadow=true;m.frustumCulled=false;c[0].parent.add(m);return{c,g,n}});
  const ribbon=()=>{for(const{c,g,n}of ribs){const M=new T.Matrix4(),L=new T.Matrix4(),E=[[],[],[]];c.forEach((s,i)=>{s.updateMatrix();M.multiply(s.matrix);const w=.062+i*.011;for(let e=0;e<3;e++){E[e].push(new T.Vector3((e-1)*w,0,e===1?.022:0).applyMatrix4(M));if(i===c.length-1)E[e].push(new T.Vector3((e-1)*(w+.008),-.15,e===1?.022:0).applyMatrix4(M))}});const V=E.map(p=>new T.CatmullRomCurve3(p)),a=g.attributes.position,v=new T.Vector3();for(let j=0;j<=n;j++)for(let e=0;e<3;e++){V[e].getPoint(j/n,v);a.setXYZ(j*3+e,v.x,v.y,v.z)}a.needsUpdate=true;g.computeVertexNormals()}};
  const tail=[];{let p=new T.Group();p.position.set(0,.27,.36);body.add(p);for(let i=0;i<11;i++){const s=new T.Group();if(i)s.position.z=.125;const r=.048*(1-i*.065);const c=add(s,new T.CapsuleGeometry(r,.11,3,8),pink,0,0,.06);c.rotation.x=Math.PI/2;p.add(s);tail.push(s);p=s}}
  const arms=[1,-1].map(s=>{const a=new T.Group();a.position.set(s*.25,.74,0);body.add(a);const c=add(a,new T.CapsuleGeometry(.1,.22,6,18),fur,0,-.15,0);add(a,S,pink,0,-.36,0,.07,.08,.06);for(let i=0;i<4;i++){const f=add(a,new T.CapsuleGeometry(.021,.075,3,8),pink,(i-1.5)*.036,-.445,-.012);f.rotation.z=(i-1.5)*.24}{const f=add(a,new T.CapsuleGeometry(.021,.06,3,8),pink,-s*.02,-.38,-.075);f.rotation.x=.9}return a});
  const feet=[1,-1].map(s=>{const f=new T.Group();f.position.x=s*.17;tilt.add(f);add(f,S,pink,0,.055,-.03,.1,.055,.17);for(let i=0;i<4;i++){const t=add(f,new T.CapsuleGeometry(.024,.06,3,8),pink,(i-1.5)*.05,.04,-.2+Math.abs(i-1.5)*.018);t.rotation.x=Math.PI/2}add(f,new T.CapsuleGeometry(.09,.14,3,10),fur,0,.18,.02);return f});
  const nose=head.children.find(o=>o.position.z===-.61),mouth=add(head,S,M('#4a1014'),0,.055,-.5,.085,.001,.05);return{g,tilt,body,head,eyes,ears,scarf,tail,arms,feet,gog,nose,mouth,ribbon}}

// ---------- platforms
const matTop={};export const mats=()=>{if(matTop.wood)return matTop;const w=wood(0),k=wood(1),S=o=>new T.MeshStandardMaterial(o),N=new T.Vector2(1,1);
  matTop.wood=S({...w,normalScale:N});matTop.crumble=S({...k,normalScale:new T.Vector2(1.4,1.4)});
  matTop.butter=new T.MeshPhysicalMaterial({color:'#f6cf5e',roughness:.24,clearcoat:.9,clearcoatRoughness:.12,emissive:'#7a5208',emissiveIntensity:.18});
  matTop.spring=new T.MeshPhysicalMaterial({map:jelly(),roughness:.42,clearcoat:.4,sheen:.5});
  matTop.timber=S({...w,vertexColors:true,normalScale:N});matTop.paint=S({vertexColors:true,normalMap:w.normalMap,roughness:.55,normalScale:new T.Vector2(.7,.7)});
  matTop.iron=S({color:'#4a4745',metalness:.85,roughness:.42,roughnessMap:w.roughnessMap});matTop.steel=S({color:'#c4c8cc',metalness:1,roughness:.24});
  matTop.vc=S({vertexColors:true,roughness:.7});
  matTop.lamp=S({color:'#ffe0a3',emissive:'#ffab3d',emissiveIntensity:2.4});
  matTop.flagOff=S({color:'#a7a19a',side:2,roughness:.95});matTop.flagOn=S({color:'#f0a91f',side:2,roughness:.9});
  matTop.pin=S({map:w.map,normalMap:w.normalMap,roughness:.45,color:'#ffe9cf'});matTop.red=new T.MeshPhysicalMaterial({color:'#b3202a',roughness:.35,clearcoat:.8,clearcoatRoughness:.2});
  matTop.rope=S({color:'#a98350',roughness:1,normalMap:knit()});
  matTop.orange=new T.MeshPhysicalMaterial({color:'#f07d12',roughness:.42,normalMap:peel(),clearcoat:.35,clearcoatRoughness:.35});
  matTop.china=new T.MeshPhysicalMaterial({color:'#f2efe8',roughness:.2,clearcoat:1,clearcoatRoughness:.08});matTop.pepper=new T.MeshPhysicalMaterial({color:'#2b2a2c',roughness:.2,clearcoat:1,clearcoatRoughness:.08});
  matTop.bark=S({map:w.map,normalMap:w.normalMap,roughness:.95,color:'#a58a72',normalScale:new T.Vector2(2,2)});return matTop};
export const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
// planks run along the longest side, at true scale
export function grain(g,dims,rep=7){const L=dims.indexOf(Math.max(...dims)),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ox=Math.floor(rnd(8))/8+.02,oy=rnd();for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)],N=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))],F=N.indexOf(Math.max(...N));const o=[0,1,2].filter(k=>k!==F),v=o.includes(L)?L:o[1],w=o.find(k=>k!==v);u.setXY(i,q[w]/rep+ox,q[v]/rep+oy)}return g}
export const box=(w,h,d,x,y,z,c='#fff')=>grain(paint(new T.BoxGeometry(w,h,d),c),[w,h,d]).translate(x,y,z);
export const cyl=(a,b,h,x,y,z,n=12)=>paint(new T.CylinderGeometry(a,b,h,n).translate(x,y,z),'#fff');
export const merged=(parts,mat)=>{const m=new T.Mesh(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)),mat);m.castShadow=m.receiveShadow=true;return m};
function slab(w,d,h,rep){ // chamfered board with metre-true texture
  const s=new T.Shape(),r=Math.min(.1,w*.1);s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.lineTo(w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.lineTo(w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.lineTo(-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:h-.08,bevelThickness:.04,bevelSize:.04,bevelOffset:-.04,bevelSegments:2,curveSegments:1});
  g.rotateX(-Math.PI/2);g.translate(0,-h+.04,0);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ox=Math.floor(rnd(8))/8,oz=rnd();
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);Math.abs(n.getY(i))>.5?u.setXY(i,x/rep+ox,z/rep+oz):u.setXY(i,(Math.abs(n.getX(i))>.5?z:x)/rep+ox,y/rep)}return g}
const signs={};function signMat(n){if(signs[n])return signs[n];const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle='#cf2330';g.fillRect(0,0,1024,256);g.strokeStyle='#ffd05a';g.lineWidth=14;g.strokeRect(16,16,992,224);g.font='400 150px Chango, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#4a1010';g.lineWidth=26;const t=n===1?'START':'LEVEL '+n;g.strokeText(t,512,136);g.fillStyle='#fff4df';g.fillText(t,512,136);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;return signs[n]=new T.MeshStandardMaterial({map:x,roughness:.6,emissive:'#fff',emissiveMap:x,emissiveIntensity:.18})}
const STR=['#2f6fb2','#b3262d','#dca12c'];
export function platform(p){
  const m=mats(),g=new T.Group(),w=p.hw*2,d=p.hd*2,thin=p.type==='narrow',H=thin?.3:.9,tb=[],pt=[],ir=[];
  if(p.round){const R0=p.hw,t=new T.CylinderGeometry(R0,R0,.26,56);t.translate(0,-.13,0);{const q=t.attributes.position,n=t.attributes.normal,u=t.attributes.uv,o=rnd();for(let i=0;i<q.count;i++)Math.abs(n.getY(i))>.5?u.setXY(i,q.getX(i)/6+o,q.getZ(i)/6):u.setXY(i,u.getX(i)*4,q.getY(i)/6)}
    const T0=new T.Mesh(t,m.wood);T0.castShadow=T0.receiveShadow=true;g.add(T0);p.top=T0;
    ir.push(paint(new T.TorusGeometry(R0-.02,.07,10,64).rotateX(Math.PI/2).translate(0,-.12,0),'#fff'),cyl(.5,.9,1.1,0,-.85,0,20),cyl(1.7,1.9,.22,0,-1.45,0,32));
    for(let i=0;i<16;i++){const a=i/16*6.283;pt.push(paint(new T.BoxGeometry(.34,.02,.9).translate(0,.008,-R0+.6).rotateY(a),STR[i%2?0:2]))}}
  else{const top=new T.Mesh(slab(w,d,p.type==='spring'?.34:.2,p.type==='spring'?1.4:8),['crumble','butter','spring'].includes(p.type)?m[p.type]:m.wood);top.castShadow=top.receiveShadow=true;g.add(top);p.top=top;
    const c='#e8b48c',c2='#c4926e',Y='#e8ab1e';
    for(const s of[1,-1]){tb.push(box(w-.1,H,.22,0,-.18-H/2,s*(d/2-.16),c));if(d>.7)tb.push(box(.22,H,d-.5,s*(w/2-.16),-.18-H/2,0,c))}
    tb.push(box(w-.5,.12,d-.5,0,-.2-H+.1,0,c2));if(!thin)for(let i=-1;i<=1;i++)tb.push(box(.24,.3,d+.1,i*w*.32,-.2-H-.1,0,c2));
    if(!thin){for(const s of[1,-1]){pt.push(box(w-.5,.2,.07,0,-.31,s*(d/2-.03),Y),box(.07,.2,d-.5,s*(w/2-.03),-.31,0,Y));
      for(const q of[1,-1])tb.push(box(.26,H+.1,.26,q*(w/2-.12),-.2-H/2,s*(d/2-.12),'#d39c74'))}}}
  if(['wood','crumble'].includes(p.type)&&p.i>1){const lp=[];for(const s of p.i%3?[1,-1]:[p.i%2?1:-1]){const X=s*(w/2-.2),Z=-d/2+.22;tb.push(grain(cyl(.05,.075,1.35,X,.67,Z,10),[.1,2,.1]));ir.push(cyl(.15,.05,.08,X,1.6,Z,10),cyl(.05,.11,.06,X,1.36,Z,10));lp.push(new T.SphereGeometry(.115,14,12).translate(X,1.48,Z))}const l=new T.Mesh(mergeGeometries(lp),m.lamp);g.add(l)}
  if(p.type==='check'){const Z=-d/2+.35,X=w/2-.32,hh=5.75;for(const s of[1,-1]){tb.push(grain(cyl(.13,.17,hh,s*X,hh/2,Z,16),[.2,6,.2]));for(let y=.5;y<hh-.4;y+=.9)pt.push(paint(new T.CylinderGeometry(.165,.172,.42,16).translate(s*X,y,Z),y%1.8<.9?'#d2242f':'#fff1dc'));ir.push(paint(new T.SphereGeometry(.24,18,14).translate(s*X,hh+.15,Z),'#fff'))}
    tb.push(box(w-.4,.2,.2,0,hh-.35,Z,'#e8b48c'),box(4.5,1.3,.18,0,hh-.2,Z,'#e8b48c'));
    const sg=new T.Mesh(new T.PlaneGeometry(4.2,1.05),signMat(p.i/8+1));sg.position.set(0,hh-.2,Z+.125);g.add(sg);
    const bt=[],C=['#d2242f','#f7b52c','#2f6cab','#fff1dc'];for(const s of[1,-1])for(let k=0;k<5;k++){const u=(k+.5)/5,x0=s*(X-.1-u*(X-2.35)),y0=hh-.5-Math.sin(u*Math.PI)*.45,t=new T.BufferGeometry();t.setAttribute('position',new T.Float32BufferAttribute([-.19,0,0,.19,0,0,0,-.5,.05],3));t.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));t.translate(x0,y0,Z+.12);bt.push(paint(t,C[(k+(s>0?1:0))%4]))}
    const bu=new T.Mesh(mergeGeometries(bt),matTop.bunt||=new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.8}));bu.castShadow=true;g.add(bu)}
  if(p.type==='check'){const n=6,x=w/2-.35;
    for(const s of[1,-1])for(let i=0;i<=n;i++){const z=-d/2+.4+i*(d-.8)/n,end=i===0||i===n,h=end?1.9:.85;
      (end?tb:ir).push(end?grain(cyl(.05,.07,h,s*x,h/2,z,10),[.1,2,.1]):cyl(.035,.05,h,s*x,h/2,z,8));ir.push(paint(new T.SphereGeometry(end?.05:.085,10,8).translate(s*x,h,z),'#fff'),cyl(.11,.13,.05,s*x,.025,z,10));
      if(end){const l=new T.Mesh(new T.SphereGeometry(.13,14,12),m.lamp);l.position.set(s*x,2,z);g.add(l);ir.push(cyl(.16,.05,.08,s*x,2.14,z,12),cyl(.05,.12,.06,s*x,1.88,z,12))}
      if(i<n){const z2=-d/2+.4+(i+1)*(d-.8)/n,q=new T.QuadraticBezierCurve3(new T.Vector3(s*x,.8,z),new T.Vector3(s*x,.4,(z+z2)/2),new T.Vector3(s*x,.8,z2)),t=new T.Mesh(new T.TubeGeometry(q,10,.032,7),m.rope);t.castShadow=true;g.add(t)}}
    tb.push(grain(cyl(.055,.075,4.2,-x+.5,2.1,-d/2+.9,12),[.1,4,.1]));
    const f=new T.PlaneGeometry(1.7,1.05,14,4).translate(.85,.52,0),q=f.attributes.position;for(let i=0;i<q.count;i++){const u=q.getX(i)/1.7;q.setY(i,.52+(q.getY(i)-.52)*(1-u*.92));q.setZ(i,Math.sin(u*7)*.13*u)}f.computeVertexNormals();
    p.flag=new T.Mesh(f,m.flagOff);p.flag.position.set(-x+.55,1.2,-d/2+.9);p.flag.castShadow=true;g.add(p.flag)}
  if(['wood','move','lift'].includes(p.type)&&p.i>1){p.bull=1;for(const[a,b,c]of[[.0,.3,STR[1]],[.52,.78,'#efe6d6'],[1.0,1.24,STR[1]]])pt.push(paint(new T.RingGeometry(a,b,44).rotateX(-Math.PI/2).translate(0,.007,0),c))}
  if(p.type==='pin'){ir.push(cyl(.13,.32,.95,0,.47,0,18))}
  if(tb.length)g.add(merged(tb,m.timber));if(pt.length)g.add(merged(pt,m.paint));if(ir.length)g.add(merged(ir,m.iron));
  if(p.type==='spring'){const q=new T.Mesh(new T.TorusGeometry(Math.min(p.hw,p.hd)*.62,.05,8,40),m.steel);q.rotation.x=Math.PI/2;q.position.y=.02;g.add(q)}
  if(p.type==='pin'){const a=new T.Group();a.position.y=.95;const L=p.pinL;
    const pts=[[0,-L],[.09,-L],[.13,-L+.25],[.09,-L+.6],[.1,-L+.62],[.3,-L+.72],[.32,0],[.3,L-.72],[.1,L-.62],[.09,L-.6],[.13,L-.25],[.09,L],[0,L]].map(v=>new T.Vector2(...v));
    const r=new T.Mesh(new T.LatheGeometry(pts,26),m.pin);{const u=r.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.11+.13,u.getY(i)*.4)}r.rotation.z=Math.PI/2;r.castShadow=true;a.add(r);
    for(const s of[1,-1]){const h=new T.Mesh(new T.CapsuleGeometry(.135,.32,6,16),m.red);h.rotation.z=Math.PI/2;h.position.x=s*(L-.3);h.castShadow=true;a.add(h)}
    g.add(a);p.pin=a}
  return g}
export const flagOn=(p)=>{p.flag.material=mats().flagOn};

export function crumbGeo(){const s=new T.Shape();s.moveTo(-.34,-.2);s.lineTo(.36,-.2);s.lineTo(.36,.22);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.26,bevelThickness:.03,bevelSize:.03,bevelSegments:2});g.translate(0,0,-.13);return g}
export function crumbMat(){const t=cheeseFace(SKINS[0]),q=x=>{const c=x.clone();c.repeat.set(.62,.62);c.offset.set(.5,.42);c.wrapS=c.wrapT=T.RepeatWrapping;return c};return new T.MeshPhysicalMaterial({map:q(t.map),normalMap:q(t.normalMap),roughness:.42,clearcoat:.6,emissive:'#ffa51f',emissiveIntensity:.62})}
export function balloon(a,b){const g=new T.Group(),pts=new T.SplineCurve([[.5,-3.6],[1.4,-2.2],[2.9,0],[2.6,2],[1.2,3.2],[.01,3.5]].map(v=>new T.Vector2(...v))).getPoints(20);
  const geo=new T.LatheGeometry(pts,24).toNonIndexed(),p=geo.attributes.position,c=new Float32Array(p.count*3),A=new T.Color(a),B=new T.Color(b);
  for(let i=0;i<p.count;i+=3){const x=p.getX(i)+p.getX(i+1)+p.getX(i+2),z=p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),k=Math.floor((Math.atan2(x,z)+Math.PI)/(Math.PI/6))%2?A:B;for(let j=0;j<3;j++)k.toArray(c,(i+j)*3)}
  geo.setAttribute('color',new T.BufferAttribute(c,3));g.add(new T.Mesh(geo,mats().vc),new T.Mesh(paint(new T.CylinderGeometry(.55,.45,.8,10).translate(0,-5.2,0),'#7a4a2a'),mats().vc));return g}

// ---------- sky and cloud sea
export function noiseTex(){const N=256,d=new Uint16Array(N*N),lat=[];
  const oct=[[4,.5],[8,.27],[16,.14],[32,.07],[64,.03]];for(const[f]of oct){const a=[];for(let i=0;i<f*f;i++)a.push(Math.random());lat.push(a)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;oct.forEach(([f,w],k)=>{const u=x/N*f,t=y/N*f,i=u|0,j=t|0;let a=u-i,b=t-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);const L=lat[k],q=(m,n)=>L[(n%f)*f+m%f];v+=w*((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)});d[y*N+x]=T.DataUtils.toHalfFloat(v)}
  const t=new T.DataTexture(d,N,N,T.RedFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
export const U={hor:{value:new T.Color()},zen:{value:new T.Color()},lit:{value:new T.Color()},shd:{value:new T.Color()},sunC:{value:new T.Color()},sun:{value:new T.Vector3(.55,.85,.42).normalize()},t:{value:0},star:{value:0},off:{value:new T.Vector2()},nz:{value:null}};
export function sky(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`varying vec3 d;uniform vec3 hor,zen,sunC,sun;uniform float star;uniform sampler2D nz;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,zen,1.-exp(-y*4.6));vec3 sd=normalize(vec3(sun.x,.22,sun.z));float s=max(dot(n,sd),0.);c+=sunC*(pow(s,350.)*1.6+pow(s,22.)*.22+pow(s,5.)*.1);
 vec2 q=n.xz/(y+.18);float w=texture2D(nz,q*.09).r*.6+texture2D(nz,q*vec2(.21,.33)).r*.4;c=mix(c,mix(hor,vec3(1.),.4),smoothstep(.52,.72,w)*.5*smoothstep(.02,.3,y)*(1.-star*.7));
 if(star>.01){vec2 g=n.xz/(y+.6)*70.;vec2 i=floor(g);float r=h(i);float k=smoothstep(.12,0.,length(fract(g)-.5))*step(.955,r);c+=k*star*smoothstep(.05,.3,y);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const s=new T.Mesh(new T.SphereGeometry(10,32,20),m);s.frustumCulled=false;s.renderOrder=-10;return s}
export function clouds(){
 const H=`uniform sampler2D nz;uniform float t;uniform vec2 off;
 float bl(float v){v=1.-abs(2.*v-1.);return v*v*.6+v*.4;}
 float lo(vec2 p){vec2 a=p+vec2(t*1.1,t*.5);float m=textureLod(nz,a/430.,0.).r;m=clamp((m-.33)/.34,0.,1.);m=m*m*(3.-2.*m);return m*.62+bl(textureLod(nz,(a+t*.4)/190.,0.).r)*.3*(.35+m*.65);}
 float hh(vec2 p,float f){vec2 a=p+vec2(t*1.1,t*.5);float v=lo(p);v+=mix(.55,bl(textureLod(nz,(a-t*.3)/74.,0.).r),f)*.15*(.4+v);v+=mix(.5,textureLod(nz,(a+t*.8)/23.,0.).r,f*f)*.06;return clamp(v,0.,1.2);}`;
 const m=new T.ShaderMaterial({fog:false,uniforms:U,vertexShader:H+`varying vec2 w;varying float dist;void main(){vec3 p=position;w=p.xz+off;p.y+=hh(w,1.)*12.;vec4 v=modelViewMatrix*vec4(p,1.);dist=length(v.xyz);gl_Position=projectionMatrix*v;}`,
 fragmentShader:H+`varying vec2 w;varying float dist;uniform vec3 hor,lit,shd,sunC,sun;void main(){float f=1.-smoothstep(50.,170.,dist);float e=mix(5.,1.1,f);float a=hh(w,f),b=hh(w+vec2(e,0.),f),c=hh(w+vec2(0.,e),f);vec3 n=normalize(vec3((a-b)*15./e,1.,(a-c)*15./e));
 vec2 s=normalize(sun.xz);float oc=0.;for(int i=1;i<4;i++){float d=float(i)*4.5;oc=max(oc,(lo(w+s*d)-a+.08)*12.-d*.42);}
 float l=clamp(dot(n,normalize(vec3(s.x*.8,.62,s.y*.8)))*.95+.08,0.,1.)*(1.-clamp(oc*.3,0.,.75));
 float deep=smoothstep(.7,.2,a);float k=clamp(l*.62+a*.42-.2,0.,1.);k=k*k*(3.-2.*k);
 vec3 mid=mix(shd,lit,.55);vec3 col=mix(mix(shd,mid,smoothstep(0.,.5,k)),lit,smoothstep(.36,.9,k));col=mix(col,shd*vec3(.72,.8,.95),deep*.75);col*=1.+.28*smoothstep(.5,1.,k);col+=sunC*pow(l,5.)*.07;
 float haze=smoothstep(55.,320.,dist);col=mix(col,hor,haze*haze*.35+haze*.63);gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const g=new T.PlaneGeometry(2,2,170,170).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=v=>Math.sign(v)*(Math.abs(v)*110+Math.pow(Math.abs(v),4)*330);p.setXYZ(i,q(x),0,q(z))}
 const o=new T.Mesh(g,m);o.frustumCulled=false;return o}
// camera-facing soft sprites, for cloud tufts and for dust
let pTex;export const puffMap=()=>pTex||=puffTex();
export function sprites(n,cloud){const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 const P=new T.InstancedBufferAttribute(new Float32Array(n*4),4),K=new T.InstancedBufferAttribute(new Float32Array(n*4),4);P.setUsage(T.DynamicDrawUsage);K.setUsage(T.DynamicDrawUsage);g.setAttribute('ip',P);g.setAttribute('ic',K);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,tx:{value:pTex||=puffTex()}},vertexShader:`attribute vec4 ip,ic;varying vec2 v;varying vec4 k;varying float dist;void main(){v=uv;if(ic.r<.5)v.x=1.-v.x;k=ic;vec4 p=viewMatrix*vec4(ip.xyz,1.);dist=-p.z;p.xy+=position.xy*ip.w*vec2(${cloud?'1.35,.8':'1.,1.'});gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform sampler2D tx;uniform vec3 lit,shd,hor;varying vec2 v;varying vec4 k;varying float dist;void main(){vec4 t=texture2D(tx,v);float a=t.a*k.a*smoothstep(${cloud?'5.,16.':'.4,1.6'},dist);if(a<.004)discard;vec3 c=mix(shd,lit*1.18,smoothstep(.15,.8,t.r));${cloud?'c=mix(c,hor,smoothstep(30.,230.,dist)*.8);':'c=mix(c,lit,.45)*k.rgb;'}gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=cloud?1:3;return{o,P,K,n}}
