// ===================== PLAYER CHARACTER MODEL + PROCEDURAL ANIMATION =====================
const CH = ['rootY', 'pitch', 'roll', 'yaw', 'lean', 'spineTw', 'chest', 'neck', 'headP', 'headY', 'lSh', 'lShOut', 'lShTw', 'lEl', 'rSh', 'rShOut', 'rShTw', 'rEl', 'rWr', 'lHip', 'lHipOut', 'lKnee', 'lAnk', 'rHip', 'rHipOut', 'rKnee', 'rAnk'];
const CI = {}; CH.forEach((c, i) => CI[c] = i); const NC = CH.length;
const UPPER = new Float32Array(NC); ['lean', 'spineTw', 'chest', 'neck', 'headP', 'headY', 'lSh', 'lShOut', 'lShTw', 'lEl', 'rSh', 'rShOut', 'rShTw', 'rEl', 'rWr'].forEach(c => UPPER[CI[c]] = 1);
const FULL = new Float32Array(NC).fill(1);
const RIGHT_ARM = new Float32Array(NC); ['rSh', 'rShOut', 'rShTw', 'rEl', 'rWr'].forEach(c => RIGHT_ARM[CI[c]] = 1);
function P_(o) { const p = new Float32Array(NC); for (const k in o) p[CI[k]] = o[k]; return p; }

const ACTIONS = {
  chop: { dur: .95, hit: .5, mask: UPPER, keys: [[0, { rSh: .4, rEl: .5, lSh: .3, lEl: .5 }], [.36, { rSh: 2.5, rShOut: .3, rEl: 1.3, lSh: 2.1, lShOut: -.25, lEl: 1.5, spineTw: -.5, lean: -.08, chest: -.1 }], [.5, { rSh: .75, rShOut: .15, rEl: .2, lSh: .9, lShOut: -.3, lEl: .5, spineTw: .35, lean: .3, chest: .15 }], [.66, { rSh: .7, rEl: .25, lSh: .85, lShOut: -.3, lEl: .55, spineTw: .3, lean: .28, chest: .12 }], [1, { rSh: .4, rEl: .5, lSh: .3, lEl: .5 }]] },
  mine: { dur: 1.05, hit: .55, mask: FULL, keys: [[0, { rSh: .5, rEl: .5, lSh: .5, lEl: .5 }], [.4, { rSh: 3, rEl: 1, lSh: 2.8, lShOut: -.2, lEl: 1.2, lean: -.15, chest: -.15 }], [.55, { rSh: .6, rEl: .1, lSh: .7, lShOut: -.25, lEl: .3, lean: .45, chest: .2, rootY: -.1, lHip: .35, rHip: .35, lKnee: .55, rKnee: .55, lAnk: .2, rAnk: .2 }], [.7, { rSh: .6, rEl: .15, lSh: .7, lEl: .35, lean: .42, chest: .2, rootY: -.1, lHip: .35, rHip: .35, lKnee: .55, rKnee: .55, lAnk: .2, rAnk: .2 }], [1, { rSh: .5, rEl: .5, lSh: .5, lEl: .5 }]] },
  attack: { dur: .62, hit: .42, mask: UPPER, keys: [[0, { rSh: .5, rEl: .8 }], [.3, { rSh: 1.2, rEl: 1.9, rShOut: .2, spineTw: -.45, lSh: .6, lEl: 1 }], [.45, { rSh: 1.6, rEl: .05, spineTw: .4, lean: .25, lSh: .3, lEl: .8 }], [.62, { rSh: 1.5, rEl: .1, spineTw: .35, lean: .22, lSh: .3, lEl: .8 }], [1, { rSh: .5, rEl: .8 }]] },
  gather: { dur: 1.0, hit: .55, mask: FULL, lock: true, keys: [[0, {}], [.35, { rootY: -.42, lHip: 1.1, rHip: .5, lKnee: 1.6, rKnee: 1.3, lAnk: .5, rAnk: .65, lean: .55, rSh: 1.3, rEl: .2, lSh: .4, lEl: .6, headP: .4 }], [.62, { rootY: -.4, lHip: 1.1, rHip: .5, lKnee: 1.6, rKnee: 1.3, lAnk: .5, rAnk: .65, lean: .5, rSh: 1, rEl: 1, lSh: .4, lEl: .6, headP: .3 }], [1, {}]] },
  drink: { dur: 2.0, hit: .55, mask: FULL, lock: true, keys: [[0, {}], [.25, { rootY: -.52, lHip: 1.3, lKnee: 2, lAnk: .7, rHip: .1, rKnee: 1.9, rAnk: -.2, lean: .85, lSh: 1.4, rSh: 1.4, lEl: .5, rEl: .5, lShOut: -.2, rShOut: -.2, headP: .4 }], [.55, { rootY: -.52, lHip: 1.3, lKnee: 2, lAnk: .7, rHip: .1, rKnee: 1.9, rAnk: -.2, lean: .3, lSh: 1.3, rSh: 1.3, lEl: 2.1, rEl: 2.1, lShOut: -.25, rShOut: -.25, headP: -.25 }], [.8, { rootY: -.52, lHip: 1.3, lKnee: 2, lAnk: .7, rHip: .1, rKnee: 1.9, rAnk: -.2, lean: .3, lSh: 1.3, rSh: 1.3, lEl: 2.15, rEl: 2.15, lShOut: -.25, rShOut: -.25, headP: -.3 }], [1, {}]] },
  eat: { dur: 1.6, hit: .4, mask: UPPER, keys: [[0, { rSh: .3, rEl: .5 }], [.25, { rSh: 1.2, rShOut: -.25, rEl: 2.3, headP: .15 }], [.45, { rSh: 1.1, rShOut: -.2, rEl: 2.2, headP: .05 }], [.62, { rSh: 1.2, rShOut: -.25, rEl: 2.35, headP: .15 }], [.8, { rSh: 1.1, rEl: 2.2 }], [1, { rSh: .3, rEl: .5 }]] },
  build: { dur: 1.1, hit: .35, mask: UPPER, keys: [[0, { rSh: .4, rEl: .6 }], [.2, { rSh: 1.9, rEl: 1.6, lSh: .7, lEl: .9, lean: .1 }], [.35, { rSh: .8, rEl: .6, lSh: .7, lEl: .9, lean: .2 }], [.5, { rSh: 1.9, rEl: 1.6, lSh: .7, lEl: .9, lean: .1 }], [.65, { rSh: .8, rEl: .6, lSh: .7, lEl: .9, lean: .2 }], [1, { rSh: .4, rEl: .6 }]] },
  craft: { dur: 1.3, hit: .8, mask: UPPER, lock: true, keys: [[0, {}], [.2, { lSh: .9, lEl: 1.5, rSh: .9, rEl: 1.5, headP: .35, lean: .15, lShOut: -.15, rShOut: -.15 }], [.4, { lSh: .9, lEl: 1.5, rSh: 1.05, rEl: 1.2, headP: .35, lean: .15 }], [.6, { lSh: .9, lEl: 1.5, rSh: .85, rEl: 1.65, headP: .35, lean: .15 }], [.8, { lSh: .9, lEl: 1.5, rSh: 1, rEl: 1.3, headP: .35, lean: .15 }], [1, {}]] },
  interact: { dur: 1.2, hit: .5, mask: FULL, lock: true, keys: [[0, {}], [.3, { rootY: -.25, lHip: .6, rHip: .6, lKnee: 1, rKnee: 1, lAnk: .4, rAnk: .4, lean: .4, rSh: 1.2, rEl: .3, headP: .2 }], [.7, { rootY: -.25, lHip: .6, rHip: .6, lKnee: 1, rKnee: 1, lAnk: .4, rAnk: .4, lean: .4, rSh: 1, rEl: .45, headP: .1 }], [1, {}]] },
  cast: { dur: .9, hit: .5, mask: UPPER, keys: [[0, { rSh: .8, rEl: .6 }], [.3, { rSh: 2.6, rEl: 1, spineTw: -.3 }], [.5, { rSh: 1, rEl: .2, spineTw: .2, lean: .15 }], [1, { rSh: .9, rEl: .6 }]] },
  reel: { dur: .8, hit: .3, mask: UPPER, keys: [[0, { rSh: .9, rEl: .6 }], [.4, { rSh: 2, rEl: 1.2, lean: -.15 }], [1, { rSh: .9, rEl: .6 }]] },
};
for (const k in ACTIONS) ACTIONS[k].keys = ACTIONS[k].keys.map(([t, o]) => [t, P_(o)]);
const CARRY = P_({ rSh: 2.3, rShOut: .35, rEl: 2.4, lSh: .9, lEl: 1.5, lShOut: -.1, lean: .08, headY: .15 });

const RIG = {};
const AN = { cur: new Float32Array(NC), out: new Float32Array(NC), tmp: new Float32Array(NC), tmp2: new Float32Array(NC), ph: 0, swimW: 0, climbW: 0, airW: 0, landW: 0, crouchW: 0, carryW: 0, blink: 0, tail: 0, tailV: 0, act: null };
function buildCharacter() {
  const M = (c, r = .8, extra = {}) => new ToonStd(Object.assign({ color: c, roughness: r }, extra));
  const fabric = canvasTex(64, 64, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 200 + ((x + y) % 4 < 2 ? 25 : 0) + Math.random() * 30; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.min(255, v); im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  fabric.repeat.set(3, 3);
  const mat = {
    skin: M(0xffc28f, .55), tunic: M(0x2fc24a, .88, { map: fabric }), tunicDark: M(0x1f9a38, .9, { map: fabric }), pants: M(0x2f6bff, .9, { map: fabric }),
    leather: M(0x9a5a2a, .62), boot: M(0x5a3418, .7), scarf: M(0xff4757, .9, { map: fabric }), hair: M(0x4a2a14, .65), eye: M(0x1a120c, .2), white: M(0xf4efe6, .3), metal: M(0x9a9184, .4, { metalness: .7 }), fur: M(0x8c7a64, 1), roll: M(0x7a6a4a, .95, { map: fabric })
  };
  RIG.mat = mat;
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const grp = (x, y, z, parent) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const root = new THREE.Group(); RIG.root = root;
  const hips = grp(0, .95, 0, root); RIG.hips = hips;
  mesh(new THREE.SphereGeometry(.155, 16, 12), mat.pants, 0, -.02, 0, hips).scale.set(1, .72, .82);
  mesh(new THREE.TorusGeometry(.158, .026, 8, 24), mat.leather, 0, .06, 0, hips).rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(.05, .04, .02), mat.metal, 0, .06, .16, hips);
  const pouch = mesh(new THREE.BoxGeometry(.1, .12, .07), mat.leather, .16, -.02, .02, hips); pouch.rotation.y = .4;
  RIG.satchel = mesh(new THREE.BoxGeometry(.16, .16, .08), mat.leather, -.17, -.05, -.06, hips); RIG.satchel.rotation.y = -.5;
  // legs
  for (const side of [1, -1]) {
    const L = side > 0 ? 'l' : 'r';
    const hip = grp(side * .092, -.02, 0, hips); RIG[L + 'Hip'] = hip;
    mesh(new THREE.CapsuleGeometry(.068, .3, 4, 12), mat.pants, 0, -.2, 0, hip);
    const knee = grp(0, -.42, 0, hip); RIG[L + 'Knee'] = knee;
    mesh(new THREE.CapsuleGeometry(.053, .3, 4, 10), mat.pants, 0, -.17, 0, knee);
    mesh(cylAlong(.062, .067, .22, 12, 1, false), mat.boot, 0, -.42, 0, knee);
    mesh(new THREE.TorusGeometry(.066, .012, 6, 14), mat.leather, 0, -.2, 0, knee).rotation.x = Math.PI / 2;
    const ank = grp(0, -.42, 0, knee); RIG[L + 'Ank'] = ank;
    const foot = mesh(new THREE.CapsuleGeometry(.05, .16, 4, 8), mat.boot, 0, -.035, .055, ank); foot.rotation.x = Math.PI / 2; foot.scale.set(1.15, 1, .75);
    // coat tail panel follows thigh
    const tailG = new THREE.CylinderGeometry(.17, .23, .3, 10, 1, true, side > 0 ? -Math.PI * .05 : Math.PI * .05, Math.PI * .95); tailG.translate(0, -.15, 0);
    const tail = new THREE.Group(); tail.position.set(0, -.02, 0); hips.add(tail); mesh(tailG, mat.tunic, -side * .0, 0, 0, tail).rotation.y = side > 0 ? 0 : Math.PI; RIG[L + 'Tail'] = tail;
  }
  // torso
  const spine = grp(0, .08, 0, hips); RIG.spine = spine;
  const torsoProfile = [[.0, -.05], [.16, -.05], [.165, .05], [.17, .15], [.19, .28], [.2, .36], [.16, .43], [.06, .47], [0, .47]].map(p => new THREE.Vector2(p[0], p[1]));
  const torso = new THREE.LatheGeometry(torsoProfile, 18); torso.scale(1, 1, .74);
  mesh(torso, mat.tunic, 0, 0, 0, spine);
  const chest = grp(0, .26, 0, spine); RIG.chest = chest;
  mesh(new THREE.TorusGeometry(.085, .04, 8, 18), mat.scarf, 0, .2, .0, chest).rotation.x = Math.PI / 2 - .2;
  const scarfTail = mesh(new THREE.BoxGeometry(.07, .2, .02), mat.scarf, .05, .1, .13, chest); scarfTail.rotation.z = .2; RIG.scarfTail = scarfTail;
  mesh(new THREE.BoxGeometry(.045, .5, .02), mat.leather, .06, 0, .14, chest).rotation.z = -.5;
  RIG.mantle = mesh(new THREE.SphereGeometry(.25, 16, 8, 0, TAU, 0, Math.PI * .42), mat.fur, 0, .1, -.01, chest); RIG.mantle.scale.set(1.05, .9, .82); RIG.mantle.visible = false;
  // backpack
  const pack = grp(0, .02, -.17, chest); RIG.pack = pack;
  mesh(new THREE.BoxGeometry(.3, .36, .15), mat.leather, 0, 0, -.02, pack);
  mesh(new THREE.BoxGeometry(.26, .12, .04), mat.leather, 0, -.06, -.11, pack);
  const roll = mesh(new THREE.CylinderGeometry(.07, .07, .36, 12), mat.roll, 0, .23, -.02, pack); roll.rotation.z = Math.PI / 2;
  pack.visible = false;
  // neck + head
  const neck = grp(0, .44 - .26, 0, chest); RIG.neck = neck;
  mesh(cylAlong(.045, .042, .1, 10, 1), mat.skin, 0, 0, 0, neck);
  const head = grp(0, .1, .01, neck); RIG.head = head;
  const skull = mesh(new THREE.SphereGeometry(.112, 20, 16), mat.skin, 0, .09, 0, head); skull.scale.set(.93, 1.06, 1);
  mesh(new THREE.SphereGeometry(.06, 12, 8), mat.skin, 0, .03, .045, head).scale.set(1.25, .8, 1);   // jaw
  const nose = mesh(new THREE.ConeGeometry(.018, .045, 6), mat.skin, 0, .085, .11, head); nose.rotation.x = Math.PI / 2 + .3;
  for (const s of [1, -1]) {
    mesh(new THREE.SphereGeometry(.02, 10, 8), mat.skin, s * .108, .09, -.005, head).scale.set(.5, 1.2, .9);
    const eyeG = grp(s * .04, .105, .09, head); RIG['eye' + s] = eyeG;
    mesh(new THREE.SphereGeometry(.017, 10, 8), mat.white, 0, 0, 0, eyeG).scale.set(1, .8, .6);
    mesh(new THREE.SphereGeometry(.0095, 8, 6), mat.eye, 0, 0, .009, eyeG);
    const brow = mesh(new THREE.BoxGeometry(.04, .008, .012), mat.hair, s * .041, .132, .1, head); brow.rotation.z = -s * .12;
  }
  const hair = mesh(new THREE.SphereGeometry(.122, 20, 12, 0, TAU, 0, Math.PI * .56), mat.hair, 0, .1, -.008, head); hair.rotation.x = -.32; hair.scale.set(.98, 1.04, 1.02);
  mesh(new THREE.SphereGeometry(.12, 16, 10, Math.PI * .1, Math.PI * .8, Math.PI * .3, Math.PI * .45), mat.hair, 0, .09, -.012, head).rotation.y = Math.PI;
  const pt = grp(0, .13, -.11, head); RIG.pony = pt;
  mesh(new THREE.CapsuleGeometry(.035, .16, 4, 8), mat.hair, 0, -.1, -.02, pt).rotation.x = .25;
  mesh(new THREE.TorusGeometry(.03, .01, 6, 10), mat.leather, 0, -.005, 0, pt).rotation.x = Math.PI / 2;
  // arms
  for (const side of [1, -1]) {
    const L = side > 0 ? 'l' : 'r';
    const sh = grp(side * .205, .16, -.01, chest); RIG[L + 'Sh'] = sh;
    mesh(new THREE.SphereGeometry(.07, 12, 10), mat.tunic, 0, -.01, 0, sh);
    mesh(new THREE.CapsuleGeometry(.05, .2, 4, 10), mat.tunic, 0, -.14, 0, sh);
    const el = grp(0, -.29, 0, sh); RIG[L + 'El'] = el;
    mesh(new THREE.CapsuleGeometry(.043, .19, 4, 10), mat.skin, 0, -.12, 0, el);
    mesh(cylAlong(.052, .047, .13, 10, 1), mat.leather, 0, -.2, 0, el);
    const hand = grp(0, -.255, 0, el); RIG[L + 'Hand'] = hand;
    const hm = mesh(new THREE.SphereGeometry(.045, 10, 8), mat.leather, 0, -.04, .005, hand); hm.scale.set(.85, 1.15, .6);
    mesh(new THREE.CapsuleGeometry(.014, .04, 2, 6), mat.leather, side * -.035, -.03, .02, hand).rotation.z = side * .6;
    if (side < 0) { const hold = grp(0, -.05, .01, hand); RIG.hold = hold; }
  }
  // chunky, friendly proportions (arcade look)
  head.scale.setScalar(1.3); head.position.y += .02;
  for (const j of [RIG.lSh, RIG.rSh, RIG.lEl, RIG.rEl, RIG.lHip, RIG.rHip, RIG.lKnee, RIG.rKnee]) for (const c of j.children) if (c.isMesh) { c.scale.x *= 1.3; c.scale.z *= 1.3; }
  for (const c of spine.children) if (c.isMesh) { c.scale.x *= 1.12; c.scale.z *= 1.12; }
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  G.scene.add(root);
  // torch light (shared)
  RIG.torchLight = new THREE.PointLight(0xff9a40, 0, 16, 1.6); RIG.torchLight.castShadow = false; G.scene.add(RIG.torchLight);
  RIG.heldCache = {}; RIG.heldId = null;
}

// ----- held item meshes -----
function heldMesh(id) {
  if (RIG.heldCache[id] !== undefined) return RIG.heldCache[id];
  const g = new THREE.Group(); const wood = new ToonStd({ color: 0x7a5636, roughness: .8 }); const stone = new ToonStd({ color: 0x77736c, roughness: .7 }); const iron = RIG.mat.metal; const cord = RIG.mat.leather;
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const handle = (len) => add(new THREE.CylinderGeometry(.018, .022, len, 8), wood, 0, 0, len / 2 - .08, Math.PI / 2);
  if (id === 'axe' || id === 'iron_axe') { handle(.62); const hm = id === 'axe' ? stone : iron; add(new THREE.BoxGeometry(.035, .13, .14), hm, 0, .03, .48); add(new THREE.BoxGeometry(.02, .17, .05), hm, 0, .05, .54); add(new THREE.TorusGeometry(.028, .01, 5, 10), cord, 0, 0, .47, 0, Math.PI / 2); }
  else if (id === 'pickaxe' || id === 'iron_pick') { handle(.64); const hm = id === 'pickaxe' ? stone : iron; const pg = new THREE.CylinderGeometry(.02, .03, .36, 6); add(pg, hm, 0, 0, .5, 0, 0, Math.PI / 2 - .1).scale.set(1, 1, .7); }
  else if (id === 'spear') { add(new THREE.CylinderGeometry(.017, .02, 1.7, 8), wood, 0, 0, .55, Math.PI / 2); add(new THREE.ConeGeometry(.04, .2, 5), stone, 0, 0, 1.45, Math.PI / 2); }
  else if (id === 'torch' || id === 'lantern') {
    if (id === 'torch') { add(new THREE.CylinderGeometry(.022, .018, .5, 8), wood, 0, 0, .18, Math.PI / 2 - .7); add(new THREE.CylinderGeometry(.035, .03, .1, 8), cord, 0, .25, .37, Math.PI / 2 - .7); }
    else { add(new THREE.BoxGeometry(.12, .16, .12), new ToonStd({ color: 0xffd28a, emissive: 0xffa040, emissiveIntensity: 3 }), 0, -.12, .05); }
    const fl = add(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: .9 }), 0, id === 'torch' ? .3 : -.12, id === 'torch' ? .42 : .05); fl.userData.flame = true; g.userData.flame = fl;
  }
  else if (id === 'rod') { add(new THREE.CylinderGeometry(.01, .018, 1.6, 6), wood, 0, 0, .7, Math.PI / 2 - .3); }
  else if (id === 'hammer') { handle(.35); add(new THREE.BoxGeometry(.05, .06, .12), stone, 0, 0, .25, 0, Math.PI / 2); }
  else if (id === 'food') { add(new THREE.SphereGeometry(.045, 8, 6), new ToonStd({ color: 0x9a3a2a, roughness: .6 }), 0, -.02, .05); }
  else if (id === 'waterskin') { add(new THREE.SphereGeometry(.07, 10, 8), cord, 0, -.04, .05).scale.set(1, 1.3, .7); }
  else { RIG.heldCache[id] = null; return null; }
  g.visible = false; RIG.hold.add(g); RIG.heldCache[id] = g; return g;
}
function setHeld(id) {
  if (RIG.heldId === id) return; if (RIG.heldId && RIG.heldCache[RIG.heldId]) RIG.heldCache[RIG.heldId].visible = false;
  RIG.heldId = id; const m = id ? heldMesh(id) : null; if (m) m.visible = true;
}

// ----- pose generation -----
function evalAction(out, act, t) {
  const K = act.keys; if (t <= K[0][0]) { out.set(K[0][1]); return; } if (t >= K[K.length - 1][0]) { out.set(K[K.length - 1][1]); return; }
  for (let i = 0; i < K.length - 1; i++) if (t >= K[i][0] && t <= K[i + 1][0]) { let u = (t - K[i][0]) / (K[i + 1][0] - K[i][0]); u = u * u * (3 - 2 * u); const a = K[i][1], b = K[i + 1][1]; for (let c = 0; c < NC; c++) out[c] = a[c] + (b[c] - a[c]) * u; return; }
}
function genLoco(p, t, ph, m, k, cr) {
  p.fill(0);
  const br = Math.sin(t * 1.7), im = 1 - m;
  // idle
  p[CI.rootY] = (-.004 + br * .004) * im; p[CI.chest] = .025 * br * im; p[CI.lShOut] = .1 * im; p[CI.rShOut] = .1 * im; p[CI.lEl] = .18 * im; p[CI.rEl] = .2 * im; p[CI.lSh] = .03 * im; p[CI.rSh] = .05 * im;
  p[CI.headY] = (Math.sin(t * .31) * .18 + Math.sin(t * .13) * .1) * im; p[CI.headP] = Math.sin(t * .23) * .05 * im; p[CI.roll] = .018 * Math.sin(t * .45) * im;
  p[CI.lHipOut] = .05 * im; p[CI.rHipOut] = .05 * im; p[CI.lKnee] = .06 * im; p[CI.rKnee] = .06 * im; p[CI.rHip] = .02 * im;
  // gait
  if (m > 0) {
    const s = Math.sin(ph), c = Math.cos(ph), s2 = -s, c2 = -c; const amp = lerp(.42, .8, k) * (1 - cr * .35), kA = lerp(.85, 1.55, k);
    const lK = .08 + kA * Math.pow(Math.max(0, c), 1.4) + .14 * Math.max(0, -c) * (.3 + k), rK = .08 + kA * Math.pow(Math.max(0, c2), 1.4) + .14 * Math.max(0, -c2) * (.3 + k);
    p[CI.lHip] += m * (amp * s + k * .12); p[CI.rHip] += m * (amp * s2 + k * .12); p[CI.lKnee] += m * lK; p[CI.rKnee] += m * rK;
    p[CI.lAnk] += m * (lK - .08) * .5; p[CI.rAnk] += m * (rK - .08) * .5;
    const aA = lerp(.32, 1.05, k); p[CI.lSh] += m * (-aA * s + .06 + k * .1); p[CI.rSh] += m * (-aA * s2 + .06 + k * .1);
    const eB = lerp(.28, 1.5, k); p[CI.lEl] += m * (eB + .25 * Math.max(0, -s) * (1 + k)); p[CI.rEl] += m * (eB + .25 * Math.max(0, -s2) * (1 + k));
    p[CI.lShOut] += m * .07; p[CI.rShOut] += m * .07;
    p[CI.lean] += m * lerp(.05, .3, k); p[CI.spineTw] += m * .14 * s * (.5 + k); p[CI.headY] += -m * .1 * s * (.5 + k); p[CI.headP] += m * k * -.12;
    p[CI.rootY] += m * (-.84 * (1 - Math.cos(amp * Math.abs(s))) * (1 - k * .55) - k * .03);
    p[CI.roll] += m * .035 * s * (1 - k);
  }
  if (cr > 0) {
    p[CI.rootY] -= .34 * cr; p[CI.lHip] += .9 * cr; p[CI.rHip] += .9 * cr; p[CI.lKnee] += 1.45 * cr; p[CI.rKnee] += 1.45 * cr; p[CI.lAnk] += .55 * cr; p[CI.rAnk] += .55 * cr;
    p[CI.lean] += .32 * cr; p[CI.lSh] += .3 * cr; p[CI.rSh] += .3 * cr; p[CI.lEl] += .5 * cr; p[CI.rEl] += .5 * cr; p[CI.headP] -= .2 * cr;
  }
}
function genSwim(p, t, m) {
  p.fill(0); const ph = t * 4.2; const c = (Math.sin(ph) + 1) / 2;
  p[CI.pitch] = lerp(.18, 1.32, m); p[CI.headP] = -lerp(.05, 1.05, m);
  // breaststroke while moving, sculling while treading
  p[CI.lSh] = lerp(.4 + Math.sin(t * 3) * .15, lerp(1.2, 2.9, c), m); p[CI.rSh] = p[CI.lSh];
  p[CI.lShOut] = lerp(.95 + Math.sin(t * 3) * .25, lerp(1.1, .15, c), m); p[CI.rShOut] = p[CI.lShOut];
  p[CI.lEl] = lerp(.9, lerp(1.4, .15, c), m); p[CI.rEl] = p[CI.lEl];
  const kk = Math.sin(t * (m > .5 ? 7 : 3.5));
  p[CI.lHip] = lerp(.45 + kk * .3, .1 + kk * .28, m); p[CI.rHip] = lerp(.45 - kk * .3, .1 - kk * .28, m);
  p[CI.lKnee] = lerp(.9 + kk * .4, .35 + Math.max(0, kk) * .3, m); p[CI.rKnee] = lerp(.9 - kk * .4, .35 + Math.max(0, -kk) * .3, m);
  p[CI.lAnk] = -.5; p[CI.rAnk] = -.5; p[CI.rootY] = 0;
}
function genClimb(p, t, ph) {
  p.fill(0); const s = Math.sin(ph);
  p[CI.lean] = -.05; p[CI.headP] = -.35; p[CI.lSh] = 2.4 + .45 * s; p[CI.rSh] = 2.4 - .45 * s; p[CI.lEl] = .7 - .4 * s; p[CI.rEl] = .7 + .4 * s; p[CI.lShOut] = .25; p[CI.rShOut] = .25;
  p[CI.lHip] = .65 - .45 * s; p[CI.rHip] = .65 + .45 * s; p[CI.lKnee] = 1.1 - .5 * s; p[CI.rKnee] = 1.1 + .5 * s; p[CI.lAnk] = .3; p[CI.rAnk] = .3; p[CI.rootY] = -.05;
}
function genAir(p, vy) {
  p.fill(0); const up = smoothstep(-2, 4, vy);
  p[CI.lHip] = lerp(.35, .95, up); p[CI.lKnee] = lerp(.55, 1.35, up); p[CI.rHip] = lerp(.2, -.15, up); p[CI.rKnee] = lerp(.4, .45, up); p[CI.lAnk] = .3; p[CI.rAnk] = .1;
  p[CI.lSh] = lerp(.5, 1.0, up); p[CI.rSh] = lerp(.4, -.35, up); p[CI.lShOut] = lerp(.7, .25, up); p[CI.rShOut] = lerp(.7, .3, up); p[CI.lEl] = .7; p[CI.rEl] = .6; p[CI.lean] = lerp(-.05, .12, up); p[CI.headP] = lerp(.15, -.05, up);
}
const LANDP = P_({ rootY: -.24, lHip: .62, rHip: .62, lKnee: 1.15, rKnee: 1.15, lAnk: .5, rAnk: .5, lean: .28, lSh: .35, rSh: .35, lShOut: .3, rShOut: .3, lEl: .6, rEl: .6 });

function animateCharacter(dt, t) {
  const pl = PL; const out = AN.out, tmp = AN.tmp;
  // locomotion
  const spd = pl.hspeed; const k = clamp((spd - 2.2) / (7.2 - 2.2), 0, 1); const m = clamp(spd / 1.1, 0, 1);
  const stride = spd < 2.2 ? lerp(1.15, 1.5, spd / 2.2) : lerp(1.5, 3.0, k);
  if (!pl.swimming && !pl.climbing && pl.onGround) {
    const prev = AN.ph; AN.ph += pl.moved / stride * TAU;
    if (spd > .4) { const a = Math.floor((prev - Math.PI / 2) / Math.PI), b = Math.floor((AN.ph - Math.PI / 2) / Math.PI); if (b !== a) onFootstep(); }
  }
  AN.crouchW = damp(AN.crouchW, pl.crouch && !pl.swimming ? 1 : 0, 10, dt);
  genLoco(out, t, AN.ph, m, k, AN.crouchW);
  // swim / climb / air layers
  AN.swimW = damp(AN.swimW, pl.swimming ? 1 : 0, 6, dt);
  if (AN.swimW > .01) { genSwim(tmp, t, clamp(spd / 2, 0, 1)); for (let i = 0; i < NC; i++) out[i] = lerp(out[i], tmp[i], AN.swimW); }
  AN.climbW = damp(AN.climbW, pl.climbing ? 1 : 0, 10, dt);
  if (AN.climbW > .01) { genClimb(tmp, t, pl.climbPh); for (let i = 0; i < NC; i++) out[i] = lerp(out[i], tmp[i], AN.climbW); }
  AN.airW = damp(AN.airW, (!pl.onGround && !pl.swimming && !pl.climbing && pl.airT > .12) ? 1 : 0, 12, dt);
  if (AN.airW > .01) { genAir(tmp, pl.vel.y); for (let i = 0; i < NC; i++) out[i] = lerp(out[i], tmp[i], AN.airW); }
  AN.landW = Math.max(0, AN.landW - dt * 3.2);
  if (AN.landW > 0) { const w = Math.sin(Math.min(1, AN.landW) * Math.PI * .5) * pl.landStr; for (let i = 0; i < NC; i++) out[i] = lerp(out[i], LANDP[i], w * (UPPER[i] ? .6 : 1)); }
  // carry
  AN.carryW = damp(AN.carryW, pl.carry ? 1 : 0, 8, dt);
  if (AN.carryW > .01) for (let i = 0; i < NC; i++) if (UPPER[i]) out[i] = lerp(out[i], CARRY[i] + (i === CI.lean ? out[i] : 0), AN.carryW);
  // actions
  const a = pl.action;
  if (a) {
    const def = ACTIONS[a.name]; const u = clamp(a.t / def.dur, 0, 1);
    evalAction(tmp, def, u); const env = smoothstep(0, .12, a.t) * (1 - smoothstep(def.dur - .16, def.dur, a.t));
    for (let i = 0; i < NC; i++) { const w = env * def.mask[i]; if (w > 0) out[i] = lerp(out[i], tmp[i] + (i === CI.lean && def.mask !== FULL ? 0 : 0), w); }
  }
  // look toward target
  if (pl.lookTarget && !pl.swimming) { const ang = wrapAngle(Math.atan2(pl.lookTarget.x - pl.pos.x, pl.lookTarget.z - pl.pos.z) - pl.yaw); out[CI.headY] += clamp(ang, -.9, .9) * .7; }
  // foot IK on terrain
  if (pl.onGround && !pl.swimming && !pl.climbing && pl.onTerrain) {
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw); const rx = -c, rz = s; // right vector (character right = -x local)
    const fz = Math.sin(AN.ph) * .25 * m; const fx = Math.sin(pl.yaw), fzz = Math.cos(pl.yaw);
    const hC = pl.pos.y;
    const hL = getH(pl.pos.x - rx * .1 + fx * fz, pl.pos.z - rz * .1 + fzz * fz) - hC, hR = getH(pl.pos.x + rx * .1 - fx * fz, pl.pos.z + rz * .1 - fzz * fz) - hC;
    const lower = clamp(Math.min(hL, hR, 0), -.3, 0); const w = 1 - k * .7;
    out[CI.rootY] += lower * w;
    const lL = clamp(hL - lower, 0, .35) * w, lR = clamp(hR - lower, 0, .35) * w;
    out[CI.lHip] += lL * 1.2; out[CI.lKnee] += lL * 2.4; out[CI.lAnk] += lL * 1.2; out[CI.rHip] += lR * 1.2; out[CI.rKnee] += lR * 2.4; out[CI.rAnk] += lR * 1.2;
  }
  // smooth to remove any snapping
  const cur = AN.cur; const r = 1 - Math.exp(-22 * dt);
  for (let i = 0; i < NC; i++) cur[i] += (out[i] - cur[i]) * r;
  applyPose(cur, dt, t);
}
function applyPose(p, dt, t) {
  const R = RIG;
  R.hips.position.y = .95 + p[CI.rootY]; R.hips.rotation.set(p[CI.pitch], p[CI.yaw], p[CI.roll]);
  R.spine.rotation.set(p[CI.lean], p[CI.spineTw], 0); R.chest.rotation.x = p[CI.chest]; R.neck.rotation.x = p[CI.neck] - p[CI.lean] * .3; R.head.rotation.set(p[CI.headP], p[CI.headY], 0);
  R.lSh.rotation.set(-p[CI.lSh], p[CI.lShTw], p[CI.lShOut]); R.rSh.rotation.set(-p[CI.rSh], p[CI.rShTw], -p[CI.rShOut]);
  R.lEl.rotation.x = -p[CI.lEl]; R.rEl.rotation.x = -p[CI.rEl]; R.rHand.rotation.x = -p[CI.rWr];
  R.lHip.rotation.set(-p[CI.lHip], 0, p[CI.lHipOut]); R.rHip.rotation.set(-p[CI.rHip], 0, -p[CI.rHipOut]);
  R.lKnee.rotation.x = p[CI.lKnee]; R.rKnee.rotation.x = p[CI.rKnee]; R.lAnk.rotation.x = -p[CI.lAnk]; R.rAnk.rotation.x = -p[CI.rAnk];
  R.lTail.rotation.x = -Math.max(p[CI.lHip], 0) * .55 - Math.max(-p[CI.lHip], 0) * .2 - Math.max(p[CI.rHip], 0) * .2; R.rTail.rotation.x = Math.max(-p[CI.rHip], 0) * .55 + Math.max(p[CI.rHip], 0) * .05 + Math.max(p[CI.lHip], 0) * .1;
  // blink
  AN.blink -= dt; const bl = AN.blink < .12 && AN.blink > 0 ? .1 : 1; if (AN.blink < 0) AN.blink = 2 + Math.random() * 4; R.eye1.scale.y = bl; R['eye-1'].scale.y = bl;
  // ponytail spring
  const target = -(PL.hspeed * .12) - p[CI.lean] * .8 - p[CI.pitch] * .9 + Math.sin(AN.ph * 2) * .06 * clamp(PL.hspeed / 3, 0, 1);
  AN.tailV += ((target - AN.tail) * 60 - AN.tailV * 9) * dt; AN.tail += AN.tailV * dt; R.pony.rotation.x = AN.tail * -1 + .1;
  R.scarfTail.rotation.x = -PL.hspeed * .08 + Math.sin(t * 6) * .04 * PL.hspeed * .2;
}
