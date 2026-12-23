// Mouse, touch, keyboard and controller. Drag moves the camera, tap uses things.
import { clamp } from './util.js';
export class Input {
  constructor(el, on) {
    this.k = new Set(); this.on = on; this.stick = { x: 0, y: 0, id: null }; this.pan = { x: 0, y: 0 }; this.turn = { x: 0, y: 0 }; this.zoom = 0; this.hold = false; this.btn = null; this.pad = {}; this.pt = new Map(); this.mouse = null; this.touch = matchMedia('(pointer: coarse)').matches; const J = document.getElementById('stick'), N = J.firstElementChild;
    addEventListener('keydown', e => { if (e.target.closest?.('input')) return; const c = e.code; if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(c) && !on.open()) e.preventDefault(); if (e.repeat) return; if (on.open() && !['Escape', 'KeyB', 'KeyP', 'KeyI', 'KeyM', 'KeyL'].includes(c)) return; this.k.add(c); on.key(c); });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.hold = false; this.btn = null; });
    el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); this.zoom += clamp(e.deltaY, -120, 120) * .0011; }, { passive: false }); el.addEventListener('pointerleave', () => { this.mouse = null; });
    el.addEventListener('pointerdown', e => {
      on.wake(); el.setPointerCapture?.(e.pointerId); const t = e.pointerType === 'touch', p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), touch: t, moved: 0, right: e.button > 0 || e.ctrlKey };
      if (t) { this.mouse = null; if (!this.touch) { this.touch = true; on.touch(); } if (on.driving() && this.stick.id === null && e.clientX < innerWidth * .5) { this.stick.id = e.pointerId; p.stick = 1; J.hidden = false; const q = 56; this.cx = clamp(e.clientX, q + 6, innerWidth - q); this.cy = clamp(e.clientY, q, innerHeight - q - 6); J.style.left = this.cx + 'px'; J.style.top = this.cy + 'px'; N.style.transform = ''; } }
      this.pt.set(e.pointerId, p); const free = [...this.pt.values()].filter(q => !q.stick); if (free.length > 1) for (const q of free) { q.multi = 1; q.work = null; } else if (!p.stick && !p.right) p.work = on.grab(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch') this.mouse = { x: e.clientX, y: e.clientY }; const p = this.pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.stick) { let x = (e.clientX - this.cx) / 50, y = (e.clientY - this.cy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; N.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
      else if (p.multi) { const o = [...this.pt.values()].find(q => q !== p && q.multi); if (o) { const ax = p.x - o.x, ay = p.y - o.y, bx = e.clientX - o.x, by = e.clientY - o.y; this.zoom += (Math.hypot(ax, ay) - Math.hypot(bx, by)) * .0045; let a = Math.atan2(by, bx) - Math.atan2(ay, ax); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; this.turn.x += a * 190; this.turn.x += dx * .25; this.turn.y += dy * .5; } }
      else if (p.moved > (p.touch ? 9 : 5)) { if (p.right || on.driving()) { this.turn.x += dx; this.turn.y += dy; } else if (p.work) { if (!p.began) { p.began = 1; on.work(p.work, p.sx, p.sy); } const n = Math.ceil(Math.hypot(dx, dy) / 14); for (let i = 1; i <= n; i++) if (!on.work(p.work, p.x + dx * i / n, p.y + dy * i / n)) { p.work = 'done'; break; } } else { const s = p.began ? 0 : 1; p.began = 1; this.pan.x += s ? e.clientX - p.sx : dx; this.pan.y += s ? e.clientY - p.sy : dy; } }
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = e => { const p = this.pt.get(e.pointerId); if (!p) return; this.pt.delete(e.pointerId); if (p.stick) { this.stick.id = null; this.stick.x = this.stick.y = 0; J.hidden = true; } else if (e.type === 'pointerup' && !p.multi && !p.right && p.moved <= (p.touch ? 9 : 5)) on.tap(e.clientX, e.clientY, p.touch); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  move() { const k = this.k, g = this.pad; let x = k.has('KeyD') - k.has('KeyA') + this.stick.x + (g.lx || 0), y = k.has('KeyS') - k.has('KeyW') + k.has('ArrowDown') - k.has('ArrowUp') + this.stick.y + (g.ly || 0); const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  get run() { return this.k.has('ShiftLeft') || this.k.has('ShiftRight') || !!this.pad.run; }
  poll(dt) {
    const p = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.buttons.length > 9); const g = this.pad; if (!p) { this.pad = {}; return; } const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, B = i => p.buttons[i]?.pressed, was = g.b || [], o = this.on.open(); g.lx = o ? 0 : dz(p.axes[0]); g.ly = o ? 0 : dz(p.axes[1]); g.run = B(10); g.a = B(0) && !o; this.turn.x += dz(p.axes[2]) * dt * 620; this.turn.y += dz(p.axes[3]) * dt * 420; this.zoom += ((p.buttons[6]?.value || 0) - (p.buttons[7]?.value || 0)) * dt * 1.4;
    if (g.lx || g.ly || g.a) this.mouse = null; g.b = p.buttons.map(b => b.pressed); g.on = 1; g.b.forEach((v, i) => { if (v && !was[i]) this.on.pad(i); });
  }
}
