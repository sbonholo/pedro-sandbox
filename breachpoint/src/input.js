// Controls. Keyboard and mouse on a computer; on a touch screen, a stick under the left thumb, look with the
// right thumb, and buttons round it (their size and places can be changed in Settings).
// This file only gathers what the player wants to do. main.js sends it to the match as a command.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,$=i=>document.getElementById(i);
export class Input{constructor(canvas,S,cb){this.S=S;this.cb=cb;this.cv=canvas;this.k={};this.dyaw=0;this.dpitch=0;this.fire=this.adsHeld=this.adsTog=this.crTog=false;this.one={};this.slot=null;this.active=false;this.locked=false;
  this.touch=matchMedia('(pointer:coarse)').matches;this.jx=0;this.jz=0;this.tb={};this.edit=false;this.last=0;
  addEventListener('keydown',e=>{if(e.target.tagName=='INPUT'||e.target.tagName=='SELECT')return;if(this.active&&['Tab','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();if(e.repeat)return;this.k[e.code]=true;if(!this.active){if(e.code=='Escape')cb.esc();return}
   const c=e.code;if(c=='Escape')cb.pause();else if(c=='Tab')cb.score(true);else if(c=='KeyB')cb.loadout();else if(c=='KeyC'&&S.toggleCrouch)this.crTog=!this.crTog;else if(c=='Digit1')this.slot=0;else if(c=='Digit2')this.slot=1;else if(c=='Digit3')this.slot=2;else if(c=='KeyQ')this.one.swap=true;else if(c=='Space')this.one.jump=true;else if(c=='KeyG')this.one.nade=true;else if(c=='KeyR')this.one.reload=true});
  addEventListener('keyup',e=>{this.k[e.code]=false;if(e.code=='Tab')cb.score(false)});addEventListener('blur',()=>{this.k={};this.fire=this.adsHeld=false});
  canvas.addEventListener('mousedown',e=>{if(!this.active||this.touch)return;if(!this.locked)this.lock();if(e.button==0)this.fire=true;else if(e.button==2){if(S.toggleAds)this.adsTog=!this.adsTog;else this.adsHeld=true}});
  addEventListener('mouseup',e=>{if(e.button==0)this.fire=false;else if(e.button==2)this.adsHeld=false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(!this.active||this.touch)return;if(this.locked||this.noLock){const k=.0022*S.sens*(this.zoomK||1);this.dyaw-=e.movementX*k;this.dpitch-=e.movementY*k*(S.invert?-1:1)}});
  addEventListener('wheel',e=>{if(this.active)this.one.swap=true},{passive:true});
  document.addEventListener('pointerlockchange',()=>{const was=this.locked;this.locked=document.pointerLockElement===canvas;if(this.locked&&!this.want){this.unlock();return}if(was&&!this.locked&&this.active)cb.pause()});   // a lock that arrives after the match was paused or ended is given straight back, so menus always get their clicksdocument.addEventListener('pointerlockerror',()=>{this.noLock=true});
  this.bindTouch()}
 lock(){this.want=true;try{const p=this.cv.requestPointerLock?.();p?.catch?.(()=>{this.noLock=true})}catch{this.noLock=true}}
 unlock(){this.want=false;if(document.pointerLockElement)document.exitPointerLock?.()}
 bindTouch(){const tl=$('tl'),tr=$('tr'),stick=$('stick'),knob=stick.firstElementChild,T=$('touch');let jid=null,jo=null;const lid=new Map();
  const place=(x,y)=>{stick.style.left=x+'px';stick.style.top=y+'px';stick.style.bottom='auto'};
  tl.addEventListener('pointerdown',e=>{if(this.edit)return;jid=e.pointerId;jo=[e.clientX,e.clientY];place(e.clientX,e.clientY);tl.setPointerCapture(jid)});
  tl.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;let dx=e.clientX-jo[0],dy=e.clientY-jo[1];const l=Math.hypot(dx,dy),m=56;if(l>m){dx*=m/l;dy*=m/l}this.jx=dx/m;this.jz=-dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`});
  const jend=e=>{if(e.pointerId!==jid)return;jid=null;this.jx=this.jz=0;knob.style.transform='';stick.style.left='';stick.style.top='';stick.style.bottom=''};tl.addEventListener('pointerup',jend);tl.addEventListener('pointercancel',jend);
  // looking: anywhere on the right side, and also while a thumb rests on Fire
  const look=el=>{el.addEventListener('pointerdown',e=>{if(this.edit)return;lid.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId)});
   el.addEventListener('pointermove',e=>{const p=lid.get(e.pointerId);if(!p)return;const k=.0052*this.S.tsens*(this.zoomK||1);this.dyaw-=(e.clientX-p[0])*k;this.dpitch-=(e.clientY-p[1])*k*.8*(this.S.invert?-1:1);p[0]=e.clientX;p[1]=e.clientY});
   const end=e=>lid.delete(e.pointerId);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)};look(tr);look($('bFire'));
  for(const b of T.querySelectorAll('.tb')){const k=b.dataset.k;let drag=null;
   b.addEventListener('pointerdown',e=>{e.preventDefault();if(this.edit){drag=[e.clientX,e.clientY,b.offsetLeft,b.offsetTop];b.setPointerCapture(e.pointerId);return}
    if(k=='fire')this.fire=true;else if(k=='aim'){this.adsTog=!this.adsTog;b.classList.toggle('on',this.adsTog)}else if(k=='crouch'){this.crTog=!this.crTog;b.classList.toggle('on',this.crTog)}else if(k=='use')this.tb.use=true;else if(k=='pause')this.cb.pause();else if(k=='score')this.cb.score('toggle');else this.one[k]=true});
   b.addEventListener('pointermove',e=>{if(!drag)return;const x=clamp(drag[2]+e.clientX-drag[0],0,innerWidth-b.offsetWidth),y=clamp(drag[3]+e.clientY-drag[1],0,innerHeight-b.offsetHeight);this.S.layout[k]=[x/innerWidth,y/innerHeight];this.applyLayout()});
   const up=e=>{drag=null;if(k=='fire')this.fire=false;else if(k=='use')this.tb.use=false};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)}}
 // put the touch buttons where the player moved them, at the size they chose
 applyLayout(){document.documentElement.style.setProperty('--bs',this.S.btn);for(const b of $('touch').querySelectorAll('.tb')){const p=this.S.layout[b.dataset.k];if(p){b.style.left=p[0]*100+'%';b.style.top=p[1]*100+'%';b.style.right='auto';b.style.bottom='auto';b.style.margin='0'}else b.style.cssText=''}}
 setEdit(on){this.edit=on;$('touch').classList.toggle('edit',on);$('editbar').hidden=!on;$('touch').hidden=!on&&!(this.active&&this.touch);$('bUse').hidden=!on}
 reset(){this.fire=this.adsHeld=this.adsTog=this.crTog=false;this.one={};this.slot=null;this.dyaw=this.dpitch=0;this.jx=this.jz=0;$('bAim').classList.remove('on');$('bCrouch').classList.remove('on')}
 // what the player wants this frame
 read(){const k=this.k,o=this.one;this.one={};const mz=clamp(this.jz+(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0),-1,1),mx=clamp(this.jx+(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),-1,1);
  const r={mx,mz,dyaw:this.dyaw,dpitch:this.dpitch,fire:this.fire,ads:this.adsHeld||this.adsTog,jump:!!o.jump||!!k.Space,crouch:this.crTog||!!k.ControlLeft||(!this.S.toggleCrouch&&!!k.KeyC),sprint:!!(k.ShiftLeft||k.ShiftRight)||(Math.hypot(this.jx,this.jz)>.92&&this.jz>.6),
   reload:!!o.reload,use:!!(k.KeyE||k.KeyF||this.tb.use),nade:!!o.nade,swap:!!o.swap,slot:this.slot};this.dyaw=this.dpitch=0;this.slot=null;return r}}
