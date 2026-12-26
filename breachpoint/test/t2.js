export default async({p,shot,wait})=>{await wait(800);
 await p.evaluate(()=>{BP.startMatch({mode:'casual',skill:1});BP.beginMatch();BP.step(215);BP.look.yaw+=.5});await wait(900);await shot('live');
 await p.evaluate(()=>{BP.input.adsTog=true});await wait(900);await shot('ads');
 await p.evaluate(()=>{BP.input.adsTog=false;BP.input.slot=1});await wait(1500);await shot('pistol');
 await p.evaluate(()=>{BP.input.slot=2});await wait(1500);await shot('knife')}
