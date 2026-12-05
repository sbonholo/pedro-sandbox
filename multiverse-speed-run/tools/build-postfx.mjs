// Rebuilds vendor/three.postfx.min.js: the five Three.js post-processing addons the game uses
// (bloom and the final speed-blur pass), bundled into one file that imports the vendored Three.js build.
// Only needed when the Three.js version changes. Run from the multiverse-speed-run folder:
//   npm install --no-save three@0.170.0 esbuild
//   node tools/build-postfx.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const tmp = 'dist/postfx.tmp.js';
await build({
  entryPoints: ['tools/postfx-entry.js'], bundle: true, format: 'esm', minify: true, outfile: tmp, legalComments: 'none',
  // "three" itself stays outside the bundle and points at the vendored build next to this file.
  plugins: [{ name: 'three-external', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: './three.module.min.js', external: true })); } }],
});
const banner = '/* Three.js 0.170.0 post-processing addons (EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass). MIT License, Copyright 2010-2024 Three.js Authors. Bundled from three/examples/jsm. */\n';
writeFileSync('vendor/three.postfx.min.js', banner + readFileSync(tmp, 'utf8'));
rmSync(tmp);
console.log('vendor/three.postfx.min.js written');
