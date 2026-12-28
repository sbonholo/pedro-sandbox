from shot import run
pre="()=>{document.getElementById('title').remove();for(const g of G.gates)if(!g.hill&&g.i<6)g.hp=0;G.go();for(let i=0;i<10;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.foes.length=0;return 1}"
T=[('_p',pre),
('_walkall',"""()=>{const r=[];for(let ti=3;ti<8;ti++){const t=G.W.TUBES[ti],i0=Math.ceil(t.s0/t.L*t.n),e0=t.P[i0],md=t.P[t.n>>1];let tx=md.x-e0.x,tz=md.z-e0.z;const tl=Math.hypot(tx,tz);tx/=tl;tz/=tl;G.P.tb=null;G.P.x=e0.x-tx*7;G.P.z=e0.z-tz*7;G.P.y=G.W.SH(G.P.x,G.P.z);G.P.tcd=0;G.P.vx=G.P.vz=0;G.P.ko=0;let boarded=0,far=0,minU=1,steps=0,ud=0;
 for(let i=0;i<900;i++){G.foes.length=0;if(G.lvq())G.pick(0);if(!G.P.tb){G.C.yaw=Math.atan2(-tx,-tz);G.C.man=9;G.inp.x=0;G.inp.y=-1}else{G.C.man=-1;const f=G.P.tb.s/t.L;G.inp.x=(f>.45&&f<.55&&ud<50)?1:0;G.inp.y=G.inp.x?0:-1;if(G.inp.x)ud++}G.step(1/30);steps++;if(G.P.tb){boarded=1;far=Math.max(far,G.P.tb.s);minU=Math.min(minU,G.P.uy)}else if(boarded)break}
 r.push('stick'+ti+' boarded '+boarded+' reached '+far.toFixed(0)+'/'+t.s1.toFixed(0)+' in '+(steps/30).toFixed(1)+'s minUp '+minU.toFixed(2)+' end '+G.P.x.toFixed(0)+','+G.P.z.toFixed(0)+' farEnd '+t.P[t.n].x.toFixed(0)+','+t.P[t.n].z.toFixed(0)+' wet '+G.W.wet(G.P.x,G.P.z))}G.inp.x=G.inp.y=0;return r.join(' || ')}"""),
]
run(T,160,90)
