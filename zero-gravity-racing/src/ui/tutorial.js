// The first race teaches itself in three steps: steer, boost, drive over the orange arrows (tutorial-kit.js draws them).
// Players who have a lap or a race on this device never see it. Help > Show me plays it again.
// ctx: { G, save, input, hud, startRace, click, sim(), td(), camera() }
import { Vector3 } from '../three.js';

const KEY = 'zgr.tutorial';

export function initTutorial(ctx) {
  const K = window.TutorialKit, { G, save, input, hud } = ctx, $ = (id) => document.getElementById(id);
  const has = (o) => !!o && Object.keys(o).length > 0;
  $('hTut').hidden = !K;
  if (!K) return { start() {} }; // the game plays the same without it
  let replay = false;
  K.init({
    key: KEY, lang: 'en',
    sfx: (k) => { if (k === 'step') ctx.click(); },
    theme: { font: '"Oxanium","Eurostile","Segoe UI",system-ui,sans-serif', bg: 'rgba(8,14,29,.94)', ink: '#e9f3ff', accent: '#3ec3ff', on: '#03101f', line: '1px solid rgba(118,190,255,.55)', radius: '6px' },
  });

  const me = () => ctx.sim().player;
  const racing = () => G.state === 'race' && !hud.sheet && ctx.sim().raceTime > 0.8;
  // True once cond() has held for `sec` seconds of racing, or when the race is over: the tutorial ends with it.
  const held = (sec, cond) => { let t = 0, last = 0; return () => {
    if (G.state === 'finished') return true;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (racing() && cond()) t += dt;
    return t >= sec;
  }; };
  // The bubble sits just under the lap and time panel, clear of the road, the map and the buttons.
  const step = (o) => ({ side: 'top', ready: racing, get gap() { return Math.round($('hud').querySelector(innerWidth < 700 ? '.hud-tr' : '.hud-tc').getBoundingClientRect().bottom) + 8; }, ...o });

  // The next boost pad on the screen, for the ring around it.
  const a = new Vector3(), b = new Vector3(), R = new Vector3();
  function nextPad() {
    const td = ctx.td(), p = me(), cam = ctx.camera(); let pad = null, near = 170;
    for (const q of td.feat.pads) { const d = td.delta(q.s0, p.s); if (d > 14 && d < near) { near = d; pad = q; } }
    if (!pad) return null;
    td.frame(pad.s0 + 9, a, null, R); b.copy(a).addScaledVector(R, pad.d1); a.addScaledVector(R, pad.d0);
    a.project(cam); b.project(cam);
    if (a.z > 1 || b.z > 1) return null;
    const x0 = (Math.min(a.x, b.x) + 1) / 2 * innerWidth, w = Math.max(26, Math.abs(b.x - a.x) / 2 * innerWidth), h = Math.max(18, w * 0.5), y = (1 - (a.y + b.y) / 2) / 2 * innerHeight;
    return x0 < 0 || x0 + w > innerWidth || y < 0 || y > innerHeight ? null : { x: x0, y: y - h / 2, w, h, box: 1 };
  }

  const steps = () => {
    const touch = hud.touch, gas = input.autoGas;
    return [
      step({ text: touch ? 'Hold an arrow to steer.' : gas ? 'Steer with A and D.' : 'Hold W to go. Steer with A and D.', at: touch ? '#tR' : null, gesture: 'hold', done: held(0.5, () => Math.abs(me().ctl.steer) > 0 && me().v > 12) }),
      step({ text: touch ? 'Hold BOOST to go faster.' : 'Hold Space to boost.', at: touch ? '#tBoost' : null, gesture: 'hold', done: held(0.6, () => me().ctl.boost) }),
      step({ text: 'Drive over the orange arrows for free speed!', at: nextPad, gesture: null, wait: 16, done: held(0.01, () => me().padT > 1.2) }),
    ];
  };
  $('hTut').addEventListener('click', () => { ctx.click(); hud.close(); replay = true; ctx.startRace('race'); });

  return {
    // Called at the start of every race. Friends races never show it.
    start(mode) {
      const again = replay; replay = false;
      const known = save.stats.races > 0 || has(save.records.lap) || has(save.records.boards);
      if (mode === 'online' || K.active() || !(again || K.isNew(known))) return;
      document.body.classList.add('tut'); // moves the race messages out from under the bubble
      K.run(steps(), { replay: again, onDone: () => document.body.classList.remove('tut') });
    },
  };
}
