# auto graphics: feed fake frame times
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name,fn in {'60fps phone':'16.7','low power 30fps':'33.3','slow, helped by steps':'10+16*G.qual()[1]*(.5+.5*G.qual()[2])*(G.qual()[0]?1.2:1)','waits for the screen (steps of 16.7)':'16.7*Math.ceil((10+13*G.qual()[1]*(.5+.5*G.qual()[2])*(G.qual()[0]?1.2:1))/16.7)','busy 15s then fine':'k<900?26-2*G.AD.i:16.7'}.items():
        c=b.new_context(viewport={'width':200,'height':400},device_scale_factor=3,is_mobile=True,has_touch=True);pg=c.new_page();pg.set_default_timeout(200000)
        pg.on('pageerror',lambda e:print('E:',str(e)[:300]))
        pg.goto('file:///home/claude/antcall/dist/index.html?still=1');pg.wait_for_function('window.READY===1')
        print(name,pg.evaluate("()=>{const o=[JSON.stringify(G.qual())];for(let k=0;k<9000;k++){G.adapt(%s);const s=JSON.stringify(G.qual());if(s!==o[o.length-1])o.push(s)}return o.join(' > ')}"%fn));c.close()
    b.close()
