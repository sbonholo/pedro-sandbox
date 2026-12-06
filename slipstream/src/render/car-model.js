// The player's coupe, built entirely in code. The body is a side profile (with wheel arches cut
// out) extruded across the car, then bent: narrower at the nose and tail, flared over the
// wheels, and pulled in at the top (tumblehome). The glasshouse is a second, narrower profile.
// Lights, mirrors, grille, diffuser, ducktail, exhausts, wheels with four rim styles, discs and
// calipers are separate parts. Forward is +z, up is +y, left is +x.

import * as THREE from '../three.js';
import { grilleTexture, tyreTexture, shadowTexture } from './textures.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { clamp } from '../core/util.js';

export const PAINTS = [
  { id: 'black', name: 'Gloss Black', color: 0x060709, metal: 0.25, rough: 0.16, coat: 1 },
  { id: 'silver', name: 'Metallic Silver', color: 0xa9b0b9, metal: 0.92, rough: 0.3, coat: 0.8 },
  { id: 'red', name: 'Racing Red', color: 0xa80510, metal: 0.25, rough: 0.24, coat: 1 },
  { id: 'white', name: 'Pearl White', color: 0xe9ecef, metal: 0.18, rough: 0.22, coat: 1, sheen: 0.6 },
  { id: 'blue', name: 'Midnight Blue', color: 0x0a1a46, metal: 0.75, rough: 0.28, coat: 1 },
  { id: 'purple', name: 'Neon Purple', color: 0x6c10cf, metal: 0.55, rough: 0.22, coat: 1, irid: 0.5 },
];
export const RIMS = [
  { id: 'five', name: 'Forged 5' },
  { id: 'mesh', name: 'Cross Mesh' },
  { id: 'dish', name: 'Deep Dish 6' },
  { id: 'turbine', name: 'Turbine' },
];
export const RIM_COLORS = [
  { id: 'silver', name: 'Silver', color: 0xc7ccd2, metal: 1, rough: 0.25 },
  { id: 'gunmetal', name: 'Gunmetal', color: 0x3a3d43, metal: 1, rough: 0.35 },
  { id: 'black', name: 'Satin Black', color: 0x111214, metal: 0.6, rough: 0.45 },
  { id: 'bronze', name: 'Bronze', color: 0x8a6a3a, metal: 1, rough: 0.3 },
  { id: 'gold', name: 'Gold', color: 0xc99a2e, metal: 1, rough: 0.22 },
  { id: 'white', name: 'White', color: 0xe8e8e8, metal: 0.2, rough: 0.35 },
];
export const WHEEL_SIZES = [
  { id: 17, name: '17 in', rim: 0.215 },
  { id: 18, name: '18 in', rim: 0.232 },
  { id: 19, name: '19 in', rim: 0.25 },
];

const WB_F = 1.22, WB_R = -1.33, TRACK = 0.79, WR = 0.335;

function profileShape(pts, arches) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p === 'archR' || p === 'archF') {
      const a = arches[p];
      s.absarc(a.z, a.y, a.r, Math.PI + a.start, -a.start, true);
    } else if (p.length === 4) {
      s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    } else s.lineTo(p[0], p[1]);
  }
  s.closePath();
  return s;
}

/** Extrude a side profile across the car and remap axes: shape (x,y) -> car (z,y), depth -> x. */
function extrudeSide(shape, width, bevel, seg = 5, curveSeg = 28) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7,
    bevelSegments: seg, curveSegments: curveSeg, steps: 6,
  });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i);
    p.setXYZ(i, -(sz - (width - bevel * 2) / 2), sy, sx);
  }
  g.computeVertexNormals();
  return g;
}

function bend(g, fn) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    fn(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const gauss = (x, w) => Math.exp(-(x * x) / (w * w));

function buildBody() {
  const arches = {
    archF: { z: WB_F, y: WR, r: 0.47 },
    archR: { z: WB_R, y: WR, r: 0.475 },
  };
  // each arch runs clockwise from its rear-bottom point, over the wheel, to its front-bottom point
  for (const k in arches) arches[k].start = Math.asin((WR - 0.245) / arches[k].r);
  const lower = profileShape([
    [2.12, 0.2], [2.21, 0.3], [2.25, 0.46], [2.24, 0.58, 2.1, 0.68], [1.86, 0.75],
    [1.3, 0.82, 0.76, 0.89], [-1.12, 0.91], [-1.75, 0.92, -2.12, 0.955], [-2.2, 0.96], [-2.25, 0.84],
    [-2.27, 0.55], [-2.24, 0.34], [-2.12, 0.22], [WB_R - 0.465, 0.245], 'archR', [WB_F - 0.46, 0.245], 'archF',
  ], arches);
  // arches go right-to-left in shape space; supply them in the right order
  const body = extrudeSide(lower, 1.86, 0.13);
  bend(body, (v) => {
    const z = v.z, y = v.y;
    // plan taper: nose and tail are narrower
    let w = 1 - 0.13 * Math.pow(clamp((z - 1.4) / 0.9, 0, 1), 1.6) - 0.08 * Math.pow(clamp((-z - 1.5) / 0.8, 0, 1), 1.5);
    // flares over the wheels, strongest at wheel-centre height
    const flareH = gauss(y - 0.58, 0.26);
    w += 0.035 * flareH * (gauss(z - WB_F, 0.62) + gauss(z - WB_R, 0.66));
    // waist between the arches, and tumblehome above the beltline
    w -= 0.022 * flareH * gauss(z + 0.05, 0.6);
    w -= 0.07 * clamp((y - 0.8) / 0.2, 0, 1);
    v.x *= w;
    // hood crown and soft deck
    v.y += 0.018 * gauss(v.x, 0.45) * clamp((z - 0.6) / 0.6, 0, 1) * clamp(y - 0.7, 0, 1) * 10;
  });

  const cabin = profileShape([
    [0.86, 0.86], [0.02, 1.27], [-0.62, 1.29, -1.06, 1.12], [-1.38, 0.95], [-1.15, 0.86],
  ], arches);
  const glass = extrudeSide(cabin, 1.56, 0.12, 4, 24);
  bend(glass, (v) => {
    const t = clamp((v.y - 0.86) / 0.42, 0, 1);
    v.x *= 1 - 0.2 * t - 0.04 * clamp((v.z - 0.3) / 0.5, 0, 1);
  });
  // painted roof panel floating over the glass (black pillars look)
  const roofS = profileShape([[0.12, 1.235], [0.02, 1.285], [-0.62, 1.305, -0.98, 1.16], [-0.92, 1.12], [-0.6, 1.25, 0.05, 1.235]], arches);
  const roof = extrudeSide(roofS, 1.3, 0.05, 3, 16);
  bend(roof, (v) => { v.x *= 1 - 0.03 * clamp((v.z - 0.0) / 0.2, 0, 1); });
  return { body, glass, roof };
}

function roundedBox(w, h, d, r = 0.02) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh); s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r); s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -d / 2);
  return g;
}

/** Tyre: lathe of a rounded profile, axle along x. */
function tyreGeometry(rimR, width) {
  const pts = [];
  const r0 = rimR + 0.01, r1 = WR, hw = width / 2;
  const sh = 0.045;
  pts.push(new THREE.Vector2(r0, -hw * 0.92));
  pts.push(new THREE.Vector2(r1 - sh, -hw));
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r1 - sh + Math.cos(a) * sh, -hw + sh + Math.sin(a) * sh)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r1 - sh + Math.cos(a) * sh, hw - sh + Math.sin(a) * sh)); }
  pts.push(new THREE.Vector2(r0, hw * 0.92));
  const g = new THREE.LatheGeometry(pts, 40);
  g.rotateZ(Math.PI / 2);
  return g;
}

function rimGeometry(style, rimR, width) {
  const parts = [];
  const depth = width * 0.86;
  // barrel + lip
  const barrel = new THREE.CylinderGeometry(rimR, rimR, depth, 40, 1, true);
  barrel.rotateZ(Math.PI / 2);
  parts.push(barrel);
  const lip = new THREE.TorusGeometry(rimR - 0.006, 0.012, 6, 40);
  lip.rotateY(Math.PI / 2); lip.translate(depth / 2 - 0.01, 0, 0);
  parts.push(lip);
  const face = depth / 2 - (style === 'dish' ? 0.07 : 0.025);
  const hub = new THREE.CylinderGeometry(0.06, 0.07, 0.05, 20);
  hub.rotateZ(Math.PI / 2); hub.translate(face, 0, 0);
  parts.push(hub);
  const spoke = (angle, wid, thick, twist = 0, len = rimR - 0.06) => {
    const b = new THREE.BoxGeometry(thick, len, wid);
    b.translate(0, 0.06 + len / 2, 0);
    if (twist) b.rotateY(twist);
    b.rotateX(angle);
    b.translate(face - thick / 2, 0, 0);
    parts.push(b);
  };
  if (style === 'five') {
    for (let i = 0; i < 5; i++) { spoke(i * Math.PI * 2 / 5, 0.07, 0.035); spoke(i * Math.PI * 2 / 5, 0.03, 0.05); }
  } else if (style === 'mesh') {
    for (let i = 0; i < 10; i++) { spoke(i * Math.PI / 5 + 0.17, 0.022, 0.03); spoke(i * Math.PI / 5 - 0.17, 0.022, 0.03); }
  } else if (style === 'dish') {
    for (let i = 0; i < 6; i++) spoke(i * Math.PI / 3, 0.055, 0.04, 0, rimR - 0.1);
    const step = new THREE.CylinderGeometry(rimR - 0.035, rimR - 0.035, 0.02, 40, 1, true);
    step.rotateZ(Math.PI / 2); step.translate(face + 0.02, 0, 0);
    parts.push(step);
    const ring = new THREE.RingGeometry(rimR - 0.1, rimR - 0.035, 40); ring.rotateY(Math.PI / 2); ring.translate(face + 0.03, 0, 0);
    parts.push(ring);
  } else {
    for (let i = 0; i < 12; i++) spoke(i * Math.PI / 6, 0.05, 0.018, 0.5);
  }
  return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g), false);
}

export class CarModel {
  constructor({ paint = 'red', rim = 'five', rimColor = 'silver', wheelSize = 18 } = {}, quality = 2) {
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    this.body = new THREE.Group();     // pitch/roll pivot
    this.body.position.y = 0;
    this.group.add(this.body);
    this.quality = quality;

    this.paintMat = new THREE.MeshPhysicalMaterial({ color: 0xa80510, metalness: 0.3, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x05070b, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.7 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.4, roughness: 0.55 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.15 });
    const gt = grilleTexture(); gt.repeat.set(4, 1);
    const grilleMat = new THREE.MeshStandardMaterial({ map: gt, metalness: 0.3, roughness: 0.6 });
    this.headMat = new THREE.MeshStandardMaterial({ color: 0x223040, emissive: 0xdff2ff, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.2 });
    this.drlMat = new THREE.MeshBasicMaterial({ color: 0xbfe8ff });
    this.tailMat = new THREE.MeshStandardMaterial({ color: 0x300004, emissive: 0xff1430, emissiveIntensity: 2.2, roughness: 0.3 });
    this.revMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 });
    this.mats = [this.paintMat, glassMat, trimMat, chromeMat, grilleMat, this.headMat, this.drlMat, this.tailMat, this.revMat];

    const { body, glass, roof } = buildBody();
    const add = (geo, mat, parent = this.body, cast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast; m.receiveShadow = false;
      parent.add(m); return m;
    };
    add(body, this.paintMat);
    add(glass, glassMat);
    add(roof, this.paintMat);

    // dark wheel wells seen through the arches
    for (const [z, r] of [[WB_F, 0.46], [WB_R, 0.465]]) {
      const well = new THREE.CylinderGeometry(r, r, 1.78, 24, 1, true, -0.25, Math.PI + 0.5);
      well.rotateZ(Math.PI / 2); well.translate(0, WR, z);
      add(well, new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1, side: THREE.BackSide }), this.body, false);
    }
    // underbody tray, side skirts, splitter, diffuser
    const tray = new THREE.BoxGeometry(1.72, 0.08, 4.1); tray.translate(0, 0.21, -0.04);
    add(tray, trimMat, this.body, false);
    for (const sx of [-1, 1]) {
      const sk = roundedBox(0.06, 0.07, 1.6, 0.02); sk.translate(sx * 0.9, 0.25, -0.06);
      add(sk, trimMat, this.body, false);
      // side mirror
      const arm = new THREE.BoxGeometry(0.09, 0.025, 0.05); arm.translate(sx * 0.82, 0.94, 0.72);
      add(arm, trimMat);
      const mirror = roundedBox(0.16, 0.085, 0.11, 0.035); mirror.translate(sx * 0.93, 0.97, 0.71);
      add(mirror, this.paintMat);
      const mglass = new THREE.PlaneGeometry(0.13, 0.065); mglass.rotateY(Math.PI); mglass.translate(sx * 0.93, 0.97, 0.654);
      add(mglass, chromeMat, this.body, false);
      // headlight units: slanted slim housings
      const hl = roundedBox(0.44, 0.075, 0.12, 0.03);
      hl.rotateZ(sx * 0.08); hl.rotateY(sx * -0.32);
      hl.translate(sx * 0.6, 0.62, 2.21);
      add(hl, this.headMat, this.body, false);
      const drl = new THREE.BoxGeometry(0.36, 0.014, 0.02); drl.rotateY(sx * -0.32); drl.translate(sx * 0.6, 0.575, 2.27);
      add(drl, this.drlMat, this.body, false);
      // fog / intake openings
      const vent = roundedBox(0.34, 0.09, 0.06, 0.03); vent.translate(sx * 0.62, 0.36, 2.3);
      add(vent, grilleMat, this.body, false);
      // rear wrap-around light ends
      const tl = roundedBox(0.2, 0.06, 0.12, 0.02); tl.rotateY(sx * 0.6); tl.translate(sx * 0.74, 0.83, -2.29);
      add(tl, this.tailMat, this.body, false);
      // reverse light
      const rv = roundedBox(0.12, 0.04, 0.03, 0.015); rv.translate(sx * 0.48, 0.5, -2.36);
      add(rv, this.revMat, this.body, false);
      // exhaust tip
      const ex = new THREE.CylinderGeometry(0.045, 0.05, 0.14, 16, 1, true); ex.rotateX(Math.PI / 2); ex.translate(sx * 0.42, 0.26, -2.33);
      add(ex, chromeMat, this.body, false);
      const exIn = new THREE.CircleGeometry(0.04, 16); exIn.rotateY(Math.PI); exIn.translate(sx * 0.42, 0.26, -2.28);
      add(exIn, trimMat, this.body, false);
    }
    // continuous rear light bar
    const bar = roundedBox(1.36, 0.05, 0.04, 0.02); bar.translate(0, 0.835, -2.352);
    add(bar, this.tailMat, this.body, false);
    // dark tail panel the light bar sits in, and a plate recess
    const panel = roundedBox(1.5, 0.13, 0.02, 0.03); panel.translate(0, 0.835, -2.342);
    add(panel, trimMat, this.body, false);
    const plate = roundedBox(0.52, 0.12, 0.02, 0.01); plate.translate(0, 0.58, -2.37);
    add(plate, new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.5, emissive: 0x444440 }), this.body, false);
    // centre grille, splitter, diffuser
    const gr = roundedBox(0.72, 0.13, 0.05, 0.04); gr.translate(0, 0.42, 2.32);
    add(gr, grilleMat, this.body, false);
    const split = new THREE.BoxGeometry(1.7, 0.025, 0.2); split.translate(0, 0.14, 2.24);
    add(split, trimMat, this.body, false);
    const diff = new THREE.BoxGeometry(1.2, 0.1, 0.24); diff.translate(0, 0.2, -2.24);
    add(diff, trimMat, this.body, false);
    for (let i = -2; i <= 2; i++) { const fin = new THREE.BoxGeometry(0.012, 0.1, 0.22); fin.translate(i * 0.2, 0.22, -2.24); add(fin, trimMat, this.body, false); }
    // ducktail spoiler and a low wing
    const wingS = new THREE.Shape(); wingS.moveTo(0, 0); wingS.lineTo(0.26, 0.012); wingS.lineTo(0.24, 0.035); wingS.lineTo(0.02, 0.03); wingS.closePath();
    const wing = new THREE.ExtrudeGeometry(wingS, { depth: 1.5, bevelEnabled: false });
    wing.translate(0, 0, -0.75); wing.rotateY(Math.PI / 2); wing.translate(0, 1.12, -2.02);
    add(wing, trimMat);
    for (const sx of [-1, 1]) { const up = new THREE.BoxGeometry(0.02, 0.1, 0.06); up.translate(sx * 0.5, 1.06, -2.04); add(up, trimMat); }
    // wipers and a hint of interior (seats and steering wheel behind the glass)
    const seat = roundedBox(0.42, 0.5, 0.18, 0.06); seat.rotateX(-0.25);
    for (const sx of [-1, 1]) { const s = seat.clone(); s.translate(sx * 0.36, 0.86, -0.32); add(s, trimMat, this.body, false); }
    const sw = new THREE.TorusGeometry(0.17, 0.02, 6, 20); sw.rotateX(-0.6); sw.translate(0.36, 0.98, 0.36);
    add(sw, trimMat, this.body, false);

    this.beams = [];

    // shadow blob
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.025; sh.renderOrder = 1;
    this.group.add(sh);
    this.shadow = sh;

    // wheels
    this.tyreMat = new THREE.MeshStandardMaterial({ map: tyreTexture(), color: 0x2a2a2e, roughness: 0.92, metalness: 0 });
    this.rimMat = new THREE.MeshStandardMaterial({ color: 0xc7ccd2, metalness: 1, roughness: 0.25, envMapIntensity: 1.3 });
    this.discMat = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.9, roughness: 0.45 });
    this.caliperMat = new THREE.MeshStandardMaterial({ color: 0xc41a1a, metalness: 0.3, roughness: 0.4 });
    this.mats.push(this.tyreMat, this.rimMat, this.discMat, this.caliperMat);
    this.wheels = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, side = i % 2 === 0 ? 1 : -1;
      const steer = new THREE.Group();
      steer.position.set(side * TRACK, WR, front ? WB_F : WB_R);
      const spin = new THREE.Group();
      steer.add(spin);
      if (side < 0) spin.rotation.y = Math.PI; // rim face outward on the right side
      this.group.add(steer);
      this.wheels.push({ steer, spin, side, front });
    }
    this.setLook({ paint, rim, rimColor, wheelSize });
    this.headOn = 1;
    this.brakeGlow = 0;
  }

  setLook({ paint, rim, rimColor, wheelSize }) {
    const p = PAINTS.find((x) => x.id === paint) || PAINTS[2];
    const m = this.paintMat;
    m.color.setHex(p.color); m.metalness = p.metal; m.roughness = p.rough; m.clearcoat = p.coat;
    m.sheen = p.sheen || 0; m.sheenColor = new THREE.Color(0xffffff); m.sheenRoughness = 0.4;
    m.iridescence = p.irid || 0; m.iridescenceIOR = 1.6;
    m.needsUpdate = true;
    const rc = RIM_COLORS.find((x) => x.id === rimColor) || RIM_COLORS[0];
    this.rimMat.color.setHex(rc.color); this.rimMat.metalness = rc.metal; this.rimMat.roughness = rc.rough;
    const ws = WHEEL_SIZES.find((x) => x.id === +wheelSize) || WHEEL_SIZES[1];
    const key = rim + ws.id;
    if (key !== this.wheelKey) {
      this.wheelKey = key;
      const tyreG = tyreGeometry(ws.rim, 0.25);
      const rimG = rimGeometry(rim, ws.rim, 0.25);
      const discG = new THREE.CylinderGeometry(ws.rim * 0.82, ws.rim * 0.82, 0.03, 32); discG.rotateZ(Math.PI / 2);
      const hatG = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16); hatG.rotateZ(Math.PI / 2);
      const calG = roundedBox(0.05, 0.2, 0.09, 0.02);
      for (const w of this.wheels) {
        w.spin.clear();
        if (w.caliper) w.steer.remove(w.caliper);
        const t = new THREE.Mesh(tyreG, this.tyreMat); t.castShadow = true;
        const r = new THREE.Mesh(rimG, this.rimMat); r.castShadow = true;
        const d = new THREE.Mesh(discG, this.discMat); d.position.x = -0.02;
        const hat = new THREE.Mesh(hatG, this.discMat);
        w.spin.add(t, r, d, hat);
        const c = new THREE.Mesh(calG, this.caliperMat);
        c.position.set(w.side * 0.015, ws.rim * 0.62, w.front ? -0.09 : 0.09);
        c.rotation.x = w.front ? 0.5 : -0.5;
        w.steer.add(c); w.caliper = c;
      }
    }
  }

  /**
   * Place and animate from physics state. s: { x, y, z, heading, pitch, roll, heave, delta,
   * spinF, spinR, brake, reversing, slope }
   */
  update(s, dt) {
    this.group.position.set(s.x, s.y, s.z);
    // road slope tilts the whole car; suspension adds pitch and roll on the body
    this.group.rotation.set(-(s.slope || 0), s.heading, 0);
    this.body.rotation.set(s.pitch || 0, 0, s.roll || 0);
    this.body.position.y = (s.heave || 0);
    for (const w of this.wheels) {
      w.steer.rotation.y = w.front ? s.delta || 0 : 0;
      w.spin.rotation.x = (w.front ? s.spinF : s.spinR) || 0;
      // wheels drop or tuck with the body roll and pitch (suspension travel)
      w.steer.position.y = WR + clamp(-(s.roll || 0) * w.side * 0.8 + (s.pitch || 0) * (w.front ? 1.2 : -1.3) * 0.5, -0.04, 0.04) * 0.5;
    }
    const brake = s.brake > 0.05 ? 1 : 0;
    this.brakeGlow += (brake - this.brakeGlow) * Math.min(1, dt * 18);
    this.tailMat.emissiveIntensity = 1.3 + this.brakeGlow * 3.5;
    this.revMat.emissiveIntensity = s.reversing ? 3 : 0;
    this.headMat.emissiveIntensity = 1.6 * this.headOn;
    this.drlMat.color.setScalar(0.3 + 0.7 * this.headOn);
    for (const b of this.beams) b.visible = this.headOn > 0.5 && this.showBeams !== false;
  }
}
