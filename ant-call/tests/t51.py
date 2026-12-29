from shot import run
import re
pre=re.search(r'pre="(.*)"\n',open('t32.py').read()).group(1)
T=[('_p',pre),

('_flowers',"""()=>{const r=[];const W=G.W;for(let ti=8;ti<W.TUBES.length;ti++){const t=W.TUBES[ti],b=t.P[Math.ceil(t.s0/t.L*t.n)+2];const off=t.oak?13.5:6;let bx=b.x-off,bz=b.z;for(let k=0;k<16;k++){const a=Math.PI+k/16*6.283;const x=b.x+Math.cos(a)*off,z=b.z+Math.sin(a)*off;if(W.reach(x,z)&&W.clearAt(x,z)>1){bx=x;bz=z;break}}G.P.gl=null;team(bx,bz,20);const yaw=Math.atan2(-(b.x-bx),-(b.z-bz));let on=0,maxY=-9,disc=0,t1=0,ants=0,nan=0,jump=0,lx=G.P.x,ly=G.P.y,lz=G.P.z,wild=0;const g0=G.gemN();
 for(let i=0;i<1300;i++){if(!G.P.tb){if(on)break;G.C.yaw=yaw;G.C.man=9;G.inp.x=0;G.inp.y=-1}else{on=1;if(G.P.tb.t.c)wild=1;G.C.man=-1;G.inp.x=0;G.inp.y=-1;if(G.P.tb.t.par)disc=1;if(G.P.tb.s>=G.P.tb.t.s1-.5&&(disc||!t.disc)){if(!t1)t1=i;if(i-t1>150)break}}if(G.lvq())G.pick(0);G.foes.length=0;G.step(1/30);jump=Math.max(jump,Math.hypot(G.P.x-lx,G.P.y-ly,G.P.z-lz));lx=G.P.x;ly=G.P.y;lz=G.P.z;if(!(G.P.y===G.P.y))nan=1;maxY=Math.max(maxY,G.P.y);ants=Math.max(ants,G.ants.filter(a=>a.tb).length)}
 const antsDisc=G.ants.filter(a=>a.tb&&a.tb.t.par).length;let down='-';if(t1){G.inp.y=1;let k=0;while(G.P.tb&&k++<900){if(G.lvq())G.pick(0);G.foes.length=0;G.step(1/30)}down=G.P.tb?'STUCK s '+G.P.tb.s.toFixed(1):(k/30).toFixed(0)+'s'}G.inp.y=0;run(9);
 r.push((t.kd?'cattail ':t.oak?'oak ':'flower ')+ti+' on '+on+' top '+!!t1+' '+(t1/30).toFixed(0)+'s maxY '+maxY.toFixed(1)+'/'+t.top.y.toFixed(1)+' disc '+disc+' ants '+ants+' onDisc '+antsDisc+' move '+jump.toFixed(2)+' gems+'+(G.gemN()-g0)+' down '+down+' antsUp '+G.ants.filter(a=>a.tb).length+' near '+G.ants.filter(a=>Math.hypot(a.x-G.P.x,a.z-G.P.z)<16).length+(nan?' NAN':''))}return '\\n'+r.join('\\n')+'\\ntops '+Object.keys(G.S.tops)}"""),
]
run(T,160,90)
