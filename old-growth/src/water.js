// River: planar reflection + refraction, flow-animated normals, sun glints (shadowed), depth absorption
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Refractor } from 'three/addons/objects/Refractor.js';
import { height, riverX, riverW, SUN_DIR } from './world.js';
import { U } from './mat.js';

export function makeWater({ normalMap, sunColor, resScale = 0.5, shadowLight }) {
  // geometry strip in world space at y=0
  const P = [], D = [], I = [];
  const COLS = 18, z0 = -440, z1 = 300, step = 1.0;
  const rows = Math.round((z1 - z0) / step);
  for (let j = 0; j <= rows; j++) {
    const z = z0 + j * step, rx = riverX(z), w = riverW(z) + 2.2;
    for (let i = 0; i <= COLS; i++) {
      const x = rx - w + (2 * w * i) / COLS;
      P.push(x, 0, z); D.push(Math.max(0, -height(x, z)));
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < COLS; i++) {
    const a = j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
    I.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(D, 1));
  g.setIndex(I);
  g.computeBoundingSphere();

  const w = Math.round(window.innerWidth * resScale), h = Math.round(window.innerHeight * resScale);
  const plane = new THREE.PlaneGeometry(10, 10);
  const reflector = new Reflector(plane, { textureWidth: w, textureHeight: h, clipBias: 0.002, multisample: 0 });
  const refractor = new Refractor(plane, { textureWidth: w, textureHeight: h, clipBias: 0.002 });
  const rotM = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (const o of [reflector, refractor]) { o.matrixAutoUpdate = false; o.matrixWorld.copy(rotM); o.camera.layers.set(0); }

  const textureMatrix = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      tReflect: { value: null }, tRefract: { value: null }, tNormal: { value: null },
      textureMatrix: { value: null }, uTime: { value: 0 }, uSunCol: { value: new THREE.Color() },
      tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() },
    }]),
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      uniform mat4 textureMatrix; attribute float aDepth;
      varying vec4 vCoord; varying vec3 vW; varying float vDepth;
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vDepth = aDepth;
        vCoord = textureMatrix * wp;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <fog_pars_fragment>
      uniform sampler2D tReflect, tRefract, tNormal, tShadow; uniform float uTime; uniform vec3 uSunCol; uniform mat4 uShadowMat;
      varying vec4 vCoord; varying vec3 vW; varying float vDepth;
      vec3 nm(vec2 uv){ vec3 n = texture2D(tNormal, uv).xyz*2.0-1.0; return n; }
      void main(){
        // flow along river (toward +z), two phase cycle to avoid stretching
        float cyc = 6.0; float t0 = fract(uTime/cyc), t1 = fract(uTime/cyc+0.5);
        vec2 flow = vec2(0.02, 0.55);
        vec2 uv = vW.xz*0.22;
        vec3 n0 = nm(uv - flow*t0*cyc*0.22), n1 = nm(uv + vec2(0.37,0.11) - flow*t1*cyc*0.22);
        float wgt = abs(0.5 - t0)*2.0;
        vec3 n = mix(n0, n1, 1.0-wgt);
        vec3 nd = nm(vW.xz*0.9 + vec2(uTime*0.03, -uTime*0.21));
        vec3 nf = nm(vW.xz*3.1 + vec2(-uTime*0.05, -uTime*0.4));
        vec2 slope = n.xy*0.55 + nd.xy*0.3 + nf.xy*0.12;
        float shallow = smoothstep(0.0, 0.5, vDepth);
        slope *= mix(1.6, 1.0, shallow);
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vW);
        float NdV = max(dot(N,V),0.0);
        float F = 0.02 + 0.98*pow(1.0-NdV, 5.0);
        vec2 sc = vCoord.xy / vCoord.w;
        vec3 refl = texture2D(tReflect, sc + N.xz*0.035).rgb;
        vec3 refr = texture2D(tRefract, sc - N.xz*0.025*shallow).rgb;
        // absorption & in-scatter (clear, slightly tea-stained forest stream)
        float path = vDepth / max(NdV, 0.25);
        vec3 absorb = exp(-vec3(1.1, 0.55, 0.45) * path * 1.2);
        vec3 scat = vec3(0.018, 0.035, 0.028) * (1.0 - exp(-path*1.5));
        refr = refr*absorb + scat;
        // sun glint, shadowed by canopy
        vec3 L = normalize(vec3(${SUN_DIR.x.toFixed(4)}, ${SUN_DIR.y.toFixed(4)}, ${SUN_DIR.z.toFixed(4)}));
        vec4 s = uShadowMat * vec4(vW,1.0); vec3 sp = s.xyz/s.w; float lit = 1.0;
        if (sp.x>0.0 && sp.x<1.0 && sp.y>0.0 && sp.y<1.0 && sp.z<1.0) {
          float acc=0.0; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ acc += step(sp.z-0.0008, unpackRGBAToDepth(texture2D(tShadow, sp.xy+vec2(i,j)*0.00025))); }
          lit = acc/9.0;
        } else lit = 0.4;
        vec3 H = normalize(L+V);
        float spec = pow(max(dot(N,H),0.0), 900.0)*60.0 + pow(max(dot(N,H),0.0), 80.0)*1.2;
        vec3 col = mix(refr, refl, F) + uSunCol*spec*lit*F*4.0;
        // soft shoreline
        float a = smoothstep(0.0, 0.06, vDepth);
        gl_FragColor = vec4(col, a);
        #include <fog_fragment>
      }`,
    transparent: true, fog: true, depthWrite: true,
  });
  mat.uniforms.tReflect.value = reflector.getRenderTarget().texture;
  mat.uniforms.tRefract.value = refractor.getRenderTarget().texture;
  mat.uniforms.tNormal.value = normalMap;
  mat.uniforms.textureMatrix.value = textureMatrix;
  mat.uniforms.uSunCol.value = sunColor;
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 1;
  mesh.onBeforeRender = (renderer, scene, camera) => {
    textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    textureMatrix.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    mat.uniforms.uTime.value = U.uTime.value;
    if (shadowLight.shadow.map) { mat.uniforms.tShadow.value = shadowLight.shadow.map.texture; mat.uniforms.uShadowMat.value.copy(shadowLight.shadow.matrix); }
    mesh.visible = false;
    reflector.onBeforeRender(renderer, scene, camera);
    refractor.onBeforeRender(renderer, scene, camera);
    mesh.visible = true;
  };
  mesh.setRes = (W, H) => { reflector.getRenderTarget().setSize(W, H); refractor.getRenderTarget().setSize(W, H); };
  return mesh;
}
