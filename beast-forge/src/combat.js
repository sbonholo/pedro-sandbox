// Fighting system: per-fighter state machine, stamina, light/heavy/directional attacks, guard + parry,
// dodge with i-frames, stagger, launches, grabs, wall impacts, part-specific moves, adaptive AI.
import { part } from './parts.js';
import { ARENA_R } from './world.js';

const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const PERS = {
  aggressive: { name: 'Aggressive', aggr: 0.95, guard: 0.35, evade: 0.3, heavy: 0.3, range: 0.85, feint: 0.05, parry: 0.4 },
  defensive: { name: 'Defensive', aggr: 0.5, guard: 0.9, evade: 0.35, heavy: 0.25, range: 1.25, feint: 0.05, parry: 0.85 },
  trickster: { name: 'Trickster', aggr: 0.7, guard: 0.3, evade: 0.9, heavy: 0.2, range: 1.15, feint: 0.45, parry: 0.5 },
  brute: { name: 'Brute', aggr: 0.85, guard: 0.2, evade: 0.12, heavy: 0.75, range: 1.0, feint: 0, parry: 0.2 },
};
// heavy attack per head
export const HEAVY = {
  jaws: { name: 'Lunge Bite', wind: 0.36, active: 0.14, rec: 0.4, dmg: 0.7, kb: 4, stag: 0.55, lunge: 7, bleed: 3 },
  tusks: { name: 'Tusk Toss', wind: 0.42, active: 0.14, rec: 0.42, dmg: 0.68, kb: 7, stag: 0.7, launch: 4.5 },
  hippo: { name: 'Chomp Grab', wind: 0.55, active: 0.16, rec: 0.5, dmg: 0.3, grab: true, ticks: 3, tick: 0.24, kb: 9, stag: 0.45, unblock: true },
  horn: { name: 'Gore Launch', wind: 0.46, active: 0.14, rec: 0.46, dmg: 0.78, kb: 6, stag: 0.8, launch: 6.5 },
  antlers: { name: 'Antler Ram', wind: 0.48, active: 0.16, rec: 0.45, dmg: 0.6, kb: 16, stag: 0.7, lunge: 4 },
  croc: { name: 'Death Roll', wind: 0.5, active: 0.14, rec: 0.55, dmg: 0.28, grab: true, ticks: 3, tick: 0.26, roll: true, kb: 6, stag: 0.55, unblock: true },
};
// special per tail
export const SPECIAL = {
  stub: { name: 'Ground Stomp', wind: 0.4, active: 0.1, rec: 0.4, cd: 4.5 },
  whip: { name: 'Whip Spin', wind: 0.12, active: 0.5, rec: 0.3, cd: 3.5 },
  club: { name: 'Club Slam', wind: 0.48, active: 0.12, rec: 0.5, cd: 4.5 },
  spikes: { name: 'Spike Sweep', wind: 0.22, active: 0.3, rec: 0.35, cd: 4 },
};
export const TRAIT_TEXT = {
  scrapper: '4-hit combos', lean: 'Long dodge, fast stamina', barrel: 'Hard to knock back', bison: 'Charge +25%', armored: 'Strong guard, less stagger',
  paws: 'Balanced', stompers: 'Grip: less knockback', sprinter: 'Longer dodge', raptor: 'Extra claw hit on lights', titan: 'Super armor vs lights, slow dodge',
};
export function traits(b) {
  return {
    comboMax: b.body === 'scrapper' ? 4 : 3,
    dodgeK: (b.body === 'lean' ? 1.3 : 1) * (b.legs === 'titan' ? 0.65 : b.legs === 'sprinter' ? 1.15 : 1),
    regenK: b.body === 'lean' ? 1.2 : 1,
    kbRes: b.body === 'barrel' ? 0.6 : b.legs === 'titan' ? 0.75 : 1,
    chargeK: b.body === 'bison' ? 1.25 : 1,
    blockRed: b.body === 'armored' ? 0.9 : 0.8,
    stagK: b.body === 'armored' ? 0.7 : 1,
    claw: b.legs === 'raptor', superArmor: b.legs === 'titan',
  };
}
export function pickPers(b, r) {
  const heavyB = ['barrel', 'bison', 'armored'].includes(b.body) || ['hippo', 'croc', 'horn'].includes(b.head);
  const fast = b.body === 'lean' || ['sprinter', 'raptor'].includes(b.legs);
  const w = { aggressive: 1, defensive: 1, trickster: fast ? 2.2 : 0.7, brute: heavyB ? 2.4 : 0.6 };
  let x = r() * Object.values(w).reduce((a, c) => a + c, 0);
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return 'aggressive';
}

export function makeCombat(G) {
  // G: { R, F, fx, audio, num(f, v, big), tag(f, text, kind), onKO(f) }
  const { R, F, fx, audio } = G;
  let actId = 1;
  const tempo = (f) => clamp(f.st.agility * Math.sqrt(f.st.bite), 0.72, 1.3);
  const reachOf = (f, o, extra = 0) => f.rad + o.rad + f.headReach + extra;
  const habRatio = (o, k) => { const h = o.hab, s = h.light + h.heavy + h.block + h.dodge; return h[k] / s; };

  function mkFighter(beast, build, name, isAI, x, z, yaw, st) {
    const B = part('body', build.body);
    return {
      beast, build, name, ai: isAI, st, tr: traits(build), hp: st.health, sta: 100, staDelay: 0, tired: 0,
      x, z, y: 0, vy: 0, yaw, yawRate: 0, vx: 0, vz: 0, kx: 0, kz: 0, land: 0,
      rad: B.half * 0.55 + 0.25, headReach: 0.55 * B.headScale + 0.3,
      act: null, block: false, wantBlock: false, blockT: 9, dodge: null, stagger: 0, stagMax: 0.01, held: null, holding: null,
      combo: 0, chainT: 0, comboHits: 0, comboT: 0, buffer: null, counterT: 0, bleed: 0, bleedDps: 0, bleedTick: 0,
      cd: { charge: 0, special: 0 }, dead: false, intent: { mx: 0, mz: 0, go: 0 }, lastFoot: 0,
      hab: { light: 1, heavy: 1, block: 1, dodge: 1 }, pers: null, think: 0, seen: 0, react: null, blockUntil: 0, side: 1, comboLeft: 0, feintAt: 0, lastRes: '',
    };
  }

  const canAct = (f) => !f.dead && f.stagger <= 0 && !f.held && !f.holding && f.y <= 0.02 && F.state === 'fight';
  const spend = (f, c) => { if (f.sta < c) return false; f.sta -= c; f.staDelay = 0.6; return true; };
  const tired = (f) => { f.tired = 0.6; if (!f.ai) G.tag(f, 'Out of stamina', 'info'); };
  function cancelable(f, k) {
    const a = f.act; if (!a) return true;
    if (a.k === 'light' && a.ph === 'rec' && a.t > a.d.rec * 0.35 && (k === 'light' || k === 'heavy')) return true;
    if (a.ph === 'rec' && k === 'dodge') return true;
    if (a.k === 'heavy' && a.ph === 'wind' && k === 'dodge') return true; // feint
    return false;
  }
  function press(f, o, k, dir = {}) {
    if (f.dead || F.state !== 'fight') return;
    if (!f.ai && f.hab[k] !== undefined) { for (const h in f.hab) f.hab[h] *= 0.97; f.hab[k] += 1; }
    if (!canAct(f) || f.dodge || (f.act && !cancelable(f, k))) { f.buffer = { k, dir, t: 0.32 }; return; }
    start(f, o, k, dir);
  }
  function begin(f, k, v, d, extra) {
    f.act = { k, v, ph: 'wind', t: 0, d, hit: false, id: actId++, ...extra }; f.block = false; f.dodge = null; f.buffer = null;
  }
  function start(f, o, k, dir) {
    const q = tempo(f), fwd = dir.fwd || 0, side = dir.side || 0;
    if (k === 'light') {
      f.sta = Math.max(0, f.sta - 10); f.staDelay = 0.5;
      f.combo = f.chainT > 0 ? f.combo + 1 : 0; if (f.combo >= f.tr.comboMax) f.combo = 0;
      const fin = f.combo === f.tr.comboMax - 1;
      const v = fwd > 0.5 ? 'lunge' : Math.abs(side) > 0.5 ? 'sweep' : fwd < -0.5 ? 'snap' : 'bite';
      const W = { bite: 0.13, lunge: 0.17, sweep: 0.15, snap: 0.09 }[v];
      begin(f, 'light', v, { wind: W / q, active: 0.1, rec: (fin ? 0.38 : 0.24) / q }, { fin, side: Math.sign(side) || (R() < 0.5 ? 1 : -1), claws: 0 });
    } else if (k === 'heavy') {
      if (!spend(f, 22)) return tired(f);
      const H = HEAVY[f.build.head] || HEAVY.jaws, slow = (0.9 + f.st.weight / 2500) / Math.sqrt(q);
      begin(f, 'heavy', f.build.head, { wind: H.wind * slow, active: H.active, rec: H.rec * slow, H });
      audio.growl?.(1.3 - Math.min(0.6, f.st.weight / 900));
    } else if (k === 'dodge') {
      if (!spend(f, 22)) return tired(f);
      let dx = dir.wx || 0, dz = dir.wz || 0, l = Math.hypot(dx, dz);
      if (l < 0.2) { dx = f.x - o.x; dz = f.z - o.z; l = Math.hypot(dx, dz) || 1; }
      dx /= l; dz /= l;
      const sd = Math.sign(Math.cos(f.yaw) * dx - Math.sin(f.yaw) * dz) || 1;
      f.act = null; f.block = false; f.buffer = null;
      f.dodge = { t: 0, dur: 0.34 * (f.tr.dodgeK < 1 ? 1.25 : 1), dx, dz, dist: 3.1 * f.tr.dodgeK, side: sd, perfect: false };
      audio.whoosh(); fx.puff(f.x, f.z, 4, 1.5, 0.4);
    } else if (k === 'charge') {
      if (f.cd.charge > 0) return;
      if (!spend(f, 30)) return tired(f);
      f.cd.charge = 3.2; begin(f, 'charge', '', { wind: 0.2, active: 0.75, rec: 0.32 });
      audio.growl?.(1); fx.puff(f.x, f.z, 8, 2.5, 0.55);
    } else if (k === 'special') {
      if (f.cd.special > 0) return;
      if (!spend(f, 35)) return tired(f);
      const S = SPECIAL[f.build.tail] || SPECIAL.stub; f.cd.special = S.cd;
      begin(f, 'special', f.build.tail, { wind: S.wind, active: S.active, rec: S.rec, S }, { ticks: 0 });
    }
  }

  // ---------- damage ----------
  function hurt(def, amount, big, quiet) {
    if (def.dead) return 0;
    const a = amount * (1 - def.st.armor) * (0.92 + R() * 0.16);
    def.hp = Math.max(0, def.hp - a); def.beast.hit();
    G.num(def, a, big, quiet);
    if (def.hp <= 0) ko(def);
    return a;
  }
  function ko(f) {
    if (f.dead) return;
    f.dead = true; f.act = null; f.block = false; f.dodge = null; f.beast.ko = 0.01;
    if (f.held) { f.held.by.holding = null; f.held = null; }
    if (f.holding) { f.holding.held = null; f.holding = null; }
    G.onKO(f);
  }
  function push(def, nx, nz, kb, att) {
    const k = Math.min(18, (kb * Math.sqrt(att.st.weight / def.st.weight)) / (1 + def.st.grip)) * def.tr.kbRes;
    def.kx += nx * k; def.kz += nz * k;
  }
  function stagger(f, t) {
    if (f.dead) return;
    f.stagger = Math.max(f.stagger, t); f.stagMax = f.stagger; f.act = null; f.dodge = null; f.block = false; f.buffer = null;
    if (f.holding) { f.holding.held = null; f.holding = null; }
  }
  function parry(def, att) {
    stagger(att, 0.85); def.counterT = 1.3; def.sta = Math.min(100, def.sta + 12);
    G.tag(def, 'PARRY!', 'good'); audio.parry?.();
    F.hitstop = 0.14; F.shake += 0.35;
    fx.sparks((att.x + def.x) / 2, def.beast.ride, (att.z + def.z) / 2, 30, [3, 2.4, 1]);
    att.lastRes = 'parried';
  }
  // returns: dodged | parried | blocked | break | hit
  function land(att, def, h) {
    if (def.dead) return 'none';
    const dx = def.x - att.x, dz = def.z - att.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    if (def.dodge && def.dodge.t > 0.02 && def.dodge.t < 0.26) {
      if (!def.dodge.perfect) { def.dodge.perfect = true; def.counterT = 1.2; def.sta = Math.min(100, def.sta + 10); G.tag(def, 'PERFECT DODGE', 'good'); F.slowT = 0.6; }
      return (att.lastRes = 'dodged');
    }
    if (def.held && def.held.by !== att) return 'none';
    const facing = -(Math.sin(def.yaw) * nx + Math.cos(def.yaw) * nz);
    if (def.block && facing > 0.45 && !h.unblock) {
      if (def.blockT < 0.2) { parry(def, att); return 'parried'; }
      const cost = h.dmg * 1.6 * (h.crush || 1);
      if (def.sta >= cost) {
        def.sta -= cost; def.staDelay = 0.7;
        hurt(def, h.dmg * (1 - def.tr.blockRed), false, true); push(def, nx, nz, h.kb * 0.35, att);
        if (h.kind === 'charge') stagger(att, 0.45);
        fx.sparks(def.x - nx * def.rad, def.beast.ride, def.z - nz * def.rad, 12, [1.2, 1.6, 2.6]);
        audio.block?.(); F.hitstop = 0.05; F.shake += 0.15;
        return (att.lastRes = 'blocked');
      }
      def.sta = 0; def.tired = 1; stagger(def, 1.1); G.tag(def, 'GUARD BREAK', 'bad'); audio.slam();
      hurt(def, h.dmg * 0.5, true); push(def, nx, nz, h.kb * 0.6, att); F.hitstop = 0.1; F.shake += 0.5;
      return (att.lastRes = 'break');
    }
    let dmg = h.dmg, ctr = false;
    if (att.counterT > 0 && (h.kind === 'light' || h.kind === 'heavy')) { dmg *= 1.8; ctr = true; att.counterT = 0; G.tag(att, 'COUNTER!', 'good'); }
    const armor = def.tr.superArmor && def.act && def.act.ph !== 'rec' && h.kind === 'light';
    const a = hurt(def, dmg, ctr || dmg > 20);
    if (!def.dead) {
      if (!armor) stagger(def, h.stag * def.tr.stagK); else G.tag(def, 'ARMOR', 'info');
      if (h.launch && !armor) { def.vy = h.launch * Math.sqrt(260 / Math.max(160, def.st.weight)); def.y = Math.max(def.y, 0.03); }
      if (h.bleed) { def.bleed = 4; def.bleedDps = h.bleed; def.bleedTick = 0.5; }
    }
    push(def, nx, nz, h.kb, att);
    if (att.comboT > 0) att.comboHits++; else att.comboHits = 1;
    att.comboT = 1.15; if (att.comboHits >= 3) G.tag(att, att.comboHits + ' HIT COMBO', 'combo');
    fx.sparks(def.x - nx * def.rad, def.beast.ride, def.z - nz * def.rad, a > 18 ? 26 : 12);
    fx.puff(def.x, def.z, 6, 2, 0.5);
    F.shake = Math.min(1.4, F.shake + a / 28); F.hitstop = Math.max(F.hitstop, a > 18 || ctr ? 0.1 : 0.045);
    audio.hit(Math.min(1.2, a / 25)); if (a > 14) audio.yelp?.(1.5 - Math.min(0.7, def.st.weight / 800));
    return (att.lastRes = 'hit');
  }
  const inArc = (f, o, reach, cosMin) => {
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1e-3;
    if (d > reach || Math.abs(o.y - f.y) > 1.6) return false;
    return (Math.sin(f.yaw) * dx + Math.cos(f.yaw) * dz) / d > cosMin;
  };

  // ---------- action timeline ----------
  function onActive(f, o, a) {
    if (a.k === 'light' || a.k === 'heavy') audio.bite();
    if (a.k === 'heavy' && (a.v === 'horn' || a.v === 'antlers' || a.v === 'tusks')) audio.whoosh();
    if (a.k === 'charge') { audio.whoosh(); fx.puff(f.x, f.z, 10, 3, 0.6); }
    if (a.k === 'special') {
      const v = a.v;
      if (v === 'stub') {
        const r = 2.6 + f.st.weight / 230;
        fx.ring(f.x, f.z, 1.2 + f.st.weight / 400, 44); F.shake += 0.6; audio.slam();
        const d = Math.hypot(o.x - f.x, o.z - f.z);
        if (d < r + o.rad && o.y < 0.3) { const res = land(f, o, { dmg: 5 + f.st.weight * 0.02, kb: 5, stag: 0.9, kind: 'special', launch: 2.2, unblock: true }); if (res === 'hit') G.tag(o, 'STUNNED', 'info'); }
        a.hit = true;
      } else if (v === 'whip') { f.beast.spin = 1; audio.whoosh(); }
      else audio.whoosh();
    }
  }
  function activeTick(f, o, a, dt) {
    const st = f.st, fwdx = Math.sin(f.yaw), fwdz = Math.cos(f.yaw);
    if (a.k === 'light' && !a.hit) {
      const reach = reachOf(f, o, a.v === 'lunge' ? 0.7 : a.v === 'sweep' ? -0.1 : 0), cosMin = a.v === 'sweep' ? -0.25 : 0.4;
      if (inArc(f, o, reach, cosMin)) {
        a.hit = true;
        const mult = (a.fin ? 1.45 : 1 + f.combo * 0.06) * ({ bite: 1, lunge: 1.1, sweep: 0.85, snap: 0.8 }[a.v]);
        land(f, o, { dmg: st.power * 0.3 * mult, kb: (a.fin ? 6 : 2.2) * st.kb, stag: a.fin ? 0.55 : 0.3, kind: 'light' });
        if (f.tr.claw) a.claws = 0.09;
      }
    }
    if (a.claws > 0) { a.claws -= dt; if (a.claws <= 0 && inArc(f, o, reachOf(f, o, 0.2), 0.2)) land(f, o, { dmg: 6, kb: 1, stag: 0.2, kind: 'claw' }); }
    if (a.k === 'heavy') {
      const H = a.d.H;
      if (a.hold) return holdTick(f, o, a, dt);
      if (!a.hit && inArc(f, o, reachOf(f, o, H.lunge ? 0.5 : 0.15), 0.35)) {
        a.hit = true;
        if (H.grab) {
          const res = land(f, o, { dmg: st.power * H.dmg, kb: 0, stag: 2, kind: 'heavy', unblock: true });
          if (res === 'hit' && !o.dead) { a.hold = { t: 0, n: 1 }; o.held = { by: f }; f.holding = o; o.vy = 0; o.y = 0; G.tag(o, H.roll ? 'DEATH ROLL' : 'GRABBED', 'bad'); }
        } else {
          const side = Math.sign((o.x - f.x) * fwdz - (o.z - f.z) * fwdx) || 1;
          const res = land(f, o, { dmg: st.power * H.dmg, kb: H.kb * st.kb, stag: H.stag, kind: 'heavy', launch: H.launch, bleed: H.bleed, crush: 2.2 });
          if (res === 'hit' && a.v === 'tusks') { o.kx += fwdz * side * 4; o.kz -= fwdx * side * 4; }
        }
      }
    }
    if (a.k === 'charge' && !a.hit) {
      const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1;
      if (d < f.rad + o.rad + 0.45 && (fwdx * dx + fwdz * dz) / d > 0.3) {
        a.hit = true;
        const res = land(f, o, { dmg: (8 + st.weight * 0.034) * st.charge * f.tr.chargeK, kb: 9 * st.charge * f.tr.chargeK, stag: 0.75, kind: 'charge', crush: 1.6 });
        f.kx -= (dx / d) * 2; f.kz -= (dz / d) * 2; a.ph = 'rec'; a.t = 0;
        if (res === 'hit') audio.slam();
      }
    }
    if (a.k === 'special') {
      const v = a.v, d = Math.hypot(o.x - f.x, o.z - f.z);
      if (v === 'whip') {
        const due = Math.floor((a.t / a.d.active) * 3);
        if (due >= a.ticks && a.ticks < 3) { a.ticks++; if (d < f.rad * 2.4 + o.rad + 0.9) land(f, o, { dmg: st.tail * 0.5 + st.weight * 0.003, kb: 3, stag: 0.3, kind: 'special' }); }
      } else if (v === 'club' && !a.hit) {
        if (inArc(f, o, reachOf(f, o, 0.6), 0.2) || d < f.rad + o.rad + 0.4) {
          a.hit = true; F.shake += 0.6; audio.slam(); fx.ring(o.x, o.z, 1.2, 30);
          if (land(f, o, { dmg: st.tail * 1.5 + 6, kb: 4, stag: 1.1, kind: 'special', crush: 2.5 }) === 'hit') G.tag(o, 'CRUSHED', 'bad');
        }
      } else if (v === 'spikes' && !a.hit) {
        if (d < f.rad * 2.3 + o.rad + 0.8) { a.hit = true; land(f, o, { dmg: st.tail * 0.9 + 4, kb: 5, stag: 0.5, kind: 'special', bleed: 4 }); }
      }
    }
  }
  function holdTick(f, o, a, dt) {
    const H = a.d.H; a.hold.t += dt;
    if (o.dead || !o.held) { a.hold = null; a.ph = 'rec'; a.t = 0; f.holding = null; return; }
    if (a.hold.t >= H.tick * a.hold.n) {
      a.hold.n++;
      hurt(o, f.st.power * H.dmg, false); audio.bite(); F.shake += 0.25;
      fx.sparks(o.x, o.beast.ride, o.z, 8);
      if (a.hold.n > H.ticks && !o.dead) {
        o.held = null; f.holding = null; a.hold = null; a.ph = 'rec'; a.t = 0;
        const nx = Math.sin(f.yaw), nz = Math.cos(f.yaw);
        stagger(o, H.stag); push(o, nx, nz, H.kb * f.st.kb, f); o.vy = 3; o.y = 0.03; audio.slam();
      }
    }
  }
  function advance(f, o, dt) {
    const a = f.act; a.t += dt;
    if (a.ph === 'wind') { if (a.t >= a.d.wind) { a.t -= a.d.wind; a.ph = 'active'; onActive(f, o, a); } }
    else if (a.ph === 'active') {
      activeTick(f, o, a, dt);
      if (f.act === a && a.ph === 'active' && !a.hold && a.t >= a.d.active) { a.t -= a.d.active; a.ph = 'rec'; if (a.k === 'light') f.chainT = a.d.rec + 0.4; }
    } else if (a.t >= a.d.rec) f.act = null;
  }

  // ---------- per-frame fighter update ----------
  function step(f, o, dt) {
    f.chainT -= dt; f.comboT -= dt; if (f.comboT <= 0) f.comboHits = 0;
    f.counterT -= dt; f.blockT += dt; f.tired = Math.max(0, f.tired - dt); f.land = Math.max(0, f.land - dt * 3);
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
    if (f.buffer && (f.buffer.t -= dt) <= 0) f.buffer = null;
    if (f.bleed > 0 && !f.dead) { f.bleed -= dt; if ((f.bleedTick -= dt) <= 0) { f.bleedTick = 0.5; hurt(f, f.bleedDps * 0.5, false, true); } }
    f.staDelay -= dt;
    if (f.staDelay <= 0 && !f.act && !f.dodge) f.sta = Math.min(100, f.sta + (f.block ? 6 : 24 * f.tr.regenK) * dt);
    if (f.stagger > 0) f.stagger -= dt;
    const canBlock = !f.dead && f.stagger <= 0 && !f.held && !f.holding && !f.dodge && f.y <= 0.02 && F.state === 'fight' && (!f.act || (f.act.ph === 'rec' && f.act.k !== 'charge'));
    if (f.wantBlock && canBlock) { if (!f.block) { f.block = true; f.blockT = 0; f.act = null; if (!f.ai) { for (const h in f.hab) f.hab[h] *= 0.97; f.hab.block += 1; } } }
    else if (!f.wantBlock || f.stagger > 0 || f.dead) f.block = false;
    if (f.act) advance(f, o, dt);
    if (f.dodge && (f.dodge.t += dt) >= f.dodge.dur) f.dodge = null;
    if (f.buffer && canAct(f) && !f.dodge && cancelable(f, f.buffer.k)) { const b = f.buffer; f.buffer = null; start(f, o, b.k, b.dir); }
    if (f.ai) ai(f, o, dt);
    move(f, o, dt);
  }

  function move(f, o, dt) {
    const st = f.st, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, toO = Math.atan2(dx, dz);
    const y0 = f.yaw;
    if (f.held) {
      const h = f.held.by, hx = Math.sin(h.yaw), hz = Math.cos(h.yaw);
      f.x = h.x + hx * (h.rad + f.rad * 0.55); f.z = h.z + hz * (h.rad + f.rad * 0.55);
      f.vx = f.vz = f.kx = f.kz = 0; f.yaw += angDiff(f.yaw, h.yaw + Math.PI) * Math.min(1, dt * 8);
      f.yawRate = angDiff(y0, f.yaw) / Math.max(dt, 1e-4); return;
    }
    let tvx = 0, tvz = 0, faceTo = null, turnK = (7 * st.agility) / (1 + st.weight / 700), acc = (6 + 6 * st.agility) / (1 + st.weight / 900);
    const a = f.act, busy = f.stagger > 0 || f.holding || f.dead;
    if (f.dodge) {
      const s = f.dodge.t / f.dodge.dur, v = (2 * (1 - s) * f.dodge.dist) / f.dodge.dur;
      tvx = f.dodge.dx * v; tvz = f.dodge.dz * v; acc = 60;
    } else if (a && a.k === 'charge' && a.ph === 'active') {
      const sp = Math.max(st.speed * 1.9, 8);
      f.yaw += clamp(angDiff(f.yaw, toO), -1, 1) * dt * 1.3;
      tvx = Math.sin(f.yaw) * sp; tvz = Math.cos(f.yaw) * sp; acc = 10;
      if (R() < dt * 30) fx.puff(f.x, f.z, 1, 1.5, 0.45);
    } else if (!busy && f.y <= 0.02) {
      let mul = 1;
      if (a) mul = a.ph === 'rec' ? 0.3 : 0.12; else if (f.block) mul = 0.42;
      if (f.tired > 0 || f.sta < 5) mul *= 0.7;
      const { mx, mz, go } = f.intent, l = Math.hypot(mx, mz);
      if (go > 0.05 && l > 0.01) {
        const ux = mx / l, uz = mz / l, lock = d < 7.5 || f.block || a;
        const fd = Math.sin(f.yaw) * ux + Math.cos(f.yaw) * uz;
        const sp = st.speed * Math.min(1, go) * mul * (lock ? 0.55 + 0.45 * Math.max(0, fd) : Math.max(0.35, fd));
        tvx = ux * sp; tvz = uz * sp; faceTo = lock ? toO : Math.atan2(ux, uz);
      } else faceTo = toO;
      if (a) {
        faceTo = toO; turnK = a.ph === 'wind' ? 9 : 2.2;
        const fx_ = Math.sin(f.yaw), fz = Math.cos(f.yaw); let push = 0;
        if (a.k === 'light' && a.v === 'lunge' && a.ph !== 'rec') push = a.ph === 'active' ? 6 : 1.5;
        if (a.k === 'light' && a.v === 'snap' && a.ph === 'rec') push = -3;
        if (a.k === 'heavy' && a.d.H.lunge && a.ph === 'active' && !a.hit) push = a.d.H.lunge;
        if (a.k === 'heavy' && a.ph === 'wind') push = -0.6;
        if (push && d > f.rad + o.rad + 0.1) { tvx += fx_ * push; tvz += fz * push; acc = Math.max(acc, 14); }
      }
      if (f.block) faceTo = toO;
    }
    if (a && a.k === 'special' && a.v === 'spikes' && a.ph !== 'rec') faceTo = null;
    f.vx += (tvx - f.vx) * Math.min(1, dt * acc); f.vz += (tvz - f.vz) * Math.min(1, dt * acc);
    if (faceTo !== null && !f.dead && !f.dodge) f.yaw += clamp(angDiff(f.yaw, faceTo), -1.2, 1.2) * Math.min(1, dt * turnK);
    f.x += (f.vx + f.kx) * dt; f.z += (f.vz + f.kz) * dt;
    const fr = Math.exp(-dt * (4 + st.grip * 6)); f.kx *= fr; f.kz *= fr;
    // air
    if (f.y > 0 || f.vy > 0) {
      f.vy -= 22 * dt; f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0; const v = -f.vy; f.vy = 0;
        if (v > 3) { f.land = Math.min(1, v / 8); fx.puff(f.x, f.z, 10 + st.weight / 30, 3, 0.7); F.shake += v / 14; audio.slam(); f.stagger = Math.max(f.stagger, 0.25); if (v > 6) hurt(f, v * 0.8, false, true); }
      }
    }
    // arena wall
    const r = Math.hypot(f.x, f.z), lim = ARENA_R - f.rad - 0.3;
    if (r > lim) {
      const nx = f.x / r, nz = f.z / r, kn = f.kx * nx + f.kz * nz;
      f.x = nx * lim; f.z = nz * lim;
      if (kn > 6 && !f.dead) {
        hurt(f, (kn - 4.5) * 2.4, true); stagger(f, 0.8); G.tag(f, 'WALL SLAM', 'bad');
        audio.slam(); F.shake += 0.9; F.hitstop = 0.08; fx.puff(f.x, f.z, 18, 4, 0.8); fx.sparks(f.x + nx * f.rad, 0.8, f.z + nz * f.rad, 16, [3, 2.6, 2]);
      }
      if (kn > 0) { f.kx -= nx * kn * 1.6; f.kz -= nz * kn * 1.6; }
      const vn = f.vx * nx + f.vz * nz; if (vn > 0) { f.vx -= nx * vn; f.vz -= nz * vn; }
      if (a && a.k === 'charge' && a.ph === 'active') { a.ph = 'rec'; a.t = 0; stagger(f, 0.6); audio.slam(); F.shake += 0.5; G.tag(f, 'WALL SLAM', 'bad'); }
    }
    f.yawRate = angDiff(y0, f.yaw) / Math.max(dt, 1e-4);
  }

  function separate(a, b) {
    if (a.held || b.held) return;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.001, min = a.rad + b.rad;
    if (d < min) {
      const push = min - d, wa = b.st.weight / (a.st.weight + b.st.weight);
      a.x -= (dx / d) * push * wa; a.z -= (dz / d) * push * wa; b.x += (dx / d) * push * (1 - wa); b.z += (dz / d) * push * (1 - wa);
    }
  }

  // ---------- AI ----------
  function ai(f, o, dt) {
    const P = f.pers || PERS.aggressive, s = F.diff, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    if (F.state !== 'fight' || f.dead) { f.intent.go = 0; f.wantBlock = false; return; }
    const reach = reachOf(f, o), oReach = reachOf(o, f), oa = o.act;
    // 1) read telegraphed attacks
    if (oa && oa.id !== f.seen && oa.ph === 'wind') {
      f.seen = oa.id;
      const threat = oa.k === 'charge' ? d < 13 : oa.k === 'special' ? d < oReach + 2.8 : d < oReach + 1.8;
      if (threat && canAct(f)) {
        const adapt = 1 + clamp(habRatio(o, 'light') - 0.35, 0, 0.5) * 1.2;
        if (R() < (0.18 + 0.62 * s) * adapt) {
          const tta = Math.max(0, oa.d.wind - oa.t);
          const grab = (oa.k === 'heavy' && oa.d.H.unblock) || (oa.k === 'special' && o.build.tail === 'stub');
          const wB = P.guard * (grab ? 0 : 1) * (f.sta > 25 ? 1 : 0.15);
          const wD = P.evade * (f.sta >= 22 ? 1 : 0) * (grab || oa.k === 'charge' ? 2.2 : 1) + (habRatio(o, 'heavy') > 0.4 ? 0.25 : 0);
          const pick = R() * (wB + wD + 0.12);
          if (pick < wB) { const pr = R() < P.parry * s; f.react = { k: 'block', at: F.t + (pr ? Math.max(0, tta - 0.1) : Math.min(tta * 0.4, 0.1 + (1 - s) * 0.12)), until: F.t + tta + (oa.d.active || 0.2) + 0.3 }; }
          else if (pick < wB + wD) f.react = { k: 'dodge', at: F.t + Math.max(0, tta - 0.13 - R() * 0.05), side: R() < 0.5 ? -1 : 1 };
        }
      }
    }
    if (f.react && F.t >= f.react.at) {
      if (f.react.k === 'dodge') {
        const sd = f.react.side, wx = -nz * sd - nx * 0.35, wz = nx * sd - nz * 0.35;
        press(f, o, 'dodge', { wx, wz }); f.react = null;
      } else { f.blockUntil = f.react.until; f.react = null; }
    }
    f.wantBlock = F.t < f.blockUntil && !(f.act && f.act.ph !== 'rec');
    // feint: cancel a heavy windup into a back-dodge
    if (f.feintAt && F.t >= f.feintAt) { if (f.act && f.act.k === 'heavy' && f.act.ph === 'wind') press(f, o, 'dodge', { wx: -nx, wz: -nz }); f.feintAt = 0; }
    // continue combo
    if (f.comboLeft > 0 && f.act && f.act.k === 'light' && f.act.ph === 'rec' && !f.buffer) {
      if (f.lastRes === 'blocked' && R() < s) f.comboLeft = 0;
      else { f.comboLeft--; press(f, o, R() < 0.25 * P.heavy && f.comboLeft === 0 ? 'heavy' : 'light', {}); }
    }
    // 2) movement + attack decisions
    f.think -= dt; if (f.think > 0) return;
    f.think = 0.16 - 0.08 * s + R() * 0.08;
    const low = f.sta < 28, punish = (oa && oa.ph === 'rec') || o.stagger > 0.15 || (o.dodge && o.dodge.t > o.dodge.dur * 0.65) || o.tired > 0;
    let want = reach * P.range * 0.85;
    if (low) want = reach * 2.3; if (punish) want = reach * 0.55;
    const dodgeHab = habRatio(o, 'dodge');
    if (dodgeHab > 0.3 && !punish) want = Math.max(want, reach * 1.25); // bait dodgers: hover just outside
    const err = d - want; let mx = nx * clamp(err, -1, 1), mz = nz * clamp(err, -1, 1);
    if (Math.abs(err) < 1.4) { mx += -nz * f.side * 0.75; mz += nx * f.side * 0.75; if (R() < 0.06) f.side *= -1; }
    f.intent.mx = mx; f.intent.mz = mz; f.intent.go = clamp(Math.abs(err) * 0.7 + 0.35, 0.3, 1);
    if (f.act || f.dodge || f.stagger > 0 || F.t < f.blockUntil || !canAct(f)) return;
    const inR = d < reach * 1.05, face = Math.abs(angDiff(f.yaw, Math.atan2(dx, dz))) < 0.7, blockHab = habRatio(o, 'block');
    const aggr = P.aggr * (0.55 + 0.6 * s) * (low ? 0.3 : 1) * (punish ? 2.2 : 1) * (dodgeHab > 0.3 && !punish ? 0.6 : 1);
    if (inR && face && R() < aggr) {
      if (R() < (P.feint + dodgeHab * 0.4) * 0.6 && f.sta > 50) { press(f, o, 'heavy', {}); f.feintAt = F.t + 0.16; return; }
      const wH = P.heavy * 0.6 + blockHab * 1.2 + (o.stagger > 0.3 ? 0.6 : 0), wS = f.cd.special <= 0 && f.sta > 40 ? 0.22 + blockHab * 0.5 : 0, wL = 1.1;
      const x = R() * (wH + wS + wL);
      if (x < wL) { const side = R() < 0.25 ? (R() < 0.5 ? -1 : 1) : 0; f.comboLeft = Math.floor(R() * f.tr.comboMax * (0.4 + 0.6 * s)); press(f, o, 'light', { fwd: d > reach * 0.8 ? 1 : 0, side }); }
      else if (x < wL + wH) press(f, o, 'heavy', {});
      else press(f, o, 'special', {});
    } else if (d > 4 && d < 11 && face && f.cd.charge <= 0 && f.sta > 40 && R() < (0.1 + P.heavy * 0.18) * (0.5 + s)) press(f, o, 'charge', {});
    else if (!inR && d < reach + 2.4 && P.evade > 0.6 && f.sta > 55 && R() < 0.12) press(f, o, 'dodge', { wx: nx, wz: nz });
  }

  // animation pose for the creature
  function poseOf(f) {
    const a = f.act;
    if (f.dead) return { k: 'ko' };
    if (f.held) return { k: 'held', roll: f.held.by.act?.d.H?.roll ? f.held.by.act.hold?.t || 0 : 0 };
    if (f.y > 0.05) return { k: 'air' };
    if (f.stagger > 0) return { k: 'stagger', t: 1 - f.stagger / Math.max(0.01, f.stagMax) };
    if (f.dodge) return { k: 'dodge', t: f.dodge.t / f.dodge.dur, side: f.dodge.side };
    if (a) return { k: a.k, v: a.v, ph: a.ph, t: Math.min(1, a.t / Math.max(0.01, a.d[a.ph])), fin: a.fin, side: a.side, hold: !!a.hold, holdT: a.hold?.t || 0 };
    if (f.block) return { k: 'block' };
    return { k: 'idle' };
  }

  return { mkFighter, press, step, separate, poseOf, reachOf, land, hurt };
}
