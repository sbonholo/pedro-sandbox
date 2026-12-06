// Single doorway to the vendored Three.js build (r170) and the add-ons this game uses.
export * from '../vendor/three.module.min.js';
export { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
export { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
export { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
export { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
export { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
export { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
export { ConvexGeometry } from '../vendor/addons/geometries/ConvexGeometry.js';
export { mergeGeometries, mergeVertices, toCreasedNormals } from '../vendor/addons/utils/BufferGeometryUtils.js';
