// Kael in motion: the animator (feet planted by gait.js with the legs solved to them, sword arcs solved with IK,
// gun handling), and the Hero object that owns his body, weapons, cape, sword light and blade trail.
import * as THREE from '../three.js';
import { buildKael, kaelMaterials, SKINS } from './kael.js';
import { buildSword, buildGun, GUN_ORDER } from './weapons.js';
import { Cape } from './cape.js';
import { ik2, setWorldQuat } from './rig.js';
import { Gait } from './gait.js';
import { Spring, lerp, clamp, smooth, damp, ease, sat } from '../core/util.js';

const PI = Math.PI, D2R = PI / 180;
const N = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Every sword move is an arc of the fist around a pivot near the right shoulder, in a plane spanned by e1 and e2.
// Angles in degrees: 0 points along e1 (forward), +90 along e2.  wind / act = seconds of wind-up and of the cut itself.
// reach and thick are used for hit detection (see game/combat.js). dmg multiplies sword damage.
const H = N(1, 0, 0), UP = N(0, 1, 0), F = N(0, 0, 1);
export const SWINGS = {
  l1: { name: 'Rising Cut', dur: 0.44, wind: 0.09, act: 0.13, e1: F, e2: N(0.86, 0.5, 0), a0: -118, a1: 88, R: 0.50, pivot: [-0.16, 1.38, 0.04], twist: 0.9, lunge: 1.7, dmg: 1.0, reach: 2.55, thick: 1.25, stop: 0.045 },
  l2: { name: 'Backhand', dur: 0.42, wind: 0.08, act: 0.13, e1: F, e2: N(0.97, -0.24, 0), a0: 105, a1: -100, R: 0.50, pivot: [-0.14, 1.36, 0.06], twist: 0.9, lunge: 1.5, dmg: 1.0, reach: 2.55, thick: 1.25, stop: 0.045 },
  l3: { name: 'Overhead', dur: 0.48, wind: 0.11, act: 0.13, e1: F, e2: UP, a0: 128, a1: -42, R: 0.52, pivot: [-0.17, 1.40, 0], twist: 0, bend: 0.5, lunge: 1.4, dmg: 1.3, reach: 2.7, thick: 0.95, stop: 0.06 },
  l4: { name: 'Cyclone', dur: 0.62, wind: 0.10, act: 0.26, e1: F, e2: H, a0: -100, a1: 110, R: 0.52, pivot: [-0.16, 1.34, 0.04], twist: 0.4, spin: 1, lunge: 1.2, dmg: 1.35, reach: 2.7, thick: 1.3, all: true, stop: 0.05 },
  l5: { name: 'Skyfall', dur: 0.90, wind: 0.30, act: 0.13, e1: F, e2: UP, a0: 142, a1: -55, R: 0.54, pivot: [-0.17, 1.42, 0], twist: 0, bend: 0.75, hop: 6.2, lunge: 2.6, dmg: 2.3, reach: 2.9, thick: 1.1, slam: 4.4, stop: 0.10, two: true },
  heavy: { name: 'Cleave', dur: 0.78, wind: 0.30, act: 0.17, e1: F, e2: N(1, 0.08, 0), a0: -150, a1: 115, R: 0.54, pivot: [-0.14, 1.34, 0.05], twist: 1.3, lunge: 2.3, dmg: 2.4, reach: 3.0, thick: 1.3, two: true, stop: 0.09, heavy: true },
  rise: { name: 'Rising Cleave', dur: 0.64, wind: 0.14, act: 0.15, e1: F, e2: UP, a0: -78, a1: 122, R: 0.54, pivot: [-0.15, 1.30, 0.02], twist: 0, bend: -0.25, lunge: 1.6, dmg: 2.1, reach: 2.8, thick: 1.0, two: true, launch: true, stop: 0.08, heavy: true },
  charged: { name: 'Crescent Breaker', dur: 0.80, wind: 0.10, act: 0.18, e1: F, e2: N(1, 0.05, 0), a0: -165, a1: 150, R: 0.55, pivot: [-0.14, 1.34, 0.05], twist: 1.5, lunge: 2.6, dmg: 3.7, reach: 3.3, thick: 1.4, two: true, stop: 0.12, heavy: true, crescent: true },
  counter: { name: 'Riposte', dur: 0.44, wind: 0.04, act: 0.11, e1: F, e2: N(1, 0.1, 0), a0: -75, a1: 85, R: 0.54, pivot: [-0.15, 1.36, 0.08], twist: 1.0, lunge: 6.5, dmg: 3.2, reach: 3.0, thick: 1.3, stop: 0.12, heavy: true },
  wave: { name: 'Energy Wave', dur: 0.56, wind: 0.16, act: 0.13, e1: F, e2: N(0.99, -0.12, 0), a0: 112, a1: -108, R: 0.54, pivot: [-0.14, 1.30, 0.06], twist: 1.1, lunge: 0.3, dmg: 0, reach: 0, thick: 0, two: true, stop: 0 },
  finish: { name: 'Finisher', dur: 0.95, wind: 0.34, act: 0.12, e1: F, e2: UP, a0: 150, a1: -60, R: 0.55, pivot: [-0.17, 1.44, 0], twist: 0, bend: 0.8, hop: 5.0, lunge: 2.0, dmg: 0, reach: 0, thick: 0, two: true, stop: 0.14 },
};
export const COMBO = ['l1', 'l2', 'l3', 'l4', 'l5'];

const _rad = V(), _tan = V();
// Where the fist and blade are at progress u (0 = cut starts, 1 = cut ends). Fills out.hand, out.blade, out.edge in model space.
export function swingAt(def, u, out) {
  const th = (def.a0 + (def.a1 - def.a0) * u) * D2R, c = Math.cos(th), s = Math.sin(th), sg = def.a1 > def.a0 ? 1 : -1;
  _rad.copy(def.e1).multiplyScalar(c).addScaledVector(def.e2, s);
  _tan.copy(def.e1).multiplyScalar(-s * sg).addScaledVector(def.e2, c * sg);
  out.hand.set(def.pivot[0], def.pivot[1], def.pivot[2]).addScaledVector(_rad, def.R);
  out.blade.copy(_rad).addScaledVector(_tan, lerp(-0.55, 0.5, sat(u))).normalize();
  out.edge.copy(_tan);
  return th;
}
// Progress of the cut t seconds after the move began (slightly negative while winding up, slightly past 1 in the follow-through).
export function swingU(def, t) {
  const w = def.wind, a = def.act;
  if (t < w) return -0.16 * ease.outQuad(t / w);
  if (t < w + a) { const k = (t - w) / a; return -0.16 + 1.16 * k * k * (3 - 2 * k); }
  return 1 + 0.07 * ease.outQuad(Math.min(1, (t - w - a) / 0.12));
}

const ULT_COL = new THREE.Color(1.0, 0.86, 0.55), RIM_COL = new THREE.Color(0.3, 0.48, 1);
const basisQ = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(N(...x), N(...y), N(...z)));
const HOLSTER_GUN_Q = basisQ([0, 0, 1], [-0.89, -0.45, 0], [0.45, -0.89, 0]), HOLSTER_SWORD_Q = basisQ([0, 0, 1], [0.45, -0.89, 0], [0.89, 0.45, 0]);
const GRIP_OFF = V(0.006, -0.092, 0.012), GRIP_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0)), GRIP_INV = GRIP_Q.clone().invert();
const HAND_GUN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0)), HAND_GUN_L = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 1.1, 'XZY'));
const CARRY = { hand: V(-0.37, 0.93, 0.10), blade: N(-0.22, -0.80, -0.56), edge: N(0, -0.5, 0.86) };
const GUARD = { hand: V(-0.30, 1.06, 0.30), blade: N(0.42, 0.72, 0.55), edge: N(0.5, -0.6, 0.6) };
const RUNP = { hand: V(-0.40, 0.98, -0.08), blade: N(-0.18, -0.30, -0.94), edge: N(0, -0.9, 0.3) };
const SKY = { hand: V(-0.24, 1.96, 0.12), blade: N(0.05, 1, 0.1), edge: N(0, 0, 1) };
const PLUNGE = { hand: V(-0.10, 1.62, 0.30), blade: N(0, -1, 0.12), edge: N(1, 0, 0) };
const _m = new THREE.Matrix4(), _x = V(), _bl = V(), _ed = V(), _grip = V(), _wrist = V(), _pole = V(), _swq = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _t = V(), _q = new THREE.Quaternion(), _t2 = V();

function mixPose(a, b, k, out) { out.hand.lerpVectors(a.hand, b.hand, k); out.blade.lerpVectors(a.blade, b.blade, k).normalize(); out.edge.lerpVectors(a.edge, b.edge, k).normalize(); return out; }

export class Hero {
  constructor(gfx, mats, fx, skin = 'vanguard') {
    this.gfx = gfx; this.mats = mats; this.fx = fx;
    this.M = kaelMaterials(mats); this.rig = buildKael(this.M); this.group = this.rig.group; gfx.scene.add(this.group);
    this.energy = new THREE.Color(); this.energyBase = new THREE.Color(); this.ultK = 0;
    this.sword = buildSword(mats, [0.16, 0.56, 1]); this.guns = {}; for (const id of GUN_ORDER) { this.guns[id] = buildGun(id, mats); this.guns[id].group.visible = false; this.group.add(this.guns[id].group); }
    this.gun = this.guns.rifle; this.stance = 'none';
    this.cape = new Cape(mats, gfx.scene); this.light = fx.hold(0x2f8fff, 4, 6.5); this.trail = fx.ribbon(96, 0.24, 0x2f8fff, 1.5);
    this.shield = fx.shield(1.25); gfx.scene.add(this.shield);
    // animation state
    this.sp = { hand: CARRY.hand.clone(), blade: CARRY.blade.clone(), edge: CARRY.edge.clone() }; this.tp = { hand: V(), blade: V(), edge: V() }; this.tmp = { hand: V(), blade: V(), edge: V() };
    this.phase = 0; this.t = 0; this.landS = new Spring(170, 15); this.kick = new Spring(240, 20); this.kickP = new Spring(200, 18);
    this.bladeBase = V(); this.bladeTip = V(0, 1, 0);
    this.gp = V(-0.17, 1.2, 0.26); this.gd = V(0, 0, 1); this.two = 0; this.guard = 0; this.leanS = 0; this.moveK = 0; this.airK = 0; this.back = V(0, 0, -1);
    this.gait = new Gait(this.rig); this.go = { x: 0, y: 0, z: 0, yaw: 0, ground: null, enable: true, width: 0, stagger: 0 }; this.flat = () => this.group.position.y; this.accS = 0; this.vfP = 0;
    this.setSkin(skin); this.setStance('sword');
    this.rig.clear(); this.rig.apply(1, true);
  }

  setSkin(id) {
    const s = SKINS[id] || SKINS.vanguard; this.skin = id;
    this.M.armor.color.setRGB(...s.armor); this.M.trim.color.setRGB(...s.trim); this.cape.mat.color.setRGB(...s.cape);
    this.energyBase.setRGB(...s.energy); this.applyEnergy();
  }
  // Energy colour drives every glowing part; the Ultimate Form pushes it towards white gold.
  applyEnergy() {
    const e = this.energy.copy(this.energyBase).lerp(ULT_COL, this.ultK * 0.8), g = 1.7 + this.ultK * 0.8;
    this.M.glow.color.setRGB(e.r * g, e.g * g, e.b * g);
    const su = this.sword.energy.material.uniforms; su.uColor.value.copy(e); su.uGain.value = 1.9 + this.ultK * 0.8; this.sword.glowMat.color.setRGB(e.r * g, e.g * g, e.b * g);
    this.sword.energy.scale.set(1, 1 + this.ultK * 0.22, 1 + this.ultK * 0.3);
    this.cape.mat.emissive.copy(e); this.cape.mat.emissiveIntensity = 0.4 + this.ultK * 0.7;
    this.light.col.copy(e); this.trail.mat.uniforms.uColor.value.copy(e); this.shield.material.uniforms.uColor.value.copy(e);
    for (const k of ['armor', 'trim', 'under']) { const u = this.M[k].userData.u; u.uRim.value.copy(e).lerp(RIM_COL, 0.5 - this.ultK * 0.5); u.uRimPow.value = (k === 'armor' ? 0.55 : 0.4) + this.ultK * 0.55; }
  }
  setGun(id) { if (this.guns[id]) { const was = this.gun; this.gun = this.guns[id]; if (was !== this.gun) { was.group.visible = false; } this.placeWeapons(); } }
  setStance(st) { if (st === this.stance) return; this.stance = st; this.placeWeapons(); }
  placeWeapons() {
    const sw = this.sword.group, g = this.gun.group, rig = this.rig; for (const id in this.guns) this.guns[id].group.visible = false; g.visible = true;
    if (this.stance === 'sword') {
      rig.b('handR').add(sw); sw.position.copy(GRIP_OFF); sw.quaternion.copy(GRIP_Q); this.sword.energy.visible = true;
      rig.b('chest').add(g); g.position.set(-0.16, 0.26, -0.25); g.quaternion.copy(HOLSTER_GUN_Q);
    } else {
      rig.b('chest').add(sw); sw.position.set(-0.2, 0.36, -0.215); sw.quaternion.copy(HOLSTER_SWORD_Q); this.sword.energy.visible = false;
      this.group.add(g); g.position.copy(this.gp);
    }
  }

  // s: the animation state written by the player controller each frame.
  update(dt, s) {
    const rig = this.rig, G = this.gait; this.t += dt; rig.clear(); G.begin();
    const act = s.act, at = s.actT || 0, gun = this.stance === 'gun', aim = s.aim || 0, pitch = s.aimPitch || 0, sp = s.speed;
    const onG = s.onGround === undefined ? s.grounded : s.onGround, yaw = this.group.rotation.y, fz = s.moveZ, fx = s.moveX;

    // ---- feet first: where each one is standing or stepping this frame (the legs are solved to them after the pose)
    let spin = 0; if (act === 'atk' && s.swing && s.swing.spin) { const d = s.swing; spin = PI * 2 * smooth(0, 1, (at - d.wind * 0.5) / (d.act + d.wind * 0.5)); }   // the Cyclone turns his whole body: the feet pivot with it
    const rolling = act === 'dodge' && !gun, fight = this.guard > 0.5 || act === 'atk' || act === 'cast' ? 1 : 0;
    const o = this.go, gp = this.group.position; o.x = gp.x; o.y = gp.y; o.z = gp.z; o.yaw = yaw + spin; o.ground = s.ground || this.flat;
    o.enable = onG && !(rolling || act === 'slide' || act === 'dead' || act === 'plunge' || (act === 'cast' && (s.cast === 'ult' || s.cast === 'dash')));
    o.width = gun ? 0.03 : 0.015 + fight * 0.07; o.stagger = gun ? 0.09 + aim * 0.05 : 0.04 + fight * 0.15;   // a wider stance, left foot forward, when he fights
    G.update(dt, o);

    // ---- what the body does on top of the feet
    const v = G.v, run = G.runK, spr = G.sprK;
    this.moveK += (smooth(0.15, 1.2, v) - this.moveK) * damp(10, dt);
    const mk = this.moveK, air = (this.airK += ((onG ? 0 : 1) - this.airK) * Math.min(1, dt * 12));
    const land = this.landS.step(0, dt), crouch = clamp(-land, 0, 0.3) + (s.crouch || 0);
    // speeding up tips him forward, braking sits him back
    const vf = G.vx * Math.sin(yaw) + G.vz * Math.cos(yaw); this.accS += (clamp((vf - this.vfP) / Math.max(dt, 1e-3), -45, 45) - this.accS) * Math.min(1, dt * 7); this.vfP = vf;
    const lean = 0.03 * mk + run * 0.15 + spr * 0.12 + clamp(this.accS * 0.006, -0.16, 0.13);
    // he banks into turns
    this.leanS += (clamp(s.turn || 0, -7, 7) - this.leanS) * Math.min(1, dt * 7);
    const bank = this.leanS * 0.042 * mk * (0.3 + 0.7 * run) * (onG ? 1 : 0.5);
    // shoulders and arms swing against the legs: sn is how far the left foot leads the right, -1..1
    const amp = mk * (0.7 + 0.3 * run) * (act === 'atk' ? 0.35 : 1), sn = clamp(G.sep / 0.72, -1, 1) * amp;
    // a run sits lower, sinks into each step and floats between them; a walk rises over each planted foot (the leg solver does that part)
    const bob = -mk * (0.02 + 0.055 * run + 0.02 * spr) + run * mk * (0.05 * G.air - 0.045 * G.press);
    const hipY = bob - crouch * 0.55 + land * 0.5 - (gun && aim > 0.5 ? 0.02 : 0) + Math.sin(this.t * 1.7) * 0.004 * (1 - mk);
    rig.move('hips', G.lat * 0.02 * mk * (1 - run) + bank * 0.07 + Math.sin(this.t * 0.55) * 0.008 * (1 - mk), hipY, 0);
    rig.set('hips', lean * 0.35 * fz, -0.16 * sn, -bank * 0.55 + G.lat * 0.04 * mk * (1 - 0.6 * run) - fx * lean * 0.5);
    rig.set('spine', lean * 0.45 * Math.max(-0.4, fz) + crouch * 0.5, 0.14 * sn, -bank * 0.35 - G.lat * 0.03 * mk * (1 - 0.6 * run));
    rig.set('chest', lean * 0.30 + Math.sin(this.t * 1.7) * 0.014 * (1 - mk), 0.22 * sn, -bank * 0.1);
    rig.set('neck', -lean * 0.4, -0.10 * sn, bank * 0.3); rig.set('head', -lean * 0.35 + (s.lookPitch || 0) * 0.25, (s.lookYaw || 0) * 0.5 - 0.10 * sn + this.leanS * 0.03 * mk, bank * 0.3);

    // ---- legs while his feet are off the ground: a leap on the way up (lead knee high, the other leg trailing), then both reach down for the landing
    const up = sat((s.vy || 0) / 7 + 0.35), la = G.lead ? 'R' : 'L', lb = G.lead ? 'L' : 'R', ls = G.lead ? -1 : 1;
    rig.set('thigh' + la, air * lerp(-0.45, -1.35, up), 0, ls * 0.04); rig.set('shin' + la, 0.10 + air * lerp(0.55, 1.75, up), 0, 0); rig.set('foot' + la, air * lerp(0.25, 0.6, up), 0, 0);
    rig.set('thigh' + lb, air * lerp(0.10, 0.55, up), 0, -ls * 0.04); rig.set('shin' + lb, 0.10 + air * lerp(0.30, 0.85, up), 0, 0); rig.set('foot' + lb, air * lerp(0.3, 0.85, up), 0, 0);

    // ---- left arm swings against the left leg (when it is not holding a weapon)
    rig.set('clavL', 0, 0, 0); rig.set('clavR', 0, 0, 0);
    rig.set('uarmL', 0.05 + sn * (0.60 + 0.30 * run) * (1 - air) - air * lerp(-0.35, 1.0, up), 0, 0.14 + run * 0.07 + air * lerp(0.85, 0.35, up));   // thrown forward on the way up, out wide for balance on the way down
    rig.set('farmL', -(0.25 + run * mk * 0.95 + spr * 0.2 + Math.max(0, -sn) * 0.35 + air * lerp(0.2, 0.7, up)), 0, 0);
    rig.set('handL', 0, 0, 0.1);

    // ---- overlays for whole-body actions
    let swordTarget = this.guard > 0.5 ? GUARD : CARRY; let poseRate = 12, exact = false, two = 0, trail = false;
    if (run > 0.6 && this.guard < 0.5) swordTarget = mixPose(CARRY, RUNP, spr * 0.8 + run * 0.2, this.tmp);
    this.guard = Math.max(0, this.guard - dt * 0.45);
    for (let i = 0; i < rig.stiff.length; i++) rig.stiff[i] = 18;
    if (act === 'atk' && s.swing) {
      const d = s.swing, u = swingU(d, at); swingAt(d, clamp(u, -0.16, 1.07), this.tp);
      if (spin) { this.tp.hand.applyAxisAngle(UP, spin); this.tp.blade.applyAxisAngle(UP, spin); this.tp.edge.applyAxisAngle(UP, spin); }
      const rec = at - d.wind - d.act; const back = rec > 0 ? smooth(0.10, Math.max(0.2, d.dur - d.wind - d.act), rec) : 0;
      if (back > 0) mixPose(this.tp, GUARD, back * 0.85, this.tp);
      swordTarget = this.tp; exact = at > 0.05; poseRate = 34; this.guard = 1; two = d.two ? 1 : 0; trail = u > -0.05 && u < 1.03 && at > d.wind * 0.7;
      const uu = clamp(u, -0.16, 1.07), sg = Math.sign(d.e2.x * (d.a1 - d.a0)) || 0;
      rig.add('chest', (d.bend || 0) * smooth(0.2, 1, uu) * 0.6, d.twist * (uu - 0.45) * sg * 0.75, 0);
      rig.add('spine', (d.bend || 0) * smooth(0.2, 1, uu) * 0.55, d.twist * (uu - 0.45) * sg * 0.35, 0);
      rig.add('hips', 0, d.twist * (uu - 0.45) * sg * 0.25 + spin, 0);
      if (d.spin) rig.stiff[rig.i('hips')] = 1e4;
      rig.add('thighL', -0.38 * (1 - back), 0, 0.10); rig.add('shinL', 0.55 * (1 - back), 0, 0); rig.add('thighR', 0.30 * (1 - back), 0, -0.12); rig.add('shinR', 0.35 * (1 - back), 0, 0);
      rig.move('hips', 0, -0.07 * (1 - back) + bob - crouch * 0.55, 0);
      rig.set('uarmL', 0.5 - uu * 0.4, 0, 0.5); rig.set('farmL', -0.9, 0, 0);
      for (const b of ['chest', 'spine']) rig.stiff[rig.i(b)] = 30;
    } else if (act === 'plunge') { swordTarget = PLUNGE; poseRate = 22; two = 1; this.guard = 1; rig.set('thighL', -1.2, 0, 0.1); rig.set('shinL', 1.7, 0, 0); rig.set('thighR', -0.5, 0, -0.1); rig.set('shinR', 1.3, 0, 0); rig.add('spine', 0.35, 0, 0); trail = true;
    } else if (act === 'dodge') {
      const k = ease.inOut(sat(at)), tk = Math.sin(PI * sat(at)); rig.stiff.fill(40);
      if (gun) { rig.move('hips', 0, -0.30 * tk, 0); rig.add('spine', 0.45 * tk, 0, 0); for (const sd of ['L', 'R']) { rig.add('thigh' + sd, -0.7 * tk, 0, 0); rig.add('shin' + sd, 1.2 * tk, 0, 0); } } else {
        rig.stiff[rig.i('hips')] = 1e4;
        rig.set('hips', PI * 2 * k, 0, 0); rig.move('hips', 0, -0.50 * tk - 0.05, 0);
        rig.set('spine', 0.75 * tk, 0, 0); rig.set('chest', 0.55 * tk, 0, 0); rig.set('head', 0.4 * tk, 0, 0);
        for (const sd of ['L', 'R']) { rig.set('thigh' + sd, -1.9 * tk, 0, 0); rig.set('shin' + sd, 2.2 * tk, 0, 0); rig.set('foot' + sd, 0.4 * tk, 0, 0); rig.set('uarm' + sd, -0.7 * tk, 0, sd === 'L' ? 0.3 : -0.3); rig.set('farm' + sd, -1.7 * tk, 0, 0); }
        rig.set('handR', 0.9 * (1 - tk), 0, 0);
      }
    } else if (act === 'slide') {
      const k = Math.sin(PI * sat(at * 0.9 + 0.1)); rig.stiff.fill(26);
      rig.move('hips', 0, -0.56 * k, 0); rig.set('hips', -0.45 * k, 0.3 * k, 0); rig.set('spine', -0.1 * k, 0, 0); rig.set('chest', 0.25 * k, -0.2 * k, 0);
      rig.set('thighL', -1.25 * k, 0, 0.1); rig.set('shinL', 0.25 * k, 0, 0); rig.set('footL', -0.4 * k, 0, 0); rig.set('thighR', -0.75 * k, 0, -0.25); rig.set('shinR', 2.0 * k, 0, 0);
      rig.set('uarmL', 0.9 * k, 0, 0.5); rig.set('farmL', -0.3, 0, 0);
    } else if (act === 'hit') {
      const k = Math.sin(PI * sat(at)) * (1 - sat(at) * 0.5); rig.add('chest', -0.4 * k, 0.25 * k, 0); rig.add('spine', -0.25 * k, 0, 0); rig.add('head', -0.3 * k, 0, 0); rig.move('hips', 0, -0.08 * k + bob, -0.05 * k);
    } else if (act === 'dead') {
      const k = ease.outCubic(sat(at * 1.6)); rig.stiff.fill(9);
      rig.move('hips', 0, -0.62 * k, 0); rig.set('hips', 0.25 * k, 0, 0.1 * k); rig.set('spine', 0.55 * k, 0, 0); rig.set('chest', 0.5 * k, 0, 0); rig.set('head', 0.6 * k, 0.2, 0);
      for (const sd of ['L', 'R']) { rig.set('thigh' + sd, -0.5 * k, 0, 0); rig.set('shin' + sd, 2.3 * k, 0, 0); rig.set('foot' + sd, 0.7 * k, 0, 0); }
      rig.set('uarmL', 0.2, 0, 0.3 * k); rig.set('farmL', -0.2, 0, 0);
      swordTarget = { hand: V(-0.34, 0.55, 0.30), blade: N(0.05, -1, 0.12), edge: N(1, 0, 0) }; poseRate = 6;
    } else if (act === 'cast') {
      const k = Math.sin(PI * sat(at)); this.guard = 1;
      if (s.cast === 'blast') { rig.set('uarmL', -1.45 * k, 0, 0.1); rig.set('farmL', -0.25 * k - 0.1, 0, 0); rig.set('handL', -0.9 * k, 0, 0); rig.add('chest', 0, -0.35 * k, 0); } else if (s.cast === 'shield') { rig.set('uarmL', -1.2 * k, 0, 0.5 * k); rig.set('farmL', -1.5 * k, 0, 0); rig.add('chest', -0.12 * k, 0, 0); } else if (s.cast === 'ult') {
        rig.set('uarmL', -0.4 * k, 0, 1.25 * k); rig.set('farmL', -0.5 * k, 0, 0); rig.add('chest', -0.4 * k, 0, 0); rig.add('head', -0.45 * k, 0, 0); rig.move('hips', 0, 0.35 * k, 0);
        for (const sd of ['L', 'R']) { rig.add('thigh' + sd, -0.2 * k, 0, 0); rig.add('shin' + sd, 0.6 * k, 0, 0); }
        swordTarget = mixPose(GUARD, SKY, k, this.tmp); poseRate = 14;
      } else if (s.cast === 'dash') { rig.add('spine', 0.5, 0, 0); rig.add('chest', 0.3, 0, 0); swordTarget = RUNP; poseRate = 30; trail = true; rig.stiff.fill(40); rig.set('thighL', -1.0, 0, 0.05); rig.set('shinL', 1.3, 0, 0); rig.set('thighR', 0.6, 0, -0.05); rig.set('shinR', 0.45, 0, 0); rig.set('footR', 0.6, 0, 0); }
    } else if (act === 'victory') {
      const k = ease.inOut(sat(at * 1.2)); swordTarget = mixPose(GUARD, SKY, k, this.tmp); poseRate = 8; rig.add('chest', -0.22 * k, 0, 0); rig.add('head', -0.3 * k, 0, 0); rig.set('uarmL', 0.1, 0, 0.35 * k); rig.set('farmL', -0.9 * k, 0, 0);
    } else if (act === 'reload') { /* handled with the gun below */ }

    // ---- gun stance: upper body follows the aim
    if (gun) {
      rig.add('spine', -pitch * 0.3 * (0.5 + aim * 0.5), 0, 0); rig.add('chest', -pitch * 0.3 * (0.5 + aim * 0.5), -0.28 * (1 - aim * 0.4), 0);
      rig.add('head', -pitch * 0.25, 0.28 * (1 - aim * 0.4), 0); rig.stiff[rig.i('chest')] = 28; rig.stiff[rig.i('spine')] = 28;
    }
    rig.apply(dt);
    this.group.updateMatrixWorld(true);
    G.solve(dt, o);
    const mw = this.group.matrixWorld;

    if (!gun && rolling) {
      this.sp.hand.copy(CARRY.hand); this.sp.blade.copy(CARRY.blade); this.sp.edge.copy(CARRY.edge); this.light.i = 3; rig.world('handR', this.light.pos);
    } else if (!gun) {
      // ---- sword arm: ease (or lock) the sword pose, then solve the arm to hold it
      const k = exact ? 1 : damp(poseRate, dt); this.sp.hand.lerp(swordTarget.hand, k); this.sp.blade.lerp(swordTarget.blade, k).normalize(); this.sp.edge.lerp(swordTarget.edge, k).normalize();
      _bl.copy(this.sp.blade).transformDirection(mw); _ed.copy(this.sp.edge).transformDirection(mw);
      _ed.addScaledVector(_bl, -_ed.dot(_bl)); if (_ed.lengthSq() < 1e-5) _ed.set(_bl.y, -_bl.x, 0); _ed.normalize(); _x.crossVectors(_bl, _ed);
      _swq.setFromRotationMatrix(_m.makeBasis(_x, _bl, _ed)); _hq.copy(_swq).multiply(GRIP_INV);
      _grip.copy(this.sp.hand); if (!exact) { _grip.z += sn * run * 0.10; _grip.y += (bob - G.applied) * 0.7 + Math.abs(sn) * run * 0.02; } _grip.applyMatrix4(mw);   // in a run the sword arm pumps a little and rides the body
      _wrist.copy(GRIP_OFF).applyQuaternion(_hq).negate().add(_grip);
      _pole.set(-0.55, -0.6, -0.55).transformDirection(mw);
      // let the collar follow a high swing so the pauldron lifts
      const lift = sat((this.sp.hand.y - 1.42) / 0.5); rig.b('clavR').rotation.z = -lift * 0.45; rig.b('clavR').updateMatrixWorld(true);
      ik2(rig.b('uarmR'), rig.b('farmR'), rig.b('handR'), _wrist, _pole, 1); setWorldQuat(rig.b('handR'), _hq);
      this.two += (two - this.two) * Math.min(1, dt * 14);
      if (this.two > 0.02) { _t.copy(_bl).multiplyScalar(-0.13).add(_grip); _pole.set(0.5, -0.7, -0.4).transformDirection(mw); ik2(rig.b('uarmL'), rig.b('farmL'), rig.b('handL'), _t, _pole, this.two); }
      // blade trail and light follow the analytic blade, not the mesh, so arcs stay clean at any frame rate
      if (trail) {
        const len = 1.45 * (1 + this.ultK * 0.25), d = act === 'atk' ? s.swing : null, u1 = d ? clamp(swingU(d, at), -0.16, 1.07) : 0;
        // fill in the arc between the last frame and this one, so a fast cut is a curve and not a few flat panels
        if (d && this.trD === d && this.trU < u1) {
          const n = Math.min(10, Math.ceil((u1 - this.trU) / 0.06)), sp1 = d.spin ? PI * 2 * smooth(0, 1, (at - d.wind * 0.5) / (d.act + d.wind * 0.5)) : 0;
          for (let i = 1; i < n; i++) {
            const k = i / n; swingAt(d, this.trU + (u1 - this.trU) * k, this.tmp);
            if (d.spin) { const a = this.trS + (sp1 - this.trS) * k; this.tmp.hand.applyAxisAngle(UP, a); this.tmp.blade.applyAxisAngle(UP, a); }
            _t.copy(this.tmp.hand).applyMatrix4(mw); _t2.copy(this.tmp.blade).transformDirection(mw);
            this.trail.push(_t.x + _t2.x * 0.25, _t.y + _t2.y * 0.25, _t.z + _t2.z * 0.25, _t.x + _t2.x * len, _t.y + _t2.y * len, _t.z + _t2.z * len, dt * (1 - k));
          }
          this.trS = sp1;
        } else if (d) this.trS = d.spin ? PI * 2 * smooth(0, 1, (at - d.wind * 0.5) / (d.act + d.wind * 0.5)) : 0;
        this.trD = d; this.trU = u1;
        _t.copy(_grip).addScaledVector(_bl, 0.25); _t2.copy(_grip).addScaledVector(_bl, len); this.trail.push(_t.x, _t.y, _t.z, _t2.x, _t2.y, _t2.z);
      } else this.trD = null;
      this.light.pos.copy(_grip).addScaledVector(_bl, 0.7); this.light.i = (3.5 + this.guard * 5 + this.ultK * 7) * (0.9 + 0.1 * Math.sin(this.t * 23));
      this.bladeBase.copy(_grip); this.bladeTip.copy(_grip).addScaledVector(_bl, 1.45);
    } else {
      // ---- firearm: place the gun in front of the chest and bring both hands to it
      const g = this.gun, rl = act === 'reload' ? Math.sin(PI * sat(at)) : 0;
      const rk = smooth(0.5, 1, run) * (1 - aim) * (s.firing ? 0 : 1);
      _t.set(-0.17, 1.20, 0.27).lerp(_t2.set(-0.125, 1.475, 0.20), aim).lerp(_t2.set(-0.10, 1.14, 0.26), rk); _t.y += bob * 0.5 - crouch * 0.5 - rl * 0.08;
      this.gp.lerp(_t, damp(18, dt));
      const hp = pitch * (0.55 + 0.45 * aim) - rk * 0.3 + rl * 0.45;
      _t.set(rk * 0.55 - rl * 0.25, Math.sin(hp), Math.cos(hp)).normalize(); this.gd.lerp(_t, damp(20, dt)).normalize();
      const kz = this.kick.step(0, dt), kp = this.kickP.step(0, dt);
      g.group.position.copy(this.gp).addScaledVector(this.gd, -kz);
      _t.copy(this.gd); _t.y += kp; _t.normalize(); _x.crossVectors(UP, _t).normalize(); _ed.crossVectors(_t, _x);
      g.group.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _ed, _t)); g.group.updateMatrixWorld(true);
      g.bolt.position.z = g.boltZ - clamp(kz * 6, 0, 0.05); g.cell.position.y = -rl * 0.16; g.cell.visible = !(act === 'reload' && at > 0.3 && at < 0.55);
      g.group.getWorldQuaternion(_swq);
      _hq.copy(_swq).multiply(HAND_GUN); _wrist.set(0, -0.045, -0.015).applyMatrix4(g.group.matrixWorld); _t.set(0, -0.092, 0).applyQuaternion(_hq); _wrist.sub(_t);
      _pole.set(-0.6, -0.7, -0.35).transformDirection(mw); ik2(rig.b('uarmR'), rig.b('farmR'), rig.b('handR'), _wrist, _pole, 1); setWorldQuat(rig.b('handR'), _hq);
      _hq.copy(_swq).multiply(HAND_GUN_L); _wrist.copy(g.fore).applyMatrix4(g.group.matrixWorld);
      if (rl > 0) { _t.set(0.05, 1.0, 0.16).applyMatrix4(mw); _wrist.lerp(_t, rl); }
      _t.set(0, -0.092, 0).applyQuaternion(_hq); _wrist.sub(_t);
      _pole.set(0.6, -0.7, -0.2).transformDirection(mw); ik2(rig.b('uarmL'), rig.b('farmL'), rig.b('handL'), _wrist, _pole, 1); setWorldQuat(rig.b('handL'), _hq);
      this.light.i = 0.6 + this.ultK * 8; this.light.pos.set(0, 1.3, 0.3).applyMatrix4(mw);
      this.sp.hand.copy(CARRY.hand); this.sp.blade.copy(CARRY.blade); this.sp.edge.copy(CARRY.edge);
    }

    // ---- cape
    this.group.updateMatrixWorld(true);
    const cs = this.cape.spheres, B = (n, i, r, oy = 0) => { rig.world(n, _t); cs[i].x = _t.x; cs[i].y = _t.y + oy; cs[i].z = _t.z; cs[i].r = r; };
    B('hips', 0, 0.20); B('spine', 1, 0.19); B('chest', 2, 0.215, 0.08); B('thighL', 3, 0.13, -0.2); B('thighR', 4, 0.13, -0.2); B('shinL', 5, 0.11, -0.15); B('shinR', 6, 0.11, -0.15); B('head', 7, 0.13, 0.08); B('chest', 8, 0.2, -0.05);
    this.back.set(0, 0, -1).transformDirection(mw);
    this.cape.update(dt, rig.b('chest').matrixWorld, this.back, s.groundY || 0, sp);
    // shield bubble
    const su = this.shield.material.uniforms; su.uOn.value += ((s.shield ? 1 : 0) - su.uOn.value) * Math.min(1, dt * 10); su.uHit.value *= Math.exp(-dt * 6);
    this.shield.visible = su.uOn.value > 0.02; if (this.shield.visible) { rig.world('spine', this.shield.position); }
  }

  recoil(amount) { this.kick.kick(amount * 1.6); this.kickP.kick(amount * 1.1); }
  landed(v) { this.landS.kick(-Math.min(4.2, v * 0.3)); }
  muzzle(out) { return out.copy(this.gun.muzzle).applyMatrix4(this.gun.group.matrixWorld); }
  teleported() { this.cape.reset(); this.trail.clear(); this.gait.reset(); }
  setVisible(v) { this.group.visible = v; this.cape.mesh.visible = v; }
}
