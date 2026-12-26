// The network layer, kept apart from the game so that real servers can be plugged in later.
//
//   client  --send({t:'cmd',...})-->  Transport  -->  Server.receive()  -->  Sim (shared/sim.js, the only thing that decides anything)
//   client  <--events, state--------  Transport  <--  Server.tick()
//
// In this build the Server runs inside the page (LocalTransport) and every opponent is a computer player.
// Nothing here pretends otherwise: there is no online matchmaking. To go online, run Server on a machine
// (it needs no browser), and write a transport that carries the same messages over a WebSocket.
import {Sim,MODES,WEAPONS,GEAR} from './shared/sim.js';
import {BOT_NAMES,OPS} from './shared/catalog.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,num=(v,a,b)=>typeof v=='number'&&isFinite(v)?clamp(v,a,b):0;

export class Server{constructor(cfg,MAP){this.sim=new Sim(cfg,MAP);this.clients=[];this.seen={}}
 join(pid,deliver){this.clients.push({pid,deliver})}
 // Never trust what a client sends: every number is clamped, every choice is checked against the list of things that exist.
 receive(pid,m){const p=this.sim.P[pid];if(!p||p.bot||!m)return;
  if(m.t=='cmd'){const n=this.seen[pid]=(this.seen[pid]||0)+1;if(n>4)return;   // at most a few commands per tick: flooding does nothing
   p.cmd={mx:num(m.mx,-1,1),mz:num(m.mz,-1,1),yaw:Math.atan2(Math.sin(num(m.yaw,-1e6,1e6)),Math.cos(num(m.yaw,-1e6,1e6))),pitch:num(m.pitch,-1.5,1.5),fire:!!m.fire,ads:!!m.ads,jump:!!m.jump,crouch:!!m.crouch,sprint:!!m.sprint,reload:!!m.reload,use:!!m.use,nade:!!m.nade,slot:m.slot===0||m.slot===1||m.slot===2?m.slot:null}}
  else if(m.t=='loadout'){const lo={pri:WEAPONS[m.pri]?.slot===0?m.pri:p.lo.pri,sec:WEAPONS[m.sec]?.slot===1?m.sec:p.lo.sec,gear:GEAR[m.gear]?m.gear:p.lo.gear};p.lo=lo;if(this.sim.phase=='freeze'&&p.alive&&!this.sim.R.gun)this.sim.give(p)}}   // a new loadout counts from the next spawn (or at once during the pause before a round)
 tick(dt){this.seen={};this.sim.step(dt);const ev=this.sim.drain();for(const c of this.clients)c.deliver(ev)}}

export class LocalTransport{constructor(server,pid){this.server=server;this.pid=pid;this.events=[];server.join(pid,ev=>{for(const e of ev)this.events.push(e)});this.online=false}
 send(m){this.server.receive(this.pid,m)}
 // Locally the client reads the live state. Over a network this would be the latest snapshot the server sent.
 get state(){return this.server.sim}
 take(){const e=this.events;this.events=[];return e}}

// Fill a match with computer players and share them between the two teams so both are about equally strong.
// me: {name, rating 0..3 (from rank), loadout, ops}. opt: {mode, rules, sizeA, sizeB, skill (0..3 or -1 = match my level), side}
export function buildLobby(me,opt){const R={...MODES[opt.mode],...(opt.rules||{})},rnd=Math.random,names=[...BOT_NAMES].sort(()=>rnd()-.5),ffa=R.ffa,nA=opt.sizeA??R.size,nB=opt.sizeB??R.size,total=R.train?1:nA+nB,bots=[];
 const base=opt.skill>=0?opt.skill:me.rating,pri=['kestrel','kestrel','kestrel','wasp','wasp','longbow','bulwark','anvil','halcyon'],gear=['frag','frag','frag','smoke','smoke','flash'];
 for(let i=1;i<total;i++){const sk=clamp(Math.round(base+(rnd()-.5)*1.3),0,3);bots.push({name:names[i],bot:true,skill:sk,rating:sk+rnd()*.5,loadout:{pri:pri[rnd()*pri.length|0],sec:rnd()<.6?'fang':'regent',gear:gear[rnd()*gear.length|0]}})}
 const players=[{name:me.name,bot:false,team:0,skill:1,loadout:me.loadout,me:true}];
 if(ffa)bots.forEach((b,i)=>players.push({...b,team:i+1}));
 else{bots.sort((a,b)=>b.rating-a.rating);let sum=[me.rating,0],cnt=[1,0];for(const b of bots){const t=cnt[0]>=nA?1:cnt[1]>=nB?0:sum[0]<=sum[1]?0:1;sum[t]+=b.rating;cnt[t]++;players.push({...b,team:t})}}
 const ops=k=>OPS.filter(o=>o.kind==k);players.forEach(p=>{if(!p.me)p.ops=[ops(0)[rnd()*4|0].id,ops(1)[rnd()*4|0].id]});players[0].ops=me.ops;
 return{mode:opt.mode,rules:opt.rules,seed:(rnd()*1e9)|0,side:opt.side??(rnd()<.5?0:1),players}}
