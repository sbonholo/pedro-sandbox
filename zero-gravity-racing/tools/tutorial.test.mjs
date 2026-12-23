const see = (page, f) => page.evaluate(f);
const press = async (page, t, sel, ms) => { const b = await page.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await t.drag(x, y, x + 1, y, 60, ms); };
const bubble = () => { const v = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v'); return !!v && getComputedStyle(v).visibility === 'visible'; };
const booted = page => page.waitForFunction(() => window.__zg && document.getElementById('loading').hidden, null, { timeout: 90000 });
export default {
  name: 'Zero Gravity Racing', root: 'zero-gravity-racing', url: 'index.html?q=low', orient: 'landscape', wait: 90000, settle: 3000,
  /* The pictures are drawn in software here: a small canvas and, on the extra sizes, a countdown that is stepped through keep it quick enough. */
  start: async (page, t) => { await booted(page); await see(page, () => { __zg.perf.scale = innerWidth > 900 ? .2 : .4; dispatchEvent(new Event('resize')); }); await page.locator('#mRace').click(); if (t.size !== 'phone') { await see(page, () => __zg.step(4.6, 1 / 30)); await page.waitForFunction(bubble, null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(3000); } },
  steps: [
    async (page, t) => { for (let i = 0; i < 12 && await see(page, () => TutorialKit.step() === 1); i++) { await press(page, t, i % 2 ? '#tL' : '#tR', 500); await page.waitForTimeout(500); } },
    async (page, t) => { await t.key('Escape'); await page.waitForTimeout(600); t.ok(await see(page, () => __zg.G.state === 'paused') && !await see(page, bubble), 'pausing the race hides the bubble'); await t.shot('2b-paused'); await t.key('Escape'); await page.waitForTimeout(600); t.ok(await see(page, () => __zg.G.state === 'race'), 'the race goes on after the pause');
      for (let i = 0; i < 6 && await see(page, () => TutorialKit.step() === 2); i++) { await press(page, t, '#tBoost', 1500); await page.waitForTimeout(400); } },
    async (page, t) => { /* steer to the next pad with the real buttons */
      await see(page, () => { const el = i => document.getElementById(i), fire = (e, n) => e.dispatchEvent(new PointerEvent(n, { pointerId: 78, pointerType: 'touch', bubbles: true, cancelable: true })); let side = 0; const steer = d => { if (d === side) return; if (side) fire(el(side > 0 ? 'tR' : 'tL'), 'pointerup'); if (d) fire(el(d > 0 ? 'tR' : 'tL'), 'pointerdown'); side = d; };
        const tick = () => { if (!TutorialKit.active()) return steer(0); requestAnimationFrame(tick); const { sim, td } = __zg, p = sim.player; let q = null, near = 1e9; for (const z of td.feat.pads) { const d = td.delta(z.s0, p.s); if (d > 0 && d < near) { near = d; q = z; } } const e = (q.d0 + q.d1) / 2 - p.d - p.v * Math.sin(p.vphi) * .35; steer(Math.abs(e) < 1 ? 0 : Math.sign(e)); }; tick(); });
      for (let i = 0; i < 8 && await see(page, () => TutorialKit.active()); i++) { await t.shot('3b-' + i); await page.waitForTimeout(1200); } }
  ],
  saves: { 'pedro.zero-gravity-racing.v1': { settings: { quality: 'low', sound: true, music: true, autoGas: true, difficulty: 'normal', track: 'highway', laps: 3 }, look: { design: 1, paint: 2, engine: 0 }, records: { boards: { highway_race_normal_3: [{ t: 214.3, at: '2026-12-10' }] }, lap: { highway: 68.2 }, splits: { highway: [17.1, 34.4, 51.2] } }, stats: { races: 2, wins: 0, podiums: 1 } } },
  patch: { 'src/main.js': s => s.replace('Math.max(0.5, Math.min(devicePixelRatio', 'Math.max(0.2, Math.min(devicePixelRatio') },
  after: async (page, t) => { t.ok(await see(page, () => ['race', 'countdown', 'finished'].includes(__zg.G.state)), 'the race goes on'); t.ok(await see(page, () => !document.body.classList.contains('tut')), 'race messages are back in their place'); },
  replay: async page => { await booted(page); await page.locator('#mHelp').click(); await page.locator('#hTut').scrollIntoViewIfNeeded(); await page.locator('#hTut').click(); }
};
