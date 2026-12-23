import {T as THREE,F,Dp,Pool,makeWorld} from './scene.js';
const $=i=>document.getElementById(i);
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const T={pt:{title:'Arranha-Céu',sub:'Da fundação à cobertura: construa cada prédio na ordem certa, etapa por etapa.',score:'Pontos',work:'Obra',floors:'Andares',cash:'Caixa',day:'Dia',office:'Escritório',choose:'Escolha a próxima obra',invest:'Invista na equipe',max:'Máximo',got:'Entendi',next:'Trocar',play:'Começar a obra',cont:'Continuar a obra',how:'Como jogar',ranking:'Ranking',paused:'Obra em pausa',resume:'Voltar à obra',menu:'Menu',over:'Obra embargada',why:'A caçamba encheu de entulho.',save:'Salvar',again:'Nova construtora',local:'Neste aparelho',global:'Online',back:'Voltar',skip:'Pular',startwork:'Começar a obra',crew:'Mutirão',ready:'Pronto!',left:'Esquerda',right:'Direita',rotate:'Girar',drop:'Soltar',pause:'Pausar',swap:'Trocar a peça pela próxima',son:'Som: ligado',soff:'Som: desligado',name:'Seu nome',anon:'Construtor',empty:'Nenhuma obra ainda. Construa a primeira!',load:'Carregando...',fail:'Não deu para abrir o ranking online. O deste aparelho está salvo.',saved:'Salvo no ranking!',err:'Ops, algo falhou. Sua obra está salva; recarregue a página.',nogl:'Este navegador não abriu os gráficos 3D. Atualize-o ou tente em outro aparelho.',fa:'and.',open:'Prédio inaugurado!',nextw:'Ir para o escritório',builds:n=>n===1?'1 prédio entregue':n+' prédios entregues',waste:'Entulho',
 st:['Fundação','Estrutura','Alvenaria','Fachada','Cobertura'],stage:'Etapa',
 what:['Concrete a base dentro da escavação.','Monte pilares e lajes, andar por andar.','Feche os vãos com blocos e deixe as janelas.','Reboque, pinte e coloque os vidros.','Faça o terraço e a casa de máquinas.'],
 row:[(n,q)=>`Camada ${n} de ${q} concretada`,(n,q)=>`${n}º andar: laje pronta (${n} de ${q})`,(n,q)=>`${n}º andar: paredes prontas (${n} de ${q})`,(n,q)=>`${n}º andar: fachada pronta (${n} de ${q})`,(n,q)=>n===1?'Terraço pronto, falta a casa de máquinas':'Casa de máquinas pronta'],
 insp:'Vistoria',ok:(s,n,u)=>`${s} 100% concluída: ${n} de ${n} ${u}`,unit:['camadas','andares','andares','andares','partes'],fix:'Equipe corrigindo a falha',fixed:'Falha corrigida',swapped:'Peça trocada',perf:'Perfeito!',q:['Entregue com retrabalho','Boa execução','Obra impecável'],fixes:(a,b)=>`${a} ${a===1?'correção':'correções'}, ${b} de entulho`,
 b:['Residencial Jardim','Edifício Modernista','Loft de Tijolos','Centro Empresarial','Palacete Déco'],
 rt:['Terraço','Topo'],where:[n=>`na camada ${n}`,n=>`no ${n}º andar`,n=>`no ${n}º andar`,n=>`no ${n}º andar`,n=>n===1?'no terraço':'na casa de máquinas'],
 todo:(n,w)=>n===1?`Falta 1 vão ${w}`:`Faltam ${n} vãos ${w}`,fault:(w,n)=>n>1?`${n} vãos tampados. Toque neles para corrigir`:`Vão tampado ${w}. Toque nele para corrigir`,fixing:(w,s)=>`Equipe corrigindo ${w}: ${s} s`,team:s=>`Equipe corrigindo: ${s} s`,tapfix:'Toque para corrigir',auto:'Sem vão livre para novas peças: a equipe foi corrigir',crewOn:'Mutirão trabalhando',crewF:n=>n===1?'Mutirão corrigindo 1 vão tampado':`Mutirão corrigindo ${n} vãos tampados`,crewR:w=>`Mutirão completando os vãos ${w}`,
 deal:(n,p,d)=>`${n} andares, paga ${p}, prazo de ${d} dias`,r1:(a,b)=>a<=b?`No prazo: ${a} de ${b} dias`:`Atrasou ${a-b} dias (prazo de ${b})`,r2:n=>`Vãos corrigidos: ${n} (até 2)`,r3:n=>`Entulho gerado: ${n} (até 6)`,paid:(a,b,c)=>`Contrato ${a}${b?', bônus '+b:''}${c?', multa '+c:''}`,
 up:{team:['Equipe de reparo','Corrige vãos mais rápido'],op:['Operador','Peças descem com mais calma'],skip:['Caçamba','Cabe mais entulho'],crew:['Mutirão','Fica pronto com menos andares']},
 notes:{fault:['Um vão ficou tampado','A peça cobriu um espaço vazio, e o andar não fica pronto assim. Toque no vão vermelho: a equipe de reparo vai até lá e preenche. Cada reparo custa R$ 1 mil do caixa.'],waste:['Isso virou entulho','A parte da peça que ficou fora da planta azul foi para a caçamba. Se a caçamba encher, a obra é embargada. Cada andar pronto retira 2 de entulho.'],crew:['Mutirão liberado','Aperte o botão amarelo quando precisar. O mutirão corrige todos os vãos tampados. Se não houver nenhum, ele completa o andar mais baixo.']},
 tut:[['Mova a peça','Arraste o dedo para os lados, ou use os botões e as setas do teclado.'],['Gire a peça','Toque na tela para girar.'],['Baixe com o guindaste','Deslize rápido para baixo ou aperte o botão de soltar. Contorno branco: encaixa. Vermelho: vira entulho.'],['Complete o andar','Os quadros azuis são o que falta. O andar só fica pronto quando todos forem preenchidos.'],['Conserte o vão tampado','A peça de cima tampou um vão vazio. Toque no círculo vermelho para mandar a equipe de reparo preencher.'],['Você comanda a obra','Cada peça entregue é um dia de trabalho. Termine as cinco etapas no prazo, com poucos reparos e pouco entulho, para ganhar bônus e investir na equipe.']]},
en:{title:'Skyscraper',sub:'From foundation to roof: build each tower in the right order, stage by stage.',score:'Score',work:'Project',floors:'Floors',cash:'Cash',day:'Day',office:'Office',choose:'Choose the next project',invest:'Invest in the team',max:'Max',got:'Got it',next:'Swap',play:'Start building',cont:'Continue building',how:'How to play',ranking:'Ranking',paused:'Work paused',resume:'Back to work',menu:'Menu',over:'Site shut down',why:'The skip filled up with rubble.',save:'Save',again:'New company',local:'This device',global:'Online',back:'Back',skip:'Skip',startwork:'Start building',crew:'Crew',ready:'Ready!',left:'Left',right:'Right',rotate:'Rotate',drop:'Drop',pause:'Pause',swap:'Swap with the next piece',son:'Sound: on',soff:'Sound: off',name:'Your name',anon:'Builder',empty:'No buildings yet. Build the first one!',load:'Loading...',fail:'The online ranking did not open. This device\'s ranking is saved.',saved:'Saved to the ranking!',err:'Oops, something failed. Your building is saved; reload the page.',nogl:'This browser could not open the 3D graphics. Update it or try another device.',fa:'fl.',open:'Building opened!',nextw:'Go to the office',builds:n=>n===1?'1 building delivered':n+' buildings delivered',waste:'Rubble',
 st:['Foundation','Structure','Brickwork','Facade','Roof'],stage:'Stage',
 what:['Pour the base inside the pit.','Raise pillars and slabs, floor by floor.','Close the bays with blocks and leave the windows.','Plaster, paint and fit the glass.','Build the terrace and the machine room.'],
 row:[(n,q)=>`Layer ${n} of ${q} poured`,(n,q)=>`${ord(n)} floor: slab done (${n} of ${q})`,(n,q)=>`${ord(n)} floor: walls done (${n} of ${q})`,(n,q)=>`${ord(n)} floor: facade done (${n} of ${q})`,(n,q)=>n===1?'Terrace done, machine room to go':'Machine room done'],
 insp:'Inspection',ok:(s,n,u)=>`${s} 100% complete: ${n} of ${n} ${u}`,unit:['layers','floors','floors','floors','parts'],fix:'Crew fixing the fault',fixed:'Fault fixed',swapped:'Piece swapped',perf:'Perfect!',q:['Delivered with rework','Good work','Flawless work'],fixes:(a,b)=>`${a} ${a===1?'fix':'fixes'}, ${b} rubble`,
 b:['Garden Residences','Modernist Block','Brick Lofts','Business Center','Deco Palace'],
 rt:['Terrace','Top'],where:[n=>`in layer ${n}`,n=>`on the ${ord(n)} floor`,n=>`on the ${ord(n)} floor`,n=>`on the ${ord(n)} floor`,n=>n===1?'on the terrace':'in the machine room'],
 todo:(n,w)=>n===1?`1 bay left ${w}`:`${n} bays left ${w}`,fault:(w,n)=>n>1?`${n} covered gaps. Tap them to fix`:`Covered gap ${w}. Tap it to fix`,fixing:(w,s)=>`Team fixing ${w}: ${s} s`,team:s=>`Team fixing: ${s} s`,tapfix:'Tap to fix',auto:'No free bay for new pieces: the team went to fix',crewOn:'Crew at work',crewF:n=>n===1?'Crew fixing 1 covered gap':`Crew fixing ${n} covered gaps`,crewR:w=>`Crew filling the bays ${w}`,
 deal:(n,p,d)=>`${n} floors, pays ${p}, ${d} days`,r1:(a,b)=>a<=b?`On time: ${a} of ${b} days`:`${a-b} days late (deadline ${b})`,r2:n=>`Gaps fixed: ${n} (up to 2)`,r3:n=>`Rubble made: ${n} (up to 6)`,paid:(a,b,c)=>`Contract ${a}${b?', bonus '+b:''}${c?', fine '+c:''}`,
 up:{team:['Repair team','Fixes gaps faster'],op:['Crane operator','Pieces come down slower'],skip:['Skip','Holds more rubble'],crew:['Crew','Ready after fewer floors']},
 notes:{fault:['A gap got covered','The piece covered an empty space, so the floor cannot be finished. Tap the red gap: the repair team goes there and fills it. Each fix costs $1k.'],waste:['That became rubble','The part outside the blue plan went to the skip. If the skip fills up, the site is shut down. Each finished floor removes 2.'],crew:['Crew ready','Press the yellow button when you need it. The crew fixes every covered gap. If there is none, it completes the lowest floor.']},
 tut:[['Move the piece','Drag your finger sideways, or use the buttons or arrow keys.'],['Rotate the piece','Tap the screen to turn it.'],['Lower it with the crane','Flick down fast or press the drop button. White outline: it fits. Red: it becomes rubble.'],['Complete the floor','The blue squares are what is missing. A floor is only done when every one is filled.'],['Fix the covered gap','The piece above covered an empty gap. Tap the red circle to send the repair team.'],['You run the site','Each piece delivered is one day of work. Finish the five stages on time, with few fixes and little rubble, to earn bonuses and invest in the team.']]}};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('arranha.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('arranha.'+k,JSON.stringify(v))}catch{}}};
let lang=store.get('lang',(navigator.language||'pt').startsWith('pt')?'pt':'en'),snd=store.get('snd',true);
const t=k=>T[lang][k];
const W=8,ZONE=4,HI=10;
const P={i4:['####'],i3:['###'],o:['##','##'],i2:['##'],v:['#.','##'],s:['.##','##.'],z:['##.','.##'],l:['#..','###'],j:['..#','###'],t:['.#.','###'],i1:['#']};
const WT={i4:3,i3:2.6,o:3,i2:1,v:2.6,s:1.6,z:1.6,l:2.6,j:2.6,t:2.6,i1:.22},KEYS=Object.keys(P);
const FL=[3,4,5,7,9,12],nFl=i=>i<6?FL[i]:12+(i-5)*2;
/* five families: 0 garden homes, 1 modernist, 2 brick lofts, 3 offices, 4 deco */
const mkB=(i,s,plus=0)=>({N:nFl(i)+plus,F:i<2?2:3,s,i});
function span(b,l){const n=b.N,q=Math.min(l,n-1)/n;let a=0,z=W;if(l>=0){if(b.old){if(b.i>=2&&q>=.6){a=1;z=7}if(b.i>=4&&q>=.82){a=2;z=6}}
 else if(b.s===0){if(n>=5&&q>=.66)z=6}else if(b.s===2){if(n>=7&&q>=.75){a=1;z=7}}else if(b.s===3){if(n>=5&&q>=.55)a=2}else if(b.s===4&&n>=5){if(q>=.55){a=1;z=7}if(n>=7&&q>=.82){a=2;z=6}}}
 if(l>n){const w=z-a>=6?4:2;a+=(z-a-w)>>1;z=a+w}return[a,z]}
const inPlan=(b,l,c)=>{const[a,z]=span(b,l);return c>=a&&c<z};
const L0=g=>[-g.b.F,0,0,0,g.b.N][g.p],L1=g=>[0,g.b.N,g.b.N,g.b.N,g.b.N+2][g.p];
const bname=b=>t('b')[b.s];
let G=null,mode='menu',tut=-1,tutN=0,paused=false;

/* ---------- rules: a cell is only built when it is really built ---------- */
const shape=k=>P[k].map(r=>[...r].map(c=>c==='#'?1:0));
const grid=g=>Array.from({length:L1(g)-L0(g)},()=>Array(W).fill(0));
const at=(g,l,c)=>g.g[l-L0(g)]?.[c];
const need=(g,l,c)=>l>=L0(g)&&l<L1(g)&&inPlan(g.b,l,c)&&!at(g,l,c);
const rowDone=(g,l)=>{const[a,z]=span(g.b,l);for(let c=a;c<z;c++)if(!at(g,l,c))return false;return true};
const baseOf=g=>{let l=L0(g);while(l<L1(g)&&rowDone(g,l))l++;return l};
const zoneTop=g=>Math.min(L1(g),baseOf(g)+ZONE);
const rowsDone=g=>{let n=0;for(let l=L0(g);l<L1(g);l++)if(rowDone(g,l))n++;return n};
function count(g){let a=0,b=0;const B=g.b;for(let l=L0(g);l<L1(g);l++)for(let c=0;c<W;c++)if(inPlan(B,l,c)){b++;if(at(g,l,c))a++}return[a,b]}
const pct=g=>{const[a,b]=count(g);return a>=b?100:Math.min(99,Math.floor(a/b*100))};
const covered=(g,l,c)=>{for(let k=l+1;k<L1(g);k++)if(at(g,k,c))return true;return false};
function faults(g){const o=[];for(let l=L0(g);l<L1(g);l++)for(let c=0;c<W;c++)if(need(g,l,c)&&covered(g,l,c))o.push([c,l]);return o}
function openCell(g){const z=zoneTop(g);for(let l=baseOf(g);l<z;l++)for(let c=0;c<W;c++)if(need(g,l,c)&&!covered(g,l,c))return true;return false}
const solid=(g,l,c)=>l<L0(g)||!!at(g,l,c);
function hits(g,s,x,y){for(let r=0;r<s.length;r++)for(let c=0;c<s[r].length;c++)if(s[r][c]){const X=x+c;if(X<0||X>=W||solid(g,y+s.length-1-r,X))return true}return false}
const each=(s,x,y,f)=>s.forEach((r,i)=>r.forEach((v,j)=>{if(v)f(x+j,y+s.length-1-i,i,j)}));
const turn=s=>s[0].map((_,c)=>s.map(r=>r[c]).reverse());
function land(g,s,x){let y=L1(g)+5;if(hits(g,s,x,y))return null;while(!hits(g,s,x,y-1))y--;return y}
function judge(g,s,x,y){const z=zoneTop(g);let w=0,ok=[];each(s,x,y,(c,l)=>{if(l<z&&need(g,l,c))ok.push([c,l]);else w++});let h=0;for(const[c,l]of ok){let k=l-1;while(need(g,k,c)&&!ok.some(q=>q[0]===c&&q[1]===k)){h++;k--}}return{w,h,ok}}
function places(g,k){const o=[];let s=shape(k);for(let r=0;r<4;r++){for(let x=0;x<=W-s[0].length;x++){const y=land(g,s,x);if(y!==null)o.push({s,x,y,...judge(g,s,x,y)})}s=turn(s)}return o}
/* the site orders material that still has a place in the plan */
function order(g,no=[]){const L=[];for(const k of KEYS){const q=places(g,k).filter(p=>!p.w&&!p.h).length;if(q)L.push([k,WT[k]*(no.includes(k)?.25:1)*(q>1?1:.7)])}if(!L.length)return'i2';let r=Math.random()*L.reduce((a,b)=>a+b[1],0);for(const[k,w]of L)if((r-=w)<0)return k;return L[0][0]}
function after(g,k){const b=places(g,k).sort((a,b)=>a.w*3+a.h*2+a.y*.4-b.w*3-b.h*2-b.y*.4)[0],n={...g,g:g.g.map(r=>[...r])};if(b)for(const[c,l]of b.ok)n.g[l-L0(n)][c]=1;return n}
/* contract: one delivered piece is one day of work */
function cellsOf(b){let n=b.F*W;for(let l=0;l<b.N;l++){const[a,z]=span(b,l);n+=(z-a)*3}for(const l of[b.N,b.N+1]){const[a,z]=span(b,l);n+=z-a}return n}
const due=b=>Math.ceil(cellsOf(b)/(b.hard?2.75:2.5)),pay=b=>Math.round(b.N*4*(b.hard?1.6:1));
const UP={team:[5000,3400,2200,1200],op:[1,1.2,1.42,1.65],skip:[20,26,32,40],crew:[4,3,2,1]},PRICE=[8,16,28];
const cap=()=>UP.skip[G.u.skip],mixN=()=>UP.crew[G.u.crew];
const money=n=>lang==='pt'?`R$ ${n} mil`:`$${n}k`;
function fresh(){const g={v:4,i:0,b:mkB(0,0),p:0,fl:0,sc:0,mix:0,ws:0,fx:0,w:0,day:0,cash:6,u:{team:0,op:0,skip:0,crew:0},a:null,nx:null,g:null,hist:[]};g.due=due(g.b);g.g=grid(g);return g}

let jobs=[],crewJob=null,note=null,pre=null,offers=[],pick=0,fall=0,lockT=0,resets=0,drop=null,trans=null,wait=0,rep=null,glow=[],bits=[],shake=0,cam={y:0,z:1,r:0,e:0},vis={x:0,y:0,r:0,z:0},hook={x:4,y:8},light=0,party=0,ends=0,swapd=false,dirty=true,fw=[],tick=0;
function mk(k){const s=shape(k);return{k,s,x:(W-s[0].length)>>1,y:baseOf(G)+HI-s.length}}
const place=a=>{vis={x:a.x,y:a.y+1.1,r:0,z:G.p===2||G.p===3?.55:0}};
function spawn(){if(!G||mode!=='play')return;if(!openCell(G)){G.a=null;wait=1;hud();return}
 wait=0;const k=G.nx||order(G);G.a=mk(k);G.day++;G.nx=order(after(G,k),[k]);fall=lockT=resets=0;swapd=false;place(G.a);drawNext();saveGame()}
const speed=()=>Math.max(170,840*Math.pow(.958,G.i*4+G.p))*UP.op[G.u.op];
const live=()=>(mode==='play'||mode==='tut')&&!paused&&!note&&!drop&&!trans&&G?.a;
const hit=(a,dx=0,dy=0,s=a.s)=>hits(G,s,a.x+dx,a.y+dy);
function nudge(){if(lockT&&resets++<14)lockT=0}
function move(d){if(!live()||hit(G.a,d))return false;G.a.x+=d;nudge();sfx('tick');if(tut===0&&++tutN>=2)tutNext();return true}
function rotate(){if(!live())return;const a=G.a,s=turn(a.s),ox=Math.round((a.s[0].length-s[0].length)/2),cx=a.s[0].length/2+vis.x,cy=a.s.length/2+vis.y;
 for(const dy of[0,1,2])for(const dx of[0,-1,1,-2,2])if(!hit(a,ox+dx,dy,s)){a.s=s;a.x+=ox+dx;a.y+=dy;vis.x=cx-s[0].length/2;vis.y=cy-s.length/2;vis.r=Math.PI/2;nudge();sfx('turn');if(tut===1)tutNext();return}}
function swap(){if(!live()||swapd||mode!=='play'||!G.nx)return;const k=G.a.k,y=G.a.y;G.a=mk(G.nx);G.nx=k;G.a.y=Math.max(G.a.y-1,Math.min(G.a.y,y));if(hit(G.a))G.a=mk(G.a.k);swapd=true;place(G.a);fall=lockT=0;drawNext();sfx('turn')}
function soft(){if(live()&&!hit(G.a,0,-1)){G.a.y--;fall=0}}
const ghost=()=>{let d=0;while(!hit(G.a,0,-d-1))d++;return d};
function hard(){if(!live()||tut===0||tut===1||tut===4||tut===5)return;const d=ghost();G.a.y-=d;drop={y0:vis.y,y1:G.a.y,t:0,T:110+d*14};sfx('whoosh')}
const COLB=[['#cfcac0','#a8a398'],['#cfcac0','#8a4b2c'],['#c8683f','#b95831'],['#f0ece2','#8fb4c6'],['#b4834f','#e8e2d4']];
function burst(x,y,n,s,big){for(let i=0;i<n;i++)bits.push({x:x-3.5+(Math.random()-.5)*.9,y:y+.1+Math.random()*(big?.8:.2),z:F+Math.random()*.4,vx:(Math.random()-.5)*(big?3.4:2),vy:Math.random()*(big?3.6:1.8),vz:big?1.5+Math.random()*2.5:Math.random(),t:big?1.5:.7,s:s*(.5+Math.random()),w:4+Math.random()*7,c:COLB[G.p][Math.random()*2|0]})}
/* checks one placed cell list: marks finished floors, then the whole stage */
function settle(cells){const B=G.b,was=new Set();for(const[c,l]of cells)was.add(l);
 const doneNow=[...was].filter(l=>rowDone(G,l)).sort((a,b)=>a-b);dirty=true;
 for(const l of doneNow){const[a,z]=span(B,l);for(let c=a;c<z;c++)glow.push({c,l,t:-c*28});G.mix=Math.min(mixN(),G.mix+(mode==='play'?1:0))}
 if(mode==='play'&&doneNow.length){G.ws=Math.max(0,G.ws-2*doneNow.length);const m=(G.i+1)*100*doneNow.length*(doneNow.length>1?1.5:1);G.sc+=m;const q=L1(G)-L0(G),n=doneNow[doneNow.length-1]-L0(G)+1;toast(t('row')[G.p](n,q)+'  +'+m);sfx(doneNow.length>1?'win':'floor');buzz(20)}
 const[a,b]=count(G);if(a>=b){if(mode==='play')stageEnd();return true}return false}
function lock(){const a=G.a,j=judge(G,a.s,a.x,a.y);G.a=null;drop=null;lockT=0;
 for(const[c,l]of j.ok){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,3,.05)}
 each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))burst(c,l,9,.17,true)});
 shake=j.w?.16:.07;sfx(j.w?'crash':'thud'+(G.p===1||G.p===3?'m':''));if(j.w)buzz(60);
 if(mode==='play'){G.sc+=j.ok.length*10*(G.i+1);G.w+=j.w;G.ws+=j.w}
 const end_=settle(j.ok);hud();
 if(mode==='play'){if(end_)return;if(G.ws>=cap())return end();spawn();if(faults(G).length)coach('fault');else if(j.w)coach('waste');else if(G.mix>=mixN())coach('crew')}
 else if(tut===2)later(()=>tut===2&&tutNext(),700);else if(tut===3)later(()=>{if(tut===3)end_||rowDone(G,0)?tutNext():tutSet()},900)}
const later=(f,ms)=>setTimeout(()=>{if(mode!=='menu')f()},ms);
function repair(c,l){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,5,.06);if(mode==='play'){G.fx++;G.sc=Math.max(0,G.sc-20*(G.i+1))}rep=null;toast(t('fixed'));sfx('floor')}
/* the player taps a covered gap to send the repair team there */
function send(c,l){if(!need(G,l,c)||!covered(G,l,c)||rep&&rep.c===c&&rep.l===l||jobs.some(j=>j[0]===c&&j[1]===l))return;if(mode==='play'){const v=Math.min(1,G.cash);G.cash-=v}jobs.push([c,l]);sfx('tick');buzz(15);hud()}
function tapFault(x,y){if(note||paused||trans||(mode!=='play'&&tut!==4))return false;let b=null,d=Math.max(34,ppu*.8);for(const[c,l]of faults(G)){const[a,e]=px(c-3.5,l+.5,F),k=Math.hypot(a-x,e-y);if(k<d){d=k;b=[c,l]}}if(!b)return false;send(...b);return true}
function crewGo(){if(G.mix<mixN()||crewJob||trans||drop||paused||note||mode!=='play'||!live()&&!wait)return;
 let L=faults(G);const l0=baseOf(G),fx=L.length;if(!fx)for(let c=0;c<W;c++)if(need(G,l0,c))L.push([c,l0]);if(!L.length)return;
 G.mix=0;rep=null;jobs=[];crewJob={L,i:0,t:0};toast(fx?t('crewF')(fx):t('crewR')(where(l0)));sfx('pour');hud()}
function crewStep(dt){const j=crewJob;j.t+=dt;while(crewJob&&j.t>150){j.t-=150;const[c,l]=j.L[j.i++];if(need(G,l,c)){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,6,.06);sfx('tick');dirty=true}const a=G.a;if(a)while(hit(a)){a.y++;vis.y++}
  if(j.i>=j.L.length){crewJob=null;const e=settle(j.L);hud();if(!e&&wait)spawn()}}}
const where=l=>{const n=l-L0(G)+1;return t('where')[G.p](n)};
/* the foreman's line: always says what is going on */
function status(){if(!G||!G.g||trans)return'';if(crewJob)return t('crewOn');if(rep)return t('fixing')(where(rep.l),Math.max(1,Math.ceil((rep.T-rep.t)/1000)));const f=faults(G);if(f.length)return t('fault')(where(f[0][1]),f.length);const l=baseOf(G);if(l>=L1(G))return'';let n=0;for(let c=0;c<W;c++)if(need(G,l,c))n++;return t('todo')(n,where(l))}
/* first time something happens the game stops and explains it */
function coach(k){const s=store.get('seen',{});if(s[k]||mode!=='play')return;s[k]=1;store.set('seen',s);note=k;$('nt').textContent=t('notes')[k][0];$('np').textContent=t('notes')[k][1];$('note').hidden=false}
/* inspection: every floor is checked before the stage is signed off */
function stageEnd(){G.a=null;rep=crewJob=null;jobs=[];wait=0;G.sc+=500*(G.i+1);if(G.p===4)G.done=true;hud();saveGame();trans={k:'insp',t:0,T:2500+Math.min(1200,(L1(G)-L0(G))*90),L:L1(G)-L0(G),n:0};
 const q=L1(G)-L0(G);later(()=>{if(trans?.k==='insp'){banner(t('insp'),t('st')[G.p],t('ok')(t('st')[G.p],q,t('unit')[G.p]),true);sfx('win')}},trans.T-1250)}
function afterInsp(){if(G.p<4){G.p++;G.g=grid(G);G.nx=null;dirty=true;intro();hud();saveGame()}else openUp()}
function intro(){trans={k:'intro',t:0,T:1900};banner(t('stage')+' '+(G.p+1)+'/5',t('st')[G.p],t('what')[G.p])}
function openUp(){trans=null;$('ban').classList.remove('on');$('toast').classList.remove('on');const b=G.b,late=Math.max(0,G.day-G.due),ok=[!late,G.fx<=2,G.w<=6],n=ok.filter(Boolean).length,base=pay(b),bonus=Math.round(base*.25*n),fine=Math.min(Math.round(base*.4),late),got=base+bonus-fine,pts=(600+600*n)*(G.i+1);
 G.sc+=pts;G.cash+=got;G.hist=[...(G.hist||[]),b].slice(-4);saveGame();mode='party';party=0;ends=0;dirty=true;world.ground(b.F,true);sfx('open');buzz(80);
 $('dn').textContent=bname(b)+', '+b.N+' '+t('floors').toLowerCase();$('stars').innerHTML=[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('');
 const rows=[[ok[0],t('r1')(G.day,G.due)],[ok[1],t('r2')(G.fx)],[ok[2],t('r3')(G.w)]];$('chk').replaceChildren(...rows.map(([k,s])=>{const d=document.createElement('div');d.className=k?'y':'n';d.textContent=s;return d}));$('ds').textContent='+ '+money(got);$('dq').textContent=t('paid')(money(base),bonus?money(bonus):'',fine?money(fine):'');
 show('party');later(()=>{if(mode==='party')$('party').hidden=false},2600)}
function office(){const i=G.i+1,k=[0,1,2,3,4].filter(s=>s!==G.b.s).sort(()=>Math.random()-.5);offers=[mkB(i,k[0]),{...mkB(i,k[1],2),hard:1}];pick=0;G.offers=offers;mode='office';fw=[];pre=offers[0];dirty=true;world.ground(pre.F,true);show('office');desk()}
function desk(){$('oc').textContent=money(G.cash);
 $('ofs').replaceChildren(...offers.map((b,i)=>{const e=document.createElement('button');e.setAttribute('aria-pressed',i===pick);const q=document.createElement('b'),s=document.createElement('span');q.textContent=bname(b);s.textContent=t('deal')(b.N,money(pay(b)),due(b));e.append(q,s);e.onclick=()=>{pick=i;pre=offers[i];dirty=true;world.ground(pre.F,true);sfx('tick');desk()};return e}));
 $('ups').replaceChildren(...['team','op','skip','crew'].map(k=>{const l=G.u[k],e=document.createElement('button'),q=document.createElement('b'),s=document.createElement('span'),p=document.createElement('i');q.textContent=t('up')[k][0];s.textContent=t('up')[k][1];p.textContent=l>=3?t('max'):money(PRICE[l]);p.dataset.l=l;e.disabled=l>=3||G.cash<PRICE[l];const d=document.createElement('em');for(let i=0;i<3;i++){const z=document.createElement('u');if(i<l)z.className='on';d.append(z)}e.append(q,s,d,p);e.onclick=()=>{G.cash-=PRICE[l];G.u[k]++;sfx('floor');saveGame();desk()};return e}))}
function nextWork(){const b=offers[pick]||mkB(G.i+1,(G.b.s+1)%5);pre=null;G.fl+=G.b.N;G.i++;G.b=b;G.p=0;G.fx=G.w=G.ws=G.day=0;G.due=due(b);G.done=false;G.g=grid(G);G.nx=G.a=null;mode='play';dirty=true;world.ground(b.F,false);show('game');cam.y=0;intro();hud();saveGame()}
function banner(a,b,c,ok){$('bs').textContent=a;$('bt1').textContent=b;$('bw').textContent=c;$('ban').classList.toggle('ok',!!ok);$('ban').classList.add('on')}
const floorsOf=g=>g.fl+(g.p===1?rowsDone(g):g.p>1?g.b.N:0);
function end(){if(mode!=='play')return;mode='over';ends=0;G.a=null;rep=null;store.set('save4',null);store.set('save3',null);sfx('over');buzz(120);dirty=true;
 $('os').textContent=G.sc.toLocaleString(lang);$('of').textContent=floorsOf(G);$('ot').textContent=t('why')+' '+t('builds')(G.i)+'.';$('nm').value=store.get('name','');$('nf').hidden=false;later(()=>{if(mode==='over')show('over')},1500)}
const dump=()=>({...G,a:null,nx:G.a?G.a.k:G.nx});
function saveGame(){if((mode==='play'||mode==='party'||mode==='office')&&G)store.set('save4',dump())}

/* ---------- tutorial ---------- */
function startTut(){mode='tut';tut=0;show('game');tutSet()}
function tutSet(){tutN=0;const g=G=fresh();g.b=mkB(1,0);g.p=1;g.g=grid(g);drop=trans=rep=null;wait=0;glow=[];dirty=true;world.ground(2,false);cam.y=0;$('ban').classList.remove('on');
 const row=(l,s)=>[...s].forEach((c,x)=>{if(c!=='.')g.g[l][x]=1});
 if(tut===0)g.a=mk('o');if(tut===1)g.a=mk('l');if(tut===2)g.a=mk('t');
 if(tut===3){row(0,'###..###');g.a=mk('i2');g.a.x=0}
 if(tut===4){row(0,'##.#####');row(1,'.####.##')}
 if(tut===5)row(0,'########');
 if(g.a){g.a.y-=2;place(g.a)}drawNext();$('tip').hidden=false;tutTxt();hud()}
function tutTxt(){const[a,b]=t('tut')[tut];$('tt').textContent=a;$('tx').textContent=b;$('dots').innerHTML=t('tut').map((_,i)=>`<i class="${i===tut?'on':''}"></i>`).join('');$('skip').hidden=tut===5;$('tgo').hidden=tut!==5}
function tutNext(){sfx('win');tut++;tutSet()}
function clean(){tut=-1;pre=null;note=null;jobs=[];crewJob=null;drop=trans=rep=null;wait=0;glow=[];bits=[];paused=false;dirty=true;$('tip').hidden=true;$('toast').classList.remove('on');$('ban').classList.remove('on')}
function newGame(){clean();G=fresh();mode='play';world.ground(G.b.F,false);show('game');cam.y=0;intro();hud();saveGame()}
function loadGame(s){clean();G=s;mode='play';show('game');if(G.done){if(G.offers){offers=G.offers;pick=0;pre=offers[0];mode='office';dirty=true;world.ground(pre.F,true);show('office');return desk()}return office()}world.ground(G.b.F,false);cam.y=baseOf(G);hud();const[a,b]=count(G);if(a>=b)return stageEnd();spawn()}
const canLoad=s=>s?.v===4&&Array.isArray(s.g)&&!!s.b;
/* carries on a site saved by the previous version */
function saved(){const s=store.get('save4');if(canLoad(s))return s;const o=store.get('save3');if(o?.v!==3||!Array.isArray(o.g))return null;const ob=(i)=>({N:i<6?[3,4,6,8,11,14][i]:14+(i-5)*3,F:i<2?2:3,s:[0,1,4,3][i%4],i,old:1}),n={...fresh(),...o,v:4,b:ob(o.i),hist:(o.hist||[]).map(ob),u:{team:0,op:0,skip:0,crew:0},cash:10+o.i*8,mix:Math.min(4,o.mix)};n.due=due(n.b);n.day=Math.round(n.due*o.p/5);return n}

/* ---------- ui ---------- */
function show(s){$('note').hidden=!note||s!=='game';for(const i of['home','over','rank','pause','party','office'])$(i).hidden=i!==s||s==='party';const g=s==='game'||s==='pause';$('hud').hidden=$('ctl').hidden=!g;if(s!=='game'){$('tip').hidden=true;if(s!=='pause')$('ban').classList.remove('on')}}
function texts(){document.documentElement.lang=lang==='pt'?'pt-BR':'en';for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);for(const e of document.querySelectorAll('[data-l]'))e.setAttribute('aria-label',t(e.dataset.l));
 $('lpt').setAttribute('aria-pressed',lang==='pt');$('len').setAttribute('aria-pressed',lang==='en');$('play').textContent=t(saved()?'cont':'play');$('snd').textContent=t(snd?'son':'soff');$('nm').placeholder=t('name');$('nm').setAttribute('aria-label',t('name'));if(tut>=0)tutTxt();if(G)hud()}
function hud(){$('sc').textContent=G.sc.toLocaleString(lang);$('ca').textContent=money(G.cash);$('dy').textContent=G.day+'/'+G.due;$('dy').classList.toggle('late',G.day>G.due);const p=pct(G);
 $('gl').textContent=t('st')[G.p]+' '+p+'%';$('bar').innerHTML=[0,1,2,3,4].map(i=>`<i><b style="width:${i<G.p?100:i>G.p?0:p}%"></b></i>`).join('');
 const w=Math.min(cap(),G.ws);$('wv').textContent=w+'/'+cap();$('wf').setAttribute('y',26-w/cap()*18);$('wf').setAttribute('height',w/cap()*18);$('wst').classList.toggle('hot',w>=cap()*.65);
 const on=G.mix>=mixN();$('mix').classList.toggle('on',on);$('mix').firstElementChild.style.height=Math.min(1,G.mix/mixN())*100+'%';$('mx').textContent=on?t('ready'):G.mix+'/'+mixN()}
let toT;function toast(s){const e=$('toast');e.firstElementChild.textContent=s;if(tut<0)e.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>e.classList.remove('on'),2100)}
function setPause(p){if(mode!=='play'&&mode!=='tut')return;if(paused===p)return;paused=p;if(p)saveGame();show(p?'pause':'game');if(!p&&tut>=0)$('tip').hidden=false}
function menu(){saveGame();clean();mode='menu';demo();show('home');texts()}
function demo(){G=fresh();G.b=mkB(3,0);G.p=3;G.g=grid(G);for(let l=0;l<3;l++)G.g[l].fill(1);world.ground(3,false);dirty=true}
function setLang(l){lang=l;store.set('lang',l);texts()}
$('lpt').onclick=()=>setLang('pt');$('len').onclick=()=>setLang('en');
const goPlay=()=>{const s=saved();if(s)loadGame(s);else newGame()};
$('play').onclick=()=>{ac();if(!store.get('tut4'))startTut();else goPlay()};
$('how').onclick=()=>{ac();startTut()};$('skip').onclick=$('tgo').onclick=()=>{store.set('tut4',1);goPlay()};
$('pb').onclick=()=>setPause(true);$('res').onclick=()=>setPause(false);$('quit').onclick=menu;$('om').onclick=menu;$('again').onclick=()=>newGame();$('nw').onclick=()=>{ac();office()};$('go').onclick=()=>{ac();nextWork()};$('nok').onclick=()=>{note=null;$('note').hidden=true};
$('nxb').onclick=()=>{ac();swap()};
$('snd').onclick=()=>{snd=!snd;store.set('snd',snd);if(!snd)quiet?.pause();else ac();texts();sfx('tick')};
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});addEventListener('pagehide',saveGame);
function drawNext(){const c=$('nx'),x=c.getContext('2d');x.clearRect(0,0,116,116);if(!G?.nx)return;const s=shape(G.nx),S=27,ox=58-s[0].length*S/2,oy=58-s.length*S/2,f=(q,a,b,w,h)=>{x.fillStyle=q;x.fillRect(a,b,w,h)};
 s.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;const a=ox+j*S,b=oy+i*S,p=G.p;if(p===0){f('#b9b4a8',a,b,S,S);f('#dedace',a,b,S,5)}if(p===1){f('#5b6873',a,b,S,S);f('#d6d1c6',a,b,S,6);f('#c3beb2',a,b,4,S);f('#a9a498',a+S-4,b,4,S)}if(p===2){f('#d8c5b2',a,b,S,S);for(let k=0;k<4;k++){const y=b+5+k*5.5;if(k%2){f('#c2603a',a,y,12,4.5);f('#c2603a',a+14,y,13,4.5)}else{f('#ca6a42',a,y,6,4.5);f('#ca6a42',a+8,y,12,4.5);f('#ca6a42',a+22,y,5,4.5)}}f('#cfcac0',a,b,S,4)}if(p===3){f(STY[G.b.s].w,a,b,S,S);f('#fff',a,b,S,3);f('#fff',a+6,b+7,15,14);f('#4f9fb8',a+8,b+9,11,10);f('#fff',a+13,b+9,1.5,10)}if(p===4){f('#b4834f',a,b,S,S);f('#f3efe4',a,b,S,8);f('#5f9d45',a+3,b+2,S-6,5)}
  x.strokeStyle='#14263a';x.lineWidth=2;x.beginPath();if(!s[i-1]?.[j]){x.moveTo(a,b);x.lineTo(a+S,b)}if(!s[i+1]?.[j]){x.moveTo(a,b+S);x.lineTo(a+S,b+S)}if(!r[j-1]){x.moveTo(a,b);x.lineTo(a,b+S)}if(!r[j+1]){x.moveTo(a+S,b);x.lineTo(a+S,b+S)}x.stroke()}))}

/* ranking */
let db=null,uid=null,canW=null,tab='l',rkBack='home';
(async()=>{try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d)return;db=d;uid=await u?.id?.()||null;canW=u?await u.can('data.write'):null;if(!$('rank').hidden)openRank()}catch{}})();
$('nf').onsubmit=async e=>{e.preventDefault();const name=$('nm').value.trim().slice(0,14)||t('anon');store.set('name',name);const r={name,score:G.sc,floors:floorsOf(G),at:Date.now()};
 const l=store.get('rank3',[]);l.push(r);l.sort((a,b)=>b.score-a.score);store.set('rank3',l.slice(0,20));$('nf').hidden=true;$('nm').blur();toast(t('saved'));rkBack='over';tab='l';
 if(db&&uid&&canW!==false){try{const ref=db.doc('ranking/'+uid),s=await ref.get();if(!s.metadata.fromCache||s.exists){if(!s.exists||!(s.data().score>=r.score))await ref.set(r);tab='g'}}catch{}}
 openRank(r.at)};
$('rk').onclick=()=>{rkBack='home';tab=db?'g':'l';openRank()};$('tl').onclick=()=>{tab='l';openRank()};$('tg').onclick=()=>{tab='g';openRank()};$('rx').onclick=()=>show(rkBack);
let rq=0;async function openRank(ts){show('rank');$('tabs').hidden=!db;$('tl').setAttribute('aria-pressed',tab==='l');$('tg').setAttribute('aria-pressed',tab==='g');const q=++rq;
 if(tab==='l')return list(store.get('rank3',[]),r=>r.at===ts);
 $('lst').replaceChildren();$('rn').textContent=t('load');
 try{const s=await Promise.race([db.collection('ranking').orderBy('score','desc').limit(50).get(),new Promise((_,n)=>setTimeout(n,10000,Error('time')))]);if(q===rq)list(s.docs.map(d=>({...d.data(),id:d.id})),r=>r.id===uid)}catch{if(q===rq)$('rn').textContent=t('fail')}}
function list(a,me){$('rn').textContent=a.length?'':t('empty');$('lst').replaceChildren(...a.map((r,i)=>{const li=document.createElement('li');if(me(r))li.className='me';for(const[g,v]of[['b',i+1],['span',String(r.name||t('anon')).slice(0,14)],['span',(+r.floors||0)+' '+t('fa')],['b',(+r.score||0).toLocaleString(lang)]]){const e=document.createElement(g);e.textContent=v;li.append(e)}return li}))}

/* sound */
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
function sfx(n){if(!snd||!A)return;try{({tick:()=>tone(300,.035,'sine',.05),turn:()=>tone(420,.07,'sine',.06,0,560),whoosh:()=>noise(.16,.06,1800),thud:()=>{tone(105,.2,'sine',.34,0,42);noise(.14,.22,600)},thudm:()=>{tone(140,.16,'sine',.26,0,55);tone(980,.14,'triangle',.05)},crash:()=>{noise(.5,.34,1400);tone(90,.3,'sine',.3,0,35)},chk:()=>tone(880,.07,'triangle',.08),floor:()=>[392,523,659].forEach((f,i)=>tone(f,.18,'triangle',.12,i*.07)),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.24,'triangle',.13,i*.08)),open:()=>[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.32,'triangle',.14,i*.12)),pour:()=>noise(.7,.3,500),over:()=>[392,330,262,196].forEach((f,i)=>tone(f,.35,'triangle',.14,i*.18))})[n]()}catch{}}
function buzz(n){try{navigator.vibrate?.(n)}catch{}}

/* ---------- input ---------- */
const rep_=(id,fn)=>{let a,b;const e=$(id),stop=()=>{clearTimeout(a);clearInterval(b)};e.addEventListener('pointerdown',v=>{v.preventDefault();ac();stop();fn();a=setTimeout(()=>b=setInterval(fn,55),200)});for(const k of['pointerup','pointerleave','pointercancel'])e.addEventListener(k,stop);e.addEventListener('click',v=>{if(v.detail===0)fn()})};
rep_('bl',()=>move(-1));rep_('br',()=>move(1));
for(const[i,f]of[['bt',rotate],['bd',hard],['mix',crewGo]]){$(i).addEventListener('pointerdown',e=>{e.preventDefault();ac();f()});$(i).addEventListener('click',e=>{if(e.detail===0)f()})}
let pt=null;const cv=$('cv');
cv.addEventListener('pointerdown',e=>{ac();try{cv.setPointerCapture(e.pointerId)}catch{}pt={x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,t:performance.now(),m:0,p:G?.a}});
cv.addEventListener('pointermove',e=>{if(!pt||!live())return;if(pt.p!==G.a){pt.ax=e.clientX;pt.ay=e.clientY;pt.p=G.a;pt.m=1;pt.t=0}
 const st=Math.max(18,ppu*.8);while(e.clientX-pt.ax>st){pt.ax+=st;pt.m=1;move(1)}while(pt.ax-e.clientX>st){pt.ax-=st;pt.m=1;move(-1)}
 if(performance.now()-pt.t>190||pt.m)while(e.clientY-pt.ay>st){pt.ay+=st;pt.m=1;if(tut!==0&&tut!==1)soft()}});
cv.addEventListener('pointerup',e=>{if(!pt)return;const dt=performance.now()-pt.t,dy=e.clientY-pt.y,dx=e.clientX-pt.x;if(!pt.m&&Math.hypot(dx,dy)<14&&tapFault(e.clientX,e.clientY)){pt=null;return}if(pt.t&&dt<320&&dy>45&&dy>Math.abs(dx)*1.4)hard();else if(!pt.m&&Math.hypot(dx,dy)<12)rotate();pt=null});
cv.addEventListener('pointercancel',()=>pt=null);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(mode!=='play'&&mode!=='tut')return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='p'||k==='Escape'){setPause(!paused);return}if(paused)return;
 const f={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:()=>{if(tut!==0&&tut!==1)soft()},ArrowUp:rotate,' ':hard,m:crewGo,c:swap,f:()=>{const f=faults(G)[0];if(f&&!trans)send(...f)}}[k];if(f){e.preventDefault();if(e.repeat&&(k==='ArrowUp'||k===' '))return;ac();f()}});

/* ---------- picture ---------- */
const STY=[{w:'#f6efe3',a:'#c98f55'},{w:'#ffffff',a:'#1f63a6'},{w:'#a3523d',a:'#23282c'},{w:'#cfe3ec',a:'#38505e'},{w:'#f0dcb8',a:'#d9a441'}];
const BR=[0,1,2,1,1,2,1,0],FACE=['win','bri','lof','cur','dec'],CLR=['#1f63a6','#f0b429','#d8553a','#f4f4f0'];
let world,stat,dyn,pg,VW,VH,ppu=30,dpr=1,OX;
/* which bay goes where: the composition of each facade */
function facade(P,b,l,c,x,y,z){const s=b.s,[a,e]=span(b,l),li=((c*13+l*7+c*l)%5)<2?'L':'',w=STY[s].w,put=(k,t2)=>P.put(k+li,x,y,z,w,t2||STY[s].a),door=l===0&&(c===3||c===4),end=c===a||c===e-1;
 if(s===1){if(l===0)return put('pil');if(end)return P.put('azu',x,y,z);return put('bri',CLR[(c*3+l*5)%7<4?3:(c+l)%3])}
 if(door)return P.put('fd',x,y,z);
 if(s===0){if(l===0)return put('shp');const k=[0,1,2,3,3,1,2,0][c];if(k===1&&c<e-1)return put('bal-1');if(k===2&&c>a)return put('bal1');return put(k===3?'wod':'win')}
 if(s===2)return put(l===0?'arc':'lof');
 if(s===3)return put(l===0?'lob':'cur');
 return put(l>0&&(c===3||c===4)?'bow':'dec')}
/* everything a level shows, from what has really been built */
function level(P,b,g,p,l,ox,oz,all){const[a,z]=span(b,l),B=all||p>1,has=(q,c)=>all||p>q||(p===q&&g[l-(q===0?-b.F:q===4?b.N:0)]?.[c]);
 for(let c=a;c<z;c++){const x=ox+c-3.5,y=l;
  if(l<0){if(has(0,c)){P.put('fnd',x,y,oz);const up=l+1<0?(all||p>0||g[l+1+b.F]?.[c]):all||p>1||(p===1&&g[0][c]);if(!up)P.put('mesh',x,y,oz)}continue}
  if(l<b.N){const s=has(1,c);if(!s)continue;P.put(has(3,c)?'slb':'str',x,y,oz);const up=l+1>=b.N||!inPlan(b,l+1,c)||all||p>1||g[l+1]?.[c];if(!up)P.put('reb',x,y,oz);if(!all&&p===1&&!rowDone(G,l))P.put('prop',x,y,oz);
   if(has(2,c)){const k=l===0&&(c===3||c===4)?2:BR[c];if(!has(3,c))P.put('brk'+k,x,y,oz);P.put('inn',x,y,oz);if(!(b.s===1&&l===0&&has(3,c))){if(c===a)P.put('brs-1',x,y,oz);if(c===z-1)P.put('brs1',x,y,oz)}}
   if(has(3,c)){facade(P,b,l,c,x,y,oz);if(!(b.s===1&&l===0)){if(c===a)P.put('sd'+b.s+'-1',x,y,oz,STY[b.s].w);if(c===z-1)P.put('sd'+b.s+'1',x,y,oz,STY[b.s].w)}if((b.s===2||b.s===4)&&(l===b.N-1||!inPlan(b,l+1,c)))P.put('cor',x,y,oz);if(l<b.N-1&&!inPlan(b,l+1,c))P.put('rl',x,y+1,oz)}continue}
  if(!has(4,c))continue;if(l===b.N){P.put('rf',x,y,oz);if(inPlan(b,l+1,c)&&(all||g[1]?.[c]))P.put('mr',x,y,oz,ROOF(b));if(c===a)P.put('rs-1',x,y,oz);if(c===z-1)P.put('rs1',x,y,oz)}else P.put('mr',x,y,oz,ROOF(b))}}
const ROOF=b=>b.s===2?'#b8674f':b.s===3?'#9fb0b8':STY[b.s].w,crown=(P,b,x,z)=>{const[a,e]=span(b,b.N+1);P.put('top'+b.s,x+(a+e)/2-4,b.N+2,z,STY[b.s].w)};
function build(){dirty=false;stat.begin();if(mode==='office'&&pre){for(let l=-pre.F;l<pre.N+2;l++)level(stat,pre,[],9,l,0,0,true);crown(stat,pre,0,0);past();stat.end();world.scaffold(0);for(const k of['todo','far','bad'])world.cells(world[k],[],0);return}const b=G.b,g=G.g,lo=mode==='play'||mode==='tut'?-b.F:-b.F;
 for(let l=lo;l<b.N+2;l++)level(stat,b,g,G.done?9:G.p,l,0,0,G.done);if(G.done)crown(stat,b,0,0);
 past();
 stat.end();world.scaffold(G.done||mode==='party'?0:G.p===0?0:G.p===1?Math.min(b.N,baseOf(G)+2):b.N+(G.p===4?1:0));
 const base=baseOf(G),zt=zoneTop(G),td=[],fr=[],bd=faults(G),isB=new Set(bd.map(q=>q.join()));if(mode==='play'||mode==='tut')for(let l=base;l<Math.min(L1(G),base+12);l++)for(let c=0;c<W;c++)if(need(G,l,c)&&!isB.has(c+','+l))(l<zt?td:fr).push([c,l]);
 const fz=F+(G.p>1?.16:.04);world.cells(world.todo,trans?[]:td,fz);world.cells(world.far,trans?[]:fr,fz);world.cells(world.bad,bd,fz+.1)}
function past(){(G.hist||[]).slice(G.done&&mode!=='office'?-4:-3,G.done&&mode!=='office'?-1:undefined).forEach((q,k)=>{const[x,z]=[[-15,-9],[15,-9],[-26,-10]][k];for(let l=0;l<q.N+2;l++)level(stat,q,[],9,l,x,z,true);crown(stat,q,x,z)})}
function drawPiece(){const a=G.a;pg.visible=!!a&&mode!=='menu';dyn.begin();const e=[],ok=[],bd=[];
 if(a){const w=a.s[0].length,h=a.s.length,b=G.b,B=G.p,gd=ghost(),O=[],has=(i,j)=>a.s[i]?.[j];each(a.s,0,0,(c,r,i,j)=>{const x=c+.5-w/2,y=r-h/2,up=has(i-1,j),k_=.085;if(!up)O.push([x,y+1,1+k_,k_]);if(!has(i+1,j))O.push([x,y,1+k_,k_]);if(!has(i,j-1))O.push([x-.5,y+.5,k_,1+k_]);if(!has(i,j+1))O.push([x+.5,y+.5,k_,1+k_]);
   if(B===0){dyn.put('fnd',x,y,0);if(!up)dyn.put('mesh',x,y,0)}else if(B===1){dyn.put('str',x,y,0);if(!up)dyn.put('reb',x,y,0)}else if(B===2){dyn.put('brk1',x,y,0);dyn.put('brf',x,y,0)}else if(B===3)dyn.put(FACE[b.s],x,y,0,STY[b.s].w,CLR[3]);else dyn.put(a.y-gd+r>b.N?'mr':'rf',x,y,0,ROOF(b))});
  pg.position.set(vis.x+w/2-4,vis.y+h/2,vis.z);pg.rotation.z=vis.r;world.outline(pg,O);
  if(!drop){const d=ghost(),j=judge(G,a.s,a.x,a.y-d),set=new Map();each(a.s,a.x,a.y-d,(c,l)=>set.set(c+','+l,0));for(const[c,l]of j.ok)set.set(c+','+l,1);
   for(const[k,v]of set){const[c,l]=k.split(',').map(Number);(v?ok:bd).push([c,l]);const T_=.07;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){const n=set.get((c+dx)+','+(l+dy));if(n===v)continue;e.push(dy?[c+.5,l+.5+dy*.5,1+T_,T_,!v]:[c+.5+dx*.5,l+.5,T_,1+T_,!v])}}}}
 dyn.end();const fz=F+(G.p>1?.2:.06);world.cells(world.gOk,ok,fz);world.cells(world.gBad,bd,fz);world.edges(e,fz+.01)}
function laneTo(){const m=world.lane;m.visible=PL()&&trans?.k!=='insp';if(!m.visible)return;const b0=Math.max(baseOf(G),L0(G)),y0=G.p===0?0:b0,y1=(cam.j||12)-.3;m.scale.set(8,Math.max(.1,y1-y0),1);m.position.set(0,(y0+y1)/2,-F-.12);m.material.opacity=.8}
function craneTo(){const{jib,trol,cab,sl,hook:hk,lineTo,crane}=world,b=G.b,jy=cam.j;crane.visible=mode!=='office'&&(mode!=='party'||party<900);if(!crane.visible)return;
 jib.position.y=jy;world.mast.count=Math.max(1,Math.min(90,Math.ceil(jy)));const x=hook.x-4,zz=(G.a?vis.z:0)*.6;trol.position.set(x,jy,zz);jib.rotation.y=-Math.atan2(zz+.5,x+5.35);const hy=Math.min(jy-.5,hook.y);hk.position.set(x,hy,zz);lineTo(cab,x,jy-.15,zz,x,hy+.2,zz);
 const a=G.a,on=a&&Math.abs(vis.r)<.02;for(const s of sl)s.visible=!!on;if(on){const w=a.s[0].length,h=a.s.length,top=a.s[0],l=top.indexOf(1),r=top.lastIndexOf(1)+1,ty=vis.y+h,X0=vis.x-4+l+.12,X1=vis.x-4+r-.12;const d=G.p===2||G.p===3?[F,F-.1]:[F-.2,-F+.2];[[X0,d[0]],[X1,d[0]],[X0,d[1]],[X1,d[1]]].forEach(([px,pz],i)=>lineTo(sl[i],x,hy,zz,px,ty,pz+vis.z))}}
const Z=new THREE.Vector3(),PL=()=>(mode==='play'||mode==='tut');
function look(dt){const b=(G?.b||mkB(0,0)),c=world.cam;let ty,span_=0,ya=PL()&&trans?.k!=='insp'?.1:.2,el=PL()&&trans?.k!=='insp'?.075:.12,top=140,bot=82;const asp=VW/VH;
 if(mode==='menu'){ty=4.4;span_=14;ya=-.4+Math.sin(tick/9000)*.08;el=.09;top=250;bot=150}
 else if(mode==='office'){const f=pre.N+4;ty=f/2-.6;span_=f+1.5;ya=.45+Math.sin(ends/5000)*.18;el=.1;top=40;bot=Math.min(470,VH*.62)}
 else if(mode==='party'||mode==='over'){const full=b.N+4,e=mode==='party'?party:ends;ty=(mode==='party'?full:Math.max(5,baseOf(G)+3))/2-.7;span_=(mode==='party'?full:Math.max(5,baseOf(G)+3))+3;ya=.23+Math.min(1,e/2600)*.35+e/26000;el=.12;top=70;bot=mode==='party'?330:380}
 else if(trans?.k==='insp'){const lo=L0(G),hi=L1(G);ty=(lo+hi)/2;span_=Math.max(13,hi-lo+5)}
 else{ty=null;span_=15.4}
 bot=Math.min(bot,VH*(mode==='office'?.62:.5));const usable=VH-top-bot,tan=Math.tan(c.fov*Math.PI/360),need_=Math.max(span_,(mode==='party'?13:mode==='menu'?12.6:mode==='over'?13:12.5)*usable/VW),wv=need_*VH/usable,dist=wv/2/tan;if(ty===null)ty=baseOf(G)-(G.p?1.9:1.2)+usable/VH*wv/2;
 const k=dt===undefined?1:1-Math.exp(-dt/(mode==='play'&&!trans?260:480));cam.y+=(ty-cam.y)*k;cam.d=cam.d?cam.d+(dist-cam.d)*k:dist;cam.r+=(ya-cam.r)*k;cam.e+=(el-cam.e)*k;cam.o=cam.o===undefined?(top-bot)/2:cam.o+((top-bot)/2-cam.o)*k;
 const jt=mode==='menu'?10.9:mode==='play'||mode==='tut'?baseOf(G)+HI+1.6:cam.j||12;cam.j=cam.j?cam.j+(jt-cam.j)*k:jt;
 ppu=VH/(2*cam.d*tan);const oy=cam.o/ppu,sh=shake?Math.sin(tick/16)*shake:0;Z.set(0,cam.y+oy+sh,0);c.position.set(Math.sin(cam.r)*Math.cos(cam.e)*cam.d,Z.y+Math.sin(cam.e)*cam.d,Math.cos(cam.r)*Math.cos(cam.e)*cam.d);c.position.y=Math.max(.7,c.position.y);c.lookAt(Z);c.aspect=asp;c.updateProjectionMatrix();c.updateMatrixWorld();
 const f=world.sc.fog;const hz=PL()?1:0;cam.h=cam.h===undefined?hz:cam.h+(hz-cam.h)*k;f.near=cam.d+8-cam.h*4;f.far=cam.d+150-cam.h*98;const s=world.sun.shadow.camera,q=Math.max(13,Math.min(24,cam.d*.3));if(Math.abs(s.top-q)>1){s.top=q;s.bottom=-q;s.left=-q;s.right=q;s.updateProjectionMatrix()}}
const V=new THREE.Vector3(),px=(x,y,z)=>{V.set(x,y,z).project(world.cam);return[(V.x+1)/2*VW,(1-V.y)/2*VH]};
/* floor tags, inspection line, repair clock, fireworks */
function overlay(){const x=OX;x.setTransform(dpr2,0,0,dpr2,0,0);x.clearRect(0,0,VW,VH);if(mode==='party'){x.lineCap='round';for(const f of fw){const k=f.t/1.5;x.globalAlpha=Math.max(0,1-k*k);for(const q of f.a){const r=f.r*(1-(1-k)**3),r0=r*.82,cy=f.y+k*k*40;x.strokeStyle=f.c;x.lineWidth=2;x.beginPath();x.moveTo(f.x+q[0]*r0,cy+q[1]*r0);x.lineTo(f.x+q[0]*r,cy+q[1]*r);x.stroke()}}x.globalAlpha=1;return}
 if(!PL())return;const b=G.b,lo=L0(G),hi=L1(G),base=baseOf(G),insp=trans?.k==='insp',iy=insp?lo+(hi-lo)*Math.min(1,trans.t/(trans.T-1300)):0;
 const fs=Math.max(12,Math.min(16,ppu*.42));x.font=`700 ${fs}px "Barlow Condensed",sans-serif`;x.textAlign='center';x.textBaseline='middle';
 if(trans?.k!=='intro')for(let l=lo;l<Math.min(hi,insp?hi:base+7);l++){const[,z]=span(b,l);let[a,y]=px(z-4+.42,l+.5,F);if(y<108||y>VH-84)continue;const d=rowDone(G,l),ok=insp?l+.6<iy:d,h=fs+7,s=G.p===0?String(l-lo+1):G.p===4?t('rt')[l-lo]:(l+1)+(lang==='pt'?'º':''),w=Math.max(26,x.measureText(s).width+(ok?22:12));const a0=a;a=Math.max(a0-14+w/2,0);a=Math.min(a,VW-w/2-4);x.fillStyle=ok?'#1f8a4c':l===base?'#ffc42e':'rgba(20,38,58,.72)';x.beginPath();x.roundRect(a-w/2,y-h/2,w,h,5);x.fill();x.fillStyle=l===base&&!ok?'#14263a':'#fff';x.fillText(s,a-(ok?7:0),y+1);if(ok){x.strokeStyle='#fff';x.lineWidth=2.4;x.beginPath();const k=a+w/2-11;x.moveTo(k-4,y);x.lineTo(k-1,y+4);x.lineTo(k+5,y-4);x.stroke()}}
 if(insp){const[a,y]=px(-4.3,iy,F),[c,y2]=px(4.3,iy,F),g=x.createLinearGradient(0,y,0,y+46);g.addColorStop(0,'rgba(90,255,160,.42)');g.addColorStop(1,'rgba(90,255,160,0)');x.fillStyle=g;x.fillRect(a,y,c-a,46);x.strokeStyle='#d8ffe6';x.lineWidth=3;x.beginPath();x.moveTo(a,y);x.lineTo(c,y2);x.stroke()}
 if(!trans){const fs_=faults(G),pill=(a,y,s,bg,fg,up)=>{x.font='700 16px "Barlow Condensed",sans-serif';const w=x.measureText(s).width+20,X0=Math.max(w/2+6,Math.min(VW-w/2-6,a));x.fillStyle=bg;x.beginPath();x.roundRect(X0-w/2,y-up-15,w,30,8);x.fill();x.beginPath();x.moveTo(a-8,y-up+14);x.lineTo(a+8,y-up+14);x.lineTo(a,y-up+25);x.fill();x.fillStyle=fg;x.fillText(s,X0,y-up+1)};
  const r=Math.max(12,ppu*.34);fs_.forEach(([c,l])=>{if(rep&&rep.c===c&&rep.l===l)return;const[a,y]=px(c-3.5,l+.5,F+.1),q=jobs.findIndex(j=>j[0]===c&&j[1]===l),k=1+.1*Math.sin(tick/170);x.fillStyle=q<0?'#e2281a':'#ffc42e';x.beginPath();x.arc(a,y,r*(q<0?k:.9),0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();x.fillStyle=q<0?'#fff':'#14263a';x.font=`800 ${r*1.4}px "Barlow Condensed",sans-serif`;x.fillText(q<0?'!':String(q+1),a,y+1)});
  const f=fs_.find(([c,l])=>!(rep&&rep.c===c&&rep.l===l)&&!jobs.some(j=>j[0]===c&&j[1]===l));if(f&&!rep){const[a,y]=px(f[0]-3.5,f[1]+.5,F+.1);pill(a,y,t('tapfix'),'#e2281a','#fff',r+30)}
  if(rep){const[a,y]=px(rep.c-3.5,rep.l+.5,F+.2),R_=r+5;x.lineWidth=5;x.strokeStyle='rgba(20,38,58,.75)';x.beginPath();x.arc(a,y,R_,0,7);x.stroke();x.strokeStyle='#ffc42e';x.beginPath();x.arc(a,y,R_,-1.571,-1.571+6.283*Math.min(1,rep.t/rep.T));x.stroke();pill(a,y,t('team')(Math.max(1,Math.ceil((rep.T-rep.t)/1000))),'#14263a','#fff',R_+30)}}
 for(const q of glow){if(q.t<0||q.t>420)continue;const[a,y]=px(q.c-4,q.l+1,F+.1),[c,y2]=px(q.c-3,q.l,F+.1);x.globalAlpha=.6*(1-q.t/420);x.fillStyle='#fff6d8';x.fillRect(a,y,c-a,y2-y)}x.globalAlpha=1}
function people(now){const{men,fixer}=world,b=G.b,vis_=mode!=='party'&&mode!=='office',ph=now/330;men.forEach((m,i)=>{let x,y,z=.95,f=1;
  if(mode==='menu'){[x,y,z]=[[-1.4,6.02,.7],[1.1,6.02,.8],[-4.6,3.05,.9],[4.6,2.05,.9],[2.0,6.02,.3]][i]}else{const base=baseOf(G);if(G.p===0){x=[-4.9,4.9,-6.2,6.1,5.5][i];y=.03;z=[.6,.7,.3,.9,-.6][i]}else if(i<4){const s=i%2?1:-1,l=Math.max(0,Math.min(G.p===1?Math.min(b.N,base+2)-1:b.N-1,base+(i>1?1:0)-(i===3?0:0)));x=s*4.6;y=l+.05}else{x=6;y=.03;z=.4}}
  m.visible=vis_;m.position.set(x,y+Math.abs(Math.sin(ph+i))*.012,z);m.rotation.y=x<-4?1.1:x>4?-1.1:Math.sin(i*2)*.7;m.l.rotation.x=-1+Math.sin(ph*1.3+i*2)*.6;m.r.rotation.x=-.5+Math.sin(ph+i)*.4});
 fixer.visible=!!rep&&vis_;if(rep){fixer.position.set(rep.c-3.5,rep.l+.08,F+.5);fixer.rotation.y=Math.PI;fixer.l.rotation.x=-1.6+Math.sin(now/90)*.5;fixer.r.rotation.x=-1.5+Math.sin(now/110)*.5;fixer.children[3].rotation.y=0}}
let dpr2=1;
function size(){VW=innerWidth;VH=innerHeight;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);dpr2=Math.min(2,devicePixelRatio||1);const o=$('ov');o.width=VW*dpr2;o.height=VH*dpr2;world.cam.fov=VW>VH?20:24;look()}

/* ---------- time ---------- */
const ez=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
function step(dt){if(!G||paused||note)return;tick+=dt;light=ez(light,mode==='party'?1:mode==='office'?.2:mode==='menu'?.12:mode==='over'?.7:G.p*.13,dt,1100);shake=shake<.005?0:ez(shake,0,dt,90);
 for(const p of bits){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.z+=p.vz*dt/1000;p.vy-=dt*.0098;p.t-=dt/1000}if(bits.length)bits=bits.filter(p=>p.t>0);for(const q of glow)q.t+=dt;glow=glow.filter(q=>q.t<420);
 if(mode==='office'){ends+=dt;return}if(mode==='party'){party+=dt;if(party>1700&&party<16000&&Math.random()<dt/430){const n=22,a=[];for(let i=0;i<n;i++){const q=i/n*6.283,r=.75+Math.random()*.35;a.push([Math.cos(q)*r,Math.sin(q)*r])}fw.push({x:VW*(.1+Math.random()*.8),y:VH*(.08+Math.random()*.24),r:40+Math.random()*60,t:0,a,c:['#ffd257','#ff8468','#9beaf4','#fff6e6','#b4f09a'][Math.random()*5|0]})}for(const f of fw)f.t+=dt/1000;fw=fw.filter(f=>f.t<1.5);return}
 if(mode==='over'){ends+=dt;return}
 if(trans){trans.t+=dt;if(trans.k==='insp'){const n=Math.floor(trans.L*Math.min(1,trans.t/(trans.T-1300)));if(n>trans.n){trans.n=n;sfx('chk')}}if(trans.t>=trans.T){const k=trans.k;trans=null;dirty=true;if(k==='insp')afterInsp();else{$('ban').classList.remove('on');spawn()}}}
 else if(mode==='play'||tut===4){if(crewJob)crewStep(dt);
  jobs=jobs.filter(([c,l])=>need(G,l,c));if(rep&&!need(G,rep.l,rep.c))rep=null;
  if(!rep&&jobs.length){const[c,l]=jobs.shift();rep={c,l,t:0,T:tut===4?1800:UP.team[G.u.team]}}
  if(rep){rep.t+=dt*(wait?1.8:1);if(rep.t>=rep.T){const{c,l}=rep;repair(c,l);const e=settle([[c,l]]);hud();if(tut===4)later(()=>tut===4&&tutNext(),1200);if(e)return;if(wait)spawn()}}
  /* nothing else can be placed: the team goes by itself, and says so */
  else if(wait&&!crewJob){const f=faults(G)[0];if(f){wait+=dt;if(wait>2600){toast(t('auto'));send(...f);wait=1}}else spawn()}}
 const a=G.a;
 if(a){if(drop){drop.t+=dt;const k=Math.min(1,drop.t/drop.T);vis.y=drop.y0+(drop.y1-drop.y0)*k*k;vis.x=ez(vis.x,a.x,dt,22);if(k>.6)vis.z=ez(vis.z,0,dt,30);if(k>=1){vis.y=a.y;lock()}}
  else{const s=mode==='play'?speed():1,f=mode==='play'?Math.min(1,fall/s):1,low=hit(a,0,-1);vis.x=ez(vis.x,a.x,dt,46);vis.y=ez(vis.y,a.y+1-f,dt,38);vis.z=ez(vis.z,low?0:G.p===2||G.p===3?.55:0,dt,110)}
  vis.r=Math.abs(vis.r)<.01?0:ez(vis.r,0,dt,55)}
 const q=G.a;hook.x=ez(hook.x,q?vis.x+q.s[0].length/2:4+Math.sin(tick/1600)*1.2,dt,q?30:260);hook.y=ez(hook.y,q?vis.y+q.s.length+.75:(cam.j||12)-2.2,dt,q?24:260);
 if(!q||drop||mode!=='play'||trans)return;const s=speed();
 if(hit(q,0,-1)){fall=Math.min(s,fall+dt*Math.max(1,s/170));lockT+=dt;if(lockT>560)lock()}else{fall+=dt;while(fall>=s&&!hit(q,0,-1)){fall-=s;q.y--}}}
let last=performance.now(),fA=0,fN=0,held=false;
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=now-last;last=now;const dt=Math.min(50,raw);if(document.hidden)return;step(dt);render(dt,now);
 /* lower the resolution only if that makes the picture faster; a phone capped at 30 stays sharp */
 if(raw<200&&!paused&&!note){fA+=raw;if(++fN>=70){const ms=fA/fN,R=v=>{dpr=v;world.ren.setPixelRatio(v);world.ren.setSize(VW,VH,false)};fA=fN=0;if(tryD){if(ms>tryD.ms*.88){R(tryD.d);sharp=true}tryD=null}else if(!sharp&&ms>25&&dpr>1.25){tryD={ms,d:dpr};R(Math.max(1.25,dpr-.4))}else if(sharp&&ms>42&&world.sun.shadow.mapSize.x>1024){world.sun.shadow.mapSize.set(1024,1024);world.sun.shadow.map?.dispose();world.sun.shadow.map=null}}}}
let tryD=null,sharp=false;
function render(dt,now){if(dirty)build();look(dt);drawPiece();craneTo();laneTo();people(now);world.drawBits(bits);world.mood(light,cam.y);const fin_=mode==='party'||mode==='office';world.site.visible=!fin_;world.trees.count=fin_?world.treeSite+4:world.treeSite;
 world.bad.material.opacity=.42+.22*Math.sin(now/180);world.todo.material.opacity=.62+.06*Math.sin(now/500);if(world.truck.drum)world.truck.drum.rotation.y=now/900;world.ren.render(world.sc,world.cam);overlay();if(now-(render.s||0)>160){render.s=now;const e=$('fore'),s=PL()&&tut<0?status():'';e.hidden=!s||paused;if(s&&e.firstElementChild.textContent!==s)e.firstElementChild.textContent=s;e.classList.toggle('bad',!!s&&!rep&&!crewJob&&faults(G).length>0)}}
const bad=()=>{const e=$('toast');e.firstElementChild.textContent=t('err');e.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>e.classList.remove('on'),5000)};
addEventListener('error',bad);addEventListener('unhandledrejection',bad);
function boot(s){texts();show('home');try{world=makeWorld(cv)}catch(e){console.warn(e);$('play').hidden=true;$('ns').textContent=t('nogl');$('ns').hidden=false;return}
 stat=new Pool(world.sc,420);pg=new THREE.Group();world.sc.add(pg);dyn=new Pool(pg,8);OX=$('ov').getContext('2d');dpr=Math.min(2,devicePixelRatio||1);demo();size();addEventListener('resize',size);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setPause(true);bad()});
 if(canLoad(s?.G)){loadGame(s.G);if(mode==='play')setPause(true)}requestAnimationFrame(frame)}
/*TEST*/window.__t={get G(){return G},get mode(){return mode},get tut(){return tut},get trans(){return trans},get vis(){return vis},get wait(){return wait},get rep(){return rep},get light(){return light},step,render,places,count,pct,hard,crewGo,send,faults,due,get note(){return note},get jobs(){return jobs},pre(b){G.b=b;G.done=true;G.hist=[];mode='party';party=5000;dirty=true;world.ground(b.F,true)},mkB,size,hold(v){held=v},look,dpr(v){dpr=v;size()},info:()=>world.ren.info.render};/*END*/
const hot=window.claude?.hot;hot?.snapshot?.(()=>({G:mode==='play'&&G?dump():null}));
hot?.ready?hot.ready(boot):boot(hot?.data);
