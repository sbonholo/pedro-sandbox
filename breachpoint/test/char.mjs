// usage: node test/char.mjs name:op:mode:view[:n] ...   e.g. walk:rook:walk:side
import {buildSync} from 'esbuild';import fs from 'fs';import puppeteer from 'puppeteer-core';import path from 'path';fs.mkdirSync('test/out',{recursive:true});
buildSync({entryPoints:['test/char.js'],bundle:true,format:'esm',outfile:'test/out/char.js',target:'es2021',loader:{'.bin':'binary'}});
fs.writeFileSync('test/out/char.html','<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:1600px;height:900px;display:block}</style><canvas></canvas><script type=module src=char.js></script>');
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--window-size=1600,900']});
const p=await b.newPage();await p.setViewport({width:1600,height:900});p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver|fallback|Material: par/.test(t))console.log('[page]',t.slice(0,200))});p.on('pageerror',e=>console.log('[error]',e.message));
await p.goto('file://'+path.resolve('test/out/char.html'));await p.waitForFunction('window.ready',{timeout:120000});
for(const a of process.argv.slice(2)){const[name,op,mode,view,n,ty,d,fv]=a.split(':');await p.evaluate((op,mode,view,n,ty,d,fv)=>window.sheet(op,mode,view,n,ty,d,fv),op,mode,view||'side',+(n||8),+(ty||0),+(d||0),+(fv||0));await p.screenshot({path:`test/out/${name}.png`})}
await b.close();
