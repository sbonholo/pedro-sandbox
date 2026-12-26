// usage: node test/shots.mjs name:x,y,z,tx,ty,tz[,fov] ...
import puppeteer from 'puppeteer-core';import path from 'path';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--window-size=1280,720']});
const p=await b.newPage();await p.setViewport({width:1280,height:720});p.on('console',m=>console.log('[page]',m.text()));p.on('pageerror',e=>console.log('[error]',e.message));
await p.goto('file://'+path.resolve('test/out/viewer.html'));await p.waitForFunction('window.ready',{timeout:120000});
for(const a of process.argv.slice(2)){const[name,rest]=a.split(':'),n=rest.split(',').map(Number);await p.evaluate(n=>window.shot(...n),n);await p.screenshot({path:`test/out/${name}.png`})}
await b.close();
