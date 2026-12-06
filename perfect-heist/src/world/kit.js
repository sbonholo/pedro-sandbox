// Building kit: rooms, walls with door openings, colliders, tweens, and every reusable prop
// (columns, statues, display cases, framed paintings, chandeliers, plants, furniture).
import * as THREE from '../three.js';
import * as T from '../core/textures.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Box whose UVs follow its real size, so textures keep one scale everywhere.
export function boxGeo(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return g;
}

export class Kit {
  constructor(mats) {
    this.m = mats; this.root = new THREE.Group(); this.rooms = {}; this.colliders = []; this.interactables = []; this.tweens = []; this.updaters = [];
    this.lights = []; this.hideSpots = []; this.rugs = []; this.doorsG = new THREE.Group(); this.doorsG.name = 'doors'; this.root.add(this.doorsG); this.disposables = []; this.room = null; this.g = this.root;
  }
  // ----- basics -----
  add(mesh, { cast = false, receive = true } = {}) { mesh.castShadow = cast; mesh.receiveShadow = receive; this.g.add(mesh); return mesh; }
  mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz; (o.parent || this.g).add(me); me.castShadow = !!o.cast; me.receiveShadow = o.receive !== false; return me; }
  box(w, h, d, mat, x, y, z, o = {}) { const me = this.mesh(boxGeo(w, h, d, o.tile || 2), mat, x, y, z, o); if (o.collide) this.collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2); return me; }
  cyl(rt, rb, h, mat, x, y, z, o = {}) { return this.mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24), mat, x, y, z, o); }
  group(x = 0, y = 0, z = 0, ry = 0, isStatic = false) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.userData.static = isStatic; this.g.add(g); return g; }
  sgroup(x, y, z, ry) { return this.group(x, y, z, ry, true); }
  dyn(o) { o.userData.dyn = true; return o; }
  // Doors live outside the rooms so they stay drawn when the room behind them is culled.
  door(fn) { return this.into(this.doorsG, fn); }
  // Merge the plain meshes inside one moving group (a gate's bars, a vault door's studs) by material.
  fuse(group) {
    group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), buckets = new Map(), mt = new THREE.Matrix4();
    group.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.it || o.userData.dyn || o.parent !== group || !o.geometry.index || o.material.transparent || o.children.length) return; if (!buckets.has(o.material.uuid)) buckets.set(o.material.uuid, []); buckets.get(o.material.uuid).push(o); });
    for (const list of buckets.values()) { if (list.length < 3) continue; const geos = list.map((o) => { const g = o.geometry.clone(); g.applyMatrix4(mt.multiplyMatrices(inv, o.matrixWorld)); return g; }); const merged = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); if (!merged) continue; for (const o of list) o.removeFromParent(); const me = new THREE.Mesh(merged, list[0].material); me.castShadow = list.some((o) => o.castShadow); me.receiveShadow = true; group.add(me); }
  }
  // Fuse every static mesh that shares a material into one mesh per room. Cuts draw calls by roughly ten times.
  mergeStatic() {
    this.root.updateMatrixWorld(true); let before = 0, after = 0;
    for (const room of Object.values(this.rooms)) {
      const rg = room.group, buckets = new Map();
      rg.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.userData.it || o.userData.dyn || o.renderOrder || !o.geometry.index) return; const mat = o.material; if (Array.isArray(mat) || mat.transparent) return;
        for (let p = o.parent; p !== rg; p = p.parent) if (!p || !p.userData.static) return; const a = o.geometry.attributes; if (!a.normal || !a.uv) return;
        const key = mat.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : ''); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o);
      });
      for (const list of buckets.values()) {
        if (list.length < 2) continue; const geos = list.map((o) => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n); return g; });
        const merged = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); if (!merged) continue; before += list.length; after++;
        for (const o of list) o.removeFromParent(); const me = new THREE.Mesh(merged, list[0].material); me.castShadow = list[0].castShadow; me.receiveShadow = list[0].receiveShadow; rg.add(me);
      }
    }
    return [before, after];
  }
  into(g, fn) { const prev = this.g; this.g = g; const r = fn(); this.g = prev; return r; }
  collide(x0, x1, z0, z1, y0 = 0, y1 = 3, vh = null) { const c = { x0, x1, z0, z1, y0, y1, vh: vh ?? y1, on: true }; this.colliders.push(c); return c; }
  collideCircle(cx, cz, r, y1 = 3) { const c = { cx, cz, r, x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, y0: 0, y1, vh: y1, on: true }; this.colliders.push(c); return c; }
  interact(obj, def) { const it = { obj, enabled: true, ...def }; obj.traverse((o) => { o.userData.it = it; }); this.interactables.push(it); return it; }
  tween(dur, fn, done) { const tw = { t: 0, dur, fn, done }; this.tweens.push(tw); return tw; }
  update(dt, time) {
    for (let i = this.tweens.length - 1; i >= 0; i--) { const tw = this.tweens[i]; tw.t = Math.min(1, tw.t + dt / tw.dur); const e = tw.t < 0.5 ? 2 * tw.t * tw.t : 1 - Math.pow(-2 * tw.t + 2, 2) / 2; tw.fn(e, tw.t); if (tw.t >= 1) { this.tweens.splice(i, 1); tw.done?.(); } }
    for (const u of this.updaters) u(dt, time);
  }
  light(def) { def.room = this.room.id; this.lights.push(def); return def; }
  hide(x0, x1, z0, z1) { this.hideSpots.push({ x0, x1, z0, z1 }); }

  // ----- rooms -----
  beginRoom(id, name, x0, x1, z0, z1, h, opt = {}) {
    const g = new THREE.Group(); g.name = id; this.root.add(g);
    this.room = this.rooms[id] = { id, name, x0, x1, z0, z1, h, group: g, surface: opt.surface || 'marble', reverb: opt.reverb ?? 0.4, tone: opt.tone ?? 400, lightLevel: opt.lightLevel ?? 0.7, env: opt.env ?? 0.5, neighbors: opt.neighbors || [], cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
    this.g = g; return this.room;
  }
  floor(mat, tile = 4) { const r = this.room; const w = r.x1 - r.x0, d = r.z1 - r.z0; const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile); this.mesh(g, mat, r.cx, 0, r.cz, { rx: -Math.PI / 2 }); }
  ceiling(mat, tile = 3, y = null) { const r = this.room; const w = r.x1 - r.x0, d = r.z1 - r.z0; const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile); return this.mesh(g, mat, r.cx, y ?? r.h, r.cz, { rx: Math.PI / 2, receive: false }); }
  // side: 'n' (z0), 's' (z1), 'w' (x0), 'e' (x1). Openings: [{ at, w, h }] where `at` is the coordinate along the wall.
  wall(side, mat, openings = [], o = {}) {
    const r = this.room, th = 0.2, horiz = side === 'n' || side === 's';
    const a0 = horiz ? r.x0 : r.z0, a1 = horiz ? r.x1 : r.z1; const fixed = side === 'n' ? r.z0 + th / 2 : side === 's' ? r.z1 - th / 2 : side === 'w' ? r.x0 + th / 2 : r.x1 - th / 2;
    const inward = side === 'n' ? 1 : side === 's' ? -1 : side === 'w' ? 1 : -1;
    const ops = [...openings].sort((a, b) => a.at - b.at); let cur = a0; const segs = [];
    for (const op of ops) { segs.push([cur, op.at - op.w / 2, 0, r.h]); segs.push([op.at - op.w / 2, op.at + op.w / 2, op.h, r.h]); cur = op.at + op.w / 2; }
    segs.push([cur, a1, 0, r.h]);
    const put = (s0, s1, y0, y1, mm, thick, off, tile = 3) => { const len = s1 - s0, hh = y1 - y0; if (len < 0.01 || hh < 0.01) return; const c = (s0 + s1) / 2, f = fixed + inward * off; if (horiz) this.mesh(boxGeo(len, hh, thick, tile), mm, c, y0 + hh / 2, f); else this.mesh(boxGeo(thick, hh, len, tile), mm, f, y0 + hh / 2, c); };
    for (const [s0, s1, y0, y1] of segs) {
      if (s1 - s0 < 0.01) continue;
      const dadoH = o.dado && y0 === 0 ? o.dadoH || 1.1 : 0;
      if (dadoH) put(s0, s1, 0, dadoH, o.dado, th + 0.06, 0.03, 2);
      put(s0, s1, y0 + dadoH, y1, mat, th, 0);
      if (y0 === 0) {
        if (horiz) this.collide(s0, s1, fixed - th / 2, fixed + th / 2, 0, r.h); else this.collide(fixed - th / 2, fixed + th / 2, s0, s1, 0, r.h);
        put(s0, s1, 0, 0.22, o.trim || this.m.marbleB, th + 0.1, 0.05, 1);
        if (dadoH) put(s0, s1, dadoH, dadoH + 0.07, o.rail || o.trim || this.m.gold, th + 0.12, 0.06, 1);
      }
    }
    if (o.cornice !== false) { put(a0, a1, r.h - 0.3, r.h, o.cornice || this.m.plaster, th + 0.3, 0.15, 1); put(a0, a1, r.h - 0.42, r.h - 0.3, o.corniceTrim || o.cornice || this.m.plaster, th + 0.16, 0.08, 1); }
    // door frames
    for (const op of ops) if (op.frame !== false) {
      const fm = op.frameMat || this.m.marbleB, fw = 0.22, dp = 0.5;
      for (const sgn of [-1, 1]) { const c = op.at + sgn * (op.w / 2 + fw / 2 - 0.02); if (horiz) this.mesh(boxGeo(fw, op.h + 0.1, dp, 1), fm, c, (op.h + 0.1) / 2, fixed + inward * 0.06); else this.mesh(boxGeo(dp, op.h + 0.1, fw, 1), fm, fixed + inward * 0.06, (op.h + 0.1) / 2, c); }
      if (horiz) this.mesh(boxGeo(op.w + fw * 2 + 0.2, 0.28, dp + 0.06, 1), fm, op.at, op.h + 0.2, fixed + inward * 0.08); else this.mesh(boxGeo(dp + 0.06, 0.28, op.w + fw * 2 + 0.2, 1), fm, fixed + inward * 0.08, op.h + 0.2, op.at);
    }
  }
  // Position/rotation for something mounted flat on a wall, `off` metres into the room.
  onWall(side, at, y, off = 0.21) { const r = this.room; if (side === 'n') return { x: at, y, z: r.z0 + off, ry: 0 }; if (side === 's') return { x: at, y, z: r.z1 - off, ry: Math.PI }; if (side === 'w') return { x: r.x0 + off, y, z: at, ry: Math.PI / 2 }; return { x: r.x1 - off, y, z: at, ry: -Math.PI / 2 }; }

  // ----- props -----
  column(x, z, h, r = 0.42, mat = null, o = {}) {
    mat = mat || this.m.marbleW; const g = this.sgroup(x, 0, z);
    this.into(g, () => {
      this.box(r * 3, 0.3, r * 3, o.base || this.m.marbleB, 0, 0.15, 0, { cast: true });
      this.mesh(new THREE.TorusGeometry(r * 1.12, 0.09, 10, 28), mat, 0, 0.4, 0, { rx: Math.PI / 2 });
      const sh = new THREE.CylinderGeometry(r * 0.86, r, h - 1.3, 40, 12); const p = sh.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 10)), 0.6); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      sh.computeVertexNormals(); this.mesh(sh, mat, 0, 0.45 + (h - 1.3) / 2, 0, { cast: true });
      const top = h - 0.85;
      this.mesh(new THREE.TorusGeometry(r * 0.92, 0.07, 10, 28), o.accent || mat, 0, top, 0, { rx: Math.PI / 2 });
      this.cyl(r * 1.35, r * 0.88, 0.5, o.accent || mat, 0, top + 0.3, 0, { seg: 28 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; this.mesh(new THREE.TorusGeometry(0.11, 0.05, 8, 14), o.accent || mat, Math.cos(a) * r * 1.3, top + 0.42, Math.sin(a) * r * 1.3, { ry: -a }); }
      this.box(r * 3.1, 0.3, r * 3.1, mat, 0, h - 0.15, 0);
    });
    this.collideCircle(x, z, r * 1.25, h); return g;
  }
  plinth(x, z, w, h, d, mat = null) { mat = mat || this.m.marbleB; this.box(w + 0.16, 0.14, d + 0.16, mat, x, 0.07, z); this.box(w, h - 0.26, d, mat, x, 0.14 + (h - 0.26) / 2, z, { cast: true }); this.box(w + 0.12, 0.12, d + 0.12, mat, x, h - 0.06, z); return this.collide(x - w / 2 - 0.08, x + w / 2 + 0.08, z - d / 2 - 0.08, z + d / 2 + 0.08, 0, h); }

  // A robed marble figure, built from lathe profiles. Faces +z, right arm raised forward holding a lamp.
  muse(parent, mat, variant = 0) {
    const g = new THREE.Group(); parent.add(g); const P = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
    const robe = new THREE.LatheGeometry(P([[0.34, 0], [0.36, 0.05], [0.3, 0.5], [0.24, 0.95], [0.26, 1.1], [0.22, 1.32], [0.1, 1.45], [0, 1.46]]), 28); const rp = robe.attributes.position;
    for (let i = 0; i < rp.count; i++) { const a = Math.atan2(rp.getZ(i), rp.getX(i)), y = rp.getY(i); const k = 1 + 0.07 * Math.sin(a * 9 + y * 3) * Math.max(0, 1 - y / 1.2); rp.setX(i, rp.getX(i) * k); rp.setZ(i, rp.getZ(i) * k); }
    robe.computeVertexNormals(); const body = new THREE.Mesh(robe, mat); body.castShadow = true; g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.14, 12), mat); neck.position.y = 1.5; g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), mat); head.scale.set(0.92, 1.12, 1); head.position.y = 1.66; head.castShadow = true; g.add(head);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 8), mat); nose.position.set(0, 1.65, 0.125); nose.rotation.x = Math.PI / 2; g.add(nose);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat); hair.position.set(0, 1.68, -0.02); g.add(hair);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat); bun.position.set(0, 1.72, -0.13); g.add(bun);
    const arm = (sx, ax, len) => { const a = new THREE.Group(); a.position.set(sx * 0.2, 1.36, 0); a.rotation.x = ax; a.rotation.z = sx * 0.12; const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, len, 6, 10), mat); up.position.y = -len / 2 - 0.03; up.castShadow = true; a.add(up); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat); hand.position.y = -len - 0.1; a.add(hand); g.add(a); return a; };
    const ra = arm(-1, -1.35 - variant * 0.08, 0.5); arm(1, -0.15, 0.48);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), this.m.emWarm); lamp.position.set(0, -0.72, 0); ra.add(lamp);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 24), mat); sash.position.y = 1.02; sash.rotation.x = Math.PI / 2 + 0.25; g.add(sash);
    return g;
  }
  lion(x, z, mat) {
    const g = this.sgroup(x, 0, z); const S = (r, sx, sy, sz, px, py, pz) => { const me = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); me.scale.set(sx, sy, sz); me.position.set(px, py, pz); me.castShadow = true; g.add(me); return me; };
    S(0.5, 1.7, 0.85, 1, 0, 0.42, 0); S(0.42, 1, 1, 1, 0.75, 0.62, 0); S(0.3, 1, 0.95, 0.95, 1.05, 0.78, 0); S(0.14, 1.4, 0.8, 1, 1.32, 0.7, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; S(0.16, 1, 1.3, 1, 0.85 + Math.cos(a) * 0.08, 0.72 + Math.sin(a) * 0.3, Math.cos(a * 1) * 0.0 + Math.sin(a + 1.57) * 0.3); }
    for (const s of [-1, 1]) { S(0.1, 0.9, 1, 1, 1.08, 1.06, s * 0.2); S(0.13, 3.2, 0.7, 0.9, 1.15, 0.12, s * 0.3); S(0.2, 1.8, 0.8, 1, -0.5, 0.2, s * 0.42); }
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 8, 20, Math.PI), mat); tail.position.set(-0.9, 0.12, 0.25); tail.rotation.x = Math.PI / 2; g.add(tail);
    return g;
  }
  bust(x, y, z, ry, mat, parent) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || this.g).add(g);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); sh.scale.set(1.2, 0.8, 0.7); sh.castShadow = true; g.add(sh);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 16), mat); base.position.y = -0.04; g.add(base);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12), mat); neck.position.y = 0.26; g.add(neck);
    const head = new THREE.Group(); head.position.y = 0.44; g.add(head);
    const sk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), mat); sk.scale.set(0.9, 1.12, 1); sk.castShadow = true; head.add(sk);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 8), mat); nose.position.set(0, -0.01, 0.13); nose.rotation.x = Math.PI / 2; head.add(nose);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.04), mat); brow.position.set(0, 0.04, 0.11); head.add(brow);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mat); beard.scale.set(1, 1.2, 0.7); beard.position.set(0, -0.11, 0.07); head.add(beard);
    g.userData.head = head; return g;
  }
  urn(x, y, z, mat, s = 1, parent) { const P = [[0.1, 0], [0.16, 0.03], [0.09, 0.1], [0.2, 0.3], [0.3, 0.55], [0.27, 0.78], [0.13, 0.9], [0.12, 1.0], [0.19, 1.06], [0.17, 1.08], [0, 1.08]].map(([r, yy]) => new THREE.Vector2(r * s, yy * s)); const me = new THREE.Mesh(new THREE.LatheGeometry(P, 28), mat); me.position.set(x, y, z); me.castShadow = true; (parent || this.g).add(me); return me; }

  displayCase(x, z, w = 1, d = 1, o = {}) {
    const baseH = o.baseH ?? 0.95, glassH = o.glassH ?? 0.8, m = this.m, g = this.sgroup(x, 0, z);
    this.into(g, () => {
      this.box(w, baseH, d, o.base || m.woodDark, 0, baseH / 2, 0, { cast: true, tile: 1 });
      this.box(w + 0.06, 0.05, d + 0.06, m.brass, 0, baseH, 0); this.box(w - 0.1, 0.04, d - 0.1, o.cloth || m.velvet, 0, baseH + 0.045, 0, { tile: 0.5 });
      const gl = this.mesh(new THREE.BoxGeometry(w - 0.04, glassH, d - 0.04), m.glass, 0, baseH + 0.05 + glassH / 2, 0, { receive: false }); gl.renderOrder = 2; g.userData.glass = gl;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.025, glassH, 0.025, m.brass, sx * (w / 2 - 0.02), baseH + 0.05 + glassH / 2, sz * (d / 2 - 0.02));
      const top = this.dyn(this.box(w, 0.03, d, m.brass, 0, baseH + 0.06 + glassH, 0)); g.userData.top = top;
    });
    g.userData.surfaceY = baseH + 0.07; this.collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, baseH + glassH, baseH + 0.05); return g;
  }
  // Framed painting on a wall. Returns the group (origin at the picture centre, facing into the room).
  painting(side, at, y, w, h, canvasTex, o = {}) {
    const p = this.onWall(side, at, y, 0.22), m = this.m, g = this.sgroup(p.x, p.y, p.z, p.ry); const fw = o.fw ?? 0.13;
    if (canvasTex && !(canvasTex instanceof THREE.Texture)) { const c = canvasTex; canvasTex = new THREE.CanvasTexture(c); canvasTex.colorSpace = THREE.SRGBColorSpace; canvasTex.anisotropy = 8; this.disposables.push(canvasTex); }
    this.into(g, () => {
      const cm = new THREE.MeshStandardMaterial({ map: canvasTex, normalMap: m.tx.weave, normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.82 }); this.disposables.push(cm);
      this.mesh(new THREE.PlaneGeometry(w, h), cm, 0, 0, 0.03);
      const fr = o.frame || m.gold;
      for (const [fx, fy, sw, sh] of [[0, h / 2 + fw / 2, w + fw * 2, fw], [0, -h / 2 - fw / 2, w + fw * 2, fw], [-w / 2 - fw / 2, 0, fw, h], [w / 2 + fw / 2, 0, fw, h]]) { this.box(sw, sh, 0.09, fr, fx, fy, 0.03, { cast: true, tile: 0.5 }); this.box(sw * (sw > sh ? 1 : 0.5), sh * (sw > sh ? 0.5 : 1), 0.13, fr, fx, fy, 0.03, { tile: 0.5 }); }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) this.mesh(new THREE.SphereGeometry(fw * 0.5, 10, 8), fr, sx * (w / 2 + fw / 2), sy * (h / 2 + fw / 2), 0.09);
      if (o.lamp !== false) { this.cyl(0.012, 0.012, 0.28, m.brass, 0, h / 2 + fw + 0.14, 0.14, { rx: Math.PI / 2 - 0.5, seg: 8 }); this.cyl(0.035, 0.035, Math.min(0.9, w * 0.6), m.brass, 0, h / 2 + fw + 0.2, 0.28, { rz: Math.PI / 2, seg: 10 }); this.cyl(0.02, 0.02, Math.min(0.8, w * 0.55), m.emWarm, 0, h / 2 + fw + 0.185, 0.28, { rz: Math.PI / 2, seg: 8 }); }
    });
    return g;
  }
  plaque(lines, x, y, z, ry, w = 0.5, h = 0.25, parent) { const t = T.textPlate(lines, { w: 512, h: Math.round(512 * h / w) }); const mat = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, metalness: 0.9, roughness: 0.35 }); this.disposables.push(t.map, t.normalMap, mat); const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), mat); me.position.set(x, y, z); me.rotation.y = ry; (parent || this.g).add(me); return me; }
  bench(x, z, len = 2.2, ry = 0) { const g = this.sgroup(x, 0, z, ry), m = this.m; this.into(g, () => { this.box(len, 0.14, 0.6, m.leather, 0, 0.46, 0, { cast: true, tile: 0.7 }); for (let i = 0; i < 5; i++) for (const sz of [-0.15, 0.15]) this.mesh(new THREE.SphereGeometry(0.02, 8, 6), m.brass, -len / 2 + 0.25 + i * (len - 0.5) / 4, 0.535, sz); this.box(len - 0.1, 0.08, 0.5, m.woodDark, 0, 0.35, 0, { tile: 0.6 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.08, 0.32, 0.08, m.woodDark, sx * (len / 2 - 0.12), 0.16, sz * 0.2, { tile: 0.4 }); }); const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hw = (len * c + 0.6 * s) / 2, hd = (len * s + 0.6 * c) / 2; this.collide(x - hw, x + hw, z - hd, z + hd, 0, 0.55); return g; }
  plant(x, z, s = 1) {
    const g = this.sgroup(x, 0, z), m = this.m; const P = [[0.2, 0], [0.22, 0.02], [0.2, 0.08], [0.3, 0.5], [0.33, 0.56], [0.28, 0.58], [0, 0.56]].map(([r, y]) => new THREE.Vector2(r * s, y * s));
    this.into(g, () => {
      this.mesh(new THREE.LatheGeometry(P, 20), m.terracotta, 0, 0, 0, { cast: true }); const R = T.rng((x * 31 + z * 17) | 0);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + R() * 0.4, len = (0.9 + R() * 0.7) * s, lean = 0.5 + R() * 0.6; const leaf = new THREE.PlaneGeometry(0.22 * s, len, 1, 6); const p = leaf.attributes.position;
        for (let k = 0; k < p.count; k++) { const t = p.getY(k) / len + 0.5; p.setX(k, p.getX(k) * Math.sin(Math.max(0.08, t) * Math.PI) * 1.2); p.setZ(k, -t * t * len * 0.45); p.setY(k, t * len); }
        leaf.computeVertexNormals(); const me = this.mesh(leaf, m.leaf, 0, 0.5 * s, 0, { cast: true }); me.rotation.order = 'YXZ'; me.rotation.y = a; me.rotation.x = -lean * 0.5;
      }
    });
    this.collideCircle(x, z, 0.32 * s, 1.2); return g;
  }
  chandelier(x, y, z, s = 1, tiers = 2) {
    const g = this.sgroup(x, y, z), m = this.m;
    this.into(g, () => {
      this.cyl(0.02, 0.02, 3, m.brass, 0, 1.5 + 0.4 * s, 0, { seg: 6, receive: false }); this.mesh(new THREE.SphereGeometry(0.16 * s, 14, 10), m.gold, 0, 0.3 * s, 0, { receive: false }); this.mesh(new THREE.SphereGeometry(0.1 * s, 12, 8), m.gold, 0, -0.5 * s, 0, { receive: false });
      const crystalGeo = new THREE.OctahedronGeometry(0.045 * s, 0); const crystals = [];
      for (let t = 0; t < tiers; t++) {
        const r = (1.1 - t * 0.42) * s, yy = (-0.15 + t * 0.55) * s, n = 10 - t * 3;
        this.mesh(new THREE.TorusGeometry(r, 0.025 * s, 8, 40), m.gold, 0, yy, 0, { rx: Math.PI / 2, receive: false });
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r; this.cyl(0.012 * s, 0.012 * s, r, m.brass, cx / 2, yy + 0.08 * s, cz / 2, { rz: Math.PI / 2, ry: -a, seg: 6, receive: false }); this.cyl(0.045 * s, 0.03 * s, 0.04 * s, m.gold, cx, yy + 0.04 * s, cz, { seg: 10, receive: false }); this.cyl(0.018 * s, 0.018 * s, 0.14 * s, m.paper, cx, yy + 0.12 * s, cz, { seg: 8, receive: false }); this.mesh(new THREE.SphereGeometry(0.03 * s, 8, 6), m.emWarm, cx, yy + 0.21 * s, cz, { receive: false }).scale.y = 1.6; for (let k = 0; k < 3; k++) crystals.push([Math.cos(a + (k - 1) * 0.16) * r, yy - (0.08 + k * 0.09) * s, Math.sin(a + (k - 1) * 0.16) * r]); }
      }
      const inst = new THREE.InstancedMesh(crystalGeo, m.glassCrystal || (m.glassCrystal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0.2, envMapIntensity: 4, transparent: true, opacity: 0.75, flatShading: true })), crystals.length); const mt = new THREE.Matrix4();
      crystals.forEach((c, i) => { mt.makeScale(1, 1.9, 1); mt.setPosition(c[0], c[1], c[2]); inst.setMatrixAt(i, mt); }); g.add(inst);
    });
    return g;
  }
  sconce(side, at, y = 2.6) { const p = this.onWall(side, at, y, 0.2), g = this.sgroup(p.x, p.y, p.z, p.ry), m = this.m; this.into(g, () => { this.box(0.12, 0.3, 0.03, m.brass, 0, 0, 0.02, { tile: 0.3 }); this.cyl(0.012, 0.012, 0.2, m.brass, 0, -0.02, 0.12, { rx: Math.PI / 2, seg: 6 }); this.cyl(0.05, 0.03, 0.05, m.brass, 0, 0, 0.22, { seg: 10 }); const sh = this.cyl(0.06, 0.09, 0.2, m.emWarm, 0, 0.14, 0.22, { seg: 14 }); sh.material = m.emWarm; }); return p; }
  stanchions(pts) { const m = this.m; for (let i = 0; i < pts.length; i++) { const [x, z] = pts[i]; this.cyl(0.14, 0.16, 0.04, m.brass, x, 0.02, z, { seg: 16 }); this.cyl(0.022, 0.022, 0.95, m.brass, x, 0.5, z, { seg: 10, cast: true }); this.mesh(new THREE.SphereGeometry(0.045, 10, 8), m.gold, x, 1, z); if (i < pts.length - 1) { const [x2, z2] = pts[i + 1]; const curve = new THREE.QuadraticBezierCurve3(V(x, 0.92, z), V((x + x2) / 2, 0.66, (z + z2) / 2), V(x2, 0.92, z2)); this.mesh(new THREE.TubeGeometry(curve, 12, 0.022, 6), m.velvet, 0, 0, 0); this.collide(Math.min(x, x2) - 0.05, Math.max(x, x2) + 0.05, Math.min(z, z2) - 0.05, Math.max(z, z2) + 0.05, 0, 0.95); } } }
  // Tall window with night sky behind it and a moonlight shaft.
  window(side, at, y, w, h, shaftLen = 0) {
    const p = this.onWall(side, at, y, 0.215), g = this.sgroup(p.x, p.y, p.z, p.ry), m = this.m;
    this.into(g, () => {
      this.mesh(new THREE.PlaneGeometry(w, h), m.sky, 0, 0, 0); const arch = this.mesh(new THREE.CircleGeometry(w / 2, 20, 0, Math.PI), m.sky, 0, h / 2, 0);
      for (let i = 0; i <= 2; i++) this.box(0.06, h, 0.06, m.marbleB, -w / 2 + i * w / 2, 0, 0.02, { tile: 1 }); for (let j = 0; j <= 3; j++) this.box(w, 0.05, 0.06, m.marbleB, 0, -h / 2 + j * h / 3, 0.02, { tile: 1 });
      this.mesh(new THREE.TorusGeometry(w / 2, 0.04, 6, 20, Math.PI), m.marbleB, 0, h / 2, 0.02); this.box(w + 0.3, 0.1, 0.3, m.marbleW, 0, -h / 2 - 0.05, 0.1, { tile: 1 });
      if (shaftLen) { const sg = new THREE.PlaneGeometry(w, shaftLen); sg.translate(0, -shaftLen / 2, 0); for (const r of [-0.25, 0.25]) { const s = this.mesh(sg, m.shaft, 0, h / 2, 0.1, { receive: false }); s.rotation.x = -1.0; s.rotation.z = r * 0.2; s.position.x = r * w; s.renderOrder = 3; } }
    });
    return p;
  }
  curtain(side, at, w = 1.6, h = 3.6, mat = null) { const p = this.onWall(side, at, h / 2, 0.45), m = this.m; const geo = new THREE.PlaneGeometry(w, h, 40, 1); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 14) * 0.07 + Math.sin(pos.getX(i) * 5.3) * 0.04); geo.computeVertexNormals(); const me = this.mesh(geo, mat || m.velvet, p.x, p.y, p.z, { ry: p.ry, cast: true }); me.material = (mat || m.velvet); me.material.side = THREE.DoubleSide; const q = this.onWall(side, at, h + 0.05, 0.45); this.cyl(0.03, 0.03, w + 0.3, m.brass, q.x, q.y, q.z, { rz: Math.PI / 2, ry: p.ry, seg: 8 }); return p; }
  bookcase(x, z, w, h, ry = 0, parent) {
    const g = new THREE.Group(); g.userData.static = true; g.position.set(x, 0, z); g.rotation.y = ry; (parent || this.g).add(g); const m = this.m; const R = T.rng((x * 13 + z * 7 + 99) | 0);
    this.into(g, () => {
      this.box(w, h, 0.05, m.woodDark, 0, h / 2, -0.17, { tile: 1 }); for (const sx of [-1, 1]) this.box(0.06, h, 0.4, m.woodDark, sx * (w / 2 - 0.03), h / 2, 0, { tile: 1, cast: true });
      const shelves = Math.floor(h / 0.42); const mt = new THREE.Matrix4(), col = new THREE.Color(); const books = [];
      for (let s = 0; s <= shelves; s++) { const y = 0.08 + s * (h - 0.16) / shelves; this.box(w - 0.1, 0.04, 0.38, m.woodDark, 0, y, 0, { tile: 1 }); if (s === shelves) break; let bx = -w / 2 + 0.1; while (bx < w / 2 - 0.14) { const bw = 0.03 + R() * 0.045, bh = 0.24 + R() * 0.1; if (R() < 0.9) books.push([bx + bw / 2, y + 0.02 + bh / 2, bw, bh, R()]); bx += bw + 0.004; } }
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.26), new THREE.MeshStandardMaterial({ roughness: 0.7 }), books.length);
      books.forEach((b, i) => { mt.makeScale(b[2], b[3], 1); mt.setPosition(b[0], b[1], 0.02); inst.setMatrixAt(i, mt); col.setHSL([0.02, 0.08, 0.33, 0.6, 0.1][(b[4] * 5) | 0], 0.45, 0.1 + b[4] * 0.16); inst.setColorAt(i, col); }); inst.castShadow = true; g.add(inst);
      this.box(w + 0.1, 0.1, 0.46, m.woodDark, 0, h + 0.05, 0, { tile: 1 });
    });
    return g;
  }
  desk(x, z, ry = 0) { const g = this.sgroup(x, 0, z, ry), m = this.m; this.into(g, () => { this.box(1.8, 0.06, 0.9, m.wood, 0, 0.78, 0, { cast: true, tile: 1 }); this.box(1.5, 0.01, 0.6, m.leather, 0, 0.815, 0, { tile: 0.8 }); for (const sx of [-1, 1]) { this.box(0.45, 0.72, 0.8, m.wood, sx * 0.62, 0.39, 0, { cast: true, tile: 1 }); for (let i = 0; i < 3; i++) { this.box(0.38, 0.19, 0.02, m.woodDark, sx * 0.62, 0.17 + i * 0.22, 0.41, { tile: 0.5 }); this.mesh(new THREE.SphereGeometry(0.018, 8, 6), m.brass, sx * 0.62, 0.17 + i * 0.22, 0.43); } } // lamp
      this.cyl(0.09, 0.1, 0.02, m.brass, -0.6, 0.83, -0.2, { seg: 14 }); this.cyl(0.012, 0.012, 0.36, m.brass, -0.6, 1.0, -0.2, { seg: 6 }); const sh = this.cyl(0.07, 0.15, 0.16, m.emWarm, -0.6, 1.22, -0.2, { seg: 16 }); sh.material = new THREE.MeshStandardMaterial({ color: 0x1d5a3a, emissive: 0x2e8a55, emissiveIntensity: 0.6, roughness: 0.4 }); this.mesh(new THREE.SphereGeometry(0.04, 8, 6), m.emWarm, -0.6, 1.16, -0.2); }); const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hw = (1.8 * c + 0.9 * s) / 2, hd = (1.8 * s + 0.9 * c) / 2; this.collide(x - hw, x + hw, z - hd, z + hd, 0, 0.85); return g; }
  chair(x, z, ry = 0) { const g = this.sgroup(x, 0, z, ry), m = this.m; this.into(g, () => { this.box(0.5, 0.08, 0.5, m.leather, 0, 0.48, 0, { tile: 0.5, cast: true }); this.box(0.5, 0.6, 0.07, m.leather, 0, 0.85, -0.24, { tile: 0.5, cast: true }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.05, 0.46, 0.05, m.woodDark, sx * 0.21, 0.23, sz * 0.21, { tile: 0.4 }); }); this.collide(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, 0.6); return g; }
  globe(x, z) { const g = this.group(x, 0, z), m = this.m; let ball; this.into(g, () => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; this.cyl(0.02, 0.03, 0.9, m.woodDark, Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, { rz: Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3, seg: 8, cast: true }); } this.mesh(new THREE.TorusGeometry(0.44, 0.02, 8, 32), m.brass, 0, 1.15, 0, { rx: Math.PI / 2 }); this.mesh(new THREE.TorusGeometry(0.44, 0.015, 8, 32), m.brass, 0, 1.15, 0, { rz: 0.4 }); const c = T.canvas(512, 256), cg = c.getContext('2d'), N = T.makeNoise(61); const id = cg.createImageData(512, 256); for (let y = 0; y < 256; y++) for (let xx = 0; xx < 512; xx++) { const n = N.fbm(xx / 512 * 8, y / 256 * 4, 5, 8), k = (y * 512 + xx) * 4, land = n > 0.52; id.data[k] = land ? 150 + n * 60 : 60; id.data[k + 1] = land ? 125 + n * 50 : 85; id.data[k + 2] = land ? 70 : 100; id.data[k + 3] = 255; } cg.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.disposables.push(t); ball = this.mesh(new THREE.SphereGeometry(0.4, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), 0, 1.15, 0, { cast: true }); ball.rotation.z = 0.4; }); this.collideCircle(x, z, 0.45, 1.6); this.updaters.push((dt) => { ball.rotation.y += dt * 0.05; }); return g; }
  clock(side, at) {
    const p = this.onWall(side, at, 0, 0.45), g = this.group(p.x, 0, p.z, p.ry), m = this.m; let pend;
    this.into(g, () => { this.box(0.6, 0.4, 0.4, m.woodDark, 0, 0.2, 0, { tile: 0.8 }); this.box(0.46, 1.3, 0.32, m.woodDark, 0, 1.05, 0, { tile: 0.8, cast: true }); this.box(0.62, 0.62, 0.38, m.woodDark, 0, 2.0, 0, { tile: 0.8, cast: true }); this.box(0.7, 0.08, 0.44, m.woodDark, 0, 2.35, 0, { tile: 0.8 }); const c = T.canvas(256), cg = c.getContext('2d'); cg.fillStyle = '#efe6cf'; cg.beginPath(); cg.arc(128, 128, 124, 0, 7); cg.fill(); cg.strokeStyle = '#2a1a08'; cg.lineWidth = 6; cg.stroke(); cg.fillStyle = '#2a1a08'; cg.font = '26px Georgia'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * 6.283 - 1.5708; cg.fillText(n, 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); }); cg.lineWidth = 7; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(100, 80); cg.stroke(); cg.lineWidth = 4; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(170, 60); cg.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.disposables.push(t); this.mesh(new THREE.CircleGeometry(0.24, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 2.0, 0.195); this.mesh(new THREE.TorusGeometry(0.25, 0.02, 8, 32), m.brass, 0, 2.0, 0.2);
      this.box(0.3, 1.0, 0.01, m.black, 0, 1.05, 0.156); pend = new THREE.Group(); pend.position.set(0, 1.6, 0.18); g.add(pend); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 6), m.brass); rod.position.y = -0.4; pend.add(rod); const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 20), m.gold); bob.rotation.x = Math.PI / 2; bob.position.y = -0.8; pend.add(bob); });
    this.collide(p.x - 0.4, p.x + 0.4, p.z - 0.4, p.z + 0.4, 0, 2.4); this.updaters.push((dt, t) => { pend.rotation.z = Math.sin(t * Math.PI) * 0.16; }); return g;
  }
  armor(x, z, ry = 0) {
    const g = this.sgroup(x, 0, z, ry), m = this.m; const I = m.iron;
    this.into(g, () => { this.cyl(0.4, 0.45, 0.12, m.woodDark, 0, 0.06, 0, { seg: 20 }); for (const sx of [-1, 1]) { this.cyl(0.09, 0.075, 0.5, I, sx * 0.13, 0.42, 0, { cast: true, seg: 12 }); this.mesh(new THREE.SphereGeometry(0.09, 10, 8), I, sx * 0.13, 0.7, 0.01); this.cyl(0.1, 0.09, 0.4, I, sx * 0.13, 0.92, 0, { cast: true, seg: 12 }); this.box(0.12, 0.08, 0.26, I, sx * 0.13, 0.16, 0.05, { tile: 0.5 }); this.mesh(new THREE.SphereGeometry(0.12, 12, 8), I, sx * 0.33, 1.62, 0).scale.y = 0.8; this.cyl(0.065, 0.06, 0.36, I, sx * 0.36, 1.38, 0, { cast: true, seg: 10 }); this.cyl(0.06, 0.05, 0.34, I, sx * 0.36, 1.02, 0.03, { seg: 10 }); this.box(0.09, 0.14, 0.1, I, sx * 0.36, 0.8, 0.04, { tile: 0.3 }); }
      this.cyl(0.24, 0.2, 0.28, I, 0, 1.2, 0, { seg: 16, cast: true }); const chest = this.mesh(new THREE.SphereGeometry(0.27, 18, 14), I, 0, 1.5, 0.01, { cast: true }); chest.scale.set(1.05, 1.05, 0.8); this.cyl(0.07, 0.09, 0.1, I, 0, 1.76, 0, { seg: 12 }); const helm = this.mesh(new THREE.SphereGeometry(0.15, 18, 14), I, 0, 1.92, 0, { cast: true }); helm.scale.y = 1.2; this.box(0.2, 0.025, 0.1, m.black, 0, 1.93, 0.12); this.mesh(new THREE.ConeGeometry(0.03, 0.3, 8), m.velvet, 0, 2.2, -0.04); this.cyl(0.018, 0.018, 2.3, m.woodDark, 0.48, 1.15, 0.05, { seg: 8, cast: true }); this.mesh(new THREE.ConeGeometry(0.05, 0.3, 4), I, 0.48, 2.45, 0.05); });
    this.collideCircle(x, z, 0.45, 2.2); return g;
  }
  rug(x, z, w, d, mat = null) { this.rugs.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); const me = this.mesh(new THREE.PlaneGeometry(w, d), mat || this.m.carpet, x, 0.012, z, { rx: -Math.PI / 2 }); if (!mat) { me.material = this.m.carpet.clone(); me.material.map = this.m.carpet.map.clone(); me.material.map.repeat.set(1, Math.max(1, Math.round(d / (w * 4)))); me.material.map.needsUpdate = true; this.disposables.push(me.material, me.material.map); } return me; }
  spotFixture(x, y, z) { const m = this.m; this.cyl(0.03, 0.03, 0.2, m.black, x, y - 0.1, z, { seg: 8, receive: false }); this.cyl(0.06, 0.09, 0.16, m.black, x, y - 0.26, z, { seg: 12, receive: false }); this.mesh(new THREE.CircleGeometry(0.075, 12), m.emWarm, x, y - 0.345, z, { rx: Math.PI / 2, receive: false }); }
  dust(count, x0, x1, y0, y1, z0, z1) { const geo = new THREE.BufferGeometry(); const p = new Float32Array(count * 3); for (let i = 0; i < count; i++) { p[i * 3] = x0 + Math.random() * (x1 - x0); p[i * 3 + 1] = y0 + Math.random() * (y1 - y0); p[i * 3 + 2] = z0 + Math.random() * (z1 - z0); } geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: this.m.tx.glow, size: 0.05, transparent: true, opacity: 0.35, color: 0xcfdcff, blending: THREE.AdditiveBlending, depthWrite: false })); this.g.add(pts); this.updaters.push((dt, t) => { pts.position.y = Math.sin(t * 0.13) * 0.3; pts.position.x = Math.sin(t * 0.07) * 0.25; }); return pts; }
  dispose() { this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const d of this.disposables) d.dispose?.(); this.root.removeFromParent(); }
}
