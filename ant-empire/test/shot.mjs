import {chromium} from '/home/claude/ant-empire/node_modules/playwright-core/index.mjs';
const [,,w='1280',h='800',script='',out='/tmp/s']=process.argv;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))console.log(m.type(),m.text().slice(0,900))});p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,700)));
await p.addInitScript(q=>{try{if(!localStorage.getItem('ant-empire-set'))localStorage.setItem('ant-empire-set',JSON.stringify({q,snd:0,trail:1,lab:1,shadow:1}))}catch{}},process.env.Q||'medium');
await p.goto('file:///home/claude/ant-empire/dist/dev.html');const t0=Date.now();await p.waitForFunction(()=>window.G,{timeout:90000}).catch(e=>console.log('no boot'));console.log('boot ms',Date.now()-t0);
const shot=async n=>{await p.screenshot({path:`${out}-${n}.png`,timeout:120000});};
const fn=new Function('p','shot','return (async()=>{'+(await import('fs')).readFileSync(script,'utf8')+'})()');await fn(p,shot);await b.close();
