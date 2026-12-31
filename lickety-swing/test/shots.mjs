import {chromium} from 'playwright-core';
// same seed + same robot in both versions so pictures match
export async function shoot(file,tag,tiers,vp={width:390,height:844},only){const S='/tmp/claude-0/s/084529950449/scratchpad/';
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 for(const q of tiers){const p=await (await b.newContext({viewport:vp,deviceScaleFactor:2})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|fallback/i.test(m.text()))er.push(m.text().slice(0,900))});
  await p.addInitScript(q=>{window.__q=q;window.requestAnimationFrame=()=>0;let a=12345;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Date.now=()=>1767000000000},q);
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__lick,null,{timeout:200000,polling:200});
  const T=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__lick.tick(d)},[n,d]);const snap=n=>p.screenshot({path:S+tag+q+'-'+n+'.png',timeout:120000});
  const want=n=>!only||only.includes(n);
  await T(26);if(want('title'))await snap('title');await p.mouse.move(vp.width/2,vp.height*.6);await p.mouse.down();await T(8);await p.mouse.up();await p.evaluate(()=>{__bot=true;__lick.save.tut=9});await T(60);if(want('play'))await snap('play');
  const ms=await p.evaluate(()=>{const g=__lick.R.getContext(),px=new Uint8Array(4),a=[];for(let i=0;i<14;i++){const t=performance.now();__lick.tick(1/60);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return a[7]});
  console.log(tag,q,vp.width+'x'+vp.height,'median ms',ms.toFixed(0),er.slice(0,4));
  for(const z of [1,2,3,4])if(want('z'+z)){await p.evaluate(z=>{__lick.warp(z*350+25);__lick.zone(z)},z);await T(40,.05);await T(6);await snap('z'+z)}
  await p.close()}
 await b.close()}
const [,,f,t,q,o,w,h]=process.argv;await shoot(f,t,q.split(',').map(Number),w?{width:+w,height:+h}:undefined,o&&o!=='all'?o.split(','):undefined);
