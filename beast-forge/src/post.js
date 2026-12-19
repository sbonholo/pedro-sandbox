// Post pipeline: MSAA HDR scene -> SSAO, shadow-map raymarched volumetric light, DOF (auto focus), bloom, ACES + grade
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const COMMON = /* glsl */`
#include <packing>
varying vec2 vUv;
uniform sampler2D tDepth; uniform mat4 uProjInv; uniform float uNear, uFar;
float rawD(vec2 uv){ return texture2D(tDepth, uv).x; }
vec3 vpos(vec2 uv, float d){ vec4 c=vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); vec4 v=uProjInv*c; return v.xyz/v.w; }
float linD(vec2 uv){ return -perspectiveDepthToViewZ(rawD(uv), uNear, uFar); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056,0.00583715)))); }
`;
const mk = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export function makePost(renderer, camera, sun) {
  const S = {};
  const quad = new FullScreenQuad();
  const dt = new THREE.DepthTexture(4, 4, THREE.FloatType);
  S.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: dt });
  S.ao = rt(4, 4); S.ao2 = rt(4, 4); S.vol = rt(4, 4); S.vol2 = rt(4, 4);
  S.comp = rt(4, 4); S.dof = rt(4, 4);
  S.f0 = rt(1, 1); S.f1 = rt(1, 1);
  const shared = { tDepth: { value: dt }, uProjInv: { value: new THREE.Matrix4() }, uNear: { value: camera.near }, uFar: { value: camera.far } };

  const aoMat = mk(`${COMMON}
    uniform vec2 uRes; uniform mat4 uProj;
    void main(){
      float d = rawD(vUv); if(d>=1.0){ gl_FragColor=vec4(1.0); return; }
      vec3 P = vpos(vUv, d);
      vec3 N = normalize(cross(dFdx(P), dFdy(P))); if(dot(N,-P)<0.0) N=-N;
      float rad = 0.8; float rpx = rad*uProj[1][1]/(-P.z)*0.5*uRes.y; rpx = min(rpx, 90.0);
      if(rpx<1.5){ gl_FragColor=vec4(1.0); return; }
      float a0 = ign(gl_FragCoord.xy)*6.2831853, sum=0.0;
      const int NS=14;
      for(int i=0;i<NS;i++){
        float t=(float(i)+0.5)/float(NS); float a=a0+float(i)*2.3999632;
        vec2 o=vec2(cos(a),sin(a))*t*rpx/uRes;
        vec2 uv2=vUv+o; float d2=rawD(uv2);
        vec3 v=vpos(uv2,d2)-P; float vv=dot(v,v); float vn=dot(v,N);
        float f=max(rad*rad-vv,0.0)/(rad*rad);
        sum += f*max(vn - 0.015*(-P.z)*0.02 - 0.01, 0.0)/(vv+0.02);
      }
      float ao = max(0.0, 1.0 - sum*1.6/float(NS));
      gl_FragColor=vec4(vec3(pow(ao,1.3)),1.0);
    }`, { ...shared, uRes: { value: new THREE.Vector2() }, uProj: { value: new THREE.Matrix4() } });

  const blurMat = mk(`${COMMON}
    uniform sampler2D tIn; uniform vec2 uDir; uniform float uDepthK;
    void main(){
      float z0=linD(vUv); vec4 acc=vec4(0.0); float wsum=0.0;
      for(int i=-3;i<=3;i++){
        vec2 uv=vUv+uDir*float(i)*1.6; float z=linD(uv);
        float w=exp(-float(i*i)/5.0)*exp(-abs(z-z0)/max(z0,0.1)*uDepthK);
        acc+=texture2D(tIn,uv)*w; wsum+=w;
      }
      gl_FragColor=acc/wsum;
    }`, { ...shared, tIn: { value: null }, uDir: { value: new THREE.Vector2() }, uDepthK: { value: 20 } });

  const volMat = mk(`${COMMON}
    uniform sampler2D tShadow, tFar; uniform mat4 uCamWorld, uShadowMat, uFarMat; uniform vec3 uCamPos, uSun;
    uniform float uDensity, uMaxDist; uniform int uSteps;
    void main(){
      float d=rawD(vUv);
      vec3 Pv = vpos(vUv, min(d, 0.99999));
      vec3 Pw = (uCamWorld*vec4(Pv,1.0)).xyz;
      vec3 rd = Pw-uCamPos; float L=length(rd); rd/=L; L=min(L,uMaxDist);
      float jit=ign(gl_FragCoord.xy);
      float dtt=L/float(uSteps); float acc=0.0;
      for(int i=0;i<96;i++){
        if(i>=uSteps) break;
        float t=(float(i)+jit)*dtt; vec3 p=uCamPos+rd*t;
        vec4 s=uShadowMat*vec4(p,1.0); vec3 sp=s.xyz/s.w; float lit;
        if(sp.x>0.002&&sp.x<0.998&&sp.y>0.002&&sp.y<0.998&&sp.z<1.0) lit=step(sp.z-0.0004, texture2D(tShadow,sp.xy).x);
        else { vec4 f=uFarMat*vec4(p,1.0); lit=step(f.z-0.002, texture2D(tFar,f.xy).x); }
        float dens=exp(-max(p.y,0.0)*0.03);
        acc+=lit*dens*dtt*exp(-t*uDensity*0.5);
      }
      float mu=dot(rd,uSun); float g=0.6;
      float hg=(1.0-g*g)/pow(1.0+g*g-2.0*g*mu,1.5)/12.566;
      float phase=hg*0.8+0.2/12.566*(1.0+mu*mu);
      gl_FragColor=vec4(vec3(acc*uDensity*phase),1.0);
    }`, { ...shared, tShadow: { value: null }, tFar: { value: null }, uCamWorld: { value: new THREE.Matrix4() }, uShadowMat: { value: new THREE.Matrix4() }, uFarMat: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uDensity: { value: 0.03 }, uMaxDist: { value: 120 }, uSteps: { value: 48 } });

  const compMat = mk(`${COMMON}
    uniform sampler2D tScene, tAO, tVol, tFocus; uniform vec3 uSunCol; uniform float uAO, uVol, uAp, uMax;
    void main(){
      vec3 c=texture2D(tScene,vUv).rgb; float ao=texture2D(tAO,vUv).r;
      c*=mix(1.0,ao,uAO);
      c+=uSunCol*texture2D(tVol,vUv).r*uVol;
      float f=texture2D(tFocus,vec2(0.5)).r, z=linD(vUv);
      gl_FragColor=vec4(c, uMax*clamp(abs(1.0-f/z)*uAp*0.35, 0.0, 1.0));
    }`, { ...shared, tScene: { value: null }, tFocus: { value: null }, uAp: { value: 1 }, uMax: { value: 8 }, tAO: { value: null }, tVol: { value: null }, uSunCol: { value: new THREE.Color() }, uAO: { value: 0.85 }, uVol: { value: 1 } });

  const focusMat = mk(`${COMMON}
    uniform sampler2D tPrev; uniform vec2 uFocusUV; uniform float uK;
    void main(){
      float acc=0.0, n=0.0;
      for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ float zz=linD(uFocusUV+vec2(i,j)*0.008); if(zz<uFar*0.9){ acc+=log(zz); n+=1.0; } }
      float z = n>0.0 ? exp(acc/n) : 60.0;
      z=clamp(z,0.5,120.0);
      float p=texture2D(tPrev,vec2(0.5)).r; if(p<=0.0) p=z;
      gl_FragColor=vec4(mix(p,z,uK),0.0,0.0,1.0);
    }`, { ...shared, tPrev: { value: null }, uFocusUV: { value: new THREE.Vector2(0.5, 0.42) }, uK: { value: 0.05 } });

  const dofMat = mk(`${COMMON}
    uniform sampler2D tIn, tFocus; uniform vec2 uPx; uniform float uAp, uMax;
    void main(){
      vec4 c0=texture2D(tIn,vUv); float cs=c0.a; float zc=linD(vUv);
      vec3 col=c0.rgb; float tot=1.0;
      if(uMax<0.5){ gl_FragColor=vec4(col,1.0); return; }
      float r=1.0; float ang=ign(gl_FragCoord.xy)*6.28;
      for(int i=0;i<64;i++){
        if(r>=uMax) break;
        vec2 uv=vUv+vec2(cos(ang),sin(ang))*uPx*r;
        vec4 s4=texture2D(tIn,uv); vec3 sc=s4.rgb; float ss=s4.a;
        if(ss<cs) ss=min(ss,cs*2.0);
        float m=smoothstep(r-0.5,r+0.5,ss);
        col+=mix(col/tot,sc,m); tot+=1.0;
        ang+=2.39996323; r+=1.6/r+0.12;
      }
      gl_FragColor=vec4(col/tot,1.0);
    }`, { ...shared, tIn: { value: null }, tFocus: { value: null }, uPx: { value: new THREE.Vector2() }, uAp: { value: 1 }, uMax: { value: 10 } });

  const finalMat = mk(`
    varying vec2 vUv; uniform sampler2D tIn; uniform float uExp, uTime, uCA, uSharp; uniform vec2 uRes;
    vec3 aces(vec3 v){ v*=0.6; float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((v*(a*v+b))/(v*(c*v+d)+e),0.0,1.0); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1.0/2.4))-0.055, step(0.0031308,c)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 dc=vUv-0.5; float r2=dot(dc,dc);
      vec2 o=dc*r2*uCA;
      vec3 c=vec3(texture2D(tIn,vUv-o).r, texture2D(tIn,vUv).g, texture2D(tIn,vUv+o).b)*uExp;
      // contrast-adaptive sharpen: keeps detail crisp when the render scale drops
      vec2 px = 1.0/uRes;
      vec3 nb = (texture2D(tIn,vUv+vec2(px.x,0.0)).rgb + texture2D(tIn,vUv-vec2(px.x,0.0)).rgb + texture2D(tIn,vUv+vec2(0.0,px.y)).rgb + texture2D(tIn,vUv-vec2(0.0,px.y)).rgb)*0.25*uExp;
      c = max(c + (c - nb)*uSharp, vec3(0.0));
      // white balance + split tone (pre-tonemap)
      float lum=dot(c,vec3(0.2126,0.7152,0.0722));
      c=mix(c, c*vec3(1.06,1.0,0.9), smoothstep(0.3,2.0,lum));
      c=mix(c, c*vec3(0.92,1.0,1.06), 1.0-smoothstep(0.0,0.25,lum));
      c=aces(c);
      float l2=dot(c,vec3(0.2126,0.7152,0.0722));
      c=mix(vec3(l2),c,1.08);
      c=pow(c,vec3(1.04));
      c*=1.0-r2*0.9;
      c=toSRGB(clamp(c,0.0,1.0));
      c+=(hash(vUv*uRes+fract(uTime)*91.7)-0.5)*0.022;
      gl_FragColor=vec4(c,1.0);
    }`, { tIn: { value: null }, uExp: { value: 1 }, uTime: { value: 0 }, uCA: { value: 0.006 }, uSharp: { value: 0.35 }, uRes: { value: new THREE.Vector2() } });

  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.18, 0.6, 1.7);
  S.bloom = bloom;

  S.cfg = { ao: true, vol: true, dof: true, bloom: true, half: 0.5, msaa: 4 };
  S.ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const fxaa = new THREE.ShaderMaterial({ ...FXAAShader, uniforms: THREE.UniformsUtils.clone(FXAAShader.uniforms), depthTest: false, depthWrite: false });
  S.setSize = (w, h) => {
    S.w = w; S.h = h;
    S.scene.setSize(w, h); S.comp.setSize(w, h); S.dof.setSize(w, h); S.ldr.setSize(w, h); fxaa.uniforms.resolution.value.set(1 / w, 1 / h);
    const hw = Math.max(1, Math.round(w * S.cfg.half)), hh = Math.max(1, Math.round(h * S.cfg.half));
    for (const r of [S.ao, S.ao2]) r.setSize(hw, hh);
    for (const r of [S.vol, S.vol2]) r.setSize(Math.max(1, Math.round(w * 0.3)), Math.max(1, Math.round(h * 0.3)));
    aoMat.uniforms.uRes.value.set(hw, hh);
    dofMat.uniforms.uPx.value.set(1 / w, 1 / h);
    dofMat.uniforms.uMax.value = Math.max(4, 9 * h / 1080);
    if (S.scene.samples !== S.cfg.msaa) { S.scene.samples = S.cfg.msaa; S.scene.dispose(); }
    finalMat.uniforms.uRes.value.set(w, h);
    bloom.setSize(Math.round(w / 2), Math.round(h / 2));
  };
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); quad.render(renderer); };
  const blur = (src, tmp, w, h) => {
    blurMat.uniforms.tIn.value = src.texture; blurMat.uniforms.uDir.value.set(1.6 / w, 0); pass(blurMat, tmp);
    blurMat.uniforms.tIn.value = tmp.texture; blurMat.uniforms.uDir.value.set(0, 1.6 / h); pass(blurMat, src);
  };
  let flip = false, frames = 0;
  S.render = (scene, t, dtSec, far) => {
    camera.updateMatrixWorld();
    shared.uProjInv.value.copy(camera.projectionMatrixInverse);
    renderer.setRenderTarget(S.scene);
    renderer.render(scene, camera);
    const hw = S.ao.width, hh = S.ao.height;
    if (S.cfg.ao) {
      aoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
      pass(aoMat, S.ao); blur(S.ao, S.ao2, hw, hh);
    }
    if (S.cfg.vol && far.mid) {
      const u = volMat.uniforms;
      u.tShadow.value = far.mid.texture; u.uShadowMat.value.copy(far.mid.matrix);
      u.tFar.value = far.texture; u.uFarMat.value.copy(far.matrix);
      u.uCamWorld.value.copy(camera.matrixWorld); u.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      pass(volMat, S.vol); blur(S.vol, S.vol2, S.vol.width, S.vol.height);
    }
    // focus
    const [fa, fb] = flip ? [S.f1, S.f0] : [S.f0, S.f1]; flip = !flip;
    focusMat.uniforms.tPrev.value = fa.texture; focusMat.uniforms.uK.value = frames++ < 3 ? 1 : 1 - Math.exp(-dtSec * 3.0);
    pass(focusMat, fb);
    compMat.uniforms.tScene.value = S.scene.texture; compMat.uniforms.tFocus.value = fb.texture;
    compMat.uniforms.uAp.value = dofMat.uniforms.uAp.value; compMat.uniforms.uMax.value = dofMat.uniforms.uMax.value;
    compMat.uniforms.tAO.value = S.ao.texture; compMat.uniforms.uAO.value = S.cfg.ao ? 0.85 : 0;
    compMat.uniforms.tVol.value = S.vol.texture; compMat.uniforms.uVol.value = S.cfg.vol ? 1 : 0;
    pass(compMat, S.comp);
    let out = S.comp;
    if (S.cfg.dof) {
      dofMat.uniforms.tIn.value = S.comp.texture; dofMat.uniforms.tFocus.value = fb.texture;
      pass(dofMat, S.dof); out = S.dof;
    }
    if (S.cfg.bloom) bloom.render(renderer, null, out, 0, false);
    finalMat.uniforms.tIn.value = out.texture; finalMat.uniforms.uTime.value = t;
    if (S.cfg.msaa) pass(finalMat, null);
    else { pass(finalMat, S.ldr); fxaa.uniforms.tDiffuse.value = S.ldr.texture; pass(fxaa, null); }
  };
  S.u = { ao: aoMat.uniforms, vol: volMat.uniforms, comp: compMat.uniforms, focus: focusMat.uniforms, dof: dofMat.uniforms, final: finalMat.uniforms };
  return S;
}
