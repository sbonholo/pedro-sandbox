// Shared mini engine for Pedro's five games. Three.js 0.170, bundled locally (no CDN at runtime).
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
export {THREE};
export const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,
  rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],
  damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const TONE='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const NOISE='float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}';
export const mat=(color,o)=>new THREE.MeshStandardMaterial({color,roughness:.8,flatShading:true,...o});
export const hdr=(r,g,b,o)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b),...o});
export function roughen(g,amt,seed=1){
  const p=g.attributes.position,q=v=>Math.round(v*1e3)/1e3;
  for(let i=0;i<p.count;i++){const x=q(p.getX(i)),y=q(p.getY(i)),z=q(p.getZ(i));
    const h=n=>{const s=Math.sin(x*127.1*n+y*311.7+z*74.7*n+seed*13.1)*43758.5453;return s-Math.floor(s)-.5};
    p.setXYZ(i,x+h(1)*amt,y+h(2)*amt*.6,z+h(3)*amt)}
  g.computeVertexNormals();return g}
export function shadows(o,cast=true,recv=true){o.traverse(m=>{if(m.isMesh){m.castShadow=cast;m.receiveShadow=recv}});return o}

const el=(tag,cls,html,par)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;par&&par.appendChild(e);return e};
const IC={
  pause:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"/></svg>',
  snd:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mute:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  heart:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z" fill="currentColor"/></svg>'};
function toast(msg,btn,fn){
  let t=document.getElementById('toast');if(!t)t=el('div','',null,document.getElementById('app')||document.body),t.id='toast';
  t.textContent=msg;if(btn){const b=el('button','',null,t);b.textContent=btn;b.id='btn-toast';b.onclick=fn}
  t.hidden=false;if(!btn)setTimeout(()=>{t.hidden=true},4000)}
const reload=()=>{try{location.reload()}catch(e){}};

export function createGame(cfg){
  const go=hot=>{try{run(cfg,hot||{})}catch(e){console.error(e);toast('Oops, the game could not start.','Try again',reload)}};
  window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data??{});
}

function run(cfg,hot){
  const $=id=>document.getElementById(id),app=$('app'),canvas=$('c'),ui=$('ui');
  $('boot')?.remove();
  // ---------- save ----------
  const KEY='pedro-'+cfg.id+'-v1',sv={best:0,coins:0,up:{},diff:'normal',skill:.3,runs:0,mute:false};
  try{Object.assign(sv,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  if(hot.sv)Object.assign(sv,hot.sv);
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
  try{window.claude?.hot?.snapshot?.(()=>({sv}))}catch(e){}
  // ---------- renderer ----------
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
  catch(e){toast('This device cannot show 3D graphics here. Try another browser.');return}
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=cfg.exposure||1.05;
  if(cfg.shadows){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap}
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(cfg.fov||60,1,cfg.near||.3,cfg.far||1200);
  let pr=Math.min(window.devicePixelRatio||1,2),W=1,H=1,composer=null,useBloom=true;
  const B=cfg.bloom||[.6,.5,.85];
  try{
    const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:pr<2?4:2});
    composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),B[0],B[1],B[2]));composer.addPass(new OutputPass());
  }catch(e){composer=null}
  const psys=[];
  function resize(){
    W=Math.max(1,app.clientWidth);H=Math.max(1,app.clientHeight);
    renderer.setPixelRatio(pr);renderer.setSize(W,H,false);
    if(composer){composer.setPixelRatio(pr);composer.setSize(W,H)}
    camera.aspect=W/H;k.aspect=W/H}
  // ---------- audio ----------
  let ac=null,master=null,nbuf=null,mNext=0,mi=0;
  function audioInit(){
    if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
    try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();master=ac.createGain();master.gain.value=sv.mute?0:.7;master.connect(ac.destination)}catch(e){ac=null}}
  const tone=(f,d=.15,o={})=>{
    if(!ac||sv.mute)return;try{
    const t=ac.currentTime+(o.at||0),os=ac.createOscillator(),g=ac.createGain();os.type=o.type||'sine';
    os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(o.vol??.2,t+(o.a??.008));g.gain.exponentialRampToValueAtTime(.0008,t+d);
    os.connect(g);g.connect(master);os.start(t);os.stop(t+d+.03)}catch(e){}};
  const noise=(d=.2,o={})=>{
    if(!ac||sv.mute)return;try{
    if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
    const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;s.loop=true;
    f.type=o.ft||'lowpass';f.frequency.setValueAtTime(o.f||1200,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);f.Q.value=o.q||.7;
    g.gain.setValueAtTime(o.vol??.25,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);
    s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.5);s.stop(t+d+.03)}catch(e){}};
  const sfx={tone,noise,
    ui:()=>tone(660,.07,{type:'triangle',vol:.12}),
    coin:()=>{tone(1180,.07,{type:'square',vol:.05});tone(1570,.12,{type:'square',vol:.05,at:.06})},
    hit:()=>{noise(.25,{f:500,vol:.4});tone(160,.25,{type:'sawtooth',to:60,vol:.2})},
    boom:()=>{noise(.7,{f:900,to:80,vol:.5});tone(90,.6,{to:35,vol:.35})},
    whoosh:()=>noise(.3,{ft:'bandpass',f:500,to:2400,q:1.5,vol:.18}),
    win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.28,{type:'triangle',vol:.16,at:i*.11})),
    lose:()=>[392,330,262,196].forEach((f,i)=>tone(f,.4,{type:'triangle',vol:.16,at:i*.17}))};
  function music(){
    const m=cfg.music;if(!ac||!m||sv.mute||ac.state!=='running')return;
    const sp=30/m.bpm,now=ac.currentTime;if(mNext<now)mNext=now+.05;
    while(mNext<now+.12){
      const li=m.lead[mi%m.lead.length],bi=m.bass[mi%m.bass.length],at=mNext-now;
      if(li!=null)tone(m.root*Math.pow(2,m.scale[li]/12),sp*1.9,{type:m.wave||'triangle',vol:.04,at});
      if(bi!=null)tone(m.root/2*Math.pow(2,bi/12),sp*3.6,{type:'sine',vol:.075,at});
      mi++;mNext+=sp}}
  // ---------- UI ----------
  const hud=el('div','hud',null,ui),hl=el('div','hl',null,hud),scoreEl=el('div','score','0',hl),subEl=el('div','sub','',hl),heartsEl=el('div','hearts','',hl);
  const hr=el('div','hr',null,hud),coinEl=el('div','coin','<i></i><b>0</b>',hr),sndB=el('button','ic','',hr),pauseB=el('button','ic',IC.pause,hr);
  sndB.id='btn-sound';pauseB.id='btn-pause';pauseB.setAttribute('aria-label','Pause');sndB.setAttribute('aria-label','Sound on or off');
  const barEl=el('div','bar','<span></span><em></em>',ui),bannerEl=el('div','banner','',ui),hintEl=el('div','hint','',ui);
  const menu=el('div','panel',null,app),over=el('div','panel',null,app),pauseP=el('div','panel',null,app),flashEl=el('div','flash','',app);
  barEl.hidden=true;hud.hidden=true;over.hidden=true;pauseP.hidden=true;
  const drawSnd=()=>{sndB.innerHTML=sv.mute?IC.mute:IC.snd};drawSnd();
  sndB.onclick=()=>{sv.mute=!sv.mute;save();audioInit();if(master)master.gain.value=sv.mute?0:.7;drawSnd();sfx.ui()};
  const cost=(u,l)=>Math.round((u.cost||60)*Math.pow(l+1,1.6)/10)*10;
  function drawMenu(){
    menu.innerHTML='';const c=el('div','card',null,menu);
    el('h1','',cfg.name,c);el('p','tag',cfg.tag,c);
    el('p','best',`Best <b>${sv.best}</b> <span class="coin"><i></i><b>${sv.coins}</b></span>`,c);
    const seg=el('div','seg',null,c);
    for(const [id,lab] of [['chill','Chill'],['normal','Normal'],['wild','Wild']]){
      const b=el('button',sv.diff===id?'on':'',lab,seg);b.id='diff-'+id;b.onclick=()=>{sv.diff=id;save();audioInit();sfx.ui();drawMenu()}}
    const p=el('button','play','Play',c);p.id='btn-play';p.onclick=startRun;
    if(cfg.ups){const u=el('div','ups',null,c);for(const up of cfg.ups){
      const lv=sv.up[up.id]||0,mx=up.max||5,co=cost(up,lv);
      const b=el('button','up',`<b>${up.name}</b><span>${up.desc}</span><i>${lv>=mx?'Max':`Lv ${lv} <span class="coin"><i></i><b>${co}</b></span>`}</i>`,u);
      b.id='up-'+up.id;b.disabled=lv>=mx||sv.coins<co;
      b.onclick=()=>{if(sv.coins<co)return;sv.coins-=co;sv.up[up.id]=lv+1;save();audioInit();sfx.coin();drawMenu()}}}
    const how=el('ul','how',null,c);cfg.how.forEach(s=>el('li','',s,how))}
  function drawPause(){
    pauseP.innerHTML='';const c=el('div','card',null,pauseP);el('h2','','Paused',c);
    const r=el('button','play','Keep playing',c);r.id='btn-resume';r.onclick=()=>setState('play');
    const m=el('button','ghost','Back to menu',c);m.id='btn-quit';m.onclick=()=>setState('menu')}
  function showOver(sc,nb,res){
    if(state!=='over')return;over.innerHTML='';const c=el('div','card',null,over);
    el('h2','',res.title||(res.won?'You did it!':'Game over'),c);el('div','big',String(sc),c);
    el('p','',nb?'New best score!':`Best ${sv.best}`,c);
    el('p','',`<span class="coin"><i></i><b>+${run.coins}</b></span>`,c);
    if(res.line)el('p','tip',res.line,c);
    const a=el('button','play','Play again',c);a.id='btn-again';a.onclick=startRun;
    const m=el('button','ghost','Menu',c);m.id='btn-menu';m.onclick=()=>setState('menu');
    over.hidden=false;hud.hidden=true;barEl.hidden=true;hintEl.textContent=''}
  pauseB.onclick=()=>{if(state==='play')setState('pause')};
  // ---------- input ----------
  const input={down:false,x:0,y:0,mx:0,my:0,jx:0,jy:0,ax:0,ay:0,justDown:false,justUp:false,tap:false,swipe:null,keys:new Set()};
  let pid=null,pdown=false,kdown=false,sx=0,sy=0,ax0=0,ay0=0,lx=0,ly=0,t0=0,swiped=false,moved=0;
  const rc=()=>canvas.getBoundingClientRect();
  canvas.addEventListener('pointerdown',e=>{
    if(pid!==null)return;pid=e.pointerId;try{canvas.setPointerCapture(pid)}catch(_){}audioInit();
    const r=rc();input.x=(e.clientX-r.left)/r.width*2-1;input.y=-((e.clientY-r.top)/r.height*2-1);
    pdown=true;input.justDown=true;sx=ax0=lx=e.clientX;sy=ay0=ly=e.clientY;t0=performance.now();swiped=false;moved=0;input.jx=input.jy=0;e.preventDefault()});
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid)return;const r=rc(),m=Math.min(r.width,r.height);
    input.x=(e.clientX-r.left)/r.width*2-1;input.y=-((e.clientY-r.top)/r.height*2-1);
    input.mx+=(e.clientX-lx)/(m/2);input.my-=(e.clientY-ly)/(m/2);moved+=Math.abs(e.clientX-lx)+Math.abs(e.clientY-ly);lx=e.clientX;ly=e.clientY;
    const dx=e.clientX-ax0,dy=e.clientY-ay0,th=Math.max(20,m*.04);
    if(Math.abs(dx)>th||Math.abs(dy)>th){input.swipe=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');swiped=true;ax0=e.clientX;ay0=e.clientY}
    const R=Math.max(44,m*.1);let jx=(e.clientX-sx)/R,jy=-(e.clientY-sy)/R;const l=Math.hypot(jx,jy);
    if(l>1){jx/=l;jy/=l;sx=e.clientX-jx*R;sy=e.clientY+jy*R}input.jx=jx;input.jy=jy});
  const pup=e=>{if(e.pointerId!==pid)return;pid=null;pdown=false;input.justUp=true;if(!swiped&&moved<16&&performance.now()-t0<350)input.tap=true;input.jx=input.jy=0};
  canvas.addEventListener('pointerup',pup);canvas.addEventListener('pointercancel',pup);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  const KS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
  window.addEventListener('keydown',e=>{
    if(e.target&&/BUTTON|INPUT/.test(e.target.tagName)&&(e.code==='Space'||e.code==='Enter'))return;
    if(KS[e.code]||e.code==='Space')e.preventDefault();if(e.repeat)return;audioInit();input.keys.add(e.code);
    if(KS[e.code])input.swipe=KS[e.code];
    if(e.code==='Space'||e.code==='Enter'){kdown=true;input.justDown=true;input.tap=true}
    if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')setState('pause');else if(state==='pause')setState('play')}});
  window.addEventListener('keyup',e=>{input.keys.delete(e.code);if(e.code==='Space'||e.code==='Enter'){kdown=false;input.justUp=true}});
  window.addEventListener('blur',()=>{input.keys.clear();kdown=false});
  // ---------- particles ----------
  const tc=new THREE.Color();
  class Particles{
    constructor(o={}){
      const n=this.n=o.max||400;this.g=o.gravity||0;this.drag=o.drag||0;this.i=0;
      this.pos=new Float32Array(n*3);this.vel=new Float32Array(n*3);this.col=new Float32Array(n*4);this.size=new Float32Array(n);
      this.life=new Float32Array(n);this.mx=new Float32Array(n);this.c0=new Float32Array(n*3);this.c1=new Float32Array(n*3);this.s0=new Float32Array(n);this.s1=new Float32Array(n);this.a0=new Float32Array(n);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('col',new THREE.BufferAttribute(this.col,4));g.setAttribute('size',new THREE.BufferAttribute(this.size,1));
      this.mat=new THREE.ShaderMaterial({uniforms:{sc:{value:300}},transparent:true,depthWrite:false,blending:o.additive===false?THREE.NormalBlending:THREE.AdditiveBlending,
        vertexShader:'attribute float size;attribute vec4 col;varying vec4 vC;uniform float sc;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*sc/max(-mv.z,.1),420.);gl_Position=projectionMatrix*mv;}',
        fragmentShader:'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.12,d)*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);'+TONE+'}'});
      this.pts=new THREE.Points(g,this.mat);this.pts.frustumCulled=false;this.pts.renderOrder=5;scene.add(this.pts);psys.push(this)}
    emit(x,y,z,vx,vy,vz,life,s0,s1,c0,c1,a=1){
      const i=this.i,j=i*3;this.i=(i+1)%this.n;this.pos[j]=x;this.pos[j+1]=y;this.pos[j+2]=z;this.vel[j]=vx;this.vel[j+1]=vy;this.vel[j+2]=vz;
      this.life[i]=this.mx[i]=life;this.s0[i]=s0;this.s1[i]=s1;this.a0[i]=a;
      tc.set(c0);this.c0[j]=tc.r;this.c0[j+1]=tc.g;this.c0[j+2]=tc.b;tc.set(c1??c0);this.c1[j]=tc.r;this.c1[j+1]=tc.g;this.c1[j+2]=tc.b}
    burst(n,x,y,z,sp,life,s0,s1,c0,c1,up=0){for(let i=0;i<n;i++){const a=rand(TAU),b=Math.acos(rand(-1,1)),v=sp*rand(.3,1);
      this.emit(x,y,z,Math.sin(b)*Math.cos(a)*v,Math.cos(b)*v+up,Math.sin(b)*Math.sin(a)*v,life*rand(.6,1),s0,s1,c0,c1)}}
    update(dt){
      const {n,pos,vel,col,size,life,mx,c0,c1,s0,s1,a0}=this,dr=Math.max(0,1-this.drag*dt),g=this.g*dt;
      for(let i=0;i<n;i++){if(life[i]<=0){if(size[i]!==0){size[i]=0;col[i*4+3]=0}continue}
        life[i]-=dt;const j=i*3,t=1-Math.max(life[i],0)/mx[i];
        vel[j]*=dr;vel[j+1]=vel[j+1]*dr-g;vel[j+2]*=dr;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt;
        const q=i*4;col[q]=c0[j]+(c1[j]-c0[j])*t;col[q+1]=c0[j+1]+(c1[j+1]-c0[j+1])*t;col[q+2]=c0[j+2]+(c1[j+2]-c0[j+2])*t;col[q+3]=a0[i]*(1-t*t);
        size[i]=life[i]>0?s0[i]+(s1[i]-s0[i])*t:0}
      const a=this.pts.geometry.attributes;a.position.needsUpdate=a.col.needsUpdate=a.size.needsUpdate=true}
    clear(){this.life.fill(0)}}
  // ---------- API ----------
  let state='menu',run={coins:0},curScore=0,lastScore=-1,shakeA=0,slowT=0,slowS=1,tScale=1,time=0,bannerT=0,flashA=0,hN=-1,hM=-1,broken=false,game=null;
  const DIFF={chill:.72,normal:1,wild:1.3};
  const k={THREE,scene,camera,renderer,input,sv,save,sfx,aspect:1,fovAdd:0,dbg:{},
    get D(){return DIFF[sv.diff]*(.86+.28*sv.skill)},get diff(){return sv.diff},get state(){return state},get time(){return time},get run(){return run},
    get hearts0(){return sv.diff==='chill'?5:3},
    up:id=>sv.up[id]||0,
    particles:o=>new Particles(o),
    score(v){curScore=v;const r=Math.round(v);if(r!==lastScore){lastScore=r;scoreEl.textContent=r}},
    sub(t){if(subEl.textContent!==t)subEl.textContent=t},
    hearts(n,m){if(n===hN&&m===hM)return;hN=n;hM=m;let s='';for(let i=0;i<m;i++)s+=`<span class="${i<n?'':'off'}">${IC.heart}</span>`;heartsEl.innerHTML=s},
    bar(f,label,color){if(f==null){barEl.hidden=true;return}barEl.hidden=false;barEl.firstChild.style.width=clamp(f,0,1)*100+'%';if(color)barEl.firstChild.style.background=color;if(label!=null&&barEl.lastChild.textContent!==label)barEl.lastChild.textContent=label},
    banner(t,d=1.5){bannerEl.textContent=t;bannerEl.classList.add('on');bannerT=d},
    hint(t){if(hintEl.textContent!==t)hintEl.textContent=t},
    coin(n=1){run.coins+=n;coinEl.lastChild.textContent=Math.round(run.coins)},
    flash(c='#fff',a=.6){flashEl.style.background=c;flashA=a},
    shake(a){shakeA=Math.max(shakeA,a)},
    slowmo(s,d){slowS=s;slowT=d},
    end(res={}){
      if(state!=='play')return;state='over';const sc=Math.round(res.score??curScore);run.coins=Math.round(run.coins);sv.coins+=run.coins;
      const nb=sc>sv.best;if(nb)sv.best=sc;
      if(res.par){const r=sc/res.par;sv.skill=clamp(sv.skill+(r>1.15?.1:r<.4?-.12:0),0,1)}
      save();(res.won?sfx.win:sfx.lose)();setTimeout(()=>showOver(sc,nb,res),res.delay??700)},
    sky(o){
      const u={top:{value:new THREE.Color(o.top)},mid:{value:new THREE.Color(o.mid)},bot:{value:new THREE.Color(o.bot)},sunDir:{value:new THREE.Vector3().copy(o.sun).normalize()},sunCol:{value:new THREE.Color(o.sunCol)},sunSize:{value:o.sunSize||.004},stars:{value:o.stars||0},t:{value:0}};
      const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:u,
        vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
        fragmentShader:'uniform vec3 top,mid,bot,sunDir,sunCol;uniform float sunSize,stars,t;varying vec3 d;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(mid,top,pow(clamp(y,0.,1.),.55));c=mix(c,bot,pow(clamp(-y*3.,0.,1.),.6));float s=max(dot(n,sunDir),0.);c+=sunCol*(pow(s,5.)*.22+pow(s,48.)*.5+smoothstep(1.-sunSize,1.-sunSize*.55,s)*5.);if(stars>0.){vec3 g=floor(n*230.);float r=h3(g);c+=vec3(1.3)*step(.9978,r)*stars*clamp(y*4.,0.,1.)*(.55+.45*sin(t*2.+r*90.));}gl_FragColor=vec4(c,1.);'+TONE+'}'}));
      m.frustumCulled=false;m.renderOrder=-10;m.u=u;scene.add(m);skies.push(m);return m},
    water(o){
      const u={t:{value:0},cam:{value:camera.position},deep:{value:new THREE.Color(o.deep)},shal:{value:new THREE.Color(o.shal)},sunCol:{value:new THREE.Color(o.sunCol)},fogCol:{value:scene.fog?scene.fog.color:new THREE.Color(o.shal)},sunDir:{value:new THREE.Vector3().copy(o.sun).normalize()},fogD:{value:o.fogD??(scene.fog?scene.fog.density:.002)},sp:{value:o.speed??1}};
      const m=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:u,
        vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:'uniform float t,fogD,sp;uniform vec3 cam,deep,shal,sunCol,fogCol,sunDir;varying vec3 vW;'+NOISE+'void main(){vec2 p=vW.xz;float T=t*sp;float w=n2(p*.07+vec2(T*.3,T*.5))+.5*n2(p*.19-vec2(T*.4,-T*.2))+.25*n2(p*.55+T*.7);vec3 N=normalize(vec3((n2(p*vec2(.5,.14)+T*.5)-.5)*.34+(n2(p*1.3-T)-.5)*.12,1.,(n2(p*vec2(.5,.14)+7.-T*.4)-.5)*.34+(n2(p*1.3+9.+T)-.5)*.12));vec3 V=normalize(cam-vW);float fr=pow(1.-max(dot(N,V),0.),3.);vec3 c=mix(deep,shal,clamp(fr*.92+w*.07,0.,1.));vec3 R=reflect(-V,N);float sd=max(dot(R,sunDir),0.);c+=sunCol*(pow(sd,120.)*2.5+pow(sd,12.)*smoothstep(1.02,1.4,w)*1.3);float dd=length(cam-vW);c=mix(c,fogCol,1.-exp(-fogD*fogD*dd*dd));gl_FragColor=vec4(c,1.);'+TONE+'}'}));
      m.position.y=o.y||0;m.frustumCulled=false;m.u=u;scene.add(m);waters.push(m);return m}};
  const skies=[],waters=[];
  function setState(s){
    const prev=state;state=s;
    menu.hidden=s!=='menu';pauseP.hidden=s!=='pause';if(s!=='over')over.hidden=true;hud.hidden=!(s==='play'||s==='pause');
    if(s==='menu'){barEl.hidden=true;hintEl.textContent='';bannerEl.classList.remove('on');drawMenu();if(prev!=='menu')try{game.menu&&game.menu()}catch(e){fail(e)}}
    if(s==='pause')drawPause();
    if(s==='play'&&ac&&ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{})}
  function startRun(){
    audioInit();sfx.ui();run={coins:0};curScore=0;lastScore=-1;time=0;tScale=1;slowT=0;shakeA=0;hN=hM=-1;k.fovAdd=0;mi=0;mNext=0;
    scoreEl.textContent='0';coinEl.lastChild.textContent='0';subEl.textContent='';heartsEl.innerHTML='';barEl.hidden=true;bannerEl.classList.remove('on');
    for(const p of psys)p.clear();sv.runs++;save();setState('play');
    try{game.start()}catch(e){fail(e)}}
  function fail(e){console.error(e);if(broken)return;broken=true;toast('Oops! Something went wrong.','Restart',reload)}
  window.addEventListener('error',e=>{if(e.error)fail(e.error)});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(state==='play')setState('pause');if(ac&&ac.state==='running')ac.suspend().catch(()=>{})}
    else{last=performance.now();if(ac&&state!=='pause')ac.resume().catch(()=>{})}});
  // ---------- boot ----------
  new ResizeObserver(resize).observe(app);resize();
  game=cfg.init(k);
  setState('menu');drawMenu();
  let last=performance.now(),ft=0,fn=0,q=0;const so=new THREE.Vector3();
  function frame(now){
    requestAnimationFrame(frame);
    const raw=Math.min((now-last)/1000,.25),rdt=Math.min(raw,.05);last=now;
    if(document.hidden||broken)return;
    if(state==='play'&&!window.__noAdapt){ft+=raw;fn++;if(fn>=70){const avg=ft/fn;ft=fn=0;
      if(avg>.036&&q<3){q++;if(q===1)pr=Math.min(pr,1.5);else if(q===2){useBloom=false;pr=Math.min(pr,1.25)}else pr=1;resize()}}}
    if(slowT>0){slowT-=rdt;tScale=damp(tScale,slowS,25,rdt)}else tScale=damp(tScale,1,7,rdt);
    const a=W/H;camera.fov=(cfg.fov||60)+(a<1.3?(1.3-a)*(cfg.fovTall??24):0)+k.fovAdd;camera.updateProjectionMatrix();
    let dt=0;input.down=pdown||kdown;const K=input.keys;
    input.ax=(K.has('ArrowRight')||K.has('KeyD')?1:0)-(K.has('ArrowLeft')||K.has('KeyA')?1:0);
    input.ay=(K.has('ArrowUp')||K.has('KeyW')?1:0)-(K.has('ArrowDown')||K.has('KeyS')?1:0);
    try{
      if(state==='play'){dt=rdt*tScale;time+=dt;game.update(dt,time,rdt);music()}
      else if(state!=='pause'){dt=rdt;game.idle&&game.idle(rdt,now/1000,state)}
      for(const p of psys){p.mat.uniforms.sc.value=H*pr/(2*Math.tan(camera.fov*Math.PI/360));if(dt>0)p.update(dt)}
    }catch(e){fail(e)}
    for(const s of skies)s.u.t.value=now/1000;
    for(const w of waters){if(state!=='pause')w.u.t.value+=rdt;w.position.x=camera.position.x;w.position.z=camera.position.z}
    if(bannerT>0){bannerT-=rdt;if(bannerT<=0)bannerEl.classList.remove('on')}
    if(flashA>0){flashA=Math.max(0,flashA-rdt*2.2);flashEl.style.opacity=flashA}
    so.set(0,0,0);if(shakeA>.001&&state!=='pause'){so.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(shakeA);shakeA=damp(shakeA,0,7,rdt)}
    camera.position.add(so);
    if(composer&&useBloom)composer.render();else renderer.render(scene,camera);
    camera.position.sub(so);
    input.justDown=input.justUp=input.tap=false;input.swipe=null;input.mx=input.my=0}
  window.__dbg={k,get state(){return state},get score(){return curScore},start:startRun};
  requestAnimationFrame(frame);
}
