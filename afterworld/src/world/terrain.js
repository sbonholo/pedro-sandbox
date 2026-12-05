// Terrain mesh, its colours, and two lookup textures that the grass and water shaders read.
import * as THREE from '../three.js';
import { HALF, WORLD, SEG, CELL, SEED, clamp, lerp, sstep } from '../core/config.js';
import { fbm, mulberry32 } from '../core/rng.js';
import { N, heights, buildHeights, SITES } from './heightfield.js';

// sRGB colours (0..1)
const C = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const SAND = C('#d8c692'), GRASS_A = C('#5f9440'), GRASS_B = C('#86a94a'), DRY = C('#a9ab5c'), FOREST = C('#41702f'),
  ROCK = C('#aba498'), ROCK_D = C('#8f887c'), SNOW = C('#eef3f6'), SEABED = C('#4d6f74'), DIRT = C('#8c7a55');
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const CLEAR = [['spawn', 7], ['gate', 6], ['tower', 7], ['hollow', 5], ['beacon', 5]];

export class Terrain {
  constructor(scene) {
    buildHeights();
    const pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2);
    this.colorData = new Uint8Array(N * N * 4);
    const half = new Uint16Array(N * N);
    const tmp = new THREE.Color();
    const H = (i, j) => heights[clamp(j, 0, SEG) * N + clamp(i, 0, SEG)];

    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = -HALF + i * CELL, z = -HALF + j * CELL, h = heights[k];
      let nx = H(i - 1, j) - H(i + 1, j), nz = H(i, j - 1) - H(i, j + 1), ny = 2 * CELL;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const steep = 1 - ny;

      const n1 = fbm(x / 40, z / 40, 3, SEED + 21), n2 = fbm(x / 9, z / 9, 2, SEED + 22), fd = fbm(x / 70, z / 70, 3, SEED + 40);
      let c = mix3(GRASS_A, GRASS_B, sstep(0.3, 0.7, n1));
      c = mix3(c, DRY, sstep(0.55, 0.8, n2) * 0.45);
      c = mix3(c, FOREST, sstep(0.48, 0.66, fd) * 0.6);
      const sandW = 1 - sstep(0.5, 1.9, h + (n2 - 0.5) * 1.4);
      c = mix3(c, SAND, sandW);
      if (h < 0) c = mix3(c, SEABED, sstep(0, -4, h));
      const rocky = Math.max(sstep(0.16, 0.32, steep), sstep(30, 44, h + n2 * 6) * 0.85);
      c = mix3(c, mix3(ROCK, ROCK_D, n2), rocky);
      const snow = sstep(50, 58, h + n1 * 8) * (1 - sstep(0.3, 0.5, steep) * 0.6);
      c = mix3(c, SNOW, snow);
      let grass = (1 - sandW) * (1 - rocky) * (1 - snow) * (h > 0.9 ? 1 : 0);
      for (const [name, r] of CLEAR) {
        const d = Math.hypot(x - SITES[name].x, z - SITES[name].z);
        if (d < r + 4) { const w = 1 - sstep(r - 1, r + 4, d); c = mix3(c, DIRT, w * 0.7); grass *= 1 - w; }
      }

      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
      tmp.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
      col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
      this.colorData[k * 4] = c[0] * 255; this.colorData[k * 4 + 1] = c[1] * 255; this.colorData[k * 4 + 2] = c[2] * 255;
      this.colorData[k * 4 + 3] = clamp(grass, 0, 1) * 255;
      half[k] = THREE.DataUtils.toHalfFloat(h);
    }

    const idx = new Uint32Array(SEG * SEG * 6);
    let o = 0;
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
      const a = j * N + i, b = a + N, d = a + 1, c2 = b + 1;
      idx[o++] = a; idx[o++] = b; idx[o++] = d; idx[o++] = b; idx[o++] = c2; idx[o++] = d;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();

    this.heightTex = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType);
    this.heightTex.magFilter = this.heightTex.minFilter = THREE.LinearFilter;
    this.heightTex.needsUpdate = true;
    this.colorTex = new THREE.DataTexture(this.colorData, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.colorTex.colorSpace = THREE.SRGBColorSpace;
    this.colorTex.magFilter = this.colorTex.minFilter = THREE.LinearFilter;
    this.colorTex.needsUpdate = true;

    this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() }));
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    scene.add(this.mesh);
  }

  // Stop grass growing through a floor. (x, z) is the centre of a 4x4 build cell.
  clearGrass(x, z) {
    const i0 = Math.round((x - CELL / 2 + HALF) / CELL), j0 = Math.round((z - CELL / 2 + HALF) / CELL);
    for (let j = j0; j <= j0 + 1; j++) for (let i = i0; i <= i0 + 1; i++) {
      if (i < 0 || j < 0 || i > SEG || j > SEG) continue;
      this.colorData[(j * N + i) * 4 + 3] = 0;
    }
    this.colorTex.needsUpdate = true;
  }
}

// GLSL shared by shaders that look up the terrain textures from a world position.
export const TERRAIN_UV_GLSL = `
vec2 terrainUv(vec2 p) { return (p + ${HALF.toFixed(1)}) / ${WORLD.toFixed(1)} * (${SEG.toFixed(1)} / ${(SEG + 1).toFixed(1)}) + 0.5 / ${(SEG + 1).toFixed(1)}; }
`;

function detailTexture() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d'), rnd = mulberry32(77);
  g.fillStyle = '#ececec'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const v = 205 + Math.floor(rnd() * 50), r = 0.6 + rnd() * 2.2;
    g.fillStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.4})`;
    g.beginPath(); g.arc(rnd() * S, rnd() * S, r, 0, 6.283); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    const v = rnd() < 0.5 ? 255 : 196, r = 10 + rnd() * 26, x = rnd() * S, y = rnd() * S;
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, `rgba(${v},${v},${v},0.22)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
