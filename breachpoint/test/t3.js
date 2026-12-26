export default async({p,shot,wait})=>{await p.evaluate(()=>{BP.startMatch({mode:'casual',skill:1});BP.beginMatch();BP.step(215);BP.look.yaw+=.5;BP.input.adsTog=true});await wait(1500);
 const px=async tag=>{const b=await p.screenshot({clip:{x:300,y:150,width:680,height:400},encoding:'binary'});console.log(tag,'png bytes',b.length)};
 await px('ads');await p.evaluate(()=>{BP.post.rays=false});await wait(500);await px('rays off');
 await p.evaluate(()=>{BP.post.rays=true;BP.post.bloom=false});await wait(500);await px('rays on bloom off');
 await p.evaluate(()=>{BP.post.bloom=true;BP.post.u.scope.value=0});await wait(500);await px('both on');
 console.log(JSON.stringify(await p.evaluate(()=>({scope:BP.post.u.scope.value,ray:BP.post.u.ray.value,msaa:BP.post.msaa,rt:[BP.post.rt.width,BP.post.rt.height],fov:BP.cam.fov,ads:BP.me.ads,w:BP.me.w[BP.me.cur].id,xh:document.getElementById('scope').style.opacity}))))}
