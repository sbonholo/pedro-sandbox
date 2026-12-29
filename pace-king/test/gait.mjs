// Side and front pictures of the running motion, to check the legs and arms.
export default async ({p, Tk, S, until}) => {
  await p.evaluate(() => { __pk.sv.tut = __pk.sv.tut2 = 1; if (location.hash === '#fast') { for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 25; __pk.sv.shoe = 5; __pk.W.setLook(__pk.sv.look, 5); } __pk.startRun('free', ''); window.__bot = {c: location.hash === '#fast' ? 3.4 : 2.9, skill: 0}; });
  await until('__pk.g.st==="run"'); await Tk(240); await p.evaluate(() => { document.getElementById('hud').style.opacity = 0; document.getElementById('vig').style.display = 'none'; document.getElementById('big').style.opacity = 0; });
  for (let i = 0; i < 6; i++) {
    await p.evaluate((i) => { for (let k = 0; k < 3; k++) { __pk.sim(1 / 60); __pk.W.update(1 / 60, __pk.g, 'run'); } const W = __pk.W, z = __pk.g.dist / __pk.g.vs, c = W.cam; c.clearViewOffset(); c.fov = 40; c.updateProjectionMatrix(); const side = i < 4; c.position.set(-__pk.g.x + (side ? -3.7 : 1.4), 1.05, side ? z : z + 3.9); c.lookAt(-__pk.g.x, 0.92, z); W.render(); }, i);
    await S('gait' + i);
  }
};
