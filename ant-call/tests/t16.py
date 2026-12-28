from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates)if(!g.hill&&g.i<6)g.hp=0;G.go();for(let i=0;i<20;i++)G.step(1/30);G.foes.length=0;for(let i=0;i<30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.S.goal=6;G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.pause()};window.R=(n=6)=>{for(let i=0;i<50;i++)G.uc(1/30);for(let i=0;i<n;i++)G.render(.03);G.hud(1)};window.put=(x,z,n,yaw)=>{G.P.tb=null;G.P.x=x;G.P.z=z;while(G.ants.length<n)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.tb=null;a.x=x+Math.random()*6-3;a.z=z+Math.random()*6-3;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z;G.C.yaw=G.C.yawT=yaw||0};window.cam=(p,l)=>{window.DBG={p,l}};window.tube=(ti,f,dth,n)=>{G.tubeTo(ti,f);G.P.tb.th+=dth;G.C.man=-1;const t=G.W.TUBES[ti];G.ants.slice(0,n).forEach((a,i)=>{a.s='follow';a.tb={t,s:t.L*f-2-i*.8,th:G.P.tb.th+(a.seed-.5)*5,h:0}});G.step(1/30);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z}}"
S={
'g1':"()=>{cam([150,55,70],[204,0,128]);put(180,96,16,0);run(.6);R(4)}",
'g2':"()=>{cam([204,14,172],[204,5,130]);put(204,148,20,0);run(.6);R(4)}",
'g3':"()=>{window.DBG=null;put(204,147,20,0);run(1);R(4)}",
'g4':"()=>{window.DBG=null;put(160,108,16,3.6);run(1);R(4)}",
'g5':"()=>{window.DBG=null;put(158,104,10,0);G.tubeTo(8,.6);G.C.man=-1;run(2);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z;R(4);return [G.P.y.toFixed(1),G.P.uy.toFixed(2)]}",
'g6':"()=>{window.DBG=null;put(-103,131,24,0);G.sky();run(1.2);R(4);return G.inn().toFixed(2)}",
'g7':"()=>{cam([-108,60,150],[-108,0,128]);put(-103,131,24,0);run(.5);R(4)}",
'g8':"()=>{window.DBG=null;for(const g of G.gates)if(!g.hill)g.hp=0;run(1);put(-76,114,12,0);run(1.2);R(4)}",
'g9':"()=>{window.DBG=null;put(-108,158,12,0);run(1.2);R(4)}",
'g10':"()=>{window.DBG=null;put(232,146,12,2.4);run(1);R(4)}",
}
names=sys.argv[1:] or list(S)
run([('_p',pre)]+[(n,S[n]) for n in names],1280,720)
