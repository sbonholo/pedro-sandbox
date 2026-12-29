from shot import run
import re,sys
src=open('s53.py').read()
pre=re.search(r'pre="(.*)"\n',open('t32.py').read()).group(1)
pre=pre[:-len("return 1}")]+"G.tod(.35);G.S.tod=.35;G.addFoeP=1;window.shot=(p,l)=>{for(let i=0;i<3;i++){window.DBG={p,l};G.render(.03)}window.DBG=null;return 1};window.game=(n,k)=>{for(let i=0;i<n;i++){const pk=window.PK;G.foes.length=0;if(k&&pk)G.foes.push(pk);while(G.lvq())G.pick(0);G.go();G.step(1/30);G.uc(1/30)}G.render(.03);G.render(.03);return 1};return 1}"
pre=pre.replace("G.foes.length=0;window.run","window.PK=G.pike();G.foes.length=0;window.run",1)
A={
'b1':"()=>{const D=G.DF;team(D.x+3,D.z,20);game(10);const y=G.W.SH(D.x,D.z);return shot([D.x+9,y+7,D.z+11],[D.x,y+2.5,D.z])}",
'b2':"()=>{G.fly();G.inp.y=-.6;game(60);G.inp.y=0;return game(50)}",
'b3':"()=>{G.inp.x=.4;game(60);G.inp.x=0;return game(20)}",
'b4':"()=>{G.P.gl=null;G.ants.forEach(a=>{a.s='follow';a.hid=0});G.foes.push(PK);const f=PK;f.x=170;f.z=100;f.rot=.6;f.y=G.W.LAKE.wy+1.2;f.s='strand';f.t=0;f.jaw=.5;G.P.x=175;G.P.z=108;return shot([f.x+14,f.y+6,f.z-4],[f.x+1,f.y,f.z+1])}",
'b5':"()=>{const f=PK;f.y=6;f.pt=-.5;f.jaw=.8;f.rl=0;return shot([f.x+13,f.y-1,f.z+13],[f.x+2,f.y+1,f.z+3])}",
'b6':"()=>{const f=PK,q=G.pw(),k=q.L[q.L.length>>1];f.s='swim';f.pt=f.rl=0;f.x=q.x0+k%q.nx*4;f.z=q.z0+(k/q.nx|0)*4;f.y=G.W.LAKE.wy-1.45;f.cd=9;G.P.x=f.x+16;G.P.z=f.z+10;game(20,1);return shot([f.x+10,8,f.z+10],[f.x,-1,f.z])}",
}
A['m1']="()=>{G.P.gl=null;G.foes.push(PK);const f=PK;f.x=20;f.z=20;f.rot=0;f.y=34;f.s='strand';f.t=0;f.jaw=.5;G.P.x=20;G.P.z=26;return shot([f.x+15,f.y+4,f.z+9],[f.x,f.y,f.z-1])}"
A['m2']="()=>{const f=PK;f.jaw=.7;return shot([f.x+5,f.y+1.5,f.z+17],[f.x,f.y,f.z+6])}"
A['d1']='''()=>{G.foes.length=0;window.PK=null;G.P.gl=null;const D=G.DF;team(D.x+3,D.z,40);game(10);G.fly();G.inp.y=-1;game(110);G.inp.y=0;game(40);return 'y '+G.P.y.toFixed(1)}'''
A['d2']='''()=>{const r=[];for(let q=0;q<14;q++){G.inp.x=q%3?0:.7;game(60);G.inp.x=0;game(40);r.push([G.P.x|0,G.P.z|0,G.P.y|0])}return JSON.stringify(r)}'''
A['d3']='''()=>{let r=[],bad=0;for(let q=0;q<40;q++){if(!G.P.gl){G.P.x=G.DF.x+2;G.P.z=G.DF.z;G.fly();G.inp.y=-.8}G.inp.x=(q%5-2)*.4;game(100+q*7);G.inp.x=G.inp.y=0;G.dash();let n=0;while(G.P.gl&&n++<900)game1();const ok=!G.P.gl&&G.W.reach(G.P.x,G.P.z)&&G.ants.every(a=>a.s!=='ride'&&!a.hid&&isFinite(a.x));if(!ok)bad++;r.push((n/30).toFixed(0))}return 'bad '+bad+' secs '+r+' team '+G.followers()+'/'+G.ants.length}'''
A['w1']='''()=>{G.foes.push(PK);team(229,104,24);for(let i=0;i<24;i++){G.P.hp=5}G.C.yaw=-1.2;const g=G.pw();const k=g.L.reduce((a,b)=>Math.abs(Math.hypot(g.x0+b%g.nx*4-G.P.x,g.z0+(b/g.nx|0)*4-G.P.z)-16)<Math.abs(Math.hypot(g.x0+a%g.nx*4-G.P.x,g.z0+(a/g.nx|0)*4-G.P.z)-16)?b:a);PK.s='swim';PK.x=g.x0+k%g.nx*4;PK.z=g.z0+(k/g.nx|0)*4;PK.cd=.5;let n=0;G.C.man=99;while(PK.s!=='wind'&&n++<600){G.P.x=229;G.P.z=104;game1()}G.C.yaw=Math.atan2(G.P.x-PK.x,G.P.z-PK.z);game1(20);G.hud(1);G.render(.03);G.render(.03);return n}'''
A['w2']='''()=>{let n=0;while(PK.s!=='leap'&&n++<60)game1();game1(17);G.render(.03);G.render(.03);return PK.s}'''
A['w3']='''()=>{let n=0;while(PK.s==='leap'&&n++<60)game1();G.P.hp=5;G.P.ko=0;G.setT(PK);G.send(1);game1(70);G.render(.03);G.render(.03);return PK.s+' '+PK.crew.length}'''
A['c0']="()=>{G.P.gl=null;const g=G.pw();let o='\\n';for(let j=0;j<g.nz;j++){for(let i=0;i<g.nx;i++){const x=g.x0+i*4,z=g.z0+j*4;o+=g.ok[i+j*g.nx]?'~':G.W.reach(x,z)&&!G.W.wet(x,z)&&G.W.H(x,z)>G.W.LAKE.wy?'#':'.'}o+=' '+(g.z0+j*4)+'\\n'}return g.L.length+o}"
# real fight: find a shore spot, stand there, let it jump
A['c1']='''()=>{const g=G.pw();let b=null;for(let j=0;j<g.nz&&!b;j++)for(let i=0;i<g.nx&&!b;i++){const x=g.x0+i*4,z=g.z0+j*4;if(!G.W.reach(x,z)||G.W.wet(x,z)||G.W.H(x,z)<G.W.LAKE.wy+.1||G.W.clearAt(x,z)<2.5)continue;let m=99;for(const k of g.L)m=Math.min(m,Math.hypot(g.x0+k%g.nx*4-x,g.z0+(k/g.nx|0)*4-z));if(m<9&&(window.SK=(window.SK||0)+1)>3)b=[x,z]}window.SP=b;team(b[0],b[1],30);G.foes.push(PK);PK.x=g.x0+g.L[20]%g.nx*4;PK.z=g.z0+(g.L[20]/g.nx|0)*4;PK.cd=1;let n=0;while(PK.s!=='wind'&&n++<900){G.P.x=b[0];G.P.z=b[1];game1()}game1(8);return shot([(PK.x+b[0])/2+13,b[1]*0+9,(PK.z+b[1])/2+13],[(PK.x+b[0])/2,1,(PK.z+b[1])/2])+' at '+b+' waited '+n}'''
A['c2']='''()=>{let n=0;while(PK.s!=='leap'&&n++<100)game1();game1(15);return shot([PK.x+PK.fz*17,PK.y-2,PK.z-PK.fx*17],[PK.x,PK.y,PK.z])}'''
A['c3']='''()=>{let n=0;while(PK.s==='leap'&&n++<100)game1();const st=PK.s;G.P.x=PK.x+PK.fx*4+7;G.setT(PK);G.send(1);game1(90);const r=st+' on '+PK.crew.filter(a=>a.on).length+' hp '+PK.hp;return shot([PK.x+PK.fz*13+4,PK.y+7,PK.z-PK.fx*13+4],[PK.x,PK.y,PK.z])+r}'''
A['c4']='''()=>{const r=[];let n=0,ld=0,ls='';while(!PK.dead&&n++<12000){if(PK.s!==ls){ls=PK.s;r.push((n/30|0)+ls[0]+(PK.hp|0))}G.P.hp=5;if(PK.s==='strand'){G.setT(PK);G.send(1);if(G.followers()<8&&!G.calling()&&PK.slots&&PK.crew.length<8)G.callStart()}else{G.send(false);if(G.followers()<G.ants.length-3){if(!G.calling())G.callStart()}else G.stop();if(PK.s!=='leap'){G.P.x=SP[0];G.P.z=SP[1]}}game1()}G.stop();return 'dead '+!!PK.dead+' in '+(n/30|0)+'s ants left '+G.ants.length+' '+r.join(' ')}'''
A['c5']='''()=>{const o=G.items.find(o=>o.f===PK);G.ants.forEach(a=>{a.s='follow';a.o=null});while(G.ants.length<34)G.newAnt(o.x,o.z);G.ants.forEach(a=>{a.x=o.x+Math.random()*6;a.z=o.z+Math.random()*6;a.s='follow'});G.P.x=o.x+5;G.P.z=o.z;G.setT(o);G.send(1);game1(150);const a=[o.x|0,o.z|0,o.on,o.need,o.lift.toFixed(1)];shot([o.x+12,9,o.z+14],[o.x,1.5,o.z]);let n=0;while(G.items.includes(o)&&n++<9000){G.P.x=o.x+4;G.P.z=o.z;game1()}return a+' home '+!G.items.includes(o)+' '+(n/30|0)+'s'}'''
pre=pre[:-len("return 1}")]+"window.game1=(n=1)=>{for(let i=0;i<n;i++){for(let k=G.foes.length;k--;)if(G.foes[k]!==PK)G.foes.splice(k,1);while(G.lvq())G.pick(0);G.go();G.step(1/30);G.uc(1/30)}};return 1}"
ks=sys.argv[1].split(',')
run([('_p',pre)]+[(k,A[k]) for k in ks],*((390,760) if len(sys.argv)>2 else (800,450)))
