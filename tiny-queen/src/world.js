import * as T from 'three';
import {mergeGeometries as merge} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {R,smooth,clamp} from './util.js';
export const time={value:0}, qpos={value:new T.Vector3()};
export const WZ=-21, X=16, ZN=21, ZF=-18.6;
export const height=(x,z)=>(.38*Math.sin(x*.21+1)*Math.cos(z*.17)+.2*Math.sin(x*.4+z*.3))*smooth(-11.5,-6,z);
export const pathX=z=>3.4*Math.sin(z*.17)*smooth(-14,-4,z);
export const C=h=>new T.Color(h);
// merge helper: coloured part
export function part(g,col,m,extra){g=g.clone();if(m)g.applyMatrix4(m);const n=g.attributes.position.count,c=C(col),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');if(!g.index)g.setIndex([...Array(n).keys()]);extra?.(g,n);return g}
export const M=(x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
export {merge};
export function patch(mat,key,{vd='',vb='',fd='',fb='',fo='',u={}}){mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vd).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vb);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fd).replace('#include <color_fragment>','#include <color_fragment>\n'+fb).replace('#include <opaque_fragment>',fo+'\n#include <opaque_fragment>')};mat.customProgramCacheKey=()=>key;return mat}
export const rim=(c,p=3)=>`{float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),${p.toFixed(1)});outgoingLight+=vec3(${c})*rf;}`;
const wind=`{vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);wp=modelMatrix*wp;float hh=max(position.y,0.);float k=hh*hh*uAmp;
 float w=sin(uT*1.6+wp.x*.35+wp.z*.28)*.6+sin(uT*3.1+wp.x*.9)*.25;transformed.x+=w*k;transformed.z+=w*k*.5;
 vec2 d=wp.xz-uQ.xz;float l=length(d);float push=smoothstep(1.5,.2,l)*step(uQ.y,1.6)*hh*uPush;transformed.xz+=normalize(d+.001)*push;transformed.y-=push*.5;}`;
const windMat=(mat,key,amp,push)=>{patch(mat,key,{vd:'uniform float uT,uAmp,uPush;uniform vec3 uQ;',vb:wind,u:{uT:time,uQ:qpos,uAmp:{value:amp},uPush:{value:push}}});if(key!=='flower'){const o=mat.onBeforeCompile;mat.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')}}return mat};

export const LEVELS=[
 {name:'Sunny Garden',wall:'brick',H:4,top:'#4aa8ee',hor:'#d9f2c4',bok:'#fff7c0',g1:'#5fae2e',g2:'#93cf45',dirt:'#c89a62',grass:['#3f8f22','#a4dd4c'],sun:'#fff0cf',si:3.1,sky:'#cfeaff',gr:'#7da04a',hi:1.15,pet:['#ffffff','#ffd1e6','#ffe27a'],root:0},
 {name:'Strawberry Patch',wall:'wood',H:5,top:'#ff9fb0',hor:'#ffe9c9',bok:'#ffffff',g1:'#4f9a3c',g2:'#8fc95a',dirt:'#b9825a',grass:['#2f7f3a','#9fd860'],sun:'#ffe0b8',si:3,sky:'#ffe3e0',gr:'#7a9a50',hi:1.15,pet:['#ff7fa5','#ffffff','#ffb1c6'],root:2,wx:['#ffc2d8','#ffffff',1.1,60,1]},
 {name:'Maple Hollow',wall:'stone',H:5.8,top:'#f2a44a',hor:'#ffe3a8',bok:'#ffd27a',g1:'#7d7a34',g2:'#b9a24a',dirt:'#8a5c40',grass:['#a5461c','#f2b13c'],sun:'#ffd9a0',si:3,sky:'#ffe0b0',gr:'#a8672e',hi:1.05,pet:['#ff8a3c','#ffcf4d','#e8503a'],root:-3,boss:['#a8482a','#5c2a1c'],prop:'acorn',wx:['#e8622a','#ffc23a',1.5,85,1]},
 {name:'Sandcastle Shore',wall:'sand',H:5.8,top:'#2fa9e8',hor:'#d8f6ff',bok:'#ffffff',g1:'#e6c27e',g2:'#f7dfa4',dirt:'#c99c5e',grass:['#4f9a5a','#b8dd7a'],sun:'#fff0cf',si:2.5,sky:'#d6f2ff',gr:'#d9b878',hi:.85,pet:['#ff8f6b','#ffffff','#ffd84a'],root:3,prop:'star',bl:.08},
 {name:'Frosty Lawn',wall:'ice',H:6.2,top:'#6fb4ea',hor:'#eaf7ff',bok:'#ffffff',g1:'#cfe4f2',g2:'#f4fbff',dirt:'#a9c6dc',grass:['#6fa9bf','#e9fbff'],sun:'#ffeccf',si:2,sky:'#cfe4ff',gr:'#a9c3dc',hi:.62,pet:['#9ad4ff','#ffffff','#c9b8ff'],root:5,slip:1,prop:'snowman',bl:.05,wx:['#ffffff','#e4f4ff',1.8,50,0]},
 {name:'Candy Meadow',wall:'candy',H:6.6,top:'#8ed8f2',hor:'#ffd9ec',bok:'#ffffff',g1:'#5fcf9f',g2:'#9be8bd',dirt:'#f79fc0',grass:['#4cc49a','#d2ffdf'],sun:'#ffeed6',si:2.2,sky:'#ffe0f0',gr:'#9fe0c4',hi:.65,pet:['#ff8fc4','#ffe56b','#b79bff'],root:4,boss:['#ff5fa8','#7a3fc0'],prop:'lolly',jump:1.22,bl:.05},
 {name:'Rainy Pond',wall:'moss',H:7,top:'#5f86a6',hor:'#bcd6d8',bok:'#e8ffff',g1:'#3f8a5c',g2:'#6fb978',dirt:'#6f7f74',grass:['#23694a','#86d58a'],sun:'#e6f4ff',si:2.3,sky:'#cfe6ee',gr:'#5f8f78',hi:1.3,pet:['#ff9fce','#ffffff','#ffe27a'],root:-2,prop:'lily',wx:['#dff4ff','#ffffff',17,95,2]},
 {name:'Pumpkin Patch',wall:'wood',H:7.4,top:'#5a2f7a',hor:'#ff9a52',bok:'#ffd27a',g1:'#5c6a34',g2:'#8f8a3f',dirt:'#6a4538',grass:['#4a5a24','#c9b04a'],sun:'#ffb877',si:3,sky:'#d6a0e0',gr:'#7a6040',hi:1.2,pet:['#ff8a1f','#c79bff','#ffd84a'],root:-4,prop:'pumpkin',wx:['#ff8a2a','#ffd84a',.9,40,0]},
 {name:'Moonlight Moss',wall:'stone',H:7.8,night:1,top:'#0f1c4d',hor:'#3f5fa8',bok:'#9fe8ff',g1:'#24584f',g2:'#3f8a6c',dirt:'#4b4a78',grass:['#17484d','#63c79a'],sun:'#b9ccff',si:3.1,sky:'#9fb4ff',gr:'#3b7280',hi:1.7,pet:['#8ff0ff','#d8b3ff','#ffffff'],root:-5,bl:.42},
 {name:'Starlight Moon',wall:'crystal',H:8.5,night:1,top:'#140a3c',hor:'#7a4fc0',bok:'#ffb8f0',g1:'#6a5a9a',g2:'#9a86c8',dirt:'#4a3a78',grass:['#4a3aa0','#d08aff'],sun:'#ffe6ff',si:2.8,sky:'#c0a0ff',gr:'#5a4a90',hi:1.35,pet:['#ff9ff0','#8ff0ff','#fff2a8'],root:1,prop:'crystal',grav:11,boss:['#4f3fd0','#1d1650'],bl:.4,wx:['#ffffff','#ffc8ff',.5,34,0]}];

const lo=matchMedia('(pointer:coarse)').matches,S=lo?new T.SphereGeometry(1,8,5):new T.SphereGeometry(1,14,10),SP=new T.SphereGeometry(1,8,4),Sl=new T.SphereGeometry(1,lo?5:8,lo?4:6);
export function blade(w,h,bend,seg=4){const g=new T.PlaneGeometry(w,h,2,seg);g.translate(0,h/2,0);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const t=p.getY(i)/h,s=Math.pow(1-t,.6)*(.55+.45*Math.sin(Math.min(1,t*2.2)*1.57))+.02,x=p.getX(i);p.setX(i,x*s);p.setZ(i,bend*t*t*h+Math.abs(x)*.5*s);p.setY(i,h*(t-.18*bend*t*t));n.setXYZ(i,x*1.2,1,.35)}return g}
export function gradient(g,a,b,h){const p=g.attributes.position,c=new Float32Array(p.count*3),A=C(a),B=C(b),k=new T.Color();for(let i=0;i<p.count;i++){k.copy(A).lerp(B,clamp(p.getY(i)/h,0,1));c.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));g.deleteAttribute('uv');return g}
export function flowerGeo(pet){const a=[];const c=new T.QuadraticBezierCurve3(new T.Vector3(0,0,0),new T.Vector3(.12,1.4,0),new T.Vector3(0,2.6,.1));a.push(part(new T.TubeGeometry(c,5,.075,5),'#4f9a35'));
 for(const [y,r] of [[.7,0],[1.15,2.4]])a.push(part(SP,'#62b03d',M(Math.cos(r)*.42+.06,y,Math.sin(r)*.42,.46,.05,.18,0,-r,.45)));
 for(let i=0;i<11;i++){const r=i/11*6.283;a.push(part(SP,pet,M(Math.cos(r)*.55,2.66+(i%2)*.03,.1+Math.sin(r)*.55,.4,.07,.17,0,-r,.18)))}
 a.push(part(S,'#ffc62e',M(0,2.72,.1,.29,.17,.29)));for(let i=0;i<0;i++){const r=i*2.4,q=.07*Math.sqrt(i)+.02;a.push(part(Sl,'#f39a12',M(Math.cos(r)*q,2.86-.03*i*.4,.1+Math.sin(r)*q,.045)))}return merge(a)}
export function mushroomGeo(cap){const a=[part(new T.CylinderGeometry(.2,.3,.8,14),'#fff1d8',M(0,.4,0)),part(new T.SphereGeometry(1,22,12,0,6.3,0,1.6),cap,M(0,.68,0,.82,.62,.82)),part(new T.CylinderGeometry(.8,.35,.12,22),'#ffe2c0',M(0,.64,0))];
 for(const [r,t] of [[0,0],[.3,.75],[1.5,.8],[2.7,.7],[3.9,.82],[5.1,.72]])a.push(part(Sl,'#fff',M(Math.sin(t)*Math.cos(r)*.8,.68+Math.cos(t)*.61,Math.sin(t)*Math.sin(r)*.8,.13,.06,.13,Math.sin(r)*t,0,-Math.cos(r)*t)));return merge(a)}
const inst=(g,m,n,sh=true)=>{const o=new T.InstancedMesh(g,m,n);o.castShadow=sh;o.receiveShadow=true;o.frustumCulled=false;return o};
const vm=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.55,...o});

export function makeSky(){const u={top:{value:C('#fff')},hor:{value:C('#fff')},bok:{value:C('#fff')},night:{value:0},uT:time};
 const m=new T.Mesh(new T.SphereGeometry(140,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 top,hor,bok;uniform float night,uT;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 float layer(vec2 p,float s,float r){p*=s;vec2 i=floor(p),f=fract(p)-.5;float v=h(i);vec2 o=(vec2(h(i+7.),h(i+13.))-.5)*.5;float l=length(f-o);float R=r*(.5+.5*v);return (smoothstep(R,R-.05,l)*.6+smoothstep(R-.12,R,l)*smoothstep(R,R-.04,l)*.5)*step(.45,v)*(.75+.25*sin(uT*.6+v*20.));}
 void main(){vec3 n=normalize(d);float y=clamp(n.y,-.2,1.);vec3 c=mix(hor,top,smoothstep(-.02,.65,y));vec2 p=vec2(atan(n.x,-n.z)*2.4,n.y*2.6);float fade=smoothstep(.75,.0,abs(n.y-.1));
 c+=bok*(layer(p,2.2,.42)*.16+layer(p+3.7,4.3,.38)*.13)*fade;if(night>.5){float s=h(floor(p*42.));c+=vec3(.8,.9,1.)*step(.985,s)*smoothstep(.15,.5,n.y)*(.6+.4*sin(uT*2.+s*900.));float mo=length(p-vec2(.75,1.15));c=mix(c,vec3(1.,.97,.86),smoothstep(.2,.185,mo));c+=vec3(.5,.6,.9)*.35*exp(-mo*3.);}
 gl_FragColor=vec4(c*1.2,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));m.renderOrder=-1;m.frustumCulled=false;m.u=u;return m}

export function buildWorld(L,q,P){const g=new T.Group(),cols=[],shrooms=[],own=[];const add=o=>{g.add(o);own.push(o);return o};const O=new T.Object3D(),col=new T.Color();
 const set=(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(sx,sy,sz);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
 // ground
 const gg=new T.PlaneGeometry(120,110,150,140);gg.rotateX(-Math.PI/2);{const p=gg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=Math.max(0,Math.abs(x)-X-1);p.setY(i,height(x,z)+(z>-19?Math.min(3,e*e*.018):0))}gg.computeVertexNormals()}
 const gm=patch(new T.MeshStandardMaterial({roughness:.95}),'ground',{u:{a:{value:C(L.g1)},b:{value:C(L.g2)},dd:{value:C(L.dirt)}},vd:'varying vec3 vW;',vb:'vW=position;',
  fd:`varying vec3 vW;uniform vec3 a,b,dd;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}`,
  fb:`{vec2 p=vW.xz;float n=ns(p*.35)*.55+ns(p*1.3)*.3+ns(p*5.)*.15;vec3 c=mix(a,b,smoothstep(.25,.75,n));c*=.88+.24*ns(p*14.);float px=3.4*sin(p.y*.17)*smoothstep(-14.,-4.,p.y);float w=abs(p.x-px)+(ns(p*1.1)-.5)*1.5;float k=smoothstep(2.3,1.3,w)*step(-20.,p.y);
  float peb=smoothstep(.72,.8,ns(p*3.7));vec3 d2=dd*(.82+.3*ns(p*7.))+peb*.07;c=mix(c,d2,k*.9);diffuseColor.rgb=c;}`});
 const ground=add(new T.Mesh(gg,gm));ground.receiveShadow=true;
 {const far=add(new T.Mesh(new T.PlaneGeometry(700,700).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:C(L.g1).lerp(C(L.g2),.5),roughness:1})));far.position.y=-.75}
 // grass tufts
 const tb=[];for(let i=0;i<6;i++){const b=gradient(blade(.13,1,R(.25,.7)),L.grass[0],L.grass[1],1);b.applyMatrix4(M(R(-.12,.12),0,R(-.12,.12),1,R(.65,1.1),1,0,i*1.05+R(.5)));tb.push(b)}
 const tuft=merge(tb),NT=q?3600:1900,gr=add(inst(tuft,windMat(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'grass',.16,.75),NT,false));
 for(let i=0,t=0;i<NT&&t<60000;t++){let x=R(-32,32),z=R(-19,27);const in_=Math.abs(x)<X+1,pd=Math.abs(x-pathX(z));if(in_){const n=Math.sin(x*.55+2)*Math.sin(z*.48)+.5*Math.sin(x*1.3-z*.9);if(pd<2.4||n<.25||z<-15&&Math.abs(x)<5)continue}const e=Math.max(0,Math.abs(x)-X-1),s=in_?R(.35,.6):R(.8,1.5);set(gr,i,x,height(x,z)+Math.min(3,e*e*.018)-.03,z,s*1.2,s,s*1.2,0,R(6.3));gr.setColorAt(i,col.setScalar(R(.8,1.15)));i++}
 // giant blades
 const gb=gradient(blade(.9,1,.35,8),L.grass[0],L.grass[1],1),NB=q?300:170,big=add(inst(gb,windMat(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6}),'blade',.10,0),NB));
 for(let i=0;i<NB;i++){const back=i<NB*.28,sd=Math.random()<.5?-1:1,x=back?R(-34,34):sd*(X+2.2+R(0,13)),z=back?R(-34,-24.5):R(-19,15),e=back?0:Math.abs(x)-X-1,h=back?R(7,14):R(3.5,8.5);set(big,i,x,Math.min(3,e*e*.018)-.1,z,R(.7,1.3),h,h*.6,0,R(6.3));big.setColorAt(i,col.setScalar(R(.75,1.1)))}
 // flowers
 L.pet.forEach((p,k)=>{const n=13,f=add(inst(flowerGeo(p),windMat(vm({roughness:.5,emissive:L.night?C(p).multiplyScalar(.12):0}),'flower',.018,0),n));for(let i=0;i<n;i++){let x,z,s;if(i<3){do{x=R(-X+2,X-2);z=R(-10,14)}while(Math.abs(x-pathX(z))<3.4||cols.some(c=>Math.hypot(c.x-x,c.z-z)<4));s=R(.75,1.05);cols.push({x,z,r:.35})}else if(i<10){x=(i%2?1:-1)*R(X+1.8,X+9);z=R(-18,14);s=R(1.3,2.5)}else{x=R(-26,26);z=R(-30,-25);s=R(3.2,4.6)}const e=Math.max(0,Math.abs(x)-X-1);set(f,i,x,height(x,z)+(z>-19?Math.min(3,e*e*.018):0)-.05,z,s,s,s,R(-.1,.1),R(6.3),R(-.1,.1))}});
 // pebbles
 const pg=new T.SphereGeometry(1,20,14);{const p=pg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.12*Math.sin(x*3+y*2)+.08*Math.sin(z*4+1);p.setXYZ(i,x*k,y*k*.72,z*k)}pg.computeVertexNormals()}
 const pb=add(inst(pg,new T.MeshStandardMaterial({roughness:.75}),46));for(let i=0;i<46;i++){let x,z,s;if(i<5){do{x=R(-X+2,X-2);z=R(-11,15)}while(Math.abs(x-pathX(z))<3.6||cols.some(c=>Math.hypot(c.x-x,c.z-z)<4));s=R(.6,.95);cols.push({x,z,r:s*1.05})}else if(i<24){z=R(-18,20);x=(i%2?1:-1)*(X+R(1,2.4));s=R(.5,1.3)}else{z=R(-13,20);x=pathX(z)+(i%2?1:-1)*R(1.7,2.3);s=R(.08,.2)}set(pb,i,x,height(x,z)+s*.25,z,s,s,s,0,R(6.3));pb.setColorAt(i,col.set(L.night?'#6f7fb0':'#c9c0b4').multiplyScalar(R(.75,1.1)))}
 // mushrooms
 const mc=L.night?'#36c9d6':'#ef3f45',mg=mushroomGeo(mc),mm=vm({roughness:.35,emissive:L.night?C('#1c7f8a'):0,emissiveIntensity:.9});for(let i=0;i<3;i++){let x,z,t=0;do{x=R(-X+3,X-3);z=R(-9,13)}while(t++<99&&(Math.abs(x-pathX(z))<2.6||cols.some(c=>Math.hypot(c.x-x,c.z-z)<3)||shrooms.some(c=>Math.hypot(c.x-x,c.z-z)<8)));const m=new T.Mesh(mg,mm);m.position.set(x,height(x,z)-.04,z);m.castShadow=m.receiveShadow=true;g.add(m);shrooms.push({x,z,r:.95,m,sq:0,v:0});cols.push({x,z,r:0})}
 own.push(shrooms[0].m);
 const deco=add(inst(mg,mm,9));for(let i=0;i<9;i++){const s=R(1.4,3),x=(i%2?1:-1)*(X+R(3,7)),z=R(-17,12),e=Math.abs(x)-X-1;set(deco,i,x,Math.min(3,e*e*.018)-.1,z,s,s*1.15,s,0,R(6),R(-.12,.12))}
 // themed props
 if(L.prop){const pm=add(inst(P[L.prop](),vm({roughness:.4,emissive:L.prop==='crystal'?C('#6a2fff'):L.prop==='pumpkin'?C('#ff6a00'):0,emissiveIntensity:L.prop==='crystal'?.5:.12}),13));for(let i=0;i<13;i++){let x,z,s;if(i<4){do{x=R(-X+2,X-2);z=R(-11,13)}while(Math.abs(x-pathX(z))<3.2||cols.some(c=>Math.hypot(c.x-x,c.z-z)<(c.r?3.4:4.5)));s=R(.8,1.05);cols.push({x,z,r:L.prop==='lolly'?.3:L.prop==='lily'?0:.85*s})}else{x=(i%2?1:-1)*(X+R(1.6,6));z=R(-17,14);s=R(1.3,2.4)}const e=Math.max(0,Math.abs(x)-X-1);set(pm,i,x,height(x,z)+Math.min(3,e*e*.018)-.03,z,s,s,s,0,L.prop==='lily'||L.prop==='star'?R(6.3):R(-.6,.6))}}
 // wall
 const W={brick:{w:2.4,h:.8,c:['#c4553a','#d66a48','#b0452f','#de8158'],r:.8,cap:'#6fae3a'},wood:{w:1.55,h:0,c:['#d9a066','#c98d54','#e3b27a'],r:.75,cap:'#7dbb48'},stone:{w:2.9,h:1.16,c:['#b9ab9c','#a4988d','#cdbfae'],r:.85,cap:'#9a8a35'},ice:{w:3,h:1.34,c:['#a9defc','#c8ecff','#8fcdf6'],r:.12,cap:'#ffffff'},sand:{w:2.6,h:.97,c:['#efcf92','#e3bd78','#f7dca6'],r:.95,cap:'#fff0c4'},moss:{w:2.7,h:1,c:['#8fa39a','#7b938c','#a3b5a6'],r:.6,cap:'#4fa85a'},crystal:{w:3,h:1.22,c:['#a27bff','#c79bff','#7f6bf0'],r:.1,cap:'#e8d8ff'},candy:{w:2.4,h:1.09,c:['#ff86b4','#fff3f8','#8fe3cf','#ffd76a'],r:.18,cap:'#fffafc'}}[L.wall];
 const rows=W.h?Math.round(L.H/W.h):1,rh=L.H/rows,nx=Math.ceil(64/W.w),cl=L.night&&L.wall!=='crystal'?['#6573b8','#5663a3','#7785c9']:W.c;
 const bm=new T.MeshStandardMaterial({roughness:W.r,metalness:0,...(L.wall==='ice'||L.wall==='crystal'?{emissive:C(L.wall==='ice'?'#4aa3dd':'#7a3fff'),emissiveIntensity:L.wall==='ice'?.18:.45}:{})});if(!['ice','candy','crystal'].includes(L.wall))patch(bm,'brick',{vd:'varying vec3 vP;',vb:'vP=(instanceMatrix*vec4(position,1.)).xyz;',fd:'varying vec3 vP;float hs(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(hs(i),hs(i+e.yxx),f.x),mix(hs(i+e.xyx),hs(i+e.yyx),f.x),f.y),mix(mix(hs(i+e.xxy),hs(i+e.yxy),f.x),mix(hs(i+e.xyy),hs(i+e.yyy),f.x),f.y),f.z);}',
  fb:L.wall==='wood'?'diffuseColor.rgb*=.78+.4*ns(vP*vec3(9.,.9,5.))*(.7+.5*ns(vP*vec3(26.,1.6,9.)));':'diffuseColor.rgb*=.78+.22*ns(vP*2.4)+.2*ns(vP*11.);'}),bm.customProgramCacheKey=()=>'brick'+L.wall;
 const bg=new RoundedBoxGeometry(W.w*.965,rh*(W.h?.95:1),1.6,3,L.wall==='wood'?.12:.17),wl=add(inst(bg,bm,rows*nx));let k=0;for(let r=0;r<rows;r++)for(let i=0;i<nx;i++){const x=(i-nx/2+(r%2)*.5)*W.w,near=Math.abs(x)<3;set(wl,k,x,(r+.5)*rh+(W.h||near?0:R(-.3,.25)),WZ+R(-.09,.09),1,1,1,0,R(-.02,.02),near?0:R(-.012,.012));wl.setColorAt(k++,col.set(L.wall==='candy'?cl[(i+r*2)%4]:cl[Math.floor(R(cl.length))]).multiplyScalar(R(.92,1.08)))}
 const mort=new T.Mesh(new T.BoxGeometry(66,L.H-.1,1.25),new T.MeshStandardMaterial({color:L.wall==='ice'?'#e4f6ff':L.wall==='candy'?'#fff':L.night?'#39437a':'#8d7b6a',roughness:1}));mort.position.set(0,L.H/2-.05,WZ);mort.receiveShadow=true;add(mort);
 if(L.wall==='wood'){const rl=add(inst(new RoundedBoxGeometry(66,.55,.4,2,.1),bm,2));[.25,.78].forEach((f,i)=>{set(rl,i,0,L.H*f,WZ+.95,1,1,1);rl.setColorAt(i,col.set('#b87b45'))})}
 const cp=add(inst(S,new T.MeshStandardMaterial({color:L.night&&L.wall!=='crystal'?'#4fa08a':W.cap,roughness:.8}),130));for(let i=0;i<130;i++){const x=(i-65)*.5+R(-.2,.2),n=Math.abs(x)<2;set(cp,i,x,L.H-(n?.08:.02),WZ+R(-.35,.45),R(.35,.6),n?.12:R(.14,.34),R(.5,.9))}
 if(!['ice','candy','crystal','sand'].includes(L.wall)){const lf=add(inst(S,vm({vertexColors:false,roughness:.5}),260));let n=0;for(let v=0;v<20;v++){let x=(v%2?1:-1)*R(4.5,27),y=L.H+.1,dx=R(-.3,.3);const len=8+Math.floor(R(5));for(let j=0;j<13;j++){if(j<len&&y>.3){set(lf,n,x+R(-.25,.25),y,WZ+.95+R(.12),R(.2,.32),.05,R(.24,.36),1.1+R(-.3,.3),R(-.6,.6),R(-.6,.6));lf.setColorAt(n,col.set(L.grass[1]).lerp(C(L.grass[0]),R(.2,.9)))}else set(lf,n,0,-9,0,0,0,0);n++;x+=dx+R(-.15,.15);y-=R(.3,.5)}}}
 g.own=own;return {g,cols,shrooms,dispose(){own.forEach(o=>{if(o.geometry!==S)o.geometry.dispose();o.material.dispose();o.isInstancedMesh&&o.dispose()})}}}

export function pollen(n=110){const p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p.set([R(-18,18),R(.3,9),R(-18,18)],i*3);s[i]=R(1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('s',new T.BufferAttribute(s,1));
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:time,uQ:qpos,c:{value:C('#fff3b8')},pr:{value:1}},vertexShader:'attribute float s;uniform float uT,pr;uniform vec3 uQ;varying float a;void main(){vec3 p=position;p.x+=sin(uT*.4+s*30.)*1.2+uT*.25;p.y+=sin(uT*.6+s*50.)*.6;p.z+=cos(uT*.3+s*20.);p.xz=mod(p.xz-uQ.xz+18.,36.)-18.+uQ.xz;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=(30.+70.*s)*pr/-v.z;a=.25+.45*abs(sin(uT*1.3+s*40.));gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 c;varying float a;void main(){float l=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*smoothstep(.5,.05,l)*.7);}'}));m.frustumCulled=false;return m}
