// ===================== LANDMARK PROPS, COLLIDERS, CHESTS, LORE =====================
const PROPS = { lights: [], glows: [], chests: [], lore: [], cave: null, indoorZones: [] };
let plankMat, logMat, stoneMat, mossStoneMat, runeMat, crystalMat, metalMat, clothMat, darkWoodMat;
function boxG(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); return xf(g, x, y, z, rx, ry, rz); }
function addBoxCol(x, z, hw, hd, rot, y0, y1, extra = {}) { const o = Object.assign({ kind: 'col', solid: true, box: true, x, z, hw, hd, rot, cos: Math.cos(rot), sin: Math.sin(rot), y0, y1, ext: Math.hypot(hw, hd) }, extra); gridAdd(o); return o; }
function addCircleCol(x, z, r, y0 = -99, y1 = 999, extra = {}) { const o = Object.assign({ kind: 'col', solid: true, x, z, r, y0, y1, ext: r }, extra); gridAdd(o); return o; }
function addSurface(x, z, hw, hd, rot, y, extra = {}) { const o = Object.assign({ kind: 'surf', x, z, hw, hd, rot, cos: Math.cos(rot), sin: Math.sin(rot), y, ext: Math.hypot(hw, hd) }, extra); gridAdd(o); return o; }
function propMesh(geo, mat, x, y, z, ry = 0, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; G.scene.add(m); return m; }
// local->world helper for prop layouts
function lw(L, lx, lz, ry) { const c = Math.cos(ry), s = Math.sin(ry); return [L.x + lx * c + lz * s, L.z - lx * s + lz * c]; }

function buildPropMaterials() {
  const ob = barkTextures([.2, .14, .09], [.45, .34, .23]); ob.map.repeat.set(1, 4); ob.nrm.repeat.set(1, 4);
  logMat = new THREE.MeshStandardMaterial({ map: ob.map, normalMap: ob.nrm, roughness: .9, vertexColors: true });
  const planks = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const c = 70 + (i * 37 % 30); g.fillStyle = `rgb(${c + 40},${c + 18},${c - 5})`; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32, w, 2); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,25,10,${Math.random() * .25})`; g.fillRect(Math.random() * w, i * 32 + Math.random() * 30, 40 + Math.random() * 80, 1); } } });
  plankMat = new THREE.MeshStandardMaterial({ map: planks, roughness: .85, vertexColors: true });
  darkWoodMat = new THREE.MeshStandardMaterial({ map: planks, roughness: .8, color: 0x6a5a4a, vertexColors: true });
  const stoneHF = (x, y) => { const bx = (x + ((y / 32 | 0) % 2) * 24) % 48, by = y % 32; const mort = (bx < 2 || by < 2) ? 0 : 1; return mort * (.6 + N1(x / 6, y / 6) * .3); };
  const stoneTex = canvasTex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = stoneHF(x, y); const n = .78 + N2(x / 14, y / 14) * .15; const i = (y * w + x) * 4; im.data[i] = (v ? n * .95 : .45) * 255; im.data[i + 1] = (v ? n * .93 : .44) * 255; im.data[i + 2] = (v ? n * .88 : .4) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, normalMap: heightToNormalTex(256, 256, stoneHF, 1), roughness: .9, vertexColors: true });
  mossStoneMat = rockMat;
  const rune = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; const r = mulberry32(8); for (let i = 0; i < 9; i++) { const cx = 40 + (i % 3) * 88, cy = 40 + (i / 3 | 0) * 88; g.beginPath(); g.moveTo(cx, cy - 26); for (let k = 0; k < 4; k++) g.lineTo(cx + (r() - .5) * 52, cy + (r() - .5) * 52); g.stroke(); g.beginPath(); g.arc(cx, cy, 6 + r() * 10, 0, TAU * r()); g.stroke(); } }, true);
  runeMat = new THREE.MeshStandardMaterial({ color: 0x8a8a86, roughness: .8, emissive: 0x55e0ff, emissiveMap: rune, emissiveIntensity: 1.2 });
  crystalMat = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, roughness: .15, metalness: .1, emissive: 0x3fb7ff, emissiveIntensity: 2.4, transparent: true, opacity: .92 });
  metalMat = new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: .45, metalness: .8 });
  clothMat = new THREE.MeshStandardMaterial({ color: 0x9a2f22, roughness: .95, side: THREE.DoubleSide });
}
function logWallG(len, rows, r = .17, gapFrom = null, gapTo = null, gapRows = 0) {
  const parts = [];
  for (let k = 0; k < rows; k++) {
    const y = r + k * r * 1.85;
    const segs = (gapFrom !== null && k < gapRows) ? [[-len / 2 - .25, gapFrom], [gapTo, len / 2 + .25]] : [[-len / 2 - .25, len / 2 + .25]];
    for (const [a, b] of segs) { const g = new THREE.CylinderGeometry(r * (.92 + (k % 3) * .04), r, b - a, 8, 1); g.rotateZ(Math.PI / 2); g.translate((a + b) / 2, y, 0); parts.push(g); }
  }
  const g = mergeGeos(parts); shadeByHeight(g, new THREE.Color(.75, .75, .75), new THREE.Color(1, 1, 1), 0, 1.2); return g;
}

// ----- chests -----
function makeChestMesh() {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(mergeGeos([boxG(.9, .5, .55, 0, .25, 0), { geo: boxG(.94, .06, .59, 0, .48, 0), color: new THREE.Color(.5, .5, .5) }]), darkWoodMat); base.castShadow = true; grp.add(base);
  const lidP = new THREE.Group(); lidP.position.set(0, .5, -.275); grp.add(lidP);
  const lidG = new THREE.CylinderGeometry(.275, .275, .9, 10, 1, false, 0, Math.PI); lidG.rotateZ(Math.PI / 2); lidG.rotateX(-Math.PI / 2); lidG.translate(0, 0, .275);
  const lid = new THREE.Mesh(lidG, darkWoodMat); lid.castShadow = true; lidP.add(lid);
  const bands = new THREE.Mesh(mergeGeos([boxG(.05, .52, .6, -.3, .25, 0), boxG(.05, .52, .6, .3, .25, 0), boxG(.12, .14, .04, 0, .42, .29)]), metalMat); grp.add(bands);
  grp.userData.lid = lidP; return grp;
}
function addChest(id, x, z, ry, loot, y = null) {
  const m = makeChestMesh(); const yy = y ?? getH(x, z); m.position.set(x, yy, z); m.rotation.y = ry; G.scene.add(m);
  const c = { kind: 'chest', id, x, z, y: yy, r: .6, mesh: m, loot, opened: false, solid: true, open: 0 }; gridAdd(c); PROPS.chests.push(c); return c;
}
function addLore(id, x, z, title, text, y = null) { const o = { kind: 'lore', id, x, z, y: y ?? getH(x, z), r: .8, title, text }; gridAdd(o); PROPS.lore.push(o); return o; }

// ----- individual landmarks -----
function L_(id) { return LANDMARKS.find(l => l.id === id); }
function buildCabin() {
  const L = L_('cabin'); const y = L.h + .02; const ry = .25; const grp = new THREE.Group(); grp.position.set(L.x, y, L.z); grp.rotation.y = ry; G.scene.add(grp);
  const W = 6.4, D = 5.2, rows = 8;
  const add = (g, mat, x, yy, z, r = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, yy, z); m.rotation.y = r; m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
  add(logWallG(W, rows, .17, -.6, .6, 6), logMat, 0, 0, -D / 2);           // north wall with door
  add(logWallG(W, rows, .17, -1.4, -.4, 0), logMat, 0, 0, D / 2);            // south
  const side = logWallG(D, rows, .17, .3, 1.3, 0); add(side, logMat, -W / 2, 0, 0, Math.PI / 2); add(side, logMat, W / 2, 0, 0, Math.PI / 2);
  // window cut look on south wall: shutters
  add(boxG(1.1, .7, .06, -.9, 1.5, D / 2 + .2, 0, 0, .1), darkWoodMat, 0, 0, 0);
  // gables + roof (one side partly collapsed)
  const top = .17 + rows * .315;
  const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, 1.7); gable.closePath();
  const gg = new THREE.ExtrudeGeometry(gable, { depth: .2, bevelEnabled: false }); gg.rotateY(Math.PI / 2);
  add(gg, plankMat, -W / 2 - .1, top, 0); add(gg, plankMat, W / 2 - .1, top, 0);
  const slope = Math.atan2(1.7, D / 2), rl = Math.hypot(1.7, D / 2) + .5;
  const roofA = boxG(W + .8, .12, rl, 0, 0, 0); const rA = add(roofA, plankMat, 0, top + .85, -D / 4 - .1); rA.rotation.x = -slope;
  const roofB = boxG((W + .8) * .55, .12, rl, 0, 0, 0); const rB = add(roofB, plankMat, -(W + .8) * .22, top + .85, D / 4 + .1); rB.rotation.x = slope;
  const fallen = add(boxG(2.4, .1, 1.6), plankMat, 2.1, .25, 1.4); fallen.rotation.set(.3, .5, .2);
  // floor
  add(boxG(W, .1, D), plankMat, 0, .05, 0);
  // interior: table, stool, bed, shelf
  add(mergeGeos([boxG(1.4, .08, .8, 0, .78, 0), boxG(.08, .76, .08, -.6, .38, -.3), boxG(.08, .76, .08, .6, .38, -.3), boxG(.08, .76, .08, -.6, .38, .3), boxG(.08, .76, .08, .6, .38, .3)]), darkWoodMat, 1.5, 0, -1);
  add(mergeGeos([boxG(.4, .06, .4, 0, .45, 0), boxG(.06, .45, .06, -.15, .22, -.15), boxG(.06, .45, .06, .15, .22, .15), boxG(.06, .45, .06, -.15, .22, .15), boxG(.06, .45, .06, .15, .22, -.15)]), darkWoodMat, .6, 0, -.6);
  add(mergeGeos([boxG(1, .35, 2.1, 0, .18, 0), { geo: boxG(.9, .12, 1.9, 0, .4, 0), color: new THREE.Color(.95, .85, .5) }]), darkWoodMat, -2.4, 0, .9);
  add(mergeGeos([boxG(1.6, .05, .35, 0, 1.6, 0), boxG(1.6, .05, .35, 0, 1.1, 0)]), darkWoodMat, 0, 0, 2.35);
  // lantern
  const lan = add(mergeGeos([boxG(.16, .22, .16, 0, 0, 0), { geo: boxG(.2, .03, .2, 0, .12, 0), color: new THREE.Color(.3, .3, .3) }]), new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa040, emissiveIntensity: 3 }), 1.5, .93, -1);
  const pl = new THREE.PointLight(0xffaa55, 20, 10, 1.5); pl.position.set(1.5, 1.3, -1); grp.add(pl); PROPS.lights.push({ light: pl, base: 20, flicker: true });
  grp.updateMatrixWorld(true); void lan;
  // colliders (world space)
  const wc = (lx, lz, hw, hd, r2) => { const [x, z] = lw({ x: L.x, z: L.z }, lx, lz, ry); addBoxCol(x, z, hw, hd, ry + r2, y - 1, y + 3.2); };
  wc(-W / 4 - .3 - .15, -D / 2, W / 4 - .15, .2, 0); wc(W / 4 + .3 + .15, -D / 2, W / 4 - .15, .2, 0);  // north (door gap)
  wc(0, D / 2, W / 2, .2, 0); wc(-W / 2, 0, D / 2, .2, Math.PI / 2); wc(W / 2, 0, D / 2, .2, Math.PI / 2);
  { const [x, z] = lw(L, 1.5, -1, ry); addBoxCol(x, z, .7, .4, ry, y, y + .8); }
  { const [x, z] = lw(L, -2.4, .9, ry); addBoxCol(x, z, .5, 1.05, ry, y, y + .45); }
  addSurface(L.x, L.z, W / 2, D / 2, ry, y + .1, { indoor: true });
  PROPS.indoorZones.push({ x: L.x, z: L.z, hw: W / 2, hd: D / 2, rot: ry, cos: Math.cos(ry), sin: Math.sin(ry), dark: .55, y0: y - 1, y1: y + 4 });
  { const [x, z] = lw(L, 2.3, 1.6, ry); addChest('cabin', x, z, ry + Math.PI, [['torch', 1], ['bandage', 2], ['berries', 5], ['fiber', 6]], y + .1); }
  { const [x, z] = lw(L, 1.2, -1.1, ry); addLore('cabin_note', x, z, 'A Trapper\'s Note', 'Third winter here. The wolves got bold after the storms.\n\nI saw it again last night — the white stag beneath the Elder Tree, glowing like a lantern made of frost. I swear it looked right at me.\n\nIf anyone finds this: crouch, move slow, and don\'t run. It is not an animal you hunt. It is an animal you meet.\n\n— R.', y + .9); }
}
function buildRuins() {
  const L = L_('ruins'); const y = L.h; const parts = [], mossParts = [];
  const rnd = mulberry32(19);
  const floor = new THREE.CylinderGeometry(11, 11.4, .5, 28, 1); floor.translate(0, -.1, 0); parts.push(floor);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, r = 8.5, x = Math.cos(a) * r, z = Math.sin(a) * r; const broken = rnd() < .45; const h = broken ? 1.2 + rnd() * 2.5 : 6;
    const col = new THREE.CylinderGeometry(.55, .62, h, 16, 4); const P = col.attributes.position; for (let k = 0; k < P.count; k++) { const th = Math.atan2(P.getZ(k), P.getX(k)); const f = 1 + Math.cos(th * 8) * .04; P.setXYZ(k, P.getX(k) * f, P.getY(k), P.getZ(k) * f); }
    col.computeVertexNormals(); col.translate(x, h / 2 + .15, z); parts.push(col);
    parts.push(boxG(1.5, .4, 1.5, x, .2, z));
    if (!broken) { parts.push(boxG(1.4, .35, 1.4, x, h + .3, z)); }
    addCircleCol(L.x + x, L.z + z, .7, y - 1, y + h);
    if (broken && rnd() < .7) { const seg = new THREE.CylinderGeometry(.55, .55, 2.2, 14, 1); seg.rotateZ(Math.PI / 2); seg.rotateY(rnd() * TAU); seg.translate(x * 1.25 + (rnd() - .5) * 2, .5, z * 1.25 + (rnd() - .5) * 2); mossParts.push(seg); }
  }
  // lintels between some standing pillars
  parts.push(boxG(5.5, .5, 1.1, 0, 6.6, -8.5));
  // altar
  parts.push(boxG(2.4, 1, 1.4, 0, .5, 0)); parts.push(boxG(2.8, .2, 1.8, 0, 1.05, 0));
  const g = mergeGeos(parts); shadeByHeight(g, new THREE.Color(.55, .6, .48), new THREE.Color(1, .98, .94), 0, 2.5, .15);
  propMesh(g, stoneMat, L.x, y, L.z);
  if (mossParts.length) { const mg = mergeGeos(mossParts); shadeByHeight(mg, new THREE.Color(.3, .32, .26), new THREE.Color(.5, .52, .44), 0, 1.1, .2); propMesh(mg, mossStoneMat, L.x, y, L.z); }
  const rune = new THREE.Mesh(boxG(1.1, 1.6, .25), runeMat); rune.position.set(L.x, y + 1.95, L.z); rune.castShadow = true; G.scene.add(rune); PROPS.glows.push({ mat: runeMat, base: 1.2, pulse: true });
  addBoxCol(L.x, L.z, 1.3, .8, 0, y - 1, y + 2.8);
  addLore('ruins_rune', L.x, L.z + 1.2, 'The Singing Stone', 'The glyphs warm under your hand and the meaning arrives whole, like a memory:\n\n"We, the Wardens, cut no living tree without planting two. We shaped stone only where stone agreed to be shaped. Learn our joinery, traveller — and build as we built."\n\nYou understand how to set stone upon stone.\n\n[Unlocked: Stone building pieces]', y + 1);
  addChest('ruins', L.x - 3.5, L.z + 3, .6, [['flint', 5], ['herb', 3], ['resin', 3]], y + .15);
  addSurface(L.x, L.z, 8, 8, 0, y + .15);
}
function buildElderTree() {
  const L = L_('elder'); const y = L.h - .3; const rnd = mulberry32(777);
  const H = 15; const trunk = new THREE.CylinderGeometry(1.7, 3.2, H, 24, 16, true); trunk.translate(0, H / 2, 0);
  const P = trunk.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), yy = P.getY(i), z = P.getZ(i), th = Math.atan2(z, x); const t = yy / H; const tw = t * 1.2;
    const fl = 1 + Math.pow(Math.max(0, 1 - yy / 4), 2) * (1.1 + .7 * Math.cos(th * 6)) + N3(th * 3, yy * .4) * .12;
    const r = Math.hypot(x, z) * fl; P.setXYZ(i, Math.cos(th + tw) * r, yy, Math.sin(th + tw) * r); }
  trunk.computeVertexNormals(); shadeByHeight(trunk, new THREE.Color(.35, .33, .3), new THREE.Color(1, .96, .9), 0, 6);
  const tparts = [trunk];
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + rnd() * .3; const root = cylAlong(.9, .15, 6 + rnd() * 3, 8, 4); root.rotateZ(-1.35 - rnd() * .12); root.rotateY(-a); root.translate(Math.cos(a) * 1.6, 1.4, Math.sin(a) * 1.6); tparts.push(root); }
  const leaves = [];
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rnd(); const tilt = .8 + rnd() * .3, Lb = 7 + rnd() * 3, y0 = H * (.7 + rnd() * .25); const b = cylAlong(.9, .3, Lb, 8, 3); placeBranch(b, tilt, a, 0, y0, 0); tparts.push(b);
    const ex = Math.cos(a) * Math.sin(tilt) * Lb, ez = -Math.sin(a) * Math.sin(tilt) * Lb, ey = y0 + Math.cos(tilt) * Lb; for (let j = 0; j < 2; j++) leaves.push(blob(4 + rnd() * 2, 2, ex + (rnd() - .5) * 3, ey + 1.5 + j * 1.5, ez + (rnd() - .5) * 3, k * 11 + j)); }
  leaves.push(blob(7, 2, 0, H + 4, 0, 3)); leaves.push(blob(5.5, 2, 2, H + 7, -1, 5));
  const tg = mergeGeos(tparts); const lg = mergeGeos(leaves); lg.computeBoundingBox(); finishFoliage(lg, 0, H + 3, 0, lg.boundingBox.min.y, lg.boundingBox.max.y, 12, .6, .35);
  const tm = new THREE.Mesh(tg, logMat); tm.position.set(L.x, y, L.z); tm.castShadow = tm.receiveShadow = true; G.scene.add(tm);
  const lm = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, color: 0x5f9a3a })); addWind(lm.material, .25, .7, true); lm.position.copy(tm.position); lm.castShadow = true; lm.receiveShadow = true; G.scene.add(lm);
  // vines
  const vines = []; for (let k = 0; k < 26; k++) { const a = rnd() * TAU, r = 5 + rnd() * 8, l = 3 + rnd() * 6; vines.push(xf(cylAlong(.03, .02, l, 4, 1), Math.cos(a) * r, H + 2 - l, Math.sin(a) * r)); }
  const vm = new THREE.Mesh(mergeGeos(vines), new THREE.MeshStandardMaterial({ color: 0x3c5a22, roughness: .9 })); vm.position.copy(tm.position); G.scene.add(vm);
  // glowing motes
  const n = 90, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = Math.random(); a[i * 3 + 1] = Math.random(); a[i * 3 + 2] = Math.random(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: G.uniforms.uTime, uC: { value: new THREE.Vector3(L.x, y, L.z) }, uNight: G.uniforms.uNight },
    vertexShader: `uniform float uTime; uniform vec3 uC; varying float vA; uniform float uNight; void main(){ float t=uTime*.15+position.x*20.; vec3 p=uC+vec3(cos(t+position.y*6.)*(4.+position.z*9.), 1.+position.y*14.+sin(t*1.7)*1.5, sin(t*.8+position.z*6.)*(4.+position.x*9.));
      vA=(.25+.75*uNight)*(.5+.5*sin(uTime*2.+position.z*40.)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=90./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.7,1.,.6)*2.,smoothstep(.5,0.,d)*vA); }` });
  const pts = new THREE.Points(mg, mm); pts.frustumCulled = false; G.scene.add(pts);
  addCircleCol(L.x, L.z, 3.4, y - 2, y + 30);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; addCircleCol(L.x + Math.cos(a) * 4.6, L.z + Math.sin(a) * 4.6, .7, y - 1, y + 1.2); }
  addChest('elder', L.x + 2.6, L.z + 5.4, 2.2, [['elder_sap', 2], ['resin', 4]]);
}
function buildCave() {
  const L = L_('cave'); const y = L.h; const R = 11, Hh = 6.2;
  const entA = Math.atan2(-62 - L.z, 206 - L.x); const win = .42;
  const g = new THREE.SphereGeometry(R, 40, 18, 0, TAU, 0, Math.PI / 2); g.scale(1, Hh / R, 1); noisify(g, 1.1, .22, 31);
  // drop triangles in the entrance window
  const P = g.attributes.position, idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += P.getX(idx[i + k]); cy += P.getY(idx[i + k]); cz += P.getZ(idx[i + k]); } cx /= 3; cy /= 3; cz /= 3;
    const a = Math.atan2(cz, cx); const da = Math.abs(wrapAngle(a - entA)); const hgt = cy / Hh; if (da < win * (1 - hgt * .9) && hgt < .62) continue; keep.push(idx[i], idx[i + 1], idx[i + 2]); }
  g.setIndex(keep); g.computeVertexNormals();
  const col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const n = .55 + N1(P.getX(i) * .4, P.getZ(i) * .4 + P.getY(i)) * .2; const m = smoothstep(.55, .9, P.getY(i) / Hh) * .6; col[i * 3] = lerp(n * .85, .22, m); col[i * 3 + 1] = lerp(n * .8, .3, m); col[i * 3 + 2] = lerp(n * .75, .16, m); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dome = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); dome.position.set(L.x, y - .3, L.z); dome.castShadow = dome.receiveShadow = true; G.scene.add(dome);
  PROPS.cave = { x: L.x, z: L.z, R, entA, win, y };
  PROPS.indoorZones.push({ x: L.x, z: L.z, circle: R - 1, dark: .78, y0: y - 2, y1: y + 7 });
  // crystals
  const rnd = mulberry32(5); const cg = []; for (let k = 0; k < 16; k++) { const a = rnd() * TAU; if (Math.abs(wrapAngle(a - entA)) < .8) continue; const r = 6 + rnd() * 3.5; const cl = new THREE.OctahedronGeometry(.35 + rnd() * .3, 0); cl.scale(1, 2.6 + rnd() * 2, 1); cl.rotateZ((rnd() - .5) * .9); cl.rotateX((rnd() - .5) * .9); cl.translate(Math.cos(a) * r, .6 + rnd() * .8, Math.sin(a) * r); cg.push(cl); }
  const cm = new THREE.Mesh(mergeGeos(cg), crystalMat); cm.position.set(L.x, y, L.z); G.scene.add(cm); PROPS.glows.push({ mat: crystalMat, base: 2.4, pulse: true });
  const l1 = new THREE.PointLight(0x55bbff, 34, 18, 1.5); l1.position.set(L.x + Math.cos(entA + Math.PI) * 4, y + 2.5, L.z + Math.sin(entA + Math.PI) * 4); G.scene.add(l1); PROPS.lights.push({ light: l1, base: 34 });
  const l2 = new THREE.PointLight(0xa070ff, 8, 14, 1.5); l2.position.set(L.x + Math.cos(entA + 2) * 5, y + 1.5, L.z + Math.sin(entA + 2) * 5); G.scene.add(l2); PROPS.lights.push({ light: l2, base: 8 });
  // iron ore nodes (minable rocks with ore)
  const oreG = makeRock(41, false); const OC = oreG.attributes.color; for (let i = 0; i < OC.count; i++) if (N1(oreG.attributes.position.getX(i) * 5, oreG.attributes.position.getY(i) * 5 + oreG.attributes.position.getZ(i) * 5) > .35) OC.setXYZ(i, .62, .32, .14);
  VEG.ore = new Scatter('ore', [{ geo: oreG, mat: rockMat, shadow: true }], 100, .9);
  for (let k = 0; k < 5; k++) { const a = entA + Math.PI + (k - 2) * .55; const r = 7.5; const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r; const it = VEG.ore.add(x, y - .1, z, k, .8, null, { kind: 'rock', ore: true, r: .8, hp: 5, maxHp: 5, solid: true }); RES.rocks.push(it); it.rid = RES.rocks.length - 1; gridAdd(it); }
  // crystal node (needs iron pickaxe)
  const cn = VEG.ore; const cr = cn.add(L.x + Math.cos(entA + Math.PI) * 8.5, y, L.z + Math.sin(entA + Math.PI) * 8.5, 0, .6, null, { kind: 'rock', crystal: true, r: .7, hp: 6, maxHp: 6, solid: true }); RES.rocks.push(cr); cr.rid = RES.rocks.length - 1; gridAdd(cr);
  VEG.ore.build();
  for (let k = 0; k < 6; k++) { const a = entA + Math.PI + (rnd() - .5) * 3, r = 3 + rnd() * 5; const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r; addPickup(VEG.mush, 'glowcap', x, y, z, rnd() * 6, 1.3, new THREE.Color(.3, 1.4, 1.6)); }
  addChest('cave', L.x + Math.cos(entA + Math.PI) * 6, L.z + Math.sin(entA + Math.PI) * 6 + 2, entA, [['iron_ingot', 3], ['crystal', 1], ['glowcap', 2]], y);
  // entrance boulders
  for (const s of [-1, 1]) { const a = entA + s * (win + .05); const x = L.x + Math.cos(a) * (R + .3), z = L.z + Math.sin(a) * (R + .3); const m = new THREE.Mesh(makeRock(60 + s), rockMat); m.position.set(x, y - .4, z); m.scale.set(1.8, 2.4, 1.8); m.castShadow = true; G.scene.add(m); addCircleCol(x, z, 1.5); }
  addLore('cave_wall', L.x + Math.cos(entA + Math.PI) * 9.8, L.z + Math.sin(entA + Math.PI) * 9.8, 'Scratches on the Wall', 'Tally marks, hundreds of them. Beneath, carved deeper:\n\n"The crystals answer only to iron. Bring a better pick, little sister."\n\n[Hint: An iron pickaxe can mine crystal]', y + 1.2);
}
function buildStoneCircle() {
  const L = L_('circle'); const y = L.h; const rnd = mulberry32(9); const parts = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; const x = Math.cos(a) * 8, z = Math.sin(a) * 8; const h = 3 + rnd() * 1.4; const g = new THREE.BoxGeometry(1.3, h, .7, 2, 4, 1); noisify(g, .08, 1.5, i); g.translate(0, h / 2 - .3, 0); g.rotateY(-a + Math.PI / 2); g.rotateX((rnd() - .5) * .12); g.translate(x, 0, z); parts.push(g); addCircleCol(L.x + x, L.z + z, .8, y - 1, y + h); }
  const g = mergeGeos(parts); shadeByHeight(g, new THREE.Color(.4, .48, .35), new THREE.Color(.95, .95, .92), 0, 2.5, .2);
  propMesh(g, stoneMat, L.x, y, L.z);
  const glyphMat = runeMat.clone(); glyphMat.emissive = new THREE.Color(0x9cff7a); glyphMat.emissiveIntensity = 0; PROPS.glows.push({ mat: glyphMat, base: 2, night: true });
  const alt = new THREE.Mesh(boxG(1.6, .9, 1.6), glyphMat); alt.position.set(L.x, y + .45, L.z); alt.castShadow = true; G.scene.add(alt); addBoxCol(L.x, L.z, .85, .85, 0, y - 1, y + 1);
  addLore('circle_altar', L.x, L.z + 1.1, 'The Wardens\' Promise', 'Nine names, worn almost smooth. And a promise:\n\n"So long as one of us walks these woods, the Glimmerstag shall walk beneath the Elder. When none remain, it will wait for whoever comes next."\n\nThe stones glow when the stars are out.', y + .9);
  addChest('circle', L.x - 2.5, L.z - 2.5, .8, [['herb', 4], ['glowcap', 2], ['flint', 3]]);
}
function buildWatchtower() {
  const L = L_('tower'); const y = L.h; const parts = [];
  for (const [px, pz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) parts.push(xf(cylAlong(.17, .14, 7.5, 8, 1), px, 0, pz));
  parts.push(boxG(3.4, .18, 3.4, 0, 5.2, 0)); parts.push(boxG(3.4, .9, .1, 0, 5.75, -1.65)); parts.push(boxG(.1, .9, 3.4, -1.65, 5.75, 0));
  for (let k = 0; k < 4; k++) parts.push(boxG(3, .1, .1, 0, 1.2 + k * 1.1, 1.35, k % 2 ? .4 : -.4));
  const g = mergeGeos(parts); const m = propMesh(g, plankMat, L.x, y, L.z, .3); m.rotation.z = .22; m.rotation.x = .1;
  const ladder = mergeGeos([boxG(.08, 4, .08, -.3, 0, 0), boxG(.08, 4, .08, .3, 0, 0), ...Array.from({ length: 9 }, (_, k) => boxG(.6, .05, .05, 0, -1.8 + k * .45, 0))]);
  const lm = propMesh(ladder, plankMat, L.x + 3, y + .15, L.z + 2, .8); lm.rotation.z = Math.PI / 2 - .05;
  addCircleCol(L.x, L.z, 2.2, y - 1, y + 8);
  addChest('tower', L.x - 3, L.z + 2, 1.2, [['spear', 1], ['fur', 2], ['cooked_meat', 2]]);
  addLore('tower_log', L.x - 2.2, L.z + 3.2, 'Watch Log, Final Page', 'Day 211. Storm took the north posts. The tower leans like it wants to see the plateau better.\n\nDay 214. Lights in the hollow under the eastern hill. Crystals? Iron, certainly — I heard the old ring of it.\n\nDay 215. Leaving for the lowlands. Whoever reads this: the lake keeps a chest of ours, out where the water turns dark.');
}
function buildSummit() {
  const L = L_('summit'); let best = { h: -1e9, x: L.x, z: L.z };
  for (let a = 0; a < 30; a++) for (let r = 0; r < 25; r += 3) { const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r; const h = getH(x, z); if (h > best.h) best = { h, x, z }; }
  L.x = best.x; L.z = best.z; const y = best.h;
  const parts = []; for (let k = 0; k < 7; k++) { const s = .9 - k * .1; const g = makeRock(80 + k, false); g.scale(s, s * .7, s); g.translate((k % 2 - .5) * .2, .3 + k * .45, 0); parts.push(g); }
  propMesh(mergeGeos(parts), rockMat, L.x + 2, y - .3, L.z);
  propMesh(cylAlong(.04, .03, 3.2, 5, 1), darkWoodMat, L.x + 2, y + 2.5, L.z);
  const flagG = new THREE.PlaneGeometry(1.2, .7, 10, 4); flagG.translate(.6, 0, 0);
  const flag = new THREE.Mesh(flagG, clothMat); flag.position.set(L.x + 2, y + 5.3, L.z); G.scene.add(flag); PROPS.flag = flag;
  addChest('summit', L.x - 1.5, L.z + 1, 0, [['crystal', 3], ['elder_sap', 1]], y);
}
function buildSunkenChest() { const x = 58, z = -22; addChest('lake', x, z, .4, [['iron_ingot', 2], ['resin', 4], ['hide', 3]]); }
function buildProps() {
  buildPropMaterials(); buildCabin(); buildRuins(); buildElderTree(); buildCave(); buildStoneCircle(); buildWatchtower(); buildSummit(); buildSunkenChest();
}
function updateProps(dt, t) {
  for (const l of PROPS.lights) l.light.intensity = l.base * (l.flicker ? (.85 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .07 + Math.random() * .05) : 1);
  for (const gl of PROPS.glows) { if (gl.night) gl.mat.emissiveIntensity = gl.base * smoothstep(.2, .9, ENV.night) * (.75 + .25 * Math.sin(t * 1.5)); else if (gl.pulse) gl.mat.emissiveIntensity = gl.base * (.8 + .2 * Math.sin(t * 1.2)); }
  for (const c of PROPS.chests) { const tgt = c.opened ? 1 : 0; if (Math.abs(c.open - tgt) > .001) { c.open = damp(c.open, tgt, 6, dt); c.mesh.userData.lid.rotation.x = -c.open * 1.9; } }
  if (PROPS.flag) { const P = PROPS.flag.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, Math.sin(x * 4 - t * 6) * .12 * x * (.4 + ENV.wind)); } P.needsUpdate = true; }
}
function indoorFactor(x, y, z) {
  let f = 0;
  for (const zn of PROPS.indoorZones) {
    if (y < zn.y0 || y > zn.y1) continue;
    if (zn.circle) { const d = Math.hypot(x - zn.x, z - zn.z); if (d < zn.circle) f = Math.max(f, zn.dark * smoothstep(zn.circle, zn.circle - 3, d)); }
    else { const dx = x - zn.x, dz = z - zn.z; const lx = dx * zn.cos - dz * zn.sin, lz = dx * zn.sin + dz * zn.cos; if (Math.abs(lx) < zn.hw && Math.abs(lz) < zn.hd) f = Math.max(f, zn.dark); }
  }
  return f;
}
