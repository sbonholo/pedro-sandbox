// Hand-drawn (procedural canvas) alpha textures: leaf clusters, fern fronds, flowers, litter leaves
import * as THREE from 'three';
import { rng } from './noise.js';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Fill transparent texels with average opaque color so mipmaps don't fringe dark
function dilate(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  if (n) { r /= n; g /= n; b /= n; }
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    if (a < 1) { d[i] = d[i] * a + r * (1 - a); d[i + 1] = d[i + 1] * a + g * (1 - a); d[i + 2] = d[i + 2] * a + b * (1 - a); }
  }
  ctx.putImageData(img, 0, 0);
}
function tex(c, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

function drawLeaf(ctx, x, y, ang, len, wid, col, r, serr = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  // ovate outline with slight serration
  ctx.beginPath();
  const N = 28;
  for (let s = 0; s <= 1; s++) {
    for (let i = 0; i <= N; i++) {
      const t = s ? 1 - i / N : i / N;
      const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.9) * (serr ? 1 + 0.05 * Math.sin(t * 60) : 1);
      const px = t * len, py = (s ? 1 : -1) * w;
      if (!s && !i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  const gr = ctx.createLinearGradient(0, -wid, len * 0.3, wid);
  gr.addColorStop(0, hsl(col[0], col[1], col[2] + 6)); gr.addColorStop(1, hsl(col[0] + 4, col[1], col[2] - 5));
  ctx.fillStyle = gr; ctx.fill();
  ctx.clip();
  // mottling
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = hsl(col[0] + r.range(-8, 8), col[1], col[2] + r.range(-7, 7), 0.25);
    ctx.beginPath(); ctx.ellipse(r() * len, r.range(-wid, wid), r.range(4, 14), r.range(3, 9), r() * 3, 0, 7); ctx.fill();
  }
  // veins
  ctx.strokeStyle = hsl(col[0] + 10, col[1] - 10, col[2] + 16, 0.75); ctx.lineWidth = Math.max(1, len * 0.018);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.97, 0); ctx.stroke();
  ctx.lineWidth = Math.max(0.6, len * 0.007); ctx.strokeStyle = hsl(col[0] + 8, col[1] - 10, col[2] + 12, 0.5);
  for (let i = 1; i < 9; i++) {
    const t = i / 9.5 * len;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(t, 0); ctx.quadraticCurveTo(t + len * 0.1, sg * wid * 0.5, t + len * 0.16, sg * wid); ctx.stroke(); }
  }
  // edge darkening
  ctx.strokeStyle = hsl(col[0], col[1], col[2] - 14, 0.5); ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function leafAtlas(aniso) {
  const S = 1024, [c, ctx] = canvas(S * 2, S);
  for (let v = 0; v < 2; v++) {
    const r = rng(77 + v * 13);
    ctx.save(); ctx.translate(v * S, 0);
    ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.clip();
    // twig from bottom center curving upward, with side twigs
    const twigs = [];
    const main = [];
    let x = S * 0.5, y = S * 0.98, a = -Math.PI / 2 + r.range(-0.2, 0.2);
    for (let i = 0; i < 20; i++) { main.push([x, y, a]); a += r.range(-0.12, 0.12); x += Math.cos(a) * S * 0.045; y += Math.sin(a) * S * 0.045; }
    twigs.push({ pts: main, w: 9 });
    for (let k = 0; k < 5; k++) {
      const base = main[4 + k * 3]; if (!base) break;
      const side = k % 2 ? 1 : -1, pts = [];
      let bx = base[0], by = base[1], ba = base[2] + side * r.range(0.6, 0.9);
      for (let i = 0; i < 9; i++) { pts.push([bx, by, ba]); ba += r.range(-0.15, 0.15) - side * 0.04; bx += Math.cos(ba) * S * 0.04; by += Math.sin(ba) * S * 0.04; }
      twigs.push({ pts, w: 5 });
    }
    for (const t of twigs) {
      ctx.strokeStyle = '#4a3a2a'; ctx.lineCap = 'round';
      for (let i = 1; i < t.pts.length; i++) {
        ctx.lineWidth = t.w * (1 - i / t.pts.length * 0.7);
        ctx.beginPath(); ctx.moveTo(t.pts[i - 1][0], t.pts[i - 1][1]); ctx.lineTo(t.pts[i][0], t.pts[i][1]); ctx.stroke();
      }
    }
    // leaves alternate along every twig
    const leaves = [];
    for (const t of twigs) {
      for (let i = 2; i < t.pts.length; i += 1) {
        const p = t.pts[i], side = i % 2 ? 1 : -1;
        const len = r.range(150, 230) * (t.w > 6 ? 1.05 : 0.9), wid = len * r.range(0.27, 0.33);
        const hue = r.range(78, 98), sat = r.range(48, 62), lit = r.range(22, 34);
        leaves.push([p[0], p[1], p[2] + side * r.range(0.5, 1.1), len, wid, [hue, sat, lit]]);
      }
    }
    leaves.sort(() => r() - 0.5);
    for (const L of leaves) drawLeaf(ctx, L[0], L[1], L[2], L[3], L[4], L[5], r);
    ctx.restore();
  }
  dilate(ctx, S * 2, S);
  return tex(c, aniso);
}

export function fernTexture(aniso) {
  const W = 512, H = 1024, [c, ctx] = canvas(W, H), r = rng(5);
  // rachis bottom -> top
  const cx = W / 2;
  ctx.strokeStyle = '#4f6b22'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, H); ctx.lineTo(cx, 10); ctx.stroke();
  const pairs = 26;
  for (let i = 0; i < pairs; i++) {
    const t = i / pairs, y = H * (0.96 - t * 0.92);
    const prof = Math.sin(Math.PI * Math.min(1, (t + 0.08) / 1.02)) * (1 - t * 0.35);
    const len = W * 0.47 * prof;
    for (const sg of [-1, 1]) {
      const yy = y + sg * 8;
      const ang = sg < 0 ? Math.PI + 0.35 : -0.35;
      // pinna made of pinnules
      const n = Math.max(3, Math.floor(len / 13));
      for (let k = 0; k < n; k++) {
        const u = k / n, px = cx + Math.cos(ang) * len * u, py = yy + Math.sin(ang) * len * u * 0.6 - u * u * 20;
        const s = (1 - u * 0.85) * 13 * Math.max(0.4, prof);
        const lt = r.range(26, 36) + u * 4;
        ctx.fillStyle = hsl(r.range(82, 96), 58, lt);
        for (const s2 of [-1, 1]) {
          ctx.beginPath(); ctx.ellipse(px, py + s2 * s * 0.7, s * 0.55, s, ang + s2 * 0.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.strokeStyle = hsl(85, 45, 30); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(cx + Math.cos(ang) * len, yy + Math.sin(ang) * len * 0.6 - 20); ctx.stroke();
    }
  }
  dilate(ctx, W, H);
  return tex(c, aniso);
}

export function flowerAtlas(aniso) {
  const S = 256, [c, ctx] = canvas(S * 3, S), r = rng(9);
  // 0: bluebell stem with drooping bells
  ctx.save();
  ctx.strokeStyle = '#4e7a2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(S * 0.5, S); ctx.quadraticCurveTo(S * 0.5, S * 0.3, S * 0.72, S * 0.12); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const t = 0.2 + i * 0.12, x = S * (0.5 + t * 0.25), y = S * (1 - t * 0.95);
    ctx.fillStyle = hsl(r.range(238, 252), 55, r.range(48, 58));
    ctx.beginPath(); ctx.ellipse(x - 14, y + 18, 9, 17, 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = hsl(245, 60, 68); ctx.beginPath(); ctx.ellipse(x - 17, y + 33, 9, 4, 0.2, 0, 7); ctx.fill();
  }
  ctx.restore();
  // stems + leaves under flowers 1 and 2
  for (const tx of [1.5, 2.5]) {
    ctx.strokeStyle = '#4e7a2a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(S * tx, S); ctx.quadraticCurveTo(S * tx + 10, S * 0.7, S * tx, S * 0.42); ctx.stroke();
    ctx.fillStyle = hsl(95, 50, 30);
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(S * tx + sg * 30, S * 0.78, 34, 12, sg * 0.5, 0, 7); ctx.fill(); }
  }
  // 1: wood anemone
  ctx.save(); ctx.translate(S * 1.5, S * 0.4);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    const g = ctx.createRadialGradient(0, -40, 4, 0, -40, 50); g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#efe6f0');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -44, 26, 46, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#e8c23a'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(r.range(-14, 14), r.range(-14, 14), 3, 0, 7); ctx.fill(); }
  ctx.restore();
  // 2: grass seed head / small yellow celandine
  ctx.save(); ctx.translate(S * 2.5, S * 0.45);
  for (let i = 0; i < 9; i++) {
    ctx.rotate(Math.PI * 2 / 9);
    ctx.fillStyle = hsl(50, 92, r.range(52, 60)); ctx.beginPath(); ctx.ellipse(0, -40, 13, 40, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#c49a14'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
  ctx.restore();
  dilate(ctx, S * 3, S);
  return tex(c, aniso);
}

export function litterAtlas(aniso) {
  const S = 256, [c, ctx] = canvas(S * 4, S), r = rng(21);
  const cols = [[28, 62, 30], [22, 55, 24], [36, 70, 38], [44, 60, 40]];
  for (let i = 0; i < 4; i++) drawLeaf(ctx, i * S + 18, S / 2, 0, S - 36, (S - 36) * 0.3, cols[i], r);
  dilate(ctx, S * 4, S);
  return tex(c, aniso);
}
