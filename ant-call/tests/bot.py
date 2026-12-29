from shot import run
bot="""()=>{const {S,P,C,ants,items,foes,gates,W}=G;document.getElementById('title').style.display='none';document.getElementById('hud').classList.add('on');G.go();
window.LOG=[];window.tm=0;window.st='';const dir={x:0,z:0};
window.botRun=(secs)=>{const dt=1/30;let end=tm+secs;while(tm<end){tm+=dt;
 if(G.lvq()){G.pick(0);window.picks=(window.picks||0)+1}const f=G.followers(),n=ants.length;C.yaw=0;C.man=9;P.tcd=1;
 // upgrades
 if(Math.random()<.02){const c=[20,60,140,260,420,640];if(n>=G.cap()-2&&S.up.nest<6&&S.food>=c[S.up.nest]){S.food-=c[S.up.nest];S.up.nest++}else if(S.food>300&&S.up.jaws<5){S.food-=150;S.up.jaws++;if(S.up.sold<4)S.up.sold++}}
 let goal=null,min=0;const gt=gates.find(g=>(g.hill||g.i<6)&&!g.dead&&n>=g.need+(g.hill?26:6)&&(!g.hill||S.gates[4]));const BG={stag:[0,30],spider:[1,50],mantis:[3,64]};const boss=foes.find(b=>b.boss&&BG[b.k]&&!b.dead&&S.gates[BG[b.k][0]]&&n>=BG[b.k][1]);
 const Bg=items.filter(i=>i.big&&W.reach(i.x,i.z)&&n>=i.need+4&&!i.crew.length).sort((a,b)=>a.need-b.need)[0];
 if(gt){goal=gt;min=gt.need+3}else if(boss){goal=boss;min=BG[boss.k][1]-4}else if(Bg){goal=Bg;min=Bg.need}
 else{let b=1e9;for(const i of items){if(i.sink||i.big||i.crew.length>=i.need||i.fall||!W.reach(i.x,i.z)||i.need>n*.8)continue;const d=Math.hypot(i.x-P.x,i.z-P.z)+i.need;if(d<b){b=d;goal=i}}min=goal?goal.need:0}
 let tx=0,tz=6;const enough=f>=min;if(!enough&&!window.busy){const a=ants.filter(a=>a.s==='idle'||(a.s==='carry'&&a.o&&(a.o.on||0)<a.o.need&&a.t>2)).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];if(a){tx=a.x;tz=a.z}if(!G.calling())G.callStart()}
 else{G.stop();window.cl=0;if(goal){tx=goal.x;tz=goal.z}}
 if(tz<-46&&tx<-62&&!(P.x<-72&&P.z<-26)){tx=-91;tz=-28}
 const d=Math.hypot(tx-P.x,tz-P.z);let dx=(tx-P.x)/(d||1),dz=(tz-P.z)/(d||1);
 // path through hub when zones differ
 if(d>40||(goal&&enough&&!goal.gate&&W.edge((P.x+tx)/2,(P.z+tz)/2)>0)){if(Math.hypot(P.x,P.z)>Math.hypot(tx,tz)&&Math.hypot(P.x,P.z)>30){W.homeDir(P.x,P.z,dir);dx=dir.x;dz=dir.z}else{const z=[[0,-60],[-60,-5],[56,-6],[0,60],[40,40]].sort((a,b)=>Math.hypot(a[0]-tx,a[1]-tz)-Math.hypot(b[0]-tx,b[1]-tz))[0];if(Math.hypot(P.x,P.z)<46&&Math.hypot(tx,tz)>50){const e=Math.hypot(z[0]-P.x,z[1]-P.z)||1;dx=(z[0]-P.x)/e;dz=(z[1]-P.z)/e}}}
 const near=goal&&enough&&Math.hypot(goal.x-P.x,goal.z-P.z)<goal.r+(goal.foe?9:6);
 if(window.busy&&(window.busy!==goal||goal.dead))window.busy=0;if(near||window.busy){window.busy=goal&&(goal.foe||goal.gate)&&!goal.dead?goal:0;if(goal){G.setT(goal);G.send(goal.hill&&f<=18?false:1)}G.inp.x=G.inp.y=0;if(goal&&goal.foe&&Math.hypot(goal.x-P.x,goal.z-P.z)<9){G.inp.x=-dx;G.inp.y=-dz}if(window.busy&&f===0&&Math.random()<.01)window.busy=0}
 else{G.send(false);const wob=Math.sin(tm*.7)*.35;G.inp.x=dx-dz*wob;G.inp.y=dz+dx*wob}
 G.step(dt);if(Math.round(tm*30)%10===0)G.hud(.34);
 const s='g'+S.goal+' z'+S.gates.join('')+' b'+Object.keys(S.boss)+' d'+Object.keys(S.done)+' a'+S.aphids+' bd'+Object.keys(S.badges).length+' L'+S.lvl+' hill'+S.hill+' nut'+S.nuts+' q'+S.qn+' nec'+(S.nectar||0);if(s!==st){st=s;LOG.push(Math.round(tm)+'s '+s+' ants'+n+' food'+S.food)}
 for(const a of ants)if(!isFinite(a.x+a.z+a.rot+a.ph)){LOG.push('NaN ant '+a.s);tm=1e9;break}}
 return Math.round(tm)+' ants'+ants.length+'/'+G.cap()+' foll'+G.followers()+' food'+S.food+' home'+S.home+' P'+P.x.toFixed(0)+','+P.z.toFixed(0)+' hp'+P.hp+' items'+items.length+' foes'+foes.length+' IT:'+items.filter(i=>i.crew.length).map(i=>i.k+'('+i.x.toFixed(0)+','+i.z.toFixed(0)+')'+(i.on||0)+'/'+i.need+' L'+i.lift.toFixed(1)+' v'+Math.hypot(i.vx,i.vz).toFixed(1)).join(' ')+' st:'+JSON.stringify(ants.reduce((o,a)=>{o[a.s]=(o[a.s]||0)+1;return o},{}))}}"""
L=[('_b',bot)]
for i in range(22): L.append(('_%d'%i,'()=>{const t=performance.now();const r=botRun(120);return r+" cpu/step "+((performance.now()-t)/3600).toFixed(2)+"ms"}'))
L.append(('_log','()=>LOG.join("\\n")'))
L.append(('late',"()=>{G.render(.016);G.render(.016);const i=G.ren.info;return JSON.stringify(i.render)+JSON.stringify(i.memory)}"))
run(L,960,540)
