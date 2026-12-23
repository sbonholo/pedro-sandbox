/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const st = page => page.evaluate(() => { const { G, hazards, LANES, R } = __msr, h = hazards.filter(h => h.active && h.d > G.d - 1).sort((a, b) => a.d - b.d)[0]; return { step: TutorialKit.step(), th: G.theta, state: G.state, shields: G.shields, d: Math.round(G.d), h: h && { th: h.th, dd: h.d - G.d, r: h.r, near: Math.abs(h.th - G.theta) * R < h.r + 1.2 }, lanes: LANES }; });
const loop = async (page, n, act) => { for (const a = Date.now(); Date.now() - a < 150000;) { const s = await st(page); if (s.step !== n || s.state !== 'running') break; await act(s); } };
const side = async (page, t, k, ms = 160) => { if (t.size === 'desktop') return t.key(k < 0 ? 'a' : 'd', ms); const v = page.viewportSize(), x = v.width / 2, y = v.height * .66; await t.drag(x, y, x + k * 90, y, 180); };
export default {
  name: 'Multiverse Speed Run', root: 'multiverse-speed-run', url: 'index.html?debug&q=fast', orient: 'both', walkAll: true, wait: 120000, settle: 2500,
  start: async page => { await page.waitForFunction(() => window.__msrBooted, null, { timeout: 120000 }); await page.locator('#btnPlay').click({ force: true }); },
  steps: [
    (page, t) => { let k = 1; return loop(page, 1, async () => { await side(page, t, k = -k); await page.waitForTimeout(200); }); },
    async (page, t) => { t.ok((await st(page)).h === undefined, 'nothing falls while steering and jumping are taught'); await loop(page, 2, async () => { if (t.size === 'desktop') await t.key(' ', 80); else { const v = page.viewportSize(), x = v.width / 2, y = v.height * .7; await t.drag(x, y, x + 2, y - 110, 160); } await page.waitForTimeout(400); }); },
    async (page, t) => { let shot = 0; await loop(page, 3, async s => { if (s.h && s.h.dd < 90 && !shot) { shot = 1; await t.shot('3b-red-ring'); } if (s.h && s.h.near && s.h.dd > 2) await side(page, t, s.h.th > .05 ? -1 : s.h.th < -.05 ? 1 : (s.th > 0 ? 1 : -1), 120); else await page.waitForTimeout(80); }); }
  ],
  after: async (page, t) => { const s = await st(page); t.ok(s.state === 'running' && s.shields >= 1, 'the run goes on: ' + JSON.stringify({ state: s.state, shields: s.shields })); },
  replay: async page => { await page.waitForFunction(() => window.__msrBooted, null, { timeout: 120000 }); await page.locator('#btnHow').click({ force: true }); await page.locator('#btnLearn').click({ force: true }); },
  saves: { 'pedro.multiverse-speed-run.v1': { v: 2, gems: 120, xp: 300, runs: 4, tut: true, tutJump: true, best: { mph: 130, dist: 2, stage: 1 } } }
};
