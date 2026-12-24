// Film-style finish: real light bloom, speed blur, soft vignette and a touch of grain.
import * as T from 'three';
export function makePost(ren){
  const ok=ren.capabilities.isWebGL2&&(ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'));if(!ok)return null;
  const O=(s)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s,depthBuffer:s>0,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const main=O(4),A=[O(0),O(0)],B=[O(0),O(0)],cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),null);q.frustumCulled=false;sc.add(q);
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false});
  const br=M({t:{value:null},p:{value:new T.Vector2()}},'varying vec2 v;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=min(texture2D(t,v+o*p).rgb,vec3(12.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(1.,2.4,l);}gl_FragColor=vec4(c*.25,1.);}');
  const bl=M({t:{value:null},d:{value:new T.Vector2()}},'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const fi=M({t:{value:null},a:{value:null},b:{value:null},sp:{value:0},tm:{value:0},warm:{value:0}},`varying vec2 v;uniform sampler2D t,a,b;uniform float sp,tm,warm;
   void main(){vec2 c=v-vec2(.5,.46);float r=dot(c,c);vec3 k=texture2D(t,v).rgb;if(sp>.01){for(int i=1;i<6;i++)k+=texture2D(t,v-c*float(i)*.028*sp*smoothstep(.02,.3,r)).rgb;k/=6.;}
   k+=texture2D(a,v).rgb*.34+texture2D(b,v).rgb*.42;k*=1.-r*.62;k+=vec3(.16,.07,.0)*warm*smoothstep(.08,.5,r);gl_FragColor=vec4(k,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   vec3 g=gl_FragColor.rgb;g=mix(g,g*g*(3.-2.*g),.22);float l=dot(g,vec3(.3,.59,.11));g=mix(vec3(l),g,1.1);g+=(fract(sin(dot(gl_FragCoord.xy+tm*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;gl_FragColor=vec4(g,1.);}`);
  const go=(m,to)=>{q.material=m;ren.setRenderTarget(to);ren.render(sc,cam)};
  return{U:fi.uniforms,size(w,h){main.setSize(w,h);const f=(R,k)=>R.forEach(o=>o.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0)));f(A,4);f(B,12);br.uniforms.p.value.set(1/w,1/h)},
   render(scene,camera){ren.setRenderTarget(main);ren.render(scene,camera);br.uniforms.t.value=main.texture;go(br,A[0]);const pass=(R)=>{bl.uniforms.t.value=R[0].texture;bl.uniforms.d.value.set(1/R[0].width,0);go(bl,R[1]);bl.uniforms.t.value=R[1].texture;bl.uniforms.d.value.set(0,1/R[0].height);go(bl,R[0])};pass(A);
    bl.uniforms.t.value=A[0].texture;bl.uniforms.d.value.set(1/A[0].width,0);go(bl,B[0]);pass(B);pass(B);fi.uniforms.t.value=main.texture;fi.uniforms.a.value=A[0].texture;fi.uniforms.b.value=B[0].texture;go(fi,null)}}}
