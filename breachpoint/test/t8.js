// an aim-bot plays as the human in every mode: proves hits, kills, deaths, respawns, grenades, planting and the results screen all run in the client
const run=async(p,opt,secs,label)=>{const r=await p.evaluate((opt,secs)=>{BP.startMatch(opt);BP.beginMatch();const S=BP.sim,me=BP.me;let n=0,planted=0;
  while(BP.state=='match'&&n<secs*30){n++;let best=null,bd=1e9;if(me.alive&&S.phase=='live')for(const q of S.P){if(q===me||!q.alive||!S.foes(me,q))continue;const d=Math.hypot(q.x-me.x,q.z-me.z);if(d<bd&&S.sees(me,q)){bd=d;best=q}}
   const I=BP.input;if(best){const dx=best.x-me.x,dz=best.z-me.z,ey=me.y+1.55,ty=best.y+1.25;BP.look.yaw=Math.atan2(-dx,-dz);BP.look.pitch=Math.atan2(ty-ey,Math.hypot(dx,dz));I.fire=n%3!=0;I.k.KeyW=false}else{I.fire=false;I.k.KeyW=n%90<60;if(n%200==0)BP.look.yaw+=1.3;if(n%333==0)I.one.nade=true}
   if(n%45==0&&me.w[me.cur].mag==0)I.one.reload=true;BP.step(1)}
  BP.input.fire=false;BP.input.k.KeyW=false;return{state:BP.state,t:S.t|0,k:me.k,d:me.d,a:me.a,shots:me.shots,hits:me.hits,score:JSON.stringify(S.score),xp:BP.PF.xp,rp:BP.PF.rp,m:BP.PF.st.matches}},opt,secs);console.log(label,JSON.stringify(r));return r};
export default async({p,shot,wait})=>{
 await run(p,{mode:'tdm',skill:0},400,'tdm');await wait(800);await shot('r_tdm');await p.click('#rmenu');await wait(400);console.log('back at',await p.evaluate(()=>BP.state));
 await run(p,{mode:'ffa',skill:1},400,'ffa');await wait(300);await p.click('#rmenu');await wait(300);
 await run(p,{mode:'gun',skill:0},500,'gun');await wait(300);await p.click('#rmenu');await wait(300);
 await run(p,{mode:'comp',skill:0,ranked:true},1500,'comp');await wait(800);await shot('r_comp');await p.click('#rmenu');await wait(400);
 await p.evaluate(()=>{BP.startMatch({mode:'train'});BP.beginMatch();BP.step(90)});await wait(600);await shot('r_train');console.log('training targets',await p.evaluate(()=>BP.sim.P.length))}
