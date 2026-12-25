import * as THREE from 'three';
const V3=THREE.Vector3,T=THREE.MathUtils;
// ---- noise ----
const perm=new Uint8Array(512);{let s=1337;const r=()=>(s=(s*16807)%2147483647)/2147483647;const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)perm[i]=p[i&255]}
const hsh=(i,j)=>perm[(perm[i&255]+j)&255]/255;
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return T.lerp(T.lerp(hsh(i,j),hsh(i+1,j),a),T.lerp(hsh(i,j+1),hsh(i+1,j+1),a),b)};
export const fbm=(x,y,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*vn(x*f,y*f);a*=.5;f*=2.03}return s};
export const R=46; // arena radius
export const BOULDERS=[[-17,9,4.2],[19,-13,5],[8,24,3.6],[-24,-18,4.6],[27,12,3.4],[-6,-29,3.8]];
const POOL=[10,-2,9,6];
export function ground(x,z){const r=Math.hypot(x,z),a=Math.atan2(z,x);let h=(fbm(x*.045+3,z*.045+7,3)-.5)*1.6+(fbm(x*.2,z*.2,2)-.5)*.35;
 const px=(x-POOL[0])/POOL[2],pz=(z-POOL[1])/POOL[3],pd=px*px+pz*pz;h-=T.smoothstep(1.25-pd,0,1)*.95;
 const edge=R+5*(fbm(Math.cos(a)*2.2+5,Math.sin(a)*2.2+5,3)-.5)*2;const t=Math.max(0,r-edge);
 if(t>0){const ridge=1-Math.abs(fbm(x*.06,z*.06,4)*2-1);h+=Math.pow(Math.min(t/7,1),1.6)*(13+ridge*10)+Math.min(Math.max(t-7,0),40)*(.9+ridge*1.2)+Math.floor((t+fbm(x*.1,z*.1,2)*6)/5)*1.2}
 return h}
// ---- textures ----
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
function rockTex(){const S=512,[c,x]=cv(S,S),[cn,xn]=cv(S,S),d=x.createImageData(S,S),hgt=new Float32Array(S*S);
 const tile=(u,v,f)=>{const a=fbm(u*f,v*f,5),b=fbm((u-1)*f,v*f,5),cc=fbm(u*f,(v-1)*f,5),e=fbm((u-1)*f,(v-1)*f,5);return T.lerp(T.lerp(a,b,u),T.lerp(cc,e,u),v)};
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const u=i/S,v=j/S;let n=tile(u,v,9),cr=1-Math.abs(tile(u,v,5)*2-1);cr=Math.pow(cr,6);let h=n*.75+tile(u,v,40)*.25-cr*.5;hgt[i+j*S]=h;const k=(i+j*S)*4,g=T.clamp(.34+h*.75,0,1)*255;d.data[k]=g;d.data[k+1]=g;d.data[k+2]=g;d.data[k+3]=255}
 x.putImageData(d,0,0);const dn=xn.createImageData(S,S);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const g=(a,b)=>hgt[((i+a+S)%S)+((j+b+S)%S)*S],dx=(g(1,0)-g(-1,0))*5,dy=(g(0,1)-g(0,-1))*5,l=Math.hypot(dx,dy,1),k=(i+j*S)*4;dn.data[k]=(-dx/l*.5+.5)*255;dn.data[k+1]=(-dy/l*.5+.5)*255;dn.data[k+2]=(1/l*.5+.5)*255;dn.data[k+3]=255}
 xn.putImageData(dn,0,0);const a=new THREE.CanvasTexture(c),b=new THREE.CanvasTexture(cn);for(const t of[a,b]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}a.colorSpace=THREE.SRGBColorSpace;return[a,b]}
function leafTex(kind){const[c,x]=cv(256,512);x.translate(128,500);const g=(a,b)=>{const gr=x.createLinearGradient(0,0,0,-490);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr};
 if(kind==='frond'){x.strokeStyle='#3d4a1c';x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(0,-490);x.stroke();for(let i=0;i<44;i++){const y=-20-i*10.6,l=(118*Math.sin(Math.PI*Math.pow(i/44,.7))+14)*(.85+Math.random()*.3);for(const s of[-1,1]){x.fillStyle=`hsl(${86+Math.random()*22},${42+Math.random()*16}%,${17+Math.random()*13}%)`;x.beginPath();x.moveTo(0,y);x.quadraticCurveTo(s*l*.5,y-16,s*l,y+10+Math.random()*14);x.quadraticCurveTo(s*l*.5,y+3,0,y+7);x.fill()}}}
 else if(kind==='fern'){for(let k=0;k<7;k++){x.save();x.rotate((k-3)*.3+(Math.random()-.5)*.1);const L=320+Math.random()*150;x.strokeStyle='#2c3c16';x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(22,-L*.5,0,-L);x.stroke();for(let i=0;i<30;i++){const t=i/30,y=-t*L,l=46*(1-t)+5;for(const s of[-1,1]){x.fillStyle=`hsl(${92+Math.random()*26},${40+Math.random()*18}%,${15+Math.random()*13}%)`;x.beginPath();x.ellipse(s*l*.5+22*Math.sin(t*3.1)*.5,y,l*.52,5,s*.5,0,7);x.fill()}}x.restore()}}
 else{x.fillStyle=g('#1f3a17','#3f6a25');x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-150,-90,-135,-360,0,-490);x.bezierCurveTo(135,-360,150,-90,0,0);x.fill();x.strokeStyle='rgba(150,180,90,.45)';x.lineWidth=4;x.beginPath();x.moveTo(0,0);x.lineTo(0,-470);x.stroke();x.lineWidth=1.6;for(let i=1;i<13;i++)for(const s of[-1,1]){x.beginPath();x.moveTo(0,-i*36);x.quadraticCurveTo(s*60,-i*36-30,s*105,-i*36-14);x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function softTex(){const[c,x]=cv(128,128),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
const NEAR='{float nd=length(vViewPosition);if(nd<7.&&(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)+.5)/4.>(nd-3.)/4.)discard;}\n#include <color_fragment>';
const sway=(m,amt)=>{m.onBeforeCompile=s=>{s.uniforms.uT=World.uT;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',NEAR);s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 wp0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 #else
 vec3 wp0=vec3(modelMatrix[3]);
 #endif
 float sw=uv.y*uv.y*${amt.toFixed(3)};transformed.x+=sin(uT*1.3+wp0.x*.7+wp0.z*.3+position.y)*sw;transformed.z+=cos(uT*1.1+wp0.z*.6+position.x*2.)*sw*.7;`)};return m};
export const MOODS=[
 {name:'Dawn mist',sky:[0xf2c9a0,0xa9b8b4,0x6f8a8e],fog:0xb9bfb2,dens:.0092,sun:0xffd2a0,sunI:3.0,dir:[-.55,.42,-.5],hemi:[0xd8dccf,0x3c4032,1.15],exp:.92,mist:.55,rain:0},
 {name:'Humid noon',sky:[0xdfe6df,0xb6c6c0,0x8aa39c],fog:0xb4c2b8,dens:.0088,sun:0xfff3dc,sunI:3.4,dir:[.25,.85,.3],hemi:[0xdde8e0,0x3d4633,1.3],exp:.9,mist:.4,rain:0},
 {name:'Jungle rain',sky:[0x8d9a98,0x6f7d7c,0x4c5958],fog:0x7c8986,dens:.0155,sun:0xbfd0d0,sunI:1.2,dir:[.3,.7,-.4],hemi:[0xaebcbc,0x2d332b,1.5],exp:1.14,mist:.7,rain:1},
 {name:'Red dusk',sky:[0xffa35e,0xb9766a,0x4d4a66],fog:0x9c7c70,dens:.0098,sun:0xff9a5c,sunI:2.6,dir:[.7,.22,.45],hemi:[0xc9a08c,0x33302c,1.35],exp:.95,mist:.5,rain:0},
 {name:'Moon night',sky:[0x35506e,0x1b2b40,0x0a111c],fog:0x1e2d3d,dens:.0118,sun:0x9fc4ff,sunI:2.3,dir:[-.4,.65,.5],hemi:[0x5b7696,0x121820,1.3],exp:1.24,mist:.5,rain:0},
 {name:'Thunder storm',sky:[0x56606a,0x333b44,0x14181d],fog:0x3a444c,dens:.016,sun:0xa9bccd,sunI:1.3,dir:[-.3,.75,-.4],hemi:[0x7e8e9c,0x1b2022,1.45],exp:1.22,mist:.8,rain:1,storm:1}];
export const World={uT:{value:0},
 build(scene,q,rend){const W=this;W.scene=scene;W.q=q;const[rt,rn]=rockTex();
  // sky
  W.skyU={cg:{value:new THREE.Color},c0:{value:new THREE.Color},c1:{value:new THREE.Color},c2:{value:new THREE.Color},sd:{value:new V3(0,1,0)},sc:{value:new THREE.Color},uT:W.uT,fl:{value:0}};
  W.sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:W.skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform vec3 c0,c1,c2,sd,sc,cg;uniform float uT,fl;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(c0,c1,smoothstep(0.,.3,y));c=mix(c,c2,smoothstep(.25,.95,y));float s=max(dot(v,sd),0.);c+=sc*(pow(s,6.)*.35+pow(s,60.)*.9);
   vec2 p=v.xz/(y+.25)*1.6+uT*.008;float cl=n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2;cl=smoothstep(.42,.8,cl);c=mix(c,mix(c0,vec3(1.),.25)*(.75+.4*s),cl*.6*smoothstep(0.,.2,y));c+=fl*vec3(.7,.8,1.)*(.4+cl);c=mix(c,cg,smoothstep(0.,-.22,v.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`}));W.sky.renderOrder=-10;scene.add(W.sky);W.envScene=new THREE.Scene;W.envScene.add(new THREE.Mesh(W.sky.geometry,W.sky.material));W.pm=new THREE.PMREMGenerator(rend);W.envT=0;
  W.hemi=new THREE.HemisphereLight(0xffffff,0x333333,1);scene.add(W.hemi);W.sun=new THREE.DirectionalLight(0xffffff,3);W.sun.castShadow=true;const sm=2048;W.sun.shadow.mapSize.set(sm,sm);Object.assign(W.sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:160});W.sun.shadow.bias=-.0006;W.sun.shadow.normalBias=.06;scene.add(W.sun,W.sun.target);
  scene.fog=new THREE.FogExp2(0xffffff,.012);
  // terrain
  const SEG=q>1?190:140,SZ=230,g=new THREE.PlaneGeometry(SZ,SZ,SEG,SEG);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,ground(x,z))}g.computeVertexNormals();const nn=g.attributes.normal,c=new THREE.Color;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),sl=nn.getY(i),m=fbm(x*.09+20,z*.09,3),moss=T.smoothstep(sl,.62,.93)*T.smoothstep(m,.38,.6),mud=T.smoothstep(sl,.9,.99)*T.smoothstep(.5-m,0,.14)*(y<1.5?1:0),wet=T.smoothstep(-.15-y,-.5,.2);
   c.setRGB(.36,.35,.33).lerp(new THREE.Color(.30,.24,.18),mud*.9).lerp(new THREE.Color(.20,.30,.11),moss*.85).multiplyScalar(.62+m*.7).lerp(new THREE.Color(.09,.09,.08),wet*.75);if(y>3){const k=T.smoothstep(y,3,9);c.lerp(new THREE.Color(.21,.215,.2).multiplyScalar(.6+.5*vn(y*.8+x*.04,z*.04)+.25*m),k*.85);if(sl>.8)c.lerp(new THREE.Color(.14,.22,.09),k*.5*T.smoothstep(m,.4,.6))}col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  W.rockMat=new THREE.MeshStandardMaterial({map:rt,normalMap:rn,normalScale:new THREE.Vector2(1.5,1.5),vertexColors:true,roughness:.86,metalness:0});rt.repeat.set(26,26);rn.repeat.set(26,26);
  W.uWet={value:0};W.rockMat.onBeforeCompile=s=>{s.uniforms.uWet=W.uWet;s.fragmentShader='uniform float uWet;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.3,.96,smoothstep(.2,.5,sampledDiffuseColor.g));roughnessFactor=mix(roughnessFactor,.18,(1.-smoothstep(.06,.2,vColor.g))*.8);roughnessFactor*=1.-.55*uWet;')};W.terrain=new THREE.Mesh(g,W.rockMat);W.terrain.receiveShadow=true;scene.add(W.terrain);
  // rocks
  const[rt2,rn2]=[rt.clone(),rn.clone()];rt2.repeat.set(2,2);rn2.repeat.set(2,2);rt2.needsUpdate=rn2.needsUpdate=true;W.boulderMat=new THREE.MeshStandardMaterial({map:rt2,normalMap:rn2,normalScale:new THREE.Vector2(1.6,1.6),vertexColors:true,roughness:.84});
  const rockGeo=(seed,det)=>{const rg=new THREE.IcosahedronGeometry(1,det),rp=rg.attributes.position,rc=new Float32Array(rp.count*3),v=new V3;for(let i=0;i<rp.count;i++){v.fromBufferAttribute(rp,i);const n=fbm(v.x*1.3+seed,v.y*1.3+v.z*1.7+seed,3),st=Math.round(v.y*3)/3;v.multiplyScalar(.72+n*.55).setY(v.y*.5+st*.22);rp.setXYZ(i,v.x,v.y,v.z);const mo=T.smoothstep(v.y,.1,.6)*T.smoothstep(fbm(v.x*2+seed,v.z*2,2),.4,.6),k=.55+n*.5;rc.set([T.lerp(.36,.2,mo)*k,T.lerp(.35,.31,mo)*k,T.lerp(.33,.12,mo)*k],i*3)}rg.setAttribute('color',new THREE.BufferAttribute(rc,3));rg.computeVertexNormals();return rg};
  W.rockGeo=rockGeo(4,2);W.solid=[];
  BOULDERS.forEach(([x,z,s],i)=>{const m=new THREE.Mesh(rockGeo(i*7+1,3),W.boulderMat);m.scale.set(s,s*(1.1+(i%3)*.25),s);m.position.set(x,ground(x,z)+s*.25,z);m.rotation.y=i*1.3;m.castShadow=m.receiveShadow=true;scene.add(m);W.solid.push({x,z,r:s*.82})});
  const rr=(()=>{let s=99;return()=>(s=(s*16807)%2147483647)/2147483647})();
  const sm2=new THREE.InstancedMesh(rockGeo(3,2),W.boulderMat,90),d=new THREE.Object3D;for(let i=0;i<90;i++){const a=rr()*6.283,far=i<55,r=far?R-5+rr()*8:6+rr()*(R-10),x=Math.cos(a)*r,z=Math.sin(a)*r,s=far?1.2+rr()*3.2:.25+rr()*.6;d.position.set(x,ground(x,z)+s*.15,z);d.scale.set(s,s*(.7+rr()*.7),s);d.rotation.set(rr()*.4,rr()*6,rr()*.4);d.updateMatrix();sm2.setMatrixAt(i,d.matrix)}sm2.castShadow=sm2.receiveShadow=true;scene.add(sm2);
  // plants
  const leafM=(tex,amt,col=0xffffff)=>sway(new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.62,color:col}),amt);
  const frond=leafTex('frond'),fern=leafTex('fern'),broad=leafTex('broad');
  const bent=(w,h,seg,droop,tilt)=>{const pg=new THREE.PlaneGeometry(w,h,2,seg);pg.translate(0,h/2,0);const pp=pg.attributes.position;for(let i=0;i<pp.count;i++){const y=pp.getY(i)/h,x=pp.getX(i);pp.setZ(i,-droop*h*y*y-Math.abs(x)*.25);pp.setY(i,pp.getY(i)*(1-.3*droop*y))}pg.rotateX(-tilt);pg.computeVertexNormals();return pg};
  const merge=gs=>{let n=0,ni=0;gs.forEach(g=>{n+=g.attributes.position.count;ni+=g.index.count});const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint32Array(ni);let o=0,oi=0;for(const g of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);for(let k=0;k<g.index.count;k++)I[oi++]=g.index.array[k]+o;o+=g.attributes.position.count}const m=new THREE.BufferGeometry;m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('uv',new THREE.BufferAttribute(U,2));m.setIndex(new THREE.BufferAttribute(I,1));return m};
  const crown=(n,w,h,droop,tilt,y)=>merge([...Array(n)].map((_,i)=>{const b=bent(w,h*(.8+rr()*.4),5,droop*(.7+rr()*.6),tilt+(i%2)*.35+rr()*.2);b.rotateY(i/n*6.283+rr()*.5);b.translate(0,y,0);return b}));
  const scatter=(geo,mat,n,pick,cast)=>{const im=new THREE.InstancedMesh(geo,mat,n);let k=0;for(let t=0;t<n*30&&k<n;t++){const a=pick();if(!a)continue;d.position.set(a[0],ground(a[0],a[1])-.05,a[1]);d.rotation.set(0,rr()*6.283,0);d.scale.setScalar(a[2]);d.updateMatrix();im.setMatrixAt(k++,d.matrix)}im.count=k;im.castShadow=!!cast;im.receiveShadow=true;scene.add(im);return im};
  const free=(x,z,pad)=>W.solid.every(s=>Math.hypot(x-s.x,z-s.z)>s.r+pad)&&ground(x,z)>-.15;
  const ring=(r0,r1,s0,s1)=>()=>{const a=rr()*6.283,r=r0+rr()*(r1-r0),x=Math.cos(a)*r,z=Math.sin(a)*r;return free(x,z,.5)?[x,z,s0+rr()*(s1-s0)]:null};
  const patch=(s0,s1)=>()=>{const a=rr()*6.283,r=Math.sqrt(rr())*(R+8),x=Math.cos(a)*r,z=Math.sin(a)*r;return free(x,z,.3)&&fbm(x*.09+20,z*.09,3)>.44?[x,z,s0+rr()*(s1-s0)]:null};
  const dens=q>1?1:.8;
  scatter(crown(7,.9,1.5,.55,.55,0),leafM(fern,.10),Math.round(520*dens),patch(.7,1.8));
  scatter(crown(5,1.1,1.7,.5,.35,0),leafM(broad,.07),Math.round(200*dens),patch(.6,1.5));
  scatter(crown(6,1.0,1.6,.5,.5,0),leafM(fern,.10,0xc9d9b0),Math.round(260*dens),ring(R-5,R+3.5,1.4,3.4));
  scatter(crown(5,1.3,2.2,.5,.3,0),leafM(broad,.06,0xd8e0c0),Math.round(120*dens),ring(R-5,R+3,1.6,3.2));
  scatter(crown(6,.5,1.0,.6,.35,0),leafM(fern,.12,0xb7c98f),Math.round(700*dens),()=>{const a=rr()*6.283,r=Math.sqrt(rr())*(R-1),x=Math.cos(a)*r,z=Math.sin(a)*r;return free(x,z,.2)&&fbm(x*.16+9,z*.16+4,2)>.47?[x,z,.35+rr()*.5]:null});
  // palms (breakable)
  const barkT=rt.clone();barkT.repeat.set(1,3);barkT.needsUpdate=true;W.trunkMat=new THREE.MeshStandardMaterial({map:barkT,color:0x6a5a48,roughness:.9});W.trunkMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',NEAR)};W.frondMat=leafM(frond,.16);
  W.palms=[];const palmN=q>1?30:20;for(let i=0;i<palmN*8&&W.palms.length<palmN;i++){const a=rr()*6.283,r=10+rr()*(R-11),x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z,2)||W.palms.some(p=>Math.hypot(p.x-x,p.z-z)<4.5))continue;
   const h=4.2+rr()*3.6,grp=new THREE.Group,tg=new THREE.CylinderGeometry(.16,.3,h,7,6);tg.translate(0,h/2,0);const tp=tg.attributes.position,lean=(rr()-.5)*1.4;for(let k=0;k<tp.count;k++){const y=tp.getY(k)/h;tp.setX(k,tp.getX(k)+lean*y*y)}tg.computeVertexNormals();
   const tr=new THREE.Mesh(tg,W.trunkMat);tr.castShadow=true;const cg=crown(11,1.0,3.0,.75,.95,0),cr=new THREE.Mesh(cg,W.frondMat);cr.position.set(lean,h-.05,0);cr.castShadow=true;grp.add(tr,cr);grp.position.set(x,ground(x,z)-.1,z);grp.rotation.y=rr()*6.283;scene.add(grp);W.palms.push({x,z,g:grp,h,fall:0,ax:new V3})}
  // big jungle trees on the rim
  const canM=sway(new THREE.MeshStandardMaterial({color:0x2c4420,roughness:.9,flatShading:true}),.0);const tm=new THREE.MeshStandardMaterial({color:0x4a4034,roughness:.95,map:barkT});
  const tgeo=new THREE.CylinderGeometry(.55,1.3,1,8,1);tgeo.translate(0,.5,0);const cgeo=new THREE.IcosahedronGeometry(1,1);{const cp=cgeo.attributes.position;for(let i=0;i<cp.count;i++){const k=.75+hsh(i*3,i)*.5;cp.setXYZ(i,cp.getX(i)*k,cp.getY(i)*k*.6,cp.getZ(i)*k)}cgeo.computeVertexNormals()}
  const nt=q>1?70:44,tI=new THREE.InstancedMesh(tgeo,tm,nt),cI=new THREE.InstancedMesh(cgeo,canM,nt*3);let ck=0;for(let i=0;i<nt;i++){const a=i/nt*6.283+rr()*.1,r=R+9+rr()*30,x=Math.cos(a)*r,z=Math.sin(a)*r,y=ground(x,z),h=16+rr()*16;d.position.set(x,y-1,z);d.rotation.set(0,rr()*6,(rr()-.5)*.12);d.scale.set(1+rr()*.6,h,1+rr()*.6);d.updateMatrix();tI.setMatrixAt(i,d.matrix);
   for(let k=0;k<3;k++){d.position.set(x+(rr()-.5)*7,y+h+(rr()-.3)*4,z+(rr()-.5)*7);d.scale.setScalar(5+rr()*5);d.rotation.set(0,rr()*6,0);d.updateMatrix();cI.setMatrixAt(ck++,d.matrix)}}scene.add(tI,cI);
  // hanging vines on cliffs
  const vg=new THREE.PlaneGeometry(1.6,1,1,4);vg.translate(0,-.5,0);const vI=new THREE.InstancedMesh(vg,leafM(fern,.05,0x9fb08a),q>1?120:70);for(let i=0;i<vI.count;i++){const a=rr()*6.283,r=R+7+rr()*10,x=Math.cos(a)*r,z=Math.sin(a)*r,y=ground(x,z);d.position.set(x,y+.5,z);d.rotation.set(0,-a+Math.PI/2+(rr()-.5),0);d.scale.set(2+rr()*2,5+rr()*9,1);d.updateMatrix();vI.setMatrixAt(i,d.matrix)}scene.add(vI);
  // water pool + waterfalls
  W.waterU={uT:W.uT,c:{value:new THREE.Color}};const wm=new THREE.MeshStandardMaterial({color:0x1d2a26,roughness:.035,metalness:.0,transparent:true,opacity:.88,envMapIntensity:1.5});wm.onBeforeCompile=s=>{s.uniforms.uT=W.uT;s.fragmentShader='uniform float uT;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','vec3 wpn=vec3(sin(vViewPosition.x*1.7+uT*1.3)*.022+sin(vViewPosition.z*3.1-uT*1.7)*.014,0.,cos(vViewPosition.x*2.3-uT)*.02);normal=normalize(normal+wpn);')};
  const wp=new THREE.Mesh(new THREE.CircleGeometry(15,40),wm);wp.rotation.x=-Math.PI/2;wp.position.set(POOL[0],-.52,POOL[1]);wp.receiveShadow=true;scene.add(wp);W.waterY=-.52;
  const[fc,fx]=cv(64,256);for(let i=0;i<260;i++){fx.fillStyle=`rgba(255,255,255,${.05+Math.random()*.3})`;fx.fillRect(Math.random()*64,Math.random()*256,1+Math.random()*2.5,20+Math.random()*70)}const ft=new THREE.CanvasTexture(fc);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;W.fallT=ft;
  W.soft=softTex();W.falls=[];for(const a of[2.25,5.35]){let r=R;while(ground(Math.cos(a)*r,Math.sin(a)*r)<9&&r<R+30)r+=.5;const x=Math.cos(a)*r,z=Math.sin(a)*r,top=ground(Math.cos(a)*(r+5),Math.sin(a)*(r+5)),h=Math.min(top,34);const f=new THREE.Mesh(new THREE.PlaneGeometry(4.5,h,1,1),new THREE.MeshBasicMaterial({map:ft,transparent:true,opacity:.75,depthWrite:false,color:0xdfeeee,fog:true}));f.position.set(Math.cos(a)*(r-1.2),h/2+.5,Math.sin(a)*(r-1.2));f.rotation.y=-a-Math.PI/2;scene.add(f);W.falls.push({x:f.position.x,z:f.position.z})}
  // mist sheets
  W.mistM=new THREE.SpriteMaterial({map:W.soft,transparent:true,opacity:.16,depthWrite:false,color:0xffffff,fog:false});W.mist=[];const nm=q>1?44:26;for(let i=0;i<nm;i++){const s=new THREE.Sprite(W.mistM),a=rr()*6.283,r=i<8?R+2:24+rr()*(R-16);if(i<4){const f=W.falls[i%2];s.position.set(f.x*.96,4+rr()*4,f.z*.96);s.scale.set(22,14,1)}else{s.position.set(Math.cos(a)*r,1.5+rr()*5,Math.sin(a)*r);const k=18+rr()*26;s.scale.set(k,k*.42,1)}s.userData={a,r,sp:(rr()-.5)*.02,y:s.position.y,ph:rr()*9,fx:i<4};scene.add(s);W.mist.push(s)}
  // light shafts
  W.shaftM=new THREE.MeshBasicMaterial({map:W.soft,transparent:true,opacity:.07,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});W.shafts=new THREE.Group;for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(9+rr()*8,90),W.shaftM);m.position.set((rr()-.5)*70,26,(rr()-.5)*70);m.userData.ph=rr()*9;W.shafts.add(m)}scene.add(W.shafts);
  // rain
  const RN=q>1?2600:1400,rp=new Float32Array(RN*6);W.rainSeed=new Float32Array(RN*3);for(let i=0;i<RN*3;i++)W.rainSeed[i]=rr();const rg=new THREE.BufferGeometry;rg.setAttribute('position',new THREE.BufferAttribute(rp,3));W.rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xcfdde2,transparent:true,opacity:.34,fog:false}));W.rain.frustumCulled=false;W.rain.visible=false;scene.add(W.rain);
  // birds + motes
  const bn=14,bp=new Float32Array(bn*9);W.birdG=new THREE.BufferGeometry;W.birdG.setAttribute('position',new THREE.BufferAttribute(bp,3));W.birds=new THREE.Mesh(W.birdG,new THREE.MeshBasicMaterial({color:0x14181a,side:THREE.DoubleSide,fog:true}));W.birds.frustumCulled=false;scene.add(W.birds);W.birdS=[...Array(bn)].map(()=>[rr()*6.283,24+rr()*22,26+rr()*16,.12+rr()*.12,rr()*9]);
  const mn=q>1?260:120,mp=new Float32Array(mn*3);for(let i=0;i<mn;i++)mp.set([(rr()-.5)*90,.5+rr()*12,(rr()-.5)*90],i*3);const mg=new THREE.BufferGeometry;mg.setAttribute('position',new THREE.BufferAttribute(mp,3));W.motes=new THREE.Points(mg,new THREE.PointsMaterial({map:W.soft,size:.22,transparent:true,opacity:.5,depthWrite:false,color:0xfff2c8,blending:THREE.AdditiveBlending}));scene.add(W.motes);
  W.flash=0;W.nextBolt=6;W.setMood(0,1)},
 hk:.5,bake(){const W=this;try{const fl=W.skyU.fl.value;W.skyU.fl.value=0;const rt=W.pm.fromScene(W.envScene,0,1,2000);W.skyU.fl.value=fl;W.scene.environment=rt.texture;W.scene.environmentIntensity=.85;if(W.envRT)W.envRT.dispose();W.envRT=rt}catch(e){W.noEnv=1;W.hk=1}},
 setMood(i,instant){const W=this;W.envDirty=1;W.envT=0;W.target=MOODS[i%MOODS.length];W.moodK=instant?1:0;if(instant||!W.from)W.from=W.target;else W.from=W.live;W.blend(instant?1:0)},
 blend(k){const W=this,a=W.from,b=W.target,c=(x,y)=>new THREE.Color(x).lerp(new THREE.Color(y),k),n=(x,y)=>x+(y-x)*k;
  const L=W.live={sky:[0,1,2].map(i=>c(a.sky[i],b.sky[i]).getHex()),fog:c(a.fog,b.fog).getHex(),dens:n(a.dens,b.dens),sun:c(a.sun,b.sun).getHex(),sunI:n(a.sunI,b.sunI),dir:[0,1,2].map(i=>n(a.dir[i],b.dir[i])),hemi:[c(a.hemi[0],b.hemi[0]).getHex(),c(a.hemi[1],b.hemi[1]).getHex(),n(a.hemi[2],b.hemi[2])],exp:n(a.exp,b.exp),mist:n(a.mist,b.mist),rain:n(a.rain,b.rain),storm:b.storm||0};
  W.skyU.cg.value.set(L.fog).multiplyScalar(.22);W.skyU.c0.value.set(L.sky[0]);W.skyU.c1.value.set(L.sky[1]);W.skyU.c2.value.set(L.sky[2]);W.skyU.sc.value.set(L.sun);W.sd=new V3(...L.dir).normalize();W.skyU.sd.value.copy(W.sd);
  W.scene.fog.color.set(L.fog);W.scene.fog.density=L.dens;W.sun.color.set(L.sun);W.sun.intensity=L.sunI;W.hemi.color.set(L.hemi[0]);W.hemi.groundColor.set(L.hemi[1]);W.hemi.intensity=L.hemi[2];
  W.mistM.color.set(L.fog).lerp(new THREE.Color(0xffffff),.35);W.mistM.opacity=.3*L.mist;W.shaftM.color.set(L.sun);W.shaftM.opacity=.085*Math.max(0,1-L.rain)*(L.sunI/3);W.rain.visible=L.rain>.05;W.rain.material.opacity=.34*L.rain;W.motes.material.opacity=.5*(1-L.rain);
  W.shafts.children.forEach(m=>{m.lookAt(m.position.clone().add(new V3(W.sd.z,0,-W.sd.x)));m.rotateOnWorldAxis(new V3(W.sd.z,0,-W.sd.x).normalize(),-Math.atan2(Math.hypot(W.sd.x,W.sd.z),W.sd.y))})},
 update(dt,t,focus,cam,rend){const W=this;W.uT.value=t;if(W.moodK<1){W.moodK=Math.min(1,W.moodK+dt/3.5);W.blend(W.moodK*W.moodK*(3-2*W.moodK))}
  const L=W.live;W.sun.position.copy(focus).addScaledVector(W.sd,70);W.sun.target.position.copy(focus);W.sky.position.copy(cam.position);
  // lightning
  W.flash=Math.max(0,W.flash-dt*3.2);let bolt=0;if(L.storm&&W.moodK>=1){W.nextBolt-=dt;if(W.nextBolt<0){W.nextBolt=5+Math.random()*9;W.flash=1;bolt=1}}const fl=W.flash*W.flash*(Math.sin(t*50)>-.3?1:.3);W.skyU.fl.value=fl;W.hemi.intensity=L.hemi[2]*W.hk+fl*5;W.uWet.value=L.rain;W.envT-=Math.max(dt,.016);if(W.envDirty&&W.envT<=0&&!W.noEnv){W.bake();W.envT=.45;W.envDirty=W.moodK<1}rend.toneMappingExposure=L.exp;
  W.fallT.offset.y=t*.9;for(const s of W.mist){const u=s.userData;if(!u.fx){u.a+=u.sp*dt;s.position.set(Math.cos(u.a)*u.r,u.y+Math.sin(t*.2+u.ph)*.8,Math.sin(u.a)*u.r)}}
  for(const m of W.shafts.children)m.material.opacity=W.shaftM.opacity;
  if(W.rain.visible){const p=W.rain.geometry.attributes.position,a=p.array,sd=W.rainSeed,n=sd.length/3;for(let i=0;i<n;i++){const x=focus.x+(sd[i*3]-.5)*70,z=focus.z+(sd[i*3+2]-.5)*70,y=26-((sd[i*3+1]*26+t*34)%26);a[i*6]=x;a[i*6+1]=y;a[i*6+2]=z;a[i*6+3]=x+.25;a[i*6+4]=y+1.1;a[i*6+5]=z}p.needsUpdate=true}
  const bp=W.birdG.attributes.position.array;W.birdS.forEach((b,i)=>{const a=b[0]+t*b[3],x=Math.cos(a)*b[2],z=Math.sin(a)*b[2],y=b[1]+Math.sin(t*.3+b[4])*3,fl2=Math.sin(t*7+b[4])*.5,tx=-Math.sin(a),tz=Math.cos(a);bp.set([x+tx*.5,y,z+tz*.5, x-tz*.9,y+fl2,z+tx*.9, x+tz*.9,y+fl2,z-tx*.9],i*9)});W.birdG.attributes.position.needsUpdate=true;
  for(const p of W.palms)if(p.fall>0&&p.fall<1){p.v=(p.v||.3)+dt*2.2;p.fall=Math.min(1,p.fall+dt*p.v);const e=p.fall*p.fall;p.g.quaternion.setFromAxisAngle(p.ax,e*1.47);if(p.fall>=1&&W.onCrash)W.onCrash(p)}
  return bolt},
 knock(p,dx,dz){if(p.fall>0)return false;p.fall=.001;p.ax.set(dz,0,-dx).normalize();return true}
};
