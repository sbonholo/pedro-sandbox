// Draws an arena: every piece the match simulates gets its meshes here, built from the same outlines the physics
// uses, so what you see is exactly what you stand on. Also the lights, shadows, fog and reflections of each theme.
import * as THREE from '../three.js';
import { THEMES, makeMaterials, makeEnvironment } from './materials.js';
import { outlineOf, slab, band, gearOutline, mbox, mcyl, place, mergeGeometries, toPlain } from './geo.js';
import { Deck, Sweeper, Pusher, Jet, Presser, Block, Fallers } from '../sim/pieces.js';
import { buildScenery } from './scenery.js';

const C = new THREE.Color(), V = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(1, 1, 1);
const RED = [3.2, 0.25, 0.12], AMBER = [2.6, 1.3, 0.15], GREEN = [0.3, 2.6, 0.7], WHITE = [1.6, 1.6, 1.6];

export class ArenaView {
  constructor(scene, M, T, Q, renderer) {
    this.scene = scene; this.M = M; this.Q = Q; this.T = T;
    const A = M.arena, th = this.th = THEMES[A.theme];
    this.root = new THREE.Group(); scene.add(this.root);
    this.mats = makeMaterials(T, A.theme, Q);
    this.env = makeEnvironment(renderer, A.theme);
    scene.environment = this.env.texture; scene.environmentIntensity = th.envK || 1;
    scene.fog = new THREE.FogExp2(th.fog[0], th.fog[1]);
    scene.background = new THREE.Color(th.fog[0]);
    renderer.toneMappingExposure = th.exposure;
    this.course = M.mode === 'speed';

    const sun = this.sun = new THREE.DirectionalLight(th.sun.color, th.sun.power);
    this.sunDir = new THREE.Vector3(...th.sun.dir).normalize();
    this.center = new THREE.Vector3(A.cam.c[0], this.course ? 0 : A.cam.c[1], this.course ? 0 : A.cam.c[2]);
    sun.position.copy(this.center).addScaledVector(this.sunDir, 140); sun.target.position.copy(this.center);
    if (Q.shadow) {
      sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
      const r = this.course ? 38 : A.size + 6, c = sun.shadow.camera;
      c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 20; c.far = 320; c.updateProjectionMatrix();
      sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.5;
      this.shadowR = r;
    }
    this.hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]);
    this.root.add(sun, sun.target, this.hemi);

    this.items = []; this.belts = []; this.byPiece = new Map();
    this.beltTex = {};
    for (const p of M.pieces) {
      if (p instanceof Deck) this.deck(p); else if (p instanceof Sweeper) this.sweeper(p); else if (p instanceof Pusher) this.pusher(p); else if (p instanceof Jet) this.jet(p);
      else if (p instanceof Presser) this.presser(p); else if (p instanceof Block) this.block(p); else if (p instanceof Fallers) this.fallers(p);
    }
    this.scenery = buildScenery(this, A, T, Q);
    this.time = 0;
  }

  add(o, parent) { (parent || this.root).add(o); return o; }
  mesh(geo, mat, cast = true, recv = true, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast && !!this.Q.shadow; m.receiveShadow = recv && !!this.Q.shadow; return this.add(m, parent); }

  // ------------------------------------------------------------------------------------------------ floors
  deck(d) {
    const s = d.solid, v = s.vis, Mt = this.mats, th = this.th, poly = outlineOf(s), g = new THREE.Group(); g.matrixAutoUpdate = false;
    const glass = v.mat === 'glass';
    let base = glass ? Mt.deck.glass : Mt.deck[v.mat] || Mt.deck.floor;
    if (v.rest && Mt.deck.rest) base = Mt.deck.rest;
    const top = base.clone();
    if (v.alt && !glass && top.color) top.color.multiplyScalar(0.9);
    const trim = v.mat === 'elev' || v.finish || v.mat === 'belt' ? Mt.hazard : glass ? Mt.trimGlass : v.mat === 'lily' ? Mt.accent : Mt.trim;
    const main = this.mesh(slab(poly, s.hy, glass ? 0.04 : 0.08), [top, trim], !glass, true, g);
    const span = s.kind === 'box' ? Math.min(s.hx, s.hz) : s.r * 0.7;
    let strip = null;
    if (span > 0.9 && v.mat !== 'belt') strip = this.add(new THREE.Mesh(band(poly, 0.2, 0.31, s.hy + 0.014), new THREE.MeshBasicMaterial({ color: 0xffffff })), g);
    const it = { type: 'deck', d, g, top, strip, main, wob: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.6, base: glass ? null : top.emissive.clone(), baseI: top.emissiveIntensity, glass };
    // what hangs underneath
    const under = [];
    const tid = this.M.arena.theme;
    if (s.hy <= 0.75 && !this.Q.lite && !v.plank && !v.tunnel) under.push(slab(insetSafe(poly, 0.45), 0.22, 0.03, -s.hy));
    if (v.teeth) { this.mesh(slab(gearOutline(s.r + 0.55, s.r - 0.3, v.teeth), 0.3, 0.05, s.hy - 0.18), Mt.steel, true, true, g); under.push(mcyl(1.5, 1.5, 26, 16).translate(0, -s.hy - 13, 0)); }
    if (v.mat === 'elev') under.push(mcyl(0.45, 0.45, 24, 12).translate(0, -s.hy - 12, 0));
    if (tid === 'skyline' && !v.plank && s.r > 1.5) { const r = (s.kind === 'box' ? Math.min(s.hx, s.hz) : s.r) * 0.5; under.push(mcyl(r, r * 0.35, 1.5, 14).translate(0, -s.hy - 1.2, 0)); it.glow = this.add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.33, 16).rotateX(Math.PI / 2).translate(0, -s.hy - 1.96, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.3, 3) })), g); }
    if ((tid === 'industrial' && !d.motion && !v.teeth && s.hy < 0.6) || v.mat === 'tower' || v.mat === 'disc' && tid === 'aqua') under.push(mcyl(0.35, 0.35, 26, 8).translate(0, -s.hy - 13.2, 0));
    if (under.length) this.mesh(under.length > 1 ? mergeGeometries(under.map((u) => u.toNonIndexed ? toPlain(u) : u)) : under[0], Mt.under, false, false, g);
    if (v.mat === 'lily') this.mesh(new THREE.TorusGeometry(s.r, 0.24, 8, 28).rotateX(Math.PI / 2).translate(0, -0.1, 0), Mt.accent, true, false, g);
    if (v.tunnel) {
      const len = s.hz * 2, arch = new THREE.CylinderGeometry(s.hx + 0.1, s.hx + 0.1, len, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      const am = Mt.deck.glass.clone(); am.side = THREE.DoubleSide; am.opacity = 0.2; this.add(new THREE.Mesh(arch, am), g).position.y = s.hy;
      const ribs = []; for (let z = -s.hz + 0.2; z <= s.hz; z += 3.05) ribs.push(new THREE.TorusGeometry(s.hx + 0.1, 0.07, 6, 18, Math.PI).translate(0, s.hy, z));
      this.mesh(mergeGeometries(ribs), Mt.alu, true, false, g);
    }
    if (v.finish) {
      const posts = mergeGeometries([mbox(0.4, 5, 0.4).translate(-s.hx + 0.3, s.hy + 2.5, 0), mbox(0.4, 5, 0.4).translate(s.hx - 0.3, s.hy + 2.5, 0), mbox(s.hx * 2, 0.5, 0.5).translate(0, s.hy + 5, 0)]);
      this.mesh(posts, Mt.alu, true, false, g);
      this.add(new THREE.Mesh(new THREE.PlaneGeometry(s.hx * 2 - 1, 1.1).translate(0, s.hy + 4.1, 0), new THREE.MeshBasicMaterial({ map: checker(), side: THREE.DoubleSide })), g);
    }
    if (d.checkpoint && !v.start) { it.flag = this.add(new THREE.Mesh(mbox(0.16, 1.5, 0.16).translate(-s.hx + 0.35, s.hy + 0.75, -s.hz + 0.35), new THREE.MeshBasicMaterial({ color: 0x888888 })), g); }
    if (d.belt) { const k = d.belt > 0 ? 'p' : 'n'; if (!this.beltTex[k]) { const b = this.T.belt; this.beltTex[k] = { map: b.map.clone(), normalMap: b.normalMap && b.normalMap.clone(), orm: b.orm.clone(), size: b.size }; } const bt = this.beltTex[k]; top.map = bt.map; if (top.normalMap) top.normalMap = bt.normalMap; top.roughnessMap = top.metalnessMap = top.aoMap = bt.orm; this.belts.push({ d, bt }); }
    this.add(g); this.items.push(it); this.byPiece.set(d, it);
    return it;
  }

  sweeper(p) {
    const Mt = this.mats;
    if (!p.hub.vis.tower) {
      const h = p.hub, g = new THREE.Group(); g.matrixAutoUpdate = false;
      const geo = mergeGeometries([mcyl(p.hubR, p.hubR * 1.12, h.hy * 2, 20), mcyl(p.hubR * 1.35, p.hubR * 1.45, 0.22, 20).translate(0, -h.hy + 0.11, 0), mcyl(p.hubR * 0.8, p.hubR * 1.0, 0.18, 20).translate(0, h.hy + 0.09, 0)].map(toPlain));
      this.mesh(geo, Mt.steel, true, true, g);
      this.mesh(mcyl(p.hubR * 1.02, p.hubR * 1.02, 0.3, 20, true).translate(0, h.hy - 0.45, 0), Mt.hazard, false, false, g);
      this.add(g); this.items.push({ type: 'solid', s: h, g });
    }
    for (const b of p.bars) {
      const g = new THREE.Group(); g.matrixAutoUpdate = false;
      const pad = new THREE.CylinderGeometry(0.29, 0.29, b.len - 0.5, 14).rotateZ(Math.PI / 2);
      this.mesh(pad, b.hi ? Mt.barHi : Mt.barLo, true, false, g);
      const caps = mergeGeometries([new THREE.CylinderGeometry(0.33, 0.33, 0.28, 14).rotateZ(Math.PI / 2).translate(b.len / 2 - 0.14, 0, 0), new THREE.CylinderGeometry(0.33, 0.33, 0.28, 14).rotateZ(Math.PI / 2).translate(-b.len / 2 + 0.14, 0, 0), new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14).rotateZ(Math.PI / 2), new THREE.CylinderGeometry(0.11, 0.11, p.inner + 0.3, 8).rotateZ(Math.PI / 2).translate(-b.len / 2 - p.inner / 2, 0, 0)]);
      this.mesh(caps, Mt.barCap, true, false, g);
      this.add(g); this.items.push({ type: 'bar', s: b.s, g, b, grow: b.on ? 1 : 0 });
    }
  }

  pusher(p) {
    const s = p.wall, g = new THREE.Group(); g.matrixAutoUpdate = false;
    this.mesh(mbox(s.hx * 2, s.hy * 2, s.hz * 2), this.mats.hazard, true, true, g);
    this.mesh(mbox(s.hx * 2 + 0.1, 0.12, s.hz * 2 + 0.1).translate(0, s.hy, 0), this.mats.steel, false, false, g);
    this.add(g); this.items.push({ type: 'solid', s, g });
  }

  jet(p) {
    const g = new THREE.Group(), up = p.dir[1] > 0.9, Mt = this.mats;
    const ring = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.72, p.r * 0.86, 28).rotateX(-Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ color: 0x333333 }));
    g.add(ring);
    if (up) this.mesh(mergeGeometries([new THREE.TorusGeometry(p.r * 0.38, 0.09, 6, 20).rotateX(Math.PI / 2).translate(0, 0.05, 0), new THREE.CircleGeometry(p.r * 0.36, 20).rotateX(-Math.PI / 2).translate(0, 0.03, 0)].map(toPlain)), Mt.dark, false, false, g);
    else { const n = this.mesh(mbox(0.7, 0.9, 0.5).translate(0, 0.45, 0), Mt.dark, true, false, g); n.rotation.y = Math.atan2(p.dir[0], p.dir[2]); ring.visible = false; const arrow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.2).rotateX(-Math.PI / 2).translate(0, 0.02, 2.6), new THREE.MeshBasicMaterial({ map: chevrons(), transparent: true, depthWrite: false, color: 0xffffff })); arrow.rotation.y = Math.atan2(p.dir[0], p.dir[2]); g.add(arrow); ring.userData.arrow = arrow; }
    this.add(g); this.items.push({ type: 'jet', p, g, ring, emit: 0 });
  }

  presser(p) {
    const s = p.head, Mt = this.mats, g = new THREE.Group(); g.matrixAutoUpdate = false;
    this.mesh(mbox(s.hx * 2, s.hy * 2, s.hz * 2), Mt.steel, true, true, g);
    this.mesh(mbox(s.hx * 2 + 0.06, 0.34, s.hz * 2 + 0.06).translate(0, -s.hy + 0.2, 0), Mt.hazard, false, false, g);
    this.add(g);
    const st = new THREE.Group(); st.position.set(p.pos[0], p.pos[1], p.pos[2]);
    const H = p.lift + 2.6, frame = mergeGeometries([mbox(0.4, H, 0.4).translate(-s.hx - 0.5, H / 2, 0), mbox(0.4, H, 0.4).translate(s.hx + 0.5, H / 2, 0), mbox(s.hx * 2 + 1.6, 0.6, 0.8).translate(0, H, 0)]);
    this.mesh(frame, Mt.dark, true, false, st);
    const rod = this.mesh(mcyl(0.3, 0.3, 1, 12).translate(0, 0.5, 0), Mt.steel, true, false, st);
    const mark = new THREE.Mesh(band(outlineOf({ kind: 'box', hx: s.hx + 0.25, hz: s.hz + 0.25 }), 0, 0.3, 0.02), new THREE.MeshBasicMaterial({ color: 0x777777 })); st.add(mark);
    this.add(st); this.items.push({ type: 'press', p, s, g, st, rod, mark, H });
  }

  block(p) {
    const s = p.solid, v = s.vis, Mt = this.mats, g = new THREE.Group(); g.matrixAutoUpdate = false;
    if (v.kind === 'tower') {
      const body = mcyl(s.r, s.r, s.hy * 2, 40);
      this.mesh(body, Mt.steel, true, true, g);
      const rings = [], strips = [];
      for (let y = -s.hy + 2; y < s.hy; y += 6.5) rings.push(mcyl(s.r + 0.35, s.r + 0.35, 0.7, 40).translate(0, y, 0));
      this.mesh(mergeGeometries(rings.map(toPlain)), Mt.dark, false, true, g);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; strips.push(new THREE.PlaneGeometry(0.5, s.hy * 2).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * (s.r + 0.02), 0, Math.sin(a) * (s.r + 0.02))); }
      const sm = new THREE.Mesh(mergeGeometries(strips), new THREE.MeshBasicMaterial({ color: new THREE.Color(...this.th.strip).multiplyScalar(1.1) })); g.add(sm);
    } else if (v.kind === 'hurdle') {
      this.mesh(mbox(s.hx * 2, s.hy * 2, s.hz * 2), Mt.hazard, true, true, g);
      this.mesh(mbox(s.hx * 2 + 0.08, 0.1, s.hz * 2 + 0.12).translate(0, s.hy, 0), Mt.barLo, false, false, g);
    } else if (v.kind === 'beam') {
      this.mesh(new THREE.CylinderGeometry(s.hy + 0.02, s.hy + 0.02, s.hx * 2 - 0.4, 12).rotateZ(Math.PI / 2), Mt.barHi, true, false, g);
      const y0 = -s.hy - 1.2; this.mesh(mergeGeometries([mbox(0.3, 2.2, 0.3).translate(-s.hx + 0.15, y0 + 1.1 - 0.0, 0), mbox(0.3, 2.2, 0.3).translate(s.hx - 0.15, y0 + 1.1, 0)]), Mt.alu, true, false, g);
    } else this.mesh(mbox(s.hx * 2, s.hy * 2, s.hz * 2), Mt.dark, true, true, g);
    place(g, s, 1);
    this.add(g); this.items.push({ type: 'block', p, s, g });
  }

  fallers(p) {
    const n = 26, Mt = this.mats;
    this.crates = new THREE.InstancedMesh(mbox(1.7, 1.7, 1.7), [Mt.crate, Mt.crate, Mt.hazard, Mt.crate, Mt.crate, Mt.crate], n); this.crates.castShadow = !!this.Q.shadow; this.crates.frustumCulled = false; this.crates.count = 0;
    this.rings = []; this.fall = p;
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.25, 0.1), transparent: true, depthWrite: false }));
      const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a10, transparent: true, opacity: 0.25, depthWrite: false }));
      g.add(ring, fill); g.visible = false; this.root.add(g); this.rings.push({ g, ring, fill });
    }
    this.root.add(this.crates);
  }

  // ------------------------------------------------------------------------------------------------ every frame
  update(k, dt, fx, focus) {
    const M = this.M, t = this.time += dt, th = this.th;
    for (const it of this.items) {
      if (it.type === 'deck') {
        const d = it.d, s = d.solid;
        if (d.state === 'gone' && d.drop > 55) { it.g.visible = false; continue; }
        it.g.visible = true;
        place(it.g, s, k);
        const e = it.g.matrix.elements;
        let col = th.strip, pulse = 1, glowC = null, glowI = 0;
        if (d.state === 'warn') {
          const left = d.timer, f = left < 1 ? 16 : left < 2.2 ? 9 : 4.5; pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * f));
          col = RED; glowC = 0xff2200; glowI = 0.12 + 0.3 * pulse;
          if (left < 0.7) { e[12] += Math.sin(t * 61 + it.wob) * 0.035; e[14] += Math.cos(t * 53 + it.wob) * 0.035; }
        } else if (d.state === 'gone') { M4.makeRotationAxis(V.set(Math.cos(it.wob), 0, Math.sin(it.wob)), Math.min(1.2, d.drop * 0.04) * (it.spin > 0 ? 1 : -1)); const px = e[12], py = e[13], pz = e[14]; it.g.matrix.multiply(M4); e[12] = px; e[13] = py; e[14] = pz; col = RED; pulse = 0.3; } else if (d.safe) { col = GREEN; glowC = 0x00ff66; glowI = 0.22 + 0.1 * Math.sin(t * 5); pulse = 1.2; } else if (d.tiltWarn) { col = AMBER; pulse = 0.6 + 0.4 * Math.sin(t * 10); glowC = 0xff8800; glowI = 0.14; } else if (d.cracked) { col = RED; }
        if (it.strip) it.strip.material.color.setRGB(col[0] * pulse, col[1] * pulse, col[2] * pulse);
        if (!it.glass) { if (glowC != null) { it.top.emissive.setHex(glowC); it.top.emissiveIntensity = glowI; it.lit = true; } else if (it.lit) { it.top.emissive.copy(it.base); it.top.emissiveIntensity = it.baseI; it.lit = false; } } else it.top.opacity = d.state === 'warn' ? 0.34 + 0.3 * pulse : 0.34, it.top.color.setHex(d.state === 'warn' ? 0xff6a4a : d.safe ? 0x66ffaa : th.glass);
        if (it.flag) it.flag.material.color.setHex(M.players[0].cp >= d.checkpoint ? 0x30ff80 : 0x777777);
      } else if (it.type === 'bar') {
        const on = it.b.on && it.s.on; it.grow += ((on ? 1 : 0) - it.grow) * Math.min(1, dt * 6);
        if (it.grow < 0.02) { it.g.visible = false; continue; }
        it.g.visible = true; place(it.g, it.s, k);
        if (it.grow < 0.98) { const e = it.g.matrix.elements, g = it.grow; e[4] *= g; e[5] *= g; e[6] *= g; e[8] *= g; e[9] *= g; e[10] *= g; }
      } else if (it.type === 'solid') { it.g.visible = it.s.on || it.s.p[1] > M.arena.killY - 30; place(it.g, it.s, k); } else if (it.type === 'block') { it.g.visible = it.s.on; } else if (it.type === 'press') {
        place(it.g, it.s, k); const p = it.p; it.g.visible = it.st.visible = p.active;
        const top = it.s.p[1] + it.s.hy - p.pos[1]; it.rod.position.y = top; it.rod.scale.y = Math.max(0.05, it.H - top);
        const w = p.stage === 'warn' ? 0.5 + 0.5 * Math.sin(t * 22) : p.stage === 'down' || p.stage === 'slam' ? 1 : 0;
        it.mark.material.color.setRGB(0.3 + 3 * w, 0.3 - 0.1 * w, 0.3 - 0.2 * w);
        if (p.stage === 'warn') it.g.matrix.elements[12] += Math.sin(t * 70) * 0.03;
      } else if (it.type === 'jet') {
        const p = it.p; it.g.visible = p.active; it.g.position.set(p.pos[0], p.pos[1], p.pos[2]);
        const lv = p.level, c = it.ring.material.color, arrow = it.ring.userData.arrow;
        if (lv >= 2) c.setRGB(2.5, 2.5, 2.5); else if (lv > 0) { const b = 0.5 + 0.5 * Math.sin(t * (8 + lv * 14)); c.setRGB(0.4 + 2.6 * b, 0.3 + 1.0 * b, 0.1); } else c.setRGB(0.28, 0.28, 0.3);
        if (arrow) { arrow.material.opacity = lv >= 2 ? 1 : lv > 0 ? 0.35 + 0.5 * Math.sin(t * 16) ** 2 : 0.16; arrow.material.color.copy(lv > 0 ? c : C.setRGB(1, 1, 1)); }
        if (p.blast && fx) { it.emit += dt * (p.kind === 'geyser' ? 90 : 70); while (it.emit > 1) { it.emit--; fx.jet(p); } }
      }
    }
    for (const b of this.belts) { const sp = b.d.belt * M.rate; b.bt.map.offset.y -= sp * dt / b.bt.size * 0.5; if (b.bt.normalMap) b.bt.normalMap.offset.y = b.bt.map.offset.y; b.bt.orm.offset.y = b.bt.map.offset.y; }
    if (this.fall) {
      const drops = this.fall.drops; let n = 0;
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i], d = drops[i];
        if (!d) { r.g.visible = false; continue; }
        const u = 1 - Math.max(0, d.t / d.dur);
        r.g.visible = true; r.g.position.set(d.x, d.y + 0.03, d.z); r.ring.scale.setScalar(d.r); r.fill.scale.setScalar(d.r * u); r.fill.material.opacity = 0.18 + 0.3 * u; r.ring.material.opacity = 0.6 + 0.4 * Math.sin(t * (6 + u * 20));
        const h = (1 - u) * (1 - u) * 60 + 0.85; M4.makeRotationFromEuler(E.set(d.id * 1.3 + t * 1.5, d.id * 0.7 + t, 0)); M4.setPosition(d.x, d.y + h, d.z); this.crates.setMatrixAt(n++, M4);
      }
      this.crates.count = n; this.crates.instanceMatrix.needsUpdate = true;
    }
    if (this.course && this.Q.shadow && focus) { const r = this.shadowR, step = r * 2 / this.Q.shadow * 4; V.set(Math.round(focus.x / step) * step, 0, Math.round(focus.z / step) * step); this.sun.target.position.copy(V); this.sun.position.copy(V).addScaledVector(this.sunDir, 140); }
    if (this.scenery.update) this.scenery.update(t, dt, k, focus);
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.userData.own) for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k]) m[k].dispose(); m.dispose(); }); });
    for (const k in this.beltTex) for (const n of ['map', 'normalMap', 'orm']) if (this.beltTex[k][n]) this.beltTex[k][n].dispose();
    if (this.sun.shadow.map) this.sun.shadow.map.dispose();
    this.env.dispose(); this.scene.environment = null;
  }
}

const E = new THREE.Euler();
function insetSafe(poly, d) { let r = 1e9; for (const p of poly) r = Math.min(r, Math.hypot(p[0], p[1])); const k = Math.max(0.3, 1 - d / Math.max(r, 0.5)); return poly.map((p) => [p[0] * k, p[1] * k]); }
let chk = null, chv = null;
function checker() { if (chk) return chk; const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#f4f4f4' : '#111'; g.fillRect(x * 8, y * 8, 8, 8); } chk = new THREE.CanvasTexture(c); chk.colorSpace = THREE.SRGBColorSpace; chk.magFilter = THREE.NearestFilter; return chk; }
function chevrons() { if (chv) return chv; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 4; i++) { const y = 232 - i * 62; g.globalAlpha = 1 - i * 0.2; g.beginPath(); g.moveTo(10, y); g.lineTo(32, y - 24); g.lineTo(54, y); g.stroke(); } chv = new THREE.CanvasTexture(c); chv.colorSpace = THREE.SRGBColorSpace; return chv; }
