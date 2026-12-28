// Physics for Wobble Truck (no drawing here, so levels can be tested on their own with node).
import { World, Vec2, Box, Circle, Chain, WheelJoint, RevoluteJoint } from 'planck';
export const STEP = 1 / 60;
export const CARGO = { crate: { box: [0.31, 0.31] }, tall: { box: [0.25, 0.48] }, barrel: { r: 0.3 }, melon: { r: 0.25 }, tv: { box: [0.4, 0.27] } };
function builder() {
  const d = { pieces: [], bridges: [], logs: [], rocks: [], finish: 0, len: 0 }; let x = -14, y = 0, cur = [[x, y]];
  const to = (nx, ny) => { if (Math.hypot(nx - x, ny - y) < 0.05) return; x = nx; y = ny; cur.push([x, y]); };
  const gap = (l, dy = 0) => { d.pieces.push(cur); const g = { x0: x, y0: y, x1: x + l, y1: y + dy }; x += l; y += dy; cur = [[x, y]]; return g; };
  const a = {
    flat: (l) => { to(x + l, y); return a; },
    ramp: (l, dy) => { to(x + l, y + dy); return a; },
    slope: (l, dy) => { const n = Math.ceil(l / 0.8), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { const k = i / n; to(x0 + l * k, y0 + dy * (0.5 - 0.5 * Math.cos(Math.PI * k))); } return a; },
    hill: (l, h) => { const n = Math.ceil(l / 0.6), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { const k = i / n; to(x0 + l * k, y0 + h * 0.5 * (1 - Math.cos(2 * Math.PI * k))); } return a; },
    bumps: (l, amp, c) => { const n = Math.ceil(l / 0.35), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { const k = i / n; to(x0 + l * k, y0 + amp * 0.5 * (1 - Math.cos(2 * Math.PI * c * k))); } return a; },
    stairs: (n, h, w) => { for (let i = 0; i < n; i++) { if (h > 0) { to(x + 0.06, y + h); to(x + w, y); } else { to(x + w, y); to(x + 0.06, y + h); } } return a; },
    bridge: (l, sag = 0.5) => { d.bridges.push({ ...gap(l), n: Math.max(3, Math.round(l / 0.9)), sag }); return a; },
    jump: (l, dy = 0) => { gap(l, dy); return a; },
    log: (r = 0.2) => { d.logs.push([x, y + r, r]); return a; },
    rock: (r = 0.6) => { d.rocks.push([x, y + r + 0.02, r]); return a; },
    end: () => { a.flat(6); d.finish = x; a.flat(20); d.len = x; to(x + 0.3, y + 4); to(x + 6, y); d.pieces.push(cur); return d; },
  };
  return a;
}
export const LEVELS = [
  { name: 'First delivery', cargo: ['crate', 'crate'], make: (b) => b.flat(22).bumps(10, 0.22, 2).flat(6).hill(12, 1.1).flat(6).end() },
  { name: 'Bumpy road', cargo: ['crate', 'crate', 'crate'], make: (b) => b.flat(20).bumps(16, 0.32, 5).slope(10, 1.8).flat(5).slope(10, -1.8).bumps(10, 0.4, 3).end() },
  { name: 'The wobbly bridge', cargo: ['crate', 'crate', 'barrel'], make: (b) => b.flat(22).bridge(9, 0.5).flat(6).hill(10, 1.4).bridge(7, 0.4).end() },
  { name: 'Up and over', cargo: ['crate', 'crate', 'tall'], make: (b) => b.flat(20).slope(14, 4).flat(4).slope(11, -4).bumps(9, 0.35, 3).slope(8, 1.6).end() },
  { name: 'Log jam', cargo: ['barrel', 'crate', 'barrel'], make: (b) => b.flat(22).log().flat(2.5).log().flat(2.5).log(0.24).flat(6).bumps(8, 0.3, 3).flat(3).log().flat(2).log(0.24).flat(2).log().flat(2).log(0.26).hill(10, 1.3).end() },
  { name: 'Jump!', cargo: ['crate', 'crate', 'crate'], make: (b) => b.flat(26).ramp(7, 1.5).jump(3.2, -0.7).flat(12).hill(10, 1.2).ramp(6, 1.2).jump(2.8, -0.8).flat(4).end() },
  { name: 'Stairway', cargo: ['crate', 'melon', 'crate', 'barrel'], make: (b) => b.flat(20).stairs(6, 0.24, 1.7).flat(5).stairs(6, -0.24, 1.7).bridge(8, 0.5).stairs(4, 0.26, 1.5).end() },
  { name: 'Roller coaster', cargo: ['crate', 'crate', 'crate', 'crate', 'crate'], make: (b) => b.flat(20).hill(11, 2.1).hill(11, 2.5).hill(9, 1.9).bumps(9, 0.4, 4).hill(8, 1.4).end() },
  { name: 'Long way across', cargo: ['tall', 'barrel', 'crate', 'melon'], make: (b) => b.flat(20).bridge(15, 0.9).flat(4).bridge(10, 0.6).slope(8, 2).log().flat(3).log(0.25).end() },
  { name: 'Boulder road', cargo: ['crate', 'crate', 'melon', 'tv'], make: (b) => b.flat(22).rock(0.55).flat(8).slope(9, -2).rock(0.7).flat(6).log().flat(2).log().ramp(6, 1.3).jump(3, -0.6).flat(5).rock(0.5).end() },
  { name: 'The mountain', cargo: ['barrel', 'tall', 'barrel', 'crate'], make: (b) => b.flat(20).slope(16, 6).bumps(8, 0.35, 3).slope(13, -6).bridge(8, 0.6).hill(9, 1.9).end() },
  { name: 'The big one', cargo: ['crate', 'tv', 'barrel', 'melon', 'tall', 'crate'], make: (b) => b.flat(20).bumps(9, 0.4, 4).bridge(12, 0.8).stairs(4, 0.25, 1.6).ramp(7, 1.4).jump(3, -1).flat(8).hill(10, 2.3).log().flat(2).log(0.25).flat(2).log().bridge(8, 0.5).end() },
];
export function build(def) {
  const T = def.make(builder()), world = new World({ gravity: Vec2(0, -10) }), ground = world.createBody();
  let minY = 0; for (const p of T.pieces) { for (const q of p) minY = Math.min(minY, q[1]); const pts = [Vec2(p[0][0], p[0][1] - 40), ...p.map(([x, y]) => Vec2(x, y)), Vec2(p[p.length - 1][0], p[p.length - 1][1] - 40)]; ground.createFixture({ shape: new Chain(pts, false), friction: 0.95 }); }
  const lv = { T, world, ground, minY, planks: [], logs: [], rocks: [], cargo: [], dyn: [], t: 0, done: 0, fail: '', doneT: 0, flipT: 0, kept: 0 };
  for (const b of T.bridges) {
    const nodes = []; for (let i = 0; i <= b.n; i++) { const k = i / b.n; nodes.push([b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k - b.sag * 4 * k * (1 - k)]); }
    let prev = ground; for (let i = 0; i < b.n; i++) {
      const [ax, ay] = nodes[i], [bx, by] = nodes[i + 1], L = Math.hypot(bx - ax, by - ay), body = world.createDynamicBody({ position: Vec2((ax + bx) / 2, (ay + by) / 2), angle: Math.atan2(by - ay, bx - ax), linearDamping: 0.3, angularDamping: 0.6 });
      body.createFixture({ shape: new Box(L / 2, 0.09), density: 2.6, friction: 0.95 }); world.createJoint(new RevoluteJoint({}, prev, body, Vec2(ax, ay)));
      lv.planks.push({ body, L }); prev = body; if (i === b.n - 1) world.createJoint(new RevoluteJoint({}, body, ground, Vec2(bx, by)));
    }
  }
  for (const [x, y, r] of T.logs) { const body = world.createDynamicBody({ position: Vec2(x, y), angularDamping: 2, linearDamping: 0.2 }); body.createFixture({ shape: new Circle(r), density: 3, friction: 1 }); lv.logs.push({ body, r }); }
  for (const [x, y, r] of T.rocks) { const body = world.createDynamicBody({ position: Vec2(x, y), angularDamping: 0.6 }); body.createFixture({ shape: new Circle(r), density: 1.1, friction: 0.9 }); lv.rocks.push({ body, r }); }
  const ch = world.createDynamicBody({ position: Vec2(0, 1.15), angularDamping: 0.8 });
  ch.createFixture({ shape: new Box(1.55, 0.12, Vec2(-0.55, 0)), density: 2, friction: 0.9 });
  ch.createFixture({ shape: new Box(0.07, 0.36, Vec2(-2.03, 0.46)), density: 2, friction: 0.5 });
  ch.createFixture({ shape: new Box(0.62, 0.62, Vec2(1.6, 0.5)), density: 2.2, friction: 0.5 });
  ch.createFixture({ shape: new Box(0.3, 0.32, Vec2(2.5, 0.2)), density: 2.2, friction: 0.5 });
  lv.chassis = ch; lv.wheels = []; lv.joints = [];
  for (const wx of [-1.3, 1.75]) { const w = world.createDynamicBody({ position: Vec2(wx, 0.62), angularDamping: 0.3 }); w.createFixture({ shape: new Circle(0.5), density: 1.5, friction: 2.0, restitution: 0.02 }); lv.wheels.push(w); lv.joints.push(world.createJoint(new WheelJoint({ motorSpeed: 0, maxMotorTorque: 60, enableMotor: true, frequencyHz: 4.6, dampingRatio: 0.62 }, ch, w, w.getPosition(), Vec2(0, 1)))); }
  def.cargo.forEach((type, i) => {
    const c = CARGO[type], row = i < 4 ? 0 : 1, col = row ? i - 4 : i, hh = c.r || c.box[1], x = -1.6 + col * 0.74 + row * 0.37, y = 1.15 + 0.13 + hh + row * 0.7;
    const body = world.createDynamicBody({ position: Vec2(x, y), angularDamping: 0.5 }); body.createFixture({ shape: c.r ? new Circle(c.r) : new Box(c.box[0], c.box[1]), density: 0.38, friction: c.r ? 0.7 : 0.95, restitution: 0.05 });
    lv.cargo.push({ body, type, lost: 0, off: 0 });
  });
  return lv;
}
export function step(lv, gas, brake) {
  if (lv.done || lv.fail) { lv.chassis.setLinearDamping(lv.done ? 2.5 : 0); for (const j of lv.joints) { j.setMotorSpeed(0); j.setMaxMotorTorque(60); } lv.world.step(STEP, 8, 4); lv.t += STEP; return; }
  const ch = lv.chassis, v = ch.getLinearVelocity(), p = ch.getPosition();
  for (const j of lv.joints) { if (gas) { j.setMotorSpeed(-25); j.setMaxMotorTorque(62); } else if (brake) { j.setMotorSpeed(v.x > 1.5 ? 0 : 12); j.setMaxMotorTorque(v.x > 1.5 ? 90 : 45); } else { j.setMotorSpeed(0); j.setMaxMotorTorque(5); } }
  if (gas) ch.applyTorque(3, true); else if (brake) ch.applyTorque(-5, true);
  lv.world.step(STEP, 8, 4); lv.t += STEP;
  let on = 0; for (const c of lv.cargo) { if (c.lost) continue; const l = ch.getLocalPoint(c.body.getPosition()); const ok = l.x > -2.5 && l.x < 1.2 && l.y > -0.3 && l.y < 3.2; c.off = ok ? 0 : c.off + STEP; if (c.off > 1.2 || c.body.getPosition().y < lv.minY - 6) { c.lost = 1; c.lostNow = 1; } else on++; }
  lv.kept = on; const a = ch.getAngle(); lv.flipT = Math.cos(a) < -0.2 ? lv.flipT + STEP : 0;
  if (p.y < lv.minY - 7) lv.fail = 'You fell in the water!'; else if (lv.flipT > 2.2) lv.fail = 'The truck flipped over!'; else if (!on) lv.fail = 'All the cargo fell out!';
  else if (p.x > lv.T.finish) { lv.doneT += STEP; if (lv.doneT > 0.7) lv.done = 1; }
}
export const stars = (lv) => (lv.kept >= lv.cargo.length ? 3 : lv.kept >= Math.ceil(lv.cargo.length / 2) ? 2 : 1);
