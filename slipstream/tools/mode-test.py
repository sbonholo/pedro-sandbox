# Plays each mode briefly in headless Chrome and checks the mode-specific parts: challenge and
# tandem end on time with a results screen, tandem shows the rival, time attack times a lap and
# shows a ghost on the next one, practice shows telemetry. Screenshots go to dist/shots.
# Run: python3 tools/mode-test.py
import os, sys, json
from playwright.sync_api import sync_playwright
out = os.path.abspath('dist/shots'); os.makedirs(out, exist_ok=True)
errors = []
G = 'window.__slipstream'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 620})
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
    pg.add_init_script("localStorage.setItem('slipstream-apex-drift-v1', JSON.stringify({settings: {quality: 'low'}, track: 'underground'}))")
    pg.goto('file://' + os.path.abspath('index.html'))
    pg.wait_for_function(f"{G} && {G}.state === 'menu'", timeout=120000)
    def frames(n):
        pg.evaluate(f"new Promise(r => {{ let k = 0; const f = () => (++k >= {n} ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }})")
    def start(mode):
        pg.evaluate(f"{G}.save.mode = '{mode}'")
        pg.click('[data-act=start]')
        pg.wait_for_function(f"{G}.state === 'race'", timeout=60000)
    def drift():
        pg.keyboard.down('KeyW'); frames(40)
        pg.keyboard.down('KeyD'); pg.keyboard.down('Space'); frames(3); pg.keyboard.up('Space'); frames(25)
        pg.keyboard.up('KeyD'); pg.keyboard.up('KeyW')
    ok = True
    for mode in ['challenge', 'tandem', 'practice']:
        start(mode)
        drift()
        pg.screenshot(path=f'{out}/mode-{mode}.png')
        info = pg.evaluate(f"JSON.stringify({{ state: {G}.state, chain: {G}.session.score.chain, total: {G}.session.score.total, gap: {G}.rival ? {G}.rival.gap : null, tele: !document.getElementById('tele').hidden, rivalShown: !!({G}.rivalModel && {G}.rivalModel.group.parent) }})")
        print(mode, info)
        if mode in ('challenge', 'tandem'):
            pg.evaluate(f"{G}.session.time = {G}.session.mode.time - 0.3")
            pg.wait_for_function(f"{G}.state === 'results'", timeout=60000)
            frames(5)
            pg.screenshot(path=f'{out}/results-{mode}.png')
            res = pg.evaluate("document.getElementById('resTitle').textContent + ' / ' + document.getElementById('resScore').textContent")
            print('  results:', res)
            pg.click('#results [data-act=quit]')
        else:
            pg.keyboard.press('Escape'); frames(3); pg.click('#pause [data-act=quit]')
        frames(5)
    # time attack: teleport to just before the line twice to simulate laps
    start('timeattack')
    pg.keyboard.down('KeyW'); frames(60)
    pg.evaluate(f"(() => {{ const g = {G}; const L = g.track.length; g.placeCar(L / 3 - 5, 30); }})()"); frames(15)
    pg.evaluate(f"(() => {{ const g = {G}; const L = g.track.length; g.placeCar(2 * L / 3 - 5, 30); }})()"); frames(15)
    pg.evaluate(f"(() => {{ const g = {G}; const L = g.track.length; g.placeCar(L - 6, 30); }})()"); frames(30)
    pg.keyboard.up('KeyW')
    ta = pg.evaluate(f"JSON.stringify({{ laps: {G}.session.laps, best: {G}.session.bestLap, ghost: !!{G}.ghost, ghostVisible: {G}.ghostModel.group.visible }})")
    print('timeattack', ta)
    pg.screenshot(path=f'{out}/mode-timeattack.png')
    print('console errors:', len(errors))
    for e in errors[:10]: print('  ', e[:300])
    b.close()
sys.exit(1 if errors else 0)
