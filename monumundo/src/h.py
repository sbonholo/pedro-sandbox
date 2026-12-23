import sys
from playwright.sync_api import sync_playwright
from PIL import Image
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def page(p,vw=396,vh=755,dpr=2,loc='pt-BR'):
    g=p.chromium.launch(args=ARGS).new_page(viewport={'width':vw,'height':vh},device_scale_factor=dpr,locale=loc,has_touch=True);g.set_default_timeout(90000)
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:print('CON',m.text[:300]) if m.type=='error' else 0);g.goto('file:///home/claude/g/test.html');g.wait_for_timeout(1800);g.evaluate('__t.hold(true)');return g
ALL="__t.S.hint={crown:1,drag:1,turn:1,soft:1,aim:1,drop:1,tap:1,dump:1}"
R=lambda g,f:(g.evaluate('for(let i=0;i<3;i++)__t.render(4000,1);__t.render(16,1)'),g.screenshot(path=f))
def sheet(fs,o='m.png',w=396,h=755,cols=6):
    n=len(fs);m=Image.new('RGB',(min(n,cols)*w,-(-n//cols)*h))
    for i,f in enumerate(fs):m.paste(Image.open(f).convert('RGB').resize((w,h)),(i%cols*w,i//cols*h))
    m.save(o)
BOT="(n)=>{const o=__t;for(let k=0,q=0;k<n&&q<4000&&o.mode==='play'&&!o.crown;q++){const a=o.a;if(!a){for(const f of o.FL)o.send(...f);o.step(40);continue}const b=o.places(o.G,a.k).sort((x,y)=>o.rate(x)-o.rate(y))[0];a.s=b.s;a.x=b.x;o.hard();k++;for(let z=0;z<9;z++)o.step(40)}for(let z=0;z<30;z++)o.step(40)}"
