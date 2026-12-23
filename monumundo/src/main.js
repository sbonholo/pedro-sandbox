import {T as THREE,F,Dp,Pool,makeWorld} from './scene.js';
import {LM,landmark,cut,glowAt} from './landmarks.js';
import {IC,dump} from './px.js';
import {place as scenery,LIT,AIR,FIELD} from './scenery.js';
const $=i=>document.getElementById(i);
const T={pt:{title:'Monumundo',loc:'Localização',drag:'Arraste',turn:'Toque: gira',drop:'Deslize: solta',tap:'Toque: tampa',crown:'Toque para encaixar',perfect:'Perfeito!',good:'Boa!',waste:'Sobra vira entulho',over:'Encheu, perdeu!',world:'Mundo',shop:'Loja',ranking:'Ranking',full:'Caçamba cheia!',empty:'Esvaziar',again:'De novo',next:'Próxima',rec:'Recorde!',max:'Máx',save:'Salvar',name:'Seu nome',me:'Eu',local:'Aparelho',global:'Online',none:'Jogue a primeira!',fail:'Sem conexão com o ranking.',load:'...',err:'Algo falhou. Recarregue; está tudo salvo.',nogl:'Atualize o navegador para ver o 3D.',up:{skip:'Caçamba',slow:'Guindaste',fix:'Reparo',coin:'Moedas',crew:'Mutirão'},a:{left:'Esquerda',right:'Direita',rot:'Girar',drop:'Soltar',crew:'Mutirão',swap:'Trocar peça',pause:'Pausar',play:'Jogar',home:'Início',snd:'Som',back:'Voltar'}},
en:{title:'Monumundo',loc:'Location',drag:'Drag',turn:'Tap: turn',drop:'Flick: drop',tap:'Tap to fill',crown:'Tap to place it',perfect:'Perfect!',good:'Nice!',waste:'Leftovers become rubble',over:'Full? You lose!',world:'World',shop:'Shop',ranking:'Ranking',full:'Dumpster full!',empty:'Empty it',again:'Again',next:'Next',rec:'New record!',max:'Max',save:'Save',name:'Your name',me:'Me',local:'Device',global:'Online',none:'Play the first one!',fail:'Ranking is offline.',load:'...',err:'Something failed. Reload; all is saved.',nogl:'Update your browser to see the 3D.',up:{skip:'Dumpster',slow:'Crane',fix:'Repair',coin:'Coins',crew:'Crew'},a:{left:'Left',right:'Right',rot:'Rotate',drop:'Drop',crew:'Crew',swap:'Swap piece',pause:'Pause',play:'Play',home:'Home',snd:'Sound',back:'Back'}}};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('arranha.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('arranha.'+k,JSON.stringify(v))}catch{}}};
let lang=store.get('lang',(navigator.language||'pt').startsWith('pt')?'pt':'en'),snd=store.get('snd',true);
const t=k=>T[lang][k],L_=()=>lang==='pt'?0:1,num=n=>Math.round(n).toLocaleString(lang);
/* ---- player: coins, upgrades, album ---- */
const UP={skip:[0,5,10,16,24],slow:[1,1.16,1.34,1.55,1.8],fix:[5,4,3,2,1],coin:[1,1.25,1.5,1.75,2]},PRICE=[50,120,240,420],CREW=30,REVIVE=40;
const S=Object.assign({coins:20,up:{skip:0,slow:0,fix:0,coin:0},crew:1,best:{},n:0,hint:{}},store.get('me5')||(()=>{const o=store.get('save4');return o?.v===4?{coins:20+Math.min(200,(o.cash||0)*3)}:{}})());
S.n=Math.min(LM.length-1,Math.max(S.n,...LM.map((l,i)=>S.best[l.id]?i+1:0)));
const keep=()=>store.set('me5',S),SIZE=LM.map((l,i)=>l.plan.join('').split('#').length-1),cap=()=>UP.skip[S.up.skip]+(G?Math.round(11+SIZE[G.i]/13):0),fixCost=()=>UP.fix[S.up.fix];
const W=12,ZONE=4;let HI=9;
const P={i4:['####'],i3:['###'],o:['##','##'],i2:['##'],v:['#.','##'],s:['.##','##.'],z:['##.','.##'],l:['#..','###'],j:['..#','###'],t:['.#.','###'],i1:['#'],u:['#.#','###'],w:['#..','##.','.##'],l5:['#...','####'],p5:['##.','###'],t5:['###','.#.','.#.']};
const WT={i4:2,i3:3.8,o:2.6,i2:1.7,v:3.8,s:1.6,z:1.6,l:2.6,j:2.6,t:2.6,i1:.22,u:1,w:1,l5:1,p5:1.3,t5:1},BIG=['u','w','l5','p5','t5'],KEYS=Object.keys(P);
let junk=[],winH=0,gust=null,calm=9000,G=null,mode='home',paused=false,world,stat,dyn,pg,VW,VH,ppu=30,dpr=1,OX;

/* ---- rules ---- */
const lm=()=>LM[G.i],Fd=g=>g.i<6?3:2,L0=g=>-Fd(g),L1=g=>LM[g.i].plan.length;
const inPlan=(g,l,c)=>l<0?l>=L0(g):LM[g.i].plan[l]?.[c]==='#';
const at=(g,l,c)=>g.g[l-L0(g)]?.[c];
const need=(g,l,c)=>l>=L0(g)&&l<L1(g)&&inPlan(g,l,c)&&!at(g,l,c);
/* timber centring stands under anything that has to be built over an opening */
const prop=(g,l,c)=>{if(l<0||inPlan(g,l,c)||!rowDone(g,-1))return false;for(let k=0;k<l;k++)if(need(g,k,c))return false;for(let k=l+1;k<L1(g);k++)if(inPlan(g,k,c))return true;return false};
const rowDone=(g,l)=>{for(let c=0;c<W;c++)if(need(g,l,c))return false;return true};
const baseOf=g=>{let l=L0(g);while(l<L1(g)&&rowDone(g,l))l++;return l};
const arched=LM.map(l=>{for(let r=0;r<l.plan.length-1;r++)for(let c=0;c<W;c++)if(l.plan[r][c]!=='#'&&l.plan.slice(r+1).some(q=>q[c]==='#'))return true;return false});
const zoneTop=g=>{const b=baseOf(g);return b<0&&arched[g.i]?0:Math.min(L1(g),b+ZONE)};
function count(g){let a=0,b=0;for(let l=L0(g);l<L1(g);l++)for(let c=0;c<W;c++)if(inPlan(g,l,c)){b++;if(at(g,l,c))a++}return[a,b]}
const covered=(g,l,c)=>{for(let k=l+1;k<L1(g);k++)if(at(g,k,c))return true;return false};
function faults(g){const o=[];for(let l=L0(g);l<L1(g);l++)for(let c=0;c<W;c++)if(need(g,l,c)&&covered(g,l,c))o.push([c,l]);return o}
function openCell(g){const z=zoneTop(g);for(let l=baseOf(g);l<z;l++)for(let c=0;c<W;c++)if(need(g,l,c)&&!covered(g,l,c))return true;return false}
const solid=(g,l,c)=>l<L0(g)||!!at(g,l,c)||prop(g,l,c);
const shape=k=>P[k].map(r=>[...r].map(c=>c==='#'?1:0)),turn=s=>s[0].map((_,c)=>s.map(r=>r[c]).reverse());
function hits(g,s,x,y){for(let r=0;r<s.length;r++)for(let c=0;c<s[r].length;c++)if(s[r][c]){const X=x+c;if(X<0||X>=W||solid(g,y+s.length-1-r,X))return true}return false}
const each=(s,x,y,f)=>s.forEach((r,i)=>r.forEach((v,j)=>{if(v)f(x+j,y+s.length-1-i,i,j)}));
function land(g,s,x){let y=L1(g)+5;while(!hits(g,s,x,y-1))y--;return y}
function judge(g,s,x,y){const z=zoneTop(g);let w=0,ok=[];each(s,x,y,(c,l)=>{if(l<z&&need(g,l,c))ok.push([c,l]);else w++});let h=0;for(const[c,l]of ok){let k=l-1;while(need(g,k,c)&&!ok.some(q=>q[0]===c&&q[1]===k)){h++;k--}}return{w,h,ok}}
function places(g,k){const o=[];let s=shape(k);for(let r=0;r<4;r++){for(let x=0;x<=W-s[0].length;x++){const y=land(g,s,x);o.push({s,x,y,...judge(g,s,x,y)})}s=turn(s)}return o}
/* early sites always send a piece that fits; later ones send bigger shapes and, now and then, an awkward one */
function order(g,no=[]){const L=[],i=g.i,odd=Math.random()<Math.min(.3,Math.max(0,(i-2)*.034));for(const k of KEYS){const big=BIG.includes(k);if(big&&i<3)continue;const ps=places(g,k),q=ps.filter(p=>!p.w&&!p.h).length,w=WT[k]*(big?.35+i*.09:1)*(no.includes(k)?.25:1);if(odd){if(!q&&ps.some(p=>p.w+p.h===1))L.push([k,w])}else if(q)L.push([k,w*(q>1?1:.7)])}if(odd&&!L.length)return order(g,no);if(!L.length)return'i1';let r=Math.random()*L.reduce((a,b)=>a+b[1],0);for(const[k,w]of L)if((r-=w)<0)return k;return L[0][0]}
function after(g,k){const b=places(g,k).sort((a,b)=>a.w*40+a.h*20+a.y*.4-b.w*40-b.h*20-b.y*.4)[0],n={...g,g:g.g.map(r=>[...r])};for(const[c,l]of b.ok)n.g[l-L0(n)][c]=1;return n}

let fall,lockT,resets,drop,wait,rep,jobs,crewJob,glow=[],bits=[],pops=[],fly=[],fw=[],shake=0,cam={y:0},vis={x:0,y:0,r:0},hook={x:6,y:8},light=0,tm=0,swapd=false,dirty=true,tick=0,fin=0,crown=null,hint=null,lean=0,show_=0,purse=S.coins,moved=0;
const live=()=>mode==='play'&&!paused&&!drop&&!crown&&G?.a;
const hit=(a,dx=0,dy=0,s=a.s)=>hits(G,s,a.x+dx,a.y+dy);
const mult=()=>Math.min(5,1+Math.floor(G.combo/3));
/* each landmark is a little faster than the last, and speeds up as it rises */
const speed=()=>{const[a,b]=count(G);return Math.max(150,980*9/HI*Math.pow(.945,G.i)*(1-.3*a/b))*UP.slow[S.up.slow]};
function begin(i){const g=G={v:7,id:LM[i].id,i,ws:0,fx:0,w:0,sc:0,combo:0,ch:0,got:0,a:null,nx:null,rev:0};g.g=Array.from({length:L1(g)-L0(g)},()=>Array(W).fill(0));start()}
function start(){junk=[];document.body.classList.remove('tut');Object.assign(job,{x:0,to:0,mood:0,sad:0,b:undefined});gust=null;calm=9000;drop=rep=crewJob=crown=null;jobs=[];wait=0;glow=[];bits=[];pops=[];fly=[];lean=0;paused=false;mode='play';dirty=true;hint=null;moved=0;setPlace(G.i,false);setModel(G.i);fin=finTo();show('game');hud();
 if(count(G)[0]>=count(G)[1])return raise();spawn()}
const place=a=>{vis={x:a.x,y:a.y+1.1,r:0}};
function mk(k){const s=shape(k);return{k,s,x:(W-s[0].length)>>1,y:baseOf(G)+HI-s.length}}
function spawn(){if(mode!=='play')return;if(!openCell(G)){G.a=null;wait=1;return}wait=0;const first=!S.hint.drop&&G.i===0;const k=G.nx||(first?'l':order(G));G.a=mk(k);G.nx=order(after(G,k),[k]);fall=lockT=resets=0;swapd=false;place(G.a);drawNext();
 if(!S.hint.drag)setHint('drag');else if(!S.hint.turn)setHint('turn');else if(!S.hint.drop)setHint('drop');save()}
/* a hand shows each move once, while the piece waits */
function setHint(k){hint=k?{k,t:0}:null;document.body.classList.toggle('tut',k==='dump')}
/* the first rubble stops the game and shows where it goes; any touch goes on */
function seen(e){if(hint?.k!=='dump')return;e?.preventDefault?.();e?.stopPropagation?.();if(hint.t<700)return;did('dump');if(!S.hint.tap&&faults(G).length)setHint('tap')}
for(const k of['pointerdown','keydown'])addEventListener(k,e=>{if(mode==='play'&&!paused&&!e.target.closest?.('#pb,#sn3'))seen(e)},true);
function did(k){if(hint?.k!==k)return;S.hint[k]=1;keep();const n={drag:'turn',turn:'drop'}[k];setHint(n&&!S.hint[n]?n:null)}
const nudge=()=>{if(lockT&&resets++<14)lockT=0};
function move(d){if(!live()||hit(G.a,d))return;G.a.x+=d;nudge();sfx('tick');if(hint?.k==='drag'&&++moved>1)did('drag')}
function rotate(){if(crown)return dropCrown();if(!live()||hint?.k==='drag')return;const a=G.a,s=turn(a.s),ox=Math.round((a.s[0].length-s[0].length)/2),cx=a.s[0].length/2+vis.x,cy=a.s.length/2+vis.y;for(const dy of[0,1,2])for(const dx of[0,-1,1,-2,2])if(!hit(a,ox+dx,dy,s)){a.s=s;a.x+=ox+dx;a.y+=dy;vis={x:cx-s[0].length/2,y:cy-s.length/2,r:Math.PI/2};nudge();sfx('turn');did('turn');return}}
function swap(){if(!live()||swapd||!G.nx||hint)return;const k=G.a.k;G.a=mk(G.nx);G.nx=k;swapd=true;place(G.a);fall=lockT=0;drawNext();sfx('turn')}
function soft(){if(live()&&!hint&&!hit(G.a,0,-1)){G.a.y--;fall=0}}
const ghost=()=>{let d=0;while(!hit(G.a,0,-d-1))d++;return d};
function hard(){if(crown)return dropCrown();if(!live()||hint&&hint.k!=='drop'&&hint.k!=='tap')return;const d=ghost();G.a.y-=d;drop={y0:vis.y,y1:G.a.y,t:0,T:90+d*12};sfx('whoosh');did('drop')}
const DUST={blk:['#efe2c4','#cdb992'],str:['#d8d3c7','#a8a398'],stl:['#b5533c','#d8d3c7'],lat:['#8b6547','#c9a27e']};
function burst(x,y,n,s,big){const c=y<0?['#cfcac0','#a8a398']:DUST[lm().m];for(let i=0;i<n;i++)bits.push({x:x-5.5+(Math.random()-.5)*.9,y:y+.1+Math.random()*(big?.8:.2),z:F+Math.random()*.4,vx:(Math.random()-.5)*(big?3.4:2),vy:Math.random()*(big?3.6:1.8),vz:big?1.5+Math.random()*2.5:Math.random(),t:big?1.4:.7,s:s*(.5+Math.random()),w:4+Math.random()*7,c:c[Math.random()*2|0]})}
const pop=(s,c,l,o={})=>pops.push({s,x:c-5.5,y:l+.5,t:0,...o});
function earn(n,c,l){n=Math.round(n*UP.coin[S.up.coin]);S.coins+=n;G.got+=n;for(let i=0;i<Math.min(9,Math.ceil(n/2));i++)fly.push({c:c+(Math.random()-.5)*2,l:l+Math.random()*.6,t:-i*55})}
function settle(cells){dirty=true;{const a=G.a;if(a)while(hit(a)){a.y++;vis.y++}}const rows=[...new Set(cells.map(q=>q[1]))].filter(l=>rowDone(G,l));for(const l of rows){for(let c=0;c<W;c++)if(at(G,l,c))glow.push({c,l,t:-c*26});earn(2+mult(),5.5,l)}
 if(rows.length){G.sc+=60*rows.length*rows.length*mult();sfx(rows.length>1?'win':'floor');buzz(20);if(rows.length>1)pop(t('perfect'),5.5,rows[0]+1.2,{big:1,col:'#ffd257'})}
 const[a,b]=count(G);if(a>=b){raise();return true}return false}
function lock(){const a=G.a,j=judge(G,a.s,a.x,a.y),mid=a.x+a.s[0].length/2-.5;G.a=null;drop=null;lockT=0;
 for(const[c,l]of j.ok){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,3,.05)}
 each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))burst(c,l,9,.17,true)});shake=j.w?.16:.06;
 job.to=Math.max(-4.4,Math.min(4.4,mid-5.5));if(j.w||j.h){if(j.w)job.sad=tick+900;if(G.combo>2)sfx('miss');G.combo=0}else{G.combo++;const m=mult();if(G.combo%3===0)job.mood=tick+900;sfx('hit',G.combo);if(++G.ch>=13){G.ch=0;S.crew++;pop('+1',mid,a.y+1.6,{icon:'crew'})}else if(G.combo%3===0&&m<=5&&G.combo<=12)pop('x'+m,mid,a.y+1.2,{big:1,col:'#ffd257'})}
 if(j.w){sfx('crash');buzz(60);G.w+=j.w;G.ws+=j.w;pop('+'+j.w,mid,a.y+1,{icon:'skip',col:'#ff6a4d'});each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))for(let i=0;i<3;i++)junk.push({c:c+Math.random()*.6-.3,l:l+Math.random()*.6,t:-180-i*70-Math.random()*60,s:4+Math.random()*3|0,k:Math.random()*3|0})});}else sfx('thud');
 G.sc+=j.ok.length*10*mult();const e=settle(j.ok);hud();if(e)return;if(G.ws>=cap())return lose();spawn();if(j.w&&!S.hint.dump)setHint('dump');if(!hint&&!S.hint.tap&&faults(G).length)setHint('tap')}
/* covered gaps: pay to fill at once; with no coins the worker does it slowly */
function send(c,l){if(!need(G,l,c)||rep?.c===c&&rep.l===l||jobs.some(j=>j.c===c&&j.l===l))return;const p=fixCost(),fast=S.coins>=p;if(fast){S.coins-=p;pop('-'+p,c,l+1,{icon:'coin',col:'#ffd257'});keep()}jobs.push({c,l,t:0,T:fast?650:4500});sfx('tick');did('tap');hud()}
function tapGap(x,y){if(!G||crown||mode!=='play')return false;let b=null,d=Math.max(34,ppu*.8);for(const[c,l]of faults(G)){const[a,e]=px(c-5.5,l+.5,F),k=Math.hypot(a-x,e-y);if(k<d){d=k;b=[c,l]}}if(!b)return false;send(...b);return true}
function crewGo(){if(crown)return dropCrown();if(!S.crew||crewJob||drop||paused||hint&&hint.k!=='tap'||mode!=='play'||!G.a&&!wait)return;let L=faults(G);if(!L.length){const l=baseOf(G);for(let c=0;c<W;c++)if(need(G,l,c))L.push([c,l])}if(!L.length)return;S.crew--;keep();rep=null;jobs=[];crewJob={L,i:0,t:0};sfx('pour');did('tap');hud()}
const fill=(c,l)=>{G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,6,.06);dirty=true;const a=G.a;if(a)while(hit(a)){a.y++;vis.y++}};
/* wind: an arrow warns, then the piece is pushed one bay */
function wind(dt){if(gust){gust.t+=dt;if(!gust.hit&&gust.t>1300){gust.hit=1;const a=G.a;if(a&&!drop&&!hit(a,gust.d)){a.x+=gust.d;sfx('tick')}}if(gust.t>1900)gust=null;return}if(G.i<6||hint||!G.a||drop)return;calm-=dt;if(calm<=0){calm=15000-G.i*700+Math.random()*5000;gust={d:Math.random()<.5?-1:1,t:0};sfx('wind')}}
/* ---- the last piece swings on the crane; the player lets it go ---- */
const finTo=()=>{const M_=landmark(G.i);if(G.done)return M_.h+2;const b=baseOf(G);return b>=L1(G)?M_.topY+.02:Math.max(0,b-1)};
function raise(){G.a=null;rep=crewJob=null;jobs=[];wait=0;setHint(null);crown={t:0,s:'up'};sfx('win');buzz(40);dirty=true;save()}
function dropCrown(){if(crown?.s!=='swing'||paused)return;crown.s='fall';crown.x0=crown.x;crown.y0=crown.y;crown.t=0;crown.T=160+Math.max(0,crown.y-landmark(G.i).topY)*48;sfx('whoosh')}
function crownStep(dt){const M_=landmark(G.i),c=crown;c.t+=dt;const hx=M_.hx||0;if(c.s==='up'){c.y=M_.topY+5.5+(1-Math.min(1,c.t/1300))*5;c.x=hx;if(c.t>1300){c.s='swing';c.t=0;if(!S.hint.crown)setHint('crown')}}
 else if(c.s==='swing'){c.x=hx+Math.sin(c.t/(640-G.i*24))*2.6;const T_=9500-G.i*330,k=Math.min(1,c.t/T_);c.y=M_.topY+5.5-5.1*k;if(k>=1)dropCrown()}
 else if(c.s==='fall'){const k=Math.min(1,c.t/c.T);c.y=c.y0+(M_.topY-c.y0)*k*k;const e=k<.75?0:(k-.75)/.25;c.x=c.x0+(hx-c.x0)*e;if(k>=1){const off=Math.abs(c.x0-hx),p=off<.32?2:off<1.1?1:0;G.sc+=[50,150,400][p]*(1+(G.i>>2));earn([3,8,20][p],5.5+hx,M_.topY);pop(t(p>1?'perfect':'good'),5.5+hx,M_.topY+1.6,{big:1,col:p>1?'#ffd257':'#fff'});S.hint.crown=1;setHint(null);crown=null;shake=.3;sfx('thud');win()}}}
const starsOf=g=>{const n=g.w+g.fx,k=count(g)[1];return n<=2+k*.03?3:n<=5+k*.08?2:1};
function win(){G.done=true;const n=starsOf(G),id=lm().id,o=S.best[id]||{s:0,st:0},rec=G.sc>o.s&&o.s>0;earn(12+G.i*3+n*6,5.5,landmark(G.i).topY);S.best[id]={s:Math.max(o.s,G.sc),st:Math.max(o.st,n)};S.n=Math.max(S.n,Math.min(LM.length-1,G.i+1));keep();store.set('run5',null);upload();
 mode='win';tm=0;fw=[];dirty=true;setPlace(G.i,true);sfx('open');buzz(80);
 $('wn').textContent=lm().n[L_()];$('wl2').textContent=t('loc')+': '+lm().p[L_()];winH=0;$('ws').innerHTML=[0,1,2].map(i=>`<i class="${i<n?'on':''}" style="animation-delay:${i*.22}s"></i>`).join('');$('wc').textContent='+'+num(G.got);$('wp').textContent=num(G.sc)+(rec?'  '+t('rec'):'');show('win');later(()=>{if(mode==='win')$('win').hidden=false},1900)}
function lose(){mode='lose';tm=0;G.a=null;rep=null;jobs=[];sfx('over');buzz(120);const c=REVIVE*(1+G.rev);$('rv').disabled=S.coins<c;$('rc').textContent=c;$('lp').textContent=Math.round(count(G)[0]/count(G)[1]*100)+'%';store.set('run5',null);show('lose');later(()=>{if(mode==='lose')$('lose').hidden=false},700)}
function revive(){const c=REVIVE*(1+G.rev);if(S.coins<c)return;S.coins-=c;G.rev++;G.ws=0;keep();mode='play';show('game');hud();spawn()}
const later=(f,ms)=>setTimeout(f,ms);
function save(){if(G&&mode==='play')store.set('run5',{...G,a:null,nx:G.a?G.a.k:G.nx})}
const run=()=>{const r=store.get('run5');return r?.v===7&&LM[r.i]?.id===r.id&&Array.isArray(r.g)?r:null};

/* ---- screens ---- */
const SC=['home','win','lose','world','shop','rank','pause'];let from='home';
function show(s){for(const i of SC)$(i).hidden=i!==s||s==='win'||s==='lose';const g=s==='game'||s==='pause';$('hud').hidden=$('ctl').hidden=!g;$('purse').hidden=g||s==='rank'}
function texts(){document.documentElement.lang=lang==='pt'?'pt-BR':'en';for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);for(const e of document.querySelectorAll('[data-a]'))e.setAttribute('aria-label',t('a')[e.dataset.a]);for(const e of document.querySelectorAll('[data-i]'))e.innerHTML=IC[e.dataset.i];$('lang').textContent=lang==='pt'?'EN':'PT';for(const i of['sn1','sn2','sn3'])$(i).innerHTML=IC[snd?'snd1':'snd0'];$('nm').placeholder=t('name');homeTxt()}
const homeI=()=>run()?.i??Math.min(S.n,LM.length-1);
function homeTxt(){const l=LM[homeI()];$('hn').textContent=l.n[L_()];$('hp').textContent=l.p[L_()]}
function home(){if(mode==='play')save();mode='home';G=null;crown=drop=rep=null;paused=false;hint=null;tm=0;dirty=true;const i=homeI();setModel(i);setPlace(i,true);show('home');homeTxt()}
function hud(){if(!G)return;const c=cap(),w=Math.min(c,G.ws);$('wv').textContent=w+'/'+c;{const q=Math.ceil(w/c*6);if(q!==wLv){wLv=q;$('wi').innerHTML=dump(q/6)}}$('wst').classList.toggle('hot',w>=c*.65);const[a,b]=count(G);$('bar').firstElementChild.style.width=a/b*100+'%';const m=mult();$('cb').textContent='x'+m;$('cb').className='num m'+m;$('cbp').style.width=(m>=5?100:G.combo%3/3*100)+'%';$('mix').classList.toggle('on',S.crew>0);$('mx').textContent=S.crew;$('mixb').style.height=G.ch/13*100+'%'}
function openShop(f){from=f;show('shop');drawShop()}
function drawShop(){$('sl').replaceChildren(...['skip','slow','fix','coin','crew'].map(k=>{const b=document.createElement('button'),l=S.up[k],one=k==='crew',mx=!one&&l>=4,p=one?CREW:PRICE[l],v=one?'+1':k==='slow'?`${Math.round(UP.slow[l]*100)}%`:k==='coin'?`x${UP.coin[l]}`:(k==='skip'?'+':'')+UP[k][l],n=one||mx?'':k==='slow'?`${Math.round(UP.slow[l+1]*100)}%`:k==='coin'?`x${UP.coin[l+1]}`:(k==='skip'?'+':'')+UP[k][l+1];b.disabled=mx||S.coins<p;b.innerHTML=`<span class="ic">${IC[k]}</span><span class="mid"><b>${t('up')[k]}</b><em>${one?`${S.crew} <u>+1</u>`:v+(n!==''?` <u>${n}</u>`:'')}</em></span><span class="pr">${mx?t('max'):IC.coin+p}</span>`;b.onclick=()=>{S.coins-=p;if(one)S.crew++;else S.up[k]++;keep();sfx('win');drawShop()};return b}))}
let wLv=-1;const shots=[];function openWorld(){show('world');$('wl').replaceChildren(...LM.map((l,i)=>{const b=document.createElement('button'),o=S.best[l.id],lk=i>S.n;b.className=lk?'lk':'';b.disabled=lk;b.innerHTML=`<img alt="">${lk?`<span class="k">${IC.lock}</span>`:''}<b></b><span class="st">${[0,1,2].map(q=>`<i class="${q<(o?.st||0)?'on':''}"></i>`).join('')}</span>`;b.querySelector('b').textContent=lk?'':l.n[L_()];b.onclick=()=>{ac();begin(i)};if(shots[i])b.firstChild.src=shots[i];return b}));let i=0;(function nx(){if($('world').hidden)return;while(i<LM.length&&shots[i])i++;if(i>=LM.length)return;shots[i]=shot(i);const im=$('wl').children[i]?.firstChild;if(im)im.src=shots[i];later(nx,30)})();const[a,b]=[Object.values(S.best).reduce((q,o)=>q+o.st,0),LM.length*3];$('wt').textContent=a+'/'+b}
/* album pictures, taken with the game's own renderer */
function shot(i){const M_=landmark(i),sc=world.sc,hide=sc.children.filter(o=>o.visible&&!o.isLight),pb=M_.body.parent,pt_=M_.top.parent,g=new THREE.Group(),y=[M_.top.position.x,M_.top.position.y,M_.top.position.z],tv=M_.top.visible,cc=cut.constant,fog=sc.fog;for(const o of hide)o.visible=false;sc.fog=null;cut.constant=99;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);g.add(M_.body,M_.top);sc.add(g);const c=new THREE.PerspectiveCamera(24,.84,1,300),h=M_.h,d=Math.max(h*1.1,15.6/.84)/2/Math.tan(.209)+3;c.position.set(d*.42,h*.5+d*.13,d*.9-1.5);c.lookAt(0,h*.49,-1.5);const r=world.ren,pr=r.getPixelRatio();world.sun.target.position.set(0,h/2,0);world.sun.position.set(14,h/2+20,18);r.setPixelRatio(1);r.setSize(252,300,false);r.render(sc,c);const o=document.createElement('canvas');o.width=252;o.height=300;o.getContext('2d').drawImage(r.domElement,0,0);
 sc.remove(g);if(pb)pb.add(M_.body);if(pt_)pt_.add(M_.top);M_.top.position.set(...y);M_.top.visible=tv;for(const q of hide)q.visible=true;sc.fog=fog;cut.constant=cc;r.setPixelRatio(pr);r.setSize(VW,VH,false);render(0,performance.now());return o.toDataURL('image/png')}
function setPause(p){if(mode!=='play'||paused===p)return;paused=p;if(p)save();show(p?'pause':'game')}
const on=(i,f)=>$(i).onclick=()=>{ac();f()};
on('play',()=>{const r=run();if(r){G=r;start()}else begin(homeI())});on('hw',openWorld);on('hs',()=>openShop('home'));on('hr',()=>openRank());on('lang',()=>{lang=lang==='pt'?'en':'pt';store.set('lang',lang);texts()});
const flip=()=>{snd=!snd;store.set('snd',snd);if(!snd)quiet?.pause();else ac();texts();sfx('tick')};$('sn1').onclick=$('sn2').onclick=$('sn3').onclick=flip;
on('pb',()=>setPause(true));on('res',()=>setPause(false));on('ph',home);on('pr',()=>begin(G.i));
on('nx1',()=>begin((G.i+1)%LM.length));on('nr',()=>begin(G.i));on('nw',openWorld);on('ns1',()=>openShop('win'));
on('rv',revive);on('lr',()=>begin(G.i));on('lh',home);on('ls',()=>openShop('lose'));
on('sx',()=>{if(from==='win'||from==='lose'){show(from);$(from).hidden=false;if(from==='lose')$('rv').disabled=S.coins<REVIVE*(1+G.rev)}else home()});on('wx',home);on('rx',home);on('nxb',swap);
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});addEventListener('pagehide',()=>{save();keep()});
const PC={blk:['#e9d8b0','#c7b182'],str:['#d9d4c9','#a9a498'],stl:['#b8553d','#7e3524'],lat:['#9a7250','#6a4a30']};
function drawNext(){const c=$('nx'),x=c.getContext('2d');x.clearRect(0,0,116,116);if(!G?.nx)return;const s=shape(G.nx),Z=27,ox=58-s[0].length*Z/2,oy=58-s.length*Z/2,q=baseOf(G)<0?PC.str:PC[lm().m];s.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;x.fillStyle=q[1];x.fillRect(ox+j*Z,oy+i*Z,Z,Z);x.fillStyle=q[0];x.fillRect(ox+j*Z+2,oy+i*Z+2,Z-4,Z-7)}))}

/* ---- ranking: sum of the best score of every landmark ---- */
let db=null,uid=null,canW=null,tab='l';const total=()=>Object.values(S.best).reduce((a,o)=>a+o.s,0),stars=()=>Object.values(S.best).reduce((a,o)=>a+o.st,0);
(async()=>{try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d)return;db=d;uid=await u?.id?.()||null;canW=u?await u.can('data.write'):null;if(!$('rank').hidden)openRank()}catch{}})();
let upB=false;async function upload(){if(!db||!uid||canW===false||!S.name||upB)return;upB=true;try{const ref=db.doc('mundo/'+uid),s=await ref.get();if(s.exists||!s.metadata.fromCache){const o=s.exists?s.data():null;if(!o||o.score<total()||o.name!==S.name)await ref.set({name:S.name,score:Math.max(total(),o?.score||0),stars:Math.max(stars(),o?.stars||0),at:Date.now()})}}catch{}upB=false}
$('nf').onsubmit=async e=>{e.preventDefault();S.name=$('nm').value.trim().slice(0,14)||t('me');keep();$('nm').blur();$('nf').hidden=true;await upload();openRank()};
let rq=0;on('tl',()=>{tab='l';openRank()});on('tg',()=>{tab='g';openRank()});
async function openRank(){show('rank');if(db&&!openRank.i){openRank.i=1;tab='g'}$('tabs').hidden=!db;$('nf').hidden=!!S.name||!total();$('tl').setAttribute('aria-pressed',tab==='l');$('tg').setAttribute('aria-pressed',tab==='g');const q=++rq;$('rn').textContent='';
 if(tab==='l'){const a=LM.map(l=>({name:l.n[L_()],score:S.best[l.id]?.s||0,stars:S.best[l.id]?.st||0})).filter(o=>o.score).sort((a,b)=>b.score-a.score);return list(a,()=>false)}
 $('lst').replaceChildren();$('rn').textContent=t('load');try{const s=await Promise.race([db.collection('mundo').orderBy('score','desc').limit(50).get(),new Promise((_,n)=>setTimeout(n,10000,Error('time')))]);if(q===rq)list(s.docs.map(d=>({...d.data(),id:d.id})),r=>r.id===uid)}catch{if(q===rq)$('rn').textContent=t('fail')}}
function list(a,me){$('rn').textContent=a.length?'':t('none');$('lst').replaceChildren(...a.map((r,i)=>{const li=document.createElement('li');if(me(r))li.className='me';for(const[g,v]of[['b',i+1],['span',String(r.name||'?').slice(0,18)],['em',+r.stars||0],['b',num(+r.score||0)]]){const e=document.createElement(g);e.textContent=v;li.append(e)}return li}))}

/* ---- sound ---- */
let A=null,OUT=null,quiet=null;
/* iPhone: play as media, so the game is heard even with the silent switch on */
function ac(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 try{if(!A){A=new(window.AudioContext||window.webkitAudioContext)();const c=A.createDynamicsCompressor();OUT=A.createGain();OUT.gain.value=2.1;OUT.connect(c).connect(A.destination)}if(A.state!=='running')A.resume()?.catch?.(()=>{})}catch{}
 if(!snd)return;try{if(!quiet){const n=8000,b=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);w(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);let s='';new Uint8Array(b.buffer).forEach(v=>s+=String.fromCharCode(v));quiet=new Audio('data:audio/wav;base64,'+btoa(s));quiet.loop=true;quiet.setAttribute('playsinline','')}if(quiet.paused&&!document.hidden)quiet.play()?.catch?.(()=>{})}catch{}}
/* Safari only unlocks sound when the finger lifts */
for(const e of['touchend','pointerup','click','keydown'])addEventListener(e,ac,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){quiet?.pause();A?.suspend?.()}});
function tone(f,d,ty='triangle',v=.12,at=0,f2){const o=A.createOscillator(),g=A.createGain(),s=A.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(OUT);o.start(s);o.stop(s+d)}
function noise(d,v,fr){const b=A.createBuffer(1,A.sampleRate*d,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length);const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=fr;g.gain.value=v;s.connect(f).connect(g).connect(OUT);s.start()}
function sfx(n,k=0){if(!snd||!A)return;const sc=[0,2,4,7,9,12,14,16,19,21,24];try{({tick:()=>tone(300,.035,'sine',.05),turn:()=>tone(420,.07,'sine',.06,0,560),whoosh:()=>noise(.14,.06,1800),thud:()=>{tone(105,.2,'sine',.34,0,42);noise(.12,.2,600)},hit:()=>{const f=392*2**(sc[Math.min(k-1,10)]/12);tone(f,.16,'triangle',.13);tone(f*2,.1,'sine',.05,.03)},miss:()=>tone(260,.25,'sawtooth',.05,0,120),coin:()=>{tone(1180,.05,'square',.025);tone(1570,.09,'square',.025,.045)},crash:()=>{noise(.45,.32,1400);tone(90,.3,'sine',.3,0,35)},floor:()=>[392,523,659].forEach((f,i)=>tone(f,.18,'triangle',.12,i*.06)),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.24,'triangle',.13,i*.07)),open:()=>[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.32,'triangle',.14,i*.11)),wind:()=>noise(1.5,.12,900),pour:()=>noise(.6,.3,500),over:()=>[392,330,262,196].forEach((f,i)=>tone(f,.35,'triangle',.14,i*.16))})[n]()}catch{}}
function buzz(n){try{navigator.vibrate?.(n)}catch{}}

/* ---- input ---- */
const rep_=(id,fn)=>{let a,b;const e=$(id),stop=()=>{clearTimeout(a);clearInterval(b)};e.addEventListener('pointerdown',v=>{v.preventDefault();stop();fn();a=setTimeout(()=>b=setInterval(fn,55),200)});for(const k of['pointerup','pointerleave','pointercancel'])e.addEventListener(k,stop);e.addEventListener('click',v=>{if(v.detail===0)fn()})};
rep_('bl',()=>move(-1));rep_('br',()=>move(1));for(const[i,f]of[['bt',rotate],['bd',hard],['mix',crewGo]]){$(i).addEventListener('pointerdown',e=>{e.preventDefault();f()});$(i).addEventListener('click',e=>{if(e.detail===0)f()})}
let pt=null;const cv=$('cv');
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}pt={x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,t:performance.now(),m:0,p:G?.a}});
cv.addEventListener('pointermove',e=>{if(!pt||!live())return;if(pt.p!==G.a){pt.ax=e.clientX;pt.ay=e.clientY;pt.p=G.a;pt.m=1;pt.t=0}const st=Math.max(18,ppu*.8);while(e.clientX-pt.ax>st){pt.ax+=st;pt.m=1;move(1)}while(pt.ax-e.clientX>st){pt.ax-=st;pt.m=1;move(-1)}if(performance.now()-pt.t>190||pt.m)while(e.clientY-pt.ay>st){pt.ay+=st;pt.m=1;soft()}});
cv.addEventListener('pointerup',e=>{if(!pt)return;const dt=performance.now()-pt.t,dy=e.clientY-pt.y,dx=e.clientX-pt.x,tap=!pt.m&&Math.hypot(dx,dy)<14;if(crown)dropCrown();else if(tap&&tapGap(e.clientX,e.clientY));else if(pt.t&&dt<320&&dy>45&&dy>Math.abs(dx)*1.4)hard();else if(tap)rotate();pt=null});
cv.addEventListener('pointercancel',()=>pt=null);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||mode!=='play')return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='p'||k==='Escape')return setPause(!paused);if(paused)return;const f={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:soft,ArrowUp:rotate,' ':hard,m:crewGo,c:swap,f:()=>{const q=faults(G)[0];if(q)send(...q)}}[k];if(f){e.preventDefault();if(e.repeat&&(k==='ArrowUp'||k===' '))return;f()}});

/* ---- picture ---- */
let tower,cur=-1;
function setModel(i){const M_=landmark(i);tower.clear();tower.add(M_.body,M_.top);tower.rotation.z=0;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);cur=i}
/* the real surroundings, the air and the ground of the place */
let air=null,here=null;function setPlace(i,done){const p=scenery(i),id=LM[i].id;if(here!==p){if(here)world.sc.remove(here.back,here.front);world.sc.add(p.back,p.front);here=p;const[f,k,s]=AIR[id];world.fA.set(f);world.day.material.color.set(k);world.cA.set(s)}p.front.visible=done;world.ground(done||!G?2:Fd(G),done,FIELD[id])}
function build(){dirty=false;stat.begin();if(G&&!G.done){const m=lm().m,f=Math.floor(finTo()+.001);for(let l=L0(G);l<L1(G);l++)for(let c=0;c<W;c++){const x=c-5.5;if(l<0){if(at(G,l,c)){stat.put('fnd',x,l,0);if(l===-1&&!at(G,0,c)&&rowDone(G,-1)===false)stat.put('mesh',x,l,0)}}else if(prop(G,l,c)){if(baseOf(G)<L1(G))stat.put('cim',x,l,0)}else if(l>=f&&at(G,l,c)&&baseOf(G)<L1(G)+1)stat.put(m,x,l,0,lm().c)}}
 else if(G)for(let l=L0(G);l<0;l++)for(let c=0;c<W;c++)stat.put('fnd',c-5.5,l,0);stat.end();
 const pl=G&&mode==='play'&&!crown;world.scaffold(pl?Math.max(0,Math.min(L1(G),baseOf(G)+2)):0);const td=[],fr=[],bd=pl?faults(G):[],isB=new Set(bd.map(q=>q.join()));if(pl){const b=baseOf(G),z=zoneTop(G);for(let l=b;l<Math.min(L1(G),b+13);l++)for(let c=0;c<W;c++)if(need(G,l,c)&&!isB.has(c+','+l))(l<z?td:fr).push([c,l])}world.cells(world.todo,td,F+.05);world.cells(world.far,fr,F+.05);world.cells(world.bad,bd,F+.12)}
function drawPiece(){const a=G?.a;pg.visible=!!a&&mode==='play';dyn.begin();const e=[],ok=[],bd=[],O=[];if(a&&pg.visible){const w=a.s[0].length,h=a.s.length,k_=.085,has=(i,j)=>a.s[i]?.[j],fd=baseOf(G)<0&&a.y-ghost()<0;each(a.s,0,0,(c,r,i,j)=>{const x=c+.5-w/2,y=r-h/2;dyn.put(fd?'fnd':lm().m,x,y,0,lm().c);if(!has(i-1,j))O.push([x,y+1,1+k_,k_]);if(!has(i+1,j))O.push([x,y,1+k_,k_]);if(!has(i,j-1))O.push([x-.5,y+.5,k_,1+k_]);if(!has(i,j+1))O.push([x+.5,y+.5,k_,1+k_])});pg.position.set(vis.x+w/2-6,vis.y+h/2,0);pg.rotation.z=vis.r;world.outline(pg,O);
  if(!drop){const d=ghost(),j=judge(G,a.s,a.x,a.y-d),set=new Map();each(a.s,a.x,a.y-d,(c,l)=>set.set(c+','+l,0));for(const[c,l]of j.ok)set.set(c+','+l,1);for(const[k,v]of set){const[c,l]=k.split(',').map(Number);(v?ok:bd).push([c,l]);for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]])if(set.get((c+dx)+','+(l+dy))!==v)e.push(dy?[c+.5,l+.5+dy*.5,1.07,.07,!v]:[c+.5+dx*.5,l+.5,.07,1.07,!v])}}}
 dyn.end();world.cells(world.gOk,ok,F+.08);world.cells(world.gBad,bd,F+.08);world.edges(e,F+.09)}
function craneTo(){const{jib,trol,cab,sl,hook:hk,lineTo,crane}=world;crane.visible=mode==='play'||mode==='lose';if(!crane.visible)return;const jy=cam.j;jib.position.y=jy;world.mast.count=Math.max(1,Math.min(90,Math.ceil(jy)));const x=hook.x-6,z=crown?landmark(G.i).pz:0;trol.position.set(x,jy,z);jib.rotation.y=-Math.atan2(z+.5,x+7.35);const hy=Math.min(jy-.5,hook.y);hk.position.set(x,hy,z);lineTo(cab,x,jy-.15,z,x,hy+.2,z);const a=G?.a,on_=a&&Math.abs(vis.r)<.02;for(const s of sl)s.visible=!!on_;if(on_){const top=a.s[0],l=top.indexOf(1),r=top.lastIndexOf(1)+1,ty=vis.y+a.s.length,X0=vis.x-6+l+.12,X1=vis.x-6+r-.12;[[X0,F-.2],[X1,F-.2],[X0,-F+.2],[X1,-F+.2]].forEach(([p,q],i)=>lineTo(sl[i],x,hy,z,p,ty,q))}}
function modelTo(dt){const M_=landmark(cur),up=M_.topY;if(!G||G.done){fin=ez(fin,M_.h+2,dt,300);M_.top.visible=true;M_.top.position.set(M_.hx||0,up,M_.pz)}else{fin=ez(fin,finTo(),dt,340);M_.top.visible=!!crown;if(crown)M_.top.position.set(crown.x,crown.y,M_.pz)}cut.constant=!G||mode==='home'?99:G.done?99:fin;M_.body.visible=!G||fin>.02;const w=mode==='win'&&M_.lean?M_.lean:0;lean=ez(lean,tm>700?w:0,dt,700);tower.rotation.z=lean}
const Z=new THREE.Vector3();
function look(dt){const c=world.cam,M_=landmark(cur);let ty,sp,ya=.1,el=.075,top=118,bot=82,tz=0,wide=16.4;const play=mode==='play'||mode==='lose';
 if(!play){sp=Math.max(9,M_.h+1.6);ty=M_.h/2-.1;tz=M_.pz;wide=15.6;ya=(mode==='win'?.25:-.3)+Math.sin(tick/7000)*.42;el=.09;top=mode==='win'?64:176;bot=mode==='win'?winH||(winH=$('win').hidden?0:VH-$('win').firstElementChild.getBoundingClientRect().top+16)||350:236}
 else if(crown){sp=Math.max(14,M_.ch+10.5);ty=M_.topY+(M_.ch+6)/2-1.2;tz=M_.pz}else{ty=null;sp=14.6}
 bot=Math.min(bot,VH*(mode==='win'?.55:.45));const us=VH-top-bot,tan=Math.tan(c.fov*Math.PI/360),nd=Math.max(sp,wide*us/VW),wv=nd*VH/us,ds=wv/2/tan;if(ty===null)ty=baseOf(G)-(baseOf(G)>L0(G)?2.45:1.3)+us/VH*wv/2;
 const k=dt===undefined||cam.d===undefined?1:1-Math.exp(-dt/(play&&!crown?280:520));for(const[n,v]of[['y',ty],['d',ds],['r',ya],['e',el],['o',(top-bot)/2],['z',tz],['h',play?1:0]])cam[n]=cam[n]===undefined?v:cam[n]+(v-cam[n])*k;const jt=crown?M_.topY+M_.ch+8:play?baseOf(G)+HI+1.6:14;cam.j=cam.j?cam.j+(jt-cam.j)*k:jt;
 ppu=VH/(2*cam.d*tan);const oy=cam.o/ppu,sh=shake?Math.sin(tick/16)*shake:0;Z.set(0,cam.y+oy+sh,cam.z);c.position.set(Math.sin(cam.r)*Math.cos(cam.e)*cam.d,Math.max(.7,Z.y+Math.sin(cam.e)*cam.d),cam.z+Math.cos(cam.r)*Math.cos(cam.e)*cam.d);c.lookAt(Z);c.aspect=VW/VH;c.updateProjectionMatrix();c.updateMatrixWorld();
 const f=world.sc.fog;if(f){f.near=cam.d+8-cam.h*4;f.far=cam.d+150-cam.h*98}const s=world.sun.shadow.camera,q=Math.max(13,Math.min(24,cam.d*.3));if(Math.abs(s.top-q)>1){s.top=s.right=q;s.bottom=s.left=-q;s.updateProjectionMatrix()}
 const m=world.lane;m.visible=mode==='play'&&!crown;if(m.visible){const y0=Math.max(0,baseOf(G)),y1=cam.j-.3;m.scale.set(12,Math.max(.1,y1-y0),1);m.position.set(0,(y0+y1)/2,-F-.12);m.material.opacity=.8}}
const V=new THREE.Vector3(),px=(x,y,z)=>{V.set(x,y,z).project(world.cam);return[(V.x+1)/2*VW,(1-V.y)/2*VH]};
const IMG={};for(const k of['coin','skip','crew']){const i=IMG[k]=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(IC[k].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"'))}
const pic=(k,x,y,s)=>{const i=IMG[k];if(i.complete&&i.naturalWidth)OX.drawImage(i,x-s/2,y-s/2,s,s)};
const FN='"Big Shoulders Display","Arial Narrow",sans-serif',word=(s,x,y,z,c)=>{OX.font=`800 ${z}px ${FN}`;OX.lineJoin='round';OX.lineWidth=z*.2;OX.strokeStyle='#14263a';OX.strokeText(s,x,y);OX.fillStyle=c;OX.fillText(s,x,y)};
function hand(x,y,p){const c=OX;c.save();c.translate(x,y);c.scale(p,p);c.rotate(-.2);c.fillStyle='#fff';c.strokeStyle='#14263a';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(0,-9,6,0);c.lineTo(6,20);c.lineTo(22,24);c.quadraticCurveTo(29,27,27,36);c.lineTo(22,56);c.lineTo(-6,56);c.lineTo(-20,36);c.quadraticCurveTo(-22,28,-14,29);c.lineTo(-6,35);c.closePath();c.fill();c.stroke();c.restore()}
let dpr2=1;
function overlay(){const x=OX;x.setTransform(dpr2,0,0,dpr2,0,0);x.clearRect(0,0,VW,VH);x.textAlign='center';x.textBaseline='middle';
 if(mode==='win'){x.lineCap='round';for(const f of fw){const k=f.t/1.5;x.globalAlpha=Math.max(0,1-k*k);x.strokeStyle=f.c;x.lineWidth=2.4;x.beginPath();for(const q of f.a){const r=f.r*(1-(1-k)**3),cy=f.y+k*k*40;x.moveTo(f.x+q[0]*r*.82,cy+q[1]*r*.82);x.lineTo(f.x+q[0]*r,cy+q[1]*r)}x.stroke()}x.globalAlpha=1}
 if(mode==='play'){for(const q of glow){if(q.t<0||q.t>420)continue;const[a,y]=px(q.c-6,q.l+1,F+.1),[c,y2]=px(q.c-5,q.l,F+.1);x.globalAlpha=.6*(1-q.t/420);x.fillStyle='#fff6d8';x.fillRect(a,y,c-a,y2-y)}x.globalAlpha=1;
  if(!crown){const r=Math.max(12,ppu*.36),p=fixCost(),rich=S.coins>=p;for(const[c,l]of faults(G)){if(rep?.c===c&&rep.l===l)continue;const[a,y]=px(c-5.5,l+.5,F+.1),q=jobs.some(j=>j.c===c&&j.l===l),k=1+.12*Math.sin(tick/160);x.fillStyle=q?'#ffc42e':'#e2281a';x.beginPath();x.arc(a,y,r*(q?.8:k),0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();if(!q){if(rich){pic('coin',a-r*.38,y,r*.95);x.fillStyle='#fff';x.font=`800 ${r*1.15}px ${FN}`;x.fillText(p,a+r*.42,y+1)}else{x.fillStyle='#fff';x.font=`800 ${r*1.4}px ${FN}`;x.fillText('!',a,y+1)}}}
   if(rep){const[a,y]=px(rep.c-5.5,rep.l+.5,F+.2),R=r+5;x.lineWidth=5;x.strokeStyle='rgba(20,38,58,.75)';x.beginPath();x.arc(a,y,R,0,7);x.stroke();x.strokeStyle='#ffc42e';x.beginPath();x.arc(a,y,R,-1.571,-1.571+6.283*Math.min(1,rep.t/rep.T));x.stroke()}}
  if(gust&&!crown){const k=gust.t,d=gust.d,al=Math.min(1,k/250,(1900-k)/300);x.globalAlpha=al*.85;x.strokeStyle='#fff';x.lineCap='round';x.lineWidth=4;for(let i=0;i<9;i++){const sp=((i*.37+k/(k>1300?520:1100))%1),X0=(d>0?sp:1-sp)*(VW+160)-80,Y0=130+((i*97)%Math.max(120,VH*.5)),n=50+i%3*26;x.beginPath();x.moveTo(X0,Y0);x.quadraticCurveTo(X0+d*n*.5,Y0-8,X0+d*n,Y0);x.stroke()}const Y=VH*.33,s=1+.12*Math.sin(k/90),X1=VW/2;x.globalAlpha=al;x.lineJoin='round';for(const[c,w]of[['#14263a',22],['#ffc42e',11]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(X1-d*34*s,Y);x.lineTo(X1+d*34*s,Y);x.moveTo(X1+d*12*s,Y-22*s);x.lineTo(X1+d*34*s,Y);x.lineTo(X1+d*12*s,Y+22*s);x.stroke()}x.globalAlpha=1;x.lineCap='butt'}
  if(hint){const k=hint.t/1000;let a,y,h=0,v=0,p=1;if(hint.k==='tap'){const q=faults(G)[0];if(q){[a,y]=px(q[0]-5.5,q[1]+.5,F);p=1+.12*Math.sin(k*7);word(t('tap'),VW/2,y-62,30,'#fff');hand(a+4,y+8,p)}}else if(hint.k==='dump'){const e=$('wst').getBoundingClientRect(),X=e.left+e.width/2,Y=e.bottom+16+Math.sin(k*6)*5;x.fillStyle='rgba(20,38,58,.62)';x.fillRect(0,0,VW,VH);x.lineJoin='round';for(const[c,w]of[['#14263a',10],['#ffc42e',0]]){x.beginPath();x.moveTo(X,Y);x.lineTo(X+22,Y+24);x.lineTo(X+9,Y+24);x.lineTo(X+9,Y+56);x.lineTo(X-9,Y+56);x.lineTo(X-9,Y+24);x.lineTo(X-22,Y+24);x.closePath();if(w){x.strokeStyle=c;x.lineWidth=w;x.stroke()}else{x.fillStyle=c;x.fill()}}const z=Math.min(36,VW/11.5);word(t('waste'),VW/2,e.bottom+112,z,'#fff');word(t('over'),VW/2,e.bottom+112+z*1.25,z,'#ff7a5c')}else{y=VH*.6;a=VW/2;if(hint.k==='drag')h=Math.sin(k*3)*70;if(hint.k==='turn'||hint.k==='crown')p=1+.16*Math.sin(k*7);if(hint.k==='drop')v=Math.min(1,(k*1.3%1.5))*110-40;word(t(hint.k),VW/2,VH*.54,38,'#fff');hand(a+h,y+v,1.25*p)}}}
 for(const q of pops){const[a,y]=px(q.x,q.y,F+.4),k=q.t/(q.long?1900:1100),s=q.big?46:28,g=k<.15?k/.15*1.15:1;x.globalAlpha=k>.7?(1-k)/.3:1;const X0=Math.max(70,Math.min(VW-70,a)),Y0=y-k*50;word(q.s,X0+(q.icon?15:0),Y0,s*g,q.col||'#fff');if(q.icon)pic(q.icon,X0-22,Y0,30)}x.globalAlpha=1;
 if(junk.length&&mode==='play'){const b=$('wst').getBoundingClientRect(),ex=b.left+30,ey=b.top+b.height/2;for(const q of junk){if(q.t<0)continue;const k=q.t/560,e=k*k*(3-2*k),[a,y]=px(q.c-5.5,q.l+.5,F+.3),z=q.s*(k<.8?1.5:1.1),X=Math.round(a+(ex-a)*e),Y0=Math.round(y+(ey-y)*e-Math.sin(k*3.14)*50);x.fillStyle='#14263a';x.fillRect(X-z-1.5,Y0-z*.8-1.5,z*2+3,z*1.6+3);x.fillStyle=['#c9503a','#b9b6ae','#8d8a83'][q.k];x.fillRect(X-z,Y0-z*.8,z*2,z*1.6);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X-z,Y0-z*.8,z*2,z*.5)}}
 if(fly.length){const b=$(mode==='play'?'coinH':'coinP').getBoundingClientRect(),ex=b.left+12,ey=b.top+b.height/2;for(const q of fly){if(q.t<0)continue;const k=Math.min(1,q.t/620),e=k*k*(3-2*k),[a,y]=px(q.c-5.5,q.l,F+.3);pic('coin',a+(ex-a)*e,y+(ey-y)*e-Math.sin(k*3.14)*40,24)}}}
/* the crew: a signaller guides the crane, two finishers follow the last piece on a platform, others dig and carry */
const job={x:0,y:0,to:0,mood:0,t:0,sp:0};
function pose(w,k,p,q=0){/* limbs for each task */const s=Math.sin(p),c=Math.cos(p);let l=-.3,r=-.3,lz=0,rz=0,bx=0,a=0,b=0;
 if(k==='cheer'){l=r=-2.9+s*.25;lz=-.35;rz=.35;w.position.y+=Math.abs(s)*.16}
 else if(k==='sad'){l=r=-2.75;lz=.5;rz=-.5;bx=.18}
 else if(k==='sign'){r=-2.2+s*.75;rz=.25;l=-1.2+c*.2}
 else if(k==='ham'){const u=(p*.55)%1,v=u<.65?u/.65:1-(u-.65)/.35;r=-.55-1.75*v;l=-1.1;bx=.12+.12*(1-v)}
 else if(k==='weld'){r=-1.35+s*.05;l=-1.2;bx=.3;b=-.35}
 else if(k==='dig'){const u=(s+1)/2;r=-.35-.95*u;l=-.75-.75*u;bx=.42-.34*u;a=-.2;b=.22}
 else if(k==='walk'){a=s*.7;b=-s*.7;l=-s*.6;r=s*.6}
 w.l.rotation.set(l,0,lz);w.r.rotation.set(r,0,rz);w.b.rotation.x=bx;w.k.rotation.x=a;w.j.rotation.x=b}
function people(now){const{men,fixer,lift}=world,v=mode==='play'&&!crown,ph=tick/1000,dt=Math.min(60,Math.max(0,tick-job.t));job.t=tick;for(const m of men)m.visible=v;fixer.visible=(!!rep||!!crewJob)&&v;lift.visible=false;if(!v)return;
 const b=baseOf(G),K=1.75,md=tick<job.sad?'sad':tick<job.mood?'cheer':0,all=crewJob?.L;
 job.b=job.b===undefined||Math.abs(job.b-b)>5?b:job.b+(b-job.b)*(1-Math.exp(-dt/300));const B=job.b,up=Math.max(0,B);
 const put=(w,x,y,z,ry,k,p)=>{w.scale.setScalar(K);w.position.set(x,y,z);w.rotation.set(0,ry,0);pose(w,md||k,p)};
 put(men[0],-6.75,up+.06,1.05,.55,'sign',ph*5);put(men[1],6.75,up+.06,1.05,-.6,b>0?'ham':'dig',ph*(b>0?2.6:4.2));
 const on=b>L0(G),dx=job.to-job.x,mv=Math.abs(dx)>.12;job.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*.0042);
 if(on){const y=B-1.42;lift.visible=true;lift.position.set(job.x,y,F+.62);put(men[2],job.x-.72,y,F+.6,mv?Math.sign(dx)*1.2:Math.PI-.75,mv?'walk':'ham',mv?ph*12:ph*2.6+.4);put(men[3],job.x+.72,y,F+.6,mv?Math.sign(dx)*1.2:Math.PI+.75,mv?'walk':'weld',mv?ph*12:ph*9);
  if(!mv&&!md&&!paused&&tick>job.sp){job.sp=tick+70+Math.random()*90;for(let i=0;i<2;i++)bits.push({x:job.x+.35+Math.random()*.1,y:y+.95,z:F+.35,vx:(Math.random()-.35)*3,vy:1+Math.random()*2.4,vz:1+Math.random()*1.5,s:.07,w:9,t:.38,c:Math.random()<.5?'#fff3b0':'#ffb21e'})}}
 else{put(men[2],-7.8,.05,2.4,.8,'dig',ph*4.4);put(men[3],7.8,.05,2.4,-.8,'ham',ph*2.4)}
 {const u=(tick/5200)%2,g=u<1?u:2-u;put(men[4],9.6-2.1*g,.05,2.2,u<1?-1.57:1.57,'walk',ph*9);men[4].visible=b<4}
 const f=all?[...all[Math.min(crewJob.i,all.length-1)]]:rep?[rep.c,rep.l]:0;if(f){fixer.scale.setScalar(1.35);fixer.position.set(f[0]-5.5,f[1]+.04,F+.55);fixer.rotation.y=Math.PI-.7;pose(fixer,'ham',ph*4);if(all)[0,1,2,3].forEach(i=>{const q=all[(crewJob.i+i*2+1)%all.length];put(men[i],q[0]-5.5,q[1]+.04,F+.7+i*.02,Math.PI+(i%2?.7:-.7),'ham',ph*3.4+i*.3)})}}
function size(){VW=innerWidth;VH=innerHeight;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);dpr2=Math.min(2,devicePixelRatio||1);const o=$('ov');o.width=VW*dpr2;o.height=VH*dpr2;world.cam.fov=VW>VH?20:24;HI=Math.max(9,Math.min(16,Math.floor((VH-200)/(VW/16.4)-5)));look()}

/* ---- time ---- */
const ez=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
function step(dt){if(paused)return;tick+=dt;tm+=dt;light=ez(light,mode==='win'?.94:mode==='home'?.1:G&&!G.done?.32*count(G)[0]/count(G)[1]:.3,dt,900);shake=shake<.005?0:ez(shake,0,dt,90);
 for(const p of bits){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.z+=p.vz*dt/1000;p.vy-=dt*.0098;p.t-=dt/1000}bits=bits.filter(p=>p.t>0);for(const q of glow)q.t+=dt;glow=glow.filter(q=>q.t<420);for(const q of pops)q.t+=dt;pops=pops.filter(q=>q.t<(q.long?1900:1100));
 for(const q of fly)q.t+=dt;const n=fly.length;fly=fly.filter(q=>q.t<620);if(fly.length<n){sfx('coin');purse=S.coins-fly.length}else if(!fly.length)purse=S.coins;purse=Math.max(0,Math.min(purse,S.coins));
 if(hint){hint.t+=dt;if(hint.k==='dump'&&hint.t>9000)seen()}
 {const n=junk.length;for(const q of junk)q.t+=dt;junk=junk.filter(q=>q.t<560);if(junk.length<n){const e=$('wst');e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');sfx('tick')}}
 if(mode==='win'){if(tm>500&&tm<14000&&Math.random()<dt/380){const a=[];for(let i=0;i<22;i++){const q=i/22*6.283,r=.75+Math.random()*.35;a.push([Math.cos(q)*r,Math.sin(q)*r])}fw.push({x:VW*(.1+Math.random()*.8),y:VH*(.08+Math.random()*.24),r:40+Math.random()*60,t:0,a,c:['#ffd257','#ff8468','#9beaf4','#fff6e6','#b4f09a'][Math.random()*5|0]})}for(const f of fw)f.t+=dt/1000;fw=fw.filter(f=>f.t<1.5);return}
 if(mode!=='play')return;if(crown){crownStep(dt);if(!crown)return;hook.x=ez(hook.x,crown.x+6,dt,20);hook.y=crown.s==='fall'?ez(hook.y,landmark(G.i).topY+landmark(G.i).ch+2,dt,400):crown.y+landmark(G.i).ch+.3;return}
 if(crewJob){const j=crewJob;j.t+=dt;while(crewJob&&j.t>130){j.t-=130;const[c,l]=j.L[j.i++];if(need(G,l,c)){fill(c,l);sfx('hit',j.i)}if(j.i>=j.L.length){crewJob=null;const e=settle(j.L);hud();if(e)return;if(wait)spawn()}}}
 jobs=jobs.filter(j=>need(G,j.l,j.c));if(rep&&!need(G,rep.l,rep.c))rep=null;if(!rep&&jobs.length)rep=jobs.shift();
 if(rep){rep.t+=dt;if(rep.t>=rep.T){const{c,l}=rep;rep=null;fill(c,l);G.fx++;sfx('floor');const e=settle([[c,l]]);hud();if(e)return;if(wait)spawn()}}
 else if(wait&&!crewJob){const f=faults(G)[0];if(!f)spawn();else if(S.hint.tap){wait+=dt;if(wait>5000)jobs.push({c:f[0],l:f[1],t:0,T:1500}),wait=1}}
 if(hint?.k==='tap'&&!faults(G).length)setHint(null);
 wind(dt);const a=G.a,still=!!hint;if(a){if(drop){drop.t+=dt;const k=Math.min(1,drop.t/drop.T);vis.y=drop.y0+(drop.y1-drop.y0)*k*k;vis.x=ez(vis.x,a.x,dt,22);if(k>=1){vis.y=a.y;lock()}}else{const f=Math.min(1,fall/speed());vis.x=ez(vis.x,a.x,dt,46);vis.y=ez(vis.y,a.y+1-f,dt,38)}vis.r=Math.abs(vis.r)<.01?0:ez(vis.r,0,dt,55)}
 const q=G?.a;hook.x=ez(hook.x,q?vis.x+q.s[0].length/2:6+Math.sin(tick/1600)*1.2,dt,q?30:260);hook.y=ez(hook.y,q?vis.y+q.s.length+.75:(cam.j||12)-2.2,dt,q?24:260);
 if(!q||drop||still||mode!=='play')return;const s=speed();if(hit(q,0,-1)){fall=Math.min(s,fall+dt*Math.max(1,s/170));lockT+=dt;if(lockT>560)lock()}else{fall+=dt;while(fall>=s&&!hit(q,0,-1)){fall-=s;q.y--}}}
let last=performance.now(),fA=0,fN=0,held=false,tryD=null,sharp=false;
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=now-last;last=now;if(document.hidden)return;const dt=Math.min(50,raw);step(dt);if($('world').hidden)render(dt,now);
 if(raw<200&&!paused){fA+=raw;if(++fN>=70){const ms=fA/fN,R=v=>{dpr=v;world.ren.setPixelRatio(v);world.ren.setSize(VW,VH,false)};fA=fN=0;if(tryD){if(ms>tryD.ms*.88){R(tryD.d);sharp=true}tryD=null}else if(!sharp&&ms>25&&dpr>1.25){tryD={ms,d:dpr};R(Math.max(1.25,dpr-.4))}else if(sharp&&ms>42&&world.sun.shadow.mapSize.x>1024){world.sun.shadow.mapSize.set(1024,1024);world.sun.shadow.map?.dispose();world.sun.shadow.map=null}}}}
let pv=-1;
function render(dt,now){if(dirty)build();modelTo(dt);look(dt);drawPiece();craneTo();people(now);world.drawBits(bits);world.mood(light,cam.y);glowAt(light);{const v=Math.max(0,(light-.35)*1.15);for(const q of LIT)q.emissiveIntensity=v}world.site.visible=mode==='play'||mode==='lose';world.bad.material.opacity=.42+.22*Math.sin(now/180);world.todo.material.opacity=.62+.06*Math.sin(now/500);if(world.truck.drum)world.truck.drum.rotation.y=now/900;world.ren.render(world.sc,world.cam);overlay();if(pv!==purse){pv=purse;$('c1').textContent=$('c2').textContent=num(purse)}}
const bad=()=>{const e=$('toast');e.firstElementChild.textContent=t('err');e.classList.add('on');setTimeout(()=>e.classList.remove('on'),5000)};addEventListener('error',bad);addEventListener('unhandledrejection',bad);
function boot(s){texts();show('home');try{world=makeWorld(cv)}catch(e){console.warn(e);$('play').hidden=true;$('ns').textContent=t('nogl');$('ns').hidden=false;return}
 stat=new Pool(world.sc,420);pg=new THREE.Group();tower=new THREE.Group();world.sc.add(pg,tower);dyn=new Pool(pg,8);OX=$('ov').getContext('2d');dpr=Math.min(2,devicePixelRatio||1);home();size();addEventListener('resize',size);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setPause(true);bad()});
 if(s?.G?.v===7){G=s.G;start();setPause(true)}requestAnimationFrame(frame)}
/*TEST*/window.__t={S,LM,get ri(){return[world.ren.info.render.triangles,world.ren.info.render.calls]},get G(){return G},get mode(){return mode},get crown(){return crown},get hint(){return hint?.k},get wait(){return wait},get rep(){return rep},get a(){return G?.a},get gust(){return gust},step,render,places,count,faults,send,hard,crewGo,dropCrown,begin,home,cap,shot,landmark,hold(v){held=v},peek(i){setModel(i);setPlace(i,true);cam={y:0}}};/*END*/
const hot=window.claude?.hot;hot?.snapshot?.(()=>({G:mode==='play'&&G?{...G,a:null,nx:G.a?G.a.k:G.nx}:null}));hot?.ready?hot.ready(boot):boot(hot?.data);
