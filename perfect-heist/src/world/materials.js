// The material library. Textures are generated once per texture-quality size and reused.
import * as THREE from '../three.js';
import * as T from '../core/textures.js';

let cache = null, cacheSize = 0;

// Generates every shared texture, yielding between each so the loading bar can move.
export async function buildMaterials(size, onProgress) {
  if (cache && cacheSize === size) return cache;
  const S = size, H = Math.max(128, size / 2);
  const steps = [
    ['checker', () => T.marbleChecker(S)], ['marbleW', () => T.marbleSlab(S, 'white', 7)], ['marbleB', () => T.marbleSlab(H, 'black', 19)], ['marbleG', () => T.marbleSlab(S, 'green', 23)],
    ['planks', () => T.woodPlanks(S)], ['wood', () => T.woodGrain(H)], ['woodDark', () => T.woodGrain(H, [0.14, 0.075, 0.04], 15)], ['plaster', () => T.plaster(H)],
    ['stone', () => T.stoneBlocks(S)], ['stoneTile', () => T.stoneTiles(S)], ['damask', () => T.damask(S)], ['fabricG', () => T.fabric(H)], ['velvet', () => T.fabric(H, [0.3, 0.03, 0.06], 33)],
    ['carpet', () => T.carpetRunner(H)], ['leather', () => T.leather(H)], ['brass', () => T.brushedMetal(H)], ['iron', () => T.brushedMetal(H, [0.32, 0.33, 0.36], 0.45, 37)],
    ['coffer', () => T.coffer(H)], ['weave', () => T.canvasWeave(H)], ['sky', () => T.nightSky(512, 256)], ['shaft', () => T.softGradient()], ['glow', () => T.glow()], ['screen', () => T.screenStatic()],
  ];
  const tx = {};
  for (let i = 0; i < steps.length; i++) { tx[steps[i][0]] = steps[i][1](); onProgress?.((i + 1) / steps.length); await new Promise((r) => setTimeout(r, 0)); }
  const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, ...o });
  const metal = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalnessMap: t.roughnessMap, roughness: 1, metalness: 1, ...o });
  const m = {
    tx,
    checker: std(tx.checker, { envMapIntensity: 1.2 }), marbleW: std(tx.marbleW), marbleB: std(tx.marbleB), marbleG: std(tx.marbleG),
    statue: new THREE.MeshStandardMaterial({ map: tx.marbleW.map, normalMap: tx.marbleW.normalMap, roughness: 0.42, color: 0xf2efe8 }),
    planks: std(tx.planks), wood: std(tx.wood), woodDark: std(tx.woodDark),
    plaster: std(tx.plaster), plasterBlue: std(tx.plaster, { color: 0xaebbc6 }), plasterDark: std(tx.plaster, { color: 0x5a5148 }), plasterNight: std(tx.plaster, { color: 0x26324e }),
    stone: std(tx.stone), stoneDark: std(tx.stone, { color: 0x6e6a66 }), stoneTile: std(tx.stoneTile), stoneTileDark: std(tx.stoneTile, { color: 0x77726c }),
    damask: std(tx.damask), fabricG: std(tx.fabricG), velvet: std(tx.velvet), velvetBlue: std(tx.velvet, { color: 0x3355ff }),
    carpet: new THREE.MeshStandardMaterial({ map: tx.carpet.map, normalMap: tx.carpet.normalMap, roughness: 0.95 }),
    leather: std(tx.leather), brass: metal(tx.brass), gold: metal(tx.brass, { color: 0xffd98a }), iron: metal(tx.iron), bronze: metal(tx.brass, { color: 0x8a6a4a }),
    coffer: std(tx.coffer),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, envMapIntensity: 2.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xdfe8ee, metalness: 1, roughness: 0.03, envMapIntensity: 1.6 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.6 }),
    uniform: new THREE.MeshStandardMaterial({ color: 0x1b2438, roughness: 0.85, normalMap: tx.fabricG.normalMap }),
    tweed: new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9, normalMap: tx.fabricG.normalMap }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc99676, roughness: 0.6 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.55, side: THREE.DoubleSide }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0x9a5234, roughness: 0.8, normalMap: tx.plaster.normalMap }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe6d9b8, roughness: 0.9 }),
    sky: new THREE.MeshBasicMaterial({ map: tx.sky, toneMapped: false }),
    shaft: new THREE.MeshBasicMaterial({ map: tx.shaft, color: 0x9fb8ff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    emWarm: new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc878, emissiveIntensity: 3.2, roughness: 0.4 }),
    emCool: new THREE.MeshStandardMaterial({ color: 0xdde8ff, emissive: 0xa8c4ff, emissiveIntensity: 2.4, roughness: 0.4 }),
    emSky: new THREE.MeshStandardMaterial({ color: 0x9fb4e0, emissive: 0x7f9ee0, emissiveIntensity: 0.9, roughness: 0.6 }),
    screen: new THREE.MeshStandardMaterial({ map: tx.screen, emissiveMap: tx.screen, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.3 }),
    gem: (c) => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 3, flatShading: true }),
  };
  cache = m; cacheSize = size; return m;
}
