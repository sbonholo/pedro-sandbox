// desktop menus: every section opens, buying and wearing work, settings stick, progress is saved
export default async({p,shot,wait})=>{await wait(500);await shot('d_menu');
 for(const s of['comp','ops','equip','store','career','settings']){await p.click(`[data-go=${s}]`);await wait(350);const n=await p.evaluate(()=>document.getElementById('pbody').children.length);console.log(s,'panel elements',n);await shot('d_'+s)}
 // buy the cheapest thing we can afford in the store
 await p.click('[data-go=store]');await wait(300);
 const buy=await p.evaluate(()=>{const before=BP.PF.cr,own=BP.PF.own.length;const b=[...document.querySelectorAll('#pbody [data-a^="buy:"]')].find(b=>!b.disabled&&!b.classList.contains('lock'));if(!b)return{none:[...document.querySelectorAll('#pbody [data-a]')].slice(0,6).map(b=>b.dataset.a)};const a=b.dataset.a;b.click();return{a,before}});console.log('buy',JSON.stringify(buy));await wait(300);
 console.log('after buy',JSON.stringify(await p.evaluate(()=>({cr:BP.PF.cr,own:BP.PF.own}))));await shot('d_store2');
 // weapons
 await p.click('[data-go=equip]');await wait(300);await p.evaluate(()=>document.querySelector('[data-a="wpn:pri:longbow"]')?.click());await wait(500);console.log('primary now',await p.evaluate(()=>BP.PF.eq.pri));await shot('d_equip2');
 // settings: change quality and sensitivity
 await p.click('[data-go=settings]');await wait(300);console.log('settings controls',await p.evaluate(()=>[...document.querySelectorAll('#pbody [data-a^="tab:"]')].map(b=>b.textContent).join(' | ')));
 const saved=await p.evaluate(()=>{try{return Object.keys(JSON.parse(localStorage.getItem('breachpoint.v1')||'{}')).join(',')}catch(e){return 'ERR '+e.message}});console.log('saved keys',saved);
 // hidden tab pauses the match
 await p.evaluate(()=>{BP.startMatch({mode:'tdm',skill:0});BP.beginMatch();BP.step(120)});
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await wait(200);
 console.log('paused when hidden',await p.evaluate(()=>!document.getElementById('pause').hidden));
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});
 const t0=await p.evaluate(()=>BP.sim.t);await wait(600);console.log('clock frozen while paused',await p.evaluate(t=>BP.sim.t==t,t0));await shot('d_pause')}
