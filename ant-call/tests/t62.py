from shot import run
import re
s=open('s60.py').read();ns={'__name__':'x'}
exec(s[:s.index('ks=sys')],ns);pre=ns['pre']
run([('_p',pre),('_dodge','''()=>{const r=[];for(const mode of['stand','dash','turtle']){if(!G.foes.includes(PK))G.foes.push(PK);let hits=0,leaps=0,ls='',ko=0;G.P.ko=0;team(229,104,0);for(let i=0;i<30*70;i++){if(mode==='turtle'){const D=G.pond().turtle;if(i===0||Math.hypot(G.P.x-D.x,G.P.z-D.z)>3){G.P.x=D.x;G.P.z=D.z}}else if(PK.s!=='leap'){if(PK.s!=='wind'||mode==='stand'){G.P.x=229;G.P.z=104;G.P.kx=G.P.kz=0}}G.P.hp=5;G.P.ko=0;if(mode==='dash'&&PK.s==='wind'&&PK.t>.7){G.inp.x=0;G.inp.y=1;G.dash()}else G.inp.y=0;const h=G.P.hp;game1();if(G.P.hp<h)hits++;if(PK.s==='leap'&&ls!=='leap'&&!PK.back)leaps++;ls=PK.s}G.inp.y=0;r.push(mode+' jumps '+leaps+' bites '+hits)}return r.join(' | ')}''')],160,90)
