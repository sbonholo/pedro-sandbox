import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {vn,ridged,fbm,hash} from './noise.js';
import {ZL} from './game.js';
const V3=THREE.Vector3,C=THREE.Color,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function zoneW(d){const p=((d/ZL)%4+4)%4,i=Math.floor(p),f=sm(.9,1,p-i),w=[0,0,0,0];w[i]+=1-f;w[(i+1)%4]+=f;return w}
// ---------- fractal terrain ----------
export function height(x,z,w,oct){
  const ax=Math.abs(x),n=fbm(x*.011+40,z*.011,3)-.45;
  const r=ridged(x*.0052+11,z*.0052+3,oct);
  let h=0;
  if(w[0]>0)h+=w[0]*(-22+sm(44,125,ax)*(sm(.40,.62,vn(x*.0062+5,z*.0062+9))*(30+r*135)));
  if(w[1]>0)h+=w[1]*(-20+sm(42+n*16,120+n*50,ax)*(38+r*215)*(1-.25*sm(300,520,ax)));
  if(w[2]>0)h+=w[2]*(-9+sm(330,480,ax)*(20+r*170)+n*4*sm(60,120,ax));
  if(w[3]>0)h+=w[3]*(-15+sm(44+n*18,135,ax)*(18+r*135));
  return h;
}
const GL_N=`precision highp sampler3D;uniform sampler3D tN;uniform float uT;varying vec3 vWp,vWn;
float gH(vec3 p,float s){return texture(tN,p*s).b;}
vec3 bumpN(vec3 n,vec3 p,float s,float k){float e=.012/s;float a=gH(p,s);vec3 g=vec3(gH(p+vec3(e,0,0),s),gH(p+vec3(0,e,0),s),gH(p+vec3(0,0,e),s))-a;g-=n*dot(g,n);return normalize(n-g*k);}
float wh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.55);}
`;
const VS_TOP='varying vec3 vWp,vWn;uniform float uT;\n';
export function makeMats(U,Q){
  const plain=Q.plain;
  const patch=(m,o)=>{m.onBeforeCompile=s=>{
    s.uniforms.tN=U.tN;s.uniforms.uT=U.uT;
    s.vertexShader=VS_TOP+s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvWn=inverseTransformDirection(transformedNormal,viewMatrix);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.sway&&!plain?'float hy=max(transformed.y,0.);transformed.x+=sin(uT*1.7+instanceMatrix[3].x*.3+transformed.z)*.018*hy*hy;transformed.z+=cos(uT*1.3+instanceMatrix[3].z*.3)*.010*hy*hy;':''))
      .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;');
    let f=GL_N+s.fragmentShader;
    if(!plain){
      if(o.alb)f=f.replace('#include <color_fragment>','#include <color_fragment>\nfloat pR=roughness,pM=metalness;vec3 pE=vec3(0.),pN=normalize(vWn);\n'+o.alb);
      if(o.alb)f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pR,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=pM;')
        .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(pN,0.)).xyz);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=pE;');
    }
    s.fragmentShader=f};m.customProgramCacheKey=()=>o.key+(plain?'p':'')+Q.bump;return m};
  const M=(p,o)=>{const b=plain?new THREE.MeshLambertMaterial({color:p.color??0xffffff,vertexColors:!!p.vertexColors,side:p.side??THREE.FrontSide}):new THREE.MeshStandardMaterial(p);return patch(b,o)};
  const bump=Q.bump;
  const rock=M({color:plain?0x77705f:0xffffff,roughness:.92,metalness:0},{key:'rock',alb:`
    float up=pN.y;vec4 a=clamp((texture(tN,vWp*.0125)-.5)*2.1+.5,0.,1.),b=clamp((texture(tN,vWp*.06)-.5)*2.1+.5,0.,1.);float cr=smoothstep(.34,.52,texture(tN,vWp*vec3(.035,.018,.035)).b);
    float str=.5+.5*sin(vWp.y*.42+a.r*9.);
    vec3 cl=mix(vec3(.20,.165,.145),vec3(.46,.36,.27),a.r*.9+str*.22-.1);cl*=(.5+b.b*.8)*mix(.42,1.,cr);
    float gr=smoothstep(.42,.66,up+(b.r-.5)*.4)*smoothstep(2.5,6.,vWp.y);
    vec3 gc=mix(vec3(.075,.13,.035),vec3(.21,.25,.07),b.b);
    float volc=diffuseColor.r<.6?1.:0.;cl=mix(cl,vec3(.10,.085,.085)*(.6+b.b),volc);gr*=1.-volc*.75;
    cl=mix(cl,gc,gr);float sn=smoothstep(95.,130.,vWp.y+a.r*40.)*smoothstep(.45,.7,up)*(1.-volc);cl=mix(cl,vec3(.86,.89,.95),sn);
    float wet=smoothstep(4.5,1.,vWp.y+(b.r-.5)*3.);cl*=1.-wet*.55;pR=mix(.93,.28,wet)-sn*.3;diffuseColor.rgb=cl;
    ${bump?`pN=bumpN(pN,vWp,.045,${(3.6).toFixed(2)}*(1.-gr*.6));`:''}${bump>1?'pN=bumpN(pN,vWp,.21,1.6);':''}`});
  const build=M({color:plain?0x8d95a3:0xffffff,roughness:.7,metalness:0},{key:'build',alb:`
    vec3 an=abs(pN);float seed=floor(diffuseColor.r*97.)+floor(diffuseColor.b*61.);vec3 base=diffuseColor.rgb;
    vec4 b=texture(tN,vWp*.05);
    if(an.y<.5){
      float u=an.x>.5?vWp.z:vWp.x;float ty=wh(vec2(seed,3.));vec2 g=vec2(u/mix(1.25,2.3,ty),vWp.y/mix(2.5,3.1,fract(ty*7.))),id=floor(g),f=fract(g),w=fwidth(g)*.8+.001;
      float rib=step(.55,fract(ty*13.));vec2 e=smoothstep(vec2(mix(.16,.02,rib),.24)-w,vec2(mix(.16,.02,rib),.24)+w,f)*(1.-smoothstep(vec2(mix(.84,.98,rib),.84)-w,vec2(mix(.84,.98,rib),.84)+w,f));
      float win=mix(e.x*e.y,.5,clamp(max(w.x,w.y)*1.6-.3,0.,1.))*step(4.,vWp.y+b.r*4.);
      float r=wh(id+seed),fl=wh(vec2(id.y,seed));float lit=step(mix(.93,.55,fl*fl),r);
      vec3 glass=mix(vec3(.02,.035,.05),vec3(.06,.10,.12),r);
      diffuseColor.rgb=mix(base*(.55+b.b*.7),glass,win);pR=mix(.78,.10+.12*wh(id*1.7),win);pM=win*.55;
      pE=win*lit*mix(vec3(1.,.55,.20),vec3(.45,.75,1.),step(.86,wh(id*3.1+seed)))*(.35+1.3*wh(id+7.));
      if(win<.5){pN=normalize(pN+(b.xyz-.5)*.12);}
    }else diffuseColor.rgb=base*(.4+b.b*.6);
    float moss=smoothstep(16.,2.,vWp.y+(b.r-.5)*22.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.085,.035)*(.6+b.b),moss*.8);pR=mix(pR,.5,moss);pE*=1.-moss;`});
  const tree=M({vertexColors:true,roughness:.85,metalness:0,side:THREE.DoubleSide},{key:'tree',sway:1,alb:`float tb=texture(tN,vWp*.23).b;diffuseColor.rgb*=.55+tb*.9;`});
  const metal=M({color:0xffffff,roughness:.55,metalness:.55,vertexColors:true},{key:'metal',alb:`vec4 b=texture(tN,vWp*.12);float ru=smoothstep(.5,.66,b.r+smoothstep(7.,0.,vWp.y)*.18);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.11,.045)*(.5+b.b),ru);pR=mix(.38,.92,ru);pM=mix(.75,.05,ru);pN=normalize(pN+(b.xyz-.5)*.15*ru);`});
  return{rock,build,tree,metal};
}
const col=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new C(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
function pineGeo(){const p=[col(new THREE.CylinderGeometry(.05,.11,.9,5).translate(0,.4,0),0x4a3220)];
  for(let i=0;i<5;i++){const g=new THREE.ConeGeometry(.52-.085*i,.75-.05*i,7,1,true),q=g.attributes.position;for(let k=0;k<q.count;k++){if(q.getY(k)<0){const s=.78+.44*hash(k%7+i*9,3);q.setX(k,q.getX(k)*s);q.setZ(k,q.getZ(k)*s);q.setY(k,q.getY(k)-.12*s)}}g.rotateY(i*1.3).translate(0,.75+i*.36,0);g.computeVertexNormals();p.push(col(g,new C(.075+.018*i,.17+.03*i,.055)))}
  return mergeGeometries(p)}
function palmGeo(){const p=[];for(let i=0;i<5;i++){const a=i/5;p.push(col(new THREE.CylinderGeometry(.06-.005*i,.07-.005*i,.46,5).rotateZ(-.12-.05*i).translate(a*a*.5,.2+i*.42,0),0x7a5a3c))}
  for(let i=0;i<9;i++){const g=new THREE.PlaneGeometry(1.25,.3,5,2),q=g.attributes.position;for(let k=0;k<q.count;k++){const x=q.getX(k)+.62,y=q.getY(k);q.setXYZ(k,x,.32*Math.sin(x*1.6)-x*x*.62-Math.abs(y)*.5,y*Math.sin(Math.min(1,x*1.3+.12)*3)*1.1)}g.computeVertexNormals();g.rotateY(i*.698+.2).translate(.42,2.02+(i%3)*.05,0);p.push(col(g,new C(.10+.03*(i%3),.24+.03*(i%2),.06)))}
  return mergeGeometries(p)}
export function rockGeo(){let g=new THREE.CylinderGeometry(1,1,1,30,22,false);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-3);const p=g.attributes.position,v=new V3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const h=v.y+.5,r0=Math.hypot(v.x,v.z),a=Math.atan2(v.z,v.x),cx=Math.cos(a),cz=Math.sin(a),n=ridged(cx*1.1+h*1.1+4,cz*1.1-h*.8+7,4),led=.5+.5*Math.sin(h*21+n*5);
    let s=(1.08-.34*Math.pow(h,.6))*(.42+n*1.12)+led*.09;s*=1-.42*Math.pow(sm(.86,1.0,h),2);
    v.x=cx*s*r0;v.z=cz*s*r0;v.y=h-(r0<.5?0:sm(.9,1,h)*.05*n)+(h>.99&&r0<.5?.015:0);p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g}
function shipGeo(){const s=new THREE.Shape();s.moveTo(-4,-12);s.lineTo(4,-12);s.lineTo(4,6);s.quadraticCurveTo(3.4,11,0,14);s.quadraticCurveTo(-3.4,11,-4,6);s.closePath();
  const h=new THREE.ExtrudeGeometry(s,{depth:4.5,bevelEnabled:false,curveSegments:4}).rotateX(Math.PI/2).translate(0,3.6,0);
  const b=(w,hh,d,x,y,z,c)=>col(new THREE.BoxGeometry(w,hh,d).translate(x,y,z),c),p=[col(h,0x7c2f22),b(7.6,.5,24,0,3.7,-1,0x3b3f44),b(6,3.2,5,0,5.4,-8,0xc9c4b4),b(6.6,.4,5.6,0,7.1,-8,0x2c5663),b(1.4,2,1.4,0,8.1,-8.6,0xb8452e)];
  const cc=[0xc0582b,0x2f6d86,0xb99a3a,0x4e7a4a];for(let i=0;i<6;i++)p.push(b(3.2,2.4,5,i%2?1.75:-1.75,5.1+(i>3?2.4:0),(i>>1)%2*5.4-1.6,cc[(i*7)%4]));
  return mergeGeometries(p)}
// ---------- streamed world ----------
const CL=250,NC=8;
export class World{
  constructor(scene,U,Q){
    this.Q=Q;this.g=new THREE.Group();scene.add(this.g);this.m=makeMats(U,Q);
    const nx=Q.tx,nz=Q.tz;this.nx=nx;this.nz=nz;this.xs=[];
    for(let i=0;i<=nx;i++){const u=i/nx*2-1;this.xs.push(Math.sign(u)*(38*Math.abs(u)+582*Math.pow(Math.abs(u),2.1)))}
    const idx=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;idx.push(a,b,c,b,d,c)}
    this.ch=[];
    for(let k=0;k<NC;k++){const g=new THREE.BufferGeometry(),n=(nx+1)*(nz+1);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setIndex(idx);
      const m=new THREE.Mesh(g,this.m.rock);m.frustumCulled=false;m.receiveShadow=Q.shadow>0;this.g.add(m);this.ch.push({m,i:null,ready:false})}
    this.m.rock.vertexColors=true;
    this.hh=new Float32Array((nx+3)*(nz+3));
    const inst=(geo,mat,n,sh)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new C(1,1,1));m.instanceMatrix.array.fill(0);m.castShadow=!!sh&&Q.shadow>0;m.receiveShadow=Q.shadow>0;this.g.add(m);return m};
    this.inst=inst;
    this.TN=Q.trees;this.BN=Q.builds;
    this.pine=inst(pineGeo(),this.m.tree,this.TN*NC,0);this.palm=inst(palmGeo(),this.m.tree,this.TN*NC,0);
    const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);box.deleteAttribute('uv');
    this.city=inst(box,this.m.build,this.BN*NC,0);
    this.rocks=inst(rockGeo(),this.m.rock,70,1);this.rocks.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(this.rocks.geometry.attributes.position.count*3).fill(1),3));
    this.towers=inst(box,this.m.build,60,1);this.ships=inst(shipGeo(),this.m.metal,14,1);
    const gb=(w,h,d,x,y,z,c)=>col(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c),gp=[gb(1,.16,1,0,.92,0,0x8c4a32),gb(1,.16,1,0,.08,0,0x8c4a32)];
    for(let i=0;i<12;i++)for(const s of[-.45,.45])gp.push(col(new THREE.BoxGeometry(.012,1.05,.08).rotateZ(i%2?.07:-.07).translate((i-5.5)/12,.5,s),0x6d3c2b));
    this.bars=inst(mergeGeometries(gp),this.m.metal,16,1);
    this.job=null;this.M=new THREE.Matrix4();this.P=new V3();this.S=new V3();this.R=new THREE.Quaternion();this.E=new THREE.Euler();this.c=new C();
  }
  put(m,i,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0){this.R.setFromEuler(this.E.set(rx,ry,rz));m.setMatrixAt(i,this.M.compose(this.P.set(x,y,z),this.R,this.S.set(sx,sy,sz)))}
  reset(){for(const c of this.ch){c.i=null;c.ready=false;c.m.visible=false}this.job=null;this.stream(0,true)}
  *build(c,ci){
    const{nx,nz,xs,hh,Q}=this,W=nx+3,z0=-ci*CL,dz=CL/nz,plain=Q.plain,sl=c.k;
    for(let j=-1;j<=nz+1;j++){const z=z0-j*dz,w=zoneW(-z);for(let i=-1;i<=nx+1;i++){const x=i<0?xs[0]-20:i>nx?xs[nx]+20:xs[i];hh[(j+1)*W+i+1]=height(x,z,w,plain?1:Q.oct)}if(j%3===2)yield}
    const p=c.m.geometry.attributes.position.array,n=c.m.geometry.attributes.normal.array,co=c.m.geometry.attributes.color.array;let o=0;
    for(let j=0;j<=nz;j++){const w3=zoneW(ci*CL+j*dz)[3];for(let i=0;i<=nx;i++){
      const a=(j+1)*W+i+1,xl=i?xs[i-1]:xs[0]-20,xr=i<nx?xs[i+1]:xs[nx]+20,gx=(hh[a+1]-hh[a-1])/(xr-xl),gz=(hh[a-W]-hh[a+W])/(2*dz),l=1/Math.hypot(gx,1,gz);
      p[o]=xs[i];p[o+1]=hh[a];p[o+2]=z0-j*dz;n[o]=-gx*l;n[o+1]=l;n[o+2]=-gz*l;co[o]=co[o+1]=co[o+2]=w3>.5?.45:1;o+=3}}
    yield;
    const w=zoneW(ci*CL+CL/2),oct=Q.oct;let np=0,nl=0,nb=0;
    if(!plain)for(let t=0;t<this.TN*5&&(np<this.TN&&nl<this.TN);t++){
      const u=hash(t*3+ci*977,17),v=hash(t*7+ci*331,91),s=hash(t,ci*13)<.5?-1:1,x=s*(46+Math.pow(u,1.6)*300),z=z0-v*CL,wz=zoneW(-z);
      if(vn(x*.02+9,z*.02)<.36)continue;const h=height(x,z,wz,oct);if(h<3||h>105)continue;
      const e=3,sx=height(x+e,z,wz,oct)-h,sz=height(x,z+e,wz,oct)-h;if(Math.hypot(sx,sz)/e>1.5)continue;
      const k=hash(t*11,ci),pal=wz[0]>.5||(wz[2]>.5&&k<.5);
      if(wz[3]>.5&&k<.6)continue;
      if(pal){this.put(this.palm,sl*this.TN+nl,x,h-.3,z,5.5+k*4,5.5+k*4.5,5.5+k*4,k*20);this.palm.setColorAt(sl*this.TN+nl,this.c.setRGB(.9+k*.4,1,.9));nl++}
      else{const q=7+k*8;this.put(this.pine,sl*this.TN+np,x,h-.4,z,q*.8,q,q*.8,k*20);const g=wz[3]>.5?.5:1;this.pine.setColorAt(sl*this.TN+np,wz[3]>.5?this.c.setRGB(1.5,.7,.6):this.c.setRGB(.8+k*.7,.9+k*.3,.8));np++}
      if(t%40===39)yield}
    for(let i=np;i<this.TN;i++)this.put(this.pine,sl*this.TN+i,0,-99,0,0,0,0);for(let i=nl;i<this.TN;i++)this.put(this.palm,sl*this.TN+i,0,-99,0,0,0,0);
    // procedural city: blocks on a street grid, towers stacked in tiers
    if(w[2]>.02||zoneW(ci*CL)[2]>.02||zoneW(ci*CL+CL)[2]>.02){
      const step=plain?60:36;
      for(let gx=0;gx<9&&nb<this.BN-3;gx++)for(const s of[-1,1])for(let gz=0;gz<CL/step&&nb<this.BN-3;gz++){
        const z=z0-(gz+.5)*step,q=zoneW(-z)[2],r=hash(gx*31+s*7,gz*17+ci*53),r2=hash(gx*5+ci*7,gz*3+s*11),r3=hash(gz*19+ci,gx*23+s);if(q<.35||r<.12+gx*.035)continue;
        const x=s*(62+gx*step+(r2-.5)*6),b=11+r3*9,H=(24+Math.pow(r2,1.7)*(135+gx*10))*(r>.93?1.4:1),tl=r2>.85?(r-.5)*.16:0;
        const cc=this.c.setHSL(.05+r3*.09,.12+.18*r,.26+.25*r2).clone();let y=-10,f=1;const tiers=plain?1:H>95?3:H>50?2:1;
        for(let t=0;t<tiers;t++){const hh=H*[1,.62,.38][tiers-1]*(t===1?.62:t===2?.5:1)+(t?0:10);this.put(this.city,sl*this.BN+nb,x-Math.sin(tl)*(y+10),y,z,b*f,hh,(b+4*r)*f,0,0,tl);this.city.setColorAt(sl*this.BN+nb,cc);nb++;y+=hh*Math.cos(tl)-.05;f*=.72}
        if(!plain&&tiers===3&&nb<this.BN-3){this.put(this.city,sl*this.BN+nb,x-Math.sin(tl)*(y+10),y,z,.7,16+r*16,.7,0,0,tl);this.city.setColorAt(sl*this.BN+nb,this.c.setRGB(.3,.3,.3));nb++}
      }}
    for(let i=nb;i<this.BN;i++)this.put(this.city,sl*this.BN+i,0,-99,0,0,0,0);
    yield;
    for(const m of[this.pine,this.palm,this.city]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    for(const k of['position','normal','color'])c.m.geometry.attributes[k].needsUpdate=true;c.m.visible=true;c.ready=true;
  }
  stream(d,all){
    const a=Math.max(-1,Math.floor((d-30)/CL));let steps=0;
    for(;;){
      if(!this.job){let need=null;for(let i=a;i<a+NC;i++){const k=((i%NC)+NC)%NC;if(this.ch[k].i!==i){need=i;break}}if(need===null)return;const k=((need%NC)+NC)%NC,c=this.ch[k];c.k=k;c.i=need;c.ready=false;this.job=this.build(c,need)}
      if(this.job.next().done)this.job=null;if(!all&&++steps>=2)return}
  }
  objects(G,t){
    let r=0,w=0,s=0,b=0;const Z=o=>-o.d;
    for(const o of G.obs){if(o.d>G.d+900)break;if(o.dead)continue;const k=o.s||0;
      if(o.k==='rock'&&r<70){this.put(this.rocks,r,o.x,o.y0,Z(o),o.hx*1.32,o.y1-o.y0+1,o.hd*1.32,k*40);this.rocks.setColorAt(r++,o.z===3?this.c.setRGB(.45,.45,.45):this.c.setRGB(1,1,1))}
      else if(o.k==='vent'&&r<70){this.put(this.rocks,r,o.x,-4,Z(o),7,5.6,7,k*40);this.rocks.setColorAt(r++,this.c.setRGB(.45,.45,.45))}
      else if(o.k==='tower'&&w<59){const c=this.c.setHSL(.05+k*.09,.2,.3+.2*k).clone();this.put(this.towers,w,o.x,o.y0,Z(o),o.hx*2,o.y1-o.y0,o.hd*2);this.towers.setColorAt(w++,c);if(o.y1>40){this.put(this.towers,w,o.x,o.y1,Z(o),o.hx*1.3,14,o.hd*1.3);this.towers.setColorAt(w++,c)}}
      else if(o.k==='ship'&&s<14){this.put(this.ships,s,o.x,(G.ocean?G.ocean.height(o.x,Z(o)):0)*.7,Z(o),1,1,k>.5?1:-1,0,Math.sin(t+k*9)*.03,Math.sin(t*.8+k*20)*.05+(k<.25?.25:0));this.ships.setColorAt(s++,this.c.setRGB(1,1,1))}
      else if((o.k==='low'||o.k==='high')&&b<16){this.put(this.bars,b,0,Math.max(o.y0,-1),Z(o),o.hx*2+30,o.y1-Math.max(o.y0,-1),o.hd*2);this.bars.setColorAt(b++,this.c.setRGB(1.1,1,.95));
        if(o.k==='high'&&r<68)for(const q of[-1,1]){this.put(this.rocks,r,q*50,-10,Z(o),9,o.y1+16,9,q+k);this.rocks.setColorAt(r++,o.z===3?this.c.setRGB(.45,.45,.45):this.c.setRGB(1,1,1))}}
    }
    for(const[m,n]of[[this.rocks,r],[this.towers,w],[this.ships,s],[this.bars,b]]){m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
  dispose(){this.g.parent?.remove(this.g);this.g.traverse(o=>{o.geometry?.dispose();o.dispose?.()});for(const k in this.m)this.m[k].dispose()}
}
// ---------- the craft ----------
export const SKINS=[{n:'Heron',c:0xe8e2d4,a:0xe2572b,p:0},{n:'Mako',c:0x35586b,a:0xf2c14e,p:250},{n:'Ember',c:0x8f1f1a,a:0xffd9a0,p:700},{n:'Moss',c:0x4d6b3c,a:0xf0e6c8,p:1500},{n:'Midnight',c:0x15171f,a:0x4fd8e8,p:3000}];
export function craft(){
  const g=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:.35}),acc=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3}),dark=new THREE.MeshStandardMaterial({color:0x1b1f24,roughness:.35,metalness:.9}),glass=new THREE.MeshStandardMaterial({color:0x0a1a22,roughness:.05,metalness:.6}),glow=new THREE.MeshBasicMaterial({color:new C(6,2.6,.7)});
  const add=(geo,m,x=0,y=0,z=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;g.add(q);return q};
  const pts=[[.02,-3.3],[.22,-3],[.5,-2.1],[.68,-.9],[.7,.4],[.55,1.6],[.42,2.1]].map(p=>new THREE.Vector2(p[0],p[1]));
  add(new THREE.LatheGeometry(pts,16).rotateX(Math.PI/2).scale(1,.78,1),body);
  add(new THREE.SphereGeometry(.46,14,10).scale(1,.75,2.1),glass,0,.38,-.75);
  const wing=s=>{const h=new THREE.Shape();h.moveTo(0,-.9);h.lineTo(2.9,.55);h.lineTo(2.9,1.15);h.lineTo(0,1);h.closePath();const e=new THREE.ExtrudeGeometry(h,{depth:.12,bevelEnabled:true,bevelSize:.05,bevelThickness:.04,bevelSegments:1}).rotateX(Math.PI/2);if(s<0){e.scale(-1,1,1);const ix=e.attributes.position;for(let i=0;i<ix.count;i+=3){for(const k of['position','normal']){const a=e.attributes[k];for(let c=0;c<3;c++){const t=a.array[(i+1)*3+c];a.array[(i+1)*3+c]=a.array[(i+2)*3+c];a.array[(i+2)*3+c]=t}}}e.computeVertexNormals()}return e};
  for(const s of[-1,1]){const w=add(wing(s),body,s*.45,.12,0);w.rotation.z=-s*.16;add(new THREE.BoxGeometry(.12,1.1,1.1),acc,s*3.25,-.38,.8).rotation.x=.25;add(new THREE.BoxGeometry(.09,.75,.4),dark,s*3.25,-1,.75);
    add(new THREE.CylinderGeometry(.27,.34,1.9,12).rotateX(Math.PI/2),dark,s*.85,.32,1.2);const f=add(new THREE.CylinderGeometry(.2,.2,.1,12).rotateX(Math.PI/2),glow,s*.85,.32,2.18);f.castShadow=false;
    const t=add(new THREE.BoxGeometry(.08,1.05,.7),acc,s*.5,.85,1.75);t.rotation.z=-s*.35;t.rotation.x=-.3}
  add(new THREE.BoxGeometry(.32,.06,3.4),acc,0,.56,.2);
  g.userData={body,acc,glow};return g;
}
