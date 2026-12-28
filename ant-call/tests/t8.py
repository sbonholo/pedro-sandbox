from shot import run
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');G.gates[0].hp=0;G.gates[1].hp=0;G.S.aphids=5;G.S.food=140;G.go();for(let i=0;i<30;i++){G.step(1/30)}G.hud(1);G.hud(1);G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++)G.step(1/30);G.pause()};window.R=(n=6)=>{for(let i=0;i<n;i++)G.render(.05)};window.TR=()=>{G.ren.info.autoReset=false;G.ren.info.reset();G.render(.016);const r=G.ren.info.render;G.ren.info.autoReset=true;return 'calls '+r.calls+' tris '+(r.triangles/1e6).toFixed(2)+'M'}}"
run([('ptitle',"()=>{for(let i=0;i<3;i++)G.render(.016)}"),('_p',pre),
('pplay',"()=>{for(let i=0;i<22;i++){const a=G.newAnt(G.P.x+Math.random()*8-4,G.P.z+3+Math.random()*4);a.s='follow'}G.callStart();run(1.2);G.stop();G.C.px=G.P.x;G.C.pz=G.P.z;R(10);G.hud(1);return TR()}"),
('pgarden',"()=>{for(const g of G.gates)g.hp=0;run(.2);G.P.x=-4;G.P.z=84;G.ants.forEach(a=>{a.x=G.P.x+Math.random()*8-4;a.z=G.P.z+3+Math.random()*4;a.s='follow';a.o=null});G.C.yaw=Math.PI;run(1);G.C.yaw=Math.PI;G.C.px=G.P.x;G.C.pz=G.P.z;R(10);G.hud(1);return TR()}"),
('pmenu',"()=>{G.menu()}")],390,844)
