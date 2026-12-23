// The first match teaches the basics in three steps while you really play: run, jump, get off a red floor.
// Until the last step is done the arena waits, nothing can hit you and a fall puts you back on a floor.
// Shown once. How to play in the menu plays it again.
import '../core/tutorial-kit.js';
import { hasSave } from '../core/save.js';
import { Deck } from '../sim/pieces.js';

const KEY = 'pedro.breakpoint.tutorial', T = window.TutorialKit, P3 = [0, 0, 0];
let wanted = false, ctx = null, floor = null, since = -1, guarded = false;

export function initTutorial(audio) {
  T.init({ key: KEY, lang: 'en', sfx: (k) => audio.play(k === 'done' ? 'checkpoint' : 'xp'),
    theme: { font: '"Barlow Condensed","Arial Narrow",system-ui,sans-serif', bg: '#101a33', ink: '#eef3ff', accent: '#ffc21a', on: '#171100', line: '2px solid #ffc21a', radius: '6px', track: '.02em' } });
  wanted = T.isNew(hasSave());
  if (wanted) try { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, 'p0'); } catch (e) { /* storage blocked */ } // the menu saves before the first match
}

// c: { touch, playing(): the match is live and nothing is open over it, M(), me() }
export function startTutorial(c, replay) {
  ctx = c; floor = null; since = -1;
  if (!(wanted || replay) || T.active()) return;
  wanted = false;
  const speed = () => c.M().mode === 'speed', from = {};
  const ready = () => c.playing(), moved = (k, n) => { const d = c.me().stats.dist; if (from[k] == null || from[k] > d) from[k] = d; return ready() && d - from[k] > n; };
  const gap = () => (c.touch && innerHeight > innerWidth ? 226 : innerHeight <= 520 ? 14 : 96);
  const step = (o) => Object.defineProperty(Object.assign(o, { side: 'bottom', ready }), 'gap', { get: gap });
  T.run([
    step({ text: c.touch ? 'Drag on the left to run.' : 'Press W A S D to run.', gesture: 'drag', done: () => moved('run', 5), at: () => { const s = c.touch && document.getElementById('stickHint').getBoundingClientRect(); return s && s.width ? { x: s.left + s.width / 2, y: s.top + s.height / 2, w: 0, h: 0 } : null; } }),
    step({ text: c.touch ? 'Tap the big button to jump.' : 'Press Space to jump.', at: c.touch ? '#tJump' : null, done: () => { const n = c.me().stats.jumps; if (from.jump == null || from.jump > n) from.jump = n; return ready() && n > from.jump; } }),
    step({ text: () => (speed() ? 'Run to the finish. Fall and you go back a little.' : 'Red floors fall: run to another one! Last one standing wins.'), wait: 14, done: () => ready() && (speed() ? moved('end', 14) : floorLeft()) }),
  ], { replay, onDone: () => { floor = null; } });
  // sideways phones: the bubble stays between the stick and the buttons
  if (c.touch) { const st = document.createElement('style'); st.textContent = '@media (max-height:520px) and (orientation:landscape){.coach .b{width:clamp(230px,100% - 420px,430px)}}'; document.getElementById('tutorial-kit').shadowRoot.append(st); }
}

// Step 3: the floor under your feet turns red for real. Done when you stand on a safe one.
function floorLeft() {
  const M = ctx.M(), me = ctx.me(), g = me.grounded && me.ground && me.ground.piece;
  if (!floor || !M.decks.includes(floor.d)) {
    floor = null;
    if (since < 0 || since > M.t) since = M.t;
    if (g instanceof Deck && g.state === 'on') { g.vanish(M, 5.5, 3.3); floor = { d: g, t: M.t }; }
    return !floor && M.t - since > 8; // standing somewhere that never falls
  }
  return M.t - floor.t > 1.5 && !!g && (g !== floor.d || g.state !== 'warn'); // standing again, not still falling
}

// Around each physics step while the lesson runs: hold the collapse clock and the surprises, and keep the learner safe.
export function lesson(M, me, step) {
  const on = T.active() && M.t < 90;
  if (!on) { if (guarded) { guarded = false; if (me.shieldT > 1e6) me.shieldT = 0; } return step(); }
  guarded = true; me.shieldT = 1e9;
  const cc = M.cc; M.evT = Math.max(M.evT, M.t + 6); step(); M.cc = cc;
  if (M.mode !== 'speed' && me.alive && me.y < Math.max(M.arena.killY + 3, M.water - 0.4)) backUp(M, me);
}
function backUp(M, me) {
  let best = null, bd = Infinity;
  for (const n of M.nodes) { if (n.deck.state !== 'on') continue; n.deck.top(n.lx, n.lz, P3); if (P3[1] < M.water + 0.3) continue; const d = Math.hypot(P3[0] - me.x, P3[2] - me.z) + Math.abs(P3[1]) * 0.2; if (d < bd) { bd = d; best = P3.slice(); } }
  if (!best) return;
  me.x = me.px = best[0]; me.y = me.py = best[1] + 0.3; me.z = me.pz = best[2]; me.vx = me.vy = me.vz = 0; me.grounded = false; me.ground = null; me.mantle = null; me.slideT = 0;
}
