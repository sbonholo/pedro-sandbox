import { $, el, loop, clamp, lerp, rand, damp, store, boot, toast, modal, I, beep, noise, sfx, chord, soundBtn } from './kit.js';
import { W, H, PW, PH, DT, initLevel, step } from './sim.js';
import { LEVELS } from './levels.js';

const save = store('pedro-trust-nothing', { max: 1, cur: 1, deaths: 0, per: {}, wins: 0 });
const PAL = [
  { a: '#ffb07c', b: '#ff7e8a', h1: '#e8647f', h2: '#b8456f', g: '#3d2352', top: '#7a4a8c', sun: '#fff1c9' },
  { a: '#8fe6d6', b: '#3aa6b9', h1: '#2f8fa3', h2: '#226f86', g: '#143548', top: '#2a6a86', sun: '#eafff9' },
  { a: '#d2c2ff', b: '#8f7be8', h1: '#7a63d6', h2: '#5d48b8', g: '#2a1f5c', top: '#4a3a9a', sun: '#fff0ff' },
  { a: '#ffe69a', b: '#ffb347', h1: '#f08a3c', h2: '#d96a2b', g: '#5a2a1a', top: '#92502c', sun: '#fffbe0' },
];
const cv = $('#cv'), ctx = cv.getContext('2d');
let vw = 1, vh = 1, dpr = 1, sc = 1, ox = 0, oy = 0, viewW = W, camX = 0;
let state = 'menu', li = 0, L = LEVELS[0], st = initLevel(L), acc = 0, shake = 0, deadT = 0, winT = 0, iris = 1, irisDir = 0, irisAt = [240, 135], lvDeaths = 0, squash = 0, blink = 0, runT = 0, tNow = 0, runTime = 0;
const parts = [], trail = [], pops = {}, inp = { l: 0, r: 0, j: 0 }, keys = {};
const ui = { lvl: $('#lvl'), deaths: $('#deaths'), hint: $('#btn-hint'), menu: $('#btn-menu'), home: $('#home'), hometop: $('#home-top'), pad: $('#pad'), stats: $('#stats') };
ui.menu.innerHTML = I.map; $('#p-l').innerHTML = I.left; $('#p-r').innerHTML = I.right; soundBtn($('#snd'));

function resize() {
  vw = innerWidth || 1; vh = innerHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  const land = vw > vh * 1.15, padH = 130, topH = 72;
  sc = land ? Math.min(vw / W, vh / H) : Math.max(vw / W, Math.min((vh - padH - topH) / H, (vh * 0.5) / H));
  viewW = Math.min(W, vw / sc); ox = (vw - viewW * sc) / 2; oy = land ? (vh - H * sc) / 2 : Math.max(topH, topH + (vh - padH - topH - H * sc) * 0.4);
}
addEventListener('resize', resize); resize();

function hud() {
  const menu = state === 'menu'; ui.home.hidden = ui.hometop.hidden = !menu; ui.pad.hidden = ui.lvl.hidden = ui.deaths.hidden = ui.menu.hidden = menu;
  ui.lvl.textContent = `Level ${li + 1}/${LEVELS.length}`; ui.deaths.textContent = `Oops: ${save.deaths}`; ui.hint.hidden = menu || lvDeaths < 4;
  if (menu) { $('#btn-play').textContent = save.cur > 1 ? `Continue level ${save.cur}` : 'Play'; ui.stats.textContent = save.wins ? `Finished ${save.wins} time${save.wins > 1 ? 's' : ''}. Total oops: ${save.deaths}` : 'Arrow keys or the buttons to move. Space to jump.'; }
}
function load(i, fresh) {
  li = clamp(i, 0, LEVELS.length - 1); L = LEVELS[li]; st = initLevel(L); acc = 0; parts.length = 0; trail.length = 0; for (const k in pops) delete pops[k]; deadT = winT = 0; squash = 0;
  if (fresh) { lvDeaths = 0; save.cur = li + 1; save.save(); }
  iris = 0; irisDir = 1; irisAt = [st.p.x + PW / 2, st.p.y + PH / 2]; camX = clamp(st.p.x + PW / 2 - viewW / 2 + viewW * 0.12, 0, W - viewW); hud();
}
function start(i) { state = 'play'; load(i, true); sfx.win(); runTime = 0; }
function burst(x, y, n, cols, sp = 160, life = 0.7, size = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: life * (0.5 + Math.random() * 0.7), max: life, s: size * (0.5 + Math.random()), c: cols[(Math.random() * cols.length) | 0], r: Math.random() * 6 }); } }
function events() {
  for (const e of st.ev) {
    if (e === 'jump') { beep(420, 0.12, 'square', 0.05, 380); burst(st.p.x + PW / 2, st.p.y + (st.g > 0 ? PH : 0), 4, ['#fff8e7'], 50, 0.35, 3); }
    else if (e === 'land') { noise(0.06, 0.1, 500); squash = 1; burst(st.p.x + PW / 2, st.p.y + (st.g > 0 ? PH : 0), 5, ['#fff8e7'], 60, 0.3, 3); }
    else if (e === 'trig') beep(240, 0.05, 'square', 0.04);
    else if (e.startsWith('show:')) { pops[e.slice(5)] = st.t; beep(700, 0.07, 'sawtooth', 0.06, 500); }
    else if (e === 'shake') { shake = 0.5; noise(0.3, 0.3, 240); }
    else if (e === 'flip') { noise(0.3, 0.12, 2000); beep(300, 0.3, 'sine', 0.08, 500); }
    else if (e === 'rev') { beep(500, 0.25, 'sawtooth', 0.06, -300); shake = 0.25; }
    else if (e === 'tp' || e === 'move') beep(880, 0.08, 'triangle', 0.05, -300);
  }
}
function die() {
  state = 'dead'; deadT = 0.55; shake = 0.6; save.deaths++; lvDeaths++; save.save(); noise(0.25, 0.25, 900); beep(220, 0.3, 'sawtooth', 0.09, -150);
  burst(st.p.x + PW / 2, st.p.y + PH / 2, 26, ['#fff8e7', '#ffd23f', '#ff7e8a'], 220, 0.8, 5); hud();
}
function winLevel() {
  state = 'win'; winT = 0.9; chord([523, 659, 784, 1047], 0.25); burst(st.door.x + 9, st.door.y + 10, 34, ['#ffd23f', '#fff8e7', '#7fe0d0', '#ff7e8a', '#c9b6ff'], 200, 1, 4);
  const best = save.per[li + 1]; if (best === undefined || lvDeaths < best) save.per[li + 1] = lvDeaths; save.max = Math.max(save.max, Math.min(LEVELS.length, li + 2)); save.save();
}
function finish() {
  state = 'end'; save.wins++; save.cur = 1; save.save(); hud();
  const m = modal(`<h2>You escaped!</h2><p>All ${LEVELS.length} doors. Total oops this run: <b>${runDeaths()}</b>.</p><p>Can you do it with fewer?</p><div class="row"><button class="btn big green" id="again">Play again</button></div><div class="row"><button class="btn alt" id="home-b">Home</button></div>`);
  $('#again', m).onclick = () => { m.close(); start(0); }; $('#home-b', m).onclick = () => { m.close(); state = 'menu'; load(0); hud(); };
}
const runDeaths = () => LEVELS.reduce((s, _, i) => s + (save.per[i + 1] || 0), 0);
function levels() {
  sfx.tap(); const m = modal(`<h2>Levels</h2><div class="lv">${LEVELS.map((_, i) => `<button data-i="${i}" class="${save.per[i + 1] !== undefined ? 'done' : ''}" ${i + 1 > save.max ? 'disabled' : ''}>${i + 1}${save.per[i + 1] !== undefined ? `<small>${save.per[i + 1]} oops</small>` : ''}</button>`).join('')}</div><div class="row"><button class="btn alt" id="close">Back</button><button class="btn alt" id="home-b">Home</button></div>`);
  m.querySelectorAll('.lv button').forEach((b) => { b.onclick = () => { m.close(); start(+b.dataset.i); }; }); $('#close', m).onclick = () => m.close(); $('#home-b', m).onclick = () => { m.close(); state = 'menu'; load(0); hud(); };
}

// ---------- input ----------
const kmap = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'j', w: 'j', W: 'j', ' ': 'j' };
addEventListener('keydown', (e) => { const k = kmap[e.key]; if (k) { keys[k] = 1; e.preventDefault(); } if (e.key === 'Enter' && state === 'menu' && !$('.modal')) start(save.cur - 1); if ((e.key === 'r' || e.key === 'R') && state === 'play') load(li); });
addEventListener('keyup', (e) => { const k = kmap[e.key]; if (k) keys[k] = 0; });
addEventListener('blur', () => { keys.l = keys.r = keys.j = 0; inp.l = inp.r = inp.j = 0; });
[['#p-l', 'l'], ['#p-r', 'r'], ['#p-j', 'j']].forEach(([s, k]) => { const b = $(s), on = (e) => { e.preventDefault(); inp[k] = 1; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }, off = () => { inp[k] = 0; b.classList.remove('down'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
$('#btn-play').onclick = () => start(save.cur - 1); $('#btn-levels').onclick = levels; ui.menu.onclick = levels; ui.hint.onclick = () => { sfx.tap(); toast(L.hint, 5000); };

// ---------- drawing ----------
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function drawWorld(t) {
  const P = PAL[li % 4], g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.a); g.addColorStop(1, P.b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = P.sun; ctx.globalAlpha = 0.25; const sunX = camX + viewW * 0.76; ctx.beginPath(); ctx.arc(sunX, 78, 46, 0, 6.3); ctx.fill(); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(sunX, 78, 28, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
  const px = camX;
  for (const [col, base, amp, f, par] of [[P.h1, 150, 22, 0.021, 0.5], [P.h2, 178, 16, 0.034, 1]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) { const xx = x - px * (1 - par * 0.35); ctx.lineTo(x, base + Math.sin(xx * f + li) * amp + Math.sin(xx * f * 2.7 + li * 2) * amp * 0.35); } ctx.lineTo(W, H); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const x = (hash(i + li * 9) * W + t * (4 + i % 3 * 3)) % W, y = hash(i * 3.3 + 1) * 170 + Math.sin(t * 0.7 + i) * 6; ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2 + i); ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.5, 0, 6.3); ctx.fill(); } ctx.globalAlpha = 1;
  // door
  const d = st.door; if (!d.off) { const gl = ctx.createRadialGradient(d.x + 9, d.y + 13, 2, d.x + 9, d.y + 13, 34); gl.addColorStop(0, 'rgba(255,240,170,.7)'); gl.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = gl; ctx.fillRect(d.x - 26, d.y - 22, 70, 70); const s = state === 'win' ? 1 + (0.9 - winT) * 0.25 : 1 + Math.sin(t * 4) * 0.02; ctx.save(); ctx.translate(d.x + 9, d.y + 26); ctx.scale(s, s); ctx.fillStyle = '#8a4a14'; rr(-10, -27, 20, 27, [9, 9, 0, 0]); ctx.fill(); ctx.fillStyle = '#ffd23f'; rr(-8, -25, 16, 25, [8, 8, 0, 0]); ctx.fill(); ctx.fillStyle = '#fff3b0'; rr(-6, -23, 5, 21, [5, 2, 0, 0]); ctx.fill(); ctx.fillStyle = '#8a4a14'; ctx.beginPath(); ctx.arc(4, -11, 1.8, 0, 6.3); ctx.fill(); ctx.restore(); }
  // solids
  for (const id of st.order) {
    const o = st.o[id]; if (o.off) continue;
    if (o.k === 'solid') {
      if (o.hid) { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.globalAlpha = Math.max(0, Math.sin(t * 3 + i * 1.9)) * 0.5; ctx.fillRect(o.x + 4 + i * (o.w - 8) / 5, o.y + 1 + (i % 2), 1.5, 1.5); } ctx.globalAlpha = 1; continue; }
      const thin = o.h <= 14; ctx.fillStyle = P.g; rr(o.x, o.y, o.w, o.h, thin ? 4 : 2); ctx.fill();
      const ceil = o.y < 60 && o.h > 20 && o.y + o.h < 120; ctx.fillStyle = P.top; if (ceil) ctx.fillRect(o.x, o.y + o.h - 5, o.w, 5); else rr(o.x, o.y, o.w, thin ? o.h - 3 : 5, thin ? 4 : [2, 2, 0, 0]), ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(o.x + 2, ceil ? o.y + o.h - 1.5 : o.y + 0.5, o.w - 4, 1);
      if (!thin && !o.fake) { ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let x = o.x + 9; x < o.x + o.w - 6; x += 23) { const hh = hash(x * 0.37 + o.y); ctx.fillRect(x + hh * 8, (ceil ? o.y + 6 : o.y + 11) + hh * 12, 5 + hh * 5, 1.5); ctx.fillRect(x + 6 - hh * 5, (ceil ? o.y + 16 : o.y + 24) + hh * 9, 3 + hh * 3, 1.5); } }
    } else {
      const k = pops[id] !== undefined ? clamp((st.t - pops[id]) / 0.12, 0, 1) : 1, e = k < 1 ? k * (1.6 - 0.6 * k) : 1; ctx.fillStyle = '#fff6e0';
      if (o.dir === 'right') { const n = Math.max(1, Math.round(o.h / 11)), hh = o.h / n; ctx.fillStyle = '#5a2a4a'; ctx.fillRect(o.x - 400, o.y, 404, o.h); ctx.fillStyle = '#fff6e0'; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(o.x + 2, o.y + i * hh); ctx.lineTo(o.x + o.w + Math.sin(t * 20 + i) * 1.5, o.y + i * hh + hh / 2); ctx.lineTo(o.x + 2, o.y + (i + 1) * hh); ctx.fill(); } }
      else { const n = Math.max(1, Math.round(o.w / 7)), ww = o.w / n, up = o.dir === 'up', by = up ? o.y + o.h : o.y, ty = up ? o.y + o.h - o.h * e : o.y + o.h * e; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(o.x + i * ww, by); ctx.lineTo(o.x + i * ww + ww / 2, ty); ctx.lineTo(o.x + (i + 1) * ww, by); ctx.fill(); } ctx.fillStyle = 'rgba(90,42,74,.35)'; ctx.fillRect(o.x, up ? by - 2 : by, o.w, 2); }
    }
  }
  // trail + player
  const p = st.p;
  for (let i = 0; i < trail.length; i++) { const q = trail[i]; ctx.globalAlpha = (i / trail.length) * 0.25; ctx.fillStyle = '#fff8e7'; rr(q[0] + 2, q[1] + 2, PW - 4, PH - 4, 3); ctx.fill(); } ctx.globalAlpha = 1;
  if (state !== 'dead') {
    const air = !p.on, sy0 = air ? 1 + Math.min(0.28, Math.abs(p.vy) / 1500) : 1 - squash * 0.28 + Math.sin(runT * 18) * 0.04 * Math.min(1, Math.abs(p.vx) / 60), ws = state === 'win' ? Math.max(0, winT / 0.9) : 1, sy = sy0 * ws, sx = (1 / sy0) * ws;
    ctx.save(); const cx = state === 'win' ? lerp(st.door.x + 9, p.x + PW / 2, ws) : p.x + PW / 2, fy = st.g > 0 ? p.y + PH : p.y; ctx.translate(cx, fy); ctx.scale(sx, sy * st.g); if (state === 'win') ctx.rotate((1 - ws) * 5);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 8, 2, 0, 0, 6.3); if (p.on) ctx.fill();
    ctx.fillStyle = st.rev ? '#e2c9ff' : '#fff8e7'; rr(-PW / 2, -PH, PW, PH, 4); ctx.fill(); ctx.fillStyle = st.rev ? '#c9a6f5' : '#ffe2b8'; rr(-PW / 2, -5, PW, 5, [0, 0, 4, 4]); ctx.fill();
    const ex = p.face * 1.8 + clamp(p.vx / 80, -1, 1), ey = -11.5 + clamp((p.vy * st.g) / 300, -1.5, 1.5); ctx.fillStyle = '#2a1838';
    if (blink > 0.12) { ctx.beginPath(); ctx.arc(-2.6 + ex, ey, 1.7, 0, 6.3); ctx.arc(2.9 + ex, ey, 1.7, 0, 6.3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-3 + ex, ey - 1.2, 0.9, 0.9); ctx.fillRect(2.5 + ex, ey - 1.2, 0.9, 0.9); } else { ctx.fillRect(-4.2 + ex, ey, 3.2, 1); ctx.fillRect(1.3 + ex, ey, 3.2, 1); }
    ctx.restore();
    if (st.rev) { ctx.fillStyle = '#fff'; ctx.font = '900 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', p.x + PW / 2, (st.g > 0 ? p.y - 5 : p.y + PH + 13) + Math.sin(t * 6) * 1.5); }
  }
  for (const q of parts) { ctx.globalAlpha = clamp(q.life / q.max * 1.6, 0, 1); ctx.fillStyle = q.c; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); ctx.restore(); } ctx.globalAlpha = 1;
  if (L.dark && state !== 'menu') { const cx = p.x + PW / 2, cy = p.y + PH / 2, dg = ctx.createRadialGradient(cx, cy, 16, cx, cy, 78); dg.addColorStop(0, 'rgba(10,6,20,0)'); dg.addColorStop(1, 'rgba(10,6,20,.97)'); ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H); const d2 = st.door; ctx.fillStyle = 'rgba(255,210,63,.9)'; ctx.beginPath(); ctx.arc(d2.x + 9, d2.y + 13, 3 + Math.sin(t * 4), 0, 6.3); ctx.fill(); }
  const sa = st.t - st.sayT; if (st.say && sa < 1.8) { const k = Math.min(1, sa / 0.15), a = sa > 1.4 ? (1.8 - sa) / 0.4 : 1; ctx.globalAlpha = a; ctx.font = `900 ${18 * (0.6 + 0.4 * k)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(42,24,56,.85)'; ctx.strokeText(st.say, camX + viewW / 2, 92); ctx.fillStyle = '#fff'; ctx.fillText(st.say, camX + viewW / 2, 92); ctx.globalAlpha = 1; }
  if (state !== 'menu') { ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(42,24,56,.55)'; ctx.fillText(`${li + 1}. ${L.name}`, camX + 9, 15.5); ctx.fillStyle = '#fff'; ctx.fillText(`${li + 1}. ${L.name}`, camX + 8, 15); }
  if (iris < 1) { const R = iris * iris * 330; ctx.fillStyle = '#21142f'; ctx.beginPath(); ctx.rect(-20, -20, W + 40, H + 40); ctx.arc(irisAt[0], irisAt[1], Math.max(0.01, R), 0, 6.3, true); ctx.fill(); }
}
function frame(dt, t) {
  tNow = t; blink = (blink + dt) % 3.2; squash = Math.max(0, squash - dt * 7); shake = Math.max(0, shake - dt * 1.8);
  if (irisDir) { iris = clamp(iris + irisDir * dt * 2.6, 0, 1); if (iris >= 1 || iris <= 0) irisDir = 0; }
  if (state === 'play' && iris > 0.35) {
    acc = Math.min(0.1, acc + dt); runTime += dt; const x = ((inp.r || keys.r) ? 1 : 0) - ((inp.l || keys.l) ? 1 : 0), j = inp.j || keys.j ? 1 : 0;
    while (acc >= DT && !st.dead && !st.won) { step(st, L, { x, j }); acc -= DT; events(); }
    if (Math.abs(st.p.vx) > 30 && st.p.on) runT += dt; if (Math.abs(st.p.vx) > 90 || Math.abs(st.p.vy) > 220) { trail.push([st.p.x, st.p.y]); if (trail.length > 7) trail.shift(); } else if (trail.length) trail.shift();
    if (st.dead) die(); else if (st.won) winLevel();
  } else if (state === 'dead') { deadT -= dt; if (deadT <= 0) { state = 'play'; load(li); } }
  else if (state === 'win') { winT -= dt; if (winT <= 0.3 && !irisDir && iris === 1) { irisAt = [st.door.x + 9, st.door.y + 13]; irisDir = -1; } if (winT <= 0) { if (li + 1 >= LEVELS.length) finish(); else { state = 'play'; load(li + 1, true); } } }
  else if (state === 'menu') { st.p.y = 202 - Math.abs(Math.sin(t * 3)) * 10; st.p.on = 0; st.p.vy = Math.cos(t * 3) * 100; }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 6; if (q.life <= 0) parts.splice(i, 1); }
  { const tx = st.p.x + PW / 2 - viewW / 2 + st.p.face * viewW * 0.12; camX = state === 'menu' ? 0 : damp(camX, clamp(tx, 0, W - viewW), 5, dt); }
  // paint
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const bg = ctx.createLinearGradient(0, 0, 0, vh); bg.addColorStop(0, '#2b1a3f'); bg.addColorStop(1, '#170e24'); ctx.fillStyle = bg; ctx.fillRect(0, 0, vw, vh);
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { ctx.globalAlpha = 0.04 + 0.03 * Math.sin(t * 0.6 + i); ctx.beginPath(); ctx.arc(hash(i + 3) * vw, (hash(i * 2.7) * vh + t * (6 + i)) % (vh + 80) - 40, 14 + hash(i * 5.1) * 30, 0, 6.3); ctx.fill(); } ctx.globalAlpha = 1;
  const sx = Math.sin(t * 71) * shake * 6, sy = Math.cos(t * 59) * shake * 6;
  ctx.save(); ctx.translate(ox + sx, oy + sy); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = '#000'; const rad = viewW < W ? 0 : 14; rr(0, 0, viewW * sc, H * sc, rad); ctx.fill(); ctx.shadowColor = 'transparent';
  rr(0, 0, viewW * sc, H * sc, rad); ctx.clip(); ctx.scale(sc, sc); ctx.translate(-camX, 0); drawWorld(t); ctx.restore();
}
boot(() => { hud(); loop(frame); });
window.__g = { save, start, get st() { return st; }, get state() { return state; }, get li() { return li; }, inp, keys };
