from shot import run
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');G.gates[0].hp=0;G.go();for(let i=0;i<20;i++)G.step(1/30);G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++){G.step(1/30)}G.pause()};window.R=(n=6)=>{for(let i=0;i<n;i++)G.render(.05);G.hud(1)};window.put=(x,z,n)=>{G.P.x=x;G.P.z=z;G.P.y=G.W.H(x,z);while(G.ants.length<n)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.x=x+Math.random()*8-4;a.z=z+3+Math.random()*5;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z}}"
run([('_p',pre),
('phud',"()=>{put(6,24,18);G.S.q={t:'kill',n:2,p:1};G.BUF.jelly=14;const w=G.addItem('walnut',9,18);G.C.yaw=0;run(.4);G.bird();run(2.95);G.C.px=G.P.x;G.C.pz=G.P.z;R(4)}"),
('plvl',"()=>{G.addXp(140);G.go();G.step(1/30);return document.getElementById('sheet').hidden}")],390,844)
