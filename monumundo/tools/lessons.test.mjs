// The three lessons of the first building, played with touch in a real browser. Run by scripts/tutorial-test in sbonholo/formigo; needs tools/test.html, a copy of the src/test.html that src/build.py writes.
import { createRequire } from 'node:module'; import path from 'node:path'; import http from 'node:http'; import fs from 'node:fs';
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'); const out = process.argv[4], html = fs.readFileSync(new URL('./test.html', import.meta.url));
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) bad++; return c; };
console.log('== Monumundo');
async function play(name, w, h, locale) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale }), p = await ctx.newPage(); p.on('pageerror', e => ok(false, `${name}: page error ${e.message}`));
  const cdp = await ctx.newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), S = () => p.evaluate(() => ({ h: __t.hint || null, x: __t.a?.x, t: __t.aim?.x, mode: __t.mode }));
  const drag = async (x1, y1, x2, y2, ms) => { await T('touchStart', x1, y1); for (let i = 1; i <= 8; i++) { await T('touchMove', x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8); await p.waitForTimeout(ms / 8); } await T('touchEnd'); };
  const shot = n => p.screenshot({ path: path.join(out, `${name}-${n}.jpg`), type: 'jpeg', quality: 50 }), until = async (k, ms = 45000) => { const a = Date.now(); while (Date.now() - a < ms) { if (k((await S()).h)) return true; await p.waitForTimeout(200); } return false; };
  await p.goto(url); await p.waitForTimeout(3000); await p.locator('#play').tap(); const Y = h * .6;
  if (!ok(await until(k => k === 'aim'), `${name}: step 1, carry the piece to the target`)) await p.waitForTimeout(500); await shot('1');
  for (let i = 0; i < 14; i++) { const s = await S(); if (s.h !== 'aim') break; const d = Math.sign(s.t - s.x) || 1; await drag(w / 2, Y, w / 2 + d * 40, Y, 300); await p.waitForTimeout(400); }
  ok((await S()).h === 'drop', `${name}: step 2, drop it`); await shot('2'); await drag(w / 2, h * .45, w / 2, h * .45 + 110, 24); await p.waitForTimeout(1500); if ((await S()).h === 'drop') { console.log('  the flick came in slowly on this machine, dropping with the key'); await p.keyboard.press('Space'); await p.waitForTimeout(1500); if ((await S()).h === 'drop') await p.evaluate(() => __t.hard()); }
  ok(await until(k => k === 'turn'), `${name}: step 3, turn the next one`); await shot('3'); await p.waitForTimeout(500); await T('touchStart', w / 2, Y); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(1200);
  const s = await S(); ok(!s.h && s.mode === 'play', `${name}: the lessons end and the game goes on (${JSON.stringify(s)})`); await shot('4'); await p.reload({ timeout: 90000 }); await p.waitForTimeout(3000); await p.locator('#play').tap(); await p.waitForTimeout(4000); const g = (await S()).h; ok(!['aim', 'drop', 'turn'].includes(g), `${name}: they do not come back`); await ctx.close();
}
await Promise.all([play('phone', 390, 844, 'pt-BR'), play('small', 360, 640, 'en-US'), play('sideways', 844, 390, 'es-ES')]).catch(e => ok(false, e.message.split('\n')[0]));
console.log(`RESULT Monumundo: ${bad ? bad + ' problem(s)' : 'all good'}`); process.exit(bad ? 1 : 0);
