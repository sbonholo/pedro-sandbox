// Opens the game in a hidden browser, plays a script and saves pictures. node test/look.mjs phone|land|desk <folder> <script>
import {chromium} from 'playwright-core'; import fs from 'fs';
const exe = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f));
const b = await chromium.launch({executablePath: exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const [, , mode = 'phone', out = 'shots', script = 'basic'] = process.argv, vp = mode === 'phone' ? {width: 390, height: 844} : mode === 'land' ? {width: 844, height: 390} : {width: 1280, height: 760};
fs.mkdirSync(out, {recursive: true});
const p = await (await b.newContext({viewport: vp, hasTouch: mode !== 'desk', deviceScaleFactor: 1})).newPage(), errs = [];
p.on('pageerror', e => errs.push(String(e.stack).slice(0, 900))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|Automatic fallback|GL Driver/i.test(m.text())) errs.push(m.text().slice(0, 900)); });
await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForFunction(() => window.__ss && window.__ss.step, null, {timeout: 30000}); await p.waitForTimeout(200);
const Tk = (n = 1, d = 1 / 30) => p.evaluate(([n, d]) => __ss.step(n, d), [n, d]);
const S = async n => { await p.evaluate(() => { for (let i = 0; i < 40; i++) __ss.frame(1 / 30); }); await p.screenshot({path: `${out}/${mode}-${n}.png`}); };
const ok = (c, m) => { if (!c) throw new Error('CHECK FAILED: ' + m); console.log('  ok', m); };
// walk the player to a spot by setting the stick toward it, like a real player would
const go = async (x, z, max = 900) => p.evaluate(([x, z, max]) => { const g = __ss; for (let i = 0; i < max; i++) { const dx = x - g.pl.x, dz = z - g.pl.z, d = Math.hypot(dx, dz); if (d < 0.6) break; const yaw = g.cam.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw); g.in.y = (dx * fx + dz * fz) / d; g.in.x = (-dx * fz + dz * fx) / d; g.sim(1 / 30); } g.in.x = g.in.y = 0; g.sim(1 / 30); return [g.pl.x, g.pl.z]; }, [x, z, max]);
try { await import('./' + script + '.mjs').then(m => m.default({p, Tk, S, ok, go, mode})); } catch (e) { console.log(String(e.stack || e).slice(0, 1500)); await p.screenshot({path: `${out}/${mode}-FAIL.png`}).catch(() => {}); }
console.log(mode, script, JSON.stringify(await p.evaluate(() => ({calls: __ss.ren.info.render.calls, tris: __ss.ren.info.render.triangles, money: __ss.sv.money}))), 'errors:', errs.length ? errs : 'none'); await b.close();
