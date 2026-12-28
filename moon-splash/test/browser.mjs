import {chromium} from 'playwright-core';import fs from 'fs';
const exe=['/usr/bin/google-chrome','/opt/pw-browsers/chromium'].find(f=>fs.existsSync(f));
const b=await chromium.launch({executablePath:exe,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const [,,mode='phone',out='/tmp']=process.argv,vp=mode==='phone'?{width:390,height:844}:mode==='land'?{width:844,height:390}:{width:1000,height:640};
const p=await(await b.newContext({viewport:vp})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text()))errs.push(m.text().slice(0,900))});
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(500);
const Tk=(n,d=1/60)=>p.evaluate(([n,d])=>{for(let i=0;i<n;i++)__ms.tick(d)},[n,d]),S=n=>p.screenshot({path:`${out}/${mode}-${n}.png`});
await Tk(30);await S('title');await p.click('#bPlay');await Tk(8);await S('start');await p.evaluate(()=>{window.__bot=true});
const until=async(f,max=60)=>{for(let i=0;i<max;i++){if(await p.evaluate(f))return true;await Tk(4,.045)}return false};
await until('__ms.r.air&&__ms.r.vy<5');await S('air1');await until('!__ms.r.air&&__ms.r.y<-22');await S('sea');
if(mode==='phone'){await p.evaluate(()=>{Object.assign(__ms.r.up,{tail:12,splash:8,kick:8});__ms.r.safe=500});
 for(const h of[60,130,250,380,575,960,1310]){await p.evaluate(h=>{const r=__ms.r;r.air=true;r.y=h-2;r.vy=60;r.vx=60;r.items=[]},h);await Tk(26);await S('h'+h);if(h>500){for(let k=0;k<14&&!await p.evaluate(h=>Object.keys(__ms.r.touched).length>=(h>1300?3:h>900?2:1),h);k++){await p.evaluate(()=>{__ms.r.vy=60});await Tk(5)}await Tk(9);await S('t'+h)}}
 await p.evaluate(()=>{const r=__ms.r;r.air=false;r.items=[];r.y=-25;r.a=0;r.s=30;r.safe=0;r.kx=r.x-34;__bot=false});await Tk(40);await p.evaluate(()=>{const r=__ms.r;r.kx=r.x-30;r.air=false;r.y=-20;r.a=0;r.items=[]});await Tk(6);await S('kraken');await p.evaluate(()=>{__ms.r.air=false;__ms.r.y=-20;__ms.r.kx=__ms.r.x-4});await Tk(26);await S('caught');await p.waitForTimeout(1500);await S('over');
 await p.evaluate(()=>{__ms.sv.stars=9000});await p.click('[data-u="0"]');await p.click('#bKeep');await Tk(10);console.log('keep',await p.evaluate('__ms.st'));await p.click('#bPause');await S('pause');await p.click('#bEnd');await p.click('#bHome');await p.click('#bSkin');for(let i=0;i<8;i++){await Tk(6);await S('skin'+i);await p.click('#sB');await p.click('#sR')}await p.click('#sX');await p.click('#bUps');await S('ups');await p.click('#bBack')}
console.log(mode,await p.evaluate(()=>JSON.stringify({st:__ms.st,peak:__ms.r.peak|0,i:__ms.R3.info.render,save:!!localStorage.length})),'errors:',errs);await b.close();
