// node shot.mjs out level d[,d..] [w h]
import{chromium}from'playwright';import http from'http';import fs from'fs';
const[,,out,level,ds,w='390',h='844']=process.argv;const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync('dist/index.html'))}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1.5});p.setDefaultTimeout(240000);const seen=new Set();p.on('console',m=>{if(seen.has(m.text().slice(0,60)))return;seen.add(m.text().slice(0,60));if(['error','warning'].includes(m.type())&&!/GPU stall|Automatic fallback/.test(m.text()))console.log('LOG',m.text().slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.addInitScript(l=>{window.__wcTest=1;window.__wcLevel=l},level);
await p.goto('http://localhost:'+s.address().port);await p.waitForFunction(()=>window.__wc,{timeout:200000});
if(ds==='menu'){await p.evaluate(()=>{for(let i=0;i<8;i++)__wc.advance(.05)});await p.screenshot({path:out+'-menu.png'})}
else for(const d of ds.split(',')){const st=await p.evaluate(d=>{const W=__wc;W.sv.runs=5;let s=42;W.play();const G=W.G;G.rnd=()=>{s=Math.imul(s,1664525)+1013904223|0;return(s>>>8)/16777216};const[at,y='2.3',x='0',gap='80',boost='0']=d.split(':');G.d=+at;G.next=G.d+110;G.lastD=G.d;G.x=G.tx=+x;G.ty=G.y=+y;G.gap=+gap;G.meter=.7;W.V.camP.set(+x*.86,7,14);W.V.world.stream(G.d,true);G.zone=Math.floor(G.d/1500)%4;
  for(let i=0;i<14;i++){G.gap=+gap;G.inv=0;if(+boost)G.boost=2;W.advance(.05)}
  const gl=W.V.r.getContext();gl.finish();const i=W.V.r.info.render;return{d:G.d|0,calls:i.calls,tris:i.triangles}},d);
 await p.screenshot({path:`${out}-${d.split(':').join('_')}.png`});console.log(d,JSON.stringify(st))}
await b.close();s.close();
