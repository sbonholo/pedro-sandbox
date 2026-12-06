// Procedural PBR textures, painted on the graphics card at load time.
// Every surface in the game (armour, street, monster hide, stone...) gets four maps:
// colour, normal, a packed occlusion/roughness/metal map, and (where it glows) an emissive map.
// Nothing is downloaded: each material is a small GLSL program built from tileable noise.
import * as THREE from '../three.js';
import { rng } from '../core/util.js';

const VERT = /* glsl */`
in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Tileable noise library. Rule: the frequency passed to a noise call is also its tiling period, so use whole numbers.
const LIB = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; out vec4 fragColor;
uniform int uOut; uniform float uTexel; uniform float uBump; uniform sampler2D uMask;
#define sat(x) clamp(x, 0.0, 1.0)
#define PI 3.14159265
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
uint hsh(ivec2 p, uint seed){ return pcg(uint(p.x) + pcg(uint(p.y) + pcg(seed))); }
float h1(ivec2 p, uint seed){ return float(hsh(p, seed)) * (1.0 / 4294967295.0); }
vec2 h2(ivec2 p, uint seed){ uint h = hsh(p, seed); return vec2(float(h & 65535u), float(h >> 16u)) * (1.0 / 65535.0); }
ivec2 wrp(vec2 i, vec2 per){ return ivec2(i - per * floor(i / per)); }
float gn(vec2 x, vec2 per, uint seed){
  vec2 i = floor(x), f = x - i; vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 g00 = h2(wrp(i, per), seed) * 2.0 - 1.0, g10 = h2(wrp(i + vec2(1, 0), per), seed) * 2.0 - 1.0;
  vec2 g01 = h2(wrp(i + vec2(0, 1), per), seed) * 2.0 - 1.0, g11 = h2(wrp(i + vec2(1, 1), per), seed) * 2.0 - 1.0;
  return mix(mix(dot(g00, f), dot(g10, f - vec2(1, 0)), u.x), mix(dot(g01, f - vec2(0, 1)), dot(g11, f - vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 uv, vec2 f, int oct, uint seed){
  float s = 0.0, a = 0.5, n = 0.0; vec2 x = uv * f;
  for (int k = 0; k < oct; k++){ s += a * gn(x, f, seed + uint(k) * 31u); n += a; a *= 0.5; x *= 2.0; f *= 2.0; }
  return sat(0.5 + s / n * 0.95);
}
float ridge(vec2 uv, vec2 f, int oct, uint seed){
  float s = 0.0, a = 0.5, n = 0.0; vec2 x = uv * f;
  for (int k = 0; k < oct; k++){ s += a * (1.0 - abs(gn(x, f, seed + uint(k) * 31u)) * 2.4); n += a; a *= 0.5; x *= 2.0; f *= 2.0; }
  return sat(s / n);
}
// Cells: x = distance to nearest point, y = to second nearest, z = random value of the nearest cell.
vec3 wor(vec2 uv, vec2 f, uint seed){
  vec2 x = uv * f; vec2 i = floor(x), fr = x - i; float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++){
    vec2 o = vec2(float(xx), float(yy)); ivec2 c = wrp(i + o, f);
    vec2 r = o + h2(c, seed) - fr; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; id = h1(c, seed + 99u); } else if (d < d2){ d2 = d; }
  }
  return vec3(sqrt(d1), sqrt(d2), id);
}
// Thin scratches. dir must be whole numbers; a = cells along the scratch, b = rows across.
float scr(vec2 uv, vec2 dir, float a, float b, float prob, float w, uint seed){
  vec2 q = vec2(dot(uv, dir) * a, dot(uv, vec2(-dir.y, dir.x)) * b);
  vec2 i = floor(q), f = q - i; ivec2 c = wrp(i, vec2(a, b));
  float on = step(1.0 - prob, h1(c, seed));
  float off = 0.2 + 0.6 * h1(c, seed + 7u); float len = 0.35 + 0.65 * h1(c, seed + 13u);
  float l = smoothstep(w, 0.0, abs(f.y - off)) * smoothstep(0.0, 0.06, f.x) * smoothstep(len, len - 0.12, f.x);
  return l * on * (0.4 + 0.6 * h1(c, seed + 21u));
}
// Panels / masonry. x = distance to the nearest seam (uv units), y = random per block, zw = position inside the block.
vec4 blocks(vec2 uv, vec2 n, float stagger, uint seed){
  vec2 q = uv * n; q.x += stagger * mod(floor(q.y), 2.0);
  vec2 i = floor(q), f = q - i;
  return vec4(min(min(f.x, 1.0 - f.x) / n.x, min(f.y, 1.0 - f.y) / n.y), h1(wrp(i, n), seed), f);
}
vec2 warp(vec2 uv, float f, uint seed){ return vec2(fbm(uv, vec2(f), 3, seed), fbm(uv + 0.37, vec2(f), 3, seed + 5u)) - 0.5; }
`;

const MAIN = /* glsl */`
void main(){
  if (uOut == 2){
    float e = uTexel; float h0 = H(vUv), hx = H(vUv + vec2(e, 0.0)), hy = H(vUv + vec2(0.0, e));
    vec3 n = normalize(vec3((h0 - hx) / e * uBump, (h0 - hy) / e * uBump, 1.0));
    fragColor = vec4(n * 0.5 + 0.5, 1.0); return;
  }
  vec3 col = vec3(0.5); float rough = 0.5, metal = 0.0, ao = 1.0, alpha = 1.0; vec3 em = vec3(0.0);
  S(vUv, col, rough, metal, ao, em, alpha);
  if (uOut == 0) fragColor = vec4(max(col, 0.0), alpha);
  else if (uOut == 1) fragColor = vec4(sat(ao), clamp(rough, 0.03, 1.0), sat(metal), 1.0);
  else fragColor = vec4(max(em, 0.0), 1.0);
}`;
const RAWMAIN = /* glsl */`void main(){ fragColor = RAW(vUv); }`;
const SIG = 'void S(vec2 uv, inout vec3 col, inout float rough, inout float metal, inout float ao, inout vec3 em, inout float alpha)';

// ---------------------------------------------------------------- materials
// size: 'hero' | 'std' | 'small'.  bump: groove depth as a fraction of the tile.  em: has an emissive map.
export const DEFS = {
  // Wet night street. One tile covers about 6 m.
  asphalt: { size: 'hero', bump: 0.0015, glsl: /* glsl */`
float pud(vec2 uv){ return smoothstep(0.50, 0.60, fbm(uv, vec2(3.0), 4, 31u) * 0.75 + fbm(uv + 0.37, vec2(2.0), 2, 77u) * 0.25); }
float crk(vec2 uv){
  vec2 w = warp(uv, 5.0, 5u);
  vec3 c = wor(uv + w * 0.12, vec2(7.0), 7u);
  float region = smoothstep(0.50, 0.70, fbm(uv, vec2(3.0), 3, 21u));
  float line = smoothstep(0.030, 0.0, c.y - c.x) * region;
  vec3 c2 = wor(uv + w * 0.05, vec2(23.0), 9u);
  float fine = smoothstep(0.05, 0.0, c2.y - c2.x) * region * smoothstep(0.3, 0.6, fbm(uv, vec2(9.0), 2, 41u));
  return max(line, fine * 0.6);
}
float H(vec2 uv){
  float agg = fbm(uv, vec2(64.0), 3, 11u), bump = fbm(uv, vec2(8.0), 4, 3u);
  float h = 0.5 + (agg - 0.5) * 0.22 + (bump - 0.5) * 0.3 - crk(uv) * 0.28;
  return mix(h, 0.40, pud(uv) * 0.96);
}
${SIG}{
  float agg = fbm(uv, vec2(64.0), 3, 11u); float spk = wor(uv, vec2(90.0), 13u).x;
  float macro = fbm(uv, vec2(4.0), 4, 51u); float c = crk(uv), p = pud(uv);
  float tar = smoothstep(0.62, 0.70, fbm(uv, vec2(5.0), 3, 61u));
  col = mix(vec3(0.030, 0.031, 0.034), vec3(0.064, 0.062, 0.060), agg);
  col += vec3(0.05) * smoothstep(0.18, 0.05, spk) * 0.6;
  col *= mix(0.75, 1.2, macro);
  col = mix(col, vec3(0.014), tar * 0.7);
  col = mix(col, vec3(0.008), c);
  float dampness = sat(p + smoothstep(0.35, 0.6, macro) * 0.5);
  col *= mix(1.0, 0.55, dampness);
  rough = mix(0.80, 0.36, dampness); rough = mix(rough, 0.045, p); rough = mix(rough, 0.9, c * (1.0 - p));
  rough += (agg - 0.5) * 0.12 * (1.0 - p);
  ao = 1.0 - c * 0.7;
}` },

  // Poured concrete slabs: pavements, barriers, plinths. One tile covers about 4 m.
  concrete: { size: 'std', bump: 0.0030, glsl: /* glsl */`
float crk(vec2 uv){ vec3 c = wor(uv + warp(uv, 4.0, 15u) * 0.15, vec2(5.0), 17u); return smoothstep(0.02, 0.0, c.y - c.x) * smoothstep(0.5, 0.7, fbm(uv, vec2(2.0), 3, 19u)); }
float pit(vec2 uv){ return smoothstep(0.10, 0.0, wor(uv, vec2(40.0), 5u).x) * step(0.55, fbm(uv, vec2(6.0), 2, 8u)); }
float H(vec2 uv){
  vec4 b = blocks(uv, vec2(2.0), 0.0, 3u); float seam = smoothstep(0.0, 0.012, b.x);
  return 0.55 + (fbm(uv, vec2(12.0), 5, 2u) - 0.5) * 0.25 - (1.0 - seam) * 0.5 - pit(uv) * 0.25 - crk(uv) * 0.5;
}
${SIG}{
  vec4 b = blocks(uv, vec2(2.0), 0.0, 3u); float n = fbm(uv, vec2(12.0), 5, 2u);
  col = mix(vec3(0.150, 0.146, 0.142), vec3(0.30, 0.29, 0.27), n) * mix(0.82, 1.08, b.y);
  float streak = fbm(uv, vec2(28.0, 2.0), 3, 23u);
  col *= mix(1.0, 0.58, smoothstep(0.55, 0.8, streak) * 0.75);
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.05, b.x));
  float moss = smoothstep(0.62, 0.8, fbm(uv, vec2(5.0), 4, 29u)) * 0.5;
  col = mix(col, vec3(0.045, 0.055, 0.035), moss);
  float c = crk(uv), p = pit(uv);
  col = mix(col, vec3(0.02), c * 0.9 + p * 0.5);
  rough = 0.86 + (n - 0.5) * 0.16 - moss * 0.1;
  ao = (0.45 + 0.55 * smoothstep(0.0, 0.02, b.x)) * (1.0 - c * 0.6) * (1.0 - p * 0.4);
}` },

  // Tower fronts. 8 x 8 window bays per tile. VAR 0 = concrete with punched windows, VAR 1 = glass curtain wall.
  facadeA: { size: 'hero', bump: 0.0016, em: true, defs: '#define VAR 0', glsl: facadeGLSL() },
  facadeB: { size: 'hero', bump: 0.0014, em: true, defs: '#define VAR 1', glsl: facadeGLSL() },

  // Kael's armour plate: dark coated metal with panel lines, rivets, scratches and worn edges. Tile is about 0.5 m.
  armor: { size: 'hero', bump: 0.0018, glsl: /* glsl */`
float scrs(vec2 uv){
  float m = smoothstep(0.34, 0.70, fbm(uv, vec2(4.0), 3, 35u));
  return m * (scr(uv, vec2(1.0, 0.0), 2.0, 110.0, 0.12, 0.05, 1u) + scr(uv, vec2(1.0, 1.0), 2.0, 90.0, 0.10, 0.05, 2u)
       + scr(uv, vec2(1.0, -2.0), 1.0, 70.0, 0.08, 0.06, 3u) + scr(uv, vec2(3.0, 1.0), 1.0, 60.0, 0.07, 0.06, 4u));
}
float hexm(vec2 uv){ vec2 q = uv * vec2(40.0, 46.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; return smoothstep(0.50, 0.40, max(abs(f.x), abs(f.y) * 0.9 + abs(f.x) * 0.5)); }
float rivet(vec4 b){ vec2 fc = min(b.zw, 1.0 - b.zw) * vec2(1.0, 0.5); return smoothstep(0.011, 0.007, length(fc - vec2(0.030))); }
float H(vec2 uv){
  vec4 b = blocks(uv, vec2(1.0, 2.0), 0.5, 71u); float groove = smoothstep(0.0025, 0.0060, b.x);
  float h = 0.5 + (fbm(uv, vec2(5.0), 3, 7u) - 0.5) * 0.16 + (fbm(uv, vec2(96.0), 2, 3u) - 0.5) * 0.035;
  h += (gn(uv * vec2(6.0, 240.0), vec2(6.0, 240.0), 5u)) * 0.02 + hexm(uv) * step(0.62, b.y) * 0.035;
  return h - (1.0 - groove) * 0.45 - scrs(uv) * 0.05 + rivet(b) * 0.22;
}
${SIG}{
  vec4 b = blocks(uv, vec2(1.0, 2.0), 0.5, 71u); float groove = smoothstep(0.0025, 0.0060, b.x);
  float edge = smoothstep(0.0055, 0.0080, b.x) - smoothstep(0.0080, 0.022, b.x);
  float s = sat(scrs(uv)); float rv = rivet(b);
  float n = fbm(uv, vec2(8.0), 4, 12u), hi = fbm(uv, vec2(48.0), 3, 14u);
  float brush = gn(uv * vec2(6.0, 240.0), vec2(6.0, 240.0), 5u);
  float wear = smoothstep(0.56, 0.80, fbm(uv, vec2(6.0), 4, 33u));
  vec3 coat = mix(vec3(0.040, 0.047, 0.062), vec3(0.074, 0.086, 0.108), n) * (1.0 + brush * 0.25);
  vec3 steel = vec3(0.56, 0.57, 0.60);
  float bare = sat(s * 0.75 + edge * hi * hi * (0.25 + 0.75 * wear) + wear * smoothstep(0.55, 0.8, hi) * 0.45 + rv * 0.4);
  col = mix(coat, steel, bare);
  float grime = sat((1.0 - groove) * 0.95 + smoothstep(0.6, 0.85, fbm(uv, vec2(4.0), 4, 39u)) * 0.35);
  col = mix(col, vec3(0.010, 0.010, 0.012), grime);
  rough = mix(0.40 + brush * 0.10 + (n - 0.5) * 0.14, 0.22, bare); rough = mix(rough, 0.85, grime);
  metal = mix(mix(0.82, 1.0, bare), 0.25, grime);
  ao = mix(0.35, 1.0, groove) * (1.0 - rv * 0.2);
}` },

  // Brushed light alloy for trims, joints and blades. Tile is about 0.5 m.
  titanium: { size: 'std', bump: 0.0009, glsl: /* glsl */`
float br(vec2 uv){ return gn(uv * vec2(4.0, 256.0), vec2(4.0, 256.0), 3u) * 0.6 + gn(uv * vec2(8.0, 512.0), vec2(8.0, 512.0), 4u) * 0.4; }
float sc(vec2 uv){ return scr(uv, vec2(1.0, 0.0), 2.0, 80.0, 0.2, 0.1, 1u) + scr(uv, vec2(1.0, 1.0), 2.0, 50.0, 0.18, 0.1, 2u) + scr(uv, vec2(2.0, -1.0), 1.0, 44.0, 0.14, 0.1, 3u); }
float H(vec2 uv){ return 0.5 + br(uv) * 0.25 - sc(uv) * 0.2 + (fbm(uv, vec2(6.0), 3, 9u) - 0.5) * 0.2; }
${SIG}{
  float b = br(uv), s = sat(sc(uv)), n = fbm(uv, vec2(5.0), 4, 12u);
  col = mix(vec3(0.40, 0.395, 0.385), vec3(0.58, 0.57, 0.55), n) * (1.0 + b * 0.35);
  col = mix(col, vec3(0.50, 0.43, 0.33), smoothstep(0.62, 0.9, fbm(uv, vec2(3.0), 3, 17u)) * 0.35);
  col = mix(col, vec3(0.42, 0.47, 0.60), smoothstep(0.66, 0.92, fbm(uv + 0.5, vec2(3.0), 3, 19u)) * 0.30);
  col = mix(col, vec3(0.75), s * 0.6);
  float grime = smoothstep(0.62, 0.86, fbm(uv, vec2(7.0), 4, 23u));
  col = mix(col, vec3(0.03), grime * 0.55);
  rough = mix(0.30 + b * 0.18, 0.18, s); rough = mix(rough, 0.8, grime * 0.6);
  metal = mix(1.0, 0.4, grime * 0.6); ao = 1.0 - grime * 0.25;
}` },

  // Carbon fibre twill for the undersuit and grips. Tile is about 0.25 m.
  carbon: { size: 'small', bump: 0.0024, glsl: /* glsl */`
vec3 tw(vec2 uv){
  vec2 q = uv * 24.0; vec2 i = floor(q), f = q - i;
  float top = step(mod(i.x - i.y + 48.0, 4.0), 1.5);
  vec2 g = mix(f.yx, f, top);
  float h = sin(g.x * PI) * 0.5 + 0.5 * sqrt(max(sin(g.y * PI), 0.0));
  float fib = 0.5 + 0.5 * sin(g.y * 31.4);
  return vec3(h * 0.5 + fib * 0.08, top, fib);
}
float H(vec2 uv){ return tw(uv).x; }
${SIG}{
  vec3 t = tw(uv); float n = fbm(uv, vec2(6.0), 3, 5u);
  col = mix(vec3(0.014, 0.015, 0.018), vec3(0.050, 0.054, 0.062), t.y) * (0.75 + 0.5 * t.z) * mix(0.8, 1.15, n);
  rough = mix(0.44, 0.26, t.y) + (n - 0.5) * 0.1; metal = 0.25; ao = 0.6 + 0.4 * t.x * 1.6;
}` },

  // The cape, mapped once over the whole cloth (v = 1 at the shoulders). Mask holds the Warden sigil.
  cloth: { size: 'std', bump: 0.0010, em: true, mask: 'sigil', glsl: /* glsl */`
float hem(vec2 uv){
  float line = 0.05 + 0.10 * fbm(vec2(uv.x, 0.3), vec2(9.0, 1.0), 3, 5u) + 0.05 * step(0.75, fbm(vec2(uv.x, 0.6), vec2(23.0, 1.0), 2, 9u));
  float holes = step(wor(uv, vec2(13.0), 31u).x, 0.16) * step(uv.y, 0.36) * step(0.62, fbm(uv, vec2(5.0), 2, 37u));
  return step(line, uv.y) * (1.0 - holes);
}
float H(vec2 uv){ return 0.5 + 0.22 * sin(uv.x * 190.0 * PI) * sin(uv.y * 190.0 * PI) + (fbm(uv, vec2(6.0, 3.0), 4, 3u) - 0.5) * 0.5; }
${SIG}{
  float n = fbm(uv, vec2(7.0), 5, 2u), fine = fbm(uv, vec2(64.0), 3, 4u);
  col = mix(vec3(0.016, 0.020, 0.036), vec3(0.036, 0.047, 0.082), n) * (0.8 + fine * 0.4);
  float dust = smoothstep(0.42, 0.0, uv.y) * (0.45 + 0.55 * fbm(uv, vec2(12.0), 3, 8u));
  col = mix(col, vec3(0.085, 0.075, 0.068), dust * 0.55);
  float band = step(abs(abs(uv.x - 0.5) - 0.452), 0.012) + step(abs(uv.y - 0.165), 0.010) * step(abs(uv.x - 0.5), 0.464);
  band = sat(band) * (0.55 + 0.45 * fine);
  col = mix(col, vec3(0.42, 0.44, 0.48), band * 0.8);
  float m = texture(uMask, uv).r;
  col = mix(col, vec3(0.20, 0.40, 0.62), m * 0.55);
  em = vec3(0.16, 0.55, 1.0) * m * (0.75 + 0.25 * fine);
  rough = mix(0.92, 0.45, band); metal = band * 0.7; ao = 0.85 + 0.15 * n;
  alpha = hem(uv);
}` },

  // Sword spine: dark engraved steel. u runs along the blade. Mask holds the rune line.
  blade: { size: 'std', bump: 0.0014, em: true, mask: 'runes', glsl: /* glsl */`
float br(vec2 uv){ return gn(uv * vec2(200.0, 3.0), vec2(200.0, 3.0), 3u); }
float H(vec2 uv){ float m = texture(uMask, uv).r; float fuller = smoothstep(0.10, 0.16, abs(uv.y - 0.5)); return 0.5 + br(uv) * 0.12 - m * 0.5 - (1.0 - fuller) * 0.25; }
${SIG}{
  float m = texture(uMask, uv).r, b = br(uv), n = fbm(uv, vec2(8.0, 2.0), 4, 9u);
  float fuller = smoothstep(0.10, 0.16, abs(uv.y - 0.5));
  col = mix(vec3(0.085, 0.092, 0.11), vec3(0.34, 0.36, 0.40), fuller) * (1.0 + b * 0.3) * mix(0.85, 1.1, n);
  col = mix(col, vec3(0.01), m * 0.8);
  em = vec3(0.20, 0.62, 1.0) * m * 1.2;
  rough = mix(0.36, 0.20, fuller) + b * 0.08; metal = 1.0; ao = 1.0 - m * 0.5;
}` },

  // Monster rock: basalt plates with molten light in the cracks (Brute, Colossus). Tile is about 2 m.
  rock: { size: 'hero', bump: 0.0100, em: true, glsl: /* glsl */`
vec3 pl(vec2 uv){ return wor(uv + warp(uv, 4.0, 5u) * 0.22, vec2(5.0), 7u); }
float H(vec2 uv){
  vec3 c = pl(uv); float e = c.y - c.x;
  float h = smoothstep(0.0, 0.26, e) * (0.55 + 0.45 * c.z);
  h += ridge(uv, vec2(10.0), 5, 9u) * 0.22 + (fbm(uv, vec2(64.0), 2, 13u) - 0.5) * 0.05;
  vec3 c2 = wor(uv + warp(uv, 9.0, 15u) * 0.06, vec2(17.0), 17u);
  return h - smoothstep(0.035, 0.0, c2.y - c2.x) * 0.14;
}
${SIG}{
  vec3 c = pl(uv); float e = c.y - c.x; float r = ridge(uv, vec2(10.0), 5, 9u);
  float hv = fbm(uv, vec2(3.0), 3, 41u);
  float lava = smoothstep(0.15, 0.0, e) * smoothstep(0.28, 0.62, hv);
  col = mix(vec3(0.020, 0.019, 0.021), vec3(0.072, 0.064, 0.060), r);
  col += vec3(0.055, 0.05, 0.048) * smoothstep(0.6, 1.0, c.z) * fbm(uv, vec2(24.0), 3, 19u);
  col *= mix(0.35, 1.0, smoothstep(0.0, 0.3, e));
  em = mix(vec3(1.0, 0.10, 0.008) * 1.2, vec3(1.0, 0.62, 0.16) * 3.2, lava * lava) * lava;
  em += vec3(1.0, 0.16, 0.02) * smoothstep(0.34, 0.0, e) * 0.07 * hv;
  float glass = smoothstep(0.62, 0.8, fbm(uv, vec2(6.0), 3, 23u));
  rough = mix(0.88, 0.30, glass * 0.8) - lava * 0.3; ao = 0.4 + 0.6 * smoothstep(0.0, 0.2, e);
}` },

  // Shadow and Sky Reaper skin: dark oily scales with glowing veins. Tile is about 0.6 m.
  hide: { size: 'std', bump: 0.0060, em: true, glsl: /* glsl */`
float vein(vec2 uv){ return smoothstep(0.86, 0.97, ridge(uv + warp(uv, 3.0, 25u) * 0.3, vec2(4.0), 3, 21u)); }
float H(vec2 uv){
  vec3 c = wor(uv, vec2(22.0), 3u);
  float sc = sat(1.0 - c.x * 1.5) * (0.6 + 0.4 * c.z);
  return sc * 0.7 + (fbm(uv, vec2(6.0), 4, 7u) - 0.5) * 0.35 + vein(uv) * 0.25;
}
${SIG}{
  vec3 c = wor(uv, vec2(22.0), 3u); float e = c.y - c.x; float n = fbm(uv, vec2(6.0), 4, 7u);
  float rim = smoothstep(0.30, 0.05, e);
  col = mix(vec3(0.010, 0.009, 0.016), vec3(0.030, 0.024, 0.048), n);
  col = mix(col, vec3(0.055, 0.030, 0.095), rim * 0.5 * c.z);
  col *= mix(0.5, 1.0, smoothstep(0.0, 0.12, e));
  float v = vein(uv);
  em = vec3(0.50, 0.22, 1.0) * v * 2.2;
  rough = mix(0.30, 0.62, n) - rim * 0.08; metal = 0.35; ao = 0.45 + 0.55 * smoothstep(0.0, 0.15, e);
}` },

  // Wing membrane, thin skin with veins.
  membrane: { size: 'small', bump: 0.0040, em: true, glsl: /* glsl */`
float vein(vec2 uv){ return max(smoothstep(0.80, 0.96, ridge(uv + warp(uv, 3.0, 5u) * 0.4, vec2(3.0), 2, 3u)), smoothstep(0.86, 0.97, ridge(uv, vec2(11.0), 2, 9u)) * 0.6); }
float H(vec2 uv){ return 0.5 + vein(uv) * 0.4 + (fbm(uv, vec2(24.0), 3, 7u) - 0.5) * 0.2; }
${SIG}{
  float v = vein(uv), n = fbm(uv, vec2(5.0), 4, 11u);
  col = mix(vec3(0.040, 0.010, 0.026), vec3(0.105, 0.020, 0.046), n);
  col = mix(col, vec3(0.012, 0.006, 0.014), v * 0.8);
  em = vec3(0.22, 0.02, 0.05) * (0.25 + 0.75 * n) * 0.30 + vec3(0.10, 0.9, 0.35) * smoothstep(0.7, 1.0, v) * 0.5;
  rough = 0.55 - v * 0.2; ao = 1.0 - v * 0.3;
}` },

  // Ancient fortress masonry: big weathered blocks. Tile is about 6 m.
  stone: { size: 'hero', bump: 0.0060, glsl: /* glsl */`
float sm(vec2 uv, out vec4 b){ b = blocks(uv, vec2(3.0, 6.0), 0.5, 3u); return smoothstep(0.0, 0.016, b.x + (fbm(uv, vec2(24.0), 3, 5u) - 0.5) * 0.014); }
float H(vec2 uv){
  vec4 b; float seam = sm(uv, b); float er = fbm(uv, vec2(10.0), 5, 7u);
  float pits = smoothstep(0.12, 0.0, wor(uv, vec2(30.0), 9u).x) * step(0.5, fbm(uv, vec2(5.0), 2, 11u));
  return seam * (0.62 + 0.25 * b.y) + (er - 0.5) * 0.32 - pits * 0.2;
}
${SIG}{
  vec4 b; float seam = sm(uv, b); float er = fbm(uv, vec2(10.0), 5, 7u);
  col = mix(vec3(0.17, 0.158, 0.142), vec3(0.37, 0.345, 0.305), er) * mix(0.82, 1.12, b.y);
  float streak = fbm(uv, vec2(26.0, 2.0), 3, 13u);
  col *= mix(1.0, 0.55, smoothstep(0.5, 0.8, streak) * 0.8);
  float lichen = smoothstep(0.60, 0.78, fbm(uv, vec2(6.0), 4, 17u));
  col = mix(col, vec3(0.050, 0.068, 0.045), lichen * 0.6);
  col = mix(vec3(0.018, 0.017, 0.016), col, seam);
  rough = 0.90 - lichen * 0.12 + (er - 0.5) * 0.1; ao = 0.4 + 0.6 * seam;
}` },

  // Polished dark marble with pale veins and brass seams (fortress floors and trims). Tile is about 3 m.
  marble: { size: 'std', bump: 0.0010, glsl: /* glsl */`
float vn(vec2 uv){ float a = ridge(uv + warp(uv, 3.0, 5u) * 0.35, vec2(3.0), 5, 11u); float b = ridge(uv + warp(uv, 5.0, 25u) * 0.2, vec2(7.0), 4, 31u); return pow(a, 7.0) + pow(b, 9.0) * 0.5; }
float H(vec2 uv){ vec4 b = blocks(uv, vec2(2.0), 0.0, 3u); return 0.5 - (1.0 - smoothstep(0.0, 0.006, b.x)) * 0.4 + (fbm(uv, vec2(40.0), 2, 9u) - 0.5) * 0.06; }
${SIG}{
  vec4 b = blocks(uv, vec2(2.0), 0.0, 3u); float inlay = 1.0 - smoothstep(0.004, 0.007, b.x);
  float v = sat(vn(uv)), n = fbm(uv, vec2(4.0), 5, 2u);
  col = mix(vec3(0.010, 0.016, 0.020), vec3(0.030, 0.048, 0.055), n) * mix(0.8, 1.15, b.y);
  col = mix(col, vec3(0.62, 0.58, 0.48), v * 0.75);
  col = mix(col, vec3(0.62, 0.44, 0.18), inlay);
  float scuff = fbm(uv, vec2(18.0), 4, 21u);
  rough = mix(0.10 + scuff * 0.22, 0.34, inlay); metal = inlay; ao = 1.0;
}` },

  // Painted metal with chips and rust (wrecked vehicles, signs, scrap). Paint is light so it can be tinted. Tile about 2 m.
  rust: { size: 'std', bump: 0.0030, glsl: /* glsl */`
float chip(vec2 uv){
  float region = fbm(uv, vec2(3.0), 4, 5u);
  float c = wor(uv + warp(uv, 6.0, 9u) * 0.1, vec2(22.0), 7u).x;
  return smoothstep(0.60, 0.72, region + (0.5 - c) * 0.5);
}
float H(vec2 uv){ float c = chip(uv); return 0.6 - c * 0.3 + c * (fbm(uv, vec2(40.0), 3, 13u) - 0.5) * 0.5 + (fbm(uv, vec2(5.0), 3, 17u) - 0.5) * 0.2; }
${SIG}{
  float c = chip(uv), n = fbm(uv, vec2(9.0), 4, 3u), f = fbm(uv, vec2(40.0), 3, 13u);
  vec3 paint = vec3(0.52, 0.52, 0.52) * mix(0.8, 1.05, n);
  vec3 rst = mix(vec3(0.13, 0.045, 0.015), vec3(0.33, 0.14, 0.04), f);
  float drip = smoothstep(0.55, 0.85, fbm(uv, vec2(30.0, 2.0), 3, 23u)) * smoothstep(0.4, 0.6, fbm(uv, vec2(3.0), 2, 27u));
  col = mix(paint, rst * 1.1, drip * 0.5);
  col = mix(col, rst, c);
  float soot = smoothstep(0.55, 0.85, fbm(uv, vec2(2.0), 4, 31u));
  col = mix(col, vec3(0.012), soot * 0.8);
  col = mix(col, vec3(0.6), sat(scr(uv, vec2(1.0, 1.0), 2.0, 40.0, 0.2, 0.1, 1u) + scr(uv, vec2(1.0, 0.0), 2.0, 50.0, 0.2, 0.1, 2u)) * (1.0 - c) * 0.5);
  rough = mix(0.34, 0.92, sat(c + soot * 0.6 + drip * 0.4)); metal = mix(0.1, 0.35, c); ao = 1.0 - c * 0.2;
}` },

  // Weathered planks (barricades, pallets, crates). Six boards per tile, grain along v.
  wood: { size: 'small', bump: 0.0040, glsl: /* glsl */`
float gr(vec2 uv, float id){ vec2 p = uv + vec2(0.0, id * 0.37); return fbm(p, vec2(48.0, 3.0), 4, 3u) * 0.6 + 0.4 * (0.5 + 0.5 * sin((fbm(p, vec2(6.0, 2.0), 3, 7u) * 14.0 + uv.x * 18.0) * PI)); }
float H(vec2 uv){ float q = uv.x * 6.0; float id = floor(q), f = q - id; float gap = smoothstep(0.0, 0.04, min(f, 1.0 - f)); return gap * (0.45 + 0.4 * gr(uv, id)); }
${SIG}{
  float q = uv.x * 6.0; float id = floor(q), f = q - id; float gap = smoothstep(0.0, 0.04, min(f, 1.0 - f));
  float g = gr(uv, id); float r = h1(ivec2(int(id), 3), 5u);
  col = mix(vec3(0.085, 0.062, 0.042), vec3(0.24, 0.185, 0.125), g) * mix(0.7, 1.1, r);
  col = mix(col, vec3(0.19, 0.19, 0.18), smoothstep(0.5, 0.8, fbm(uv, vec2(5.0), 3, 11u)) * 0.5);
  col *= gap; rough = 0.82; ao = 0.35 + 0.65 * gap;
}` },

  // Machined tech panels: weapon bodies, supply caches, city machinery. Tile is about 0.4 m.
  tech: { size: 'std', bump: 0.0020, em: true, glsl: /* glsl */`
float vent(vec4 b){ return step(0.78, b.y) * step(abs(b.w - 0.5), 0.3) * step(abs(b.z - 0.5), 0.36) * step(0.5, fract(b.w * 9.0)); }
float knurl(vec2 uv){ vec2 q = vec2(uv.x + uv.y, uv.x - uv.y) * 48.0; return abs(sin(q.x * PI)) * abs(sin(q.y * PI)); }
float H(vec2 uv){
  vec4 b = blocks(uv, vec2(4.0), 0.0, 3u); float groove = smoothstep(0.003, 0.008, b.x);
  float poly = step(b.y, 0.22);
  return 0.5 - (1.0 - groove) * 0.4 - vent(b) * 0.35 + poly * knurl(uv) * 0.2 + (fbm(uv, vec2(64.0), 2, 9u) - 0.5) * 0.04;
}
${SIG}{
  vec4 b = blocks(uv, vec2(4.0), 0.0, 3u); float groove = smoothstep(0.003, 0.008, b.x);
  float edge = smoothstep(0.007, 0.010, b.x) - smoothstep(0.010, 0.026, b.x);
  float poly = step(b.y, 0.22), v = vent(b);
  float n = fbm(uv, vec2(8.0), 4, 12u), hi = fbm(uv, vec2(48.0), 3, 14u);
  float s = sat(scr(uv, vec2(1.0, 0.0), 3.0, 60.0, 0.2, 0.1, 1u) + scr(uv, vec2(1.0, 1.0), 2.0, 50.0, 0.18, 0.1, 2u));
  vec3 base = mix(vec3(0.070, 0.076, 0.088), vec3(0.14, 0.15, 0.17), n) * mix(0.8, 1.15, b.y);
  col = mix(base, vec3(0.022, 0.022, 0.024), poly);
  col = mix(col, vec3(0.6, 0.61, 0.63), sat(s + edge * hi * 0.9) * (1.0 - poly));
  col = mix(col, vec3(0.006), sat((1.0 - groove) + v));
  float led = step(0.9, b.y) * step(abs(b.w - 0.12), 0.03) * step(abs(b.z - 0.5), 0.3) * (1.0 - v);
  em = vec3(0.20, 0.68, 1.0) * led * 2.2;
  rough = mix(0.36 + (n - 0.5) * 0.14, 0.62, poly); rough = mix(rough, 0.2, s * (1.0 - poly));
  metal = mix(0.95, 0.0, poly); ao = mix(0.35, 1.0, groove) * (1.0 - v * 0.6);
}` },
};

function facadeGLSL() {
  return /* glsl */`
#define NB 8.0
// x: signed distance to the glass edge (negative inside), y/z/w: random values of this bay
vec4 bay(vec2 uv, out vec2 f, out vec2 id){
  vec2 q = uv * NB; id = floor(q); f = q - id; ivec2 c = wrp(id, vec2(NB));
#if VAR == 0
  vec2 d2 = max(vec2(0.16, 0.24) - f, f - vec2(0.84, 0.84));
#else
  vec2 d2 = max(vec2(0.022, 0.185) - f, f - vec2(0.978, 1.0));
#endif
  return vec4(max(d2.x, d2.y), h1(c, 5u), h1(c, 9u), h1(c, 13u));
}
float hole(vec4 b, vec2 f){
  float jag = wor(f + b.z * 7.0, vec2(6.0), 3u).x;
  float partial = step(b.x + jag * 0.22, -0.05);
  return step(b.y, 0.30) * mix(partial, step(b.x, 0.0), step(b.w, 0.3));
}
float H(vec2 uv){
  vec2 f, id; vec4 b = bay(uv, f, id); float inWin = step(b.x, 0.0);
#if VAR == 0
  float wall = 0.62 + (fbm(uv, vec2(48.0), 3, 3u) - 0.5) * 0.12 - step(min(f.x, f.y), 0.018) * 0.3;
  float frame = step(b.x, 0.035) * (1.0 - inWin);
  float sill = step(abs(f.y - 0.215), 0.02) * step(abs(f.x - 0.5), 0.38);
  float h = mix(wall, 0.80, max(frame, sill));
  float mull = step(abs(f.x - 0.5), 0.012);
  return mix(h, mix(0.34, 0.6, mull), inWin) - hole(b, f) * 0.3;
#else
  float mull = max(step(min(f.x, 1.0 - f.x), 0.022), step(abs(f.y - 0.17), 0.015));
  float h = mix(mix(0.55, 0.42, inWin), 0.85, mull);
  return h - hole(b, f) * 0.3 * (1.0 - mull);
#endif
}
${SIG}{
  vec2 f, id; vec4 b = bay(uv, f, id); float inWin = step(b.x, 0.0);
  float hl = hole(b, f); float lit = step(0.30, b.y) * step(b.y, 0.375) * inWin;
  vec3 glass = mix(vec3(0.16, 0.20, 0.27), vec3(0.24, 0.30, 0.36), b.z);
#if VAR == 0
  float n = fbm(uv, vec2(48.0), 4, 3u), big = fbm(uv, vec2(5.0), 4, 4u);
  col = mix(vec3(0.115, 0.112, 0.110), vec3(0.24, 0.232, 0.22), n) * mix(0.75, 1.1, big);
  float streak = fbm(uv, vec2(96.0, 4.0), 3, 7u);
  float under = step(f.y, 0.22) * step(abs(f.x - 0.5), 0.36) + 0.35;
  col *= mix(1.0, 0.45, smoothstep(0.45, 0.8, streak) * sat(under));
  col *= mix(0.5, 1.0, smoothstep(0.0, 0.03, min(f.x, f.y)));
  float frame = step(b.x, 0.035) * (1.0 - inWin);
  col = mix(col, vec3(0.045, 0.046, 0.05), frame);
  rough = mix(0.88, 0.45, frame); metal = frame * 0.8; ao = mix(1.0, 0.6, step(b.x, 0.06) * (1.0 - frame));
  float mull = step(abs(f.x - 0.5), 0.012) * inWin;
#else
  float mull = max(step(min(f.x, 1.0 - f.x), 0.022), step(abs(f.y - 0.17), 0.015));
  float sp = step(f.y, 0.155) * (1.0 - mull);
  col = mix(vec3(0.030, 0.033, 0.040), vec3(0.052, 0.055, 0.062), fbm(uv, vec2(64.0), 3, 3u));
  rough = 0.42; metal = 0.85; ao = 1.0;
  float neon = sp * step(abs(mod(id.y, NB) - 2.0), 0.1) * step(abs(f.y - 0.085), 0.022) * step(0.38, h1(wrp(vec2(floor(id.x * 0.5), id.y), vec2(NB)), 77u));
  em += vec3(0.10, 0.85, 1.0) * neon * 2.4;
  glass = mix(vec3(0.10, 0.20, 0.24), vec3(0.20, 0.30, 0.36), b.z);
  inWin *= (1.0 - mull);
#endif
  if (inWin > 0.5){
    col = glass * (1.0 - 0.5 * fbm(uv, vec2(40.0), 3, 19u) * step(0.6, b.w));
    rough = 0.07 + 0.2 * smoothstep(0.55, 0.9, fbm(uv, vec2(30.0), 3, 23u)); metal = 0.62; ao = 1.0;
#if VAR == 0
    if (mull > 0.5){ col = vec3(0.045, 0.046, 0.05); rough = 0.45; metal = 0.8; }
#endif
    if (lit > 0.5 && hl < 0.5){
      vec3 lc = mix(vec3(1.0, 0.60, 0.26), vec3(0.70, 0.84, 1.0), step(0.6, b.z));
      float blinds = 0.5 + 0.5 * step(0.5, fract(f.y * 13.0));
      float sil = smoothstep(0.30, 0.44, f.y + (fbm(f + b.y * 5.0, vec2(3.0), 2, 1u) - 0.5) * 0.25);
      em += lc * blinds * mix(0.2, 1.0, sil) * 1.5;
      col = vec3(0.02); rough = 0.3; metal = 0.0;
    }
    if (hl > 0.5){ col = vec3(0.004, 0.004, 0.005); rough = 1.0; metal = 0.0; ao = 0.3; em *= 0.0; }
  }
}`;
}

// Four channels of tileable noise for the effect shaders (fire, portals, trails, sky).
const NOISE_GLSL = /* glsl */`
vec4 RAW(vec2 uv){
  return vec4(fbm(uv, vec2(4.0), 5, 3u), fbm(uv + 0.31, vec2(8.0), 4, 17u), 1.0 - sat(wor(uv, vec2(9.0), 5u).x * 1.25), ridge(uv + warp(uv, 4.0, 9u) * 0.2, vec2(5.0), 4, 23u));
}`;

// ---------------------------------------------------------------- canvas masks
function sigilCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 400); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'butt'; g.lineJoin = 'miter';
  g.filter = 'blur(1.5px)';
  // broken ring
  g.lineWidth = 13;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 150, -Math.PI / 2 + 0.34 + i * 2.094, -Math.PI / 2 + 2.094 - 0.34 + i * 2.094); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 176, 0, Math.PI * 2); g.stroke();
  // blade pointing down through the ring
  g.beginPath(); g.moveTo(0, 232); g.lineTo(-20, 150); g.lineTo(-20, -86); g.lineTo(0, -120); g.lineTo(20, -86); g.lineTo(20, 150); g.closePath(); g.fill();
  g.fillStyle = '#000'; g.fillRect(-4, -70, 8, 190); g.fillStyle = '#fff';
  // guard and wings
  g.beginPath(); g.moveTo(-96, -58); g.lineTo(96, -58); g.lineTo(70, -34); g.lineTo(-70, -34); g.closePath(); g.fill();
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 44, 8); g.lineTo(s * 118, -22); g.lineTo(s * 104, 22); g.lineTo(s * 44, 44); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(s * 44, 62); g.lineTo(s * 96, 44); g.lineTo(s * 84, 80); g.lineTo(s * 44, 94); g.closePath(); g.fill();
  }
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.save(); g.translate(Math.cos(a) * 150, Math.sin(a) * 150); g.rotate(Math.PI / 4); g.fillRect(-11, -11, 22, 22); g.restore(); }
  return c;
}

// Invented glyphs of the people who built the gates. Also used for the fortress bands and the HUD.
export function drawRune(g, x, y, s, r) {
  const P = (i, j) => [x + (i / 2 - 0.5) * s * 0.62, y + (j / 3 - 0.5) * s];
  g.beginPath();
  const strokes = 3 + Math.floor(r() * 3);
  for (let k = 0; k < strokes; k++) {
    const a = P(Math.floor(r() * 3), Math.floor(r() * 4)), b = P(Math.floor(r() * 3), Math.floor(r() * 4));
    if (r() < 0.25) { g.moveTo(a[0] + s * 0.12, a[1]); g.arc(a[0], a[1], s * 0.12, 0, Math.PI * (r() < 0.5 ? 1 : 2)); } else { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  }
  const t = P(1, 0), u = P(1, 3); g.moveTo(t[0], t[1]); g.lineTo(u[0], u[1]);
  g.stroke();
}
function runesCanvas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#fff'; g.lineWidth = 3.2; g.lineCap = 'square';
  const r = rng(77);
  for (let i = 0; i < 17; i++) drawRune(g, 150 + i * 46, 64, 30, r);
  g.lineWidth = 2; g.beginPath(); g.moveTo(110, 44); g.lineTo(940, 44); g.moveTo(110, 84); g.lineTo(940, 84); g.stroke();
  return c;
}
const MASKS = { sigil: sigilCanvas, runes: runesCanvas };

// ---------------------------------------------------------------- baker
export class TexGen {
  constructor(renderer) {
    this.r = renderer;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.progs = {}; this.masks = {}; this.sets = {}; this.targets = [];
    this.maxSize = Math.min(4096, renderer.capabilities.maxTextureSize);
  }

  program(name) {
    if (this.progs[name]) return this.progs[name];
    const d = name === '_noise' ? { glsl: NOISE_GLSL, raw: true } : DEFS[name];
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT,
      fragmentShader: (d.defs ? d.defs + '\n' : '') + LIB + d.glsl + (d.raw ? RAWMAIN : MAIN),
      uniforms: { uOut: { value: 0 }, uTexel: { value: 1 / 1024 }, uBump: { value: d.bump || 0.002 }, uMask: { value: this.white } },
      depthTest: false, depthWrite: false,
    });
    if (d.mask) {
      if (!this.masks[d.mask]) { const t = new THREE.CanvasTexture(MASKS[d.mask]()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; this.masks[d.mask] = t; }
      m.uniforms.uMask.value = this.masks[d.mask];
    }
    return (this.progs[name] = m);
  }

  target(size, srgb, aniso, repeat = true) {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat,
      colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: aniso,
    });
    this.targets.push(rt); return rt;
  }

  draw(mat, rt, out) {
    mat.uniforms.uOut.value = out; mat.uniforms.uTexel.value = 1 / rt.width;
    this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null);
  }

  // Paints one material at the given size. Returns { map, normalMap, orm, emissiveMap }.
  bake(name, size, aniso = 4) {
    size = Math.min(size, this.maxSize);
    const d = DEFS[name], mat = this.program(name), clamp = name === 'cloth' || name === 'blade';
    const old = this.sets[name];
    // roughness / metal / occlusion and glow masks carry no fine detail, so they are painted at half size (saves a third of the memory)
    const half = size >= 1024 ? size >> 1 : size;
    const set = { size, map: this.target(size, true, aniso, !clamp), normalMap: this.target(size, false, aniso, !clamp), orm: this.target(half, false, aniso, !clamp) };
    this.draw(mat, set.map, 0); this.draw(mat, set.orm, 1); this.draw(mat, set.normalMap, 2);
    if (d.em) { set.emissiveMap = this.target(Math.max(256, size >> 1), true, aniso, !clamp); this.draw(mat, set.emissiveMap, 3); }
    const out = { size };
    for (const k of ['map', 'normalMap', 'orm', 'emissiveMap']) if (set[k]) { out[k] = set[k].texture; out[k].userData.rt = set[k]; }
    if (old) for (const k of ['map', 'normalMap', 'orm', 'emissiveMap']) if (old[k]) { old[k].userData.rt.dispose(); this.targets.splice(this.targets.indexOf(old[k].userData.rt), 1); }
    return (this.sets[name] = out);
  }

  noise(size = 256) {
    const rt = this.target(size, false, 1); this.draw(this.program('_noise'), rt, 0);
    return rt.texture;
  }

  memoryMB() { let b = 0; for (const t of this.targets) b += t.width * t.height * 4 * 1.34; return Math.round(b / 1048576); }
}

export function sizeFor(def, q) { return def.size === 'hero' ? q.heroTex : def.size === 'small' ? Math.max(256, q.tex >> 1) : q.tex; }
