from shot import run
pre="()=>{document.getElementById('title').remove();for(const g of G.gates)if(!g.hill)g.hp=0;G.go();for(let i=0;i<10;i++){if(G.lvq())G.pick(0);G.step(1/30)}G.foes.length=0;window.run=(s)=>{for(let i=0;i<s*30;i++){if(G.lvq())G.pick(0);G.go();G.foes.length=0;G.step(1/30)}};return 1}"
T=[('_p',pre),
('_gem',"""()=>{const n=()=>G.S.gems.filter(Boolean).length;const g=G.GEMS.filter(g=>g.zone===6);const r=[];
 G.P.tb=null;G.P.x=g[0].x;G.P.z=g[0].z;run(.4);r.push('swim under arch gem: '+n());
 G.P.x=g[1].x;G.P.z=g[1].z;run(.4);r.push('walk under gateway gem: '+n());
 G.tubeTo(0,.5);run(.3);r.push('on top of arch: '+n());G.P.tb.th+=Math.PI;run(.3);r.push('upside down under arch: '+n());
 G.P.tb=null;G.tubeTo(2,.5);G.P.tb.th+=Math.PI;run(.3);r.push('upside down under gateway: '+n());
 G.P.tb=null;G.tubeTo(1,.5);run(.3);r.push('top of bridge: '+n());G.P.tb=null;
 for(const q of g.slice(3)){G.P.x=q.x;G.P.z=q.z;run(.3)}r.push('3 rock tops: '+n());return r.join(' | ')}"""),
('_stand',"""()=>{const W=G.W,r=[];const pads=W.PLAT.filter(p=>!p.k);const p=pads[0];G.P.tb=null;G.P.x=p.x;G.P.z=p.z;run(.2);r.push('on lily pad y '+G.P.y.toFixed(2)+' (water '+W.LAKE.wy+') wet '+W.wet(G.P.x,G.P.z));
 const d=W.PLAT.filter(p=>p.k);let ok=0;for(const q of d){G.P.x=q.x;G.P.z=q.z;run(.1);if(G.P.y>W.H(q.x,q.z)+.5)ok++}r.push('stood on top of '+ok+'/'+d.length+' rocks');
 const l=W.LOTUS[1];G.P.x=l.x;G.P.z=l.z;run(.2);r.push('inside lotus y '+G.P.y.toFixed(2)+' nectar '+G.S.nectar);
 // walk across stepping stones with followers: nobody stuck
 while(G.ants.length<30)G.newAnt(138,78);G.ants.forEach((a,i)=>{a.tb=null;a.x=137+i%5;a.z=77+(i/5|0)*.6;a.s='follow';a.o=null});G.P.x=138;G.P.z=79;G.C.yaw=0;G.C.man=99;let wetT=0;for(let i=0;i<240;i++){G.inp.x=.7;G.inp.y=.75;G.step(1/30);if(W.wet(G.P.x,G.P.z))wetT++}G.inp.x=G.inp.y=0;run(5);r.push('crossed river to '+G.P.x.toFixed(0)+','+G.P.z.toFixed(0)+' followers near '+G.ants.filter(a=>Math.hypot(a.x-G.P.x,a.z-G.P.z)<14).length+'/'+G.ants.length);
 return r.join(' | ')}"""),
]
run(T,160,90)
