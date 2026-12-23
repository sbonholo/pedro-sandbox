// The first minute of the first mission: three small steps while you really play (move, attack, dodge).
// No monsters come until it is over. Shown once; Pause > Controls plays it again.
import '../core/tutorial-kit.js';
import { hasSave } from '../core/save.js';

const KEY = 'pedro.monsterfall.tutorial', T = window.TutorialKit;
let wanted = false;

export const teaching = () => T.active();

export function initTutorial(game) {
  T.init({ key: KEY, lang: 'en', sfx: (k) => game.audio.play(k === 'done' ? 'objective' : 'ui'),
    theme: { font: '"Chakra Petch","Segoe UI",system-ui,sans-serif', bg: 'rgba(10,17,32,.94)', ink: '#e7eefb', accent: '#ffd27a', on: '#1a1204', line: '1px solid rgba(255,210,122,.75)', radius: '6px' } });
  wanted = T.isNew(hasSave());
  if (wanted) try { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, 'p0'); } catch (e) { /* storage blocked */ } // the menu saves before the first mission
}

export function startTutorial(g, replay) {
  if (!(wanted || replay) || T.active()) return;
  wanted = false;
  const pl = g.player, t0 = performance.now(), touch = () => g.input.touch, from = {};
  let cuts = 0, last = null;
  const ready = () => g.state === 'play' && !g.mission.cine && !pl.dead && (replay || performance.now() - t0 > 4500 && g.mission.t > 0.9); // after the title card
  const step = (o) => Object.defineProperty(Object.assign(o, { side: 'top', ready }), 'gap', { get: () => parseFloat(getComputedStyle(document.getElementById('toast')).top) || 120 });
  const moved = () => { if (!ready()) return false; if (!from.p) from.p = pl.pos.clone(); return pl.pos.distanceTo(from.p) > 4; };
  const swung = () => { if (pl.state !== 'atk') last = null; else if (pl.swing !== last) { last = pl.swing; cuts++; } return cuts >= 3; };
  const rolled = () => { const n = g.stats.dodges; if (from.d == null || n < from.d) from.d = n; return n > from.d; };
  T.run([
    step({ text: () => (touch() ? 'Drag on the left to move, on the right to look.' : 'Press W A S D to move. Move the mouse to look.'), gesture: 'drag', done: moved, at: () => (touch() && g.input.stick.id === null ? { x: innerWidth * 0.19, y: innerHeight * 0.72, w: 0, h: 0 } : null) }),
    step({ text: () => (touch() ? 'Tap the sword to attack. Keep tapping for a combo.' : 'Click to attack. Keep clicking for a combo.'), at: () => (touch() ? document.getElementById('tAtk') : null), done: swung }),
    step({ text: () => (touch() ? 'Tap DODGE to roll through a hit.' : 'Tap Shift to roll through a hit.'), at: () => (touch() ? document.getElementById('tDodge') : null), done: rolled }),
  ], { replay });
}
