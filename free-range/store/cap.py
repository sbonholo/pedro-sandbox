import json,sys
from playwright.sync_api import sync_playwright
dev=sys.argv[1];only=sys.argv[2] if len(sys.argv)>2 else '12345678'
W,H,D=(440,956,3) if dev=='iphone' else (1032,1376,2) if dev=='ipad' else (512,512,2)
FAST=len(sys.argv)>3
if FAST:D=1
IT=[['bigcoop',5,-8,.0,1],['coop',-7,-6,.4,1],['windmill',9.5,-14,0,1],['barn',-5,-15,.25,1],['oak',5.5,-2.5,1,1],['apple',-10,4,2,1],['cherry',-13,-3,0,1],['maple',11,-4,0,1],['trough',2,-1,1.87,1],['feeder',-3,1,0,1],['well',-7.5,1.5,0,1],['sunflower',7,-4,0,1],['sunflower',8,-4.4,0,1],['tulips',-8,-3.4,0,1],['lavender',-9.4,-3.6,0,1],['flowers',2,-5.4,0,1],['rose',-3.4,-4.8,0,1],['lamp',1,-6,0,1],['lamp',-2.5,-4,0,1],['lamp',6.4,1,0,1],['shop',9.5,5.5,-.8,1],['picnic',6.5,10,.3,1],['arch',0,17.5,0,1],['hay',-11,-7,.4,1],['hay',-12.4,-7,1,1],['stones',0,3,0,1],['hydrangea',10,-5.6,0,1],['pumpkin',-15,9,0,1],['pumpkin',-13,9,0,1]]+[['corn',-16+i*1.5,13+j*1.5,0,1] for i in range(5) for j in range(3)]+[['wheat',9+i*1.6,13+j*1.6,0,1] for i in range(4) for j in range(2)]
BR=['red','barred','buff','easter','sunrise','leghorn','red','buff','barred','leghorn']
def farm(big=True):
    s=dict(v=1,day=14,goal=22,hunts=5,t=.36,money=4820,corn=260,wx='clear',wxT=1e9,fairAt=99,bullAt=99,gift=1,thrown=9,got=99,sold=99,n14=1,n12=1,n7=1,items=IT if big else IT[1:2]+[['trough',2,-1,1.87,1],['apple',-10,4,2,1],['oak',5.5,-2.5,1,1],['sunflower',5,-1,0,1],['tulips',-3,-3.4,0,1]],land=(['east','west','north','south'] if dev=='icon' else ['east','west']) if big else [],helpers=[],nests=[],eggs=[],birds=[],basket=dict(brown=24,white=8,cream=11,blue=5,olive=2,pink=0,gold=1),vals=410)
    if not big:s.update(day=1,goal=0,hunts=0,t=.3,money=60,corn=25,vals=0,basket={},earned=0)
    N=['Henrietta','Pepper','Daisy','Olive','Clover','Hazel','Maple','Ginger','Nutmeg','Poppy','Biscuit','Waffles','Peaches','Dottie','Mabel','Opal','Rusty','Juniper','Sunny','Pearl','Fern','Ruby']
    n=22 if big else 4
    import random;random.seed(5)
    for i in range(n):s['birds'].append(dict(id='b%d'%i,x=random.uniform(-6,6) if big else [-1.5,.6,1.4,-.4][i],z=random.uniform(0,10) if big else [2,.6,3,4][i],name=N[i],breed=BR[i%10] if big else 'red' if i%2 else 'buff',sex='m' if i in(0,11) and big else 'f',age=1 if i<17 else .12,hunger=.6,thirst=.1,dirty=0,happy=1,trust=.8,egg=.2,mom='b1' if i>=17 else None))
    if big:
        CN=[('swiss','Snowdrop','f',5),('holstein','Moomoo','f',0),('holstein','Hugo','m',3),('swiss','Rosemary','f',2)]
        s['cows']=[dict(x=-7+i*2,z=8+i%2*2.4,va=v,breed=b,name=n_,id='c%d'%i,hunger=.2,thirst=.1,age=1,sex=x,size=1,milk=.3,trust=.8,preg=0,rest=0,gen=1.05) for i,(b,n_,x,v) in enumerate(CN)]
        s['stock']=[dict(k=k,x=x,z=z,va=v,name=n_,id='s'+n_,hunger=.2,thirst=.1,age=1,sex='f',size=1,gen=1,wool=.4,trust=.8,preg=0,rest=0) for k,x,z,v,n_ in [('pig',7,6,0,'Hamlet'),('pig',9,8,1,'Truffles'),('sheep',-4,12,0,'Cotton'),('sheep',-2,13,1,'Woolly'),('sheep',4,12,2,'Nimbus')]]
        s['dog']=1
    return s
with sync_playwright() as p:
    def shoot(key,big,js,settle=None):
        if key not in only:return
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=D,has_touch=True,is_mobile=True,locale='en-US');pg=c.new_page();pg.set_default_timeout(400000)
        pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        pg.add_init_script("localStorage.setItem('pedro-free-range-1',%s);localStorage.setItem('pedro-free-range-tutorial','1');localStorage.setItem('pedro-free-range-set',JSON.stringify({v:8,q:'low',s:0,m:0,grid:0,lang:'en'}))"%json.dumps(json.dumps(farm(big))))
        pg.goto('file:///home/claude/pedro-sandbox/free-range/index.html');pg.wait_for_timeout(3500);pg.evaluate("__g.set({paused:true})");pg.click('#go');pg.wait_for_timeout(300)
        pg.evaluate("()=>{const g=__g;g.G.wxT=1e9;g.setBuyer(null);g.G.rich=0;g.fin=n=>{%s;g.pump(9000);for(let q=0;q<6;q++){g.ren.shadowMap.needsUpdate=true;g.step(1,.02)}document.querySelector('#toasts').textContent=''}}"%("" if FAST else "g.SET.q='ultra';g.applyQ()"))
        pg.evaluate(js);pg.wait_for_timeout(1800)
        if settle:pg.evaluate(settle);pg.wait_for_timeout(500)
        pg.evaluate("document.querySelector('#toasts').textContent=''");pg.screenshot(path=f'raw/{dev}_{key}.png',timeout=400000);print(key,flush=True);b.close()
    Z=1 if dev=='iphone' else .82
    shoot('1',True,"()=>{const g=__g;g.F.x=0;g.F.z=-1;g.set({dist:%g,yaw:.2});g.step(50,.05);g.fin(2)}"%(37*Z))
    shoot('2',False,"()=>{const g=__g;g.F.x=0;g.F.z=2;g.set({dist:%g,yaw:.25});g.step(30,.05);g.fin(2)}"%(14*Z))
    shoot('3',True,"()=>{const g=__g;g.set({dist:%g,yaw:.5});g.F.x=1;g.F.z=5;for(let k=0;k<5;k++){for(let i=0;i<6;i++)g.dropCorn(1+Math.random()*3-1.5,5+Math.random()*3-1.5);for(let i=0;i<30;i++)g.sim(.05)}for(let i=0;i<78;i++)g.sim(.05);let x=0,z=0,n=0;for(const b of g.birds)if(Math.hypot(b.x-1,b.z-5)<4){x+=b.x;z+=b.z;n++}g.F.x=x/n;g.F.z=z/n+.8;g.step(25,.02);g.fin(1)}"%(8.5*Z))
    shoot('4',True,"()=>{const g=__g;for(let i=0;i<7;i++)for(let j=0;j<6;j++)g.addItem(j<3?'corn':'wheat',18.5+i*1.7,-4.5+j*2,0,1);const q=g.addItem('tractor',26.5,17,Math.PI);g.F.x=26.5;g.F.z=17;g.goDrive(q);g.ACT.till('carrot');g.set({yaw:.3});g.pts.set(9,{x:innerWidth*.5,y:innerHeight*.3});g.step(62,.05);g.fin(1)}")
    shoot('5',True,"()=>{const g=__g;g.goFish();g.step(20,.05);g.fishTap();let n=0;while(g.trip.st!='bite'&&n++<900)g.trip.tick(.03);g.fishTap();g.trip.fk='trout';g.trip.w=3.1;n=0;while(g.trip.st=='reel'&&n++<3000){g.trip.hold=g.trip.z<g.trip.x;g.trip.tick(.03)}g.step(26,.04);g.fin(1)}")
    shoot('6',True,"()=>{const g=__g;g.addItem('truck',15,10,0);g.G.wool=6;g.goTown();for(let i=0;i<330;i++){const t=g.trip,b=l=>t.ob.some(o=>o.k!='coin'&&o.l==l&&o.m.position.z>-20&&o.m.position.z<4);if(b(t.ln)){const o=[t.ln-1,t.ln+1].filter(q=>q>=0&&q<3&&!b(q));if(o.length)g.lane(o[0]-t.ln)}t.tick(.03);if(i>150&&t.ob.some(o=>o.k=='cow'&&o.m.position.z>-32&&o.m.position.z<-18))break}g.pump(9000);g.SET.q=%s;g.applyQ();g.frame(.01)}"%("'low'" if FAST else "'ultra'"),"()=>{__g.frame(.001)}")
    shoot('7',True,"()=>{const g=__g;g.goPal('marco');for(let i=0;i<40;i++)g.trip.tick(.05);g.pump(9000);document.querySelector('.pc button')?.click();g.SET.q=%s;g.applyQ();g.frame(.01)}"%("'low'" if FAST else "'ultra'"),"()=>{__g.frame(.001)}")
    shoot('8',True,"()=>{const g=__g;const P=[[-2.6,3.4,1.9],[1.4,1.2,-1.2],[2.6,5.2,-2.2],[-4.2,7,2.4]];g.cows.forEach((c,i)=>{c.x=P[i][0];c.z=P[i][1];c.yaw=P[i][2];c.set('stand',{d:99})});const Q=[[-1.6,6.6,.5],[.9,7.6,-.5],[-.4,4.6,.4],[3.4,8,-.9],[-3,9.4,.9]];g.stock.forEach((c,i)=>{c.x=Q[i][0];c.z=Q[i][1];c.yaw=Q[i][2];c.set('stand',{d:99})});g.F.x=0;g.F.z=5.6;g.set({dist:%g,yaw:.05});g.step(14,.05);g.fin(1)}"%(12*Z))
    shoot('9',True,"()=>{const g=__g;const b=g.birds.find(b=>b.breed=='red'&&b.sex=='m');b.x=0;b.z=9;b.yaw=.75;b.set('look',{d:99});g.birds.forEach(q=>{if(q!=b){q.x-=30}});g.cows.concat(g.stock).forEach(c=>c.x-=30);g.items.filter(i=>i.k=='lamp'||i.k=='feeder').forEach(i=>i.o.visible=false);g.F.x=0;g.F.z=9;const c=document.createElement('style');c.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.append(c);g.set({dist:3,yaw:0});g.step(30,.02);g.fin(1);const s=b,y=g.H(s.x,s.z),c2=g.cam;c2.fov=19;c2.updateProjectionMatrix();c2.position.set(s.x+.25,y+.62,s.z+2.05);c2.lookAt(s.x-.02,y+.62,s.z);c2.updateMatrixWorld();g.ren.render(g.scene,c2)}")
