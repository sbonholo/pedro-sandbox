from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates){g.hp=0}G.S.goal=11;G.S.up.nest=6;G.go();for(let i=0;i<90;i++)G.step(1/30);while(G.ants.length<112){const a=G.newAnt(100+Math.random()*8,-2+Math.random()*8,Math.random()<.15)}G.P.x=100;G.P.z=4;window.run=(s)=>{for(let i=0;i<s*30;i++)G.step(1/30)};window.R=(n=14)=>{for(let i=0;i<n;i++)G.render(.05);G.ren.info.autoReset=false;G.ren.info.reset();G.render(.016);const r=G.ren.info.render;G.ren.info.autoReset=true;return 'calls '+r.calls+' tris '+(r.triangles/1e6).toFixed(2)+'M '+TRI()};G.callStart();run(1.5);G.stop();G.foes.length=0}"
T=[('_p',pre),
('swarm',"()=>{G.inp.y=-1;run(1.2);G.inp.y=0;return R()}"),
('_melon',"()=>{const m=G.items.find(i=>i.k==='melon');G.ants.forEach(a=>{if(m.crew.length<112)G.assign(a,m)});G.P.x=m.x-2;G.P.z=m.z+14;let t=0;while(!m.dead&&t<90){run(1);t++;if(t===6)window.P6=[m.x,m.z,m.on]}window.tt=t;return 'melon home:'+!!m.dead+' '+t+'s '+P6}"),
('_big',"()=>{const out=[];for(const k of['cookie','strawberry']){const m=G.items.find(i=>i.k===k);G.ants.forEach((a,i)=>{if(m.crew.length<m.max){a.x=m.x+(i%10)-5;a.z=m.z+8;G.assign(a,m)}});let t=0;while(!m.dead&&t<120){run(1);t++}out.push(k+!!m.dead+t+' on'+m.on)}return out.join()}"),
('melon',"()=>{const m=G.addItem('melon',30,-4);m.big=1;m.yaw=.3;G.ants.forEach((a,i)=>{if(m.crew.length<112){a.x=30+(i%11)-5;a.z=2+(i/11|0)*.6;a.s='idle';G.assign(a,m)}});run(5);G.P.x=m.x+1;G.P.z=m.z+13;G.C.yaw=.25;G.C.px=G.P.x;G.C.pz=G.P.z;run(.4);return R(16)+' on'+m.on}"),
('fight',"()=>{const f=G.addFoe('spider',14,14);G.P.x=8;G.P.z=26;G.P.rot=2.6;G.ants.slice(0,46).forEach((a,i)=>{a.x=14+i%7-3;a.z=20+(i/7|0);G.assign(a,f)});G.ants.slice(46,75).forEach(a=>{a.x=8+Math.random()*5;a.z=29+Math.random()*4;a.s='follow';a.o=null});G.C.yaw=0;run(3);G.P.x=8;G.P.z=27;G.C.px=8;G.C.pz=27;return R(14)}"),
]
sz=dict(desk=(1280,720),phone=(390,844),land=(844,390))[sys.argv[1]]
run([(n if n[0]=='_' else n+'_'+sys.argv[1],j) for n,j in T],*sz,q=sys.argv[2] if len(sys.argv)>2 else '1')
