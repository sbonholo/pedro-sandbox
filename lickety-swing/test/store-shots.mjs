// Icon and store pictures, from the real game
import {chromium} from 'playwright-core';import fs from 'fs';
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});const only=process.argv[3]?.split(',');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [name,w,h,d] of [['icon',1200,1200,2],['iphone69',440,956,3],['ipad13',1032,1376,2],['phone',360,720,3]]){if(only&&!only.includes(name))continue;
 const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d})).newPage();p.on('pageerror',e=>console.log(e.message));
 await p.addInitScript(()=>{window.__q=0;window.requestAnimationFrame=()=>0;let a=4242;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Date.now=()=>1767000000000});
 await p.goto('file://'+process.cwd()+'/store/www/index.html');await p.waitForFunction(()=>window.__lick,null,{timeout:200000,polling:200});
 const sc=s=>p.evaluate(s=>{__lick.G.scale=s;dispatchEvent(new Event('resize'))},s);const T=(n,dt=1/60)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__lick.tick(dt)},[n,dt]);
 const shot=async n=>{await sc(1);await T(2,.008);await p.screenshot({path:`${out}/${name}-${n}.png`,timeout:200000});await sc(.2)};
 await sc(.2);await T(60);
 if(name==='icon'){await p.addStyleTag({content:'.ly{display:none!important}'});await shot('raw');await p.close();continue}
 await p.evaluate(()=>{__lick.save.coins=640;__lick.save.best=3120;__lick.save.tut=9;__lick.save.own=['lick','berry','mango','bubble']});
 await shot('1-title');await p.mouse.click(w/2,h*.45);await p.evaluate(()=>{__bot=true});
 // wait for a good moment: golden tongue on a swing, alive with 3 hearts
 const good=async()=>{for(let i=0;i<400;i++){const g=await p.evaluate(()=>{__lick.tick(1/60);const s=__lick.s;s.hp=3;return s.mode==='swing'&&s.gold&&s.flies.filter(f=>f.x>s.x&&f.x<s.x+13).length>2});if(g)break}};
 await T(90);await good();await shot('2-pond');
 let k=3;for(const [z,n] of [[1,'sunset'],[2,'night'],[3,'blossom'],[4,'grotto']]){await p.evaluate(z=>{__lick.warp(z*350+25);__lick.zone(z)},z);for(let i=0;i<4;i++)await T(20,.05);await T(100);await good();await shot(k+++'-'+n)}
 console.log(name,await p.evaluate(()=>__lick.state));await p.close()}
await b.close();
