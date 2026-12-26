export default async({p,shot,wait})=>{
 await p.evaluate(()=>{BP.startMatch({mode:'tdm',skill:0,custom:true,rules:{time:20}});BP.beginMatch();let n=0;while(BP.state=='match'&&n<3000){BP.step(30);n+=30}});await wait(900);
 await p.evaluate(()=>{window.LOG=[];for(const t of['pointerdown','mousedown','mouseup','click'])addEventListener(t,e=>LOG.push(t+':'+(e.target.id||e.target.tagName)+'@'+(e.clientX|0)+','+(e.clientY|0)),true)});
 const r=await p.evaluate(()=>{const r=document.getElementById('rmenu').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});console.log('button at',r.map(v=>v|0).join(','));
 await p.mouse.click(r[0],r[1]);await wait(500);console.log(JSON.stringify(await p.evaluate(()=>({s:BP.state,log:LOG,lock:!!document.pointerLockElement}))))}
