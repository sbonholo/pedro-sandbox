// The first-play tutorial: harvest, plant, sell. Three steps, played for real. The bubbles come from tutorial-kit.js.
import * as THREE from 'three';
import './tutorial-kit.js';
import { MARKET } from './game.js';
import { height } from './world.js';
import { sfx } from './audio.js';

const K = window.TutorialKit, $ = s => document.querySelector(s), v = new THREE.Vector3(), KEY = 'pedro-sunfield-valley-tutorial';
K.init({ key: KEY, lang: 'en', sfx: k => k === 'done' ? sfx.level() : sfx.pop(), theme: { font: 'Figtree, system-ui, sans-serif', bg: '#f8f8f3', ink: '#1d2b22', accent: '#f5b91f', on: '#1d2b22', radius: '16px' } });
// True for a player who has no farm yet and never finished or skipped the tutorial. The farm saves itself on the
// title screen already, so 'p0' (step one waits) keeps the tutorial for someone who leaves before pressing Start.
export function wantsTutorial(isNew) { const yes = K.isNew(!isNew); try { if (yes && !localStorage.getItem(KEY)) localStorage.setItem(KEY, 'p0'); } catch { } return yes; }
export function runTutorial(G, replay) {
  const ui = G.ui, C = G.cam, tap = G.input.touch ? 'Tap' : 'Click', n = k => G.S.st[k] || 0, cut = n('harvest'), sown = n('plant'), sold = n('sold'), wait = replay ? 8 : 15, side = 'top', gap = $('#topbtns').getBoundingClientRect().bottom + 10; let went = 0;
  const at = (x, z, up) => { v.set(x, height(x, z) + up, z).project(G.camObj); return v.z > 1 ? null : { x: (v.x + 1) / 2 * innerWidth - 24, y: (1 - v.y) / 2 * innerHeight - 24, w: 48, h: 48, box: 1 }; };
  // the square nearest to the middle of the view that fits, so the hand never jumps far
  const square = ok => { let best = null, bd = 1e9; for (const k in G.S.tiles) { if (!ok(G.S.tiles[k])) continue; const [i, j] = k.split(',').map(Number), x = i * 2 + 1, z = j * 2 + 1, d = Math.hypot(x - C.tx, z - C.tz); if (d < bd) { bd = d; best = [x, z]; } } return best; };
  const ripe = () => square(T => T.c && T.g >= 1), empty = () => square(T => !T.c), look = (i, q) => { if (went < i && q) { went = i; if (G.slot !== 'hand') ui.slot('hand'); G.goTo(...q); C.td = Math.min(C.td, 24); } };
  const steps = [
    { side, gap, wait, text: tap + ' the ripe wheat to harvest it.', done: () => n('harvest') >= cut + 2, at: () => { const q = ripe(); return q && at(...q, .5); }, ready() { look(1, ripe()); return !ui.isOpen; } },
    { side, gap, wait, text: tap + ' the empty soil to plant new wheat.', done: () => n('plant') >= sown + 2, at: () => { const q = empty(); return q && at(...q, .1); }, ready() { look(2, empty()); return !ui.isOpen; } },
    { get side() { return ui.panel ? 'bottom' : side; }, get gap() { return ui.panel ? 24 : gap; }, wait, text: tap + ' the market stall and sell your wheat.', done: () => n('sold') > sold, at: () => ui.panel === 'market' ? $('#body [data-do=sellAll]') : at(MARKET.x, MARKET.z, 1.3), ready() { look(3, [MARKET.x, MARKET.z - 1]); return !ui.isOpen || ui.panel === 'market'; } }
  ];
  if (K.run(steps, { replay, onDone() { document.body.classList.remove('tut'); } })) document.body.classList.add('tut');
}
