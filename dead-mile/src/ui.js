// Keyboard, mouse and touch, the saved game, and small helpers for the screens.
export const $=id=>document.getElementById(id);
export const show=(id,on=true)=>{const e=typeof id=='string'?$(id):id;if(e)e.hidden=!on};
const KEY='pedro-dead-mile-v1';
export const DEF={sens:1,vol:.8,bright:1,quality:'auto',invert:0,assist:1,blood:1,flash:1};
export function loadSave(){let s={};try{s=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}return{open:s.open||0,cur:s.cur||null,done:s.done||0,set:{...DEF,...(s.set||{})}}}
export function store(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}}
export function toast(msg,ms=2600){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,ms)}

// What the player is asking for right now. Pressed things (reload, shove...) are true for one frame.
export const I={mx:0,mz:0,lx:0,ly:0,fire:false,aim:false,sprint:false,use:false,reload:false,shove:false,heal:false,swap:0,light:false,pause:false,touch:false,locked:false};
const keys={};
export function setupInput(canvas,onFirst){const coarse=matchMedia('(pointer:coarse)').matches;I.touch=coarse;let first=false;const go=()=>{if(!first){first=true;onFirst()}};
 addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;go();const c=e.code;if(c=='KeyR')I.reload=true;if(c=='Space'){I.shove=true;e.preventDefault()}if(c=='KeyQ')I.heal=true;if(c=='KeyF')I.light=true;if(c=='Digit1')I.swap=1;if(c=='Digit2')I.swap=2;if(c=='Digit3')I.swap=3;if(c=='KeyP'||c=='Escape')I.pause=true;if(c=='Tab')e.preventDefault()});
 addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;I.fire=false;I.aimHold=false});
 canvas.addEventListener('mousedown',e=>{go();if(!I.locked&&!coarse&&I.want){canvas.requestPointerLock?.()?.catch?.(()=>{});}if(e.button==0)I.fire=true;if(e.button==2)I.aimHold=true});
 addEventListener('mouseup',e=>{if(e.button==0)I.fire=false;if(e.button==2)I.aimHold=false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('mousemove',e=>{if(I.locked){I.lx+=e.movementX;I.ly+=e.movementY}});addEventListener('wheel',e=>{if(I.locked)I.swap=e.deltaY>0?-1:-2},{passive:true});
 document.addEventListener('pointerlockchange',()=>{const was=I.locked;I.locked=document.pointerLockElement==canvas;if(was&&!I.locked&&I.want)I.pause=true});
 // touch: left side of the screen is a stick that appears under your thumb, right side turns your head
 const T=$('touch'),stick=$('stick'),nub=$('nub');let sid=-1,sx=0,sy=0,lid=-1,px=0,py=0;const btn={};
 const bind=(id,down,up)=>{const b=$(id);if(!b)return;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();go();b.setPointerCapture?.(e.pointerId);b.classList.add('on');down(e);btn[e.pointerId]={x:e.clientX,y:e.clientY,drag:id=='bFire'}});
  const end=e=>{b.classList.remove('on');delete btn[e.pointerId];up&&up(e)};b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('pointermove',e=>{const s=btn[e.pointerId];if(s&&s.drag){I.lx+=(e.clientX-s.x)*1.6;I.ly+=(e.clientY-s.y)*1.6;s.x=e.clientX;s.y=e.clientY}})};
 bind('bFire',()=>I.fire=true,()=>I.fire=false);bind('bAim',()=>{I.aimTog=!I.aimTog;$('bAim').classList.toggle('lit',!!I.aimTog)});bind('bReload',()=>I.reload=true);bind('bShove',()=>I.shove=true);bind('bHeal',()=>I.heal=true);bind('bSwap',()=>I.swap=-1);bind('bUse',()=>I.useT=true,()=>I.useT=false);bind('bRun',()=>{I.runTog=!I.runTog;$('bRun').classList.toggle('lit',!!I.runTog)});bind('bPause',()=>I.pause=true);bind('bLight',()=>I.light=true);
 T.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse')return;go();I.touch=true;if(e.clientX<innerWidth*.42&&sid<0){sid=e.pointerId;sx=e.clientX;sy=e.clientY;stick.style.left=sx+'px';stick.style.top=sy+'px';stick.hidden=false;nub.style.transform=''}else if(lid<0){lid=e.pointerId;px=e.clientX;py=e.clientY}});
 T.addEventListener('pointermove',e=>{if(e.pointerId==sid){let dx=e.clientX-sx,dy=e.clientY-sy;const l=Math.hypot(dx,dy),m=56;if(l>m){dx*=m/l;dy*=m/l}nub.style.transform=`translate(${dx}px,${dy}px)`;I.tx=dx/m;I.tz=-dy/m;I.tfar=l>m*1.6}else if(e.pointerId==lid){I.lx+=(e.clientX-px)*1.6;I.ly+=(e.clientY-py)*1.6;px=e.clientX;py=e.clientY}});
 const tend=e=>{if(e.pointerId==sid){sid=-1;I.tx=I.tz=0;I.tfar=false;stick.hidden=true}if(e.pointerId==lid)lid=-1};T.addEventListener('pointerup',tend);T.addEventListener('pointercancel',tend)}
// read the held keys into the move, sprint, aim and use fields
export function pollInput(){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),z=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(I.tx||I.tz){x=I.tx;z=I.tz}const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}I.mx=x;I.mz=z;
 I.sprint=!!(keys.ShiftLeft||keys.ShiftRight||I.tfar||I.runTog);I.aim=!!(I.aimHold||I.aimTog);I.use=!!(keys.KeyE||I.useT)}
export function clearPressed(){I.reload=I.shove=I.heal=I.light=I.pause=false;I.swap=0;I.lx=I.ly=0}
