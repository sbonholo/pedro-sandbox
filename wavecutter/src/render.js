import * as THREE from 'three';
import * as S from './glsl.js';
import {noise3D} from './noise.js';
import {World,craft,SKINS} from './world.js';
const V3=THREE.Vector3,C=THREE.Color;
// Quality levels. "plain" is the before picture: simple colours, no effects.
export const LEVELS={
  plain:{plain:1,pr:1.5,msaa:0,ssr:0,cloud:0,cl:0,cs:4,fog:0,rays:0,ana:0,bloom:0,shadow:0,trees:0,builds:60,tx:24,tz:8,oct:1,ox:60,oz:70,bump:0,parts:0},
  first3:{plain:0,pr:1.5,msaa:0,ssr:16,cloud:18,cl:2,cs:3,fog:0,rays:0,ana:0,bloom:0,shadow:0,trees:0,builds:60,tx:24,tz:8,oct:1,ox:110,oz:130,bump:0,parts:0,simple:1},
  low:{pr:1,msaa:0,ssr:0,cloud:9,cl:1,cs:5,fog:5,rays:8,ana:.3,bloom:.35,shadow:0,trees:36,builds:54,tx:36,tz:12,oct:4,ox:70,oz:80,bump:0,parts:260},
  med:{pr:1.35,msaa:0,ssr:12,cloud:14,cl:2,cs:4,fog:9,rays:14,ana:.4,bloom:.4,shadow:1024,trees:80,builds:84,tx:56,tz:18,oct:5,ox:110,oz:130,bump:1,parts:600},
  high:{pr:1.75,msaa:4,ssr:22,cloud:26,cl:3,cs:3,fog:16,rays:24,ana:.5,bloom:.45,shadow:2048,trees:150,builds:110,tx:84,tz:28,oct:6,ox:150,oz:190,bump:2,parts:1200}};
const MOODS=[
  {zen:[.07,.20,.44],hor:[.66,.42,.27],sun:[3.2,1.75,.82],dir:[-.34,.17,-1],deep:[.004,.030,.045],shal:[.02,.15,.16],fog:.0018,haze:.0007,cov:.70},
  {zen:[.07,.24,.46],hor:[.44,.50,.50],sun:[3.1,2.25,1.35],dir:[.42,.30,-1],deep:[.004,.034,.040],shal:[.02,.18,.16],fog:.0042,haze:.0008,cov:.55},
  {zen:[.10,.13,.30],hor:[.52,.26,.25],sun:[3.1,1.25,.60],dir:[-.16,.11,-1],deep:[.006,.020,.036],shal:[.02,.10,.13],fog:.0034,haze:.00085,cov:.72},
  {zen:[.13,.17,.25],hor:[.38,.30,.25],sun:[2.9,1.55,.80],dir:[.24,.19,-1],deep:[.008,.024,.028],shal:[.04,.13,.11],fog:.0065,haze:.001,cov:.88}];
export class View{
  constructor(canvas,ocean){
    this.ocean=ocean;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,depth:false});
    r.autoClear=false;r.info.autoReset=false;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;
    if(!r.capabilities.isWebGL2)throw Error('This game needs WebGL 2.');
    r.getContext().getExtension('EXT_color_buffer_float');r.getContext().getExtension('EXT_color_buffer_half_float');
    const u=v=>({value:v});
    this.tN=noise3D();
    this.U={uT:u(0),tN:u(this.tN),uZen:u(new C()),uHor:u(new C()),uSunC:u(new C()),uSunD:u(new V3(0,.2,-1)),uInvVP:u(new THREE.Matrix4()),uVP:u(new THREE.Matrix4()),uCam:u(new V3()),uNear:u(.4),uFar:u(4200),
      tCol:u(null),tDep:u(null),tCloud:u(null),uCTex:u(new THREE.Vector2()),uClouds:u(0),uCover:u(.55),tDisp:u(ocean.dispTex),tSlope:u(ocean.slopeTex),uL:u(ocean.L),uOff:u(new THREE.Vector2()),
      uDeep:u(new C()),uShal:u(new C()),uPl:u(new V3()),uFoam:u(1),uBoost:u(0),uVent:u([0,1,2,3].map(()=>new THREE.Vector4())),uFogD:u(.004),uSun:u(new THREE.Vector2()),uSunV:u(0),uHaze:u(.001),uHurt:u(0),uSpeed:u(0),uAsp:u(1),uOn:u(1)};
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(64,1,.4,4200);
    this.sun=new THREE.DirectionalLight(0xffffff,1);this.sun.shadow.camera.left=-60;this.sun.shadow.camera.right=60;this.sun.shadow.camera.top=60;this.sun.shadow.camera.bottom=-60;this.sun.shadow.camera.near=10;this.sun.shadow.camera.far=420;this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.35;
    this.scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight(0xffffff,0x334455,0);this.scene.add(this.hemi);
    this.craft=craft();this.scene.add(this.craft);
    this.tri=new THREE.BufferGeometry();this.tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.qcam=new THREE.Camera();this.qs=new THREE.Scene();this.qm=new THREE.Mesh(this.tri,null);this.qm.frustumCulled=false;this.qs.add(this.qm);
    this.pm=new THREE.PMREMGenerator(r);this.mood=null;this.envZ=-1;
    this.sparkG=new THREE.OctahedronGeometry(.62);this.sparkM=new THREE.MeshBasicMaterial({color:new C(5,2.9,.5)});this.sparks=new THREE.InstancedMesh(this.sparkG,this.sparkM,220);this.sparks.frustumCulled=false;this.scene.add(this.sparks);
    this.M=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.v=new V3();this.sv=new V3();
    this.shake=0;this.fov=64;this.camP=new V3(0,9,16);
  }
  mat(fs,uni,def={}){const o={};for(const k of uni)o[k]=this.U[k]??{value:null};return new THREE.ShaderMaterial({vertexShader:S.FS,fragmentShader:fs,uniforms:o,defines:def,depthTest:false,depthWrite:false})}
  setQuality(name,scale=1){
    const Q=this.Q={...LEVELS[name],name};this.name=name;const pl=Q.plain?{PLAIN:1}:{};
    this.world?.dispose();this.kill?.forEach(x=>x.dispose());this.kill=[];
    const U=this.U,sky=['uZen','uHor','uSunC','uSunD'],ray=['uInvVP','uCam'],dep=['tDep','uNear','uFar'];
    const WQ=Q.simple?{...Q,plain:1}:Q;
    this.r.shadowMap.enabled=Q.shadow>0;this.sun.castShadow=Q.shadow>0;if(Q.shadow){this.sun.shadow.mapSize.set(Q.shadow,Q.shadow);this.sun.shadow.map?.dispose();this.sun.shadow.map=null}
    this.world=new World(this.scene,U,WQ);this.envZ=-1;
    const m=this.m={};
    m.sky=this.mat(S.SKYFS,[...sky,...ray,'tCloud','uClouds','uCTex'],pl);m.sky.depthTest=true;m.sky.depthFunc=THREE.LessEqualDepth;if(!this.skyM){this.skyM=new THREE.Mesh(this.tri,m.sky);this.skyM.frustumCulled=false;this.skyM.renderOrder=99;this.scene.add(this.skyM)}this.skyM.material=m.sky;
    m.cloud=this.mat(S.CLOUDS,[...sky,...ray,'tN','uT','uCover']);m.cloud.uniforms.uSteps={value:Q.cloud};m.cloud.uniforms.uLight={value:Math.max(1,Q.cl)};
    m.fog=this.mat(S.FOG,[...sky,...ray,...dep,'tN','uT','uFogD','uVent']);m.fog.uniforms.uSteps={value:Q.fog};
    m.rays=this.mat(S.RAYS,['tCol','tDep','uSun','uOn']);m.rays.uniforms.uSteps={value:Q.rays};
    m.bright=this.mat(S.BRIGHT,['tCol']);m.bright.uniforms.uPx={value:new THREE.Vector2()};m.bright.uniforms.tCol={value:null};
    m.blur=this.mat(S.BLUR,[]);m.blur.uniforms={tCol:{value:null},uDir:{value:new THREE.Vector2()}};
    m.fogb=this.mat(S.FOGB,[]);m.fogb.uniforms={tCol:{value:null},uDir:{value:new THREE.Vector2()}};
    m.copy=this.mat('varying vec2 vUv;uniform sampler2D tCol;void main(){gl_FragColor=texture2D(tCol,vUv);}',['tCol']);
    m.fin=this.mat(S.FINAL,[...sky,...ray,...dep,'uSun','uSunV','uT','uHurt','uSpeed','uAsp','uHaze'],pl);
    for(const k of['tCol','tFog','tRays','tBloom','tStreak'])m.fin.uniforms[k]={value:null};m.fin.uniforms.uFPx={value:new THREE.Vector2()};
    for(const[k,v]of[['uFog',Q.fog?1:0],['uRays',Q.rays?.75:0],['uBloom',Q.bloom],['uAna',Q.ana]])m.fin.uniforms[k]={value:v};
    this.kill.push(...Object.values(m));
    // ocean mesh: dense near the craft, stretched to the horizon
    const nx=Q.ox,nz=Q.oz,p=new Float32Array((nx+1)*(nz+1)*3),ix=[];let o=0;
    for(let j=0;j<=nz;j++){const v=j/nz,z=26-(150*v+3400*Math.pow(v,4.2));const wd=70+ (26-z)*1.25;for(let i=0;i<=nx;i++){const u=i/nx*2-1;p[o++]=wd*(u*.55+.45*u*u*u);p[o++]=0;p[o++]=z}}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;ix.push(a,b,c,b,d,c)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(ix);
    const ou={};for(const k of['tDisp','tSlope','uL','uOff','tCol','tDep','uT','uFoam','uBoost','uDeep','uShal','uPl','uVP',...sky,'uNear','uFar'])ou[k]=U[k];ou.uSSR={value:Q.ssr};
    const om=new THREE.ShaderMaterial({vertexShader:S.OCVS,fragmentShader:S.OCFS,uniforms:ou,defines:pl});
    this.ws=new THREE.Scene();this.oc=new THREE.Mesh(g,om);this.oc.frustumCulled=false;this.ws.add(this.oc);this.kill.push(g,om);
    this.makeWave(Q);this.makeParts(Q);
    this.scene.children.filter(x=>x.userData.trail).forEach(x=>this.scene.remove(x));
    this.scale=scale;this.resize(this.w||innerWidth,this.h||innerHeight,true);
  }
  // the giant wave that chases you
  makeWave(Q){
    if(this.wave){this.scene.remove(this.wave);this.wave.geometry.dispose();this.wave.material.dispose()}
    const nx=60,ny=16,p=[],ix=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push(i/nx*2-1,j/ny,0);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
    const u={uG:{value:80},uRise:{value:0}};for(const k of['uT','tN','uZen','uHor','uSunC','uSunD','uShal','uDeep'])u[k]=this.U[k];
    const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:u,defines:Q.plain?{PLAIN:1}:{},vertexShader:`uniform float uG,uT,uRise;varying vec3 vW;varying float vH;
      void main(){float s=position.x,h=position.y,a=abs(s);float H=(38.+uRise*20.)*(1.-.45*a*a)*(1.+.12*sin(s*9.+uT*1.7)+.06*sin(s*23.-uT*2.6));
      vec3 p=vec3(s*(32.+uG*1.9+uRise*150.)*(1.-.1*h),h*H-3.,uG*1.5-a*a*(235.-uG*.5)*(1.-uRise*.85)-(h*h*H*.72+sin(s*14.+uT*2.)*3.)*(1.-.3*a));
      if(h>.8)p.y-=(h-.8)*H*.5;vH=h;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`precision highp sampler3D;uniform sampler3D tN;uniform float uT;uniform vec3 uShal,uDeep;varying vec3 vW;varying float vH;${S.SKY}
      void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;
      #ifdef PLAIN
      gl_FragColor=vec4(uShal*.8+uDeep+vec3(.5)*step(.86,vH),1.);return;
      #endif
      float n=texture(tN,vec3(vW.x*.03,vW.y*.02-uT*.25,vW.z*.02)).b,m=texture(tN,vec3(vW.x*.09,vW.y*.05-uT*.5,vW.z*.07)).g;
      float F=.04+.7*pow(1.-max(dot(N,V),0.),4.);vec3 c=mix(uDeep*1.5+uShal*(.4+vH*1.5)+uShal*uSunC*vH*vH*.7,skyCol(reflect(-V,N)),F);
      float f=smoothstep(.62,.98,vH+(n-.5)*.5)+smoothstep(.55,.72,m)*.5*vH+smoothstep(.16,0.,vH)*n*1.6;
      c=mix(c,uHor*.6+uZen*.35+uSunC*.3,clamp(f,0.,1.)*(.45+m*.7));gl_FragColor=vec4(c,1.);}`});
    this.wave=new THREE.Mesh(g,m);this.wave.frustumCulled=false;this.scene.add(this.wave);
  }
  // particle simulation: position, speed, gravity, air drag, wind, bounce on water
  makeParts(Q){
    const n=this.pn=Q.parts;this.pi=0;if(!n){this.pts=null;return}
    this.p={x:new Float32Array(n*3),v:new Float32Array(n*3),l:new Float32Array(n),L:new Float32Array(n).fill(1),k:new Uint8Array(n),c:new Float32Array(n*4),s:new Float32Array(n),s0:new Float32Array(n)};
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p.x,3));g.setAttribute('aC',new THREE.BufferAttribute(this.p.c,4));g.setAttribute('aS',new THREE.BufferAttribute(this.p.s,1));
    const u={uPx:{value:1},tDep:this.U.tDep,uNear:this.U.uNear,uFar:this.U.uFar};
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:u,
      vertexShader:`attribute vec4 aC;attribute float aS;varying vec4 vC;varying vec4 vP;varying float vS;uniform float uPx;void main(){vC=aC;vS=aS;gl_Position=vP=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=aS<=0.?0.:clamp(aS*uPx/gl_Position.w,1.,220.);}`,
      fragmentShader:`varying vec4 vC;varying vec4 vP;varying float vS;uniform sampler2D tDep;${S.DEPTH}void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
      float s=linD(texture2D(tDep,vP.xy/vP.w*.5+.5).r)-vP.w;if(s<0.)discard;float a=vC.a*(1.-r)*(1.-r*.4)*clamp(s/(vS*.6+.05),0.,1.);bool em=vC.r>1.6;gl_FragColor=vec4(vC.rgb*a,em?a*.25:a);}`});
    this.pts=new THREE.Points(g,m);this.pts.frustumCulled=false;this.pts.renderOrder=5;this.ws.add(this.pts);this.kill.push(g,m);
  }
  // kinds: 0 spray, 1 spark, 2 mist, 3 debris
  emit(k,x,y,z,vx,vy,vz,life,size){if(!this.pn)return;const p=this.p,i=this.pi=(this.pi+1)%this.pn;p.x.set([x,y,z],i*3);p.v.set([vx,vy,vz],i*3);p.l[i]=p.L[i]=life;p.k[i]=k;p.s0[i]=size}
  burst(k,x,y,z,n,sp,life,size,bz=0){n=Math.ceil(n*Math.min(1,.25+this.pn/900));for(let i=0;i<n;i++){const a=Math.random()*6.28,b=Math.random(),r=sp*(.3+Math.random());this.emit(k,x,y,z,Math.cos(a)*r*(1-b*.4),b*r,Math.sin(a)*r*.6+bz,life*(.5+Math.random()*.8),size*(.6+Math.random()*.8))}}
  simParts(dt){
    if(!this.pn)return;const p=this.p,h=this.U.uHor.value,z=this.U.uZen.value,s=this.U.uSunC.value,W=[h.r*.5+z.r*.4+s.r*.3,h.g*.5+z.g*.4+s.g*.3,h.b*.5+z.b*.4+s.b*.3];
    for(let i=0;i<this.pn;i++){if(p.l[i]<=0){p.s[i]=0;continue}
      p.l[i]-=dt;const k=p.k[i],q=i*3,u=Math.max(0,p.l[i]/p.L[i]),g=[-15,-9,.8,-22][k],dr=Math.exp(-dt*[.9,1.2,1.8,.3][k]);
      p.v[q]=p.v[q]*dr+2.2*dt;p.v[q+1]=p.v[q+1]*dr+g*dt;p.v[q+2]*=dr;p.x[q]+=p.v[q]*dt;p.x[q+1]+=p.v[q+1]*dt;p.x[q+2]+=p.v[q+2]*dt;
      if(p.x[q+1]<.1&&p.v[q+1]<0){if(k===1||k===3){p.x[q+1]=.1;p.v[q+1]*=-.45}else{p.v[q+1]=0;p.x[q+1]=.1}}
      p.s[i]=p.s0[i]*(k===2?1.9-u*1.2:k===0?1.4-u*.6:u);
      const c=k===1?[4.5,2.1,.45]:k===3?[.16,.13,.11]:W;p.c.set([c[0],c[1],c[2],k===2?.20*Math.sin(u*3.14):k===0?.55*u:Math.min(1,u*3)],i*4)}
    const a=this.pts.geometry.attributes;a.position.needsUpdate=a.aC.needsUpdate=a.aS.needsUpdate=true;
  }
  resize(w,h,force){
    this.w=w;this.h=h;const Q=this.Q,pr=Math.min(devicePixelRatio||1,Q.pr)*this.scale,W=Math.max(2,Math.round(w*pr)),H=Math.max(2,Math.round(h*pr));if(!force&&W===this.W&&H===this.H)return;this.W=W;this.H=H;
    this.r.setPixelRatio(1);this.r.setSize(W,H,false);
    this.rt?.forEach(t=>{t.depthTexture?.dispose();t.dispose()});const HF=THREE.HalfFloatType,mk=(a,b,o={})=>new THREE.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),{type:HF,depthBuffer:false,...o});
    const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
    this.A=mk(W,H,{depthBuffer:true,depthTexture:dt,samples:Q.msaa});this.B=mk(W,H,{depthBuffer:true});
    this.CL=mk(W/Q.cs,H/Q.cs);this.FG=mk(W/4,H/4);this.F2=mk(W/4,H/4);this.RY=mk(W/4,H/4);this.R2=mk(W/4,H/4);this.BR=mk(W/4,H/4);this.B1=mk(W/8,H/8);this.B2=mk(W/8,H/8);this.S1=mk(W/12,H/4);this.S2=mk(W/12,H/4);
    this.rt=[this.A,this.B,this.CL,this.FG,this.F2,this.RY,this.R2,this.BR,this.B1,this.B2,this.S1,this.S2];
    this.cam.aspect=w/h;this.U.uAsp.value=w/h;this.U.uCTex.value.set(1/this.CL.width,1/this.CL.height);
  }
  pass(m,t){this.qm.material=m;this.r.setRenderTarget(t);this.r.render(this.qs,this.qcam)}
  setMood(d,dt,ZL){
    const p=((d/ZL)%4+4)%4,i=Math.floor(p),f0=Math.max(0,Math.min(1,(p-i-.88)/.12)),f=f0*f0*(3-2*f0),a=MOODS[i],b=MOODS[(i+1)%4],U=this.U,mix=(k,c)=>c.setRGB(a[k][0]+(b[k][0]-a[k][0])*f,a[k][1]+(b[k][1]-a[k][1])*f,a[k][2]+(b[k][2]-a[k][2])*f),n=k=>a[k]+(b[k]-a[k])*f;
    mix('zen',U.uZen.value);mix('hor',U.uHor.value);mix('sun',U.uSunC.value);mix('deep',U.uDeep.value);mix('shal',U.uShal.value);
    U.uSunD.value.set(a.dir[0]+(b.dir[0]-a.dir[0])*f,a.dir[1]+(b.dir[1]-a.dir[1])*f,-1).normalize();U.uFogD.value=n('fog');U.uHaze.value=n('haze');U.uCover.value=n('cov');
    const s=U.uSunC.value,pl=this.Q.plain||this.Q.simple;this.sun.color.copy(s);this.sun.intensity=pl?.9:1.35;this.hemi.intensity=pl?1.5:0;this.hemi.color.copy(U.uHor.value);this.hemi.groundColor.copy(U.uZen.value);
    const key=i*10+(f>.95?10:f>.5?5:0);
    if(key!==this.envZ){this.envZ=key;const old=this.env,sc=new THREE.Scene(),g=new THREE.SphereGeometry(10,24,16),m=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{uZen:U.uZen,uHor:U.uHor,uSunC:U.uSunC,uSunD:U.uSunD,uSh:U.uShal},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vD;uniform vec3 uSh;${S.SKY}void main(){vec3 d=normalize(vD);gl_FragColor=vec4(d.y>0.?skyCol(d)*1.15:mix(uHor*.45,uSh*.6,min(1.,-d.y*3.)),1.);}`});sc.add(new THREE.Mesh(g,m));this.env=this.pm.fromScene(sc,0,.1,50);this.scene.environment=this.env.texture;this.scene.environmentIntensity=.95;old?.dispose();g.dispose();m.dispose()}
  }
  frame(G,dt,t,ZL,opt={}){
    const U=this.U,Q=this.Q,cam=this.cam,r=this.r;r.info.reset();
    this.ocean.update(t);U.uT.value=t;this.setMood(G.d,dt,ZL);
    const z=-G.d,port=this.h>this.w,sp=Math.max(0,(G.speed-50)/70);
    // craft
    const cr=this.craft;cr.position.set(G.x,G.y,z);cr.rotation.set(Math.max(-.5,Math.min(.5,G.vy*.018)),-G.vx*.006,Math.max(-1,Math.min(1,-G.vx*.026)));cr.visible=!opt.hide&&!(G.inv>0&&G.boost<=0&&Math.sin(t*38)>.35);
    cr.userData.glow.color.setRGB(6,2.6,.7).multiplyScalar(G.boost>0?2.2:.8+.2*Math.sin(t*40));
    U.uPl.value.set(G.x,G.y,z);
    // camera
    const menu=opt.menu;
    let cx=G.x*.86,cy=Math.max(4.4,G.y*.78+4.6),cz=(port?17:13.5)-(G.boost>0?-3:0);
    this.shake=Math.max(0,this.shake-dt*1.8);const k=this.shake*this.shake*1.6+(G.gap<30&&!menu?(1-G.gap/30)*.12:0);
    if(menu){const a=Math.sin(t*.16)*.55+.35;cx=G.x+Math.sin(a)*12;cy=3.4+Math.sin(t*.21)*.7;cz=Math.cos(a)*(port?15:11)}
    const f=1-Math.exp(-dt*(menu?2:9));this.camP.x+=(cx-this.camP.x)*f;this.camP.y+=(cy-this.camP.y)*f;this.camP.z+=(cz-this.camP.z)*f;
    cam.position.set(this.camP.x+(Math.random()-.5)*k,Math.max(this.camP.y+(Math.random()-.5)*k,this.ocean.height(this.camP.x,z+this.camP.z)+1.3),z+this.camP.z);
    if(menu)cam.lookAt(G.x+(port?0:-3.2),G.y+(port?-1.6:.6),z);else cam.lookAt(G.x*.93,G.y*.72+1.6,z-26);
    if(!menu)cam.rotateZ(-G.vx*.0035);
    const fv=(port?76:60)+Math.min(16,sp*9)+(G.boost>0?7:0);this.fov+=(fv-this.fov)*Math.min(1,dt*4);cam.fov=this.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    U.uCam.value.copy(cam.position);U.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uInvVP.value.copy(U.uVP.value).invert();
    U.uOff.value.set(Math.round(cam.position.x/2)*2,cam.position.z);
    const st=this.v.copy(U.uSunD.value).multiplyScalar(1000).add(cam.position).project(cam);U.uSun.value.set(st.x*.5+.5,st.y*.5+.5);const off=Math.max(Math.abs(st.x),Math.abs(st.y));U.uOn.value=Math.max(0,Math.min(1,(1.7-off)*1.6));U.uSunV.value=Math.max(0,Math.min(1,(1.05-off)*3));
    U.uSpeed.value=sp+(G.boost>0?.8:0);U.uHurt.value=Math.max(this.shake*.8,G.gap<28&&!menu?(1-G.gap/28)*(.5+.3*Math.sin(t*7)):0);
    this.sun.target.position.set(G.x,0,z-38);this.sun.position.copy(this.sun.target.position).addScaledVector(U.uSunD.value,190).add(this.sv.set(0,24,0));
    // objects
    this.world.objects(G,t);let n=0;this.e.set(0,t*3,0);this.q.setFromEuler(this.e);
    for(const s of G.sparks){if(s.got||n>=220)continue;if(s.d>G.d+420)break;this.sparks.setMatrixAt(n++,this.M.compose(this.sv.set(s.x,s.y+Math.sin(t*4+s.d*.1)*.18,-s.d),this.q,this.v.set(1,1.35,1)))}
    this.sparks.count=n;this.sparks.instanceMatrix.needsUpdate=true;
    let vi=0;for(const o of G.obs)if(o.k==='vent'&&o.d>G.d-30&&o.d<G.d+480&&vi<4)U.uVent.value[vi++].set(o.x,-o.d,7,1);for(;vi<4;vi++)U.uVent.value[vi].w=0;
    const w=this.wave;w.position.set(0,0,z+(opt.waveZ??0));w.material.uniforms.uG.value=G.gap;w.material.uniforms.uRise.value=G.over?Math.min(1,(opt.rise||0)):0;w.visible=!menu;
    this.simParts(dt);
    // 1 clouds (small) 2 solid world + sky 3 water with reflections 4 light passes 5 final
    const m=this.m;U.tCloud.value=this.CL.texture;U.uClouds.value=Q.cloud?1:0;
    if(Q.cloud)this.pass(m.cloud,this.CL);
    r.setRenderTarget(this.A);r.clear(true,true,false);r.render(this.scene,cam);
    U.tCol.value=this.A.texture;U.tDep.value=this.A.depthTexture;
    r.setRenderTarget(this.B);r.clear(true,true,false);m.copy.uniforms.tCol.value=this.A.texture;this.pass(m.copy,this.B);
    if(this.pts)this.pts.material.uniforms.uPx.value=this.H/(2*Math.tan(this.fov*Math.PI/360));
    r.render(this.ws,cam);
    const F=m.fin.uniforms;F.tCol.value=this.B.texture;
    if(Q.fog){this.pass(m.fog,this.FG);m.fogb.uniforms.tCol.value=this.FG.texture;m.fogb.uniforms.uDir.value.set(1/this.FG.width,1/this.FG.height);this.pass(m.fogb,this.F2);F.tFog.value=this.F2.texture;F.uFPx.value.set(1/this.FG.width,1/this.FG.height)}
    if(Q.rays){this.pass(m.rays,this.R2);const b=m.blur.uniforms;b.tCol.value=this.R2.texture;b.uDir.value.set((U.uSun.value.x-.5)*.004+.002,.003);this.pass(m.blur,this.RY);F.tRays.value=this.RY.texture}
    if(Q.bloom){m.bright.uniforms.tCol.value=this.B.texture;m.bright.uniforms.uPx.value.set(1/this.W,1/this.H);this.pass(m.bright,this.BR);const b=m.blur.uniforms,bl=(s,d,x,y)=>{b.tCol.value=s.texture;b.uDir.value.set(x,y);this.pass(m.blur,d)};
      bl(this.BR,this.B1,1/this.B1.width,0);bl(this.B1,this.B2,0,1/this.B1.height);bl(this.B2,this.B1,2.2/this.B1.width,0);bl(this.B1,this.B2,0,2.2/this.B1.height);F.tBloom.value=this.B2.texture;
      if(Q.ana){bl(this.BR,this.S1,.014,0);bl(this.S1,this.S2,.042,0);F.tStreak.value=this.S2.texture}}
    this.pass(m.fin,null);
  }
  skin(i){const s=SKINS[i],u=this.craft.userData;u.body.color.set(s.c);u.acc.color.set(s.a)}
}
