// Monster (and dog) models built from simple shapes, with joints that are posed in code every frame.
import * as THREE from 'three';
import { M } from './tex.js';
import { mergeT } from './grid.js';

const J = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const mesh = (parent, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), cyl = (a, b, l, s = 10) => new THREE.CylinderGeometry(a, b, l, s), cone = (r, l, s = 8) => new THREE.ConeGeometry(r, l, s);
// a limb segment hanging down from its joint: tapered tube plus a knobbly joint ball
const seg = (r0, r1, len) => mergeT([[cyl(r0, r1, len, 9), [0, -len / 2, 0]], [sph(r0 * 1.22, 10, 8)], [sph(r1 * 1.05, 8, 6), [0, -len, 0]]]);
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const glow = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
const dark = new THREE.MeshBasicMaterial({ color: 0x000000 });

function hand(mat, s, claw = 1) {
  const parts = [[sph(0.055 * s, 8, 6), [0, -0.05 * s, 0], [0, 0, 0], [1, 1.3, 0.6]]];
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.03 * s, l = (0.17 + (i === 1 || i === 2 ? 0.04 : 0)) * s * claw; parts.push([cyl(0.011 * s, 0.006 * s, l, 5), [x, -0.1 * s - l / 2, 0.01 * s], [0.18, 0, (i - 1.5) * -0.08]], [cone(0.007 * s, 0.05 * s * claw, 5), [x + (i - 1.5) * 0.012 * s, -0.1 * s - l - 0.02 * s, 0.045 * s * claw], [Math.PI + 0.5, 0, 0]]); }
  parts.push([cyl(0.012 * s, 0.007 * s, 0.1 * s, 5), [0.06 * s, -0.07 * s, 0.02 * s], [0.3, 0, -0.9]]);
  return mergeT(parts);
}
// shared two-legged body. o = sizes. Model faces +z, feet at y = 0.
function humanoid(o, skin) {
  const R = { root: new THREE.Group(), o }, t = o.thick;
  R.hips = J(R.root, 0, o.thigh + o.shin + 0.05, 0); R.spine = J(R.hips); R.chest = J(R.spine, 0, o.torso * 0.5, 0);
  if (!o.noTorso) {
    mesh(R.spine, mergeT([[sph(1, 14, 10), [0, 0.02, 0], [0, 0, 0], [o.hipW * 1.5, 0.13, o.depth * 0.85]], [cyl(o.waist, o.hipW * 1.2, o.torso * 0.5, 10), [0, o.torso * 0.26, 0]]]), skin);
    const ribs = [[sph(1, 16, 12), [0, o.torso * 0.26, 0], [0, 0, 0], [o.shW * 0.95, o.torso * 0.36, o.depth]]];
    if (o.ribs) for (let i = 0; i < 4; i++) ribs.push([new THREE.TorusGeometry(1, 0.03, 5, 16, Math.PI * 1.25), [0, o.torso * (0.1 + i * 0.09), 0.01], [Math.PI / 2 - 0.25, 0, -Math.PI * 0.625 - Math.PI / 2 + Math.PI], [o.shW * (0.86 + i * 0.03), o.depth * 0.98, 1]]);
    for (let i = 0; i < 6; i++) ribs.push([sph(0.028, 6, 5), [0, o.torso * (-0.1 + i * 0.1), -o.depth * 0.86]]);
    mesh(R.chest, mergeT(ribs), skin);
  }
  R.neck = J(R.chest, 0, o.torso * 0.5, 0); mesh(R.neck, mergeT([[cyl(t * 0.8, t, o.neck, 8), [0, o.neck / 2, 0]]]), skin); R.head = J(R.neck, 0, o.neck, 0); R.jaw = J(R.head, 0, -0.02, 0.02);
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R', sh = (R['sh' + k] = J(R.chest, s * o.shW, o.torso * 0.42, 0)); mesh(sh, seg(t * 1.05, t * 0.8, o.upper), skin);
    const el = (R['el' + k] = J(sh, 0, -o.upper, 0)); mesh(el, seg(t * 0.8, t * 0.55, o.fore), skin); R['hand' + k] = J(el, 0, -o.fore, 0); mesh(R['hand' + k], hand(skin, o.hand || 1, o.claw || 1), skin);
    if (o.noLegs) continue;
    const hp = (R['hip' + k] = J(R.hips, s * o.hipW, 0, 0)); mesh(hp, seg(t * 1.35, t, o.thigh), skin);
    const kn = (R['kn' + k] = J(hp, 0, -o.thigh, 0)); mesh(kn, seg(t, t * 0.65, o.shin), skin); R['ft' + k] = J(kn, 0, -o.shin, 0); mesh(R['ft' + k], mergeT([[sph(1, 8, 6), [0, 0, 0.07], [0, 0, 0], [t * 1.1, 0.045, 0.14]]]), skin);
  }
  return R;
}
const SIZES = {
  stag: { thigh: 0.66, shin: 0.68, torso: 0.78, neck: 0.2, upper: 0.62, fore: 0.66, shW: 0.26, hipW: 0.13, waist: 0.1, depth: 0.15, thick: 0.05, ribs: 1, hand: 1.5, claw: 1.5 },
  crawler: { thigh: 0.5, shin: 0.5, torso: 0.62, neck: 0.12, upper: 0.5, fore: 0.52, shW: 0.22, hipW: 0.12, waist: 0.085, depth: 0.14, thick: 0.045, ribs: 1, hand: 1.3, claw: 1.2 },
  man: { thigh: 0.6, shin: 0.6, torso: 0.72, neck: 0.16, upper: 0.5, fore: 0.52, shW: 0.25, hipW: 0.12, waist: 0.13, depth: 0.16, thick: 0.05, hand: 1.25, claw: 0.9 },
  lady: { thigh: 0.5, shin: 0.5, torso: 0.6, neck: 0.14, upper: 0.44, fore: 0.46, shW: 0.19, hipW: 0.1, waist: 0.09, depth: 0.12, thick: 0.036, noLegs: 1, hand: 1.15, claw: 1.3 },
  dummy: { thigh: 0.42, shin: 0.42, torso: 0.5, neck: 0.08, upper: 0.3, fore: 0.28, shW: 0.19, hipW: 0.09, waist: 0.11, depth: 0.12, thick: 0.045, hand: 0.8, claw: 0.3 },
};
export function makeRig(kind) {
  let R;
  if (kind === 'stag') {
    const hide = M('hide', { roughness: 0.85 }), bone = M('skin', { color: 0xa39a84, roughness: 0.8 }); R = humanoid(SIZES.stag, hide);
    mesh(R.head, mergeT([[sph(1, 26, 18), [0, 0.1, 0.02], [0, 0, 0], [0.105, 0.12, 0.13]], [cyl(0.075, 0.04, 0.3, 14), [0, 0.03, 0.2], [Math.PI / 2 + 0.25, 0, 0], [1, 1, 0.8]], [sph(0.03, 6, 5), [0, -0.02, 0.33]]]), bone);
    mesh(R.head, mergeT([[sph(0.04, 8, 6), [0.06, 0.1, 0.1]], [sph(0.04, 8, 6), [-0.06, 0.1, 0.1]], [sph(0.02, 6, 5), [0.022, 0.0, 0.33], [0, 0, 0], [1, 1.4, 1]], [sph(0.02, 6, 5), [-0.022, 0.0, 0.33], [0, 0, 0], [1, 1.4, 1]]]), dark);
    R.eyes = mesh(R.head, mergeT([[sph(0.011, 8, 6), [0.064, 0.104, 0.142]], [sph(0.011, 8, 6), [-0.064, 0.104, 0.142]]]), glow(0xdfe8ff)); R.pitchUp = -0.75; R.eyes.castShadow = false;
    mesh(R.jaw, mergeT([[cyl(0.05, 0.028, 0.26, 7), [0, -0.035, 0.17], [Math.PI / 2 + 0.2, 0, 0], [1, 1, 0.5]], ...[0, 1, 2, 3, 4].flatMap((i) => [[cone(0.008, 0.03, 4), [0.025, -0.01, 0.1 + i * 0.04]], [cone(0.008, 0.03, 4), [-0.025, -0.01, 0.1 + i * 0.04]]])]), bone);
    const ant = []; for (const s of [-1, 1]) { ant.push([cyl(0.018, 0.028, 0.34, 6), [s * 0.1, 0.34, -0.03], [-0.25, 0, -s * 0.45]], [cyl(0.012, 0.018, 0.36, 6), [s * 0.24, 0.6, -0.09], [-0.15, 0, -s * 0.75]], [cyl(0.008, 0.013, 0.3, 5), [s * 0.4, 0.8, -0.1], [0, 0, -s * 0.25]], [cyl(0.006, 0.013, 0.24, 5), [s * 0.14, 0.52, 0.05], [0.6, 0, -s * 0.1]], [cyl(0.006, 0.012, 0.26, 5), [s * 0.3, 0.73, 0.03], [0.5, 0, -s * 0.4]], [cyl(0.005, 0.01, 0.2, 5), [s * 0.2, 0.68, -0.18], [-0.7, 0, -s * 0.2]]); }
    mesh(R.head, mergeT(ant), bone); R.eyeH = 2.35; R.voice = 'stag';
  } else if (kind === 'crawler') {
    const skin = M('skin', { roughness: 0.55 }); R = humanoid(SIZES.crawler, skin);
    mesh(R.head, mergeT([[sph(1, 28, 20), [0, 0.09, 0.02], [0, 0, 0], [0.105, 0.125, 0.125]], [sph(0.03, 6, 5), [0.1, 0.07, 0], [0, 0, 0], [0.5, 1, 1]], [sph(0.03, 6, 5), [-0.1, 0.07, 0], [0, 0, 0], [0.5, 1, 1]]]), skin);
    mesh(R.head, mergeT([[sph(1, 14, 10), [0, 0.022, 0.07], [0, 0, 0], [0.088, 0.05, 0.065]], [sph(1, 6, 5), [0.014, 0.1, 0.138], [0, 0, 0], [0.006, 0.014, 0.006]], [sph(1, 6, 5), [-0.014, 0.1, 0.138], [0, 0, 0], [0.006, 0.014, 0.006]], [sph(1, 8, 6), [0.05, 0.135, 0.105], [0, 0, 0], [0.026, 0.012, 0.012]], [sph(1, 8, 6), [-0.05, 0.135, 0.105], [0, 0, 0], [0.026, 0.012, 0.012]]]), dark);
    const tooth = new THREE.MeshStandardMaterial({ color: 0xcfc7a6, roughness: 0.45 });
    mesh(R.head, mergeT([-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => [cone(0.0075, 0.05 + (i % 2 ? 0.012 : 0), 5), [i * 0.018, 0.04, 0.132 - Math.abs(i) * 0.009], [Math.PI, 0, 0]])), tooth);
    mesh(R.jaw, mergeT([[sph(1, 12, 8), [0, -0.03, 0.045], [0, 0, 0], [0.09, 0.032, 0.09]]]), skin);
    mesh(R.jaw, mergeT([-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => [cone(0.0075, 0.045 + (i % 2 ? 0 : 0.012), 5), [i * 0.018 + 0.009, 0.005, 0.122 - Math.abs(i) * 0.009]])), tooth);
    R.eyeH = 0.8; R.voice = 'crawler';
  } else if (kind === 'man') {
    const skin = M('skin', { roughness: 0.5, color: 0xd9d6cf }), coat = M('coat', { roughness: 0.95 }); R = humanoid(SIZES.man, coat);
    mesh(R.spine, mergeT([[cyl(0.2, 0.36, 1.05, 12, 1), [0, -0.12, 0]]]), coat); mesh(R.chest, mergeT([[cyl(0.14, 0.26, 0.3, 10), [0, 0.3, 0]], [cyl(0.05, 0.3, 0.1, 10), [0, 0.38, 0.0]]]), coat);
    mesh(R.head, mergeT([[sph(1, 28, 20), [0, 0.12, 0.01], [0, 0, 0], [0.105, 0.14, 0.115]]]), skin);
    mesh(R.head, mergeT([[sph(1, 8, 6), [0.04, 0.15, 0.1], [0, 0, 0], [0.025, 0.035, 0.02]], [sph(1, 8, 6), [-0.04, 0.15, 0.1], [0, 0, 0], [0.025, 0.035, 0.02]], [new THREE.TorusGeometry(0.055, 0.008, 5, 14, Math.PI), [0, 0.085, 0.098], [0.25, 0, Math.PI]]]), dark);
    mesh(R.head, mergeT([[cyl(0.15, 0.15, 0.015, 16), [0, 0.22, 0]], [cyl(0.095, 0.105, 0.13, 14), [0, 0.29, 0]]]), coat);
    for (const k of ['handL', 'handR']) R[k].children[0].material = skin;
    R.keys = mesh(R.handR, mergeT([[new THREE.TorusGeometry(0.05, 0.006, 5, 12), [0, -0.2, 0.03]], [cyl(0.004, 0.004, 0.1, 4), [0.01, -0.28, 0.03]], [cyl(0.004, 0.004, 0.08, 4), [-0.015, -0.27, 0.04], [0, 0, 0.3]], [cyl(0.004, 0.004, 0.09, 4), [0.03, -0.27, 0.02], [0, 0, -0.3]]]), new THREE.MeshStandardMaterial({ color: 0x9a8a5a, roughness: 0.35, metalness: 0.9 }));
    R.eyeH = 2.05; R.voice = 'man';
  } else if (kind === 'lady') {
    const skin = M('skin', { roughness: 0.5, color: 0xe6e6ea }), cloth = M('cloth', { roughness: 1, side: THREE.DoubleSide }), hair = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6, side: THREE.DoubleSide }); R = humanoid(SIZES.lady, skin);
    R.hips.position.y = 1.05; R.dress = mesh(R.spine, mergeT([[new THREE.CylinderGeometry(0.13, 0.42, 1.25, 14, 3, true), [0, -0.5, 0]], [new THREE.CylinderGeometry(0.1, 0.2, 0.62, 12, 1, true), [0, 0.42, 0]], [new THREE.CylinderGeometry(0.04, 0.07, 0.3, 8, 1, true), [0.22, 0.52, 0], [0, 0, 0.5]], [new THREE.CylinderGeometry(0.04, 0.07, 0.3, 8, 1, true), [-0.22, 0.52, 0], [0, 0, -0.5]]]), cloth);
    mesh(R.head, mergeT([[sph(1, 28, 20), [0, 0.11, 0.01], [0, 0, 0], [0.095, 0.125, 0.105]]]), skin);
    mesh(R.head, mergeT([[sph(1, 10, 8), [0.037, 0.135, 0.094], [0, 0, 0], [0.027, 0.034, 0.02]], [sph(1, 10, 8), [-0.037, 0.135, 0.094], [0, 0, 0], [0.027, 0.034, 0.02]]]), dark);
    R.mouth = mesh(R.head, mergeT([[sph(1, 12, 10), [0, 0, 0], [0, 0, 0], [0.03, 0.012, 0.02]]]), dark); R.mouth.position.set(0, 0.048, 0.092);
    mesh(R.head, mergeT([[sph(1, 14, 10), [0, 0.13, -0.02], [0, 0, 0], [0.105, 0.125, 0.115]]]), hair); const st = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, front = Math.cos(a) > 0.2, l = front ? 0.5 + (i % 3) * 0.08 : 0.75; st.push([new THREE.CylinderGeometry(0.022, 0.008, l, 4, 1), [Math.sin(a) * 0.1, 0.16 - l / 2, Math.cos(a) * 0.1 + (front ? 0.012 : 0)], [front ? 0.06 : -0.04, 0, Math.sin(a) * -0.05], [1.6, 1, 0.5]]); }
    R.hair = mesh(R.head, mergeT(st), hair); R.eyeH = 1.6; R.voice = 'lady'; R.float = 1; R.pitchUp = -0.42;
  } else if (kind === 'dummy') {
    const pl = new THREE.MeshStandardMaterial({ color: 0x8f887a, roughness: 0.5 }); R = humanoid(SIZES.dummy, pl); mesh(R.head, mergeT([[sph(1, 16, 12), [0, 0.1, 0], [0, 0, 0], [0.085, 0.11, 0.095]]]), pl);
    mesh(R.head, mergeT([[sph(1, 10, 8), [0.033, 0.118, 0.079], [0, 0, 0.25], [0.02, 0.029, 0.013]], [sph(1, 10, 8), [-0.033, 0.118, 0.079], [0, 0, -0.25], [0.02, 0.029, 0.013]], [new THREE.BoxGeometry(0.004, 0.09, 0.004), [0.012, 0.17, 0.084], [0.5, 0, 0.5]], [new THREE.BoxGeometry(0.004, 0.06, 0.004), [0.036, 0.185, 0.07], [0.7, 0, -0.4]], [new THREE.BoxGeometry(0.004, 0.07, 0.004), [-0.05, 0.07, 0.07], [-0.3, 0, 0.7]]]), dark); R.eyeH = 1.1; R.voice = 'lady';
    R.mouth = mesh(R.head, mergeT([[sph(1, 10, 8), [0, 0, 0], [0, 0, 0], [0.036, 0.0045, 0.012]]]), dark); R.mouth.position.set(0, 0.056, 0.083);
  }
  R.kind = kind; R.ph = Math.random() * 6; R.s = { mode: 'idle', speed: 0, reach: 0, jaw: 0, crawl: kind === 'crawler' ? 1 : 0, lookYaw: 0, lookPitch: 0, twitch: 0, tw: 0, wide: 0, pose: 0 }; R.a = { amp: 0, reach: 0, jaw: 0, wide: 0, ly: 0, lp: 0 };
  R.update = (dt, t) => pose(R, dt, t); R.root.traverse((m) => { m.frustumCulled = false; }); return R;
}
function pose(R, dt, t) {
  const s = R.s, a = R.a, o = R.o, run = s.mode === 'chase', w = s.speed;
  a.amp = damp(a.amp, Math.min(1, w / 1.4), 8, dt); a.reach = damp(a.reach, s.reach, 6, dt); a.jaw = damp(a.jaw, s.jaw, 14, dt); a.wide = damp(a.wide, s.wide, 10, dt); a.ly = damp(a.ly, s.lookYaw, 6, dt); a.lp = damp(a.lp, s.lookPitch, 6, dt);
  R.ph += dt * (R.float ? 2 : (run ? 2.7 : 3.4) * Math.max(0.5, w) * (s.crawl ? 1.5 : 1)); const p = R.ph, A = a.amp, sn = Math.sin(p), cs = Math.cos(p), br = Math.sin(t * 1.7 + R.ph * 0) * 0.02;
  s.tw -= dt; if (s.tw < 0) { s.tw = 0.6 + Math.random() * 3; s.twitch = Math.random() < 0.5 ? (Math.random() - 0.5) * 0.9 : 0; }
  const tz = s.mode === 'frozen' ? s.pose * 0.5 : s.twitch;
  if (s.crawl) {
    // on all fours: opposite arm and leg move together
    R.hips.position.y = 0.66 + Math.abs(sn) * 0.03 * A; R.spine.rotation.set(1.32 + sn * 0.04 * A, 0, cs * 0.12 * A); R.chest.rotation.set(0.1, sn * 0.18 * A, 0);
    R.neck.rotation.set(-0.7, 0, 0); R.head.rotation.set(-0.75 + a.lp + Math.sin(t * 5) * 0.03, a.ly, tz * 0.7); R.jaw.rotation.x = 0.15 + a.jaw * 0.9 + Math.sin(t * 9) * 0.03;
    for (const [k, ph, sd] of [['L', 0, -1], ['R', Math.PI, 1]]) { const q = Math.sin(p + ph), c = Math.cos(p + ph); R['sh' + k].rotation.set(-1.45 - q * 0.55 * A - a.wide * 0.8, 0, sd * (0.45 + a.wide * 0.6)); R['el' + k].rotation.set(-0.25 - Math.max(0, c) * 0.9 * A, 0, 0); R['hand' + k].rotation.x = -0.9; R['hip' + k].rotation.set(-1.75 + q * 0.5 * A, 0, sd * 0.5); R['kn' + k].rotation.set(1.9 + Math.max(0, -c) * 0.5 * A, 0, 0); R['ft' + k].rotation.x = 0.4; }
    return;
  }
  const lean = (run ? 0.42 : R.kind === 'stag' ? 0.2 : 0.08) + a.reach * 0.15;
  R.hips.position.y = (R.float ? 1.08 + Math.sin(t * 1.3) * 0.05 : o.thigh + o.shin + 0.05 - Math.abs(sn) * 0.05 * A - (run ? 0.08 : 0)) - a.wide * 0.0;
  R.spine.rotation.set(lean + br, cs * 0.06 * A, sn * 0.05 * A + (R.float ? Math.sin(t * 0.9) * 0.04 : 0)); R.chest.rotation.set(0.12 + br, -sn * 0.16 * A, 0);
  R.neck.rotation.set(-lean * 0.5 + (R.kind === 'lady' ? 0.5 * (1 - a.reach) : 0), 0, 0); R.head.rotation.set(a.lp - lean * 0.4 + (a.wide ? Math.sin(t * 43) * 0.07 * a.wide : 0), a.ly, tz + (a.wide ? Math.sin(t * 37) * 0.1 * a.wide : 0)); R.jaw.rotation.x = a.jaw * 0.95;
  if (R.mouth) R.mouth.scale.set(1 + a.jaw * 0.7, 1 + a.jaw * 4, 1); if (R.hair) { R.hair.rotation.x = -a.reach * 0.25; R.hair.visible = a.wide < 0.35; }
  for (const [k, ph, sd] of [['L', 0, -1], ['R', Math.PI, 1]]) {
    const q = Math.sin(p + ph), c = Math.cos(p + ph), hang = R.float ? 0.25 : 0;
    R['sh' + k].rotation.set(q * 0.5 * A * (1 - a.reach) - a.reach * (1.25 + q * 0.08) - a.wide * 2.2 - hang + (s.mode === 'frozen' && sd * s.pose > 0.3 ? -0.5 : 0), 0, sd * (0.07 + a.wide * 0.95 + a.reach * -0.03));
    R['el' + k].rotation.set(-0.18 - Math.max(0, q) * 0.35 * A - a.reach * 0.35 - a.wide * 0.5 - hang, 0, 0); R['hand' + k].rotation.x = -a.reach * 0.5 - a.wide * 0.6;
    if (o.noLegs) continue;
    const stride = run ? 0.85 : 0.5; R['hip' + k].rotation.set(-q * stride * A - lean * 0.6, 0, 0); R['kn' + k].rotation.set((0.15 + (0.5 + 0.5 * Math.sin(p + ph - 1.3)) * (run ? 1.3 : 0.8)) * A + 0.06, 0, 0); R['ft' + k].rotation.x = lean * 0.4 + Math.max(0, -c) * 0.3 * A;
  }
}
// Biscuit the dog
export function makeDog() {
  const fur = new THREE.MeshStandardMaterial({ color: 0xb9742f, roughness: 0.95 }), cream = new THREE.MeshStandardMaterial({ color: 0xe9d5b0, roughness: 0.95 }), blk = new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: 0xc02020, roughness: 0.6 });
  const R = { root: new THREE.Group() }; R.body = J(R.root, 0, 0.3, 0);
  mesh(R.body, mergeT([[new THREE.CapsuleGeometry(0.13, 0.34, 5, 12), [0, 0, 0], [Math.PI / 2, 0, 0]]]), fur); mesh(R.body, mergeT([[sph(1, 12, 8), [0, -0.05, 0.08], [0, 0, 0], [0.1, 0.09, 0.2]]]), cream);
  R.head = J(R.body, 0, 0.12, 0.3); mesh(R.head, mergeT([[sph(0.12, 14, 10)], [cone(0.05, 0.13, 6), [0.085, 0.12, -0.02], [0, 0, -0.35]], [cone(0.05, 0.13, 6), [-0.085, 0.12, -0.02], [0, 0, 0.35]]]), fur);
  mesh(R.head, mergeT([[sph(1, 10, 8), [0, -0.03, 0.1], [0, 0, 0], [0.06, 0.05, 0.08]]]), cream); mesh(R.head, mergeT([[sph(0.02, 6, 5), [0, -0.01, 0.18]], [sph(0.016, 6, 5), [0.045, 0.035, 0.1]], [sph(0.016, 6, 5), [-0.045, 0.035, 0.1]]]), blk);
  mesh(R.body, mergeT([[new THREE.TorusGeometry(0.105, 0.016, 6, 14), [0, 0.06, 0.23], [0.5, 0, 0]]]), red);
  R.tail = J(R.body, 0, 0.08, -0.3); mesh(R.tail, mergeT([[cone(0.035, 0.2, 6), [0, 0.09, -0.03], [-0.4, 0, 0]]]), fur);
  R.legs = [[0.08, 0.17], [-0.08, 0.17], [0.08, -0.18], [-0.08, -0.18]].map(([x, z]) => { const l = J(R.body, x, -0.08, z); mesh(l, mergeT([[cyl(0.035, 0.03, 0.2, 6), [0, -0.1, 0]], [sph(0.035, 6, 5), [0, -0.2, 0.01]]]), cream); return l; });
  R.ph = 0; R.update = (dt, t, speed, happy = 1) => { R.ph += dt * (4 + speed * 5); const A = Math.min(1, speed / 1.5); R.legs.forEach((l, i) => { l.rotation.x = Math.sin(R.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * A; }); R.body.position.y = 0.3 + Math.abs(Math.sin(R.ph)) * 0.03 * A; R.tail.rotation.z = Math.sin(t * 16) * 0.7 * happy; R.head.rotation.z = Math.sin(t * 1.3) * 0.12; R.head.rotation.x = Math.sin(t * 2.1) * 0.06; };
  return R;
}
// a few crows for the forest
export function makeCrow() { const m = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6, side: THREE.DoubleSide }), g = new THREE.Group(); mesh(g, mergeT([[sph(1, 8, 6), [0, 0, 0], [0, 0, 0], [0.07, 0.06, 0.16]], [cone(0.02, 0.07, 4), [0, 0, 0.2], [Math.PI / 2, 0, 0]]]), m); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.08, 0.42, 0, 0, 0, 0, -0.1], 3)); wg.computeVertexNormals(); const l = new THREE.Mesh(wg, m), r = new THREE.Mesh(wg, m); r.scale.x = -1; g.add(l, r); g.userData = { l, r }; return g; }
