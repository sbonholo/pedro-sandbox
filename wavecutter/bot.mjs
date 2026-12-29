import{build}from'esbuild';await build({entryPoints:['src/game.js'],bundle:true,format:'esm',outfile:'/tmp/g.mjs'});
globalThis.x=0;const{Game,LANES,ZL}=await import('/tmp/g.mjs?'+Date.now());
function run(diff,sk){ // sk: reaction look-ahead, error, boost use, skims
  const G=new Game(null);G.reset(diff);let th=0,ax=0,ay=3,hits=0,blocked=0;G.emit=k=>{if(k==='hit')hits++};
  const dt=1/60;while(!G.over&&G.t<600){th-=dt;if(th<=0){th=sk.react;
    let best=-1e9,bx=0,by=0;const obs=G.obs.filter(o=>!o.dead&&o.d+o.hd>G.d&&o.d<G.d+G.speed*sk.look);
    const sp=G.sparks.find(s=>s.d>G.d+G.speed*.25);
    for(let x=-30;x<=30;x+=3)for(const y of[sk.low,9,14.5,20]){let c=-Math.abs(x-G.x)*.05-Math.abs(y-G.y)*.05-(y>3?1.5:0);if(sp)c-=Math.abs(sp.x-x)*.12+Math.abs(sp.y-y)*.1;
      for(const o of obs){if(o.k==='vent')continue;const near=1-(o.d-G.d)/(G.speed*sk.look);if(Math.abs(o.x-x)<o.hx+2.4&&y>o.y0-1.4&&y<o.y1+1.4)c-=20+near*30}
      if(c>best){best=c;bx=x;by=y}}
    ax=bx+(Math.random()-.5)*sk.err;ay=by+(Math.random()-.5)*sk.err*.4;if(G.meter>=1&&Math.random()<sk.boost)G.tryBoost()}
    G.tx+=Math.max(-sk.v*dt,Math.min(sk.v*dt,ax-G.tx));G.ty+=Math.max(-sk.v*dt*.7,Math.min(sk.v*dt*.7,ay-G.ty));G.step(dt)}
  return{t:G.t,d:G.d,s:G.score,c:G.coins,h:hits}}
const S={beginner:{react:.55,look:1.3,err:9,boost:.08,low:5,v:30},okay:{react:.32,look:1.8,err:5,boost:.4,low:3,v:45},good:{react:.15,look:2.4,err:2,boost:1,low:2.2,v:65}};
for(const d of['chill','normal','wild'])for(const k in S){const r=Array.from({length:21},()=>run(d,S[k])).sort((a,b)=>a.t-b.t),m=r[10];console.log(d,k,'median s',m.t|0,'range',r[2].t|0,r[18].t|0,'score',m.s|0,'sparks',m.c,'hits',m.h)}
