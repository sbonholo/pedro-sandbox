// The wide banner picture for Google Play (1024 x 500), from the real title screen.  node test/store-feature.mjs <folder>
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:1024,height:500},deviceScaleFactor:1})).newPage();
await p.addInitScript(()=>{window.__q=0;window.requestAnimationFrame=()=>0;let a=4242;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
await p.goto('file://'+process.cwd()+'/store/www/index.html');await p.waitForFunction(()=>window.__lick,null,{timeout:200000,polling:200});
await p.addStyleTag({content:'.bar,.foot{display:none!important}#title{justify-content:center!important;background:linear-gradient(90deg,#090e3870,#090e3800 60%)!important}h1{margin-left:20px!important}h1 svg{width:470px!important;height:auto!important}'});
await p.evaluate(()=>{for(let i=0;i<45;i++)__lick.tick(1/60)});await p.screenshot({path:process.argv[2]+'/feat.png',timeout:200000});await b.close();
