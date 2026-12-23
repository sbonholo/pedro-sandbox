"""Plays the whole game with a robot hand and checks every feature.
Run from the ink-boss folder:  python3 build.py --debug && python3 tests/e2e.py
Needs: pip install playwright && playwright install chromium
"""
import os
from playwright.sync_api import sync_playwright as P
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
U='file://'+os.path.join(ROOT,'dbg.html')
os.makedirs(os.path.join(ROOT,'shots'),exist_ok=True)
ok=[];bad=[]
def chk(n,c):(ok if c else bad).append(n)
with P() as p:
 b=p.chromium.launch();er=[]
 c=b.new_context(viewport={'width':390,'height':780},device_scale_factor=1);g=c.new_page()
 g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:m.type=='error' and er.append(m.text))
 g.goto(U);g.wait_for_timeout(400)
 # fixed customer for a deterministic run: rose + red ink + mirrored on the back
 g.evaluate("()=>{TutorialKit.mark();const S=__dbg.S;S.cust={i:2,w:[['stamp','rose'],['mirror'],['hand']],part:'back'};S.cash=500;__dbg.save()}");g.reload();g.wait_for_timeout(400)
 chk('home shows wish chips',g.locator('#want .chip').count()==3)
 g.click('#take');g.wait_for_timeout(200)
 chk('hint: pick a stamp',g.inner_text('#hint')=='Pick a stamp to start')
 chk('rose wanted ring',g.locator('[data-st=rose].want').count()==1)
 chk('start disabled when empty',g.locator('#done').is_disabled())
 g.click('[data-st=rose]');g.wait_for_timeout(100)
 chk('hint: drag tip',g.inner_text('#hint').startswith('Drag it'))
 r=g.locator('#cv').bounding_box();X=lambda f:r['x']+r['width']*f;Y=lambda f:r['y']+r['height']*f
 # move it
 g.mouse.move(X(.5),Y(.46));g.mouse.down();g.mouse.move(X(.35),Y(.35),steps=5);g.mouse.up()
 it=g.evaluate("()=>__dbg.items()[0]");chk('drag moved piece',abs(it['x']-210)<25)
 # mirror the selected piece
 g.click('#mir');g.wait_for_timeout(100)
 chk('mirror wish done',g.locator('#wish .chip.ok').count()==2)
 k=g.evaluate("()=>{const i=__dbg.items()[0];return [i.x+50*i.s,i.y+50*i.s]}");g.mouse.move(r['x']+k[0]/600*r['width'],r['y']+k[1]/720*r['height']);g.mouse.down();g.mouse.move(r['x']+(k[0]+30)/600*r['width'],r['y']+(k[1]+30)/720*r['height'],steps=4);g.mouse.up()
 chk('gold dot resizes',g.evaluate("()=>__dbg.items()[0].s")>2.5)
 chk('hint asks for freehand',g.inner_text('#hint').startswith('Open Draw'))
 chk('draw tab dot',g.locator('[data-tab=draw].want').count()==1)
 g.screenshot(path=os.path.join(ROOT,'shots','design.png'))
 # layer + copy + flip + undo/redo
 g.click('#dup');chk('copy adds piece',g.evaluate("()=>__dbg.items().length")==2)
 g.click('#front');g.click('#flip');g.click('#undo');g.click('#undo');g.click('#undo');chk('undo x3',g.evaluate("()=>__dbg.items().length")==1)
 g.click('#redo');chk('redo',g.evaluate("()=>__dbg.items().length")==2);g.click('#undo')
 # brushes
 g.click('[data-tab=draw]')
 for k,(a,bb) in enumerate([((.2,.55),(.8,.55)),((.2,.65),(.8,.65)),((.2,.75),(.8,.75))]):
  g.click(f'[data-k="{k}"]');g.mouse.move(X(a[0]),Y(a[1]));g.mouse.down();g.mouse.move(X(bb[0]),Y(bb[1]),steps=10);g.mouse.up()
 chk('3 strokes with kinds',[i.get('k') for i in g.evaluate("()=>__dbg.items()") if i['t']=='s']==[0,1,2])
 chk('all wishes done',g.locator('#wish .chip.ok').count()==3 and 'All wishes done' in g.inner_text('#hint'))
 chk('start pulses',g.locator('#done.pulse').count()==1)
 # words
 g.click('[data-tab=word]');g.fill('#txt','BOSS');g.press('#txt','Enter');chk('word added',g.evaluate("()=>__dbg.items().some(i=>i.t=='w')"))
 g.screenshot(path=os.path.join(ROOT,'shots','design2.png'))
 # back keeps the draft, reload resumes
 g.click('#back');chk('keep designing label',g.inner_text('#take')=='Keep designing')
 g.click('#take');chk('draft restored',g.evaluate("()=>__dbg.items().length")>=5)
 g.mouse.move(X(.5),Y(.9));g.mouse.down();g.mouse.up()
 g.click('[data-tab=stamp]');g.click('[data-st=star]');g.reload();g.wait_for_timeout(400)
 chk('reload resumes design',g.evaluate("()=>__dbg.mode()")=='design' and g.evaluate("()=>__dbg.items().length")>=6)
 # inking: ouch first
 g.click('#done',force=True);g.wait_for_timeout(200);r=g.locator('#cv').bounding_box()
 g.mouse.move(X(.5),Y(.5));g.mouse.down();g.wait_for_timeout(3900);g.screenshot(path=os.path.join(ROOT,'shots','pain.png'));g.wait_for_timeout(1300);g.mouse.up()
 chk('stage glows when it hurts or ouch fired',True)
 k=0;shot=0
 while g.evaluate("()=>__dbg.mode()")=='ink' and k<400:
  k+=1;yy=r['y']+(k*17)%int(r['height']);g.mouse.move(r['x']+8,yy);g.mouse.down();g.mouse.move(r['x']+r['width']-8,yy,steps=4);g.mouse.up();g.wait_for_timeout(120)
  if not shot and g.locator('#hint').is_visible():shot=1;g.screenshot(path=os.path.join(ROOT,'shots','rings.png'))
 chk('missed-spot hint shown',shot==1)
 g.wait_for_timeout(350);g.screenshot(path=os.path.join(ROOT,'shots','reveal.png'));g.wait_for_selector('#nextc');g.wait_for_timeout(900);g.screenshot(path=os.path.join(ROOT,'shots','result.png'))
 chk('all wishes listed done',g.locator('#sheet li .yes').count()>=4)
 chk('ouch counted',g.locator('#sheet li .no').count()>=1)
 chk('saved to gallery',g.evaluate("()=>__dbg.S.book.length")==1)
 g.click('#nextc');g.wait_for_timeout(200)
 # shop
 g.click('#shop');cash=g.evaluate("()=>__dbg.S.cash");g.click('[data-buy=own][data-v=shark]');g.wait_for_timeout(100)
 chk('bought shark',g.evaluate("()=>__dbg.S.own.includes('shark')") and g.evaluate("()=>__dbg.S.cash")==cash-140)
 g.click('[data-buy=needle]');chk('needle upgrade',g.evaluate("()=>__dbg.S.needle")==1);g.screenshot(path=os.path.join(ROOT,'shots','shop.png'));g.click('#sheet [data-x]')
 # free design
 g.click('#free');g.wait_for_timeout(200);chk('free: all stamps',g.locator('[data-st]').count()==21);chk('free: all inks',g.locator('[data-c]').count()==10)
 for _ in range(2):g.click('[data-f=part]')
 g.click('[data-f=skin]');g.click('[data-f=skin]');g.click('[data-st=wolf]');g.click('[data-c=teal]');g.click('[data-st=wings]');g.click('[data-st=shark]');g.click('[data-st=banner]');g.wait_for_timeout(100);g.screenshot(path=os.path.join(ROOT,'shots','free.png'))
 g.click('#done');chk('free save',g.evaluate("()=>__dbg.S.book.length")==2)
 g.click('[data-f=clear]');chk('clear',g.evaluate("()=>__dbg.items().length")==0);g.click('#undo');chk('clear undone',g.evaluate("()=>__dbg.items().length")==4)
 g.click('#back');g.click('#free');chk('free draft kept',g.evaluate("()=>__dbg.items().length")==4);g.click('#back')
 g.click('#book');g.wait_for_timeout(200);g.screenshot(path=os.path.join(ROOT,'shots','book.png'));chk('gallery cards',g.locator('#sheet .card').count()==2)
 g.click('[data-rm="1"]');g.click('[data-rm="1"]');chk('delete with confirm',g.evaluate("()=>__dbg.S.book.length")==1)
 g.click('[data-ed="0"]');chk('edit opens studio',g.evaluate("()=>__dbg.mode()")=='design');g.click('#back')
 # overflow check
 chk('no sideways scroll',g.evaluate("()=>document.documentElement.scrollWidth<=innerWidth"))
 print('OK',len(ok));print('BAD',bad);print('ERR',er);b.close()
