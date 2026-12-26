// plays with real key presses and scripted aim: walk, sprint, jump, fire, reload, switch, grenade; then lets the match run
export default async({p,shot,wait})=>{await p.evaluate(()=>{BP.startMatch({mode:'casual',skill:0});BP.beginMatch();BP.step(170)});
 const st=()=>p.evaluate(()=>({x:+BP.me.x.toFixed(2),z:+BP.me.z.toFixed(2),y:+BP.me.y.toFixed(2),mag:BP.me.w[BP.me.cur].mag,cur:BP.me.cur,gear:BP.me.gearN,hp:BP.me.hp,phase:BP.sim.phase,side:BP.sim.sideOf(BP.me)}));
 const a=await st();await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');await p.evaluate(()=>BP.step(45));const b=await st();await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');
 console.log('sprint 1.5 s moved',Math.hypot(b.x-a.x,b.z-a.z).toFixed(2),'m');
 await p.keyboard.down('Space');await p.evaluate(()=>BP.step(8));const c=await st();await p.keyboard.up('Space');console.log('jump height at 0.27 s',c.y);await p.evaluate(()=>BP.step(30));
 await p.evaluate(()=>{BP.input.fire=true;BP.step(30);BP.input.fire=false});const d=await st();console.log('after 1 s of fire: magazine',d.mag);
 await p.keyboard.press('KeyR');await p.evaluate(()=>BP.step(90));console.log('after reload: magazine',(await st()).mag);
 await p.keyboard.press('Digit2');await p.evaluate(()=>BP.step(20));console.log('slot after 2:',(await st()).cur);await p.keyboard.press('KeyQ');await p.evaluate(()=>BP.step(20));console.log('slot after Q:',(await st()).cur);
 await p.keyboard.press('KeyG');await p.evaluate(()=>BP.step(40));console.log('grenades left',(await st()).gear,'in the air',await p.evaluate(()=>BP.sim.nades.length));
 await p.keyboard.down('KeyC');await p.evaluate(()=>BP.step(15));console.log('crouch',await p.evaluate(()=>+BP.me.cr.toFixed(2)));await p.keyboard.up('KeyC');
 await p.keyboard.down('Tab');await wait(300);console.log('scoreboard shown',await p.evaluate(()=>!document.getElementById('sboard').hidden));await shot('board');await p.keyboard.up('Tab');
 // let the bots play the match out while the player stands still
 const r=await p.evaluate(()=>{let n=0;while(BP.state=='match'&&n<60000){BP.step(30);n+=30}return{state:BP.state,t:BP.sim?BP.sim.t:0,score:BP.sim?BP.sim.score:0,n}});console.log(JSON.stringify(r));await wait(1500);await shot('result');
 console.log('profile',JSON.stringify(await p.evaluate(()=>({xp:BP.PF.xp,cr:BP.PF.cr,rp:BP.PF.rp,m:BP.PF.st.matches,h:BP.PF.hist.length}))))}
