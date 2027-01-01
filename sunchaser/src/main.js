import {Run,robot,clamp,GATE} from './core.js';
import {Gfx,WORLDS} from './gfx.js';
import {Snd} from './audio.js';
const $=s=>document.querySelector(s),KEY='pedro-sunchaser-1',el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
const toast=(t)=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,4200)};
window.addEventListener('error',()=>toast('Oops, something went wrong. Reload the page if the game stops.'));window.addEventListener('unhandledrejection',()=>toast('Oops, something went wrong. Reload the page if the game stops.'));
const BOARDS=[
 {n:'Dawn',c1:'#ff8a4a',c2:'#ffe08a',cost:0,t:'A good friend for the first ride.'},
 {n:'Lagoon',c1:'#2fc4c8',c2:'#b8fff0',cost:250,t:'Collects orbs from further away.',magnet:1.6},
 {n:'Petal',c1:'#ff6fa3',c2:'#ffd9ea',cost:600,t:'Floats longer in the air.',wing:1.6},
 {n:'Hornet',c1:'#f6c915',c2:'#fff6a8',cost:1200,t:'Dives harder for more speed.',dive:9},
 {n:'Comet',c1:'#5b6cff',c2:'#9ff0ff',cost:2500,t:'Keeps its speed for longer.',speed:.16},
 {n:'Eclipse',c1:'#3b2a5c',c2:'#ff5ad0',cost:5000,t:'The sun sets slower. Fast too.',speed:.14,sun:.16,wing:.8}];
const UPS=[{k:'sun',n:'Sun charm',t:'The sun sets slower'},{k:'wing',n:'Wider wing',t:'Glide for longer'},{k:'dive',n:'Heavy boots',t:'Dive harder, go faster'},{k:'magnet',n:'Orb magnet',t:'Orbs fly to you'}];
const upCost=l=>[60,140,280,500,850,1400][l];
const MS=[['orbs','Collect {n} orbs in one ride',[30,60,100,160,240,340]],['perfects','Make {n} perfect landings in one ride',[3,8,14,22,32,45]],['flips','Do {n} flips in one ride',[2,6,12,20,32,50]],['dist','Ride {n} m in one ride',[800,1800,3400,5200,7200,10000]],['bestCombo','Get a x{n} combo',[2,4,6,9,12,16]],['arches','Pass {n} arches or bone tunnels in one ride',[1,2,4,6,9,12]],['rings','Fly through {n} wind rings in one ride',[1,3,5,8,11,15]],['whales','Ride under {n} sand whales in one ride',[1,2,3,4,5,7]],['maxAir','Stay in the air for {n} seconds',[3,4,5,6,7,8]],['gates','Reach land number {n}',[2,3,4,5,6,7]]];
let S={coins:0,best:0,bestD:0,board:0,own:[0],up:{sun:0,wing:0,dive:0,magnet:0},ms:[0,1,2],ml:Array(10).fill(0),done:0,snd:true,mus:true,q:-1,runs:0,tut:0};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o=='object')S={...S,...o,up:{...S.up,...o.up}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const snd=new Snd();snd.set(S.snd,S.mus);
let G;try{G=new Gfx($('#c'))}catch(e){$('#nogl').hidden=false;throw e}
if(S.q>=0)G.setQ(S.q);
let run,mode='title',hold=false,steer=0,bot={},orbit=.0,res=null,snap=true,overT=0,heat=0,cardT=0,tutT=0;
const newRun=(o={})=>{run=new Run({up:S.up,board:BOARDS[S.board],...o});snap=true;G.skin(BOARDS[S.board]);for(const r of[...G.scarf,...G.tips,G.groove])r.init=0};
const fmt=n=>Math.round(n).toLocaleString('en-US');
// ---------- screens ----------
const show=n=>{for(const s of document.querySelectorAll('.scr'))s.hidden=s.id!=n;$('#hud').hidden=!(mode=='play'||mode=='pause');document.body.dataset.m=mode};
function title(){mode='title';newRun({attract:true,start:300+Math.random()*3000|0});bot={};$('#tbest').textContent=S.best?'Best '+fmt(S.best):'Outrun the sunset';$('#tcoin').textContent=fmt(S.coins);show('title')}
function play(){snd.start();snd.ev('btn');newRun();mode='play';hold=false;steer=0;keys.clear();touch.clear();overT=0;tutT=0;S.runs++;show('');card(WORLDS[0].n,'Stay ahead of the night');hud(true)}
function pause(p){if(p&&mode=='play'){mode='pause';show('pause');snd.pause(true);drawSet()}else if(!p&&mode=='pause'){mode='play';hold=false;touch.clear();keys.clear();show('');snd.pause(false)}}
function card(a,b){$('#card b').textContent=a;$('#card span').textContent=b;const c=$('#card');c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}
function pop(t,cls=''){const e=el(`<div class="pop ${cls}"></div>`);e.textContent=t;$('#pops').append(e);setTimeout(()=>e.remove(),1100);while($('#pops').children.length>3)$('#pops').firstChild.remove()}
const mVal=(k,r)=>k=='gates'?r.gates+1:k=='dist'?r.dist:r[k];
const mText=i=>MS[i][1].replace('{n}',fmt(MS[i][2][S.ml[i]]));
const mPay=i=>40+S.ml[i]*35;
function end(){
 const r=run,sc=Math.round(r.score),nb=sc>S.best;let bonus=0;const rows=[];
 for(let q=0;q<3;q++){const i=S.ms[q];if(i==null)continue;const ok=mVal(MS[i][0],r)>=MS[i][2][S.ml[i]];rows.push({t:mText(i),ok,v:mVal(MS[i][0],r),n:MS[i][2][S.ml[i]],p:mPay(i)});if(ok){bonus+=mPay(i);S.done++;S.ml[i]=Math.min(S.ml[i]+1,5);if(MS[i][2].length<=S.ml[i])S.ml[i]=5;const free=[...MS.keys()].filter(k=>!S.ms.includes(k));S.ms[q]=free[Math.random()*free.length|0]}}
 const earn=r.orbs+bonus;S.coins+=earn;if(nb)S.best=sc;S.bestD=Math.max(S.bestD,r.dist);S.tut=1;save();
 mode='over';$('#card').classList.remove('go');$('#oh').textContent=nb?'New best!':'The sun went down';$('#os').textContent=fmt(sc);$('#ob').textContent=nb?'You beat your record':'Best '+fmt(S.best);
 $('#ost').innerHTML=[['Distance',fmt(r.dist)+' m'],['Best combo','x'+r.bestCombo],['Flips',r.flips],['Orbs',fmt(r.orbs)]].map(a=>`<div><b>${a[1]}</b><span>${a[0]}</span></div>`).join('');
 $('#om').innerHTML=rows.map(m=>mRow(m)).join('');$('#oe').textContent='+'+fmt(earn)+' orbs';$('#ocoin').textContent=fmt(S.coins);
 const can=UPS.some(u=>S.up[u.k]<6&&upCost(S.up[u.k])<=S.coins);$('#oshop').classList.toggle('hot',can);show('over')}
const mRow=m=>`<li class="${m.ok?'ok':''}"><i style="--p:${clamp((m.v||0)/m.n,0,1)*100}%"></i><span>${m.t}</span><em>${m.ok?'Done ':''}+${m.p}</em></li>`;
let back='title';
function shop(){snd.start();snd.ev('btn');back=mode=='over'?'over':'title';mode='shop';if(back=='over')newRun({attract:true,start:300+Math.random()*3000|0});drawShop();show('shop')}
function drawShop(){$('#scoin').textContent=fmt(S.coins);
 $('#boards').innerHTML=BOARDS.map((b,i)=>{const own=S.own.includes(i),on=S.board==i;return`<button class="bd ${on?'on':''}" data-b="${i}" ${!own&&S.coins<b.cost?'data-poor':''}><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M60 30C40 8 18 8 4 22c12-1 14 6 18 12 8-5 12 0 16 7 6-5 14-4 22 3 8-7 16-8 22-3 4-7 8-12 16-7 4-6 6-13 18-12C102 8 80 8 60 30Z" fill="${b.c1}"/><path d="M60 30C40 8 18 8 4 22 22 14 42 20 60 36 78 20 98 14 116 22 102 8 80 8 60 30Z" fill="${b.c2}"/><path d="M28 60q32 9 68-2-32 1-68 2Z" fill="${b.c1}"/><path d="M34 62q26 5 54-2" stroke="${b.c2}" stroke-width="2" fill="none"/></svg><b>${b.n}</b><span>${b.t}</span><em>${on?'Riding':own?'Ride this':fmt(b.cost)+' orbs'}</em></button>`}).join('');
 $('#ups').innerHTML=UPS.map(u=>{const l=S.up[u.k],mx=l>=6;return`<div class="up"><div><b>${u.n}</b><span>${u.t}</span><p>${[0,1,2,3,4,5].map(i=>`<i class="${i<l?'f':''}"></i>`).join('')}</p></div><button data-u="${u.k}" ${mx?'disabled':''} ${!mx&&S.coins<upCost(l)?'data-poor':''}>${mx?'Full':fmt(upCost(l))}</button></div>`}).join('');
 $('#mis').innerHTML=S.ms.map(i=>mRow({t:mText(i),n:1,v:0,p:mPay(i)})).join('')}
$('#shop').addEventListener('click',e=>{const b=e.target.closest('[data-b]'),u=e.target.closest('[data-u]');
 if(b){const i=+b.dataset.b;if(S.own.includes(i)){S.board=i;snd.ev('btn')}else if(S.coins>=BOARDS[i].cost){S.coins-=BOARDS[i].cost;S.own.push(i);S.board=i;snd.ev('buy')}else{toast('You need '+fmt(BOARDS[i].cost-S.coins)+' more orbs');return}G.skin(BOARDS[S.board]);save();drawShop()}
 if(u&&!u.disabled){const k=u.dataset.u,c=upCost(S.up[k]);if(S.coins>=c){S.coins-=c;S.up[k]++;snd.ev('buy');save();drawShop()}else toast('You need '+fmt(c-S.coins)+' more orbs')}});
function drawSet(){for(const q of document.querySelectorAll('[data-set]')){const k=q.dataset.set;q.textContent=k=='snd'?'Sound: '+(S.snd?'on':'off'):k=='mus'?'Music: '+(S.mus?'on':'off'):'Graphics: '+['auto','low','medium','high'][S.q+1]}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b)return;const k=b.dataset.set;if(k=='q'){S.q=S.q>=2?-1:S.q+1;G.setQ(S.q<0?1:S.q)}else S[k]=!S[k];snd.set(S.snd,S.mus);save();drawSet()});
for(const[i,f]of[['#bplay',play],['#again',play],['#bshop',shop],['#oshop',shop],['#sback',()=>{snd.ev('btn');title()}],['#splay',play],['#ohome',()=>title()],['#bpause',()=>pause(true)],['#resume',()=>pause(false)],['#quit',()=>{snd.pause(false);title()}]])$(i).addEventListener('click',f);
// ---------- controls ----------
const keys=new Set(),touch=new Map();
addEventListener('keydown',e=>{const c=e.code;if(e.repeat&&c!='Tab'){if(mode=='play'&&/Arrow|Space/.test(c))e.preventDefault();return}
 if(mode=='play'){if(/Arrow|Space/.test(c))e.preventDefault();keys.add(c);if(c=='ArrowUp'||c=='KeyW')run.flip();if(c=='Escape'||c=='KeyP')pause(true)}
 else if(mode=='pause'&&(c=='Escape'||c=='KeyP'))pause(false);else if((mode=='title'||mode=='over')&&(c=='Space'||c=='Enter')&&!(document.activeElement&&document.activeElement.tagName=='BUTTON')){e.preventDefault();play()}});
addEventListener('keyup',e=>keys.delete(e.code));
const pad=$('#pad');
pad.addEventListener('pointerdown',e=>{if(mode!='play')return;e.preventDefault();snd.start();try{pad.setPointerCapture(e.pointerId)}catch(_){}
 const left=e.pointerType!='mouse'&&e.clientX<innerWidth*.45;touch.set(e.pointerId,{left,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,t:performance.now(),mouse:e.pointerType=='mouse'});
 if(left){const s=$('#stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform=''}});
pad.addEventListener('pointermove',e=>{if(mode=='play'&&e.pointerType=='mouse')mouseX=e.clientX/innerWidth*2-1;const t=touch.get(e.pointerId);if(!t)return;t.x=e.clientX;t.y=e.clientY;if(t.left)$('#stick').firstElementChild.style.transform=`translateX(${clamp(t.x-t.x0,-44,44)}px)`;else if(!t.mouse&&!t.f&&t.y0-t.y>42){t.f=1;run.flip()}});
const up=e=>{const t=touch.get(e.pointerId);if(t&&t.left)$('#stick').hidden=true;touch.delete(e.pointerId)};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);pad.addEventListener('lostpointercapture',up);
let mouseX=null;$('#flip').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode=='play')run.flip()});pad.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(mode=='play')e.preventDefault()},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode=='play')pause(true);else snd.pause(true)}else if(mode!='pause')snd.pause(false)});addEventListener('blur',()=>{keys.clear();touch.clear();$('#stick').hidden=true});
const isT=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',isT);addEventListener('pointerdown',e=>{if(e.pointerType=='touch')document.body.classList.add('touch')},true);
function input(){let h=keys.has('Space')||keys.has('ArrowDown')||keys.has('KeyS'),s=0;if(keys.has('ArrowLeft')||keys.has('KeyA'))s-=1;if(keys.has('ArrowRight')||keys.has('KeyD'))s+=1;if(s)mouseX=null;
 for(const t of touch.values()){if(t.left)s=clamp((t.x-t.x0)/40,-1,1);else h=true}if(!s&&mouseX!=null&&!document.body.classList.contains('touch'))s=Math.abs(mouseX)<.08?0:clamp(mouseX*1.6,-1,1);hold=h;steer=s}
addEventListener('resize',()=>G.size());
// ---------- hud ----------
let hs={};const setT=(k,v)=>{if(hs[k]!==v){hs[k]=v;$('#'+k).textContent=v}};
function hud(){setT('hscore',fmt(run.score));setT('horb',fmt(run.orbs));const L=run.L;const a=Math.PI*(1-.5-.5*(1-L)*.98);const x=50+Math.cos(Math.PI*(.5-.5*(1-L)))*42,y=46-Math.sin(Math.PI*(.5-.5*(1-L)))*38;$('#sunp').setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`);$('#arc').style.strokeDashoffset=(100-L*100).toFixed(1);$('#sunm').classList.toggle('low',L<.25);
 const w=run.v>run.pace;setT('hsp',w?'Sun rising':'Sun sinking');$('#hsp').classList.toggle('ris',w);
 const c=run.combo;$('#combo').hidden=c<2;if(c>1)setT('combo',(c>=4?'Blazing x':'Combo x')+c)}
const TUT=[['Hold to dive when you go DOWN a dune',r=>hold&&r.grounded&&r.vy<-4],['Let go at the bottom to fly off the top',r=>!r.grounded&&r.air>.8],['Land on the far side, on the green ring, for a speed boost',r=>r.perfects>0],['Steer to collect orbs',r=>r.orbs>6],['In the air? Press Flip for bonus points',r=>r.flips>0]];
function tut(dt){if(S.tut||tutT>=TUT.length){$('#tut').hidden=true;return}const k=Math.floor(tutT);$('#tut').hidden=false;setT('tut',TUT[k][0]);if(TUT[k][1](run)){tut.w=(tut.w||0)+dt;if(tut.w>.9){tut.w=0;tutT=k+1}}if(run.t>75)S.tut=1}
// ---------- events to effects ----------
function events(){for(const e of run.ev){if(mode!='title'&&mode!='shop')snd.ev(e.k,e);const r=run;switch(e.k){
 case'orb':G.burst(e.e.x,e.e.y,r.s+1,5,{r:1.4,g:.85,b:.25,v:6,bs:r.v*.8,z:.5,add:1,m:.4});break;
 case'stone':G.burst(r.x,r.y+1,r.s+1,40,{r:1.5,g:1,b:.4,v:16,bs:r.v*.85,z:1.1,add:1,m:.9});G.flash(.5);break;
 case'pop':G.burst(r.x,r.y,r.s-1,12,{...G.sandC(),v:5,bs:r.v*.5,z:.7,gw:3,gr:8,a:.5,m:.8});break;
 case'perfect':G.burst(r.x,r.y+.2,r.s,26,{...G.sandC(1.1),v:11,by:4,bs:r.v*.7,z:.6,gw:3,gr:14,a:.42,m:.7});G.burst(r.x,r.y+.5,r.s,14,{r:.5,g:1.5,b:.8,v:9,bs:r.v*.9,z:.7,add:1,m:.5});G.shake=.18;if(mode=='play')pop(e.n>=4?'Perfect! Blazing x'+e.n:e.n>1?'Perfect x'+e.n:'Perfect!','gd');break;
 case'land':case'thud':G.burst(r.x,r.y+.2,r.s,e.k=='thud'?34:14,{...G.sandC(),v:9,by:3,bs:r.v*.6,z:.6,gw:3,gr:14,a:.4,m:.7});G.shake=e.k=='thud'?.5:.1;break;
 case'lost':if(mode=='play')pop('Combo lost','bad');break;
 case'crash':G.burst(r.x,r.y+1,r.s,50,{...G.sandC(),v:14,by:5,bs:r.v*.4,z:.8,gw:3,gr:16,a:.5,m:.8});G.shake=1.3;if(mode=='play')pop('Crash!','bad');break;
 case'ring':G.burst(r.x,r.y+1,r.s,36,{r:.5,g:1.2,b:1.6,v:14,bs:r.v*.95,z:.8,add:1,m:.7});G.flash(.25);break;
 case'whale':G.shake=.7;if(mode=='play')pop('A sand whale!','gd');break;
 case'gate':G.flash(1.6);if(mode=='play')card(WORLDS[e.w%5].n,'The sun rises again');break;
 case'pts':if(mode=='play')pop(e.label+' +'+e.p);break;
 case'over':$('#tut').hidden=true;card('Night has fallen','');break}}run.ev.length=0}
// ---------- loop ----------
let last=0,acc=0,ft=16,slow=0,good=0;const H=1/120;
function tick(dt){
 if(mode=='pause')return;
 if(mode=='play'){input()}else{const b=robot(run,bot,mode=='title'||mode=='shop'?.9:1);hold=b.hold;steer=b.steer;if(mode=='over')hold=false}
 if(window.SC&&window.SC.auto&&mode=='play'){const b=robot(run,bot,window.SC.auto);hold=b.hold;steer=b.steer}
 acc=Math.min(acc+dt,.1);while(acc>=H){run.step(H,{hold,steer});acc-=H}
 events();if(mode=='play'){hud();tut(dt);if(run.over){overT+=dt;if(overT>2.3)end()}}
 heat+=((mode=='play'&&!run.over?clamp((run.v-20)/32,.15,1):.1)-heat)*Math.min(1,dt*.8);if(snd.c){snd.ride(mode=='play'?run.v:run.v*.35,run.grounded,hold,dt);snd.music(heat,run.world,mode=='play'&&run.L<.25&&!run.over)}
 orbit+=dt*.1;const o={hold,snap,calm:mode!='play'};if(mode=='title'||mode=='shop')o.orbit=Math.sin(orbit*1.3)*.5+.25,o.ly=innerWidth<innerHeight?(mode=='shop'?-3:.4):.6;G.draw(run,dt,o);snap=false}
function frame(t){requestAnimationFrame(frame);const d=Math.min((t-last)/1000,.1);last=t;if(document.hidden||!(d>0))return;tick(d);
 if(S.q<0&&mode!='pause'){ft+=(d*1000-ft)*.04;if(ft>23){slow+=d;if(slow>2.2&&G.q>0){G.setQ(G.q-1);slow=0;ft=16}}else slow=0}}
window.SC={get run(){return run},get mode(){return mode},G,S,tick,title,play,end,auto:0};
if(S.q<0)G.setQ(isT?1:2);
title();drawSet();$('#load').remove();requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame)});
