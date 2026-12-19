// Arena: sand pit ringed by mossy megaliths and fire braziers, inside an old forest at golden hour
import * as THREE from 'three';
import { rng, simplex } from './noise.js';
import { height, normalAt, ARENA_R, SUN_DIR } from './world.js';
import { makeTree } from './trees.js';
import { grassTuft, fernPlant, flowerGeo, rockGeo } from './veg.js';
import { patch, depthMat, groundMaterial, rockMaterial, barkMaterial } from './mat.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
function compose(x, y, z, yaw, s, sy = s, normal = null, tilt = 1, sz = s) {
  _q.setFromAxisAngle(_up, yaw);
  if (normal) { _q2.setFromUnitVectors(_up, _v.copy(_up).lerp(normal, tilt).normalize()); _q.premultiply(_q2); }
  return _m.compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(s, sy, sz)).clone();
}
const yieldUI = () => new Promise((r) => setTimeout(r, 0));

export async function buildArena({ scene, T, atlases, density, progress }) {
  const A = { fires: [] };
  // terrain
  progress('Shaping the arena grounds'); await yieldUI();
  const N = density < 0.6 ? 300 : 460, S = 260;
  const warp = (u) => 0.12 * u + 0.88 * u * u * u;
  const pos = new Float32Array((N + 1) ** 2 * 3), riv = new Float32Array((N + 1) ** 2).fill(50);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = warp(i / N * 2 - 1) * S, z = warp(j / N * 2 - 1) * S, k = j * (N + 1) + i;
    pos[k * 3] = x; pos[k * 3 + 1] = height(x, z) - (Math.hypot(x, z) < ARENA_R + 1 ? 0.05 : 0); pos[k * 3 + 2] = z;
  }
  const idx = new Uint32Array(N * N * 6); let t = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('aRiv', new THREE.BufferAttribute(riv, 1));
  tg.setIndex(new THREE.BufferAttribute(idx, 1)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, groundMaterial(T)); terrain.receiveShadow = true; terrain.userData.cat = 'terrain'; scene.add(terrain);

  // sand floor
  const floorG = new THREE.PlaneGeometry((ARENA_R + 1.3) * 2, (ARENA_R + 1.3) * 2, 48, 48); floorG.rotateX(-Math.PI / 2);
  const sandM = new THREE.MeshStandardMaterial({ map: T.sand.map, roughnessMap: T.sand.ormMap, aoMap: T.sand.ormMap });
  for (const tx of [T.sand.map, T.sand.normalMap, T.sand.ormMap]) tx.repeat.set(9, 9);
  // the floor samples its textures away from the outermost texels (textureGrad keeps mipmaps seamless)
  const SZ = (T.sand.map.image?.width || 2048).toFixed(1);
  patch(sandM, 'sand', {
    uniforms: { tMac: { value: T.macro } },
    vhead: 'varying vec3 vWP;',
    vert: { '#include <worldpos_vertex>': '#include <worldpos_vertex>\n vWP = (modelMatrix*vec4(transformed,1.0)).xyz;' },
    fhead: `varying vec3 vWP; uniform sampler2D tMac; vec2 sUV, sGX, sGY;
      vec4 sTex(sampler2D t, vec2 o){ return textureGrad(t, (fract(sUV + o)*(${SZ}-4.0)+2.0)/${SZ}, sGX, sGY); }`,
    frag: {
      '#include <map_fragment>': `
      sUV = vMapUv; sGX = dFdx(vMapUv)*(${SZ}-4.0)/${SZ}; sGY = dFdy(vMapUv)*(${SZ}-4.0)/${SZ};
      vec4 sCol = sTex(map, vec2(0.0));
      diffuseColor *= sCol;
      { vec4 m = texture2D(tMac, vWP.xz/30.0); float r = length(vWP.xz);
        if (r > ${(ARENA_R + 1.2).toFixed(2)}) discard;
        diffuseColor.rgb *= mix(0.82, 1.1, m.r) * mix(1.0, 0.72, smoothstep(${(ARENA_R - 2).toFixed(1)}, ${(ARENA_R + 0.8).toFixed(1)}, r));
        diffuseColor.rgb *= 1.0 - 0.18*smoothstep(0.55,0.75,m.g); }`,
      '#include <roughnessmap_fragment>': 'vec4 sOrm = sTex(roughnessMap, vec2(0.0)); float roughnessFactor = sOrm.g;',
      '#include <aomap_fragment>': 'reflectedLight.indirectDiffuse *= sOrm.r; reflectedLight.indirectSpecular *= sOrm.r;',
      '#include <normal_fragment_maps>': `{
        vec2 e = vec2(2.0/${SZ}, 0.0);
        float h0 = sCol.a, hx = sTex(map, e.xy).a, hv = sTex(map, e.yx).a;
        vec3 nW = normalize(vec3(-(hx - h0)*18.0, 1.0, (hv - h0)*18.0));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      }`,
    },
  });
  const floor = new THREE.Mesh(floorG, sandM); floor.receiveShadow = true; floor.position.y = 0.002; scene.add(floor);
  A.floor = floor;

  // wall of mossy stones
  progress('Raising the stone ring'); await yieldUI();
  const rockM = rockMaterial(T, 'rock', 1.3);
  const blockGeos = [0, 1, 2, 3].map((i) => rockGeo(500 + i, density < 0.6 ? 10 : 16));
  const lists = blockGeos.map(() => []);
  const R0 = ARENA_R + 0.9, r = rng(91);
  const n = Math.round((2 * Math.PI * R0) / 1.55);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.range(-0.02, 0.02);
    const x = Math.cos(a) * R0, z = Math.sin(a) * R0;
    lists[i % 4].push(compose(x, 0.2, z, -a + Math.PI / 2 + r.range(-0.1, 0.1), 0.95, r.range(0.8, 1.05), null, 0, 0.7));
    if (r() < 0.8) lists[(i + 2) % 4].push(compose(Math.cos(a + 0.03) * (R0 + 0.2), 1.0, Math.sin(a + 0.03) * (R0 + 0.2), -a + Math.PI / 2 + r.range(-0.15, 0.15), 0.72, r.range(0.5, 0.75), null, 0, 0.55));
  }
  // monoliths with braziers
  const monoG = rockGeo(777, density < 0.6 ? 12 : 18);
  const monos = [];
  const NM = 8;
  for (let i = 0; i < NM; i++) {
    const a = (i / NM) * Math.PI * 2 + Math.PI / NM;
    const x = Math.cos(a) * (R0 + 1.6), z = Math.sin(a) * (R0 + 1.6);
    monos.push(compose(x, 1.2, z, -a, 0.9, 3.4, null, 0, 0.8));
    A.fires.push(new THREE.Vector3(Math.cos(a) * (R0 + 0.55), 2.35, Math.sin(a) * (R0 + 0.55)));
  }
  const inst = (g, m, L, cast = true) => { if (!L.length) return; const im = new THREE.InstancedMesh(g, m, L.length); L.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); return im; };
  blockGeos.forEach((g, i) => inst(g, rockM, lists[i]));
  inst(monoG, rockM, monos);
  // brazier bowls
  const ironM = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.55, metalness: 0.85 });
  const bowlG = new THREE.LatheGeometry([[0.0, -0.25], [0.18, -0.24], [0.34, -0.1], [0.42, 0.08], [0.38, 0.1], [0.3, -0.04], [0.0, -0.08]].map(([a, b]) => new THREE.Vector2(a, b)), 24);
  bowlG.computeVertexNormals();
  const poleG = new THREE.CylinderGeometry(0.05, 0.07, 2.3, 10); poleG.translate(0, -1.2, 0);
  for (const f of A.fires) {
    const b = new THREE.Mesh(bowlG, ironM); b.position.copy(f); b.castShadow = true; scene.add(b);
    const p = new THREE.Mesh(poleG, ironM); p.position.copy(f); p.position.y -= 0.2; p.castShadow = true; scene.add(p);
  }

  // forest around
  progress('Growing the forest'); await yieldUI();
  const barkM = barkMaterial(T, 'bark', 1, 'tree');
  const leafM = new THREE.MeshStandardMaterial({ map: atlases.leaf, alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55 });
  const leafO = { wind: 'leaf', attrs: ['aW', 'aPh'], translucent: 0.6, noFlip: true };
  patch(leafM, 'leaf', leafO);
  const leafD = depthMat('leaf', leafO, atlases.leaf, 0.38);
  const kinds = ['oak', 'beech', 'young', 'bush'];
  const G = {};
  for (const k of kinds) for (let v = 0; v < 2; v++) for (let l = 0; l < 3; l++) G[k + v + l] = makeTree(k, 2000 + kinds.indexOf(k) * 31 + v * 7, l);
  const lists2 = {};
  const RT = rng(17);
  const sunAz = Math.atan2(SUN_DIR.x, SUN_DIR.z);
  const place = (k, x, z, s) => {
    const d = Math.hypot(x, z), l = d < 45 ? 0 : d < 110 ? 1 : 2;
    let da = Math.abs(Math.atan2(x, z) - sunAz); if (da > Math.PI) da = 2 * Math.PI - da;
    if (d < 140 && da < 0.42 - d * 0.0012 && k !== 'bush') return;
    if (k !== 'bush' && d < 30 + 10 * Math.max(0, Math.cos(da * 1.2))) return;
    const key = k + Math.floor(RT() * 2) + l;
    (lists2[key] = lists2[key] || []).push(compose(x, height(x, z) - 0.15, z, RT() * 6.28, s));
  };
  for (let i = 0; i < 900 * Math.max(0.5, density); i++) {
    const a = RT() * Math.PI * 2, d = 25 + Math.pow(RT(), 0.8) * 190;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const roll = RT(); place(roll < 0.35 ? 'oak' : roll < 0.75 ? 'beech' : 'young', x, z, RT.range(0.85, 1.2));
  }
  for (let i = 0; i < 260 * Math.max(0.5, density); i++) {
    const a = RT() * Math.PI * 2, d = 19 + Math.pow(RT(), 1.2) * 70;
    place('bush', Math.cos(a) * d, Math.sin(a) * d, RT.range(0.7, 1.3));
  }
  const cB = new THREE.Color();
  for (const key in lists2) {
    const L = lists2[key], l = +key.at(-1), g = G[key];
    const b = new THREE.InstancedMesh(g.bark, barkM, L.length), f = new THREE.InstancedMesh(g.leaves, leafM, L.length);
    L.forEach((m, i) => { b.setMatrixAt(i, m); f.setMatrixAt(i, m); const tn = RT(); cB.setRGB(0.8 + tn * 0.2, 0.78 + tn * 0.2, 0.74 + tn * 0.2); b.setColorAt(i, cB); cB.setRGB(0.85 + tn * 0.25, 0.9 + RT() * 0.18, 0.72 + RT() * 0.3); f.setColorAt(i, cB); });
    b.customDepthMaterial = barkM.userData.depth; f.customDepthMaterial = leafD;
    b.castShadow = f.castShadow = l < 2; b.receiveShadow = f.receiveShadow = true;
    b.computeBoundingSphere(); f.computeBoundingSphere();
    b.userData.cat = 'bark'; f.userData.cat = 'leaf';
    scene.add(b, f);
  }

  // ground cover outside the ring
  progress('Planting ferns and grass'); await yieldUI();
  const grassM = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 });
  patch(grassM, 'grass', { wind: 'grass', translucent: 0.55, noFlip: true });
  const fernM = new THREE.MeshStandardMaterial({ map: atlases.fern, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55 });
  const fernO = { wind: 'fern', translucent: 0.6, noFlip: true };
  patch(fernM, 'fern', fernO);
  const flowerM = new THREE.MeshStandardMaterial({ map: atlases.flower, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6 });
  patch(flowerM, 'flower', { wind: 'grass', translucent: 0.45, noFlip: true });
  const tufts = [0, 1, 2].map((i) => grassTuft(60 + i, 7, i === 2 ? 0.5 : 0.15)), ferns = [0, 1].map((i) => fernPlant(90 + i)), flw = [flowerGeo(0, 1), flowerGeo(1, 2), flowerGeo(2, 3)];
  const gl = tufts.map(() => []), fl = ferns.map(() => []), wl = flw.map(() => []);
  const RG = rng(5);
  const D = density;
  for (let i = 0; i < 26000 * D; i++) {
    const a = RG() * 6.283, d = ARENA_R + 1.6 + Math.pow(RG(), 1.4) * 40, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const pn = simplex(x * 0.06, z * 0.06); if (RG() > 0.35 + pn * 0.5) continue;
    const s = RG.range(0.3, 0.6); gl[i % 3].push(compose(x, height(x, z) - 0.02, z, RG() * 6.28, s * 1.6, s * RG.range(0.8, 1.3), normalAt(x, z, 0.3), 0.4));
  }
  for (let i = 0; i < 1800 * D; i++) {
    const a = RG() * 6.283, d = ARENA_R + 2.5 + Math.pow(RG(), 1.1) * 55, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (simplex(x * 0.04, z * 0.04) < -0.15) continue;
    fl[i % 2].push(compose(x, height(x, z) - 0.03, z, RG() * 6.28, RG.range(0.7, 1.5), RG.range(0.8, 1.2), normalAt(x, z, 0.4), 0.5));
  }
  for (let i = 0; i < 3000 * D; i++) {
    const a = RG() * 6.283, d = ARENA_R + 2 + Math.pow(RG(), 1.3) * 30, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (simplex(x * 0.08 + 40, z * 0.08) < 0.25) continue;
    wl[i % 3].push(compose(x, height(x, z) - 0.01, z, RG() * 6.28, RG.range(0.8, 1.3), RG.range(0.8, 1.3), normalAt(x, z, 0.3), 0.3));
  }
  const layer1 = (im) => { if (im) { im.layers.set(1); im.userData.cat = 'cover'; } };
  tufts.forEach((g, i) => layer1(inst(g, grassM, gl[i], false)));
  ferns.forEach((g, i) => { const im = inst(g, fernM, fl[i], true); if (im) { im.customDepthMaterial = depthMat('fern', fernO, atlases.fern, 0.42); layer1(im); } });
  flw.forEach((g, i) => layer1(inst(g, flowerM, wl[i], false)));
  // scattered boulders
  const bl = blockGeos.map(() => []);
  for (let i = 0; i < 120; i++) {
    const a = RG() * 6.283, d = ARENA_R + 4 + RG() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, s = RG.range(0.4, 2.2);
    bl[i % 4].push(compose(x, height(x, z) - s * 0.35, z, RG() * 6.28, s, s * 0.8, normalAt(x, z), 0.6));
  }
  blockGeos.forEach((g, i) => inst(g, rockM, bl[i]));
  A.mats = { grassM, leafM };
  return A;
}
