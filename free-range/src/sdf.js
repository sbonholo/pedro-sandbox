// heavy jobs are done a few milliseconds at a time, so the game never stops to wait for one
export const fin=g=>{let r;do r=g.next();while(!r.done);return r.value}
const Qj=[],asked=new Set();export const later=(key,gen)=>{if(asked.has(key))return;asked.add(key);Qj.push(gen)}
let cur=null;export function pump(ms){if(!cur&&!Qj.length)return;const t=performance.now();while(performance.now()-t<ms){if(!cur){const g=Qj.shift();if(!g)return;cur=g()}try{if(cur.next().done)cur=null}catch(e){cur=null;console.error(e)}}}
export const busy=()=>Qj.length+(cur?1:0)
