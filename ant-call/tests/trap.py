from shot import run
js="""()=>{const {W}=G;const out=[];let n=0,bad=0;const d={x:0,z:0};const test=(x0,z0,rad)=>{const p={x:x0,z:z0};for(let t=0;t<2400;t++){W.homeDir(p.x,p.z,d);p.x+=d.x*12/30;p.z+=d.z*12/30;W.pushOut(p,rad);if(Math.hypot(p.x,p.z)<5)return null}return p};
for(let z=-150;z<140;z+=3)for(let x=-150;x<160;x+=3){if(!W.reach(x,z)||W.clearAt(x,z)<1)continue;n++;const p=test(x,z,.7);if(p){bad++;if(out.length<12)out.push([x,z,'->',p.x.toFixed(1),p.z.toFixed(1),W.clearAt(p.x,p.z).toFixed(1)])}}
return JSON.stringify({n,bad,out})}"""
pre="()=>{for(const g of G.gates){g.hp=0}G.go();for(let i=0;i<5;i++)G.step(1/30);G.pause();return G.S.gates.join('')}"
run([('_p',pre),('_t',js),('_start',"()=>JSON.stringify(G.W.nearCols(-12,-82).map(c=>[c.x.toFixed(1),c.z.toFixed(1),c.r.toFixed(1)]).slice(0,12))")],480,270)
