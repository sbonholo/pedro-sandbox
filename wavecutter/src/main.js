import {Ocean} from './ocean.js';
import {Game,ZONES,ZL} from './game.js';
import {View} from './render.js';
import {SKINS} from './world.js';
import {Sound} from './audio.js';
const $=i=>document.getElementById(i),KEY='pedro-wavecutter-v1';
let sv={best:{chill:0,normal:0,wild:0},coins:0,own:[0],skin:0,diff:'normal',q:'auto',auto:'',sound:true,fps:false,runs:0};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');sv={...sv,...s,best:{...sv.best,...s.best}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
const toast=(m,ms=3200)=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms)};
let errs=0;const fail=e=>{console.error(e);if(errs++<3)toast('Something went wrong. Reload the page if the game looks stuck.',5000)};
addEventListener('error',e=>fail(e.error||e.message));addEventListener('unhandledrejection',e=>fail(e.reason));
const params=new URLSearchParams(location.search),lock=window.__wcLevel||params.get('q');
function guess(){ // first guess from the device; real speed is measured after that
  const ph=/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900),c=navigator.hardwareConcurrency||4,m=navigator.deviceMemory||4;let g='';
  try{const gl=document.createElement('canvas').getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');g=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'';gl.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}
  if(/SwiftShader|llvmpipe|Software/i.test(g))return'low';if(ph)return c<=4||m<=3?'low':'med';if(/Intel|UHD|Iris/i.test(g))return'med';return'high'}
let ocean,G,V,snd=new Sound(),mode='load',t=0,last=0,scale=1,shown={},banner=0,fpsA=[],good=0,bad=0,warm=0,paused=false,overT=0,startCoins=0,pend=0;
const lv=()=>lock||(sv.q==='auto'?(sv.auto||(sv.auto=guess())):sv.q);
const set=(id,v)=>{if(shown[id]!==v){shown[id]=v;$(id).textContent=v}};
function applyQ(){scale=1;V.setQuality(lv(),scale);V.world.reset();V.world.stream(G.d,true);warm=0;fpsA.length=0;good=bad=0;V.skin(sv.skin)}
function pop(txt,cls=''){const e=document.createElement('div');e.className='pop '+cls;e.textContent=txt;$('pops').append(e);setTimeout(()=>e.remove(),900);while($('pops').children.length>3)$('pops').firstChild.remove()}
function onGame(k,a,b){
  if(!V)return;const z=-G.d;
  if(k==='spark'){snd.play(k);V.burst(1,a.x,a.y,-a.d,5,7,.5,.34,-G.speed*.75)}
  else if(k==='zone'){$('zname').textContent=ZONES[a];$('znum').textContent='Zone '+(b+1);banner=2.6;snd.play('zone')}
  else if(k==='hit'){V.shake=1;snd.play(k);V.burst(3,G.x,G.y,z-2,26,14,1,.6,-G.speed*.5);V.burst(1,G.x,G.y,z-2,24,17,.8,.4,-G.speed*.6);navigator.vibrate?.(60);pop('The wave gains','bad')}
  else if(k==='smash'){V.shake=.7;snd.play(k);const y=Math.min(a.y1,G.y);for(const h of[0,5,10])V.burst(3,G.x,y+h*.6,-a.d,18,18,1.5,1.5,-G.speed*.9);V.burst(0,G.x,2,-a.d,20,20,1.2,1.6,-G.speed*.8);pop('Smashed!')}
  else if(k==='near'){snd.play(k);pop('Close call')}
  else if(k==='boost'){snd.play(k);V.burst(1,G.x,G.y,z+3,30,9,.8,.5,10);navigator.vibrate?.(25)}
  else if(k==='vent'){snd.play(k);pop('Steam lift')}
  else if(k==='over'){snd.play(k);V.shake=1.2;overT=0;mode='over';finish()}
}
function finish(){const s=Math.floor(G.score),nb=s>sv.best[G.diff];if(nb)sv.best[G.diff]=s;sv.coins+=G.coins;sv.runs++;save();$('oS').textContent=s.toLocaleString();$('oD').textContent=Math.floor(G.d/10).toLocaleString()+' m';$('oC').textContent='+'+G.coins;$('oN').textContent=G.near;$('oB').textContent=nb?'New best!':'Best '+sv.best[G.diff].toLocaleString();$('oB').classList.toggle('nb',nb)}
function show(id){for(const s of['menu','over','pause','settings','hangar'])$(s).hidden=s!==id;$('hud').hidden=mode!=='play'}
function menu(){mode='menu';G.reset(sv.diff);G.d=700;G.y=3.2;G.ty=2.4;G.zone=0;V.world.stream(G.d,true);V.camP.set(6,4,13);refresh();show('menu')}
function refresh(){for(const b of document.querySelectorAll('[data-d]'))b.setAttribute('aria-pressed',b.dataset.d===sv.diff);$('mBest').textContent='Best '+(sv.best[sv.diff]||0).toLocaleString();$('mCoins').textContent=sv.coins.toLocaleString()+' sparks';
  for(const b of document.querySelectorAll('[data-q]'))b.setAttribute('aria-pressed',b.dataset.q===sv.q);$('qNow').textContent='Running now: '+({low:'Low',med:'Medium',high:'High',plain:'Basic',first3:'Test'}[lv()]);$('sndB').setAttribute('aria-pressed',sv.sound);$('sndB').textContent=sv.sound?'Sound on':'Sound off';$('fpsB').setAttribute('aria-pressed',sv.fps);$('fpsB').textContent=sv.fps?'Frame rate shown':'Show frame rate';$('fps').hidden=!sv.fps}
function play(){snd.start();G.reset(sv.diff);mode='play';paused=false;banner=0;V.camP.set(0,9,18);V.world.stream(0,true);show('');$('hint').hidden=sv.runs>=2;$('hint').style.opacity=1}
function pause(p){if(mode!=='play'||p===paused)return;paused=p;show(p?'pause':'');if(p)$('hud').hidden=true;snd.sleep(p);last=0}
function hangar(){const h=$('ships');h.innerHTML='';SKINS.forEach((s,i)=>{const b=document.createElement('button'),own=sv.own.includes(i);b.className='ship';b.setAttribute('aria-pressed',sv.skin===i);b.innerHTML=`<i style="background:linear-gradient(100deg,#${s.c.toString(16).padStart(6,'0')} 62%,#${s.a.toString(16).padStart(6,'0')} 62%)"></i><b>${s.n}</b><span>${sv.skin===i?'Flying':own?'Use':s.p.toLocaleString()+' sparks'}</span>`;b.onclick=()=>{if(!own){if(sv.coins<s.p){toast(`You need ${(s.p-sv.coins).toLocaleString()} more sparks`);return}sv.coins-=s.p;sv.own.push(i)}sv.skin=i;save();V.skin(i);snd.play('ui');hangar();refresh()};h.append(b)});$('hC').textContent=sv.coins.toLocaleString()+' sparks'}
const bind=(id,f)=>$(id).addEventListener('click',()=>{snd.play('ui');f()});
// input: slide anywhere to steer, tap to boost
let ptr=null;const keys={};
function input(){
  const c=$('c');
  c.addEventListener('pointerdown',e=>{if(mode!=='play'||paused||ptr)return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),m:0};try{c.setPointerCapture(e.pointerId)}catch(_){}});
  c.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;ptr.x=e.clientX;ptr.y=e.clientY;ptr.m+=Math.abs(dx)+Math.abs(dy);const k=78/Math.min(innerWidth,560);G.tx+=dx*k;G.ty-=dy*k*.62;G.tx=Math.max(-33,Math.min(33,G.tx));G.ty=Math.max(1,Math.min(40,G.ty))});
  const up=e=>{if(!ptr||e.pointerId!==ptr.id)return;if(ptr.m<12&&performance.now()-ptr.t<260)boost();ptr=null};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',()=>ptr=null);
  $('boost').addEventListener('pointerdown',e=>{e.preventDefault();boost()});
  addEventListener('keydown',e=>{keys[e.code]=1;if(/Arrow|Space/.test(e.code)&&mode==='play')e.preventDefault();if(e.code==='Space'&&mode==='play'&&!e.repeat)boost();if((e.code==='Escape'||e.code==='KeyP')&&mode==='play')pause(!paused);if(e.code==='Enter'&&!e.repeat&&!$('menu').hidden&&e.target===document.body)play()});
  addEventListener('keyup',e=>{keys[e.code]=0});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)pause(true);snd.sleep(true)}else{last=0;if(!paused)snd.sleep(false)}});
}
function boost(){if(paused||mode!=='play')return;if(!G.tryBoost()&&G.boost<=0)$('boost').animate?.([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],140)}
function hud(){
  set('score',Math.floor(G.score).toLocaleString());set('mult','x'+(Math.round(G.mult*10)/10).toFixed(1));$('mult').classList.toggle('hot',G.mult>=3);
  const g=Math.round(G.gap);if(shown.g!==g){shown.g=g;$('gap').style.transform=`translateX(${g}%)`;$('gapT').textContent=g<28?'Wave right behind you!':'Wave '+g+' m';$('gapW').classList.toggle('dng',g<28)}
  const m=G.boost>0?G.boost/3.2:G.meter,r=Math.round(m*100);if(shown.r!==r){shown.r=r;$('ring').style.strokeDashoffset=251-251*m}$('boost').classList.toggle('rdy',G.meter>=.999&&G.boost<=0);$('boost').classList.toggle('go',G.boost>0);$('skim').classList.toggle('on',!!G.skim);
}
function spray(dt){const z=-G.d,al=G.y-G.wh;if(al<4.6){const n=(1-al/4.6)*(V.pn/5)*dt*2.4+pend;pend=n%1;for(let i=0;i<Math.floor(n);i++){const s=Math.random()<.5?-1:1;V.emit(0,G.x+s*(1.2+Math.random()*2),G.wh+.2,z+1+Math.random()*2,s*(4+Math.random()*9),3+Math.random()*8,-G.speed*.84,.45+Math.random()*.4,.10+Math.random()*Math.random()*.6)}}
  if(Math.random()<dt*V.pn/22)V.emit(1,G.x+(Math.random()<.5?-.85:.85),G.y+.32,z+2.4,Math.random()-.5,Math.random()-.5,-G.speed*(G.boost>0?.45:.8),.28,G.boost>0?.7:.3);
  for(const o of G.obs)if(o.k==='vent'&&o.d>G.d&&o.d<G.d+260&&Math.random()<dt*V.pn/45)V.emit(2,o.x+(Math.random()-.5)*4,2,-o.d+(Math.random()-.5)*4,(Math.random()-.5)*3,16+Math.random()*10,0,2.4,7);
  if(G.gap<45&&Math.random()<dt*V.pn/10*(1-G.gap/45)){const s=Math.random()<.5?-1:1;V.emit(0,G.x+s*(8+Math.random()*12),4+Math.random()*12,z+10,-s*2,2,-G.speed*1.25,.9,1.4)}}
function measure(ms){ // keep it smooth: drop picture size first, then the level
  if(ms>250)return;fpsA.push(ms);if(fpsA.length<50)return;const s=[...fpsA].sort((a,b)=>a-b),md=s[25],p=s[42];fpsA.length=0;if(sv.fps)set('fps',Math.round(1000/md)+' fps  '+({low:'Low',med:'Medium',high:'High',plain:'Basic',first3:'Test'}[V.name])+(scale<1?' '+Math.round(scale*100)+'%':''));
  if(lock||++warm<2)return;
  if(md>21){bad++;good=0;if(bad>=1){bad=0;if(scale>.72){scale=Math.max(.7,scale-.15);V.scale=scale;V.resize(innerWidth,innerHeight)}else if(sv.q==='auto'&&V.name!=='low'){sv.auto=V.name==='high'?'med':'low';sv.cap=sv.auto;save();applyQ()}}}
  else if(p<17.6){bad=0;if(++good>=4){good=0;if(scale<1){scale=Math.min(1,scale+.1);V.scale=scale;V.resize(innerWidth,innerHeight)}else if(sv.q==='auto'&&!sv.cap&&V.name!=='high'&&mode==='menu'){sv.auto=V.name==='low'?'med':'high';save();applyQ()}}}}
function tick(now){
  requestAnimationFrame(tick);if(!last){last=now;return}const ms=now-last;last=now;if(document.hidden)return;let dt=Math.min(.05,ms/1000);
  if(V.w!==innerWidth||V.h!==innerHeight)V.resize(innerWidth,innerHeight);if(paused)return;measure(ms);advance(dt);
}
function advance(dt){
  t+=dt;const o={menu:mode==='menu'};
  if(mode==='play'){const k=dt*46;if(keys.ArrowLeft||keys.KeyA)G.tx-=k;if(keys.ArrowRight||keys.KeyD)G.tx+=k;if(keys.ArrowUp||keys.KeyW)G.ty+=k*.7;if(keys.ArrowDown||keys.KeyS)G.ty-=k*.7;
    const n=Math.ceil(dt/.0168);for(let i=0;i<n;i++)G.step(dt/n);if(mode==='play'){hud();spray(dt)}banner-=dt;$('zone').classList.toggle('on',banner>0);if(!$('hint').hidden&&G.t>7)$('hint').hidden=true}
  if(mode==='menu'){G.d+=dt*9;G.wh=ocean.height(G.x,-G.d);G.y+=(G.wh+2+Math.sin(t)*.3-G.y)*dt*2;if(G.d>1250)G.d=700}
  if(mode==='over'){overT+=dt;G.d+=dt*30*Math.max(0,1-overT*.6);o.waveZ=40-Math.min(105,overT*85);o.rise=overT*3+.3;if(overT>.35)G.y+=dt*9;o.hide=overT>.9;if(overT>1.7&&$('over').hidden)show('over')}
  V.world.stream(G.d);V.frame(G,dt,t,ZL,o);snd.run(G,mode==='play');
}
async function boot(){
  try{ocean=new Ocean();G=new Game(ocean,onGame);await new Promise(r=>setTimeout(r,30));V=new View($('c'),ocean);snd.on=sv.sound;applyQ();input()}catch(e){console.error(e);$('load').innerHTML='<p>This device could not start the 3D picture. Try another browser or update this one.</p>';return}
  bind('playB',play);bind('againB',play);bind('homeB',menu);bind('pauseB',()=>pause(true));bind('resB',()=>pause(false));bind('quitB',()=>{paused=false;snd.sleep(false);menu()});
  let from='menu';const openS=f=>{from=f;refresh();show('settings');$('hud').hidden=true};bind('setB',()=>openS('menu'));bind('setB2',()=>openS('pause'));bind('setX',()=>{save();show(from);$('hud').hidden=true});bind('hanB',()=>{hangar();show('hangar')});bind('hanX',()=>{refresh();show('menu')});
  for(const b of document.querySelectorAll('[data-d]'))b.onclick=()=>{sv.diff=b.dataset.d;save();snd.play('ui');refresh()};
  for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>{sv.q=b.dataset.q;if(sv.q==='auto'){sv.auto=guess();delete sv.cap}save();applyQ();refresh()};
  bind('sndB',()=>{sv.sound=!sv.sound;snd.start();snd.set(sv.sound);save();refresh()});bind('fpsB',()=>{sv.fps=!sv.fps;save();refresh()});
  menu();advance(.016);$('load').classList.add('off');setTimeout(()=>$('load').remove(),500);
  if(window.__wcTest)window.__wc={get G(){return G},get V(){return V},get mode(){return mode},play,advance,applyQ,setLast:()=>{last=0},sv,ocean};
  if(!window.__wcTest)requestAnimationFrame(tick);
}
boot();
