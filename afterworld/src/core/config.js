// Shared constants. Tune the game here.
export const VERSION = '0.1.0';
export const WORLD = 640;            // world width in units (about metres)
export const HALF = WORLD / 2;
export const SEG = 160;              // terrain grid cells per side
export const CELL = WORLD / SEG;     // 4 units, also the building grid
export const WATER = 0;              // sea level
export const DEEP = -1.0;            // terrain lower than this is too deep to walk
export const SEED = 20261204;
export const DAY_LENGTH = 720;       // seconds for one full day and night
export const SAVE_KEY = 'afterworld.save.v1';
export const REGION = 'Ancient Wilderness';

export const ITEMS = {
  wood:    { name: 'Wood',    icon: 'i-wood',    desc: 'Chopped from trees. Your main building material.' },
  stone:   { name: 'Stone',   icon: 'i-stone',   desc: 'Broken from rocks. Makes strong walls and campfire rings.' },
  crystal: { name: 'Crystal', icon: 'i-crystal', desc: 'Rare glowing shards. Used for crystal lanterns.' },
  berries: { name: 'Berries', icon: 'i-berries', desc: 'Eat them to refill your energy and sprint for free for a while.' },
};
export const ITEM_ORDER = ['wood', 'stone', 'crystal', 'berries'];

export const QUALITY = {
  low:    { label: 'Fast',      pixelRatio: 1,    shadow: 0,    grass: 0,     fog: 0.0042 },
  medium: { label: 'Balanced',  pixelRatio: 1.5,  shadow: 1024, grass: 5000,  fog: 0.0034 },
  high:   { label: 'Beautiful', pixelRatio: 2,    shadow: 2048, grass: 11000, fog: 0.0030 },
};
export const QUALITY_ORDER = ['low', 'medium', 'high'];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
