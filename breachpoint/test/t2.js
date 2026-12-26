export default async({p,shot,wait})=>{await p.evaluate(()=>{BP.adapt=false;BP.startMatch({mode:'casual',skill:1});BP.beginMatch();BP.step(215);BP.look.yaw+=.5});await wait(1500);await shot('live');
 await p.evaluate(()=>{BP.look.yaw-=1.2;BP.step(2)});await wait(1200);await shot('live2');
 // hold the trigger for a second: how far does the view move?
 const r=await p.evaluate(()=>{const me=BP.me,a=[BP.cam.rotation.x,BP.cam.rotation.y];let mx=0,my=0;BP.input.fire=true;for(let i=0;i<30;i++){BP.step(1);mx=Math.max(mx,Math.abs(BP.cam.rotation.x-a[0]));my=Math.max(my,Math.abs(BP.cam.rotation.y-a[1]))}BP.input.fire=false;return{pitchDeg:+(mx*57.3).toFixed(2),yawDeg:+(my*57.3).toFixed(2),shots:me.shots,shed:BP.shed}});console.log('1 s of automatic fire moved the view by',JSON.stringify(r));
 await p.evaluate(()=>{BP.input.adsTog=true;BP.step(20)});await wait(1200);await shot('ads')}
