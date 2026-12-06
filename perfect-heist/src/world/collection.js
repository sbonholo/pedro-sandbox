// The player's personal Collection Room. Shows everything recovered so far; walls, floor and
// lighting mood are customisable and saved.
import * as THREE from '../three.js';
import { Kit } from './kit.js';
import { makeArtifact } from './artifacts.js';
import { ITEMS } from '../core/data.js';
import * as T from '../core/textures.js';

export const DISPLAYS = [
  { id: 'astrolabe', kind: 'astrolabe', name: 'The Meridian Astrolabe', how: 'Complete The Meridian Museum', scale: 1.5, lift: 0.42 },
  { id: 'sun', kind: 'medal', opt: { sym: 'sun' }, name: 'Sun Medallion', how: 'Complete The Meridian Museum', scale: 1.6, lift: 0.22 },
  { id: 'moon', kind: 'medal', opt: { sym: 'moon' }, name: 'Moon Medallion', how: 'Complete The Meridian Museum', scale: 1.6, lift: 0.22 },
  { id: 'plate', kind: 'plate', opt: { syms: ['sun', 'crown', 'wave'] }, name: 'Constellation Plate', how: 'Complete The Meridian Museum', scale: 1.2, lift: 0.25 },
  { id: 'emerald', kind: 'gem', opt: { color: 0x1fbf6a }, name: 'The Lark Emerald', how: 'Optional: take it from the Luxury Collection', scale: 1.8, lift: 0.2 },
  { id: 'ring', kind: 'ring', name: 'Cartographer\'s Ring', how: 'Secret: find the Founder\'s hidden cabinet', scale: 2.2, lift: 0.16 },
  { id: 'sigils', kind: 'sigil', name: 'The Six Sigils', how: 'Find all six Cartographer\'s Sigils in one run', scale: 2.4, lift: 0.2 },
  { id: 'painting', kind: 'painting', name: '"The Passage North" (study)', how: 'Reward: earn an S rank', scale: 1.3, lift: 0.3 },
  { id: 'bust', kind: 'bust', name: 'Bust of the Unseen Thief', how: 'Reward: finish without being spotted (Ghost)', scale: 1.5, lift: 0.26 },
];

export function buildCollection(m, G) {
  const k = new Kit(m), P = G.profile(), th = P.room, owned = P.collection;
  const wallM = [m.plasterNight, m.damask, m.plasterDark][th.wall] || m.plasterNight, floorM = [m.planks, m.marbleW, m.marbleG][th.floor] || m.planks;
  const mood = [{ c: 0xffd9a0, i: 1 }, { c: 0xa8c4ff, i: 0.85 }, { c: 0xffb760, i: 1.25 }][th.mood] || { c: 0xffd9a0, i: 1 };
  k.beginRoom('collection', 'Your Collection Room', -8, 8, -6, 6, 4.6, { surface: th.floor === 0 ? 'wood' : 'marble', reverb: 0.35, tone: 380, lightLevel: 0.8, env: 0.6 });
  k.floor(floorM, th.floor === 0 ? 3 : 4); k.ceiling(m.coffer, 3); const W = { dado: m.woodDark, dadoH: 1.1, trim: m.woodDark, rail: m.gold, cornice: m.plaster, corniceTrim: m.gold };
  for (const s of ['n', 's', 'w', 'e']) k.wall(s, wallM, [], W);
  k.chandelier(0, 3.6, 0, 1.1, 2); k.light({ type: 'point', x: 0, y: 3.2, z: 0, color: mood.c, intensity: 55 * mood.i, dist: 18, pri: 3 });
  k.rug(0, 0, 3, 6); k.bench(0, 0, 2.2); k.plant(-7.2, 5.2, 1.1); k.plant(7.2, 5.2, 1.1); k.plant(-7.2, -5.2, 1.1); k.plant(7.2, -5.2, 1.1);
  k.window('s', -4.5, 2.6, 1.5, 2.2, 5); k.window('s', 4.5, 2.6, 1.5, 2.2, 5); k.curtain('s', -6.2, 1.2, 4, m.velvet); k.curtain('s', 6.2, 1.2, 4, m.velvet);
  const spots = [[-5.6, -4.6], [-2.8, -4.6], [0, -4.6], [2.8, -4.6], [5.6, -4.6], [-6.6, -1], [6.6, -1], [-6.6, 2.2], [6.6, 2.2]];
  DISPLAYS.forEach((d, i) => {
    const [x, z] = spots[i], has = !!owned[d.id]; const dc = k.displayCase(x, z, 0.85, 0.85, { glassH: 0.75, cloth: th.wall === 1 ? m.velvetBlue : m.velvet }); const y = dc.userData.surfaceY;
    const side = z < -4 ? 0 : x < 0 ? Math.PI / 2 : -Math.PI / 2; k.plaque(has ? [d.name.toUpperCase()] : ['NOT YET RECOVERED'], x + Math.sin(side) * 0.44, 0.6, z + Math.cos(side) * 0.44, side, 0.7, 0.16);
    k.spotFixture(x, 4.6, z); if (i < 5) k.light({ type: 'spot', x, y: 4.2, z: z + 0.6, tx: x, ty: 1, tz: z, color: mood.c, intensity: 70 * mood.i, dist: 9, angle: 0.5, penumbra: 0.8, shadow: i === 2, pri: 2 }); else k.light({ type: 'point', x: x * 0.9, y: 2.6, z, color: mood.c, intensity: 9 * mood.i, dist: 6, pri: 1 });
    if (has) { const a = makeArtifact(d.kind, m, d.opt); a.position.set(x, y + d.lift, z); a.scale.setScalar(d.scale); k.g.add(a); if (a.userData.tex) k.disposables.push(a.userData.tex); k.updaters.push((dt, t) => { a.rotation.y = t * 0.35 + i; a.userData.spin?.(dt); });
      if (d.id === 'sigils') for (let j = 1; j < 6; j++) { const e = makeArtifact('sigil', m); const an = j / 5 * Math.PI * 2; e.position.set(x + Math.cos(an) * 0.24, y + 0.03, z + Math.sin(an) * 0.24); e.rotation.x = -Math.PI / 2; e.scale.setScalar(1.6); k.g.add(e); }
      k.interact(dc, { label: `Inspect: ${d.name}`, use: () => G.inspect(d.kind, d.opt, d.name, ITEMS[d.id]?.desc || d.how) }); } else k.interact(dc, { label: 'Empty case', use: () => G.notify(d.how) });
  });
  { const g = k.group(0, 0, 5.72, Math.PI); k.into(g, () => { k.box(0.9, 1.3, 0.08, m.woodDark, 0, 1.25, 0, { tile: 0.6 }); const pl = k.plaque(['CURATE THIS ROOM', 'Walls · Floor · Light'], 0, 1.3, 0.05, 0, 0.7, 0.4, g); }); k.interact(g, { label: 'Change the room\'s look', use: () => G.customise() }); }
  k.painting('n', -4.2, 3.2, 1.6, 1.1, T.paintLandscape(320, 220, 501)); k.painting('n', 4.2, 3.2, 1.6, 1.1, T.paintSeascape(320, 220, 502));
  k.mergeStatic();
  return { kit: k, rooms: k.rooms, nav: { nodes: {}, edges: [] }, guards: [], start: { x: 0, z: 3.4, yaw: 0 }, flags: {}, museum: false };
}
