from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');G.go();for(let i=0;i<20;i++)G.step(1/30);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++)G.step(1/30);G.pause()};window.R=(n=6)=>{for(let i=0;i<n;i++)G.render(.05)};window.lk=(x,z,dx,dy,dz,h)=>{const y=G.W.H(x,z);DBG={p:[x+dx,y+dy,z+dz],l:[x,y+h,z]};G.C.px=x;G.C.pz=z;R()};window.TR=()=>{G.ren.info.autoReset=false;G.ren.info.reset();G.render(.016);const r=G.ren.info.render;G.ren.info.autoReset=true;return 'calls '+r.calls+' tris '+(r.triangles/1e6).toFixed(2)+'M'}}"
S=[('_p',pre),
('mantis',"()=>{const f=G.foes.find(f=>f.k==='mantis');f.rot=.9;f.ph=.15;f.amp=1;G.P.x=f.x+40;lk(f.x,f.z,10,5,13,4.4)}"),
('thorn',"()=>{DBG=null;G.P.x=1;G.P.z=36;G.P.rot=0;G.C.yaw=Math.PI;G.C.px=1;G.C.pz=36;for(let i=0;i<16;i++){const a=G.newAnt(G.P.x+Math.random()*8-4,G.P.z-3-Math.random()*4);a.s='follow'}run(.6);G.C.yaw=Math.PI;R(10);return TR()}"),
('fight',"()=>{for(const g of G.gates)g.hp=0;run(.2);const f=G.foes.find(f=>f.k==='mantis');while(G.ants.length<80)G.newAnt(f.x+Math.random()*10-5,f.z-14+Math.random()*4);G.ants.slice(0,52).forEach(a=>{a.s='idle';G.assign(a,f)});G.ants.slice(52).forEach(a=>{a.s='follow'});G.P.x=f.x-3;G.P.z=f.z-17;G.C.yaw=Math.PI;G.C.px=G.P.x;G.C.pz=G.P.z;run(3.2);G.P.x=f.x-3;G.P.z=f.z-17;G.C.yaw=Math.PI;G.C.px=G.P.x;G.C.pz=G.P.z;R(8);return TR()+' mantis hp '+f.hp}"),
('flowers',"()=>{G.foes.length=0;G.P.x=-18;G.P.z=-16;G.C.yaw=.8;run(.3);G.C.yaw=.8;G.C.px=G.P.x;G.C.pz=G.P.z;R(10);return TR()}"),
('night',"()=>{G.tod(.84);const z=G.W.ZONES[1];G.P.x=z.x-14;G.P.z=z.z+12;G.ants.forEach((a,i)=>{if(i<30){a.x=G.P.x+Math.random()*8-4;a.z=G.P.z+3+Math.random()*5;a.s='follow';a.o=null}});G.C.yaw=0;run(1);G.C.yaw=0;G.C.px=G.P.x;G.C.pz=G.P.z;R(10);return TR()}"),
('dusk',"()=>{G.tod(.67);G.P.x=5;G.P.z=74;G.C.yaw=Math.PI;run(.5);G.C.yaw=Math.PI;G.C.px=G.P.x;G.C.pz=G.P.z;R(10);return TR()}"),
]
sel=sys.argv[1:]
run([s for s in S if s[0][0]=='_' or not sel or s[0] in sel],960,540)
