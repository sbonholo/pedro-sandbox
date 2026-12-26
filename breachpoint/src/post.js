// Final picture: glow round bright things, shafts of light from the sun, film-like colour, then smooth edges and a touch of sharpening.
import * as THREE from 'three';
export class Post{constructor(r){this.r=r;this.msaa=false;this.bloom=true;this.rays=true;const o={type:THREE.HalfFloatType,depthBuffer:false};this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});this.ld=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});
 this.a=[0,1,2].map(()=>[new THREE.WebGLRenderTarget(4,4,o),new THREE.WebGLRenderTarget(4,4,o)]);this.ry=new THREE.WebGLRenderTarget(4,4,o);
 this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);
 const v=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,M=(f,un)=>new THREE.ShaderMaterial({vertexShader:v,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false});
 const OK=`vec3 ok(vec3 c){float s=c.r+c.g+c.b;if(!(s>=0.&&s<1.e7))return vec3(0.);return clamp(c,0.,64.);}`;   // a pixel that went wrong (too bright to store) must not spoil the glow of the whole picture
 this.bright=M(OK+`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(ok(texture2D(t,u+o*p).rgb),vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.1,3.2,l),1.);}`,{t:{value:null},p:{value:new THREE.Vector2()}});
 this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
 // light shafts: smear the bright parts of the picture away from where the sun is on the screen
 this.shaft=M(`uniform sampler2D t;uniform vec2 sun;uniform float asp;void main(){vec2 d=(u-sun);float n=0.;vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){vec2 q=u-d*(float(i)/28.)*.85;c+=texture2D(t,q).rgb*w;n+=w;w*=.955;}gl_FragColor=vec4(c/n,1.);}`,{t:{value:null},sun:{value:new THREE.Vector2()},asp:{value:1}});
 this.u={t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},sh:{value:null},time:{value:0},fade:{value:1},gain:{value:1},res:{value:new THREE.Vector2()},hurt:{value:0},flash:{value:0},grey:{value:0},bl:{value:1},ray:{value:0},scope:{value:0}};
 this.out=M(OK+`uniform sampler2D t,b0,b1,b2,sh;uniform float time,fade,gain,hurt,flash,grey,bl,ray,scope;uniform vec2 res;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 c=u-.5;float r=dot(c,c);vec3 k=ok(texture2D(t,u).rgb);
 if(bl>0.){vec3 b=texture2D(b0,u).rgb*.3+texture2D(b1,u).rgb*.35+texture2D(b2,u).rgb*.5;k+=ok(b)*.42*bl;}if(ray>0.)k+=ok(texture2D(sh,u).rgb)*ray;k*=gain;
 k=aces(k);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,1.08-grey);k=mix(k*vec3(.9,.98,1.08),k*vec3(1.05,1.,.93),smoothstep(.05,.6,l));
 k=pow(max(k,0.),vec3(1./2.2));
 float vg=smoothstep(.95,.1,r*1.9);k*=mix(.86,1.,vg);k=mix(k,vec3(.55,.04,.02),clamp(hurt*smoothstep(.06,.42,r),0.,.85));
 if(scope>.01){float a=res.x/res.y,d=length(vec2(c.x*a,c.y));k*=1.-scope*smoothstep(.36,.37,d);}
 k=mix(k,vec3(1.),flash);k*=fade;gl_FragColor=vec4(k,1.);}`,this.u);
 // smooths jagged edges, then sharpens fine detail a little
 this.fx=M(`uniform sampler2D t;uniform vec2 px;
 void main(){vec3 L=vec3(.299,.587,.114),nw=texture2D(t,u+vec2(-1.,-1.)*px).rgb,ne=texture2D(t,u+vec2(1.,-1.)*px).rgb,sw=texture2D(t,u+vec2(-1.,1.)*px).rgb,se=texture2D(t,u+vec2(1.,1.)*px).rgb,m=texture2D(t,u).rgb;
 float a=dot(nw,L),b=dot(ne,L),c=dot(sw,L),d=dot(se,L),e=dot(m,L),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
 float rd=max((a+b+c+d)*.03125,.0078125),rc=1./(min(abs(dir.x),abs(dir.y))+rd);dir=clamp(dir*rc,-8.,8.)*px;
 vec3 A=.5*(texture2D(t,u+dir*(1./3.-.5)).rgb+texture2D(t,u+dir*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,u-dir*.5).rgb+texture2D(t,u+dir*.5).rgb);float lb=dot(B,L);vec3 k=(lb<lo||lb>hi)?A:B;
 k+=(m-(nw+ne+sw+se)*.25)*.45*step(.008,hi-lo);gl_FragColor=vec4(max(k,0.),1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
 this.sharp=M(`uniform sampler2D t;uniform vec2 px;
 void main(){vec3 m=texture2D(t,u).rgb,a=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb;gl_FragColor=vec4(clamp(m+(m-a*.25)*.5,0.,1.),1.);}`,{t:{value:null},px:this.fx.uniforms.px})}
 setMSAA(on){if(on==this.msaa)return;this.msaa=on;const w=this.rt.width,h=this.rt.height;this.rt.dispose();this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:on?4:0})}
 size(w,h){this.rt.setSize(w,h);this.ld.setSize(w,h);this.a.forEach((p,i)=>p.forEach(t=>t.setSize(Math.max(2,w>>(i+2)),Math.max(2,h>>(i+2)))));this.ry.setSize(Math.max(2,w>>2),Math.max(2,h>>2));this.u.res.value.set(w,h);this.fx.uniforms.px.value.set(1/w,1/h)}
 pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.s,this.cam)}
 // sunNdc: where the sun is on the screen (x, y from -1 to 1, z > 0 when it is in front of you)
 render(scene,cam,sunNdc){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);const src=this.rt.texture;
  if(this.bloom||this.rays){this.bright.uniforms.t.value=src;this.bright.uniforms.p.value.set(1/this.rt.width,1/this.rt.height);this.pass(this.bright,this.a[0][0]);
   this.a.forEach((p,i)=>{const w=p[0].width,h=p[0].height;this.blur.uniforms.t.value=i?this.a[i-1][0].texture:p[0].texture;this.blur.uniforms.d.value.set(1/w,0);this.pass(this.blur,p[1]);this.blur.uniforms.t.value=p[1].texture;this.blur.uniforms.d.value.set(0,1/h);this.pass(this.blur,p[0])})}
  let ray=0;if(this.rays&&sunNdc&&sunNdc.z>0){const e=Math.max(Math.abs(sunNdc.x),Math.abs(sunNdc.y));ray=Math.max(0,Math.min(1,(1.5-e)/.5))*.6;if(ray>0){this.shaft.uniforms.t.value=this.a[0][0].texture;this.shaft.uniforms.sun.value.set(sunNdc.x*.5+.5,sunNdc.y*.5+.5);this.pass(this.shaft,this.ry)}}
  this.u.t.value=src;this.u.b0.value=this.a[0][0].texture;this.u.b1.value=this.a[1][0].texture;this.u.b2.value=this.a[2][0].texture;this.u.sh.value=this.ry.texture;this.u.ray.value=ray;this.u.bl.value=this.bloom?1:0;
  this.pass(this.out,this.ld);if(this.msaa){this.sharp.uniforms.t.value=this.ld.texture;this.pass(this.sharp,null)}else{this.fx.uniforms.t.value=this.ld.texture;this.pass(this.fx,null)}}}
