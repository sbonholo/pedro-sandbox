/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const state = page => page.evaluate(() => ({ on: TutorialKit.active(), step: TutorialKit.step(), g: __bp.G.state, alive: __bp.me.alive, y: +__bp.me.y.toFixed(1), dist: +__bp.me.stats.dist.toFixed(1), floor: __bp.me.ground && __bp.me.ground.piece.state, t: +__bp.M.t.toFixed(1) }));
/* push the stick (or the keys) towards the nearest floor that is not red, or just forward */
async function run(page, t, safe) {
  const d = await page.evaluate(safe => { const { M, me, cam } = __bp, cur = me.ground && me.ground.piece, p = [0, 0, 0]; let b = null, bd = 1e9;
    for (const n of M.nodes) { if (n.deck.state !== 'on' || n.deck === cur) continue; n.deck.top(n.lx, n.lz, p); if (Math.abs(p[1] - me.y) > 1.5) continue; const l = Math.hypot(p[0] - me.x, p[2] - me.z); if (l > 1.5 && l < bd) { bd = l; b = [p[0] - me.x, p[2] - me.z]; } }
    if (!b) b = [-Math.sin(cam.yaw), -Math.cos(cam.yaw)]; const l = Math.hypot(b[0], b[1]) || 1, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), x = b[0] / l, z = b[1] / l; return { mx: c * x - s * z, my: -s * x - c * z }; }, safe);
  if (t.size === 'desktop') { const k = []; if (d.my > .4) k.push('w'); if (d.my < -.4) k.push('s'); if (d.mx > .4) k.push('d'); if (d.mx < -.4) k.push('a'); for (const q of k) await page.keyboard.down(q); await page.waitForTimeout(500); for (const q of k) await page.keyboard.up(q); return; }
  const v = page.viewportSize(), x = v.width * .16, y = v.height * .74; await t.drag(x, y, x + d.mx * 60, y - d.my * 60, 120, 500);
}
const until = async (page, t, n, act) => { for (const a = Date.now(); Date.now() - a < 150000;) { const s = await state(page); if (!s.on || s.step !== n) break; await act(); } t.log(`step ${n}: ` + JSON.stringify(await state(page))); };
export default {
  name: 'Breakpoint', root: 'breakpoint', url: 'index.html?q=low', orient: 'both', walkAll: true, wait: 200000, settle: 3000,
  start: async page => { const play = page.locator('#menu [data-act=play]'); await play.waitFor(); await page.waitForFunction(() => window.__bp && __bp.G.state === 'menu' && !__bp.G.busy, null, { timeout: 200000 }); await play.click({ force: true }); await page.waitForFunction(() => __bp.G.state === 'intro' && __bp.G.introT > .5, null, { timeout: 200000 }); await page.keyboard.press('Enter'); await page.waitForFunction(() => __bp.G.state === 'play', null, { timeout: 200000 }); },
  steps: [
    (page, t) => until(page, t, 1, () => run(page, t)),
    (page, t) => until(page, t, 2, async () => { if (t.size === 'desktop') await t.key(' ', 200); else { const b = await page.locator('#tJump').boundingBox(); await t.tap(b.x + b.width / 2, b.y + b.height / 2); } await page.waitForTimeout(300); }),
    async (page, t) => { for (let i = 0; i < 40 && (await state(page)).floor !== 'warn'; i++) await page.waitForTimeout(200); await t.shot('3b-red-floor'); t.ok((await state(page)).floor === 'warn', 'the floor under the player turns red'); await until(page, t, 3, () => run(page, t)); }
  ],
  after: async (page, t) => { const s = await state(page); t.ok(s.g === 'play' && s.alive, 'the player is still in the match'); },
  replay: async page => { await page.waitForFunction(() => window.__bp && __bp.G.state === 'menu' && !__bp.G.busy, null, { timeout: 200000 }); await page.locator('#menu [data-arg=help]').click({ force: true }); await page.locator('[data-act=learn]').click({ force: true }); await page.waitForFunction(() => __bp.G.state === 'intro' && __bp.G.introT > .5, null, { timeout: 200000 }); await page.keyboard.press('Enter'); await page.waitForFunction(() => __bp.G.state === 'play', null, { timeout: 200000 }); },
  saves: { 'pedro.breakpoint.v1': { v: 1, name: 'Rookie', level: 3, xp: 120, rating: 0, body: 'balanced', ability: 'djump', stats: { matches: 5, wins: 1 }, pick: { mode: 'classic', arena: 'vertical' } } }
};
