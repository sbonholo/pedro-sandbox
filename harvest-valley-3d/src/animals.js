// Animals that decide for themselves: graze, drink, visit the feeder, rest, swim, go home at night.
import * as THREE from 'three';
import { makeCreature, variantsOf } from './creatures.js';
import { height, WL, POND, normalAt } from './world.js';
import { rand, pick, clamp, damp, dampAng, angDiff, lerp, smooth } from './util.js';
import { say } from './audio.js';

// price, item it gives, days between items, how you get it, unlock level, home
export const ANIMALS = {
  chicken: { name: 'Chicken', price: 110, item: 'egg', every: 0.2, how: 'lays', level: 1, home: 'coop', scale: 1.28, speed: .75, run: 2.3, r: .22, bird: 1, eats: 1, voice: 9 },
  duck: { name: 'Duck', price: 170, item: 'duckegg', every: 0.24, how: 'lays', level: 2, home: 'coop', scale: 1.3, speed: .6, run: 1.8, r: .24, bird: 1, eats: 1, swim: 1, voice: 11 },
  rabbit: { name: 'Rabbit', price: 260, item: 'fluff', every: 0.3, how: 'brush', verb: 'Brush', level: 2, home: 'shelter', scale: 1.5, speed: 1.1, run: 3.4, r: .22, hop: 1, eats: 1, voice: 30 },
  sheep: { name: 'Sheep', price: 680, item: 'wool', every: 0.5, how: 'shear', verb: 'Shear', level: 3, home: 'shelter', scale: 1.1, speed: .8, run: 2.6, r: .5, stride: .62, eats: 3, voice: 12 },
  cow: { name: 'Cow', price: 1450, item: 'milk', every: 0.32, how: 'milk', verb: 'Milk', level: 2, home: 'barn', scale: 1.02, speed: .85, run: 2.4, r: .78, stride: 1.05, eats: 5, voice: 14 },
  turkey: { name: 'Turkey', price: 430, item: 'turkeyegg', every: 0.32, how: 'lays', level: 4, home: 'coop', scale: 1.15, speed: .7, run: 2.2, r: .34, bird: 1, eats: 2, voice: 13 },
  goat: { name: 'Goat', price: 820, item: 'goatmilk', every: 0.32, how: 'milk', verb: 'Milk', level: 4, home: 'shelter', scale: 1.12, speed: 1, run: 3, r: .45, stride: .66, eats: 3, voice: 12 },
  pig: { name: 'Pig', price: 980, item: 'truffle', every: 0.42, how: 'digs', level: 4, home: 'pigpen', scale: 1.12, speed: .75, run: 2.4, r: .52, stride: .5, eats: 4, voice: 8 },
  horse: { name: 'Horse', price: 3900, item: 'ribbon', every: 0.8, how: 'groom', verb: 'Groom', level: 5, home: 'stable', scale: 1, speed: 1.1, run: 7.6, r: .75, stride: 1.4, eats: 5, voice: 22 }
};
// later breeds cost more, unlock later and more often give two
export const breedOf = (k, v) => ({ price: Math.round(ANIMALS[k].price * (1 + v * .45) / 10) * 10, level: ANIMALS[k].level + v * 2, luck: v * .2 });
export const breedLuck = d => (d.v || 0) * .2;
const NAMES = 'Biscuit,Clover,Daisy,Pepper,Hazel,Maple,Poppy,Rosie,Willow,Ginger,Bramble,Olive,Juniper,Peanut,Nutmeg,Honey,Sunny,Cocoa,Dottie,Fern,Mabel,Scout,Buttons,Waffles,Pumpkin,Tilly,Moss,Bean,Sage,Marigold,Toffee,Luna,Acorn,Birdie,Cricket,Domino,Figgy,Gus,Hopper,Indigo,Jasper,Kiwi,Lulu,Muffin,Nellie,Otis,Pickles,Quill,Rusty,Snickers,Teddy,Violet,Wendy,Ziggy'.split(',');
export const newName = used => { const f = NAMES.filter(n => !used.includes(n)); return f.length ? pick(f) : pick(NAMES) + ' ' + (used.length + 1); };
const up = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

export class Animal {
  constructor(d, G) { this.d = d; this.G = G; this.A = ANIMALS[d.k]; this.st = 'idle'; this.t = rand(.5, 3); this.a = rand(6.28); this.sp = 0; this.ph = rand(6); this.w = { eat: 0, drink: 0, lie: 0, look: 0, flap: 0, swim: 0, run: 0 }; this.stuck = 0; this.voice = rand(3, this.A.voice * 2); this.y = 0; this.seed = rand(100); this.look = 0; this.model(); }
  get kindModel() { return this.d.k === 'sheep' && this.d.prod < .45 ? 'sheepShorn' : this.d.k; }
  model() { const k = this.kindModel; if (this.c?.kind === k) return; if (this.c) this.G.scene.remove(this.c.root); this.c = makeCreature(k, this.d.v % variantsOf(k).length, 1); this.c.root.scale.setScalar(this.A.scale * (.94 + this.seed % 1 * .12)); this.G.scene.add(this.c.root); this.c.root.visible = !this.inside; }
  remove() { this.G.scene.remove(this.c.root); }
  homeB() { return this.G.builds.find(b => b.d.id === this.d.home); }
  base() { const b = this.homeB(); return b ? { x: b.door.x, z: b.door.z } : this.G.center; }
  go(x, z, then, run = 0) { this.st = 'go'; this.tx = x; this.tz = z; this.then = then; this.t = 26; this.running = run; this.stuck = 0; }
  near(kind, max) { let m = max, r = null; for (const b of this.G.builds) if (b.d.k === kind && (kind !== 'feeder' || b.d.s > 0)) { const q = Math.hypot(b.d.x - this.d.x, b.d.z - this.d.z); if (q < m) { m = q; r = b; } } return r; }
  think() {
    const d = this.d, G = this.G, A = this.A, h = G.S.hour, night = h > 20.3 || h < 5.6, B = this.base();
    if (night) { const b = this.homeB(); if (b) { if (Math.hypot(d.x - b.door.x, d.z - b.door.z) < 1.3) { this.inside = true; this.c.root.visible = false; this.st = 'inside'; this.t = 2; return; } return this.go(b.door.x, b.door.z, 'home'); } this.st = 'lie'; this.t = rand(10, 20); return; }
    const pl = G.player; if (G.slot === 'feed' && G.S.feed > 0 && !pl.ride && d.hun > 18 && Math.hypot(pl.x - d.x, pl.z - d.z) < 9) { const a = Math.atan2(d.x - pl.x, d.z - pl.z), q = A.r + .75; if (Math.hypot(pl.x - d.x, pl.z - d.z) > q + .35) return this.go(pl.x + Math.sin(a) * q, pl.z + Math.cos(a) * q, 'beg', 1); this.st = 'beg'; this.t = 1; return; }
    if (d.thi > 52) { const b = this.near('trough', 48); if (b) { const s = b.side(d.x, d.z, A.r + .45, rand(-.8, .8)); return this.go(s.x, s.z, { do: 'drink', face: b, t: 3.5 }); } const pd = Math.hypot(d.x - POND.x, d.z - POND.z); if (pd < 55 && d.thi > 60) { const a = Math.atan2(d.x - POND.x, d.z - POND.z); return this.go(POND.x + Math.sin(a) * 11.3, POND.z + Math.cos(a) * 11.3, { do: 'drink', face: POND, t: 4 }); } }
    if (d.hun > 42) { const b = this.near('feeder', 48); if (b) { const s = b.side(d.x, d.z, A.r + .4, rand(-.9, .9)); return this.go(s.x, s.z, { do: 'feed', face: b, t: 4, b }); } }
    if (d.prod >= 1 && (A.how === 'lays' || A.how === 'digs')) { this.st = A.how === 'lays' ? 'lay' : 'dig'; this.t = 2.6; return; }
    if (A.swim && Math.random() < .3 && Math.hypot(B.x - POND.x, B.z - POND.z) < 80) { const a = rand(6.28), r = rand(7); return this.go(POND.x + Math.sin(a) * r, POND.z + Math.cos(a) * r, { do: 'float', t: rand(4, 12) }); }
    const r = Math.random(); if (r < .42) { this.st = 'eat'; this.t = rand(3, 8); return; } if (r < .52) { this.st = 'idle'; this.t = rand(1.5, 4); this.look = rand(-.6, .6); return; } if (r < .6 && !A.bird) { this.st = 'lie'; this.t = rand(9, 22); return; }
    const R = A.bird || A.hop ? 11 : 17; for (let i = 0; i < 9; i++) { const a = rand(6.28), q = rand(2.5, A.bird ? 6 : 10), x = d.x + Math.sin(a) * q, z = d.z + Math.cos(a) * q; if (Math.hypot(x - B.x, z - B.z) > R && Math.hypot(x - B.x, z - B.z) > Math.hypot(d.x - B.x, d.z - B.z)) continue; if (height(x, z) < WL + .25 || !G.free(x, z, A.r)) continue; return this.go(x, z, null); } this.go(B.x + rand(-4, 4), B.z + rand(-4, 4), null);
  }
  arrive() { const T = this.then; if (T === 'home') { this.t = 0; this.st = 'idle'; return; } if (T === 'beg') { this.st = 'beg'; this.t = 1.2; return; } if (T && T.do) { this.st = T.do; this.t = T.t; this.face = T.face; this.fb = T.b; return; } this.st = pick(['idle', 'eat', 'eat']); this.t = rand(1.5, 6); }
  update(dt) {
    const d = this.d, G = this.G, A = this.A, c = this.c, W = this.w, S = this.st; this.model();
    if (this.inside) { this.t -= dt; if (this.t < 0) { this.t = 2; const h = G.S.hour; if (h >= 5.7 + (this.seed % 1) * .5 && h < 20.2) { const b = this.homeB(); this.inside = false; c.root.visible = true; this.st = 'idle'; if (b) { d.x = b.door.x; d.z = b.door.z; this.a = b.d.r; this.go(b.door.x + Math.sin(b.d.r) * rand(2, 5) + rand(-2, 2), b.door.z + Math.cos(b.d.r) * rand(2, 5) + rand(-2, 2), null); } } } return; }
    if (this.ridden) { this.anim(dt); return; }
    this.t -= dt; let want = 0, wa = this.a;
    if (S === 'go') { const dx = this.tx - d.x, dz = this.tz - d.z, q = Math.hypot(dx, dz); if (q < .22 + this.sp * .12) { this.arrive(); } else { want = this.running ? A.run * .75 : A.speed; wa = Math.atan2(dx, dz); if (Math.abs(angDiff(this.a, wa)) > 1.3) want *= .25; if (this.sp < want * .3) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * .5); if (this.stuck > 1.6 || this.t < 0) { this.st = 'idle'; this.t = rand(.3, 1); this.stuck = 0; } } }
    else if (this.t < 0) {
      if (S === 'feed' && this.fb?.d.s > 0) { const n = Math.min(this.fb.d.s, A.eats); this.fb.d.s -= n; d.hun = Math.max(0, d.hun - 75 * n / A.eats); d.hap = Math.min(100, d.hap + 4); G.dirty.stock = true; } if (S === 'eat' && d.hun > 52) d.hun = Math.max(50, d.hun - 9); if (S === 'drink' || S === 'float') d.thi = 0;
      if (S === 'lay' || S === 'dig') { if (d.prod >= 1) { d.prod = 0; const b = S === 'lay' ? -.32 : .7, n = Math.random() < breedLuck(d) ? 2 : 1; for (let i = 0; i < n; i++) G.drop(A.item, d.x + Math.sin(this.a + i * .7) * b, d.z + Math.cos(this.a + i * .7) * b); say(d.k, this.dist); } }
      this.think();
    }
    if ((S === 'drink' || S === 'feed') && this.face) wa = Math.atan2((this.face.d?.x ?? this.face.x) - d.x, (this.face.d?.z ?? this.face.z) - d.z); if (S === 'beg') wa = Math.atan2(G.player.x - d.x, G.player.z - d.z);
    const wet = height(d.x, d.z) < WL - .12; if (S === 'float') { want = .22; wa = this.a + Math.sin(G.time * .3 + this.seed) * .02; if (Math.hypot(d.x - POND.x, d.z - POND.z) > 8) wa = Math.atan2(POND.x - d.x, POND.z - d.z); }
    this.sp = damp(this.sp, want, 4, dt); this.a = dampAng(this.a, wa, want ? 3.4 : S === 'beg' || S === 'drink' || S === 'feed' ? 4 : 0, dt);
    if (this.sp > .02) { const ox = d.x, oz = d.z; d.x += Math.sin(this.a) * this.sp * dt; d.z += Math.cos(this.a) * this.sp * dt; if (!A.swim && height(d.x, d.z) < WL - .3) { d.x = ox; d.z = oz; this.sp = 0; } G.push(d, A.r * .8, true); const mv = Math.hypot(d.x - ox, d.z - oz) / dt; if (mv < this.sp * .4) this.sp *= .8; }
    W.eat = damp(W.eat, S === 'eat' || S === 'dig' || S === 'feed' ? 1 : 0, 3.5, dt); W.drink = damp(W.drink, S === 'drink' || S === 'feed' ? 1 : 0, 3, dt); W.lie = damp(W.lie, S === 'lie' || S === 'lay' ? 1 : 0, 2.2, dt); W.swim = damp(W.swim, wet && A.swim ? 1 : 0, 5, dt); W.look = damp(W.look, S === 'beg' ? 0 : S === 'idle' ? this.look : 0, 3, dt); W.flap = damp(W.flap, this.excite > 0 ? 1 : 0, 9, dt); this.excite = Math.max(0, (this.excite || 0) - dt);
    this.voice -= dt; if (this.voice < 0) { this.voice = rand(A.voice, A.voice * 3); if (S !== 'lie') { say(d.k, this.dist); this.call = .5; } } this.call = Math.max(0, (this.call || 0) - dt);
    this.anim(dt);
  }
  anim(dt) {
    const d = this.d, A = this.A, c = this.c, b = c.b, W = this.w, G = this.G; this.dist = Math.hypot(d.x - G.player.x, d.z - G.player.z); const root = c.root;
    const gy = height(d.x, d.z); this.y = damp(this.y || gy, W.swim > .5 ? WL - .07 * A.scale : gy, 14, dt); root.position.set(d.x, this.y, d.z); if (this.dist > 95) { root.visible = false; return; } root.visible = true; c.setLod(this.dist < G.lodD ? 0 : 1);
    normalAt(d.x, d.z, nn); if (A.bird) nn.lerp(up, .7).normalize(); q1.setFromUnitVectors(up, nn); q2.setFromAxisAngle(up, this.a); root.quaternion.slerp(q1.multiply(q2), 1 - Math.exp(-12 * dt));
    const t = G.time + this.seed, sp = this.sp, mv = clamp(sp / A.speed), run = clamp((sp - A.speed * 1.3) / (A.run - A.speed)), eat = W.eat * (1 - mv), lie = W.lie, br = Math.sin(t * 1.8) * .012, call = Math.sin(clamp(this.call * 2) * Math.PI);
    const R = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) o.rotation.set(x, y, z); }, P = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) o.position.set(o.userData.p.x + x, o.userData.p.y + y, o.userData.p.z + z); };
    if (A.bird) {
      this.ph += dt * (sp * 15 / A.scale + (W.swim > .5 ? 4 : 0)); const s = Math.sin(this.ph), pk = eat * smooth(-.2, .6, Math.sin(t * 5.2) + Math.sin(t * 1.3) * .8), L = b.fuL.userData.p.y;
      P('body', 0, -lie * L * .8 + Math.abs(s) * .012 * mv + br * .3, 0); R('body', pk * .42 + run * .2 - W.flap * .3, 0, s * .06 * mv); R('neck', pk * 1.35 + (1 - pk) * Math.sin(this.ph * 2) * .2 * mv - lie * .15 + W.drink * .5, W.look * .8 + Math.sin(t * .9) * .25 * (1 - mv) * (1 - eat), 0); R('head', pk * .3 - call * .4, Math.round(Math.sin(t * .7 + 2) * 1.6) * .3 * (1 - mv) * (1 - eat), 0); R('jaw', call * .5); R('tail', -.1 + Math.sin(t * 2.3) * .05 + lie * .15 + (d.k === 'turkey' ? Math.sin(t * .4) * .08 : 0));
      const f = W.flap * Math.sin(t * 34) * .9 + W.flap * .8 + run * .25; R('wingL', 0, 0, f); R('wingR', 0, 0, -f); for (const [n, k] of [['L', 1], ['R', -1]]) { const p = this.ph + (k > 0 ? 0 : Math.PI); R('fu' + n, -Math.sin(p) * .62 * mv * (1 + run * .3) - lie * 1.1 - pk * .42 + W.swim * .8); R('fl' + n, Math.max(0, Math.cos(p)) * .85 * mv + lie * 1.9 + W.swim * .3); R('ff' + n, Math.sin(p) * .3 * mv - lie * .8); }
      return;
    }
    if (A.hop) { const m = Math.max(mv, run); this.ph += dt * (m > .05 ? 7 + run * 4 : 0); const h = Math.max(0, Math.sin(this.ph)) * m, e = Math.cos(this.ph) * m; P('body', 0, h * .1 + br * .2 - lie * .015, 0); R('body', -e * .28 + lie * .05); R('chest', e * .15); R('neck', eat * .55 + e * .15, W.look * .6); R('head', eat * (.25 + Math.sin(t * 16) * .04) + Math.sin(t * 13) * .012, Math.sin(t * .8) * .2 * (1 - m)); R('earL', -h * .9 - .1 + Math.sin(t * 1.1) * .1, 0, -.08); R('earR', -h * .9 - .1 + Math.sin(t * 1.4) * .12, 0, .08); for (const n of ['L', 'R']) { R('bu' + n, e * .75); R('bl' + n, -e * .9); R('bf' + n, e * .5); R('fu' + n, -e * .8); R('fl' + n, Math.max(0, e) * .8); } return; }
    this.ph += dt * sp * 6.283 / (A.stride * A.scale * (1 + run * 1.15)); const L = b.fuL.userData.p.y * 1, big = d.k === 'horse' ? 1 : 0, sw = lerp(.36, .62, run) * mv, bob = Math.sin(this.ph * 2) * .018 * L * mv + Math.sin(this.ph) * .07 * L * run, ch = eat > .5 ? Math.sin(t * 6) * .05 : 0, G2 = { cow: [1.02, .55, .2], sheep: [1.02, .55, .22], sheepShorn: [1.02, .55, .22], goat: [1.25, .75, .2], pig: [.42, .3, .14], horse: [1.42, .5, .2] }[c.kind];
    const low = Math.max(eat, W.drink * .72) * (1 - lie); P('body', 0, -lie * L * .62 + bob + br * .4, 0); R('body', Math.sin(this.ph) * .06 * run, 0, Math.sin(this.ph) * .018 * mv + lie * .05); R('chest', low * G2[2] + br); R('neck', low * G2[0] + Math.sin(this.ph * 2) * .05 * mv - run * .12 * (1 - big * 2) + lie * .1 - call * .15, W.look * .5 + Math.sin(t * .45) * .16 * (1 - mv) * (1 - low) + (low > .5 ? Math.sin(t * .9) * .14 : 0)); R('head', low * G2[1] * .55 - call * .25 + ch, W.look * .4, 0); R('jaw', call * .28 + eat * Math.max(0, Math.sin(t * 7)) * .13);
    const ear = Math.max(0, Math.sin(t * .8 + 1)) ** 12; R('earL', 0, 0, .1 * Math.sin(t * 1.3) - ear * .5); R('earR', 0, 0, -.1 * Math.sin(t * 1.1) + ear * .4); const ts = Math.sin(t * 1.7) * (.18 + .25 * (Math.sin(t * .37) > .3)); R('tail', -run * .5 * big - .04, 0, ts); R('tail2', 0, 0, ts * 1.2);
    const gait = run > .35 ? { fL: 0, fR: .55, bL: 3.4, bR: 3.95 } : { fL: 0, fR: Math.PI, bL: Math.PI * 1.45, bR: Math.PI * .45 };
    for (const n of ['L', 'R']) { const p = this.ph + gait['f' + n], r = this.ph + gait['b' + n], lf = Math.max(0, Math.cos(p)), lb = Math.max(0, Math.cos(r)); R('fu' + n, -Math.sin(p) * sw - lie * 1.15 - low * G2[2], 0, 0); R('fl' + n, lf * (.75 + run * .7) * mv + lie * 2.2); R('ff' + n, lf * .5 * mv - Math.max(0, -Math.cos(p)) * .1 * mv + lie * .3); R('bu' + n, -Math.sin(r) * sw * .9 - lie * 1.0 - lb * .15 * mv, 0, 0); R('bl' + n, lb * -.35 * mv + Math.max(0, -Math.sin(r)) * .5 * mv + lie * 1.75); R('bf' + n, lb * .7 * mv - lie * .6); }
  }
}
