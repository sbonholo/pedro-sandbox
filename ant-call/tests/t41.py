from shot import run
T=[('_mv',"""()=>{document.getElementById('title').remove();G.go();const r=[];const P=G.P;for(const[ix,iy,n]of[[0,-1,60],[1,0,60],[0,1,90],[-1,0,60]]){const x0=P.x,z0=P.z;G.C.yaw=0;G.C.man=9;for(let i=0;i<n;i++){G.inp.x=ix;G.inp.y=iy;G.step(1/30)}r.push('['+ix+','+iy+'] '+x0.toFixed(1)+','+z0.toFixed(1)+' -> '+P.x.toFixed(1)+','+P.z.toFixed(1))}
 // 25 seconds of ordinary play: call ants, send at the nearest item, then try to walk north
 G.inp.x=G.inp.y=0;return r.join(' | ')+' RF.on '+G.RF.on+' gl '+!!P.gl+' tb '+!!P.tb+' ko '+P.ko+' y '+P.y.toFixed(2)+' wet '+G.W.wet(P.x,P.z)}"""),
('_freeze',"""()=>{const P=G.P,out=[];let last=[P.x,P.z];for(let t=0;t<40;t++){for(let i=0;i<30;i++){G.C.yaw=0;G.C.man=9;const ang=t*.9;G.inp.x=Math.cos(ang);G.inp.y=Math.sin(ang);if(G.lvq())G.pick(0);G.step(1/30)}const d=Math.hypot(P.x-last[0],P.z-last[1]);if(d<2)out.push('t'+t+' moved only '+d.toFixed(1)+' at '+P.x.toFixed(1)+','+P.z.toFixed(1)+' RF'+G.RF.on+' ko'+(P.ko>0)+' lv'+!!G.lvq());last=[P.x,P.z]}return 'slow seconds: '+out.join(' | ')}"""),
]
run(T,160,90)
