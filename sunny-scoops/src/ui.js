// Buttons, pills, sheets, pop-up words and little drawings. No game rules here.
import {drawCone} from './models.js';

export const $ = id => document.getElementById(id);
const S = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" ${o}>${d}</svg>`;
const K = '#43281a';
export const IC = {
  coin: S(`<circle cx="12" cy="12" r="9.5" fill="#ffc531" stroke="#c98a00" stroke-width="1.6"/><path d="M12 7v10M14.6 9.3c-.6-.9-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2 2.7.8 2.7 2.1-1.2 2-2.7 2c-1.2 0-2.2-.5-2.8-1.4" stroke="#8a5a00" stroke-width="1.7"/>`),
  log: S(`<rect x="2.5" y="8" width="17" height="9" rx="4.5" fill="#b9834d" stroke="#7a4f28" stroke-width="1.5"/><ellipse cx="19" cy="12.5" rx="2.6" ry="4.5" fill="#edd0a0" stroke="#7a4f28" stroke-width="1.5"/><path d="M6 11h6M8 14h5" stroke="#7a4f28" stroke-width="1.3"/>`),
  cone: S(`<path d="M7 11h10l-5 11z" fill="#e2a85a" stroke="#a86a22" stroke-width="1.4"/><circle cx="12" cy="7.5" r="5.2" fill="#ff8fb3" stroke="#d8326a" stroke-width="1.4"/>`),
  fish: S(`<path d="M3 12c3-5 10-5.5 14 0-4 5.500-11 5-14 0z" fill="#7fc4e8" stroke="#2d6f96" stroke-width="1.5"/><path d="M16.500 12l4.500-3.500v7z" fill="#7fc4e8" stroke="#2d6f96" stroke-width="1.5"/><circle cx="7.500" cy="11" r="1" fill="#1d2530"/>`),
  bell: S(`<path d="M5 17c1.500-1.500 2-3 2-6a5 5 0 0110 0c0 3 .5 4.500 2 6z" fill="#fff" stroke="${K}" stroke-width="1.7"/><circle cx="12" cy="19.800" r="1.700" fill="${K}"/><path d="M12 3.500v2" stroke="${K}" stroke-width="1.8"/>`),
  axe: S(`<path d="M6 20L16 7" stroke="#fff" stroke-width="2.600"/><path d="M13 4.500c3-.5 6 1.500 7 5l-5 2.500z" fill="#fff" stroke="#fff" stroke-width="1.5"/>`),
  hammer: S(`<path d="M6 20l8-9" stroke="#fff" stroke-width="2.600"/><rect x="10.500" y="3.500" width="10" height="5.500" rx="1.500" transform="rotate(40 15.500 6.200)" fill="#fff"/>`),
  cart: S(`<rect x="4" y="9" width="14" height="7" rx="1.500" fill="#fff"/><path d="M18 11l3-3" stroke="#fff" stroke-width="2"/><circle cx="8" cy="18.500" r="2.300" fill="#fff"/><circle cx="14.500" cy="18.500" r="2.300" fill="#fff"/><path d="M5 8c2-5 10-5 12 0z" fill="#fff"/>`),
  shop: S(`<path d="M4 10h16v10H4z" fill="#fff"/><path d="M2.500 10l2-5.500h15l2 5.500z" fill="#fff"/><rect x="10" y="14" width="4" height="6" fill="#ff4f86"/>`),
  house: S(`<path d="M3 12l9-8 9 8" stroke="#fff" stroke-width="2.400"/><path d="M5.500 11.500V20h13v-8.500" fill="#fff"/><rect x="10.200" y="14" width="3.600" height="6" fill="#ff4f86"/>`),
  bed: S(`<path d="M3 18v-9M3 14h18v4M21 14v-1.500a3 3 0 00-3-3h-7V14" stroke="#fff" stroke-width="2.200"/><circle cx="7" cy="11" r="1.800" fill="#fff"/>`),
  hook: S(`<path d="M12 3v11a4 4 0 01-8 0v-1.500" stroke="#fff" stroke-width="2.400"/><path d="M2 14.500l2-2.500 2 2.500" stroke="#fff" stroke-width="2"/><circle cx="12" cy="3.500" r="1.500" fill="#fff"/>`),
  hand: S(`<path d="M7 12V6.500a1.500 1.500 0 013 0V11V4.500a1.500 1.500 0 013 0V11V6a1.500 1.500 0 013 0v8c0 4-2.500 6.500-6 6.500S5 18 4 15l-1-3c1-1 2.500-.5 4 2z" fill="#fff"/>`),
  bag: S(`<path d="M5 9h14l1 11H4z" fill="#ffd9a8" stroke="${K}" stroke-width="1.700"/><path d="M8.500 9V7.500a3.500 3.500 0 017 0V9" stroke="${K}" stroke-width="1.700"/>`),
  flag: S(`<path d="M6 21V4" stroke="${K}" stroke-width="2"/><path d="M6 4.500h11l-2.500 3.500 2.500 3.500H6z" fill="#ff4f86" stroke="${K}" stroke-width="1.600"/>`),
  pause: S(`<rect x="6.500" y="5" width="3.800" height="14" rx="1.400" fill="${K}"/><rect x="13.700" y="5" width="3.800" height="14" rx="1.400" fill="${K}"/>`),
  x: S(`<path d="M6 6l12 12M18 6L6 18" stroke="${K}" stroke-width="2.800"/>`),
  arrow: S(`<path d="M12 19V6M6.500 11L12 5l5.500 6" stroke="${K}" stroke-width="2.800"/>`),
  check: S(`<path d="M5 12.500l4.500 4.500L19 7.500" stroke="#fff" stroke-width="3"/>`),
  undo: S(`<path d="M9 7L4.500 11.500 9 16" stroke="${K}" stroke-width="2.500"/><path d="M5 11.500h9a5 5 0 010 10h-2" stroke="${K}" stroke-width="2.500"/>`),
  sun: S(`<circle cx="12" cy="12" r="5" fill="#ffc531" stroke="#d99a00" stroke-width="1.500"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800" stroke="#d99a00" stroke-width="1.800"/>`),
  moon: S(`<path d="M19 14.500A8 8 0 019.500 5a8 8 0 109.500 9.500z" fill="#c9d6ff" stroke="#6a7ac9" stroke-width="1.500"/>`),
  shell: S(`<path d="M12 20c-6 0-9-4-9-8 0-5 4-8 9-8s9 3 9 8c0 4-3 8-9 8z" fill="#ffd9cf" stroke="#c9836f" stroke-width="1.500"/><path d="M12 20V7M12 20L6.500 9.500M12 20l5.500-10.500" stroke="#c9836f" stroke-width="1.300"/>`),
  wheel: S(`<circle cx="12" cy="12" r="8.500" stroke="${K}" stroke-width="2.600"/><circle cx="12" cy="12" r="2" fill="${K}"/><path d="M12 4v16M4 12h16M6.300 6.300l11.400 11.400M17.700 6.300L6.300 17.700" stroke="${K}" stroke-width="1.300"/>`),
  box: S(`<rect x="3.500" y="8" width="17" height="11" rx="2" fill="#dff3fb" stroke="${K}" stroke-width="1.700"/><path d="M3.500 11.500h17" stroke="${K}" stroke-width="1.700"/><path d="M8 8V6h8v2" stroke="${K}" stroke-width="1.700"/>`),
  umb: S(`<path d="M3 12a9 9 0 0118 0z" fill="#ff4f86" stroke="${K}" stroke-width="1.600"/><path d="M12 12v7.500a2 2 0 01-4 0" stroke="${K}" stroke-width="1.800"/>`),
  scoop: S(`<circle cx="9" cy="9" r="5.500" fill="#dfe6ec" stroke="${K}" stroke-width="1.700"/><path d="M13 13l7 7" stroke="${K}" stroke-width="2.800"/>`),
  bellk: S(`<path d="M5 17c1.500-1.500 2-3 2-6a5 5 0 0110 0c0 3 .5 4.500 2 6z" fill="#ffc531" stroke="${K}" stroke-width="1.700"/><circle cx="12" cy="19.800" r="1.700" fill="${K}"/>`),
  axek: S(`<path d="M6 20L16 7" stroke="#8a5a30" stroke-width="2.600"/><path d="M13 4.500c3-.5 6 1.500 7 5l-5 2.500z" fill="#cfd6dc" stroke="${K}" stroke-width="1.500"/>`),
  rod: S(`<path d="M4 20L19 4" stroke="#c9a24a" stroke-width="2.200"/><path d="M19 4v9" stroke="${K}" stroke-width="1.200"/><circle cx="19" cy="14.500" r="1.800" fill="#ff5c5c" stroke="${K}" stroke-width="1"/>`),
  food: S(`<path d="M4 13h16a8 8 0 01-16 0z" fill="#ffc531" stroke="${K}" stroke-width="1.700"/><path d="M8 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4" stroke="${K}" stroke-width="1.600"/>`),
  star: S(`<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z" fill="#ffc531" stroke="#d99a00" stroke-width="1.400"/>`),
  pot: S(`<path d="M4 10h16v6a4 4 0 01-4 4H8a4 4 0 01-4-4z" fill="#dfe6ec" stroke="${K}" stroke-width="1.700"/><path d="M2 10h20M9 6.500c0-1.500 1.500-1.500 1.500-3M13.500 6.500c0-1.500 1.500-1.500 1.500-3" stroke="${K}" stroke-width="1.600"/>`),
  paint: S(`<path d="M4 5h13v5H4z" fill="#ff4f86" stroke="${K}" stroke-width="1.700"/><path d="M17 7.500h3V13h-8v3" stroke="${K}" stroke-width="1.700"/><rect x="10.500" y="16" width="3" height="5" rx="1" fill="${K}"/>`),
  sound: S(`<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="${K}"/><path d="M15.500 9a4 4 0 010 6M18 6.500a7.500 7.500 0 010 11" stroke="${K}" stroke-width="1.800"/>`),
  note: S(`<path d="M9 18V5.500l10-2V16" stroke="${K}" stroke-width="2"/><circle cx="6.500" cy="18" r="2.600" fill="${K}"/><circle cx="16.500" cy="16" r="2.600" fill="${K}"/>`),
  eye: S(`<path d="M2.500 12c2.500-4.500 6-6.500 9.500-6.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12z" fill="#fff" stroke="${K}" stroke-width="1.700"/><circle cx="12" cy="12" r="3" fill="${K}"/>`),
  plus: S(`<path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="3"/>`),
};

let toastT = 0;
export function toast(text, good = false, ms = 2600) { const t = $('toast'); t.textContent = text; t.className = 'on' + (good ? ' good' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = good ? 'good' : '', ms); }
export function floatAt(x, y, text, cls = '') {
  const f = $('floats'); if (f.children.length > 14) f.firstChild.remove();
  const e = document.createElement('span'); e.className = 'fl ' + cls; e.textContent = text; e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.appendChild(e); setTimeout(() => e.remove(), 1300);
}
export function setPill(id, icon, text) { const e = $(id), h = IC[icon] + '<span>' + text + '</span>'; if (e._h !== h) { const first = e._h === undefined; e._h = h; e.innerHTML = h; if (!first) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } }
export function setHTML(id, h) { const e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; return true; } return false; }

// cones drawn on <canvas data-cone="van,cho|spr|1">
export function paintCones(root) {
  for (const c of root.querySelectorAll('canvas[data-cone]')) {
    const [sc, top, waffle, ghost] = c.dataset.cone.split('|'), scoops = sc ? sc.split(',') : [], r = Math.min(2, window.devicePixelRatio || 1) * 2, w = c.clientWidth || +c.getAttribute('width') || 54, h = c.clientHeight || +c.getAttribute('height') || 54;
    c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.scale(r, r);
    const n = Math.max(scoops.length, +c.dataset.n || 1), s = Math.min(w * 0.25, (h - 6) / (3.4 + n * 1.22 + 0.9));
    if (ghost) drawCone(x, w / 2, h - 3, s, ghost.split(','), null, +waffle || 0, true);
    drawCone(x, w / 2, h - 3, s, scoops, top || null, +waffle || 0);
  }
}
export const coneTag = (scoops, top, waffle, w, h, ghost, n) => `<canvas data-cone="${scoops.join(',')}|${top || ''}|${waffle || 0}|${ghost ? ghost.join(',') : ''}" ${n ? `data-n="${n}"` : ''} width="${w}" height="${h}" style="width:${w}px;height:${h}px"></canvas>`;

// one sheet at a time
let cur = null, onClose = null;
export function openSheet(id, close) { if (cur && cur !== id) closeSheet(true); cur = id; onClose = close || null; $(id).classList.add('on'); if (id === 'sheet') $('shade').classList.add('on'); }
export function closeSheet() { if (!cur) return; $(cur).classList.remove('on'); $('shade').classList.remove('on'); const f = onClose; cur = null; onClose = null; if (f) f(); }
export const sheetOpen = () => cur;
export function sheet(title, html, awn, money) { $('sheetT').textContent = title; $('sheet').style.setProperty('--awn', awn || 'var(--pink)'); const b = $('sheetB'), keep = b._t === title ? b.scrollTop : 0; b._t = title; b.innerHTML = html; b.scrollTop = keep; $('sheetM').hidden = money == null; if (money != null) $('sheetM').innerHTML = IC.coin + '<span>' + money + '</span>'; paintCones(b); }
export const lvlDots = (n, max) => `<span class="lvl">${Array.from({length: max}, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
