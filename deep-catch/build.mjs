// npm install, then: node build.mjs [--debug]   -> <game>/dist/page.html (for the Artifact) and <game>/dist/index.html (standalone)
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path';
const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.', debug = process.argv.includes('--debug');
const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
const kitCss = fs.existsSync(path.join(dir, 'src/kit.css')) ? path.join(dir, 'src/kit.css') : 'kit/kit.css';
const r = await build({ entryPoints: [path.join(dir, 'src/main.js')], bundle: true, minify: !debug, format: 'iife', write: false, target: 'es2021', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = fs.readFileSync(kitCss, 'utf8') + fs.readFileSync(path.join(dir, 'src/style.css'), 'utf8');
const body = fs.existsSync(path.join(dir, 'src/body.html')) ? fs.readFileSync(path.join(dir, 'src/body.html'), 'utf8') : '';
const head = `<title>${meta.title}</title><meta name="claude:search" content="${meta.search}"><meta name="claude:viewport-fit-sides" content="cover">`;
fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
fs.writeFileSync(path.join(dir, 'dist/page.html'), `${head}<style>${css}</style>${body}<script>${js}</script>`);
fs.writeFileSync(path.join(dir, 'dist/index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}<style>${css}</style></head><body>${body}<script>${js}</script></body></html>`);
console.log(dir, (fs.statSync(path.join(dir, 'dist/index.html')).size / 1024 | 0) + ' KB');
