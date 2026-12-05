// One set of controls from keyboard and mouse, touch, or a gamepad.
// Held controls (move, look, sprint, jump held) are read every frame; presses (jump, slide, ability) are queued so
// a quick tap between two physics steps is never lost.
export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.k = {}; this.enabled = false; this.locked = false; this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.q = { jump: false, slide: false, ability: false, emote: 0 };
    this.lookX = 0; this.lookY = 0; this.zoom = 0; this.stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; this.lookId = null; this.lx = 0; this.ly = 0;
    this.hold = { jump: false, sprint: false }; this.padPrev = []; this.usedPad = false; this.alwaysSprint = false; this.sens = 1;
    this.onKey = null; // called with 'pause', 'next', 'confirm'
    this.out = { mx: 0, my: 0, jumpHeld: false, sprint: false, lookX: 0, lookY: 0, zoom: 0 };
    addEventListener('keydown', (e) => this.key(e, true)); addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (!this.locked) this.dragging = false; });
    canvas.addEventListener('mousedown', (e) => { if (!this.enabled) return; if (e.button === 2) { this.q.ability = true; return; } if (!this.locked && !this.touch) { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); this.dragging = true; } });
    addEventListener('mouseup', () => { this.dragging = false; });
    addEventListener('mousemove', (e) => { if (!this.enabled) return; if (this.locked || this.dragging) { this.lookX += e.movementX || 0; this.lookY += e.movementY || 0; } });
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.zoom += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // touch: left side is the stick, right side looks around
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !this.enabled) return;
      e.preventDefault();
      const left = e.clientX < innerWidth * 0.45;
      if (left && this.stick.id == null) { this.stick.id = e.pointerId; this.stick.ox = e.clientX; this.stick.oy = e.clientY; this.stick.x = this.stick.y = 0; this.stickUI && this.stickUI(true, e.clientX, e.clientY, 0, 0); } else if (this.lookId == null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') return;
      if (e.pointerId === this.stick.id) { const R = 56; let dx = (e.clientX - this.stick.ox) / R, dy = (e.clientY - this.stick.oy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } this.stick.x = dx; this.stick.y = dy; this.stickUI && this.stickUI(true, this.stick.ox, this.stick.oy, dx * R, dy * R); } else if (e.pointerId === this.lookId) { this.lookX += (e.clientX - this.lx) * 2.2; this.lookY += (e.clientY - this.ly) * 2.2; this.lx = e.clientX; this.ly = e.clientY; }
    });
    const up = (e) => { if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; this.stickUI && this.stickUI(false); } if (e.pointerId === this.lookId) this.lookId = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  key(e, down) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const c = e.code;
    if (down && !e.repeat && this.onKey) {
      if (c === 'Escape' || c === 'KeyP') { this.onKey('pause'); e.preventDefault(); return; }
      if (c === 'Tab') { this.onKey('next'); e.preventDefault(); return; }
      if (c === 'Enter' && !(e.target && e.target.tagName === 'BUTTON')) { this.onKey('confirm'); return; }
    }
    if (!this.enabled) { this.k[c] = false; return; }
    if (/^(Key[WASDCEFQ]|Arrow|Space|Shift|Control|Digit[1-4])/.test(c)) e.preventDefault();
    if (down && !e.repeat) {
      if (c === 'Space') this.q.jump = true; else if (c === 'KeyC' || c === 'ControlLeft') this.q.slide = true; else if (c === 'KeyE' || c === 'KeyF' || c === 'KeyQ') this.q.ability = true; else if (/^Digit[1-4]$/.test(c)) this.q.emote = Number(c.slice(5));
    }
    this.k[c] = down;
  }
  clear() { this.k = {}; this.hold.jump = this.hold.sprint = false; this.stick.id = null; this.stick.x = this.stick.y = 0; this.lookId = null; this.stickUI && this.stickUI(false); }
  // A button on screen that fires once per tap (and, for jump, also reports being held).
  bindTap(el, name) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!this.enabled) return; if (name === 'emote') this.q.emote = 1 + Math.floor(Math.random() * 4); else this.q[name] = true; if (name === 'jump') this.hold.jump = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { if (name === 'jump') this.hold.jump = false; el.classList.remove('on'); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) { if (!p || !p.connected || p.axes.length < 2) continue; return p; }
    return null;
  }
  // Called once per drawn frame.
  frame(dt) {
    const k = this.k, o = this.out;
    let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), my = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    let lx = this.lookX * 0.0024 * this.sens, ly = this.lookY * 0.0024 * this.sens; this.lookX = this.lookY = 0;
    lx += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.4 * dt;
    let sprint = !!(k.ShiftLeft || k.ShiftRight) !== this.alwaysSprint, jumpHeld = !!k.Space || this.hold.jump;
    if (this.stick.id != null) { mx = this.stick.x; my = -this.stick.y; if (Math.hypot(mx, my) > 0.9) sprint = true; }
    const p = this.pad();
    if (p) {
      const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), ax = dz(p.axes[0]), ay = dz(p.axes[1]), rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
      const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed), was = this.padPrev, edge = (i) => b(i) && !was[i];
      if (ax || ay) { mx = ax; my = -ay; this.usedPad = true; }
      lx += rx * 3 * dt; ly += ry * 2 * dt;
      if (this.enabled) { if (edge(0)) this.q.jump = true; if (edge(1) || edge(4)) this.q.slide = true; if (edge(2) || edge(5)) this.q.ability = true; if (edge(3)) this.q.emote = 1 + Math.floor(Math.random() * 4); }
      if (edge(9) && this.onKey) this.onKey('pause');
      if (b(0)) jumpHeld = true; if (b(7) || b(10) || b(6)) sprint = true;
      this.padPrev = p.buttons.map((x) => x.pressed);
    }
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    o.mx = mx; o.my = my; o.jumpHeld = jumpHeld; o.sprint = sprint; o.lookX = lx; o.lookY = ly; o.zoom = this.zoom; this.zoom = 0;
    return o;
  }
  // Called once per physics step: hands over the queued presses and forgets them.
  take(inp) { const q = this.q; inp.jumpPress = q.jump; inp.slidePress = q.slide; inp.abilityPress = q.ability; const e = q.emote; q.jump = q.slide = q.ability = false; q.emote = 0; return e; }
}
