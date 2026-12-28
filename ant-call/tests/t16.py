from shot import run
import sys
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates)if(!g.hill)g.hp=0;G.go();for(let i=0;i<20;i++)G.step(1/30);G.foes.length=0;for(let i=0;i<30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.S.goal=6;G.hud(1);G.pause();window.run=(s)=>{G.go();for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.pause()};window.R=(n=6)=>{for(let i=0;i<50;i++)G.uc(1/30);for(let i=0;i<n;i++)G.render(.03);G.hud(1)};window.put=(x,z,n,yaw)=>{G.P.tb=null;G.P.x=x;G.P.z=z;while(G.ants.length<n)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.tb=null;a.x=x+Math.random()*6-3;a.z=z+Math.random()*6-3;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z;G.C.yaw=G.C.yawT=yaw||0};window.cam=(p,l)=>{window.DBG={p,l}};window.tube=(ti,f,dth,n)=>{G.tubeTo(ti,f);G.P.tb.th+=dth;G.C.man=-1;const t=G.W.TUBES[ti];G.ants.slice(0,n).forEach((a,i)=>{a.s='follow';a.tb={t,s:t.L*f-2-i*.8,th:G.P.tb.th+(a.seed-.5)*5,h:0}});G.step(1/30);G.C.px=G.P.x;G.C.py=G.P.y;G.C.pz=G.P.z}}"
S={
'lk1':"()=>{put(104,86,16,3.3);run(1.2);R(4)}",
'lk2':"()=>{cam([98,30,74],[116,0,116]);put(104,86,16,0);run(.6);R(4)}",
'lk3':"()=>{cam([137,6,98],[147,4.5,79]);put(133,96,10,0);run(.5);R(4)}",
'lk4':"()=>{window.DBG=null;const l=G.W.LOTUS[2];put(l.x,l.z+5,8,0);run(.8);R(4)}",
'lk5':"()=>{window.DBG=null;put(107,90,14,3.3);tube(0,.5,3.14,14);run(2.5);R(4);return G.P.uy.toFixed(2)+' yaw '+G.C.yaw.toFixed(2)}",
'lk6':"()=>{window.DBG=null;put(84,66,14,3.3);tube(2,.42,0,14);run(2.5);R(4);return G.P.uy.toFixed(2)}",
'lk7':"()=>{window.DBG=null;put(134,78,14,3.3);tube(1,.5,1.5,14);run(2.5);R(4);return G.P.uy.toFixed(2)}",
'lk5b':"()=>{window.DBG=null;put(107,90,14,3.3);tube(0,.5,3.14,14);run(2.5);R(2);window.DBG=null;const t=G.P.tb.t,q=t.P[t.n>>1];const o=JSON.stringify({P:[G.P.x,G.P.y,G.P.z].map(v=>+v.toFixed(1)),cam:G.cam.position.toArray().map(v=>+v.toFixed(1)),q:[q.x,q.y,q.z].map(v=>+v.toFixed(1)),C:[G.C.px,G.C.py,G.C.pz,G.C.vx,G.C.vy,G.C.vz,G.C.sa,G.C.yaw].map(v=>+v.toFixed(2)),s:G.P.tb.s.toFixed(1),L:t.L.toFixed(1),rx:G.P.rx,us:G.P.us});cam([G.P.x+16,G.P.y+3,G.P.z-4],[G.P.x,G.P.y,G.P.z]);R(3);return o}",
'lk8':"()=>{window.DBG=null;put(118,119,20,3.14);run(1.2);R(4)}",
'lk9':"()=>{window.DBG=null;put(84,64,12,3.3);run(1.2);R(4)}",
'lk10':"()=>{window.DBG=null;G.tod(.93);put(100,128,12,2.2);run(1.2);R(4)}",
}
names=sys.argv[1:] or list(S)
run([('_p',pre)]+[(n,S[n]) for n in names],1280,720)
