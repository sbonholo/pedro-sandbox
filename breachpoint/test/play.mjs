// Opens the built game in headless Chrome. usage: node test/play.mjs <script.js> [width height touch]
import puppeteer from 'puppeteer-core';import path from 'path';import fs from 'fs';
const[,,script,w='1280',h='720',touch]=process.argv;fs.mkdirSync('test/out',{recursive:true});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required',`--window-size=${w},${h}`]});
const p=await b.newPage();if(touch)await p.emulate({viewport:{width:+w,height:+h,isMobile:true,hasTouch:true,deviceScaleFactor:2},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'});else await p.setViewport({width:+w,height:+h});
const errs=[];p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver|Automatic fallback/.test(t))console.log('[page]',t.slice(0,300))});p.on('pageerror',e=>{errs.push(e.message);console.log('[error]',e.message,(e.stack||'').split('\n').slice(1,4).join(' | '))});
await p.goto('file://'+path.resolve('index.html'));await p.waitForFunction('window.BP&&BP.state=="menu"',{timeout:180000});
const shot=n=>p.screenshot({path:`test/out/${n}.png`}),wait=ms=>new Promise(r=>setTimeout(r,ms));
await (await import(path.resolve(script))).default({p,shot,wait});console.log('errors:',errs.length);await b.close();
