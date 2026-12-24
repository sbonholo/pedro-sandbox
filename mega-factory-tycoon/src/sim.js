// The factory itself. No drawing here: this file can run in Node for testing.
import { ITEMS, RECIPES, BUILD, TECH, GOALS, recipesFor, CH, NP, W, PACK } from './data.js';
export const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
export const SPACING = 0.34;
const MID = Math.floor(NP / 2);
const opp = d => (d + 2) & 3;

export class Sim {
  constructor(data) {
    this.ev = [];                       // events for sound, particles and messages
    this.dirty = true;
    this.reset();
    if (data) this.load(data);
  }
  reset() {
    this.grid = new Int32Array(W * W);
    this.ents = new Map();
    this.nextId = 1;
    this.cash = 700; this.xp = 0; this.level = 1; this.rp = 0;
    this.tech = new Set(); this.land = new Set([MID * NP + MID]);
    this.goal = 0; this.time = 0; this.tut = -1;
    this.c = { made: {}, soldBy: {}, upg: 0, boxed: 0, earned: 0, spent: 0, orders: 0, armMoves: 0, researched: 0, best: 0 };
    this.orders = []; this.orderT = 0;
    this.hot = null; this.hotT = 100;
    this.last = {};                     // last recipe picked per building
    this.hist = [0]; this.histT = 0;    // income per 10 s, up to 10 minutes
    this.flow = {}; this.flowOld = {}; this.flowT = 0; this.rate = {};
    this.power = { use: 0, cap: 40, r: 1 };
    this.dirty = true;
  }
  // ---- helpers ----
  has(t) { return !t || this.tech.has(t); }
  count(t) { let n = 0; for (const e of this.ents.values()) if (e.t === t) n++; return n; }
  at(x, z) { if (x < 0 || z < 0 || x >= W || z >= W) return null; const i = this.grid[z * W + x]; return i ? this.ents.get(i) : null; }
  plotOf(x, z) { return Math.floor(z / CH) * NP + Math.floor(x / CH); }
  owned(x, z) { return x >= 0 && z >= 0 && x < W && z < W && this.land.has(this.plotOf(x, z)); }
  size(t, r) { const b = BUILD[t]; return r & 1 ? [b.h, b.w] : [b.w, b.h]; }
  outCell(e) {
    const b = BUILD[e.t]; const lx = b.w, lz = (b.h - 1) >> 1; let x, z;
    if (e.r === 0) { x = lx; z = lz; } else if (e.r === 1) { x = b.h - 1 - lz; z = lx; }
    else if (e.r === 2) { x = b.w - 1 - lx; z = b.h - 1 - lz; } else { x = lz; z = b.w - 1 - lx; }
    return [e.x + x, e.z + z];
  }
  unlocked(t) { const b = BUILD[t]; return this.has(b.tech) && this.level >= (b.lvl || 1); }
  recipeOk(r) { return this.has(r.tech); }
  maxLevel() { return this.has('prec') ? 5 : 3; }
  upCost(e) { return Math.round(BUILD[e.t].cost * 0.9 * Math.pow(2.3, e.lv - 1)); }
  speedOf(e) { return (1 + 0.5 * (e.lv - 1)) * (this.has('lean1') ? 1.15 : 1) * (this.has('lean2') ? 1.25 : 1); }
  get beltSpeed() { return 1.5 * (this.has('belt2') ? 1.6 : 1) * (this.has('belt3') ? 1.6 : 1); }
  get packMul() { return this.has('pack3') ? 2.4 : this.has('pack2') ? 1.9 : 1.5; }
  get saleMul() { return (this.has('market1') ? 1.15 : 1) * (this.has('market2') ? 1.3 : 1); }
  price(k) {
    const box = k >= PACK, i = box ? k - PACK : k;
    return ITEMS[i].v * (box ? this.packMul : 1) * this.saleMul * (this.hot && this.hot.k === i ? this.hot.m : 1);
  }
  landCost() { return Math.round(1500 * Math.pow(1.55, this.land.size - 1) / 100) * 100; }
  plotBuyable(p) {
    if (this.land.has(p)) return false; const x = p % NP, z = (p / NP) | 0;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < NP && z + b >= 0 && z + b < NP && this.land.has((z + b) * NP + x + a));
  }
  xpNeed(l = this.level) { return Math.round(50 * Math.pow(1.7, l - 1)); }

  // ---- building ----
  canPlace(t, x, z, r, ignore = 0) {
    const [w, h] = this.size(t, r);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (!this.owned(x + i, z + j)) return false;
      const g = this.grid[(z + j) * W + x + i]; if (g && g !== ignore) return false;
    }
    return true;
  }
  mark(e, v) { const [w, h] = this.size(e.t, e.r); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.grid[(e.z + j) * W + e.x + i] = v; }
  make(t, x, z, r) {
    const b = BUILD[t], e = { id: this.nextId++, t, x, z, r, lv: 1, kind: b.kind, st: 'idle', paid: b.cost };
    if (b.kind === 'belt' || b.kind === 'node') { e.items = []; e.rr = 0; if (t === 'sorter') e.flt = this.last.sorter ?? 6; }
    else if (b.kind === 'arm') { e.ph = 0; e.a = 0; e.k = -1; }
    else {
      e.inp = {}; e.out = null; e.p = 0; e.oc = 0; e.q = []; e.act = 0;
      if (b.kind === 'machine') { const rs = recipesFor(t).filter(q => this.recipeOk(q)); const l = this.last[t]; e.rec = l && rs.some(q => q.id === l) ? l : rs[0]?.id || null; }
    }
    return e;
  }
  place(t, x, z, r, free) {
    if (!this.canPlace(t, x, z, r)) return null;
    if (!free) { if (this.cash < BUILD[t].cost) return null; this.spend(BUILD[t].cost); }
    const e = this.make(t, x, z, r); this.ents.set(e.id, e); this.mark(e, e.id); this.dirty = true;
    this.ev.push(['place', e]); return e;
  }
  refund(e) { return e.kind === 'belt' ? e.paid : Math.round(e.paid * 0.8); }
  remove(id) {
    const e = this.ents.get(id); if (!e) return 0; const back = this.refund(e);
    this.mark(e, 0); this.ents.delete(id); this.cash += back; this.dirty = true; this.ev.push(['remove', e]); return back;
  }
  move(id, x, z, r) {
    const e = this.ents.get(id); if (!e || !this.canPlace(e.t, x, z, r, id)) return false;
    this.mark(e, 0); e.x = x; e.z = z; e.r = r; this.mark(e, id); if (e.items) e.items = []; this.dirty = true; this.ev.push(['place', e]); return true;
  }
  // A path is a list of [x,z]. Existing straight belts that are crossed become crossings.
  planBelt(path, tapDir = 0) {
    const out = []; let cost = 0, ok = true;
    for (let i = 0; i < path.length; i++) {
      const [x, z] = path[i], a = path[i - 1], b = path[i + 1];
      const din = a ? dirOf(a, path[i]) : -1, dout = b ? dirOf(path[i], b) : din >= 0 ? din : tapDir, e = this.at(x, z);
      if (!e) { const own = this.owned(x, z); if (!own) ok = false; out.push({ x, z, r: dout, act: own ? 'new' : 'bad' }); if (own) cost += BUILD.belt.cost; continue; }
      if (e.kind === 'belt') {
        if (path.length === 1) { out.push({ x, z, r: tapDir, act: 'turn' }); continue; }
        if (!a) { const n = e.nx; out.push({ x, z, r: dout, act: n && n.kind !== 'belt' ? 'skip' : n && e.r !== dout && n.kind === 'belt' ? 'skip' : dout === opp(e.r) ? 'skip' : 'turn' }); continue; }
        if (!b) { out.push({ x, z, r: e.r, act: 'skip' }); continue; }
        if (din === dout && (e.r & 1) !== (din & 1)) {
          if (this.unlocked('junction')) { out.push({ x, z, r: 0, act: 'cross' }); cost += BUILD.junction.cost; } else { ok = false; out.push({ x, z, r: dout, act: 'bad' }); }
        } else out.push({ x, z, r: dout, act: 'turn' });
        continue;
      }
      if (e.t === 'junction' && din === dout) { out.push({ x, z, r: 0, act: 'skip' }); continue; }
      if (!a || !b || e.kind === 'node') { out.push({ x, z, r: dout, act: 'skip' }); continue; }
      ok = false; out.push({ x, z, r: dout, act: 'bad' });
    }
    return { cells: out, cost, ok: ok && cost <= this.cash, cost0: cost };
  }
  layBelt(plan) {
    if (!plan.ok) return 0; let n = 0;
    for (const c of plan.cells) {
      if (c.act === 'new') { if (this.place('belt', c.x, c.z, c.r)) n++; }
      else if (c.act === 'turn') { const e = this.at(c.x, c.z); if (e && e.r !== c.r) { e.r = c.r; for (const i of e.items) if (i.d === opp(e.r)) i.d = e.r; this.dirty = true; n++; } }
      else if (c.act === 'cross') { const e = this.at(c.x, c.z); this.remove(e.id); if (this.place('junction', c.x, c.z, 0)) n++; }
    }
    return n;
  }
  setRecipe(e, id) {
    if (e.rec === id) return; const old = e.rec && RECIPES[e.rec], neu = RECIPES[id];
    e.rec = id; e.p = 0; this.last[e.t] = id; const keep = {}; for (const [k] of neu.in) if (e.inp[k]) keep[k] = e.inp[k];
    e.inp = keep; if (old && old.out !== neu.out) e.out = null; this.dirty = true;
  }
  upgrade(e) {
    const c = this.upCost(e); if (!BUILD[e.t].up || e.lv >= this.maxLevel() || this.cash < c) return false;
    this.spend(c); e.paid += c; e.lv++; this.c.upg++; this.dirty = true; this.ev.push(['upgrade', e]); return true;
  }
  spend(c) { this.cash -= c; this.c.spent += c; }
  buyLand(p) {
    const c = this.landCost(); if (!this.plotBuyable(p) || this.cash < c) return false;
    this.spend(c); this.land.add(p); this.dirty = true; this.ev.push(['land', p]); return true;
  }
  techState(id) {
    const t = TECH[id]; if (this.tech.has(id)) return 'done';
    if (!t.req.every(r => this.tech.has(r))) return 'locked'; if (this.level < t.lvl) return 'level'; return this.rp >= t.rp ? 'ready' : 'points';
  }
  research(id) {
    if (this.techState(id) !== 'ready') return false; this.rp -= TECH[id].rp; this.tech.add(id); this.c.researched++; this.dirty = true;
    for (const e of this.ents.values()) if (e.kind === 'machine' && !e.rec) e.rec = recipesFor(e.t).find(q => this.recipeOk(q))?.id || null;
    this.ev.push(['tech', id]); return true;
  }

  // ---- passing items around ----
  // d = direction the item is travelling when it enters
  accepts(e, k, d) {
    if (!e) return false;
    switch (e.kind) {
      case 'belt': { if (d === opp(e.r)) return false; const n = e.items.length; return !n || e.items[n - 1].p >= SPACING; }
      case 'node': {
        if (e.t === 'junction') { for (const i of e.items) if (i.d === d && i.p < SPACING) return false; return true; }
        const n = e.items.length; return !n || (n < 2 && e.items[n - 1].p >= 0.55);
      }
      case 'machine': { if (!e.rec) return false; for (const [i, n] of RECIPES[e.rec].in) if (i === k) return (e.inp[k] || 0) < Math.max(4, n * 3); return false; }
      case 'packer': return k < PACK && !ITEMS[k].raw && e.q.length < 4;
      case 'lab': return k < PACK && !ITEMS[k].raw && e.q.length < 4;
      case 'dock': return e.oc <= 0;
      case 'store': return e.q.length < this.storeCap(e);
    }
    return false;
  }
  storeCap(e) { return 60 * e.lv; }
  give(e, k, d, p = 0) {
    if (!this.accepts(e, k, d)) return false;
    if (e.items) { e.items.push({ k, p, q: p, d, e: -1 }); return true; }
    if (e.kind === 'machine') { e.inp[k] = (e.inp[k] || 0) + 1; return true; }
    if (e.kind === 'dock') { e.oc = 0.12; this.sell(k, e); return true; }
    e.q.push(k); return true;
  }
  sell(k, e) {
    const i = k >= PACK ? k - PACK : k; let v = this.price(k);
    for (const o of this.orders) if (o.on && o.k === i && o.got < o.n) { o.got++; if (o.got >= o.n) this.ev.push(['orderdone', o]); break; }
    this.cash += v; this.c.earned += v; this.hist[this.hist.length - 1] += v; this.c.soldBy[i] = (this.c.soldBy[i] || 0) + 1; if (k >= PACK) this.c.boxed++;
    this.addXp(v * 0.5); e.act = 1; e.sold = (e.sold || 0) + 1; e.take = (e.take || 0) + v; e.lastK = k;
  }
  addXp(v) {
    this.xp += v; while (this.xp >= this.xpNeed()) { this.xp -= this.xpNeed(); this.level++; const cash = Math.round(120 * Math.pow(1.55, this.level - 2) / 10) * 10, rp = 5 + this.level * 2; this.cash += cash; this.rp += rp; this.ev.push(['level', this.level, cash, rp]); }
  }
  made(k) { this.c.made[k] = (this.c.made[k] || 0) + 1; this.flow[k] = (this.flow[k] || 0) + 1; }

  relink() {
    this.dirty = false; this.ver = (this.ver || 0) + 1; this.belts = []; this.mach = []; let use = 0, cap = 40; const eco = this.has('eco') ? 0.75 : 1;
    for (const e of this.ents.values()) {
      const b = BUILD[e.t]; use += b.pw * eco * (1 + 0.3 * (e.lv - 1)); if (b.gives) cap += b.gives * (1 + 0.6 * (e.lv - 1));
      if (e.kind === 'belt') { e.nx = this.at(e.x + DX[e.r], e.z + DZ[e.r]); this.belts.push(e); }
      else if (e.kind === 'node') { e.nb = [0, 1, 2, 3].map(d => this.at(e.x + DX[d], e.z + DZ[d])); this.belts.push(e); }
      else {
        if (e.kind === 'arm') { e.src = this.at(e.x - DX[e.r], e.z - DZ[e.r]); e.dst = this.at(e.x + DX[e.r], e.z + DZ[e.r]); }
        else { const [x, z] = this.outCell(e); e.nx = this.at(x, z); }
        this.mach.push(e);
      }
    }
    // curve shape for belts: straight if fed from behind, otherwise bend toward the only side feeder
    for (const e of this.belts) if (e.kind === 'belt') {
      let back = false; const sides = [];
      for (const d of [e.r, (e.r + 1) & 3, (e.r + 3) & 3]) {
        const s = this.at(e.x - DX[d], e.z - DZ[d]); if (!s) continue;
        const feeds = s.kind === 'belt' ? s.r === d : s.kind === 'node' ? true : s.kind === 'arm' ? false : s.nx === e || (s.kind !== 'dock' && this.outCell(s).join() === e.x + ',' + e.z);
        if (feeds) { if (d === e.r) back = true; else sides.push(d); }
      }
      e.bend = !back && sides.length === 1 ? sides[0] : -1;
    }
    this.power.use = use; this.power.cap = cap; this.power.r = use > cap ? Math.max(0.1, cap / use) : 1;
  }

  tick(dt) {
    if (this.dirty) this.relink();
    this.time += dt; const sp = this.beltSpeed * dt;
    for (const e of this.belts) e.kind === 'belt' ? this.tickBelt(e, sp) : this.tickNode(e, sp);
    for (const e of this.mach) this.tickMach(e, dt);
    this.slow(dt);
  }
  tickBelt(e, sp) {
    const it = e.items; let lim = 1; const nx = e.nx;
    if (it.length) { if (!nx) lim = 0.8; else if (nx.kind === 'belt') { const n = nx.items.length; if (n && nx.r !== opp(e.r)) lim = Math.min(1, 1 + nx.items[n - 1].p - SPACING); else if (nx.r === opp(e.r)) lim = 0.8; } }
    for (let i = 0; i < it.length; i++) {
      const m = it[i]; m.q = m.p; const np = m.p + sp;
      if (np >= 1 && i === 0 && nx && lim >= 1 && this.give(nx, m.k, e.r, Math.min(np - 1, 0.3))) { it.shift(); i--; lim = 1; continue; }
      m.p = Math.max(m.p, Math.min(np, lim)); lim = m.p - SPACING;
    }
  }
  tickNode(e, sp) {
    const it = e.items, j = e.t === 'junction';
    for (let i = 0; i < it.length; i++) {
      const m = it[i]; m.q = m.p; let np = m.p + sp;
      if (j) m.e = m.d;
      else if (np >= 0.5 && m.e < 0) { m.e = this.pickExit(e, m); if (m.e < 0) { m.p = 0.5; continue; } }
      if (j) for (let q = 0; q < i; q++) if (it[q].d === m.d) np = Math.min(np, Math.max(m.p, it[q].p - SPACING));
      if (np >= 1) { if (this.give(e.nb[m.e], m.k, m.e, Math.min(np - 1, 0.3))) { it.splice(i, 1); i--; continue; } np = 1; if (!j) { const x = this.pickExit(e, m); if (x >= 0 && x !== m.e) { m.e = x; m.p = m.q = 0.5; continue; } } }
      if (!j && i > 0) np = Math.min(np, Math.max(m.p, 0.5));
      m.p = Math.max(m.p, np);
    }
  }
  pickExit(e, m) {
    let ds;
    if (e.t === 'sorter') { const k = m.k >= PACK ? m.k - PACK : m.k; ds = k === e.flt ? [e.r] : e.rr & 1 ? [(e.r + 1) & 3, (e.r + 3) & 3] : [(e.r + 3) & 3, (e.r + 1) & 3]; }
    else ds = [0, 1, 2, 3].map(i => (e.rr + i) & 3);
    for (const d of ds) { if (d === opp(m.d)) continue; if (this.accepts(e.nb[d], m.k, d)) { e.rr = e.t === 'sorter' ? e.rr + 1 : (d + 1) & 3; return d; } }
    return -1;
  }
  push(e) { if (e.out && e.oc <= 0 && e.nx && this.give(e.nx, e.out[0], e.r)) { e.oc = 0.1; if (--e.out[1] <= 0) e.out = null; } }
  tickMach(e, dt) {
    const s = dt * this.power.r;
    if (e.kind === 'arm') return this.tickArm(e, s);
    if (e.oc > 0) e.oc -= dt;
    let on = false;
    if (e.kind === 'machine') {
      if (!e.rec) { e.st = 'norec'; return; } this.push(e);
      const r = RECIPES[e.rec];
      if (e.p > 0) { e.p += s * this.speedOf(e) / r.t; on = true; if (e.p >= 1) { if (!e.out) e.out = [r.out, 0]; e.out[1]++; this.made(r.out); e.n = (e.n || 0) + 1; e.p = 0; this.ev.push(['made', e, r.out]); } }
      if (e.p === 0) {
        if (e.out && e.out[1] >= 3) e.st = 'blocked';
        else if (r.in.every(([k, n]) => (e.inp[k] || 0) >= n)) { for (const [k, n] of r.in) e.inp[k] -= n; e.p = 1e-4; e.st = 'work'; on = true; }
        else e.st = 'starved';
      }
    } else if (e.kind === 'packer') {
      this.push(e);
      if (e.p > 0) { e.p += s * this.speedOf(e) / BUILD.packer.t; on = true; if (e.p >= 1) { if (!e.out) e.out = [e.cur + PACK, 1]; else if (e.out[0] === e.cur + PACK) e.out[1]++; e.p = 0; e.n = (e.n || 0) + 1; this.ev.push(['made', e, e.cur + PACK]); } }
      if (e.p === 0) { if (e.out) e.st = 'blocked'; else if (e.q.length) { e.cur = e.q.shift(); e.p = 1e-4; e.st = 'work'; on = true; } else e.st = 'starved'; }
    } else if (e.kind === 'lab') {
      this.rp += s * 0.1 * this.speedOf(e); on = true; e.st = 'slowlab';
      if (e.p > 0) { e.st = 'work'; e.p += s * this.speedOf(e) / BUILD.lab.t; if (e.p >= 1) { const g = ITEMS[e.cur].v * 0.12; this.rp += g; e.p = 0; this.ev.push(['rp', e, g]); } }
      if (e.p === 0 && e.q.length) { e.cur = e.q.shift(); e.p = 1e-4; e.st = 'work'; }
    } else if (e.kind === 'store') {
      if (e.oc <= 0 && e.q.length && e.nx && this.give(e.nx, e.q[0], e.r)) { e.q.shift(); e.oc = 0.2; }
      on = e.q.length > 0; e.st = e.q.length >= this.storeCap(e) ? 'full' : on ? 'work' : 'empty';
    } else if (e.kind === 'dock') { e.st = 'work'; on = true; } else { e.st = 'work'; on = true; }
    if (on && this.power.r < 1 && e.st === 'work' && BUILD[e.t].pw) e.st = 'lowpower';
    if (e.st === e.st0) e.stT = (e.stT || 0) + dt; else { e.st0 = e.st; e.stT = 0; }
    e.act += ((on ? this.power.r : 0) - e.act) * Math.min(1, dt * 4);
  }
  // phases: 0 waiting to grab, 1 swinging over, 2 waiting to drop, 3 swinging back
  tickArm(e, s) {
    const v = s * 1.9 * this.speedOf(e) * (this.has('arms2') ? 2 : 1), dst = e.dst;
    const dd = dst && dst.kind === 'belt' && dst.r === opp(e.r) ? dst.r : e.r;
    if (e.ph === 0) { const k = dst && e.src ? this.takeFrom(e.src, q => this.accepts(dst, q, dd)) : -1; if (k >= 0) { e.k = k; e.ph = 1; e.a = 0; } }
    else if (e.ph === 1) { e.a += v; if (e.a >= 1) { e.a = 1; e.ph = 2; } }
    if (e.ph === 2) { if (this.give(dst, e.k, dd)) { e.k = -1; e.ph = 3; this.c.armMoves++; } }
    else if (e.ph === 3) { e.a -= v * 1.3; if (e.a <= 0) { e.a = 0; e.ph = 0; } }
    e.st = e.ph === 0 ? 'starved' : e.ph === 2 ? 'blocked' : 'work';
  }
  takeFrom(e, ok) {
    if (e.items) { for (let i = 0; i < e.items.length; i++) { const m = e.items[i]; if (m.p >= 0.3 && ok(m.k)) { e.items.splice(i, 1); return m.k; } } return -1; }
    if (e.kind === 'store') { const i = e.q.findIndex(ok); return i < 0 ? -1 : e.q.splice(i, 1)[0]; }
    if (e.out && ok(e.out[0])) { const k = e.out[0]; if (--e.out[1] <= 0) e.out = null; return k; }
    return -1;
  }

  // ---- things that change slowly ----
  sellable() { return ITEMS.filter(i => !i.raw && Object.values(RECIPES).some(r => r.out === i.k && this.recipeOk(r) && this.unlockedMachine(r.m))); }
  unlockedMachine(m) { return this.unlocked(m); }
  slow(dt) {
    this.histT += dt; if (this.histT >= 10) { this.histT -= 10; this.c.best = Math.max(this.c.best, this.perMin()); this.hist.push(0); if (this.hist.length > 61) this.hist.shift(); }
    this.flowT += dt; if (this.flowT >= 15) { this.rate = {}; for (const k of new Set([...Object.keys(this.flow), ...Object.keys(this.flowOld)])) this.rate[k] = ((this.flow[k] || 0) + (this.flowOld[k] || 0)) * 2; this.flowOld = this.flow; this.flow = {}; this.flowT -= 15; }
    this.hotT -= dt; if (this.hotT <= 0) {
      if (this.hot) { this.hot = null; this.hotT = 60 + Math.random() * 60; }
      else { const l = this.sellable().slice(-6); const i = l[Math.floor(Math.random() * l.length)]; if (i && this.level >= 3) { this.hot = { k: i.k, m: [1.5, 1.75, 2][Math.floor(Math.random() * 3)] }; this.hotT = 90; this.ev.push(['hot', this.hot]); } else this.hotT = 30; }
    }
    this.orderT -= dt; if (this.orderT <= 0) { this.orderT = 5; if (this.level >= 2) while (this.orders.length < 3) this.orders.push(this.newOrder()); }
    const g = GOALS[this.goal]; if (g) { const [h, w] = g.f(this); if (h >= w) { this.goal++; this.cash += g.cash; this.rp += g.rp; this.addXp(3 + g.cash * 0.03); this.ev.push(['goal', g]); } }
  }
  newOrder() {
    const l = this.sellable(), top = l.slice(-7), i = top[Math.floor(Math.random() * top.length)] || ITEMS[6];
    const n = Math.max(1, Math.round((i.v < 30 ? 30 : i.v < 200 ? 20 : i.v < 2000 ? 10 : i.v < 9000 ? 5 : 2) * (0.8 + Math.random() * 0.9)));
    const who = ORDER_NAMES[Math.floor(Math.random() * ORDER_NAMES.length)];
    return { k: i.k, n, got: 0, on: false, who, cash: Math.round(i.v * n * (1.2 + Math.random() * 0.8) / 5) * 5 + 50, rp: Math.round(6 + i.v * n * 0.05) };
  }
  acceptOrder(i) { const o = this.orders[i]; if (o) o.on = true; }
  claimOrder(i) { const o = this.orders[i]; if (!o || o.got < o.n) return null; this.orders.splice(i, 1); this.cash += o.cash; this.rp += o.rp; this.c.orders++; this.c.earned += o.cash; this.addXp(o.cash * 0.3); this.orderT = 4; return o; }
  skipOrder(i) { this.orders.splice(i, 1); this.orderT = 15; }
  perMin() { const n = Math.min(6, this.hist.length - 1); if (n < 1) return this.hist[0] * 6; let s = 0; for (let i = this.hist.length - 1 - n; i < this.hist.length - 1; i++) s += this.hist[i]; return s / n * 6; }

  // ---- save ----
  save() {
    const es = []; const pack = q => { const o = []; for (const k of q) { const l = o[o.length - 1]; if (l && l[0] === k) l[1]++; else o.push([k, 1]); } return o; };
    for (const e of this.ents.values()) {
      const o = [e.t, e.x, e.z, e.r, e.lv, e.paid];
      if (e.items) o.push(e.flt ?? 0, e.items.map(i => [i.k, Math.round(i.p * 100) / 100, i.d])); else if (e.kind !== 'arm') o.push(e.rec || 0, { i: e.inp, o: e.out, p: Math.round(e.p * 1000) / 1000, q: pack(e.q), c: e.cur, n: e.n }); else if (e.k >= 0) o.push(e.k);
      es.push(o);
    }
    return { v: 1, at: Date.now(), cash: this.cash, xp: this.xp, level: this.level, rp: this.rp, tech: [...this.tech], land: [...this.land], goal: this.goal, tut: this.tut, time: this.time, c: this.c, orders: this.orders, last: this.last, hist: this.hist.map(Math.round), rate: this.rate, es };
  }
  load(d) {
    this.reset(); Object.assign(this, { cash: d.cash, xp: d.xp, level: d.level, rp: d.rp, goal: d.goal, tut: d.tut ?? -1, time: d.time || 0, orders: d.orders || [], last: d.last || {}, hist: d.hist || [0], rate: d.rate || {} });
    Object.assign(this.c, d.c); this.tech = new Set(d.tech.filter(t => TECH[t])); this.land = new Set(d.land);
    for (const o of d.es) {
      if (!BUILD[o[0]] || !this.canPlace(o[0], o[1], o[2], o[3])) continue;
      const e = this.make(o[0], o[1], o[2], o[3]); e.lv = o[4]; e.paid = o[5];
      if (e.items) { if (e.flt !== undefined) e.flt = o[6]; e.items = (o[7] || []).map(([k, p, dd]) => ({ k, p, q: p, d: dd, e: -1 })); if (e.kind === 'node' && e.t !== 'junction') for (const i of e.items) i.p = Math.min(i.p, 0.49); }
      else if (e.kind !== 'arm') { if (e.kind === 'machine') e.rec = RECIPES[o[6]] ? o[6] : null; const s = o[7]; e.inp = s.i || {}; e.out = s.o; e.p = s.p || 0; e.cur = s.c; e.n = s.n; for (const [k, n] of s.q) for (let i = 0; i < n; i++) e.q.push(k); }
      else if (o[6] >= 0) { e.k = o[6]; e.ph = 1; }
      this.ents.set(e.id, e); this.mark(e, e.id);
    }
    this.dirty = true;
  }
  // money made while the game was closed
  offline(sec) {
    const s = Math.min(sec, 4 * 3600); if (s < 60) return 0; const v = Math.floor(this.perMin() / 60 * s * (this.has('night') ? 0.6 : 0.3)); if (v < 1) return 0; this.cash += v; this.c.earned += v; return v;
  }
}
export function dirOf(a, b) { return b[0] > a[0] ? 0 : b[0] < a[0] ? 2 : b[1] > a[1] ? 1 : 3; }
export const ORDER_NAMES = ['Harbor Hardware', 'Northline Rail', 'Bluepeak Tools', 'Cedar & Sons', 'Orbit Supply', 'Metro Works', 'Sunrise Motors', 'Pine Street School', 'Tidewater Shipyard', 'Granite Builders', 'Lumen Labs', 'Redwood Robotics'];
