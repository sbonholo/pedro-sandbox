// node wobble-truck/bot.mjs  -> drives every level with a simple cruise-control bot at several speeds
import { LEVELS, build, step } from './src/world.js';
for (let i = 0; i < LEVELS.length; i++) {
  const out = [];
  for (const vt of [3.5, 5, 6.5, 8, 10, 13]) {
    const lv = build(LEVELS[i]); let t = 0, stuck = 0;
    while (!lv.done && !lv.fail && t < 120) { const v = lv.chassis.getLinearVelocity().x; step(lv, v < vt, v > vt + 2.5); t += 1 / 60; stuck = v < 0.3 ? stuck + 1 / 60 : 0; if (stuck > 8) { lv.fail = 'stuck x=' + lv.chassis.getPosition().x.toFixed(0); } }
    out.push(`v${vt}: ${lv.done ? lv.kept + '/' + lv.cargo.length + ' ' + t.toFixed(0) + 's' : (lv.fail || 'timeout').slice(0, 22) + ' @' + lv.chassis.getPosition().x.toFixed(0)}`);
  }
  console.log(String(i + 1).padStart(2), LEVELS[i].name.padEnd(18), 'len', build(LEVELS[i]).T.finish.toFixed(0).padStart(3), '|', out.join(' | '));
}
