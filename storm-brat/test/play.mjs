// Plays the whole story and every timed round with the real rules. node test/play.mjs
import { Game, bot } from '../src/game.js'; import { newSave, REGIONS, UPS, upCost, UPMAX, BOSSES } from '../src/data.js'; import { layout } from '../src/world.js';
let bad = 0; const check = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', n, x); };
REGIONS.forEach((r, i) => { const L = layout(i), by = {}; L.objs.forEach(o => { by[o.t] = (by[o.t] || 0) + 1; }); console.log(r.name, L.objs.length, JSON.stringify(by)); });
const save = newSave(), g = new Game('story', save, 0, 5); let t = 0, downs = 0, hurts = 0, bossT = 0, mark = 0, last = 0; const DT = 1 / 60;
while (save.beaten < 5 && t < 60 * 90) { t += DT; g.step(DT, [bot(g)]); for (const e of g.ev) { if (e.type === 'down') downs++; if (e.type === 'hurt') hurts++; if (e.type === 'boss') bossT = t; if (e.type === 'bossWin') { console.log(`  ${REGIONS[e.r].name}: ${((t - mark) / 60).toFixed(1)} min, boss ${(t - bossT).toFixed(0)}s, size ${save.level}, coins ${save.coins}, hurt ${hurts}, down ${downs}, missions ${save.prog[e.r]}`); mark = t; hurts = downs = 0; } } g.ev.length = 0;
  if (t - last > 20) { last = t; for (const u of UPS) if (save.ups[u.id] < UPMAX && save.coins >= upCost(save.ups[u.id]) * 1.3) { save.coins -= upCost(save.ups[u.id]); save.ups[u.id]++; g.me.hpMax = 4 + save.ups.heart; } }
  if (!isFinite(g.me.x)) { check('position is a number', false); break; } }
check('story can be finished', save.beaten === 5, `${(t / 60).toFixed(0)} min, size ${save.level}, region ${g.region}, mess ${save.mess.map(m => m.toFixed(2))}, ups ${JSON.stringify(save.ups)}, coins ${save.coins}`);
for (let r = 0; r < 5; r++) for (const mode of ['rush', 'versus']) { const q = new Game(mode, newSave(), r, 9); while (!q.over) { q.step(DT, [bot(q, 0), mode === 'versus' ? bot(q, 1) : null]); q.ev.length = 0; } if (r === 0 || r === 4 || mode === 'rush') check(`${mode} ${REGIONS[r].name}`, q.storms.every(s => s.score > 0), q.storms.map(s => `${s.score}/L${s.level}`).join(' ')); }
process.exit(bad ? 1 : 0);
