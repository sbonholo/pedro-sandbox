// DOM user interface: loading bar, main menu, the sheet used by every menu and reader, HUD, and the
// 3D object inspector.
import * as THREE from '../three.js';
import { RoomEnvironment } from '../../vendor/addons/RoomEnvironment.js';

const $ = (id) => document.getElementById(id);
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs) { const v = attrs[k]; if (v === undefined || v === null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(kid));
  return e;
}

export class UI {
  constructor(sfx) { this.sfx = sfx; this.sheetOpen = false; this.onClose = null; this.subs = []; $('sheetX').addEventListener('click', () => this.closeSheet(true)); $('sheetWrap').addEventListener('mousedown', (e) => { if (e.target === $('sheetWrap') && this.dismissable) this.closeSheet(true); }); document.addEventListener('click', (e) => { if (e.target.closest('button')) this.sfx('ui'); }, true); }
  loading(p, text) { $('loadBar').style.width = Math.round(p * 100) + '%'; if (text) $('loadText').textContent = text; $('loading').hidden = false; }
  hideLoading() { $('loading').hidden = true; }
  error(msg) { const e = $('err'); e.textContent = msg; e.hidden = false; clearTimeout(this.errT); this.errT = setTimeout(() => { e.hidden = true; }, 7000); }
  // ----- main menu -----
  showMenu(items, foot) { const list = $('menuList'); list.replaceChildren(...items.map((it) => el('button', { type: 'button', disabled: it.disabled, onclick: it.fn, text: it.label }))); $('menuFoot').textContent = foot || ''; $('menu').hidden = false; }
  hideMenu() { $('menu').hidden = true; }
  // ----- sheet -----
  sheet({ title, body, buttons = [], narrow = false, onClose = null, dismissable = true }) {
    $('sheetTitle').textContent = title; const b = $('sheetBody'); b.replaceChildren(...[body].flat().filter(Boolean)); b.scrollTop = 0; $('sheet').classList.toggle('narrow', narrow); $('sheetX').hidden = !dismissable; this.dismissable = dismissable;
    const f = $('sheetFoot'); f.replaceChildren(...buttons.map((bt) => el('button', { type: 'button', class: 'btn' + (bt.primary ? ' primary' : '') + (bt.danger ? ' danger' : ''), onclick: bt.fn, text: bt.label }))); f.hidden = !buttons.length;
    $('sheetWrap').hidden = false; this.sheetOpen = true; this.onClose = onClose; this.sfx('uiOpen'); (f.querySelector('.primary') || $('sheetX')).focus?.({ preventScroll: true });
  }
  closeSheet(user) { if (!this.sheetOpen) return; $('sheetWrap').hidden = true; this.sheetOpen = false; const fn = this.onClose; this.onClose = null; this.inspector?.stop(); fn?.(user); }
  // ----- HUD -----
  hud(on) { $('hud').hidden = !on; $('touch').style.visibility = on ? 'visible' : 'hidden'; }
  objective(text, list = []) { $('objText').textContent = text; $('objList').replaceChildren(...list.map((l) => el('li', { class: l.done ? 'done' : '', text: l.text }))); }
  prompt(label, key) { const p = $('prompt'); if (!label) { p.hidden = true; $('cross').classList.remove('hot'); return; } if (this.lastPrompt !== label + key) { this.lastPrompt = label + key; p.replaceChildren(el('kbd', { text: key }), ' ', label); } p.hidden = false; $('cross').classList.add('hot'); }
  stealth(st) {
    const s = st.state === 'alert' ? 'alert' : st.state === 'wary' ? 'wary' : st.hidden ? 'hidden' : st.exposure > 0.5 ? 'lit' : 'shadow'; const root = $('stealth'); root.dataset.s = s === 'lit' || s === 'shadow' ? '' : s;
    const col = s === 'alert' ? '#ff5a44' : s === 'wary' ? '#ffc23a' : s === 'hidden' ? '#7fe0a8' : s === 'lit' ? '#ece6d6' : '#7a8296'; $('eyeLid').setAttribute('stroke', col); $('eyePupil').setAttribute('fill', col); $('eyePupil').setAttribute('r', s === 'hidden' ? 2 : 3 + st.exposure * 5);
    $('awBar').style.width = Math.round(st.level * 100) + '%'; $('stealthLab').textContent = { alert: 'Spotted', wary: 'Suspicious', hidden: 'Hidden', lit: 'In the light', shadow: 'In shadow' }[s];
    const m = $('marks'); while (m.children.length < st.marks.length) m.append(el('i')); while (m.children.length > st.marks.length) m.lastChild.remove(); st.marks.forEach((k, i) => { const e = m.children[i]; e.style.transform = `rotate(${k.ang}rad)`; e.style.setProperty('--o', (0.25 + k.aw * 0.75).toFixed(2)); e.className = k.alert ? 'alert' : ''; });
  }
  toast(text, kind = '') { const t = el('div', { class: 'toast ' + kind, text }); const box = $('toasts'); box.append(t); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => t.remove(), 6500); }
  subtitle(who, text, ms = 4200) { const d = el('div', {}, el('b', { text: who }), text); const box = $('subs'); box.append(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), ms + text.length * 30); }
  roomName(name) { const r = $('roomName'); r.textContent = name; r.classList.add('show'); clearTimeout(this.roomT); this.roomT = setTimeout(() => r.classList.remove('show'), 2600); }
  timer(sec) { const t = $('timer'); if (sec === null) { t.hidden = true; return; } t.hidden = false; const s = Math.max(0, Math.ceil(sec)); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  coins(n, show = true) { $('coinN').textContent = n; $('coins').hidden = !show; }
  hint(rows) { const h = $('hint'); if (!rows) { h.hidden = true; return; } h.hidden = false; h.replaceChildren(...rows.map(([k, t]) => el('div', {}, el('kbd', { text: k }), t))); }
  fade(on, text = '') { const f = $('fade'); $('fadeText').textContent = text; f.classList.toggle('on', on); return new Promise((r) => setTimeout(r, 650)); }
  // ----- 3D object inspector (drag to rotate, wheel to zoom) -----
  inspect(obj) {
    const canvas = el('canvas', { id: 'inspectCanvas' }); if (!this.inspector) this.inspector = new Inspector(); queueMicrotask(() => this.inspector.start(canvas, obj)); return canvas;
  }
}

class Inspector {
  start(canvas, obj) {
    this.stop(); const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.7; const cam = new THREE.PerspectiveCamera(35, 4 / 3, 0.05, 20); let dist = 1.4; const key = new THREE.DirectionalLight(0xfff0d0, 2.4); key.position.set(1.5, 2, 2); scene.add(key); const rim = new THREE.DirectionalLight(0x9db6ff, 1.6); rim.position.set(-2, 1, -1.5); scene.add(rim);
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length() || 0.3; const piv = new THREE.Group(); obj.position.sub(c); piv.add(obj); piv.scale.setScalar(0.62 / size); scene.add(piv); piv.rotation.set(0.25, 0.5, 0);
    let drag = false, lx = 0, ly = 0, idle = 0; const down = (e) => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = 'grabbing'; }; const move = (e) => { if (!drag) return; piv.rotation.y += (e.clientX - lx) * 0.01; piv.rotation.x = Math.max(-1.5, Math.min(1.5, piv.rotation.x + (e.clientY - ly) * 0.01)); lx = e.clientX; ly = e.clientY; idle = 0; }; const up = () => { drag = false; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', (e) => { dist = Math.max(0.7, Math.min(3, dist + e.deltaY * 0.0015)); e.preventDefault(); }, { passive: false });
    let last = performance.now(); this.live = true; const tick = (now) => { if (!this.live) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt; if (!drag && idle > 1.5) piv.rotation.y += dt * 0.4; obj.userData.spin?.(dt); const w = canvas.clientWidth, h = canvas.clientHeight; if (w && (canvas.width !== Math.round(w * r.getPixelRatio()))) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } cam.position.set(0, 0, dist); r.render(scene, cam); this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick);
    this.cleanup = () => { pm.dispose(); scene.environment.dispose(); r.dispose(); r.forceContextLoss?.(); };
  }
  stop() { if (!this.live) return; this.live = false; cancelAnimationFrame(this.raf); this.cleanup?.(); this.cleanup = null; }
}
