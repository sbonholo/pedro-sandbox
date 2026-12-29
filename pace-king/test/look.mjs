// Opens the game in a hidden browser, plays a script, saves pictures. node test/look.mjs phone|desk|land <folder> <script>
import {chromium} from 'playwright-core'; import fs from 'fs';
const exe = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f));
const b = await chromium.launch({executablePath: exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const [, , mode = 'phone', out = '/tmp', script = 'basic'] = process.argv, vp = mode === 'phone' ? {width: 390, height: 844} : mode === 'land' ? {width: 844, height: 390} : {width: 1100, height: 700};
fs.mkdirSync(out, {recursive: true});
const p = await (await b.newContext({viewport: vp, hasTouch: mode !== 'desk'})).newPage(), errs = [];
p.on('pageerror', e => errs.push(String(e.stack).slice(0, 700))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|Automatic fallback/i.test(m.text())) errs.push(m.text().slice(0, 900)); });
await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await p.goto('file://' + process.cwd() + '/index.html' + (process.argv[5] || '')); await p.waitForFunction(() => window.__pk, null, {timeout: 20000}); await p.waitForTimeout(300);
const Tk = (n, d = 1 / 60) => p.evaluate(([n, d]) => { for (let i = 0; i < n - 1; i++) __pk.sim(d), __pk.W.update(d, __pk.st === 'race' || __pk.st === 'res' ? __pk.g : null, __pk.st === 'race' || __pk.st === 'res' ? 'run' : 'home'); __pk.tick(d); __pk.hud(); }, [n, d]);
const S = n => p.screenshot({path: `${out}/${mode}-${n}.png`});
// steps the game without drawing until the test is true, then draws one frame
const until = async (f, max = 600) => { const ok = await p.evaluate(([f, max]) => { const t = new Function('return ' + f); for (let i = 0; i < max * 8; i++) { if (t()) return true; const run = __pk.st === 'race' || __pk.st === 'res'; __pk.sim(1 / 60); __pk.W.update(1 / 60, run ? __pk.g : null, run ? 'run' : 'home'); } return !!t(); }, [f, max]); await Tk(1); return ok; };
await import('./' + script + '.mjs').then(m => m.default({p, Tk, S, until, mode}));
console.log(mode, JSON.stringify(await p.evaluate(() => ({st: __pk.st, info: __pk.W.ren.info.render}))), 'errors:', errs); await b.close();
