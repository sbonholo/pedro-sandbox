/* Sky Archer: draws the game with pictures rendered by art/ (see art/README.md).
   Each function takes the canvas context first and the state it needs, and returns false when its picture is not loaded, so the game can fall back to its simple shapes. */
const GFX=(()=>{
const F=window.SKY_ART||{},S={},DIR='art/',G={px:2,tint:'#ffffff',dark:0};
const cvsOf=(w,h)=>{const o=document.createElement('canvas');o.width=Math.max(1,w);o.height=Math.max(1,h);return o};
/* ---------- sheets: loaded when first needed, with half and quarter size copies in the light of the world ---------- */
function sheet(n,cb){let q=S[n];if(!q){q=S[n]={n,im:new Image(),ok:false,bad:false,cbs:[],lv:{},t:''};const end=ok=>()=>{q.ok=ok;q.bad=!ok;const l=q.cbs;q.cbs=[];for(const f of l)f(ok)};
  q.im.onload=()=>{const d=q.im.decode?q.im.decode():null;if(d&&d.then)d.then(end(true),end(true));else end(true)()};q.im.onerror=end(false);q.im.src=window.__ART[n+'.webp']||DIR+n+'.webp'}
 if(cb){if(q.ok||q.bad)cb(q.ok);else q.cbs.push(cb)}return q}
function need(list,cb){let n=list.length;if(!n){if(cb)cb();return}for(const k of list)sheet(k,()=>{if(!--n&&cb)cb()})}
const ready=n=>{const q=S[n];return !!(q&&q.ok)};
const has=n=>{const f=F[n];if(!f)return false;const q=S[f[0]]||sheet(f[0]);return q.ok};
function level(q,l,t){if(!l&&t==='#ffffff')return q.im;if(t!=='#ffffff'&&q.t!==t){q.t=t;/* another world: drop the copies in the old light */for(const k in q.lv)if(k.slice(1)!=='#ffffff'){const o=q.lv[k];o.width=o.height=0;delete q.lv[k]}}
 const k=l+t;if(q.lv[k])return q.lv[k];const src=l?(l>1?level(q,1,'#ffffff'):q.im):q.im,W=Math.ceil(q.im.naturalWidth/(1<<l)),H=Math.ceil(q.im.naturalHeight/(1<<l)),o=q.lv[k]=cvsOf(W,H),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,W,H);
 if(t!=='#ffffff'){for(let i=0;i<6;i++)g.drawImage(src,0,0,W,H);/* soft edges filled in, so the tint does not turn them pale */g.globalCompositeOperation='multiply';g.fillStyle=t;g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-in';g.drawImage(src,0,0,W,H)}return o}
/* one sprite with its own origin at 0,0; G.px is how many screen pixels one unit covers right now */
function spr(c,n,t){const f=F[n];if(!f)return false;const q=S[f[0]]||sheet(f[0]);if(!q.ok)return false;const r=f[7]/G.px,l=r>4.3?2:r>2.15?1:0,m=1<<l,im=level(q,l,t||G.tint),k=1/f[7];c.drawImage(im,f[1]/m,f[2]/m,f[3]/m,f[4]/m,f[5],f[6],f[3]*k,f[4]*k);return true}
const at=(c,n,x,y,a,sx,sy)=>{c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!=null)c.scale(sx,sy==null?sx:sy);const ok=spr(c,n);c.restore();return ok};
/* a white picture in another colour, kept for next time */
const DYE={};
function dyed(n,col){const k=n+col;if(DYE[k])return DYE[k];const f=F[n],q=f&&S[f[0]];if(!q||!q.ok)return null;const o=DYE[k]=cvsOf(f[3],f[4]),g=o.getContext('2d');for(let i=0;i<6;i++)g.drawImage(q.im,f[1],f[2],f[3],f[4],0,0,f[3],f[4]);g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,f[3],f[4]);g.globalCompositeOperation='destination-in';g.drawImage(q.im,f[1],f[2],f[3],f[4],0,0,f[3],f[4]);return o}
/* ---------- light: soft round sprites, added on top so fire and magic really shine ---------- */
const LT={},rgb=h=>{if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16)};
function blob(col){let sp=LT[col];if(!sp){sp=LT[col]=cvsOf(96,96);const g=sp.getContext('2d'),q=rgb(col),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,'rgba('+q+',1)');r.addColorStop(.18,'rgba('+q+',.7)');r.addColorStop(.45,'rgba('+q+',.24)');r.addColorStop(.75,'rgba('+q+',.06)');r.addColorStop(1,'rgba('+q+',0)');g.fillStyle=r;g.fillRect(0,0,96,96)}return sp}
function light(c,x,y,r,col,a){const o=c.globalCompositeOperation,p=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=p*(a==null?1:a);c.drawImage(blob(col),x-r,y-r,r*2,r*2);c.globalCompositeOperation=o;c.globalAlpha=p}
function soft(c,x,y,rx,ry,col,a){const p=c.globalAlpha;c.globalAlpha=p*a;c.drawImage(blob(col),x-rx,y-ry,rx*2,ry*2);c.globalAlpha=p}
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
/* ---------- figures ---------- */
/* two bones from a to b; s says to which side the joint bends */
const J={x:0,y:0};
function joint(ax,ay,bx,by,l1,l2,s){const dx=bx-ax,dy=by-ay,d=cl(Math.hypot(dx,dy),Math.abs(l1-l2)+.2,l1+l2-.05),q=Math.atan2(dy,dx)+s*Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));J.x=ax+Math.cos(q)*l1;J.y=ay+Math.sin(q)*l1;return J}
function leg(c,P,hx,hy,ax,ay,shin,tilt){const j=joint(hx,hy,ax,ay,11.5,11.5,-1),kx=j.x,ky=j.y;at(c,P+'thigh',hx,hy,Math.atan2(ky-hy,kx-hx)-Math.PI/2);c.save();c.translate(kx,ky);c.rotate(Math.atan2(ay-ky,ax-kx)-Math.PI/2+(tilt||0));spr(c,P+'shin');if(shin)spr(c,'o_shin');c.restore()}
const BL=[21,21.5,20.5,24.5,21,21,21.5,23,22,22.5,22.5,24],BR=[0,1.5,5.5,2,5,2.5,3,4,4,4,4,5];
function arrow(c,x,y,ang,fl,cut){if(!has('arrow'))return false;c.save();c.translate(x,y);c.rotate(ang);
 if(cut){c.beginPath();c.rect(-40,-8,40-cut,16);c.clip()}
 spr(c,'arrow');const d=dyed('fletch',fl),f=F.fletch;if(d)c.drawImage(d,f[5],f[6],f[3]/f[7],f[4]/f[7]);c.restore();return true}
/* o: T time, wind, ar armour level, look, sc scarf or cape on, fl arrow colour, bow index, glow bow glow, sword, shield, ready */
function human(c,a,o){const L=o.look||'bandit',P=L+'_';if(!has(P+'head')||!has('arrow'))return false;
 const z=a.big,ko=a.dead,fl=a.flinch>0?a.flinch/.2:0,rec=a.rec>0?a.rec/.18:0,dr=a.draw||0,ph=a.off||0,T=o.T,AR=o.ar||0,px0=G.px;G.px=px0*z;
 const hero=o.player,plate=hero&&AR>=7&&L!=='knight',leather=hero&&AR>=1&&!plate&&L!=='knight',shin=hero&&AR>=5,brace=hero&&AR>=3?(AR>=7?'2':''):null,helm=hero&&AR>=9&&L!=='knight'&&L!=='viking';
 c.save();c.translate(a.x,a.y);
 if(!ko){const k=Math.max(.3,1+a.jy/150);c.save();if(a.rot)c.rotate(a.rot);soft(c,9*z,-a.jy+.6*z,34*k*z,6.4*k*z,'#100820',.62*k);soft(c,1*z,-a.jy+1*z,17*k*z,4.4*k*z,'#0c0618',.7*k);c.restore()}
 if(ko){c.translate(0,-32*z);c.rotate(a.rot);const q=1-.25*Math.min(1,a.deadT);c.scale(q,q);c.translate(0,32*z)}else if(a.spin){c.translate(0,-30*z);c.rotate(a.spin);c.translate(0,30*z)}else if(a.rot)c.rotate(a.rot);
 c.scale(z*a.face,z);if(fl&&!ko){c.rotate(-.12*fl);c.scale(1+.04*fl,1-.04*fl)}
 const la=a.face===1?a.ang:Math.PI-a.ang,ca=Math.cos(la),sa=Math.sin(la),br=ko?0:Math.sin(T*2.2+ph),wb=a.wb!=null?a.wb:a.walkT>0?1:0,walk=wb>.02,wp=a.wb!=null?a.wp:walk?a.walkT*11:0,air=a.jy<-1?Math.min(1,-a.jy/26):0,wl=cl((o.wind||0)*a.face/140,-1,1);
 const body=pass=>{
  /* legs */
  const AP=a.ap>0?a.ap:a.swing>0?1+Math.min(1,a.swing/.3):0,AM=a.am||0,wu=AP<=0?0:AP<1?sm(AP):AP<2?1-sm((AP-1)*2.2):0,hi=AP<=1?0:AP<2?1-Math.pow(1-(AP-1),3):1-sm(AP-2),st=1-wb;
  const bob=Math.abs(Math.sin(wp))*1.7*wb+br*.3*st+2.2*wu+1.6*hi,hy=-23.6+bob;
  let fx=mix(7.2+5.5*hi-2*wu,Math.cos(wp)*9.5+1.5,wb),fy=mix(-2.7,-2.7-Math.max(0,Math.sin(wp))*6.5,wb),nx=mix(-7.6-4*hi-2.5*wu,Math.cos(wp+Math.PI)*9.5+1.5,wb),ny=mix(-2.7,-2.7-Math.max(0,Math.sin(wp+Math.PI))*6.5,wb),tf=Math.max(0,-Math.cos(wp))*.4*wb,tn=Math.max(0,Math.cos(wp))*.4*wb+.3*hi*st;
  if(air){fx=mix(fx,6,air);fy-=8.5*air;nx=mix(nx,-9,air);ny-=5*air;tf=.35*air;tn=.6*air}
  if(ko){fx=4+Math.sin(T*9)*5;fy=-5;nx=-5+Math.cos(T*8)*5;ny=-4}
  if(!walk&&!air)nx-=1.5*dr;
  const lean=ko?-.12:.07*rec-.07*dr+(o.sword?.05:0)+.12*wb-.17*wu+.24*hi-(a.hr||0)*.34-la*.05;
  if(o.cape!==false&&F[P+'cape']){c.save();c.translate(0,hy);c.rotate(lean);c.translate(-2,-52-hy);const q=(wl<0?-wl*.62:-wl*.2)+.05*Math.sin(T*(2.4+4*Math.abs(wl))+ph)*(1+Math.abs(wl))+(walk?.22:0)+air*.25-.1*dr;c.rotate(q);c.transform(1,0,Math.sin(T*(3+5*Math.abs(wl))+ph+1)*.045*(1+1.5*Math.abs(wl)),1,0,0);c.translate(2,52);spr(c,P+'cape');c.restore()}
  c.save();if(!G.flat){c.globalAlpha*=1}leg(c,P,1.6,hy,fx,fy,shin,tf);c.restore();
  leg(c,P,-1.6,hy,nx,ny,shin,tn);
  c.save();c.translate(0,hy);c.rotate(lean);c.translate(0,-hy+br*.35);
  const k2=24+2.5*rec,hx=2+k2*ca,hyy=-48+k2*sa;
  if(!o.sword){/* far arm and bow */
   const dx=hx-4.5,dy=hyy+48.5;c.save();c.translate(4.5,-48.5);c.rotate(Math.atan2(dy,dx));c.scale(Math.hypot(dx,dy)/24,1);spr(c,P+'barm');if(brace!=null)spr(c,'o_barm'+brace);c.restore();
   const b=o.bow||0,sx=1+.62*dr,sy=1-.12*dr,pull=7+17*dr,vib=rec?Math.sin(T*95)*2.6*rec:0,tx=(-7.5+BR[b])*sx,tz=BL[b]*sy;
   if(!pass&&o.glow)light(c,hx,hyy,30,o.glow,.55);
   c.save();c.translate(hx,hyy);c.rotate(la);c.save();c.scale(sx,sy);spr(c,'bow'+b);c.restore();
   c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(tx,-tz);c.lineTo(-pull,vib);c.lineTo(tx,tz);c.strokeStyle='rgba(30,16,40,.55)';c.lineWidth=1.5;c.stroke();c.strokeStyle='#fffaf0';c.lineWidth=.8;c.stroke();
   if(a.nock&&!ko){arrow(c,34-pull,0,0,o.fl||'#fff');if(o.ready&&!pass){light(c,34-pull,0,9+2*Math.sin(T*18),'#ffe9a0',.95)}}c.restore()}
  else if(o.shield){/* far arm with a shield */
   const X=13-5*hi+3*wu,Y=-37+br*.4;c.save();c.translate(4.5,-48.5);c.rotate(Math.atan2(Y+48.5,X-4.5));c.scale(Math.hypot(X-4.5,Y+48.5)/24,1);spr(c,P+'barm');c.restore()}
  else{const X=15,Y=-34;c.save();c.translate(4.5,-48.5);c.rotate(Math.atan2(Y+48.5,X-4.5));c.scale(Math.hypot(X-4.5,Y+48.5)/24,1);spr(c,P+'barm');c.restore()}
  spr(c,P+'torso');if(plate)spr(c,'o_plate');else if(leather)spr(c,'o_leather');
  /* head looks where the arrow goes */
  c.save();c.translate(0,-55);c.rotate(cl(o.sword?0:la*.36,-.5,.42)+(fl?-.16*fl:0)+(ko?.25:0)+.02*Math.sin(T*1.3+ph));c.translate(0,55);const bl=!ko&&!fl&&(T*.9+ph*.13+9)%4<.11;spr(c,(ko||fl>.25||bl)&&has(P+'headx')?P+'headx':P+'head');if(helm){spr(c,'o_helm');if(AR>=10)spr(c,'o_plume')}c.restore();
  if(o.sword&&o.shield)at(c,'shield2',14-5*hi+3*wu+(a.bk||0)*5,-36+br*.4,-.12*(a.bk||0),1);
  /* near arm: pulls the string, or swings the sword */
  let X,Y,ex,ey;const SX=-5,SY=-49.5;
  if(o.sword){const K0=[-1.05+Math.sin(T*3+ph)*.07+Math.sin(wp)*.16*wb,17,-1.3+Math.sin(wp)*.2*wb],K=[[[-2.75,17,-3.35],[.85,21,1.45]],[[1.25,16,2.05],[-1.95,20,-2.45]],[[2.7,9,-.06],[.0,25,.02]]][AM]||[];
   const kf=(A,B,q)=>[mix(A[0],B[0],q),mix(A[1],B[1],q),mix(A[2],B[2],q)],e3=q=>1-Math.pow(1-q,3);let k0;if(AP<=0||AP>=3)k0=K0;else if(AP<1)k0=kf(K0,K[0],sm(AP));else if(AP<2)k0=kf(K[0],K[1],e3(AP-1));else k0=kf(K[1],K0,sm(AP-2));
   const th=k0[0],R=k0[1],sa2=k0[2];X=SX+Math.cos(th)*R;Y=SY+Math.sin(th)*R+3;const j=joint(SX,SY,X,Y,13,13,1);ex=j.x;ey=j.y;
   const sw=o.sw||(o.big?'sword2':'sword'),big=/[3-6]$/.test(sw)?48:42,tc=o.trail||'215,235,255',v=AP>1&&AP<2.25?AP-1:0;
   /* the sword leaves a clean crescent behind it */
   if(v>0&&!pass){const fade=v<1?1:1-(v-1)*4;c.save();c.globalCompositeOperation='lighter';if(AM===2){const L=30+34*Math.min(1,v*1.6);for(const[w,al,q]of[[9,.35,1],[4,.7,.8],[1.6,1,.6]]){c.strokeStyle=w<2?'rgba(255,255,255,'+al*fade+')':'rgba('+tc+','+al*fade+')';c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(X+20-L*q,Y);c.lineTo(X+big-4,Y);c.stroke()}}
    else{c.translate(SX,SY+3);const d=AM===1?-1:1,t1=sa2,L=Math.min(2.7,Math.abs(sa2-K[0][2])*.9)+.05,r1=big+12,n=14;for(const[ro,ri,al,col]of[[r1,r1*.46,.5,tc],[r1-2,r1*.74,.75,'255,255,255']]){c.beginPath();for(let i=0;i<=n;i++){const q=i/n,an=t1-d*L*q;c.lineTo(Math.cos(an)*ro,Math.sin(an)*ro)}for(let i=n;i>=0;i--){const q=i/n,an=t1-d*L*q,r=mix(ri,ro,Math.pow(q,.8));c.lineTo(Math.cos(an)*r,Math.sin(an)*r)}c.closePath();c.fillStyle='rgba('+col+','+al*fade*(.55+.45*(1-Math.min(1,v)))+')';c.fill()}}c.restore()}
   if(o.sglow&&!pass)light(c,X+Math.cos(sa2)*22,Y+Math.sin(sa2)*22,30,o.sglow,.55);
   at(c,sw,X,Y,sa2)}
  else{const q=sm(dr),vib=rec?-6*rec:0;X=hx-ca*(7+17*dr)+vib;Y=hyy-sa*(7+17*dr);if(!pass)a.hw=(a.hw||0)+((ko||(!a.nock&&dr<.05)?1:0)-(a.hw||0))*.24;const w=a.hw||0;X=mix(X,ko?-15:-7,w);Y=mix(Y,ko?-63:-27.5,w);
   ex=mix((SX+X)/2-3,X-15*ca,q);ey=mix((SY+Y)/2+8,Y-15*sa+1.5,q);if(w>.02){const j=joint(SX,SY,X,Y,13,13,ko?-1:1);ex=mix(ex,j.x,w);ey=mix(ey,j.y,w)}}
  c.save();c.translate(SX,SY);c.rotate(Math.atan2(ey-SY,ex-SX));c.scale(Math.max(.55,Math.hypot(ex-SX,ey-SY)/13),1);spr(c,P+'uarm');c.restore();
  c.save();c.translate(ex,ey);c.rotate(Math.atan2(Y-ey,X-ex));c.scale(Math.max(.6,Math.hypot(X-ex,Y-ey)/13),1);spr(c,P+'farm');if(brace!=null)spr(c,'o_farm'+brace);c.restore();
  c.restore()};
 body(0);
 if(fl&&!ko&&!o.still){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.75*fl;body(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 c.restore();G.px=px0;return true}
function wizard(c,a,o){const v=a.king?'k':a.ally?'a':'n',P='wz_'+v+'_';if(!has(P+'body'))return false;const z=a.big,T=o.T,hv=a.dead?0:Math.sin(T*2)*4,cast=a.cast>0,px0=G.px,fl=a.flinch>0?a.flinch/.2:0,col=a.king?'#ffc840':a.ally?'#5ab8ff':'#b070ff';G.px=px0*z;
 c.save();c.translate(a.x+(fl?Math.sin(a.flinch*90)*1.6:0),a.y);if(!a.dead)soft(c,0,1,26*z,6*z,'#140a28',.55);c.translate(0,hv);c.rotate(a.rot);c.scale(z*a.face,z);
 if(!a.dead)light(c,0,-6,34,col,.22+.06*Math.sin(T*3));
 const body=p=>{c.save();c.transform(1,0,Math.sin(T*1.7)*.02,1,0,0);spr(c,P+'body');c.restore();c.save();c.translate(16,-48.4+(cast?-5:0));c.rotate(cast?.1:.03*Math.sin(T*1.6));spr(c,P+'staff');if(!p){light(c,0,-42.6,cast?40:22,cast?'#ff9cf0':col,cast?1:.75);if(cast)light(c,0,-42.6,16,'#ffffff',.9);for(let i=0;i<5;i++){const q=T*(cast?5:1.8)+i*1.257,r=cast?14:9;light(c,Math.cos(q)*r,-42.6+Math.sin(q)*r*.7,3.4,cast?'#ffd6ff':'#ffffff',.8)}}c.restore()};
 body(0);if(fl){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.7*fl;body(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 c.restore();G.px=px0;return true}
/* wings beat through six poses and back; the small extra turn hides the steps between them */
function flap(T,sp){const k=((T*sp)%1+1)%1*10,i=k<5?k:10-k,n=Math.round(i);return[cl(n,0,5),i-n]}
function dragon(c,a,o){const v=o.v||'red',P='dr_'+v+'_';if(!has(P+'body'))return false;const z=a.big,T=o.T+(o.ph||0),cast=a.cast>0,px0=G.px,fl=a.flinch>0?a.flinch/.2:0,[w,d]=flap(T,o.sp||.85),up=Math.sin((T*(o.sp||.85))*6.283)*2.2;G.px=px0*z;
 c.save();c.translate(a.x+(fl?Math.sin(a.flinch*90)*2:0),a.y+up*z);c.rotate(a.rot);c.scale(z*a.face,z);
 const all=p=>{c.save();c.translate(7,-2);c.translate(0,-52);c.rotate(-d*.16);c.translate(0,52);spr(c,P+'f'+w);c.restore();spr(c,P+'body');
  c.save();c.translate(14,-48);c.rotate(.05*Math.sin(T*1.8)+(cast?-.12:0));c.translate(-14,48);spr(c,P+(cast&&F[P+'heado']?'heado':'head'));if(cast&&!p){light(c,49,-56,30,o.fire||'#ff8a1f',1);light(c,49,-56,12,'#fff3c0',1)}c.restore();
  c.save();c.translate(0,-52);c.rotate(-d*.16);c.translate(0,52);spr(c,P+'w'+w);c.restore()};
 all(0);if(fl){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.6*fl;all(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 c.restore();G.px=px0;return true}
function monster(c,a,o){const v=a.ice?'frost':'magma',P='mo_'+v+'_';if(!has(P+'body'))return false;const z=a.big,T=o.T,br=1+Math.sin(T*2)*.014,cast=a.cast>0,rock=cast&&a.atkT==='rock',breath=cast&&!rock,px0=G.px,fl=a.flinch>0?a.flinch/.2:0,hot=a.ice?'#7fe0ff':'#ff7a1a';G.px=px0*z;
 a.gUp=(a.gUp||0)+((rock?1:0)-(a.gUp||0))*.2;const u=sm(a.gUp);
 c.save();c.translate(a.x+(fl?Math.sin(a.flinch*90)*2:0),a.y);if(!a.dead)soft(c,0,2,56*z,12*z,'#140a28',.7);c.rotate(a.rot);c.scale(z*a.face,z*br);
 const sw=.07*Math.sin(T*1.9),all=p=>{c.save();c.translate(14.6,-99);c.rotate((-.34-sw)*(1-u)-2.55*u+(breath?.3:0));spr(c,P+'far');c.restore();c.save();if(breath){c.translate(0,-30);c.rotate(.07);c.translate(0,30)}spr(c,P+'body');
   if(!p){light(c,4,-66,46+4*Math.sin(T*3),hot,.38);for(const [e,f,q] of [[25,-111.3,1],[31.4,-112.2,.7]]){light(c,e,f,11*q,a.ice?'#4ac8ff':'#ffb020',.9);c.fillStyle=a.ice?'#ffffff':'#fff6b0';c.beginPath();c.ellipse(e,f,3*q,1.5,.18,0,7);c.fill();c.fillStyle='rgba(16,6,30,.85)';c.beginPath();c.moveTo(e-4.4*q,f-3);c.lineTo(e+3.6*q,f-.9);c.lineTo(e+3.6*q,f-3);c.closePath();c.fill()}if(breath){light(c,31,-103,34,hot,.9);light(c,31,-103,13,'#fff3c0',.9)}}c.restore();
   if(rock&&!p){const by=mix(-60,-172,u);light(c,24,by,40,hot,.55);at(c,'boulder'+(a.ice?1:0),24,by,T*.6,1.25)}
   c.save();c.translate(-16.4,-99);c.rotate((.3+sw)*(1-u)-2.62*u+(breath?.25:0));spr(c,P+'arm');c.restore()};
 all(0);if(fl){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.55*fl;all(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 if(!a.dead)for(let i=0;i<(a.ice?4:5);i++){const k=(T*.55+i*.23)%1;light(c,-26+i*13+Math.sin(T*2+i)*5,a.ice?-100+k*96:-30-k*96,2.6+2*(1-k),a.ice?'#dff6ff':'#ffb050',(1-k)*.9)}
 c.restore();G.px=px0;return true}
/* pets: k key, tk template kind, s size, fl flap time, gl glow */
const BZ={sparrow:1,falcon:1.4,eagle:1.7,phoenix:1.5,thunder:1.6,raven:1.5,parrot:1.3,hummer:.85,griffin:2,stormcrow:1.7,sunbird:2.3,phoenixk:2};
function pet(c,p,o){const k=o.k,T=o.T;let n='pet_'+k+'_0',tilt=0,bz=BZ[k],hop=0;if(!has(n))return false;
 const fly=bz||o.tk==='bat'||o.tk==='dragon'||k==='owl';
 if(fly){const [w]=flap(T,bz?(k==='hummer'?6:k==='eagle'||k==='griffin'||bz>1.8?1.5:2.6):k==='owl'?1.7:o.tk==='bat'?2.2:1.35);const q=cl(Math.round(w*.8),0,4);if(F['pet_'+k+'_'+q])n='pet_'+k+'_'+q}
 else if(o.tk==='bee')n='pet_'+k+'_'+((T*22|0)&1);
 else if(o.tk==='ghost')tilt=.08*Math.sin(T*2);else hop=o.move?Math.abs(Math.sin(T*9))*4:0;
 const z=(o.s||1)*1.45*(o.mega?1.3:1)*(bz||1),px0=G.px;G.px=px0*z;c.save();c.translate(p.x,p.y-hop);
 if(!fly&&o.tk!=='bee'&&o.tk!=='ghost'&&!o.noShadow)soft(c,0,hop+1,13*z,3.4*z,'#140a28',.5);
 if(o.gl)light(c,0,fly||o.tk==='bee'||o.tk==='ghost'?0:-9*z,24*z,o.gl,.42+.08*Math.sin(T*4));if(o.halo)light(c,0,-6*z,32*z,o.halo,.5);
 c.scale(z*o.face,z);if(tilt)c.rotate(tilt);if(!fly&&o.tk!=='bee'&&o.tk!=='ghost'){const q=1+.022*Math.sin(T*3);c.scale(1/q,q)}spr(c,n);c.restore();G.px=px0;return true}
/* ---------- rocks, wall, portal ---------- */
const IW={g0:150,g1:116,g2:116,g3:180,l0:150,l1:116,l2:180,i0:150,i1:116,i2:205,c0:150,c1:116,c2:200,gp:520},ISH=['isl_g','isl_l','isl_i','isl_c'];
function islKey(w,ty,seed){if(w>400)return'gp';const s=seed%2;if(ty===1)return w>164?'l2':w<134?'l1':'l0';if(ty===2)return w>164?'i2':w<134?'i1':'i0';if(ty===3)return w>164?'c2':w<134?'c1':'c0';return w>164?'g3':seed===4242||w>=134&&s?'g0':s?'g1':'g2'}
function island(c,X,Y,w,ty,seed){const k=islKey(w,ty,seed),n='isl_'+k;if(!has(n))return false;const q=w/IW[k],sy=(1+q)/2,px0=G.px;G.px=px0*q;c.save();c.translate(X,Y+4);c.scale(q*(k!=='gp'&&seed!==4242&&(seed>>1)%2&&k!=='g0'?-1:1),sy);spr(c,n);c.restore();G.px=px0;return true}
function wall(c,X0,Y,T){if(!has('wall'))return false;c.save();c.translate(X0,Y+232);spr(c,'wall');c.restore();return true}
function ground(c,x0,x1,Y){const f=F.ground;if(!f||!has('ground'))return false;const w=f[3]/f[7]-.6,q=S[f[0]],r=f[7]/G.px,l=r>4.3?2:r>2.15?1:0,m=1<<l,im=level(q,l,G.tint);for(let i=Math.floor(x0/w);i*w<x1;i++){c.save();c.translate(i*w,Y);if(i&1){c.translate(w,0);c.scale(-1,1)}c.drawImage(im,f[1]/m,f[2]/m,f[3]/m,f[4]/m,-.3,f[6],w+.6,f[4]/f[7]);c.restore()}return true}
let VX=null;function vortex(){if(VX)return VX;const n=220,o=VX=cvsOf(n,n),g=o.getContext('2d'),d=g.createImageData(n,n),p=d.data;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x-n/2+.5)/(n/2),v=(y-n/2+.5)/(n/2),r=Math.hypot(u,v),a=Math.atan2(v,u),i=(y*n+x)*4;if(r>1)continue;const s=.5+.5*Math.sin(a*3+7.5*Math.log(r+.05)),s2=.5+.5*Math.sin(a*5+11*Math.log(r+.09)+1.3),w=Math.pow(s,2.2)*.8+Math.pow(s2,4)*.5,co=Math.exp(-r*r*9),ed=1-Math.pow(r,6),q=w*(.35+.65*(1-r));p[i]=Math.min(255,38+q*190+co*230);p[i+1]=Math.min(255,10+q*q*150+co*190);p[i+2]=Math.min(255,92+q*190+co*200);p[i+3]=255*Math.min(1,ed*1.6)}g.putImageData(d,0,0);return o}
function portal(c,X,Y,T,k){if(!has('gate'))return false;k=k||1;const o=c.globalCompositeOperation,px0=G.px,im=vortex();c.save();c.translate(X,Y);c.scale(k,k);G.px=px0*k;light(c,0,-70,118,'#8c50ff',.7+.1*Math.sin(T*2.3));
 c.save();c.translate(0,-70);c.scale(1,1.78);c.beginPath();c.arc(0,0,33,0,7);c.clip();c.save();c.rotate(-T*1.1);c.drawImage(im,-35,-35,70,70);c.restore();c.globalCompositeOperation='lighter';c.globalAlpha=.5;c.rotate(-T*2.3+1);const q=27+2*Math.sin(T*3);c.drawImage(im,-q,-q,q*2,q*2);c.restore();c.globalCompositeOperation=o;
 spr(c,'gate');light(c,0,-70,40,'#f0dcff',.6+.16*Math.sin(T*3));for(let i=0;i<14;i++){const q=(T*.32+i/14)%1,a=i*2.4+T*.6,r=70-52*q;light(c,Math.cos(a)*r*.66,-70+Math.sin(a)*r*1.25,1+3.4*q,i&1?'#e0b0ff':'#ffffff',Math.sin(q*3.14))}
 c.restore();G.px=px0;return true}
/* a live flame: three soft tongues, added together */
function flame(c,x,y,h,T,cold){const f=.85+Math.sin(T*13+x)*.1+Math.sin(T*7.3+x*.7)*.08,A=cold?['#2a7aff','#7fe0ff','#ffffff']:['#ff5a14','#ffb030','#fff3c0'];c.save();c.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const w=h*(.34-.09*i),H=h*(1-.24*i)*f,s=Math.sin(T*9+x+i)*h*.07;c.globalAlpha=.8;c.drawImage(blob(A[i]),x-w+s*.4,y-H,w*2,H*1.25)}c.restore();light(c,x,y-h*.35,h*2.3,A[0],.3*f)}
/* ---------- skies ---------- */
const SKY={};
function sky(n,cb){let q=SKY[n];if(!q){q=SKY[n]={im:new Image(),ok:false,bad:false,cbs:[]};const e=ok=>()=>{q.ok=ok;q.bad=!ok;const l=q.cbs;q.cbs=[];for(const f of l)f(ok)};q.im.onload=()=>{const d=q.im.decode?q.im.decode():null;if(d&&d.then)d.then(e(true),e(true));else e(true)()};q.im.onerror=e(false);q.im.src=window.__ART['sky_'+n+'.webp']||DIR+'sky_'+n+'.webp'}if(cb){if(q.ok||q.bad)cb(q.ok);else q.cbs.push(cb)}return q.ok?q.im:null}
/* clouds that drift: one lit picture and one shape, dyed with the colours of the sky */
const PF={};
function puff(i,c0,c1){const k=i+c0+c1;if(PF[k]!==undefined)return PF[k];const n=i===9?'mist':'puff'+i,a=sheet(n+'_a'),l=sheet(n+'_l');if(!a.ok||!l.ok)return null;const W=a.im.naturalWidth,H=a.im.naturalHeight,o=cvsOf(W,H),g=o.getContext('2d'),t=cvsOf(W,H),h=t.getContext('2d');g.drawImage(a.im,0,0);g.globalCompositeOperation='source-in';g.fillStyle=c1;g.fillRect(0,0,W,H);h.drawImage(l.im,0,0);h.globalCompositeOperation='source-in';h.fillStyle=c0;h.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';g.drawImage(t,0,0);t.width=0;return PF[k]=o}
function dropPuffs(){for(const k in PF){PF[k].width=0;delete PF[k]}}
/* a picture for the menus, cut from the icon sheet */
function pic(n,px,cls){const f=F['ic_'+n];if(!f)return'';const [W,H]=window.SKY_SIZE.icons,k=px/f[3];return'<i class="pic '+(cls||'')+'" style="width:'+px+'px;height:'+px+'px;background-image:url('+(window.__ART['icons.webp']||DIR+'icons.webp')+');background-size:'+(W*k).toFixed(1)+'px '+(H*k).toFixed(1)+'px'+';background-position:'+(-f[1]*k).toFixed(1)+'px '+(-f[2]*k).toFixed(1)+'px"></i>'}
return Object.assign(G,{F,S,sheet,need,ready,has,spr,at,dyed,light,soft,blob,human,wizard,dragon,monster,pet,arrow,island,wall,ground,portal,flame,sky,puff,dropPuffs,pic,cvsOf,rgb,sm,ISH})})();

