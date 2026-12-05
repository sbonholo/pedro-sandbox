// Geometry helpers: floors with bevelled edges cut from the same outlines the physics uses, light strips, gears.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
export { mergeGeometries };

export function outlineOf(s) {
  if (s.kind === 'box') return [[-s.hx, -s.hz], [s.hx, -s.hz], [s.hx, s.hz], [-s.hx, s.hz]];
  if (s.kind === 'cyl') { const a = [], n = Math.max(24, Math.min(56, Math.round(s.r * 7))); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; a.push([Math.cos(t) * s.r, Math.sin(t) * s.r]); } return a; }
  return s.poly;
}

// Push every edge of a convex outline inwards by d.
export function inset(poly, d) {
  const n = poly.length, out = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1, L = [];
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; let nx = (b[1] - a[1]) * sg, nz = -(b[0] - a[0]) * sg; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; L.push([nx, nz, nx * a[0] + nz * a[1] - d]); }
  for (let i = 0; i < n; i++) {
    const p = L[(i + n - 1) % n], q = L[i], det = p[0] * q[1] - p[1] * q[0];
    if (Math.abs(det) < 1e-5) { out.push([poly[i][0] - q[0] * d, poly[i][1] - q[1] * d]); continue; }
    out.push([(p[2] * q[1] - p[1] * q[2]) / det, (p[0] * q[2] - p[2] * q[0]) / det]);
  }
  return out;
}

function toShape(poly, flip) {
  const sh = new THREE.Shape();
  poly.forEach((p, i) => { const y = flip ? -p[1] : p[1]; if (i) sh.lineTo(p[0], y); else sh.moveTo(p[0], y); });
  sh.closePath();
  return sh;
}

// A slab from an outline: top face at +hy, bottom at -hy, bevelled edges. Group 0 = top and bottom, group 1 = sides.
export function slab(poly, hy, bevel = 0.07, yTop = null) {
  const b = Math.min(bevel, hy * 0.45), g = new THREE.ExtrudeGeometry(toShape(poly), { depth: 2 * hy - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, bevelOffset: -b, curveSegments: 4 });
  g.rotateX(Math.PI / 2); g.translate(0, (yTop == null ? hy : yTop) - b, 0);
  return g;
}

// A flat band between two insets of the outline, lying just above height y (for light strips and markings).
export function band(poly, in0, in1, y) {
  const sh = toShape(inset(poly, in0), true); sh.holes.push(new THREE.Path(inset(poly, in1).map((p) => new THREE.Vector2(p[0], -p[1]))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return g;
}
export function flat(poly, y, ins = 0) {
  const g = new THREE.ShapeGeometry(toShape(ins ? inset(poly, ins) : poly, true)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return g;
}

export function gearOutline(rOut, rRoot, teeth) {
  const a = [], step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) { const t = i * step; for (const [f, r] of [[0.0, rRoot], [0.18, rOut], [0.5, rOut], [0.68, rRoot]]) a.push([Math.cos(t + f * step) * r, Math.sin(t + f * step) * r]); }
  return a;
}

export function scaleUV(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }

// A box whose texture is laid out in metres (so textures keep the same scale on every size of box).
export function mbox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
  return g;
}
export function mcyl(rt, rb, h, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv, c = Math.PI * 2 * Math.max(rt, rb);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c, uv.getY(i) * h);
  return g;
}

// Write a solid's position and rotation, blended between the last two physics steps, into an object's matrix.
export function place(obj, s, k) {
  const p = s.p, q = s.pp, m = s.m, n = s.pm, j = 1 - k, e = obj.matrix.elements;
  e[0] = n[0] * j + m[0] * k; e[1] = n[1] * j + m[1] * k; e[2] = n[2] * j + m[2] * k; e[3] = 0;
  e[4] = n[3] * j + m[3] * k; e[5] = n[4] * j + m[4] * k; e[6] = n[5] * j + m[5] * k; e[7] = 0;
  e[8] = n[6] * j + m[6] * k; e[9] = n[7] * j + m[7] * k; e[10] = n[8] * j + m[8] * k; e[11] = 0;
  e[12] = q[0] * j + p[0] * k; e[13] = q[1] * j + p[1] * k; e[14] = q[2] * j + p[2] * k; e[15] = 1;
  obj.matrixWorldNeedsUpdate = true;
}

// Merging needs every part to have the same attributes and no index.
export function toPlain(g) { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k); n.clearGroups(); return n; }
