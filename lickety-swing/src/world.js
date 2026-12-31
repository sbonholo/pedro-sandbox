import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ZONES} from './data.js';
import {U,env,blendZone,FU,FOGFN,HASH,SKY,SKU,waveTex,WAVE_L,refl,plantTex,padTex,pbr,G,skyAim,hull,halo} from './gfx.js';
import islG from '../art/isl_g.webp';
export {U,env,blendZone};
const C=h=>new THREE.Color(h), rnd=(a,b)=>a+Math.random()*(b-a);
function paint(g,fn){const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=fn(p.getX(i),p.getY(i),p.getZ(i),i);c.set(v,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
const NI=g=>g.index?g.toNonIndexed():g;
// one bent leaf, base at origin, growing up then drooping toward +x
export function leaf(len,wid,droop,seg=9,cs=4){const g=new THREE.PlaneGeometry(1,1,cs,seg);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const u=p.getY(i)+.5,v=p.getX(i)*2;uv.setXY(i,.25+v*.24,u);const w=Math.pow(Math.sin(Math.PI*Math.pow(u,.72)),.8)*wid;const a=droop*u;
  const r=len*u;p.setXYZ(i,Math.sin(a)*r-Math.abs(v)*w*.12,Math.cos(a)*r+Math.abs(v)*w*.14,v*w)}
  g.computeVertexNormals();const c=[];for(let i=0;i<p.count;i++){const v=Math.abs((i%(cs+1))/(cs/2)-1),u=1-Math.floor(i/(cs+1))/seg;const k=.6+.5*u-(v>.9?.05:0);c.push(k*(1+.1*u),k,k*(1-.1*u))}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
// tapered, knobbly stalk grown along a curve
function tube(cv,seg,r,rad,taper=.45,knots=0){const g=new THREE.TubeGeometry(cv,seg,r,rad),p=g.attributes.position,uv=g.attributes.uv,c=[],len=cv.getLength();for(let i=0;i<=seg;i++){const q=cv.getPointAt(i/seg),u=i/seg,k=(1-taper*u)*(1+(knots&&i%knots===0?.16:0));for(let j=0;j<=rad;j++){const n=i*(rad+1)+j;p.setXYZ(n,q.x+(p.getX(n)-q.x)*k,q.y+(p.getY(n)-q.y)*k,q.z+(p.getZ(n)-q.z)*k);uv.setXY(n,.52+.46*j/rad,u*len*.09/r*.35);const b=.55+.4*u;c.push(b,b,b*.92)}}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
function bush(n,len,wid,d0,d1){const a=[];for(let i=0;i<n;i++){const g=leaf(len*rnd(.65,1.1),wid*rnd(.8,1.15),rnd(d0,d1));g.rotateY(i/n*6.283+rnd(-.3,.3));a.push(NI(g))}return mergeGeometries(a)}
const P3=a=>new THREE.CatmullRomCurve3(a.map(v=>new THREE.Vector3(...v)));
function stalk(h,r,n,ll,lw){const cv=P3([0,.33,.66,1].map((u,i)=>[i?rnd(-2,2):0,h*u,i?rnd(-1,1):0]));const a=[NI(tube(cv,24,r,9,.45,4))];
  for(let i=0;i<n;i++){const u=(i+.8)/(n+.4),q=cv.getPoint(u),g=leaf(ll*rnd(.7,1.1)*(1.15-u*.35),lw*rnd(.8,1.15),rnd(1,1.9));g.rotateY(i*2.39996+rnd(-.2,.2));g.translate(q.x,q.y,q.z);a.push(NI(g))}
  // a vine that twists its way up
  const w=[];for(let i=0;i<=14;i++){const u=i/14*.72,q=cv.getPoint(u);w.push([q.x+Math.cos(i*1.35)*r*1.35,q.y,q.z+Math.sin(i*1.35)*r*1.35])}a.push(NI(tube(P3(w),44,r*.13,4,.5)));for(let i=1;i<14;i+=2){const l=leaf(1.5,.42,1.2,3,2);l.rotateY(-i*1.35);l.translate(...w[i]);a.push(NI(l))}
  return mergeGeometries(a)}
// fern: every frond is a curved spine with paired leaflets that shrink to the tip
function fern(n,len){const a=[];for(let i=0;i<n;i++){const y=i*2.39996,L=len*rnd(.75,1.1),dr=rnd(.9,1.35);for(let k=1;k<11;k++){const u=k/10.5,s=Math.sin(3.14*Math.pow(u,.6))*.95+.12;for(const d of[-1,1]){const g=leaf(L*.34*s,L*.05,.5,2,2);g.rotateZ(-.5);g.rotateY(d*1.2);const q=dr*u;g.translate(Math.sin(q)*L*u,Math.cos(q)*L*u*1.05,0);g.rotateY(y);a.push(NI(g))}}
  const sp=tube(P3([0,.3,.6,1].map(u=>[Math.sin(dr*u)*L*u,Math.cos(dr*u)*L*u*1.05,0])),7,.05,4,.7);sp.rotateY(y);a.push(NI(sp))}return mergeGeometries(a)}
function cattail(){const a=[];for(let i=0;i<9;i++){const g=leaf(rnd(4,6.4),.17,rnd(.06,.42),6,2);g.rotateY(i*2.4);a.push(NI(g))}for(let i=0;i<4;i++){const x=rnd(-.5,.5),z=rnd(-.4,.4),h=rnd(4.8,7),l=rnd(-.5,.5);a.push(NI(tube(P3([[x*.3,0,z*.3],[x*.6,h*.5,z*.6],[x+l,h,z]]),8,.055,5,.3)));const hd=paint(new THREE.CapsuleGeometry(.17,.95,4,9),()=>[.75,.3,.13]);const uv=hd.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,.52+.4*uv.getX(k),uv.getY(k)*3);hd.translate(x+l,h-.15,z);a.push(NI(hd))}return mergeGeometries(a)}
function tuft(){const a=[];for(let i=0;i<8;i++){const g=leaf(rnd(1.2,2.6),.11,rnd(.2,.95),3,2);g.rotateY(i*2.4);g.translate(rnd(-.5,.5),0,rnd(-.4,.4));a.push(NI(g))}return mergeGeometries(a)}
// fuzzy coat: thin shells pushed out along the normal and cut into strands (one mesh, one draw)
function furGeo(base,K=12){const a=[];for(let i=0;i<K;i++){const g=base.clone();g.setAttribute('sh',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i/(K-1)),1));a.push(g)}const m=mergeGeometries(a);m.userData.n=base.index.count;m.userData.K=K;return m}
function furMat(o){const m=new THREE.MeshStandardMaterial({roughness:1,alphaTest:.5,alphaToCoverage:true});m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU,{fl:{value:o.len},fa:{value:C(o.a)},fb:{value:C(o.b)},fs:{value:new THREE.Vector3(o.stripe||0,o.off||0,o.dens||13)}});
 s.vertexShader='attribute float sh;uniform float fl;varying float vSh;varying vec3 vBP;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*sh*fl;vSh=sh;vBP=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSh;varying vec3 vBP;uniform vec3 fa,fb,fs;\n'+HASH).replace('#include <map_fragment>',`vec3 fp=vBP*fs.z;float fr=h3(ivec3(floor(fp)));float r0=.8-vSh*.52;
  diffuseColor.a=vSh<.01?1.:(fr<vSh*.8+.06?0.:1.-smoothstep(r0-.12,r0+.12,length(fract(fp)-.5)));
  float sb=fs.x>0.?smoothstep(.44,.56,abs(fract(vBP.x*fs.x+fs.y)-.5)*2.):fr*.6;diffuseColor.rgb=mix(fa,fb,sb)*(.5+.6*vSh)*(.9+.2*fr);`)};m.customProgramCacheKey=()=>'fur';return m}
const beeFur=furGeo(new THREE.SphereGeometry(.76,22,14).scale(1.14,.96,.96)),beeHull=new THREE.SphereGeometry(.87,18,12).scale(1.13,.97,.97),mothFur=furGeo(new THREE.CapsuleGeometry(.4,.7,5,14)),mothHull=new THREE.CapsuleGeometry(.5,.7,5,12);
const beeFurM=furMat({len:.16,a:0xffc21a,b:0x2b1d14,stripe:1.9,off:.02}),mothFurM=furMat({len:.14,a:0xf8f0ff,b:0xc9b2ff});
function sway(m,amt,glow=.8){m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);s.uniforms.gl={value:glow};s.uniforms.sw={value:amt};s.vertexShader='uniform float uT,sw;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.2; float hh=max(0.,position.y); float gust=.65+.35*sin(uT*.35+ph*.3); transformed.x+=(sin(uT*1.3+ph+position.y*.12)+.35*sin(uT*3.1+ph*2.+position.z))*sw*hh*gust; transformed.y+=sin(uT*1.9+ph+position.x)*sw*.35*length(position.xz);`);
 // light shining through thin leaves from the sun behind them
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float gl;').replace('#include <opaque_fragment>',`vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float thin=step(vMapUv.x,.5);float tr=saturate(dot(-normal,sv)*.75+.25);tr*=tr;
 outgoingLight+=diffuseColor.rgb*uSunC*vec3(1.05,1.15,.55)*tr*gl*thin*(.38+.8*pow(saturate(dot(normalize(-vViewPosition),sv)),3.));
 #include <opaque_fragment>`).replace('#include <fog_pars_fragment>','').replace('#include <common>','#include <common>\n#include <fog_pars_fragment>')};m.customProgramCacheKey=()=>'veg';return m}
// instances that wrap around the camera so the garden never ends
class Scatter{constructor(sc,geo,mat,n,W,f){this.W=W;this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.it=[];this.o=new THREE.Object3D();for(let i=0;i<n;i++){const t=f(i,(i+rnd(.15,.85))/n*W-W/2);this.it.push(t)}for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[this.it[i],this.it[j]]=[this.it[j],this.it[i]]}for(let i=0;i<n;i++){this.put(i);if(this.it[i].c)this.m.setColorAt(i,this.it[i].c)}this.n=n;sc.add(this.m)}
 put(i){const t=this.it[i],o=this.o;o.position.set(t.x,t.y,t.z);o.rotation.set(t.rx||0,t.ry||0,t.rz||0);o.scale.setScalar(t.s);if(t.sy)o.scale.y=t.sy;o.updateMatrix();this.m.setMatrixAt(i,o.matrix);this.m.instanceMatrix.needsUpdate=true}
 update(cx){for(let i=0;i<this.it.length;i++){const t=this.it[i];let k=0;while(t.x<cx-this.W/2){t.x+=this.W;k=1}while(t.x>cx+this.W/2){t.x-=this.W;k=1}if(k)this.put(i)}}}
export class World{
 constructor(sc){
  this.sc=sc;sc.fog=new THREE.Fog(env.fog,34,150);
  this.hemi=new THREE.HemisphereLight(0xffffff,0x335544,1.5);this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);const c=this.sun.shadow.camera;c.left=c.bottom=-17;c.right=c.top=17;c.near=1;c.far=70;this.sun.shadow.bias=-.0008;this.sun.shadow.normalBias=.04;sc.add(this.hemi,this.sun,this.sun.target);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:SKU,
   vertexShader:'varying vec3 d;void main(){d=normalize(position);vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
   fragmentShader:`varying vec3 d;${HASH}${SKY}void main(){gl_FragColor=vec4(sky(normalize(d),5.),1.);}`}));this.sky.renderOrder=5;this.sky.frustumCulled=false;sc.add(this.sky);
  this.rip=Array.from({length:8},()=>new THREE.Vector4(0,0,-99,1));this.ri=0;this.rj=0;
  // water: wave-spectrum surface with mirror reflections
  const wg=new THREE.PlaneGeometry(1,1,96,72).rotateX(-Math.PI/2);{const p=wg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)*2,z=p.getZ(i)+.5;p.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),1.5)*210,0,30-Math.pow(1-z,1.7)*190)}}
  this.water=new THREE.Mesh(wg,new THREE.ShaderMaterial({uniforms:{...SKU,...FU,w:{value:env.water},sh:{value:env.shallow},lt:{value:env.light},r:{value:this.rip},fx:{value:0},fy:{value:5},wv:{value:waveTex},rf:refl.tex,rm:refl.m,ro:refl.on,bed:{value:1}},
   vertexShader:`uniform sampler2D wv;varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);float h=texture2D(wv,w.xz/${WAVE_L.toFixed(1)}).x+texture2D(wv,w.zx/71.+.3).x*2.;w.y+=clamp(h,-1.,1.)*mix(.03,.4,smoothstep(-24.,-60.,w.z));p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 p;uniform float fx,fy,ro,bed;uniform vec3 w,sh,lt;uniform vec4 r[8];uniform sampler2D wv,rf;uniform mat4 rm;${HASH}${SKY}${FOGFN}
   vec2 cell(vec2 q){vec2 i=floor(q),f=q-i;float a=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));ivec3 k=ivec3(ivec2(i+g),1);float h=h3(k);vec2 o=g+.15+.7*vec2(h,h3(k+ivec3(0,0,7)))-f;float d=dot(o,o);if(d<a){a=d;id=h;}}return vec2(sqrt(a),id);}
   void main(){vec3 V=cameraPosition-p;float ds=length(V);V/=ds;float fd=exp(-ds*.013);
   vec4 a1=texture2D(wv,p.xz/${WAVE_L.toFixed(1)}),a2=texture2D(wv,mat2(.8,.6,-.6,.8)*p.xz/9.3+.37),a3=texture2D(wv,mat2(.6,-.8,.8,.6)*p.xz/3.7+.61);
   vec2 n=a1.yz*.55+a2.yz*.42*fd+a3.yz*.3*fd*fd;float rg=0.;
   for(int i=0;i<8;i++){float a=t-r[i].z;if(a<2.6&&a>0.){float d=distance(p.xz,r[i].xy);float q=d-a*6.;float k=exp(-q*q*1.3)*(1.-a/2.6)*r[i].w;rg+=k;n+=normalize(p.xz-r[i].xy+.001)*k*.55*sin(q*3.);}}
   vec3 N=normalize(vec3(-n.x,1.,-n.y));float nv=max(dot(N,V),0.);float f=.07+.93*pow(1.-nv,2.8);vec3 R=reflect(-V,N);R.y=abs(R.y);
   // mirror picture of the garden, bent by the waves; sky and clouds where nothing is reflected
   vec3 rl=sky(normalize(R),0.);if(ro>.5){vec4 q=rm*vec4(p.x+N.x*3.2,0.,p.z+N.z*4.2,1.);vec2 uv=q.xy/q.w;vec4 m=texture2D(rf,uv);vec2 e=smoothstep(vec2(0.),vec2(.04),uv)*smoothstep(vec2(0.),vec2(.04),1.-uv);rl=mix(rl,m.rgb/max(m.a,.001),clamp(m.a,0.,1.)*e.x*e.y);}
   // looking down into the pond: depth colour, pebbles and moving light
   float de=ns(p.xz*.045+3.)*.65+ns(p.xz*.12)*.35;float dp=.7+2.6*de;vec3 rfv=refract(-V,N,.75);vec2 bp=p.xz+rfv.xz/max(-rfv.y,.2)*dp;vec3 k=mix(sh,w,smoothstep(.25,.75,de));
   float ca=0.;if(bed>.5&&ds<70.){vec2 c1=cell(bp*.95);float pb=smoothstep(.62,.2,c1.x);vec3 st=mix(w*.9,mix(sh,lt,.16),.3+.6*c1.y)*(.5+.7*pb);ca=pow(1.-abs(ns(bp*.75+vec2(t*.32,a1.y))-ns(bp*.75-vec2(a1.z,t*.28)+8.)),10.);st+=mix(sh,lt,.35)*ca*.4;float vis=exp(-dp*.62)*fd;k=mix(k,st,min(1.,vis*1.2));}
   else{ca=pow(1.-abs(ns(p.xz*.8+t*.35)-ns(p.xz*.8-t*.3+8.)),9.);k+=sh*ca*.2*fd;}
   k+=sh*clamp(a1.x*2.2+.1,0.,.5)*.35*pow(max(dot(-V,sd),0.),2.)*3.;
   float shd=smoothstep(1.9,.4,length((p.xz-vec2(fx,0.))*vec2(1.,1.35)))*smoothstep(22.,2.,fy)*.45;k*=1.-shd;
   k=mix(k,rl,clamp(f,0.,.9));
   vec3 H=normalize(V+sd),Ng=normalize(N+vec3(-a3.y,0.,-a3.z)*.75*fd+vec3(-a2.z,0.,a2.y)*.3);float nh=max(dot(Ng,H),0.);k+=s*(pow(nh,1600.)*3.2*fd+pow(nh,90.)*.1);
   float fo=rg*smoothstep(.25,.8,ns(p.xz*3.+t*.4)+rg*.4);k=mix(k,vec3(1.)*.92,clamp(fo*.6,0.,.6));k+=rg*.18*c;
   gl_FragColor=vec4(fogMix(k,p),1.);}`}));this.water.frustumCulled=false;sc.add(this.water);
  // fractal islets: ridged noise, six layers deep, rising out of the water here and there; endless because the shape comes from world position
  const tg=new THREE.PlaneGeometry(1,1,150,38).rotateX(-Math.PI/2);{const p=tg.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*390,0,-34-Math.pow(.5-p.getZ(i),1.35)*165)}
  this.hills=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:{...FU,a:{value:env.far},g2:{value:env.leaf2},am:{value:env.amb},lt:{value:env.light},li:{value:1}},
   vertexShader:HASH+`varying vec3 p,nn;varying float rk;float H(vec2 q){float s=.5,f=.021,v=0.,w=1.;vec2 o=q;for(int i=0;i<6;i++){float n=1.-abs(ns(o*f+float(i)*7.3)*2.-1.);n*=n*w;w=clamp(n*1.7,0.,1.);v+=n*s;s*=.5;f*=2.03;}
    float a=smoothstep(-40.,-62.,q.y),m=smoothstep(.52,.8,ns(q*.014+3.7)+.1*smoothstep(-70.,-170.,q.y));return -2.6+a*m*(3.4+v*7.5);}
    void main(){vec4 w=modelMatrix*vec4(position,1.);float h=H(w.xz),e=1.3;nn=normalize(vec3(h-H(w.xz+vec2(e,0.)),e,h-H(w.xz+vec2(0.,e))));w.y=h;p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:HASH+`varying vec3 p,nn;uniform vec3 a,g2,am,lt;uniform float li;${FOGFN}void main(){float n=ns(p.xz*.55)*.5+ns(p.xz*1.7+p.y)*.3+ns(p.xz*4.3)*.2;vec3 N=normalize(nn+vec3(n-.5,0.,ns(p.xz*1.1+9.)-.5)*.7);float sl=smoothstep(.62,.88,N.y+(n-.5)*.25);
    vec3 gr=mix(g2,a,.45+.5*n),ro=mix(a,vec3(.55,.5,.5),.5)*(.55+.35*sin(p.y*2.2+n*5.)*.4+.25*n);vec3 k=mix(ro,gr,sl);float d=max(dot(N,normalize(vec3(.45,.75,.5))),0.),b=pow(max(dot(N,uSun),0.),1.5);
    k=k*(am*.5+lt*d*li+uSunC*b*.8);gl_FragColor=vec4(fogMix(k,p),1.);}`}));this.hills.frustumCulled=false;sc.add(this.hills);
  const S=THREE.MeshStandardMaterial,vc=pbr(plantTex,{vertexColors:true,side:2,roughness:1,normalScale:new THREE.Vector2(.9,.9)});
  this.mL=sway(new S({...vc}),.012,1.);this.mL2=sway(new S({...vc}),.01,.9);this.mR=sway(new S({...vc}),.03,1.);this.mFg=sway(new S({...vc}),.03,.35);this.mC=sway(new S({...vc}),.022,.8);
  const tint=()=>{const v=rnd(.78,1.18);return new THREE.Color(v*rnd(.92,1.08),v,v*rnd(.9,1.1))};
  this.sets=[
   new Scatter(sc,stalk(44,.7,9,11,2.4),this.mL2,8,230,(i,x)=>({x,y:-1,z:rnd(-70,-40),s:rnd(.8,1.25),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,stalk(36,.45,8,8,1.9),this.mL,7,150,(i,x)=>({x,y:-1,z:rnd(-34,-18),s:rnd(.8,1.15),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,bush(9,9,1.5,.35,1.5),this.mL,16,170,(i,x)=>({x,y:-.6,z:rnd(-36,-13),s:rnd(.6,1.25),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,bush(8,5,.32,.05,.6),this.mR,26,130,(i,x)=>({x,y:-.4,z:rnd(-16,-7),s:rnd(.7,1.25),ry:rnd(0,6),c:tint()})),
   this.front=new Scatter(sc,bush(7,4.2,.4,.2,1.1),this.mFg,7,95,(i,x)=>({x,y:-.8,z:rnd(9,13),s:rnd(.7,1),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,fern(7,6.4),this.mL,12,150,(i,x)=>({x,y:-.5,z:rnd(-34,-15),s:rnd(.7,1.3),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,cattail(),this.mC,18,140,(i,x)=>({x,y:-.4,z:rnd(-21,-8),s:rnd(.75,1.15),ry:rnd(0,6),c:tint()})),
   new Scatter(sc,tuft(),this.mR,70,150,(i,x)=>({x,y:-.25,z:rnd(-38,-9),s:rnd(.7,1.5),ry:rnd(0,6),c:tint()})),
  ];
  // mushrooms with glowing spots
  const cap=paint(NI(new THREE.LatheGeometry([[2.45,6.2],[2.68,6.24],[2.7,6.45],[2.5,6.95],[2.05,7.5],[1.4,7.95],[.7,8.2],[0,8.28]].map(a=>new THREE.Vector2(...a)),36)),(x,y)=>{const k=.8+.12*(y-6.2),m=.94+.1*Math.sin(Math.atan2(y,x)*9);return[k*m,(.16+.1*(y-6))*m,.3*m]});
  const st=paint(NI(new THREE.CylinderGeometry(.42,.7,6.8,14).translate(0,3.2,0)),()=>[1,.94,.84]);const gl=paint(NI(new THREE.CylinderGeometry(2.6,.5,.75,72,1,true).translate(0,5.88,0)),(x,y,z)=>{const k=.62+.38*Math.abs(Math.sin(Math.atan2(z,x)*18));return[k,k*.8,k*.7]});const sk=paint(NI(new THREE.CylinderGeometry(.5,1.05,.5,22,1,true).translate(0,4.7,0)),()=>[1,.9,.8]);
  const dots=[];for(let i=0;i<9;i++){const a=i*2.4,e=.25+(i%3)*.38,g=new THREE.SphereGeometry(.34-(i%3)*.05,10,8).scale(1,.5,1).translate(Math.sin(e)*Math.cos(a)*2.6,6.42+Math.cos(e)*1.88,Math.sin(e)*Math.sin(a)*2.6);dots.push(paint(NI(g),()=>[1.6,1.5,1.2]))}
  const mg=mergeGeometries([cap,st,gl,sk,...dots]);this.mM=new THREE.MeshPhysicalMaterial({vertexColors:true,side:2,roughness:.42,clearcoat:.55,clearcoatRoughness:.3,emissive:0xffffff,emissiveIntensity:0});this.mM.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb*smoothstep(1.,1.4,vColor.r)+vColor.rgb*.18;')};
  this.sets.push(new Scatter(sc,mg,this.mM,12,170,(i,x)=>({x,y:-.6,z:rnd(-30,-11),s:rnd(.5,1.35),ry:rnd(0,6),rz:rnd(-.1,.1),c:C([0xffffff,0xffc7ee,0xc9d6ff][i%3])})));
  // background lily pads
  this.mP=new S(pbr(padTex,{vertexColors:true,roughness:1,side:2,normalScale:new THREE.Vector2(.8,.8)}));this.padGeo=padGeo();
  this.sets.push(new Scatter(sc,this.padGeo,this.mP,34,150,(i,x)=>({x,y:.09+i*.001,z:i%5?rnd(-26,-4.5):rnd(4.5,9),s:rnd(.7,2.1),ry:rnd(0,6),c:tint()})));
  this.lotus=lotusGeo();this.mLo=new S({vertexColors:true,roughness:.5,side:2,normalMap:plantTex.normalMap,normalScale:new THREE.Vector2(.5,.5),emissive:0xffffff,emissiveIntensity:.1});
  this.sets.push(new Scatter(sc,this.lotus,this.mLo,13,150,(i,x)=>({x,y:.15,z:rnd(-22,-5),s:rnd(.8,1.5),ry:rnd(0,6),c:C([0xffffff,0xffb7dd,0xfff0b8][i%3])})));
  // floating motes / fireflies
  const n=130,pp=new Float32Array(n*3),se=new Float32Array(n);for(let i=0;i<n;i++){pp.set([rnd(0,90),rnd(.5,26),rnd(-26,9)],i*3);se[i]=Math.random()}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('se',new THREE.BufferAttribute(se,1));
  this.motes=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:2,uniforms:{t:U.time,cx:{value:0},c:{value:C(0xffe9a0)},k:{value:.5},px:{value:1}},vertexShader:'attribute float se;uniform float t,cx,px;varying float a;void main(){vec3 p=position;p.x=mod(p.x+sin(t*.4+se*40.)*2.+t*(se-.5)-cx+45.,90.)-45.+cx;p.y+=sin(t*.7+se*70.)*1.2;a=.35+.65*pow(.5+.5*sin(t*(1.+se*2.)+se*50.),2.);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*(3.+5.*se)*34./-v.z;}',fragmentShader:'uniform vec3 c;uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*1.6,smoothstep(.5,.0,d)*a*k);}'}));this.motes.frustumCulled=false;sc.add(this.motes);
 // far-off floating islands (Sky Archer's), bobbing slowly above the cloud line
 const it=new THREE.TextureLoader().load(islG);it.colorSpace=THREE.SRGBColorSpace;it.minFilter=THREE.LinearFilter;it.generateMipmaps=false;
 this.mI=new THREE.ShaderMaterial({alphaToCoverage:true,uniforms:{...FU,map:{value:it},tint:{value:C(0xffffff)}},
  vertexShader:'uniform float uT;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);w.y+=sin(uT*.3+w.x*.07)*.8;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D map;uniform vec3 tint,uFog;varying vec2 vU;varying vec3 vW;void main(){vec4 k=texture2D(map,vU);if(k.a<.3)discard;float d=length(vW-cameraPosition);gl_FragColor=vec4(mix(k.rgb*tint,uFog,clamp((d-80.)/300.,0.,.6)),smoothstep(.3,.7,k.a));}'});
 this.isl=[[2,2,311,314],[316,2,254,240],[2,318,363,240],[368,318,252,233],[316,2,254,240],[2,318,363,240],[2,2,311,314],[368,318,252,233]].map(([x,y,w,h],i,a)=>{const g=new THREE.PlaneGeometry(w/311,h/311),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(x+u.getX(k)*w)/622,1-(y+(1-u.getY(k))*h)/560);
  const m=new THREE.Mesh(g,this.mI),s=rnd(15,28)*(i%3?1:1.3);m.scale.setScalar(s);m.position.set((i+rnd(.1,.9))/a.length*560-280,rnd(17,33)+s*.42+(i%2)*13,-rnd(150,250));m.frustumCulled=false;sc.add(m);return m});
 G.hide.push(this.water,this.sky,this.motes,this.front.m)}
 ripple(x,z=0){this.rip[this.ri++%5].set(x,z,U.time.value,1)}
 drip(x,z,k=.35){this.rip[5+this.rj++%3].set(x,z,U.time.value,k)}
 quality(q){for(const g of[beeFur,mothFur])g.setDrawRange(0,g.userData.n*Math.min(q.fur,g.userData.K));for(const s of this.sets)s.m.count=Math.max(5,Math.round(s.n*q.plants));this.front.m.count=q.plants<.7?4:7;this.water.material.uniforms.bed.value=q.bed;const m=this.sun.shadow;if(m.mapSize.x!==q.shadow){m.mapSize.set(q.shadow,q.shadow);m.map?.dispose();m.map=null}}
 update(cx,cam,fx,fy){
  this.sky.position.copy(cam.position);this.hills.position.x=Math.round(cx/2.6)*2.6;this.hills.material.uniforms.li.value=env.li*.36;skyAim(Math.min(1,Math.max(0,(1.25-cam.aspect)/.8)));
  this.mI.uniforms.tint.value.copy(env.light).lerp(_w,.45).multiplyScalar(1-.42*env.star);for(const m of this.isl){while(m.position.x<cx-280)m.position.x+=560;while(m.position.x>cx+280)m.position.x-=560}
  this.water.position.x=cx;const w=this.water.material.uniforms;w.fx.value=fx;w.fy.value=fy;
  this.hemi.color.copy(env.amb);this.hemi.groundColor.copy(env.shallow).multiplyScalar(.6);this.hemi.intensity=env.ai*.62;this.sun.color.copy(env.light);this.sun.intensity=env.li;
  this.sun.position.set(fx+12,30,16);this.sun.target.position.set(fx+3,5,0);
  this.mL.color.copy(env.leaf);this.mL2.color.copy(env.leaf2);this.mC.color.copy(env.leaf).lerp(env.leaf2,.4);this.mR.color.copy(env.leaf).lerp(env.shallow,.35);this.mFg.color.copy(env.leaf2).multiplyScalar(.45);
  this.mP.color.copy(env.leaf).lerp(_g,.35);this.mM.emissiveIntensity=.12+env.star*1.1;this.motes.material.uniforms.cx.value=cx;this.motes.material.uniforms.k.value=.4+env.star*.6;
  for(const s of this.sets)s.update(cx);
 }
}
const _g=C(0x5fd86a),_w=C(0xffffff);
export function padGeo(){const g=new THREE.CircleGeometry(1,40,.22,5.84).rotateX(-Math.PI/2);const p=g.attributes.position;const q=new THREE.RingGeometry(.02,1,40,5,.22,5.84).rotateX(-Math.PI/2);const pp=q.attributes.position,c=[];for(let i=0;i<pp.count;i++){const x=pp.getX(i),z=pp.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);pp.setY(i,r>.9?.09:.015+.02*Math.sin(a*9)*r);const v=Math.abs(Math.sin(a*6));const k=(v<.16?1.3:.92)+(r>.9?.25:0)-r*.1;c.push(k,k,k*.95)}q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));q.computeVertexNormals();return q}
function lotusGeo(){const a=[];for(let r=0;r<3;r++)for(let i=0;i<8;i++){const g=leaf(1.15-r*.2,.3,.95-r*.42,5);const p=g.attributes.position,c=[];for(let k=0;k<p.count;k++){const u=Math.min(1,p.getY(k)/.9);c.push(1,.62+.38*(1-u),.78+.2*(1-u))}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.rotateY(i/8*6.283+r*.4);a.push(NI(g))}
 a.push(paint(NI(new THREE.SphereGeometry(.22,10,8).translate(0,.2,0)),()=>[1.3,1,.25]));return mergeGeometries(a)}
// flower lantern the tongue sticks to
export function makeAnchor(kind){
 const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,col={bloom:0xff6fa5,moth:0x8f7bff,brittle:0xc98a4a,boost:0xffc531}[kind];
 const body=new THREE.Group();g.add(body);g.userData.body=body;
 if(kind==='moth'){const b=new THREE.Mesh(mothFur,mothFurM);b.rotation.z=1.57;b.castShadow=true;body.add(b);hull(b,1,mothHull);
  const wm=new S({color:0xb79bff,side:2,roughness:.5,emissive:0x6a3fff,emissiveIntensity:.5});g.userData.w=[-1,1].map(d=>{const h=new THREE.Group();const a=leaf(2.6,.95,.2,6);a.rotateY(1.57);const w=new THREE.Mesh(a,wm);h.add(w);halo(w,1,0,.12);const a2=leaf(1.7,.7,.3,6);a2.rotateY(1.57);const w2=new THREE.Mesh(a2,wm);w2.rotation.z=.9;h.add(w2);halo(w2,1,0,.12);h.position.y=.2;h.userData.d=d;body.add(h);return h});
  [-1,1].forEach(d=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),new S({color:0x15122a,roughness:.1}));e.position.set(.82,.14,d*.27);body.add(e)});
 }else{
  const pm=new S({color:col,side:2,roughness:1,...pbr(plantTex,{color:col}),normalScale:new THREE.Vector2(.7,.7),sheen:.6,sheenRoughness:.5,sheenColor:0xffffff,emissive:col,emissiveIntensity:.42});const n=kind==='brittle'?5:8,ps=[],vl=[];
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){const l=leaf(1.55-r*.35,.52,kind==='brittle'?1.1:1.35,6);l.rotateY(i/n*6.283+r*.4);l.rotateX(Math.PI);ps.push(l)}const pt=new THREE.Mesh(mergeGeometries(ps),pm);pt.castShadow=true;body.add(pt);halo(pt,1.15,-.5,.4);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),new S({color:0xfff2b0,emissive:kind==='boost'?0xffb000:0xffdf7a,emissiveIntensity:kind==='brittle'?.35:1.5,roughness:.3}));bulb.position.y=-.35;body.add(bulb);hull(bulb);
  const cup=new THREE.Mesh(new THREE.SphereGeometry(.45,16,10,0,6.283,0,1.6),new S({color:0x4fae4a,roughness:.6}));cup.position.y=-.02;body.add(cup);
  const cv=new THREE.CatmullRomCurve3([[0,0,0],[.25,5,-.3],[-.5,12,-1.5],[1.2,30,-5]].map(a=>new THREE.Vector3(...a)));g.add(new THREE.Mesh(tube(cv,22,.12,7,0,5),new S(pbr(plantTex,{color:0x5fb765,roughness:1,vertexColors:true}))));
  [3.2,6.5,10].forEach((y,i)=>{const l=leaf(1.5,.4,1.6,5),c=cv.getPoint(y/30*1.2);l.rotateY(i*2.6);l.translate(c.x,c.y,c.z);vl.push(l)});g.add(new THREE.Mesh(mergeGeometries(vl),new S(pbr(plantTex,{color:0x6fd866,side:2,roughness:1}))));
 }
 return g}
// bee: fuzzy striped body, glossy dark head, little legs and feelers
export function makeBee(){const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,k=new S({color:0x2a2038,roughness:.28,clearcoat:.8}),y=new S({color:0xffc21a,roughness:.5}),b=new THREE.Group();g.add(b);
 const s=(r,m,x,yy,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,18,12),m);o.position.set(x,yy,z);o.scale.set(sx,sy,sz);o.castShadow=true;b.add(o);return o};
 const cap=(r,l,m,x,yy,z,rx,rz)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,3,6),m);o.position.set(x,yy,z);o.rotation.set(rx,0,rz);b.add(o);return o};
 const fz=new THREE.Mesh(beeFur,beeFurM);fz.castShadow=true;b.add(fz);hull(fz,1,beeHull);hull(s(.5,k,-.82,.04,0,.95,1,1));
 const st=new THREE.Mesh(new THREE.ConeGeometry(.17,.6,10),k);st.rotation.z=-1.57;st.position.x=1.18;b.add(st);hull(st);
 const w=new S({color:0xffffff,roughness:.2});[-1,1].forEach(d=>{s(.2,w,-1.12,.18,d*.25,.6,1,1);s(.1,k,-1.23,.16,d*.25);const br=new THREE.Mesh(new THREE.BoxGeometry(.09,.08,.34),y);br.position.set(-1.14,.42,d*.24);br.rotation.x=d*.55;b.add(br);
  cap(.035,.42,k,-1.02,.62,d*.2,d*.35,.6);s(.075,k,-1.16,.82,d*.28);for(let i=0;i<3;i++)cap(.05,.36,k,-.38+i*.38,-.78,d*.36,d*-.45,(i-1)*.3)});
 const wm=new THREE.MeshBasicMaterial({color:0xeef8ff,transparent:true,opacity:.82,side:2,depthWrite:false});g.userData.w=[-1,1].map(d=>{const p=new THREE.Mesh(new THREE.CircleGeometry(.72,18).scale(.52,1,1).translate(0,.65,0),wm);p.position.set(.05,.72,d*.15);p.userData.d=d;b.add(p);halo(p,.8,.65,.1);return p});return g}
export function makeFish(){const g=new THREE.Group(),S=THREE.MeshPhysicalMaterial,m=new S({color:0x2a6f8f,roughness:.35,clearcoat:.8}),bl=new S({color:0xd8efe0,roughness:.5}),r=new S({color:0xa01f3f,roughness:.6}),w=new S({color:0xffffff,roughness:.2}),k=new S({color:0x0c0f18,roughness:.1});
 const add=(ge,ma,x,y,z,p=g)=>{const o=new THREE.Mesh(ge,ma);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
 hull(add(new THREE.SphereGeometry(2,28,20).scale(.95,1.9,.85),m,0,-3.3,0),2.2);add(new THREE.SphereGeometry(1.85,24,16).scale(.85,1.75,.82),bl,.35,-3.4,.15);
 const j=[];[-1,1].forEach(d=>{const h=new THREE.Group();h.position.set(0,-1.2,0);g.add(h);const o=add(new THREE.SphereGeometry(1.75,24,14,0,6.283,0,1.57).scale(.62,1.5,.95),d<0?m:bl,d*.35,0,0,h);add(new THREE.SphereGeometry(1.5,20,12,0,6.283,0,1.57).scale(.5,1.4,.9),r,d*.16,.02,0,h);for(let i=0;i<7;i++){const a=(i/6-.5)*2.4;const t=add(new THREE.ConeGeometry(.16,.5,8),w,d*-.02,1.55+Math.cos(a)*.75,Math.sin(a)*1.25,h);t.rotation.z=d*.9}h.userData.d=d;j.push(h)});
 [-1,1].forEach(d=>{const e=add(new THREE.SphereGeometry(.42,16,12),w,-.75,.15,d*1.05,j[0]);add(new THREE.SphereGeometry(.22,12,10),k,-.95,.25,d*1.36,j[0])});
 [-1,1].forEach(d=>{const f=add(leaf(2.6,.8,.6,6),new S({color:0xff8f4a,side:2,roughness:.5}),0,-3,d*1.4);f.rotation.set(d*1.9,0,0)});g.userData.j=j;return g}
