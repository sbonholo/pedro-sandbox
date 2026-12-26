export default async({p,shot,wait})=>{await wait(600);await shot('m_menu');
 await p.tap('[data-go=play]');await wait(500);await shot('m_play');
 await p.evaluate(()=>document.querySelector('[data-a=start]').scrollIntoView());await p.tap('[data-a=start]');await wait(1200);await shot('m_lobby');await wait(3500);
 console.log('state after lobby',await p.evaluate(()=>BP.state));await p.evaluate(()=>BP.step(200));await wait(800);await shot('m_live');
 // every touch button at least 44 px and inside the screen; none overlapping another
 console.log(JSON.stringify(await p.evaluate(()=>{const bs=[...document.querySelectorAll('#touch .tb')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect();return{k:b.dataset.k,x:r.x|0,y:r.y|0,w:r.width|0,h:r.height|0}});const bad=bs.filter(b=>b.w<44||b.h<44||b.x<0||b.y<0||b.x+b.w>innerWidth||b.y+b.h>innerHeight).map(b=>b.k),over=[];for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],b=bs[j];if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)over.push(a.k+'/'+b.k)}return{n:bs.length,bad,over}})));
 // joystick: drag on the left moves the player; drag on the right turns
 const a=await p.evaluate(()=>[BP.me.x,BP.me.z,BP.look.yaw]);const m=p.touchscreen;await m.touchStart(120,250);await m.touchMove(120,190);await p.evaluate(()=>BP.step(30));await m.touchEnd();
 await m.touchStart(600,200);await m.touchMove(660,200);await m.touchEnd();await p.evaluate(()=>BP.step(3));const b=await p.evaluate(()=>[BP.me.x,BP.me.z,BP.look.yaw]);console.log('stick moved',Math.hypot(b[0]-a[0],b[1]-a[1]).toFixed(2),'m; look turned',(b[2]-a[2]).toFixed(3),'rad');
 await p.tap('#bFire');const mag0=await p.evaluate(()=>BP.me.w[BP.me.cur].mag);await p.evaluate(()=>{BP.input.fire=true;BP.step(10);BP.input.fire=false});console.log('fire: magazine',mag0,'->',await p.evaluate(()=>BP.me.w[BP.me.cur].mag));
 await p.tap('#bPause');await wait(500);await shot('m_pause');console.log('paused',await p.evaluate(()=>!document.getElementById('pause').hidden))}
