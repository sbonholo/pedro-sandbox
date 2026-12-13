const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for (const [n,w,h] of [["v3_icon",1024,1024],["v3_thumb1",1920,1080],["v3_thumb2",1920,1080]]){
 const p=await b.newPage({viewport:{width:w,height:h}});
 await p.goto('file://'+process.cwd()+'/'+n+'.html'); await p.waitForTimeout(1500);
 await p.screenshot({path:n+'.png'}); }
await b.close();})();
