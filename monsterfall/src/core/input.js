// One interface for keyboard + mouse, touch (stick, look area, on-screen buttons) and game controllers.
// The game asks: held(name), hit(name) (pressed this frame), rel(name) (released this frame), move, look.
const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'jump', KeyC: 'slide', KeyQ: 'dash', KeyE: 'blast', KeyF: 'wave', KeyZ: 'shield', KeyX: 'ult',
  KeyR: 'reload', KeyG: 'interact', KeyT: 'lock', Tab: 'swap', Escape: 'pause', KeyP: 'pause',
  Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Digit4: 'w3', Digit5: 'w4', Digit6: 'w5',
};
// Standard controller layout: A jump, B dodge, X attack, Y heavy, bumpers = abilities, triggers = aim / fire.
const PAD = { 0: 'jump', 1: 'dodge', 2: 'attack', 3: 'heavy', 4: 'wave', 5: 'blast', 6: 'aim', 7: 'attack', 8: 'swap', 9: 'pause', 10: 'dash', 11: 'lock', 12: 'shield', 13: 'interact', 14: 'reload', 15: 'ult' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.down = {}; this.prev = {}; this.edge = {}; this.up = {}; this.tap = {};
    this.move = { x: 0, y: 0 }; this.look = { dx: 0, dy: 0 }; this.wheel = 0;
    this.touch = false; this.locked = false; this.wantLock = false; this.enabled = false;
    this.sens = 1; this.invertY = false; this.stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 }; this.lookId = null; this.lx = 0; this.ly = 0;
    this.padDown = {}; this.usedPad = false; this.onFirstTouch = null; this.onAny = null; this.noLock = false; this.lockAsk = 0; this.mx = 0.5; this.mouseIn = false;
    const kd = (e) => {
      const a = KEYS[e.code]; if (!a) return;
      if (this.enabled || a === 'pause') { if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); }
      if (!e.repeat) { this.down[a] = true; this.tap[a] = true; if (this.onAny) this.onAny(); }
    };
    addEventListener('keydown', kd); addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) this.down[a] = false; });
    addEventListener('blur', () => this.clear());
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled || this.touch) return;
      if (!this.locked) this.lock();
      const a = e.button === 0 ? 'attack' : e.button === 2 ? 'heavy' : 'lock'; this.down[a] = true; this.tap[a] = true; e.preventDefault();
    });
    addEventListener('mouseup', (e) => { this.down[e.button === 0 ? 'attack' : e.button === 2 ? 'heavy' : 'lock'] = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // Without mouse capture (some embedded frames refuse it) the mouse still steers: moving it turns the camera,
    // and resting it near the left or right edge keeps turning.
    addEventListener('mousemove', (e) => { this.mx = e.clientX / Math.max(1, innerWidth); this.mouseIn = true; if (this.enabled && !this.touch && (this.locked || e.buttons || this.noLock)) { this.look.dx += e.movementX || 0; this.look.dy += e.movementY || 0; } });
    document.addEventListener('mouseleave', () => { this.mouseIn = false; });
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.locked) { this.noLock = false; this.lockAsk = 0; } });
    document.addEventListener('pointerlockerror', () => { this.locked = false; this.noLock = true; });
    // touch: left side of the screen is the stick, the rest steers the camera
    const pd = (e) => {
      if (e.pointerType !== 'touch') return;
      if (!this.touch) { this.touch = true; if (this.onFirstTouch) this.onFirstTouch(); }
      if (!this.enabled) return;
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < r.width * 0.42 && this.stick.id === null) { this.stick.id = e.pointerId; this.stick.ox = e.clientX; this.stick.oy = e.clientY; this.stick.x = this.stick.y = 0; if (this.onStick) this.onStick(true, e.clientX, e.clientY, 0, 0); } else if (this.lookId === null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
      e.preventDefault();
    };
    const pm = (e) => {
      // a real mouse moving on a touch-screen laptop: go back to mouse controls
      if (e.pointerType === 'mouse' && this.touch && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) > 3) { this.touch = false; this.stick.id = null; this.lookId = null; if (this.onFirstTouch) this.onFirstTouch(); }
      if (e.pointerId === this.stick.id) {
        let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy; const m = Math.hypot(dx, dy), R = 56;
        if (m > R) { dx *= R / m; dy *= R / m; } this.stick.x = dx / R; this.stick.y = dy / R; if (this.onStick) this.onStick(true, this.stick.ox, this.stick.oy, dx, dy);
      } else if (e.pointerId === this.lookId) { this.look.dx += (e.clientX - this.lx) * 2.2; this.look.dy += (e.clientY - this.ly) * 2.2; this.lx = e.clientX; this.ly = e.clientY; }
    };
    const pu = (e) => { if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; if (this.onStick) this.onStick(false); } if (e.pointerId === this.lookId) this.lookId = null; };
    canvas.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);
  }

  // On-screen buttons: any element with data-act="name" inside root.
  bindButtons(root) {
    for (const el of root.querySelectorAll('[data-act]')) {
      const a = el.dataset.act;
      const on = (e) => { e.preventDefault(); if (!this.touch && e.pointerType === 'touch') { this.touch = true; if (this.onFirstTouch) this.onFirstTouch(); } this.down[a] = true; this.tap[a] = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) { /* fine */ } };
      const off = () => { this.down[a] = false; el.classList.remove('on'); };
      el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  lock() { if (this.touch || this.locked) return; if (!this.lockAsk) this.lockAsk = performance.now(); try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { this.noLock = true; }); } catch (e) { this.noLock = true; } }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } }
  clear() { this.tap = {}; for (const k in this.down) this.down[k] = false; this.stick.id = null; this.stick.x = this.stick.y = 0; this.lookId = null; this.look.dx = this.look.dy = 0; }

  pollPad() {
    let pads = null; try { pads = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { return null; }
    if (!pads) return null;
    for (const p of pads) {
      if (!p || !p.connected || p.buttons.length < 10) continue;
      for (const i in PAD) { const b = p.buttons[i], v = !!b && (b.pressed || b.value > 0.4), a = PAD[i]; if (v !== !!this.padDown[i]) { this.padDown[i] = v; this.down[a] = v; if (v) { this.tap[a] = true; this.usedPad = true; if (this.onAny) this.onAny(); } } }
      return p;
    }
    return null;
  }

  // Call once at the start of every frame.
  frame(dt) {
    const pad = this.pollPad();
    if (this.lockAsk && !this.locked && performance.now() - this.lockAsk > 900) { this.noLock = true; this.lockAsk = 0; }
    if (this.noLock && !this.locked && this.enabled && !this.touch && this.mouseIn) { const ex = (this.mx - 0.5) * 2, a = Math.abs(ex); if (a > 0.78) this.look.dx += Math.sign(ex) * ((a - 0.78) / 0.22) * 700 * dt; }
    // a press that began and ended between two frames still counts once (tap), so quick key taps are never lost
    for (const k in this.down) { this.edge[k] = !!this.tap[k] || (this.down[k] && !this.prev[k]); this.up[k] = !this.down[k] && !!this.prev[k]; this.prev[k] = this.down[k]; }
    this.tap = {};
    let x = (this.down.right ? 1 : 0) - (this.down.left ? 1 : 0), y = (this.down.up ? 1 : 0) - (this.down.down ? 1 : 0);
    if (this.stick.id !== null) { x = this.stick.x; y = -this.stick.y; }
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.16 ? 0 : v);
      if (dz(pad.axes[0]) || dz(pad.axes[1])) { x = dz(pad.axes[0]); y = -dz(pad.axes[1]); }
      this.look.dx += dz(pad.axes[2] || 0) * 900 * dt; this.look.dy += dz(pad.axes[3] || 0) * 620 * dt;
    }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.move.x = x; this.move.y = y;
  }
  held(a) { return !!this.down[a]; }
  hit(a) { return !!this.edge[a]; }
  rel(a) { return !!this.up[a]; }
  takeLook() { const k = 0.0023 * this.sens, o = { x: this.look.dx * k, y: this.look.dy * k * (this.invertY ? -1 : 1) }; this.look.dx = this.look.dy = 0; return o; }
  takeWheel() { const w = this.wheel; this.wheel = 0; return w; }
}
