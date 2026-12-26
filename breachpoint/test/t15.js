export default async({p,shot,wait})=>{await wait(800);await shot('n_menu');await p.click('[data-go=ops]');await wait(700);await shot('n_ops');
 await p.evaluate(()=>document.querySelector('[data-a="tab:side:1"]')?.click());await wait(900);await shot('n_ops2');
 await p.evaluate(()=>{BP.adapt=false;BP.startMatch({mode:'casual',skill:1});BP.beginMatch();BP.step(100)});await wait(1200);
 // look at the team-mates standing at the start
 await p.evaluate(()=>{const me=BP.me,S=BP.sim;const q=S.P.find(q=>q!==me&&q.team==me.team);BP.look.yaw=Math.atan2(-(q.x-me.x),-(q.z-me.z));BP.look.pitch=-.12;BP.step(3)});await wait(1200);await shot('n_team');
 await p.evaluate(()=>{BP.step(260)});await wait(1200);await shot('n_go');
 // a fallen target on the training range
 await p.evaluate(()=>{BP.startMatch({mode:'train'});BP.beginMatch();BP.step(40);const S=BP.sim,me=BP.me,q=S.P[2];for(let i=0;i<70&&q.alive;i++){const dx=q.x-me.x,dz=q.z-me.z;BP.look.yaw=Math.atan2(-dx,-dz);BP.look.pitch=Math.atan2((q.y+1.2)-S.eye(me),Math.hypot(dx,dz));BP.input.fire=i%8==7;BP.step(1)}BP.input.fire=false;BP.input.adsTog=true;for(let i=0;i<20;i++)BP.step(1)});await wait(700);await shot('n_fall')}
