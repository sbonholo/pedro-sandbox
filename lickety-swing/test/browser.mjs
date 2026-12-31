import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const [,,mode='phone']=process.argv;const vp=mode==='phone'?{width:390,height:844}:mode==='land'?{width:844,height:390}:{width:1000,height:640};
const c=await b.newContext({viewport:vp,deviceScaleFactor:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text()))errs.push(m.text().slice(0,600))});
await p.addInitScript(()=>{window.__q=0;const r=window.requestAnimationFrame.bind(window);window.__raf=r;window.requestAnimationFrame=f=>0;});
await p.goto('file:///home/claude/game-hd/index.html');await p.waitForTimeout(500);
const T=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__lick.tick(d)},[n,d]);const S=n=>p.screenshot({path:`/tmp/claude-0/s/084529950449/scratchpad/${mode}-${n}.png`});
await T(20);await S('title');
await p.mouse.move(vp.width/2,vp.height*.6);await p.mouse.down();await T(26);await S('grab');await p.mouse.up();
await p.evaluate(()=>{__bot=true});await T(70);await S('play1');
if(mode==='phone'){for(let z=1;z<5;z++){await p.evaluate(z=>__lick.warp(z*350+25),z);await p.evaluate(z=>__lick.zone(z),z);for(let k=0;k<5;k++)await T(12,.05);await T(16);await S('zone'+z)}
 await p.evaluate(()=>{__bot=false;__lick.kill()});await T(52);await S('fish');await T(120);await p.waitForTimeout(1300);await S('over');await p.click('#home');await p.evaluate(()=>{__lick.save.coins=800});await p.click('#bShop');await p.click('#sR');await p.click('#sR');await T(50);await S('shop');for(let i=0;i<3;i++)await p.click('#sR');await T(40);await S('shop2')}
console.log(mode,await p.evaluate(()=>JSON.stringify({st:__lick.state,d:__lick.s.dist|0,m:__lick.s.mode})),'errors:',errs);await b.close();
