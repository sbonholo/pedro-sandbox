# Leaf boat and seed glide through the live game loop with real touch input
from playwright.sync_api import sync_playwright
import time
D='/tmp/claude-0/s/601879229880/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':420,'height':300},has_touch=True,is_mobile=True);pg=c.new_page();pg.set_default_timeout(200000)
    pg.on('pageerror',lambda e:print('E:',str(e)[:400]));pg.on('console',lambda m:print('C:',m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/antcall/dist/index.html?q=0');pg.wait_for_function('window.READY===1');time.sleep(2)
    pg.evaluate("document.getElementById('play').click()");time.sleep(1.5)
    pg.evaluate("(()=>{for(const g of G.gates)if(!g.hill&&g.i<6)g.hp=0;G.foes.length=0})()")
    for k in range(10):
        time.sleep(.5);pg.evaluate('if(G.lvq())G.pick(0)')
    pg.evaluate("(()=>{G.P.x=56.5;G.P.z=51.5;G.C.px=56.5;G.C.pz=51.5;G.C.yaw=-2.356;G.C.man=3;G.ants.forEach(a=>{a.x=55+Math.random()*2;a.z=60+Math.random()*2;a.s='follow';a.o=null})})()")
    cdp=c.new_cdp_session(pg);T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    def wait(cond,secs):
        t=time.time()
        while time.time()-t<secs:
            pg.evaluate("if(G.lvq())G.pick(0);G.foes.length=0")
            if pg.evaluate(cond):return True
            time.sleep(.25)
        return False
    st=lambda:pg.evaluate("JSON.stringify({raft:G.RF.on,u:Math.round(G.RF.u),xz:[Math.round(G.P.x),Math.round(G.P.z)],y:+G.P.y.toFixed(1),gl:!!G.P.gl,riders:G.ants.filter(a=>a.s==='ride').length})")
    T('touchStart',[(80,220,1)]);T('touchMove',[(80,170,1)])
    print('walked onto the leaf boat:',wait("G.RF.on===1",30),st())
    T('touchMove',[(120,220,1)]);time.sleep(3);pg.screenshot(path=D+'live_raft.png');T('touchEnd',[]);print('steered:',st());pg.evaluate('G.RF.u=G.RF.L-22')
    print('arrived at Oak Island:',wait("!G.RF.on&&G.S.raft>=1",150),st())
    pg.evaluate("(()=>{G.tubeTo(13,.5);G.P.tb.s=G.P.tb.t.s1-.6;G.C.man=-1})()");time.sleep(1.5)
    bx=pg.evaluate("(()=>{const e=[...document.querySelectorAll('button,div')].find(e=>e.textContent.trim()==='DASH');const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    T('touchStart',[(bx[0],bx[1],2)]);T('touchEnd',[]);time.sleep(.6)
    print('DASH at the flower top started the float:',pg.evaluate("!!G.P.gl"),st());time.sleep(2);pg.screenshot(path=D+'live_glide.png')
    print('landed:',wait("!G.P.gl&&!G.P.tb",120),st(),pg.evaluate("[G.S.gl,G.S.raft,Math.round(G.S.glMax||0)]"))
    b.close()
