// Painted cloud sky, baked once per level, plus the light it gives to every metal surface.
import * as T from 'three';
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const F=`varying vec2 u;uniform vec3 top,hor,lit,shd,sun,sd;uniform float star;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*(1.-abs(2.*n(p)-1.));p=p*2.03+7.1;a*=.5;}return s;}
float big(vec3 d){return n(d*2.3+3.)*.6+n(d*5.+9.)*.4;}
float dens(vec3 d){return fb(vec3(d.x,d.y*1.5,d.z)*3.4)*.62+big(d)*.55-mix(.5,1.02,smoothstep(-.1,.6,d.y));}
void main(){float az=u.x*6.2831853,el=(u.y-.5)*3.14159265;vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
 vec3 c=mix(hor,top,pow(clamp(d.y*1.6+.1,0.,1.),.6));float q=max(dot(d,sd),0.);c+=sun*(pow(q,900.)*6.+pow(q,60.)*.5+pow(q,7.)*.22);
 vec3 si=floor(d*170.);c+=step(.9965,h(si))*star*smoothstep(.1,.4,d.y)*1.6;
 float a=dens(d),cov=smoothstep(0.,.11,a),l=clamp(.52+(a-dens(normalize(d+sd*.09)))*3.4+(d.y-.06)*.35,0.,1.);
 vec3 k=mix(shd,lit,l);k+=sun*pow(q,5.)*.35*(1.-smoothstep(0.,.3,a));k=mix(k,hor,smoothstep(.16,-.1,d.y)*.72);
 gl_FragColor=vec4(mix(c,k,cov*.97),1.);}`;
export function sky(ren){
 const rt=new T.WebGLRenderTarget(2048,1024,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping}),C=()=>({value:new T.Color()}),U={top:C(),hor:C(),lit:C(),shd:C(),sun:C(),sd:{value:new T.Vector3()},star:{value:0}};
 const qs=new T.Scene(),oc=new T.OrthographicCamera(-1,1,1,-1,0,1);qs.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:V,fragmentShader:F,depthTest:false})));
 const mat=()=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{m:{value:rt.texture},r:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform sampler2D m;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.x,n.z)/6.2831853,asin(clamp(n.y,-1.,1.))/3.14159265+.5);gl_FragColor=vec4(textureLod(m,u,0.).rgb,1.);}'});
 const dm=mat();dm.fragmentShader=dm.fragmentShader.replace('normalize(d);','normalize(d);n.y+=.3;n=normalize(n);');const dome=new T.Mesh(new T.SphereGeometry(100,48,32),dm);dome.frustumCulled=false;dome.renderOrder=-10;
 // small stand-in room used only to light the metals: sky, dark walls, glowing floor
 const es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(40,32,20),mat()));const fl=new T.Mesh(new T.CircleGeometry(30,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(1.6,.42,.06)}));fl.position.y=-9;es.add(fl);const pm=new T.MeshBasicMaterial({color:0x2a2a38});for(let i=0;i<8;i++){const b=new T.Mesh(new T.BoxGeometry(5,40,1),pm);const a=i*Math.PI/4;b.position.set(Math.sin(a)*20,0,Math.cos(a)*20);b.rotation.y=a;es.add(b)}
 const pg=new T.PMREMGenerator(ren);let env=null;
 return{dome,set(t,dir){for(const[k,v]of Object.entries(t))if(U[k]?.value.isColor)U[k].value.set(v);U.star.value=t.star||0;U.sd.value.copy(dir).normalize();const old=ren.getRenderTarget();ren.setRenderTarget(rt);ren.render(qs,oc);ren.setRenderTarget(old);env?.dispose();env=pg.fromScene(es,.02,.1,100);return env.texture}}}
