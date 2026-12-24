// The track builder screen: draw a loop on the pad, pick the options, then save, test drive or race it.
import { strokeToLoop, presetLoop, makeTrackDef, OPTS, DEFAULT_OPTS, cleanName } from '../track/builder.js';
import { TRACKS } from '../track/tracks.js';

const $ = (id) => document.getElementById(id);
const LABELS = {
  size: { short: 'Short', medium: 'Medium', long: 'Long' },
  hills: { flat: 'Flat', rolling: 'Rolling', big: 'Big' },
  cork: { true: 'On', false: 'Off' },
  obstacles: { none: 'None', some: 'Some', lots: 'Lots' },
  sky: Object.fromEntries(TRACKS.map((t) => [t.id, t.name.split(' ')[0]])),
};

export class Builder {
  // h: { click(), save(design) -> id, race(design, mode), remove(design) }
  constructor(h) {
    this.h = h;
    this.design = { name: 'My Track', loop: presetLoop('oval'), opts: { ...DEFAULT_OPTS } };
    this.editing = null; // the saved design being changed, if any
    this.stroke = null; this.result = null; this.seed = 1;
    const pad = (this.pad = $('bPad'));
    pad.addEventListener('pointerdown', (e) => this.down(e));
    pad.addEventListener('pointermove', (e) => this.move(e));
    for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, () => this.up());
    for (const b of $('bShapes').children) b.addEventListener('click', () => {
      h.click();
      this.design.loop = presetLoop(b.dataset.s, b.dataset.s === 'random' ? (this.seed = (this.seed * 7 + 3) % 997) : 1);
      this.rebuild();
    });
    for (const t of $('bTabs').children) t.addEventListener('click', () => { h.click(); this.tab(t.dataset.t); });
    $('bName').addEventListener('input', () => { this.design.name = $('bName').value; });
    $('bName').addEventListener('change', () => { this.design.name = cleanName($('bName').value); $('bName').value = this.design.name; });
    // Option pickers
    this.steps = Object.keys(OPTS).map((key) => {
      const el = $('b_' + key), list = OPTS[key];
      el.innerHTML = `<button class="sb" aria-label="Previous ${el.dataset.label.toLowerCase()}">&lsaquo;</button><span class="sv"><small>${el.dataset.label}</small><b></b></span><button class="sb" aria-label="Next ${el.dataset.label.toLowerCase()}">&rsaquo;</button>`;
      const [prev, , next] = el.children;
      const go = (dir) => { h.click(); const i = list.indexOf(this.design.opts[key]); this.design.opts[key] = list[(i + dir + list.length) % list.length]; this.rebuild(); };
      prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
      return () => { el.querySelector('b').textContent = LABELS[key][String(this.design.opts[key])]; };
    });
    const act = (id, fn) => $(id).addEventListener('click', () => { h.click(); fn(); });
    act('bRace', () => this.ok() && h.race(this.current(), 'race'));
    act('bTest', () => this.ok() && h.race(this.current(), 'trial'));
    act('bSave', () => { if (!this.ok()) return; this.editing = h.save(this.current(), this.editing); this.say('Saved. Pick it on the menu any time.'); this.drawButtons(); });
    act('bDelete', () => {
      if (!this.editing) return;
      if (!this.confirmDel) { this.confirmDel = true; $('bDelete').textContent = 'Tap again'; return; }
      h.remove(this.editing); this.editing = null; this.confirmDel = false; this.say('Deleted.'); this.drawButtons();
    });
    addEventListener('resize', () => { if (!$('pBuild').hidden) this.draw(); });
  }

  current() { return { name: cleanName(this.design.name), loop: this.design.loop.map((p) => p.slice()), opts: { ...this.design.opts } }; }
  ok() {
    if (!this.result || this.result.error) { this.say(this.result ? this.result.error : 'Draw a track first.', true); return false; }
    return true;
  }

  // Opens with a saved design to change, or with the last drawing.
  open(saved) {
    if (saved) { this.design = JSON.parse(JSON.stringify(saved)); this.editing = saved; }
    else if (this.editing) this.editing = null;
    $('bName').value = this.design.name;
    this.tab('draw');
    this.rebuild();
  }

  // Drawing and options are two pages, so both fit a phone without scrolling.
  tab(t) {
    $('pBuild').dataset.tab = t;
    for (const b of $('bTabs').children) b.setAttribute('aria-pressed', b.dataset.t === t ? 'true' : 'false');
    this.h.refit(); this.draw();
  }

  rebuild() {
    for (const f of this.steps) f();
    this.result = makeTrackDef(this.current());
    if (this.result.error) this.say(this.result.error, true);
    else {
      const i = this.result.info, parts = [i.km.toFixed(1) + ' km'];
      if (i.bridges) parts.push(i.bridges === 1 ? '1 bridge' : i.bridges + ' bridges');
      if (i.cork) parts.push('a corkscrew');
      parts.push(this.result.td.feat.rocks.length + ' rocks');
      this.say('Your track: ' + parts.join(', ') + '.');
    }
    this.confirmDel = false;
    this.drawButtons();
    this.draw();
    this.h.refit();
  }
  drawButtons() {
    $('bDelete').hidden = !this.editing;
    $('bDelete').textContent = 'Delete';
  }
  say(text, bad) { const el = $('bInfo'); el.textContent = text; el.classList.toggle('bad', !!bad); }

  // ----- drawing on the pad -----
  uv(e) { const r = this.pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  down(e) {
    e.preventDefault();
    try { this.pad.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    this.stroke = [this.uv(e)];
    $('bHint').hidden = true;
    this.draw();
  }
  move(e) {
    if (!this.stroke) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) this.stroke.push(this.uv(ev));
    this.draw();
  }
  up() {
    if (!this.stroke) return;
    const s = this.stroke;
    this.stroke = null;
    const res = strokeToLoop(s);
    if (res.error) { this.say(res.error, true); this.draw(); return; }
    this.design.loop = res.loop;
    this.rebuild();
  }

  draw() {
    const c = this.pad, dpr = Math.min(devicePixelRatio || 1, 2), size = Math.round(c.clientWidth * dpr);
    if (!size) return;
    if (c.width !== size) { c.width = size; c.height = size; }
    const g = c.getContext('2d'), S = size;
    g.fillStyle = '#050b18'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(90,150,230,0.12)'; g.lineWidth = 1;
    for (let i = 1; i < 10; i++) { const x = Math.round((i / 10) * S) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.moveTo(0, x); g.lineTo(S, x); g.stroke(); }
    if (this.stroke) {
      g.strokeStyle = '#ffb627'; g.lineWidth = 5 * dpr; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); this.stroke.forEach(([u, v], i) => (i ? g.lineTo(u * S, v * S) : g.moveTo(u * S, v * S))); g.stroke();
      const [u0, v0] = this.stroke[0];
      g.fillStyle = '#fff'; g.beginPath(); g.arc(u0 * S, v0 * S, 7 * dpr, 0, 7); g.fill();
      return;
    }
    if (!this.result || this.result.error || !this.result.td) {
      g.strokeStyle = 'rgba(255,66,87,0.8)'; g.lineWidth = 3 * dpr; g.setLineDash([8 * dpr, 6 * dpr]);
      g.beginPath(); this.design.loop.forEach(([u, v], i) => (i ? g.lineTo(u * S, v * S) : g.moveTo(u * S, v * S))); g.closePath(); g.stroke(); g.setLineDash([]);
      return;
    }
    // The finished track, seen from above. Higher parts are drawn last, so bridges sit on top.
    const td = this.result.td;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of td.pos) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const k = (S * 0.84) / Math.max(x1 - x0, z1 - z0), ox = S / 2 - ((x0 + x1) / 2) * k, oz = S / 2 - ((z0 + z1) / 2) * k;
    const XY = (p) => [ox + p.x * k, oz + p.z * k];
    const segs = [];
    for (let i = 0; i < td.n; i += 2) segs.push(i);
    segs.sort((a, b) => td.pos[a].y - td.pos[b].y);
    g.lineCap = 'round';
    const w = Math.max(7 * dpr, td.hw[0] * 2 * k);
    for (const pass of [0, 1]) for (const i of segs) {
      const a = XY(td.pos[i]), b = XY(td.pos[(i + 2) % td.n]), h = (td.pos[i].y - y0) / Math.max(1, y1 - y0);
      g.strokeStyle = pass ? `rgb(${Math.round(60 + 190 * h)},${Math.round(170 - 60 * h)},${Math.round(255 - 40 * h)})` : '#000';
      g.lineWidth = pass ? w : w + 4 * dpr;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    for (const t of td.feat.twists) {
      g.strokeStyle = '#ffb627'; g.lineWidth = w * 0.45; g.setLineDash([4 * dpr, 4 * dpr]);
      g.beginPath();
      for (let s = t.s0; s <= t.s1; s += 9) { const [x, y] = XY(td.pos[td.index(s)]); if (s === t.s0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke(); g.setLineDash([]);
    }
    g.fillStyle = '#ff4257';
    for (const r of td.feat.rocks) { const [x, y] = XY(td.pos[td.index(r.s)]); g.beginPath(); g.arc(x, y, 2.6 * dpr, 0, 7); g.fill(); }
    // Start line and the direction of the race.
    const [sx, sy] = XY(td.pos[0]), [fx, fy] = XY(td.pos[12]);
    const ang = Math.atan2(fy - sy, fx - sx);
    g.save(); g.translate(sx, sy); g.rotate(ang);
    g.fillStyle = '#fff'; g.fillRect(-2 * dpr, -w, 4 * dpr, w * 2);
    g.beginPath(); g.moveTo(w * 1.6, 0); g.lineTo(w * 0.7, -w * 0.6); g.lineTo(w * 0.7, w * 0.6); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = 'rgba(233,243,255,0.75)'; g.font = `700 ${12 * dpr}px Oxanium, system-ui, sans-serif`;
    g.fillText('START', sx + 10 * dpr, sy - 10 * dpr);
  }
}
