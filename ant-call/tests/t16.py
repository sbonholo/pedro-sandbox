from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates)if(!g.hill&&g.i<6)g.hp=0;G.go();for(let i=0;i<20;i++)G.step(1/30);G.foes.length=0;for(let i=0;i<30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.S.goal=6;G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.pause()};window.R=(n=6)=>{for(let i=0;i<50;i++)G.uc(1/30);for(let i=0;i<n;i++)G.render(.03);G.hud(1)};window.put=(x,z,n,yaw)=>{G.P.tb=null;G.P.x=x;G.P.z=z;while(G.ants.length<n)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.tb=null;a.x=x+Math.random()*6-3;a.z=z+Math.random()*6-3;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z;G.C.yaw=G.C.yawT=yaw||0};window.cam=(p,l)=>{window.DBG={p,l}};window.tube=(ti,f,dth,n)=>{G.tubeTo(ti,f);G.P.tb.th+=dth;G.C.man=-1;const t=G.W.TUBES[ti];G.ants.slice(0,n).forEach((a,i)=>{a.s='follow';a.tb={t,s:t.L*f-2-i*.8,th:G.P.tb.th+(a.seed-.5)*5,h:0}});G.step(1/30);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z}}"
S={
'r1':"()=>{window.DBG=null;put(56,59,16,-2.356);G.RF.cd=0;G.P.x=60;G.P.z=55;G.C.man=-1;run(2.6);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z;R(4);return G.RF.on+' u '+G.RF.u.toFixed(0)}",
'r2':"()=>{window.DBG=null;G.C.man=-1;run(6.5);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z;R(4);return G.RF.on+' u '+G.RF.u.toFixed(0)}",
'r3':"()=>{window.DBG=null;G.RF.on=0;G.ants.forEach(a=>{if(a.s==='ride')a.s='follow'});put(240,150,10,0);G.tubeTo(9,.5);G.P.tb.s=G.P.tb.t.s1-.6;G.P.tb.th+=2.2;G.C.man=-1;run(.6);G.go();G.dash();run(3.2);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z;R(4);return !!G.P.gl+' y '+G.P.y.toFixed(1)}",
'r4':"()=>{G.P.gl=null;cam([96,7,124],[100,1.5,112]);put(108,118,8,0);run(.5);R(4)}",
'r5':"()=>{cam([47,6,49],[38,0,32]);put(46,44,10,-2.356);run(.6);R(4)}",
}
names=sys.argv[1:] or list(S)
run([('_p',pre)]+[(n,S[n]) for n in names],1280,720)
