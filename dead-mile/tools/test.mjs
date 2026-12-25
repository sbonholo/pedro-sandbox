import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const OUT=(process.env.OUT||'/tmp')+'/',args=process.argv.slice(2),W=+(args[1]||1280),H=+(args[2]||720);
const MOB=process.env.MOB;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const p=await b.newPage(MOB?{viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:W,height:H}});
const errs=[];p.on('console',m=>{const t=m.text();if(!/ReadPixels|GPU stall|AudioContext/.test(t)&&(m.type()=='error'||m.type()=='warning'))errs.push(t.slice(0,400))});p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join(' | ')));
await p.goto('file://'+process.cwd()+'/index.html');const t0=Date.now();
await p.waitForFunction(()=>window.__dm&&window.__dm.mode=='title',null,{timeout:180000}).catch(()=>errs.push('never reached title'));console.log('title after',Date.now()-t0,'ms');
const shot=n=>p.screenshot({path:OUT+n+'.png'});const ev=f=>p.evaluate(f);
const scn=args[0]||'look';
if(scn=='mob'){await p.waitForTimeout(800);await shot('m_title');await p.tap('#mNew');await p.waitForTimeout(300);await shot('m_card');await p.tap('#cardGo');await p.waitForTimeout(2500);await shot('m_play');await ev(()=>{__dm.I.pause=true});await p.waitForTimeout(600);await shot('m_pause');await p.tap('#pSet');await p.waitForTimeout(300);await shot('m_set')}
if(scn=='look'){await p.waitForTimeout(1500);await shot('title');await p.click('#mNew');await p.waitForTimeout(400);await shot('card');await p.click('#cardGo');await p.waitForTimeout(3000);await shot('play1');
 await ev(()=>{const d=__dm;d.P.yaw=.6;d.P.pit=-.05});await p.waitForTimeout(1500);await shot('play2');
 await ev(()=>{const d=__dm;d.P.x=-8;d.P.z=20;d.P.yaw=-2.4;d.P.pit=0;d.G.picked.add('pistol')});await p.waitForTimeout(2500);await shot('play3');
 await ev(()=>{const d=__dm;d.I.aimTog=true;d.P.yaw=-1.9});await p.waitForTimeout(2000);await shot('play4')}
if(scn.startsWith('zoo')){const c=+(scn.split(':')[1]||0);await ev(()=>{__dm.save.open=4});await p.evaluate(c=>{const d=__dm;d.save.cur=null;d.begin(c)},c);await p.waitForTimeout(800);
 await ev(()=>{const d=__dm,P=d.P;if(!P.cur){P.guns.pistol=12;P.cur='pistol';d.hero.gun.userData.pistol.visible=true}P.yaw=0;P.pit=-.02;const t=['walker','widow','brute','runner','walker','widow'];t.forEach((k,i)=>d.spawnZ({type:k,x:P.x+(i-2.5)*1.15,z:P.z+3.6+((i*7)%3)*.9,mode:i==5?'crawl':'idle',ry:Math.PI+.2*(i-2.5)}));d.I.aimTog=true;d.log={god:1};d.G.bot=null;window.__god=setInterval(()=>{P.hp=100},100)});
 await p.waitForTimeout(2500);await shot('zoo'+c+'a');await ev(()=>{for(const z of __dm.G.zs)z.alert=true});await p.waitForTimeout(3500);await shot('zoo'+c+'b');await ev(()=>{__dm.I.fire=true});await p.waitForTimeout(1200);await shot('zoo'+c+'c');await ev(()=>{__dm.I.fire=false})}
if(scn.startsWith('run')){const from=+(scn.split(':')[1]||0),to=+(scn.split(':')[2]||4),fs=await import('fs');const bot=fs.readFileSync('tools/bot.js','utf8');
 await ev(()=>{__dm.save.open=4});
 for(let c=from;c<=to;c++){await p.evaluate(c=>{const d=__dm;d.save.cur=null;d.begin(c);d.G.turbo=10},c);await p.evaluate(bot);await ev(()=>{__dm.log.god=1});let lastStep='',t=Date.now(),shots=0;
  for(;;){await p.waitForTimeout(2500);const st=await ev(()=>{const d=__dm;return{mode:d.mode,ch:d.G.ch,step:d.G.step,hp:d.P.hp|0,zs:d.G.zs.filter(z=>!z.dead).length,gt:d.G.time|0,x:d.P.x.toFixed(0),z:d.P.z.toFixed(0),min:d.log.minHp|0,stuck:d.log.stuck||0,cur:d.P.cur,res:JSON.stringify(d.P.res),kills:d.G.stats.kills}});
   const k=st.ch+':'+st.step;if(k!=lastStep){console.log('  step',k,JSON.stringify(st));lastStep=k;if(shots<3&&st.step>0){await shot('c'+c+'_s'+st.step);shots++}}
   if(st.mode=='dead'){console.log('  DIED',JSON.stringify(st));await ev(()=>document.getElementById('dRetry').click());await p.evaluate(bot);await ev(()=>{__dm.G.turbo=10;__dm.log.god=1})}
   if(st.mode=='card'||st.mode=='end'){console.log(' chapter',c,'done in',((Date.now()-t)/1000|0),'s real,',st.gt,'s game, kills',st.kills,'stuck',st.stuck);break}
   if(Date.now()-t>420000){console.log(' TIMEOUT ch',c,JSON.stringify(st));await shot('timeout'+c);break}}}}
console.log(await ev(()=>{const d=__dm;return JSON.stringify({mode:d.mode,step:d.G.step,zs:d.G.zs.length,P:[d.P.x.toFixed(1),d.P.z.toFixed(1)],cur:d.P.cur})}));
console.log(errs.length?errs.slice(0,12).join('\n'):'no errors');await b.close();
