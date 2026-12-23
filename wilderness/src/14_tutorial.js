// ===================== FIRST-PLAY TUTORIAL =====================
// Move, gather, craft the first axe: three steps, played for real. The bubbles come from 00_tutorial-kit.js.
const TK = window.TutorialKit, TUT_KEY = 'wee_tutorial', TUT = { t0: 0 };
TK.init({ key: TUT_KEY, lang: 'en', sfx: k => sfx(k === 'done' ? 'chime' : 'pickup'), theme: { font: '"Trebuchet MS","Segoe UI",system-ui,sans-serif', bg: '#fff', ink: '#141a3d', accent: '#ff4757', on: '#fff', line: '3px solid #141a3d', radius: '14px' } });
// nothing can hurt a new player in the first minutes of the tutorial
function tutSafe() { return TK.active() && G.realTime - TUT.t0 < 240; }
function tutNeeds() { return ['stick', 'stone', 'fiber'].filter(id => count(id) < 2); }
function tutSpot(o) { _v1.set(o.x, o.y + .3, o.z).project(G.camera); return _v1.z > 1 ? null : { x: (_v1.x + 1) / 2 * innerWidth - 26, y: (1 - _v1.y) / 2 * innerHeight - 26, w: 52, h: 52, box: 1 }; }
// called when a game starts; a player who had a save before is marked as seen when the menu opens
function startTutorial() {
  if (TK.seen() || TK.active()) return;
  try { if (!localStorage.getItem(TUT_KEY)) localStorage.setItem(TUT_KEY, 'p0'); } catch (e) { }
  const t = G.isTouch, x0 = PL.pos.x, z0 = PL.pos.z, side = 'top', playing = () => G.mode === 'play' && !G.paused && !PL.dead && !$('banner').classList.contains('on');
  const gap = innerWidth > innerHeight ? 66 : 182;
  const inView = p => !!p && p.x > 8 && p.x < innerWidth - 60 && p.y > 60 && p.y < innerHeight - 60;
  const next = () => { const need = tutNeeds(); let best = null, bd = 1e9; for (const o of RES.pickups) { if (!o.alive || !need.includes(o.item)) continue; let d = Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z); if (d > 60 || d > bd) continue; if (!inView(tutSpot(o))) d += 8; if (d < bd) { bd = d; best = o; } } return best; };
  const steps = [
    { side, gap, wait: 15, gesture: 'drag', text: t ? 'Left thumb walks. Right thumb looks around.' : 'Walk with W A S D. Look with the mouse.', ready: () => playing() && !G.panelOpen, done: () => Math.hypot(PL.pos.x - x0, PL.pos.z - z0) > 3, at: () => t ? { x: innerWidth * .22, y: innerHeight * .7, w: 0, h: 0 } : null },
    { side, gap, wait: 45, text: (t ? 'Go to the sticks, stones and fibre. Tap E to pick up.' : 'Go to the sticks, stones and fibre. Press E to pick up.'), ready: () => playing() && !G.panelOpen, done: () => G.world.quest > 0 || !tutNeeds().length,
      at() { const o = INTER.target; if (t && o && o.kind === 'pickup' && tutNeeds().includes(o.item)) return $('tAct'); const n = next(); if (!n) return null; const p = tutSpot(n); if (inView(p)) return p;
        // the thing is behind the player: turn the view to it, unless the player is looking around
        if (CAM.lookT > 1) CAM.yaw = dampAngle(CAM.yaw, Math.atan2(n.x - PL.pos.x, n.z - PL.pos.z), 2, 1 / 60); return null; } },
    { get side() { return G.panelOpen ? 'bottom' : side; }, get gap() { return G.panelOpen ? 24 : gap; }, wait: 30, text: t ? 'Open your BAG and craft a stone axe.' : 'Press Tab to open your bag. Craft a stone axe.', ready: () => playing() && (!G.panelOpen || G.panelOpen === 'inv'), done: () => hasTool('axe'),
      at: () => G.panelOpen === 'inv' ? document.querySelector(PANEL.tab === 'craft' ? '#pnl [data-craft="0"]' : '#pnl [data-tab="craft"]') : t ? $('tBag') : null }
  ];
  TUT.t0 = G.realTime; document.body.classList.add('tut');
  TK.run(steps, { onDone() { document.body.classList.remove('tut'); updateObjective(); } });
}
