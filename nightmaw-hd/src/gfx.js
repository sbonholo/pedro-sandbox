// Renderer, baked textures, sky, fog, and the picture finishing (bloom, light shafts, colour)
import * as T from 'three';
export const SUN = new T.Vector3(.1, .23, -1).normalize();
const v3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

// Fog: thicker near the ground, glowing toward the sun. fogNear carries the glow colour packed in one number.
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogW = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;\nvarying vec3 vFogW;\nuniform float fogNear;\nuniform float fogFar;\n#endif';
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ vec3 rd = vFogW - cameraPosition; float ds = length(rd); rd /= ds; float b = .13;
  float k = rd.y * ds * b; float amt = ds / fogFar * exp(-max(cameraPosition.y,0.) * b) * (abs(k) < .001 ? 1. : (1. - exp(-k)) / k);
  float s = pow(max(dot(rd, ${v3(SUN)}), 0.), 7.);
  vec3 glow = vec3(floor(fogNear / 65536.), mod(floor(fogNear / 256.), 256.), mod(fogNear, 256.)) / 255.; glow *= glow * 1.6;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, glow, s), 1. - exp(-amt)); }
#endif`;

export const NOISE = `
float h11(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h22(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p,float r){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define H(a) h11(mod(i+a,r))
 return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1)),f.x),f.y);}
float fbm(vec2 p,float r){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p,r);p=p*2.+vec2(0.);r*=2.;a*=.5;}return s;}
float rdg(vec2 p,float r){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*(1.-abs(vn(p,r)*2.-1.));p*=2.;r*=2.;a*=.5;}return s;}
vec4 vor(vec2 p,float r){vec2 n=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),c=mod(n+g,r);vec2 o=.5+.42*(h22(c)*2.-1.);float d=length(g+o-f);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec4(a,b,id);}`;

const SURF = {
  flag: `vec2 w=uv+.012*(vec2(fbm(uv*8.,8.),fbm(uv*8.+3.,8.))-.5);vec4 v=vor(w*7.,7.);float e=smoothstep(.02,.2,v.y-v.x);float id=h11(v.zw+7.);
    float g=fbm(uv*24.,24.),big=fbm(uv*4.,4.),pit=smoothstep(.62,.8,fbm(uv*40.+9.,40.));
    h=e*(.62+id*.28)+g*.22-pit*.12;c=mix(vec3(.17,.155,.14),vec3(.33,.30,.265),id*.6+g*.5);c*=.6+.7*big;c=mix(vec3(.05,.045,.032),c,e);
    float mo=smoothstep(.5,.72,big+(1.-e)*.28);c=mix(c,vec3(.075,.095,.03)*(.6+g),mo*.8);r=mix(.95,.62+g*.3,e);m=1.-e;`,
  block: `vec2 q=uv*vec2(4.,8.);float row=floor(q.y);q.x+=.5*mod(row,2.)+.18*h11(vec2(row,3.));vec2 i=vec2(mod(floor(q.x),4.),row),f=fract(q);vec2 ed=min(f,1.-f)*vec2(1.,.5);
    float n=fbm(uv*16.,16.),big=fbm(uv*3.,3.);float e=smoothstep(.0,.055,min(ed.x,ed.y)-.03*(n-.35));float id=h11(i+2.);
    float ch=smoothstep(.6,.78,fbm(uv*10.+4.,10.));h=e*(.6+.25*id)+n*.32-ch*.25;c=mix(vec3(.24,.215,.185),vec3(.42,.375,.31),id*.55+n*.5);
    c*=.55+.8*big;c=mix(vec3(.07,.06,.05),c,e*.85+.15);c*=1.-.35*ch;float st=smoothstep(.45,.7,fbm(uv*vec2(14.,2.),2.));c*=1.-.35*st;r=.72+n*.26;m=1.-e;`,
  rock: `vec2 w=uv+.06*(vec2(fbm(uv*4.,4.),fbm(uv*4.+5.,4.))-.5);float a=fbm(w*5.,5.),b=rdg(w*6.,6.),n=fbm(uv*32.,32.);float cr=smoothstep(.055,.0,abs(vn(w*5.+2.,5.)-.5));
    h=a*.55+b*.45+n*.18-cr*.3;c=mix(vec3(.15,.135,.12),vec3(.40,.36,.31),a*.7+n*.35);c*=.6+.55*b;c*=1.-.5*cr;c=mix(c,vec3(.12,.135,.06),smoothstep(.55,.75,fbm(uv*6.+8.,6.))*.55);r=.7+n*.28;m=cr;`,
  skin: `vec2 w=uv+.05*(vec2(fbm(uv*5.,5.),fbm(uv*5.+5.,5.))-.5);vec4 v=vor(w*22.,22.),V=vor(w*7.,7.);float p=smoothstep(.0,.35,v.y-v.x),P=smoothstep(0.,.22,V.y-V.x),n=fbm(uv*30.,30.),wr=rdg(w*9.,9.);
    h=p*.38+P*.35+wr*.4+n*.12;c=vec3(.42+.5*p)*(.55+.6*wr);c*=mix(.55,1.,P);r=.38+.32*n+.25*(1.-p);m=smoothstep(.085,.0,abs(vn(w*6.+3.,6.)-.5))*smoothstep(.35,.6,fbm(uv*4.,4.));`,
  metal: `float n=fbm(uv*20.,20.),b=fbm(uv*4.,4.);float s=smoothstep(.72,.9,vn(uv*vec2(4.,240.)+b*2.,240.)*vn(uv*14.,14.)*1.3);float s2=smoothstep(.8,.95,vn(uv.yx*vec2(6.,200.),200.)*vn(uv*9.,9.)*1.6);float d=smoothstep(.55,.8,fbm(uv*9.+3.,9.));
    h=.5+n*.12-(s+s2)*.09;c=vec3(.86+.2*n)*(1.-.45*d);c+=.22*(s+s2);r=.42+.38*d+.25*n-.15*s;m=d;`,
};
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const pass = (fs, u = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
export function blit(R, mat, rt) { quad.material = mat; R.setRenderTarget(rt); R.render(qs, qc); }
export const tex = {}, RAIN = { value: 0 }, DET = { value: 1 };
export function bake(R, name, size, bump) {
  const mk = srgb => { const t = new T.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: Math.min(8, R.capabilities.getMaxAnisotropy()), colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace }); return t; };
  const f = `${NOISE}\nvoid surf(vec2 uv,out vec3 c,out float h,out float r,out float m){${SURF[name]}}\n`;
  const A = mk(true), B = mk(false);
  const ma = pass(f + 'void main(){vec3 c;float h,r,m;surf(vUv,c,h,r,m);gl_FragColor=vec4(max(c,0.),clamp(r,0.,1.));}');
  const mb = pass(f + `void main(){vec3 c;float h,r,m,x,y,q;float e=1./${size}.;surf(vUv,c,h,r,m);surf(vUv+vec2(e,0),c,x,r,q);surf(vUv+vec2(0,e),c,y,r,q);vec2 n=vec2(h-x,h-y)*${bump.toFixed(1)};n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,clamp(h,0.,1.),m);}`);
  ma.blending = mb.blending = T.NoBlending; blit(R, ma, A); blit(R, mb, B); R.setRenderTarget(null); ma.dispose(); mb.dispose();
  tex[name] = [A.texture, B.texture];
}
// Standard material that wraps a baked texture around any shape, no UVs needed. `head`/`extra` add GLSL.
export function solid(name, o = {}) {
  const { scale = .3, bump = 1, uni = {}, head = '', extra = '', pre = '', after = '', vhead = '', vert = '', planar = false, refl = 0, phys = 0, key = name, ...mp } = o;
  const m = new T[phys ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ vertexColors: true, ...mp });
  const U = m.userData.u = { tA: { value: tex[name][0] }, tB: { value: tex[name][1] }, uS: { value: scale }, uN: { value: bump }, uWetS: RAIN, uDet: DET, ...uni };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn;varying mat3 vTb;\n' + vhead)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTp=position;vTn=normal;mat3 m3=mat3(1.);
#ifdef USE_SKINNING
m3=mat3(skinMatrix);
#endif
#ifdef USE_INSTANCING
m3=mat3(instanceMatrix)*m3;vTp+=vec3(instanceMatrix[3].x,instanceMatrix[3].z,0.);
#endif
vTb=normalMatrix*m3;${vert}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn;varying mat3 vTb;uniform sampler2D tA,tB;uniform float uS,uN,uWetS,uDet;\n' + head)
      .replace('#include <map_fragment>', (planar ? `vec3 q=vTp*uS;${pre}vec4 a=texture2D(tA,q.xz),b=texture2D(tB,q.xz);vec3 bn=vec3(0.);{vec2 t=(b.xy*2.-1.)*uN;bn=vec3(t.x,0.,t.y);}`
        : `vec3 q=vTp*uS,bw=pow(abs(normalize(vTn)),vec3(5.));bw/=bw.x+bw.y+bw.z;vec4 a=texture2D(tA,q.zy)*bw.x+texture2D(tA,q.xz)*bw.y+texture2D(tA,q.xy)*bw.z;
vec4 b1=texture2D(tB,q.zy),b2=texture2D(tB,q.xz),b3=texture2D(tB,q.xy),b=b1*bw.x+b2*bw.y+b3*bw.z;vec2 t1=b1.xy*2.-1.,t2=b2.xy*2.-1.,t3=b3.xy*2.-1.;
vec3 bn=(vec3(0.,t1.y,t1.x)*bw.x+vec3(t2.x,0.,t2.y)*bw.y+vec3(t3.xy,0.)*bw.z)*uN;`)
        + `\nfloat rg=a.a;vec3 alb=a.rgb,emi=vec3(0.);float mtl=metalness;${extra}\ndiffuseColor.rgb*=alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*rg,.04,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mtl;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(vTb*normalize(normalize(vTn)+bn));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;' + after);
    if (refl) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(gWet>.02){vec3 vd=normalize(vWp-cameraPosition),wn=inverseTransformDirection(normal,viewMatrix);wn=normalize(mix(vec3(0.,1.,0.),wn,.8));vec3 rr=reflect(vd,wn);rr.y=abs(rr.y)+.004;vec4 rf=ssr(vWp,rr,fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))));radiance=mix(radiance,rf.rgb,rf.a*gWet);}`);
  };
  m.customProgramCacheKey = () => key + planar + phys;
  return m;
}

export const LOOKS = [
  { name: 'dusk', top: 0x1d2c45, mid: 0x7d6a6c, hor: 0xf0a25a, sun: 0xffb469, si: 5.2, cloud: 0x4a3f48, fog: 0x57504f, glow: 0xf7a65a, amb: .75, dens: 62, star: 0, rain: 0, sd: 26 },
  { name: 'storm', top: 0x141a20, mid: 0x3c4a4e, hor: 0x9aa89a, sun: 0xd9e4c8, si: 2.5, cloud: 0x1e262b, fog: 0x3e4a4b, glow: 0xa9b8a0, amb: .95, dens: 44, star: 0, rain: 1, sd: 3 },
  { name: 'moon', top: 0x050a16, mid: 0x14233c, hor: 0x3d5a80, sun: 0xaec8ff, si: 3, cloud: 0x0b1424, fog: 0x15233a, glow: 0x7f9fd0, amb: 1.15, dens: 60, star: 1, rain: 0, sd: 14 }];
const skyU = { top: { value: new T.Color }, mid: { value: new T.Color }, hor: { value: new T.Color }, sunC: { value: new T.Color }, cloud: { value: new T.Color }, fogC: { value: new T.Color }, star: { value: 0 }, sd: { value: 20 }, t: { value: 0 }, flash: { value: 0 }, cA: { value: null }, cB: { value: null }, cX: { value: 0 } };
export const skyUniforms = skyU;
// Sky colour without clouds, shared by the sky, the sea and reflections
export const SKYB = `uniform vec3 top,mid,hor,sunC,fogC;uniform sampler2D cA,cB;uniform float cX;const vec3 S=${v3(SUN)};
vec3 skyBase(vec3 d){float y=max(d.y,0.),s=max(dot(d,S),0.);vec3 c=mix(hor*(.35+.75*pow(s,3.)),mid,smoothstep(0.,.3,y));return mix(c,top,smoothstep(.14,.8,y));}
vec4 cloudAt(vec3 d){vec2 u=d.xz/(1.+max(d.y,0.))/2.04+.5;return mix(texture2D(cA,u),texture2D(cB,u),cX);}`;
export function makeSky() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform float star,sd,t,flash;${SKYB}${NOISE}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,S),0.);vec3 c=skyBase(d);
    if(star>0.){vec2 g=vec2(atan(d.x,d.z)*70.,d.y*90.);vec2 h=h22(floor(g));float r=length(fract(g)-.2-.6*h);c+=star*step(.86,h.x)*smoothstep(.09,.0,r)*(.5+h.y)*smoothstep(.1,.4,y);}
    vec4 k=cloudAt(d);float o=k.a;c=c*o+k.rgb;c+=flash*vec3(.6,.7,1.)*(.25+1.3*(1.-o));
    c+=sunC*o*(pow(s,10.)*.13+pow(s,90.)*.5+pow(s,900.)*3.)+sunC*sd*o*o*smoothstep(.99930,.99955,s);
    vec3 hz=mix(fogC,hor*.9,pow(s,4.)*.75);c=mix(c,hz,smoothstep(.03,-.03,d.y)*.8);
    gl_FragColor=vec4(c,1.);}` });
  const s = new T.Mesh(new T.SphereGeometry(50, 48, 32), m); s.frustumCulled = false; s.renderOrder = 1; return s;
}

export function makePost(R) {
  const H = T.HalfFloatType, o = { type: H, depthBuffer: false };
  const main = new T.WebGLRenderTarget(4, 4, { type: H, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }), mips = [], ups = [];
  for (let i = 0; i < 6; i++) { mips.push(new T.WebGLRenderTarget(4, 4, o)); if (i < 5) ups.push(new T.WebGLRenderTarget(4, 4, o)); }
  const ray = new T.WebGLRenderTarget(4, 4, o);
  const down = pass(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0);
    #define S(x,y) min(texture2D(t,vUv+px*vec2(x,y)).rgb,vec3(24.))
    s=S(0,0)*.25+(S(-1,-1)+S(1,-1)+S(-1,1)+S(1,1))*.125+(S(-2,0)+S(2,0)+S(0,2)+S(0,-2))*.0625;
    if(first>.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(.75,2.2,l);}gl_FragColor=vec4(s,1.);}`, { t: { value: null }, px: { value: new T.Vector2 }, first: { value: 0 } });
  const up = pass(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 s=vec3(0);
    #define S(x,y) texture2D(t,vUv+px*vec2(x,y)).rgb
    s=S(0,0)*.25+(S(-1,0)+S(1,0)+S(0,1)+S(0,-1))*.125+(S(-1,-1)+S(1,-1)+S(-1,1)+S(1,1))*.0625;gl_FragColor=vec4(texture2D(b,vUv).rgb+s*.86,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2 } });
  const rays = pass(`uniform sampler2D t;uniform vec2 sun;uniform float k,z,asp;${NOISE}void main(){vec3 s=vec3(0);vec2 d=(sun-vUv)/26.;vec2 p=vUv+d*h11(gl_FragCoord.xy+z);float w=1.;
    for(int i=0;i<26;i++){vec2 q=clamp(p,.002,.998);vec2 e=(q-sun)*vec2(asp,1.);s+=min(texture2D(t,q).rgb,vec3(4.))*w*smoothstep(.42,.06,length(e));w*=.955;p+=d;}gl_FragColor=vec4(s/26.*k,1.);}`, { t: { value: null }, sun: { value: new T.Vector2 }, k: { value: 0 }, z: { value: 0 }, asp: { value: 1 } });
  const sa = new T.WebGLRenderTarget(4, 4, o), sb = new T.WebGLRenderTarget(4, 4, o);
  const strk = pass(`uniform sampler2D t;uniform float st,first;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float f=float(i),k=exp(-f*f*.13);vec3 c=texture2D(t,vUv+vec2(f*st,0.)).rgb;if(first>.5)c*=smoothstep(.8,2.6,max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { t: { value: null }, st: { value: 0 }, first: { value: 0 } });
  const fin = pass(`uniform sampler2D st;uniform float ana;uniform sampler2D t,b,g;uniform float time,hurt,low,zap,exp0;uniform vec2 res;${NOISE}
    vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    void main(){vec2 c=vUv-.5;float r2=dot(c,c);float ca=.0012+.010*zap+.006*hurt;vec3 s;s.r=texture2D(t,vUv+c*r2*ca*4.).r;s.g=texture2D(t,vUv).g;s.b=texture2D(t,vUv-c*r2*ca*4.).b;
    s+=texture2D(b,vUv).rgb*.11+texture2D(g,vUv).rgb;if(ana>0.){vec3 k=texture2D(st,vUv).rgb;float kl=dot(k,vec3(.33));s+=(k*.5+kl*vec3(.30,.52,1.)*.8)*.30*ana;vec2 f=1.-vUv;s+=texture2D(st,(f-.5)*.55+.5).rgb*vec3(.25,.5,.9)*.035*ana*smoothstep(.6,.1,length(c));s+=texture2D(st,(f-.5)*1.5+.5).rgb*vec3(.8,.35,.2)*.03*ana*smoothstep(.36,.2,length(c));}s*=exp0;s=aces(s*1.15);
    float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,1.08-low*.55);s=mix(s,s*s*(3.-2.*s),.28);s=mix(s,s*vec3(.95,1.,1.07),(1.-l)*.5);
    float v=smoothstep(.95,.25,length(c*vec2(1.,.9))*1.15);s*=mix(.45,1.,v);s=mix(s,vec3(.55,.02,.01)*(.4+l),clamp((1.-v)*(hurt*1.5+low*.7),0.,.85));
    s=pow(max(s,0.),vec3(1./2.2));s+=(h11(gl_FragCoord.xy+fract(time)*719.)-.5)*.028;gl_FragColor=vec4(s,1.);}`,
    { t: { value: main.texture }, b: { value: null }, g: { value: ray.texture }, time: { value: 0 }, hurt: { value: 0 }, low: { value: 0 }, zap: { value: 0 }, exp0: { value: 1 }, st: { value: sb.texture }, ana: { value: 1 }, res: { value: new T.Vector2 } });
  [down, up, rays, strk, fin].forEach(m => m.blending = T.NoBlending);
  const sp = new T.Vector3; let W = 4, Hh = 4;
  return { main, fin: fin.uniforms, size(w, h) { W = w; Hh = h; main.setSize(w, h); mips.forEach((m, i) => { const a = Math.max(2, w >> i + 1), b = Math.max(2, h >> i + 1); m.setSize(a, b); ups[i]?.setSize(a, b); }); ray.setSize(w >> 2, h >> 2); sa.setSize(w >> 3, h >> 3); sb.setSize(w >> 3, h >> 3); },
    draw(cam, power) {
      let src = main.texture, w = W, h = Hh; mips.forEach((m, i) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / w, 1 / h); down.uniforms.first.value = i ? 0 : 1; blit(R, down, m); src = m.texture; w = m.width; h = m.height; });
      for (let i = 4; i >= 0; i--) { up.uniforms.t.value = src; up.uniforms.b.value = mips[i].texture; up.uniforms.px.value.set(1 / w, 1 / h); blit(R, up, ups[i]); src = ups[i].texture; w = ups[i].width; h = ups[i].height; }
      sp.copy(SUN).multiplyScalar(100).add(cam.position).project(cam); const f = cam.getWorldDirection(new T.Vector3).dot(SUN), off = Math.max(Math.abs(sp.x), Math.abs(sp.y));
      rays.uniforms.t.value = mips[1].texture; rays.uniforms.sun.value.set(sp.x * .5 + .5, sp.y * .5 + .5); rays.uniforms.k.value = f > .1 ? power * T.MathUtils.smoothstep(f, .1, .6) * (1 - T.MathUtils.smoothstep(off, 1, 2.2)) : 0; rays.uniforms.z.value = Math.random() * 99; rays.uniforms.asp.value = W / Hh;
      blit(R, rays, ray); if (fin.uniforms.ana.value) { let a = mips[1].texture; for (const [k, r, f] of [[1.5, sa, 1], [6, sb, 0], [22, sa, 0], [5, sb, 0]]) { strk.uniforms.t.value = a; strk.uniforms.st.value = k / sa.width; strk.uniforms.first.value = f; blit(R, strk, r); a = r.texture; } } fin.uniforms.b.value = ups[0].texture; blit(R, fin, null);
    } };
}
