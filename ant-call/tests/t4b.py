# Lily Lake through real touch input with the live game loop: walk into a branch, go along it, go around it, walk off the far end
from playwright.sync_api import sync_playwright
import time,json
D='/tmp/claude-0/s/601879229880/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':420,'height':300},has_touch=True,is_mobile=True);pg=c.new_page();pg.set_default_timeout(200000)
    pg.on('pageerror',lambda e:print('E:',str(e)[:400]));pg.on('console',lambda m:print('C:',m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/antcall/dist/index.html?q=0');pg.wait_for_function('window.READY===1');time.sleep(2)
    pg.evaluate("document.getElementById('play').click()");time.sleep(1.5)
    pg.evaluate("""(()=>{for(const g of G.gates)if(!g.hill)g.hp=0;G.foes.length=0;const t=G.W.TUBES[2],i0=Math.ceil(t.s0/t.L*t.n),e0=t.P[i0],md=t.P[t.n>>1];let tx=md.x-e0.x,tz=md.z-e0.z;const l=Math.hypot(tx,tz);tx/=l;tz/=l;G.P.x=e0.x-tx*6;G.P.z=e0.z-tz*6;G.C.px=G.P.x;G.C.pz=G.P.z;G.C.yaw=Math.atan2(-tx,-tz);G.ants.forEach(a=>{a.x=G.P.x-tx*3+Math.random()*3;a.z=G.P.z-tz*3+Math.random()*3;a.s='follow';a.o=null})})()""")
    for k in range(12):
        time.sleep(.5);pg.evaluate('if(G.lvq())G.pick(0)')
    cdp=c.new_cdp_session(pg);T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    st=lambda:pg.evaluate("JSON.stringify({on:!!G.P.tb,s:G.P.tb?+G.P.tb.s.toFixed(1):null,up:+(G.P.uy||1).toFixed(2),ud:G.S.ud,xz:[Math.round(G.P.x),Math.round(G.P.z)],antsOn:G.ants.filter(a=>a.tb).length,lv:!!G.lvq()})")
    def wait(cond,secs):
        t=time.time()
        while time.time()-t<secs:
            pg.evaluate("if(G.lvq())G.pick(0)")
            if pg.evaluate(cond):return True
            time.sleep(.25)
        return False
    T('touchStart',[(80,220,1)]);T('touchMove',[(80,170,1)]);time.sleep(2);print('dbg',pg.evaluate("JSON.stringify({inp:[G.inp.x,G.inp.y],P:[G.P.x,G.P.z,G.P.ko,G.P.tcd],edge:G.W.edge(G.P.x,G.P.z),sheet:document.getElementById('sheet').hidden,lv:!!G.lvq(),yaw:G.C.yaw})"))
    print('walked into the branch:',wait("!!G.P.tb&&G.P.tb.s>G.P.tb.t.L*.35",40),st())
    T('touchMove',[(130,220,1)])
    print('pushed sideways, upside down:',wait("G.S.ud===1&&G.P.uy<-.5",30),st());pg.screenshot(path=D+'live_ud.png')
    T('touchMove',[(80,170,1)])
    print('walked off the far end:',wait("!G.P.tb",60),st())
    T('touchEnd',[]);time.sleep(6);print('ants followed:',st(),pg.evaluate("G.ants.filter(a=>Math.hypot(a.x-G.P.x,a.z-G.P.z)<14).length+'/'+G.ants.length+' near'"))
    pg.evaluate("G.save()");pg.reload();pg.wait_for_function('window.READY===1');print('reload',pg.evaluate("[G.S.ud,G.S.v,G.S.gates.join(''),document.getElementById('play').textContent]"))
    b.close()
