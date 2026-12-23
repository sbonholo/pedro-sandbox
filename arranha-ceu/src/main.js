import {T as THREE,F,Dp,Pool,makeWorld} from './scene.js';
const $=i=>document.getElementById(i);
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const T={pt:{title:'Arranha-Céu',sub:'Da fundação à cobertura: construa cada prédio na ordem certa, etapa por etapa.',score:'Pontos',work:'Obra',floors:'Andares',next:'Trocar',play:'Começar a obra',cont:'Continuar a obra',how:'Como jogar',ranking:'Ranking',paused:'Obra em pausa',resume:'Voltar à obra',menu:'Menu',over:'Obra embargada',why:'A caçamba encheu de entulho.',save:'Salvar',again:'Nova construtora',local:'Neste aparelho',global:'Online',back:'Voltar',skip:'Pular',startwork:'Começar a obra',crew:'Mutirão',ready:'Pronto!',left:'Esquerda',right:'Direita',rotate:'Girar',drop:'Soltar',pause:'Pausar',swap:'Trocar a peça pela próxima',son:'Som: ligado',soff:'Som: desligado',name:'Seu nome',anon:'Construtor',empty:'Nenhuma obra ainda. Construa a primeira!',load:'Carregando...',fail:'Não deu para abrir o ranking online. O deste aparelho está salvo.',saved:'Salvo no ranking!',err:'Ops, algo falhou. Sua obra está salva; recarregue a página.',nogl:'Este navegador não abriu os gráficos 3D. Atualize-o ou tente em outro aparelho.',fa:'and.',open:'Prédio inaugurado!',nextw:'Próxima obra',builds:n=>n===1?'1 prédio entregue':n+' prédios entregues',waste:'Entulho',
 st:['Fundação','Estrutura','Alvenaria','Fachada','Cobertura'],stage:'Etapa',
 what:['Concrete a base dentro da escavação.','Monte pilares e lajes, andar por andar.','Feche os vãos com blocos e deixe as janelas.','Reboque, pinte e coloque os vidros.','Faça o terraço e a casa de máquinas.'],
 row:[(n,q)=>`Camada ${n} de ${q} concretada`,(n,q)=>`${n}º andar: laje pronta (${n} de ${q})`,(n,q)=>`${n}º andar: paredes prontas (${n} de ${q})`,(n,q)=>`${n}º andar: fachada pronta (${n} de ${q})`,(n,q)=>n===1?'Terraço pronto, falta a casa de máquinas':'Casa de máquinas pronta'],
 insp:'Vistoria',ok:(s,n,u)=>`${s} 100% concluída: ${n} de ${n} ${u}`,unit:['camadas','andares','andares','andares','partes'],fix:'Equipe corrigindo a falha',fixed:'Falha corrigida',swapped:'Peça trocada',perf:'Perfeito!',q:['Entregue com retrabalho','Boa execução','Obra impecável'],fixes:(a,b)=>`${a} ${a===1?'correção':'correções'}, ${b} de entulho`,
 b:['Sobrado','Predinho','Edifício','Torre','Arranha-céu','Mega-arranha-céu'],
 tut:[['Mova a peça','Arraste o dedo para os lados, ou use os botões e as setas do teclado.'],['Gire a peça','Toque na tela para girar.'],['Baixe com o guindaste','Deslize rápido para baixo ou aperte o botão de soltar. Contorno branco: encaixa. Vermelho: vira entulho.'],['Complete o andar','Os quadros azuis são o que falta. O andar só fica pronto quando todos forem preenchidos.'],['Cuidado com as falhas','Vão coberto vira falha vermelha, e a equipe demora para corrigir. O mutirão corrige na hora: aperte o botão amarelo.'],['Etapa só acaba com 100%','Nada some e nada muda de lugar. A vistoria confere andar por andar antes de liberar a próxima etapa. Se a caçamba de entulho encher, a obra para; cada andar pronto esvazia um pouco.']]},
en:{title:'Skyscraper',sub:'From foundation to roof: build each tower in the right order, stage by stage.',score:'Score',work:'Project',floors:'Floors',next:'Swap',play:'Start building',cont:'Continue building',how:'How to play',ranking:'Ranking',paused:'Work paused',resume:'Back to work',menu:'Menu',over:'Site shut down',why:'The skip filled up with rubble.',save:'Save',again:'New company',local:'This device',global:'Online',back:'Back',skip:'Skip',startwork:'Start building',crew:'Crew',ready:'Ready!',left:'Left',right:'Right',rotate:'Rotate',drop:'Drop',pause:'Pause',swap:'Swap with the next piece',son:'Sound: on',soff:'Sound: off',name:'Your name',anon:'Builder',empty:'No buildings yet. Build the first one!',load:'Loading...',fail:'The online ranking did not open. This device\'s ranking is saved.',saved:'Saved to the ranking!',err:'Oops, something failed. Your building is saved; reload the page.',nogl:'This browser could not open the 3D graphics. Update it or try another device.',fa:'fl.',open:'Building opened!',nextw:'Next project',builds:n=>n===1?'1 building delivered':n+' buildings delivered',waste:'Rubble',
 st:['Foundation','Structure','Brickwork','Facade','Roof'],stage:'Stage',
 what:['Pour the base inside the pit.','Raise pillars and slabs, floor by floor.','Close the bays with blocks and leave the windows.','Plaster, paint and fit the glass.','Build the terrace and the machine room.'],
 row:[(n,q)=>`Layer ${n} of ${q} poured`,(n,q)=>`${ord(n)} floor: slab done (${n} of ${q})`,(n,q)=>`${ord(n)} floor: walls done (${n} of ${q})`,(n,q)=>`${ord(n)} floor: facade done (${n} of ${q})`,(n,q)=>n===1?'Terrace done, machine room to go':'Machine room done'],
 insp:'Inspection',ok:(s,n,u)=>`${s} 100% complete: ${n} of ${n} ${u}`,unit:['layers','floors','floors','floors','parts'],fix:'Crew fixing the fault',fixed:'Fault fixed',swapped:'Piece swapped',perf:'Perfect!',q:['Delivered with rework','Good work','Flawless work'],fixes:(a,b)=>`${a} ${a===1?'fix':'fixes'}, ${b} rubble`,
 b:['House','Small block','Apartments','Tower','Skyscraper','Mega skyscraper'],
 tut:[['Move the piece','Drag your finger sideways, or use the buttons or arrow keys.'],['Rotate the piece','Tap the screen to turn it.'],['Lower it with the crane','Flick down fast or press the drop button. White outline: it fits. Red: it becomes rubble.'],['Complete the floor','The blue squares are what is missing. A floor is only done when every one is filled.'],['Watch for faults','A covered gap becomes a red fault, and the team takes time to fix it. The crew fixes it at once: press the yellow button.'],['A stage ends only at 100%','Nothing vanishes and nothing moves. The inspection checks every floor before the next stage opens. If the rubble skip fills up, the site stops; each finished floor empties it a little.']]}};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('arranha.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('arranha.'+k,JSON.stringify(v))}catch{}}};
let lang=store.get('lang',(navigator.language||'pt').startsWith('pt')?'pt':'en'),snd=store.get('snd',true);
const t=k=>T[lang][k];
const W=8,ZONE=4,NEED=4,CAP=20,HI=10,FIX=5200;
const P={i4:['####'],i3:['###'],o:['##','##'],i2:['##'],v:['#.','##'],s:['.##','##.'],z:['##.','.##'],l:['#..','###'],j:['..#','###'],t:['.#.','###'],i1:['#']};
const WT={i4:3,i3:2.6,o:3,i2:1,v:2.6,s:1.6,z:1.6,l:2.6,j:2.6,t:2.6,i1:.22},KEYS=Object.keys(P);
const FL=[3,4,6,8,11,14];
const bld=i=>({N:i<6?FL[i]:14+(i-5)*3,F:i<2?2:3,s:i%4,i});
/* which bays exist on each level: taller buildings step back as they rise */
function span(b,l){let k=0;if(l>=0){const q=Math.min(l,b.N-1)/b.N;if(b.i>=2&&q>=.6)k=1;if(b.i>=4&&q>=.82)k=2}if(l>b.N)k=2+(b.i%2&&k<2?0:0);return[k,W-k]}
const inPlan=(b,l,c)=>{const[a,z]=span(b,l);return c>=a&&c<z};
const L0=g=>[-bld(g.i).F,0,0,0,bld(g.i).N][g.p],L1=g=>[0,bld(g.i).N,bld(g.i).N,bld(g.i).N,bld(g.i).N+2][g.p];
const bname=i=>t('b')[Math.min(i,5)];
let G=null,mode='menu',tut=-1,tutN=0,paused=false;

/* ---------- rules: a cell is only built when it is really built ---------- */
const shape=k=>P[k].map(r=>[...r].map(c=>c==='#'?1:0));
const grid=g=>Array.from({length:L1(g)-L0(g)},()=>Array(W).fill(0));
const at=(g,l,c)=>g.g[l-L0(g)]?.[c];
const need=(g,l,c)=>l>=L0(g)&&l<L1(g)&&inPlan(bld(g.i),l,c)&&!at(g,l,c);
const rowDone=(g,l)=>{const[a,z]=span(bld(g.i),l);for(let c=a;c<z;c++)if(!at(g,l,c))return false;return true};
const baseOf=g=>{let l=L0(g);while(l<L1(g)&&rowDone(g,l))l++;return l};
const zoneTop=g=>Math.min(L1(g),baseOf(g)+ZONE);
const rowsDone=g=>{let n=0;for(let l=L0(g);l<L1(g);l++)if(rowDone(g,l))n++;return n};
function count(g){let a=0,b=0;const B=bld(g.i);for(let l=L0(g);l<L1(g);l++)for(let c=0;c<W;c++)if(inPlan(B,l,c)){b++;if(at(g,l,c))a++}return[a,b]}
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
function fresh(){const g={v:3,i:0,p:0,fl:0,sc:0,mix:0,ws:0,fx:0,w:0,a:null,nx:null,g:null,hist:[]};g.g=grid(g);return g}

let fall=0,lockT=0,resets=0,drop=null,trans=null,wait=0,rep=null,glow=[],bits=[],shake=0,cam={y:0,z:1,r:0,e:0},vis={x:0,y:0,r:0,z:0},hook={x:4,y:8},light=0,party=0,ends=0,swapd=false,dirty=true,fw=[],tick=0;
function mk(k){const s=shape(k);return{k,s,x:(W-s[0].length)>>1,y:baseOf(G)+HI-s.length}}
const place=a=>{vis={x:a.x,y:a.y+1.1,r:0,z:G.p===2||G.p===3?.55:0}};
function spawn(){if(!G||mode!=='play')return;if(!openCell(G)){G.a=null;wait=1;hud();return}
 wait=0;const k=G.nx||order(G);G.a=mk(k);G.nx=order(after(G,k),[k]);fall=lockT=resets=0;swapd=false;place(G.a);drawNext();saveGame()}
const speed=()=>Math.max(170,820*Math.pow(.955,G.i*4+G.p));
const live=()=>(mode==='play'||mode==='tut')&&!paused&&!drop&&!trans&&G?.a;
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
function settle(cells){const B=bld(G.i),was=new Set();for(const[c,l]of cells)was.add(l);
 const doneNow=[...was].filter(l=>rowDone(G,l)).sort((a,b)=>a-b);dirty=true;
 for(const l of doneNow){const[a,z]=span(B,l);for(let c=a;c<z;c++)glow.push({c,l,t:-c*28});G.mix=Math.min(NEED,G.mix+(mode==='play'?1:0))}
 if(mode==='play'&&doneNow.length){G.ws=Math.max(0,G.ws-2*doneNow.length);const m=(G.i+1)*100*doneNow.length*(doneNow.length>1?1.5:1);G.sc+=m;const q=L1(G)-L0(G),n=doneNow[doneNow.length-1]-L0(G)+1;toast(t('row')[G.p](n,q)+'  +'+m);sfx(doneNow.length>1?'win':'floor');buzz(20)}
 const[a,b]=count(G);if(a>=b){if(mode==='play')stageEnd();return true}return false}
function lock(){const a=G.a,j=judge(G,a.s,a.x,a.y);G.a=null;drop=null;lockT=0;
 for(const[c,l]of j.ok){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,3,.05)}
 each(a.s,a.x,a.y,(c,l)=>{if(!j.ok.some(q=>q[0]===c&&q[1]===l))burst(c,l,9,.17,true)});
 shake=j.w?.16:.07;sfx(j.w?'crash':'thud'+(G.p===1||G.p===3?'m':''));if(j.w)buzz(60);
 if(mode==='play'){G.sc+=j.ok.length*10*(G.i+1);G.w+=j.w;G.ws+=j.w}
 const end_=settle(j.ok);hud();
 if(mode==='play'){if(end_)return;if(G.ws>=CAP)return end();spawn()}
 else if(tut===2)later(()=>tut===2&&tutNext(),700);else if(tut===3)later(()=>{if(tut===3)end_||rowDone(G,0)?tutNext():tutSet()},900)}
const later=(f,ms)=>setTimeout(()=>{if(mode!=='menu')f()},ms);
function repair(c,l){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,5,.06);if(mode==='play'){G.fx++;G.sc=Math.max(0,G.sc-20*(G.i+1))}rep=null;sfx('floor')}
function crewGo(){if(G.mix<NEED||trans||drop||paused||(mode==='tut'?tut!==4:mode!=='play'||!live()&&!wait))return;
 let L=faults(G);const l0=baseOf(G);if(!L.length){for(let c=0;c<W;c++)if(need(G,l0,c))L.push([c,l0])}if(!L.length)return;
 G.mix=0;rep=null;for(const[c,l]of L){G.g[l-L0(G)][c]=1;glow.push({c,l,t:0});burst(c,l,6,.06)}sfx('pour');const a=G.a;if(a)while(hit(a))a.y++;const e=settle(L);hud();
 if(mode==='tut'){later(()=>tut===4&&tutNext(),1100);return}if(!e&&wait)spawn()}
/* inspection: every floor is checked before the stage is signed off */
function stageEnd(){G.a=null;rep=null;wait=0;G.sc+=500*(G.i+1);if(G.p===4)G.done=true;hud();saveGame();trans={k:'insp',t:0,T:2500+Math.min(1200,(L1(G)-L0(G))*90),L:L1(G)-L0(G),n:0};
 const q=L1(G)-L0(G);later(()=>{if(trans?.k==='insp'){banner(t('insp'),t('st')[G.p],t('ok')(t('st')[G.p],q,t('unit')[G.p]),true);sfx('win')}},trans.T-1250)}
function afterInsp(){if(G.p<4){G.p++;G.g=grid(G);G.nx=null;dirty=true;intro();hud();saveGame()}else openUp()}
function intro(){trans={k:'intro',t:0,T:1900};banner(t('stage')+' '+(G.p+1)+'/5',t('st')[G.p],t('what')[G.p])}
function openUp(){trans=null;$('ban').classList.remove('on');$('toast').classList.remove('on');const b=bld(G.i),bad=G.fx+G.w,q=bad<=3?2:bad<=10?1:0,pts=(1000+1000*q)*(G.i+1);G.sc+=pts;G.hist=[...(G.hist||[]),G.i].slice(-4);saveGame();mode='party';party=0;ends=0;dirty=true;world.ground(b.F,true);sfx('open');buzz(80);
 $('dn').textContent=bname(G.i)+', '+b.N+' '+t('floors').toLowerCase();$('dq').textContent=t('q')[q]+' ('+t('fixes')(G.fx,G.w)+')';$('ds').textContent='+'+pts.toLocaleString(lang);$('stars').innerHTML=[0,1,2].map(i=>`<i class="${i<=q?'on':''}"></i>`).join('');show('party');later(()=>{if(mode==='party')$('party').hidden=false},2600)}
function nextWork(){G.fl+=bld(G.i).N;G.i++;G.p=0;G.fx=G.w=G.ws=0;G.done=false;G.g=grid(G);G.nx=G.a=null;mode='play';dirty=true;world.ground(bld(G.i).F,false);show('game');cam.y=0;intro();hud();saveGame()}
function banner(a,b,c,ok){$('bs').textContent=a;$('bt1').textContent=b;$('bw').textContent=c;$('ban').classList.toggle('ok',!!ok);$('ban').classList.add('on')}
const floorsOf=g=>g.fl+(g.p===1?rowsDone(g):g.p>1?bld(g.i).N:0);
function end(){if(mode!=='play')return;mode='over';ends=0;G.a=null;rep=null;store.set('save3',null);sfx('over');buzz(120);dirty=true;
 $('os').textContent=G.sc.toLocaleString(lang);$('of').textContent=floorsOf(G);$('ot').textContent=t('why')+' '+t('builds')(G.i)+'.';$('nm').value=store.get('name','');$('nf').hidden=false;later(()=>{if(mode==='over')show('over')},1500)}
const dump=()=>({...G,a:null,nx:G.a?G.a.k:G.nx});
function saveGame(){if((mode==='play'||mode==='party')&&G)store.set('save3',dump())}

/* ---------- tutorial ---------- */
function startTut(){mode='tut';tut=0;show('game');tutSet()}
function tutSet(){tutN=0;const g=G=fresh();g.i=1;g.p=1;g.g=grid(g);drop=trans=rep=null;wait=0;glow=[];dirty=true;world.ground(bld(1).F,false);cam.y=0;$('ban').classList.remove('on');
 const row=(l,s)=>[...s].forEach((c,x)=>{if(c!=='.')g.g[l][x]=1});
 if(tut===0)g.a=mk('o');if(tut===1)g.a=mk('l');if(tut===2)g.a=mk('t');
 if(tut===3){row(0,'###..###');g.a=mk('i2');g.a.x=0}
 if(tut===4){row(0,'##.##.##');row(1,'.####.##');g.g[1][5]=1;g.mix=NEED}
 if(tut===5)row(0,'########');
 if(g.a){g.a.y-=2;place(g.a)}drawNext();$('tip').hidden=false;tutTxt();hud()}
function tutTxt(){const[a,b]=t('tut')[tut];$('tt').textContent=a;$('tx').textContent=b;$('dots').innerHTML=t('tut').map((_,i)=>`<i class="${i===tut?'on':''}"></i>`).join('');$('skip').hidden=tut===5;$('tgo').hidden=tut!==5}
function tutNext(){sfx('win');tut++;tutSet()}
function clean(){tut=-1;drop=trans=rep=null;wait=0;glow=[];bits=[];paused=false;dirty=true;$('tip').hidden=true;$('toast').classList.remove('on');$('ban').classList.remove('on')}
function newGame(){clean();G=fresh();mode='play';world.ground(bld(0).F,false);show('game');cam.y=0;intro();hud();saveGame()}
function loadGame(s){clean();G=s;mode='play';show('game');if(G.done)return nextWork();world.ground(bld(G.i).F,false);cam.y=baseOf(G);hud();const[a,b]=count(G);if(a>=b)return stageEnd();spawn()}
const canLoad=s=>s?.v===3&&Array.isArray(s.g);

/* ---------- ui ---------- */
function show(s){for(const i of['home','over','rank','pause','party'])$(i).hidden=i!==s||s==='party';const g=s==='game'||s==='pause';$('hud').hidden=$('ctl').hidden=!g;if(s!=='game'){$('tip').hidden=true;if(s!=='pause')$('ban').classList.remove('on')}}
function texts(){document.documentElement.lang=lang==='pt'?'pt-BR':'en';for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);for(const e of document.querySelectorAll('[data-l]'))e.setAttribute('aria-label',t(e.dataset.l));
 $('lpt').setAttribute('aria-pressed',lang==='pt');$('len').setAttribute('aria-pressed',lang==='en');$('play').textContent=t(canLoad(store.get('save3'))?'cont':'play');$('snd').textContent=t(snd?'son':'soff');$('nm').placeholder=t('name');$('nm').setAttribute('aria-label',t('name'));if(tut>=0)tutTxt();if(G)hud()}
function hud(){$('sc').textContent=G.sc.toLocaleString(lang);$('fl').textContent=floorsOf(G);$('wk').textContent=G.i+1;const p=pct(G);
 $('goal').textContent=(G.p+1)+'/5 '+t('st')[G.p]+': '+p+'%';$('bar').innerHTML=[0,1,2,3,4].map(i=>`<i><b style="width:${i<G.p?100:i>G.p?0:p}%"></b></i>`).join('');
 const w=Math.min(CAP,G.ws);$('wv').textContent=w+'/'+CAP;$('wf').setAttribute('y',26-w/CAP*18);$('wf').setAttribute('height',w/CAP*18);$('wst').classList.toggle('hot',w>=CAP*.65);
 const on=G.mix>=NEED;$('mix').classList.toggle('on',on);$('mix').firstElementChild.style.height=G.mix/NEED*100+'%';$('mx').textContent=on?t('ready'):G.mix+'/'+NEED}
let toT;function toast(s){const e=$('toast');e.firstElementChild.textContent=s;if(tut<0)e.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>e.classList.remove('on'),1700)}
function setPause(p){if(mode!=='play'&&mode!=='tut')return;if(paused===p)return;paused=p;if(p)saveGame();show(p?'pause':'game');if(!p&&tut>=0)$('tip').hidden=false}
function menu(){saveGame();clean();mode='menu';demo();show('home');texts()}
function demo(){G=fresh();G.i=2;G.p=3;G.g=grid(G);for(let l=0;l<3;l++)G.g[l].fill(1);world.ground(3,false);dirty=true}
function setLang(l){lang=l;store.set('lang',l);texts()}
$('lpt').onclick=()=>setLang('pt');$('len').onclick=()=>setLang('en');
const goPlay=()=>{const s=store.get('save3');if(canLoad(s))loadGame(s);else newGame()};
$('play').onclick=()=>{ac();if(!store.get('tut3'))startTut();else goPlay()};
$('how').onclick=()=>{ac();startTut()};$('skip').onclick=$('tgo').onclick=()=>{store.set('tut3',1);goPlay()};
$('pb').onclick=()=>setPause(true);$('res').onclick=()=>setPause(false);$('quit').onclick=menu;$('om').onclick=menu;$('again').onclick=()=>newGame();$('nw').onclick=()=>{ac();nextWork()};
$('nxb').onclick=()=>{ac();swap()};
$('snd').onclick=()=>{snd=!snd;store.set('snd',snd);texts();sfx('tick')};
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});addEventListener('pagehide',saveGame);
function drawNext(){const c=$('nx'),x=c.getContext('2d');x.clearRect(0,0,116,116);if(!G?.nx)return;const s=shape(G.nx),S=27,ox=58-s[0].length*S/2,oy=58-s.length*S/2,f=(q,a,b,w,h)=>{x.fillStyle=q;x.fillRect(a,b,w,h)};
 s.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;const a=ox+j*S,b=oy+i*S,p=G.p;if(p===0){f('#b9b4a8',a,b,S,S);f('#dedace',a,b,S,5)}if(p===1){f('#5b6873',a,b,S,S);f('#d6d1c6',a,b,S,6);f('#c3beb2',a,b,4,S);f('#a9a498',a+S-4,b,4,S)}if(p===2){f('#d8c5b2',a,b,S,S);for(let k=0;k<4;k++){const y=b+5+k*5.5;if(k%2){f('#c2603a',a,y,12,4.5);f('#c2603a',a+14,y,13,4.5)}else{f('#ca6a42',a,y,6,4.5);f('#ca6a42',a+8,y,12,4.5);f('#ca6a42',a+22,y,5,4.5)}}f('#cfcac0',a,b,S,4)}if(p===3){f(STY[bld(G.i).s].w,a,b,S,S);f('#fff',a,b,S,3);f('#fff',a+6,b+7,15,14);f('#4f9fb8',a+8,b+9,11,10);f('#fff',a+13,b+9,1.5,10)}if(p===4){f('#b4834f',a,b,S,S);f('#f3efe4',a,b,S,8);f('#5f9d45',a+3,b+2,S-6,5)}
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
let A=null;function ac(){try{A??=new(window.AudioContext||window.webkitAudioContext)();A.resume()}catch{}}
function tone(f,d,ty='triangle',v=.12,at=0,f2){const o=A.createOscillator(),g=A.createGain(),s=A.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(A.destination);o.start(s);o.stop(s+d)}
function noise(d,v,fr){const b=A.createBuffer(1,A.sampleRate*d,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length);const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=fr;g.gain.value=v;s.connect(f).connect(g).connect(A.destination);s.start()}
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
cv.addEventListener('pointerup',e=>{if(!pt)return;const dt=performance.now()-pt.t,dy=e.clientY-pt.y,dx=e.clientX-pt.x;if(pt.t&&dt<320&&dy>45&&dy>Math.abs(dx)*1.4)hard();else if(!pt.m&&Math.hypot(dx,dy)<12)rotate();pt=null});
cv.addEventListener('pointercancel',()=>pt=null);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(mode!=='play'&&mode!=='tut')return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='p'||k==='Escape'){setPause(!paused);return}if(paused)return;
 const f={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:()=>{if(tut!==0&&tut!==1)soft()},ArrowUp:rotate,' ':hard,m:crewGo,c:swap}[k];if(f){e.preventDefault();if(e.repeat&&(k==='ArrowUp'||k===' '))return;ac();f()}});

/* ---------- picture ---------- */
const STY=[{w:'#f1dfc2',a:'#cf6a48'},{w:'#e9eeea',a:'#2f8a80'},{w:'#e9b79d',a:'#93463c'},{w:'#dfe8ec',a:'#3f7f9c'}];
const COLS=[[0,1,2,1,1,2,1,0],[2,1,0,1,1,0,1,2],[1,0,2,1,1,2,0,1],[3,3,3,3,3,3,3,3]],BR=[[0,1,2,1,1,2,1,0],[2,1,0,1,1,0,1,2],[1,0,2,1,1,2,0,1],[2,1,1,2,2,1,1,2]];
let world,stat,dyn,pg,VW,VH,ppu=30,dpr=1,OX;
function facade(P,b,l,c,x,y,z,n){const s=STY[b.s],k=COLS[b.s][c],li=((c*13+l*7+c*l)%5)<3?'L':'';if(l===0&&(c===3||c===4))return P.put('fd',x,y,z,s.w);P.put(k===3?'fg'+li:k===2?'fb'+li:k===1?'fw'+li:'fp',x,y,z,s.w,s.a)}
const fsd=b=>COLS[b.s][0]===3?'fq':'fs';
/* everything a level shows, from what has really been built */
function level(P,b,g,p,l,ox,oz,all){const[a,z]=span(b,l),B=all||p>1,has=(q,c)=>all||p>q||(p===q&&g[l-(q===0?-b.F:q===4?b.N:0)]?.[c]);
 for(let c=a;c<z;c++){const x=ox+c-3.5,y=l;
  if(l<0){if(has(0,c)){P.put('fnd',x,y,oz);const up=l+1<0?(all||p>0||g[l+1+b.F]?.[c]):all||p>1||(p===1&&g[0][c]);if(!up)P.put('mesh',x,y,oz)}continue}
  if(l<b.N){const s=has(1,c);if(!s)continue;P.put('str',x,y,oz);const up=l+1>=b.N||!inPlan(b,l+1,c)||all||p>1||g[l+1]?.[c];if(!up)P.put('reb',x,y,oz);if(!all&&p===1&&!rowDone(G,l))P.put('prop',x,y,oz);
   if(has(2,c)){const k=l===0&&(c===3||c===4)?2:BR[b.s][c];if(!has(3,c))P.put('brk'+k,x,y,oz);P.put('inn',x,y,oz);if(c===a)P.put('brs-1',x,y,oz);if(c===z-1)P.put('brs1',x,y,oz)}
   if(has(3,c)){facade(P,b,l,c,x,y,oz);if(c===a)P.put(fsd(b)+'-1',x,y,oz,STY[b.s].w);if(c===z-1)P.put(fsd(b)+'1',x,y,oz,STY[b.s].w)}continue}
  if(!has(4,c))continue;if(l===b.N){P.put('rf',x,y,oz);if(inPlan(b,l+1,c))P.put('mr',x,y,oz,STY[b.s].w);if(c===a)P.put('rs-1',x,y,oz);if(c===z-1)P.put('rs1',x,y,oz)}else P.put('mr',x,y,oz,STY[b.s].w)}}
function build(){dirty=false;stat.begin();const b=bld(G.i),g=G.g,lo=mode==='play'||mode==='tut'?-b.F:-b.F;
 for(let l=lo;l<b.N+2;l++)level(stat,b,g,G.done?9:G.p,l,0,0,G.done);if(G.done)stat.put('tank',0,b.N+1,0);
 (G.hist||[]).filter(i=>i!==G.i).slice(-3).forEach((i,k)=>{const q=bld(i),[x,z]=[[-14.5,-9],[14.5,-9],[-25,-10]][k];for(let l=0;l<q.N+2;l++)level(stat,q,[],9,l,x,z,true);stat.put('tank',x,q.N+1,z)});
 stat.end();world.scaffold(G.done||mode==='party'?0:G.p===0?0:G.p===1?Math.min(b.N,baseOf(G)+2):b.N+(G.p===4?1:0));
 const base=baseOf(G),zt=zoneTop(G),td=[],fr=[],bd=faults(G),isB=new Set(bd.map(q=>q.join()));if(mode==='play'||mode==='tut')for(let l=base;l<Math.min(L1(G),base+12);l++)for(let c=0;c<W;c++)if(need(G,l,c)&&!isB.has(c+','+l))(l<zt?td:fr).push([c,l]);
 const fz=F+(G.p>1?.16:.04);world.cells(world.todo,trans?[]:td,fz);world.cells(world.far,trans?[]:fr,fz);world.cells(world.bad,bd,fz+.1)}
function drawPiece(){const a=G.a;pg.visible=!!a&&mode!=='menu';dyn.begin();const e=[],ok=[],bd=[];
 if(a){const w=a.s[0].length,h=a.s.length,b=bld(G.i),B=G.p;each(a.s,0,0,(c,r,i,j)=>{const x=c+.5-w/2,y=r-h/2,s=STY[b.s],ac_=a.x+j,up=a.s[i-1]?.[j];
   if(B===0){dyn.put('fnd',x,y,0);if(!up)dyn.put('mesh',x,y,0)}else if(B===1){dyn.put('str',x,y,0);if(!up)dyn.put('reb',x,y,0)}else if(B===2){dyn.put('brk'+(BR[b.s][Math.max(0,Math.min(7,ac_))]),x,y,0);dyn.put('brf',x,y,0)}else if(B===3)facade(dyn,b,5,Math.max(0,Math.min(7,ac_)),x,y,0);else dyn.put(!inPlan(b,b.N+1,ac_)||!need(G,b.N+1,ac_)||need(G,b.N,ac_)?'rf':'mr',x,y,0,s.w)});
  pg.position.set(vis.x+w/2-4,vis.y+h/2,vis.z);pg.rotation.z=vis.r;
  if(!drop){const d=ghost(),j=judge(G,a.s,a.x,a.y-d),set=new Map();each(a.s,a.x,a.y-d,(c,l)=>set.set(c+','+l,0));for(const[c,l]of j.ok)set.set(c+','+l,1);
   for(const[k,v]of set){const[c,l]=k.split(',').map(Number);(v?ok:bd).push([c,l]);const T_=.07;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){const n=set.get((c+dx)+','+(l+dy));if(n===v)continue;e.push(dy?[c+.5,l+.5+dy*.5,1+T_,T_,!v]:[c+.5+dx*.5,l+.5,T_,1+T_,!v])}}}}
 dyn.end();const fz=F+(G.p>1?.2:.06);world.cells(world.gOk,ok,fz);world.cells(world.gBad,bd,fz);world.edges(e,fz+.01)}
function craneTo(){const{jib,trol,cab,sl,hook:hk,lineTo,crane}=world,b=bld(G.i),jy=cam.j;crane.visible=mode!=='party'||party<900;if(!crane.visible)return;
 jib.position.y=jy;world.mast.count=Math.max(1,Math.min(90,Math.ceil(jy)));const x=hook.x-4,zz=(G.a?vis.z:0)*.6;trol.position.set(x,jy,zz);jib.rotation.y=-Math.atan2(zz+.5,x+5.35);const hy=Math.min(jy-.5,hook.y);hk.position.set(x,hy,zz);lineTo(cab,x,jy-.15,zz,x,hy+.2,zz);
 const a=G.a,on=a&&Math.abs(vis.r)<.02;for(const s of sl)s.visible=!!on;if(on){const w=a.s[0].length,h=a.s.length,top=a.s[0],l=top.indexOf(1),r=top.lastIndexOf(1)+1,ty=vis.y+h,X0=vis.x-4+l+.12,X1=vis.x-4+r-.12;const d=G.p===2||G.p===3?[F,F-.1]:[F-.2,-F+.2];[[X0,d[0]],[X1,d[0]],[X0,d[1]],[X1,d[1]]].forEach(([px,pz],i)=>lineTo(sl[i],x,hy,zz,px,ty,pz+vis.z))}}
const Z=new THREE.Vector3();
function look(dt){const b=bld(G?.i||0),c=world.cam;let ty,span_=0,ya=.23,el=.14,top=112,bot=80;const asp=VW/VH;
 if(mode==='menu'){ty=4.4;span_=14;ya=-.4+Math.sin(tick/9000)*.08;el=.09;top=250;bot=150}
 else if(mode==='party'||mode==='over'){const full=b.N+4,e=mode==='party'?party:ends;ty=(mode==='party'?full:Math.max(5,baseOf(G)+3))/2-.7;span_=(mode==='party'?full:Math.max(5,baseOf(G)+3))+3;ya=.23+Math.min(1,e/2600)*.35+e/26000;el=.12;top=70;bot=mode==='party'?250:380}
 else if(trans?.k==='insp'){const lo=L0(G),hi=L1(G);ty=(lo+hi)/2;span_=Math.max(13,hi-lo+5)}
 else{ty=null;span_=15.4}
 bot=Math.min(bot,VH*.5);const usable=VH-top-bot,tan=Math.tan(c.fov*Math.PI/360),need_=Math.max(span_,(mode==='party'?13:mode==='menu'?12.6:mode==='over'?13:12.5)*usable/VW),wv=need_*VH/usable,dist=wv/2/tan;if(ty===null)ty=baseOf(G)-(G.p?1.9:1.2)+usable/VH*wv/2;
 const k=dt===undefined?1:1-Math.exp(-dt/(mode==='play'&&!trans?260:480));cam.y+=(ty-cam.y)*k;cam.d=cam.d?cam.d+(dist-cam.d)*k:dist;cam.r+=(ya-cam.r)*k;cam.e+=(el-cam.e)*k;cam.o=cam.o===undefined?(top-bot)/2:cam.o+((top-bot)/2-cam.o)*k;
 const jt=mode==='menu'?10.9:mode==='play'||mode==='tut'?baseOf(G)+HI+1.6:cam.j||12;cam.j=cam.j?cam.j+(jt-cam.j)*k:jt;
 ppu=VH/(2*cam.d*tan);const oy=cam.o/ppu,sh=shake?Math.sin(tick/16)*shake:0;Z.set(0,cam.y+oy+sh,0);c.position.set(Math.sin(cam.r)*Math.cos(cam.e)*cam.d,Z.y+Math.sin(cam.e)*cam.d,Math.cos(cam.r)*Math.cos(cam.e)*cam.d);c.position.y=Math.max(.7,c.position.y);c.lookAt(Z);c.aspect=asp;c.updateProjectionMatrix();c.updateMatrixWorld();
 const f=world.sc.fog;f.near=cam.d+8;f.far=cam.d+150;const s=world.sun.shadow.camera,q=Math.max(13,Math.min(24,cam.d*.3));if(Math.abs(s.top-q)>1){s.top=q;s.bottom=-q;s.left=-q;s.right=q;s.updateProjectionMatrix()}}
const V=new THREE.Vector3(),px=(x,y,z)=>{V.set(x,y,z).project(world.cam);return[(V.x+1)/2*VW,(1-V.y)/2*VH]};
/* floor tags, inspection line, repair clock, fireworks */
function overlay(){const x=OX;x.setTransform(dpr2,0,0,dpr2,0,0);x.clearRect(0,0,VW,VH);if(mode==='party'){x.lineCap='round';for(const f of fw){const k=f.t/1.5;x.globalAlpha=Math.max(0,1-k*k);for(const q of f.a){const r=f.r*(1-(1-k)**3),r0=r*.82,cy=f.y+k*k*40;x.strokeStyle=f.c;x.lineWidth=2;x.beginPath();x.moveTo(f.x+q[0]*r0,cy+q[1]*r0);x.lineTo(f.x+q[0]*r,cy+q[1]*r);x.stroke()}}x.globalAlpha=1;return}
 if(mode!=='play'&&mode!=='tut')return;const b=bld(G.i),lo=L0(G),hi=L1(G),base=baseOf(G),insp=trans?.k==='insp',iy=insp?lo+(hi-lo)*Math.min(1,trans.t/(trans.T-1300)):0;
 const fs=Math.max(12,Math.min(16,ppu*.42));x.font=`700 ${fs}px "Barlow Condensed",sans-serif`;x.textAlign='center';x.textBaseline='middle';
 if(trans?.k!=='intro')for(let l=lo;l<Math.min(hi,insp?hi:base+7);l++){const[,z]=span(b,l),[a,y]=px(z-4+.42,l+.5,F);if(y<108||y>VH-84)continue;const d=rowDone(G,l),ok=insp?l+.6<iy:d,h=fs+7,s=G.p===0?String(l-lo+1):G.p===4?(l-lo+1)+'':(l+1)+(lang==='pt'?'º':''),w=Math.max(26,x.measureText(s).width+(ok?22:12));x.fillStyle=ok?'#1f8a4c':l===base?'#ffc42e':'rgba(20,38,58,.72)';x.beginPath();x.roundRect(a-w/2,y-h/2,w,h,5);x.fill();x.fillStyle=l===base&&!ok?'#14263a':'#fff';x.fillText(s,a-(ok?7:0),y+1);if(ok){x.strokeStyle='#fff';x.lineWidth=2.4;x.beginPath();const k=a+w/2-11;x.moveTo(k-4,y);x.lineTo(k-1,y+4);x.lineTo(k+5,y-4);x.stroke()}}
 if(insp){const[a,y]=px(-4.3,iy,F),[c,y2]=px(4.3,iy,F),g=x.createLinearGradient(0,y,0,y+46);g.addColorStop(0,'rgba(90,255,160,.42)');g.addColorStop(1,'rgba(90,255,160,0)');x.fillStyle=g;x.fillRect(a,y,c-a,46);x.strokeStyle='#d8ffe6';x.lineWidth=3;x.beginPath();x.moveTo(a,y);x.lineTo(c,y2);x.stroke()}
 if(rep&&!trans){const[a,y]=px(rep.c-3.5,rep.l+.5,F+.2),r=Math.max(9,ppu*.3);x.lineWidth=4;x.strokeStyle='rgba(20,38,58,.6)';x.beginPath();x.arc(a,y,r,0,7);x.stroke();x.strokeStyle='#ffc42e';x.beginPath();x.arc(a,y,r,-1.571,-1.571+6.283*Math.min(1,rep.t/rep.T));x.stroke()}
 for(const q of glow){if(q.t<0||q.t>420)continue;const[a,y]=px(q.c-4,q.l+1,F+.1),[c,y2]=px(q.c-3,q.l,F+.1);x.globalAlpha=.6*(1-q.t/420);x.fillStyle='#fff6d8';x.fillRect(a,y,c-a,y2-y)}x.globalAlpha=1}
function people(now){const{men,fixer}=world,b=bld(G.i),vis_=mode!=='party',ph=now/330;men.forEach((m,i)=>{let x,y,z=.95,f=1;
  if(mode==='menu'){[x,y,z]=[[-1.4,6.02,.7],[1.1,6.02,.8],[-4.6,3.05,.9],[4.6,2.05,.9],[2.0,6.02,.3]][i]}else{const base=baseOf(G);if(G.p===0){x=[-4.9,4.9,-6.2,6.1,5.5][i];y=.03;z=[.6,.7,.3,.9,-.6][i]}else if(i<4){const s=i%2?1:-1,l=Math.max(0,Math.min(G.p===1?Math.min(b.N,base+2)-1:b.N-1,base+(i>1?1:0)-(i===3?0:0)));x=s*4.6;y=l+.05}else{x=6;y=.03;z=.4}}
  m.visible=vis_;m.position.set(x,y+Math.abs(Math.sin(ph+i))*.012,z);m.rotation.y=x<-4?1.1:x>4?-1.1:Math.sin(i*2)*.7;m.l.rotation.x=-1+Math.sin(ph*1.3+i*2)*.6;m.r.rotation.x=-.5+Math.sin(ph+i)*.4});
 fixer.visible=!!rep&&vis_;if(rep){fixer.position.set(rep.c-3.5,rep.l+.08,F+.5);fixer.rotation.y=Math.PI;fixer.l.rotation.x=-1.6+Math.sin(now/90)*.5;fixer.r.rotation.x=-1.5+Math.sin(now/110)*.5;fixer.children[3].rotation.y=0}}
let dpr2=1;
function size(){VW=innerWidth;VH=innerHeight;world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false);dpr2=Math.min(2,devicePixelRatio||1);const o=$('ov');o.width=VW*dpr2;o.height=VH*dpr2;world.cam.fov=VW>VH?20:24;look()}

/* ---------- time ---------- */
const ez=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
function step(dt){if(!G||paused)return;tick+=dt;light=ez(light,mode==='party'?1:mode==='menu'?.12:mode==='over'?.7:G.p*.13,dt,1100);shake=shake<.005?0:ez(shake,0,dt,90);
 for(const p of bits){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.z+=p.vz*dt/1000;p.vy-=dt*.0098;p.t-=dt/1000}if(bits.length)bits=bits.filter(p=>p.t>0);for(const q of glow)q.t+=dt;glow=glow.filter(q=>q.t<420);
 if(mode==='party'){party+=dt;if(party>1700&&party<16000&&Math.random()<dt/430){const n=22,a=[];for(let i=0;i<n;i++){const q=i/n*6.283,r=.75+Math.random()*.35;a.push([Math.cos(q)*r,Math.sin(q)*r])}fw.push({x:VW*(.1+Math.random()*.8),y:VH*(.08+Math.random()*.24),r:40+Math.random()*60,t:0,a,c:['#ffd257','#ff8468','#9beaf4','#fff6e6','#b4f09a'][Math.random()*5|0]})}for(const f of fw)f.t+=dt/1000;fw=fw.filter(f=>f.t<1.5);return}
 if(mode==='over'){ends+=dt;return}
 if(trans){trans.t+=dt;if(trans.k==='insp'){const n=Math.floor(trans.L*Math.min(1,trans.t/(trans.T-1300)));if(n>trans.n){trans.n=n;sfx('chk')}}if(trans.t>=trans.T){const k=trans.k;trans=null;dirty=true;if(k==='insp')afterInsp();else{$('ban').classList.remove('on');spawn()}}}
 else if(mode==='play'){/* the team fixes one covered gap at a time */
  if(rep&&!need(G,rep.l,rep.c))rep=null;if(!rep){const f=faults(G)[0];if(f){rep={c:f[0],l:f[1],t:0,T:wait?1300:FIX};toast(t('fix'))}}
  else{rep.t+=dt*(wait?3:1);if(rep.t>=rep.T){const{c,l}=rep;repair(c,l);const e=settle([[c,l]]);hud();if(e)return;if(wait)spawn()}}
  if(wait&&!rep&&!faults(G).length&&!trans)spawn()}
 const a=G.a;
 if(a){if(drop){drop.t+=dt;const k=Math.min(1,drop.t/drop.T);vis.y=drop.y0+(drop.y1-drop.y0)*k*k;vis.x=ez(vis.x,a.x,dt,22);if(k>.6)vis.z=ez(vis.z,0,dt,30);if(k>=1){vis.y=a.y;lock()}}
  else{const s=mode==='play'?speed():1,f=mode==='play'?Math.min(1,fall/s):1,low=hit(a,0,-1);vis.x=ez(vis.x,a.x,dt,46);vis.y=ez(vis.y,a.y+1-f,dt,38);vis.z=ez(vis.z,low?0:G.p===2||G.p===3?.55:0,dt,110)}
  vis.r=Math.abs(vis.r)<.01?0:ez(vis.r,0,dt,55)}
 const q=G.a;hook.x=ez(hook.x,q?vis.x+q.s[0].length/2:4+Math.sin(tick/1600)*1.2,dt,q?30:260);hook.y=ez(hook.y,q?vis.y+q.s.length+.75:(cam.j||12)-2.2,dt,q?24:260);
 if(!q||drop||mode!=='play'||trans)return;const s=speed();
 if(hit(q,0,-1)){fall=Math.min(s,fall+dt*Math.max(1,s/170));lockT+=dt;if(lockT>560)lock()}else{fall+=dt;while(fall>=s&&!hit(q,0,-1)){fall-=s;q.y--}}}
let last=performance.now(),fA=0,fN=0,held=false;
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=now-last;last=now;const dt=Math.min(50,raw);if(document.hidden)return;step(dt);render(dt,now);
 /* keep it fluid: lower the resolution on slower phones */
 if(raw<200){fA+=raw;if(++fN>=50){const m=fA/fN;fA=fN=0;if(m>23&&dpr>1){dpr=Math.max(1,dpr-.25);world.ren.setPixelRatio(dpr);world.ren.setSize(VW,VH,false)}else if(m>30&&dpr<=1&&world.sun.shadow.mapSize.x>1024){world.sun.shadow.mapSize.set(1024,1024);world.sun.shadow.map?.dispose();world.sun.shadow.map=null}}}}
function render(dt,now){if(dirty)build();look(dt);drawPiece();craneTo();people(now);world.drawBits(bits);world.mood(light,cam.y);world.site.visible=mode!=='party';world.trees.count=mode==='party'?world.treeSite+4:world.treeSite;
 world.bad.material.opacity=.42+.22*Math.sin(now/180);world.todo.material.opacity=.5+.08*Math.sin(now/500);if(world.truck.drum)world.truck.drum.rotation.y=now/900;world.ren.render(world.sc,world.cam);overlay()}
const bad=()=>{const e=$('toast');e.firstElementChild.textContent=t('err');e.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>e.classList.remove('on'),5000)};
addEventListener('error',bad);addEventListener('unhandledrejection',bad);
function boot(s){texts();show('home');try{world=makeWorld(cv)}catch(e){console.warn(e);$('play').hidden=true;$('ns').textContent=t('nogl');$('ns').hidden=false;return}
 stat=new Pool(world.sc,420);pg=new THREE.Group();world.sc.add(pg);dyn=new Pool(pg,8);OX=$('ov').getContext('2d');dpr=Math.min(2,devicePixelRatio||1);demo();size();addEventListener('resize',size);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setPause(true);bad()});
 if(canLoad(s?.G)){loadGame(s.G);setPause(true)}requestAnimationFrame(frame)}
/*TEST*/window.__t={get G(){return G},get mode(){return mode},get tut(){return tut},get trans(){return trans},get vis(){return vis},get wait(){return wait},get rep(){return rep},get light(){return light},step,render,places,count,pct,hard,crewGo,size,hold(v){held=v},look,dpr(v){dpr=v;size()},info:()=>world.ren.info.render};/*END*/
const hot=window.claude?.hot;hot?.snapshot?.(()=>({G:mode==='play'&&G?dump():null}));
hot?.ready?hot.ready(boot):boot(hot?.data);
