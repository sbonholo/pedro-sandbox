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
    pg.evaluate("(()=>{G.P.x=G.DF.x+2.5;G.P.z=G.DF.z;G.C.px=G.P.x;G.C.pz=G.P.z;G.ants.forEach(a=>{a.x=G.P.x+Math.random()*3;a.z=G.P.z+Math.random()*3;a.s='follow';a.o=null})})()")
    cdp=c.new_cdp_session(pg);T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    def wait(cond,secs):
        t=time.time()
        while time.time()-t<secs:
            pg.evaluate("if(G.lvq())G.pick(0);G.foes.length=0")
            if pg.evaluate(cond):return True
            time.sleep(.2)
        return False
    box=lambda i:pg.evaluate("(()=>{const r=document.getElementById('%s').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"%i)
    wait2=lambda q,t:(wait(q,t))
    s0=pg.evaluate("G.foes.length=0")
    print('button',wait("!document.getElementById('climb').hidden",20),pg.evaluate("document.getElementById('climb').textContent"));pg.screenshot(path=D+'u1.png')
    r=box('climb');T('touchStart',[(r[0]+r[2]/2,r[1]+r[3]/2,2)]);T('touchEnd',[]);print('flying:',wait("G.P.gl&&!!G.P.gl.fly",10))
    T('touchStart',[(60,430,1)]);T('touchMove',[(60,385,1)]);print('high:',wait("G.P.y>24",60),pg.evaluate("G.P.y"));T('touchMove',[(85,430,1)]);time.sleep(4);T('touchEnd',[]);pg.screenshot(path=D+'u2.png')
    print('says',pg.evaluate("document.getElementById('dash').textContent"));r=box('dash');T('touchStart',[(r[0]+r[2]/2,r[1]+r[3]/2,2)]);T('touchEnd',[]);print('landed:',wait("!G.P.gl",150),pg.evaluate("[G.W.reach(G.P.x,G.P.z),G.followers()]"));pg.screenshot(path=D+'u3.png')
    pg.evaluate("window.PKK=0");b.close()
