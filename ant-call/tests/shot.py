import sys,asyncio
from playwright.sync_api import sync_playwright
def run(js_list,w=1280,h=720,q='1',ls=None,touch=False):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch);pg=c.new_page()
        pg.on('console',lambda m:print('C:',m.text[:600]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);pg.on('pageerror',lambda e:print('E:',str(e)[:600]))
        pg.set_default_timeout(280000)
        if ls: pg.add_init_script("try{if(!localStorage.getItem('pedro-ant-call-v1'))localStorage.setItem('pedro-ant-call-v1',%r)}catch(e){}"%ls)
        import time;t=time.time();pg.goto(f'file:///home/claude/antcall/dist/index.html?still=1&q={q}');pg.wait_for_function('window.READY===1');print('load',round(time.time()-t,1))
        for name,js in js_list:
            r=pg.evaluate(js)
            if r is not None:print(name,r)
            if not name.startswith('_'):pg.screenshot(path=f'/tmp/claude-0/s/601879229880/scratchpad/{name}.png')
        b.close()
