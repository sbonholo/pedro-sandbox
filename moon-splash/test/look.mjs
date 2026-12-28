import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.CH||'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),out=process.argv[2];
const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(400);
const Tk=n=>p.evaluate(n=>{for(let i=0;i<n;i++)__ms.tick(1/60)},n),S=n=>p.screenshot({path:`${out}/look-${n}.png`});
await p.click('#bPlay');
await p.evaluate(()=>{const r=__ms.r;r.safe=0;r.kx=r.x-45;r.items=[{id:901,k:'jelly',x:r.x+13,y:-16,p:0}]});await Tk(14);await S('jelly');
await p.evaluate(()=>{const r=__ms.r;r.air=false;r.y=-26;r.a=-.3;r.kx=r.x-26;r.items=[]});await Tk(8);await S('kraken');
await p.evaluate(()=>{const r=__ms.r;r.kx=r.x-6});await Tk(22);await S('caught');await p.waitForTimeout(1600);
await p.click('#bAgain');await p.evaluate(()=>{__bot=true;const r=__ms.r;Object.assign(r.up,{tail:6,splash:5,kick:4});r.safe=99;r.s=95;r.t=40;r.jumps=9});let got={};
for(let i=0;i<500&&Object.keys(got).length<4;i++){await Tk(3);const k=await p.evaluate(()=>{const r=__ms.r;const n=r.items.find(i=>i.sky&&(i.k==='bounce'||i.k==='storm')&&i.x>r.x&&i.x-r.x<15&&Math.abs(i.y-r.y)<18&&r.vy>0);return n?n.k:!r.air&&r.combo>=4&&r.y<-15?'super':r.air&&r.combo>4&&r.airT<.25?'launch':0});if(k&&!got[k]){got[k]=1;await S(k)}}
console.log(got,er);await b.close();
