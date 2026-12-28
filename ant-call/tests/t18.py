from shot import run
pre="()=>{document.getElementById('title').remove();for(const g of G.gates)if(!g.hill)g.hp=0;G.go();for(let i=0;i<10;i++)G.step(1/30);G.foes.length=0;window.run=(s)=>{for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.go();G.step(1/30)}};return 1}"
T=[('_p',pre),
('_follow',"""()=>{const r=[];for(const ti of[2,0,1]){const t=G.W.TUBES[ti],i0=Math.ceil(t.s0/t.L*t.n),e0=t.P[i0],md=t.P[t.n>>1];let tx=md.x-e0.x,tz=md.z-e0.z;const tl=Math.hypot(tx,tz);tx/=tl;tz/=tl;G.foes.length=0;G.P.tb=null;G.P.ko=0;G.P.x=e0.x-tx*8;G.P.z=e0.z-tz*8;G.P.y=G.W.SH(G.P.x,G.P.z);G.P.tcd=0;G.P.vx=G.P.vz=0;
 while(G.ants.length<24)G.newAnt(G.P.x,G.P.z);G.ants.forEach((a,i)=>{a.tb=null;a.x=G.P.x-tx*(2+i%6)+(i%5-2);a.z=G.P.z-tz*(2+i%6)+((i*7)%5-2);a.s='follow';a.o=null});
 let on=0,ud=0,stop=0,boarded=0,nan=0;
 for(let i=0;i<700;i++){G.foes.length=0;if(!G.P.tb){G.C.yaw=Math.atan2(-tx,-tz);G.C.man=9;G.inp.x=0;G.inp.y=boarded?0:-1}else{boarded=1;G.C.man=-1;const f=G.P.tb.s/t.L;G.inp.y=-1;G.inp.x=(f>.4&&f<.6&&stop<120)?1:0;if(G.inp.x){G.inp.y=0;stop++}}
  if(G.lvq())G.pick(0);G.step(1/30);const n=G.ants.filter(a=>a.tb).length;on=Math.max(on,n);ud=Math.max(ud,G.ants.filter(a=>a.tb&&a.uy<-.3).length);if(G.ants.some(a=>!isFinite(a.x+a.y+a.z)))nan=1;if(boarded&&!G.P.tb&&i>400)break}
 G.inp.x=G.inp.y=0;const at=[G.P.x.toFixed(0),G.P.z.toFixed(0)];run(8);
 r.push('tube'+ti+' boarded '+boarded+' playerOff '+at+' farEnd '+t.P[t.n].x.toFixed(0)+','+t.P[t.n].z.toFixed(0)+' maxAntsOn '+on+' maxUpsideDown '+ud+' stillOn '+G.ants.filter(a=>a.tb).length+' nearPlayer '+G.ants.filter(a=>Math.hypot(a.x-G.P.x,a.z-G.P.z)<14).length+'/'+G.ants.length+' ud '+G.S.ud+' NaN '+nan)}return r.join(' || ')}"""),
('_peach',"()=>{G.P.tb=null;const m=G.items.find(i=>i.k==='peach');while(G.ants.length<60)G.newAnt(m.x,m.z+6);G.ants.forEach((a,i)=>{a.tb=null;a.x=m.x+(i%8)-4;a.z=m.z+6+(i/8|0)*.5;a.s='idle';a.o=null;if(m.crew.length<50)G.assign(a,m)});G.P.x=m.x;G.P.z=m.z+10;let t=0;while(!m.dead&&t<200){G.foes.length=0;run(2);t+=2;if(t===10)window.p10=[m.x.toFixed(0),m.z.toFixed(0),m.on]}return 'peach at '+[m.x.toFixed(0),m.z.toFixed(0)]+' home '+!!m.dead+' in '+t+'s at10 '+p10+' done '+G.S.done.peach}"),
('_nectar',"()=>{const l=G.W.LOTUS[0];G.P.tb=null;G.P.x=l.x;G.P.z=l.z;const f=G.S.food;run(.3);return 'nectar '+G.S.nectar+' food+'+(G.S.food-f)+' y '+G.P.y.toFixed(2)+' lotusY '+l.y.toFixed(2)+' lotus '+G.W.LOTUS.map(l=>l.x.toFixed(0)+','+l.z.toFixed(0)).join(' ')}"),
('_trap',"""()=>{const {W}=G;const out=[];let n=0,bad=0;const d={x:0,z:0};const test=(x0,z0,rad)=>{const p={x:x0,z:z0};for(let t=0;t<3000;t++){W.homeDir(p.x,p.z,d);p.x+=d.x*12/30;p.z+=d.z*12/30;W.pushOut(p,rad);if(Math.hypot(p.x,p.z)<5)return null}return p};
for(let z=-150;z<170;z+=3)for(let x=-150;x<180;x+=3){if(!W.reach(x,z)||W.clearAt(x,z)<1)continue;n++;const p=test(x,z,.7);if(p){bad++;if(out.length<8)out.push([x,z,'->',p.x.toFixed(1),p.z.toFixed(1)])}}return JSON.stringify({n,bad,out})}"""),
]
run(T,160,90)
