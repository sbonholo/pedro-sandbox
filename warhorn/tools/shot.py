import sys,asyncio,time
from playwright.sync_api import sync_playwright
# usage: shot.py out w h script.js [touch]
out,w,h,js=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),open(sys.argv[4]).read();T=len(sys.argv)>5
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},has_touch=T,is_mobile=T,device_scale_factor=1)
    g=c.new_page();L=[];g.on('console',lambda m:L.append(m.text) if m.type in('error','warning') else None);g.on('pageerror',lambda e:L.append('ERR '+str(e)+str(e.stack)[:600]))
    g.goto('file:///home/claude/warhorn/dist/index.html');
    try:g.wait_for_function('window.__WH&&__WH.G.player',timeout=120000)
    except Exception as e:print('timeout');print('\n'.join(L)[:3000]);g.screenshot(path=out+'0.png');sys.exit()
    g.evaluate('__WH.pause(true)');g.wait_for_timeout(900)
    parts=js.split('//SHOT');
    for i,s in enumerate(parts):
        t=time.time();r=g.evaluate('()=>{'+s+'}');
        if i<len(parts)-1 or len(parts)==1:g.wait_for_timeout(150);g.screenshot(path=f'{out}{i}.png',timeout=120000)
        print(i,r,round(time.time()-t,1))
    print('\n'.join(dict.fromkeys(L))[:3500]);b.close()
