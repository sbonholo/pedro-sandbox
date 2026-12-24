// Opens every screen at many phone sizes and reports anything that scrolls, is cut off, is too small or runs off the screen.
//   node some-static-server . 8123 &   then:   node tools/screens-test.cjs [folder for pictures] [size filter] [url]
const { chromium } = require('playwright');
const SIZES = [[320, 568], [360, 560], [360, 640], [375, 667], [390, 664], [390, 844], [430, 932], [568, 320], [640, 320], [667, 331], [740, 360], [844, 340], [844, 390], [932, 430], [768, 1024], [1024, 768], [1280, 620]];
const [dir, only, url = 'http://localhost:8123/index.html'] = process.argv.slice(2);
const big = Array.from({ length: 10 }, (_, i) => i);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const [w, h] of SIZES) {
    if (only && !only.split(',').includes(w + 'x' + h)) continue;
    const touch = w !== 1280, c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    await c.addInitScript(() => localStorage.setItem('pedro.zero-gravity-racing.v1', JSON.stringify({ settings: { track: 'blackhole', difficulty: 'impossible', laps: 10 }, stats: { races: 40, wins: 128 }, garage: { coins: 12800, parts: [1, 2, 3, 0, 0] }, records: { lap: { blackhole2: 65.43, blackhole3: 65.43, blackhole4: 65.43 }, race: {}, boards: Object.fromEntries([2, 3, 4].map((r) => ['blackhole' + r + '_race_impossible_10', Array.from({ length: 10 }, (_, i) => ({ t: 612.34 + i, at: '24 Dec 2026' }))])) } })));
    const p = await c.newPage();
    p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
    await p.goto(url + '?q=low'); await p.waitForFunction(() => window.__zgBooted, null, { timeout: 120000 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(300);
    const check = async (name) => {
      await p.waitForTimeout(120);
      const out = await p.evaluate((name) => {
        const out = [], W = innerWidth, H = innerHeight, seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false; } return true; };
        const root = name.startsWith('race') ? document.getElementById('hud') : name === 'menu' ? document.getElementById('menu') : document.getElementById('sheet');
        const tag = (e) => (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' "' + (e.textContent || '').trim().slice(0, 26) + '"';
        for (const e of root.querySelectorAll('*')) {
          if (!seen(e) || e.id === 'flash' || e.closest('svg')) continue;
          const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height) continue;
          if (/auto|scroll|hidden/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1) out.push('SCROLL ' + tag(e) + ' +' + (e.scrollHeight - e.clientHeight));
          if ((r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push('OFF ' + tag(e) + ` ${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}`);
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
          if (own && s.display !== 'inline' && e.tagName !== 'H1') {
            // The words themselves, against the box they sit in. Slanted buttons need a few pixels at the ends.
            const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), k = e.matches('.sv b') ? e.parentElement.getBoundingClientRect() : r, pad = e.matches('.btn') ? 4 : -1;
            if (t.left < k.left + pad - 0.5 || t.right > k.right - pad + 0.5) out.push('CUT ' + tag(e) + ` ${Math.round(t.width)} in ${Math.round(k.width)}`);
            if (t.top < k.top - 3 || t.bottom > k.bottom + 3) out.push('TALL ' + tag(e));
          }
          if (own && parseFloat(s.fontSize) < 11) out.push('SMALL ' + tag(e) + ' ' + s.fontSize);
          if (e.tagName === 'BUTTON' && (r.height < 43.5 || r.width < 33)) out.push('TAP ' + tag(e) + ` ${r.width | 0}x${r.height | 0}`);
        }
        const parts = name.startsWith('race') ? ['#msg', '.hud-tl', '.hud-tc', '#map', '#btnPause', '.hud-bc', '#tDashL', '#tL', '#tDashR', '#tR', '#tDrift', '#tRock', '#tGas', '#tBrake', '#tBoost'] : name === 'menu' ? ['.brand', '.menu-col'] : ['h2', '.big-place', '#fCodeShow', '#fCopy', '#fCode', '#fJoin', '.table', '.stats', '.actions', '.seg', '.stepper', '.note'];
        const box = [...new Set(parts.flatMap((q) => [...root.querySelectorAll(q)]))].filter(seen);
        for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
          if (box[i].contains(box[j]) || box[j].contains(box[i])) continue;
          const a = box[i].getBoundingClientRect(), q = box[j].getBoundingClientRect(), x = Math.min(a.right, q.right) - Math.max(a.left, q.left), y = Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top);
          if (x > 2 && y > 2 && a.width && q.width) out.push('OVER ' + tag(box[i]) + ' / ' + tag(box[j]));
        }
        return [...new Set(out)];
      }, name);
      if (dir) await p.screenshot({ path: `${dir}/${w}x${h}-${name}.png`, timeout: 100000 });
      if (out.length) { bad += out.length; console.log(`${w}x${h} ${name}: ` + out.slice(0, 7).join(' | ') + (out.length > 7 ? ` (+${out.length - 7})` : '')); }
    };
    const click = (id) => p.evaluate((id) => document.querySelector(id).click(), id);
    await p.evaluate(() => __zg.render()); await check('menu');
    await click('#mShip'); for (let k = 0; k < 5; k++) { await click('#shipNext'); await check('ship' + (k + 1)); } await click('#sTabs [data-t=color]'); await check('ship6'); await click('#sTabs [data-t=up]'); await check('ship7'); await click('#pShip [data-close]');
    await click('#mSettings'); await check('settings'); await click('#pSettings [data-close]');
    await click('#mHelp'); const tabs = await p.evaluate(() => document.querySelectorAll('#hTabs button').length);
    for (let i = 0; i < Math.max(1, tabs); i++) { if (tabs) await click(`#hTabs button:nth-child(${i + 1})`); await check('help' + (i + 1)); }
    await click('#pHelp [data-close]');
    await click('#mBoard'); await p.waitForTimeout(100); await check('board'); await click('#bKind [data-k=trial]'); await check('board2'); await click('#pBoard [data-close]');
    await click('#mBuild'); await click('#bShapes [data-s=eight]'); await p.waitForTimeout(500); await check('build1');
    if (await p.evaluate(() => !!document.querySelector('#bTabs'))) { await click('#bTabs [data-t=opts]'); await check('build2'); }
    await click('#pBuild [data-close]');
    await click('#mFriends'); await check('friends');
    await p.evaluate((big) => __zg.hud.friendNote('') || __zg.hud.drawFriends({ available: true, inRoom: true, code: 'WMQWM', host: true, canStart: true, config: { track: 'blackhole', laps: 10 }, players: big.map((i) => ({ name: i ? 'Friend Number ' + i : 'You', you: !i, host: !i, status: 'READY' })) }), big); await check('lobby');
    await p.evaluate(() => { __zg.hud.drawFriends({ available: true, inRoom: false }); __zg.hud.close(); });
    await p.evaluate(() => { __zg.startRace('race'); __zg.step(6); __zg.hud.message('HOLD ON', '', 60000); __zg.render(); }); await check('race');
    await p.evaluate(() => { __zg.setSetting('autoGas', false); }); await check('race-gas'); await p.evaluate(() => { __zg.setSetting('autoGas', true); });
    for (const m of ['3RD PLACE<small>BEST LAP 1:05.43, NEW RECORD</small>', 'LOOP THE LOOP', 'BACK ON THE ROAD', 'TIME TRIAL<small>10 LAPS, NO OTHER SHIPS</small>']) { await p.evaluate((m) => __zg.hud.message(m, '', 60000), m); await p.waitForTimeout(260); await check('race-msg'); }
    await p.evaluate(() => { __zg.hud.message('', '', 1); __zg.pause(); }); await check('pause');
    await p.evaluate(() => { document.getElementById('pOnline').hidden = false; __zg.hud.drawPause({ by: 'Friend Number 1', ready: true, missing: ['Friend Number 1', 'Friend Number 2', 'x'], keen: [], skip: true }); }); await check('pause2');
    await p.evaluate(() => { __zg.hud.drawPause({ by: 'Friend Number 1', ready: false, missing: [], keen: [], skip: false }); }); await check('pause3');
    await p.evaluate((big) => { __zg.hud.results({ coins: 100, mode: 'race', laps: 10, levelLabel: 'Impossible', rank: () => ({ place: 128, of: 1024 }), place: 10, total: 10, time: 612.34, bestLap: 65.43, newLap: true, newRace: true, topSpeed: 710, table: big.map((i) => ({ place: i + 1, name: i === 9 ? 'You' : 'Friend Number ' + i, you: i === 9, time: 600 + i * 11.3, est: i > 5 })) }); }, big); await check('results');
    await p.evaluate((big) => { __zg.hud.results({ mode: 'trial', laps: 10, levelLabel: 'Normal', rank: () => null, place: 1, total: 1, time: 612.34, bestLap: 65.43, topSpeed: 710, lapTimes: big.map((i) => 61 + i) }); }, big); await check('results2');
    await c.close();
  }
  console.log(bad ? `PROBLEMS: ${bad}` : 'OK: nothing scrolls, nothing is cut off'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
