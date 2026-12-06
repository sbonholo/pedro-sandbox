# Drives the built index.html in headless Chrome: boot, menu, every panel, garage, then a run on
# each track (throttle, steering, handbrake and clutch kick), pause, results. Saves screenshots
# to dist/shots and fails on any console error or uncaught exception.
# Run: python3 tools/browser-test.py [--size 1280x720] [--tracks tokyo,touge,underground] [--quick]
import sys, os, time, json
from playwright.sync_api import sync_playwright

args = sys.argv[1:]
def opt(k, d):
    return args[args.index(k) + 1] if k in args else d
W, H = map(int, opt('--size', '1280x720').split('x'))
tracks = opt('--tracks', 'tokyo,touge,underground').split(',')
mode = opt('--mode', 'free')
quick = '--quick' in args
touch = '--touch' in args
out = os.path.abspath('dist/shots'); os.makedirs(out, exist_ok=True)
url = 'file://' + os.path.abspath('index.html')
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=touch, is_mobile=touch)
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
    pg.add_init_script(f"localStorage.setItem('slipstream-apex-drift-v1', JSON.stringify({{settings: {{quality: '{opt('--quality', 'medium')}'}}, mode: '{mode}'}}))")
    t0 = time.time()
    pg.goto(url)
    pg.wait_for_function("document.getElementById('boot') === null || document.getElementById('boot').classList.contains('out')", timeout=180000)
    print(f'boot {time.time() - t0:.1f}s')
    tag = f'{W}x{H}'
    def shot(name):
        pg.screenshot(path=f'{out}/{tag}-{name}.png')
    def frames(n):
        pg.evaluate(f"new Promise(r => {{ let k = 0; const f = () => (++k >= {n} ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }})")
    frames(30)
    shot('menu')
    if not quick:
        for panel in ['tracks', 'modes', 'settings']:
            pg.click(f'[data-act={panel}]')
            frames(5); shot(f'sheet-{panel}')
            pg.click('#sheet [data-act=close]')
        pg.click('[data-act=garage]')
        frames(40); shot('garage-paint')
        pg.click('[data-pick=paint] [data-v=purple]')
        pg.click('[data-tab=wheels]'); frames(5)
        pg.click('[data-pick=rim] [data-v=dish]'); pg.click('[data-pick=rimColor] [data-v=gold]')
        frames(40); shot('garage-wheels')
        pg.click('[data-tab=perf]'); frames(30); shot('garage-perf')
        pg.click('[data-act=garage-back]')
        frames(10)
    for tr in tracks:
        g = "window.__slipstream"
        pg.evaluate(f"{g}.pickTrack('{tr}')")
        pg.wait_for_function(f"{g}.track.def.id === '{tr}' && !document.getElementById('fade').classList.contains('on')", timeout=120000)
        frames(20); shot(f'{tr}-menu')
        pg.click('[data-act=start]')
        pg.wait_for_function(f"{g}.state === 'race'", timeout=60000)
        frames(5); shot(f'{tr}-start')
        # drive: full throttle, then a clutch kick into a steer, hold the slide
        pg.keyboard.down('KeyW'); frames(90)
        pg.keyboard.down('KeyA'); pg.keyboard.down('ShiftLeft'); frames(8); pg.keyboard.up('ShiftLeft'); frames(30)
        shot(f'{tr}-drift')
        st = pg.evaluate(f"(() => {{ const c = {g}.car; return {{ kmh: c.kmh, beta: c.beta * 57.3, s: c.s, chain: {g}.session.score.chain, fps: {g}.fps, q: {g}.q, res: {g}.resScale }} }})()")
        print(tr, json.dumps({k: round(v, 2) if isinstance(v, float) else v for k, v in st.items()}))
        pg.keyboard.up('KeyA'); pg.keyboard.press('Space'); frames(30)
        pg.keyboard.up('KeyW')
        shot(f'{tr}-after')
        pg.keyboard.press('Escape'); frames(5); shot(f'{tr}-pause')
        pg.click('#pause [data-act=quit]'); frames(10)
    print('console errors:', len(errors))
    for e in errors[:20]: print('  ', e[:300])
    b.close()
sys.exit(1 if errors else 0)
