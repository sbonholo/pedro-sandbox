// Museum staff: guards and the night curator. State-based AI:
// PATROL -> SUSPICIOUS -> INVESTIGATE -> ALERT (chase) -> SEARCH -> RETURN, plus SWEEP during the alarm.
// Rules the player can learn: guards see in a cone, further in bright rooms; low cases hide a crouched
// player; curtains hide a still player; running is loud; coins and squeaky drawers draw them away.
import * as THREE from '../three.js';

const PI = Math.PI, TAU = PI * 2;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

// 2D segment against a box (slab test).
function segBox(x0, z0, x1, z1, c, pad) {
  const dx = x1 - x0, dz = z1 - z0; let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[x0, dx, c.x0 - pad, c.x1 + pad], [z0, dz, c.z0 - pad, c.z1 + pad]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; } else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; } }
  return true;
}
export function lineClear(cols, x0, z0, x1, z1, minVh, pad = 0) { for (const c of cols) { if (!c.on || c.vh < minVh || c.y0 > 1.4) continue; if (segBox(x0, z0, x1, z1, c, pad)) return false; } return true; }

export class Nav {
  constructor(nav, flags) { this.nodes = nav.nodes; this.flags = flags; this.adj = {}; for (const id in nav.nodes) this.adj[id] = []; for (const [a, b, cond] of nav.edges) { this.adj[a].push({ to: b, cond }); this.adj[b].push({ to: a, cond }); } }
  nearest(x, z, cols) { let best = null, bd = 1e9; for (const id in this.nodes) { const [nx, nz] = this.nodes[id]; const d = Math.hypot(nx - x, nz - z); if (d < bd && (!cols || d < 0.2 || lineClear(cols, x, z, nx, nz, 0.4, 0.25))) { bd = d; best = id; } } return best; }
  path(from, to) { if (!from || !to) return null; if (from === to) return [from]; const prev = { [from]: null }, q = [from]; while (q.length) { const cur = q.shift(); if (cur === to) break; for (const e of this.adj[cur]) { if (e.cond && !this.flags[e.cond]) continue; if (!(e.to in prev)) { prev[e.to] = cur; q.push(e.to); } } } if (!(to in prev)) return null; const out = []; for (let c = to; c; c = prev[c]) out.unshift(c); return out; }
}

function buildBody(mats, curator) {
  const root = new THREE.Group(), cloth = curator ? mats.tweed : mats.uniform, skin = mats.skin.clone(); skin.color.offsetHSL(0, 0, (Math.random() - 0.5) * 0.2);
  const M = (geo, mat, parent, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; parent.add(me); return me; };
  const hips = new THREE.Group(); hips.position.y = 0.96; root.add(hips); M(new THREE.BoxGeometry(0.34, 0.2, 0.2), cloth, hips, 0, 0, 0); M(new THREE.BoxGeometry(0.36, 0.05, 0.22), mats.black, hips, 0, 0.1, 0); M(new THREE.BoxGeometry(0.05, 0.05, 0.02), mats.brass, hips, 0, 0.1, 0.115);
  const spine = new THREE.Group(); spine.position.y = 0.1; hips.add(spine); const chest = M(new THREE.CapsuleGeometry(0.16, 0.3, 6, 14), cloth, spine, 0, 0.3, 0); chest.scale.set(1.12, 1, 0.7);
  if (!curator) { M(new THREE.BoxGeometry(0.06, 0.06, 0.012), mats.gold, spine, -0.09, 0.42, 0.125); M(new THREE.BoxGeometry(0.1, 0.14, 0.06), mats.black, spine, 0.12, 0.2, 0.13); } else { M(new THREE.BoxGeometry(0.04, 0.3, 0.012), mats.velvet, spine, 0, 0.36, 0.125); }
  const neck = new THREE.Group(); neck.position.y = 0.58; spine.add(neck); M(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), skin, neck, 0, 0.02, 0);
  const head = new THREE.Group(); head.position.y = 0.16; neck.add(head); const sk = M(new THREE.SphereGeometry(0.105, 18, 14), skin, head); sk.scale.set(0.92, 1.12, 1); M(new THREE.ConeGeometry(0.02, 0.05, 6), skin, head, 0, -0.01, 0.105).rotation.x = PI / 2; for (const sx of [-1, 1]) { M(new THREE.SphereGeometry(0.014, 8, 6), mats.black, head, sx * 0.038, 0.02, 0.092); M(new THREE.SphereGeometry(0.025, 8, 6), skin, head, sx * 0.1, 0, 0).scale.set(0.5, 1, 0.8); }
  if (curator) { M(new THREE.SphereGeometry(0.108, 14, 10, 0, TAU, 0, PI * 0.42), new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.9 }), head, 0, 0.02, -0.01); for (const sx of [-1, 1]) M(new THREE.TorusGeometry(0.026, 0.004, 6, 14), mats.brass, head, sx * 0.038, 0.02, 0.1); }
  else { M(new THREE.CylinderGeometry(0.11, 0.115, 0.07, 16), cloth, head, 0, 0.09, 0); M(new THREE.CylinderGeometry(0.125, 0.125, 0.012, 16, 1, false, -PI / 2.4, PI / 1.2), mats.black, head, 0, 0.058, 0.03).rotation.y = PI / 2; M(new THREE.BoxGeometry(0.04, 0.03, 0.01), mats.gold, head, 0, 0.09, 0.112); }
  const limb = (parent, x, y, len1, len2, r, isLeg) => { const up = new THREE.Group(); up.position.set(x, y, 0); parent.add(up); M(new THREE.CapsuleGeometry(r, len1 - r, 5, 10), cloth, up, 0, -len1 / 2, 0); const low = new THREE.Group(); low.position.y = -len1; up.add(low); M(new THREE.CapsuleGeometry(r * 0.88, len2 - r, 5, 10), cloth, low, 0, -len2 / 2, 0); if (isLeg) M(new THREE.BoxGeometry(0.1, 0.07, 0.25), mats.black, low, 0, -len2 - 0.02, 0.05); else M(new THREE.SphereGeometry(0.045, 10, 8), skin, low, 0, -len2 - 0.03, 0); return { up, low }; };
  const legL = limb(hips, -0.1, -0.06, 0.44, 0.42, 0.075, true), legR = limb(hips, 0.1, -0.06, 0.44, 0.42, 0.075, true); const armL = limb(spine, -0.225, 0.5, 0.3, 0.27, 0.05, false), armR = limb(spine, 0.225, 0.5, 0.3, 0.27, 0.05, false); for (const sx of [-1, 1]) M(new THREE.SphereGeometry(0.068, 10, 8), cloth, spine, sx * 0.21, 0.5, 0);
  // torch in the right hand, with a visible beam
  const torch = new THREE.Group(); torch.position.set(0, -0.36, 0.03); armR.low.add(torch); M(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), mats.black, torch, 0, 0, 0); M(new THREE.CylinderGeometry(0.022, 0.036, 0.05, 10), mats.black, torch, 0, -0.1, 0); const lens = M(new THREE.CircleGeometry(0.03, 10), mats.emWarm, torch, 0, -0.127, 0); lens.rotation.x = PI / 2; lens.castShadow = false;
  const beamHold = new THREE.Group(); beamHold.position.set(0.22, 1.12, 0.42); root.add(beamHold); const beamGeo = new THREE.ConeGeometry(1.5, 6, 20, 1, true); beamGeo.translate(0, -3, 0); beamGeo.rotateX(-PI / 2); const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.rotation.x = 0.1; beam.renderOrder = 4; beamHold.add(beam); if (curator) { torch.visible = false; beamHold.visible = false; }
  return { root, hips, spine, neck, head, legL, legR, armL, armR, torch, beamHold };
}

const LINES = {
  sus: ['Hm? Thought I saw something.', 'Who\'s there?', 'What was that?'], calm: ['Must have been nothing.', 'Just the building settling.', 'Jumping at shadows again.'],
  noise: ['Did you hear that?', 'What was that noise?', 'Something fell over there.'], alert: ['Hey! You there! Stop!', 'Intruder! Stop right there!', 'I see you!'],
  lost: ['Where did they go?', 'Lost them. Keep looking.', 'They can\'t have gone far.'], radio: ['All units, movement in the galleries!', 'Control, I have an intruder!'],
  curator: ['Good heavens! Security! SECURITY!', 'You\'re not staff! Guards!'], chatA: ['Quiet night.', 'You checked the east wing?', 'Coffee\'s gone cold again.'], chatB: ['Too quiet.', 'All clear, twice.', 'It always is.'],
  sweep: ['Check every room!', 'The vault alarm! Move!'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];

class Guard {
  constructor(def, sys, idx) {
    this.def = def; this.sys = sys; this.idx = idx; this.curator = !!def.curator; this.b = buildBody(sys.mats, this.curator); this.root = this.b.root; sys.world.kit.root.add(this.root);
    const n0 = sys.nav.nodes[def.route[0]]; this.x = n0[0]; this.z = n0[1]; this.h = 0; this.route = def.route; this.ri = 0; this.path = []; this.state = 'patrol'; this.aw = 0; this.timer = 0; this.phase = Math.random() * 6; this.speed = 0; this.targetSpeed = 0; this.headYaw = 0; this.headTarget = 0; this.lean = 0; this.armRaise = 0; this.lastKnown = null; this.lostT = 0; this.wait = 0; this.chatCd = 20 + Math.random() * 30; this.calmT = 0; this.sawPlayer = false;
    // sight cone on the floor (a clear visual of what this guard can see)
    this.range = (this.curator ? 10 : 15) * sys.diff.range; const cg = new THREE.CircleGeometry(1, 28, PI / 2 - 0.62, 1.24); cg.rotateX(PI / 2); this.cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.cone.position.y = 0.03; this.cone.renderOrder = 2; this.root.add(this.cone); this.cone.visible = sys.diff.cones;
    this.light = { type: 'spot', x: 0, y: 1.2, z: 0, tx: 0, ty: 0.4, tz: 0, color: 0xffe2a8, intensity: this.curator ? 0 : 70, dist: 13, angle: 0.42, penumbra: 0.5, shadow: false, pri: 2.2, dynamic: true }; if (!this.curator) sys.world.dynLights.push(this.light);
    this.nextNode();
  }
  nextNode() { this.ri = (this.ri + 1) % this.route.length; const id = this.route[this.ri]; const here = this.sys.nav.nearest(this.x, this.z); const p = this.sys.nav.path(here, id); this.path = (p || [id]).map((n) => this.sys.nav.nodes[n]); }
  goTo(x, z) { const nav = this.sys.nav, cols = this.sys.cols; const a = nav.nearest(this.x, this.z), b = nav.nearest(x, z, cols) || nav.nearest(x, z); const p = nav.path(a, b); if (!p) { this.path = []; return false; } this.path = p.map((n) => nav.nodes[n]); if (lineClear(cols, nav.nodes[b][0], nav.nodes[b][1], x, z, 0.4, 0.3)) this.path.push([x, z]); if (this.path.length > 1 && lineClear(cols, this.x, this.z, this.path[1][0], this.path[1][1], 0.4, 0.3)) this.path.shift(); return true; }
  say(kind) { this.sys.G.subtitle(this.def.name, pick(LINES[kind]), { x: this.x, y: 1.6, z: this.z }); }
  set(state) { this.state = state; this.timer = 0; }
  hearNoise(x, z, quiet) {
    const st = this.state; if (st === 'alert') return; this.lastKnown = [x, z];
    if (st === 'investigate' || st === 'sweep' || st === 'search') { if (!quiet && !this.curator && this.goTo(x, z)) this.set('investigate'); return; }
    if (quiet) { this.aw = Math.max(this.aw, 0.45); if (st === 'suspicious' && this.timer > 2.2 && !this.curator && this.goTo(x, z)) { this.searchLeft = 0; this.set('investigate'); } return; }
    this.say('noise'); this.sys.G.sfx('suspicious'); this.searchLeft = 1; if (this.curator || !this.goTo(x, z)) { this.aw = Math.max(this.aw, 0.5); this.set('suspicious'); this.calmT = 0; } else this.set('investigate');
  }
  update(dt, pl) {
    const sys = this.sys, G = sys.G, diff = sys.diff; this.timer += dt; this.chatCd -= dt;
    // ----- perception -----
    const dx = pl.pos.x - this.x, dz = pl.pos.z - this.z, d = Math.hypot(dx, dz); const toPl = Math.atan2(dx, dz); const look = this.h + this.headYaw; const off = Math.abs(angDiff(toPl, look));
    const exposure = sys.exposure; const range = this.range * (0.32 + 0.68 * exposure) * (sys.alarm ? 1.15 : 1); const inMain = off < 0.62, inPeri = off < 1.15 && d < 4.5;
    let visible = false; if (!sys.frozen && d < range && (inMain || inPeri)) visible = lineClear(sys.cols, this.x, this.z, pl.pos.x, pl.pos.z, pl.crouched ? 0.9 : 1.45); if (!visible && d < 1.1 && !sys.frozen) visible = lineClear(sys.cols, this.x, this.z, pl.pos.x, pl.pos.z, 1.45);
    this.sawPlayer = visible;
    if (visible) { const rate = diff.detect * (0.5 + 1.7 * (1 - d / range)) * (inMain ? 1 : 0.5) * (sys.alarm ? 1.5 : 1) * (this.state === 'alert' ? 3 : 1); this.aw = Math.min(1.25, this.aw + rate * dt); this.lastKnown = [pl.pos.x, pl.pos.z]; this.lostT = 0; }
    else { this.lostT += dt; if (this.state !== 'alert') this.aw = Math.max(0, this.aw - 0.28 * dt); }
    // ----- state machine -----
    let speed = 0; const st = this.state;
    if (st === 'patrol' || st === 'return') {
      speed = 1.25; if (this.wait > 0) { this.wait -= dt; speed = 0; this.headTarget = Math.sin(this.timer * 1.3) * 0.9; } else this.headTarget = Math.sin(this.timer * 0.5) * 0.25;
      if (!this.path.length) { if (st === 'return') this.set('patrol'); if (Math.random() < (this.curator ? 0.7 : 0.35)) this.wait = 1.6 + Math.random() * 2.6; this.nextNode(); }
      if (this.aw > 0.35) { this.set('suspicious'); this.say('sus'); G.sfx('suspicious'); this.calmT = 0; }
      else if (this.chatCd < 0 && !this.curator && !sys.alarm) for (const o of sys.guards) if (o !== this && !o.curator && o.state === 'patrol' && o.chatCd < 0 && Math.hypot(o.x - this.x, o.z - this.z) < 2.6) { this.set('chat'); o.set('chat'); this.chatWith = o; o.chatWith = this; this.chatCd = o.chatCd = 70; if (d < 16) { this.say('chatA'); setTimeout(() => { if (o.state === 'chat') o.say('chatB'); }, 1800); } break; }
    } else if (st === 'chat') { this.turnTo(Math.atan2(this.chatWith.x - this.x, this.chatWith.z - this.z), dt, 3); this.headTarget = 0; if (this.timer > 4.5) this.set('patrol'); if (this.aw > 0.35) { this.set('suspicious'); this.say('sus'); }
    } else if (st === 'suspicious') {
      if (this.lastKnown) this.turnTo(Math.atan2(this.lastKnown[0] - this.x, this.lastKnown[1] - this.z), dt, 2.6); this.headTarget = Math.sin(this.timer * 2) * 0.3;
      if (this.aw >= 1) this.goAlert(); else if (this.aw > 0.62 && !this.curator && this.timer > 1.2 && this.lastKnown) { if (this.goTo(this.lastKnown[0], this.lastKnown[1])) { this.searchLeft = 0; this.set('investigate'); } }
      else if (this.aw < 0.12) { this.calmT += dt; if (this.calmT > 2.2) { this.say('calm'); G.sfx('calm'); this.set('return'); this.path = []; this.ri = (this.ri + this.route.length - 1) % this.route.length; } } else this.calmT = 0;
    } else if (st === 'investigate') {
      speed = 2.0; this.headTarget = Math.sin(this.timer * 1.6) * 0.5; if (this.aw >= 1) this.goAlert();
      else if (!this.path.length) this.set('search');
    } else if (st === 'search') {
      this.headTarget = Math.sin(this.timer * 1.7) * 1.1; this.h += Math.sin(this.timer * 0.9) * dt * 0.8; if (this.aw >= 1) this.goAlert();
      else if (this.timer > 4.2) {
        const ids = sys.nav.adj[sys.nav.nearest(this.x, this.z)].filter((e) => !e.cond || sys.world.flags[e.cond]);
        if (this.searchLeft > 0 && !this.curator && ids.length) { this.searchLeft--; this.path = [sys.nav.nodes[pick(ids).to]]; this.set('investigate'); }
        else { this.say(this.wasAlert ? 'lost' : 'calm'); this.wasAlert = false; this.aw = 0; G.sfx('calm'); if (sys.alarm && !this.curator) this.set('sweep'); else { this.set('return'); this.path = []; this.ri = (this.ri + this.route.length - 1) % this.route.length; } }
      }
    } else if (st === 'alert') {
      this.headTarget = 0; this.aw = Math.max(this.aw, 1);
      if (this.curator) { if (this.lastKnown) this.turnTo(Math.atan2(this.lastKnown[0] - this.x, this.lastKnown[1] - this.z), dt, 4); if (this.lostT > 6) { this.set('search'); this.searchLeft = 0; this.wasAlert = true; } }
      else { speed = 3.75 * (0.92 + diff.detect * 0.08); this.repath = (this.repath || 0) - dt; if (this.repath <= 0 && this.lastKnown) { this.repath = 0.35; if (visible && lineClear(sys.cols, this.x, this.z, pl.pos.x, pl.pos.z, 0.4, 0.3)) this.path = [[pl.pos.x, pl.pos.z]]; else this.goTo(this.lastKnown[0], this.lastKnown[1]); }
        if (d < 1.2 && visible) { G.caught(this); return; } if (this.lostT > 5.5 && !this.path.length) { this.set('search'); this.searchLeft = 1; this.wasAlert = true; } else if (this.lostT > 12) { this.set('search'); this.searchLeft = 1; this.wasAlert = true; } }
    } else if (st === 'sweep') {
      speed = 2.5; this.headTarget = Math.sin(this.timer * 1.6) * 0.7; if (this.aw >= 1) this.goAlert(); else if (this.aw > 0.4 && this.lastKnown) { if (this.goTo(this.lastKnown[0], this.lastKnown[1])) this.set('investigate'); }
      else if (!this.path.length) { if (this.wait > 0) { this.wait -= dt; speed = 0; } else { const ids = Object.keys(sys.nav.nodes); for (let i = 0; i < 6; i++) { const id = pick(ids); const p = sys.nav.path(sys.nav.nearest(this.x, this.z), id); if (p && p.length > 2) { this.path = p.map((n) => sys.nav.nodes[n]); break; } } this.wait = 1.2; } }
    }
    // ----- movement along the path -----
    if (speed > 0 && this.path.length) { const [tx, tz] = this.path[0]; const ddx = tx - this.x, ddz = tz - this.z, dd = Math.hypot(ddx, ddz); if (dd < 0.25) { this.path.shift(); } else { const want = Math.atan2(ddx, ddz); this.turnTo(want, dt, st === 'alert' ? 9 : 4.5); const facing = Math.max(0, Math.cos(angDiff(want, this.h))); this.targetSpeed = speed * (0.25 + 0.75 * facing); } } else this.targetSpeed = 0;
    this.speed += (this.targetSpeed - this.speed) * (1 - Math.exp(-6 * dt)); this.x += Math.sin(this.h) * this.speed * dt; this.z += Math.cos(this.h) * this.speed * dt;
    this.animate(dt);
  }
  goAlert() { if (this.state === 'alert') return; const sys = this.sys; this.set('alert'); this.wasAlert = true; this.repath = 0; sys.G.spotted(this); if (this.curator) { this.say('curator'); } else this.say('alert'); sys.G.sfx('spotted');
    setTimeout(() => { for (const o of sys.guards) if (o !== this && !o.curator && o.state !== 'alert' && this.lastKnown) { o.lastKnown = [...this.lastKnown]; if (o.goTo(this.lastKnown[0], this.lastKnown[1])) { o.set('investigate'); } } if (!sys.disposed) sys.G.subtitle(this.def.name + ' (radio)', pick(LINES.radio)); }, 900); }
  turnTo(a, dt, rate) { const d = angDiff(a, this.h); this.h += Math.sign(d) * Math.min(Math.abs(d), rate * dt); }
  animate(dt) {
    const b = this.b, v = this.speed, run = Math.min(1, Math.max(0, (v - 1.6) / 2)); const stride = 0.62 + run * 0.5; this.phase += v * dt / stride * PI; const ph = this.phase; const amp = Math.min(1, v / 1.1); const k = 1 - Math.exp(-8 * dt);
    this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.h;
    const sw = (0.42 + run * 0.4) * amp; for (const [leg, o] of [[b.legL, 0], [b.legR, PI]]) { const s = Math.sin(ph + o); leg.up.rotation.x = -s * sw; leg.low.rotation.x = Math.max(0, Math.cos(ph + o)) * (0.75 + run * 0.6) * amp + 0.04; }
    b.hips.position.y = 0.96 - Math.abs(Math.cos(ph)) * 0.035 * amp - (1 - amp) * 0.0 + Math.sin(this.timer * 1.4 + this.idx) * 0.004; b.hips.rotation.y = Math.sin(ph) * 0.08 * amp; b.hips.rotation.z = Math.cos(ph) * 0.02 * amp;
    const st = this.state; const leanT = st === 'alert' ? 0.2 : st === 'investigate' || st === 'sweep' ? 0.1 : 0; this.lean += (leanT - this.lean) * k; b.spine.rotation.x = this.lean + Math.sin(this.timer * 1.4) * 0.012; b.spine.rotation.y = -Math.sin(ph) * 0.1 * amp;
    const raiseT = st === 'patrol' || st === 'return' || st === 'chat' ? (this.curator ? 0 : 0.55) : this.curator ? (st === 'alert' ? 1.5 : 0.3) : 1.15; this.armRaise += (raiseT - this.armRaise) * k;
    b.armL.up.rotation.x = Math.sin(ph) * sw * 0.8; b.armL.low.rotation.x = -0.15 - run * 0.9 - amp * 0.1; if (this.curator && amp < 0.3 && st !== 'alert') { b.armL.up.rotation.x = 0.35; b.armL.up.rotation.z = -0.25; b.armL.low.rotation.x = 0.5; } else b.armL.up.rotation.z = 0;
    b.armR.up.rotation.x = -this.armRaise * 0.75 - Math.sin(ph) * sw * 0.25; b.armR.low.rotation.x = -this.armRaise * 0.75; b.armR.up.rotation.z = this.curator && amp < 0.3 && st !== 'alert' ? 0.25 : 0;
    this.headYaw += (this.headTarget - this.headYaw) * (1 - Math.exp(-4 * dt)); b.neck.rotation.y = this.headYaw * 0.75; b.spine.rotation.y += this.headYaw * 0.2; b.head.rotation.x = st === 'search' ? Math.sin(this.timer * 1.1) * 0.15 : 0;
    // sight cone and torch light follow where the guard is looking
    const look = this.headYaw; this.cone.rotation.y = look; b.beamHold.rotation.y = look; const r = this.range * (0.32 + 0.68 * this.sys.exposure); this.cone.scale.set(r, 1, r); const cm = this.cone.material; const target = st === 'alert' ? 0xff3020 : this.aw > 0.3 || st === 'investigate' || st === 'search' || st === 'suspicious' || st === 'sweep' ? 0xffc030 : 0xffffff; cm.color.lerp(new THREE.Color(target), k); cm.opacity = st === 'alert' ? 0.16 : 0.07 + this.aw * 0.06;
    const L = this.light, la = this.h + look; L.x = this.x + Math.sin(la) * 0.3; L.z = this.z + Math.cos(la) * 0.3; L.y = 1.25; L.tx = this.x + Math.sin(la) * 6; L.tz = this.z + Math.cos(la) * 6; L.ty = 0.5;
  }
}

export class GuardSystem {
  constructor(world, mats, G, diff, player) {
    this.world = world; this.mats = mats; this.G = G; this.diff = diff; this.player = player; this.cols = world.kit.colliders; this.nav = new Nav(world.nav, world.flags); this.exposure = 0.6; this.alarm = false; this.frozen = false; this.status = { level: 0, state: 'hidden', marks: [] }; this.hidden = false;
    this.guards = world.guards.filter((g) => g.min <= ['explorer', 'thief', 'mastermind'].indexOf(diff.id)).map((g, i) => new Guard(g, this, i));
  }
  noise(x, z, radius, quiet) { for (const g of this.guards) { const d = Math.hypot(g.x - x, g.z - z); const clear = lineClear(this.cols, g.x, g.z, x, z, 2.5); if (d < radius * (clear ? 1 : 0.55)) g.hearNoise(x, z, quiet); } }
  startAlarm() { this.alarm = true; for (const g of this.guards) if (!g.curator && g.state !== 'alert') { g.lastKnown = [0, -16]; if (g.goTo(0, -15.5)) g.set('investigate'); else g.set('sweep'); } if (this.guards[0]) this.guards[0].say('sweep'); }
  reset() { for (const g of this.guards) { const n = this.nav.nodes[g.route[0]]; g.x = n[0]; g.z = n[1]; g.ri = 0; g.aw = 0; g.path = []; g.set(this.alarm && !g.curator ? 'sweep' : 'patrol'); g.nextNode(); g.lostT = 99; } }
  update(dt, cam) {
    const pl = this.player, room = this.world.roomAt(pl.pos.x, pl.pos.z); let exp = room ? room.lightLevel : 0.6;
    this.hidden = false; for (const h of this.world.kit.hideSpots) if (pl.pos.x > h.x0 && pl.pos.x < h.x1 && pl.pos.z > h.z0 && pl.pos.z < h.z1) { this.hidden = true; exp = pl.speed < 0.6 ? 0.04 : exp * 0.5; }
    if (pl.crouched) exp *= 0.72; if (pl.running) exp = Math.min(1, exp + 0.15);
    // a guard's torch beam lights you up
    for (const g of this.guards) { if (g.curator) continue; const d = Math.hypot(pl.pos.x - g.x, pl.pos.z - g.z); if (d < 9 && Math.abs(angDiff(Math.atan2(pl.pos.x - g.x, pl.pos.z - g.z), g.h + g.headYaw)) < 0.4 && !this.hidden) exp = Math.max(exp, 0.95); }
    this.exposure += (exp - this.exposure) * (1 - Math.exp(-5 * dt));
    let level = 0, state = 'hidden'; const marks = [];
    for (const g of this.guards) { g.update(dt, pl); if (this.disposed) return; level = Math.max(level, Math.min(1, g.aw)); if (g.state === 'alert') state = 'alert'; else if (state !== 'alert' && (g.aw > 0.3 || g.state === 'investigate' || g.state === 'search' || g.state === 'suspicious')) state = 'wary';
      if (g.aw > 0.04 || g.state === 'alert') { const ddx = g.x - pl.pos.x, ddz = g.z - pl.pos.z, cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw); marks.push({ ang: Math.atan2(ddx * cy - ddz * sy, -ddx * sy - ddz * cy), aw: Math.min(1, g.aw), alert: g.state === 'alert' }); } }
    this.status = { level, state, marks, exposure: this.exposure, hidden: this.hidden && pl.speed < 0.6 };
  }
  dispose() { this.disposed = true; for (const g of this.guards) g.root.removeFromParent(); }
}
