// Loads the baked animal and farmer meshes and gives them fur, wool, feather and cloth shading.
import * as THREE from 'three';
import { manifest, data } from './creatures-data.js';
import { furTexture } from './textures.js';

const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer;
const geoCache = new Map(), matCache = new Map();
export const variantsOf = kind => manifest[kind].variants;
export const uTimeC = { value: 0 };

function geometry(kind, lod, v) {
  const key = kind + lod + '_' + v;
  if (geoCache.has(key)) return geoCache.get(key);
  const L = manifest[kind].lods[lod], g = new THREE.BufferGeometry();
  let base = geoCache.get(kind + lod);
  if (!base) {
    base = {
      position: new THREE.BufferAttribute(new Int16Array(raw, ...L.p), 4, true),
      normal: new THREE.BufferAttribute(new Int8Array(raw, ...L.nr), 4, true),
      skinIndex: new THREE.BufferAttribute(new Uint8Array(raw, ...L.j), 4),
      skinWeight: new THREE.BufferAttribute(new Uint8Array(raw, ...L.w), 4, true),
      index: new THREE.BufferAttribute(new Uint16Array(raw, ...L.i), 1)
    };
    geoCache.set(kind + lod, base);
  }
  for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, base[k]);
  g.setIndex(base.index);
  g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(raw, ...L.c[v]), 4, true));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1.6);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
  geoCache.set(key, g);
  return g;
}
const COAT = { // stripe direction and strength of the coat texture
  cow: [5, 1, .5], horse: [4, 1, .4], pig: [6, 1, .35], goat: [9, 1, 1], sheep: [10, 0, .9], sheepShorn: [10, 0, .4],
  chicken: [8, 2, .5], duck: [8, 2, .4], turkey: [5, 2, .55], rabbit: [18, 1, .9], farmer: [7, 3, .6]
};
function material(kind) {
  if (matCache.has(kind)) return matCache.get(kind);
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0 });
  const [scale, mode, amt] = COAT[kind];
  m.onBeforeCompile = s => {
    s.uniforms.furMap = { value: furTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec4 vTint; varying vec3 vRest; varying vec3 vRestN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint; vRest = position * float(' + manifest[kind].lods[0].s.toFixed(4) + '); vRestN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vTint; varying vec3 vRest; varying vec3 vRestN; uniform sampler2D furMap;
      vec3 coat(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(furMap, p.zy).xyz * w.x + texture2D(furMap, p.zx).xyz * w.y + texture2D(furMap, p.xy).xyz * w.z; }`)
      .replace('#include <color_fragment>', `
      vec3 tc = vTint.rgb; tc *= tc * (tc * .305306 + .682171) + .012523;
      float gloss = 1. - smoothstep(.0, .12, vTint.a), ao = smoothstep(-.1, .55, vRest.y / ${kind === 'farmer' ? '1.' : 'max(.35,' + (manifest[kind].lods[0].s * .6).toFixed(3) + ')'});
      vec3 ft = coat(vRest * ${scale.toFixed(1)}, vRestN);
      float fv = ${mode === 2 ? 'ft.y' : mode === 3 ? 'ft.z' : 'ft.x'} - .5;
      ${kind === 'farmer' ? `float cloth = step(.2, vTint.a) * step(vTint.a, .6), plaid = step(.2, vTint.a) * step(vTint.a, .28);
      vec2 pq = vec2(abs(vRest.x) > .19 ? length(vRest.xy - vec2(sign(vRest.x) * .185, 1.4)) : vRest.y, abs(vRest.x) > .19 ? vRest.z : vRest.x) * 15.;
      vec2 st = smoothstep(.30, .34, abs(fract(pq) - .5)), thin = smoothstep(.46, .475, abs(fract(pq + .5) - .5));
      tc = mix(tc, tc * (1. - .38 * st.x) * (1. - .38 * st.y) + vec3(.35, .3, .2) * max(thin.x, thin.y) * .5, plaid);
      fv *= mix(.5, 1.2, cloth);` : ''}
      tc *= 1. + fv * ${amt.toFixed(2)} * (1. - gloss);
      diffuseColor.rgb = tc * mix(.72, 1., ao);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .08, gloss);')
      .replace('#include <normal_fragment_maps>', `
      { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(fv), hy = dFdy(fv); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
        vec3 g = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - g * ${(kind === 'sheep' ? .012 : .005 * amt).toFixed(4)} * (1. - gloss)); }`)
      .replace('#include <opaque_fragment>', `{ float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rim * (1. - gloss) * ${mode === 3 ? '.12' : '.35'} * reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.05)); }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'coat-' + kind;
  matCache.set(kind, m);
  return m;
}
// One creature: a group with a skinned mesh whose detail can be switched, and named bones.
export function makeCreature(kind, v = 0, lod = 0) {
  const def = manifest[kind], bones = def.bones.map(b => { const o = new THREE.Bone(); o.name = b[0]; return o; }), at = Object.fromEntries(def.bones.map((b, i) => [b[0], i]));
  def.bones.forEach((b, i) => { const p = b[1] === null ? null : def.bones[at[b[1]]]; bones[i].position.set(b[2][0] - (p ? p[2][0] : 0), b[2][1] - (p ? p[2][1] : 0), b[2][2] - (p ? p[2][2] : 0)); if (p) bones[at[b[1]]].add(bones[i]); });
  const s = def.lods[0].s, mesh = new THREE.SkinnedMesh(geometry(kind, lod, v), material(kind)), root = new THREE.Group();
  mesh.add(bones[0]); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.updateMatrixWorld(true);
  // positions are stored in -1..1, so the bind matrix scales them back to metres
  const inv = bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert());
  mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4().makeScale(s, s, s));
  root.add(mesh);
  const b = {}; bones.forEach(o => { b[o.name] = o; o.userData.p = o.position.clone(); });
  return { root, mesh, b, kind, v, lod, setLod(l) { if (l !== this.lod) { this.lod = l; mesh.geometry = geometry(kind, l, v); } } };
}
