import {chromium} from 'playwright-core';import assert from 'assert';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:360,height:640}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__q=3;window.requestAnimationFrame=f=>0});await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>window.__lick,null,{timeout:100000,polling:200});await p.evaluate(()=>{__lick.G.scale=.35;dispatchEvent(new Event('resize'))});
const T=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__lick.tick(d)},[n,d]);const st=()=>p.evaluate(()=>({st:__lick.state,m:__lick.s.mode,c:__lick.s.coins,sc:__lick.save.coins,g:__lick.s.grabs,perf:__lick.s.perfects,rev:__lick.s.revived}));
const die=async()=>{for(let i=0;i<20&&(await st()).st!=='over';i++){await p.evaluate(()=>{if(__lick.s.mode!=='dead')__lick.kill()});await T(30)}};
await p.mouse.move(180,400);await p.mouse.down();
// real finger: hold, let go on gold, hold again
let holding=true;for(let i=0;i<900;i++){const g=await p.evaluate(()=>{__lick.tick(1/60);const s=__lick.s;return{g:s.gold,m:s.mode,t:!!s.target,vy:s.vy,y:s.y}});if(holding&&g.m==='swing'&&g.g){await p.mouse.up();holding=false}else if(!holding&&g.m==='air'&&(g.vy<3)&&g.t){await p.mouse.down();holding=true}}
let a=await st();console.log('finger play',a);assert(a.g>5&&a.perf>3);
console.log('draw calls',await p.evaluate(()=>__lick.R.info.render));
if(holding)await p.mouse.up();
if(a.m!=='dead'){await p.click('#bP');assert.equal((await st()).st,'pause');await T(30);await p.screenshot({path:'/tmp/claude-0/s/084529950449/scratchpad/pause.png'});await p.click('#res');assert.equal((await st()).st,'play');}
await p.evaluate(()=>{__lick.s.coins=60});await die();a=await st();console.log('over',a);assert.equal(a.st,'over');const bank=a.sc;assert(bank>=60);
await p.waitForTimeout(700);await p.screenshot({path:'/tmp/claude-0/s/084529950449/scratchpad/over.png'});
await p.click('#cont');a=await st();assert(a.st==='play'&&a.rev&&a.sc===bank-40);await T(20);await die();a=await st();assert.equal(a.sc>=bank-40,true);assert(await p.isHidden('#cont'));
const before=a.sc;await p.click('#go');assert.equal((await st()).st,'play');await p.keyboard.down('Space');await T(40);await p.keyboard.up('Space');await die();a=await st();console.log('second run',a,before);assert(a.sc>=before);
await p.click('#home');await p.click('#bShop');await p.evaluate(()=>{__lick.save.coins=100});await p.click('#sR');await p.click('#sB');assert.equal((await st()).sc,0);await p.click('#sB');assert.equal((await st()).st,'title');
await p.reload();await p.waitForFunction(()=>window.__lick,null,{timeout:100000,polling:200});await p.evaluate(()=>{__lick.G.scale=.35;dispatchEvent(new Event('resize'))});assert.equal(await p.evaluate(()=>__lick.save.skin),'berry');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true})});await p.mouse.click(180,300);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));assert.equal((await st()).st,'pause');
// long bot soak through the drawing code
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});__bot=true});await p.click('#res');for(let r=0;r<3;r++){for(let i=0;i<40&&(await st()).st==='play';i++)await T(50,.05);if((await st()).st==='over')await p.click('#go')}
console.log('soak ok, geometries',await p.evaluate(()=>JSON.stringify(__lick.R.info.memory)),'errors',errs);assert(!errs.length);await b.close();
