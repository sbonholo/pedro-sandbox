import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Shared fog: sea fog below the surface, dusk haze above. fogNear carries the time.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vWP;\n#endif';
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvWP=(inverse(viewMatrix)*mvPosition).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vWP;uniform float fogNear;uniform float fogFar;\n#endif';
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
float zb=max(0.,-vWP.z);
if(vWP.y<0.){float dp=clamp(-vWP.y/85.,0.,1.);vec3 wc=mix(vec3(.12,.74,.80),vec3(.06,.36,.66),dp);float t=fogNear;
float ca=sin(vWP.x*.32+t*1.1+sin(vWP.z*.22+t))+sin(vWP.z*.37-t*1.3+sin(vWP.x*.19-t*.7));ca=pow(clamp(1.-abs(ca)*.75,0.,1.),3.);
gl_FragColor.rgb*=1.+ca*.75*(1.-dp*.7);gl_FragColor.rgb=mix(gl_FragColor.rgb,wc,1.-exp(-zb*.0085));gl_FragColor.rgb=mix(gl_FragColor.rgb,wc,dp*.08);}
else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-zb*.0042));
#endif`;
const WAVE='float wv(float x,float z,float t){return sin(x*.11+t*1.2)*.6+sin(x*.26-t*1.7+z*.12)*.35+sin(z*.17+t*.9+x*.05)*.4;}';
export const wave=(x,z,t)=>Math.sin(x*.11+t*1.2)*.6+Math.sin(x*.26-t*1.7+z*.12)*.35+Math.sin(z*.17+t*.9+x*.05)*.4;
const col=new T.Color();
export function P(g,c,p=[0,0,0],s=1,r=[0,0,0],c2){ g=g.index?g.toNonIndexed():g.clone(); g.deleteAttribute('uv');
  const m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s));
  g.computeBoundingBox();const b=g.boundingBox,n=g.attributes.position.count,a=new Float32Array(n*3),A=new T.Color(c),B=new T.Color(c2||c);
  for(let i=0;i<n;i++){const k=(g.attributes.position.getY(i)-b.min.y)/((b.max.y-b.min.y)||1);col.copy(A).lerp(B,k);a.set([col.r,col.g,col.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(a,3)); g.applyMatrix4(m); return g}
export const merge=a=>mergeGeometries(a);
export function blob(r,d,amp,seed=0){const g=mergeVertices((()=>{const q=new T.IcosahedronGeometry(r,d);q.deleteAttribute('normal');q.deleteAttribute('uv');return q})()),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,k=1+amp*(Math.sin(x*3.1+seed)*Math.cos(y*2.7+seed*2)+Math.sin(z*4.3+seed*3)*.5);p.setXYZ(i,x*r*k,y*r*k,z*r*k)}g.computeVertexNormals();return g}
const rnd=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647})(4242),R=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];
export function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const L=560;
function chunked(scene,mesh){const m=[mesh,mesh.clone(),mesh.clone()];m.forEach(o=>scene.add(o));return cx=>{const b=Math.round(cx/L);m.forEach((o,i)=>o.position.x=(b+i-1)*L)}}
const ground=(x,z)=>-80+Math.sin(x/L*Math.PI*4+z*.05)*3+Math.sin(x/L*Math.PI*10+z*.02)*1.6+Math.max(0,-z-30)*.10+Math.max(0,-z-90)*(.12+.12*Math.sin(x/L*Math.PI*6));

export function buildWorld(scene){
  const U={t:{value:0},cx:{value:0},cy:{value:0},right:{value:new T.Vector3()},up:{value:new T.Vector3()},fwd:{value:new T.Vector3()},cz:{value:60},tn:{value:new T.Vector2()}};
  scene.fog=new T.Fog('#ff9d86',0,1);
  const hemi=new T.HemisphereLight('#ffe3ee','#6b78d8',2.1),sun=new T.DirectionalLight('#ffe0b0',2.5);sun.position.set(.5,.9,.8);scene.add(hemi,sun);
  // sky + deep water backdrop
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec2 n;uniform float t,cx,cy,cz;uniform vec3 right,up,fwd;uniform vec2 tn;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
vec3 rp(float k){vec3 c=mix(vec3(1.,.80,.50),vec3(1.,.56,.50),smoothstep(-8.,38.,k));c=mix(c,vec3(.86,.38,.62),smoothstep(30.,95.,k));c=mix(c,vec3(.45,.27,.70),smoothstep(80.,190.,k));c=mix(c,vec3(.17,.17,.52),smoothstep(170.,330.,k));c=mix(c,vec3(.06,.07,.27),smoothstep(320.,560.,k));return mix(c,vec3(.02,.02,.10),smoothstep(560.,900.,k));}
void main(){vec3 d=normalize(fwd+right*n.x*tn.x+up*n.y*tn.y);float q=(cz+256.)/max(.05,-d.z);float wy=cy+d.y*q,wx=d.x*q;vec3 c;
 if(wy<0.){float dp=clamp(-wy/190.,0.,1.);c=mix(vec3(.16,.80,.82),vec3(.05,.30,.62),pow(dp,.8));
  float a=wx+wy*.45+cx*.25;float s=pow(ns(vec2(a*.045,t*.18)),2.)*.8+pow(ns(vec2(a*.13+9.,t*.3)),3.)*.5;c+=vec3(.55,.8,.65)*s*exp(wy*.012)*.55;}
 else{float k=cy*.92+d.y*130.;c=rp(k);
  float st=smoothstep(150.,420.,k);if(st>0.){vec2 g=vec2(wx+cx*.06,wy-cy*.94)*.10;vec2 id=floor(g);float r=h2(id);vec2 f=fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.6;float tw=.6+.4*sin(t*2.5+r*60.);c+=vec3(1.,.95,.9)*smoothstep(.13*r+.02,0.,length(f))*step(.62,r)*st*tw;
   c+=mix(vec3(.55,.2,.75),vec3(.15,.5,.9),ns(g*.05))*pow(ns(g*.07+ns(g*.15)),2.5)*.55*smoothstep(450.,800.,k);}
  float au=smoothstep(270.,370.,k)*smoothstep(620.,480.,k);if(au>0.){float x=(wx+cx*.12)*.012;float b=0.;for(int i=0;i<3;i++){float fi=float(i);float y=(k-330.-fi*55.)/70.-sin(x*(1.3+fi*.5)+t*.25+fi)*.6;b+=exp(-abs(y)*(y>0.?1.8:9.))*(.5+.5*ns(vec2(x*9.+fi*7.,t*.5)));}c+=mix(vec3(.15,1.,.65),vec3(.75,.3,1.),clamp((k-340.)/170.,0.,1.))*b*au*.62;}
  vec2 sp=vec2(wx-95.,wy-34.+cy*.12);float r=length(sp);float vis=smoothstep(330.,60.,cy);c+=vec3(1.,.75,.4)*exp(-r*.012)*.42*vis;c=mix(c,vec3(1.,.96,.80),smoothstep(25.,23.5,r)*vis);}
 gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  // sea surface
  const wm=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,transparent:true,vertexShader:WAVE+`uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y=wv(p.x,p.z,t);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 w;uniform float t,cx,cy,cz;void main(){vec3 v=normalize(vec3(cx,cy,cz)-w);
 vec3 N=normalize(vec3(cos(w.x*.35+t*1.4+sin(w.z*.3))*.16+cos(w.x*.9-t*2.+w.z*.5)*.10,1.,cos(w.z*.5+t*1.1+w.x*.2)*.16+sin(w.z*1.3-t*1.6+w.x*.6)*.10));vec3 c;float a;
 if(gl_FrontFacing){float f=pow(1.-max(0.,dot(N,v)),2.2);c=mix(vec3(.02,.42,.60),vec3(1.,.62,.55),clamp(f*1.05,0.,1.));
  vec3 r=reflect(-v,N);float sx=(w.x-cx-95.*(1.-(w.z+0.)/-256.*0.))*.02;float s=pow(max(0.,dot(r,normalize(vec3(.34,.13,-1.)))),90.);c+=vec3(1.,.85,.55)*s*1.4;
  float fo=smoothstep(.72,.95,sin(w.x*.55+sin(w.z*.7+t*.6)*1.4+t*.5)*sin(w.z*.6-t*.4+sin(w.x*.3)));c=mix(c,vec3(1.,.93,.92),fo*.4*smoothstep(-120.,0.,w.z));
  c=mix(c,vec3(1.,.66,.50),smoothstep(-110.,-256.,w.z)*.85);a=.95;}
 else{float s=pow(clamp(1.-abs(sin(w.x*.2+t+sin(w.z*.25+t*.7)*1.5)+sin(w.z*.24-t*.8+w.x*.07)),0.,1.),2.);c=mix(vec3(.22,.80,.84),vec3(.92,1.,.93),s*.8);c=mix(c,vec3(.16,.80,.82),smoothstep(-30.,-240.,w.z));a=.9;}
 gl_FragColor=vec4(c,a);}`});
  const sg=new T.PlaneGeometry(1400,270,220,46);sg.rotateX(-Math.PI/2);sg.translate(0,0,-121);const sea=new T.Mesh(sg,wm);sea.frustumCulled=false;sea.renderOrder=2;scene.add(sea);
  const fg=new T.PlaneGeometry(1400,170,300,1);fg.translate(0,-85,14);
  const front=new T.Mesh(fg,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:WAVE+`uniform float t;varying vec2 w;varying float top;void main(){vec4 p=modelMatrix*vec4(position,1.);top=wv(p.x,p.z,t);if(position.y>-1.)p.y=top;w=p.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec2 w;varying float top;uniform float t;void main(){float d=top-w.y;float l=smoothstep(.75,.45,d);float a=mix(.10+.12*smoothstep(0.,80.,d),.95,l);gl_FragColor=vec4(mix(vec3(.05,.45,.68),vec3(1.,1.,.98),l),a);}`}));front.frustumCulled=false;front.renderOrder=6;scene.add(front);
  // sea floor chunk
  const mat=new T.MeshLambertMaterial({vertexColors:true}),flat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  mat.onBeforeCompile=flat.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sw=max(0.,transformed.y+76.);if(transformed.y<0.)transformed.x+=sin(uT*1.1+transformed.y*.12+transformed.z*.3)*min(sw*sw*.0022,1.6);')};
  const f=new T.PlaneGeometry(L,190,112,40);f.rotateX(-Math.PI/2);f.translate(0,0,-81);{const p=f.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));f.computeVertexNormals()}
  const parts=[P(f,'#d9b48a',[0,0,0],1,[0,0,0],'#6d7fb0')];
  const wall=new T.PlaneGeometry(L,60,112,1);{const p=wall.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,ground(p.getX(i),14)+110);wall.computeVertexNormals()}parts.push(P(wall,'#5b4a7a',[0,-110,14],1,[0,0,0],'#c79a7c'));
  const co=['#ff5f7e','#ff8a4c','#ffd05a','#c46bff','#ff77c8','#4fe0c0'];
  for(let i=0;i<150;i++){const x=R(-L/2+8,L/2-8),z=i<70?R(-26,9):R(-95,-20),y=ground(x,z),k=rnd(),s=R(.8,2)*(z<-25?1.6:1),c=pick(co),c2=pick(co);
    if(k<.25)for(let j=0;j<6;j++){const a=R(-.6,.6),b=R(-.5,.5),h=R(3,7)*s;parts.push(P(new T.CapsuleGeometry(.42*s,h,3,7),c,[x-Math.sin(a)*h*.5,y+h*.42,z+Math.sin(b)*h*.5],1,[b,0,a],c2))}
    else if(k<.45)parts.push(P(blob(2.2*s,2,.16,i),c,[x,y+.8*s,z],[1.2,.9,1.2],[0,0,0],c2));
    else if(k<.65)for(let j=0;j<4;j++){const h=R(9,24)*s;parts.push(P(new T.ConeGeometry(.75*s,h,5,7),'#0f8a6c',[x+R(-2.5,2.5),y+h/2-.4,z+R(-2,2)],[1,1,.35],[0,R(0,3),R(-.08,.08)],'#a6e84f'))}
    else if(k<.8)for(let j=0;j<3;j++)parts.push(P(new T.CylinderGeometry(2.6*s,.5*s,.7*s,12),c,[x+R(-1,1),y+(1.2+j*1.7)*s,z],1,[R(-.15,.15),0,R(-.2,.2)],c2));
    else parts.push(P(blob(R(2,5)*s,1,.2,i),'#5d5a92',[x,y,z],[1.3,R(.6,1.2),1],[0,R(0,3),0],'#9a94c9'))}
  for(let i=0;i<7;i++){const x=-L/2+40+i*80+R(-15,15),z=R(-75,-48),y=ground(x,z),r=R(12,22);parts.push(P(new T.TorusGeometry(r,r*.27,8,18,Math.PI),'#48458a',[x,y-3,z],[1,1.25,1.3],[0,R(-.5,.5),0],'#a08fd0'));parts.push(P(blob(4,2,.2,i),pick(co),[x,y+r*1.5,z+2],[1.5,.8,1]))}
  // sunken ship
  parts.push(P(new T.CylinderGeometry(7,3,34,10,1),'#5a3b46',[120,ground(120,-40)+5,-40],[1,1,.8],[0,.4,1.42],'#8a5a4e'),P(new T.CylinderGeometry(.7,.9,30,6),'#8a5a4e',[116,ground(120,-40)+19,-40],1,[0,0,-.35]));
  const upd=[chunked(scene,new T.Mesh(merge(parts),mat))];
  // islands on the horizon
  const isl=[];
  for(let i=0;i<5;i++){const x=-L/2+50+i*112+R(-20,20),z=R(-215,-70),s=R(.8,1.5)*(z<-150?1.6:1);
    isl.push(P(blob(16*s,2,.12,i),'#ffd79a',[x,-3*s,z],[1.7,.42,1.1]),P(blob(11*s,2,.2,i+5),'#2f8f6b',[x+3*s,2*s,z],[1.4,.8,1],[0,0,0],'#a5d957'));
    if(i%2)isl.push(P(blob(9*s,1,.25,i+9),'#7a5b86',[x-5*s,6*s,z-2],[1,1.7,1],[0,0,0],'#d99a8f'));
    for(let j=0;j<4;j++){const px=x+R(-17,17)*s,l=R(-.25,.25),h=R(11,16)*s;isl.push(P(new T.CylinderGeometry(.4*s,.75*s,h,6),'#8a5a44',[px-Math.sin(l)*h/2,h/2+1,z+8*s],1,[0,0,l],'#c98d5e'));
      for(let k=0;k<7;k++){const a=k/7*6.28;isl.push(P(new T.ConeGeometry(1.1*s,7.5*s,4),'#1f9a63',[px-Math.sin(l)*h+Math.cos(a)*3*s,h+1-.6*s,z+8*s+Math.sin(a)*3*s],[1,1,.3],[Math.sin(a)*1.9,0,-Math.cos(a)*1.9],'#8fe05a'))}}}
  {const x=-205,z=-46;isl.push(P(blob(9,2,.2,3),'#6d5a94',[x,-1,z],[1.4,.6,1],[0,0,0],'#b79ac8'));for(let j=0;j<5;j++)isl.push(P(new T.CylinderGeometry(2.6-j*.28,2.9-j*.28,5,14),j%2?'#ff5f5a':'#fff3e6',[x,6+j*5,z]));isl.push(P(new T.CylinderGeometry(1.5,1.5,3,12),'#fff2a0',[x,30,z]),P(new T.ConeGeometry(2.4,3,14),'#ff5f5a',[x,33,z]))}
  upd.push(chunked(scene,new T.Mesh(merge(isl),flat)));
  // clouds
  const cl=[],puff=(x,y,z,s)=>{const n=5+(rnd()*4|0);for(let j=0;j<n;j++){const u=j/(n-1)-.5;cl.push(P(blob(R(6,9)*s*(1.15-Math.abs(u)),3,.07,j+x),'#e58fb5',[x+u*34*s,y+R(-1,3)*s,z+R(-5,5)*s],[1.15,.8,1],[0,0,0],'#fff6ef'))}};
  for(let i=0;i<34;i++){const y=i<8?R(34,85):R(80,300);puff(R(-L/2+25,L/2-25),y,R(-190,-22),R(.8,1.9)*(1+y/500))}
  upd.push(chunked(scene,new T.Mesh(merge(cl),new T.MeshLambertMaterial({vertexColors:true,emissive:'#6a3a6a',emissiveIntensity:.35}))));
  // space rocks and little planets
  const sp=[];for(let i=0;i<60;i++){sp.push(P(blob(R(1.5,7),1,.25,i),'#4a3f86',[R(-L/2,L/2),R(470,1500),R(-150,-20)],[1.3,1,1],[R(0,3),R(0,3),0],'#c49be0'))}
  const pc=[['#ff7a59','#ffd27a'],['#3ec6c0','#b8ff9a'],['#b45cff','#ff9ad5'],['#4a7dff','#9fe8ff']];for(let i=0;i<9;i++){const y=560+i*105,x=R(-L/2+40,L/2-40),z=R(-200,-120),r=R(9,20),c=pc[i%4];sp.push(P(new T.SphereGeometry(r,24,16),c[0],[x,y,z],1,[0,0,.4],c[1]));if(i%2)sp.push(P(new T.TorusGeometry(r*1.7,r*.16,3,40),c[1],[x,y,z],[1,1,.3],[1.3,.3,0]))}
  upd.push(chunked(scene,new T.Mesh(merge(sp),mat)));
  // the three targets: Moon, Saturn, Sun
  const bodies={};const gt=glowTex();
  const halo=(m,c,s,o)=>{const h=new T.Sprite(new T.SpriteMaterial({map:gt,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o,fog:false}));h.scale.setScalar(s);h.renderOrder=-5;m.add(h)};
  {const g=new T.SphereGeometry(55,96,64),p=g.attributes.position,c=new Float32Array(p.count*3),v=new T.Vector3(),cr=[];for(let i=0;i<46;i++){const q=new T.Vector3(R(-1,1),R(-1,1),R(-.2,1)).normalize();cr.push([q,R(.05,.24)])}
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let h=0,k=0;for(const[q,s]of cr){const d=v.distanceTo(q)/s;if(d<1.25){if(d<1){h-=(1-d*d)*s*7;k=Math.max(k,.55*(1-d*d*.6))}else{h+=(1.25-d)*s*9}}}p.setXYZ(i,v.x*(55+h),v.y*(55+h),v.z*(55+h));col.set('#fff3cf').lerp(new T.Color('#b9a5c9'),k);c.set([col.r,col.g,col.b],i*3)}
   g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:'#6b5a80',emissiveIntensity:.5,fog:false}));halo(m,'#ffe9b8',230,.6);bodies.moon=m;
   const face=new T.Group(),bk=new T.MeshBasicMaterial({color:'#4b3a66',fog:false});for(const s of[-1,1]){const e=new T.Mesh(new T.TorusGeometry(5,1.3,6,20,Math.PI),bk);e.position.set(s*17,-14,54);face.add(e)}const mo=new T.Mesh(new T.TorusGeometry(8,1.4,6,24,Math.PI),bk);mo.rotation.z=Math.PI;mo.position.set(0,-24,52);face.add(mo);m.add(face)}
  {const g=new T.SphereGeometry(50,64,48),p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=Math.sin(p.getY(i)*.32)*.5+.5;col.set('#ffb868').lerp(new T.Color('#ffe9b0'),k);c.set([col.r,col.g,col.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:'#7a3a50',emissiveIntensity:.5,fog:false}));
   for(const[a,b,cc,o]of[[62,76,'#ffd9a0',.95],[78,88,'#e08fc0',.8],[91,98,'#9fc4ff',.8]]){const r=new T.Mesh(new T.RingGeometry(a,b,90),new T.MeshBasicMaterial({color:cc,side:T.DoubleSide,transparent:true,opacity:o,fog:false}));r.rotation.set(1.2,.25,0);m.add(r)}halo(m,'#ffb070',240,.45);bodies.saturn=m}
  {const m=new T.Mesh(blob(56,5,.02,1),new T.MeshBasicMaterial({color:'#ffe36b',fog:false}));halo(m,'#ff8a2a',360,1);halo(m,'#ffd75a',220,.9);bodies.sun=m;const bk=new T.MeshBasicMaterial({color:'#a83a10',fog:false});for(const s of[-1,1]){const e=new T.Mesh(new T.TorusGeometry(6,1.7,6,20,Math.PI),bk);e.position.set(s*18,-10,55);m.add(e)}const mo=new T.Mesh(new T.TorusGeometry(10,1.8,6,24,Math.PI),bk);mo.rotation.z=Math.PI;mo.position.set(0,-20,54);m.add(mo)}
  for(const k in bodies){bodies[k].visible=false;scene.add(bodies[k])}
  const HB={moon:600,saturn:1000,sun:1350},fc=[[0,'#ffa184'],[60,'#f07f92'],[130,'#a861b0'],[240,'#5b45ab'],[420,'#28246f'],[700,'#0d0c34']].map(([h,c])=>[h,new T.Color(c)]);
  return {U,bodies,update(t,cam,px,py,touched){U.t.value=t;U.cx.value=cam.position.x;U.cy.value=cam.position.y;U.cz.value=cam.position.z;scene.fog.near=t;
    cam.matrixWorld.extractBasis(U.right.value,U.up.value,U.fwd.value);U.fwd.value.negate();const k=Math.tan(cam.fov*Math.PI/360);U.tn.value.set(k*cam.aspect,k);
    let i=0;while(i<fc.length-2&&fc[i+1][0]<cam.position.y)i++;const q=Math.min(1,Math.max(0,(cam.position.y-fc[i][0])/(fc[i+1][0]-fc[i][0])));scene.fog.color.copy(fc[i][1]).lerp(fc[i+1][1],q);
    sea.position.x=front.position.x=Math.round(cam.position.x/14)*14;upd.forEach(f=>f(cam.position.x));
    let shown=0;for(const n of['moon','saturn','sun']){const b=bodies[n],h=HB[n],past=py>h+190;let vis=!shown&&!past;if(vis)shown=1;b.visible=vis;if(!vis)continue;
      const f=T.MathUtils.smoothstep(py,h*.35,h*.97),far=1-f;b.position.set(px+T.MathUtils.lerp(cam.aspect<1?14:70,12,f),T.MathUtils.lerp(cam.position.y+(cam.aspect<1?78:62),h+62,f*f),T.MathUtils.lerp(-235,-58,f));b.scale.setScalar(T.MathUtils.lerp(.42,1,f));b.rotation.y=Math.sin(t*.2)*.12;b.rotation.z=Math.sin(t*.5)*.04}
  }};
}
