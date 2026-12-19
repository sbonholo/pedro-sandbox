// ===================== WILDLIFE =====================
const ANIMALS = [];
const SPECIES = {};
const AMAT = {};
function colGrad(geo, top, bot, y0, y1) { const P = geo.attributes.position; const c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const t = smoothstep(y0, y1, P.getY(i)); c[i * 3] = lerp(bot.r, top.r, t); c[i * 3 + 1] = lerp(bot.g, top.g, t); c[i * 3 + 2] = lerp(bot.b, top.b, t); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; }
function amat(key, color, rough = .85, extra = {}) { if (!AMAT[key]) AMAT[key] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, vertexColors: true }, extra)); return AMAT[key]; }

function buildQuad(sp, opts = {}) {
  const { bl, br, legH, legR, neckL, neckR, headL, headR, col, belly } = sp; const mat = opts.mat || amat(sp.key, 0xffffff, sp.rough || .9);
  const cT = new THREE.Color(col), cB = new THREE.Color(belly);
  const M = (g, m, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const root = new THREE.Group(); const rig = { root, legs: [] };
  const body = new THREE.Group(); body.position.y = legH + br * .45; root.add(body); rig.body = body;
  const bg = new THREE.CapsuleGeometry(br, bl, 6, 14); bg.rotateX(Math.PI / 2); bg.scale(1, sp.bodySy || .92, 1); colGrad(bg, cT, cB, -br * .6, br * .3); M(bg, mat, 0, 0, 0, body);
  if (sp.hump) { const hg = new THREE.SphereGeometry(br * .8, 12, 8); colGrad(hg, cT, cT, 0, 1); M(hg, mat, 0, br * .45, bl * .3, body); }
  if (sp.ruff) { const rg = new THREE.SphereGeometry(br * 1.05, 12, 8); colGrad(rg, cT, cB, -br * .3, br * .5); M(rg, mat, 0, br * .1, bl * .45, body).scale.set(1, 1.05, .9); }
  const neck = new THREE.Group(); neck.position.set(0, br * .35, bl * .5); body.add(neck); rig.neck = neck;
  const ng = new THREE.CapsuleGeometry(neckR, neckL, 4, 10); ng.translate(0, neckL / 2, 0); colGrad(ng, cT, cB, 0, neckL * .3); M(ng, mat, 0, 0, 0, neck);
  const head = new THREE.Group(); head.position.set(0, neckL + neckR * .3, 0); neck.add(head); rig.head = head;
  const hg = new THREE.CapsuleGeometry(headR, headL, 5, 12); hg.rotateX(Math.PI / 2); hg.scale(1, .9, 1); hg.translate(0, 0, headL * .35); colGrad(hg, cT, cB, -headR, headR * .5);
  const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const z = hp.getZ(i); const t = smoothstep(-.1, headL, z); hp.setX(i, hp.getX(i) * (1 - t * (sp.snoutTaper || .45))); hp.setY(i, hp.getY(i) * (1 - t * (sp.snoutTaper || .45) * .7) - t * headR * .2); } hg.computeVertexNormals();
  M(hg, mat, 0, 0, 0, head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(headR * .3, 8, 6), AMAT.nose || (AMAT.nose = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: .35 }))); nose.position.set(0, -headR * .15, headL * .92 + headR * .1); head.add(nose);
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(headR * .16, 8, 6), AMAT.eye || (AMAT.eye = new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: .1 }))); e.position.set(s * headR * .62, headR * .3, headL * .3); head.add(e);
    const spec = new THREE.Mesh(new THREE.SphereGeometry(headR * .05, 6, 4), AMAT.spec || (AMAT.spec = new THREE.MeshBasicMaterial({ color: 0xffffff }))); spec.position.set(s * headR * .7, headR * .36, headL * .34); head.add(spec);
    const eg = new THREE.ConeGeometry(sp.earR || headR * .35, sp.earL || headR * 1.1, 6); eg.translate(0, (sp.earL || headR * 1.1) / 2, 0); colGrad(eg, sp.earTip ? new THREE.Color(sp.earTip) : cT, cT, 0, sp.earL || .1);
    const ear = new THREE.Group(); ear.position.set(s * headR * .55, headR * .7, 0); ear.rotation.set(-.2, 0, -s * (sp.earSpread || .45)); head.add(ear); M(eg, mat, 0, 0, 0, ear).scale.set(1, 1, .45); rig['ear' + s] = ear;
  }
  if (sp.antlers) {
    const ag = []; for (const s of [1, -1]) { const b = cylAlong(.022, .012, .55, 5, 1); placeBranch(b, .45, s > 0 ? -Math.PI / 2 + .3 : Math.PI / 2 - .3, s * headR * .4, headR * .8, 0); ag.push(b);
      for (let k = 0; k < 3; k++) { const t = cylAlong(.012, .006, .22, 4, 1); placeBranch(t, .2 + k * .2, s > 0 ? -Math.PI / 2 + 1.2 : Math.PI / 2 - 1.2, s * (headR * .4 + .1 + k * .09), headR * .8 + .18 + k * .12, .03); ag.push(t); } }
    const am = new THREE.Mesh(mergeGeos(ag), opts.antlerMat || amat('antler', 0xd8c8a8, .6)); head.add(am); rig.antlers = am;
  }
  const legX = br * .62, legZ = bl * .46;
  [[legX, legZ, 1], [-legX, legZ, 1], [legX, -legZ, -1], [-legX, -legZ, -1]].forEach(([x, z, front], i) => {
    const hip = new THREE.Group(); hip.position.set(x, -br * .4, z); body.add(hip);
    const ur = legR * (front > 0 ? 1.15 : 1.6); const ug = new THREE.CapsuleGeometry(ur, legH * .38, 4, 8); ug.translate(0, -legH * .25, 0); colGrad(ug, cT, cT.clone().lerp(cB, .3), -legH * .5, 0); M(ug, mat, 0, 0, 0, hip);
    const knee = new THREE.Group(); knee.position.y = -legH * .5; hip.add(knee);
    const lg = new THREE.CapsuleGeometry(legR * .8, legH * .4, 4, 8); lg.translate(0, -legH * .25, 0); colGrad(lg, cT, new THREE.Color(sp.foot || col).multiplyScalar(.7), -legH * .5, 0); M(lg, mat, 0, 0, 0, knee);
    rig.legs.push({ hip, knee, front, ph: 0 });
  });
  const tail = new THREE.Group(); tail.position.set(0, br * .35, -bl * .5 - br * .55); body.add(tail); rig.tail = tail;
  const tl = sp.tailL || .2, tr = sp.tailR || .05; const tg = new THREE.CapsuleGeometry(tr, tl, 4, 8); tg.translate(0, -tl / 2, 0); colGrad(tg, sp.tailTip ? new THREE.Color(sp.tailTip) : cT, cT, -tl, -tl * .6);
  const tm = M(tg, mat, 0, 0, 0, tail); tail.rotation.x = sp.tailUp ?? -2.4; if (sp.tailFluff) tm.scale.set(1.6, 1, 1.6);
  return rig;
}
function buildRabbit() {
  const mat = amat('rabbit', 0xffffff, .95); const c = new THREE.Color(0x8b7660), b = new THREE.Color(0xe6ddd0);
  const root = new THREE.Group(); const rig = { root, legs: [], hop: true };
  const body = new THREE.Group(); body.position.y = .17; root.add(body); rig.body = body;
  const bg = new THREE.SphereGeometry(.15, 14, 10); bg.scale(.85, .85, 1.25); colGrad(bg, c, b, -.1, .05); const bm = new THREE.Mesh(bg, mat); bm.castShadow = true; body.add(bm);
  const head = new THREE.Group(); head.position.set(0, .1, .16); body.add(head); rig.head = head; rig.neck = head;
  const hg = new THREE.SphereGeometry(.085, 12, 10); hg.scale(.9, .9, 1.15); colGrad(hg, c, b, -.06, .03); head.add(new THREE.Mesh(hg, mat));
  for (const s of [1, -1]) { const eg = new THREE.CapsuleGeometry(.025, .14, 3, 6); eg.translate(0, .08, 0); colGrad(eg, c, c, 0, 1); const ear = new THREE.Group(); ear.position.set(s * .035, .06, -.02); ear.rotation.set(-.35, 0, -s * .15); ear.add(new THREE.Mesh(eg, mat)).scale.set(1, 1, .45); head.add(ear); rig['ear' + s] = ear;
    const e = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 4), AMAT.eye || (AMAT.eye = new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: .1 }))); e.position.set(s * .055, .02, .06); head.add(e); }
  [[.07, .1, 1], [-.07, .1, 1], [.08, -.1, -1], [-.08, -.1, -1]].forEach(([x, z, f]) => { const hip = new THREE.Group(); hip.position.set(x, -.06, z); body.add(hip); const g = new THREE.CapsuleGeometry(f > 0 ? .022 : .04, f > 0 ? .06 : .09, 3, 6); g.translate(0, -.05, f > 0 ? 0 : .03); colGrad(g, c, b, -.1, 0); hip.add(new THREE.Mesh(g, mat)); const knee = new THREE.Group(); hip.add(knee); rig.legs.push({ hip, knee, front: f }); });
  const tail = new THREE.Group(); tail.position.set(0, .03, -.19); body.add(tail); rig.tail = tail; const tg = new THREE.SphereGeometry(.045, 8, 6); colGrad(tg, b, b, 0, 1); tail.add(new THREE.Mesh(tg, mat));
  return rig;
}
function buildLizard() {
  const mat = amat('lizard', 0xffffff, .5); const c = new THREE.Color(0x4f7a2a), b = new THREE.Color(0xc8c070);
  const root = new THREE.Group(); const rig = { root, legs: [] }; const body = new THREE.Group(); body.position.y = .05; root.add(body); rig.body = body;
  const bg = new THREE.CapsuleGeometry(.035, .16, 4, 8); bg.rotateX(Math.PI / 2); bg.scale(1.2, .7, 1); colGrad(bg, c, b, -.02, .02); body.add(new THREE.Mesh(bg, mat));
  const head = new THREE.Group(); head.position.z = .12; body.add(head); rig.head = rig.neck = head; const hg = new THREE.SphereGeometry(.03, 8, 6); hg.scale(1, .7, 1.5); colGrad(hg, c, b, -.02, .02); head.add(new THREE.Mesh(hg, mat));
  const tail = new THREE.Group(); tail.position.z = -.1; body.add(tail); rig.tail = tail; const tg = new THREE.ConeGeometry(.028, .26, 6); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -.13); colGrad(tg, c, b, -.02, .02); tail.add(new THREE.Mesh(tg, mat));
  [[.05, .06, 1], [-.05, .06, 1], [.05, -.06, -1], [-.05, -.06, -1]].forEach(([x, z, f]) => { const hip = new THREE.Group(); hip.position.set(x, 0, z); hip.rotation.z = x > 0 ? 1.1 : -1.1; body.add(hip); const g = new THREE.CapsuleGeometry(.01, .05, 2, 4); g.translate(0, -.03, 0); colGrad(g, c, c, 0, 1); hip.add(new THREE.Mesh(g, mat)); rig.legs.push({ hip, knee: new THREE.Group(), front: f, splay: true }); });
  return rig;
}
function buildMossback() {
  const sp = { key: 'mossback', bl: 1.6, br: .7, legH: .45, legR: .17, neckL: .7, neckR: .17, headL: .35, headR: .17, col: 0x6b6a4a, belly: 0x9a9468, snoutTaper: .25, earR: .001, earL: .001, tailL: .25, tailR: .1 };
  const rig = buildQuad(sp);
  const sg = new THREE.SphereGeometry(1.35, 24, 14, 0, TAU, 0, Math.PI / 2); sg.scale(1, .72, 1.3); noisify(sg, .08, 1.5, 3);
  const P = sg.attributes.position; const cc = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const hx = P.getX(i), hz = P.getZ(i); const plate = Math.abs(Math.sin(hx * 3.2) * Math.sin(hz * 2.6)); const m = smoothstep(.35, .7, P.getY(i) / .97 + N1(hx * 2, hz * 2) * .2); const r = lerp(.38 + plate * .1, .2, m), g = lerp(.3 + plate * .08, .38, m), b = lerp(.2, .1, m); cc[i * 3] = r; cc[i * 3 + 1] = g; cc[i * 3 + 2] = b; }
  sg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const shell = new THREE.Mesh(sg, amat('shell', 0xffffff, .9)); shell.position.y = -.05; shell.castShadow = true; rig.body.add(shell);
  const garden = [makeBush(5, .45), makeBush(6, .35)]; garden[0].translate(.3, .85, -.2); garden[1].translate(-.4, .78, .4);
  const gm = new THREE.InstancedMesh(mergeGeos(garden), leafMat, 1); gm.setMatrixAt(0, new THREE.Matrix4()); gm.setColorAt(0, new THREE.Color(.35, .6, .2)); gm.castShadow = true; rig.body.add(gm);
  const fl = new THREE.InstancedMesh(VEG.flower.parts[0].geo, flowerMat, 6); for (let k = 0; k < 6; k++) { _m1.compose(_v1.set(Math.cos(k) * .6, .85 - Math.abs(Math.cos(k)) * .15, Math.sin(k) * .8), _q1.identity(), _v2.setScalar(.9)); fl.setMatrixAt(k, _m1); fl.setColorAt(k, new THREE.Color().setHSL(k * .13, .7, .65)); } rig.body.add(fl);
  rig.neck.rotation.x = .9; return rig;
}
function buildGlimmer() {
  const gm = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: .3, emissive: 0x8fd8ff, emissiveIntensity: 1.4, vertexColors: true });
  const am = new THREE.MeshStandardMaterial({ color: 0xbff4ff, emissive: 0x6fe0ff, emissiveIntensity: 3, roughness: .1, transparent: true, opacity: .9 });
  const rig = buildQuad(Object.assign({}, SPECIES.deer.shape, { key: 'glimmer', col: 0xffffff, belly: 0xd8eeff, antlers: true }), { mat: gm, antlerMat: am });
  rig.root.scale.setScalar(1.25); const l = new THREE.PointLight(0x9fdcff, 6, 14, 1.5); l.position.y = 1.4; rig.root.add(l); rig.light = l; rig.glowMat = gm; return rig;
}
function defineSpecies() {
  const deerShape = { key: 'deer', bl: .82, br: .27, legH: .82, legR: .045, neckL: .5, neckR: .085, headL: .26, headR: .085, col: 0x93633a, belly: 0xe2cfb0, earL: .17, earR: .05, earSpread: .7, tailL: .12, tailR: .05, tailTip: 0xffffff, tailUp: -2.2, foot: 0x3a2a1e };
  const zones = {
    meadow: (x, z) => fbm(x * .0065 + 50, z * .0065 - 20, 3) < .15 && z > -95,
    forest: (x, z) => fbm(x * .0065 + 50, z * .0065 - 20, 3) > 0,
    any: () => true, plateau: (x, z) => z < -110, east: (x, z) => x > 120 && z < 40, lake: (x, z) => Math.hypot(x - 40, z + 38) < 90,
  };
  Object.assign(SPECIES, {
    deer: { name: 'Red Deer', key: 'deer', shape: deerShape, hp: 40, radius: .5, height: 1.4, walk: 1.2, run: 9.5, prey: true, fleeR: 26, sight: 34, hearing: 1.2, count: 12, herd: 4, zone: zones.meadow, build: (a) => buildQuad(Object.assign({}, deerShape, { antlers: a.male })), drops: [['meat', 3], ['hide', 2]], gaitS: [1.25, 2.4, 4.2], sound: 'deer', diurnal: true,
      interact: true, interactR: 2.6, interactVerb: (a) => a.friend > .5 ? 'Pet deer' : hasItem('berries') ? 'Offer berries' + (PL.crouch ? '' : ' (crouch)') : 'Needs berries', interactFn: feedAnimal,
      lore: 'Shy grazers of the meadows. Approach crouched and slow, and a patient offering of berries may earn their trust.' },
    rabbit: { name: 'Hare', key: 'rabbit', hp: 8, radius: .2, height: .35, walk: .9, run: 7.5, prey: true, fleeR: 12, sight: 18, hearing: 1, count: 16, zone: zones.any, build: buildRabbit, drops: [['meat', 1], ['hide', 1]], gaitS: [.6, 1.2, 1.6], sound: 'squeak', diurnal: true, lore: 'Quick and wary. Foxes and wolves follow their trails.' },
    wolf: { name: 'Grey Wolf', key: 'wolf', shape: null, hp: 60, radius: .45, height: .9, walk: 1.7, run: 8.6, predator: true, preys: ['deer', 'rabbit'], dmg: 9, sight: 40, hearing: 1.3, count: 6, pack: 3, zone: zones.forest, nocturnal: true,
      build: () => buildQuad({ key: 'wolf', bl: .78, br: .23, legH: .55, legR: .05, neckL: .26, neckR: .11, headL: .3, headR: .105, col: 0x6c6862, belly: 0xcfc8ba, earL: .12, earR: .045, earSpread: .25, tailL: .42, tailR: .06, tailFluff: true, tailUp: -2.6, ruff: true, foot: 0x3a3632 }), drops: [['meat', 2], ['fur', 2]], gaitS: [1.2, 2.2, 3.8], sound: 'wolf', lore: 'They hunt as one. Bolder at night; most will keep away from fire and torchlight.' },
    fox: { name: 'Red Fox', key: 'fox', hp: 20, radius: .3, height: .5, walk: 1.4, run: 8, predator: true, preys: ['rabbit'], prey: true, fleeR: 16, sight: 26, hearing: 1.3, count: 4, zone: zones.forest,
      build: () => buildQuad({ key: 'fox', bl: .46, br: .13, legH: .3, legR: .028, neckL: .16, neckR: .06, headL: .2, headR: .068, col: 0xc5561a, belly: 0xf3eadf, earL: .11, earR: .04, earSpread: .3, earTip: 0x1a1410, tailL: .38, tailR: .07, tailFluff: true, tailTip: 0xffffff, tailUp: -2.3, foot: 0x1a1410, snoutTaper: .6 }), drops: [['meat', 1], ['fur', 1]], gaitS: [.9, 1.7, 3], sound: 'fox', lore: 'A clever hunter of hares, curious about travellers but never careless.' },
    bear: { name: 'Brown Bear', key: 'bear', hp: 180, radius: .95, height: 1.5, walk: 1.3, run: 8.2, predator: true, territorial: true, dmg: 22, sight: 26, hearing: 1, count: 2, zone: zones.east, diurnal: true,
      build: () => buildQuad({ key: 'bear', bl: 1.15, br: .5, legH: .58, legR: .12, neckL: .28, neckR: .25, headL: .32, headR: .2, col: 0x55392a, belly: 0x3d2a1f, earL: .09, earR: .06, earSpread: .2, tailL: .08, tailR: .07, hump: true, snoutTaper: .35, foot: 0x2a1c14 }), drops: [['meat', 6], ['fur', 4]], gaitS: [1.6, 2.8, 4.4], sound: 'bear', lore: 'Lord of the eastern hills. Gives warning before it charges — back away, crouched.' },
    mossback: { name: 'Mossback', key: 'mossback', hp: 1e9, invuln: true, radius: 1.5, height: 2, walk: .55, run: .55, count: 1, zone: zones.lake, build: buildMossback, gaitS: [2, 2, 2], sound: 'moss', amphibious: true,
      interact: true, interactR: 3.6, interactVerb: (a) => a.mossReady ? 'Gather from Mossback\'s garden' : 'Mossback\'s garden is regrowing', interactFn: harvestMoss, lore: 'A gentle giant carrying a garden on its back. It wanders between the lake and the marsh, and shares its harvest once a day.' },
    lizard: { name: 'Sun Lizard', key: 'lizard', hp: 4, radius: .1, height: .1, walk: .6, run: 6, prey: true, fleeR: 6, sight: 8, hearing: .6, count: 8, zone: zones.any, build: buildLizard, drops: [['meat', 1]], gaitS: [.25, .4, .6], diurnal: true, lore: 'Basks on warm stones and vanishes in a blink.' },
    glimmer: { name: 'Glimmerstag', key: 'glimmer', hp: 1e9, invuln: true, legendary: true, radius: .6, height: 1.8, walk: .9, run: 12, count: 1, zone: () => true, build: buildGlimmer, gaitS: [1.6, 3, 5],
      interact: true, interactR: 4.2, interactVerb: () => PL.crouch ? 'Commune with the Glimmerstag' : 'Crouch to approach…', interactFn: communeGlimmer, lore: 'The emblem of the Wardens. It walks beneath the Elder Tree on clear nights, and only meets the patient.' },
  });
}
function spawnAnimal(type, x, z, extra = {}) {
  const def = SPECIES[type]; const a = Object.assign({ def, type, pos: new THREE.Vector3(x, getH(x, z), z), yaw: Math.random() * TAU, speed: 0, tgtSpeed: 0, state: 'idle', stateT: Math.random() * 3, target: new THREE.Vector3(x, 0, z), hp: def.hp, dead: false, harvested: false, ph: Math.random() * TAU, hunger: Math.random() * .5, friend: 0, anger: 0, atkCd: 0, visible: true, lod: 0, home: { x, z }, seen: false, male: Math.random() < .4, mossReady: true, hopT: 0, think: 0, deathT: 0, headLook: 0 }, extra);
  a.rig = def.build(a); a.rig.root.position.copy(a.pos); G.scene.add(a.rig.root); ANIMALS.push(a); return a;
}
function findSpawn(def, rnd, minPlayerD = 0) {
  for (let k = 0; k < 200; k++) {
    const x = (rnd() * 2 - 1) * (BOUND - 30), z = (rnd() * 2 - 1) * (BOUND - 30);
    if (waterDepth(x, z) > -.3 && !def.amphibious) continue; if (getH(x, z) > 48) continue; getNormal(x, z, _v4); if (_v4.y < .8) continue;
    if (!def.zone(x, z)) continue; if (Math.hypot(x - PL.pos.x, z - PL.pos.z) < minPlayerD) continue; if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 30 && def.predator) continue;
    return [x, z];
  }
  return [(rnd() - .5) * 200, (rnd() - .5) * 200];
}
function buildAnimals() {
  defineSpecies(); const rnd = mulberry32(31);
  for (const type in SPECIES) {
    const def = SPECIES[type]; if (type === 'glimmer') continue;
    if (type === 'mossback') { spawnAnimal('mossback', 70, 10); continue; }
    let left = def.count;
    while (left > 0) {
      const [x, z] = findSpawn(def, rnd); const g = Math.min(left, def.herd || def.pack || 1); const grp = Math.random();
      for (let i = 0; i < g; i++) { const ox = x + (rnd() - .5) * 8, oz = z + (rnd() - .5) * 8; spawnAnimal(type, ox, oz, { group: grp }); }
      left -= g;
    }
  }
  // guaranteed wildlife near the start: deer at the meadow, hares around camp
  spawnAnimal('deer', SPAWN.x + 38, SPAWN.z + 20, { group: 99 }); spawnAnimal('deer', SPAWN.x + 42, SPAWN.z + 26, { group: 99, male: true });
  for (let i = 0; i < 3; i++) spawnAnimal('rabbit', SPAWN.x + 12 + i * 6, SPAWN.z - 8 + i * 5);
  const E = LANDMARKS.find(l => l.id === 'elder'); G.glimmer = spawnAnimal('glimmer', E.x + 8, E.z + 8); G.glimmer.hidden = true; G.glimmer.rig.root.visible = false;
  // birds + fish
  buildBirds(); buildFish();
}

// ----- AI -----
const _ad = new THREE.Vector3();
function setState(a, s, t, speed) { a.state = s; a.stateT = t; a.tgtSpeed = speed; }
function pickWander(a, r = 25) {
  for (let k = 0; k < 8; k++) {
    let x = a.pos.x + (Math.random() - .5) * 2 * r, z = a.pos.z + (Math.random() - .5) * 2 * r;
    if (a.def.herd && a.group != null) { const lead = ANIMALS.find(b => b.group === a.group && b !== a && !b.dead); if (lead) { x = lerp(x, lead.pos.x, .6); z = lerp(z, lead.pos.z, .6); } }
    x = lerp(x, a.home.x, .15); z = lerp(z, a.home.z, .15);
    if (Math.abs(x) > BOUND - 20 || Math.abs(z) > BOUND - 20) continue; if (!a.def.amphibious && waterDepth(x, z) > -.2) continue; getNormal(x, z, _v4); if (_v4.y < .75) continue;
    a.target.set(x, 0, z); return true;
  }
  a.target.set(a.home.x, 0, a.home.z); return false;
}
function animalThink(a, dt) {
  const def = a.def; const dx = PL.pos.x - a.pos.x, dz = PL.pos.z - a.pos.z; const dP = Math.hypot(dx, dz); a.dP = dP;
  const night = ENV.night > .5;
  if (a.type === 'glimmer') return glimmerThink(a, dP);
  if (a.type === 'mossback') { if (a.stateT <= 0) { const toLake = a.state !== 'tolake'; a.state = toLake ? 'tolake' : 'tomarsh'; a.target.set(toLake ? 60 + Math.random() * 20 : -110, 0, toLake ? 20 : 120); a.stateT = 240; a.tgtSpeed = def.walk; } if (dP < 4) a.tgtSpeed = 0; else a.tgtSpeed = def.walk; return; }
  // perception
  const facing = Math.abs(wrapAngle(Math.atan2(dx, dz) - a.yaw)) < 2.1;
  const sight = def.sight * (night ? .55 : 1) * (1 - ENV.fog * .4) * (PL.crouch ? .5 : 1);
  const heard = dP < PL.noise * (def.hearing || 1) * (PL.crouch ? .6 : 1);
  const sees = dP < sight && facing;
  const detect = (heard || sees) && !PL.dead && G.mode === 'play';
  if (detect && !a.seen && dP < 30) { a.seen = true; bestiary(a.type); }
  const torch = RIG.torchLight.intensity > 0;
  // predators hunting / prey fear of predators
  if (def.prey && a.state !== 'flee') {
    if (detect && a.friend < .5 && dP < def.fleeR * (PL.hspeed > 5 ? 1.4 : 1)) { fleeFrom(a, PL.pos.x, PL.pos.z, def.run); if (def.sound && Math.random() < .5) sfx3(def.sound, a.pos, .5); return; }
    for (const b of ANIMALS) { if (b === a || b.dead || !b.def.predator || b.def.preys && !b.def.preys.includes(a.type)) continue; const d = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z); if (d < (b.state === 'hunt' ? 28 : 12)) { fleeFrom(a, b.pos.x, b.pos.z, def.run); return; } }
  }
  if (def.predator) {
    a.hunger = Math.min(1, a.hunger + dt * .004);
    // aggression to player
    let aggro = a.anger > 0;
    if (a.type === 'wolf' && night && dP < 16 && detect && !torch) aggro = true;
    if (a.type === 'wolf' && torch && dP < 8 && a.anger <= 0) { fleeFrom(a, PL.pos.x, PL.pos.z, def.walk * 2.5); a.stateT = 2; return; }
    if (def.territorial && detect && dP < 10 && !PL.crouch) { if (a.state !== 'warn' && a.state !== 'charge') { setState(a, 'warn', 2.2, 0); sfx3('bear', a.pos, 1); feed('The bear rears up — back away!'); } else if (a.state === 'warn' && a.stateT <= 0 && dP < 8) { a.anger = 12; } }
    if (aggro && !PL.dead && G.mode === 'play' && !PL.swimming) { a.state = 'charge'; a.target.set(PL.pos.x, 0, PL.pos.z); a.tgtSpeed = def.run * (a.type === 'wolf' && a.anger <= 0 ? .85 : 1); a.stateT = 2;
      if (dP < def.radius + 1.1 && a.atkCd <= 0) { a.atkCd = a.type === 'bear' ? 1.6 : 1.1; a.lunge = .35; damagePlayer(def.dmg * (PL.crouch ? .9 : 1), a.type); sfx3(def.sound, a.pos, 1); }
      if (a.hp < def.hp * .3 && a.type === 'wolf') { a.anger = 0; fleeFrom(a, PL.pos.x, PL.pos.z, def.run); } return; }
    if (a.state === 'warn' || a.state === 'eat' && a.stateT > 0) return;
    if (a.hunger > .55 && a.state !== 'hunt' && Math.random() < dt) {
      let best = null, bd = 50; for (const b of ANIMALS) { if (b.dead || !def.preys.includes(b.type)) continue; const d = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z); if (d < bd) { bd = d; best = b; } }
      if (best) { a.prey = best; setState(a, 'hunt', 20, def.run * .9); }
    }
    if (a.state === 'hunt') {
      const b = a.prey; if (!b || b.dead && b.killer !== a || a.stateT <= 0) { a.state = 'idle'; a.stateT = 3; a.tgtSpeed = 0; }
      else { a.target.set(b.pos.x, 0, b.pos.z); const d = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z); if (d < a.def.radius + b.def.radius + .5 && !b.dead) { killAnimal(b, a); a.hunger = 0; setState(a, 'eat', 18, 0); sfx3(def.sound, a.pos, .7); } }
      return;
    }
  }
  // routine
  if (a.stateT > 0 && a.state !== 'idle') return;
  const sleepy = (def.diurnal && night) || (def.nocturnal && ENV.sunEl > .35 && Math.random() < .5);
  if (sleepy && a.state !== 'sleep') { setState(a, 'sleep', 30 + Math.random() * 30, 0); return; }
  if (a.stateT > 0) return;
  const r = Math.random();
  if (a.type === 'lizard') { if (r < .7) setState(a, 'rest', 6 + Math.random() * 10, 0); else { pickWander(a, 6); setState(a, 'wander', 5, def.walk); } return; }
  if (r < .35) { pickWander(a); setState(a, 'wander', 8 + Math.random() * 10, def.walk); }
  else if (r < .65 && !def.predator) setState(a, 'graze', 4 + Math.random() * 8, 0);
  else if (r < .75) { // go drink
    const L = LAKES[0]; const ang = Math.atan2(a.pos.z - L.z, a.pos.x - L.x); const dd = Math.hypot(a.pos.x - L.x, a.pos.z - L.z);
    if (dd < 160) { a.target.set(L.x + Math.cos(ang) * (L.r + 2.5), 0, L.z + Math.sin(ang) * (L.r + 2.5)); setState(a, 'todrink', 30, def.walk * 1.2); } else { pickWander(a); setState(a, 'wander', 8, def.walk); }
  }
  else setState(a, 'rest', 6 + Math.random() * 10, 0);
}
function fleeFrom(a, x, z, spd) { const ang = Math.atan2(a.pos.x - x, a.pos.z - z) + (Math.random() - .5) * .8; a.target.set(a.pos.x + Math.sin(ang) * 30, 0, a.pos.z + Math.cos(ang) * 30); setState(a, 'flee', 3 + Math.random() * 3, spd); }
function glimmerThink(a, dP) {
  const E = LANDMARKS.find(l => l.id === 'elder'); const canShow = ENV.night > .65 && ENV.rain < .3 && ENV.fog < .5;
  if (!canShow) { if (!a.hidden) vanish(a); return; }
  if (a.hidden) { if (dP > 35 && Math.hypot(PL.pos.x - E.x, PL.pos.z - E.z) < 160) { const ang = Math.random() * TAU; a.pos.set(E.x + Math.cos(ang) * 9, 0, E.z + Math.sin(ang) * 9); a.pos.y = getH(a.pos.x, a.pos.z); a.hidden = false; a.fade = 0; } return; }
  if (dP < 28 && (PL.hspeed > 5 || PL.noise >= 30)) { vanish(a); feed('The Glimmerstag fades into the dark…'); return; }
  if (dP < 5 && !PL.crouch) { a.tgtSpeed = 0; return; }
  if (a.stateT <= 0) { const ang = Math.random() * TAU, r = 6 + Math.random() * 6; a.target.set(E.x + Math.cos(ang) * r, 0, E.z + Math.sin(ang) * r); a.state = Math.random() < .5 ? 'wander' : 'graze'; a.stateT = 6 + Math.random() * 6; a.tgtSpeed = a.state === 'wander' ? a.def.walk : 0; }
}
function vanish(a) { if (a.hidden) return; burst(a.pos.x, a.pos.y + 1, a.pos.z, 30, 3, 1.5, 1.5, .12, .7, .9, 1, -.1); a.hidden = true; a.rig.root.visible = false; a.nextShow = G.world.day + 1; }
function killAnimal(a, killer) { a.dead = true; a.killer = killer; a.state = 'dead'; a.tgtSpeed = 0; a.speed = 0; a.deathT = 0; if (killer === PL && a.def.sound) sfx3(a.def.sound, a.pos, .8); if (killer === PL) { stat('kills'); quest('hunt'); } }
function hurtAnimal(a, dmg, from) {
  if (a.def.invuln || a.dead) return; a.hp -= dmg; a.hurtT = .25; a.friend = 0;
  if (a.hp <= 0) { killAnimal(a, PL); return; }
  if (a.def.predator && !(a.def.prey && a.hp < a.def.hp * .5)) { a.anger = 15; } else fleeFrom(a, from.x, from.z, a.def.run);
  if (a.def.sound) sfx3(a.def.sound, a.pos, .8);
}
function harvestAnimal(a) { if (a.harvested) return; a.harvested = true; for (const [id, n] of a.def.drops || []) addItem(id, n); sfx('rustle'); a.deathT = 999; a.respawnAt = worldTime() + 1.2; }
function feedAnimal(a) {
  if (a.friend > .5) { startAction('interact', Math.atan2(a.pos.x - PL.pos.x, a.pos.z - PL.pos.z), () => { feed('The deer nuzzles your hand.'); a.follow = 60; }); return; }
  if (!hasItem('berries')) { feed('It might trust you if you offered berries'); return; }
  if (!PL.crouch) { feed('Crouch and move slowly first'); return; }
  startAction('interact', Math.atan2(a.pos.x - PL.pos.x, a.pos.z - PL.pos.z), () => { if (!removeItem('berries', 1)) return; a.friend = Math.min(1, a.friend + .35); a.state = 'graze'; a.stateT = 5; a.tgtSpeed = 0; sfx('pickup');
    if (a.friend > .5) { feed('The deer trusts you now. It may follow you for a while.'); a.follow = 90; achieve('friend', 'Gentle Hands', 'Befriended a wild deer'); burst(a.pos.x, a.pos.y + 1.6, a.pos.z, 6, .8, 1.2, 1, .1, 1, .55, .6, -.2); } else feed('The deer sniffs the berries, cautious but curious.'); });
}
function harvestMoss(a) { if (!a.mossReady) { feed('The garden needs time to regrow'); return; } startAction('gather', Math.atan2(a.pos.x - PL.pos.x, a.pos.z - PL.pos.z), () => { a.mossReady = false; a.mossAt = worldTime() + 1; addItem('herb', 2); addItem('fiber', 4); addItem('mushroom', 2); sfx('rustle'); achieve('moss', 'Shared Harvest', 'Gathered from the Mossback'); }); }
function communeGlimmer(a) {
  if (!PL.crouch) { feed('Crouch to approach'); return; }
  startAction('interact', Math.atan2(a.pos.x - PL.pos.x, a.pos.z - PL.pos.z), () => {
    if (!PL.blessing) { PL.blessing = true; PL.maxStam = 125; PL.stats.stam = 125; banner('THE OLD PROMISE', 'Blessing of the Glimmerstag', '+25 maximum stamina — forever.'); achieve('glimmer', 'The Old Promise', 'Met the Glimmerstag'); }
    else feed('The Glimmerstag bows its head. You feel rested.');
    PL.stats.hp = 100; PL.stats.stam = PL.maxStam; burst(a.pos.x, a.pos.y + 1.5, a.pos.z, 40, 3, 1.2, 2, .1, .7, .9, 1, -.15); sfx('chime'); quest('glimmer');
  });
}
const _steer = new THREE.Vector3();
function animalMove(a, dt) {
  const def = a.def;
  if (a.follow > 0 && !a.dead) { a.follow -= dt; const d = Math.hypot(PL.pos.x - a.pos.x, PL.pos.z - a.pos.z); if (d > 4) { a.target.set(PL.pos.x, 0, PL.pos.z); a.state = 'wander'; a.tgtSpeed = d > 10 ? def.run * .6 : def.walk * 1.4; } else { a.tgtSpeed = 0; a.state = 'graze'; } }
  let tx = a.target.x - a.pos.x, tz = a.target.z - a.pos.z; const td = Math.hypot(tx, tz);
  if (a.tgtSpeed > 0 && td < 1.2 && a.state !== 'charge') { a.tgtSpeed = 0; if (a.state === 'todrink') setState(a, 'drink', 6 + Math.random() * 4, 0); else if (a.state === 'wander' || a.state === 'flee') { a.stateT = 0; a.state = 'idle'; } }
  const sp = a.speed = damp(a.speed, a.tgtSpeed, a.tgtSpeed > a.speed ? 3 : 4, dt);
  if (sp > .05 && td > .1) {
    let desired = Math.atan2(tx, tz);
    // avoid water / steep / obstacles by probing ahead
    const look = 2 + sp * .5; const px = a.pos.x + Math.sin(desired) * look, pz = a.pos.z + Math.cos(desired) * look;
    const bad = (!def.amphibious && waterDepth(px, pz) > -.15) || getH(px, pz) - a.pos.y > look * .9 || Math.abs(px) > BOUND - 5 || Math.abs(pz) > BOUND - 5;
    if (bad) { a.avoid = (a.avoid || 0) + dt; desired += (a.avoidSide || 1) * 1.4; if (a.avoid > 1.5) { a.avoidSide = -(a.avoidSide || 1); a.avoid = 0; if (a.state !== 'charge' && a.state !== 'hunt') pickWander(a); } }
    gridQuery(a.pos.x, a.pos.z, 3, _near2);
    for (const o of _near2) if (o.solid && o.r && (o.alive !== false)) { const ox = a.pos.x - o.x, oz = a.pos.z - o.z, d = Math.hypot(ox, oz); const md = o.r + def.radius + .3; if (d < md + 1 && d > .01) { const away = Math.atan2(ox, oz); const diff = wrapAngle(away - desired); if (Math.abs(diff) < 1.6) desired += Math.sign(diff) * (md + 1 - d) * .6; if (d < md) { a.pos.x += ox / d * (md - d); a.pos.z += oz / d * (md - d); } } }
    const turn = (a.state === 'flee' || a.state === 'charge' ? 6 : 2.5) * (def.radius > 1 ? .4 : 1);
    a.yaw = dampAngle(a.yaw, desired, turn, dt);
    const fwd = Math.max(0, Math.cos(wrapAngle(desired - a.yaw))) * .7 + .3;
    a.pos.x += Math.sin(a.yaw) * sp * fwd * dt; a.pos.z += Math.cos(a.yaw) * sp * fwd * dt;
    a.moved = sp * fwd * dt;
  } else a.moved = 0;
  if (a.state === 'charge' || a.state === 'warn' || (a.state === 'graze' && a.friend > .5) || a.state === 'rest' && a.dP < 15) { const ang = Math.atan2(PL.pos.x - a.pos.x, PL.pos.z - a.pos.z); if (a.state === 'warn') a.yaw = dampAngle(a.yaw, ang, 4, dt); }
  a.pos.x = clamp(a.pos.x, -BOUND, BOUND); a.pos.z = clamp(a.pos.z, -BOUND, BOUND);
  let gy = getH(a.pos.x, a.pos.z); if (def.amphibious) { const wl = waterLevel(a.pos.x, a.pos.z); if (wl > gy) gy = Math.max(gy, wl - def.height * .55); }
  a.pos.y = damp(a.pos.y, gy, 15, dt);
  // push player
  if (!a.dead && a.dP < def.radius + PR + .1 && a.type !== 'glimmer') { const ox = PL.pos.x - a.pos.x, oz = PL.pos.z - a.pos.z, d = Math.hypot(ox, oz) || 1; const md = def.radius + PR; if (d < md) { PL.pos.x += ox / d * (md - d) * .7; PL.pos.z += oz / d * (md - d) * .7; } }
}
function animateAnimal(a, dt, t) {
  const R = a.rig, def = a.def, sp = a.speed; const root = R.root;
  root.position.copy(a.pos); root.rotation.y = a.yaw;
  if (a.dead) { a.deathT += dt; root.rotation.z = damp(root.rotation.z, 1.45, 5, dt); for (const l of R.legs) { l.hip.rotation.x = damp(l.hip.rotation.x, l.front > 0 ? -.5 : .5, 5, dt); } if (R.neck) R.neck.rotation.x = damp(R.neck.rotation.x, .3, 4, dt); if (a.deathT > 990) { root.position.y -= (a.deathT - 999) * .3; } return; }
  const [ws, ts, gs] = def.gaitS; const stride = sp < def.walk * 1.4 ? ws : sp < def.run * .6 ? ts : gs;
  a.ph += (a.moved / dt) * dt / stride * TAU;
  const gait = sp < .05 ? 'stand' : sp < def.walk * 1.4 ? 'walk' : sp < def.run * .6 ? 'trot' : 'gallop';
  const OFF = { walk: [.25, .75, 0, .5], trot: [0, .5, .5, 0], gallop: [.45, .55, 0, .1], stand: [0, 0, 0, 0] }[gait];
  const amp = gait === 'stand' ? 0 : gait === 'walk' ? .45 : gait === 'trot' ? .6 : .85;
  const lying = a.state === 'sleep' || a.state === 'rest' && def.radius > .3 && a.type !== 'mossback';
  a.lie = damp(a.lie || 0, lying ? 1 : 0, 2.5, dt);
  if (R.hop) {
    if (sp > .2) a.hopT += dt * (2.5 + sp * .8); const hp = a.hopT % 1; const air = sp > .2 ? Math.sin(Math.min(1, hp / .6) * Math.PI) : 0;
    R.body.position.y = .17 + air * (.12 + sp * .03); R.body.rotation.x = sp > .2 ? Math.cos(hp / .6 * Math.PI) * .3 : 0;
    R.legs[2].hip.rotation.x = R.legs[3].hip.rotation.x = air > .1 ? -.9 * air : .3; R.legs[0].hip.rotation.x = R.legs[1].hip.rotation.x = air > .1 ? .6 * air : -.1;
    a.moved = sp > .2 && hp < .6 ? a.moved / .6 : 0;
  } else {
    R.legs.forEach((l, i) => {
      const p = a.ph + OFF[i] * TAU; const s = Math.sin(p), c = Math.cos(p);
      if (l.splay) { l.hip.rotation.y = s * amp * 1.2; return; }
      const hx = -s * amp * (l.front > 0 ? 1 : 1.1); const kn = Math.max(0, c) * amp * 1.4;
      l.hip.rotation.x = lerp(hx, l.front > 0 ? -1.35 : 1.3, a.lie); l.knee.rotation.x = lerp(l.front > 0 ? kn : -kn * .8, l.front > 0 ? 2.5 : -2.4, a.lie);
    });
    const bob = gait === 'gallop' ? Math.sin(a.ph * 2) * .06 : gait === 'stand' ? 0 : Math.abs(Math.sin(a.ph * 2)) * .02;
    const baseY = (def.shape ? def.shape.legH + def.shape.br * .45 : R.body.userData.y0 ?? (R.body.userData.y0 = R.body.position.y));
    R.body.userData.y0 = R.body.userData.y0 ?? R.body.position.y;
    R.body.position.y = lerp(R.body.userData.y0 + bob, R.body.userData.y0 * .45, a.lie);
    R.body.rotation.x = gait === 'gallop' ? Math.sin(a.ph * 2 + 1) * .1 : 0;
  }
  // neck / head behaviours
  if (R.neck && a.type !== 'lizard' && a.type !== 'rabbit') {
    const graze = a.state === 'graze' || a.state === 'drink' || a.state === 'eat';
    const alert = a.dP < 30 && !graze && sp < .5 && (a.def.prey || a.state === 'warn');
    const base = a.type === 'mossback' ? .9 : .35;
    const tgt = graze ? 2.1 + Math.sin(t * 3 + a.ph) * .08 : alert ? -.15 : lying ? 1.2 : base - sp * .05;
    R.neck.rotation.x = damp(R.neck.rotation.x, a.state === 'warn' ? -.6 : tgt, 4, dt);
    if (a.state === 'warn') { R.body.rotation.x = damp(R.body.rotation.x, -.7, 4, dt); R.body.position.y += .3; }
    const look = alert ? clamp(wrapAngle(Math.atan2(PL.pos.x - a.pos.x, PL.pos.z - a.pos.z) - a.yaw), -1, 1) : Math.sin(t * .4 + a.ph) * .3;
    R.head.rotation.y = damp(R.head.rotation.y, look, 5, dt);
    if (a.lunge > 0) { a.lunge -= dt; R.neck.rotation.x = -.3; }
  } else if (a.type === 'rabbit') { R.head.rotation.x = a.state === 'graze' ? .5 + Math.sin(t * 9) * .05 : 0; }
  // ears + tail
  for (const s of [1, -1]) { const e = R['ear' + s]; if (e) e.rotation.x = -.2 + (Math.sin(t * 7 + a.ph * 3) > .97 ? .4 : 0); }
  if (R.tail) { const wag = a.type === 'wolf' || a.type === 'fox' ? Math.sin(t * (sp > 3 ? 4 : 2)) * .25 : a.type === 'lizard' ? Math.sin(a.ph) * .5 : Math.sin(t * 5) * .05; R.tail.rotation.y = wag; }
  if (a.type === 'glimmer') { a.fade = Math.min(1, (a.fade || 0) + dt * .5); R.glowMat.emissiveIntensity = (1.2 + Math.sin(t * 2) * .3) * a.fade; R.light.intensity = 6 * a.fade; if (Math.random() < dt * 8) emit(a.pos.x + (Math.random() - .5), a.pos.y + .5 + Math.random() * 1.5, a.pos.z + (Math.random() - .5), 0, .3, 0, 1.6, .07, .75, .95, 1, .9, -.05); }
  if (a.hurtT > 0) { a.hurtT -= dt; root.scale.setScalar(1 + a.hurtT * .3); } else if (root.scale.x !== 1 && a.type !== 'glimmer') root.scale.setScalar(1);
}
function updateAnimals(dt, t) {
  const vis = Math.min(150, Q().draw * .5);
  for (let i = ANIMALS.length - 1; i >= 0; i--) {
    const a = ANIMALS[i]; const d = Math.hypot(a.pos.x - PL.pos.x, a.pos.z - PL.pos.z);
    if (a.type === 'glimmer') { if (!a.hidden) { a.stateT -= dt; animalThink(a, dt); animalMove(a, dt); a.rig.root.visible = true; animateAnimal(a, dt, t); } else animalThink(a, dt); continue; }
    if (a.type === 'lizard' && ENV.night > .5) { a.rig.root.visible = false; a.visible = false; continue; }
    if (a.dead) { if (a.harvested && a.deathT > 1001 || worldTime() > (a.respawnAt || a.diedAt || 1e9)) { respawnAnimal(a); continue; } if (!a.diedAt) a.diedAt = worldTime() + .7; }
    a.visible = d < vis; a.rig.root.visible = a.visible;
    if (d > 220) continue;                         // frozen far away
    a.lod -= dt; const far = d > 90;
    if (far && a.lod > 0) continue;               // spatially limited AI: far animals tick at ~3 Hz
    const ddt = far ? .33 + Math.max(0, -a.lod) : dt; if (far) a.lod = .33;
    a.stateT -= ddt; a.atkCd -= ddt; if (a.anger > 0) a.anger -= ddt;
    if (a.mossAt && worldTime() > a.mossAt) { a.mossReady = true; a.mossAt = 0; }
    if (!a.dead) { a.think -= ddt; if (a.think <= 0 || a.state === 'charge' || a.state === 'hunt') { a.think = .25; animalThink(a, ddt); } }
    animalMove(a, ddt);
    if (a.visible) animateAnimal(a, ddt, t);
  }
  updateBirds(dt, t); updateFish(dt, t);
}
function respawnAnimal(a) {
  const [x, z] = findSpawn(a.def, Math.random, 120); a.pos.set(x, getH(x, z), z); a.home = { x, z }; a.dead = false; a.harvested = false; a.hp = a.def.hp; a.state = 'idle'; a.stateT = 2; a.deathT = 0; a.diedAt = 0; a.respawnAt = 0; a.killer = null; a.friend = 0; a.anger = 0;
  a.rig.root.rotation.z = 0; for (const l of a.rig.legs) l.hip.rotation.x = 0;
}

// ===================== BIRDS (one instanced draw call) =====================
const BIRDS = { n: 34, list: [] };
function buildBirds() {
  const body = new THREE.SphereGeometry(.07, 8, 6); body.scale(.8, .75, 1.5);
  const head = new THREE.SphereGeometry(.045, 8, 6); head.translate(0, .04, .1);
  const beak = new THREE.ConeGeometry(.012, .04, 4); beak.rotateX(Math.PI / 2); beak.translate(0, .035, .16);
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, s * .26, 0, -.02, 0, 0, -.08, s * .26, 0, -.02, s * .18, 0, -.1, 0, 0, -.08], 3)); g.computeVertexNormals(); return g; };
  const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.08, .05, 0, -.2, -.05, 0, -.2], 3)); tail.computeVertexNormals();
  const geo = mergeGeos([{ geo: body, color: new THREE.Color(.35, .3, .28) }, { geo: head, color: new THREE.Color(.25, .22, .2) }, { geo: beak, color: new THREE.Color(.8, .6, .2) }, { geo: wing(1), color: new THREE.Color(.3, .26, .24) }, { geo: wing(-1), color: new THREE.Color(.3, .26, .24) }, { geo: tail, color: new THREE.Color(.28, .24, .22) }]);
  const flap = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS.n), 1); geo.setAttribute('aFlap', flap);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = G.uniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlap; uniform float uTime;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n float wx=abs(position.x); if(wx>.06){ float ph=uTime*(aFlap>.5?18.:2.)+float(gl_InstanceID)*1.7; transformed.y+=sin(ph)*wx*(aFlap>.5?1.3:.05); }'); };
  const m = new THREE.InstancedMesh(geo, mat, BIRDS.n); m.castShadow = false; m.frustumCulled = false; G.scene.add(m); BIRDS.mesh = m; BIRDS.flap = flap;
  const rnd = mulberry32(12);
  for (let i = 0; i < BIRDS.n; i++) {
    const flock = i < 14; const cx = flock ? 0 : (rnd() - .5) * 500, cz = flock ? 0 : (rnd() - .5) * 500;
    const b = { flock, pos: new THREE.Vector3(cx, getH(cx, cz), cz), vel: new THREE.Vector3(), yaw: rnd() * TAU, state: flock ? 'fly' : 'ground', t: rnd() * 10, seed: rnd() * 100, tgt: new THREE.Vector3(cx, 0, cz), peck: 0 };
    if (!flock) { b.tgt.set(cx, getH(cx, cz), cz); b.pos.copy(b.tgt); }
    BIRDS.list.push(b);
  }
}
function updateBirds(dt, t) {
  const night = ENV.night > .6, storm = ENV.rain > .6;
  BIRDS.list.forEach((b, i) => {
    if (b.flock) {
      const R = 70 + Math.sin(b.seed) * 20; const ang = t * .06 + b.seed; const cx = 40 + Math.cos(t * .013) * 120, cz = -20 + Math.sin(t * .011) * 120;
      const x = cx + Math.cos(ang) * R + Math.sin(t * .5 + b.seed) * 6, z = cz + Math.sin(ang) * R + Math.cos(t * .4 + b.seed) * 6; const y = Math.max(getH(x, z) + 30, 55) + Math.sin(t * .3 + b.seed) * 5;
      b.vel.set(x - b.pos.x, y - b.pos.y, z - b.pos.z); b.pos.set(x, y, z); b.yaw = Math.atan2(b.vel.x, b.vel.z); BIRDS.flap.array[i] = Math.sin(t * .7 + b.seed) > -.3 ? 1 : 0;
      if (night || storm) b.pos.y = -999;
    } else {
      const dP = Math.hypot(b.pos.x - PL.pos.x, b.pos.z - PL.pos.z);
      if (b.state === 'ground') {
        BIRDS.flap.array[i] = 0; b.peck -= dt; if (b.peck < 0) { b.peck = .3 + Math.random() * 1.5; b.yaw += (Math.random() - .5) * 1.5; }
        if (Math.random() < dt * .4) { b.pos.x += Math.sin(b.yaw) * .25; b.pos.z += Math.cos(b.yaw) * .25; b.pos.y = getH(b.pos.x, b.pos.z); }
        if ((dP < 9 && PL.hspeed > 1.2) || dP < 4 || storm) { b.state = 'fly'; b.t = 0; const a = Math.random() * TAU; b.tgt.set(b.pos.x + Math.cos(a) * 70, 0, b.pos.z + Math.sin(a) * 70); b.tgt.x = clamp(b.tgt.x, -320, 320); b.tgt.z = clamp(b.tgt.z, -320, 320); if (dP < 30) sfx3('birdflap', b.pos, .6); }
      } else {
        b.t += dt; BIRDS.flap.array[i] = 1; const gy = getH(b.tgt.x, b.tgt.z); const dx = b.tgt.x - b.pos.x, dz = b.tgt.z - b.pos.z, d = Math.hypot(dx, dz);
        const alt = d > 8 ? gy + 12 + Math.min(14, d * .3) : gy;
        b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 3, dt); const s = d > 3 ? 9 : 4; b.pos.x += Math.sin(b.yaw) * s * dt; b.pos.z += Math.cos(b.yaw) * s * dt; b.pos.y = damp(b.pos.y, Math.max(alt, getH(b.pos.x, b.pos.z) + .05), d > 8 ? 2 : 4, dt);
        if (d < .6 || b.t > 25) { if (waterDepth(b.pos.x, b.pos.z) > -.1) { b.tgt.x += 10; } else { b.state = 'ground'; b.pos.y = getH(b.pos.x, b.pos.z); } }
      }
    }
    _m1.compose(b.pos, _q1.setFromEuler(_e1.set(b.state === 'fly' ? -.1 : (b.peck < .2 ? .5 : 0), b.yaw, 0)), _v2.setScalar(b.flock ? 1.6 : 1)); BIRDS.mesh.setMatrixAt(i, _m1);
  });
  BIRDS.mesh.instanceMatrix.needsUpdate = true; BIRDS.flap.needsUpdate = true;
}

// ===================== FISH =====================
const FISH = { n: 26, list: [] };
function buildFish() {
  const body = new THREE.SphereGeometry(.12, 10, 6); body.scale(.45, .7, 1.6); const tail = new THREE.ConeGeometry(.09, .14, 4); tail.rotateX(Math.PI / 2); tail.scale(.2, 1, 1); tail.translate(0, 0, -.24);
  const geo = mergeGeos([{ geo: body, color: new THREE.Color(.55, .6, .58) }, { geo: tail, color: new THREE.Color(.4, .45, .45) }]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .4 });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = G.uniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uTime*9.+float(gl_InstanceID)*2.1)*max(0.,-position.z)*.35;'); };
  FISH.mesh = new THREE.InstancedMesh(geo, mat, FISH.n); FISH.mesh.frustumCulled = false; G.scene.add(FISH.mesh);
  const L = LAKES[0];
  for (let i = 0; i < FISH.n; i++) { const a = Math.random() * TAU, r = Math.random() * L.r * .7; FISH.list.push({ pos: new THREE.Vector3(L.x + Math.cos(a) * r, -2, L.z + Math.sin(a) * r), yaw: Math.random() * TAU, spd: .6, school: i % 4, s: .8 + Math.random() * .7 }); }
}
function updateFish(dt, t) {
  const L = LAKES[0]; const near = Math.hypot(PL.pos.x - L.x, PL.pos.z - L.z) < L.r + 40; FISH.mesh.visible = near; if (!near) return;
  FISH.list.forEach((f, i) => {
    const sc = t * .1 + f.school * 1.6; const cx = L.x + Math.cos(sc) * L.r * .45, cz = L.z + Math.sin(sc * 1.3) * L.r * .4;
    let tx = cx + Math.sin(t * .7 + i) * 4 - f.pos.x, tz = cz + Math.cos(t * .6 + i) * 4 - f.pos.z; let spd = .9;
    const dP = f.pos.distanceTo(PL.pos); if (dP < 5 && PL.swimming) { tx = f.pos.x - PL.pos.x; tz = f.pos.z - PL.pos.z; spd = 4; }
    f.yaw = dampAngle(f.yaw, Math.atan2(tx, tz), 2, dt); f.spd = damp(f.spd, spd, 3, dt);
    f.pos.x += Math.sin(f.yaw) * f.spd * dt; f.pos.z += Math.cos(f.yaw) * f.spd * dt;
    const floor = getH(f.pos.x, f.pos.z); if (floor > -1.2) { f.yaw += Math.PI * dt * 2; }
    f.pos.y = damp(f.pos.y, clamp((floor + L.level) / 2, floor + .4, L.level - .6), 2, dt);
    _m1.compose(f.pos, _q1.setFromAxisAngle(UP, f.yaw), _v2.setScalar(f.s)); FISH.mesh.setMatrixAt(i, _m1);
  });
  FISH.mesh.instanceMatrix.needsUpdate = true;
}
