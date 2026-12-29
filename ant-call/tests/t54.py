# CLIMB button, climbing, floating, turtle and frog through the live game with real touch input (portrait phone)
from playwright.sync_api import sync_playwright
import time
D='/tmp/claude-0/s/601879229880/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':300,'height':520},has_touch=True,is_mobile=True);pg=c.new_page();pg.set_default_timeout(200000)
    pg.on('pageerror',lambda e:print('E:',str(e)[:400]));pg.on('console',lambda m:print('C:',m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/antcall/dist/index.html?q=0');pg.wait_for_function('window.READY===1');time.sleep(1.5)
    pg.evaluate("document.getElementById('play').click()");time.sleep(1)
    pg.evaluate("(()=>{for(const g of G.gates)if(!g.hill&&g.i<6)g.hp=0;G.foes.length=0;G.S.tod=.35})()")
    for k in range(6):
        time.sleep(.4);pg.evaluate('if(G.lvq())G.pick(0)')
    pg.evaluate("(()=>{let b,bd=1e9;for(const c of G.W.CLB)if(c.cl.n==='cattail'){const d=Math.hypot(c.x-108,c.z-142);if(d<bd&&G.W.reach(c.x+2,c.z)){bd=d;b=c}}G.P.x=b.x+2;G.P.z=b.z;G.C.px=G.P.x;G.C.pz=G.P.z;G.ants.forEach(a=>{a.x=G.P.x+Math.random()*3;a.z=G.P.z+Math.random()*3;a.s='follow';a.o=null})})()")
    cdp=c.new_cdp_session(pg);T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    def wait(cond,secs):
        t=time.time()
        while time.time()-t<secs:
            pg.evaluate("if(G.lvq())G.pick(0);G.foes.length=0")
            if pg.evaluate(cond):return True
            time.sleep(.2)
        return False
    box=lambda i:pg.evaluate("(()=>{const r=document.getElementById('%s').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"%i)
    print('climb button shows:',wait("!document.getElementById('climb').hidden",20),{i:[round(v) for v in box(i)] for i in('climb','dash','send','call','map')})
    pg.screenshot(path=D+'u1.png')
    r=box('climb');T('touchStart',[(r[0]+r[2]/2,r[1]+r[3]/2,2)]);T('touchEnd',[]);print('on the plant:',wait("G.P.tb&&!!G.P.tb.t.c",10))
    T('touchStart',[(60,430,1)]);T('touchMove',[(60,380,1)]);print('reached the top:',wait("G.P.tb&&G.P.tb.s>G.P.tb.t.s1-.8",90),'button says',pg.evaluate("document.getElementById('dash').textContent"));T('touchEnd',[]);pg.screenshot(path=D+'u2.png')
    r=box('dash');T('touchStart',[(r[0]+r[2]/2,r[1]+r[3]/2,2)]);T('touchEnd',[]);print('floating:',wait("!!G.P.gl",8))
    print('landed:',wait("!G.P.gl",120))
    pg.evaluate("(()=>{const D=G.pond().turtle;G.P.x=D.x;G.P.z=D.z;G.C.px=G.P.x;G.C.pz=G.P.z;G.C.man=0})()");time.sleep(3);print('turtle ride:',pg.evaluate("JSON.stringify([G.S.turt,Math.hypot(G.P.x-G.pond().turtle.x,G.P.z-G.pond().turtle.z).toFixed(1),(G.P.y-G.pond().turtle.y).toFixed(1)])"));pg.screenshot(path=D+'u3.png')
    pg.evaluate("(()=>{const f=G.pond().frogs[1];G.P.x=f.x+1.5;G.P.z=f.z;G.C.px=G.P.x;G.C.pz=G.P.z})()");print('frog throws you:',wait("!!G.P.gl",10));mx=0
    t=time.time()
    while time.time()-t<25:
        mx=max(mx,pg.evaluate("G.P.y"));time.sleep(.2)
        if mx>14:break
    print('height reached',round(mx,1));pg.screenshot(path=D+'u4.png');b.close()
