import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {K,OFF,height} from './core.js';
const TAU=Math.PI*2,c3=h=>new T.Color(h);
export const WORLDS=[
 {n:'Golden Sea',sand:'#f2a04a',shade:'#7d4258',top:'#2b74b8',hor:'#ffdca6',sun:'#fff0c8',rock:'#a65a3c',glow:'#ffb23e',cry:0,lava:0,aur:0},
 {n:'Rose Salt',sand:'#f59aa4',shade:'#5d4390',top:'#5548b4',hor:'#ffc9bd',sun:'#ffe6dc',rock:'#8a4a78',glow:'#ff7ab0',cry:0,lava:0,aur:0},
 {n:'Glass Tide',sand:'#6fd3c0',shade:'#17507a',top:'#124a86',hor:'#d5ffe4',sun:'#f4ffe0',rock:'#2f8c9a',glow:'#5affd8',cry:1,lava:0,aur:.35},
 {n:'Ember Waste',sand:'#6a4a50',shade:'#1c1224',top:'#3c1434',hor:'#ff8b4c',sun:'#ffc07a',rock:'#3a2530',glow:'#ff5a1e',cry:0,lava:1,aur:0},
 {n:'Silver Moon',sand:'#c9d2f2',shade:'#33387c',top:'#0c1144',hor:'#8ba6ff',sun:'#f2f5ff',rock:'#6670b8',glow:'#9db4ff',cry:1,lava:0,aur:1}];
const W=WORLDS.map(w=>{const o={...w};for(const k of['sand','shade','top','hor','sun','rock','glow'])o[k]=c3(w[k]);return o});
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

// ---------- shared shader code ----------
const U={uT:{value:0},uPh:{value:new Float32Array(6)},uSun:{value:V()},uLit:{value:V()},uSand:{value:c3('#fff')},uShade:{value:c3('#fff')},uTop:{value:c3('#fff')},uHor:{value:c3('#fff')},uSunC:{value:c3('#fff')},uGlowC:{value:c3('#fff')},
 uNight:{value:0},uLava:{value:0},uAur:{value:0},uNoise:{value:null},uMod:{value:0},uPl:{value:V()},uLand:{value:new T.Vector4(0,0,0,0)},uDens:{value:.00135},uSteps:{value:8},uFlash:{value:0}};
const f=n=>Number(n).toFixed(6);
const COMMON=`
uniform float uT,uNight,uLava,uAur,uMod,uDens,uFlash;uniform vec3 uSun,uLit,uSand,uShade,uTop,uHor,uSunC,uGlowC;uniform sampler2D uNoise;
vec3 horizon(vec3 d){float g=max(dot(d,uSun),0.);return uHor*.82+uSunC*(pow(g,6.)*.1+pow(g,40.)*.35)*(1.-uNight*.8);}
vec3 fogged(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);float a=1.-exp(-pow(d*uDens,1.45)*(1.+.5*smoothstep(12.,-14.,wp.y)));return mix(c,horizon(v/d),clamp(a,0.,1.));}`;
const HEIGHT=`uniform float uPh[6];
float H(vec2 p){float x=p.x,d=p.y;
 float a0=sin(${f(K.a0[0])}*d+${f(K.a0[1])}*x+uPh[0]),a1=sin(${f(K.a1[0])}*d+${f(K.a1[1])}*x+uPh[1]);
 float th=${f(K.th)}*d+uPh[2]+.9*a0+.4*sin(${f(K.a3[0])}*d+${f(K.a3[1])}*x+uPh[3]);
 float A=9.2+2.6*a1,q=sin(th*.5),c=1.-sqrt(q*q*.985+.015);float t=clamp((abs(x)-46.)/130.,0.,1.);float sd=t*t*(3.-2.*t);
 return A*(.58*cos(th)+c*.95-.4)+sd*(15.+17.*sin(${f(K.a4[0])}*d+${f(K.a4[1])}*x+uPh[4])+6.*sin(${f(K.a5[0])}*d+${f(K.a5[1])}*x+uPh[5]));}`;
function noiseTex(){const n=256,d=new Uint8Array(n*n*4),g=(s,seed)=>{let a=seed;const r=()=>{a=(a*16807)%2147483647;return a/2147483647};const G=[...Array(s*s)].map(r);return(x,y)=>{x*=s;y*=s;const i=x|0,j=y|0,u=x-i,v=y-j,w=t=>t*t*(3-2*t),q=(a,b)=>G[(b%s)*s+a%s];const U=w(u),Z=w(v);return(q(i,j)*(1-U)+q(i+1,j)*U)*(1-Z)+(q(i,j+1)*(1-U)+q(i+1,j+1)*U)*Z}};
 const L=[4,8,16,32,64].map((s,i)=>g(s,77+i*31)),L2=[8,16,32,64,128].map((s,i)=>g(s,991+i*17));let a=12345;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,k=(j*n+i)*4;let v=0,w=0,m=.5;for(let o=0;o<5;o++){v+=L[o](x,y)*m;w+=L2[o](x,y)*m;m*=.5}a=(a*16807)%2147483647;d[k]=v*255;d[k+1]=w*255;d[k+2]=a&255;d[k+3]=(a>>8)&255}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

export class Gfx{
 constructor(cv){
  const r=this.r=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false});
  r.toneMapping=T.NoToneMapping;r.outputColorSpace=T.LinearSRGBColorSpace;r.autoClear=false;r.info.autoReset=false;
  this.sc=new T.Scene();this.cam=new T.PerspectiveCamera(62,1,.3,2600);U.uNoise.value=noiseTex();
  this.fov=62;this.cy=10;this.cx=0;this.shake=0;this.q=2;this.roll=0;this.pull=0;
  this.terrain();this.sky();this.makeThings();this.rider();this.particles();this.streaks();this.whale();this.post();
  this.pal={};this.w=0;this.setLight(0,1);this.setQ(2);
 }
 // ---------- sand ----------
 terrain(){
  const grid=(x0,x1,d0,d1,c)=>{const nx=Math.round((x1-x0)/c),nd=Math.round((d1-d0)/c),p=new Float32Array((nx+1)*(nd+1)*3),ix=new Uint16Array(nx*nd*6);let k=0;
   for(let j=0;j<=nd;j++)for(let i=0;i<=nx;i++){p[k++]=x0+i*c;p[k++]=0;p[k++]=d0+j*c}k=0;
   for(let j=0;j<nd;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix[k++]=a;ix[k++]=a+1;ix[k++]=b;ix[k++]=a+1;ix[k++]=b+1;ix[k++]=b}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));return g};
  const lv=[[-66,66,-27,162,1.5,null],[-256,256,-40,440,5,[-60,60,-20,150]],[-1400,1400,-48,2000,26,[-225,225,-20,400]]];
  this.lv=lv.map(([a,b,c,d,s,hole],i)=>{
   const m=new T.ShaderMaterial({uniforms:{...U,uSnap:{value:0},uHole:{value:new T.Vector4(...(hole||[1,0,1,0]))},uCell:{value:s}},vertexShader:COMMON.replace(/vec3 horizon[\s\S]*/,'')+HEIGHT+`
   uniform float uSnap,uCell,uSteps;uniform vec4 uHole;varying vec3 vW,vN;varying float vS,vH;
   void main(){vec2 p=vec2(position.x,position.z-uSnap);float h=H(p);float e=max(.5,uCell*.35);
    float hx=H(p+vec2(e,0.)),hd=H(p+vec2(0.,e));vN=normalize(vec3(-(hx-h)/e,1.,(hd-h)/e));
    vec2 L=normalize(vec2(uLit.x,-uLit.z));float tn=uLit.y/length(uLit.xz);float o=0.,t=2.5;
    for(int i=0;i<10;i++){if(float(i)>=uSteps)break;float q=H(p+L*t)-(h+.25+t*tn);o=max(o,q/(t*.07+.35));t*=1.55;}
    vS=1.-clamp(o,0.,1.);vH=h;float y=h;
    if(p.x>uHole.x&&p.x<uHole.y&&p.y>uHole.z&&p.y<uHole.w)y-=uCell*1.4;
    vW=vec3(p.x,y,-p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:COMMON+`uniform vec3 uPl;uniform vec4 uLand;varying vec3 vW,vN;varying float vS,vH;
   void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 g=vec2(vW.x,uMod-vW.z);
    vec4 n1=texture2D(uNoise,g/64.),n2=texture2D(uNoise,g/16.);vec3 N=normalize(vN);float nr=exp(-D*.022);
    float ph=(g.y+g.x*.35)*2.35+n1.r*16.+n2.r*3.;float rp=cos(ph)*(.5+.5*n1.g);float lod=exp(-D*.03);
    N=normalize(N+vec3(.25,0.,-1.)*rp*.34*lod+vec3(n2.r-.5,0.,n2.g-.5)*.32*exp(-D*.008));
    float nl=dot(N,uLit);float df=smoothstep(.02,.8,nl);float sh=vS;
    float pd=length(vec2(vW.x-uPl.x,(vW.z-uPl.z)*.6));float ps=1.-smoothstep(.3,1.5+uPl.y*.05,pd);sh*=1.-ps*.75/(1.+uPl.y*.05);
    vec3 amb=uShade*(.62+.38*N.y)+uTop*.13*N.y;vec3 c=mix(amb,uSand*uSunC*1.12,df*sh)*(.8+.4*n1.g);
    c+=uSand*uSunC*.12*(1.-sh)*max(N.y-.6,0.);
    vec3 h=normalize(uLit-v);float nh=max(dot(N,h),0.);c+=uSunC*pow(nh,40.)*.2*sh*df;
    float gl=texture2D(uNoise,g*.37).a;float g2=texture2D(uNoise,g*.37+v.xy*.9).b;c+=uSunC*step(.93,gl)*step(.8,g2)*(.35+1.7*pow(nh,6.))*nr*(.25+sh);
    float fr=pow(1.-max(dot(N,-v),0.),4.);c+=mix(uHor,uSunC,.5)*fr*.16*(.3+.7*sh);
    float low=smoothstep(-5.,-11.,vH+n1.r*5.);float vein=smoothstep(.07,.0,abs(n1.r-.5+.1*(n2.g-.5)));
    c=mix(c,c*.3,low*uLava*.7);c+=uGlowC*uLava*low*(vein*3.2+.25)*(.8+.3*sin(uT*1.4+n1.g*9.));
    c+=uGlowC*uAur*(.05+.1*rp*lod)*low*2.;
    if(uLand.w>0.){float r=length(vec2(vW.x-uLand.x,vW.z-uLand.z));float R=2.1+.25*sin(uT*9.);float k=smoothstep(.45,.0,abs(r-R))+smoothstep(.9,0.,r)*.45;
     c+=mix(vec3(.9,.9,1.)*.35,vec3(.35,1.5,.7)*1.5,uLand.y)*k*uLand.w;}
    gl_FragColor=vec4(fogged(c,vW)*(1.+uFlash),1.);}`});
   const o=new T.Mesh(grid(a,b,c,d,s),m);o.frustumCulled=false;o.renderOrder=i;this.sc.add(o);o.cell=s;return o});
 }
 // ---------- sky ----------
 sky(){
  const m=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:COMMON+`varying vec3 d;
  float rid(float a,float f,float s){return texture2D(uNoise,vec2(a*f+s,s)).r;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 hz=horizon(v);vec3 c=mix(hz,uTop,1.-exp(-y*4.2));float az=atan(v.x,-v.z);
   float sd=dot(v,uSun);
   // big ringed planet
   vec3 pd=normalize(vec3(-.42,.36,-1.));vec3 px=normalize(cross(pd,vec3(0.,1.,0.))),py=cross(px,pd);vec2 q=vec2(dot(v,px),dot(v,py))/.17;float rr=length(q);
   if(dot(v,pd)>0.){float z=sqrt(max(1.-rr*rr,0.));vec3 pn=normalize(vec3(q,z));float lt=smoothstep(-.1,.9,dot(pn,normalize(vec3(-.75,-.1,.4))));float bd=texture2D(uNoise,vec2(.1+q.x*.05,q.y*.45+q.x*.1)).r;
     vec3 pc=mix(uTop,mix(uHor,uSunC,.5),.25+lt*.75)*(.75+.5*bd);float vis=.34+.5*uNight+.3*uAur;c=mix(c,pc,smoothstep(1.,.985,rr)*vis*(.35+.65*lt));
     vec2 rq=mat2(.94,-.34,.34,.94)*q;rq.y*=4.2;float rl=length(rq);float ring=smoothstep(1.35,1.42,rl)*smoothstep(2.15,2.05,rl)*(.45+.55*texture2D(uNoise,vec2(rl*.9,.3)).g);float behind=step(0.,rq.y)*smoothstep(1.,.98,rr);c=mix(c,mix(uHor,uSunC,.6),ring*(1.-behind)*.55*vis*1.3);}
   // clouds
   vec2 cu=v.xz/(y+.16);float cl=texture2D(uNoise,cu*vec2(.05,.16)+vec2(uT*.0012,0.)).r*.65+texture2D(uNoise,cu*vec2(.13,.4)+vec2(uT*.002,.4)).g*.35;
   float ca=smoothstep(.47,.74,cl)*smoothstep(.02,.14,y)*smoothstep(.95,.3,y);vec3 cc=mix(mix(uTop,uHor,.55),uSunC*1.05+uHor*.1,smoothstep(.35,.95,sd)*.8+.2);c=mix(c,cc,ca*.72*(1.-uNight*.6));
   // stars, aurora
   vec2 su=vec2(az*3.,v.y*4.);vec4 st=texture2D(uNoise,su*1.3);float s1=step(.985,st.a)*step(.75,st.b);c+=vec3(.9,.95,1.)*s1*(max(uNight,uAur*.8))*smoothstep(.05,.3,y)*(.6+.5*sin(uT*3.+st.b*60.))*1.4;
   float au=texture2D(uNoise,vec2(az*.35+uT*.004,uT*.003)).r;float ab=smoothstep(.16,.0,abs(y-.2-au*.34))*(.5+.5*texture2D(uNoise,vec2(az*3.,uT*.01)).g);c+=mix(vec3(.1,1.,.6),vec3(.55,.25,1.),clamp(y*2.2,0.,1.))*ab*uAur*.5;
   // sun
   float dk=smoothstep(.99885,.99915,sd);c+=uSunC*(pow(max(sd,0.),900.)*.9+pow(max(sd,0.),90.)*.35);c=mix(c,uSunC*3.4,dk*(1.-uNight*.65));
   // far mountains
   float h2=.035+.085*rid(az,.32,.21)+.02*rid(az,1.7,.5),h1=.008+.07*rid(az,.55,.73)+.014*rid(az,2.9,.1);
   c=mix(c,mix(hz,uTop,.34),smoothstep(h2+.002,h2-.002,v.y)*.75);c=mix(c,mix(hz,mix(uShade,uTop,.4),.42),smoothstep(h1+.0015,h1-.0015,v.y)*.85);
   c=mix(c,hz,smoothstep(.03,-.01,v.y));
   gl_FragColor=vec4(c*(1.+uFlash),1.);}`});
  const o=new T.Mesh(new T.SphereGeometry(10,48,32),m);o.frustumCulled=false;o.renderOrder=9;this.sc.add(o);
 }
 // ---------- solid object material ----------
 mat(o={}){return new T.ShaderMaterial({uniforms:{...U,uTint:{value:c3('#fff')},uFl:{value:0},uRim:{value:o.rim??.6}},side:o.side??T.FrontSide,transparent:!!o.tr,depthWrite:!o.tr,defines:o.defs||{},
  vertexShader:`attribute vec4 color;varying vec4 vC;varying vec3 vW,vN;varying vec3 vI;
  void main(){vC=color;vec4 p=vec4(position,1.);vec3 n=normal;vI=vec3(1.);
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
  #ifdef USE_INSTANCING_COLOR
   vI=instanceColor;
  #endif
  #endif
   vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:COMMON+`uniform vec3 uTint;uniform float uFl,uRim;varying vec4 vC;varying vec3 vW,vN,vI;
  void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 v=normalize(vW-cameraPosition);vec3 b=vC.rgb*uTint*vI;
   #ifdef ROCK
   float s=texture2D(uNoise,vec2(vW.y*.09,.3)+vW.xy*.004).r;float s2=texture2D(uNoise,vec2(vW.x+vW.z-uMod,vW.y*3.)*.02).g;b*=.62+.55*s+.25*s2;N=normalize(N+vec3(0.,(s-.5)*.9,(s2-.5)*.5));
   #endif
   float df=smoothstep(-.25,.8,dot(N,uLit));vec3 amb=mix(uShade,uTop,N.y*.5+.5)*.85+uSand*.16*max(-N.y,0.);
   vec3 c=b*(amb+uSunC*1.15*df);vec3 h=normalize(uLit-v);c+=uSunC*pow(max(dot(N,h),0.),30.)*.35;
   c+=mix(uHor,uSunC,.6)*pow(1.-max(dot(N,-v),0.),3.)*uRim*.7;
   #ifdef WING
   c=b*(amb*.9+uSunC*(.55+.75*abs(dot(N,uLit))));c+=mix(uHor,uSunC,.6)*pow(1.-abs(dot(N,v)),3.)*.35;
   #endif
c+=b*vC.a*3.;c=mix(c,vec3(2.),uFl);
   gl_FragColor=vec4(fogged(c,vW),1.);}`})}
 makeThings(){
  const paint=(g,col,glow=0,fn)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*4),c=c3(col),p=g.attributes.position;for(let i=0;i<n;i++){const k=fn?fn(p.getX(i),p.getY(i),p.getZ(i)):1;a[i*4]=c.r*k;a[i*4+1]=c.g*k;a[i*4+2]=c.b*k;a[i*4+3]=glow}g.setAttribute('color',new T.BufferAttribute(a,4));return g};
  const at=(g,x,y,z,rx=0,ry=0,rz=0,s=1,sy=s,sz=s)=>g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(s,sy,sz)));
  this.paint=paint;this.at=at;const M=a=>mergeGeometries(a);
  const wob=(g,a,fq=1)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=Math.sin(x*2.1*fq+y*1.3+1)*Math.sin(z*2.7*fq-y*.9)+.5*Math.sin(x*5.1*fq+z*4.3*fq+y*3.1);p.setXYZ(i,x+x*n*a,y,z+z*n*a)}g.computeVertexNormals();return g};
  const spire=()=>{const P=[[0,1.02],[.3,1],[.5,.94],[.42,.84],[.62,.78],[.66,.66],[.5,.56],[.74,.44],[.7,.32],[.95,.18],[1.15,.04],[1.3,-.2]].reverse().map(a=>new T.Vector2(...a));return paint(wob(new T.LatheGeometry(P,11),.16),'#ffffff')};
  const cry=()=>{const A=[];[[0,0,0,1,.42],[.5,.25,-.5,.62,.28],[-.55,-.1,.55,.7,.3],[.1,-.6,.1,.5,.26],[-.3,.55,.35,.45,.22]].forEach(([x,z,r,h,w])=>{const c=new T.CylinderGeometry(w*.8,w,h*.72,6,1);at(c,0,h*.36,0);const t=new T.ConeGeometry(w*.8,h*.28,6,1);at(t,0,h*.86,0);for(const g of[c,t])A.push(paint(at(g.toNonIndexed(),x,-.05,z,z*.5,0,r),'#ffffff',.16))});const g=M(A);g.computeVertexNormals();return g};
  const inst=(g,n,m)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.setColorAt(0,c3('#fff'));this.sc.add(o);return o};
  const rock=this.mat({defs:{ROCK:1}}),pl=this.mat();
  // old stone arch
  const arch=()=>{const A=[];const n=13;for(let i=0;i<n;i++){const a=Math.PI*(i+.5)/n,R=9;const b=wob(new T.BoxGeometry(2.6,2.35+.3*Math.sin(i*5),3+.5*Math.sin(i*3),3,3,3),.05,.8);A.push(paint(at(b,Math.cos(a)*R,Math.sin(a)*R*1.25+1,0,0,0,a),'#ffffff'))}
   for(const s of[-1,1]){A.push(paint(at(wob(new T.BoxGeometry(4,3.4,4.4,3,3,3),.05),s*9,0,0),'#ffffff'))}
   A.push(paint(at(new T.OctahedronGeometry(.9),0,15.1,0),'#ffffff',1.2));return M(A)};
  const ribs=()=>{const A=[];for(let k=0;k<7;k++){const s=1-Math.abs(k-2.6)*.07;for(const q of[-1,1]){const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(V(q*(Math.sin(t*2.5)*8.2*s+.3),11*s-t*t*13*s+1,-Math.sin(t*3)*1.2))}
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.5,7);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.floor(i/8)/14,c=new T.CatmullRomCurve3(pts).getPoint(Math.min(r,1)),w=1.15-r*.85;p.setXYZ(i,c.x+(p.getX(i)-c.x)*w,c.y+(p.getY(i)-c.y)*w,c.z+(p.getZ(i)-c.z)*w)}g.computeVertexNormals();A.push(paint(at(g,0,0,-(k-3)*6),'#fff4de'))}
   A.push(paint(at(new T.SphereGeometry(1.2,10,8),0,11*s+1.3,-(k-3)*6,0,0,0,1,.8,1.9),'#fff4de'))}return M(A)};
  const ring=()=>M([paint(new T.TorusGeometry(5,.2,10,64),'#bff4ff',1.1),paint(new T.TorusGeometry(5.55,.07,6,64),'#ffffff',1.4),...[...Array(8)].map((_,i)=>paint(at(new T.ConeGeometry(.35,1.1,4),Math.cos(i*TAU/8)*6.1,Math.sin(i*TAU/8)*6.1,0,0,0,i*TAU/8+Math.PI/2),'#bff4ff',.9))]);
  const ruinA=()=>{const A=[];for(let i=0;i<6;i++)A.push(paint(at(new T.CylinderGeometry(1.5-.04*i,1.6,2.6,12),.06*Math.sin(i*4),i*2.6,0,0,i,0),'#ffffff'));A.push(paint(at(new T.BoxGeometry(4,1,4),0,15,0),'#ffffff'));A.push(paint(at(new T.BoxGeometry(3.2,1,3.2),.5,16,0,0,.3,.06),'#ffffff'));return M(A)};
  const ruinB=()=>paint(at(new T.TorusGeometry(11,1.5,8,40,4.4),0,5,0,.2,.5,-.6),'#ffffff');
  this.P={rock:inst(spire(),40,rock),cry:inst(cry(),40,pl),arch:inst(arch(),5,rock),ribs:inst(ribs(),5,pl),ring:inst(ring(),8,pl),d0:inst(spire(),40,rock),d1:inst(ruinA(),30,rock),d2:inst(ruinB(),20,rock),
   orb:inst(paint(new T.OctahedronGeometry(.5),'#ffa41c',.55),110,pl),stone:inst(M([paint(new T.IcosahedronGeometry(1.25,2),'#ffe08a',1.6),...[...Array(8)].map((_,i)=>paint(at(new T.ConeGeometry(.28,1,4),Math.cos(i*TAU/8)*2.1,Math.sin(i*TAU/8)*2.1,0,0,0,i*TAU/8-Math.PI/2),'#ffb02e',1.3))]),6,pl)};
  // gate between lands
  const G=[];for(let i=0;i<24;i++){const a=i*TAU/24,b=wob(new T.BoxGeometry(6,5.8,6,3,3,3),.04,.5);G.push(paint(at(b,Math.cos(a)*26,Math.sin(a)*26,0,0,0,a),i%2?'#8f7c74':'#a8948a'))}
  for(let i=0;i<12;i++){const a=i*TAU/12;G.push(paint(at(new T.OctahedronGeometry(1.1),Math.cos(a)*26,Math.sin(a)*26,3.4),'#ffd27a',1.3))}G.push(paint(new T.TorusGeometry(22.6,.22,8,96),'#ffe9b0',1.5));
  this.gate=new T.Mesh(M(G),this.mat({defs:{ROCK:1}}));this.gate.frustumCulled=false;this.sc.add(this.gate);
  this.gateF=new T.Mesh(new T.CircleGeometry(22.5,48),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:`varying vec2 p;void main(){p=position.xy/22.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:COMMON+`varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x);float n=texture2D(uNoise,vec2(a/6.283*2.+r*.5-uT*.04,r*.4-uT*.08)).r;gl_FragColor=vec4(mix(uSunC,uGlowC,.4)*(smoothstep(.45,.7,n)*.5*r+pow(r,7.)*.7),1.);}`}));this.sc.add(this.gateF);
  this.D=new T.Object3D();
 }
 // ---------- rider ----------
 rider(){
  const {paint,at}=this,M=mergeGeometries,cap=(r,l)=>new T.CapsuleGeometry(r,l,6,14),sp=(r)=>new T.SphereGeometry(r,20,16);
  const R=this.rg=new T.Group();this.sc.add(R);this.flipG=new T.Group();R.add(this.flipG);this.flipG.position.y=1.1;const F=new T.Group();F.position.y=-1.1;this.flipG.add(F);this.F=F;
  const add=(par,gs,o)=>{const m=new T.Mesh(M(gs),this.mat(o));m.frustumCulled=false;par.add(m);return m};
  // board
  const bs=new T.Shape();bs.moveTo(0,1.75);bs.bezierCurveTo(.5,1.6,.52,.6,.42,0);bs.bezierCurveTo(.5,-.7,.5,-1.2,.3,-1.5);bs.lineTo(-.3,-1.5);bs.bezierCurveTo(-.5,-1.2,-.5,-.7,-.42,0);bs.bezierCurveTo(-.52,.6,-.5,1.6,0,1.75);
  const bg=new T.ExtrudeGeometry(bs,{depth:.09,bevelEnabled:true,bevelSize:.04,bevelThickness:.03,bevelSegments:2,curveSegments:14});bg.rotateX(-Math.PI/2);const bp=bg.attributes.position;for(let i=0;i<bp.count;i++){const z=bp.getZ(i);bp.setY(i,bp.getY(i)+(z<-.7?(z+.7)**2*.42:z>1?(z-1)**2*.5:0))}bg.computeVertexNormals();
  this.boardM=add(F,[paint(bg,'#ffffff',0,(x,y,z)=>Math.abs(x)<.1?1.5:.85)],{rim:.8});
  this.boardG=add(F,[paint(at(new T.BoxGeometry(.1,.05,2.3),.34,.02,0),'#ffffff',1),paint(at(new T.BoxGeometry(.1,.05,2.3),-.34,.02,0),'#ffffff',1),paint(at(new T.ConeGeometry(.1,.5,8),0,.06,1.6,Math.PI/2),'#ffffff',1.6)]);
  // body: pivot at hips
  const B=this.body=new T.Group();B.position.set(0,.16,0);F.add(B);
  const suit='#26406e',s2='#35598f',wh='#f4efe6',bl='#1b2338';
  const leg=(x,z,k)=>[paint(at(cap(.16,.34),x,.3,z,k,0,-x*.5),suit),paint(at(cap(.19,.3),x*.75,.72,z*.5,-k*1.4,0,x*.3),s2),paint(at(sp(.2),x*.95,.52,z*.85,0,0,0,1,.8,1.1),wh),paint(at(sp(.2),x,.1,z-.06,0,0,0,.95,.65,1.5),bl)];
  this.legs=add(B,[...leg(.24,-.42,.25),...leg(-.24,.42,-.25)]);
  const U2=this.torso=new T.Group();U2.position.y=.95;B.add(U2);
  add(U2,[paint(at(sp(.36),0,.02,0,0,0,0,1,.8,.85),suit),paint(at(new T.CylinderGeometry(.37,.33,.1,18),0,.16,0),'#e9a13b'),paint(at(sp(.44),0,.48,0,0,0,0,1,1.05,.82),wh,0,(x,y)=>y>.55?1:.9),paint(at(new T.TorusGeometry(.24,.1,8,20),0,.84,0,Math.PI/2),'#e4573d'),
   paint(at(new T.BoxGeometry(.42,.5,.24,3,3,3),0,.52,.34),bl),paint(at(new T.CylinderGeometry(.12,.12,.05,16),0,.56,.48,Math.PI/2),'#ffd76a',1.4)]);
  const arm=q=>[paint(at(cap(.13,.32),q*.5,.56,-.05,.2,0,q*.95),wh),paint(at(cap(.12,.3),q*.86,.42,-.16,.9,0,q*.9),s2),paint(at(sp(.15),q*1.05,.36,-.34),'#e9a13b')];
  this.arms=add(U2,[...arm(1),...arm(-1)]);
  const Hd=this.head=new T.Group();Hd.position.y=1.14;U2.add(Hd);
  add(Hd,[paint(at(sp(.4),0,.08,0,0,0,0,1,.98,1.06),wh),paint(at(new T.SphereGeometry(.36,20,14,0,TAU,0,1.25),0,.05,-.13,-Math.PI/2+.15),'#ffb52e',.35),paint(at(new T.TorusGeometry(.4,.045,8,32,Math.PI),0,.08,0,0,Math.PI/2),'#e4573d'),...[-1,1].map(q=>paint(at(new T.CylinderGeometry(.13,.15,.1,16),q*.4,.05,0,0,0,Math.PI/2),'#e4573d')),paint(at(new T.ConeGeometry(.07,.42,8),0,.56,.16,.5),'#e4573d')]);
  // wing
  const wing=q=>{const nx=12,nz=5,p=[],ix=[],c=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/nz,x=u*3.4,le=-.55+u*u*1.15-.35*Math.sin(u*3.1),ch=(1.55*(1-u*.72))*(1+.13*Math.abs(Math.sin(u*Math.PI*3)));p.push(q*x,Math.sin(u*2.3)*.55+Math.sin(v*3.1)*.16*(1-u*.5),le+v*ch);
     const rib=Math.abs((u*6)%1-.5)>.43?1:0,ed=v<.1?1:0,st=v>.55&&v<.85?1:0;const a=c3(ed?'#fff3d6':rib?'#3a2450':st?'#ffd05e':'#ffffff');c.push(a.r,a.g,a.b,ed?.5:0)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix.push(...(q>0?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]))}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,this.mat({side:T.DoubleSide,defs:{WING:1}}));m.frustumCulled=false;const P=new T.Group();P.position.set(q*.16,.72,.38);P.add(m);U2.add(P);P.m=m;return P};
  this.wR=wing(1);this.wL=wing(-1);this.open=0;this.crouch=0;this.lean=0;this.pitch=0;
  // ribbons
  const rib=(n,w,col,glow,flat,tr)=>{const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(n*6),3),no=new T.BufferAttribute(new Float32Array(n*6).fill(0),3),c=new Float32Array(n*8),C=c3(col),ix=[];for(let i=0;i<n;i++){no.setXYZ(i*2,0,1,0);no.setXYZ(i*2+1,0,1,0);const a=1-i/(n-1);for(const k of[0,1]){const j=(i*2+k)*4;if(tr){c[j]=C.r;c[j+1]=C.g;c[j+2]=C.b;c[j+3]=a*a*glow}else{c[j]=C.r;c[j+1]=C.g;c[j+2]=C.b;c[j+3]=glow}}if(i<n-1){const b=i*2;ix.push(b,b+2,b+1,b+1,b+2,b+3)}}
   g.setAttribute('position',p);g.setAttribute('normal',no);g.setAttribute('color',new T.BufferAttribute(c,4));g.setIndex(ix);
   const m=new T.Mesh(g,tr?new T.ShaderMaterial({uniforms:{...U,uA:{value:1},uC:{value:C.clone()}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:flat?T.NormalBlending:T.AdditiveBlending,vertexShader:`attribute vec4 color;varying float a;varying vec3 w;void main(){a=color.a;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:COMMON+`uniform float uA;uniform vec3 uC;varying float a;varying vec3 w;void main(){${flat?'gl_FragColor=vec4(fogged(uShade*.8,w),a*uA);':'gl_FragColor=vec4(uC*a*uA*1.6,1.);'}}`}):this.mat({side:T.DoubleSide}));
   m.frustumCulled=false;if(tr)m.renderOrder=20;this.sc.add(m);return{m,n,w,pts:[...Array(n)].map(()=>({x:0,y:0,s:0,vx:0,vy:0,on:1})),init:0}};
  this.scarf=[rib(16,.17,'#ff5a3c',.12),rib(13,.12,'#ffb52e',.15)];this.groove=rib(70,.62,'#000',.62,1,1);this.tips=[rib(26,.035,'#fff3cf',.8,0,1),rib(26,.035,'#fff3cf',.8,0,1)];
 }
 skin(b){const c=c3(b.c1),d=c3(b.c2);this.boardM.material.uniforms.uTint.value.copy(c);this.boardG.material.uniforms.uTint.value.copy(d);for(const w of[this.wL,this.wR])w.m.material.uniforms.uTint.value.copy(c);for(const t of this.tips)t.m.material.uniforms.uC.value.copy(d)}
 ribGeo(r,s0,vert,A=1){const p=r.m.geometry.attributes.position,a=p.array,P=r.pts;for(let i=0;i<r.n;i++){const q=P[i],n=P[Math.min(i+1,r.n-1)],b=P[Math.max(i-1,0)];let dx=b.x-n.x,ds=b.s-n.s,l=Math.hypot(dx,ds)||1;const w=r.w*(r.taper?1-i/r.n*.5:1)*(q.on?1:0);let ox=ds/l*w,os=-dx/l*w,oy=0;if(vert){oy=w*.5;ox*=.85}const k=i*6;a[k]=q.x+ox;a[k+1]=q.y+oy;a[k+2]=-(q.s+os-s0);a[k+3]=q.x-ox;a[k+4]=q.y-oy;a[k+5]=-(q.s-os-s0)}p.needsUpdate=true;if(r.m.material.uniforms.uA)r.m.material.uniforms.uA.value=A}
 push(r,x,y,s,on){const P=r.pts;if(!r.init||Math.abs(P[1].s-s)>40){for(const q of P){q.x=x;q.y=y;q.s=s;q.on=0}r.init=1}P[0].x=x;P[0].y=y;P[0].s=s;P[0].on=on;if(Math.hypot(P[0].s-P[1].s,P[0].y-P[1].y,P[0].x-P[1].x)>1.25){const l=P.pop();l.x=x;l.y=y;l.s=s;l.on=on;P.splice(1,0,l)}}
 // ---------- particles ----------
 particles(){const n=this.pn=900;this.pp=[...Array(n)].map(()=>({l:0,m:1,x:0,y:0,s:0,vx:0,vy:0,vs:0,z:1,r:1,g:1,b:1,a:1,add:0,gr:0}));this.pi=0;const g=new T.BufferGeometry();this.pa=new Float32Array(n*3);this.pc=new Float32Array(n*4);this.pz=new Float32Array(n*2);g.setAttribute('position',new T.BufferAttribute(this.pa,3));g.setAttribute('color',new T.BufferAttribute(this.pc,4));g.setAttribute('sz',new T.BufferAttribute(this.pz,2));
  const m=new T.ShaderMaterial({uniforms:{uH:{value:800}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 color;attribute vec2 sz;varying vec4 c;varying float ad;uniform float uH;void main(){c=color;ad=sz.y;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz.x*uH/max(-p.z,.5),uH*.4);}`,fragmentShader:`varying vec4 c;varying float ad;void main(){float r=length(gl_PointCoord-.5)*2.;float a=ad>.5?pow(max(1.-r,0.),2.2):smoothstep(1.,.15,r);a*=c.a;gl_FragColor=vec4(c.rgb*a*(1.+ad*1.5),a*(1.-ad));}`});
  this.pm=new T.Points(g,m);this.pm.frustumCulled=false;this.pm.renderOrder=30;this.sc.add(this.pm)}
 puff(x,y,s,o){const p=this.pp[this.pi=(this.pi+1)%this.pn];Object.assign(p,{x,y,s,vx:0,vy:0,vs:0,z:1,a:1,add:0,gr:0,gw:0,...o});p.l=p.m=o.m||1}
 burst(x,y,s,n,o){for(let i=0;i<n;i++){const a=Math.random()*TAU,e=Math.random()*2-1,v=(o.v||8)*(.4+Math.random()*.6),q=Math.sqrt(1-e*e);this.puff(x,y,s,{...o,vx:Math.cos(a)*q*v+(o.bx||0),vy:e*v+(o.by||0),vs:Math.sin(a)*q*v+(o.bs||0),m:(o.m||.8)*(.6+Math.random()*.6)})}}
 stepP(dt,s0){for(let i=0;i<this.pn;i++){const p=this.pp[i],k=i*3,j=i*4;if(p.l>0){p.l-=dt;p.vy-=p.gr*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.s+=p.vs*dt;const dr=Math.exp(-dt*1.4);p.vx*=dr;p.vs*=dr;p.z+=p.gw*dt;const t=Math.max(p.l/p.m,0);this.pa[k]=p.x;this.pa[k+1]=p.y;this.pa[k+2]=-(p.s-s0);this.pc[j]=p.r;this.pc[j+1]=p.g;this.pc[j+2]=p.b;this.pc[j+3]=p.a*Math.min(1,t*1.8);this.pz[i*2]=p.z;this.pz[i*2+1]=p.add}else{this.pz[i*2]=0;this.pa[k+1]=-9999}}
  const a=this.pm.geometry.attributes;a.position.needsUpdate=a.color.needsUpdate=a.sz.needsUpdate=true}
 streaks(){const n=46;this.sk=new T.InstancedMesh(new T.BoxGeometry(.025,.025,1),new T.ShaderMaterial({uniforms:{...U,uA:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`void main(){gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uA;uniform vec3 uSunC;void main(){gl_FragColor=vec4(uSunC*uA,1.);}`}),n);this.sk.frustumCulled=false;this.sk.renderOrder=25;this.sc.add(this.sk);this.ss=[...Array(n)].map(()=>({x:(Math.random()*2-1)*26,y:Math.random()*22-4,s:Math.random()*120-20}))}
 whale(){const N=30,M=16;this.wN=N;this.wM=M;const g=new T.BufferGeometry(),c=[],ix=[];for(let i=0;i<=N;i++)for(let j=0;j<M;j++){const a=j/M*TAU,be=-Math.cos(a);const k=be>.25?'#fff0dc':'#8d6a78';const C=c3(k),sp=Math.sin(i*2.3+j*4.1)>.86&&be<.1;c.push(C.r,C.g,C.b,sp?1:0)}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;ix.push(a,a+M,b,b,a+M,b+M)}
  // fins: flippers and tail
  this.fin=[];const fin=(t,off,pts)=>{const b=c.length/4;pts.forEach(()=>{const C=c3('#7c5c6c');c.push(C.r,C.g,C.b,0)});for(let i=1;i<pts.length-1;i++)ix.push(b,b+i,b+i+1);this.fin.push({t,off,pts,b})};
  for(const q of[-1,1]){fin(.3,0,[[0,-2,q*4],[5,-3.5,q*8],[10,-4,q*13],[9,-3.6,q*9],[5,-2,q*4]]);fin(.985,0,[[-2,0,0],[3,0,q*5],[8,.4,q*9],[6.5,.2,q*4],[4,0,0]])}
  fin(.66,0,[[-3,4,0],[1,7.4,0],[4,7.6,0],[3,4,0]]);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(c.length/4*3),3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(ix);g.computeVertexNormals();this.wh=new T.Mesh(g,this.mat({side:T.DoubleSide,rim:.9}));this.wh.frustumCulled=false;this.wh.visible=false;this.sc.add(this.wh)}
 whaleAt(e,s0,dt){const pos=u=>{const x=(-70+u*36)*e.dir;return[x,e.y-20+62*Math.max(0,1-((x)/74)**2)-Math.max(0,Math.abs(x)-74)*.9,e.s+Math.sin(u*.8)*4]};const p=this.wh.geometry.attributes.position,a=p.array,L=46,N=this.wN,M=this.wM;const head=e.t;
  const fr=t=>{const u=head-t*L/36,A=pos(u),B=pos(u+.05),dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);return{A,tx:dx/l,ty:dy/l}};
  for(let i=0;i<=N;i++){const t=i/N,F=fr(t);const r=6*Math.pow(Math.sin(Math.PI*Math.pow(t*.965+.03,.55)),.72)*(1-t*.35)+.15;for(let j=0;j<M;j++){const q=j/M*TAU,up=Math.cos(q)*r*(Math.cos(q)>0?.95:.8),sd=Math.sin(q)*r*.95,k=(i*M+j)*3;a[k]=F.A[0]-F.ty*up;a[k+1]=F.A[1]+F.tx*up*Math.sign(1);a[k+2]=-(F.A[2]+sd-s0);if(F.tx<0){a[k]=F.A[0]+F.ty*up;a[k+1]=F.A[1]-F.tx*up}}}
  for(const f of this.fin){const F=fr(f.t),fl=Math.sin(e.t*3+f.t*4)*.25;const s=F.tx<0?-1:1;f.pts.forEach((v,i)=>{const k=(f.b+i)*3,up=v[1]+Math.abs(v[2])*fl;a[k]=F.A[0]-F.tx*v[0]-F.ty*up*s;a[k+1]=F.A[1]-F.ty*v[0]+F.tx*up*s;a[k+2]=-(F.A[2]+v[2]-s0)})}
  p.needsUpdate=true;this.wh.geometry.computeVertexNormals();
  for(const t of[0,.3,.6,1]){const F=fr(t),h=height(F.A[0],F.A[2]);if(Math.abs(F.A[1]-h)<7&&e.t<5.2)for(let i=0;i<3;i++)this.puff(F.A[0]+(Math.random()*12-6),h+1,F.A[2]+Math.random()*12-6,{...this.sandC(),vx:(Math.random()*2-1)*9,vy:8+Math.random()*16,vs:(Math.random()*2-1)*9,z:3+Math.random()*4,gw:5,gr:20,m:1.4,a:.8})}
 }
 sandC(k=1){const c=this.dust;return{r:c.r*k,g:c.g*k,b:c.b*k}}
 // ---------- post ----------
 post(){const q=this.qs=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;this.qsc=new T.Scene();this.qsc.add(q);this.qc=new T.Camera();const vs=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,mk=(un,fs)=>new T.ShaderMaterial({uniforms:un,vertexShader:vs,fragmentShader:'varying vec2 u;'+fs,depthTest:false,depthWrite:false});
  this.mB=mk({t:{value:null},p:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.05,2.2,l),1.);}`);
  this.mG=mk({t:{value:null},d:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
  this.mR=mk({t:{value:null},s:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-u)*.045;vec2 p=u;vec3 c=vec3(0.);float w=1.;for(int i=0;i<20;i++){c+=texture2D(t,p).rgb*w;w*=.93;p+=d;}gl_FragColor=vec4(c*.055,1.);}`);
  this.mC=mk({t:{value:null},b:{value:null},b2:{value:null},r:{value:null},rk:{value:0},bk:{value:1},sp:{value:0},s:{value:new T.Vector2()},cold:{value:0},px:{value:new T.Vector2()}},`uniform sampler2D t,b,b2,r;uniform float rk,bk,sp,cold;uniform vec2 s,px;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 q=u-.5;vec3 c;if(sp>.02){vec2 o=q*dot(q,q)*.03*sp;c=vec3(texture2D(t,u-o).r,texture2D(t,u).g,texture2D(t,u+o).b);}else c=texture2D(t,u).rgb;
    c+=(texture2D(b,u).rgb*.5+texture2D(b2,u).rgb*.6)*bk+texture2D(r,u).rgb*rk;float vg=1.-dot(q,q)*(.62+cold*.9);c*=vg;c=mix(c,c*vec3(.72,.82,1.25),cold*.5);
    c=aces(c*.74);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.2);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`)}
 pass(m,rt){this.qs.material=m;this.r.setRenderTarget(rt);this.r.render(this.qsc,this.qc)}
 setQ(q){this.q=q;U.uSteps.value=[4,6,9][q];this.size()}
 size(){const w=innerWidth,h=innerHeight;if(!w||!h)return;const pr=Math.min(devicePixelRatio||1,[1,1.4,2][this.q]);let W=Math.round(w*pr),H=Math.round(h*pr);const mx=[9e5,1.6e6,2.9e6][this.q],k=Math.min(1,Math.sqrt(mx/(W*H)));W=Math.round(W*k);H=Math.round(H*k);
  this.r.setPixelRatio(1);this.r.setSize(W,H,false);this.W=W;this.H=H;for(const x of this.rts||[])x.dispose();
  const o={type:T.HalfFloatType,depthBuffer:false};const a=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:this.q==0?0:4});const s=(d)=>new T.WebGLRenderTarget(Math.max(2,W/d|0),Math.max(2,H/d|0),o);this.rt=a;this.b1=s(4);this.b2=s(4);this.c1=s(12);this.c2=s(12);this.rr=s(6);this.rts=[a,this.b1,this.b2,this.c1,this.c2,this.rr];
  this.cam.aspect=w/h;this.port=w<h;this.pm.material.uniforms.uH.value=H}
 // ---------- colours from land + sunlight ----------
 setLight(world,L){const i=Math.floor(world),k=world-i,a=W[i%5],b=W[(i+1)%5],mx=n=>a[n].clone().lerp(b[n],k),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const day=ss(.2,.85,L),nt=1-ss(0,.24,L),top=mx('top'),hor=mx('hor'),sun=mx('sun'),sand=mx('sand'),shade=mx('shade'),glow=mx('glow');
  const dt=c3('#3a2a78').lerp(top,.25),dh=c3('#ff6a3a').lerp(hor,.22),ds=c3('#ff7a34').lerp(sun,.2);
  top.copy(dt.lerp(top,day)).lerp(c3('#070b2a'),nt*.88);hor.copy(dh.lerp(hor,day)).lerp(c3('#3a2468'),nt*.85);sun.copy(ds.lerp(sun,day)).lerp(c3('#7a5cff').multiplyScalar(.55),nt*.9);shade.lerp(c3('#3a2468'),(1-day)*.35).lerp(c3('#10123a'),nt*.7);
  U.uTop.value.copy(top);U.uHor.value.copy(hor);U.uSunC.value.copy(sun);U.uSand.value.copy(sand);U.uShade.value.copy(shade).multiplyScalar(.95);U.uGlowC.value.copy(glow);U.uNight.value=nt;U.uLava.value=a.lava*(1-k)+b.lava*k;U.uAur.value=Math.max(a.aur*(1-k)+b.aur*k,nt*.25);
  const el=-.045+.34*Math.pow(L,.8),az=.13;U.uSun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));const le=.17+.36*L,la=1.02;U.uLit.value.set(Math.sin(la)*Math.cos(le),Math.sin(le),-Math.cos(la)*Math.cos(le));
  this.dust=sand.clone().lerp(hor,.35).multiply(sun.clone().multiplyScalar(.5).addScalar(.45)).multiplyScalar(.95);this.nt=nt;this.L=L}
 // ---------- draw one frame ----------
 draw(g,dt,o={}){ // g: Run
  const s0=g.s,D=this.D;U.uT.value+=dt;this.w+=(g.world-this.w)*Math.min(1,dt*1.1);if(g.world<this.w-.5||o.snap)this.w=g.world;this.setLight(this.w,this.Ls=(o.snap||this.Ls===undefined)?g.L:this.Ls+(g.L-this.Ls)*Math.min(1,dt*2));
  U.uFlash.value*=Math.exp(-dt*5);const k4=[K.a0[0],K.a1[0],K.th,K.a3[0],K.a4[0],K.a5[0]];for(let i=0;i<6;i++)U.uPh.value[i]=(k4[i]*s0+OFF[i])%(4*Math.PI);U.uMod.value=s0%6400;
  for(const l of this.lv)l.material.uniforms.uSnap.value=s0%l.cell;
  // rider pose
  const gr=g.grounded,hold=o.hold,sp=Math.hypot(g.v,g.vy),k=Math.min(1,dt*9);const wantO=gr?.3:hold?.34:1;this.open+=(wantO-this.open)*Math.min(1,dt*(wantO>.5?11:8));this.crouch+=((gr?(hold?.9:.35):hold?.85:.1)-this.crouch)*k;
  const pt=gr?Math.atan(g.vy/Math.max(g.v,1)):Math.atan2(g.vy,g.v)*.7+(hold?-.15:.08);this.pitch+=(pt-this.pitch)*Math.min(1,dt*(gr?16:7));this.lean+=(-g.vx*.021-this.lean)*k;
  this.rg.position.set(g.x,g.y+.05,0);this.rg.rotation.set(0,0,0);this.rg.rotation.order='YXZ';this.rg.rotation.y=-Math.atan2(g.vx,g.v)*.9;this.rg.rotation.x=this.pitch;this.rg.rotation.z=this.lean*1.1;
  this.flipG.rotation.x=g.flipT>0?g.rot:0;if(g.inv>0&&!g.over){this.flipG.rotation.y=Math.sin(g.inv*14)*.6*g.inv;this.rg.visible=Math.sin(g.inv*38)>-.55}else{this.flipG.rotation.y=0;this.rg.visible=true}
  this.body.rotation.y=-.55*(1-this.open);this.body.position.y=.16-.12*this.crouch;this.legs.scale.y=1-.24*this.crouch;this.torso.position.y=.95-.26*this.crouch;this.torso.rotation.x=-.25-.55*this.crouch-.3*this.open;this.torso.rotation.z=-this.lean*.6;this.head.rotation.x=.25+.45*this.crouch+.25*this.open;this.head.rotation.y=.35*(1-this.open);
  const op=this.open,fl=Math.sin(U.uT.value*17)*.035*op*(sp/40);for(const[w,q]of[[this.wR,1],[this.wL,-1]]){w.rotation.set(.25*(1-op),q*-.75*(1-op),q*(.1*op+.55*(1-op)+fl));w.scale.set(.5+.5*op,1,1)}
  this.rg.updateMatrixWorld(true);
  // scarf
  const nk=V(0,.84,.22).applyMatrix4(this.torso.matrixWorld);this.scarf.forEach((r,ri)=>{const P=r.pts;if(!r.init||Math.abs(P[1].s-s0)>30){P.forEach((q,i)=>{q.x=nk.x;q.y=nk.y;q.s=s0-i*.3;q.vx=q.vy=0;q.on=1});r.init=1}P[0].x=nk.x+(ri?.12:-.1);P[0].y=nk.y;P[0].s=s0-nk.z;const L=ri?.24:.27;
   for(let i=1;i<r.n;i++){const q=P[i],b=P[i-1],w=U.uT.value*(11+ri*3)-i*.75;let tx=b.x-g.vx*.008+Math.sin(w)*.07*(1+i*.07),ty=b.y-g.vy/Math.max(sp,8)*.22+Math.cos(w*.8)*.06-.015,ts=b.s-.27;q.x+=(tx-q.x)*Math.min(1,dt*22);q.y+=(ty-q.y)*Math.min(1,dt*22);q.s=ts;const dx=q.x-b.x,dy=q.y-b.y,ds=q.s-b.s,l=Math.hypot(dx,dy,ds)||1;q.x=b.x+dx/l*L;q.y=b.y+dy/l*L;q.s=b.s+ds/l*L}r.taper=1;this.ribGeo(r,s0,1)});
  const gy=height(g.x,s0-1.2);this.push(this.groove,g.x,gy+.07,s0-1.2,gr?1:0);this.ribGeo(this.groove,s0,0,.42);
  const ta=(gr?.0:Math.min(1,(sp-24)/22))*op;this.tips.forEach((t,i)=>{const q=V((i?-1:1)*3.3,.4,.5).applyMatrix4((i?this.wL:this.wR).matrixWorld);this.push(t,q.x,q.y,s0-q.z,op>.6?1:0);this.ribGeo(t,s0,1,Math.max(ta,.0)*(g.combo>=4?2.2:1))});
  // sand spray
  if(gr&&sp>9){const n=o.calm?1:sp>32?3:2;for(let i=0;i<n;i++){const q=Math.random()<.5?-1:1;this.puff(g.x+q*.4,g.y+.15,s0-1.4,{...this.sandC(.8+Math.random()*.3),vx:q*(1+Math.random()*4)-g.vx*.4,vy:g.vy*.25+1.5+Math.random()*(hold?6:3.5),vs:g.v*.45,z:.3+Math.random()*.45,gw:1.9,gr:9,m:.55+Math.random()*.35,a:.36})}}
  if(g.combo>=4||g.boost>0){const c=g.boost>0?[.5,1,1.2]:[1.3,.7,.2];for(let i=0;i<3;i++)this.puff(g.x+Math.random()*.8-.4,g.y+.3+Math.random()*.9,s0-1-Math.random()*g.v*dt,{r:c[0],g:c[1],b:c[2],vs:g.v*.72,vy:g.vy*.6+Math.random()*2,z:.5+Math.random()*.4,gw:-.8,add:1,m:.45,a:.55})}
  if(Math.random()<dt*24){const d=30+Math.random()*90,x=g.x+(Math.random()*2-1)*50;this.puff(x,height(x,s0+d)+.4,s0+d,{...this.sandC(1.05),vx:5,vy:.6,vs:-6,z:2.5,gw:3,a:.16,m:1.8})}
  // instanced things
  const cnt={};for(const n in this.P)cnt[n]=0;let wv=false,gv=false;const col=this.tc=this.tc||c3('#fff'),rk=w=>{const a=W[((w%5)+5)%5];return col.copy(a.rock).multiplyScalar(1.5)};
  const put=(n,e,y,sx,sy,sz,rx,ry,rz,c)=>{const m=this.P[n],i=cnt[n];if(i>=m.instanceMatrix.count)return;cnt[n]++;D.position.set(e.x,y,-(e.s-s0));D.rotation.set(rx,ry,rz);D.scale.set(sx,sy,sz);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,c)};
  const t=U.uT.value;this.wht=this.wht||c3('#fff');
  for(const e of g.ents){if(!e.on||e.s<s0-30&&e.k!='whale')continue;const cr=W[((e.w%5)+5)%5].cry;switch(e.k){
   case'orb':put('orb',e,e.y+Math.sin(t*3+e.s)*.15,1,1,1,t*1.5,t*2+e.s,0,this.wht);break;
   case'stone':put('stone',e,e.y+Math.sin(t*2)*.4,1,1,1,0,0,t,this.wht);break;
   case'rock':put(cr?'cry':'rock',e,e.y,e.R*(cr?1.5:1),e.H,e.R*(cr?1.5:1),0,e.a,0,cr?col.copy(W[e.w%5].glow).multiplyScalar(.8):rk(e.w));break;
   case'deco':{const sc=e.R;if(e.v==0)put(cr?'cry':'d0',e,e.y,8*sc*(cr?1.3:1),30*sc,8*sc*(cr?1.3:1),0,e.a,0,cr?col.copy(W[e.w%5].glow).multiplyScalar(.6):rk(e.w));else put('d'+e.v,e,e.y-1,sc*1.5,sc*1.5,sc*1.5,.06,e.a,.09,rk(e.w));break}
   case'arch':put('arch',e,e.y,1,1,1,0,0,0,rk(e.w));break;case'ribs':put('ribs',e,e.y,1,1,1,0,0,0,this.wht);break;
   case'ring':{const z=e.done?0:1;if(z)put('ring',e,e.y,1,1,1,0,0,t*.8,this.wht);break}
   case'gate':gv=true;this.gate.position.set(0,6,-(e.s-s0));this.gateF.position.copy(this.gate.position);break;
   case'whale':if(e.t>=0&&e.t<5.6){wv=true;this.whaleAt(e,s0,dt)}break}}
  for(const n in this.P){const m=this.P[n];m.count=cnt[n];m.visible=cnt[n]>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}this.wh.visible=wv;this.gate.visible=this.gateF.visible=gv;
  // landing mark, rider shadow
  const alt=g.y-height(g.x,s0);U.uPl.value.set(g.x,alt,0);const la=U.uLand.value;if(!gr&&g.air>.3&&!g.over&&!o.calm){const p=g.predict(hold);la.set(g.x+g.vx*.0,p.good?1:0,-(p.s-s0),Math.min(1,(g.air-.3)*4))}else la.w=0;
  // camera
  const C=this.cam,want=Math.min(1,Math.max(0,alt/24));this.pull+=(want-this.pull)*Math.min(1,dt*2.5);const P=this.pull,dist=(this.port?10.2:8.6)+P*5.5,hgt=4.1+P*3.2;
  this.cx+=(g.x*.96-this.cx)*Math.min(1,dt*10);const ty=g.y+hgt-(this.pitch>0?0:this.pitch*3.5);if(o.snap)this.cy=ty;this.cy+=(ty-this.cy)*Math.min(1,dt*8);
  let cx=this.cx,cz=dist;if(o.orbit){const a=o.orbit;cx=g.x+Math.sin(a)*9.5;cz=Math.cos(a)*9.5}
  const gh=height(cx,s0-cz)+2;let y=Math.max(this.cy,gh);this.shake*=Math.exp(-dt*6);const sh=this.shake;C.position.set(cx+(Math.random()-.5)*sh,y+(Math.random()-.5)*sh,cz);
  const ly=g.y+1.3+(this.port?1.5:.9)-P*3.5;C.up.set(this.lean*.12,1,0);C.lookAt(o.orbit?g.x:g.x+(cx-g.x)*.3,o.orbit?g.y+1.9+(o.ly||0):ly,o.orbit?0:-15);
  const fv=(this.port?66:56)+Math.min(20,Math.max(0,sp-26)*.5)+(g.boost>0?6:0);this.fov+=(fv-this.fov)*Math.min(1,dt*3);C.fov=this.fov;C.updateProjectionMatrix();C.updateMatrixWorld();
  // wind lines
  const wa=Math.max(0,Math.min(1,(sp-34)/26));this.sk.visible=wa>.01;this.sk.material.uniforms.uA.value=wa*.3;if(wa>.01){for(let i=0;i<this.ss.length;i++){const q=this.ss[i];q.s-=dt*(g.v*1.25);if(q.s<-20){q.s=100+Math.random()*20;q.x=(Math.random()*2-1)*26;q.y=Math.random()*24-5}D.position.set(g.x+q.x+(q.x>0?2:-2),g.y+q.y,-q.s);D.rotation.set(0,0,0);D.scale.set(1,1,2+sp*.1);D.updateMatrix();this.sk.setMatrixAt(i,D.matrix)}this.sk.instanceMatrix.needsUpdate=true}
  this.stepP(dt,s0);
  // render
  const r=this.r;r.setRenderTarget(this.rt);r.clear();r.render(this.sc,C);
  this.mB.uniforms.t.value=this.rt.texture;this.mB.uniforms.p.value.set(1/this.W,1/this.H);this.pass(this.mB,this.b1);
  const sv=V().copy(U.uSun.value).multiplyScalar(500).add(C.position).project(C),su=this.mR.uniforms.s.value.set(sv.x*.5+.5,sv.y*.5+.5);const vis=this.q>0&&sv.z<1&&Math.abs(sv.x)<1.5&&Math.abs(sv.y)<1.5;
  const rk2=vis?.3*(1-this.nt*.7):0;if(vis){this.mR.uniforms.t.value=this.b1.texture;this.pass(this.mR,this.rr)}
  const bl=(a,b,n)=>{this.mG.uniforms.t.value=a.texture;this.mG.uniforms.d.value.set(1/a.width,0);this.pass(this.mG,b);this.mG.uniforms.t.value=b.texture;this.mG.uniforms.d.value.set(0,1/a.height);this.pass(this.mG,a)};
  bl(this.b1,this.b2);this.mG.uniforms.t.value=this.b1.texture;this.mG.uniforms.d.value.set(1/this.c1.width,0);this.pass(this.mG,this.c1);bl(this.c1,this.c2);bl(this.c1,this.c2);
  const c=this.mC.uniforms;c.t.value=this.rt.texture;c.b.value=this.b1.texture;c.b2.value=this.c1.texture;c.r.value=this.rr.texture;c.rk.value=rk2;c.sp.value=this.q>0?Math.max(0,(sp-36)/30)+(g.boost>0?.6:0):0;c.cold.value=Math.max(0,1-g.L/.22)*(g.attract?0:1);this.pass(this.mC,null);
 }
 flash(v){U.uFlash.value=v}
}
