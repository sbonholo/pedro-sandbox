// Graphics levels. Each number here is used somewhere real: nothing is switched on without a cost attached.
//   scale    part of the screen's pixel density that is drawn (dynamic resolution moves below this when needed)
//   maxPR    highest device pixel ratio used
//   shadow   moon shadow map size (0 = off)
//   tex      texture size for normal surfaces;  heroTex for armour, monsters, street, towers
//   bloom    glow pass on/off;  msaa  smooth-edge samples;  refl  wet-street mirror size (part of the screen)
//   fx       particle amount;  lights  point lights alive at once;  aniso  texture sharpness at low angles
export const ORDER = ['low', 'medium', 'high', 'ultra', 'cinematic'];
export const PRESETS = {
  low:       { label: 'Low',       scale: 0.6, maxPR: 1,   shadow: 0,    tex: 256,  heroTex: 512,  bloom: false, msaa: 0, refl: 0,    fx: 0.4, lights: 3, aniso: 1,  grain: 0 },
  medium:    { label: 'Medium',    scale: 0.8, maxPR: 1.5, shadow: 1024, tex: 512,  heroTex: 1024, bloom: true,  msaa: 0, refl: 0,    fx: 0.7, lights: 5, aniso: 4,  grain: 0 },
  high:      { label: 'High',      scale: 1.0, maxPR: 2,   shadow: 2048, tex: 1024, heroTex: 2048, bloom: true,  msaa: 2, refl: 0.5,  fx: 1.0, lights: 7, aniso: 8,  grain: 0 },
  ultra:     { label: 'Ultra',     scale: 1.0, maxPR: 2,   shadow: 4096, tex: 1024, heroTex: 2048, bloom: true,  msaa: 4, refl: 0.75, fx: 1.5, lights: 9, aniso: 16, grain: 0.02 },
  cinematic: { label: 'Cinematic', scale: 1.0, maxPR: 3,   shadow: 4096, tex: 2048, heroTex: 4096, bloom: true,  msaa: 4, refl: 1.0,  fx: 2.0, lights: 10, aniso: 16, grain: 0.035 },
};
export const TEX_LEVELS = { low: [256, 512], medium: [512, 1024], high: [1024, 2048], ultra: [2048, 4096] };

export const isTouch = () => (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;

// A first guess from the device. The game also steps down by itself if the picture runs slowly.
export function detect() {
  const small = Math.min(screen.width, screen.height) < 820;
  if (isTouch() && small) return 'medium';
  if (isTouch()) return 'medium';
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
  if (mem <= 4 || cores <= 4) return 'medium';
  return 'high';
}

// settings.gfx = { preset, auto, over: { scale, shadow, textures, fx, msaa, refl, bloom } }
export function resolve(g) {
  const q = Object.assign({}, PRESETS[g.preset] || PRESETS.medium), o = g.over || {};
  for (const k of ['scale', 'shadow', 'fx', 'msaa', 'refl', 'bloom']) if (o[k] !== undefined && o[k] !== null) q[k] = o[k];
  if (o.textures && TEX_LEVELS[o.textures]) { q.tex = TEX_LEVELS[o.textures][0]; q.heroTex = TEX_LEVELS[o.textures][1]; }
  if (isTouch()) { q.heroTex = Math.min(q.heroTex, 2048); q.maxPR = Math.min(q.maxPR, 2); }
  q.name = g.preset;
  return q;
}
export const texLevelOf = (q) => Object.keys(TEX_LEVELS).find((k) => TEX_LEVELS[k][0] === q.tex) || 'medium';
