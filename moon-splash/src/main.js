import * as T from 'three';
import {UPS,cost,PLACES,SKINS,GOALS,G} from './data.js';
import {newRun,step,bot,revive,super_,airLeft,cl,wrap,vmax} from './sim.js';
import {buildWorld,wave} from './world.js';import {makeOrca} from './orca.js';import {makeThings,makeFx,label} from './things.js';import {sfx,wake,sleep,setSound,music} from './audio.js';
const $=i=>document.getElementById(i),KEY='pedro-moon-splash-v1';
const oops=m=>{$('err').hidden=false;$('err').textContent=m};addEventListener('error',()=>oops('Oops, something went wrong. Close the game and open it again.'));
let sv={best:0,stars:0,up:{tail:0,splash:0,kick:0,magnet:0},skin:0,own:[0],goal:0,sound:true,runs:0};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o)sv={...sv,...o,up:{...sv.up,...o.up}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
const STAR='<svg viewBox="0 0 24 24"><use href="#star"/></svg>',m10=h=>(Math.floor(h)*10).toLocaleString('en-US')+' m';
let R3;try{R3=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){oops('This phone or browser cannot show 3D. Try another one.');throw e}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,1,1500),W=buildWorld(scene),orca=makeOrca(),things=makeThings(scene),fx=makeFx(scene);scene.add(orca.root);
const rec=new T.Group(),rl=new T.Mesh(new T.PlaneGeometry(900,.5),new T.MeshBasicMaterial({color:'#ffd21f',transparent:true,opacity:.75,fog:false}));rl.position.z=-3;const rt=label('YOUR BEST','#ffd21f','#231448',320);rt.position.set(0,2.6,0);rec.add(rl,rt);rec.visible=false;scene.add(rec);
document.fonts?.load('44px "Titan One"').then(()=>{const n=label('YOUR BEST','#ffd21f','#231448',320);rt.material.map=n.material.map;rt.material.needsUpdate=true}).catch(()=>{});
let pr=Math.min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;R3.setPixelRatio(pr);R3.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();fx.m.uniforms.px.value=h*pr/(2*Math.tan(cam.fov*Math.PI/360))}addEventListener('resize',size);size();
let st='title',r=newRun({...sv.up,tail:Math.max(3,sv.up.tail)},true),hold=false,time=0,slow=0,shake=0,phase=0,curve=0,grab=0,D=60,cx=0,cy=0,vis=0,hintJumps=0,revived=false,sk=sv.skin,growl=0,starN=0,starT=0,lastA=0,lk=0,done=[],calmN=0;
orca.setSkin(sv.skin,SKINS[sv.skin]);
const pop=(t,s='')=>{const e=document.createElement('span');e.textContent=t;if(s){const q=document.createElement('small');q.textContent=s;e.append(q)}$('pop').replaceChildren(e);clearTimeout(pop.t);pop.t=setTimeout(()=>e.remove(),1200)};
const burst=(x,y,n,v,cs,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,s=v*(.3+Math.random()*.7);fx.add(x,y,Math.cos(a)*s+(o.vx||0),Math.sin(a)*s+(o.vy||0),(o.l||.7)*(.6+Math.random()*.5),(o.s||1.2)*(.5+Math.random()),cs[Math.random()*cs.length|0],o.g??10,1,(Math.random()-.5)*8)}};
const splash=(x,p,vx)=>{const n=Math.min(150,26+p*.7|0);for(let i=0;i<n;i++){const s=(Math.random()-.5)*2,h=(8+p*.24)*(.3+Math.random())*(1.15-Math.abs(s));fx.add(x+s*2.5,.3,s*(9+p*.09)+vx*.12,h,1.7,.8+Math.random()*2.1,['#ffffff','#d8fbff','#8fe9ee'][i%3],38,.95,(Math.random()-.5)*7)}fx.ring(x,10+p*.12)};
const FUN=['Perfect!','Smooth!','Awesome!','Amazing!','Unreal!','LEGEND!'];
function ev(e,d){ const live=st==='play',S=live?sfx:null;
  if(e==='launch'){splash(r.x,d,r.vx);S?.launch(d);if(live)hintJumps++}
  else if(e==='land'){splash(r.x,d.sp*(d.g?1:1.5),r.vx);if(!live)return;shake=Math.min(1,d.sp/190)*(d.g?.5:1.2);
    if(d.g===2){S.perfect(r.combo);if(d.sp>45||d.flips)pop(r.combo>=4?FUN[Math.min(5,r.combo>>1)]:'Perfect!',[d.flips?d.flips+(d.flips>1?' flips':' flip'):'',r.combo>1?r.combo+' in a row':''].filter(Boolean).join(', '));if(r.combo===4)setTimeout(()=>st==='play'&&pop('SUPER SPLASH','Smash the jellyfish!'),600);burst(r.x,2,22,26,['#ffd21f','#fff','#ff4d6d'],{vy:22,g:30,s:1.3})}
    else if(d.g===1){S.clean()}else{S.flop();pop('Belly flop!','Land nose first')}}
  else if(e==='flip')S?.flip(d);
  else if(e==='star'){burst(d.x,d.y,4,10,['#ffd21f','#fff'],{l:.4,s:1});if(live){starN=time-starT<.7?starN+1:0;starT=time;S.star(starN)}}
  else if(e==='bounce'){burst(d.x,d.y,30,36,['#ff4d6d','#ffd21f','#4c8dff','#2fc6a0'],{s:1.5});if(live){S.bounce();shake=.35;slow=.07;pop('BOING!')}}
  else if(e==='pop'){burst(d.x,d.y,14,20,['#fff','#ff9aa8']);if(live){S.pop();pop('Hold to bounce!')}}
  else if(e==='zap'){burst(d.x,d.y,30,34,['#ffe44d','#fff','#8a5cff'],{l:.5});if(live){S.zap();shake=.9;slow=.1;pop('ZAP!','Let go near storm clouds')}}
  else if(e==='calm'){burst(d.x,d.y,12,16,['#c9b6ff','#fff']);if(live){S.calm();pop('Sneaky!','+4 stars')}}
  else if(e==='ring'){burst(d.x,d.y,20,26,['#19e0c8','#fff'],{l:.5});S?.ring()}
  else if(e==='hit'){burst(d.x,d.y,22,24,['#ff3f8e','#fff']);if(live){S.hit();shake=1;slow=.08;pop('Ouch!')}}
  else if(e==='smash'){burst(d.x,d.y,30,34,['#ff3f8e','#ffd21f','#fff']);if(live){S.smash();shake=.4;pop('Smash!','+3 stars')}}
  else if(e==='place'&&live){if(d.body){S.moon();slow=.9;shake=.8;pop(d.body==='moon'?'YOU TOUCHED THE MOON!':d.body==='saturn'?'YOU TOUCHED SATURN!':'YOU TOUCHED THE SUN!','+'+(d.h/6|0)+' stars');for(let k=0;k<4;k++)burst(r.x,r.y+4,45,60,['#ffd21f','#ff4d6d','#19e0c8','#fff','#8a5cff'],{l:1.8,s:2,g:14})}else{S.place();pop(d.n+'!',m10(d.h))}}
  else if(e==='caught'){sfx.caught();shake=1.4;st='caught';grab=0;$('hint').hidden=true;setTimeout(()=>$('ink').classList.add('on'),650);setTimeout(over,1250)}
}
const show=(...a)=>{for(const i of['title','hud','skin','shade'])$(i).hidden=!a.includes(i)};
function start(){wake();st='play';sv.runs++;r=newRun({...sv.up});r.safe=sv.runs<2?16:5;hold=false;revived=false;hintJumps=sv.runs<=2?0:99;done=[];cx=r.x;cy=r.y;D=70;fx.clear();rec.visible=sv.best>30;rec.position.y=sv.best;show('hud');$('ink').classList.remove('on');$('pop').replaceChildren();$('hint').hidden=true;save()}
function goals(){const v={height:r.peak,flips:r.maxFlips,perfect:r.bestCombo,stars:r.stars,bounce:r.bounces,dist:r.x};let out=[],n=0;while(sv.goal+n<GOALS.length&&n<3&&v[GOALS[sv.goal+n][0]]>=GOALS[sv.goal+n][1])n++;
  for(let i=0;i<Math.max(n,1);i++){const g=GOALS[sv.goal+i];if(g)out.push({t:g[2],ok:i<n,w:40+(sv.goal+i)*15})}return{out,n}}
function over(){st='over';const nb=r.peak>sv.best+.5,g=goals();let win=0;g.out.forEach(o=>o.ok&&(win+=o.w));r.g=g;r.paid=true;
  sv.stars+=r.stars+win;sv.goal+=g.n;const old=sv.best;sv.best=Math.max(sv.best,r.peak);save();r.nb=nb&&old>0;overPanel()}
const barHTML=()=>{const mx=PLACES.find(p=>p.body&&p.h>sv.best)||PLACES.at(-1);return `<div class="bar"><i style="width:${Math.min(100,r.peak/mx.h*92)}%"></i><span style="left:92%">${mx.body==='moon'?'Moon':mx.body==='saturn'?'Saturn':'Sun'} ${m10(mx.h)}</span></div>`};
const upsHTML=()=>'<div class="ups">'+UPS.map((u,i)=>{const l=sv.up[u.id],c=cost(u,l),f=l>=u.max;return `<div class="up"><div><b>${u.name}</b><small>${u.txt}</small><div class="pips">${Array.from({length:u.max},(_,k)=>`<i class="${k<l?'on':''}"></i>`).join('')}</div></div><button class="buy ${f||c>sv.stars?'no':''}" data-u="${i}" ${f?'disabled':''} aria-label="Buy ${u.name}">${f?'Max':STAR+c}</button></div>`}).join('')+'</div>';
const wal=()=>`<div class="wal">${STAR}${sv.stars.toLocaleString('en-US')}</div>`;
function overPanel(){show('shade');const rc=60;$('panel').innerHTML=`<div class="two"><div><h2>${r.nb?'New best jump!':r.over?'The kraken got you!':'Nice swim!'}</h2><div class="num">${m10(r.peak)}</div>${barHTML()}${r.g.out.map(o=>`<div class="goal ${o.ok?'ok':''}"><span>${o.ok?'Done: ':'Goal: '}${o.t}</span><span>+${o.w}</span></div>`).join('')}<div style="display:flex;justify-content:space-between;align-items:center;margin:12px 6px 0"><span>+${r.stars} stars</span>${wal()}</div></div><div>${upsHTML()}<div class="row">${!revived&&sv.stars>=rc?`<button class="sec" id="bKeep">Keep going ${rc}</button>`:''}<button class="buy" id="bAgain" style="flex:1;font-size:23px;min-height:58px">Play again</button><button class="sec" id="bHome">Home</button></div></div></div>`;
  $('bAgain').onclick=()=>{sfx.ui();start()};$('bHome').onclick=home;const k=$('bKeep');if(k)k.onclick=()=>{sv.stars-=rc;revived=true;save();const s=r.stars;revive(r);r.keep=(r.keep||0)+s;r.stars=0;st='play';show('hud');$('ink').classList.remove('on');sfx.ring()};bindUps(overPanel)}
function bindUps(re){$('panel').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const u=UPS[b.dataset.u],c=cost(u,sv.up[u.id]);if(c>sv.stars){sfx.no();return}sv.stars-=c;sv.up[u.id]++;save();sfx.buy();const y=$('panel').scrollTop;re();$('panel').scrollTop=y})}
function upsPanel(){st='ups';show('shade');$('panel').innerHTML=`<h2>Upgrades</h2>${wal()}${upsHTML()}<button class="sec" id="bBack" style="width:100%">Back</button>`;$('bBack').onclick=home;bindUps(upsPanel)}
function pause(){if(st!=='play')return;st='pause';hold=false;show('hud','shade');sleep();const g=GOALS[sv.goal];$('panel').innerHTML=`<h2>Paused</h2>${g?`<div class="goal" style="margin:14px 0"><span>Goal: ${g[2]}</span></div>`:''}<div style="display:grid;gap:10px;margin-top:12px"><button class="buy" id="bGo" style="font-size:22px;min-height:58px">Keep playing</button><button class="sec" id="bSnd">Sound ${sv.sound?'on':'off'}</button><button class="sec" id="bEnd">End run</button></div>`;
  $('bGo').onclick=()=>{wake();show('hud');st='play'};$('bSnd').onclick=e=>{snd();e.target.textContent='Sound '+(sv.sound?'on':'off')};$('bEnd').onclick=()=>{wake();over()}}
function home(){sfx.ui();st='title';r=newRun({tail:4,splash:2,kick:2,magnet:2},true);hold=false;cx=r.x;cy=r.y;fx.clear();rec.visible=false;$('ink').classList.remove('on');orca.setSkin(sv.skin,SKINS[sv.skin]);show('title');ttl()}
const snd=()=>{sv.sound=!sv.sound;setSound(sv.sound);save();$('bSound').textContent='Sound '+(sv.sound?'on':'off')};
const ttl=()=>{$('bSound').textContent='Sound '+(sv.sound?'on':'off');$('tb').textContent=sv.best>1?'Best jump '+m10(sv.best):'Hold to dive. Let go to fly.'};setSound(sv.sound);ttl();
$('bPlay').onclick=start;$('bUps').onclick=()=>{wake();sfx.ui();upsPanel()};$('bSound').onclick=()=>{wake();snd()};$('bPause').onclick=pause;
const shop=()=>{const s=SKINS[sk],o=sv.own.includes(sk);$('sn').textContent=s.n;$('sw').textContent=sv.stars.toLocaleString('en-US');$('sB').innerHTML=o?(sv.skin===sk?'Playing':'Choose'):STAR+s.c;$('sB').className='buy'+(!o&&s.c>sv.stars?' no':'');orca.setSkin(sk,s)};
$('bSkin').onclick=()=>{wake();sfx.ui();st='skin';sk=sv.skin;show('skin');shop()};
const turn=d=>()=>{sk=(sk+d+SKINS.length)%SKINS.length;sfx.ui();shop();spinShow=.0};let spinShow=0;$('sL').onclick=turn(-1);$('sR').onclick=turn(1);$('sX').onclick=home;
$('sB').onclick=()=>{const s=SKINS[sk];if(sv.own.includes(sk)){sv.skin=sk;sfx.ui()}else if(s.c<=sv.stars){sv.stars-=s.c;sv.own.push(sk);sv.skin=sk;sfx.buy()}else sfx.no();save();shop()};
const cv=$('c');cv.addEventListener('pointerdown',e=>{e.preventDefault();wake();if(st==='play')hold=true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>hold=false);addEventListener('blur',()=>hold=false);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Space'||e.code==='ArrowDown'){if(st==='play'){e.preventDefault();hold=true}else if(st==='title'&&e.target===document.body)start()}if(e.code==='Escape'||e.code==='KeyP')st==='pause'?$('bGo').click():pause()});addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowDown')hold=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sleep()}else if(st!=='pause')wake()});
let hudS='';
function tick(dt){
  time+=dt; let gd=dt; if(slow>0){slow-=dt;gd*=slow>.3?.22:slow>.0?.35:1}
  const run=st==='play'||st==='title'||st==='ups';
  if(run){const h=st==='play'?(window.__bot?bot(r):hold):bot(r);if(st!=='play'&&r.x>9000)r=newRun({tail:4,splash:2,kick:2,magnet:2},true);const n=Math.max(1,Math.ceil(gd*120));for(let i=0;i<n&&!r.over;i++)step(r,h,gd/n,ev)}
  const air=r.air,sp=Math.hypot(r.vx,r.vy),sup=super_(r);
  // orca
  const da=wrap(r.a-lastA)/Math.max(dt,.001);lastA=r.a;curve+=((air?(r.spin>2?.24:0):cl(da*.045,-.16,.16))-curve)*Math.min(1,dt*9);
  phase+=dt*(air?(r.spin>2?5:8):8+Math.min(r.s,110)*.11);const P=orca.root;
  if(st==='skin'){P.position.set(0,-24,0);P.rotation.set(-.1,-.45+Math.sin(time*.7)*.75,.12);P.scale.setScalar(1);orca.update(time,{swim:.55,curve:0,phase:time*5,blink:time%3<.12})}
  else{const zs=1.75*(1+Math.max(0,D-60)/100*.75);let ox=r.x,oy=r.y;if(st==='caught'){grab=Math.min(1,grab+dt*2.2);ox-=grab*7;P.rotation.set(-.3,-.12,r.a+Math.sin(time*30)*.25)}else P.rotation.set(-.30+(r.stun>0?Math.sin(time*26)*.5:0),-.16,r.a);P.position.set(ox,oy,0);P.scale.setScalar(zs);P.rotation.order='ZYX';orca.update(time,{swim:air?.35:.6+Math.min(.3,r.s*.003),curve,phase,flap:air?.35:0,blink:time%3.7<.11||r.stun>0})}
  // trail and bubbles
  const tc=sup?['#ffd21f','#ff4d6d','#19e0c8','#8a5cff'][Math.floor(time*9)%4]:air?'#ffffff':'#bdfcff';
  fx.update(gd,r.x-Math.cos(r.a)*2,r.y-Math.sin(r.a)*2,Math.atan2(r.vy,r.vx),st==='skin'?0:(sup?1.7:1.05)*(D/75),tc,st==='skin'?0:air?.75:.32);
  if(st!=='skin'&&run){if(!air&&Math.random()<dt*(16+sp*.25))fx.add(r.x-Math.cos(r.a)*4,r.y-Math.sin(r.a)*4,(Math.random()-.5)*6,(Math.random()-.5)*4,1,.4+Math.random()*1.1,'#e6ffff',-12,.7,(Math.random()-.5)*4);
    if(air&&r.airT<.6&&Math.random()<dt*70)fx.add(r.x-Math.cos(r.a)*3,r.y-Math.sin(r.a)*3,r.vx*.3+(Math.random()-.5)*9,r.vy*.3,.8,.5+Math.random()*1.1,'#eaffff',38,.9);
    if(sup&&Math.random()<dt*40)fx.add(r.x+(Math.random()-.5)*4,r.y+(Math.random()-.5)*4,r.vx*.4,r.vy*.4,.6,1.1,['#ffd21f','#fff','#ff8ad0'][Math.random()*3|0],0,1)}
  // camera
  const por=cam.aspect<1;
  if(st==='skin'){cam.position.set(0,-23.6,por?19:12);cam.lookAt(0,por?-24:-24.6,0);cam.updateMatrixWorld();}
  else{const wd=cl((por?66:58)+sp*.24+Math.max(0,r.y)*.045,50,por?128:120);D+=(wd-D)*Math.min(1,dt*1.7);
    const k=9,lead=.10,tx=r.x+r.vx*(lead+1/k)+(por?D*.05:D*.17),ty=r.y+(air?r.vy:r.vy*.6)*(lead*(air?1:.6)+1/k)+(r.y<0?D*.10:0)+(por?-D*.02:0)+Math.max(0,...[600,1000,1350].map(h=>1-Math.abs(r.y-h-12)/75))*26;
    if(st!=='caught'){cx+=(tx-cx)*(1-Math.exp(-k*gd));cy+=(ty-cy)*(1-Math.exp(-k*gd))}else{cx+=(r.x-6-cx)*Math.min(1,dt*4);D+=(48-D)*Math.min(1,dt*4)}
    shake=Math.max(0,shake-dt*2.6);const q=shake*shake*2.4;cam.position.set(cx-D*.06+Math.sin(time*71)*q,Math.max(-66,cy+D*.07)+Math.cos(time*83)*q,D);cam.rotation.set(-.07,-.06,Math.sin(time*63)*q*.004);cam.updateMatrixWorld()}
  W.update(time,cam,st==='skin'?-300:r.x,st==='skin'?-24:r.y,r.touched);
  const gap=r.x-r.kx,near=r.demo||st==='skin'?0:cl(1-(gap-10)/85,0,1);things.sync(st==='skin'?[]:r.items,time);
  const ky=cl(r.y,-52,-14);things.kraken(time,r.x-(por?1:1.5)*(9+(1-near)*46)+grab*4,ky,near,grab*(st==='caught'?1:0));
  if(rec.visible)rec.position.x=cam.position.x;
  if(st==='play'){grab=0;$('edge').style.opacity=air?0:cl((near-.35)*1.3,0,.85);if(near>.55&&!air&&time-growl>2.6){growl=time;sfx.growl()}
    const h=Math.max(0,r.y),pk=m10(air?h:0),s=pk+r.stars;if(s!==hudS){hudS=s;$('ha').textContent=pk;$('hs').textContent=r.stars;const n=PLACES[r.place];$('hn').textContent=n?''+n.n+' '+m10(n.h):'You did it all!'}
    $('kr').firstElementChild.style.width=(100-near*96)+'%';$('kr').className=near>.55?'bad':'';
    let t='';if(hintJumps<3){const tl=air?airLeft(r):0;if(!air)t=r.y>-34&&(r.vy<=0||hold&&r.y>-30)?'Hold to dive':'Let go to fly up';else t=tl<.75?'Let go to land!':r.vy>0||tl>.9?'Hold to spin':''}else if(hintJumps<5&&near>.5&&!air)t='Jump! He is slow when you fly';if(sv.runs>3&&near<=.5||r.items.some(i=>i.k==='storm'))t='';if($('hint').textContent!==t){$('hint').textContent=t;$('hint').hidden=!t}}
  else $('edge').style.opacity=0;
  music.zone=PLACES.filter(p=>p.h<=r.y).length;music.heat=st==='play'?cl(sp/150+r.combo*.08,0,1):.15;
  R3.render(scene,cam);
}
let last=0,slowF=0,fr=0;
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(document.hidden)return;const dt=Math.min(.05,Math.max(.001,raw));if(st!=='pause'){tick(dt);if(st==='play'&&raw<.3){fr++;if(raw>.0235)slowF++;if(fr>=90){if(slowF>45&&pr>1){pr=Math.max(1,pr-.35);size()}fr=slowF=0}}}}
window.__ms={tick,get st(){return st},get r(){return r},sv,start,over,ev,cam,R3};
requestAnimationFrame(loop);
