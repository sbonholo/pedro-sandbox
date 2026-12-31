import {chromium} from 'playwright-core';import assert from 'assert';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:180,height:320}});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const old={best:4321,far:900,coins:777,own:['lick','berry'],skin:'berry',snd:false,tut:2,mi:[2,3,4],ml:[1,1,0,0,0,0,0],runs:12};
await p.addInitScript(o=>{if(!localStorage.getItem('pedro-lickety-v1'))localStorage.setItem('pedro-lickety-v1',JSON.stringify(o))},old);
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>window.__lick,null,{timeout:200000,polling:200});
const now=()=>p.evaluate(()=>({tier:__lick.G.q().name,scale:__lick.G.scale,save:JSON.parse(localStorage.getItem('pedro-lickety-v1')),fps:__lick.fps}));
let a=await now();assert.deepEqual(a.save,old);console.log('old save kept; auto picked',a.tier);
await p.evaluate(()=>{__bot=true});await p.mouse.click(90,150);await p.waitForTimeout(6000);a=await now();console.log('live',a.tier,a.scale,a.fps.toFixed(1)+' fps (software drawing, tiny window)');
if(await p.isVisible('#bP')){await p.click('#bP');const seen=[];for(let i=0;i<4;i++){await p.click('#gfx');seen.push(await p.textContent('#gfx'))}console.log(seen.join(' | '),'|',await p.textContent('#fps'));}
console.log('errors',er);await b.close();
// battery saver: 30 per second forever must not lower quality
{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:80,height:140}});
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>window.__lick,null,{timeout:200000,polling:200});
console.log('30 cap:',await p.evaluate(()=>{const G=__lick.G;const s=G.tier;let min=1;for(let i=0;i<330;i++){__lick.tick(.0333);min=Math.min(min,G.scale)}return JSON.stringify({start:s,end:G.tier,scale:G.scale,lowest:min})}));
await b.close()}
