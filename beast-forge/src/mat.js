// Shared material patches: global height fog w/ sun in-scatter, wind, translucency, ground/rock/bark shading
import * as THREE from 'three';
import { SUN_DIR, RIVER_GLSL } from './world.js';

export const U = {
  uTime: { value: 0 }, uWind: { value: 1 }, tFar: { value: null }, uFarMat: { value: new THREE.Matrix4() }, tMid: { value: null }, uMidMat: { value: new THREE.Matrix4() },
};
const FAR_FN = `uniform sampler2D tFar, tMid; uniform mat4 uFarMat, uMidMat;
float pcf2(sampler2D t, vec2 uv, float z, float tx){
  vec2 g = uv/tx - 0.5; vec2 f = fract(g); vec2 b = (floor(g) + 0.5)*tx;
  float a = step(z, texture2D(t, b).x), c = step(z, texture2D(t, b + vec2(tx,0.0)).x);
  float d = step(z, texture2D(t, b + vec2(0.0,tx)).x), e = step(z, texture2D(t, b + vec2(tx,tx)).x);
  return mix(mix(a,c,f.x), mix(d,e,f.x), f.y);
}
float farSh(vec3 nV){
  vec3 nW = transpose(mat3(viewMatrix)) * nV;
  vec3 wp = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition + nW*0.05;
  vec4 m = uMidMat * vec4(wp, 1.0);
  if (m.x>0.001 && m.x<0.999 && m.y>0.001 && m.y<0.999 && m.z<1.0) return pcf2(tMid, m.xy, m.z - 0.0007, 1.0/4096.0);
  vec4 f = uFarMat * vec4(wp, 1.0);
  if (f.x<0.0||f.x>1.0||f.y<0.0||f.y>1.0||f.z>1.0) return 1.0;
  return pcf2(tFar, f.xy, f.z - 0.0012, 1.0/4096.0);
}`;
const RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const v3 = (v) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

export function patchGlobalChunks() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vFogWorld;
#endif`;
  C.fog_vertex = `#ifdef USE_FOG
 vFogDepth = - mvPosition.z;
 vFogWorld = cameraPosition + transpose( mat3( viewMatrix ) ) * mvPosition.xyz;
#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogWorld;
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
 {
  vec3 fv = vFogWorld - cameraPosition; float fd = length(fv); vec3 rd = fv / max(fd, 1e-4);
  const float fb = 0.055;
  float fry = rd.y * fb * fd;
  float fint = fogDensity * exp(-fb * (cameraPosition.y - 0.0)) * fd * ( abs(fry) > 1e-3 ? (1.0 - exp(-fry)) / fry : 1.0 );
  float ff = 1.0 - exp(-fint);
  float sunAmt = pow(max(dot(rd, ${v3(SUN_DIR)}), 0.0), 8.0);
  vec3 fc = fogColor * (1.0 + sunAmt * 1.5) * mix(vec3(1.0), vec3(1.2, 1.04, 0.82), sunAmt);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, ff);
 }
#endif`;
}

const PROJECT = (wind) => `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  vec3 iOrigin = instanceMatrix[3].xyz;
#else
  vec3 iOrigin = vec3(0.0);
#endif
mvPosition = modelMatrix * mvPosition;
{ ${wind} }
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;

export const WIND = {
  tree: `
    float ph = dot(iOrigin.xz, vec2(0.13, 0.21));
    float hgt = max(mvPosition.y - iOrigin.y, 0.0);
    float sway = (sin(uTime*0.45+ph)*0.6 + sin(uTime*1.07+ph*1.7)*0.3 + sin(uTime*0.21+ph*0.3)*0.4) * uWind;
    vec2 wd = vec2(0.94, 0.33);
    mvPosition.xz += wd * (0.00045*hgt*hgt*sway);
    float fl = aW * (0.035*sin(uTime*1.9 + dot(mvPosition.xyz, vec3(0.7,0.3,0.5)) + ph) + 0.015*sin(uTime*4.3 + mvPosition.y*1.3)) * uWind;
    mvPosition.xyz += vec3(fl, fl*0.5, fl*0.8);`,
  leaf: `
    float ph = dot(iOrigin.xz, vec2(0.13, 0.21));
    float hgt = max(mvPosition.y - iOrigin.y, 0.0);
    float sway = (sin(uTime*0.45+ph)*0.6 + sin(uTime*1.07+ph*1.7)*0.3 + sin(uTime*0.21+ph*0.3)*0.4) * uWind;
    vec2 wd = vec2(0.94, 0.33);
    mvPosition.xz += wd * (0.00045*hgt*hgt*sway);
    float fl = aW * (0.035*sin(uTime*1.9 + dot(mvPosition.xyz, vec3(0.7,0.3,0.5)) + ph) + 0.015*sin(uTime*4.3 + mvPosition.y*1.3)) * uWind;
    mvPosition.xyz += vec3(fl, fl*0.5, fl*0.8);
    float fq = sin(uTime*5.5 + aPh*6.2831) * 0.025 * uWind;
    mvPosition.xyz += vec3(fq*0.6, fq, -fq*0.4);`,
  grass: `
    float k = transformed.y * transformed.y;
    float g = sin(uTime*1.1 + mvPosition.x*0.21 + mvPosition.z*0.07)*0.5+0.5;
    g = g*g*0.8 + 0.2*sin(uTime*0.37 + mvPosition.z*0.05);
    vec2 wd = vec2(0.94, 0.33);
    float b = (0.55*g + 0.12*sin(uTime*3.1 + mvPosition.z*2.3 + mvPosition.x*1.7)) * uWind;
    mvPosition.xz += wd * k * b;
    mvPosition.y -= k * abs(b) * 0.25;`,
  fern: `
    float k = transformed.y * transformed.y + 0.3*dot(transformed.xz, transformed.xz);
    float g = sin(uTime*0.9 + mvPosition.x*0.17 + mvPosition.z*0.11)*0.5+0.5;
    vec2 wd = vec2(0.94, 0.33);
    mvPosition.xz += wd * k * (0.05*g + 0.02*sin(uTime*2.7 + mvPosition.x*3.0)) * uWind;
    mvPosition.y += k * 0.02 * sin(uTime*2.2 + mvPosition.z*2.0) * uWind;`,
  none: ``,
};

// far shadow + translucency (light passing through thin foliage)
function translucentLights(strength) {
  return THREE.ShaderChunk.lights_fragment_begin.replaceAll(RE,
    `directLight.color *= farSh(geometryNormal);
     ${RE}
     ${strength ? `{ float bt = pow(clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0), 4.0);
       float wrap = clamp(dot(-geometryNormal, directLight.direction)*0.6+0.4, 0.0, 1.0);
       reflectedLight.directDiffuse += material.diffuseColor * vec3(1.0, 1.08, 0.55) * directLight.color * (bt*2.2 + wrap*0.45) * ${strength.toFixed(3)}; }` : ''}`);
}

const NO_FLIP = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`;

// Generic patcher. opts: { wind, translucent, noFlip, attrs:[...], vert:{}, frag:{}, uniforms:{} }
export function patch(mat, key, o = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uWind = U.uWind;
    const lit = sh.fragmentShader.includes('#include <lights_fragment_begin>');
    if (lit) { sh.uniforms.tFar = U.tFar; sh.uniforms.uFarMat = U.uFarMat; sh.uniforms.tMid = U.tMid; sh.uniforms.uMidMat = U.uMidMat; }
    Object.assign(sh.uniforms, o.uniforms || {});
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + (o.attrs || []).map((a) => `attribute float ${a};`).join('\n') + '\n' + (o.vhead || '') + '\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', PROJECT(WIND[o.wind || 'none']));
    for (const [k, v] of Object.entries(o.vert || {})) sh.vertexShader = sh.vertexShader.replace(k, v);
    sh.fragmentShader = (o.fhead || '') + '\n' + sh.fragmentShader;
    if (lit) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + FAR_FN);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', translucentLights(o.translucent || 0));
    }
    if (o.noFlip) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NO_FLIP);
    for (const [k, v] of Object.entries(o.frag || {})) sh.fragmentShader = sh.fragmentShader.replace(k, v);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// depth material for shadows w/ same wind & alpha
export function depthMat(key, o, map, alphaTest) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map || null, alphaTest: alphaTest || 0 });
  return patch(m, key + '-depth', { wind: o.wind, attrs: o.attrs });
}

// -------- Ground (forest floor) --------
export function groundMaterial(T) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  return patch(m, 'ground', {
    attrs: ['aRiv'],
    uniforms: {
      tFloor: { value: T.floor.map }, tFloorN: { value: T.floor.normalMap }, tFloorO: { value: T.floor.ormMap },
      tMoss: { value: T.moss.map }, tMossN: { value: T.moss.normalMap }, tMossO: { value: T.moss.ormMap },
      tPeb: { value: T.peb.map }, tPebN: { value: T.peb.normalMap }, tPebO: { value: T.peb.ormMap },
      tMacro: { value: T.macro },
    },
    vhead: 'varying vec3 vWPos; varying vec3 vWN; varying float vRiv;',
    vert: {
      '#include <worldpos_vertex>': `#include <worldpos_vertex>
        vWPos = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix)*objectNormal); vRiv = aRiv;`,
    },
    fhead: `varying vec3 vWPos; varying vec3 vWN; varying float vRiv;
      uniform sampler2D tFloor, tFloorN, tFloorO, tMoss, tMossN, tMossO, tPeb, tPebN, tPebO, tMacro;
      vec3 gN; float gR; float gAO;
      vec2 pom(sampler2D t, vec2 uv, vec3 V, float sc){ for(int i=0;i<3;i++){ float h=texture(t,uv).a; uv += V.xz/max(V.y,0.25)*(h-0.55)*sc*0.33; } return uv; }
      vec3 tsN(vec3 n, vec3 N, mat2 R){ n.xy = n.xy*R; vec3 T=normalize(vec3(1,0,0)-N*N.x); vec3 B=cross(T,N); return normalize(T*n.x + B*n.y + N*n.z); }`,
    frag: {
      '#include <map_fragment>': `
        vec3 Ng = normalize(vWN);
        vec3 Vw = normalize(cameraPosition - vWPos);
        float camD = length(cameraPosition - vWPos);
        vec4 mac = texture(tMacro, vWPos.xz/160.0);
        vec4 mac2 = texture(tMacro, vWPos.xz/21.0 + 0.37);
        
        vec2 uvA = vWPos.xz/3.0;
        const mat2 RB = mat2(0.8,-0.6,0.6,0.8);
        vec2 uvB = RB*(vWPos.xz/3.0)*0.87 + vec2(0.31,0.71);
        
        vec4 fA = texture(tFloor, uvA), fB = texture(tFloor, uvB);
        float bw = smoothstep(0.35, 0.65, mac2.r);
        float ha = fA.a + (1.0-bw), hb = fB.a + bw; float hm = max(ha,hb)-0.15;
        float wa = max(ha-hm,0.0), wb = max(hb-hm,0.0); float tB = wb/(wa+wb+1e-4);
        vec3 alb = mix(fA.rgb, fB.rgb, tB);
        vec3 nA = texture(tFloorN, uvA).xyz*2.0-1.0, nB = texture(tFloorN, uvB).xyz*2.0-1.0;
        vec4 oA = texture(tFloorO, uvA), oB = texture(tFloorO, uvB);
        vec3 nW = normalize(mix(tsN(nA, Ng, mat2(1.0)), tsN(nB, Ng, RB), tB));
        float rough = mix(oA.g, oB.g, tB), ao = mix(oA.r, oB.r, tB), hh = mix(fA.a, fB.a, tB);
        // variation: darker humus, greener patches
        alb *= mix(vec3(0.82,0.85,0.9), vec3(1.12,1.04,0.92), mac.r);
        // moss
        vec2 uvM = vWPos.xz/1.1;
        vec4 mC = texture(tMoss, uvM);
        float mossM = smoothstep(0.6, 0.8, mac.g*0.8 + mac2.b*0.25 + (1.0-Ng.y)*0.8 + mac2.a*0.2 - smoothstep(0.0, 3.0, vRiv)*0.08);
        mossM = clamp((mossM*1.3 + mC.a*0.6 - hh*0.5) * 2.0 - 0.6, 0.0, 1.0);
        alb = mix(alb, mC.rgb, mossM);
        nW = normalize(mix(nW, tsN(texture(tMossN, uvM).xyz*2.0-1.0, Ng, mat2(1.0)), mossM));
        vec4 mO = texture(tMossO, uvM); rough = mix(rough, mO.g, mossM); ao = mix(ao, mO.r, mossM);
        // river bed pebbles & mud
        vec2 uvP = vWPos.xz/2.2;
        vec4 pC = texture(tPeb, uvP);
        float pebM = 1.0 - smoothstep(-1.0, 0.35, vRiv + (mac2.a-0.5)*2.4 + (mac.g-0.5)*1.4);
        pebM = clamp(pebM*1.4 + (pC.a-0.4)*pebM, 0.0, 1.0);
        alb = mix(alb, pC.rgb, pebM);
        nW = normalize(mix(nW, tsN(texture(tPebN, uvP).xyz*2.0-1.0, Ng, mat2(1.0)), pebM));
        vec4 pO = texture(tPebO, uvP); rough = mix(rough, pO.g, pebM); ao = mix(ao, pO.r, pebM);
        // wetness near & below the water line
        float wet = 1.0 - smoothstep(0.03, 0.55 + mac2.a*0.3, vWPos.y);
        alb *= mix(1.0, 0.68, wet);
        rough = mix(rough, 0.12, wet*0.9);
        nW = normalize(mix(nW, Ng, wet*0.5));
        float under = smoothstep(0.0, -0.6, vWPos.y);
        alb = mix(alb, alb*vec3(0.55,0.75,0.65), under);
        diffuseColor.rgb *= alb;
        gN = nW; gR = rough; gAO = ao;`,
      '#include <roughnessmap_fragment>': 'float roughnessFactor = gR;',
      '#include <normal_fragment_maps>': 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);',
      '#include <aomap_fragment>': `reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO*gAO; reflectedLight.directDiffuse *= mix(1.0, gAO, 0.55);`,
    },
  });
}

// -------- Rock (triplanar, moss on top, wet near water) --------
export function rockMaterial(T, key = 'rock', mossAmt = 1) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  return patch(m, key, {
    uniforms: {
      tR: { value: T.rock.map }, tRN: { value: T.rock.normalMap }, tRO: { value: T.rock.ormMap },
      tM: { value: T.moss.map }, tMN: { value: T.moss.normalMap }, tMac: { value: T.macro }, uMossAmt: { value: mossAmt },
    },
    vhead: 'varying vec3 vWPos; varying vec3 vWN;',
    vert: {
      '#include <worldpos_vertex>': `#include <worldpos_vertex>
        { mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix * instanceMatrix;
        #endif
          vWPos = (mm * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(mm)*objectNormal); }`,
    },
    fhead: `varying vec3 vWPos; varying vec3 vWN; uniform sampler2D tR,tRN,tRO,tM,tMN,tMac; uniform float uMossAmt;
      vec3 gN; float gR; float gAO;
      vec3 triN(sampler2D t, vec3 p, vec3 N, vec3 bw, float s){
        vec3 tx=texture(t,p.zy*s).xyz*2.0-1.0, ty=texture(t,p.xz*s).xyz*2.0-1.0, tz=texture(t,p.xy*s).xyz*2.0-1.0;
        tx=vec3(tx.xy+N.zy, abs(tx.z)*N.x); ty=vec3(ty.xy+N.xz, abs(ty.z)*N.y); tz=vec3(tz.xy+N.xy, abs(tz.z)*N.z);
        return normalize(tx.zyx*bw.x + ty.xzy*bw.y + tz.xyz*bw.z);
      }
      vec4 tri(sampler2D t, vec3 p, vec3 bw, float s){ return texture(t,p.zy*s)*bw.x + texture(t,p.xz*s)*bw.y + texture(t,p.xy*s)*bw.z; }`,
    frag: {
      '#include <map_fragment>': `
        vec3 Ng = normalize(vWN);
        vec3 bw = pow(abs(Ng), vec3(4.0)); bw /= dot(bw, vec3(1.0));
        float s = 0.45;
        vec4 c = tri(tR, vWPos, bw, s); vec4 o = tri(tRO, vWPos, bw, s);
        vec3 nW = triN(tRN, vWPos, Ng, bw, s);
        vec3 alb = c.rgb; float rough = o.g, ao = o.r;
        vec4 mac = texture(tMac, vWPos.xz/9.0 + vWPos.y*0.05);
        float mossM = smoothstep(0.35, 0.75, Ng.y*0.9 + (mac.r-0.5)*0.9 + c.a*0.3) * uMossAmt * smoothstep(0.05, 0.4, vWPos.y);
        vec4 mc = tri(tM, vWPos, bw, 0.7);
        mossM = clamp(mossM*1.5 + (mc.a-0.5)*0.8*mossM, 0.0, 1.0);
        alb = mix(alb, mc.rgb, mossM); rough = mix(rough, 0.9, mossM);
        nW = normalize(mix(nW, triN(tMN, vWPos, Ng, bw, 0.7), mossM));
        float wet = 1.0 - smoothstep(0.02, 0.35 + mac.g*0.25, vWPos.y);
        alb *= mix(1.0, 0.45, wet); rough = mix(rough, 0.08, wet); 
        float under = smoothstep(0.0, -0.5, vWPos.y); alb = mix(alb, alb*vec3(0.5,0.7,0.6), under);
        diffuseColor.rgb *= alb; gN = nW; gR = rough; gAO = ao;`,
      '#include <roughnessmap_fragment>': 'float roughnessFactor = gR;',
      '#include <normal_fragment_maps>': 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);',
      '#include <aomap_fragment>': `reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO; reflectedLight.directDiffuse *= mix(1.0,gAO,0.5);`,
    },
  });
}

// -------- Bark (UV mapped tubes) with moss creeping up from roots / on top of limbs --------
export function barkMaterial(T, key, mossAmt = 1, windKind = 'tree') {
  const m = new THREE.MeshStandardMaterial({
    map: T.bark.map, normalMap: T.bark.normalMap, roughnessMap: T.bark.ormMap, aoMap: T.bark.ormMap,
    normalScale: new THREE.Vector2(1.6, 1.6), roughness: 1, metalness: 0,
  });
  const o = {
    wind: windKind, attrs: ['aW'],
    uniforms: { tM: { value: T.moss.map }, tMN: { value: T.moss.normalMap }, uMossAmt: { value: mossAmt } },
    vhead: 'varying vec3 vWN2; varying float vLocY;',
    vert: {
      '#include <worldpos_vertex>': `#include <worldpos_vertex>
        { mat3 mm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          mm = mm * mat3(instanceMatrix);
        #endif
          vWN2 = normalize(mm*objectNormal); vLocY = transformed.y; }`,
    },
    fhead: 'varying vec3 vWN2; varying float vLocY; uniform sampler2D tM, tMN; uniform float uMossAmt; float mossM;',
    frag: {
      '#include <map_fragment>': `#include <map_fragment>
        {
          vec4 mc = texture(tM, vMapUv*vec2(2.0,1.2));
          float base = 1.0 - smoothstep(0.3, 2.6, vLocY);
          float side = clamp(vWN2.y*1.2, 0.0, 1.0) + clamp(dot(vWN2, normalize(vec3(-0.4,0.0,0.9))), 0.0, 1.0)*0.35;
          float n = texture(tM, vMapUv*vec2(0.21,0.13)).a;
          mossM = clamp((base*0.9 + side*0.55 + (n-0.5)*0.9) * uMossAmt, 0.0, 1.0);
          mossM = smoothstep(0.35, 0.75, mossM + (mc.a-0.5)*0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, mc.rgb, mossM);
        }`,
      '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.92, mossM);`,
      '#include <normal_fragment_maps>': `#include <normal_fragment_maps>
        { vec3 mn = texture(tMN, vMapUv*vec2(2.0,1.2)).xyz*2.0-1.0; mn.xy *= 1.5; normal = normalize(mix(normal, normalize(tbn*mn), mossM*0.7)); }`,
    },
  };
  patch(m, key, o);
  m.userData.depth = depthMat(key, o);
  return m;
}
