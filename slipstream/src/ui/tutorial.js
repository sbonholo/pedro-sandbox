// First drive: three small steps shown while the player really drives (gas, slide, hold the slide).
// Shown once, on the first start. Settings > How to drift plays it again.

import '../core/tutorial-kit.js';
import { hasSave } from '../core/save.js';
import { $ } from './ui.js';

const KEY = 'slipstream-apex-drift-tutorial';
const T = window.TutorialKit;
let wanted = false;

export const learning = () => T.active();

export function initTutorial(audio) {
  T.init({
    key: KEY, lang: 'en', sfx: (k) => audio.ui(k === 'done' ? 'bank' : 'bonus'),
    theme: { font: '"Saira Condensed","Arial Narrow",system-ui,sans-serif', bg: 'rgba(10,14,26,.92)', ink: '#eef4ff', accent: '#3df2ff', on: '#05060b', line: '1px solid rgba(61,242,255,.55)', radius: '4px', track: '.02em' },
  });
  wanted = T.isNew(hasSave());
  // still new after changing a setting and closing the page before the first drive
  if (wanted) try { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, 'p0'); } catch (e) { /* storage blocked */ }
}

/** Called when a run starts. replay: the player asked for it in Settings. */
export function startTutorial(game, replay = false) {
  if (!(wanted || replay) || T.active()) return;
  wanted = false;
  const touch = game.touchMode;
  const btn = (c) => (touch ? `#touch [data-ctl=${c}]` : null);
  let from = -1;
  const step = (o) => Object.defineProperty(Object.assign(o, { side: 'top', wait: 15, ready: () => game.state === 'race' }), 'gap', { get: () => $('hudChainBox').getBoundingClientRect().bottom + 8 || 130 });
  T.run([
    step({ text: touch ? 'Hold GAS to drive. Steer with the arrows.' : 'Hold W to drive. Steer with A and D.', at: btn('throttle'), gesture: 'hold', done: () => game.car.kmh > 45 }),
    step({ text: touch ? 'In a turn, steer and tap HAND to slide.' : 'In a turn, steer and tap Space to slide.', at: btn('hand'), done: () => game.slideT > 0.4 }),
    step({ text: touch ? 'Hold GAS to keep sliding. Longer slides score more.' : 'Hold W to keep sliding. Longer slides score more.', at: btn('throttle'), gesture: 'hold', done: () => { if (from < 0 || game.slideT < from) from = game.slideT; return game.slideT - from > 1.2; } }),
  ], { replay, onDone: () => document.body.classList.remove('learn') });
  $('tutorial-kit').style.letterSpacing = '.02em';
  document.body.classList.add('learn');
}
