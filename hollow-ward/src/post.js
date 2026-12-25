// Final picture: glow, film grain, colour, fear effects.
import * as THREE from 'three';
export class Post{constructor(r,hi){this.r=r;this.hi=hi;const o={type:THREE.HalfFloatType,depthBuffer:false};this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:hi?4:0});this.a=[0,1,2].map(()=>[new THREE.WebGLRenderTarget(4,4,o),new THREE.WebGLRenderTarget(4,4,o)]);
 this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);
 const v=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,M=(f,un)=>new THREE.ShaderMaterial({vertexShader:v,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false});
 this.bright=M(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(t,u+o*p).rgb,vec3(9.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.9,2.6,l),1.);}`,{t:{value:null},p:{value:new THREE.Vector2()}});
 this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
 this.u={t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},time:{value:0},fear:{value:0},fade:{value:1},slat:{value:0},shake:{value:0},gain:{value:1},res:{value:new THREE.Vector2()},tired:{value:0},red:{value:0}};
 this.out=M(`uniform sampler2D t,b0,b1,b2;uniform float time,fear,fade,slat,shake,gain,tired,red;uniform vec2 res;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 c=u-.5;float r=dot(c,c);vec2 q=u;q+=c*r*(-.06-.10*fear);float tear=step(.985,h(vec2(floor(u.y*46.),floor(time*22.))))*shake;q.x+=tear*.05*(h(vec2(time,floor(u.y*46.)))-.5);
 vec2 ab=c*r*(.012+.035*fear+.05*shake);vec3 k=vec3(texture2D(t,q+ab).r,texture2D(t,q).g,texture2D(t,q-ab).b);
 vec3 b=texture2D(b0,q).rgb*.35+texture2D(b1,q).rgb*.35+texture2D(b2,q).rgb*.45;k+=b*.55;k*=gain*1.25;
 k=aces(k);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.86-.35*fear*.6);k=mix(k*vec3(.86,1.0,1.03),k*vec3(1.06,1.0,.9),smoothstep(.05,.6,l));
 k=pow(max(k,0.),vec3(1./2.2));k+=vec3(.004,.007,.009);
 float g=h(u*res+fract(time*7.1)*91.7)-.5;k+=g*(.045+.05*fear)*(1.-l*.7);
 float vg=smoothstep(.85-.25*fear-.18*tired,.12,r*2.1);k*=mix(.16,1.,vg);k=mix(k,k*vec3(1.,.42,.36),clamp(fear*smoothstep(.12,.5,r)*.8+red,0.,1.));
 if(slat>.001){float sy=abs(fract(u.y*9.)-.5)*2.;float side=smoothstep(.30,.34,abs(c.x));float m=max(smoothstep(.34,.44,sy),side);m=max(m,smoothstep(.013,.009,abs(c.x)));k*=1.-m*slat*.97;}
 k*=fade;gl_FragColor=vec4(k,1.);}`,this.u)}
 size(w,h){this.rt.setSize(w,h);this.a.forEach((p,i)=>p.forEach(t=>t.setSize(Math.max(2,w>>(i+2)),Math.max(2,h>>(i+2)))));this.u.res.value.set(w,h)}
 pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.s,this.cam)}
 render(scene,cam){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);r.shadowMap.autoUpdate=false;let src=this.rt.texture;this.bright.uniforms.t.value=src;this.bright.uniforms.p.value.set(1/this.rt.width,1/this.rt.height);this.pass(this.bright,this.a[0][0]);
  this.a.forEach((p,i)=>{const w=p[0].width,h=p[0].height;this.blur.uniforms.t.value=i?this.a[i-1][0].texture:p[0].texture;this.blur.uniforms.d.value.set(1/w,0);this.pass(this.blur,p[1]);this.blur.uniforms.t.value=p[1].texture;this.blur.uniforms.d.value.set(0,1/h);this.pass(this.blur,p[0])});
  this.u.t.value=src;this.u.b0.value=this.a[0][0].texture;this.u.b1.value=this.a[1][0].texture;this.u.b2.value=this.a[2][0].texture;this.pass(this.out,null)}}
