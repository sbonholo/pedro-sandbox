import {T as THREE,F,Dp,FIT,fitModel,Pool,makeWorld} from './scene.js';
import {makeAudio} from './audio.js';
import {LM,landmark,cut,glowAt,GLOW} from './landmarks.js';
import {FINE} from './plans.js';
import {INFO,ES,MORE,yearOf} from './info.js';
for(const l of LM){l.n[2]=ES[l.id][0];l.p[2]=ES[l.id][1];MORE[l.id].forEach((s,k)=>{(k%2?l.p:l.n)[3+(k>>1)]=s})}
import {IC,dump} from './px.js';
import {THUMB} from './plans.js';
import {block} from './pieces.js';
import {flag} from './flags.js';
import {place as scenery,airOf,fieldOf} from './scenery.js';
const $=i=>document.getElementById(i);
const T={pt:{title:'Monumundo',rec:'Recorde!',won7:'Uma das 7 Maravilhas do Mundo Moderno',won0:'Última Maravilha do Mundo Antigo de pé',drag:'Arraste para mover',turn:'Toque para girar',soft:'Puxe para descer',aim:'Arraste até o alvo',drop:'Deslize rápido: solta',tap:'Toque para tampar',crown:'Leve até o alvo',prize:'Prêmio',perfect:'Perfeito!',good:'Boa!',waste:'Sobra vira entulho',over:'Encheu, a obra para!',world:'Mundo',shop:'Loja',ranking:'Ranking',full:'Caçamba cheia!',dumpq:'Caçamba',empty:'Esvaziar',buy:'Comprar moedas',broke:'Acabaram as moedas',brokep:'Compre moedas para tampar os buracos.',use:'Moedas esvaziam a caçamba e tampam buracos. Você ganha mais no fim de cada obra.',free:'Versão de teste: nada é cobrado.',again:'Reiniciar',works:'desafios',done:'feito',all3:'Obra completa!',whole:'Mundo completo!',next:'Próxima',play:'Jogar',cont:'Continuar',pause:'Pausa',snd:'Som',home:'Início',help:'Ajuda',langc:'Idioma',fresh:'Novo jogo',freshq:'Começar do zero?',fresht:'Apaga moedas e desafios deste aparelho.',yes:'Apagar tudo',back:'Voltar',pcs:'peças',combo:'Combo',pt_:'pts',max:'Máx',save:'Salvar',name:'Seu nome',me:'Eu',local:'Aparelho',global:'Online',none:'Jogue a primeira!',fail:'Sem conexão com o ranking.',load:'...',err:'Algo falhou. Recarregue; está tudo salvo.',nogl:'Atualize o navegador para ver o 3D.',need1:'Falta 1 obra',needn:'Faltam # obras',lockd:'trancada'},
es:{title:'Monumundo',rec:'¡Récord!',won7:'Una de las 7 Maravillas del Mundo Moderno',won0:'Última Maravilla del Mundo Antiguo en pie',drag:'Arrastra para mover',turn:'Toca para girar',soft:'Tira hacia abajo',aim:'Arrástrala al objetivo',drop:'Desliza rápido: suelta',tap:'Toca para tapar',crown:'Llévala al objetivo',prize:'Premio',perfect:'¡Perfecto!',good:'¡Bien!',waste:'Lo que sobra es escombro',over:'¡Si se llena, la obra para!',world:'Mundo',shop:'Tienda',ranking:'Ranking',full:'¡Contenedor lleno!',dumpq:'Contenedor',empty:'Vaciar',buy:'Comprar monedas',broke:'Sin monedas',brokep:'Compra monedas para tapar los huecos.',use:'Las monedas vacían el contenedor y tapan huecos. Ganas más al final de cada obra.',free:'Versión de prueba: no se cobra nada.',again:'Reiniciar',works:'desafíos',done:'hecho',all3:'¡Obra completa!',whole:'¡Mundo completo!',next:'Siguiente',play:'Jugar',cont:'Continuar',pause:'Pausa',snd:'Sonido',home:'Inicio',help:'Ayuda',langc:'Idioma',fresh:'Juego nuevo',freshq:'¿Empezar de cero?',fresht:'Borra monedas y desafíos de este dispositivo.',yes:'Borrar todo',back:'Volver',pcs:'piezas',combo:'Combo',pt_:'pts',max:'Máx',save:'Guardar',name:'Tu nombre',me:'Yo',local:'Dispositivo',global:'En línea',none:'¡Juega la primera!',fail:'Sin conexión con el ranking.',load:'...',err:'Algo falló. Recarga; todo está guardado.',nogl:'Actualiza el navegador para ver el 3D.',need1:'Falta 1 obra',needn:'Faltan # obras',lockd:'bloqueada'},
en:{title:'Monumundo',rec:'Record!',won7:'One of the New 7 Wonders of the World',won0:'The last Ancient Wonder still standing',drag:'Drag to move',turn:'Tap to rotate',soft:'Pull down to lower',aim:'Drag it to the target',drop:'Flick down to drop',tap:'Tap to fill the gap',crown:'Take it to the target',prize:'Prize',perfect:'Perfect!',good:'Nice!',waste:'Leftovers become rubble',over:'Full? Work stops!',world:'World',shop:'Shop',ranking:'Ranking',full:'Dumpster full!',dumpq:'Dumpster',empty:'Empty it',buy:'Buy coins',broke:'Out of coins',brokep:'Buy coins to fill the gaps.',use:'Coins empty the dumpster and fill gaps. You earn more at the end of each work.',free:'Test version: nothing is charged.',again:'Restart',works:'challenges',done:'done',all3:'All 3 done!',whole:'World complete!',next:'Next',play:'Play',cont:'Continue',pause:'Pause',snd:'Sound',home:'Home',help:'Help',langc:'Language',fresh:'New game',freshq:'Start from zero?',fresht:'Erases coins and challenges on this device.',yes:'Erase all',back:'Back',pcs:'pieces',combo:'Combo',pt_:'pts',max:'Max',save:'Save',name:'Your name',me:'Me',local:'Device',global:'Online',none:'Play the first one!',fail:'Ranking is offline.',load:'...',err:'Something failed. Reload; all is saved.',nogl:'Update your browser to see the 3D.',need1:'1 more to unlock',needn:'# more to unlock',lockd:'locked'},
de:{title:'Monumundo',rec:'Rekord!',won7:'Eines der Neuen Sieben Weltwunder',won0:'Letztes erhaltenes Weltwunder der Antike',drag:'Zum Bewegen ziehen',turn:'Tippen zum Drehen',soft:'Zum Senken ziehen',aim:'Zum Ziel ziehen',drop:'Schnell nach unten wischen',tap:'Tippen zum Füllen',crown:'Zum Ziel bringen',prize:'Prämie',perfect:'Perfekt!',good:'Gut!',waste:'Reste werden Schutt',over:'Voll? Baustopp!',world:'Welt',shop:'Shop',ranking:'Rangliste',full:'Container voll!',dumpq:'Container',empty:'Leeren',buy:'Münzen kaufen',broke:'Keine Münzen mehr',brokep:'Kaufe Münzen, um die Lücken zu füllen.',use:'Münzen leeren den Container und füllen Lücken. Am Ende jedes Bauwerks bekommst du mehr.',free:'Testversion: Es wird nichts berechnet.',again:'Neustart',works:'Aufgaben',done:'fertig',all3:'Alle 3 geschafft!',whole:'Welt vollständig!',next:'Weiter',play:'Spielen',cont:'Fortsetzen',pause:'Pause',snd:'Ton',home:'Start',help:'Hilfe',langc:'Sprache',fresh:'Neues Spiel',freshq:'Von vorn beginnen?',fresht:'Löscht Münzen und Aufgaben auf diesem Gerät.',yes:'Alles löschen',back:'Zurück',pcs:'Teile',combo:'Kombo',pt_:'Pkt.',max:'Max',save:'Sichern',name:'Dein Name',me:'Ich',local:'Gerät',global:'Online',none:'Spiel das erste!',fail:'Rangliste ist offline.',load:'...',err:'Etwas ging schief. Lade neu; alles ist gespeichert.',nogl:'Aktualisiere den Browser für 3D.',need1:'Noch 1 Bauwerk',needn:'Noch # Bauwerke',lockd:'gesperrt'},
fr:{title:'Monumundo',rec:'Record !',won7:'Une des Sept Nouvelles Merveilles du monde',won0:'Dernière Merveille antique encore debout',drag:'Glisse pour déplacer',turn:'Touche pour tourner',soft:'Tire pour descendre',aim:'Glisse vers la cible',drop:'Glisse vite vers le bas',tap:'Touche pour boucher',crown:'Amène à la cible',prize:'Prime',perfect:'Parfait !',good:'Bien !',waste:'Le surplus devient gravats',over:'Plein ? Chantier arrêté !',world:'Monde',shop:'Boutique',ranking:'Classement',full:'Benne pleine !',dumpq:'Benne',empty:'Vider',buy:'Acheter des pièces',broke:'Plus de pièces',brokep:'Achète des pièces pour boucher les trous.',use:'Les pièces vident la benne et bouchent les trous. Tu en gagnes à la fin de chaque monument.',free:"Version d'essai : rien n'est facturé.",again:'Recommencer',works:'défis',done:'fait',all3:'Les 3 sont faits !',whole:'Monde complet !',next:'Suivant',play:'Jouer',cont:'Continuer',pause:'Pause',snd:'Son',home:'Accueil',help:'Aide',langc:'Langue',fresh:'Nouveau',freshq:'Tout recommencer ?',fresht:'Efface les pièces et les défis de cet appareil.',yes:'Tout effacer',back:'Retour',pcs:'blocs',combo:'Combo',pt_:'pts',max:'Max',save:'Valider',name:'Ton nom',me:'Moi',local:'Appareil',global:'En ligne',none:'Joue le premier !',fail:'Classement hors ligne.',load:'...',err:'Un problème est survenu. Recharge ; tout est sauvegardé.',nogl:'Mets à jour le navigateur pour voir la 3D.',need1:'Encore 1 monument',needn:'Encore # monuments',lockd:'verrouillé'},
ja:{title:'Monumundo',rec:'新記録!',won7:'新・世界七不思議の一つ',won0:'現存する最後の古代七不思議',drag:'ドラッグで移動',turn:'タップで回転',soft:'下に引いて下ろす',aim:'目標まで動かそう',drop:'下にすばやくスワイプ',tap:'タップで穴うめ',crown:'目標まで動かそう',prize:'賞金',perfect:'パーフェクト！',good:'いいね！',waste:'はみ出すとガレキに',over:'満杯で工事ストップ！',world:'世界',shop:'ショップ',ranking:'ランキング',full:'コンテナが満杯！',dumpq:'コンテナ',empty:'空にする',buy:'コインを買う',broke:'コインがありません',brokep:'穴をうめるにはコインが必要です。',use:'コインでコンテナを空にし、穴をうめます。建物が完成するたびにもらえます。',free:'テスト版：料金はかかりません。',again:'やり直す',works:'チャレンジ',done:'完了',all3:'3つ達成！',whole:'世界を制覇！',next:'次へ',play:'プレイ',cont:'つづける',pause:'一時停止',snd:'音',home:'ホーム',help:'ヘルプ',langc:'言語',fresh:'最初から',freshq:'最初から始めますか？',fresht:'この端末のコインと記録を消します。',yes:'すべて消す',back:'戻る',pcs:'ピース',combo:'コンボ',pt_:'点',max:'最高',save:'保存',name:'名前',me:'自分',local:'この端末',global:'オンライン',none:'最初の一つを作ろう！',fail:'ランキングに接続できません。',load:'...',err:'問題が発生しました。再読み込みしてください。記録は保存済みです。',nogl:'3Dを見るにはブラウザを更新してください。',need1:'あと1つで解放',needn:'あと#つで解放',lockd:'ロック中'}};
/* the languages of the game, each by its own name; the order is that of the texts of the works */
const LANGS=[['pt','Português'],['en','English'],['es','Español'],['de','Deutsch'],['fr','Français'],['ja','日本語']],CODES=LANGS.map(l=>l[0]);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('arranha.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('arranha.'+k,JSON.stringify(v))}catch{}}};
let lang=store.get('lang',(l=>CODES.includes(l)?l:'en')((navigator.language||'pt').slice(0,2).toLowerCase())),snd=store.get('snd',true);
const t=k=>T[lang][k],L_=()=>CODES.indexOf(lang),num=n=>Math.round(n).toLocaleString(lang),clamp=(a,b,c)=>Math.max(a,Math.min(b,c));
/* ---- player ---- */
const GAP=5,EMPTY=30,LAST=LM.length-1,PACKS=[[100,'R$ 4,90','US$ 0.99'],[300,'R$ 9,90','US$ 1.99'],[1000,'R$ 24,90','US$ 4.99']];
const NEW=()=>({coins:60,best:{},n:0,hint:{}});
const S=Object.assign({...NEW(),d:1},store.get('me5')||(()=>{const o=store.get('save4');return o?.v===4?{coins:20+Math.min(200,(o.cash||0)*3)}:{}})());
/* three challenges in every work, one for each number of pieces: the best score of each, 0 while it is not done */
for(const k in S.best){const o=S.best[k];if(!o.p){const p=[0,0,0];p[S.d]=Math.max(1,o.s||0);S.best[k]={p}}}
const pts=(i,d)=>S.best[LM[i].id]?.p?.[d]||0,left=i=>[0,1,2].filter(d=>!pts(i,d)),tasks=()=>LM.reduce((a,l,i)=>a+3-left(i).length,0),ALL3=LM.length*3,BONUS=30;
/* where to go next: the first open work without this size, starting after i; then any challenge still missing */
function nextUp(i,d){const n=Math.min(S.n,LAST);for(let k=1;k<=n+1;k++){const j=(i+k)%(n+1);if(!pts(j,d))return[j,d]}for(let j=0;j<=n;j++)if(left(j).length)return[j,left(j)[0]];return null}
/* works 0..S.n are open, and so is any work already built: the route can change without closing anything */
const built=i=>left(i).length<3,lockd=i=>i>S.n&&!built(i),advance=()=>{while(S.n<LAST&&built(S.n))S.n++};
S.n=Math.min(LAST,Math.max(S.n,LM.filter((l,i)=>built(i)).length));advance();
if(S.hint.drop&&Object.keys(S.best).length)S.hint.turn=1;
const keep=()=>store.set('me5',S);
const P={i4:['####'],i3:['###'],o:['##','##'],i2:['##'],v:['#.','##'],s:['.##','##.'],z:['##.','.##'],l:['#..','###'],j:['..#','###'],t:['.#.','###'],i1:['#'],u:['#.#','###'],w:['#..','##.','.##'],l5:['#...','####'],p5:['##.','###'],t5:['###','.#.','.#.']};
const WT={i4:2,i3:3.8,o:2.6,i2:1.7,v:3.8,s:1.6,z:1.6,l:2.6,j:2.6,t:2.6,i1:.22,u:1,w:1,l5:1,p5:1.3,t5:1},BIG=['u','w','l5','p5','t5'],KEYS=Object.keys(P),ROT={o:1,i1:1,i4:2,i3:2,i2:2,s:2,z:2};
let junk=[],winH=0,gust=null,calm=9000,G=null,mode='home',paused=false,world,stat,blocks,pg,VW,VH,ppu=30,dpr=1,OX;

/* ---- the grid: harder levels cut the same landmark into smaller cells, like a jigsaw ---- */
let W=12,U=1,V=1,PLAN=[],FD=2,ZONE=4,ARCH=false;
/* every work has its own cells for each size, traced from the finished work itself (plans.js) */
const cutC=new Map();function cutPlan(i,d){const l=LM[i],q=FINE[l.id];if(q){const k=l.id+d;let o=cutC.get(k);if(!o){const w=[14,17,20][d],n=Math.ceil(w/4),plan=q[d+1].match(new RegExp('.{'+n+'}','g')).map(h=>[...parseInt(h,16).toString(2).padStart(w,'0')].map(c=>c==='1'?'#':'.').join('')),v=q[0]/plan.length;cutC.set(k,o={w,u:12/w,v,fd:Math.round(2.3/v),plan})}return o}return cutOld(i,d)}
function cutOld(i,d){const p=LM[i].plan,w=[14,17,20][d],u=12/w,n=Math.round(p.length/u),v=p.length/n;return{w,u,v,fd:Math.round(2.3/v),plan:Array.from({length:n},(_,l)=>{const r=p[Math.min(p.length-1,Math.floor((l+.5)*v))];return Array.from({length:w},(_,c)=>r[Math.floor((c+.5)*u)]).join('')})}}
function setGrid(i,d){const q=cutPlan(i,d);W=q.w;U=q.u;V=q.v;PLAN=q.plan;FD=q.fd;ZONE=4+(d>1);ARCH=PLAN.some((r,l)=>[...r].some((x,c)=>x!=='#'&&PLAN.slice(l+1).some(z=>z[c]==='#')))}
const cellsIn=(i,d)=>{const q=cutPlan(i,d);return q.plan.join('').split('#').length-1+q.fd*q.w},est=(i,d)=>Math.round(cellsIn(i,d)/3.55/5)*5;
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
let fall,lockT,resets,drop,wait,rep,jobs,glow=[],bits=[],pops=[],fly=[],fw=[],shake=0,cam={},vis={x:0,y:0,r:0},hook={x:0,y:8},light=0,tm=0,dirty=true,tick=0,crown=null,hint=null,lean=0,purse=S.coins,moved=0,span=20,aim=null,swing=0;
const hang=()=>mode==='play'&&!paused&&crown?.s==='hang';
const live=()=>mode==='play'&&!paused&&!drop&&!crown&&G?.a;
const hit=(a,dx=0,dy=0,s=a.s)=>hits(G,s,a.x+dx,a.y+dy);
const mult=()=>Math.min(5,1+Math.floor(G.combo/3));
const cap=()=>G?Math.round(CNT[1]*[.24,.17,.13][G.d])+4:0;
/* time from crane to site: a little shorter at every new site, and as each one rises */
/* how long a piece takes to come down: every work starts slow and speeds up with each piece that is set, to almost three times as fast; later works are quicker from start to end */
const speed=()=>{const p=CNT[0]/CNT[1],h=hardness(),b=[13500,11500,9500][G.d],from=b*1.15*.95**h,to=b*.42*.93**h;/* the second half goes faster still */const q=p<.5?1:.8-.12*(p-.5)*2;return Math.max(42,Math.max(1600,from*(to/from)**p*q)/Math.max(8,span))};
function begin(i,d=S.d){setGrid(i,d);G={v:10,id:LM[i].id,i,d,ws:0,fx:0,w:0,sc:0,combo:0,got:0,pn:0,a:null,nx:null,rev:0,t:0};G.g=Array.from({length:L1()+FD},()=>Array(W).fill(0));start()}
function start(){setGrid(G.i,G.d);sync();junk=[];document.body.classList.remove('tut');Object.assign(job,{x:0,to:0,mood:0,sad:0,b:undefined});gust=null;calm=9000;drop=rep=crown=null;jobs=[];wait=0;glow=[];bits=[];pops=[];fly=[];lean=0;paused=false;mode='play';hint=null;show('game');hudH=$('hud').getBoundingClientRect().bottom||hudH;setModel(G.i);hud();fitInit();setPlace(G.i,false);facade();
 if(CNT[0]>=CNT[1])return raise();spawn();if(G.a)hook={x:wx(vis.x+G.a.s[0].length/2),y:wy(vis.y+G.a.s.length)+.8}}
const place=a=>{vis={x:a.x,y:a.y+1.1,r:0}};
/* pieces leave from just under the crane, wherever the camera has it */
function mk(k){const s=shape(k),y=Math.floor((frameAt().jy-2.7)/V)-s.length;return{k,s,x:(W-s[0].length)>>1,y}}
const openCell=g=>{const z=zoneTop(g),F_=new Set(FL.map(q=>q.join()));for(let l=BASE;l<z;l++)for(let c=0;c<W;c++)if(need(g,l,c)&&!F_.has(c+','+l))return true;return false};
function spawn(){if(mode!=='play'||crown)return;if(!openCell(G)){G.a=null;wait=1;return}wait=0;const new_=!S.hint.drop&&!G.pn,k=new_?'o':G.nx||order(G);G.a=mk(k);G.nx=new_&&!S.hint.turn?'i3':order(after(G,k),[k]);fall=lockT=resets=0;span=G.a.y-BASE;place(G.a);drawNext();if(!hint){if(!S.hint.drop)teach();else if(!S.hint.turn&&ROT[k]!==1)setHint('turn')}save()}
/* ---- lessons: each move is asked for once, while the piece waits ---- */
/* three steps, no more: carry the piece to the target, drop it, turn the next one. The first piece is a square, so its shape never matters */
const STEPS=['aim','drop','turn'];
function teach(){moved=0;const o_=cellsOf(G.a.s,0,0),L=places(G,G.a.k).filter(p=>cellsOf(p.s,0,0)===o_);aim=L.filter(p=>!p.w&&!p.h).sort((a,b)=>a.y-b.y||Math.abs(b.x-W/2)-Math.abs(a.x-W/2))[0]||L.sort((a,b)=>rate(a)-rate(b))[0];setHint('aim')}
const cellsOf=(s,x,y)=>{const o=[];each(s,x,y,(c,l)=>o.push(c+','+l));return o.sort().join(';')};
const onAim=()=>aim&&G.a&&cellsOf(G.a.s,G.a.x,G.a.y-ghost())===cellsOf(aim.s,aim.x,aim.y);
function setHint(k){hint=k?{k,t:0}:null;document.body.classList.toggle('tut',k==='dump')}
function did(k){if(hint?.k!==k)return;const n=STEPS.indexOf(k);if(n){S.hint[k]=1;keep();setHint(null);if(k==='drop')aim=null}else{moved=0;setHint(STEPS[n+1])}if(n>=0)sfx('floor');checkAim()}
function checkAim(){if(hint?.k==='aim'&&onAim())setHint('drop');else if(hint?.k==='drop'&&!onAim())setHint('aim')}
/* the first rubble stops the game and shows where it goes; any touch goes on */
function seen(e){if(hint?.k!=='dump')return;e?.preventDefault?.();e?.stopPropagation?.();if(hint.t<700)return;did('dump');if(!S.hint.tap&&FL.length)setHint('tap')}
for(const k of['pointerdown','keydown'])addEventListener(k,e=>{if(mode==='play'&&!paused&&!e.target.closest?.('#pb,#sn3'))seen(e)},true);
const nudge=()=>{if(lockT&&resets++<14)lockT=0},knows=k=>!hint||!STEPS.includes(hint.k)||STEPS.indexOf(hint.k)>=STEPS.indexOf(k);
function move(d){if(crown)return crownMove(d);if(!live()||hit(G.a,d))return;G.a.x+=d;nudge();sfx('tick');swing=d;if(hint?.k==='drag'&&++moved>2)did('drag');checkAim()}
function rotate(){if(crown){fitFast=crown.s==='fit';return}if(!live()||!knows('turn'))return;const a=G.a,s=turn(a.s),ox=Math.round((a.s[0].length-s[0].length)/2),X=a.s[0].length/2+vis.x,Y=a.s.length/2+vis.y;for(const dy of[0,1,2])for(const dx of[0,-1,1,-2,2])if(!hit(a,ox+dx,dy,s)){a.s=s;a.x+=ox+dx;a.y+=dy;vis={x:X-s[0].length/2,y:Y-s.length/2,r:Math.PI/2};nudge();sfx('turn');did('turn');checkAim();return}}
function soft(){if(crown){if(hang()&&hint?.k!=='crown')crown.y=Math.max(crownRest()*V,crown.y-V);return}if(!live()||!knows('soft')||hit(G.a,0,-1))return;if(hint&&G.a.y<=BASE+ZONE+3)return did('soft');G.a.y--;fall=0;if(hint?.k==='soft'&&++moved>4)did('soft')}
const ghost=()=>{let d=0;while(d<200&&!hit(G.a,0,-d-1))d++;return d};
function hard(){if(crown)return dropCrown();if(!live()||hint&&hint.k!=='drop'&&hint.k!=='tap')return;const d=ghost();G.a.y-=d;drop={y0:vis.y,y1:G.a.y,t:0,T:Math.min(330,90+d*V*12)};sfx('whoosh');did('drop')}
const DUST={blk:['#efe2c4','#cdb992'],str:['#d8d3c7','#a8a398'],stl:['#b5533c','#d8d3c7'],lat:['#8b6547','#c9a27e']};
function burst(c,l,n,s,big){const q=l<0?['#cfcac0','#a8a398']:DUST[lm().m];for(let i=0;i<n;i++)bits.push({x:cx(c)+(Math.random()-.5)*U,y:wy(l)+.1+Math.random()*(big?.8:.2),z:F+Math.random()*.4,vx:(Math.random()-.5)*(big?3.4:2),vy:Math.random()*(big?3.6:1.8),vz:big?1.5+Math.random()*2.5:Math.random(),t:big?1.4:.7,s:s*(.5+Math.random()),w:4+Math.random()*7,c:q[Math.random()*2|0]})}
/* words and coins, placed in scene units */
const pop=(s,x,y,o={})=>pops.push({s,x,y,t:0,...o});
/* coins come at the end of a site: by its size and by how clean the work was */
const prizeOf=(cells,d,n)=>Math.round(8+cells*[.14,.12,.11][d]*[.75,1,1.3][n-1]),prize=n=>prizeOf(CNT[1],G.d,n);
function earn(n,x,y){S.coins+=n;G.got+=n;for(let i=0;i<Math.min(9,Math.ceil(n/2));i++)fly.push({x:x+(Math.random()-.5)*2,y:y+Math.random()*.6,t:-i*55})}
const lift_=()=>{const a=G.a;if(a)while(hit(a)){a.y++;vis.y++}};
function settle(cells){sync();lift_();const rows=[...new Set(cells.map(q=>q[1]))].filter(l=>rowDone(G,l));for(const l of rows){for(let c=0;c<W;c++)if(at(G,l,c))glow.push({c,l,t:-c*20})}
 if(rows.length){G.sc+=60*rows.length*rows.length*mult();sfx(rows.length>1?'win':'floor');buzz(20);if(rows.length>1)pop(t('perfect'),0,wy(rows[0])+1.6,{big:1,col:'#ffd257'})}
 if(CNT[0]>=CNT[1]){raise();return true}return false}
function lock(){const a=G.a,j=judge(G,a.s,a.x,a.y),mx=wx(a.x+a.s[0].length/2),bad=[];each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))bad.push([c,l])});G.a=null;drop=null;lockT=0;G.pn++;
 for(const[c,l]of j.ok){G.g[l+FD][c]=G.pn;glow.push({c,l,t:0});burst(c,l,2,.05)}for(const[c,l]of bad)burst(c,l,8,.15,true);shake=j.w?.16:.05;if(!j.w)buzz(8);job.to=clamp(-4.4,4.4,mx);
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
/* it hangs a few cells to one side: it has to be brought over its outline, exactly like any other piece */
/* ---- the crew fits the real facade, cell by cell, over the rough blocks ---- */
let fits=[],fitRow=0,fitFast=false,full=[],left_=[],fitD=null,fitN=0,FR=null,PR=[];const FT_=300;
const fitGoal=()=>BASE>=L1()?L1():Math.max(0,BASE-1),near=(l,c)=>{for(let d=0;d<W;d++)for(const q of[c-d,c+d])if(q>=0&&q<W&&PLAN[l][q]==='#')return q;return-1};
function fitInit(){FIT.t.value?.dispose();fitD=new Uint8Array(W*L1());const x=new THREE.DataTexture(fitD,W,L1(),THREE.RedFormat);x.needsUpdate=true;FIT.t.value=x;FIT.g.value.set(W,L1(),U,V);fits=[];fitFast=false;fitRow=fitGoal();fitD.fill(255,0,fitRow*W);full=PLAN.map((_,l)=>l<fitRow);left_=PLAN.map(r=>r.split('#').length-1);fitN=0;dirty=true}
/* while it is built, the work is pressed into the same depth as the pieces: every cell of it is exactly where its piece fell.
   finished, it gets its full depth back */
function depth(play){const M_=landmark(cur);if(!M_.zr){const b=new THREE.Box3(),q=new THREE.Vector3();const put=(o,y)=>{for(const m of o.children){m.geometry.computeBoundingBox();const e=m.geometry.boundingBox;b.expandByPoint(q.set(0,0,e.min.z*o.scale.z+y));b.expandByPoint(q.set(0,0,e.max.z*o.scale.z+y))}};put(M_.body,M_.z0);if(!M_.one)put(M_.top,M_.pz);M_.zr=[b.min.z,b.max.z]}const[a,b]=M_.zr,k=play?Math.min(1,2.52/(b-a)):1,c=play?-.03-k*(a+b)/2:0;for(const g of[tower,crownG]){g.scale.z=k;g.position.z=c}return c+k*M_.pz}
/* one row at a time while pieces fall; all that is missing when the last piece is in, from both sides */
function fitStep(dt){const g=fitGoal();if(fitRow<g){const end=g>=L1(),L=[];for(let l=fitRow;l<g;l++){if(!left_[l]){fitD.fill(255,l*W,(l+1)*W);full[l]=true;FIT.t.value.needsUpdate=true}const r=[];for(let c=0;c<W;c++)if(PLAN[l][c]==='#')r.push(c);if(l%2)r.reverse();for(const c of r)L.push([c,l])}fitRow=g;
  const n=L.length,gap=end?clamp(22,60,4200/n):clamp(24,55,900/n),k=[0,0];if(end)for(const[c,l]of L){const s=c<W/2?0:1;fits.push({c,l,s,t:-gap*2*k[s]++})}else L.forEach(([c,l],i)=>fits.push({c,l,s:0,t:-gap*i}))}
 if(!fits.length)return;const f=dt*(fitFast?5:1);let on=false;for(const j of fits){if(j.t<0&&j.t+f>=0){const o=lifts_[lifts_[j.s].on?j.s:0];j.x0=o.x+(fitN++%2?.72:-.72);j.y0=o.y+1.15}j.t+=f;if(j.t>=FT_){on=true;for(let c=0;c<W;c++)if(near(j.l,c)===j.c)fitD[j.l*W+c]=255;glow.push({c:j.c,l:j.l,t:190});if(!--left_[j.l]){full[j.l]=true;dirty=true}if(fitN%3===0)bits.push({x:cx(j.c),y:wy(j.l+.5),z:F+.1,vx:(Math.random()-.5)*2,vy:1+Math.random()*1.5,vz:1.4,t:.35,s:.06,w:8,c:'#fff3b0'})}}
 if(on){FIT.t.value.needsUpdate=true;sfx('fit',fitN);fits=fits.filter(j=>j.t<FT_)}}
function drawFits(){const L=[];for(const j of fits){if(j.t<0)continue;const k=Math.min(1,j.t/FT_),e=1-(1-k)**3,s=.45+.6*Math.min(1,k*1.4)-(k>.8?(k-.8)*.25:0);L.push({x:j.x0+(cx(j.c)-j.x0)*e,y:j.y0+(wy(j.l+.5)-j.y0)*e+Math.sin(k*3.14)*.25,z:F+.95-.83*k*k,r:(1-k)*.9,w:U*s,h:V*s,uv:[j.c/W,j.l/L1(),1/W,1/L1()]})}world.drawPanels(L)}
/* pictures of the finished front and, later, of each crown part */
function only(o,f){const w=world,h=w.sc.children.filter(q=>q.visible&&!q.isLight&&q!==o),v=o.visible,k=FIT.k.value,c=cut.constant;for(const q of h)q.visible=false;o.visible=true;FIT.k.value=0;cut.constant=99;w.sc.fog.near=600;w.sc.fog.far=900;f();for(const q of h)q.visible=true;o.visible=v;FIT.k.value=k;cut.constant=c;dirty=true}
function facade(){if(noPaint)return;const M_=landmark(cur),h=wy(L1()),r=Math.min(56,1800/h);FR?.dispose();FR=world.RT(Math.round(12*r),Math.round(h*r));M_.body.visible=true;M_.top.visible=false;light=0;lights(h/2);depth(true);only(tower,()=>world.shoot(FR,-6,6,0,h));world.panels.material.uniforms.map.value=FR.texture}
function partPics(){if(noPaint)return;const M_=landmark(cur),h=M_.ch+2;for(const q of PR)q.dispose();depth(true);PR=M_.parts.map((p,i)=>{const q=world.RT(512,Math.round(h*32));M_.parts.forEach((o,j)=>o.g.visible=j===i);p.abs?p.g.position.set(0,0,M_.z0):p.g.position.set(M_.hx||0,M_.topY,M_.pz);p.set();only(crownG,()=>world.shoot(q,-8,8,M_.topY-1,M_.topY-1+h));return q})}
function raise(){G.a=null;rep=null;jobs=[];wait=0;setHint(null);crown={n:0,t:0,s:'fit',x:0,y:9,c:0,miss:0};sfx('win');buzz(40);dirty=true;save();partPics()}
/* each last part on the same grid as the pieces: which cells above the work it fills */
function crownFit(p,a,W_,H_,R,x0){/* the shape that shows where it goes: cells laid over the part itself, not over the columns of the work, so that it is always centred on its place */
 let l=W_,r=-1,b=H_,t=-1;for(let y=0;y<H_;y++)for(let x=0;x<W_;x++)if(a[y*W_+x]){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)}if(r<0){l=r=W_>>1;b=t=0}r++;t++;
 const w=(r-l)/R,h=(t-b)/R,nx=Math.max(1,Math.round(w/U)),ny=Math.max(1,Math.round(h/V)),on=[],K=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let n=0,s=0;for(let y=Math.floor(b+(t-b)*j/ny);y<b+(t-b)*(j+1)/ny;y++)for(let x=Math.floor(l+(r-l)*i/nx);x<l+(r-l)*(i+1)/nx;x++){n++;s+=a[y*W_+x]||0}K.push([i,j,n?s/n:0]);if(n&&s/n>=.42)on.push([i,j])}
 /* thin ends count too: every row and column of it shows at least its fullest cells */
 for(const[ax,N]of[[1,ny],[0,nx]])for(let n=0;n<N;n++)if(!on.some(q=>q[ax]===n)){const c=K.filter(q=>q[ax]===n),b=Math.max(...c.map(q=>q[2]));for(const q of c)if(q[2]>=b*.97)on.push([q[0],q[1]])}
 const u=Math.max(w/nx,.55*U),v=Math.max(h/ny,.5*V);p.fit={x:x0+(l+r)/2/R,y:b/R,u,v,nx,on,w:u*nx,h:v*ny}}
function crownCells(){const M_=landmark(G.i),key=W+':'+V;if(M_.cellsK===key)return M_.cells;const R=14,C0=-4,CN=W+8,RN=Math.ceil(M_.ch/V)+1,W_=Math.ceil(CN*U*R),H_=Math.ceil(RN*V*R),K=M_.parts.map(p=>{const a=new Uint8Array(W_*H_),s=p.g.scale.x,ox=p.abs?0:M_.hx||0,oy=p.abs?0:M_.topY,x0=C0*U-6;
  for(const m of p.g.children){const q=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:q.count;const P=j=>{const k=ix?ix.getX(j):j;return[(q.getX(k)*s+ox-x0)*R,(q.getY(k)*s+oy-M_.topY)*R]};for(let j=0;j<n;j+=3){const A=P(j),B=P(j+1),C=P(j+2),D=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(D)<1e-6)continue;const y1=Math.min(H_-1,Math.max(A[1],B[1],C[1])),x1=Math.min(W_-1,Math.max(A[0],B[0],C[0]));for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=y1;y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));x<=x1;x++){const X=x+.5,Y=y+.5,u=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/D,v=((C[0]-B[0])*(Y-B[1])-(C[1]-B[1])*(X-B[0]))/D,w=((A[0]-C[0])*(Y-C[1])-(A[1]-C[1])*(X-C[0]))/D;if(u<0||v<0||w<0)continue;if(p.ax){const t=p.ax==='x'?X/R+x0-ox:Y/R+M_.topY-oy;if(t<p.lo||t>p.hi)continue}a[y*W_+x]=1}}}
  crownFit(p,a,W_,H_,R,x0);
  const k=[];for(let l=0;l<RN;l++)for(let c=0;c<CN;c++){let h=0,t=0;for(let y=Math.floor(l*V*R);y<Math.min(H_,(l+1)*V*R);y++)for(let x=Math.floor(c*U*R);x<Math.min(W_,(c+1)*U*R);x++){t++;h+=a[y*W_+x]}k.push(t?h/t:0)}return k});
 const out=K.map(()=>[]);for(let n=0;n<CN*RN;n++){let b=0;for(let p=1;p<K.length;p++)if(K[p][n]>K[b][n])b=p;if(K[b][n]>=.5)out[b].push([n%CN+C0,n/CN|0])}
 /* thin tips keep at least one cell on every level */
 K.forEach((k,p)=>{for(let l=0;l<RN;l++){let b=-1;for(let c=0;c<CN;c++)if(k[l*CN+c]>(b<0?.12:k[l*CN+b]))b=c;let wide=0;for(let c=0;c<CN;c++)if(k[l*CN+c]>.12)wide++;if(b>=0&&wide<4&&!out.some(o=>o.some(q=>q[1]===l&&(q[0]===b+C0||o===out[p]))))out[p].push([b+C0,l])}if(!out[p].length){let n=k.indexOf(Math.max(...k));out[p].push([n%CN+C0,n/CN|0])}});
 M_.cellsK=key;return M_.cells=out}
/* where the part would come to rest: in its place, or on top of what is already there */
function crownRest(o=crown.c){const L=crownCells(),c={n:crown.n,c:o};if(!o)return 0;let h=0;for(const[x,y]of L[c.n])for(let i=0;i<c.n;i++)for(const[a,b]of L[i])if(a===x+c.c)h=Math.max(h,b-y+1);return h}
const PB=(p,c)=>(landmark(G.i).hx||0)+p.x+c*U;
function crownMove(d){const p=landmark(G.i).parts[crown.n];if(!hang()||Math.abs(PB(p,crown.c+d))+p.w/2>7.7&&Math.abs(crown.c+d)>Math.abs(crown.c))return;if(crownRest(crown.c+d)*V>crown.y)return;crown.c+=d;sfx('tick');swing=d;did('crown')}
function dropCrown(){if(!hang()||hint?.k==='crown'||crown.t<150)return;crown.s='fall';crown.x=crown.c*U;crown.y0=crown.y;crown.t=0;crown.rest=crownRest()*V;crown.T=130+Math.max(0,crown.y-crown.rest)*42;sfx('whoosh')}
function crownStep(dt){const M_=landmark(G.i),c=crown,p=M_.parts[c.n];c.t+=dt;/* c is how many cells it is off its place; x and y follow */
 if(c.s==='fit'){if(!fits.length&&fitRow>=L1()){c.s='up';c.t=0;c.new=1;sfx('floor');dirty=true}return}
 if(c.s==='up'){if(c.new){c.new=0;c.miss=0;dirty=true;/* it starts to one side, where the way to its place is free of what already stands */
   const way=q=>{let h=0;for(let i=1;i<=Math.abs(q);i++)h=Math.max(h,crownRest(i*Math.sign(q)));return h*V},fit=q=>Math.abs(PB(p,q))+p.w/2<=7.6,all=[2,3,4,5,-2,-3,-4,-5,1,-1].filter(fit),o=all.filter(q=>Math.abs(q)>1&&way(q)<=2.6),z=o.length?o[Math.random()*o.length|0]:(all.length?all:[1,-1]).sort((a,b)=>way(a)-way(b))[0];c.c=z;c.x=z*U;c.h0=Math.max(5,way(z)+2.4)}
  const k=Math.min(1,c.t/800);c.y=c.miss?c.y1+(c.h0-c.y1)*k:c.h0+(1-k)*4;if(k>=1){c.s='hang';c.t=0;if(!S.hint.crown)setHint('crown')}}
 else if(c.s==='hang'){c.x=ez(c.x,c.c*U,dt,46);if(hint?.k!=='crown')c.y-=dt*5/([7900,6800,5800][G.d]*Math.pow(.93,hardness())*(1-.12*c.n));const h=crownRest()*V;if(c.y<=h){c.y=h;c.x=c.c*U;landed()}}
 else if(c.s==='fall'){const k=Math.min(1,c.t/c.T);c.y=c.y0+(c.rest-c.y0)*k*k;if(k>=1)landed()}}
/* over its outline it is fixed; anywhere else it breaks an edge, leaves rubble and goes back up */
function landed(){const M_=landmark(G.i),c=crown,p=M_.parts[c.n],X=PB(p,c.c),Y0=M_.topY+Math.max(0,p.y0)+c.y+.1,ok=!c.c;for(let i=0;i<(ok?10:16);i++)bits.push({x:X+(Math.random()-.5)*p.w,y:Y0,z:F,vx:(Math.random()-.5)*3,vy:Math.random()*2,vz:1+Math.random(),t:.7,s:ok?.07:.13,w:6,c:ok?'#fff6e0':'#a8a398'});
 if(!ok){c.miss++;c.y1=c.y;c.s='up';c.t=0;shake=.22;G.w+=2;G.ws+=2;G.combo=0;sfx('crash');buzz(60);pop('+2',X,Y0+1,{icon:'skip',col:'#ff6a4d'});for(let i=0;i<6;i++)junk.push({x:X+(Math.random()-.5)*p.w*.6,y:Y0,t:-150-i*60,s:4+Math.random()*3|0,k:Math.random()*3|0});hud();if(G.ws>=cap())lose();return}
 const q=c.miss?1:2;G.sc+=[20,60,150][q]*(1+(hardness()>>2));pop(t(q>1?'perfect':'good'),X,M_.topY+p.y1+.8,{big:1,col:q>1?'#ffd257':'#fff'});shake=.12;sfx('thud');sfx('hit',3+c.n*2);if(++c.n>=M_.parts.length){crown=null;win()}else{c.s='up';c.t=0;c.new=1}}
/* the same marks as for any piece: white where it fits, red where it does not, orange around what hangs */
function marks(ok,bd){const e=[],set=new Map();for(const[c,l]of bd)set.set(c+','+l,0);for(const[c,l]of ok)set.set(c+','+l,1);for(const[k,v]of set){const[c,l]=k.split(',').map(Number);for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]])if(set.get((c+dx)+','+(l+dy))!==v)e.push(dy?[cx(c),wy(l+.5+dy*.5),U+.08,.08,!v]:[cx(c)+dx*U/2,wy(l+.5),.08,V+.08,!v])}world.cells(world.gOk,ok,F+.08,U,V);world.cells(world.gBad,bd,F+.08,U,V);world.edges(e,F+.09)}
const fitCells=(n,dx=0,dy=0)=>{const M_=landmark(G.i),f=M_.parts[n].fit,z=crown?depth(true):F+.05;/* with the rest of the outline while the pieces are laid, on the work itself once it stands */return f.on.map(([i,j])=>[f.x+dx+(i+.5-f.nx/2)*f.u,M_.topY+f.y+dy+(j+.5)*f.v,f.u,f.v,z])};
function drawCrown(){const{want,lane}=world,on=mode==='play'&&crown&&crown.s!=='fit';want.visible=!!(on&&PR[crown.n]);if(!on)return;const M_=landmark(G.i),p=M_.parts[crown.n],h=M_.ch+2,x=crown.s==='hang'?crown.x:crown.c*U;
 if(want.visible){const u=want.material.uniforms;want.scale.set(16,h,1);want.position.set(x,M_.topY-1+h/2+crown.y,depth(true));u.map.value=PR[crown.n].texture;u.col.value.set('#ff7a00');u.op.value=0;u.sz.value.set(16,h);u.uv0.value.set(U,V,x,0)}
 if(crown.s==='up')return;crownCells();const f=p.fit,r=crownRest()*V,X=f.x+crown.c*U,Y=M_.topY+f.y+r,ok=!crown.c,z=depth(true);
 if(crown.s==='hang'){const on=new Set(f.on.map(q=>q+'')),e=[],o=[X-f.w/2,Y];for(const[i,j]of f.on)for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]])if(!on.has((i+dx)+','+(j+dy)))e.push(dy?[o[0]+(i+.5)*f.u,o[1]+(j+.5+dy*.5)*f.v,f.u+.08,.08,!ok]:[o[0]+(i+.5+dx*.5)*f.u,o[1]+(j+.5)*f.v,.08,f.v+.08,!ok]);
  const c=fitCells(crown.n,crown.c*U,r);world.cells(world.gOk,ok?c:[],z,U,V);world.cells(world.gBad,ok?[]:c,z,U,V);world.edges(e,z+.01)}
 const y0=Y+f.h,y1=M_.topY+f.y+crown.y;if(crown.s==='hang'&&y1>y0+.3){lane.visible=true;lane.scale.set(f.w,y1-y0,1);lane.position.set(f.x+crown.x,(y0+y1)/2,-F-.1)}}
const starsOf=g=>{const n=g.w+g.fx,k=CNT[1];return n<=2+k*.03?3:n<=5+k*.08?2:1};
function win(){G.done=true;const n=starsOf(G),id=lm().id,old=pts(G.i,G.d),M_=landmark(G.i);G.got=0;const o=S.best[id]??={p:[0,0,0]};o.p[G.d]=Math.max(old,G.sc,1);const was=bestT(G.i,G.d),T_=G.t>=1000?G.t:0,rec=T_&&was&&(T_/1000|0)<(was/1000|0);if(T_&&(!was||T_<was))(o.t??=[0,0,0])[G.d]=Math.round(T_);const full=!old&&!left(G.i).length,end=full&&tasks()===ALL3;earn(prize(n)+(full?BONUS:0),0,M_.topY);advance();keep();store.set('run5',null);upload();
 mode='win';tm=0;fw=[];dirty=true;if(T_)later(()=>{if(mode==='win')pop((rec?t('rec')+' ':'')+clock(T_),0,M_.h*(full?.86:.6),{big:1,col:rec?'#ffd257':'#fff6e6'})},rec?1100:900);sfx('open');buzz(80);if(full)later(()=>{if(mode==='win')pop(t(end?'whole':'all3')+(end?'':' +'+BONUS),0,M_.h*.6,{big:1,col:'#7ee08a'})},1500);
 for(const q of world.lifts)q.visible=false;world.fixer.visible=false;named($('wn'),lm());aboutTo(G.i,$('wl2'),$('wq'));winH=0;const I=G.i;tiles($('wd'),I,-1,d=>{S.d=d;keep();begin(I,d)},G.d);$('wc').textContent='+'+num(G.got);show('win');{const e=$('win');e.style.visibility='hidden';e.hidden=false;winH=VH-e.firstElementChild.getBoundingClientRect().top+16;e.hidden=true;e.style.visibility=''}setPlace(G.i,true);later(()=>{if(mode==='win')$('win').hidden=false},2700)}
/* one card for the dumpster (at any time or when full) and for running out of coins */
const emptyCost=()=>EMPTY+15*G.rev;let why='menu';
function dumpCard(k=why){why=k;const c=cap(),w=Math.min(c,G.ws),b=k==='broke';$('dt').textContent=t({full:'full',broke:'broke',menu:'dumpq'}[k]);$('di').innerHTML=b?IC.coin:dump(w/c);$('dv').textContent=b?S.coins:w+'/'+c;$('dp').textContent=b?t('brokep'):k==='full'?Math.round(CNT[0]/CNT[1]*100)+'%':t('over');$('de').hidden=b;$('de').disabled=S.coins<emptyCost()||!G.ws;$('dc').textContent=emptyCost();$('dk').hidden=!(k==='menu'||b&&S.coins>=GAP);$('dr').hidden=k==='menu'}
function lose(k='full'){mode='lose';tm=0;G.a=null;rep=null;jobs=[];sfx('over');buzz(120);store.set('run5',{...G,a:null});show('lose');dumpCard(k);later(()=>{if(mode==='lose')$('lose').hidden=false},700)}
function openDump(){if(mode!=='play'||paused||hint||crown)return;paused=true;save();show('lose');$('lose').hidden=false;$('hud').hidden=false;$('purse').hidden=true;dumpCard('menu')}
function goOn(){keep();paused=false;show('game');hud();if(mode==='lose'){mode='play';spawn()}save()}
function revive(){const c=emptyCost();if(S.coins<c)return;S.coins-=c;G.rev++;G.ws=0;sfx('win');goOn()}
const later=(f,ms)=>setTimeout(f,ms);
function save(){if(G&&mode==='play')store.set('run5',{...G,a:null,nx:G.a?G.a.k:G.nx})}
const run=()=>{const r=store.get('run5');if(r?.id)r.i=LM.findIndex(l=>l.id===r.id);return r?.v===10&&LM[r.i]?.id===r.id&&Array.isArray(r.g)?r:null};

/* ---- screens ---- */
const SC=['home','win','lose','world','shop','rank','pause','fresh'];let from='home';
function show(s){closeInfo();$('lm').hidden=true;$('lang').setAttribute('aria-expanded',false);for(const i of SC)$(i).hidden=i!==s||s==='win'||s==='lose';const g=s==='game'||s==='pause';$('hud').hidden=!g;$('purse').hidden=g||s==='rank'||s==='pause'||s==='world';$('purse').classList.toggle('won',s==='win');$('purse').disabled=s!=='win';$('pw').hidden=s!=='win'}
function texts(){document.documentElement.lang=lang==='pt'?'pt-BR':lang;for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);for(const e of document.querySelectorAll('[data-i]'))e.innerHTML=IC[e.dataset.i];$('lgt').textContent=lang.toUpperCase();for(const e of document.querySelectorAll('.sni'))e.innerHTML=IC[snd?'snd1':'snd0'];$('nm').placeholder=t('name');$('purse').setAttribute('aria-label',t('shop'));for(const b of document.querySelectorAll('.cx'))b.setAttribute('aria-label',t('back'));homeTxt()}
const homeI=()=>{const r=run();if(r)return r.i;const i=Math.min(S.n,LAST);return left(i).length?i:nextUp(i,S.d)?.[0]??i};
/* the three sizes of a work, each with a check once it is done; sel is the one chosen, now the one just finished */
const bestT=(i,d)=>S.best[LM[i].id]?.t?.[d]||0,clock=ms=>{const s=ms/1000|0,h=s/3600|0,p=n=>String(n).padStart(2,'0');return(h?h+':'+p((s/60|0)%60):(s/60|0))+':'+p(s%60)};
function tiles(e,i,sel,f,now=-1){e.replaceChildren(...[0,1,2].map(d=>{const b=document.createElement('button'),ok=pts(i,d)>0,bt=ok?bestT(i,d):0;b.className=(ok?'ok':'')+(d===now?' now':'');if(sel>=0)b.setAttribute('aria-pressed',d===sel);b.setAttribute('aria-label',est(i,d)+' '+t('pcs')+(ok?', '+t('done'):'')+(bt?', '+clock(bt):''));b.innerHTML=`<i>${ok?IC.chk:sel<0?IC.play:''}</i><b class="num">${est(i,d)}</b><span>${t('pcs')}</span>${bt?`<u class="num">${clock(bt)}</u>`:''}`;b.onclick=()=>{ac();f(d)};return b}))}
const untouched=()=>!run()&&!S.n&&!Object.keys(S.best).length&&!Object.keys(S.hint).length;
/* the name and, at its right, the flag; the flag never falls alone on a line */
function named(e,l){const s=l.n[L_()],k=s.lastIndexOf(' ')+1,o=document.createElement('span'),f=document.createElement('i');o.className='nf_';f.className='fl';f.style.backgroundImage=flagOf(l);o.append(s.slice(k),f);e.textContent=s.slice(0,k);e.append(o)}
function homeTxt(){const i=homeI(),l=LM[i],r=run();$('hf').disabled=untouched();named($('hn'),l);$('hp').textContent=l.p[L_()];$('pt').textContent=t(r&&r.d===S.d?'cont':'play');tiles($('lv'),i,S.d,d=>{S.d=d;keep();sfx('tick');homeTxt()})}
function home(){if(mode==='play')save();mode='home';G=null;crown=drop=rep=null;paused=false;hint=null;document.body.classList.remove('tut');tm=0;dirty=true;const i=homeI();setModel(i);show('home');homeTxt();setPlace(i,true)}
const thumb=id=>{const q=THUMB.indexOf(id);return`background-position:${q%10/9*100}% ${(q/10|0)/9*100}%`};
/* a large picture of a work, turned with a finger; let go and it turns by itself back to its front. Its story below, and a lock while it is not open yet */
const FRONT=.437;
let viewI=-1,viewQ=null,viewR=0;
/* the country of a work: its flag, and its name for screen readers */
const land=(l,k)=>k===5?l.p[k].split('・')[0]:l.p[k].split(', ').pop(),flagOf=l=>flag(land(l,1));
/* year, place and the story of a work */
/* the New Seven Wonders (2007) that are in the game, and the last of the ancient ones */
const NEW7=new Set(['cristo','itza','wall','colo','taj','petra']);
function aboutTo(i,a,b){const l=LM[i],q=INFO[l.id],y=yearOf(q[0],L_());a.textContent=(y?y+' · ':'')+l.p[L_()];b.textContent=q[L_()+1];const w=l.id==='giza'?t('won0'):NEW7.has(l.id)&&t('won7');if(w){const e=document.createElement('em');e.innerHTML=IC.star;e.append(w);b.prepend(e)}}
function openInfo(i,from){const l=LM[i],lk=lockd(i),n=LM.slice(0,i).filter((l,j)=>j>=S.n&&!built(j)).length;$('ih').textContent=l.n[L_()];aboutTo(i,$('iy'),$('it'));$('if').style.backgroundImage=flagOf(l);$('if').setAttribute('aria-label',land(l,L_()));$('ig').disabled=lk;$('ig').classList.toggle('lk',lk);$('igi').innerHTML=IC[lk?'lock':'play'];$('igt').textContent=lk?t(n>1?'needn':'need1').replace('#',n):t('play');$('il').hidden=lk;let d=pts(i,S.d)&&left(i).length?left(i)[0]:S.d;const f=()=>tiles($('il'),i,d,q=>{d=q;sfx('tick');f()});if(!lk)f();$('ig').onclick=()=>{closeInfo();ac();S.d=d;keep();begin(i,d)};
 const c=$('inf').querySelector('.card'),b=from?.getBoundingClientRect();c.style.transformOrigin=b?`${b.left+b.width/2-VW/2+Math.min(200,VW/2-16)}px ${clamp(0,VH,b.top)}px`:'50% 50%';$('inf').hidden=false;$('inf').scrollTop=0;viewI=i;viewQ={a:FRONT,z:1,y:.49,hold:false,t:0};$('ip').width=0;viewDraw()}
function closeInfo(){if($('inf').hidden)return;$('inf').hidden=true;viewI=-1;if(viewQ)viewQ.hold=false;cancelAnimationFrame(viewR);viewR=0;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);still=0;dirty=true}
function comeBack(v,dt,n){if(v.hold||v.a===FRONT)return false;const d=((FRONT-v.a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;if(n>=v.t){v.s=Math.min(1,(v.s||0)+dt/350);v.a+=Math.sign(d)*Math.min(Math.abs(d),Math.max(.0006,Math.min(.0034,Math.abs(d)*.0045))*dt*v.s);if(Math.abs(d)<.003){v.a=FRONT;v.s=0;return false}}return true}
/* on the home screen the work itself turns under the finger, before its still background */
const homeQ={a:FRONT,hold:false,t:0};
function homeTurn(dt){const q=homeQ;if(mode!=='home'){q.a=FRONT;q.hold=false;tower.rotation.y=0;tower.position.set(0,0,0);tower.scale.x=tower.scale.y=1;return}
 if(q.hold||comeBack(q,dt,performance.now()))still=0;const O=ground_(landmark(cur)),X=O.map(o=>o[0]),Z_=O.map(o=>o[1]),x=(Math.min(...X)+Math.max(...X))/2,z=(Math.min(...Z_)+Math.max(...Z_))/2,c=Math.cos(q.a),s=Math.sin(q.a),w=Math.max(...O.map(o=>Math.abs((o[0]-x)*c-(o[1]-z)*s))),k=q.a===FRONT?1:Math.min(1,VW/ppu*.47/w),h=FRONT-q.a,C=Math.cos(h),N=Math.sin(h);
 tower.rotation.y=h;tower.scale.set(k,k,k);tower.position.set(x-k*(C*x+N*z),0,z-k*(C*z-N*x))}
{const e=$('home');let id=null,x0=0;e.addEventListener('pointerdown',v=>{if(id!==null||v.target!==e||mode!=='home')return;id=v.pointerId;x0=v.clientX;homeQ.hold=true;homeQ.s=0;still=0;try{e.setPointerCapture(id)}catch{}});
 e.addEventListener('pointermove',v=>{if(v.pointerId!==id)return;homeQ.a-=(v.clientX-x0)*.0115;x0=v.clientX;still=0});
 const up=v=>{if(v.pointerId!==id)return;id=null;homeQ.hold=false;homeQ.t=performance.now()+450;still=0};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up)}
function viewDraw(){if(viewR||viewI<0)return;viewR=requestAnimationFrame(()=>{viewR=0;if(viewI<0||document.hidden)return;const v=viewQ,n=performance.now(),dt=Math.min(50,n-(v.last||n));v.last=n;let go=false;
 /* the short way round, slowly off and softly in */
 go=comeBack(v,dt,n);
 try{viewShot()}catch(e){console.error(e);closeInfo();return}if(go)viewDraw();else v.last=0})}
{const cv=$('ip');let id=null,x0=0;cv.onpointerdown=e=>{if(id!==null||viewI<0)return;id=e.pointerId;x0=e.clientX;viewQ.hold=true;viewQ.s=0;try{cv.setPointerCapture(id)}catch{}};
 cv.onpointermove=e=>{if(e.pointerId!==id||viewI<0)return;viewQ.a-=(e.clientX-x0)*.0115;x0=e.clientX;viewDraw()};
 cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId!==id)return;id=null;if(viewI<0)return;viewQ.hold=false;viewQ.t=performance.now()+450;viewDraw()}}
function viewShot(){const cv=$('ip'),W_=cv.clientWidth,H_=cv.clientHeight,p=Math.min(2,devicePixelRatio||1),v=viewQ,r=world.ren,sc=world.sc,M_=landmark(viewI),pb=M_.body.parent,pt_=M_.top.parent,y=M_.top.position.clone(),sv=[M_.body.visible,M_.top.visible,cut.constant,sc.fog,FIT.k.value,VH];if(!W_)return;
 const hide=sc.children.filter(o=>o.visible&&!o.isLight),g=new THREE.Group();for(const o of hide)o.visible=false;sc.fog=null;cut.constant=99;FIT.k.value=0;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);g.add(M_.body,M_.top);sc.add(g);
 const h=M_.h,as=W_/H_,c=new THREE.PerspectiveCamera(24,as,1,400),O=ground_(M_),ex=k=>{const q=O.map(o=>o[k]);return[Math.min(...q),Math.max(...q)]},X_=ex(0),Z_=ex(1),x0=(X_[0]+X_[1])/2,z0=(Z_[0]+Z_[1])/2,R=Math.max(...O.map(o=>Math.hypot(o[0]-x0,o[1]-z0))),d=Math.max(Math.max(h*1.1+R*(.25+Math.min(.45,Math.max(0,as-1.15)*.9)),15.6/as)/2/Math.tan(.209)+3,R/Math.sin(Math.atan(Math.tan(.209)*as*.95)))/v.z;Z.set(x0,h*v.y,z0);c.position.set(x0+Math.sin(v.a)*d,h*v.y+d*.13,z0+Math.cos(v.a)*d);c.lookAt(Z);world.sun.target.position.set(0,h/2,0);world.sun.position.set(Math.sin(v.a+.2)*23,h/2+20,Math.cos(v.a+.2)*23);world.sun.target.updateMatrixWorld();
 if(cv.width!==Math.round(W_*p)){cv.width=Math.round(W_*p);cv.height=Math.round(H_*p);r.setPixelRatio(p);r.setSize(W_,H_,false)}
 VH=H_;c.updateMatrixWorld();const f=inkPass([g],c,1,[],viewI);r.render(sc,c);f();const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.drawImage(r.domElement,0,0,cv.width,cv.height);
 sc.remove(g);pb?.add(M_.body);pt_?.add(M_.top);M_.top.position.copy(y);[M_.body.visible,M_.top.visible,cut.constant,sc.fog,FIT.k.value,VH]=sv;for(const o of hide)o.visible=true}
let wLv=-1;function hud(){if(!G)return;const c=cap(),w=Math.min(c,G.ws),q=Math.ceil(w/c*6);$('wv').textContent=w+'/'+c;if(q!==wLv){wLv=q;$('wi').innerHTML=dump(q/6)}$('wst').classList.toggle('hot',w>=c*.65);$('bar').style.width=CNT[0]/CNT[1]*100+'%';const z=prize(starsOf(G)),e=$('pz');if(+e.dataset.v!==z){const dn=z<+e.dataset.v&&e.dataset.site===G.id;e.dataset.v=z;e.dataset.site=G.id;$('pv').textContent='+'+z;e.classList.remove('dn');void e.offsetWidth;if(dn)e.classList.add('dn')}}
/* the shop sells coins; in this version the packs are free, so nothing is charged */
function openShop(f){from=f;if(f==='game'){paused=true;save()}show('shop');drawShop()}
function drawShop(){$('sl').replaceChildren(...PACKS.map(([n,a,b],i)=>{const e=document.createElement('button');e.innerHTML=`<span class="ic">${IC.coin.repeat(i+1)}</span><b class="num">+${n}</b><span class="pr">${lang==='pt'?a:b}</span>`;e.onclick=()=>{S.coins+=n;purse=S.coins;keep();sfx('win');drawShop()};return e}))}
/* the pictures were taken with the game's own models and travel with it */
function openWorld(f){from=f;show('world');$('wl').replaceChildren(...LM.map((l,i)=>{const b=document.createElement('button'),lk=lockd(i),q=THUMB.indexOf(l.id);b.className=lk?'lk':left(i).length?'':'all';b.innerHTML=`<i class="th" style="background-position:${q%10/9*100}% ${(q/10|0)/9*100}%"></i>${lk?`<span class="k">${IC.lock}</span>`:''}<i class="fl"></i><b></b><span class="st">${lk?'':[0,1,2].map(d=>`<i class="${pts(i,d)?'on':''}">${est(i,d)}</i>`).join('')}</span>`;b.querySelector('b').textContent=l.n[L_()];b.querySelector('.fl').style.backgroundImage=flagOf(l);b.setAttribute('aria-label',l.n[L_()]+', '+land(l,L_())+(lk?', '+t('lockd'):', '+(3-left(i).length)+'/3'));b.onclick=()=>{ac();openInfo(i,b)};return b}));$('wt').textContent=tasks()+'/'+ALL3+' '+t('works');const w=$('world');w.scrollTop=0;for(const b of w.querySelectorAll('#wl b'))if(b.scrollWidth>b.clientWidth)b.className='hy';
 const k=(Math.min(S.n,LAST)>>2)-1;if(k>0)w.scrollTop=$('wl').children[k*4].getBoundingClientRect().top-w.firstElementChild.getBoundingClientRect().bottom-10}
/*TEST*/
/* album pictures, taken with the game's own renderer */
function shot(i){const M_=landmark(i),sc=world.sc,hide=sc.children.filter(o=>o.visible&&!o.isLight),pb=M_.body.parent,pt_=M_.top.parent,g=new THREE.Group(),y=[M_.top.position.x,M_.top.position.y,M_.top.position.z],tv=M_.top.visible,cc=cut.constant,fog=sc.fog;for(const o of hide)o.visible=false;sc.fog=null;cut.constant=99;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);g.add(M_.body,M_.top);sc.add(g);const c=new THREE.PerspectiveCamera(24,.84,1,300),h=M_.h,d=Math.max(h*1.1,15.6/.84)/2/Math.tan(.209)+3;c.position.set(d*.42,h*.5+d*.13,d*.9-1.5);c.lookAt(0,h*.49,-1.5);const r=world.ren,pr=r.getPixelRatio();world.sun.target.position.set(0,h/2,0);world.sun.position.set(14,h/2+20,18);r.setPixelRatio(1);r.setSize(504,600,false);const vh=VH;VH=600;Z.set(0,h*.49,-1.5);const f=inkPass([g],c,1,[],i);r.render(sc,c);f();VH=vh;const o=document.createElement('canvas');o.width=504;o.height=600;o.getContext('2d').drawImage(r.domElement,0,0);
 sc.remove(g);if(pb)pb.add(M_.body);if(pt_)pt_.add(M_.top);M_.top.position.set(...y);M_.top.visible=tv;for(const q of hide)q.visible=true;sc.fog=fog;cut.constant=cc;r.setPixelRatio(pr);r.setSize(VW,VH,false);render(0,performance.now());return o}
/*END*/
function setPause(p){if(mode!=='play'||paused===p)return;paused=p;if(p)save();show(p?'pause':'game')}
const on=(i,f)=>$(i).onclick=()=>{ac();f()};
on('play',()=>{const r=run();if(r&&r.d===S.d){G=r;start()}else{const i=homeI();begin(i,S.d)}});on('hw',()=>openWorld('home'));on('hs',()=>openShop('home'));on('hr',()=>openRank());on('lang',()=>langMenu($('lm').hidden));
const flip=()=>{snd=!snd;store.set('snd',snd);if(!snd)quiet?.pause();else ac();texts();sfx('tick')};for(const i of['sn1','sn2','sn3'])$(i).onclick=flip;
on('pb',()=>setPause(true));on('res',()=>setPause(false));on('ph',home);on('pr',()=>begin(G.i,G.d));on('pq',()=>{for(const k of[...STEPS,'dump','tap','crown'])delete S.hint[k];keep();setPause(false);if(G.a)teach()});
on('wst',openDump);on('coinH',()=>{if(mode==='play'&&!paused&&!hint&&!crown)openShop('game')});
/* a new game: everything from zero, with the lessons again */
on('hf',()=>show('fresh'));on('fx',home);on('fy',()=>{Object.assign(S,NEW());purse=S.coins;keep();store.set('run5',null);home()});
on('nx1',()=>{const q=nextUp(G.i,G.d);if(!q)return openWorld('win');S.d=q[1];keep();begin(...q)});on('nw',()=>openWorld('win'));on('ix',closeInfo);$('inf').onclick=e=>{if(e.target===$('inf'))closeInfo()};on('purse',()=>{if(mode==='win'&&!$('win').hidden)openShop('win')});
on('de',revive);on('db',()=>openShop('lose'));on('dk',goOn);on('lr',()=>begin(G.i,G.d));on('lh',home);on('ls',()=>openShop('lose'));
/* every menu has the same X in the same corner, and it goes back to the screen it was opened from */
/* the languages, in a small list under their button; a tap anywhere else closes it */
function langMenu(open){const m=$('lm'),b=$('lang'),was=!m.hidden;m.hidden=!open;b.setAttribute('aria-expanded',open);if(!open){if(was&&m.contains(document.activeElement))b.focus({preventScroll:true});return}
 const q=b.getBoundingClientRect(),l=$('ll');l.style.left=Math.max(8,q.left)+'px';l.style.top=q.bottom+8+'px';
 l.replaceChildren(...LANGS.map(([k,n])=>{const e=document.createElement('button');e.lang=k;e.textContent=n;e.setAttribute('aria-pressed',k===lang);e.onclick=()=>{lang=k;store.set('lang',k);texts();langMenu(false)};return e}))}
$('lm').onclick=e=>{if(e.target===$('lm'))langMenu(false)};addEventListener('resize',()=>langMenu(false));addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('lm').hidden){e.stopImmediatePropagation();langMenu(false)}},true);
const goBack=()=>{if(from==='game'){paused=false;show('game');hud()}else if(from==='lose'&&why==='broke'&&mode==='lose'&&S.coins>=GAP)goOn();else if(from==='win'||from==='lose'){if(from==='win')setModel(cur);show(from);$(from).hidden=false;if(from==='lose'){if(mode==='play')$('hud').hidden=false,$('purse').hidden=true;dumpCard()}}else home()};
on('sx',goBack);on('wx',goBack);on('rx',goBack);on('px',()=>setPause(false));addEventListener('keydown',e=>{if(e.key!=='Escape')return;const b=[...document.querySelectorAll('.cx')].reverse().find(b=>b.offsetParent&&!b.hidden);if(b){e.stopImmediatePropagation();b.click()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});addEventListener('pagehide',()=>{save();keep()});
const PC={blk:['#e9d8b0','#c7b182'],str:['#d9d4c9','#a9a498'],stl:['#b8553d','#7e3524'],lat:['#9a7250','#6a4a30']};
function drawNext(){const c=$('nx'),x=c.getContext('2d');x.clearRect(0,0,116,116);if(!G?.nx)return;const s=shape(G.nx),Z=27,ox=58-s[0].length*Z/2,oy=58-s.length*Z/2,q=BASE<0?PC.str:PC[lm().m];for(const[f,e]of[['#14263a',4],[0,0]])s.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;x.fillStyle=f||q[1];x.fillRect(ox+j*Z-e,oy+i*Z-e,Z+e*2,Z+e*2);if(!f){x.fillStyle=q[0];x.fillRect(ox+j*Z+1,oy+i*Z+1,Z-2,Z-7)}}))}

/* ---- ranking: sum of the best score of every landmark ---- */
let db=null,uid=null,canW=null,tab='l';const total=()=>Object.values(S.best).reduce((a,o)=>a+o.p.reduce((x,y)=>x+y,0),0);
(async()=>{try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d)return;db=d;uid=await u?.id?.()||null;canW=u?await u.can('data.write'):null;if(!$('rank').hidden)openRank()}catch{}})();
let upB=false;async function upload(){if(!db||!uid||canW===false||!S.name||upB)return;upB=true;try{const ref=db.doc('mundo/'+uid),s=await ref.get();if(s.exists||!s.metadata.fromCache){const o=s.exists?s.data():null;if(!o||o.score<total()||o.name!==S.name||o.stars!==tasks())await ref.set({name:S.name,score:Math.max(total(),o?.score||0),stars:tasks(),at:Date.now()})}}catch{}upB=false}
$('nf').onsubmit=async e=>{e.preventDefault();S.name=$('nm').value.trim().slice(0,14)||t('me');keep();$('nm').blur();$('nf').hidden=true;await upload();openRank()};
let rq=0;on('tl',()=>{tab='l';openRank()});on('tg',()=>{tab='g';openRank()});
async function openRank(){from='home';show('rank');if(db&&!openRank.i){openRank.i=1;tab='g'}$('tabs').hidden=!db;$('nf').hidden=!!S.name||!total();$('tl').setAttribute('aria-pressed',tab==='l');$('tg').setAttribute('aria-pressed',tab==='g');const q=++rq;$('rn').textContent='';
 if(tab==='l'){const a=LM.map((l,i)=>({name:l.n[L_()],score:pts(i,0)+pts(i,1)+pts(i,2),stars:3-left(i).length+'/3'})).filter(o=>o.score).sort((a,b)=>b.score-a.score);return list(a,()=>false)}
 $('lst').replaceChildren();$('rn').textContent=t('load');try{const s=await Promise.race([db.collection('mundo').orderBy('score','desc').limit(50).get(),new Promise((_,n)=>setTimeout(n,10000,Error('time')))]);if(q===rq)list(s.docs.map(d=>({...d.data(),id:d.id})),r=>r.id===uid)}catch{if(q===rq)$('rn').textContent=t('fail')}}
function list(a,me){$('rn').textContent=a.length?'':t('none');$('lst').replaceChildren(...a.map((r,i)=>{const li=document.createElement('li');if(me(r))li.className='me';for(const[g,v]of[['b',i+1],['span',String(r.name||'?').slice(0,18)],['em',tab==='l'?r.stars:+r.stars||0],['b',num(+r.score||0)+' '+t('pt_')]]){const e=document.createElement(g);e.textContent=v;li.append(e)}return li}))}

/* ---- sound ---- */
let A=null,AU=null,quiet=null;
/* iPhone: play as media, so the game is heard even with the silent switch on */
function ac(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 try{if(!A){A=new(window.AudioContext||window.webkitAudioContext)();AU=makeAudio(A)}if(A.state!=='running')A.resume()?.catch?.(()=>{})}catch{}
 if(!snd)return;try{if(!quiet){const n=8000,b=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);w(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);let s='';new Uint8Array(b.buffer).forEach(v=>s+=String.fromCharCode(v));quiet=new Audio('data:audio/wav;base64,'+btoa(s));quiet.loop=true;quiet.setAttribute('playsinline','')}if(quiet.paused&&!document.hidden)quiet.play()?.catch?.(()=>{})}catch{}}
/* Safari only unlocks sound when the finger lifts */
for(const e of['touchend','pointerup','click','keydown'])addEventListener(e,ac,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){quiet?.pause();A?.suspend?.()}});
function sfx(n,k=0){if(snd&&AU)try{AU.play(n,k)}catch{}}
/* the music follows the game: a little faster as the work rises, muffled while paused */
setInterval(()=>{if(AU&&A.state==='running'&&!document.hidden)try{AU.tick(snd,G&&mode==='play'?CNT[0]/CNT[1]:0,paused||mode==='lose')}catch{}},110);
/* vibration: Android directly; on iPhone only through the system switch, where iOS still allows it */
let hap=null;try{const l=document.createElement('label');l.innerHTML='<input type="checkbox" switch tabindex="-1">';l.setAttribute('aria-hidden','true');l.style.cssText='position:fixed;left:-99px;opacity:0;pointer-events:none';document.body.append(l);if('switch'in l.firstChild)hap=l}catch{}
function buzz(n){try{if(navigator.vibrate)navigator.vibrate(n);else hap?.click()}catch{}}
addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.disabled){buzz(12);if(!['sn1','sn2','sn3'].includes(b.id))sfx('btn')}},true);

/* ---- input: drag, tap, flick ---- */
let pt=null;const cv=$('cv');
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}pt={x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,t:performance.now(),m:0,p:G?.a}});
cv.addEventListener('pointermove',e=>{if(!pt||!live()&&!hang())return;if(pt.p!==G.a){pt.ax=e.clientX;pt.ay=e.clientY;pt.p=G.a;pt.m=1;pt.t=0}const st=Math.max(13,ppu*U*.92),sv=Math.max(13,ppu*V*.8);while(e.clientX-pt.ax>st){pt.ax+=st;pt.m=1;move(1)}while(pt.ax-e.clientX>st){pt.ax-=st;pt.m=1;move(-1)}if(performance.now()-pt.t>190||pt.m)while(e.clientY-pt.ay>sv){pt.ay+=sv;pt.m=1;soft()}});
cv.addEventListener('pointerup',e=>{if(!pt)return;const dt=performance.now()-pt.t,dy=e.clientY-pt.y,dx=e.clientX-pt.x,tap=!pt.m&&Math.hypot(dx,dy)<14;if(tap&&tapGap(e.clientX,e.clientY));else if(pt.t&&dt<320&&dy>45&&dy>Math.abs(dx)*1.4)hard();else if(tap)rotate();pt=null});
cv.addEventListener('pointercancel',()=>pt=null);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||mode!=='play'||!$('lose').hidden)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='p'||k==='Escape')return setPause(!paused);if(paused)return;const f={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:soft,ArrowUp:rotate,' ':hard,f:()=>{if(FL[0])send(...FL[0])}}[k];if(f){e.preventDefault();if(e.repeat&&(k==='ArrowUp'||k===' '))return;f()}});

/* ---- picture ---- */
let tower,cur=-1,crownG;const dim=v=>tower.traverse(o=>{if(o.isMesh)o.material.colorWrite=o.material.depthWrite=v});
function setModel(i){const M_=landmark(i);tower.clear();tower.add(M_.body,M_.top);tower.rotation.z=0;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);crownG.clear();crownG.add(...M_.parts.map(p=>p.g));cur=i}
/* the real surroundings; while building they are a pale, soft painting so that the work stands out */
let here=null;function setPlace(i,done){const p=scenery(i),l=LM[i];if(here!==p){if(here)world.sc.remove(here.back,here.front);world.sc.add(p.back,p.front);here=p;const[f,k,s]=airOf(l);world.fA.set(f);world.day.material.color.set(k);world.cA.set(s)}world.ground(done||!G?2:FD*V,done||!G,fieldOf(l));paint()}
const far=v=>{here.back.visible=v;world.day.visible=world.dusk.visible=v};
/* a still picture never shimmers: sky, city and ground are drawn once, softened, and shown behind the work */
let bgH=0,bgY=0,still=0,noPaint=false;function paint(){if(noPaint)return;const w=world,r=w.ren,bg=$('bg'),play=mode==='play'||mode==='lose';depth(play);const ex=play?Math.round(VH*.5):0,c=w.cam,M_=landmark(cur),q=play?(f=>({y:f.cy,d:f.d,r:.1,e:.075,z:0,o:0}))(frameAt(-FD)):shotCam(),hid=w.sc.children.filter(o=>o.visible&&!o.isLight);for(const o of hid)o.visible=false;far(true);const gn=w.gnd();
 if(play)w.plain.visible=true;else{gn.visible=tower.visible=here.front.visible=true;cut.constant=99;M_.body.visible=M_.top.visible=true;M_.top.position.set(M_.hx||0,M_.topY,M_.pz);tower.rotation.z=mode==='win'?M_.lean||0:0;homeQ.a=FRONT;homeTurn(0)}
 aimCam(q.y,q.d,q.r,q.e,q.z,q.o,play?CX:q.x);FIT.k.value=0;if(!play)dim(false);bgY=q.y;bgH=ex;light=mode==='win'?.94:.12;lights(q.y);w.sc.fog.near=q.d+(play?22:12);w.sc.fog.far=q.d+150;const s=w.sun.shadow.camera,v=play?17:clamp(13,24,q.d*.3);s.top=s.right=v;s.bottom=s.left=-v;s.updateProjectionMatrix();
 c.setViewOffset(VW,VH,0,-ex,VW,VH+ex);const pr=r.getPixelRatio();r.setPixelRatio(1);r.setSize(VW,VH+ex,false);r.render(w.sc,c);if(!play)dim(true);const k=play?.4:.32,n_=2,W_=Math.round(VW*k),H_=Math.round((VH+ex)*k),a=document.createElement('canvas');a.width=W_;a.height=H_;const x=a.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r.domElement,0,0,W_,H_);
 bg.width=W_;bg.height=H_;const y=bg.getContext('2d');y.drawImage(a,0,0);let n=1;for(let i=-n_;i<=n_;i++)for(let j=-n_;j<=n_;j++){y.globalAlpha=1/++n;y.drawImage(a,i*.95,j*.95)}y.globalAlpha=1;if(!play){y.fillStyle=mode==='win'?'rgba(255,214,170,.14)':'rgba(240,247,251,.2)';y.fillRect(0,0,W_,H_)}if(play){y.globalCompositeOperation='saturation';y.fillStyle='rgba(128,128,128,.25)';y.fillRect(0,0,W_,H_);y.globalCompositeOperation='source-over';y.fillStyle='rgba(240,247,251,.46)';y.fillRect(0,0,W_,H_)}
 c.clearViewOffset();r.setPixelRatio(pr);r.setSize(VW,VH,false);w.plain.visible=false;for(const o of hid)o.visible=true;far(false);gn.visible=play;here.front.visible=false;tower.visible=true;depth(play);bg.style.height=VH+ex+'px';bg.style.top=-ex+'px';bg.style.transform='none';cam={};still=0;if(mode==='win'){bg.classList.remove('in');void bg.offsetWidth;bg.classList.add('in')}}
/* light follows the camera in steps, so that shadows do not crawl */
function lights(y){world.mood(light,Math.round(y/4)*4);glowAt(light);const v=Math.max(0,(light-.35)*1.15);for(const q of GLOW)q.emissiveIntensity=v}
/* the placed pieces: one rounded block each, cut where the finished landmark has taken over */
function build(){dirty=false;stat.begin();blocks.clear();if(G&&!G.done){const m=lm().m,B=new Map();for(let l=L0();l<L1();l++)for(let c=0;c<W;c++){const n=at(G,l,c);if(n&&(l<0||!full[l])){const k=(l<0?'f':'b')+n;(B.get(k)||B.set(k,[]).get(k)).push([c,l])}else if(!n&&(BASE<L1()||crown?.s==='fit')&&prop(G,l,c))stat.put('cim',cx(c),wy(l),0,0,0,U,V)}
  for(const[k,a]of B){const x=Math.min(...a.map(q=>q[0])),y=Math.min(...a.map(q=>q[1])),o=block(a.map(q=>[q[0]-x,q[1]-y]),k[0]==='f'?'str':m,k[0]==='f'?'#c3bfb6':lm().c,k.slice(1)%4);o.scale.set(U,V,1);o.position.set(wx(x),wy(y),0);blocks.add(o)}}
 stat.end();const pl=G&&mode==='play'&&!crown;world.scaffold(G&&mode==='play'?Math.max(0,Math.ceil(wy(Math.min(L1(),BASE+2)))):0);const td=[],fr=[],bd=pl?FL:[],isB=new Set(bd.map(q=>q.join()));if(pl){const z=zoneTop(G);for(let l=BASE;l<L1();l++)for(let c=0;c<W;c++)if(need(G,l,c)&&!isB.has(c+','+l))(l<z?td:fr).push([c,l])}if(G&&mode==='play')crownCells().forEach((L,i)=>{if(!crown||i>=crown.n)(crown&&crown.s!=='fit'&&i===crown.n?td:fr).push(...fitCells(i))});world.cells(world.todo,td,F+.05,U,V);world.cells(world.far,fr,F+.05,U,V);world.cells(world.bad,bd,F+.12,U,V)}
let pk='';function drawPiece(){const a=G?.a;pg.visible=!!a&&mode==='play';const ok=[],bd=[];world.lane.visible=false;if(a&&pg.visible){const w=a.s[0].length,h=a.s.length,d=drop?0:ghost(),fd=BASE<0&&a.y-d<0,k=a.k+cellsOf(a.s,0,0)+fd+lm().id;if(k!==pk){pk=k;pg.clear();const c=[];each(a.s,0,0,(x,y)=>c.push([x,y]));const o=block(c,fd?'str':lm().m,fd?'#c3bfb6':lm().c,0,true);o.position.set(-w/2,-h/2,0);pg.add(o)}
  pg.scale.set(U,V,1);pg.position.set(wx(vis.x+w/2),wy(vis.y+h/2),.02);pg.rotation.z=vis.r;
  if(!drop){const j=judge(G,a.s,a.x,a.y-d),good=new Set(j.ok.map(q=>q.join()));each(a.s,a.x,a.y-d,(c,l)=>(good.has(c+','+l)?ok:bd).push([c,l]));
   const y0=wy(a.y-d+h),y1=wy(vis.y),m=world.lane;if(y1>y0+.3){m.visible=true;m.scale.set(w*U,y1-y0,1);m.position.set(wx(vis.x+w/2),(y0+y1)/2,-F-.1)}}}
 marks(ok,bd)}
const crownPos=()=>{const M_=landmark(G.i),p=M_.parts[crown.n];return{x:(M_.hx||0)+p.x+crown.x,y:M_.topY+p.y1+crown.y,w:p.tip?.3:p.w}};
function craneTo(dt){const{jib,trol,cab,sl,hook:hk,lineTo,crane,box,men}=world;crane.visible=mode==='play'||mode==='lose';men[0].visible=crane.visible;if(!crane.visible)return;const jy=cam.j;jib.position.y=jy;world.mast.count=clamp(1,90,Math.ceil(jy-1.6));box.position.set(-6.85,jy-1.75,.15);
 const x=hook.x,z=crown?depth(true):0;trol.position.set(x,jy,z);jib.rotation.y=-Math.atan2(z+.5,x+6.95);const hy=Math.min(jy-.5,hook.y);hk.position.set(x,hy,z);lineTo(cab,x,jy-.15,z,x,hy+.2,z);const a=G?.a,on_=a&&Math.abs(vis.r)<.02,cr=crown&&crown.s!=='fall'&&crown.s!=='fit';for(const s of sl)s.visible=!!(on_||cr);
 if(cr){const q=crownPos(),w=Math.min(q.w*.35,1.6);[[-w,.5],[w,.5],[-w,-.5],[w,-.5]].forEach(([p,r],i)=>lineTo(sl[i],x,hy,z,q.x+p,q.y-.15,z+r))}
 else if(on_){const top=a.s[0],l=top.indexOf(1),r=top.lastIndexOf(1)+1,ty=wy(vis.y+a.s.length),X0=wx(vis.x+l)+.12,X1=wx(vis.x+r)-.12;[[X0,F-.2],[X1,F-.2],[X0,-F+.2],[X1,-F+.2]].forEach(([p,q],i)=>lineTo(sl[i],x,hy,z,p,ty,q))}
 /* the operator works the levers with every move */const o=men[0],b=box.position;swing*=Math.exp(-dt/160);o.scale.setScalar(1.85);o.position.set(b.x,b.y-.02,b.z+.12);o.rotation.set(0,.5,0);const go=drop?1:0,s=Math.sin(tick/260);o.k.rotation.x=o.j.rotation.x=-1.45;o.b.rotation.x=.08;o.l.rotation.set(-1.15+swing*.5+s*.05,0,.1);o.r.rotation.set(-1.15-go*.55+s*.07,0,-.1);o.b.rotation.z=-swing*.12}
function modelTo(dt){const M_=landmark(cur),up=M_.topY,cr=!!(G&&!G.done&&crown);const mk_=!!G&&!G.done;depth(mk_);M_.top.visible=!mk_;if(!mk_)M_.top.position.set(M_.hx||0,up,M_.pz);FIT.k.value=mk_?1:0;const hi=mk_?fits.reduce((a,j)=>j.t<0?a:Math.max(a,j.l+1),full.lastIndexOf(true)+1):0;crownG.visible=cr&&crown.s!=='fit';if(cr)M_.parts.forEach((p,i)=>{p.g.visible=i<=crown.n;const q=i===crown.n?crown:{x:0,y:0};p.abs?p.g.position.set(q.x,q.y,M_.z0):p.g.position.set((M_.hx||0)+q.x,up+q.y,M_.pz);p.set()});cut.constant=!mk_||mode==='home'?99:hi>=L1()?up+.02:wy(hi);M_.body.visible=!mk_||hi>0;drawFits();const w=mode==='win'&&M_.lean?M_.lean:0;lean=ez(lean,tm>700?w:0,dt,700);tower.rotation.z=lean;homeTurn(dt)}
/* ---- camera: from the ground up, following only when the work nears the crane ---- */
const Z=new THREE.Vector3(),tanF=()=>Math.tan(world.cam.fov*Math.PI/360);let hudH=70;
function frameAt(b=BASE){const p=Math.min(VW/16.5,VH/24.5),H=VH/p,top=(hudH+26)/p,M_=landmark(cur),need_=crown&&crown.s!=='fit'?M_.ch+2.5+(crown.h0||5):clamp(8.5,12.5,H*.42),yb=Math.max(-FD*V-1,wy(b)+need_+1.4+top-H);return{p,yb,cy:yb+H/2,d:H/2/tanF(),jy:yb+H-top-1.4}}
const CX=-.05;function aimCam(y,d,r,e,z,o,x0=0){const c=world.cam;ppu=VH/(2*d*tanF());Z.set(x0,y+o/ppu+(shake?Math.sin(tick/16)*shake:0),z);c.position.set(x0+Math.sin(r)*Math.cos(e)*d,Math.max(.7,Z.y+Math.sin(e)*d),z+Math.cos(r)*Math.cos(e)*d);c.lookAt(Z);c.aspect=VW/VH;c.near=Math.max(1,d*.25);c.updateProjectionMatrix();c.updateMatrixWorld()}
/* what the work covers on the ground: its outermost points in 24 directions */
function ground_(M_){if(M_.gr)return M_.gr;const n=24,B=Array(n).fill(-1e9),P=Array(n),D=P.fill(0).map((_,i)=>[Math.cos(i/n*6.2832),Math.sin(i/n*6.2832)]),O=[];
 for(const[o,ox,oz]of[[M_.body,0,M_.z0||0],[M_.top,M_.hx||0,M_.pz||0]])for(const m of o.children){const a=m.geometry?.attributes.position;if(!a)continue;for(let i=0;i<a.count;i++){const x=a.getX(i)*o.scale.x+ox,z=a.getZ(i)*o.scale.z+oz;for(let k=0;k<n;k++){const v=x*D[k][0]+z*D[k][1];if(v>B[k]){B[k]=v;O[k]=[x,z]}}}}return M_.gr=O.filter(Boolean)}
/* stand far enough back, and far enough to the side, for all of it to be seen */
function sideFit(q,M_){const T=tanF()*VW/VH*(1-20/VW),s=Math.sin(q.r),c=Math.cos(q.r),ce=Math.cos(q.e),O=ground_(M_);
 for(let n=0;n<12;n++){let lo=9,hi=-9;for(const[x,z]of O){const u=x-q.x,w=z-q.z,a=(u*c-w*s)/(q.d*ce-u*s-w*c);lo=Math.min(lo,a);hi=Math.max(hi,a)}q.x+=(lo+hi)/2*q.d/c;const m=(hi-lo)/2/T;if(m>1)q.d*=1+(m-1)*1.05;else if(Math.abs(lo+hi)<.002)break}return q}
function shotCam(){const M_=landmark(cur),w_=mode==='win',H_=(w_?$('win'):$('home')).hidden,top=w_?64:H_?90:$('sign').getBoundingClientRect().bottom+20,bot=Math.min(w_?winH||350:H_?330:VH-$('home').lastElementChild.getBoundingClientRect().top+16,VH*(w_?.72:.6)),us=Math.max(w_?130:190,VH-top-bot),sp=Math.max(9,M_.h+1.6),nd=Math.max(sp,15.6*us/VW);return sideFit({y:M_.h/2-.1,d:nd*VH/us/2/tanF(),r:w_?.3:FRONT,e:w_?.09:.12,o:(top-bot)/2,z:M_.pz,x:0},M_)}
function look(dt){const M_=landmark(cur),play=mode==='play'||mode==='lose',q=play?(f=>({y:f.cy,d:f.d,r:.1,e:.075,o:0,z:0,x:CX,j:f.jy}))(frameAt()):{...shotCam(),j:14};
 const k=dt===undefined||cam.d===undefined?1:1-Math.exp(-dt/(play&&!crown?300:420));for(const n in q)cam[n]=cam[n]===undefined?q[n]:cam[n]+(q[n]-cam[n])*k;aimCam(cam.y,cam.d,cam.r,cam.e,cam.z,cam.o,cam.x);
 const f=world.sc.fog;f.near=600;f.far=900;if(play&&!$('bg').hidden)$('bg').style.transform=`translate3d(0,${clamp(0,bgH,(cam.y-bgY)*ppu*.55).toFixed(1)}px,0)`}
const PV=new THREE.Vector3(),px=(x,y,z)=>{PV.set(x,y,z).project(world.cam);return[(PV.x+1)/2*VW,(1-PV.y)/2*VH]};
const IMG={};for(const k of['coin','skip']){const i=IMG[k]=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(IC[k].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"'))}
const pic=(k,x,y,s)=>{const i=IMG[k];if(i.complete&&i.naturalWidth)OX.drawImage(i,x-s/2,y-s/2,s,s)};
const FN='"Big Shoulders Display","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Arial Narrow",sans-serif',word=(s,x,y,z,c)=>{OX.font=`800 ${z}px ${FN}`;OX.lineJoin='round';OX.lineWidth=z*.2;OX.strokeStyle='#14263a';OX.strokeText(s,x,y);OX.fillStyle=c;OX.fillText(s,x,y)};
function hand(x,y,p){const c=OX;c.save();c.translate(x,y);c.scale(p,p);c.rotate(-.2);c.fillStyle='#fff';c.strokeStyle='#14263a';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(0,-9,6,0);c.lineTo(6,20);c.lineTo(22,24);c.quadraticCurveTo(29,27,27,36);c.lineTo(22,56);c.lineTo(-6,56);c.lineTo(-20,36);c.quadraticCurveTo(-22,28,-14,29);c.lineTo(-6,35);c.closePath();c.fill();c.stroke();c.restore()}
let dpr2=1;
/* a lesson: short words on a card, with its step */
function say(s,y,n){const x=OX;let z=30;x.font=`800 ${z}px ${FN}`;while(x.measureText(s).width>VW-70&&z>18)x.font=`800 ${--z}px ${FN}`;const w=x.measureText(s).width+44,h=n===undefined?54:70;x.fillStyle='#14263a';x.beginPath();x.roundRect(VW/2-w/2,y-27,w,h,14);x.fill();x.fillStyle='#fff';x.fillText(s,VW/2,y+1);if(n!==undefined)for(let i=0;i<3;i++){x.fillStyle=i<n?'#7fdcae':i===n?'#ffc42e':'#4a5f76';x.beginPath();x.arc(VW/2+(i-1)*16,y+30,4.5,0,7);x.fill()}}
function rect(c,l,w=1,h=1){const[a,b]=px(wx(c),wy(l+h),F+.1),[e,d]=px(wx(c+w),wy(l),F+.1);return[a,b,e-a,d-b]}
function overlay(){const x=OX;x.setTransform(dpr2,0,0,dpr2,0,0);x.clearRect(0,0,VW,VH);x.textAlign='center';x.textBaseline='middle';
 if(mode==='win'){x.lineCap='round';for(const f of fw){const k=f.t/1.5;x.globalAlpha=Math.max(0,1-k*k);x.strokeStyle=f.c;x.lineWidth=2.4;x.beginPath();for(const q of f.a){const r=f.r*(1-(1-k)**3),cy=f.y+k*k*40;x.moveTo(f.x+q[0]*r*.82,cy+q[1]*r*.82);x.lineTo(f.x+q[0]*r,cy+q[1]*r)}x.stroke()}x.globalAlpha=1;payDay(x)}
 if(mode==='play'){for(const q of glow){if(q.t<0||q.t>420)continue;x.globalAlpha=.6*(1-q.t/420);x.fillStyle='#fff6d8';x.fillRect(...rect(q.c,q.l))}x.globalAlpha=1;
  if(!crown){const r=clamp(11,16,ppu*.42),p=GAP,rich=S.coins>=p;for(const[c,l]of FL){if(rep?.c===c&&rep.l===l)continue;const[a,y]=px(cx(c),wy(l+.5),F+.1),q=jobs.some(j=>j.c===c&&j.l===l),k=1+.12*Math.sin(tick/160);x.fillStyle=q?'#ffc42e':'#e2281a';x.beginPath();x.arc(a,y,r*(q?.8:k),0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();if(!q){if(rich){pic('coin',a-r*.38,y,r*.95);x.fillStyle='#fff';x.font=`800 ${r*1.15}px ${FN}`;x.fillText(p,a+r*.42,y+1)}else{x.fillStyle='#fff';x.font=`800 ${r*1.4}px ${FN}`;x.fillText('!',a,y+1)}}}
   if(rep){const[a,y]=px(cx(rep.c),wy(rep.l+.5),F+.2),R=r+5;x.lineWidth=5;x.strokeStyle='rgba(20,38,58,.75)';x.beginPath();x.arc(a,y,R,0,7);x.stroke();x.strokeStyle='#ffc42e';x.beginPath();x.arc(a,y,R,-1.571,-1.571+6.283*Math.min(1,rep.t/rep.T));x.stroke()}}
  if(gust&&!crown){const k=gust.t,d=gust.d,al=Math.min(1,k/250,(1900-k)/300);x.globalAlpha=al*.85;x.strokeStyle='#fff';x.lineCap='round';x.lineWidth=4;for(let i=0;i<9;i++){const sp=((i*.37+k/(k>1300?520:1100))%1),X0=(d>0?sp:1-sp)*(VW+160)-80,Y0=130+((i*97)%Math.max(120,VH*.5)),n=50+i%3*26;x.beginPath();x.moveTo(X0,Y0);x.quadraticCurveTo(X0+d*n*.5,Y0-8,X0+d*n,Y0);x.stroke()}const Y=VH*.33,s=1+.12*Math.sin(k/90),X1=VW/2;x.globalAlpha=al;x.lineJoin='round';for(const[c,w]of[['#14263a',22],['#ffc42e',11]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(X1-d*34*s,Y);x.lineTo(X1+d*34*s,Y);x.moveTo(X1+d*12*s,Y-22*s);x.lineTo(X1+d*34*s,Y);x.lineTo(X1+d*12*s,Y+22*s);x.stroke()}x.globalAlpha=1;x.lineCap='butt'}
  if(hint&&!paused)lesson(x)}
 for(const q of pops){const[a,y]=px(q.x,q.y+.5*V,F+.4),k=q.t/1100,s=q.big?42:28,g=k<.15?k/.15*1.15:k>.82?Math.max(.01,(1-k)/.18):1;const X0=clamp(80,VW-80,a),Y0=y-k*50;word(q.s,X0+(q.icon?15:0),Y0,s*g,q.col||'#fff');if(q.icon)pic(q.icon,X0-22,Y0,30)}x.globalAlpha=1;
 if(junk.length&&mode==='play'){const b=$('wst').getBoundingClientRect(),ex=b.left+b.width/2,ey=b.top+20;for(const q of junk){if(q.t<0)continue;const k=q.t/560,e=k*k*(3-2*k),[a,y]=px(q.x,q.y,F+.3),z=q.s*(k<.8?1.5:1.1),X=Math.round(a+(ex-a)*e),Y0=Math.round(y+(ey-y)*e-Math.sin(k*3.14)*50);x.fillStyle='#14263a';x.fillRect(X-z-1.5,Y0-z*.8-1.5,z*2+3,z*1.6+3);x.fillStyle=['#c9503a','#b9b6ae','#8d8a83'][q.k];x.fillRect(X-z,Y0-z*.8,z*2,z*1.6);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X-z,Y0-z*.8,z*2,z*.5)}}
 if(fly.length){const b=$(mode==='play'?'coinH':'coinP').getBoundingClientRect(),ex=b.left+b.width/2,ey=b.top+b.height/2;for(const q of fly){if(q.t<0)continue;const k=Math.min(1,q.t/620),e=k*k*(3-2*k),[a,y]=px(q.x,q.y,F+.3);pic('coin',a+(ex-a)*e,y+(ey-y)*e-Math.sin(k*3.14)*40,24)}}}
function lesson(x){const k=hint.t/1000,K=hint.k,n=STEPS.indexOf(K);
 if(K==='tap'){const q=FL[0];if(q){const[a,y]=px(cx(q[0]),wy(q[1]+.5),F);say(t('tap'),y-80);hand(a+4,y+8,1+.12*Math.sin(k*7))}return}
 if(K==='dump'){const e=$('wst').getBoundingClientRect(),X=e.left+e.width/2,Y=e.bottom+16+Math.sin(k*6)*5;x.fillStyle='rgba(20,38,58,.62)';x.fillRect(0,0,VW,VH);x.lineJoin='round';for(const[c,w]of[['#14263a',10],['#ffc42e',0]]){x.beginPath();x.moveTo(X,Y);x.lineTo(X+22,Y+24);x.lineTo(X+9,Y+24);x.lineTo(X+9,Y+56);x.lineTo(X-9,Y+56);x.lineTo(X-9,Y+24);x.lineTo(X-22,Y+24);x.closePath();if(w){x.strokeStyle=c;x.lineWidth=w;x.stroke()}else{x.fillStyle=c;x.fill()}}const z=Math.min(36,VW/11.5);word(t('waste'),VW/2,e.bottom+112,z,'#fff');word(t('over'),VW/2,e.bottom+112+z*1.25,z,'#ff7a5c');return}
 /* the target, from the lesson that needs it */
 if((K==='aim'||K==='drop')&&aim){x.lineWidth=3;const u=.5+.5*Math.sin(k*6);each(aim.s,aim.x,aim.y,(c,l)=>{const r=rect(c,l);x.fillStyle=`rgba(255,196,46,${.45+.35*u})`;x.fillRect(...r);x.strokeStyle='#14263a';x.strokeRect(...r)});if(K==='aim'){const[a,y]=px(wx(aim.x+aim.s[0].length/2),wy(aim.y+aim.s.length),F),Y=y-14-u*10;x.fillStyle='#ffc42e';x.strokeStyle='#14263a';x.lineWidth=4;x.lineJoin='round';x.beginPath();x.moveTo(a,Y);x.lineTo(a-20,Y-22);x.lineTo(a-8,Y-22);x.lineTo(a-8,Y-48);x.lineTo(a+8,Y-48);x.lineTo(a+8,Y-22);x.lineTo(a+20,Y-22);x.closePath();x.stroke();x.fill()}}
 let Y=VH*.47;if(G.a){const y=px(0,wy(vis.y+G.a.s.length/2),0)[1];if(Math.abs(y-Y)<100)Y=y+110>VH*.74?y-120:y+100}if(K==='crown')Y=clamp(VH*.4,VH*.74,px(0,landmark(G.i).topY,0)[1]+70);say(t(K),Y,n<0?undefined:n);let h=0,v=0,p=1;if(K==='aim')h=Math.sin(k*3)*70;if(K==='crown')h=(k*.7%1)*(crown?.c>0?-90:90);if(K==='turn')p=1+.16*Math.sin(k*7);if(K==='soft')v=(k*.6%1)*90;if(K==='drop')v=Math.min(1,(k*1.3%1.5))*130-20;hand(VW/2+h,Y+66+v,1.25*p)}
/* the crew: two finishers follow the last piece on a platform, one hammers on the scaffold, one works the crane */
const job={x:0,to:0,mood:0,sad:0,t:0,sp:0};
function pose(w,k,p,q=0,j=1.7){/* limbs for each task */const s=Math.sin(p),c=Math.cos(p);let l=-.3,r=-.3,lz=0,rz=0,bx=0,a=0,b=0;
 if(k==='cheer'){l=r=-2.9+s*.25;lz=-.35;rz=.35;w.position.y+=Math.abs(s)*.12*j}
 else if(k==='sad'){l=r=-2.75;lz=.5;rz=-.5;bx=.18}
 else if(k==='sign'){r=-2.2+s*.75;rz=.25;l=-1.2+c*.2}
 else if(k==='ham'){const u=(p*.55)%1,v=u<.65?u/.65:1-(u-.65)/.35;r=-.55-1.75*v;l=-1.1;bx=.12+.12*(1-v)}
 else if(k==='weld'){r=-1.35+s*.05;l=-1.2;bx=.3;b=-.35}
 else if(k==='dig'){const u=(s+1)/2;r=-.35-.95*u;l=-.75-.75*u;bx=.42-.34*u;a=-.2;b=.22}
 else if(k==='set'){l=-1.75+s*.45;r=-1.75-s*.45;bx=.1}
 else if(k==='carry'){r=-2.5;l=-s*.5;a=s*.7;b=-s*.7}
 else if(k==='push'){l=r=-.75;bx=.12;a=s*.7;b=-s*.7}
 else if(k==='walk'){a=s*.7;b=-s*.7;l=-s*.6;r=s*.6}
 w.l.rotation.set(l,0,lz);w.r.rotation.set(r,0,rz);w.b.rotation.x=bx;w.k.rotation.x=a;w.j.rotation.x=b}
/* two hanging platforms; they carry the crew that fits the facade */
const lifts_=[{x:0,y:0,on:0},{x:3,y:0,on:0},{x:0,y:0,on:0}],SCF=[1,4,5,12,13,14,15];
const ext_=l=>{const r=PLAN[clamp(0,L1()-1,l)],a=r.indexOf('#'),b=r.lastIndexOf('#');return a<0?[-6,6]:[wx(a),wx(b+1)]},within=(x,l)=>{const[a,b]=l<0?[-6,6]:ext_(l);return b-a<3.2?(a+b)/2:clamp(a+1.5,b-1.5,x)};
/* the end of a work: the whole crew runs in, jumps, and each one is paid */
const crowd=()=>{const s=Math.max(9,landmark(cur).h+1.6);return clamp(1.7,2.7,s*.1)};
/* the place on the ground, z deep, that shows at u (-1 left edge, 1 right edge) of the final view */
function spotAt(q,z){const s=Math.sin(q.r),c=Math.cos(q.r),h=q.d*Math.cos(q.e),T=tanF()*VW/VH;return u=>{const t=(q.z+c*h-z)/(c+s*T*u);return[q.x+s*h+t*(c*T*u-s),t*T]}}
function party(){const{men}=world,n=men.length,K=crowd(),q=shotCam(),L=[0,1].map(r=>{const z=F+.9+r*1.5,f=spotAt(q,z),w=f(0)[1];return[z,f,Math.min(1-10/VW-.52*K/w,6.2*K/1.7/w)]});men.forEach((w,i)=>{const[z,f,m]=L[i%2],u=(i/(n-1)*2-1)*m,x=f(u)[0],side=u<0?-1:1,e=clamp(0,1,(tm-60-(1-Math.min(1,Math.abs(u)))*240)/750),q=1-(1-e)**2,mv=e<1;w.visible=true;w.scale.setScalar(K);w.position.set(x+side*10*(1-q),0,z);w.rotation.set(0,mv?-side*1.2:.3+Math.sin(i*2.4)*.35,0);pose(w,mv?'walk':'cheer',mv?tm/70+i:tm/(150+i%4*18)+i*1.7,0,K);w.pay=i})}
/* coins fall into the raised hands */
function payDay(x){const{men}=world,K=crowd(),z=clamp(16,34,ppu*.42*K);for(const w of men){const i=w.pay,t0=tm-1000-(i*7%men.length)*75;if(t0<0)continue;const[a,y]=px(w.position.x,w.position.y+K*1.02,w.position.z),k=Math.min(1,t0/620);if(k<1)pic('coin',a+Math.sin(i*2.1)*40*(1-k),y-(1-k*k)*VH*.5,z);else{if(w.got!==G){w.got=G;sfx('coin')}pic('coin',a,y,z*(1+.25*Math.max(0,1-(t0-620)/200)))}}}
function people(){const{men,fixer,lifts}=world,v=mode==='play',ph=tick/1000,dt=clamp(0,60,tick-job.t);job.t=tick;for(let i=1;i<men.length;i++)men[i].visible=v;fixer.visible=!!rep&&v&&!crown;for(const q of lifts)q.visible=false;if(mode==='win')return party();if(!v)return;
 const b=wy(BASE),K=1.7,md=tick<job.sad?'sad':tick<job.mood?'cheer':0,new_=job.b===undefined||Math.abs(job.b-b)>5;job.b=new_?b:job.b+(b-job.b)*(1-Math.exp(-dt/300));const B=job.b,up=Math.max(0,B),cs=crown?.s,busy=cs==='fit',watch=crown&&!busy;
 const put=(w,x,y,z,ry,k,p)=>{w.visible=true;w.scale.setScalar(K);w.position.set(x,y,z);w.rotation.set(0,ry,0);pose(w,md||k,p)};
 /* scaffold: three levels of it */
 const sy=Math.floor(up);put(men[1],6.72,sy+.06,1.05,-.6,watch?'sign':b>0?'ham':'dig',ph*(b>0?2.6:4.2));SCF.forEach((q,i)=>{if(!i)return;const y=sy-i*2+.06;men[q].visible=false;if(y>=0&&y>cam.y-VH/ppu/2-2)put(men[q],i%2?6.55:6.75,y,1.05,-.4-(i%3)*.35,watch&&i<3?'cheer':['weld','ham','dig'][i%3],ph*(i%3?2.7+i*.17:9)+i*1.7)});
 /* on the ground: signals by the crane, a shovel by the scaffold, planks and a barrow crossing the site */
 put(men[8],-6.25,.05,.75,.35,'sign',ph*3);put(men[11],7.35,.05,-.5,-.9,'dig',ph*4.1+2);
 for(const[w,z,s,o,k]of[[men[9],-2.6,.105,0,'carry'],[men[10],-3.6,.085,.45,'push']]){const u=(ph*s+o)%1,g=u<.5,x=(g?u*2:2-u*2)*11.6-5.8;put(w,x,.05,z,g?1.571:-1.571,k,ph*8+o*9)}
 /* platforms */
 const cur_=s=>{let a=null;for(const j of fits)if(j.s===s&&j.t>-260&&(!a||j.t<a.t))a=j;return a},[P,Q,R3]=lifts_,a=cur_(0),q_=cur_(1),top=BASE;
 P.on=BASE>L0()&&!watch;R3.on=!watch&&B>=5.2;let rx=within(Math.sin(tick/5200)*3.6,top-5),ry=B-4.75;Q.on=!watch&&(busy||B>=3.1);let px_=P.x,qx=Q.x,py=B-1.36,qy=B-3;
 if(busy){const L=a||q_||{l:0,c:W/2},R=q_||a||L,[e0,e1]=ext_(Math.max(L.l,0)),two=e1-e0>6.3;py=Math.max(-.6,wy(L.l+.5)-1.25);qy=two?Math.max(-.6,wy(R.l+.5)-1.25):py-1.75;px_=two?clamp(e0+1.5,-1.6,cx(L.c)):(e0+e1)/2;qx=two?clamp(1.6,e1-1.5,cx(R.c)):(e0+e1)/2;ry=Math.min(py,qy)-1.75;R3.on=ry>-.4}
 else{px_=within(a?cx(a.c):job.to,top-1);qx=within(px_>0?-3.2:3.2,top-3)}
 if(new_){P.x=px_;P.y=py;Q.x=qx;Q.y=qy;R3.x=rx;R3.y=ry}
 for(const[o,x,y,i,A,C]of[[P,px_,py,0,men[2],men[3]],[Q,qx,qy,1,men[6],men[7]],[R3,rx,ry,2,men[16],men[17]]]){const dx=x-o.x,fast=busy&&i<2||a&&!i,mv=Math.abs(dx)>.15;o.x+=fast?dx*(1-Math.exp(-dt/140)):Math.sign(dx)*Math.min(Math.abs(dx),dt*(i?.0018:.0042));o.y=y+(o.y-y)*Math.exp(-dt/(busy?160:60));
  if(!o.on){if(watch||i>1){A.visible=C.visible=false}else if(i){put(A,-3.1,.05,-4.4,.5,'dig',ph*3.7);put(C,2.4,.05,-4.7,-.6,'ham',ph*2.8)}else{put(A,-5.2,.05,-3.2,.8,'dig',ph*4.4);put(C,5.2,.05,-3.4,-.8,'ham',ph*2.4)}continue}
  o.z=F;lifts[i].visible=true;lifts[i].position.set(o.x,o.y,o.z+.62);const wk=mv&&!fast,r=Math.sign(dx)*1.2;put(A,o.x-.72,o.y,o.z+.6,wk?r:Math.PI-.75,fast?'set':wk?'walk':'ham',fast?ph*15:wk?ph*12:ph*2.6+.4+i);put(C,o.x+.72,o.y,o.z+.6,wk?r:Math.PI+.75,fast?'set':wk?'walk':'weld',fast?ph*15+1.6:wk?ph*12:ph*9);
  if(!wk&&!fast&&!md&&!paused&&tick>(o.sp||0)){o.sp=tick+70+Math.random()*90;for(let n=0;n<2;n++)bits.push({x:o.x+.35+Math.random()*.1,y:o.y+.95,z:o.z+.35,vx:(Math.random()-.35)*3,vy:1+Math.random()*2.4,vz:1+Math.random()*1.5,s:.07,w:9,t:.38,c:Math.random()<.5?'#fff3b0':'#ffb21e'})}}
 if(fixer.visible){fixer.scale.setScalar(1.3);fixer.position.set(cx(rep.c),wy(rep.l)+.04,F+.55);fixer.rotation.y=Math.PI-.7;pose(fixer,'ham',ph*4)}}
function size(){closeInfo();VW=innerWidth;VH=innerHeight;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);dpr2=Math.min(2,devicePixelRatio||1);const o=$('ov');o.width=VW*dpr2;o.height=VH*dpr2;world.cam.fov=VW>VH?20:24;hudH=$('hud').offsetHeight?$('hud').getBoundingClientRect().bottom:hudH;if(here)paint();look()}

/* ---- time ---- */
const ez=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
function step(dt){if(paused)return;tick+=dt;tm+=dt;shake=shake<.005?0:ez(shake,0,dt,90);
 for(const p of bits){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.z+=p.vz*dt/1000;p.vy-=dt*.0098;p.t-=dt/1000}bits=bits.filter(p=>p.t>0);for(const q of glow)q.t+=dt;glow=glow.filter(q=>q.t<420);for(const q of pops)q.t+=dt;pops=pops.filter(q=>q.t<1100);
 for(const q of fly)q.t+=dt;const n=fly.length;fly=fly.filter(q=>q.t<620);if(fly.length<n){sfx('coin');purse=S.coins-fly.length}else if(!fly.length)purse=S.coins;purse=clamp(0,S.coins,purse);
 if(hint){hint.t+=dt;if(hint.k==='dump'&&hint.t>9000)seen()}
 {const n=junk.length;for(const q of junk)q.t+=dt;junk=junk.filter(q=>q.t<560);if(junk.length<n){const e=$('wst');e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');sfx('tick')}}
 if(mode==='win'){if(tm>500&&tm<14000&&Math.random()<dt/380){const a=[];for(let i=0;i<22;i++){const q=i/22*6.283,r=.75+Math.random()*.35;a.push([Math.cos(q)*r,Math.sin(q)*r])}fw.push({x:VW*(.1+Math.random()*.8),y:VH*(.08+Math.random()*.24),r:40+Math.random()*60,t:0,a,c:['#ffd257','#ff8468','#9beaf4','#fff6e6','#b4f09a'][Math.random()*5|0]})}for(const f of fw)f.t+=dt/1000;fw=fw.filter(f=>f.t<1.5);return}
 if(mode!=='play')return;if(G.t>=0&&!hint)G.t+=dt;fitStep(dt);if(crown){crownStep(dt);if(!crown||mode!=='play')return;if(crown.s==='fit'){hook.x=ez(hook.x,Math.sin(tick/1600)*1.2,dt,260);hook.y=ez(hook.y,(cam.j||12)-2.2,dt,260);return}const q=crownPos();hook.x=ez(hook.x,crown.s==='fall'?hook.x:q.x,dt,20);hook.y=crown.s==='fall'?ez(hook.y,(cam.j||12)-2,dt,300):q.y+1.1;return}
 jobs=jobs.filter(j=>need(G,j.l,j.c));if(rep&&!need(G,rep.l,rep.c))rep=null;if(!rep&&jobs.length)rep=jobs.shift();
 if(rep){rep.t+=dt;if(rep.t>=rep.T){const{c,l}=rep;rep=null;fill(c,l);G.fx++;sfx('floor');const e=settle([[c,l]]);hud();if(e)return;if(wait)spawn()}}
 else if(wait){if(!FL[0])spawn();else if(S.coins<GAP)return lose('broke');else if(!hint){wait+=dt;if(wait>900)setHint('tap')}}
 if(hint?.k==='tap'&&!FL.length)setHint(null);
 wind(dt);const a=G.a,still=!!hint;if(a){if(drop){drop.t+=dt;const k=Math.min(1,drop.t/drop.T);vis.y=drop.y0+(drop.y1-drop.y0)*k*k;vis.x=ez(vis.x,a.x,dt,22);if(k>=1){vis.y=a.y;lock()}}else{const f=Math.min(1,fall/speed());vis.x=ez(vis.x,a.x,dt,46);vis.y=ez(vis.y,a.y+1-f,dt,38)}vis.r=Math.abs(vis.r)<.01?0:ez(vis.r,0,dt,55)}
 const q=G?.a;hook.x=ez(hook.x,q?wx(vis.x+q.s[0].length/2):Math.sin(tick/1600)*1.2,dt,q?30:260);hook.y=ez(hook.y,q?wy(vis.y+q.s.length)+.8:(cam.j||12)-2.2,dt,q?24:260);
 if(!q||drop||still||mode!=='play')return;const s=speed();if(hit(q,0,-1)){fall=Math.min(s,fall+dt*Math.max(1,s/170));lockT+=dt;if(lockT>560)lock()}else{fall+=dt;while(fall>=s&&!hit(q,0,-1)){fall-=s;q.y--}}}
let last=performance.now(),fA=0,fN=0,held=false,tryD=null,sharp=false;
/* the resolution is lowered at most twice, and the frame is drawn again at once so that nothing blinks */
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=now-last;last=now;if(document.hidden)return;if(viewI>=0||!$('world').hidden)return;const dt=Math.min(50,raw);step(dt);if(mode==='home'&&++still>60)return;render(dt,now);
 if(raw<200&&!paused&&mode==='play'){fA+=raw;if(++fN>=90){const ms=fA/fN,R=v=>{dpr=v;world.ren.setPixelRatio(v);world.ren.setSize(VW,VH,false);render(0,now)};fA=fN=0;if(tryD){if(ms>tryD.ms*.88)R(tryD.d);tryD=null;sharp=true}else if(!sharp&&ms>27&&dpr>1.5){tryD={ms,d:dpr};R(1.5)}}}}
let pv=-1;
/* dark contours and soft contact shade on the work, so that its shapes read at a glance */
const inkOf=new WeakMap(),inkM=m=>{const k=m.clippingPlanes?.length?m.clippingPlanes:m;let q=inkOf.get(k);if(!q){q=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});if(m.clippingPlanes?.length){q.clippingPlanes=m.clippingPlanes;if(m.clippingPlanes[0]===cut)fitModel(q)}inkOf.set(k,q)}return q},plainM=new THREE.MeshBasicMaterial();
const FINELY=new Set(['eif','tokyo','eye','estai','hercil','golden','brook','needle','atom']);
function inkPass(groups,cam,k,front=[],i_=cur){const w=world,L=[];for(const g of groups)g.traverseVisible(o=>{if(o.isMesh)L.push([o,o.material])});for(const q of L)q[0].material=inkM(q[1]);const vis=w.sc.children.filter(o=>o.visible&&!groups.includes(o));for(const o of vis)o.visible=false;w.ink.depth(0,cam);for(const g of groups)g.visible=false;for(const o of front)o.visible=true;if(front.length)w.sc.overrideMaterial=plainM;w.ink.depth(1,cam);w.sc.overrideMaterial=null;for(const o of front)o.visible=false;for(const g of groups)g.visible=true;for(const o of vis)o.visible=true;for(const q of L)q[0].material=q[1];const fine=FINELY.has(LM[i_].id)||LM[i_].m==='lat';return()=>w.ink.draw(cam,k,fine,VH/(2*Math.max(1,cam.position.distanceTo(Z))*Math.tan(cam.fov*Math.PI/360)))}
function draw(){const w=world,g=[tower,crownG].filter(o=>o.visible),front=[...w.men,w.fixer,...w.lifts,w.panels,blocks,w.hook,w.crane].filter(o=>o.visible&&o!==w.hook&&o!==w.crane);const f=inkPass(g,w.cam,tower.scale.z,front);w.ren.render(w.sc,w.cam);f()}
function render(dt,now){if(dirty)build();modelTo(dt);look(dt);drawPiece();drawCrown();craneTo(dt);people();world.drawBits(bits);lights(cam.y);world.site.visible=mode==='play'||mode==='lose';world.bad.material.opacity=.5;draw();overlay();if(pv!==purse){pv=purse;$('c1').textContent=$('c2').textContent=num(purse)}}
const bad=()=>{const e=$('toast');e.firstElementChild.textContent=t('err');e.classList.add('on');setTimeout(()=>e.classList.remove('on'),5000)};addEventListener('error',bad);addEventListener('unhandledrejection',bad);
function boot(s){texts();show('home');try{world=makeWorld(cv)}catch(e){console.warn(e);$('play').hidden=true;$('ns').textContent=t('nogl');$('ns').hidden=false;return}
 stat=new Pool(world.sc,420);pg=new THREE.Group();tower=new THREE.Group();blocks=new THREE.Group();crownG=new THREE.Group();world.sc.add(pg,tower,blocks,crownG);OX=$('ov').getContext('2d');dpr=Math.min(2,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;$('bg').hidden=false;setModel(homeI());size();home();addEventListener('resize',size);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setPause(true);bad()});
 if(s?.G?.v===10){G=s.G;start();setPause(true)}requestAnimationFrame(frame)}
/*TEST*/
/* front view of a model as pixels, R to a unit; gaps narrower than 2*q are closed, so that iron lattice reads as a wall */
function mask(i,R=12,q=.42,fat=.06){const M_=landmark(i),b=M_.body,k=b.scale.x,H=M_.topY,W_=14*R,H_=Math.ceil(H*R)+2*R,a=new Uint8Array(W_*H_);for(const m of b.children){const p=m.geometry.attributes.position,x=m.geometry.index;const P=j=>{const n=x?x.getX(j):j;return[(p.getX(n)*k+7)*R,p.getY(n)*k*R]};for(let j=0;j<(x?x.count:p.count);j+=3){const[A,B,C]=[P(j),P(j+1),P(j+2)],D=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(D)<1e-6)continue;for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=Math.min(H_-1,Math.max(A[1],B[1],C[1]));y++)for(let q=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));q<=Math.min(W_-1,Math.max(A[0],B[0],C[0]));q++){const X=q+.5,Y=y+.5,u=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/D,v=((C[0]-B[0])*(Y-B[1])-(C[1]-B[1])*(X-B[0]))/D,w=((A[0]-C[0])*(Y-C[1])-(A[1]-C[1])*(X-C[0]))/D;if(u>=0&&v>=0&&w>=0)a[y*W_+q]=1}}}
 const spread=(a,r,v)=>{const o=a.slice(),n=Math.round(r*R);if(!n)return o;for(let y=0;y<H_;y++)for(let x=0;x<W_;x++)if(a[y*W_+x]===v&&(a[y*W_+x+1]!==v||a[y*W_+x-1]!==v||a[(y+1)*W_+x]!==v||a[(y-1)*W_+x]!==v))for(let e=-n;e<=n;e++)for(let f=-n;f<=n;f++)if(e*e+f*f<=n*n&&y+e>=0&&y+e<H_&&x+f>=0&&x+f<W_)o[(y+e)*W_+x+f]=v;return o};
 const c=spread(spread(a,q+fat,1),q,0);for(let n=0;n<a.length;n++)if(a[n])c[n]=1;return{a:c,W_,H_,R,H}}
/* the cells that cover the work best */
function rast(i,w,cov=.5,m=mask(i)){const u=12/w,n=Math.round(m.H/u),v=m.H/n,{a,W_,R}=m,K=Array.from({length:n},(_,l)=>Array.from({length:w},(_,c)=>{let k=0,t=0;for(let y=Math.floor(l*v*R);y<(l+1)*v*R;y++)for(let x=Math.floor((c*u+1)*R);x<((c+1)*u+1)*R;x++){t++;k+=a[y*W_+x]||0}return k/t})),g=K.map(r=>{const t=Math.min(cov,Math.max(...r)*.75);return r.map(k=>k>=t&&k>0?1:0)});
 for(let l=0;l<n;l++)for(let c=0;c<w;c++)if(g[l][c]&&K[l][c]<.8&&!g[l-1]?.[c]&&!g[l+1]?.[c]&&!g[l][c-1]&&!g[l][c+1]&&g[l].filter(q=>q).length>1)g[l][c]=0;return{g:g.map(r=>r.join('')),v,n,H:m.H}}
window.__t={S,LM,pace_:()=>speed()*Math.max(8,span)/1000,flagOf,tiles,about:aboutTo,set lang(v){lang=v},ends(){const M_=landmark(cur),X=[];for(const[x,z]of ground_(M_))X.push(px(x,.2,z)[0]);const W=world.men.map(w=>px(w.position.x,1,w.position.z)[0]);return[Math.min(...X),Math.max(...X),Math.min(...W),Math.max(...W)].map(Math.round)},raise,info(i,b){openInfo(i,b)},viewShot,get view(){return viewQ},get ri(){return[world.ren.info.render.triangles,world.ren.info.render.calls]},get G(){return G},get mode(){return mode},get crown(){return crown},get hint(){return hint?.k},get aim(){return aim},get wait(){return wait},get rep(){return rep},get fits(){return fits},px,depth,get zr(){return landmark(cur).zr},get sc(){return[VW,VH,hudH]},auto(){if(crown?.s==='hang'){setHint(null);S.hint.crown=1;crown.c=0;crown.x=0;crown.t=999;dropCrown()}},get a(){return G?.a},get gust(){return gust},get FL(){return FL},get CNT(){return CNT},get W(){return W},step,render,places,rate,send,hard,move,rotate,dropCrown,begin,home,cap,shot,landmark,sync,est,revive,hold(v){held=v},peek(i){mode='home';G=null;setModel(i);setPlace(i,true)},rast,mask,get world(){return world},quick(v){noPaint=v},stars:starsOf,prize,win_(i){begin(i);G.g.forEach(r=>r.fill(1));sync();raise()}};/*END*/
const hot=window.claude?.hot;hot?.snapshot?.(()=>({G:mode==='play'&&G?{...G,a:null,nx:G.a?G.a.k:G.nx}:null}));hot?.ready?hot.ready(boot):boot(hot?.data);
