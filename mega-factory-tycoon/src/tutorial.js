// The guided first lesson. It points at the next thing to touch and only moves on when it is done.
import { K, BUILD, W } from './data.js';
import { $, money } from './ui.js';
import { play } from './audio.js';
const HALF = W / 2, SPOT = { silo: [26, 27], smelter: [30, 27], dock: [34, 27] }, CATN = { make: 'Production', sell: 'Sell and research' };
const at = (s, t) => { const e = s.at(...SPOT[t]); return e && e.t === t && e.x === SPOT[t][0] && e.z === SPOT[t][1] ? e : null; };
const linked = (s, cells) => cells.every(([x, z]) => { const e = s.at(x, z); return e && e.kind === 'belt' && e.r === 0; });
const place = (t, why, tip) => ({ place: t, title: `Place a ${BUILD[t].n}`, why, tip, hard: 1, done: g => !!at(g.sim, t) });
const belt = (cells, title, why) => ({ belt: cells, title, why, hard: 1, done: g => linked(g.sim, cells) });
export const STEPS = [
  { title: 'Look around', text: t => t ? 'Drag one finger across the ground to move.' : 'Hold the mouse button and drag the ground to move.', done: (g, m) => Math.hypot(g.to.x - m.x, g.to.z - m.z) > 1.5, swipe: 1 },
  { title: 'Zoom in and out', text: t => t ? 'Pinch with two fingers. Twist them to turn the view.' : 'Roll the mouse wheel. Hold the right button to turn the view.', done: (g, m) => Math.abs(g.to.d - m.d) > m.d * .08 },
  place('silo', 'It brings iron ore into your factory.', 'Everything starts with raw material.'),
  place('smelter', 'It melts iron ore into iron ingots.', 'Ingots are worth four times more than ore.'),
  belt([[28, 27], [29, 27]], 'Join them with a belt', 'Belts carry things from machine to machine.'),
  { title: 'Watch it work', text: () => 'Ore rides the belt into the smelter. Your first ingot is on its way.', look: 'smelter', done: g => (g.sim.c.made[K.iron] || 0) >= 1 },
  place('dock', 'It sells everything that reaches it.', 'Drones fly your products to customers.'),
  belt([[32, 27], [33, 27]], 'Send ingots to the dock', 'Now the smelter needs a way to the dock.'),
  { title: 'Wait for your first sale', text: () => 'Watch the ingots reach the dock. Each one pays you.', look: 'dock', done: g => (g.sim.c.soldBy[K.iron] || 0) >= 2 },
  { title: 'Upgrade the smelter', up: 1, done: g => g.sim.c.upg >= 1 },
  { title: 'Keep an eye on power', text: () => 'The first number is what you use. The second is what you have. If you run out, every machine slows down, so build a Generator.', next: 1, el: '#pow' },
  { title: 'Research new things', text: g => 'Levels give you research points. Spend them here on copper, robotic arms, phones and rockets.', next: 1, el: '#nav [data-k=lab]' },
  { title: 'Follow your goals', text: () => 'This card always tells you what to do next, and pays you for it. Tap it to go straight there.', next: 1, el: '#goal', goal: 1 },
];
export class Tutorial {
  constructor(g, practice, i = 0) {
    this.g = g; this.practice = practice; this.box = document.createElement('div'); this.box.id = 'coach'; this.ring = document.createElement('div'); this.ring.id = 'tring'; this.dot = document.createElement('div'); this.dot.id = 'tdot'; $('#ui').append(this.ring, this.dot, this.box); this.t = 0; this.go(Math.min(i, STEPS.length - 1));
  }
  get step() { return STEPS[this.i]; }
  get showGoal() { return !!this.step?.goal; }
  go(i) {
    this.i = i; this.g.sim.tut = i; if (i >= STEPS.length) return this.finish(); const g = this.g, s = this.step; this.mark = { x: g.to.x, z: g.to.z, d: g.to.d }; this.seen = null; this.wait = 0;
    if (s.next || s.look) { g.setMode(null); g.ui.show(null); }
    if (s.place || s.belt || s.look || s.up) { const c = s.place ? SPOT[s.place] : s.belt ? s.belt[0] : SPOT[s.look || 'smelter']; g.to.x = c[0] + 1 - HALF; g.to.z = c[1] + 1 - HALF; g.to.d = innerWidth < innerHeight ? 19 : 16; g.vel.x = g.vel.z = 0; }
    this.txt = null;
  }
  say(title, text, next) {
    const k = title + text + next; if (k === this.txt) return; this.txt = k; this.box.innerHTML = `<div class="ct"><b></b><small>${this.i + 1} of ${STEPS.length}</small></div><p></p><div class="cb"><button class="cs">Skip tutorial</button>${next ? '<button class="btn go cn">Next</button>' : ''}</div>`; this.box.className = this.step.goal ? 'low' : ''; this.box.querySelector('b').textContent = title; this.box.querySelector('p').textContent = text;
    this.box.querySelector('.cs').onclick = () => { play('tap'); this.end(false); }; const n = this.box.querySelector('.cn'); if (n) n.onclick = () => { play('tap'); this.go(this.i + 1); };
  }
  // what to point at right now, worked out from what is open on screen
  where() {
    const g = this.g, s = this.step, U = g.ui, T = g.touch, open = U.open, m = g.mode, shut = open ? '#sheet .x' : m ? '#tx' : null;
    if (s.place) {
      const b = BUILD[s.place]; if (g.pl && g.pl.t === s.place && !g.pl.move) { const [x, z] = SPOT[s.place], on = g.pl.x === x && g.pl.z === z; return T && on ? { el: '#tp', text: 'Good spot. Tap Place.' } : { tile: [x, z, b.w, b.h], text: T ? 'Tap the glowing square.' : 'Click the glowing square.' }; }
      if (m) return { el: '#tx', text: 'Tap Done first.' }; if (open !== 'build') return open ? { el: shut, text: 'Close this first.' } : { el: '#nav [data-k=build]', text: s.why + ' Tap Build.' };
      return U.cat !== b.cat ? { el: `.tabs [data-c=${b.cat}]`, text: `Tap ${CATN[b.cat]}.` } : { el: `.bc[data-t=${s.place}]`, text: `Pick the ${b.n}. ${s.tip}` };
    }
    if (s.belt) return m === 'belt' ? { drag: s.belt, text: T ? 'Put your finger on the orange arrow and drag to the next machine.' : 'Press on the orange arrow and drag to the next machine.' } : shut ? { el: shut, text: 'Close this first.' } : { el: '#nav [data-k=belt]', text: s.why + ' Tap Belt.' };
    if (s.up) { const e = at(g.sim, 'smelter'); if (open === 'ent' && g.view.selE === e) return g.sim.cash >= g.sim.upCost(e) ? { el: '#eup', text: 'Tap Upgrade. It will work 50% faster.' } : { text: `Upgrading costs ${money(g.sim.upCost(e))}. Wait for a few more sales.` }; return shut ? { el: shut, text: 'Close this first.' } : { tile: [...SPOT.smelter, 2, 2], text: 'Tap the smelter to open it.' }; }
    return { el: s.el, swipe: s.swipe, text: s.text(T) };
  }
  tick(dt) {
    if (this.over) return; const g = this.g; this.t += dt; for (let i = 0; i < this.i; i++) if (STEPS[i].hard && !STEPS[i].done(g)) { this.go(i); break; } const s = this.step;
    if (!s.next && s.done(g, this.mark)) { this.wait += dt; if (this.wait > (s.look ? 1.1 : .35) && !g.drag) { play('goal'); this.go(this.i + 1); if (this.over) return; } } else this.wait = 0;
    const w = this.where(); this.say(this.step.title, w.text, !!this.step.next); const R = this.ring, D = this.dot, V = g.view; V.tutTile = w.tile || null; let box = null, dot = null;
    if (w.el) { const e = document.querySelector(w.el); if (e) { if (this.seen !== w.el) { this.seen = w.el; if (e.closest('.cards,.tabs')) e.scrollIntoView({ inline: 'center', block: 'nearest' }); else if (e.closest('.body')) e.scrollIntoView({ block: 'center' }); } const r = e.getBoundingClientRect(); if (r.width) { box = [r.left - 5, r.top - 5, r.width + 10, r.height + 10]; } } } else this.seen = null;
    const P = (x, z) => g.screen(x - HALF, .3, z - HALF); if (w.tile) { const [x, z, a, b] = w.tile; dot = P(x + a / 2, z + b / 2); } let k = 1 + .12 * Math.sin(this.t * 6);
    if (w.drag && !g.path) { const c = w.drag, a = P(c[0][0] + .3, c[0][1] + .5), b = P(c[c.length - 1][0] + 1.2, c[0][1] + .5), q = (this.t * .55) % 1, f = Math.min(1, Math.max(0, (q - .15) / .6)), e = f * f * (3 - 2 * f); dot = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; k = q > .9 ? 0 : 1; }
    if (w.swipe) { const q = (this.t * .5) % 1; dot = [innerWidth * (.62 - .24 * q), innerHeight * .58]; k = q > .85 ? 0 : 1; }
    R.hidden = !box; if (box) { R.style.transform = `translate(${box[0]}px,${box[1]}px)`; R.style.width = box[2] + 'px'; R.style.height = box[3] + 'px'; } D.hidden = !dot || g.drag; if (dot) D.style.transform = `translate(${dot[0].toFixed(1)}px,${dot[1].toFixed(1)}px) scale(${k.toFixed(2)})`;
  }
  // ---- gentle rails, so a first line always works ----
  snap(p) { const s = this.step; if (!s.place || p.t !== s.place) return; const [x, z] = SPOT[s.place]; if (Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3) { p.x = x; p.z = z; p.r = 0; } }
  allow(p) { const s = this.step, ok = s.place === p.t && !p.move && p.x === SPOT[p.t][0] && p.z === SPOT[p.t][1]; if (ok) { p.r = 0; return true; } this.no(s.place === p.t ? 'Put it on the glowing square.' : `First: ${s.title.toLowerCase()}.`); return false; }
  path(path) { const c = this.step.belt; if (!c) { this.no(`First: ${this.step.title.toLowerCase()}.`); return null; } const has = ([x, z]) => path.some(q => q[0] === x && q[1] === z), extra = path.some(q => !c.some(d => d[0] === q[0] && d[1] === q[1]) && !this.g.sim.at(q[0], q[1])); if (c.every(has) && !extra) return c.map(q => q.slice()); this.no('Start on the orange arrow and drag straight to the next machine.'); return null; }
  no(t) { play('no'); this.g.ui.toast(t, 'bad'); }
  clear() { this.over = true; this.box.remove(); this.ring.remove(); this.dot.remove(); this.g.view.tutTile = null; this.g.tut = null; }
  finish() { const g = this.g, prac = this.practice; this.clear(); g.sim.tut = -1; play('level'); if (!prac) g.sim.cash += 250; g.ui.modal(`<h2>You run a factory</h2><p>${prac ? 'That was the practice factory. Your own factory waited for you.' : 'Here is $250 to grow with. Next, add a second smelter, then press ingots into gears.'}</p>`, prac ? 'Back to my factory' : 'Keep building', () => { if (prac) g.endPractice(); g.save(); }); }
  end() { const g = this.g, prac = this.practice; this.clear(); g.sim.tut = -1; g.setMode(null); g.ui.show(null); if (prac) g.endPractice(); else g.ui.toast('You can play the tutorial any time from Settings.'); g.save(); }
}
