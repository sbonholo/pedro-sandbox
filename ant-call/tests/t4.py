# real play through real touch and keyboard input, with the live game loop
from playwright.sync_api import sync_playwright
import time,json
D='/tmp/claude-0/s/601879229880/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':420,'height':300},has_touch=True,is_mobile=True);pg=c.new_page();pg.set_default_timeout(200000)
    pg.on('pageerror',lambda e:print('E:',str(e)[:400]));pg.on('console',lambda m:print('C:',m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/antcall/dist/index.html?q=0');pg.wait_for_function('window.READY===1');time.sleep(3);pg.screenshot(path=D+'ti.png')
    pg.evaluate("document.getElementById('play').click()");time.sleep(1.5)
    print('running',pg.evaluate("[G.P.x,G.P.z,G.ants.length]"))
    cdp=c.new_cdp_session(pg);T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    T('touchStart',[(80,220,1)]);T('touchMove',[(80,175,1)]);time.sleep(3);print('walk',pg.evaluate("[G.P.x,G.P.z,G.inp.x,G.inp.y]"))
    bx=pg.evaluate("(()=>{const r=document.getElementById('call').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    T('touchStart',[(80,175,1),(bx[0],bx[1],2)]);time.sleep(5);print('team while walking+calling',pg.evaluate("G.followers()"))
    T('touchEnd',[]);time.sleep(.6);print('released',pg.evaluate("[G.inp.x,G.inp.y]"))
    bx=pg.evaluate("(()=>{const r=document.getElementById('send').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pg.evaluate("(()=>{const o=G.items.find(i=>i.k==='seed'&&i.zone===0);G.P.x=o.x+4;G.P.z=o.z+4})()")
    T('touchStart',[(bx[0],bx[1],3)]);time.sleep(4);T('touchEnd',[]);print('sent',pg.evaluate("JSON.stringify(G.items.filter(i=>i.crew.length).map(i=>[i.k,i.crew.length,i.on]))"))
    pg.evaluate("G.S.food=100;document.getElementById('menu').click()");time.sleep(.5);pg.screenshot(path=D+'menu.png')
    pg.click('[data-u=nest]');pg.click('[data-u=x]');print('up',pg.evaluate("[G.S.up.nest,G.S.food]"));pg.evaluate("G.save()")
    pg.reload();pg.wait_for_function('window.READY===1');print('reload',pg.evaluate("[G.S.up.nest,G.S.food,G.ants.length,document.getElementById('play').textContent]"))
    b.close()
