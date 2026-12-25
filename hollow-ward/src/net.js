// Playing with friends. Uses the Artifact's live `room`: one player makes a game and gets a 5-letter code,
// friends type it in, and everyone who typed it shares a named room ("hw-<code>"), up to 6 players.
//
// Everything travels in each player's PRESENCE (the room's "this is me right now" object), never in events,
// so it works for everyone the platform lets into the room:
//   all players: { nm: name, x, z, yw: where they look, f: flags (1 light on, 2 hiding, 4 seen while hiding,
//                  8 running, 16 caught, 32 away), nz: how loud they just were (metres), hx, hz: where they
//                  were when they hid, wp: weapon in hand, a: the last few things they did [[id, what, ...]] }
//   the host also: { h: how many hosts there have been (newest wins), w: the world (quest, items, doors), m: the monster }
// The host runs the monster and decides what happened. If the host leaves, another player takes over.
// Nothing here is trusted: every field is checked before the game uses it.
export const MAX_PLAYERS=6;
const CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1, which are easy to mix up
export const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[IO01]/g,'').slice(0,5);
export const cleanName=s=>String(s||'').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,10);
export const num=(v,lo,hi,d=0)=>typeof v=='number'&&isFinite(v)?Math.min(hi,Math.max(lo,v)):d;
export class Net{
 constructor(){this.ns=null;this.room=null;this.code=null;this.host=false;this.on=false;this.peers=[];this.mine={};this.acts=[];this.aid=0;this.seen={};this.ready=false;this.onLost=null;this.me='';this.ep=0}
 async init(){try{this.ns=await window.claude?.use?.('room')}catch{this.ns=null}this.ready=true;return!!this.ns}
 newCode(){let s='';for(let i=0;i<5;i++)s+=CHARS[Math.random()*CHARS.length|0];return s}
 async create(base){await this.enter(this.newCode(),true,base)}
 // Joins a friend's game. Resolves once it is clear there is a game with this code and room in it.
 async join(code,base){code=cleanCode(code);if(code.length!=5)throw new Error('short');await this.enter(code,false,base);const t0=Date.now();while(Date.now()-t0<6000&&!this.hostPeer())await new Promise(r=>setTimeout(r,200));
  if(!this.hostPeer()){await this.leave();throw new Error('nohost')}if(this.others().length>=MAX_PLAYERS){await this.leave();throw new Error('full')}}
 async enter(code,host,base){if(!this.ns)throw new Error('unavailable');if(this.room)await this.leave();let room;try{room=await this.ns.join('hw-'+code.toLowerCase())}catch(e){throw new Error(e&&e.code=='not_permitted'?'denied':'unreachable')}
  this.room=room;this.code=code;this.host=host;this.on=true;this.peers=room.peers();this.mine={};this.acts=[];this.seen={};this.unsub=room.onPeers(ch=>{this.peers=ch.peers},()=>this.lost());this.ep=host?1:0;this.send({...base,h:host?1:null,a:null,w:null,m:null})}
 lost(){if(!this.on)return;this.room=null;this.code=null;this.host=false;this.on=false;this.peers=[];if(this.onLost)this.onLost()}
 async leave(){const room=this.room;this.room=null;this.code=null;this.host=false;this.on=false;this.peers=[];this.mine={};if(this.unsub){this.unsub();this.unsub=null}if(room){try{await room.leave()}catch{}}}
 // Sets fields in this player's presence. Only fields that changed are sent.
 send(patch){if(!this.room)return;const out={};let any=false;for(const k in patch){const v=patch[k],j=JSON.stringify(v);if(this.mine[k]!==j){out[k]=v;this.mine[k]=j;any=true}}
  if(any){const room=this.room;room.presence(out).catch(()=>{for(const k in out)delete this.mine[k]})}} // dropped: forget it was sent, so the next tick sends it again
 self(){return this.peers.find(p=>p.sameTab)||null}
 label(){const s=this.self();if(s)this.me=s.peer;return this.me}
 others(){return this.peers.filter(p=>!p.sameTab&&p.kind=='viewer'&&p.presence&&typeof p.presence.x=='number')}
 // who runs the monster, if it is not me: {p: the player, h: their number}. If there are two, the newest host counts.
 hostPeer(){let b=null;for(const p of this.others()){const h=num(p.presence.h,1,1e6,0);if(h&&p.presence.w&&typeof p.presence.w=='object'&&(!b||h>b.h||(h==b.h&&p.peer<b.p.peer)))b={p,h}}return b}
 // am I the one who should take over when there is no host? (lowest label wins, so everyone agrees)
 first(){const me=this.label();if(!me)return false;for(const p of this.others())if(!(num(p.presence.f,0,255)&32)&&p.peer<me)return false;return true}
 takeHost(ep){this.host=true;this.ep=ep;this.send({h:ep})}
 stepDown(){this.host=false;this.ep=0;this.send({h:null,w:null,m:null})}
 // tell the host I did something. The last few stay in my presence until the host has seen them.
 act(what,a=0,b=0,c=0){this.acts.push([++this.aid,what,a,b,c]);if(this.acts.length>10)this.acts.shift();this.send({a:this.acts.slice()})}
 // host: what one other player did since last time, each thing once
 fresh(p){const a=p.presence.a,out=[];if(!Array.isArray(a)){if(this.seen[p.peer]===undefined)this.seen[p.peer]=0;return out}let last=this.seen[p.peer];
  if(last===undefined){last=0;for(const e of a)if(Array.isArray(e))last=Math.max(last,num(e[0],0,1e9))}else for(const e of a)if(Array.isArray(e)&&num(e[0],0,1e9)>last&&typeof e[1]=='string'){out.push(e)}
  for(const e of out)last=Math.max(last,e[0]);this.seen[p.peer]=last;return out}}
