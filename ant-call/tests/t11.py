from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates)if(!g.hill)g.hp=0;G.go();for(let i=0;i<20;i++)G.step(1/30);G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.go();G.step(1/30)}G.pause()};window.R=(n=6)=>{for(let i=0;i<n;i++)G.render(.05);G.hud(1)};window.TR=()=>{G.ren.info.autoReset=false;G.ren.info.reset();G.render(.016);const r=G.ren.info.render;G.ren.info.autoReset=true;return 'calls '+r.calls+' tris '+(r.triangles/1e6).toFixed(2)+'M'};window.put=(x,z,n)=>{G.P.x=x;G.P.z=z;G.P.y=G.W.H(x,z);while(G.ants.length<n)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.x=x+Math.random()*8-4;a.z=z+3+Math.random()*5;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z}}"
S=[('_p',pre),
('tunnel',"()=>{const t=G.TUN[0];put(t.a.x+3,t.a.z+7,14);G.C.yaw=0;run(.5);G.S.q={t:'carry',k:'berry',n:3,p:1};G.BUF.rush=12;G.C.yaw=0;G.C.px=G.P.x;G.C.pz=G.P.z;R(10);return TR()}"),

('bird',"()=>{put(6,22,20);G.C.yaw=0;run(.3);G.bird();run(2.9);G.C.px=G.P.x;G.C.pz=G.P.z;R(4);return TR()}"),
('hill',"()=>{const g=G.gates.find(g=>g.hill);put(g.x+2,g.z+19,60);G.ants.forEach((a,i)=>{if(i<32){a.s='idle';G.assign(a,g)}});G.C.yaw=0;run(4);G.P.x=g.x+2;G.P.z=g.z+19;G.C.yaw=0;G.C.px=G.P.x;G.C.pz=G.P.z;R(8);return TR()+' reds '+G.foes.filter(f=>f.guard).length}"),
]
sel=sys.argv[1:]
run([s for s in S if s[0][0]=='_' or not sel or s[0] in sel],960,540)
