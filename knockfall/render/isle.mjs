import {buildSync} from 'esbuild';import {chromium} from 'playwright-core';import fs from 'fs';
buildSync({entryPoints:['render/isle.js'],bundle:true,outfile:'render/i.js',format:'iife'});fs.writeFileSync('render/i.html','<body><script src=i.js></script>');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));p.setDefaultTimeout(240000);
await p.goto('file:///home/claude/k/render/i.html');await p.waitForFunction(()=>window.ready3);
const J=fs.existsSync('render/isles.json')?JSON.parse(fs.readFileSync('render/isles.json')):{};
for(const k of(process.argv[2]||'grass,ice,dojo,lava,crypt,palace').split(','))for(const big of[1,0]){if(k==='grass'&&big)continue;const t=Date.now(),[d,...r]=await p.evaluate(([k,b])=>shoot(k,b,b?6:9),[k,big]);const n='st_'+k+(big?'':'_p');J[n]=r;fs.writeFileSync('render/png/'+n+'.png',Buffer.from(d.split(',')[1],'base64'));console.log(n,Date.now()-t)}
fs.writeFileSync('render/isles.json',JSON.stringify(J));await b.close();
