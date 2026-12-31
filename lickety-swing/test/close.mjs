// big pictures of the small things (bees, moths, the fish).  node test/close.mjs <file> <tag>
import {chromium} from 'playwright-core';
const [,,f,tag]=process.argv,S=(process.env.OUT||'/tmp')+'/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1000,height:1300},deviceScaleFactor:1})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{window.__q=0;window.requestAnimationFrame=()=>0;let a=777;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
await p.goto('file://'+f);await p.waitForFunction(()=>window.__lick,null,{timeout:120000,polling:200});
const sc=s=>p.evaluate(s=>{__lick.G.scale=s;dispatchEvent(new Event('resize'))},s),T=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__lick.tick(d)},[n,d]);
const shot=async n=>{await sc(1);await T(2,.004);await p.addStyleTag({content:'.ly{opacity:.0}'});await p.screenshot({path:S+tag+'-'+n+'.png',timeout:200000});await sc(.15)};
await sc(.15);await T(20);await p.mouse.click(500,700);await p.evaluate(()=>{__bot=true;__lick.save.tut=9;__lick.warp(3*350+60);__lick.zone(3)});
const until=async(fn,max=900)=>{for(let i=0;i<max;i++){if(await p.evaluate(fn))return true}return false};
console.log('bee',await until(()=>{__lick.tick(1/60);const s=__lick.s;s.hp=3;return s.bees.some(b=>!b.dead&&b.x>s.x+2&&b.x<s.x+9)}));await shot('bee');
console.log('moth',await until(()=>{__lick.tick(1/60);const s=__lick.s;s.hp=3;return s.anchors.some(a=>a.kind==='moth'&&a.x>s.x-2&&a.x<s.x+10)}));await shot('moth');
await p.evaluate(()=>{__bot=false;__lick.kill()});console.log('fish',await until(()=>{__lick.tick(1/60);const o=__lick.G.sc.children.find(c=>c.userData.j);return o&&o.visible&&o.position.y>-1},600));await shot('fish');
console.log('errors',er);await b.close();
