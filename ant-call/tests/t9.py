from shot import run
import json
old=json.dumps({"gfx":"auto","mute":False,"S":{"food":77,"up":{"nest":3,"call":1,"legs":1,"jaws":1,"sold":1},"gates":[1,1,1],"boss":{"stag":1,"spider":1},"goal":11,"home":40,"done":{"strawberry":1},"t":900},"n":66,"sold":5})
run([('_mig',"()=>{G.go();for(let i=0;i<60;i++)G.step(1/30);G.hud(1);G.hud(1);return JSON.stringify({goal:G.S.goal,v:G.S.v,gates:G.S.gates,badges:Object.keys(G.S.badges).length,ants:G.ants.length,gems:G.S.gems,tod:G.S.tod,items:G.items.filter(i=>i.big).map(i=>i.k),goalText:document.getElementById('goal').textContent,nGates:G.gates.length})}")],480,270,ls=old)
