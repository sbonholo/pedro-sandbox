// The first-play tutorial: walk, harvest, sell. Three steps, played for real. The bubbles come from tutorial-kit.js.
import * as THREE from 'three';
import './tutorial-kit.js';
import { MARKET } from './game.js';
import { height } from './world.js';
import { angDiff } from './util.js';
import { sfx } from './audio.js';

const K = window.TutorialKit, $ = s => document.querySelector(s), v = new THREE.Vector3(), KEY = 'pedro-harvest-valley-3d-tutorial';
K.init({ key: KEY, lang: 'en', sfx: k => k === 'done' ? sfx.star() : sfx.pop(), theme: { font: 'Figtree, system-ui, sans-serif', bg: '#f6f8f9', ink: '#1c2b3a', accent: '#ffb52e', on: '#1c2b3a', radius: '16px' } });
// True for a player who has no farm yet and never finished or skipped the tutorial. The farm saves itself on the
// title screen already, so 'p0' (step one waits) keeps the tutorial for someone who leaves before pressing Start.
export function wantsTutorial(isNew) { const yes = K.isNew(!isNew); try { if (yes && !localStorage.getItem(KEY)) localStorage.setItem(KEY, 'p0'); } catch { } return yes; }
export function runTutorial(G, cam, replay) {
  const p = G.player, ui = G.ui, touch = G.input.touch, n = k => G.S.st[k] || 0, x0 = p.x, z0 = p.z, cut = n('harvest'), sold = n('sold'), wait = replay ? 8 : 15, side = 'top', gap = $('#topbtns').getBoundingClientRect().bottom + 10; let turned = false, up = 24;
  const at = (x, z, up) => { v.set(x, height(x, z) + up, z).project(cam); return v.z > 1 ? null : { x: (v.x + 1) / 2 * innerWidth - 26, y: (1 - v.y) / 2 * innerHeight - 26, w: 52, h: 52, box: 1 }; };
  const ripe = () => { let best = null, bd = 1e9; for (const k in G.S.tiles) { const T = G.S.tiles[k]; if (!T.c || T.g < 1) continue; const [i, j] = k.split(',').map(Number), x = i * 2 + 1, z = j * 2 + 1, d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = [x, z]; } } return best && at(...best, .5); };
  const steps = [
    { side, gap, wait, gesture: 'drag', text: touch ? 'Drag your left thumb to walk.' : 'Walk with the W A S D keys.', ready: () => !ui.isOpen, done: () => Math.hypot(p.x - x0, p.z - z0) > 2.5, at: () => touch ? { x: innerWidth * .2, y: Math.min(innerHeight * .74, $('#bar').getBoundingClientRect().top - 84), w: 0, h: 0 } : null },
    { side, gap, wait: wait + 5, gesture: 'hold', text: touch ? 'Go to the ripe wheat. Hold the yellow button to harvest.' : 'Go to the ripe wheat. Hold E to harvest.', ready: () => !ui.isOpen, done: () => n('harvest') >= cut + 3, at: () => G.target?.t === 'reap' ? $('#act') : ripe() },
    { get side() { return ui.panel ? 'bottom' : side; }, get gap() { return ui.panel ? up : gap; }, wait: wait + 20, text: 'Follow the light to your farm stand. Sell the wheat.', done: () => n('sold') > sold, at: () => ui.panel === 'market' ? $('#body [data-do=sellAll]') : G.target?.t === 'market' ? $('#act') : at(MARKET.x, MARKET.z, 1.2),
      ready() { if (!turned) { turned = true; up = innerHeight - $('#act').getBoundingClientRect().top + 14; /* the panel opens under the finger: keep the Skip button away from it */ G.guide = MARKET; const C = G.cam; C.ty += angDiff(C.ty, Math.atan2(p.x - MARKET.x, p.z - MARKET.z)); C.tp = .32; } return !ui.isOpen || ui.panel === 'market'; } }
  ];
  if (K.run(steps, { replay, onDone() { G.guide = null; document.body.classList.remove('tut'); } })) document.body.classList.add('tut');
}
