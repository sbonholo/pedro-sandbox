// Kael's energy sword and the five firearms: their numbers and their models.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';

const PI = Math.PI;

// rate = shots per second, speed in m/s (0 = instant), spread in radians, zoom = field of view while aiming.
export const GUNS = {
  rifle: { id: 'rifle', name: 'Energy Rifle', short: 'RIFLE', mag: 30, reserve: 180, rate: 7.5, dmg: 15, speed: 150, spread: 0.010, bloom: 0.004, recoil: 0.45, auto: true, reload: 1.5, zoom: 40, color: [0.2, 0.6, 1.0], size: 0.9, role: 'Accurate and steady at any range.', stats: [0.45, 0.6, 0.8, 0.6] },
  blaster: { id: 'blaster', name: 'Rapid-Fire Blaster', short: 'BLASTER', mag: 60, reserve: 360, rate: 17, dmg: 6.2, speed: 115, spread: 0.022, bloom: 0.006, recoil: 0.22, auto: true, reload: 1.9, zoom: 46, color: [0.45, 0.95, 1.0], size: 0.6, role: 'A storm of small bolts. Shreds anything close.', stats: [0.25, 1.0, 0.45, 0.4] },
  cannon: { id: 'cannon', name: 'Heavy Energy Cannon', short: 'CANNON', mag: 5, reserve: 25, rate: 0.85, dmg: 130, speed: 60, spread: 0.004, bloom: 0, recoil: 2.2, auto: false, reload: 2.6, zoom: 44, color: [0.35, 0.5, 1.0], size: 2.6, radius: 4.5, pierce: true, role: 'A slow orb that bursts. Breaks armour and crowds.', stats: [1.0, 0.15, 0.6, 0.55] },
  launcher: { id: 'launcher', name: 'Explosive Launcher', short: 'LAUNCHER', mag: 4, reserve: 20, rate: 1.35, dmg: 95, speed: 34, spread: 0.01, bloom: 0, recoil: 1.6, auto: false, reload: 2.4, zoom: 46, color: [1.0, 0.45, 0.1], size: 1.4, radius: 5.6, gravity: 17, role: 'Lobbed shells. Wide blast, watch your feet.', stats: [0.85, 0.2, 0.35, 0.5] },
  sniper: { id: 'sniper', name: 'Precision Rifle', short: 'PRECISION', mag: 5, reserve: 30, rate: 1.1, dmg: 150, speed: 0, spread: 0, bloom: 0, recoil: 1.9, auto: false, reload: 2.2, zoom: 17, color: [0.75, 0.9, 1.0], size: 1, weak: 3.0, role: 'One perfect shot. Triple damage on weak points.', stats: [0.95, 0.12, 1.0, 1.0] },
};
export const GUN_ORDER = ['rifle', 'blaster', 'cannon', 'launcher', 'sniper'];

// ---------------------------------------------------------------- sword
// Local frame: origin in the fist, blade along +Y, cutting edges along +Z / -Z.
export function buildSword(mats, energyColor) {
  const M = mats.m, grp = new THREE.Group(), b = new G.Batch(), dk = [0.75, 0.78, 0.85];
  b.add('carbon', G.uvScale(G.fin(G.lathe([[0.017, -0.20], [0.0235, -0.19], [0.019, -0.07], [0.022, -0.012], [0.027, 0]], 10)), 5, 4));
  b.add('titanium', G.boxUV(G.crease(G.lathe([[0, -0.268], [0.030, -0.246], [0.037, -0.222], [0.025, -0.202], [0.017, -0.2]], 6), 25), 3), dk);
  b.add('titanium', G.boxUV(G.crease(G.lathe([[0.024, -0.10], [0.027, -0.095], [0.027, -0.085], [0.024, -0.08]], 8), 25), 3), dk);
  b.add('armorStatic', G.boxUV(G.crease(G.plate([[-0.15, 0], [-0.19, 0.078], [-0.118, 0.056], [-0.056, 0.118], [0.056, 0.118], [0.118, 0.056], [0.19, 0.078], [0.15, 0], [0.046, -0.036], [-0.046, -0.036]], 0.044, 0.011)), 3));
  b.add('titanium', G.boxUV(G.rbox(0.074, 0.064, 0.060, 0.012).translate(0, 0.05, 0), 3), dk);
  // spine with the rune line; u runs along the blade
  const spine = G.fin(G.crease(G.plate([[-0.025, 0.10], [0.025, 0.10], [0.029, 0.92], [0.014, 1.23], [0, 1.32], [-0.014, 1.23], [-0.029, 0.92]], 0.022, 0.006)));
  { const p = spine.attributes.position, uv = spine.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) - 0.10) / 1.22, 0.5 + p.getX(i) / 0.13); }
  b.add('blade', spine);
  for (const m of b.meshes(M)) { m.rotation.y = PI / 2; grp.add(m); }
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const z of [-1, 1]) { const c = new THREE.Mesh(G.fin(G.cyl(0.02, 0.02, 0.012, 6).rotateX(PI / 2)), glowMat); c.position.set(0, 0.05, 0); c.rotation.y = PI / 2; c.position.x = z * 0.032; grp.add(c); }
  // energy edges: one mesh so it can be switched off, stretched and recoloured
  const eg = (s) => {
    const g = G.fin(G.plate([[s * 0.027, 0.10], [s * 0.084, 0.175], [s * 0.080, 0.97], [s * 0.038, 1.31], [0, 1.47], [s * 0.014, 1.23], [s * 0.029, 0.92]], 0.008, 0));
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / 1.47, Math.min(1, Math.abs(p.getX(i)) / 0.084));
    return g;
  };
  const energy = new THREE.Mesh(G.merge([eg(-1), eg(1)]), mats.energy(new THREE.Color(...energyColor), 1.9));
  energy.rotation.y = PI / 2; grp.add(energy);
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; }); energy.castShadow = false;
  return { group: grp, energy, glowMat, tip: 1.45, base: 0.12 };
}

// ---------------------------------------------------------------- firearms
// Local frame: origin at the trigger grip, barrel along +Z, up is +Y.
export function buildGun(id, mats) {
  const M = mats.m, grp = new THREE.Group(), b = new G.Batch(), d = GUNS[id], dk = 0.34, md = 0.6;
  const T = (g, c) => b.add('tech', G.boxUV(g, 2.6), c), Ti = (g, c = dk) => b.add('titanium', G.boxUV(g, 3), c), C = (g) => b.add('carbon', G.boxUV(g, 6));
  const bar = (r, l, y, z0, seg = 10) => G.cyl(r, r, l, seg).rotateX(PI / 2).translate(0, y, z0 + l / 2);
  const glow = [], gb = (g) => glow.push(G.fin(g));
  let muzzle, fore, boltPos, cellG;
  const grip = () => C(G.xf(G.rbox(0.042, 0.125, 0.056, 0.014), [0, -0.055, -0.012], [-14, 0, 0]));
  if (id === 'rifle') {
    T(G.rbox(0.066, 0.105, 0.44, 0.014).translate(0, 0.062, 0.13)); T(G.rbox(0.058, 0.074, 0.33, 0.012).translate(0, 0.066, 0.50));
    Ti(bar(0.015, 0.20, 0.066, 0.64)); Ti(bar(0.024, 0.07, 0.066, 0.80), md); grip();
    C(G.crease(G.plate([[-0.34, 0.01], [-0.34, 0.10], [-0.08, 0.115], [-0.08, 0.02], [-0.2, -0.02]], 0.05, 0.01)).rotateY(-PI / 2).translate(0, 0, 0));
    T(G.rbox(0.03, 0.03, 0.26, 0.006).translate(0, 0.128, 0.16)); Ti(G.rbox(0.022, 0.04, 0.05, 0.005).translate(0, 0.15, 0.06), md); Ti(G.rbox(0.014, 0.034, 0.02, 0.004).translate(0, 0.15, 0.62), md);
    C(G.rbox(0.05, 0.05, 0.16, 0.014).translate(0, 0.012, 0.45));
    for (const s of [-1, 1]) { gb(G.box(0.006, 0.012, 0.24).translate(s * 0.031, 0.075, 0.50)); for (let i = 0; i < 4; i++) Ti(G.box(0.008, 0.035, 0.03).translate(s * 0.031, 0.05, 0.40 + i * 0.06), 0.18); }
    cellG = G.boxUV(G.rbox(0.05, 0.14, 0.075, 0.012).translate(0, -0.035, 0.20), 2.6); gb(G.box(0.054, 0.09, 0.03).translate(0, -0.04, 0.20));
    muzzle = [0, 0.066, 0.88]; fore = [0, 0.0, 0.45]; boltPos = [0.036, 0.085, 0.10];
  } else if (id === 'blaster') {
    T(G.rbox(0.07, 0.13, 0.30, 0.016).translate(0, 0.06, 0.10)); T(G.rbox(0.06, 0.12, 0.20, 0.012).translate(0, 0.062, 0.34));
    Ti(bar(0.017, 0.24, 0.092, 0.34)); Ti(bar(0.017, 0.24, 0.036, 0.34)); Ti(bar(0.026, 0.05, 0.092, 0.55), md); Ti(bar(0.026, 0.05, 0.036, 0.55), md); grip();
    C(G.rbox(0.03, 0.06, 0.20, 0.01).translate(0, 0.075, -0.16)); Ti(G.rbox(0.05, 0.03, 0.05, 0.008).translate(0, 0.075, -0.27), md);
    T(G.rbox(0.03, 0.024, 0.2, 0.006).translate(0, 0.136, 0.12));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) gb(G.box(0.006, 0.05, 0.012).translate(s * 0.033, 0.064, 0.27 + i * 0.03));
    cellG = G.boxUV(G.crease(G.cyl(0.062, 0.062, 0.06, 12).rotateZ(PI / 2)).translate(0, -0.04, 0.16), 2.6); gb(G.cyl(0.045, 0.045, 0.066, 10).rotateZ(PI / 2).translate(0, -0.04, 0.16));
    muzzle = [0, 0.064, 0.61]; fore = [0, -0.02, 0.33]; boltPos = [0.038, 0.09, 0.06];
  } else if (id === 'cannon') {
    T(G.rbox(0.13, 0.15, 0.50, 0.03).translate(0, 0.07, 0.16)); T(G.crease(G.cyl(0.085, 0.07, 0.34, 8).rotateX(PI / 2)).translate(0, 0.07, 0.55));
    Ti(bar(0.05, 0.10, 0.07, 0.72, 12), md); grip(); C(G.rbox(0.04, 0.05, 0.16, 0.012).translate(0, 0.175, 0.20)); for (const z of [0.12, 0.28]) Ti(G.box(0.02, 0.04, 0.02).translate(0, 0.155, z), md);
    T(G.crease(G.cyl(0.075, 0.075, 0.22, 10).rotateX(PI / 2)).translate(0, 0.07, -0.16)); C(G.rbox(0.07, 0.12, 0.06, 0.014).translate(0, 0.07, -0.29));
    for (let i = 0; i < 3; i++) { Ti(G.crease(G.tor(0.092, 0.012, 6, 16)).translate(0, 0.07, 0.46 + i * 0.09), md); gb(G.tor(0.078, 0.007, 4, 16).translate(0, 0.07, 0.505 + i * 0.09)); }
    gb(G.cyl(0.042, 0.042, 0.02, 12).rotateX(PI / 2).translate(0, 0.07, 0.815));
    cellG = G.boxUV(G.rbox(0.09, 0.09, 0.16, 0.014).translate(0, -0.03, 0.24), 2.6); gb(G.box(0.094, 0.03, 0.12).translate(0, -0.03, 0.24));
    muzzle = [0, 0.07, 0.84]; fore = [0, 0.175, 0.22]; boltPos = [0.07, 0.11, 0.0];
  } else if (id === 'launcher') {
    Ti(bar(0.055, 0.50, 0.07, 0.22, 14), md); Ti(bar(0.066, 0.05, 0.07, 0.70, 14), 0.45);
    T(G.crease(G.cyl(0.098, 0.098, 0.15, 6).rotateX(PI / 2)).translate(0, 0.055, 0.14)); T(G.rbox(0.07, 0.11, 0.2, 0.014).translate(0, 0.06, -0.02)); grip();
    C(G.crease(G.plate([[-0.36, 0.0], [-0.36, 0.11], [-0.12, 0.10], [-0.12, 0.03]], 0.045, 0.01)).rotateY(-PI / 2));
    C(G.xf(G.rbox(0.04, 0.12, 0.05, 0.012), [0, -0.03, 0.42], [12, 0, 0])); T(G.rbox(0.028, 0.05, 0.1, 0.006).translate(0, 0.15, 0.1));
    for (let i = 0; i < 6; i++) gb(G.cyl(0.014, 0.014, 0.154, 6).rotateX(PI / 2).translate(Math.cos(i / 6 * 6.283) * 0.064, 0.055 + Math.sin(i / 6 * 6.283) * 0.064, 0.14));
    cellG = G.boxUV(G.rbox(0.05, 0.05, 0.1, 0.01).translate(0, -0.06, 0.14), 2.6);
    muzzle = [0, 0.07, 0.76]; fore = [0, -0.04, 0.42]; boltPos = [0.05, 0.12, 0.0];
  } else {
    T(G.rbox(0.056, 0.092, 0.50, 0.012).translate(0, 0.06, 0.15)); Ti(bar(0.013, 0.74, 0.066, 0.40)); Ti(bar(0.021, 0.16, 0.066, 0.98), md); Ti(bar(0.026, 0.30, 0.066, 0.40, 8), 0.26); grip();
    C(G.crease(G.plate([[-0.40, -0.01], [-0.40, 0.10], [-0.30, 0.125], [-0.09, 0.105], [-0.09, 0.03], [-0.24, -0.03]], 0.046, 0.01)).rotateY(-PI / 2));
    Ti(bar(0.027, 0.26, 0.142, 0.06, 12), 0.3); Ti(bar(0.034, 0.05, 0.142, 0.30, 12), 0.3); Ti(bar(0.03, 0.04, 0.142, 0.03, 12), 0.3); for (const z of [0.1, 0.25]) Ti(G.box(0.02, 0.04, 0.03).translate(0, 0.118, z), md);
    gb(G.cyl(0.026, 0.026, 0.006, 12).rotateX(PI / 2).translate(0, 0.142, 0.352)); for (const s of [-1, 1]) gb(G.box(0.005, 0.008, 0.36).translate(s * 0.03, 0.07, 0.2));
    for (const s of [-1, 1]) Ti(G.xf(G.cyl(0.006, 0.006, 0.26, 6).rotateX(PI / 2), [s * 0.03, 0.03, 0.6], [0, 0, 0]), md);
    cellG = G.boxUV(G.rbox(0.044, 0.09, 0.07, 0.01).translate(0, -0.02, 0.2), 2.6); gb(G.box(0.048, 0.02, 0.05).translate(0, -0.03, 0.2));
    muzzle = [0, 0.066, 1.15]; fore = [0, 0.0, 0.5]; boltPos = [0.032, 0.08, 0.08];
  }
  for (const m of b.meshes(M)) grp.add(m);
  const col = new THREE.Color(d.color[0], d.color[1], d.color[2]).multiplyScalar(1.7), glowMat = new THREE.MeshBasicMaterial({ color: col });
  if (glow.length) grp.add(new THREE.Mesh(G.merge(glow), glowMat));
  const cell = new THREE.Mesh(G.fin(cellG, 0.9), M.tech); grp.add(cell);
  const bolt = new THREE.Mesh(G.boxUV(G.fin(G.rbox(0.014, 0.02, 0.07, 0.004)), 3), M.titanium); bolt.position.set(boltPos[0], boltPos[1], boltPos[2]); grp.add(bolt);
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { id, group: grp, cell, bolt, boltZ: boltPos[2], glowMat, baseGlow: col.clone(), muzzle: new THREE.Vector3(...muzzle), fore: new THREE.Vector3(...fore) };
}
