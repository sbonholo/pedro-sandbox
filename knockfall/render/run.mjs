import {buildSync} from 'esbuild';import {chromium} from 'playwright-core';import fs from 'fs';
buildSync({entryPoints:['render/parts.js'],bundle:true,outfile:'render/b.js',format:'iife'});fs.writeFileSync('render/p.html','<body><script src=b.js></script>');fs.mkdirSync('render/png',{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
p.setDefaultTimeout(0);await p.goto('file:///home/claude/k/render/p.html');await p.waitForFunction(()=>window.ready3,{timeout:30000});
const f=process.argv[2]?new RegExp(process.argv[2]):null,J=await p.evaluate(()=>jobs());fs.writeFileSync('render/jobs.json',JSON.stringify(J));
for(const j of J){if(f&&!f.test(j[0]))continue;const d=await p.evaluate(n=>shoot(n,24),j[0]);fs.writeFileSync('render/png/'+j[0]+'.png',Buffer.from(d.split(',')[1],'base64'))}
await b.close();
