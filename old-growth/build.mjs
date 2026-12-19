import { build } from 'esbuild';
import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', fs.readFileSync('index.src.html', 'utf8').replace('<script>/*BUNDLE*/</script>', () => `<script>${js}</script>`));
console.log('bundle', (js.length / 1024).toFixed(0), 'KB');
