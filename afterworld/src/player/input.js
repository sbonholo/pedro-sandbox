// One place for keyboard, mouse and touch. The rest of the game only reads `move`, `look` and a few buttons.
import { clamp } from '../core/config.js';

export class Input {
  constructor(canvas, stickEl) {
    this.canvas = canvas;
    this.stickEl = stickEl;
    this.knob = stickEl.firstElementChild;
    this.keys = new Set();
    this.move = { x: 0, y: 0 };
    this.stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
    this.lookId = null; this.lx = 0; this.ly = 0;
    this.lookX = 0; this.lookY = 0; this.zoom = 0;
    this.jumpQueued = false;
    this.actionHeld = false;      // touch button or mouse
    this.actionTap = false;
    this.sprintTouch = false;
    this.locked = false;
    this.enabled = false;         // true while playing (not in menus)
    this.touchMode = matchMedia('(pointer: coarse)').matches;
    this.sens = 1;
    this.onKey = () => {};
    this.onUnlock = () => {};
    this.onMode = () => {};

    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) { this.keys.add(e.code); if (e.code === 'Space') this.jumpQueued = true; this.onKey(e.code); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());

    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.moveEv(e));
    const up = (e) => this.up(e);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.zoom += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (this.locked) this.lookId = null;
      if (was && !this.locked) { this.actionHeld = false; this.onUnlock(); }
    });
  }

  setTouch(on) { if (this.touchMode !== on) { this.touchMode = on; this.onMode(on); } }

  release() {
    this.keys.clear();
    this.stick.id = null; this.stick.x = this.stick.y = 0; this.lookId = null;
    this.actionHeld = false; this.sprintTouch = false; this.stickEl.hidden = true;
  }

  unlock() { if (this.locked && document.exitPointerLock) { this.locked = false; document.exitPointerLock(); } }

  down(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'touch') {
      this.setTouch(true);
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine without capture */ }
      const r = this.canvas.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.45 && this.stick.id === null) {
        Object.assign(this.stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
        this.stickEl.hidden = false;
        this.stickEl.style.left = (e.clientX - r.left) + 'px'; this.stickEl.style.top = (e.clientY - r.top) + 'px';
        this.knob.style.transform = 'translate(-50%,-50%)';
      } else if (this.lookId === null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
      return;
    }
    this.setTouch(false);
    if (this.locked) { if (e.button === 0) this.actionHeld = true; return; }
    this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; this.dragDist = 0;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (e.button === 0 && this.canvas.requestPointerLock) {
      try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* pointer lock is optional */ }
    }
  }

  moveEv(e) {
    if (!this.enabled) return;
    if (e.pointerId === this.stick.id) {
      const R = 52; let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      this.stick.x = dx / R; this.stick.y = -dy / R;
      this.sprintTouch = l > R * 1.25;
      this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      return;
    }
    if (this.locked && e.pointerType === 'mouse') { this.lookX += e.movementX * 0.0024 * this.sens; this.lookY += e.movementY * 0.0024 * this.sens; return; }
    if (e.pointerId === this.lookId) {
      const dx = e.clientX - this.lx, dy = e.clientY - this.ly;
      this.lx = e.clientX; this.ly = e.clientY;
      this.dragDist = (this.dragDist || 0) + Math.abs(dx) + Math.abs(dy);
      const k = (e.pointerType === 'touch' ? 0.0052 : 0.0042) * this.sens;
      this.lookX += dx * k; this.lookY += dy * k;
    }
  }

  up(e) {
    if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; this.sprintTouch = false; this.stickEl.hidden = true; }
    const wasLook = e.pointerId === this.lookId;
    if (wasLook) this.lookId = null;
    if (e.pointerType === 'mouse') {
      if (this.locked) { if (e.button === 0) this.actionHeld = false; return; }
      if (wasLook && (this.dragDist || 0) < 6 && e.button === 0 && this.enabled) this.actionTap = true;
    }
  }

  // Call once per frame.
  poll() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.stick.x;
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + this.stick.y;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    this.move.x = this.enabled ? x : 0; this.move.y = this.enabled ? y : 0;
    const out = {
      lookX: this.lookX, lookY: this.lookY, zoom: this.zoom,
      jump: this.jumpQueued && this.enabled,
      sprint: (k.has('ShiftLeft') || k.has('ShiftRight') || this.sprintTouch) && this.enabled,
      action: (this.actionHeld || k.has('KeyE') || k.has('KeyF') || this.actionTap) && this.enabled,
    };
    this.lookX = this.lookY = this.zoom = 0; this.jumpQueued = false; this.actionTap = false;
    out.lookY = clamp(out.lookY, -0.5, 0.5);
    return out;
  }
}
