// Crosshair: moves with your shots, shows ammo and reload around it, and changes when you are on a target
export const STYLES = ['Reactor', 'Classic', 'Circle', 'Sniper', 'Dot'], COLORS = ['#e9fbff', '#4dff88', '#35e0ff', '#ffe14a', '#ff5ad0'];
export function makeCross(cv) {
  const x = cv.getContext('2d'); let S = 0, dpr = 1; const st = { gap: 8, on: 0, crit: 0, hit: 0, hitC: 0, kill: 0, hurt: [] };
  const size = () => { dpr = Math.min(3, devicePixelRatio || 1); S = 260; cv.width = cv.height = S * dpr; }; size(); addEventListener('resize', size);
  st.draw = (o, dt) => { // o: style,color,scale,spread,ammo,max,reload,nova,target(0,1,2),hidden
    const k = 1 - Math.exp(-dt * 20); st.gap += (o.spread - st.gap) * k; st.on += ((o.target ? 1 : 0) - st.on) * k; st.crit += ((o.target === 2 ? 1 : 0) - st.crit) * k; st.hit = Math.max(0, st.hit - dt * 5); st.kill = Math.max(0, st.kill - dt * 2.8);
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S); if (o.hidden) return; x.translate(S / 2, S / 2); const sc = o.scale; x.lineCap = 'round';
    const col = st.crit > .5 ? '#ffc93a' : st.on > .5 ? '#ff4b33' : o.color, g = st.gap * (1 - .28 * st.crit) * sc;
    const line = (f, w, c = col, a = 1) => { x.globalAlpha = a * .55; x.strokeStyle = '#000'; x.lineWidth = w + 2.4; x.beginPath(); f(); x.stroke(); x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); f(); x.stroke(); x.globalAlpha = 1; };
    const dot = r => { x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(0, 0, r + 1.3, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    const tick = (a, r0, r1, w) => line(() => { x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }, w), H = Math.PI / 2;
    if (o.style === 0) { dot(1.7 * sc); for (let i = 0; i < 3; i++) { const a = -H + i * H * 4 / 3 + st.crit * H / 1.5; line(() => x.arc(0, 0, g + 10 * sc, a - .74, a + .74), 2.6 * sc); tick(a + H * 2 / 3, g + 7 * sc, g + 14 * sc, 2.6 * sc); } }
    else if (o.style === 1) { dot(1.4 * sc); for (let i = 0; i < 4; i++) tick(i * H, g + 2 * sc, g + 11 * sc, 2.4 * sc); }
    else if (o.style === 2) { dot(1.7 * sc); line(() => x.arc(0, 0, g + 9 * sc, 0, 7), 2 * sc); }
    else if (o.style === 3) { dot(1.1 * sc); for (let i = 0; i < 4; i++) { tick(i * H, g + 3 * sc, g + 24 * sc, 1.2 * sc); tick(i * H, g + 14 * sc, g + 24 * sc, 3 * sc); } }
    else dot(3 * sc);
    // ammo arc, or the reload sweep
    const R = 48 * sc, a0 = Math.PI * .28, a1 = Math.PI * .72, f = o.ammo / o.max; if (o.reload >= 0) { line(() => x.arc(0, 0, 30 * sc, -H, -H + Math.PI * 2 * Math.max(.02, o.reload)), 3 * sc, '#ffffff', .95); } else { line(() => x.arc(0, 0, R, a0, a1), 2.4, '#ffffff', .16); if (f > 0) line(() => x.arc(0, 0, R, a1 - (a1 - a0) * f, a1), 2.8, f < .26 ? '#ff4b33' : o.color, .85); }
    if (o.nova >= 1) { x.save(); x.translate(0, -R); x.rotate(H / 2); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(-5, -5, 10, 10); x.fillStyle = '#c58bff'; x.fillRect(-3.4, -3.4, 6.8, 6.8); x.restore(); }
    if (st.hit > 0) for (let i = 0; i < 4; i++) { const a = H / 2 + i * H, r = (12 + (1 - st.hit) * 6 + (st.hitC ? 3 : 0)) * sc; x.globalAlpha = st.hit; line(() => { x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * (r + 9 * sc), Math.sin(a) * (r + 9 * sc)); }, (st.hitC ? 3.4 : 2.4) * sc, st.hitC ? '#ffc93a' : '#ffffff', st.hit); }
    if (st.kill > 0) { const e = 1 - st.kill, r = (16 + e * 26) * sc; for (let i = 0; i < 4; i++) { const a = H / 2 + i * H; line(() => { x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * (r + 13 * sc * st.kill), Math.sin(a) * (r + 13 * sc * st.kill)); }, 4 * sc, '#ff3b22', st.kill); } }
    st.hurt = st.hurt.filter(h => (h.t -= dt) > 0); for (const h of st.hurt) { const a = h.a() - H; line(() => x.arc(0, 0, 92, a - .3, a + .3), 7, '#ff2f1c', Math.min(1, h.t)); } };
  return st;
}
