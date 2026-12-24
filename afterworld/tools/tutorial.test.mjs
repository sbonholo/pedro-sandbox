// First-play tutorial, played with touch in a real browser (Afterworld). Runner: scripts/tutorial-test in sbonholo/formigo.
const pose = (p) => p.evaluate(() => { const g = afterworld, q = g.player.pos; return { x: q.x, z: q.z, yaw: g.cam.yaw, act: !!g.gather.target, step: TutorialKit.active() ? TutorialKit.step() : 0 }; });
// Pushes the stick towards a place, like a player would, a little at a time.
async function walk(page, t, to, until) {
  const v = page.viewportSize(), cx = v.width * 0.22, cy = v.height * 0.62;
  for (let i = 0; i < 70; i++) {
    const s = await pose(page); if (until(s)) return true;
    const dx = to.x - s.x, dz = to.z - s.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    const right = (dx * c - dz * n) / l, ahead = (-dx * n - dz * c) / l; // camera looks along (-sin, -cos)
    await t.drag(cx, cy, cx + right * 50, cy - ahead * 50, 120, 1500);
  }
  return false;
}
export default {
  name: 'Afterworld', root: 'afterworld', orient: 'both', wait: 60000, settle: 6000, locale: 'en-US',
  start: async (page) => { await page.locator('#tPlay').waitFor({ state: 'visible', timeout: 90000 }); await page.evaluate(() => afterworld.setQuality('low', true)); await page.locator('#tPlay').click(); await page.waitForTimeout(800); },
  steps: [
    (page, t) => walk(page, t, { x: 0, z: 72 }, (s) => s.step !== 1),
    async (page, t) => { const v = page.viewportSize(); await t.drag(v.width * 0.6, v.height * 0.5, v.width * 0.6 + 120, v.height * 0.5, 600); },
    async (page, t) => {
      const tree = await page.evaluate(() => { const p = afterworld.player.pos; return afterworld.flora.nodes.filter((n) => n.alive && ['pine', 'oak'].includes(n.kind)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).map((n) => ({ x: n.x, z: n.z }))[0]; });
      t.ok(await walk(page, t, tree, (s) => s.act), 'the player can walk to a tree'); await page.waitForTimeout(500); await t.shot('3b-at-the-tree');
      const b = await page.locator('#btnAct').boundingBox(); await t.drag(b.x + 39, b.y + 39, b.x + 40, b.y + 39, 100, 6000);
    },
  ],
  saves: { 'afterworld.save.v1': { v: 1, at: 1, world: true, settings: { quality: 'low', manual: true, sfx: true, music: true, sens: 1 }, look: {}, player: { x: 0, y: 6, z: 80, yaw: 3, energy: 90 }, cam: { yaw: 0, pitch: 0.3, dist: 7 }, inv: { wood: 7, stone: 2 }, tasks: { i: 0, s: { wood: 7, stone: 2, crystal: 0, berries: 0, placed: {} } } } },
  after: async (page, t) => t.ok(await page.evaluate(() => afterworld.state === 'play' && !afterworld.paused && !document.querySelector('.toast')), 'the game goes on, with no other tip on top'),
  replay: async (page) => { await page.locator('#tHelp').click(); await page.locator('#sheetBody button', { hasText: 'Play the tutorial' }).click(); },
};
