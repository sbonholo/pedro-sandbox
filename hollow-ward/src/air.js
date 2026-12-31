// The air and the wet floor. Works from the finished picture and its depth, so it costs the same however many things are in the room.
// 1. volume: walks along every line of sight and adds the light that hangs in the fog: ceiling lamps, moonlight through the windows, the flashlight beam (with shadows), steam.
// 2. mirror: reflections in the puddles, by following the reflected line through the picture until it hits something.
import * as THREE from 'three';
import {U,W,H,CEIL,WET} from './level.js';
const V=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const HEAD=`precision highp float;precision highp sampler2D;varying vec2 u;uniform sampler2D dep;uniform mat4 ivp;uniform vec3 eye;
 float bay(vec2 p){ivec2 i=ivec2(p)&3;int a=i.x^i.y;return (float(((a&1)<<3)|((i.y&1)<<2)|((a&2))|((i.y&2)>>1))+.5)/16.;} // a 4x4 pattern: a 4x4 blur removes it completely
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 float lz(float d){return .04*60./(60.-d*59.96);} // depth to metres: near .04, far 60
 vec3 wpos(vec2 q,float d){vec4 h=ivp*vec4(vec3(q,d)*2.-1.,1.);return h.xyz/h.w;}`;
const mat=(f,un,de)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:HEAD+f,uniforms:un,defines:de||{},depthTest:false,depthWrite:false});
export class Air{constructor(){const o={type:THREE.HalfFloatType,depthBuffer:false};this.vol=new THREE.WebGLRenderTarget(4,4,o);this.vb=new THREE.WebGLRenderTarget(4,4,o);this.ref=new THREE.WebGLRenderTarget(4,4,o);this.lv=-1;
 const s=this.s={dep:{value:null},ivp:{value:new THREE.Matrix4()},eye:{value:new THREE.Vector3()}};
 this.steam=[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0));
 this.vm=mat(`
#include <packing>
 uniform sampler2D uCells,uFix,uNoise,shm;uniform mat4 shx;uniform vec3 fp,fd;uniform float fi,uTime,uFlash,den;uniform vec3 fogc;uniform vec2 lob;uniform vec4 stm[4];
 float n3(vec3 p){return textureLod(uNoise,p.xz*.055+vec2(p.y*.09,-p.y*.05),0.).r*.6+textureLod(uNoise,p.zx*.16+vec2(p.y*.21,.3),0.).g*.4;}
 void main(){float d=textureLod(dep,u,0.).r;vec3 w=wpos(u,d),v=w-eye;float L=length(v);v/=L;L=min(L,17.);vec3 sum=vec3(0.);float tr=1.;float ds,t0=.0;float j=bay(gl_FragCoord.xy);
 for(int i=0;i<STEPS;i++){float a=(float(i)+j)/float(STEPS),t=.12+(L-.12)*a*a*(.35+.65*a)+(L-.12)*0.;ds=(L-.12)*(.7*a+1.95*a*a)/float(STEPS);if(ds<.0005)continue;vec3 p=eye+v*t;ivec2 c=ivec2(floor(p.xz/3.));if(c.x<0||c.y<0||c.x>=${W}||c.y>=${H})break;
  float n=n3(p+vec3(uTime*.09,-uTime*.05,uTime*.06)),low=exp(-max(p.y,0.)*2.6);float D=den*(.35+1.5*smoothstep(.38,.68,n)+5.5*low*smoothstep(.36,.62,n));
  for(int k=0;k<4;k++){if(stm[k].w<.01)continue;vec3 q=p-stm[k].xyz;float up=max(q.y,0.),r=.22+up*.42;float m=exp(-dot(q.xz,q.xz)/(r*r))*smoothstep(-.12,.1,q.y);if(m>.01)D+=stm[k].w*m*smoothstep(.36,.66,textureLod(uNoise,vec2(q.x+q.z,q.y-uTime*.55)*.33+float(k)*.37,0.).g)*.9;}
  vec3 e=vec3(0.),mo=vec3(0.);vec4 ca=texelFetch(uCells,ivec2(c.x,c.y*3),0);
  for(int k=0;k<LAMPS;k++){int id=int(ca[k]);if(id<0)continue;vec3 E=texelFetch(uFix,ivec2(id,1),0).rgb;if(E.r+E.g+E.b<.02)continue;vec4 l=texelFetch(uFix,ivec2(id,0),0);vec3 q=l.xyz-p;float r2=dot(q,q),r=sqrt(r2),win=clamp(1.-pow(r/7.,4.),0.,1.);float cn=l.w>.5?.4:.035+.62*pow(max(q.y/r,0.),6.);e+=E*win*cn/(r2+.5);}
  // moonlight: is there a line from here up through a window?
  float zz=c.y<2?p.z-.08:c.y>8?${(H*3).toFixed(1)}-.08-p.z:-1.;if(zz>0.){float k=zz/1.8,hy=p.y+1.73*k;float lx=mod(p.x,9.)-.3*k,side=c.y<2?0.:1.;bool lb=side==lob.y&&floor(p.x/9.)==lob.x;vec2 wx=lb?vec2(1.6,7.4):vec2(2.6,6.6);float dx=min(abs(lx-wx.x),abs(lx-wx.y)),dy=abs(hy-1.75),so=.015+k*.03;
   float m=smoothstep(.52+so,.52-so,dx)*smoothstep(.62+so,.62-so,dy)*smoothstep(.016,.016+so,dy);float b=abs(fract((lx+.52)/.26)-.5)*.26;m*=mix(1.,smoothstep(.115+so*.4,.115-so*.4,b),.75);mo=vec3(.21,.37,.75)*m*(14.+uFlash*40.)*exp(-k*.3)*(.55+.9*smoothstep(.4,.64,n));}
  if(fi>.02){vec3 q=p-fp;float r=length(q);q/=max(r,.001);float cc=dot(q,fd);if(cc>.83){float cn=smoothstep(.836,.93,cc)*.35+smoothstep(.93,.995,cc)*.75;vec4 sc=shx*vec4(p,1.);sc.xyz/=sc.w;float vis=1.;if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.&&sc.z<1.)vis=step(sc.z-.0008,unpackRGBAToDepth(textureLod(shm,sc.xy,0.)));e+=vec3(1.,.9,.74)*fi*.033*cn*vis*smoothstep(.15,1.1,r)/pow(max(r,.3),1.15);}}
  float ex=D*ds;sum+=tr*(e*ex*.5+mo*den*ds*.62+fogc*ex);tr*=exp(-ex*.55);}
 gl_FragColor=vec4(sum,tr);}`,{...s,uCells:U.uCells,uFix:U.uFix,uNoise:U.uNoise,uTime:U.uTime,uFlash:U.uFlash,shm:{value:null},shx:{value:new THREE.Matrix4()},fp:{value:new THREE.Vector3()},fd:{value:new THREE.Vector3()},fi:{value:0},den:{value:.0088},fogc:{value:new THREE.Color()},lob:{value:new THREE.Vector2()},stm:{value:this.steam}},{STEPS:10,LAMPS:2});
 this.rm=mat(`uniform sampler2D t,uNoise;uniform mat4 vp;uniform float uTime;`+WET+`
 float dist(vec2 q){return lz(textureLod(dep,q,0.).r);}
 void main(){float d=textureLod(dep,u,0.).r;vec3 w=wpos(u,d);if(abs(w.y)>.011){gl_FragColor=vec4(0.);return;}vec3 v=normalize(w-eye);float m=wetAt(w.xz,uNoise);float base=.16;float k=max(m,base);
 vec2 g=vec2(textureLod(uNoise,w.xz*.9+uTime*.011,0.).g-textureLod(uNoise,w.xz*.9+vec2(.012,0.)+uTime*.011,0.).g,textureLod(uNoise,w.xz*.9+uTime*.011,0.).g-textureLod(uNoise,w.xz*.9+vec2(0.,.012)+uTime*.011,0.).g);
 vec3 n=normalize(vec3(g.x*mix(.5,.16,m),1.,g.y*mix(.5,.16,m)));vec3 r=reflect(v,n);r.y=abs(r.y)+.001;float L=min(12.,${CEIL}/r.y),j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);float hit=0.;float pt=0.;
 for(int i=0;i<RSTEPS;i++){float a=(float(i)+.35+j*.65)/float(RSTEPS),tt=L*a*mix(.45,1.,a)+.04;vec4 h=vp*vec4(w+r*tt,1.);if(h.w<.1)break;vec2 q=h.xy/h.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float sd=dist(q),dd=h.w-sd;
  if(dd>.0&&dd<.25+(tt-pt)*1.3&&sd>.7){float lo=pt,hi=tt;for(int b=0;b<4;b++){float md=(lo+hi)*.5;h=vp*vec4(w+r*md,1.);q=h.xy/h.w*.5+.5;if(h.w-dist(q)>0.)hi=md;else lo=md;}if(dist(q)<.7)break;vec2 ed=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(1.),vec2(.91),q);c=min(textureLod(t,q,0.).rgb,vec3(7.));hit=ed.x*ed.y;break;}pt=tt;}
 float F=.05+.95*pow(1.-max(dot(-v,n),0.),4.);gl_FragColor=vec4(c*hit*k,1.)*min(F*1.7+.1*m,.94);gl_FragColor.a=min(F*1.2,.8)*m*mix(.35,1.,hit);}`,{...s,t:{value:null},uNoise:U.uNoise,uTime:U.uTime,vp:{value:new THREE.Matrix4()}},{RSTEPS:14});
 this.bm=mat(`uniform sampler2D t;uniform vec2 px;void main(){float d=lz(textureLod(dep,u,0.).r);vec4 s=vec4(0.);float ws=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+vec2(float(x),float(y))*px;float w=exp(-abs(lz(textureLod(dep,q,0.).r)-d)/(.1+d*.06))+.0002;s+=textureLod(t,q,0.)*w;ws+=w;}gl_FragColor=s/ws;}`,{...s,t:{value:this.vol.texture},px:{value:new THREE.Vector2()}});
 this.cm=mat(`uniform sampler2D t,vol,ref;uniform vec2 vp2;
 void main(){vec3 k=texture2D(t,u).rgb;float d=lz(textureLod(dep,u,0.).r);vec4 r=vec4(0.),v=vec4(0.);float wr=0.,wv=0.;
 for(int i=0;i<TAPS;i++){vec2 o=TAPS==9?vec2(float(i%3)-1.,float(i/3)-1.):i==4?vec2(0.):vec2(float(i&1)-.5,float(i>>1)-.5)*1.5;vec2 q=u+o*vp2*1.1;float z=lz(textureLod(dep,q,0.).r),w=(i==4?1.6:1.)*exp(-abs(z-d)/(.05+d*.045)*1.6)+.0004;v+=textureLod(vol,q,0.)*w;wv+=w;
 #ifdef MIR
 r+=textureLod(ref,q,0.)*w;wr+=w;
 #endif
 }
 #ifdef MIR
 r/=wr;k=k*(1.-r.a)+r.rgb;
 #endif
 v/=wv;gl_FragColor=vec4(k*v.a+v.rgb,1.);}`,{...s,t:{value:null},vol:{value:this.vb.texture},ref:{value:this.ref.texture},vp2:{value:new THREE.Vector2()}},{TAPS:9})}
 level(l){if(l==this.lv)return;this.lv=l;Object.assign(this.vm.defines,l>1?{STEPS:18,LAMPS:3}:{STEPS:8,LAMPS:2});this.vm.needsUpdate=true;this.rm.defines.RSTEPS=l>1?24:12;this.rm.needsUpdate=true;this.cm.defines.MIR=1;this.cm.defines.TAPS=5;this.cm.needsUpdate=true}
 size(w,h){const k=this.lv>1?2:3,a=Math.max(2,Math.ceil(w/k)),b=Math.max(2,Math.ceil(h/k));this.vol.setSize(a,b);this.vb.setSize(a,b);this.bm.uniforms.px.value.set(1/a,1/b);{const m=this.lv>1?2:2.5;this.ref.setSize(Math.max(2,w/m|0),Math.max(2,h/m|0))}this.cm.uniforms.vp2.value.set(1/a,1/b)}
 run(post,cam,src,out){const s=this.s;s.dep.value=post.rt.depthTexture;s.eye.value.setFromMatrixPosition(cam.matrixWorld);const vp=this.rm.uniforms.vp.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);s.ivp.value.copy(vp).invert();
  post.pass(this.vm,this.vol);post.pass(this.bm,this.vb);this.rm.uniforms.t.value=src;post.pass(this.rm,this.ref);this.cm.uniforms.t.value=src;post.pass(this.cm,out)}}
