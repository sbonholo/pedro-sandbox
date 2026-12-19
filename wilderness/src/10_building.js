// ===================== BUILDING =====================
const CW = 3;
const STRUCTS = []; const FOUND = new Map(), WALLS = new Map(), CEIL = new Map();
const BP = {
  foundation: { name: 'Foundation', grid: 'cell', cost: { wood: 4 }, scost: { stone: 6 } },
  wall: { name: 'Wall', grid: 'edge', cost: { wood: 4 }, scost: { stone: 5 } },
  doorway: { name: 'Doorway', grid: 'edge', cost: { wood: 3 }, scost: { stone: 4 } },
  window: { name: 'Window', grid: 'edge', cost: { wood: 4 }, scost: { stone: 5 } },
  floor: { name: 'Floor', grid: 'ceil', cost: { wood: 3 }, scost: { stone: 4 } },
  roof: { name: 'Roof', grid: 'ceil', cost: { wood: 3, fiber: 2 }, scost: { stone: 4 } },
  stairs: { name: 'Stairs', grid: 'stairs', cost: { wood: 5 } },
  campfire: { name: 'Campfire', free: true, cost: { stone: 5, stick: 3 }, r: .9, station: 'campfire' },
  workbench: { name: 'Workbench', free: true, cost: { wood: 8, stone: 3 }, r: 1, station: 'workbench' },
  furnace: { name: 'Furnace', free: true, cost: { stone: 16, wood: 2 }, r: 1, station: 'furnace', need: () => G.world.got.iron_ore, hint: 'Find iron ore first' },
  chest: { name: 'Storage', free: true, cost: { wood: 10 }, r: .6 },
  bed: { name: 'Bed', free: true, cost: { wood: 6, fiber: 8, hide: 2 }, r: 1.1 },
  torchpost: { name: 'Torch Post', free: true, cost: { stick: 2, resin: 1 }, r: .3 },
  fence: { name: 'Fence', free: true, cost: { wood: 2 }, r: .3 },
  planter: { name: 'Berry Planter', free: true, cost: { wood: 4, berries: 3 }, r: .9 },
  bridge: { name: 'Bridge', free: true, cost: { wood: 6 }, r: 1, water: true },
  tower: { name: 'Watchtower', free: true, cost: { wood: 24, fiber: 6 }, r: 2.2 },
};
const BP_ORDER = ['foundation', 'wall', 'doorway', 'window', 'floor', 'roof', 'stairs', 'campfire', 'workbench', 'furnace', 'chest', 'bed', 'torchpost', 'fence', 'planter', 'bridge', 'tower'];
const BUILD = { sel: 'campfire', rot: 0, angle: 0, stone: false, ghost: null, ghostKey: '', place: null, target: new THREE.Vector3(), lastPlace: 0 };
let ghostOk, ghostBad, fireMat, emberMat;
const GEO = {};
function buildGeos() {
  ghostOk = new THREE.MeshBasicMaterial({ color: 0x7dffa0, transparent: true, opacity: .35, depthWrite: false });
  ghostBad = new THREE.MeshBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: .35, depthWrite: false });
  fireMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  emberMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xff5010, emissiveIntensity: 0, roughness: 1 });
  const logRows = (gapA, gapB, rowA, rowB) => { const parts = []; const r = .165; for (let k = 0; k < 9; k++) { const y = r + k * r * 1.85; const inGap = k >= rowA && k < rowB; const segs = inGap ? [[-1.5, gapA], [gapB, 1.5]] : [[-1.5, 1.5]]; for (const [a, b] of segs) { if (b - a < .05) continue; const g = new THREE.CylinderGeometry(r * (.94 + (k % 3) * .03), r, b - a, 8, 1); g.rotateZ(Math.PI / 2); g.translate((a + b) / 2, y, 0); parts.push(g); } } const g = mergeGeos(parts); shadeByHeight(g, new THREE.Color(.8, .8, .8), new THREE.Color(1, 1, 1), 0, 1); return g; };
  GEO.wall = logRows(0, 0, 0, 0); GEO.doorway = mergeGeos([logRows(-.6, .6, 0, 7), boxG(1.4, .25, .34, 0, 2.35, 0)]); GEO.window = logRows(-.5, .5, 3, 6);
  const sw = (gap) => { const g = gap === 'door' ? mergeGeos([boxG(.9, 3, .3, -1.05, 1.5, 0), boxG(.9, 3, .3, 1.05, 1.5, 0), boxG(1.2, .7, .3, 0, 2.65, 0)]) : gap === 'win' ? mergeGeos([boxG(1, 3, .3, -1, 1.5, 0), boxG(1, 3, .3, 1, 1.5, 0), boxG(1, 1, .3, 0, .5, 0), boxG(1, .9, .3, 0, 2.55, 0)]) : boxG(3, 3, .3, 0, 1.5, 0); const U = g.attributes.uv, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < U.count; i++) { const ax = Math.abs(N.getX(i)) > .5; U.setXY(i, (ax ? P.getZ(i) : P.getX(i)) / 1.5, P.getY(i) / 1.5); } return g; };
  GEO.swall = sw(); GEO.sdoorway = sw('door'); GEO.swindow = sw('win');
  GEO.floor = mergeGeos([boxG(3, .14, 3, 0, -.07, 0), boxG(.12, .2, 3, -1.44, -.2, 0), boxG(.12, .2, 3, 1.44, -.2, 0)]);
  GEO.sfloor = boxG(3, .25, 3, 0, -.125, 0);
  const rl = Math.hypot(3, 1.6) + .4, ang = Math.atan2(1.6, 3);
  const roof = (thick) => { const g = boxG(3.4, thick, rl, 0, 0, 0); g.rotateX(-ang); g.translate(0, .8, 0); return g; };
  GEO.roof = mergeGeos([roof(.12), xf(roof(.05), 0, -.08, 0)]); GEO.sroof = roof(.2);
  GEO.stairs = mergeGeos([...Array.from({ length: 8 }, (_, k) => boxG(2.6, .1, .42, 0, (k + 1) * .375, -1.5 + (k + .5) * .375)), xf(boxG(.12, .3, 4.2), -1.3, 1.5, 0, -Math.atan2(3, 3)), xf(boxG(.12, .3, 4.2), 1.3, 1.5, 0, -Math.atan2(3, 3))]);
  // campfire
  const stones = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; const g = makeRock(100 + k, false); g.scale(.22, .18, .22); g.translate(Math.cos(a) * .55, .02, Math.sin(a) * .55); stones.push(g); }
  GEO.fireStones = mergeGeos(stones);
  GEO.fireLogs = mergeGeos([0, 1, 2, 3].map(k => { const g = cylAlong(.07, .06, .9, 6, 1); g.rotateZ(1.2); g.rotateY(k * Math.PI / 2); g.translate(0, .05, 0); return g; }));
  GEO.flame = new THREE.ConeGeometry(.22, .7, 7, 1, true); GEO.flame.translate(0, .35, 0);
  const ft = canvasTex(64, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .72, 2, w / 2, h * .62, w * .5); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.25, 'rgba(255,200,90,.95)'); gr.addColorStop(.6, 'rgba(255,110,30,.55)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(w, h * .6, w / 2, h); g.quadraticCurveTo(0, h * .6, w / 2, 0); g.fill(); }, false);
  GEO.fireSpriteMat = new THREE.SpriteMaterial({ map: ft, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(2.2, 1.6, 1.1) });
  GEO.workbench = mergeGeos([boxG(1.8, .12, .9, 0, .85, 0), ...[[-.8, -.38], [.8, -.38], [-.8, .38], [.8, .38]].map(([x, z]) => boxG(.1, .85, .1, x, .42, z)), boxG(1.6, .06, .7, 0, .25, 0), { geo: boxG(.3, .05, .08, -.4, .93, .1), color: new THREE.Color(.55, .55, .55) }, { geo: boxG(.08, .15, .08, .5, .98, -.2), color: new THREE.Color(.6, .6, .6) }]);
  GEO.furnace = (() => { const g = new THREE.SphereGeometry(.9, 14, 10, 0, TAU, 0, Math.PI * .6); g.scale(1, 1.15, 1); noisify(g, .05, 2, 7); const ch = cylAlong(.22, .18, 1.1, 8, 1); ch.translate(.2, .9, -.2); return mergeGeos([g, ch, boxG(.5, .5, .2, 0, .3, .82)]); })();
  GEO.bed = mergeGeos([boxG(1.1, .3, 2.2, 0, .15, 0), { geo: boxG(1, .15, 2, 0, .38, 0), color: new THREE.Color(.95, .88, .62) }, { geo: boxG(.6, .12, .35, 0, .5, -.75), color: new THREE.Color(.95, .95, .9) }, { geo: boxG(1.02, .06, 1.2, 0, .47, .35), color: new THREE.Color(.55, .48, .4) }, boxG(1.1, .7, .1, 0, .35, -1.08)]);
  GEO.torchpost = mergeGeos([cylAlong(.06, .05, 1.9, 6, 1), xf(cylAlong(.08, .07, .2, 6, 1), 0, 1.85, 0)]);
  GEO.fence = mergeGeos([boxG(.12, 1.1, .12, -1.45, .55, 0), boxG(.12, 1.1, .12, 1.45, .55, 0), boxG(3, .1, .06, 0, .4, 0), boxG(3, .1, .06, 0, .85, 0)]);
  GEO.planter = mergeGeos([boxG(1.6, .35, 1.6, 0, .17, 0), { geo: boxG(1.45, .05, 1.45, 0, .34, 0), color: new THREE.Color(.25, .18, .12) }]);
  GEO.bridge = mergeGeos([...Array.from({ length: 10 }, (_, k) => boxG(2.2, .1, .38, 0, 0, -1.9 + k * .42)), boxG(.15, .2, 4.2, -1, -.12, 0), boxG(.15, .2, 4.2, 1, -.12, 0), boxG(.08, .08, 4.2, -1.05, .75, 0), boxG(.08, .08, 4.2, 1.05, .75, 0), ...[-2, 0, 2].flatMap(z => [boxG(.08, .8, .08, -1.05, .4, z), boxG(.08, .8, .08, 1.05, .4, z)])]);
  GEO.tower = mergeGeos([...[[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].map(([x, z]) => xf(cylAlong(.16, .14, 6.4, 8, 1), x, 0, z)), boxG(3.3, .16, 3.3, 0, 5, 0), boxG(3.3, .9, .08, 0, 5.5, -1.62), boxG(3.3, .9, .08, 0, 5.5, 1.62), boxG(.08, .9, 3.3, -1.62, 5.5, 0), boxG(.08, .9, 1.6, 1.62, 5.5, -.85),
    ...[0, 1, 2].map(k => xf(boxG(3, .1, .1, 0, 1.2 + k * 1.3, -1.35), 0, 0, 0, 0, 0, k % 2 ? .45 : -.45)), boxG(.06, 5.2, .06, 1.75, 2.6, .55), boxG(.06, 5.2, .06, 1.75, 2.6, 1.15), ...Array.from({ length: 12 }, (_, k) => boxG(.06, .05, .62, 1.75, .3 + k * .42, .85)), xf(new THREE.ConeGeometry(2.6, 1.6, 4), 0, 6.8, 0, 0, Math.PI / 4)]);
}
function structMat(type, stone) {
  if (type === 'campfire' || type === 'furnace') return stoneMat;
  if (stone && ['foundation', 'wall', 'doorway', 'window', 'floor', 'roof'].includes(type)) return stoneMat;
  if (type === 'wall' || type === 'doorway' || type === 'window') return logMat;
  return plankMat;
}
function foundationGeo(stone, y, gx, gz) {
  const x0 = gx * CW, z0 = gz * CW; let lo = y; for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [0, 0]]) lo = Math.min(lo, getH(x0 + dx, z0 + dz));
  const depth = y - lo + .4;
  if (stone) return boxG(3, depth, 3, 0, -depth / 2, 0);
  const parts = [boxG(3, .3, 3, 0, -.15, 0)];
  for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) { const d = y - getH(x0 + dx, z0 + dz) + .3; parts.push(xf(cylAlong(.17, .15, d, 8, 1), dx, -d, dz)); }
  parts.push(boxG(3.05, .2, .2, 0, -.3, 1.45)); parts.push(boxG(3.05, .2, .2, 0, -.3, -1.45));
  const g = mergeGeos(parts); shadeByHeight(g, new THREE.Color(.6, .6, .6), new THREE.Color(1, 1, 1), -1.5, 0); return g;
}
function pieceGeo(type, stone, p) {
  if (type === 'foundation') return foundationGeo(stone, p.y, p.gx, p.gz);
  if (stone && GEO['s' + type]) return GEO['s' + type];
  return GEO[type];
}

// ----- placement computation -----
const _pl = { ok: false, why: '', x: 0, y: 0, z: 0, ry: 0, gx: 0, gz: 0, kx: 0, kz: 0, L: 0 };
function edgeCells(kx, kz) { return (kx & 1) ? [[(kx - 1) / 2, kz / 2], [(kx + 1) / 2, kz / 2]] : [[kx / 2, (kz - 1) / 2], [kx / 2, (kz + 1) / 2]]; }
function cellEdges(gx, gz) { return [[2 * gx + 1, 2 * gz], [2 * gx - 1, 2 * gz], [2 * gx, 2 * gz + 1], [2 * gx, 2 * gz - 1]]; }
function findTargetPoint() {
  const cam = G.camera; cam.getWorldDirection(_v1); const o = cam.position; let hit = null;
  if (!G.isTouch) for (let d = 1; d < 16; d += .25) { const x = o.x + _v1.x * d, y = o.y + _v1.y * d, z = o.z + _v1.z * d; const g = groundAt(x, z, y, 0); if (y <= g.h) { hit = _v2.set(x, g.h, z); break; } }
  if (!hit || hit.distanceTo(PL.pos) > 9) { const f = 3.5; hit = _v2.set(PL.pos.x + Math.sin(PL.yaw) * f, 0, PL.pos.z + Math.cos(PL.yaw) * f); hit.y = groundAt(hit.x, hit.z, PL.pos.y + 1).h; }
  const dx = hit.x - PL.pos.x, dz = hit.z - PL.pos.z, d = Math.hypot(dx, dz); if (d < 1.6) { hit.x = PL.pos.x + dx / (d || 1) * 1.6; hit.z = PL.pos.z + dz / (d || 1) * 1.6; }
  return BUILD.target.copy(hit);
}
function treesInRect(x, z, hw, hd) { gridQuery(x, z, Math.max(hw, hd) + 2, _near2); for (const o of _near2) { if (!(o.kind === 'tree' || o.kind === 'rock' && o.solid) || !o.alive) continue; if (Math.abs(o.x - x) < hw + o.r * .5 && Math.abs(o.z - z) < hd + o.r * .5) return true; if (o.kind === 'col' && o.box) { } } return false; }
function blockedFree(x, z, r) {
  gridQuery(x, z, r + 3, _near2);
  for (const o of _near2) { if (o.kind === 'tree' || o.kind === 'rock') { if (!o.alive || !o.solid) continue; if (Math.hypot(o.x - x, o.z - z) < o.r + r * .8) return true; }
    else if (o.kind === 'struct' && o.free && Math.hypot(o.x - x, o.z - z) < (o.r || .5) + r * .7) return true;
    else if (o.kind === 'col' && !o.box && Math.hypot(o.x - x, o.z - z) < o.r + r) return true; }
  if (Math.hypot(PL.pos.x - x, PL.pos.z - z) < r + .3 && BUILD.sel !== 'bridge') return true;
  return false;
}
function computePlacement() {
  const P = _pl; const t = BUILD.sel, def = BP[t]; const T = findTargetPoint(); P.ok = true; P.why = '';
  if (def.need && !def.need()) { P.ok = false; P.why = def.hint; }
  if (def.free) {
    P.x = T.x; P.z = T.z; P.ry = BUILD.angle; const g = groundAt(P.x, P.z, T.y + .3, .6); P.y = g.h; P.onStruct = !g.terrain;
    if (t === 'bridge') { P.y = Math.max(P.y, waterLevel(P.x, P.z) + .35); let mx = 0; for (const s of [-2, 2]) { const x = P.x + Math.sin(P.ry) * s, z = P.z + Math.cos(P.ry) * s; mx = Math.max(mx, getH(x, z)); } P.y = Math.max(P.y, mx + .15); if (P.y - getH(P.x, P.z) > 5) { P.ok = false; P.why = 'Too high above ground'; } }
    else {
      if (waterDepth(P.x, P.z) > .05 && g.terrain) { P.ok = false; P.why = 'Cannot build in water'; }
      if (g.terrain) { getNormal(P.x, P.z, _v4); if (_v4.y < .82) { P.ok = false; P.why = 'Too steep'; } }
      if (blockedFree(P.x, P.z, def.r)) { P.ok = false; P.why = 'Something is in the way'; }
    }
    if (t === 'tower' && !g.terrain) { P.ok = false; P.why = 'Place on the ground'; }
    return P;
  }
  const gx = Math.round(T.x / CW), gz = Math.round(T.z / CW); P.gx = gx; P.gz = gz;
  if (def.grid === 'cell') {
    P.x = gx * CW; P.z = gz * CW; P.ry = 0; P.L = 0;
    let top = -1e9, lo = 1e9; for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [0, 0]]) { const h = getH(P.x + dx, P.z + dz); top = Math.max(top, h); lo = Math.min(lo, h); }
    P.y = top + .3;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = FOUND.get((gx + nx) + ',' + (gz + nz)); if (n && Math.abs(n.y - P.y) < 1.2) { P.y = Math.max(n.y, top + .1); break; } }
    if (FOUND.has(gx + ',' + gz)) { P.ok = false; P.why = 'Already a foundation here'; }
    else if (top - lo > 2.6) { P.ok = false; P.why = 'Ground too uneven'; }
    else if (waterLevel(P.x, P.z) > lo + .3) { P.ok = false; P.why = 'Cannot build in water'; }
    else if (treesInRect(P.x, P.z, 1.5, 1.5)) { P.ok = false; P.why = 'Clear trees and rocks first'; }
    else if (Math.abs(PL.pos.x - P.x) < 1.5 + PR && Math.abs(PL.pos.z - P.z) < 1.5 + PR && PL.pos.y < P.y - .45) { P.ok = false; P.why = 'Step back'; }
    return P;
  }
  if (def.grid === 'edge') {
    const fx = T.x / CW - gx, fz = T.z / CW - gz; let kx, kz;
    if (Math.abs(fx) > Math.abs(fz)) { kx = 2 * gx + (fx > 0 ? 1 : -1); kz = 2 * gz; P.ry = Math.PI / 2; } else { kx = 2 * gx; kz = 2 * gz + (fz > 0 ? 1 : -1); P.ry = 0; }
    P.kx = kx; P.kz = kz; P.x = kx * CW / 2; P.z = kz * CW / 2;
    // lowest free level with support
    let L = 0, y = null;
    for (L = 0; L < 6; L++) {
      const key = kx + ',' + kz + ',' + L; if (WALLS.has(key)) { continue; }
      if (L === 0) { let b = -1e9; for (const [cx, cz] of edgeCells(kx, kz)) { const f = FOUND.get(cx + ',' + cz); if (f) b = Math.max(b, f.y); } if (b > -1e9) y = b; }
      else { const below = WALLS.get(kx + ',' + kz + ',' + (L - 1)); if (below) y = below.y + 3; else for (const [cx, cz] of edgeCells(kx, kz)) { const c = CEIL.get(cx + ',' + cz + ',' + L); if (c && c.type === 'floor') y = c.y; } }
      break;
    }
    P.L = L; if (y === null) { P.ok = false; P.why = 'Walls need a foundation or floor'; P.y = groundAt(P.x, P.z, T.y + 1).h; } else P.y = y;
    return P;
  }
  if (def.grid === 'ceil') {
    P.x = gx * CW; P.z = gz * CW; P.ry = BUILD.rot * Math.PI / 2; let y = null, L;
    for (L = 1; L < 6; L++) {
      if (CEIL.has(gx + ',' + gz + ',' + L)) continue;
      for (const [kx, kz] of cellEdges(gx, gz)) { const w = WALLS.get(kx + ',' + kz + ',' + (L - 1)); if (w) { y = w.y + 3; break; } }
      if (y === null) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = CEIL.get((gx + nx) + ',' + (gz + nz) + ',' + L); if (c) { y = c.y; break; } }
      break;
    }
    P.L = L; if (y === null) { P.ok = false; P.why = 'Needs walls below to rest on'; P.y = groundAt(P.x, P.z, T.y + 1).h + 3; } else P.y = y;
    return P;
  }
  if (def.grid === 'stairs') {
    P.x = gx * CW; P.z = gz * CW; P.ry = BUILD.rot * Math.PI / 2; const f = FOUND.get(gx + ',' + gz); let y = null; P.L = 0;
    if (f) y = f.y; for (let L = 1; L < 6; L++) { const c = CEIL.get(gx + ',' + gz + ',' + L); if (c && c.type === 'floor' && c.y < T.y + 1.5) { y = c.y; P.L = L; } }
    if (y === null) { P.ok = false; P.why = 'Stairs need a foundation or floor'; P.y = groundAt(P.x, P.z, T.y + 1).h; } else P.y = y;
    for (const s of STRUCTS) if (s.type === 'stairs' && s.gx === gx && s.gz === gz && Math.abs(s.y - (y ?? 0)) < .1) { P.ok = false; P.why = 'Already stairs here'; }
    return P;
  }
  return P;
}
function costOf(t) { return BUILD.stone && BP[t].scost ? BP[t].scost : BP[t].cost; }
function affordable(t) { const c = costOf(t); for (const k in c) if (count(k) < c[k]) return false; return true; }

// ----- create structure -----
function placeStruct(rec, silent = false) {
  const t = rec.t, def = BP[t]; const stone = !!rec.m;
  const geo = pieceGeo(t, stone, rec); const mat = structMat(t, stone);
  const grp = new THREE.Group(); grp.position.set(rec.x, rec.y, rec.z); grp.rotation.y = rec.ry || 0; G.scene.add(grp);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh);
  const o = Object.assign({ kind: 'struct', type: t, x: rec.x, y: rec.y, z: rec.z, ry: rec.ry || 0, grp, mesh, cols: [], rec, free: !!def.free, r: def.r, station: def.station }, {});
  o.cos = Math.cos(o.ry); o.sin = Math.sin(o.ry);
  const c = (dx, dz, hw, hd, y0, y1, rot = 0) => { const [wx, wz] = lw({ x: rec.x, z: rec.z }, dx, dz, o.ry); o.cols.push(addBoxCol(wx, wz, hw, hd, o.ry + rot, y0, y1, { owner: o })); };
  const s = (dx, dz, hw, hd, y, ramp = 0) => { const [wx, wz] = lw({ x: rec.x, z: rec.z }, dx, dz, o.ry); o.cols.push(addSurface(wx, wz, hw, hd, o.ry, y, { ramp, owner: o })); };
  switch (t) {
    case 'foundation': c(0, 0, 1.5, 1.5, rec.y - 6, rec.y); s(0, 0, 1.5, 1.5, rec.y); FOUND.set(rec.gx + ',' + rec.gz, o); break;
    case 'wall': case 'window': c(0, 0, 1.5, .17, rec.y, rec.y + 3); WALLS.set(rec.kx + ',' + rec.kz + ',' + rec.L, o); break;
    case 'doorway': c(-1.05, 0, .45, .17, rec.y, rec.y + 3); c(1.05, 0, .45, .17, rec.y, rec.y + 3); c(0, 0, .6, .17, rec.y + 2.25, rec.y + 3); WALLS.set(rec.kx + ',' + rec.kz + ',' + rec.L, o); break;
    case 'floor': s(0, 0, 1.5, 1.5, rec.y); CEIL.set(rec.gx + ',' + rec.gz + ',' + rec.L, o); break;
    case 'roof': CEIL.set(rec.gx + ',' + rec.gz + ',' + rec.L, o); break;
    case 'stairs': s(0, 0, 1.3, 1.5, rec.y, 3); break;
    case 'campfire': o.cols.push(addCircleCol(rec.x, rec.z, .6, rec.y - 1, rec.y + .35, { owner: o })); buildFireVisual(o); o.lit = !!rec.lit; o.fuel = rec.fuel || 0; o.use = true; break;
    case 'workbench': c(0, 0, .9, .45, rec.y - 1, rec.y + 1); o.use = true; break;
    case 'furnace': o.cols.push(addCircleCol(rec.x, rec.z, .95, rec.y - 1, rec.y + 2, { owner: o })); o.use = true; const glow = new THREE.Mesh(boxG(.4, .35, .05, 0, .3, .93), emberMat.clone()); grp.add(glow); o.glow = glow; break;
    case 'chest': { grp.remove(mesh); const cm = makeChestMesh(); grp.add(cm); o.mesh = cm; o.storage = rec.inv || Array(12).fill(null); o.use = true; o.cols.push(addCircleCol(rec.x, rec.z, .55, rec.y - 1, rec.y + .6, { owner: o })); break; }
    case 'bed': c(0, 0, .55, 1.1, rec.y - 1, rec.y + .5); o.use = true; break;
    case 'torchpost': { o.cols.push(addCircleCol(rec.x, rec.z, .12, rec.y - 1, rec.y + 2, { owner: o })); const fl = new THREE.Sprite(GEO.fireSpriteMat); fl.scale.set(.25, .45, 1); fl.position.y = 2.15; grp.add(fl); o.flame = fl; o.lightSrc = true; o.lit = true; break; }
    case 'fence': c(0, 0, 1.5, .08, rec.y - 1, rec.y + 1.1); break;
    case 'planter': c(0, 0, .8, .8, rec.y - 1, rec.y + .35); o.grow = rec.grow ?? worldTime(); o.use = true; buildPlanterVisual(o); break;
    case 'bridge': s(0, 0, 1.1, 2.1, rec.y + .05); c(-1.05, 0, .05, 2.1, rec.y, rec.y + .9); c(1.05, 0, .05, 2.1, rec.y, rec.y + .9);
      { const posts = []; for (const z of [-2, 2]) for (const x of [-1, 1]) { const [wx, wz] = lw({ x: rec.x, z: rec.z }, x, z, o.ry); const d = rec.y - getH(wx, wz) + .5; if (d > .3) posts.push(xf(cylAlong(.1, .1, d, 6, 1), x, -d, z)); } if (posts.length) { const pm = new THREE.Mesh(mergeGeos(posts), plankMat); pm.castShadow = true; grp.add(pm); } } break;
    case 'tower': for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) { const [wx, wz] = lw({ x: rec.x, z: rec.z }, x, z, o.ry); o.cols.push(addCircleCol(wx, wz, .2, rec.y - 1, rec.y + 7.5, { owner: o })); }
      s(0, 0, 1.6, 1.6, rec.y + 5.08); c(0, -1.62, 1.6, .05, rec.y + 5, rec.y + 6); c(0, 1.62, 1.6, .05, rec.y + 5, rec.y + 6); c(-1.62, 0, .05, 1.6, rec.y + 5, rec.y + 6);
      { const [lx, lz] = lw({ x: rec.x, z: rec.z }, 2.2, .85, o.ry); const lad = { kind: 'ladder', x: lx, z: lz, y0: rec.y, y1: rec.y + 5.1, yaw: o.ry - Math.PI / 2, ext: 1 }; gridAdd(lad); o.cols.push(lad); } break;
  }
  o.ext = def.free ? (def.r || 1) : 2; gridAdd(o); o.cols.push(o); STRUCTS.push(o);
  if (!silent) { o.buildT = 0; grp.scale.set(1, .05, 1); }
  if (t === 'foundation' || t === 'planter' || t === 'campfire' || t === 'workbench' || t === 'bed') refreshGrassAt(rec.x, rec.z);
  return o;
}
function buildFireVisual(o) {
  const st = new THREE.Mesh(GEO.fireStones, rockMat); st.castShadow = true; o.grp.remove(o.mesh); o.grp.add(st); o.mesh = st;
  const logs = new THREE.Mesh(GEO.fireLogs, emberMat.clone()); o.grp.add(logs); o.logs = logs;
  const f1 = new THREE.Sprite(GEO.fireSpriteMat); const f2 = new THREE.Sprite(GEO.fireSpriteMat); f1.position.y = .45; f2.position.set(.12, .35, .05); o.grp.add(f1); o.grp.add(f2); o.flames = [f1, f2]; o.lightSrc = true;
}
function buildPlanterVisual(o) { const b = new THREE.InstancedMesh(VEG.berry.parts[0].geo, leafMat, 1); b.setMatrixAt(0, new THREE.Matrix4()); b.setColorAt(0, new THREE.Color(.3, .55, .18)); b.position.y = .3; o.grp.add(b); o.bush = b; const br = new THREE.Mesh(VEG.berry.parts[1].geo, VEG.berry.parts[1].mat); br.position.y = .3; o.grp.add(br); o.berries = br; }
function removeStruct(o, refund) {
  for (const c of o.cols) gridRemove(c); G.scene.remove(o.grp); const i = STRUCTS.indexOf(o); if (i >= 0) STRUCTS.splice(i, 1);
  const r = o.rec; if (o.type === 'foundation') FOUND.delete(r.gx + ',' + r.gz); if (WALLS.get(r.kx + ',' + r.kz + ',' + r.L) === o) WALLS.delete(r.kx + ',' + r.kz + ',' + r.L); if (CEIL.get(r.gx + ',' + r.gz + ',' + r.L) === o) CEIL.delete(r.gx + ',' + r.gz + ',' + r.L);
  if (refund) { const c = r.m && BP[o.type].scost ? BP[o.type].scost : BP[o.type].cost; for (const k in c) { const n = Math.floor(c[k] / 2); if (n > 0) addItem(k, n); } if (o.storage) for (const s of o.storage) if (s) addItem(s.id, s.n); }
  refreshGrassAt(o.x, o.z);
}
function tryPlace() {
  if (PL.action) return; const P = computePlacement(); const t = BUILD.sel;
  if (!P.ok) { feed(P.why || 'Cannot place here'); sfx('deny'); return; }
  if (!affordable(t)) { feed('Not enough materials'); sfx('deny'); return; }
  const c = costOf(t); for (const k in c) removeItem(k, c[k]);
  const rec = { t, m: BUILD.stone && BP[t].scost ? 1 : 0, x: P.x, y: P.y, z: P.z, ry: P.ry, gx: P.gx, gz: P.gz, kx: P.kx, kz: P.kz, L: P.L };
  const o = placeStruct(rec); stat('built'); quest('build_' + t); BUILD.lastPlace = G.realTime;
  startAction('build', Math.atan2(P.x - PL.pos.x, P.z - PL.pos.z));
  burst(P.x, P.y + .2, P.z, 14, 3, 1, 1, .25, .55, .5, .42, .2, .5);
  if (t === 'roof') checkShelter();
  scheduleSave(); void o;
}
function checkShelter() { for (const [k, r] of CEIL) { if (r.type !== 'roof') continue; const [gx, gz] = k.split(',').map(Number); let walls = 0; for (const [kx, kz] of cellEdges(gx, gz)) if (WALLS.has(kx + ',' + kz + ',' + (r.rec.L - 1))) walls++; if (walls >= 2) { quest('shelter'); achieve('home', 'Homestead', 'Built your first shelter'); return; } } }
function targetStruct() { const T = findTargetPoint(); let best = null, bd = 2.6; gridQuery(T.x, T.z, 3, _near2); for (const o of _near2) { if (o.kind !== 'struct' || o.rec.fixed) continue; const d = Math.hypot(o.x - T.x, o.z - T.z) + Math.abs(o.y - T.y) * .3; if (d < bd) { bd = d; best = o; } } return best; }
function updateBuildMode(dt) {
  if (!G.buildMode) { if (BUILD.ghost) BUILD.ghost.visible = false; if (BUILD.rmHi) BUILD.rmHi.visible = false; return; }
  const P = computePlacement(); const t = BUILD.sel;
  const key = t + (BUILD.stone ? 's' : '') + (t === 'foundation' ? P.gx + ',' + P.gz + ',' + P.y.toFixed(1) : '');
  if (BUILD.ghostKey !== key) { if (BUILD.ghost) G.scene.remove(BUILD.ghost); const g = t === 'chest' ? new THREE.BoxGeometry(.9, .8, .6).translate(0, .4, 0) : t === 'campfire' ? GEO.fireStones : pieceGeo(t, BUILD.stone && BP[t].scost, { y: P.y, gx: P.gx, gz: P.gz }); BUILD.ghost = new THREE.Mesh(g, ghostOk); G.scene.add(BUILD.ghost); BUILD.ghostKey = key; }
  const ok = P.ok && affordable(t); BUILD.ghost.material = ok ? ghostOk : ghostBad; BUILD.ghost.visible = true;
  BUILD.ghost.position.set(P.x, P.y, P.z); BUILD.ghost.rotation.y = P.ry; BUILD.okNow = ok; BUILD.why = !P.ok ? P.why : !affordable(t) ? 'Not enough materials' : '';
  if (!BUILD.rmHi) { BUILD.rmHi = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff5040, wireframe: true })); G.scene.add(BUILD.rmHi); }
  BUILD.rmHi.visible = false;
}
function updateStructs(dt, t) {
  let fireNear = 0;
  for (const o of STRUCTS) {
    if (o.buildT !== undefined) { o.buildT += dt; const k = Math.min(1, o.buildT / .55); const e = 1 - Math.pow(1 - k, 3); o.grp.scale.set(1, .05 + .95 * e, 1); if (k >= 1) { o.grp.scale.set(1, 1, 1); delete o.buildT; } }
    if (o.type === 'campfire') {
      if (o.lit) { o.fuel -= dt; if (o.fuel <= 0) { o.lit = false; o.fuel = 0; } }
      const on = o.lit; o.flames[0].visible = o.flames[1].visible = on; o.logs.material.emissiveIntensity = on ? 1.5 + Math.sin(t * 7) * .3 : 0;
      if (on) { const d = Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z); if (d < 40) { o.flames[0].scale.set(.55 + Math.sin(t * 13) * .05, 1 + Math.sin(t * 9.7) * .15, 1); o.flames[1].scale.set(.4, .7 + Math.sin(t * 11.3 + 1) * .12, 1); if (Math.random() < dt * 14) emit(o.x + (Math.random() - .5) * .3, o.y + .5, o.z + (Math.random() - .5) * .3, (Math.random() - .5) * .4, 1.4 + Math.random(), (Math.random() - .5) * .4, 1.2, .045, 1, .55, .15, 1, -.05); if (Math.random() < dt * 3) emit(o.x, o.y + 1.1, o.z, (Math.random() - .5) * .3, .8, (Math.random() - .5) * .3, 3, .5, .25, .23, .22, .25, -.08); fireNear = Math.max(fireNear, 1 - d / 14); } }
    }
    if (o.type === 'torchpost' && o.flame) o.flame.scale.set(.25 + Math.sin(t * 12 + o.x) * .02, .45 + Math.sin(t * 9 + o.z) * .06, 1);
    if (o.type === 'furnace') { o.glow.material.emissiveIntensity = (o.hot || 0) > 0 ? 2 + Math.sin(t * 5) : 0; if (o.hot > 0) o.hot -= dt; }
    if (o.type === 'planter') { const g = clamp((worldTime() - o.grow) / 1, 0, 1); o.bush.scale.setScalar(.2 + g * .65); o.berries.visible = g >= 1; o.berries.scale.setScalar(.85); o.ripe = g >= 1; }
  }
  G.fireNear = fireNear;
  assignLights(dt);
}
// Light pool: only the nearest light sources get real point lights
const LIGHTPOOL = []; let lightT = 0;
function assignLights(dt) {
  lightT -= dt; if (lightT > 0 && LIGHTPOOL.length) { for (const l of LIGHTPOOL) if (l.src) { const s = l.src; l.light.intensity = (s.type === 'campfire' ? (s.lit ? 34 : 0) : 16) * (.85 + Math.sin(G.realTime * 13 + s.x) * .08 + Math.random() * .07); } return; }
  lightT = .5; if (!LIGHTPOOL.length) for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xff9a48, 0, 18, 1.5); G.scene.add(l); LIGHTPOOL.push({ light: l, src: null }); }
  const srcs = STRUCTS.filter(o => o.lightSrc && o.lit).map(o => [o, (o.x - PL.pos.x) ** 2 + (o.z - PL.pos.z) ** 2]).sort((a, b) => a[1] - b[1]);
  LIGHTPOOL.forEach((l, i) => { const s = srcs[i]; if (s && s[1] < 60 * 60) { l.src = s[0]; l.light.position.set(s[0].x, s[0].y + (s[0].type === 'campfire' ? .8 : 2.1), s[0].z); } else { l.src = null; l.light.intensity = 0; } });
}
function structVerb(o) {
  switch (o.type) {
    case 'campfire': return o.lit ? 'Cook / tend fire' : hasItem('wood', 2) ? 'Light fire (2 wood)' : 'Light fire (needs 2 wood)';
    case 'workbench': return 'Use workbench'; case 'furnace': return 'Use furnace'; case 'chest': return 'Open storage';
    case 'bed': return (G.world.tod > 19 || G.world.tod < 5) ? 'Sleep until dawn' : 'Rest & set respawn';
    case 'planter': return o.ripe ? 'Harvest berries' : 'Berries growing…';
  } return '';
}
function useStruct(o) {
  switch (o.type) {
    case 'campfire': if (!o.lit) { if (!removeItem('wood', 2)) { feed('You need 2 wood'); return; } startAction('gather', Math.atan2(o.x - PL.pos.x, o.z - PL.pos.z), () => { o.lit = true; o.fuel = 240; lightT = 0; sfx('ignite'); quest('fire'); feed('The fire crackles to life'); }); } else openPanel('inv', 'craft'); break;
    case 'workbench': case 'furnace': openPanel('inv', 'craft'); break;
    case 'chest': openStorage(o); break;
    case 'bed': PL.spawn = { x: o.x + 1.4, z: o.z }; if (G.world.tod > 19 || G.world.tod < 5) sleepNight(); else feed('Respawn point set'); break;
    case 'planter': if (o.ripe) { startAction('gather', null, () => { addItem('berries', 5); o.grow = worldTime(); o.rec.grow = o.grow; }); } break;
  }
}
function addFuel(o) { if (!removeItem('wood', 1)) { feed('No wood'); return; } o.fuel = Math.min(900, o.fuel + 120); o.lit = true; lightT = 0; sfx('ignite'); }
function structureCovers(x, z) {
  const f = FOUND.get(Math.round(x / CW) + ',' + Math.round(z / CW)); if (f && Math.abs(x - f.x) < 1.55 && Math.abs(z - f.z) < 1.55) return true;
  for (const o of STRUCTS) if (o.free && o.type !== 'bridge' && o.type !== 'fence' && (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r || .5) ** 2) return true;
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 1.2) return true;
  return false;
}
function roofAbove(x, y, z) { const gx = Math.round(x / CW), gz = Math.round(z / CW); for (let L = 1; L < 6; L++) { const c = CEIL.get(gx + ',' + gz + ',' + L); if (c && c.y > y - .5 && c.y < y + 6) return true; } for (const o of STRUCTS) if (o.type === 'tower' && Math.hypot(o.x - x, o.z - z) < 1.6 && y > o.y + 5 && y < o.y + 7) return true; return false; }
function placeStarterCamp() { placeStruct({ t: 'campfire', x: SPAWN.x, y: getH(SPAWN.x, SPAWN.z), z: SPAWN.z, ry: 0, fixed: true, lit: false, fuel: 0 }, true); }
