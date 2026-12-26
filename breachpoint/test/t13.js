export default async({p,shot,wait})=>{await p.evaluate(()=>{BP.startMatch({mode:'casual',skill:1});BP.beginMatch();BP.step(60)});await wait(900);await shot('k_freeze');
 await p.evaluate(()=>{BP.step(200);BP.look.yaw+=.4});await wait(900);await shot('k_live');
 await p.evaluate(()=>{BP.step(400)});await wait(500);console.log('hint hidden later',await p.evaluate(()=>document.getElementById('keys').hidden))}
