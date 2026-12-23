// Plays the first-play tutorial like a new visitor. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
// The address asks for a thin forest, small textures and a coarse picture: the test machine draws without a graphics card.
const stepNo = p => p.evaluate(() => TutorialKit.step());
export default {
  name: 'Old Growth', root: 'old-growth', url: 'index.html?q=balanced&density=0.05&tex=128&pr=0.3', orient: 'portrait', wait: 120000, settle: 1000,
  // a few trees and one picture every few seconds are plenty here, so the visitor's moves are not held up by the drawing
  start: async p => { await p.waitForFunction(() => { const F = window.__forest; if (!F) return false; if (!F.slow) { F.slow = 1; F.scene.traverse(o => { if (o.isInstancedMesh) o.count = Math.min(o.count, 25); }); F.renderer.shadowMap.autoUpdate = false; const draw = F.post.render.bind(F.post); let at = performance.now() + 9000; F.post.render = (...a) => { if (performance.now() - at > 5000) { draw(...a); at = performance.now(); } }; } return true; }, null, { timeout: 420000, polling: 500 }); },
  steps: [
    async (p, t) => { const v = p.viewportSize(); for (let i = 0; i < 8 && await stepNo(p) === 1; i++) await t.drag(v.width * .25, v.height * .5, v.width * .75, v.height * .5, 600, 100); },
    async (p, t) => { const v = p.viewportSize(); await p.waitForTimeout(800); for (let i = 0; i < 40 && await stepNo(p) === 2; i++) { const r = await p.evaluate(() => { const b = document.querySelector('#walk').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await t.drag(r.x, r.y, r.x + 1, r.y, 100, 5000); if (!i) await t.shot('2b-walking'); } }
  ],
  saves: { 'oldgrowth.v1': { mode: 'explore', quality: 'balanced', sound: false, t: 12, pos: [4, -20], yaw: .4, pitch: 0, ui: true } },
  after: async (p, t) => t.ok(await p.evaluate(() => !document.querySelector('#hint').hidden), 'the controls line shows again')
};
