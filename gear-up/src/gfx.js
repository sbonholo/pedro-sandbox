// Lighting that every material shares, sharper contact shading, and the final picture pass.
import * as T from 'three';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
export const G={uLY:{value:-9},uGlow:{value:new T.Color(1.05,.26,.04)},uRim:{value:new T.Color(.6,.75,1)}};
// molten metal lights things from below; the sky catches every edge
export const lit=mat=>{mat.onBeforeCompile=s=>{Object.assign(s.uniforms,G);
 s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;');
 s.fragmentShader='varying vec3 vWP;uniform float uLY;uniform vec3 uGlow,uRim;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {vec3 wn=inverseTransformDirection(normal,viewMatrix);float g=exp(-max(vWP.y-uLY,0.)*.26)*(.55-.45*wn.y);totalEmissiveRadiance+=(diffuseColor.rgb*.85+.05)*uGlow*g;
 float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.5);totalEmissiveRadiance+=uRim*f*(.35+.4*wn.y)*(.12+.6*diffuseColor.rgb);}`)};return mat};
export function ao(scene,cam,hide){const p=new GTAOPass(scene,cam,4,4,{});p.updateGtaoMaterial({radius:.7,distanceExponent:1.4,thickness:1,scale:1.35,samples:12,distanceFallOff:1,screenSpaceRadius:false});p.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1.5,rings:2,samples:12});
 const a=p.overrideVisibility.bind(p),b=p.restoreVisibility.bind(p);let was=[];p.overrideVisibility=()=>{a();was=hide().filter(o=>o.visible);for(const o of was)o.visible=false};p.restoreVisibility=()=>{for(const o of was)o.visible=true;b()};return p}
export const grade=()=>new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},heat:{value:0},vig:{value:.34}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t,heat,vig;void main(){vec2 p=u;float h=heat*smoothstep(.75,0.,u.y);p.x+=sin(u.y*70.-t*7.)*.0016*h;p.y+=sin(u.x*46.+t*5.)*.0012*h;vec3 c=texture2D(tDiffuse,p).rgb;
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.28);c*=mix(vec3(.96,.97,1.05),vec3(1.03,1.,.96),smoothstep(.15,.8,l));vec2 q=u-.5;c*=1.-vig*smoothstep(.25,.95,dot(q,q)*2.);gl_FragColor=vec4(c,1.);}`});
