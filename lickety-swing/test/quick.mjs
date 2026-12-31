// fast look: 1x pixels, few frames.  node test/quick.mjs <file> <tag> <tier> <shots,comma> [w h]
import {chromium} from 'playwright-core';
const [,,f,tag,q='0',o='title,play',w='390',h='844']=process.argv,S=(process.env.OUT||'/tmp')+'/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:1})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|fallback/i.test(m.text()))er.push(m.text().slice(0,1500))});
await p.addInitScript(q=>{window.__q=q;window.requestAnimationFrame=()=>0;let a=12345;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Date.now=()=>1767000000000},+q);
await p.goto('file://'+f);try{await p.waitForFunction(()=>window.__lick,null,{timeout:120000,polling:200})}catch(e){console.log('BOOT FAIL',er.slice(0,5),await p.evaluate(()=>document.getElementById('load').textContent));await b.close();process.exit(1)}
const T=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__lick.tick(d)},[n,d]),snap=n=>p.screenshot({path:S+tag+'-'+n+'.png',timeout:120000}),want=n=>o.split(',').includes(n);
await T(20);if(want('title'))await snap('title');
if(want('shop')){await p.click('#bShop');await T(30);await snap('shop');for(let i=0;i<5;i++)await p.click('#sR');await T(30);await snap('shop2');await p.click('#sX');await T(5)}
await p.mouse.move(+w/2,+h*.6);await p.mouse.down();await T(8);await p.mouse.up();await p.evaluate(()=>{__bot=true;__lick.save.tut=9});await T(60);if(want('play'))await snap('play');
if(want('ms')){const ms=await p.evaluate(()=>{const g=__lick.R.getContext(),px=new Uint8Array(4),a=[];for(let i=0;i<14;i++){const t=performance.now();__lick.tick(1/60);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return a[7]});console.log(tag,q,'median ms',ms.toFixed(0))}
if(want('pause')){await p.click('#bP');await T(3);await p.waitForTimeout(700);await snap('pause');await p.click('#res');await T(3)}
if(want('over')){await p.evaluate(()=>{__bot=false;__lick.kill()});for(let i=0;i<40&&await p.evaluate(()=>__lick.state)!=='over';i++)await T(6,1/30);await T(10);await p.waitForTimeout(1200);await snap('over')}
for(const z of [1,2,3,4])if(want('z'+z)){await p.evaluate(z=>{__lick.warp(z*350+25);__lick.zone(z)},z);await T(40,.05);await T(6);await snap('z'+z)}
if(want('bee')){await p.evaluate(()=>{const s=__lick.s;__lick.warp(900);});await T(30,.03);await snap('bee')}
console.log('errors',er.slice(0,6));await b.close();
