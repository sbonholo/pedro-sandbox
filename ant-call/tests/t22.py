from shot import run
pre="()=>{document.getElementById('title').remove();const h=document.getElementById('hud');h.style.transition='none';h.classList.add('on');for(const g of G.gates)if(!g.hill)g.hp=0;G.go();for(let i=0;i<30;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.foes.length=0;G.tod(.85);const x=92,z=88;G.P.x=x;G.P.z=z;while(G.ants.length<120)G.newAnt(x,z);G.ants.forEach((a,i)=>{a.x=x+Math.random()*14-7;a.z=z+Math.random()*14-7;a.s='follow';a.o=null});G.C.px=x;G.C.pz=z;G.C.yaw=.8;G.C.man=9;for(let i=0;i<40;i++){if(G.lvq())G.pick(0);G.step(1/30)}for(let i=0;i<50;i++)G.uc(1/30);for(let i=0;i<4;i++)G.render(.03);G.hud(1);G.pause()}"
import sys
run([('night_'+sys.argv[1],pre)],390,844,q=sys.argv[1])
