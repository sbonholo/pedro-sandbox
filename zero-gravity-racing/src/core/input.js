// One set of controls from the keyboard and the on-screen buttons.
const MAP = {
  KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'boost', ShiftLeft: 'drift', ShiftRight: 'drift', KeyR: 'reset', KeyQ: 'rollL', KeyE: 'rollR', KeyF: 'throw', KeyX: 'throw',
};

export class Input {
  constructor() {
    this.k = { gas: false, brake: false, left: false, right: false, boost: false, drift: false };
    this.t = { gas: false, brake: false, left: false, right: false, boost: false, drift: false };
    this.autoGas = false;
    this.resetQueued = false;
    this.dashQueued = 0; // -1 or 1: a barrel roll was asked for
    this.throwQueued = false;
    this.enabled = false;
    this.onMenuKey = null; // called with 'pause' or 'confirm'
    this.out = { steer: 0, gas: false, brake: false, boost: false, drift: false, reset: false, dash: 0, throw: false };
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.clear());
  }
  key(e, down) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (down && !e.repeat && (e.code === 'Escape' || e.code === 'KeyP') && this.onMenuKey) { this.onMenuKey('pause'); e.preventDefault(); return; }
    if (down && !e.repeat && e.code === 'Enter' && this.onMenuKey && !(e.target && e.target.tagName === 'BUTTON')) { this.onMenuKey('confirm'); return; }
    const a = MAP[e.code];
    if (!a) return;
    if (this.enabled) e.preventDefault();
    if (a === 'reset') { if (down && !e.repeat) this.resetQueued = true; return; }
    if (a === 'rollL' || a === 'rollR') { if (down && !e.repeat && this.enabled) this.dashQueued = a === 'rollL' ? -1 : 1; return; }
    if (a === 'throw') { if (down && !e.repeat && this.enabled) this.throwQueued = true; return; }
    this.k[a] = down;
  }
  clear() { for (const n in this.k) { this.k[n] = false; this.t[n] = false; } this.dashQueued = 0; this.throwQueued = false; }
  // Makes an on-screen button hold a control while a finger is on it.
  bind(el, name) {
    const set = (v) => { this.t[name] = v; el.classList.toggle('on', v); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ } set(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // Makes an on-screen button fire once per tap: a barrel roll (dir -1 or 1), or an asteroid (dir 0).
  bindTap(el, dir) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.enabled) { if (dir) this.dashQueued = dir; else this.throwQueued = true; } el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 180); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  read() {
    const k = this.k, t = this.t, o = this.out;
    o.steer = (k.right || t.right ? 1 : 0) - (k.left || t.left ? 1 : 0);
    o.brake = k.brake || t.brake;
    o.gas = (k.gas || t.gas || this.autoGas) && !o.brake;
    o.boost = k.boost || t.boost;
    o.drift = k.drift || t.drift;
    o.reset = this.resetQueued;
    this.resetQueued = false;
    o.dash = this.dashQueued;
    this.dashQueued = 0;
    o.throw = this.throwQueued; this.throwQueued = false;
    return o;
  }
}
