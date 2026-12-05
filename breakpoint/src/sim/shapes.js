// Collision shapes for the arena. Pure maths (no graphics), so the whole match can run in Node.
//
// A solid is a box, an upright cylinder or a prism (a flat convex outline pushed up and down), with a position `p`
// and a rotation matrix `m` (three columns: where its own X, Y and Z axes point in the world).
// Players are made of balls; `closest()` finds how deep a ball is inside a solid and which way to push it out.

let nextId = 1;

export function makeSolid(kind, o = {}) {
  const s = {
    id: nextId++, kind,
    p: [0, 0, 0], m: [1, 0, 0, 0, 1, 0, 0, 0, 1],      // position and rotation now
    pp: [0, 0, 0], pm: [1, 0, 0, 0, 1, 0, 0, 0, 1],     // one step ago (for smooth drawing between steps)
    v: [0, 0, 0], w: [0, 0, 0],                          // how fast it moves and turns
    hx: 1, hy: 0.5, hz: 1, r: 1, poly: null, en: null, // size
    on: true,        // false: not there (vanished)
    walk: true,      // players can stand on it
    knock: 0,        // more than 0: touching it throws the player (spinning bars)
    surf: null,      // [x, z] in its own axes: a moving belt on top
    br: 1,           // rough radius, to skip far-away solids quickly
    piece: null, vis: null, moving: false,
  };
  Object.assign(s, o);
  if (kind === 'prism') setPoly(s, s.poly);
  bound(s);
  return s;
}

// Outline corners must go round counter-clockwise when seen from above (x to the right, z towards you: clockwise on paper).
export function setPoly(s, poly) {
  // Make the winding consistent: positive area in the (x, z) plane.
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) poly = poly.slice().reverse();
  s.poly = poly;
  s.en = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    return [nx, nz, nx * a[0] + nz * a[1]]; // outward normal and its offset
  });
}

export function bound(s) {
  if (s.kind === 'box') s.br = Math.hypot(s.hx, s.hy, s.hz);
  else if (s.kind === 'cyl') s.br = Math.hypot(s.r, s.hy);
  else { let r = 0; for (const a of s.poly) r = Math.max(r, Math.hypot(a[0], a[1])); s.r = r; s.br = Math.hypot(r, s.hy); }
}

export function setYaw(m, a) {
  const c = Math.cos(a), s = Math.sin(a);
  m[0] = c; m[1] = 0; m[2] = -s; m[3] = 0; m[4] = 1; m[5] = 0; m[6] = s; m[7] = 0; m[8] = c;
}

// Rotation: first turn by `yaw` about straight up, then lean by `ang` about the flat axis (ax, az).
export function setYawTilt(m, yaw, ax, az, ang) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  if (!ang) { m[0] = c; m[1] = 0; m[2] = -s; m[3] = 0; m[4] = 1; m[5] = 0; m[6] = s; m[7] = 0; m[8] = c; return; }
  const ct = Math.cos(ang), st = Math.sin(ang), k = 1 - ct;
  // Rodrigues matrix for the axis (ax, 0, az)
  const r00 = ct + ax * ax * k, r01 = -az * st, r02 = ax * az * k;
  const r10 = az * st, r11 = ct, r12 = -ax * st;
  const r20 = az * ax * k, r21 = ax * st, r22 = ct + az * az * k;
  // columns of yaw: X = (c, 0, -s), Y = (0, 1, 0), Z = (s, 0, c)
  m[0] = r00 * c - r02 * s; m[1] = r10 * c - r12 * s; m[2] = r20 * c - r22 * s;
  m[3] = r01; m[4] = r11; m[5] = r21;
  m[6] = r00 * s + r02 * c; m[7] = r10 * s + r12 * c; m[8] = r20 * s + r22 * c;
}

export const hit = { pen: 0, nx: 0, ny: 1, nz: 0, x: 0, y: 0, z: 0 };

// Ball (cx, cy, cz, r) against solid s. Returns true and fills `hit` when the ball is within `skin` of touching.
export function closest(s, cx, cy, cz, r, skin = 0) {
  const p = s.p, m = s.m;
  const dx = cx - p[0], dy = cy - p[1], dz = cz - p[2];
  const reach = s.br + r + skin;
  if (dx * dx + dy * dy + dz * dz > reach * reach) return false;
  const lx = dx * m[0] + dy * m[1] + dz * m[2];
  const ly = dx * m[3] + dy * m[4] + dz * m[5];
  const lz = dx * m[6] + dy * m[7] + dz * m[8];
  let qx = lx, qy = ly, qz = lz, inside = false, nx = 0, ny = 0, nz = 0, depth = 0;
  const hy = s.hy;
  if (s.kind === 'box') {
    const hx = s.hx, hz = s.hz;
    qx = lx < -hx ? -hx : lx > hx ? hx : lx; qy = ly < -hy ? -hy : ly > hy ? hy : ly; qz = lz < -hz ? -hz : lz > hz ? hz : lz;
    if (qx === lx && qy === ly && qz === lz) {
      inside = true;
      const ex = hx - Math.abs(lx), ey = hy - Math.abs(ly), ez = hz - Math.abs(lz);
      if (ey <= ex && ey <= ez) { ny = ly < 0 ? -1 : 1; depth = ey; } else if (ex <= ez) { nx = lx < 0 ? -1 : 1; depth = ex; } else { nz = lz < 0 ? -1 : 1; depth = ez; }
    }
  } else if (s.kind === 'cyl') {
    const R = s.r, rad = Math.hypot(lx, lz);
    qy = ly < -hy ? -hy : ly > hy ? hy : ly;
    if (rad > R) { qx = lx * R / rad; qz = lz * R / rad; } else if (qy === ly) {
      inside = true;
      const er = R - rad, ey = hy - Math.abs(ly);
      if (ey <= er) { ny = ly < 0 ? -1 : 1; depth = ey; } else { nx = rad > 1e-6 ? lx / rad : 1; nz = rad > 1e-6 ? lz / rad : 0; depth = er; }
    }
  } else {
    const en = s.en, poly = s.poly;
    let maxS = -1e9, mi = 0;
    for (let i = 0; i < en.length; i++) { const e = en[i], d = e[0] * lx + e[1] * lz - e[2]; if (d > maxS) { maxS = d; mi = i; } }
    qy = ly < -hy ? -hy : ly > hy ? hy : ly;
    if (maxS > 0) {
      if (maxS > r + skin) return false;
      // closest point on the outline
      let best = 1e18;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const ex = b[0] - a[0], ez = b[1] - a[1];
        let t = ((lx - a[0]) * ex + (lz - a[1]) * ez) / (ex * ex + ez * ez);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = a[0] + ex * t, pz = a[1] + ez * t, d2 = (lx - px) * (lx - px) + (lz - pz) * (lz - pz);
        if (d2 < best) { best = d2; qx = px; qz = pz; }
      }
    } else if (qy === ly) {
      inside = true;
      const ey = hy - Math.abs(ly);
      if (ey <= -maxS) { ny = ly < 0 ? -1 : 1; depth = ey; } else { nx = en[mi][0]; nz = en[mi][1]; depth = -maxS; }
    }
  }
  let pen;
  if (inside) { pen = r + depth; qx = lx + nx * depth; qy = ly + ny * depth; qz = lz + nz * depth; } else {
    const ex = lx - qx, ey = ly - qy, ez = lz - qz, d2 = ex * ex + ey * ey + ez * ez, lim = r + skin;
    if (d2 > lim * lim) return false;
    const d = Math.sqrt(d2);
    if (d < 1e-7) { ny = 1; } else { nx = ex / d; ny = ey / d; nz = ez / d; }
    pen = r - d;
  }
  hit.pen = pen;
  hit.nx = nx * m[0] + ny * m[3] + nz * m[6]; hit.ny = nx * m[1] + ny * m[4] + nz * m[7]; hit.nz = nx * m[2] + ny * m[5] + nz * m[8];
  hit.x = p[0] + qx * m[0] + qy * m[3] + qz * m[6]; hit.y = p[1] + qx * m[1] + qy * m[4] + qz * m[7]; hit.z = p[2] + qx * m[2] + qy * m[5] + qz * m[8];
  return true;
}

// Height of the top face of solid s straight above or below the point (x, z), or -Infinity when (x, z) is not over it.
export function topAt(s, x, z) {
  const p = s.p, m = s.m, Yy = m[4];
  if (Yy < 0.5) return -Infinity;
  const dx0 = x - p[0], dz0 = z - p[2];
  const rr = s.br + 0.01;
  if (dx0 * dx0 + dz0 * dz0 > rr * rr) return -Infinity;
  const tx = p[0] + m[3] * s.hy, ty = p[1] + Yy * s.hy, tz = p[2] + m[5] * s.hy;
  const y = ty - ((x - tx) * m[3] + (z - tz) * m[5]) / Yy;
  const dx = x - p[0], dy = y - p[1], dz = z - p[2];
  const lx = dx * m[0] + dy * m[1] + dz * m[2], lz = dx * m[6] + dy * m[7] + dz * m[8];
  if (s.kind === 'box') { if (Math.abs(lx) > s.hx || Math.abs(lz) > s.hz) return -Infinity; } else if (s.kind === 'cyl') { if (lx * lx + lz * lz > s.r * s.r) return -Infinity; } else {
    const en = s.en;
    for (let i = 0; i < en.length; i++) if (en[i][0] * lx + en[i][1] * lz - en[i][2] > 0) return -Infinity;
  }
  return y;
}

// Speed of the solid's surface at a world point (it may be sliding, spinning, tilting, or carrying a belt).
export function pointVel(s, x, y, z, out) {
  const rx = x - s.p[0], ry = y - s.p[1], rz = z - s.p[2], w = s.w;
  out[0] = s.v[0] + w[1] * rz - w[2] * ry;
  out[1] = s.v[1] + w[2] * rx - w[0] * rz;
  out[2] = s.v[2] + w[0] * ry - w[1] * rx;
  if (s.surf) { const m = s.m; out[0] += s.surf[0] * m[0] + s.surf[1] * m[6]; out[1] += s.surf[0] * m[1] + s.surf[1] * m[7]; out[2] += s.surf[0] * m[2] + s.surf[1] * m[8]; }
  return out;
}

export function toWorld(s, lx, ly, lz, out) {
  const p = s.p, m = s.m;
  out[0] = p[0] + lx * m[0] + ly * m[3] + lz * m[6];
  out[1] = p[1] + lx * m[1] + ly * m[4] + lz * m[7];
  out[2] = p[2] + lx * m[2] + ly * m[5] + lz * m[8];
  return out;
}

export function toLocal(s, x, y, z, out) {
  const p = s.p, m = s.m, dx = x - p[0], dy = y - p[1], dz = z - p[2];
  out[0] = dx * m[0] + dy * m[1] + dz * m[2];
  out[1] = dx * m[3] + dy * m[4] + dz * m[5];
  out[2] = dx * m[6] + dy * m[7] + dz * m[8];
  return out;
}

// Outline helpers -------------------------------------------------------------------------------------------------
export function rectPoly(hx, hz) { return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]; }
export function ngon(r, n, rot = 0) { const a = []; for (let i = 0; i < n; i++) { const t = rot + i / n * Math.PI * 2; a.push([Math.cos(t) * r, Math.sin(t) * r]); } return a; }
// A slice of a ring between radii r0..r1 and angles a0..a1, as an outline around its own middle. Returns { poly, cx, cz }.
export function sectorPoly(r0, r1, a0, a1, steps = 2) {
  const pts = [];
  for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
  // The inner edge is one straight line, so the outline has no dents (the collision maths needs that).
  pts.push([Math.cos(a1) * r0, Math.sin(a1) * r0], [Math.cos(a0) * r0, Math.sin(a0) * r0]);
  const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, cx = Math.cos(am) * rm, cz = Math.sin(am) * rm;
  return { poly: pts.map((q) => [q[0] - cx, q[1] - cz]), cx, cz };
}
