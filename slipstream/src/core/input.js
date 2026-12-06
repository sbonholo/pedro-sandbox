// Keyboard, touch buttons and gamepad merged into one set of controls. Keyboard throttle and
// brake ramp in over a fraction of a second so a key press is not a stamp on the pedal.

import { clamp, approach } from './util.js';

const KEYS = {
  throttle: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  hand: ['Space'], kick: ['ShiftLeft', 'ShiftRight'],
};

export class Input {
  constructor() {
    this.down = new Set();
    this.touch = { throttle: false, brake: false, left: false, right: false, hand: false, kick: false };
    this.state = { throttle: 0, brake: 0, steer: 0, hand: 0, kick: false };
    this.edges = [];
    this.pad = null;
    this.usedTouch = false;
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (!e.repeat) {
        if (e.code === 'Escape' || e.code === 'KeyP') this.edges.push('pause');
        if (e.code === 'KeyR') this.edges.push('reset');
        if (e.code === 'KeyM') this.edges.push('mute');
        if (e.code === 'KeyC') this.edges.push('camera');
        if (e.code === 'Enter') this.edges.push('enter');
      }
      if (Object.values(KEYS).some((k) => k.includes(e.code)) || e.code === 'Space') e.preventDefault();
      this.down.add(e.code);
    }, { passive: false });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); for (const k in this.touch) this.touch[k] = false; });
  }

  /** Wire on-screen buttons: elements with data-ctl="throttle|brake|left|right|hand|kick". */
  bindTouch(root) {
    const els = root.querySelectorAll('[data-ctl]');
    for (const el of els) {
      const k = el.dataset.ctl;
      const on = (e) => { e.preventDefault(); this.touch[k] = true; el.classList.add('on'); this.usedTouch = true; try { el.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } if (navigator.vibrate && k === 'hand') navigator.vibrate(8); };
      const off = (e) => { e.preventDefault(); this.touch[k] = false; el.classList.remove('on'); };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('lostpointercapture', off);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  key(name) { return KEYS[name].some((c) => this.down.has(c)) || this.touch[name]; }

  /** Read once per frame. */
  update(dt) {
    const s = this.state;
    let thr = this.key('throttle') ? 1 : 0, brk = this.key('brake') ? 1 : 0;
    let steer = (this.key('right') ? 1 : 0) - (this.key('left') ? 1 : 0);
    let hand = this.key('hand') ? 1 : 0, kick = this.key('kick');
    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && [...pads].find((x) => x && x.connected);
    if (p) {
      const ax = p.axes[0] || 0;
      if (Math.abs(ax) > 0.12) steer = clamp(steer + Math.sign(ax) * ((Math.abs(ax) - 0.12) / 0.88), -1, 1);
      const b = (i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
      thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6));
      hand = Math.max(hand, b(0), b(5)); kick = kick || b(1) > 0.5 || b(4) > 0.5;
      const start = b(9) > 0.5, sel = b(3) > 0.5, cam = b(8) > 0.5;
      if (start && !this.padStart) this.edges.push('pause');
      if (sel && !this.padSel) this.edges.push('reset');
      if (cam && !this.padCam) this.edges.push('camera');
      this.padStart = start; this.padSel = sel; this.padCam = cam;
    }
    // ramps (analog inputs pass straight through)
    s.throttle = thr === 1 ? approach(s.throttle, 1, dt * 5.5) : thr > 0 ? thr : approach(s.throttle, 0, dt * 10);
    s.brake = brk === 1 ? approach(s.brake, 1, dt * 7) : brk > 0 ? brk : approach(s.brake, 0, dt * 12);
    s.steer = steer;
    s.hand = hand;
    s.kick = kick;
    return s;
  }

  takeEdges() { const e = this.edges; this.edges = []; return e; }
}
