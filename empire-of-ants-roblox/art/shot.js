const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for (const [n,w,h] of [["icon",512,512],["thumb1",1920,1080],["thumb2",1920,1080]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 await p.goto('file://'+process.cwd()+'/'+n+'.html'); await p.waitForTimeout(1500);
 await p.screenshot({path:n+'.png'}); }
await b.close();})();
