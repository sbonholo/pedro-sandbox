import {T as THREE,F,Dp,Pool,makeWorld} from './scene.js';
import {LM,landmark,cut,glowAt,GLOW} from './landmarks.js';
import {IC,dump} from './px.js';
import {THUMB} from './plans.js';
import {block} from './pieces.js';
import {place as scenery,airOf,fieldOf} from './scenery.js';
const $=i=>document.getElementById(i);
const T={pt:{title:'Monumundo',loc:'Localização',drag:'Arraste para mover',turn:'Toque para girar',soft:'Puxe para descer',aim:'Leve até o alvo',drop:'Deslize rápido: solta',tap:'Toque para tampar',crown:'Toque para soltar',perfect:'Perfeito!',good:'Boa!',waste:'Sobra vira entulho',over:'Encheu, a obra para!',world:'Mundo',shop:'Loja',ranking:'Ranking',full:'Caçamba cheia!',dumpq:'Caçamba',empty:'Esvaziar',buy:'Comprar moedas',broke:'Acabaram as moedas',brokep:'Compre moedas para tampar os buracos.',use:'Moedas esvaziam a caçamba e tampam buracos. Você ganha mais no fim de cada obra.',free:'Versão de teste: nada é cobrado.',again:'Reiniciar',works:'obras',next:'Próxima',play:'Jogar',cont:'Continuar',pause:'Pausa',snd:'Som',home:'Início',help:'Ajuda',langc:'Idioma',fresh:'Novo jogo',freshq:'Começar do zero?',fresht:'Apaga moedas e estrelas deste aparelho.',yes:'Apagar tudo',back:'Voltar',pcs:'peças',combo:'Combo',rec:'Recorde!',max:'Máx',save:'Salvar',name:'Seu nome',me:'Eu',local:'Aparelho',global:'Online',none:'Jogue a primeira!',fail:'Sem conexão com o ranking.',load:'...',err:'Algo falhou. Recarregue; está tudo salvo.',nogl:'Atualize o navegador para ver o 3D.'},
en:{title:'Monumundo',loc:'Location',drag:'Drag to move',turn:'Tap to rotate',soft:'Pull down to lower',aim:'Take it to the target',drop:'Flick down to drop',tap:'Tap to fill the gap',crown:'Tap to let go',perfect:'Perfect!',good:'Nice!',waste:'Leftovers become rubble',over:'Full? Work stops!',world:'World',shop:'Shop',ranking:'Ranking',full:'Dumpster full!',dumpq:'Dumpster',empty:'Empty it',buy:'Buy coins',broke:'Out of coins',brokep:'Buy coins to fill the gaps.',use:'Coins empty the dumpster and fill gaps. You earn more at the end of each work.',free:'Test version: nothing is charged.',again:'Restart',works:'built',next:'Next',play:'Play',cont:'Continue',pause:'Pause',snd:'Sound',home:'Home',help:'Help',langc:'Language',fresh:'New game',freshq:'Start from zero?',fresht:'Erases coins and stars on this device.',yes:'Erase all',back:'Back',pcs:'pieces',combo:'Combo',rec:'New record!',max:'Max',save:'Save',name:'Your name',me:'Me',local:'Device',global:'Online',none:'Play the first one!',fail:'Ranking is offline.',load:'...',err:'Something failed. Reload; all is saved.',nogl:'Update your browser to see the 3D.'}};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('arranha.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('arranha.'+k,JSON.stringify(v))}catch{}}};
let lang=store.get('lang',(navigator.language||'pt').startsWith('pt')?'pt':'en'),snd=store.get('snd',true);
const t=k=>T[lang][k],L_=()=>lang==='pt'?0:1,num=n=>Math.round(n).toLocaleString(lang),clamp=(a,b,c)=>Math.max(a,Math.min(b,c));
/* ---- player ---- */
const GAP=5,EMPTY=30,LAST=LM.length-1,PACKS=[[100,'R$ 4,90','US$ 0.99'],[300,'R$ 9,90','US$ 1.99'],[1000,'R$ 24,90','US$ 4.99']];
const NEW=()=>({coins:60,best:{},n:0,hint:{}});
const S=Object.assign({...NEW(),d:1},store.get('me5')||(()=>{const o=store.get('save4');return o?.v===4?{coins:20+Math.min(200,(o.cash||0)*3)}:{}})());
S.n=Math.min(LAST,Math.max(S.n,...LM.map((l,i)=>S.best[l.id]?i+1:0)));
if(S.hint.drop&&Object.keys(S.best).length)S.hint.turn=1;
const keep=()=>store.set('me5',S);
const P={i4:['####'],i3:['###'],o:['##','##'],i2:['##'],v:['#.','##'],s:['.##','##.'],z:['##.','.##'],l:['#..','###'],j:['..#','###'],t:['.#.','###'],i1:['#'],u:['#.#','###'],w:['#..','##.','.##'],l5:['#...','####'],p5:['##.','###'],t5:['###','.#.','.#.']};
const WT={i4:2,i3:3.8,o:2.6,i2:1.7,v:3.8,s:1.6,z:1.6,l:2.6,j:2.6,t:2.6,i1:.22,u:1,w:1,l5:1,p5:1.3,t5:1},BIG=['u','w','l5','p5','t5'],KEYS=Object.keys(P),ROT={o:1,i1:1,i4:2,i3:2,i2:2,s:2,z:2};
let junk=[],winH=0,gust=null,calm=9000,G=null,mode='home',paused=false,world,stat,blocks,pg,VW,VH,ppu=30,dpr=1,OX;

/* ---- the grid: harder levels cut the same landmark into smaller cells, like a jigsaw ---- */
let W=12,U=1,V=1,PLAN=[],FD=2,ZONE=4,ARCH=false;
function cutPlan(i,d){const p=LM[i].plan,w=[14,17,20][d],u=12/w,n=Math.round(p.length/u),v=p.length/n;return{w,u,v,fd:Math.round(2.3/v),plan:Array.from({length:n},(_,l)=>{const r=p[Math.min(p.length-1,Math.floor((l+.5)*v))];return Array.from({length:w},(_,c)=>r[Math.floor((c+.5)*u)]).join('')})}}
function setGrid(i,d){const q=cutPlan(i,d);W=q.w;U=q.u;V=q.v;PLAN=q.plan;FD=q.fd;ZONE=4+(d>1);ARCH=PLAN.some((r,l)=>[...r].some((x,c)=>x!=='#'&&PLAN.slice(l+1).some(z=>z[c]==='#')))}
const est=(i,d)=>{const q=cutPlan(i,d);return Math.round((q.plan.join('').split('#').length-1+q.fd*q.w)/3.55/5)*5};
const wx=c=>c*U-6,cx=c=>(c+.5)*U-6,wy=l=>l*V;

/* ---- rules ---- */
const lm=()=>LM[G.i],hardness=()=>G.i/LAST*11,L0=()=>-FD,L1=()=>PLAN.length;
const inPlan=(l,c)=>l<0?l>=-FD:PLAN[l]?.[c]==='#';
const at=(g,l,c)=>g.g[l+FD]?.[c]||0;
const need=(g,l,c)=>l>=-FD&&l<PLAN.length&&inPlan(l,c)&&!at(g,l,c);
const rowDone=(g,l)=>{for(let c=0;c<W;c++)if(need(g,l,c))return false;return true};
/* timber centring stands under anything that has to be built over an opening */
const prop=(g,l,c)=>{if(l<0||inPlan(l,c)||!rowDone(g,-1))return false;for(let k=0;k<l;k++)if(need(g,k,c))return false;for(let k=l+1;k<L1();k++)if(inPlan(k,c))return true;return false};
const baseOf=g=>{let l=L0();while(l<L1()&&rowDone(g,l))l++;return l};
const zoneTop=g=>{const b=baseOf(g);return b<0&&ARCH?0:Math.min(L1(),b+ZONE)};
function count(g){let a=0,b=0;for(let l=L0();l<L1();l++)for(let c=0;c<W;c++)if(inPlan(l,c)){b++;if(at(g,l,c))a++}return[a,b]}
function faults(g){const o=[];for(let c=0;c<W;c++){let up=false;for(let l=L1()-1;l>=L0();l--)if(at(g,l,c))up=true;else if(up&&need(g,l,c))o.push([c,l])}return o.sort((a,b)=>a[1]-b[1]||a[0]-b[0])}
const solid=(g,l,c)=>l<L0()||!!at(g,l,c)||prop(g,l,c);
const shape=k=>P[k].map(r=>[...r].map(c=>c==='#'?1:0)),turn=s=>s[0].map((_,c)=>s.map(r=>r[c]).reverse());
function hits(g,s,x,y){for(let r=0;r<s.length;r++)for(let c=0;c<s[r].length;c++)if(s[r][c]){const X=x+c;if(X<0||X>=W||solid(g,y+s.length-1-r,X))return true}return false}
const each=(s,x,y,f)=>s.forEach((r,i)=>r.forEach((v,j)=>{if(v)f(x+j,y+s.length-1-i,i,j)}));
/* highest solid level of every column, timber included */
function tops(g){const fd=rowDone(g,-1);return Array.from({length:W},(_,c)=>{let hi=-1,lo=1e9;for(let l=0;l<L1();l++)if(inPlan(l,c)){hi=l;if(lo>1e8&&!at(g,l,c))lo=l}for(let l=L1()-1;l>=L0();l--){if(at(g,l,c))return l;if(l>=0&&fd&&l<hi&&l<lo&&!inPlan(l,c))return l}return L0()-1})}
function judge(g,s,x,y,z=zoneTop(g)){let w=0,ok=[];each(s,x,y,(c,l)=>{if(l<z&&need(g,l,c))ok.push([c,l]);else w++});let h=0;for(const[c,l]of ok){let k=l-1;while(need(g,k,c)&&!ok.some(q=>q[0]===c&&q[1]===k)){h++;k--}}return{w,h,ok}}
function places(g,k,tp=tops(g),z=zoneTop(g)){const o=[];let s=shape(k);for(let r=0;r<(ROT[k]||4);r++){const n=s.length,m=s[0].length,low=[];for(let c=0;c<m;c++){let q=n-1;while(!s[q][c])q--;low.push(n-1-q)}for(let x=0;x<=W-m;x++){let y=L0();for(let c=0;c<m;c++)y=Math.max(y,tp[x+c]+1-low[c]);o.push({s,x,y,...judge(g,s,x,y,z)})}s=turn(s)}return o}
const rate=p=>p.w*40+p.h*20+p.y*.4;
/* easy: every piece fits somewhere; then bigger shapes and, now and then, an awkward one */
function order(g,no=[]){const L=[],h=hardness(),d=g.d,odd=Math.random()<[0,clamp(0,.2,(h-3)*.025),clamp(.03,.3,.03+h*.024)][d],big=d>0&&h>=(d>1?1:4),tp=tops(g),z=zoneTop(g);
 for(const k of KEYS){const B=BIG.includes(k);if(B&&!big)continue;const ps=places(g,k,tp,z),q=ps.filter(p=>!p.w&&!p.h).length,w=WT[k]*(B?.3+h*.06:1)*(no.includes(k)?.25:1);if(odd){if(!q&&ps.some(p=>p.w+p.h===1))L.push([k,w])}else if(q)L.push([k,w*(q>1?1:.7)])}
 if(!L.length)return odd?order({...g,d:0},no):'i1';let r=Math.random()*L.reduce((a,b)=>a+b[1],0);for(const[k,w]of L)if((r-=w)<0)return k;return L[0][0]}
function after(g,k){const b=places(g,k).sort((a,b)=>rate(a)-rate(b))[0],n={...g,g:g.g.map(r=>[...r])};for(const[c,l]of b.ok)n.g[l+FD][c]=1;return n}

/* ---- state read every frame, renewed when a cell changes ---- */
let BASE=0,FL=[],CNT=[0,1];function sync(){BASE=baseOf(G);FL=faults(G);CNT=count(G);dirty=true}
let fall,lockT,resets,drop,wait,rep,jobs,glow=[],bits=[],pops=[],fly=[],fw=[],shake=0,cam={},vis={x:0,y:0,r:0},hook={x:0,y:8},light=0,tm=0,dirty=true,tick=0,fin=0,crown=null,hint=null,lean=0,purse=S.coins,moved=0,span=20,aim=null,swing=0;
const live=()=>mode==='play'&&!paused&&!drop&&!crown&&G?.a;
const hit=(a,dx=0,dy=0,s=a.s)=>hits(G,s,a.x+dx,a.y+dy);
const mult=()=>Math.min(5,1+Math.floor(G.combo/3));
const cap=()=>G?Math.round(CNT[1]*[.24,.17,.13][G.d])+4:0;
/* time from crane to site: a little shorter at every new site, and as each one rises */
const speed=()=>Math.max(42,[13500,11500,9500][G.d]*Math.pow(.905,hardness())*(1-.35*CNT[0]/CNT[1])/Math.max(8,span));
function begin(i,d=S.d){setGrid(i,d);G={v:8,id:LM[i].id,i,d,ws:0,fx:0,w:0,sc:0,combo:0,got:0,pn:0,a:null,nx:null,rev:0};G.g=Array.from({length:L1()+FD},()=>Array(W).fill(0));start()}
function start(){setGrid(G.i,G.d);sync();junk=[];document.body.classList.remove('tut');Object.assign(job,{x:0,to:0,mood:0,sad:0,b:undefined});gust=null;calm=9000;drop=rep=crown=null;jobs=[];wait=0;glow=[];bits=[];pops=[];fly=[];lean=0;paused=false;mode='play';hint=null;setModel(G.i);fin=finTo();show('game');hud();setPlace(G.i,false);
 if(CNT[0]>=CNT[1])return raise();spawn()}
const place=a=>{vis={x:a.x,y:a.y+1.1,r:0}};
/* pieces leave from just under the crane, wherever the camera has it */
function mk(k){const s=shape(k),y=Math.floor((frameAt().jy-2.7)/V)-s.length;return{k,s,x:(W-s[0].length)>>1,y}}
const openCell=g=>{const z=zoneTop(g),F_=new Set(FL.map(q=>q.join()));for(let l=BASE;l<z;l++)for(let c=0;c<W;c++)if(need(g,l,c)&&!F_.has(c+','+l))return true;return false};
function spawn(){if(mode!=='play')return;if(!openCell(G)){G.a=null;wait=1;return}wait=0;const new_=!S.hint.drop&&!G.pn,k=new_?'o':G.nx||order(G);G.a=mk(k);G.nx=new_&&!S.hint.turn?'i3':order(after(G,k),[k]);fall=lockT=resets=0;span=G.a.y-BASE;place(G.a);drawNext();if(!hint){if(!S.hint.drop)teach();else if(!S.hint.turn&&ROT[k]!==1)setHint('turn')}save()}
/* ---- lessons: each move is asked for once, while the piece waits ---- */
/* the first piece is a square, so its shape never matters; turning is taught with the second one */
const STEPS=['drag','soft','aim','drop','turn'];
function teach(){moved=0;const o_=cellsOf(G.a.s,0,0),L=places(G,G.a.k).filter(p=>cellsOf(p.s,0,0)===o_);aim=L.filter(p=>!p.w&&!p.h).sort((a,b)=>a.y-b.y||Math.abs(b.x-W/2)-Math.abs(a.x-W/2))[0]||L.sort((a,b)=>rate(a)-rate(b))[0];setHint('drag')}
const cellsOf=(s,x,y)=>{const o=[];each(s,x,y,(c,l)=>o.push(c+','+l));return o.sort().join(';')};
const onAim=()=>aim&&G.a&&cellsOf(G.a.s,G.a.x,G.a.y-ghost())===cellsOf(aim.s,aim.x,aim.y);
function setHint(k){hint=k?{k,t:0}:null;document.body.classList.toggle('tut',k==='dump')}
function did(k){if(hint?.k!==k)return;const n=STEPS.indexOf(k);if(n<0||n>2){S.hint[k]=1;keep();setHint(null);if(k==='drop')aim=null}else{moved=0;setHint(STEPS[n+1])}if(n>=0)sfx('floor');checkAim()}
function checkAim(){if(hint?.k==='aim'&&onAim())setHint('drop');else if(hint?.k==='drop'&&!onAim())setHint('aim')}
/* the first rubble stops the game and shows where it goes; any touch goes on */
function seen(e){if(hint?.k!=='dump')return;e?.preventDefault?.();e?.stopPropagation?.();if(hint.t<700)return;did('dump');if(!S.hint.tap&&FL.length)setHint('tap')}
for(const k of['pointerdown','keydown'])addEventListener(k,e=>{if(mode==='play'&&!paused&&!e.target.closest?.('#pb,#sn3'))seen(e)},true);
const nudge=()=>{if(lockT&&resets++<14)lockT=0},knows=k=>!hint||!STEPS.includes(hint.k)||STEPS.indexOf(hint.k)>=STEPS.indexOf(k);
function move(d){if(!live()||hit(G.a,d))return;G.a.x+=d;nudge();sfx('tick');swing=d;if(hint?.k==='drag'&&++moved>2)did('drag');checkAim()}
function rotate(){if(crown)return dropCrown();if(!live()||!knows('turn'))return;const a=G.a,s=turn(a.s),ox=Math.round((a.s[0].length-s[0].length)/2),X=a.s[0].length/2+vis.x,Y=a.s.length/2+vis.y;for(const dy of[0,1,2])for(const dx of[0,-1,1,-2,2])if(!hit(a,ox+dx,dy,s)){a.s=s;a.x+=ox+dx;a.y+=dy;vis={x:X-s[0].length/2,y:Y-s.length/2,r:Math.PI/2};nudge();sfx('turn');did('turn');checkAim();return}}
function soft(){if(!live()||!knows('soft')||hit(G.a,0,-1))return;if(hint&&G.a.y<=BASE+ZONE+3)return did('soft');G.a.y--;fall=0;if(hint?.k==='soft'&&++moved>4)did('soft')}
const ghost=()=>{let d=0;while(d<200&&!hit(G.a,0,-d-1))d++;return d};
function hard(){if(crown)return dropCrown();if(!live()||hint&&hint.k!=='drop'&&hint.k!=='tap')return;const d=ghost();G.a.y-=d;drop={y0:vis.y,y1:G.a.y,t:0,T:Math.min(330,90+d*V*12)};sfx('whoosh');did('drop')}
const DUST={blk:['#efe2c4','#cdb992'],str:['#d8d3c7','#a8a398'],stl:['#b5533c','#d8d3c7'],lat:['#8b6547','#c9a27e']};
function burst(c,l,n,s,big){const q=l<0?['#cfcac0','#a8a398']:DUST[lm().m];for(let i=0;i<n;i++)bits.push({x:cx(c)+(Math.random()-.5)*U,y:wy(l)+.1+Math.random()*(big?.8:.2),z:F+Math.random()*.4,vx:(Math.random()-.5)*(big?3.4:2),vy:Math.random()*(big?3.6:1.8),vz:big?1.5+Math.random()*2.5:Math.random(),t:big?1.4:.7,s:s*(.5+Math.random()),w:4+Math.random()*7,c:q[Math.random()*2|0]})}
/* words and coins, placed in scene units */
const pop=(s,x,y,o={})=>pops.push({s,x,y,t:0,...o});
/* coins come at the end of a site: by its size and by how clean the work was */
const prize=n=>Math.round(8+CNT[1]*[.16,.105,.08][G.d]*[.75,1,1.3][n-1]);
function earn(n,x,y){S.coins+=n;G.got+=n;for(let i=0;i<Math.min(9,Math.ceil(n/2));i++)fly.push({x:x+(Math.random()-.5)*2,y:y+Math.random()*.6,t:-i*55})}
const lift_=()=>{const a=G.a;if(a)while(hit(a)){a.y++;vis.y++}};
function settle(cells){sync();lift_();const rows=[...new Set(cells.map(q=>q[1]))].filter(l=>rowDone(G,l));for(const l of rows){for(let c=0;c<W;c++)if(at(G,l,c))glow.push({c,l,t:-c*20})}
 if(rows.length){G.sc+=60*rows.length*rows.length*mult();sfx(rows.length>1?'win':'floor');buzz(20);if(rows.length>1)pop(t('perfect'),0,wy(rows[0])+1.6,{big:1,col:'#ffd257'})}
 if(CNT[0]>=CNT[1]){raise();return true}return false}
function lock(){const a=G.a,j=judge(G,a.s,a.x,a.y),mx=wx(a.x+a.s[0].length/2),bad=[];each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))bad.push([c,l])});G.a=null;drop=null;lockT=0;G.pn++;
 for(const[c,l]of j.ok){G.g[l+FD][c]=G.pn;glow.push({c,l,t:0});burst(c,l,2,.05)}for(const[c,l]of bad)burst(c,l,8,.15,true);shake=j.w?.16:.05;job.to=clamp(-4.4,4.4,mx);
 if(j.w||j.h){if(j.w)job.sad=tick+900;if(G.combo>2)sfx('miss');G.combo=0}else{G.combo++;sfx('hit',G.combo);if(G.combo%3===0){job.mood=tick+900;pop(t('combo')+' '+G.combo,mx,wy(a.y)+2,{big:1,col:'#ffd257'})}}
 if(j.w){sfx('crash');buzz(60);G.w+=j.w;G.ws+=j.w;pop('+'+j.w,mx,wy(a.y)+1,{icon:'skip',col:'#ff6a4d'});for(const[c,l]of bad)for(let i=0;i<3;i++)junk.push({x:cx(c)+Math.random()*.5-.25,y:wy(l)+Math.random()*.6,t:-180-i*70-Math.random()*60,s:4+Math.random()*3|0,k:Math.random()*3|0})}else sfx('thud');
 G.sc+=j.ok.length*10*mult();const e=settle(j.ok);hud();if(e)return;if(G.ws>=cap())return lose();spawn();if(j.w&&!S.hint.dump&&!hint)setHint('dump');if(!hint&&!S.hint.tap&&FL.length)setHint('tap')}
/* covered gaps: coins fill them; with no coins the shop opens */
function send(c,l){if(!need(G,l,c)||rep?.c===c&&rep.l===l||jobs.some(j=>j.c===c&&j.l===l))return;if(S.coins<GAP)return openShop('game');S.coins-=GAP;pop('-'+GAP,cx(c),wy(l)+1,{icon:'coin',col:'#ffd257'});keep();jobs.push({c,l,t:0,T:650});sfx('tick');did('tap');hud()}
function tapGap(x,y){if(!G||crown||mode!=='play')return false;let b=null,d=Math.max(30,ppu*.8);for(const[c,l]of FL){const[a,e]=px(cx(c),wy(l+.5),F),k=Math.hypot(a-x,e-y);if(k<d){d=k;b=[c,l]}}if(!b)return false;send(...b);return true}
const fill=(c,l)=>{G.g[l+FD][c]=++G.pn;glow.push({c,l,t:0});burst(c,l,6,.06);sync();lift_()};
/* wind: an arrow warns, then the piece is pushed one bay */
function wind(dt){if(gust){gust.t+=dt;if(!gust.hit&&gust.t>1300){gust.hit=1;const a=G.a;if(a&&!drop&&!hit(a,gust.d)){a.x+=gust.d;sfx('tick')}}if(gust.t>1900)gust=null;return}if(!G.d||hardness()<6||hint||!G.a||drop)return;calm-=dt;if(calm<=0){calm=17000-hardness()*700+Math.random()*5000;gust={d:Math.random()<.5?-1:1,t:0};sfx('wind')}}
/* ---- the crown arrives in parts; each swings on the crane until it is let go ---- */
const finTo=()=>{const M_=landmark(G.i);if(G.done)return M_.h+2;return BASE>=L1()?M_.topY+.02:Math.max(0,wy(BASE-1))};
function raise(){G.a=null;rep=null;jobs=[];wait=0;setHint(null);crown={n:0,t:0,s:'up',x:0,y:0};sfx('win');buzz(40);dirty=true;save()}
function dropCrown(){if(crown?.s!=='swing'||paused||crown.t<250)return;crown.s='fall';crown.x0=crown.x;crown.y0=crown.y;crown.t=0;crown.T=160+crown.y*48;sfx('whoosh')}
function crownStep(dt){const M_=landmark(G.i),c=crown,p=M_.parts[c.n];c.t+=dt;/* x and y are offsets from the place where the part belongs */
 if(c.s==='up'){const k=Math.min(1,c.t/900);c.y=5+(1-k)*4;c.x=0;if(k>=1){c.s='swing';c.t=0;if(!S.hint.crown)setHint('crown')}}
 else if(c.s==='swing'){c.x=Math.sin(c.t/(700-hardness()*18))*(Math.abs(p.x)>2.4?1.3:2.1);const k=Math.min(1,c.t/(7500-hardness()*230));c.y=5-4.7*k;if(k>=1)dropCrown()}
 else if(c.s==='fall'){const k=Math.min(1,c.t/c.T);c.y=c.y0*(1-k*k);c.x=c.x0*(1-(k<.75?0:(k-.75)/.25));if(k>=1){const off=Math.abs(c.x0),q=off<.3?2:off<1?1:0,X=(M_.hx||0)+p.x;G.sc+=[20,60,150][q]*(1+(hardness()>>2));if(q)pop(t(q>1?'perfect':'good'),X,M_.topY+p.y1+.8,{big:1,col:q>1?'#ffd257':'#fff'});S.hint.crown=1;setHint(null);shake=.22;sfx('thud');sfx('hit',3+c.n*2);for(let i=0;i<10;i++)bits.push({x:X+(Math.random()-.5)*p.w,y:M_.topY+Math.max(0,p.y0)+.1,z:F,vx:(Math.random()-.5)*3,vy:Math.random()*2,vz:1+Math.random(),t:.7,s:.07,w:6,c:'#fff6e0'});if(++c.n>=M_.parts.length){crown=null;win()}else{c.s='up';c.t=0}}}}
const starsOf=g=>{const n=g.w+g.fx,k=CNT[1];return n<=2+k*.03?3:n<=5+k*.08?2:1};
function win(){G.done=true;const n=starsOf(G),id=lm().id,o=S.best[id]||{s:0,st:0},rec=G.sc>o.s&&o.s>0,M_=landmark(G.i);G.got=0;earn(prize(n),0,M_.topY);S.best[id]={s:Math.max(o.s,G.sc),st:Math.max(o.st,n)};S.n=Math.max(S.n,Math.min(LAST,G.i+1));keep();store.set('run5',null);upload();
 mode='win';tm=0;fw=[];dirty=true;sfx('open');buzz(80);
 $('wn').textContent=lm().n[L_()];$('wl2').textContent=t('loc')+': '+lm().p[L_()];winH=0;$('ws').innerHTML=[0,1,2].map(i=>`<i class="${i<n?'on':''}" style="animation-delay:${i*.22}s">${IC.star}</i>`).join('');$('wc').textContent='+'+num(G.got);$('wp').textContent=num(G.sc)+(rec?'  '+t('rec'):'');show('win');{const e=$('win');e.style.visibility='hidden';e.hidden=false;winH=VH-e.firstElementChild.getBoundingClientRect().top+16;e.hidden=true;e.style.visibility=''}setPlace(G.i,true);later(()=>{if(mode==='win')$('win').hidden=false},1700)}
/* one card for the dumpster (at any time or when full) and for running out of coins */
const emptyCost=()=>EMPTY+15*G.rev;let why='menu';
function dumpCard(k=why){why=k;const c=cap(),w=Math.min(c,G.ws),b=k==='broke';$('dt').textContent=t({full:'full',broke:'broke',menu:'dumpq'}[k]);$('di').innerHTML=b?IC.coin:dump(w/c);$('dv').textContent=b?S.coins:w+'/'+c;$('dp').textContent=b?t('brokep'):k==='full'?Math.round(CNT[0]/CNT[1]*100)+'%':t('over');$('de').hidden=b;$('de').disabled=S.coins<emptyCost()||!G.ws;$('dc').textContent=emptyCost();$('dk').hidden=!(k==='menu'||b&&S.coins>=GAP);$('dr').hidden=k==='menu'}
function lose(k='full'){mode='lose';tm=0;G.a=null;rep=null;jobs=[];sfx('over');buzz(120);store.set('run5',{...G,a:null});show('lose');dumpCard(k);later(()=>{if(mode==='lose')$('lose').hidden=false},700)}
function openDump(){if(mode!=='play'||paused||hint||crown)return;paused=true;save();show('lose');$('lose').hidden=false;$('hud').hidden=false;$('purse').hidden=true;dumpCard('menu')}
function goOn(){keep();paused=false;show('game');hud();if(mode==='lose'){mode='play';spawn()}save()}
function revive(){const c=emptyCost();if(S.coins<c)return;S.coins-=c;G.rev++;G.ws=0;sfx('win');goOn()}
const later=(f,ms)=>setTimeout(f,ms);
function save(){if(G&&mode==='play')store.set('run5',{...G,a:null,nx:G.a?G.a.k:G.nx})}
const run=()=>{const r=store.get('run5');return r?.v===8&&LM[r.i]?.id===r.id&&Array.isArray(r.g)?r:null};

/* ---- screens ---- */
const SC=['home','win','lose','world','shop','rank','pause','fresh'];let from='home';
function show(s){for(const i of SC)$(i).hidden=i!==s||s==='win'||s==='lose';const g=s==='game'||s==='pause';$('hud').hidden=!g;$('purse').hidden=g||s==='rank'||s==='pause'}
function texts(){document.documentElement.lang=lang==='pt'?'pt-BR':'en';for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);for(const e of document.querySelectorAll('[data-i]'))e.innerHTML=IC[e.dataset.i];$('lgt').textContent=lang==='pt'?'PT':'EN';for(const e of document.querySelectorAll('.sni'))e.innerHTML=IC[snd?'snd1':'snd0'];$('nm').placeholder=t('name');homeTxt()}
const homeI=()=>run()?.i??Math.min(S.n,LAST);
const untouched=()=>!run()&&!S.n&&!Object.keys(S.best).length&&!Object.keys(S.hint).length;
function homeTxt(){const i=homeI(),l=LM[i],r=run();$('hf').disabled=untouched();$('hn').textContent=l.n[L_()];$('hp').textContent=l.p[L_()];$('pt').textContent=t(r&&r.d===S.d?'cont':'play');[...$('lv').children].forEach((b,d)=>{b.setAttribute('aria-pressed',d===S.d);b.innerHTML=`<b class="num">${est(i,d)}</b><span>${t('pcs')}</span>`})}
function home(){if(mode==='play')save();mode='home';G=null;crown=drop=rep=null;paused=false;hint=null;document.body.classList.remove('tut');tm=0;dirty=true;const i=homeI();setModel(i);show('home');homeTxt();setPlace(i,true)}
let wLv=-1;function hud(){if(!G)return;const c=cap(),w=Math.min(c,G.ws),q=Math.ceil(w/c*6);$('wv').textContent=w+'/'+c;if(q!==wLv){wLv=q;$('wi').innerHTML=dump(q/6)}$('wst').classList.toggle('hot',w>=c*.65);$('bar').style.width=CNT[0]/CNT[1]*100+'%'}
/* the shop sells coins; in this version the packs are free, so nothing is charged */
function openShop(f){from=f;if(f==='game'){paused=true;save()}show('shop');drawShop()}
function drawShop(){$('sl').replaceChildren(...PACKS.map(([n,a,b],i)=>{const e=document.createElement('button');e.innerHTML=`<span class="ic">${IC.coin.repeat(i+1)}</span><b class="num">+${n}</b><span class="pr">${lang==='pt'?a:b}</span>`;e.onclick=()=>{S.coins+=n;purse=S.coins;keep();sfx('win');drawShop()};return e}))}
/* the pictures were taken with the game's own models and travel with it */
function openWorld(){show('world');$('wl').replaceChildren(...LM.map((l,i)=>{const b=document.createElement('button'),o=S.best[l.id],lk=i>S.n,q=THUMB.indexOf(l.id);b.className=lk?'lk':'';b.disabled=lk;b.innerHTML=`<i class="th" style="background-position:${q%10/9*100}% ${(q/10|0)/9*100}%"></i>${lk?`<span class="k">${IC.lock}</span>`:''}<b></b><span class="st">${[0,1,2].map(q=>`<i class="${q<(o?.st||0)?'on':''}">${IC.star}</i>`).join('')}</span>`;b.querySelector('b').textContent=l.n[L_()];b.onclick=()=>{ac();begin(i)};return b}));$('wt').textContent=LM.filter(l=>S.best[l.id]).length+'/'+LM.length+' '+t('works');$('world').scrollTop=Math.max(0,(Math.min(S.n,LAST)>>2)*($('wl').children[4].offsetTop-$('wl').children[0].offsetTop)-120)}
/*TEST*/
/* album pictures, taken with the game's own renderer */
function shot(i){const M_=landmark(i),sc=world.sc,hide=sc.children.filter(o=>o.visible&&!o.isLight),pb=M_.body.parent,pt_=M_.top.parent,g=new THREE.Group(),y=[M_.top.position.x,M_.top.position.y,M_.top.position.z],tv=M_.top.visible,cc=cut.constant,fog=sc.fog;for(const o of hide)o.visible=false;sc.fog=null;cut.constant=99;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);g.add(M_.body,M_.top);sc.add(g);const c=new THREE.PerspectiveCamera(24,.84,1,300),h=M_.h,d=Math.max(h*1.1,15.6/.84)/2/Math.tan(.209)+3;c.position.set(d*.42,h*.5+d*.13,d*.9-1.5);c.lookAt(0,h*.49,-1.5);const r=world.ren,pr=r.getPixelRatio();world.sun.target.position.set(0,h/2,0);world.sun.position.set(14,h/2+20,18);r.setPixelRatio(1);r.setSize(252,300,false);r.render(sc,c);const o=document.createElement('canvas');o.width=252;o.height=300;o.getContext('2d').drawImage(r.domElement,0,0);
 sc.remove(g);if(pb)pb.add(M_.body);if(pt_)pt_.add(M_.top);M_.top.position.set(...y);M_.top.visible=tv;for(const q of hide)q.visible=true;sc.fog=fog;cut.constant=cc;r.setPixelRatio(pr);r.setSize(VW,VH,false);render(0,performance.now());return o}
/*END*/
function setPause(p){if(mode!=='play'||paused===p)return;paused=p;if(p)save();show(p?'pause':'game')}
const on=(i,f)=>$(i).onclick=()=>{ac();f()};
on('play',()=>{const r=run();if(r&&r.d===S.d){G=r;start()}else begin(homeI())});on('hw',openWorld);on('hs',()=>openShop('home'));on('hr',()=>openRank());on('lang',()=>{lang=lang==='pt'?'en':'pt';store.set('lang',lang);texts()});
[...$('lv').children].forEach((b,d)=>b.onclick=()=>{ac();S.d=d;keep();sfx('tick');homeTxt()});
const flip=()=>{snd=!snd;store.set('snd',snd);if(!snd)quiet?.pause();else ac();texts();sfx('tick')};for(const i of['sn1','sn2','sn3'])$(i).onclick=flip;
on('pb',()=>setPause(true));on('res',()=>setPause(false));on('ph',home);on('pr',()=>begin(G.i,G.d));on('pq',()=>{for(const k of[...STEPS,'dump','tap','crown'])delete S.hint[k];keep();setPause(false);if(G.a)teach()});
on('wst',openDump);on('coinH',()=>{if(mode==='play'&&!paused&&!hint&&!crown)openShop('game')});
/* a new game: everything from zero, with the lessons again */
on('hf',()=>show('fresh'));on('fx',home);on('fy',()=>{Object.assign(S,NEW());purse=S.coins;keep();store.set('run5',null);home()});
on('nx1',()=>begin((G.i+1)%LM.length));on('nr',()=>begin(G.i,G.d));on('nw',openWorld);on('ns1',()=>openShop('win'));
on('de',revive);on('db',()=>openShop('lose'));on('dk',goOn);on('lr',()=>begin(G.i,G.d));on('lh',home);on('ls',()=>openShop('lose'));
on('sx',()=>{if(from==='game'){paused=false;show('game');hud()}else if(from==='lose'&&why==='broke'&&mode==='lose'&&S.coins>=GAP)goOn();else if(from==='win'||from==='lose'){show(from);$(from).hidden=false;if(from==='lose'){if(mode==='play')$('hud').hidden=false,$('purse').hidden=true;dumpCard()}}else home()});on('wx',home);on('rx',home);
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});addEventListener('pagehide',()=>{save();keep()});
const PC={blk:['#e9d8b0','#c7b182'],str:['#d9d4c9','#a9a498'],stl:['#b8553d','#7e3524'],lat:['#9a7250','#6a4a30']};
function drawNext(){const c=$('nx'),x=c.getContext('2d');x.clearRect(0,0,116,116);if(!G?.nx)return;const s=shape(G.nx),Z=27,ox=58-s[0].length*Z/2,oy=58-s.length*Z/2,q=BASE<0?PC.str:PC[lm().m];for(const[f,e]of[['#14263a',4],[0,0]])s.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;x.fillStyle=f||q[1];x.fillRect(ox+j*Z-e,oy+i*Z-e,Z+e*2,Z+e*2);if(!f){x.fillStyle=q[0];x.fillRect(ox+j*Z+1,oy+i*Z+1,Z-2,Z-7)}}))}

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

/* ---- input: drag, tap, flick ---- */
let pt=null;const cv=$('cv');
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}pt={x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,t:performance.now(),m:0,p:G?.a}});
cv.addEventListener('pointermove',e=>{if(!pt||!live())return;if(pt.p!==G.a){pt.ax=e.clientX;pt.ay=e.clientY;pt.p=G.a;pt.m=1;pt.t=0}const st=Math.max(13,ppu*U*.92),sv=Math.max(13,ppu*V*.8);while(e.clientX-pt.ax>st){pt.ax+=st;pt.m=1;move(1)}while(pt.ax-e.clientX>st){pt.ax-=st;pt.m=1;move(-1)}if(performance.now()-pt.t>190||pt.m)while(e.clientY-pt.ay>sv){pt.ay+=sv;pt.m=1;soft()}});
cv.addEventListener('pointerup',e=>{if(!pt)return;const dt=performance.now()-pt.t,dy=e.clientY-pt.y,dx=e.clientX-pt.x,tap=!pt.m&&Math.hypot(dx,dy)<14;if(crown)dropCrown();else if(tap&&tapGap(e.clientX,e.clientY));else if(pt.t&&dt<320&&dy>45&&dy>Math.abs(dx)*1.4)hard();else if(tap)rotate();pt=null});
cv.addEventListener('pointercancel',()=>pt=null);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||mode!=='play'||!$('lose').hidden)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='p'||k==='Escape')return setPause(!paused);if(paused)return;const f={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:soft,ArrowUp:rotate,' ':hard,f:()=>{if(FL[0])send(...FL[0])}}[k];if(f){e.preventDefault();if(e.repeat&&(k==='ArrowUp'||k===' '))return;f()}});

/* ---- picture ---- */
let tower,cur=-1,crownG;
function setModel(i){const M_=landmark(i);tower.clear();tower.add(M_.body,M_.top);tower.rotation.z=0;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);crownG.clear();crownG.add(...M_.parts.map(p=>p.g));cur=i}
/* the real surroundings; while building they are a pale, soft painting so that the work stands out */
let here=null;function setPlace(i,done){const p=scenery(i),l=LM[i];if(here!==p){if(here)world.sc.remove(here.back,here.front);world.sc.add(p.back,p.front);here=p;const[f,k,s]=airOf(l);world.fA.set(f);world.day.material.color.set(k);world.cA.set(s)}world.ground(done||!G?2:FD*V,done||!G,fieldOf(l));paint()}
const far=v=>{here.back.visible=v;world.day.visible=world.dusk.visible=v};
/* a still picture never shimmers: sky, city and ground are drawn once, softened, and shown behind the work */
let bgH=0,bgY=0,still=0,noPaint=false;function paint(){if(noPaint)return;const w=world,r=w.ren,bg=$('bg'),play=mode==='play'||mode==='lose',ex=play?Math.round(VH*.5):0,c=w.cam,M_=landmark(cur),q=play?(f=>({y:f.cy,d:f.d,r:.1,e:.075,z:0,o:0}))(frameAt(-FD)):shotCam(),hid=w.sc.children.filter(o=>o.visible&&!o.isLight);for(const o of hid)o.visible=false;far(true);const gn=w.gnd();
 if(play)w.plain.visible=true;else{gn.visible=tower.visible=here.front.visible=true;cut.constant=99;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);tower.rotation.z=mode==='win'?M_.lean||0:0}
 aimCam(q.y,q.d,q.r,q.e,q.z,q.o);bgY=q.y;bgH=ex;light=mode==='win'?.94:.12;lights(q.y);w.sc.fog.near=q.d+(play?22:12);w.sc.fog.far=q.d+150;const s=w.sun.shadow.camera,v=play?17:clamp(13,24,q.d*.3);s.top=s.right=v;s.bottom=s.left=-v;s.updateProjectionMatrix();
 c.setViewOffset(VW,VH,0,-ex,VW,VH+ex);const pr=r.getPixelRatio();r.setPixelRatio(1);r.setSize(VW,VH+ex,false);r.render(w.sc,c);const k=play?.4:.62,n_=play?2:1,W_=Math.round(VW*k),H_=Math.round((VH+ex)*k),a=document.createElement('canvas');a.width=W_;a.height=H_;const x=a.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r.domElement,0,0,W_,H_);
 bg.width=W_;bg.height=H_;const y=bg.getContext('2d');y.drawImage(a,0,0);let n=1;for(let i=-n_;i<=n_;i++)for(let j=-n_;j<=n_;j++){y.globalAlpha=1/++n;y.drawImage(a,i*.95,j*.95)}y.globalAlpha=1;if(play){y.globalCompositeOperation='saturation';y.fillStyle='rgba(128,128,128,.25)';y.fillRect(0,0,W_,H_);y.globalCompositeOperation='source-over';y.fillStyle='rgba(240,247,251,.46)';y.fillRect(0,0,W_,H_)}
 c.clearViewOffset();r.setPixelRatio(pr);r.setSize(VW,VH,false);w.plain.visible=false;for(const o of hid)o.visible=true;far(false);gn.visible=play;here.front.visible=!play;tower.visible=true;tower.position.z=play?-.04:0;bg.style.height=VH+ex+'px';bg.style.top=-ex+'px';bg.style.transform='none';cam={};still=0;if(mode==='win'){bg.classList.remove('in');void bg.offsetWidth;bg.classList.add('in')}}
/* light follows the camera in steps, so that shadows do not crawl */
function lights(y){world.mood(light,Math.round(y/4)*4);glowAt(light);const v=Math.max(0,(light-.35)*1.15);for(const q of GLOW)q.emissiveIntensity=v}
/* the placed pieces: one rounded block each, cut where the finished landmark has taken over */
function build(){dirty=false;stat.begin();blocks.clear();if(G&&!G.done){const m=lm().m,f=Math.floor(finTo()/V+.01),B=new Map();for(let l=L0();l<L1();l++)for(let c=0;c<W;c++){const n=at(G,l,c);if(n&&(l<0||l>=f)&&BASE<L1()+1){const k=(l<0?'f':'b')+n;(B.get(k)||B.set(k,[]).get(k)).push([c,l])}else if(!n&&BASE<L1()&&prop(G,l,c))stat.put('cim',cx(c),wy(l),0,0,0,U,V)}
  if(BASE<L1()||f<L1())for(const[k,a]of B){const x=Math.min(...a.map(q=>q[0])),y=Math.min(...a.map(q=>q[1])),o=block(a.map(q=>[q[0]-x,q[1]-y]),k[0]==='f'?'str':m,k[0]==='f'?'#c3bfb6':lm().c,k.slice(1)%4);o.scale.set(U,V,1);o.position.set(wx(x),wy(y),0);blocks.add(o)}}
 stat.end();const pl=G&&mode==='play'&&!crown;world.scaffold(pl?Math.max(0,Math.ceil(wy(Math.min(L1(),BASE+2)))):0);const td=[],fr=[],bd=pl?FL:[],isB=new Set(bd.map(q=>q.join()));if(pl){const z=zoneTop(G);for(let l=BASE;l<L1();l++)for(let c=0;c<W;c++)if(need(G,l,c)&&!isB.has(c+','+l))(l<z?td:fr).push([c,l])}world.cells(world.todo,td,F+.05,U,V);world.cells(world.far,fr,F+.05,U,V);world.cells(world.bad,bd,F+.12,U,V)}
let pk='';function drawPiece(){const a=G?.a;pg.visible=!!a&&mode==='play';const e=[],ok=[],bd=[];world.lane.visible=false;if(a&&pg.visible){const w=a.s[0].length,h=a.s.length,d=drop?0:ghost(),fd=BASE<0&&a.y-d<0,k=a.k+cellsOf(a.s,0,0)+fd+lm().id;if(k!==pk){pk=k;pg.clear();const c=[];each(a.s,0,0,(x,y)=>c.push([x,y]));const o=block(c,fd?'str':lm().m,fd?'#c3bfb6':lm().c,0,true);o.position.set(-w/2,-h/2,0);pg.add(o)}
  pg.scale.set(U,V,1);pg.position.set(wx(vis.x+w/2),wy(vis.y+h/2),.02);pg.rotation.z=vis.r;
  if(!drop){const j=judge(G,a.s,a.x,a.y-d),set=new Map();each(a.s,a.x,a.y-d,(c,l)=>set.set(c+','+l,0));for(const[c,l]of j.ok)set.set(c+','+l,1);for(const[k,v]of set){const[c,l]=k.split(',').map(Number);(v?ok:bd).push([c,l]);for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]])if(set.get((c+dx)+','+(l+dy))!==v)e.push(dy?[cx(c),wy(l+.5+dy*.5),U+.08,.08,!v]:[cx(c)+dx*U/2,wy(l+.5),.08,V+.08,!v])}
   const y0=wy(a.y-d+h),y1=wy(vis.y),m=world.lane;if(y1>y0+.3){m.visible=true;m.scale.set(w*U,y1-y0,1);m.position.set(wx(vis.x+w/2),(y0+y1)/2,-F-.1)}}}
 world.cells(world.gOk,ok,F+.08,U,V);world.cells(world.gBad,bd,F+.08,U,V);world.edges(e,F+.09)}
const crownPos=()=>{const M_=landmark(G.i),p=M_.parts[crown.n];return{x:(M_.hx||0)+p.x+crown.x,y:M_.topY+p.y1+crown.y,w:p.tip?.3:p.w}};
function craneTo(dt){const{jib,trol,cab,sl,hook:hk,lineTo,crane,box,men}=world;crane.visible=mode==='play'||mode==='lose';men[0].visible=crane.visible;if(!crane.visible)return;const jy=cam.j;jib.position.y=jy;world.mast.count=clamp(1,90,Math.ceil(jy-1.6));box.position.set(-6.85,jy-1.75,.15);
 const x=hook.x,z=crown?landmark(G.i).pz:0;trol.position.set(x,jy,z);jib.rotation.y=-Math.atan2(z+.5,x+6.95);const hy=Math.min(jy-.5,hook.y);hk.position.set(x,hy,z);lineTo(cab,x,jy-.15,z,x,hy+.2,z);const a=G?.a,on_=a&&Math.abs(vis.r)<.02,cr=crown&&crown.s!=='fall';for(const s of sl)s.visible=!!(on_||cr);
 if(cr){const q=crownPos(),w=Math.min(q.w*.35,1.6);[[-w,.5],[w,.5],[-w,-.5],[w,-.5]].forEach(([p,r],i)=>lineTo(sl[i],x,hy,z,q.x+p,q.y-.15,z+r))}
 else if(on_){const top=a.s[0],l=top.indexOf(1),r=top.lastIndexOf(1)+1,ty=wy(vis.y+a.s.length),X0=wx(vis.x+l)+.12,X1=wx(vis.x+r)-.12;[[X0,F-.2],[X1,F-.2],[X0,-F+.2],[X1,-F+.2]].forEach(([p,q],i)=>lineTo(sl[i],x,hy,z,p,ty,q))}
 /* the operator works the levers with every move */const o=men[0],b=box.position;swing*=Math.exp(-dt/160);o.scale.setScalar(1.85);o.position.set(b.x,b.y-.02,b.z+.12);o.rotation.set(0,.5,0);const go=drop?1:0,s=Math.sin(tick/260);o.k.rotation.x=o.j.rotation.x=-1.45;o.b.rotation.x=.08;o.l.rotation.set(-1.15+swing*.5+s*.05,0,.1);o.r.rotation.set(-1.15-go*.55+s*.07,0,-.1);o.b.rotation.z=-swing*.12}
function modelTo(dt){const M_=landmark(cur),up=M_.topY,cr=!!(G&&!G.done&&crown);if(!G||G.done){fin=ez(fin,M_.h+2,dt,300);M_.top.visible=true;M_.top.position.set(M_.hx||0,up,M_.pz)}else{fin=ez(fin,finTo(),dt,340);M_.top.visible=false}crownG.visible=cr;if(cr)M_.parts.forEach((p,i)=>{p.g.visible=i<=crown.n;const q=i===crown.n?crown:{x:0,y:0};p.abs?p.g.position.set(q.x,q.y,M_.z0):p.g.position.set((M_.hx||0)+q.x,up+q.y,M_.pz);p.set()});cut.constant=!G||mode==='home'?99:G.done?99:fin;M_.body.visible=!G||fin>.02;const w=mode==='win'&&M_.lean?M_.lean:0;lean=ez(lean,tm>700?w:0,dt,700);tower.rotation.z=lean}
/* ---- camera: from the ground up, following only when the work nears the crane ---- */
const Z=new THREE.Vector3(),tanF=()=>Math.tan(world.cam.fov*Math.PI/360);let hudH=70;
function frameAt(b=BASE){const p=Math.min(VW/15.9,VH/24),H=VH/p,top=(hudH+10)/p,M_=landmark(cur),need_=crown?M_.ch+7.5:clamp(8.5,12.5,H*.42),yb=Math.max(-FD*V-1,wy(b)+need_+1.4+top-H);return{p,yb,cy:yb+H/2,d:H/2/tanF(),jy:yb+H-top-1.4}}
function aimCam(y,d,r,e,z,o){const c=world.cam;ppu=VH/(2*d*tanF());Z.set(0,y+o/ppu+(shake?Math.sin(tick/16)*shake:0),z);c.position.set(Math.sin(r)*Math.cos(e)*d,Math.max(.7,Z.y+Math.sin(e)*d),z+Math.cos(r)*Math.cos(e)*d);c.lookAt(Z);c.aspect=VW/VH;c.updateProjectionMatrix();c.updateMatrixWorld()}
function shotCam(){const M_=landmark(cur),w_=mode==='win',H_=(w_?$('win'):$('home')).hidden,top=w_?64:H_?90:$('sign').getBoundingClientRect().bottom+20,bot=Math.min(w_?winH||350:H_?330:VH-$('home').lastElementChild.getBoundingClientRect().top+16,VH*.6),us=Math.max(190,VH-top-bot),sp=Math.max(9,M_.h+1.6),nd=Math.max(sp,15.6*us/VW);return{y:M_.h/2-.1,d:nd*VH/us/2/tanF(),r:w_?.3:-.3,e:.09,o:(top-bot)/2,z:M_.pz}}
function look(dt){const M_=landmark(cur),play=mode==='play'||mode==='lose',q=play?(f=>({y:f.cy,d:f.d,r:.1,e:.075,o:0,z:crown?M_.pz:0,j:f.jy}))(frameAt()):{...shotCam(),j:14};
 const k=dt===undefined||cam.d===undefined?1:1-Math.exp(-dt/(play&&!crown?300:420));for(const n in q)cam[n]=cam[n]===undefined?q[n]:cam[n]+(q[n]-cam[n])*k;aimCam(cam.y,cam.d,cam.r,cam.e,cam.z,cam.o);
 const f=world.sc.fog;f.near=600;f.far=900;if(play&&!$('bg').hidden)$('bg').style.transform=`translate3d(0,${clamp(0,bgH,(cam.y-bgY)*ppu*.55).toFixed(1)}px,0)`}
const PV=new THREE.Vector3(),px=(x,y,z)=>{PV.set(x,y,z).project(world.cam);return[(PV.x+1)/2*VW,(1-PV.y)/2*VH]};
const IMG={};for(const k of['coin','skip']){const i=IMG[k]=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(IC[k].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"'))}
const pic=(k,x,y,s)=>{const i=IMG[k];if(i.complete&&i.naturalWidth)OX.drawImage(i,x-s/2,y-s/2,s,s)};
const FN='"Big Shoulders Display","Arial Narrow",sans-serif',word=(s,x,y,z,c)=>{OX.font=`800 ${z}px ${FN}`;OX.lineJoin='round';OX.lineWidth=z*.2;OX.strokeStyle='#14263a';OX.strokeText(s,x,y);OX.fillStyle=c;OX.fillText(s,x,y)};
function hand(x,y,p){const c=OX;c.save();c.translate(x,y);c.scale(p,p);c.rotate(-.2);c.fillStyle='#fff';c.strokeStyle='#14263a';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(0,-9,6,0);c.lineTo(6,20);c.lineTo(22,24);c.quadraticCurveTo(29,27,27,36);c.lineTo(22,56);c.lineTo(-6,56);c.lineTo(-20,36);c.quadraticCurveTo(-22,28,-14,29);c.lineTo(-6,35);c.closePath();c.fill();c.stroke();c.restore()}
let dpr2=1;
/* a lesson: short words on a card, with its step */
function say(s,y,n){const x=OX;let z=30;x.font=`800 ${z}px ${FN}`;while(x.measureText(s).width>VW-70&&z>18)x.font=`800 ${--z}px ${FN}`;const w=x.measureText(s).width+44,h=n===undefined?54:70;x.fillStyle='#14263a';x.beginPath();x.roundRect(VW/2-w/2,y-27,w,h,14);x.fill();x.fillStyle='#fff';x.fillText(s,VW/2,y+1);if(n!==undefined)for(let i=0;i<5;i++){x.fillStyle=i<n?'#7fdcae':i===n?'#ffc42e':'#4a5f76';x.beginPath();x.arc(VW/2+(i-2)*16,y+30,4.5,0,7);x.fill()}}
function rect(c,l,w=1,h=1){const[a,b]=px(wx(c),wy(l+h),F+.1),[e,d]=px(wx(c+w),wy(l),F+.1);return[a,b,e-a,d-b]}
function overlay(){const x=OX;x.setTransform(dpr2,0,0,dpr2,0,0);x.clearRect(0,0,VW,VH);x.textAlign='center';x.textBaseline='middle';
 if(mode==='win'){x.lineCap='round';for(const f of fw){const k=f.t/1.5;x.globalAlpha=Math.max(0,1-k*k);x.strokeStyle=f.c;x.lineWidth=2.4;x.beginPath();for(const q of f.a){const r=f.r*(1-(1-k)**3),cy=f.y+k*k*40;x.moveTo(f.x+q[0]*r*.82,cy+q[1]*r*.82);x.lineTo(f.x+q[0]*r,cy+q[1]*r)}x.stroke()}x.globalAlpha=1}
 if(mode==='play'){for(const q of glow){if(q.t<0||q.t>420)continue;x.globalAlpha=.6*(1-q.t/420);x.fillStyle='#fff6d8';x.fillRect(...rect(q.c,q.l))}x.globalAlpha=1;
  if(!crown){const r=clamp(11,16,ppu*.42),p=GAP,rich=S.coins>=p;for(const[c,l]of FL){if(rep?.c===c&&rep.l===l)continue;const[a,y]=px(cx(c),wy(l+.5),F+.1),q=jobs.some(j=>j.c===c&&j.l===l),k=1+.12*Math.sin(tick/160);x.fillStyle=q?'#ffc42e':'#e2281a';x.beginPath();x.arc(a,y,r*(q?.8:k),0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();if(!q){if(rich){pic('coin',a-r*.38,y,r*.95);x.fillStyle='#fff';x.font=`800 ${r*1.15}px ${FN}`;x.fillText(p,a+r*.42,y+1)}else{x.fillStyle='#fff';x.font=`800 ${r*1.4}px ${FN}`;x.fillText('!',a,y+1)}}}
   if(rep){const[a,y]=px(cx(rep.c),wy(rep.l+.5),F+.2),R=r+5;x.lineWidth=5;x.strokeStyle='rgba(20,38,58,.75)';x.beginPath();x.arc(a,y,R,0,7);x.stroke();x.strokeStyle='#ffc42e';x.beginPath();x.arc(a,y,R,-1.571,-1.571+6.283*Math.min(1,rep.t/rep.T));x.stroke()}}
  if(gust&&!crown){const k=gust.t,d=gust.d,al=Math.min(1,k/250,(1900-k)/300);x.globalAlpha=al*.85;x.strokeStyle='#fff';x.lineCap='round';x.lineWidth=4;for(let i=0;i<9;i++){const sp=((i*.37+k/(k>1300?520:1100))%1),X0=(d>0?sp:1-sp)*(VW+160)-80,Y0=130+((i*97)%Math.max(120,VH*.5)),n=50+i%3*26;x.beginPath();x.moveTo(X0,Y0);x.quadraticCurveTo(X0+d*n*.5,Y0-8,X0+d*n,Y0);x.stroke()}const Y=VH*.33,s=1+.12*Math.sin(k/90),X1=VW/2;x.globalAlpha=al;x.lineJoin='round';for(const[c,w]of[['#14263a',22],['#ffc42e',11]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(X1-d*34*s,Y);x.lineTo(X1+d*34*s,Y);x.moveTo(X1+d*12*s,Y-22*s);x.lineTo(X1+d*34*s,Y);x.lineTo(X1+d*12*s,Y+22*s);x.stroke()}x.globalAlpha=1;x.lineCap='butt'}
  if(hint&&!paused)lesson(x)}
 for(const q of pops){const[a,y]=px(q.x,q.y+.5*V,F+.4),k=q.t/1100,s=q.big?42:28,g=k<.15?k/.15*1.15:1;x.globalAlpha=k>.7?(1-k)/.3:1;const X0=clamp(80,VW-80,a),Y0=y-k*50;word(q.s,X0+(q.icon?15:0),Y0,s*g,q.col||'#fff');if(q.icon)pic(q.icon,X0-22,Y0,30)}x.globalAlpha=1;
 if(junk.length&&mode==='play'){const b=$('wst').getBoundingClientRect(),ex=b.left+b.width/2,ey=b.top+20;for(const q of junk){if(q.t<0)continue;const k=q.t/560,e=k*k*(3-2*k),[a,y]=px(q.x,q.y,F+.3),z=q.s*(k<.8?1.5:1.1),X=Math.round(a+(ex-a)*e),Y0=Math.round(y+(ey-y)*e-Math.sin(k*3.14)*50);x.fillStyle='#14263a';x.fillRect(X-z-1.5,Y0-z*.8-1.5,z*2+3,z*1.6+3);x.fillStyle=['#c9503a','#b9b6ae','#8d8a83'][q.k];x.fillRect(X-z,Y0-z*.8,z*2,z*1.6);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X-z,Y0-z*.8,z*2,z*.5)}}
 if(fly.length){const b=$(mode==='play'?'coinH':'coinP').getBoundingClientRect(),ex=b.left+b.width/2,ey=b.top+b.height/2;for(const q of fly){if(q.t<0)continue;const k=Math.min(1,q.t/620),e=k*k*(3-2*k),[a,y]=px(q.x,q.y,F+.3);pic('coin',a+(ex-a)*e,y+(ey-y)*e-Math.sin(k*3.14)*40,24)}}}
function lesson(x){const k=hint.t/1000,K=hint.k,n=STEPS.indexOf(K);
 if(K==='tap'){const q=FL[0];if(q){const[a,y]=px(cx(q[0]),wy(q[1]+.5),F);say(t('tap'),y-80);hand(a+4,y+8,1+.12*Math.sin(k*7))}return}
 if(K==='dump'){const e=$('wst').getBoundingClientRect(),X=e.left+e.width/2,Y=e.bottom+16+Math.sin(k*6)*5;x.fillStyle='rgba(20,38,58,.62)';x.fillRect(0,0,VW,VH);x.lineJoin='round';for(const[c,w]of[['#14263a',10],['#ffc42e',0]]){x.beginPath();x.moveTo(X,Y);x.lineTo(X+22,Y+24);x.lineTo(X+9,Y+24);x.lineTo(X+9,Y+56);x.lineTo(X-9,Y+56);x.lineTo(X-9,Y+24);x.lineTo(X-22,Y+24);x.closePath();if(w){x.strokeStyle=c;x.lineWidth=w;x.stroke()}else{x.fillStyle=c;x.fill()}}const z=Math.min(36,VW/11.5);word(t('waste'),VW/2,e.bottom+112,z,'#fff');word(t('over'),VW/2,e.bottom+112+z*1.25,z,'#ff7a5c');return}
 /* the target, from the lesson that needs it */
 if((K==='aim'||K==='drop')&&aim){x.lineWidth=3;const u=.5+.5*Math.sin(k*6);each(aim.s,aim.x,aim.y,(c,l)=>{const r=rect(c,l);x.fillStyle=`rgba(255,196,46,${.45+.35*u})`;x.fillRect(...r);x.strokeStyle='#14263a';x.strokeRect(...r)});if(K==='aim'){const[a,y]=px(wx(aim.x+aim.s[0].length/2),wy(aim.y+aim.s.length),F),Y=y-14-u*10;x.fillStyle='#ffc42e';x.strokeStyle='#14263a';x.lineWidth=4;x.lineJoin='round';x.beginPath();x.moveTo(a,Y);x.lineTo(a-20,Y-22);x.lineTo(a-8,Y-22);x.lineTo(a-8,Y-48);x.lineTo(a+8,Y-48);x.lineTo(a+8,Y-22);x.lineTo(a+20,Y-22);x.closePath();x.stroke();x.fill()}}
 let Y=VH*.47;if(G.a){const y=px(0,wy(vis.y+G.a.s.length/2),0)[1];if(Math.abs(y-Y)<100)Y=y+110>VH*.74?y-120:y+100}say(t(K),Y,n<0?undefined:n);if(K==='aim')return;let h=0,v=0,p=1;if(K==='drag')h=Math.sin(k*3)*70;if(K==='turn'||K==='crown')p=1+.16*Math.sin(k*7);if(K==='soft')v=(k*.6%1)*90;if(K==='drop')v=Math.min(1,(k*1.3%1.5))*130-20;hand(VW/2+h,Y+66+v,1.25*p)}
/* the crew: two finishers follow the last piece on a platform, one hammers on the scaffold, one works the crane */
const job={x:0,to:0,mood:0,sad:0,t:0,sp:0};
function pose(w,k,p,q=0){/* limbs for each task */const s=Math.sin(p),c=Math.cos(p);let l=-.3,r=-.3,lz=0,rz=0,bx=0,a=0,b=0;
 if(k==='cheer'){l=r=-2.9+s*.25;lz=-.35;rz=.35;w.position.y+=Math.abs(s)*.16}
 else if(k==='sad'){l=r=-2.75;lz=.5;rz=-.5;bx=.18}
 else if(k==='sign'){r=-2.2+s*.75;rz=.25;l=-1.2+c*.2}
 else if(k==='ham'){const u=(p*.55)%1,v=u<.65?u/.65:1-(u-.65)/.35;r=-.55-1.75*v;l=-1.1;bx=.12+.12*(1-v)}
 else if(k==='weld'){r=-1.35+s*.05;l=-1.2;bx=.3;b=-.35}
 else if(k==='dig'){const u=(s+1)/2;r=-.35-.95*u;l=-.75-.75*u;bx=.42-.34*u;a=-.2;b=.22}
 else if(k==='walk'){a=s*.7;b=-s*.7;l=-s*.6;r=s*.6}
 w.l.rotation.set(l,0,lz);w.r.rotation.set(r,0,rz);w.b.rotation.x=bx;w.k.rotation.x=a;w.j.rotation.x=b}
function people(){const{men,fixer,lift}=world,v=mode==='play'&&!crown,ph=tick/1000,dt=clamp(0,60,tick-job.t);job.t=tick;for(let i=1;i<men.length;i++)men[i].visible=v&&i<4;fixer.visible=!!rep&&v;lift.visible=false;if(!v)return;
 const b=wy(BASE),K=1.7,md=tick<job.sad?'sad':tick<job.mood?'cheer':0;job.b=job.b===undefined||Math.abs(job.b-b)>5?b:job.b+(b-job.b)*(1-Math.exp(-dt/300));const B=job.b,up=Math.max(0,B);
 const put=(w,x,y,z,ry,k,p)=>{w.scale.setScalar(K);w.position.set(x,y,z);w.rotation.set(0,ry,0);pose(w,md||k,p)};
 put(men[1],6.72,Math.floor(up)+.06,1.05,-.6,b>0?'ham':'dig',ph*(b>0?2.6:4.2));
 const on=BASE>L0(),dx=job.to-job.x,mv=Math.abs(dx)>.12;job.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*.0042);
 if(on){const y=B-1.36;lift.visible=true;lift.position.set(job.x,y,F+.62);put(men[2],job.x-.72,y,F+.6,mv?Math.sign(dx)*1.2:Math.PI-.75,mv?'walk':'ham',mv?ph*12:ph*2.6+.4);put(men[3],job.x+.72,y,F+.6,mv?Math.sign(dx)*1.2:Math.PI+.75,mv?'walk':'weld',mv?ph*12:ph*9);
  if(!mv&&!md&&!paused&&tick>job.sp){job.sp=tick+70+Math.random()*90;for(let i=0;i<2;i++)bits.push({x:job.x+.35+Math.random()*.1,y:y+.95,z:F+.35,vx:(Math.random()-.35)*3,vy:1+Math.random()*2.4,vz:1+Math.random()*1.5,s:.07,w:9,t:.38,c:Math.random()<.5?'#fff3b0':'#ffb21e'})}}
 else{put(men[2],-5.6,.05,-3.2,.8,'dig',ph*4.4);put(men[3],5.2,.05,-3.4,-.8,'ham',ph*2.4)}
 if(rep){fixer.scale.setScalar(1.3);fixer.position.set(cx(rep.c),wy(rep.l)+.04,F+.55);fixer.rotation.y=Math.PI-.7;pose(fixer,'ham',ph*4)}}
function size(){VW=innerWidth;VH=innerHeight;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);dpr2=Math.min(2,devicePixelRatio||1);const o=$('ov');o.width=VW*dpr2;o.height=VH*dpr2;world.cam.fov=VW>VH?20:24;hudH=$('hud').offsetHeight?$('hud').getBoundingClientRect().bottom:hudH;if(here)paint();look()}

/* ---- time ---- */
const ez=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
function step(dt){if(paused)return;tick+=dt;tm+=dt;shake=shake<.005?0:ez(shake,0,dt,90);
 for(const p of bits){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.z+=p.vz*dt/1000;p.vy-=dt*.0098;p.t-=dt/1000}bits=bits.filter(p=>p.t>0);for(const q of glow)q.t+=dt;glow=glow.filter(q=>q.t<420);for(const q of pops)q.t+=dt;pops=pops.filter(q=>q.t<1100);
 for(const q of fly)q.t+=dt;const n=fly.length;fly=fly.filter(q=>q.t<620);if(fly.length<n){sfx('coin');purse=S.coins-fly.length}else if(!fly.length)purse=S.coins;purse=clamp(0,S.coins,purse);
 if(hint){hint.t+=dt;if(hint.k==='dump'&&hint.t>9000)seen()}
 {const n=junk.length;for(const q of junk)q.t+=dt;junk=junk.filter(q=>q.t<560);if(junk.length<n){const e=$('wst');e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');sfx('tick')}}
 if(mode==='win'){if(tm>500&&tm<14000&&Math.random()<dt/380){const a=[];for(let i=0;i<22;i++){const q=i/22*6.283,r=.75+Math.random()*.35;a.push([Math.cos(q)*r,Math.sin(q)*r])}fw.push({x:VW*(.1+Math.random()*.8),y:VH*(.08+Math.random()*.24),r:40+Math.random()*60,t:0,a,c:['#ffd257','#ff8468','#9beaf4','#fff6e6','#b4f09a'][Math.random()*5|0]})}for(const f of fw)f.t+=dt/1000;fw=fw.filter(f=>f.t<1.5);return}
 if(mode!=='play')return;if(crown){crownStep(dt);if(!crown)return;const q=crownPos();hook.x=ez(hook.x,crown.s==='fall'?hook.x:q.x,dt,20);hook.y=crown.s==='fall'?ez(hook.y,(cam.j||12)-2,dt,300):q.y+1.1;return}
 jobs=jobs.filter(j=>need(G,j.l,j.c));if(rep&&!need(G,rep.l,rep.c))rep=null;if(!rep&&jobs.length)rep=jobs.shift();
 if(rep){rep.t+=dt;if(rep.t>=rep.T){const{c,l}=rep;rep=null;fill(c,l);G.fx++;sfx('floor');const e=settle([[c,l]]);hud();if(e)return;if(wait)spawn()}}
 else if(wait){if(!FL[0])spawn();else if(S.coins<GAP)return lose('broke');else if(!hint){wait+=dt;if(wait>900)setHint('tap')}}
 if(hint?.k==='tap'&&!FL.length)setHint(null);
 wind(dt);const a=G.a,still=!!hint;if(a){if(drop){drop.t+=dt;const k=Math.min(1,drop.t/drop.T);vis.y=drop.y0+(drop.y1-drop.y0)*k*k;vis.x=ez(vis.x,a.x,dt,22);if(k>=1){vis.y=a.y;lock()}}else{const f=Math.min(1,fall/speed());vis.x=ez(vis.x,a.x,dt,46);vis.y=ez(vis.y,a.y+1-f,dt,38)}vis.r=Math.abs(vis.r)<.01?0:ez(vis.r,0,dt,55)}
 const q=G?.a;hook.x=ez(hook.x,q?wx(vis.x+q.s[0].length/2):Math.sin(tick/1600)*1.2,dt,q?30:260);hook.y=ez(hook.y,q?wy(vis.y+q.s.length)+.8:(cam.j||12)-2.2,dt,q?24:260);
 if(!q||drop||still||mode!=='play')return;const s=speed();if(hit(q,0,-1)){fall=Math.min(s,fall+dt*Math.max(1,s/170));lockT+=dt;if(lockT>560)lock()}else{fall+=dt;while(fall>=s&&!hit(q,0,-1)){fall-=s;q.y--}}}
let last=performance.now(),fA=0,fN=0,held=false,tryD=null,sharp=false;
/* the resolution is lowered at most twice, and the frame is drawn again at once so that nothing blinks */
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=now-last;last=now;if(document.hidden)return;const dt=Math.min(50,raw);step(dt);if(mode==='home'&&++still>60)return;render(dt,now);
 if(raw<200&&!paused&&mode==='play'){fA+=raw;if(++fN>=90){const ms=fA/fN,R=v=>{dpr=v;world.ren.setPixelRatio(v);world.ren.setSize(VW,VH,false);render(0,now)};fA=fN=0;if(tryD){if(ms>tryD.ms*.88)R(tryD.d);tryD=null;sharp=true}else if(!sharp&&ms>27&&dpr>1.5){tryD={ms,d:dpr};R(1.5)}}}}
let pv=-1;
function render(dt,now){if(dirty)build();modelTo(dt);look(dt);drawPiece();craneTo(dt);people();world.drawBits(bits);lights(cam.y);world.site.visible=mode==='play'||mode==='lose';world.bad.material.opacity=.5;world.ren.render(world.sc,world.cam);overlay();if(pv!==purse){pv=purse;$('c1').textContent=$('c2').textContent=num(purse)}}
const bad=()=>{const e=$('toast');e.firstElementChild.textContent=t('err');e.classList.add('on');setTimeout(()=>e.classList.remove('on'),5000)};addEventListener('error',bad);addEventListener('unhandledrejection',bad);
function boot(s){texts();show('home');try{world=makeWorld(cv)}catch(e){console.warn(e);$('play').hidden=true;$('ns').textContent=t('nogl');$('ns').hidden=false;return}
 stat=new Pool(world.sc,420);pg=new THREE.Group();tower=new THREE.Group();blocks=new THREE.Group();crownG=new THREE.Group();world.sc.add(pg,tower,blocks,crownG);OX=$('ov').getContext('2d');dpr=Math.min(2,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;$('bg').hidden=false;setModel(homeI());size();home();addEventListener('resize',size);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setPause(true);bad()});
 if(s?.G?.v===8){G=s.G;start();setPause(true)}requestAnimationFrame(frame)}
/*TEST*/
/* outline of a model on the grid: share of each cell covered by its front view */
function rast(i,cov=.42){const l=LM[i],n=l.plan.length,b=landmark(i).body,s=l.s,R=8,W_=12*R,H_=n*R,a=new Uint8Array(W_*H_);b.updateMatrixWorld(true);for(const m of b.children){const p=m.geometry.attributes.position,x=m.geometry.index;const P=j=>{const k=x?x.getX(j):j;return[(p.getX(k)*s+6)*R,p.getY(k)*s*R]};for(let j=0;j<(x?x.count:p.count);j+=3){const[A,B,C]=[P(j),P(j+1),P(j+2)],D=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(D)<1e-6)continue;for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=Math.min(H_-1,Math.max(A[1],B[1],C[1]));y++)for(let q=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));q<=Math.min(W_-1,Math.max(A[0],B[0],C[0]));q++){const X=q+.5,Y=y+.5,u=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/D,v=((C[0]-B[0])*(Y-B[1])-(C[1]-B[1])*(X-B[0]))/D,w=((A[0]-C[0])*(Y-C[1])-(A[1]-C[1])*(X-C[0]))/D;if(u>=0&&v>=0&&w>=0)a[y*W_+q]=1}}}
 const g=Array.from({length:n},(_,l)=>Array.from({length:12},(_,c)=>{let k=0;for(let y=0;y<R;y++)for(let q=0;q<R;q++)k+=a[(l*R+y)*W_+c*R+q];return k/R/R>=cov?1:0}));for(let l=0;l<n;l++)for(let c=0;c<12;c++)if(g[l][c]&&!g[l-1]?.[c]&&!g[l+1]?.[c]&&!g[l][c-1]&&!g[l][c+1])g[l][c]=0;return g.map(r=>r.join(''))}
window.__t={S,LM,get ri(){return[world.ren.info.render.triangles,world.ren.info.render.calls]},get G(){return G},get mode(){return mode},get crown(){return crown},get hint(){return hint?.k},get aim(){return aim},get wait(){return wait},get rep(){return rep},get a(){return G?.a},get gust(){return gust},get FL(){return FL},get CNT(){return CNT},get W(){return W},step,render,places,rate,send,hard,move,rotate,dropCrown,begin,home,cap,shot,landmark,sync,est,revive,hold(v){held=v},peek(i){mode='home';G=null;setModel(i);setPlace(i,true)},rast,get world(){return world},quick(v){noPaint=v},stars:starsOf,prize,win_(i){begin(i);G.g.forEach(r=>r.fill(1));sync();raise()}};/*END*/
const hot=window.claude?.hot;hot?.snapshot?.(()=>({G:mode==='play'&&G?{...G,a:null,nx:G.a?G.a.k:G.nx}:null}));hot?.ready?hot.ready(boot):boot(hot?.data);
