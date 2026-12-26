export default async({p,shot,wait})=>{await p.evaluate(()=>{BP.adapt=false;BP.startMatch({mode:'train'});BP.beginMatch();BP.step(40);BP.look.yaw=-.3;BP.step(5)});await wait(1500);await shot('fp_rifle');
 await p.evaluate(()=>{BP.input.adsTog=true;BP.step(20)});await wait(900);await shot('fp_ads');
 await p.evaluate(()=>{BP.input.adsTog=false;BP.input.slot=1;BP.step(30)});await wait(900);await shot('fp_pistol');
 await p.evaluate(()=>{BP.input.slot=2;BP.step(30)});await wait(900);await shot('fp_knife')}
