// GPU procedural PBR texture baker: albedo(+height), normal, rough/ao/height
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const LIB = /* glsl */`
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
uint hsh(vec2 p){ ivec2 i=ivec2(floor(p)); return pcg(uint(i.x+40000)*65531u ^ pcg(uint(i.y+40000))); }
float h1(vec2 p){ return float(hsh(p))*(1.0/4294967295.0); }
vec2 h2(vec2 p){ uint a=hsh(p); uint b=pcg(a^0x9e3779b9u); return vec2(float(a),float(b))*(1.0/4294967295.0); }
vec3 srgb(vec3 c){ return pow(c, vec3(2.2)); }
float gn(vec2 p, vec2 per){
  vec2 i=floor(p), f=fract(p); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  float a0=6.2831853*h1(mod(i,per)), a1=6.2831853*h1(mod(i+vec2(1,0),per));
  float a2=6.2831853*h1(mod(i+vec2(0,1),per)), a3=6.2831853*h1(mod(i+vec2(1,1),per));
  float a=dot(vec2(cos(a0),sin(a0)),f), b=dot(vec2(cos(a1),sin(a1)),f-vec2(1,0));
  float c=dot(vec2(cos(a2),sin(a2)),f-vec2(0,1)), d=dot(vec2(cos(a3),sin(a3)),f-vec2(1,1));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*1.41;
}
float fbm(vec2 p, vec2 per, int oct){
  float s=0., a=0.5;
  for(int k=0;k<10;k++){ if(k>=oct) break; s+=a*gn(p,per); p=p*2.0+vec2(17.0,29.0); per*=2.0; a*=0.5; }
  return s;
}
float ridged(vec2 p, vec2 per, int oct){
  float s=0., a=0.5;
  for(int k=0;k<8;k++){ if(k>=oct) break; s+=a*(1.0-abs(gn(p,per))); p=p*2.0+vec2(5.0,11.0); per*=2.0; a*=0.5; }
  return s;
}
// x=F1 y=F2 z=id
vec3 vor(vec2 p, vec2 per){
  vec2 i=floor(p), f=fract(p); float F1=9., F2=9., id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y); vec2 c=mod(i+g,per); vec2 r=g+h2(c)-f; float d=dot(r,r);
    if(d<F1){ F2=F1; F1=d; id=h1(c+vec2(71.,13.)); } else if(d<F2) F2=d;
  }
  return vec3(sqrt(F1), sqrt(F2), id);
}
`;

const VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export function makeBaker(renderer) {
  const quad = new FullScreenQuad();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const mkRT = (size, srgb) => {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    });
    rt.texture.anisotropy = aniso;
    return rt;
  };
  const yieldUI = () => new Promise((r) => setTimeout(r, 0));

  async function run(mat, rt, size) {
    const strips = size >= 2048 ? 8 : size >= 1024 ? 2 : 1;
    renderer.setRenderTarget(rt);
    renderer.setScissorTest(true);
    for (let s = 0; s < strips; s++) {
      const h = size / strips;
      renderer.setScissor(0, s * h, size, h);
      quad.material = mat;
      quad.render(renderer);
      if (strips > 1) await yieldUI();
    }
    renderer.setScissorTest(false);
    renderer.setRenderTarget(null);
  }

  // surf: GLSL defining void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao)
  async function bake({ size, surf, nstr = 0.01 }) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      uniforms: { uMode: { value: 0 }, uTexel: { value: 1 / size }, uNStr: { value: nstr } },
      fragmentShader: `precision highp float; precision highp int;
        uniform int uMode; uniform float uTexel; uniform float uNStr; varying vec2 vUv;
        ${LIB}
        ${surf}
        float H(vec2 uv){ vec3 a; float h,r,o; surf(fract(uv),a,h,r,o); return h; }
        void main(){
          vec3 alb; float h, rough, ao; surf(vUv, alb, h, rough, ao);
          if(uMode==0){ gl_FragColor=vec4(alb, h); }
          else if(uMode==1){
            float e=uTexel; float hx=H(vUv+vec2(e,0.))-H(vUv-vec2(e,0.)); float hy=H(vUv+vec2(0.,e))-H(vUv-vec2(0.,e));
            vec3 n=normalize(vec3(-hx/(2.0*e)*uNStr, -hy/(2.0*e)*uNStr, 1.0));
            gl_FragColor=vec4(n*0.5+0.5, 1.0);
          } else { gl_FragColor=vec4(ao, rough, h, 1.0); }
        }`,
      depthTest: false, depthWrite: false,
    });
    const out = { map: mkRT(size, true), normal: mkRT(size, false), orm: mkRT(size, false) };
    mat.uniforms.uMode.value = 0; await run(mat, out.map, size);
    mat.uniforms.uMode.value = 1; await run(mat, out.normal, size);
    mat.uniforms.uMode.value = 2; await run(mat, out.orm, size);
    mat.dispose();
    return { map: out.map.texture, normalMap: out.normal.texture, ormMap: out.orm.texture };
  }

  async function bakeRaw({ size, glsl }) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: `precision highp float; precision highp int; varying vec2 vUv; ${LIB} ${glsl}
        void main(){ gl_FragColor = raw(vUv); }`,
      depthTest: false, depthWrite: false,
    });
    const rt = mkRT(size, false);
    await run(mat, rt, size);
    mat.dispose();
    return rt.texture;
  }
  return { bake, bakeRaw };
}

// ---------------- Surface definitions ----------------
export const SURF_FLOOR = /* glsl */`
void leafLayer(vec2 p, vec2 per, float L, inout float best, inout vec3 col, inout float rough){
  vec2 i=floor(p), f=fract(p);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y); vec2 c=mod(i+g,per);
    if(h1(c+vec2(L*7.0+3.0,1.0)) < 0.12+L*0.04) continue;
    vec2 ctr=g+h2(c+vec2(L*31.0,5.0))-f;
    float ang=h1(c+vec2(L*11.0,2.0))*6.2831853; float sz=0.42+0.3*h1(c+vec2(L*5.0+1.0,9.0));
    vec2 q=-ctr; q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*q/sz;
    float xx=q.x; if(abs(xx)>1.0) continue;
    float type=h1(c+vec2(L*9.0+2.0,4.0));
    float wid = type<0.55 ? 0.40*pow(max(1.0-xx*xx,0.0),0.7)*(1.0+0.22*xx) : 0.34*pow(max(1.0-xx*xx,0.0),0.9)*(1.0-0.35*xx)*(1.0+0.08*sin(xx*28.0+type*9.0));
    float e=wid-abs(q.y); if(e<0.0) continue;
    // decay holes on older layers
    float hole=gn(q*4.0+h2(c)*37.0, vec2(1e5));
    if(hole > 0.62-L*0.12) continue;
    float vein=exp(-abs(q.y)*70.0)*0.05 + exp(-abs(fract((xx+abs(q.y)*1.7)*4.5)-0.5)*30.0)*0.015*smoothstep(0.0,0.05,e);
    float curl=0.18*(1.0-xx*xx)*(0.5+h1(c+vec2(L,8.0))) + 0.6*q.y*q.y*(h1(c+vec2(3.0,L))-0.3);
    float hh=L*0.2+0.15+curl+smoothstep(0.0,0.04,e)*0.04+vein;
    if(hh>best){
      best=hh;
      float k=h1(c+vec2(L*13.0,6.0));
      vec3 pal = k<0.25 ? vec3(0.46,0.27,0.12) : k<0.5 ? vec3(0.36,0.20,0.09) : k<0.7 ? vec3(0.55,0.36,0.15) : k<0.85 ? vec3(0.62,0.46,0.20) : vec3(0.32,0.25,0.18);
      pal *= 0.8+0.35*h1(c+vec2(2.0,L*3.0));
      pal *= mix(0.55, 1.0, smoothstep(0.0,0.05,e));
      pal *= 1.0 + vein*3.0;
      pal *= 0.5+0.2*L + 0.1*fbm(q*3.0+ctr, vec2(1e5), 2);
      col=srgb(clamp(pal,0.0,1.0)); rough=0.72+0.15*h1(c+vec2(L,L));
    }
  }
}
void twigLayer(vec2 p, vec2 per, inout float best, inout vec3 col, inout float rough){
  vec2 i=floor(p), f=fract(p);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y); vec2 c=mod(i+g,per);
    if(h1(c+vec2(91.0,3.0))<0.55) continue;
    vec2 ctr=g+h2(c+vec2(55.0,1.0))-f; float ang=h1(c+vec2(12.0,7.0))*6.2831853;
    vec2 dir=vec2(cos(ang),sin(ang)); float len=0.35+0.35*h1(c+vec2(4.0,4.0)); float th=0.025+0.02*h1(c+vec2(8.0,1.0));
    vec2 q=-ctr; float t=clamp(dot(q,dir),-len,len); float d=length(q-dir*t);
    if(d<th){ float hh=1.05+sqrt(1.0-(d/th)*(d/th))*0.15; if(hh>best){ best=hh; col=srgb(vec3(0.33,0.26,0.19)*(0.75+0.4*h1(c))*(0.8+0.2*sin(t*60.0))); rough=0.85; } }
  }
}
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  float soil=fbm(uv*vec2(24.0),vec2(24.0),6);
  float peb=vor(uv*90.0,vec2(90.0)).x;
  h=0.05+soil*0.08 + smoothstep(0.35,0.0,peb)*0.06*step(0.7,h1(floor(uv*90.0)));
  alb=srgb(vec3(0.20,0.15,0.11)*(0.75+0.5*fbm(uv*60.0,vec2(60.0),4)+0.0));
  rough=0.95;
  leafLayer(uv*26.0, vec2(26.0), 0.0, h, alb, rough);
  leafLayer(uv*31.0, vec2(31.0), 1.0, h, alb, rough);
  twigLayer(uv*9.0, vec2(9.0), h, alb, rough);
  leafLayer(uv*23.0, vec2(23.0), 2.0, h, alb, rough);
  leafLayer(uv*37.0, vec2(37.0), 3.0, h, alb, rough);
  h=h/1.4;
  ao=0.45+0.55*smoothstep(0.0,0.75,h);
}`;

export const SURF_MOSS = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec3 v=vor(uv*34.0+fbm(uv*6.0,vec2(6.0),3)*0.6, vec2(34.0));
  float dome=sqrt(max(0.0,1.0-pow(v.x/0.85,2.0)));
  float fib=fbm(uv*160.0,vec2(160.0),4);
  float fine=gn(uv*420.0,vec2(420.0));
  h=dome*0.55+fib*0.3+fine*0.12+0.2;
  float k=v.z;
  vec3 dark=vec3(0.13,0.21,0.05), mid=vec3(0.28,0.40,0.08), tip=vec3(0.52,0.58,0.16);
  alb=mix(dark,mid,smoothstep(0.1,0.6,h));
  alb=mix(alb,tip,smoothstep(0.65,0.95,h+fine*0.3)*0.7);
  alb*=0.85+0.3*k;
  alb=srgb(alb);
  rough=0.9; ao=0.35+0.65*smoothstep(0.0,0.8,h);
}`;

export const SURF_BARK = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec2 per=vec2(11.0,2.0);
  float warp=fbm(uv*vec2(5.0,3.0),vec2(5.0,3.0),4);
  float g=gn(uv*per+vec2(warp*1.3, 0.0), per);
  float g2=gn(uv*vec2(23.0,3.0)+vec2(warp*2.0,7.0), vec2(23.0,3.0));
  float furrow=1.0-smoothstep(0.0,0.2,abs(g));
  float furrow2=(1.0-smoothstep(0.0,0.12,abs(g2)))*0.6;
  vec3 v=vor(uv*vec2(11.0,4.0)+vec2(warp,0.0), vec2(11.0,4.0));
  float crack=(1.0-smoothstep(0.0,0.07,v.y-v.x))*step(0.35,fract(v.z*5.3));
  float fine=fbm(uv*vec2(60.0,14.0),vec2(60.0,14.0),5);
  float plate=clamp(1.0-max(furrow,furrow2),0.0,1.0);
  h=plate*(0.72+0.18*fine)-crack*0.35*plate+0.1*fine+0.08*v.z*plate;
  vec3 pc=vec3(0.37,0.33,0.28)*(0.82+0.3*v.z)*(0.85+0.3*fine);
  vec3 fc=vec3(0.15,0.12,0.09);
  alb=mix(fc,pc,smoothstep(0.1,0.6,h));
  float lich=smoothstep(0.22,0.36,fbm(uv*vec2(14.0,6.0)+vec2(3.0),vec2(14.0,6.0),5))*plate;
  alb=mix(alb, vec3(0.46,0.49,0.41)*(0.85+0.3*fine), lich*0.4);
  float moss=(1.0-plate)*smoothstep(0.0,0.35,fbm(uv*vec2(6.0,3.0)+vec2(11.0),vec2(6.0,3.0),4));
  alb=mix(alb, vec3(0.18,0.27,0.06), moss*0.7);
  alb=srgb(alb);
  h+=lich*0.03;
  rough=mix(0.97,0.86,plate)-lich*0.04; ao=0.25+0.75*smoothstep(0.0,0.6,h);
}`;

export const SURF_ROCK = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec2 p=uv*5.0; vec2 per=vec2(5.0);
  float b=fbm(p,per,7);
  vec2 wp=p+vec2(fbm(p*1.5,per*1.5,3),fbm(p*1.5+vec2(5.0),per*1.5,3))*0.8;
  float cr=abs(gn(wp*1.4,per*1.4)); float crack=1.0-smoothstep(0.0,0.035,cr);
  float r=ridged(p*2.0,per*2.0,4);
  h=0.5+b*0.45+r*0.1-crack*0.35;
  float speck=h1(floor(uv*1400.0));
  vec3 base=vec3(0.44,0.43,0.41)*(0.85+0.3*b)+vec3(0.03,0.01,-0.01)*fbm(p*0.7,per*0.7,3);
  base*= speck>0.93 ? 0.55 : speck<0.05 ? 1.35 : 1.0;
  base*=mix(1.0,0.45,crack);
  vec3 lv=vor(uv*24.0,vec2(24.0));
  float lich=smoothstep(0.42,0.30,lv.x)*step(0.55,lv.z)*smoothstep(-0.1,0.2,fbm(uv*12.0,vec2(12.0),3));
  vec3 lc= lv.z>0.92 ? vec3(0.78,0.46,0.14) : vec3(0.74,0.75,0.66);
  base=mix(base,lc,lich*0.85);
  alb=srgb(base); h+=lich*0.04;
  rough=0.82-lich*0.05+crack*0.1; ao=0.35+0.65*smoothstep(0.1,0.7,h);
}`;

export const SURF_PEBBLE = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec2 per=vec2(16.0);
  vec3 v=vor(uv*16.0,per);
  float r=0.38+0.14*fract(v.z*7.13);
  float dome=sqrt(max(0.0,1.0-pow(v.x/r,2.0)));
  float sand=0.12+0.06*fbm(uv*120.0,vec2(120.0),4);
  float stone=dome*0.75+0.02*fbm(uv*80.0,vec2(80.0),3);
  float k=v.z;
  vec3 sc = k<0.3 ? vec3(0.42,0.40,0.37) : k<0.55 ? vec3(0.50,0.44,0.36) : k<0.75 ? vec3(0.30,0.29,0.28) : k<0.9 ? vec3(0.55,0.42,0.33) : vec3(0.62,0.60,0.55);
  sc*=0.85+0.3*fbm(uv*60.0+k*10.0,vec2(60.0),3);
  vec3 sd=vec3(0.42,0.36,0.27)*(0.85+0.3*h1(floor(uv*900.0)));
  float m=smoothstep(sand,sand+0.03,stone);
  h=max(stone,sand); alb=srgb(mix(sd,sc,m)); rough=mix(0.9,0.55,m); ao=0.4+0.6*smoothstep(0.05,0.6,h);
}`;

export const SURF_WATER = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  h=fbm(uv*6.0,vec2(6.0),5)*0.6+fbm(uv*vec2(20.0,9.0)+vec2(3.0),vec2(20.0,9.0),3)*0.25;
  alb=vec3(0.5); rough=0.0; ao=1.0;
}`;

export const RAW_MACRO = /* glsl */`
vec4 raw(vec2 uv){
  return vec4(fbm(uv*4.0,vec2(4.0),6)*0.5+0.5, fbm(uv*9.0+vec2(7.0),vec2(9.0),5)*0.5+0.5,
              vor(uv*12.0,vec2(12.0)).x, fbm(uv*24.0+vec2(3.0),vec2(24.0),4)*0.5+0.5);
}`;

export const SURF_WRINKLE = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec2 w = vec2(fbm(uv*4.0,vec2(4.0),3), fbm(uv*4.0+vec2(5.0),vec2(4.0),3))*0.35;
  vec3 v = vor(uv*14.0+w*3.0, vec2(14.0));
  float edge = 1.0-smoothstep(0.0,0.09,v.y-v.x);
  vec3 v2 = vor(uv*38.0+w*5.0, vec2(38.0));
  float edge2 = 1.0-smoothstep(0.0,0.08,v2.y-v2.x);
  float pores = smoothstep(0.18,0.0,vor(uv*150.0,vec2(150.0)).x)*step(0.6,h1(floor(uv*150.0)));
  h = 0.65 - edge*0.4 - edge2*0.15 + fbm(uv*30.0,vec2(30.0),4)*0.12 - pores*0.1;
  alb=vec3(0.5); rough=0.5; ao=1.0;
}`;
export const SURF_SCALES = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  vec3 v = vor(uv*vec2(12.0,16.0), vec2(12.0,16.0));
  float gap = smoothstep(0.0,0.14,v.y-v.x);
  h = gap*(0.55+0.35*(1.0-v.x)) + fbm(uv*60.0,vec2(60.0),3)*0.08 + 0.1*fract(v.z*7.0)*gap;
  alb=vec3(0.5); rough=0.5; ao=1.0;
}`;
export const RAW_FUR = /* glsl */`
vec4 raw(vec2 uv){
  vec3 v = vor(uv*150.0, vec2(150.0));
  float hgt = 0.45 + 0.55*fract(v.z*7.31);
  float s = smoothstep(0.34, 0.0, v.x);
  return vec4(hgt*s, fbm(uv*10.0,vec2(10.0),3)*0.5+0.5, 0.0, 1.0);
}`;
export const SURF_SAND = /* glsl */`
void surf(vec2 uv, out vec3 alb, out float h, out float rough, out float ao){
  float b = fbm(uv*6.0, vec2(6.0), 6);
  float rip = sin((uv.x*40.0 + fbm(uv*3.0,vec2(3.0),3)*6.0))*0.5+0.5;
  vec3 pv = vor(uv*55.0, vec2(55.0));
  float peb = smoothstep(0.3,0.0,pv.x)*step(0.9,pv.z)*0.7;
  float grain = h1(floor(uv*1400.0));
  float scuff = smoothstep(0.1,0.35, fbm(uv*12.0+vec2(4.0),vec2(12.0),4));
  h = 0.35 + b*0.18 + rip*0.04*scuff + peb*0.3 + grain*0.03;
  vec3 c = mix(vec3(0.52,0.42,0.30), vec3(0.62,0.52,0.38), b+0.5);
  c = mix(c, vec3(0.40,0.31,0.22), (1.0-scuff)*0.45);
  vec3 pc = peb>0.0 ? mix(vec3(0.45,0.43,0.40), vec3(0.6,0.55,0.48), fract(pv.z*13.0)) : c;
  c = mix(c, pc, smoothstep(0.0,0.2,peb));
  c *= 0.9 + grain*0.2;
  alb = srgb(c); rough = 0.92 - peb*0.25; ao = 0.5+0.5*smoothstep(0.1,0.6,h);
}`;
