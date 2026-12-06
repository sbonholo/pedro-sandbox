// Makes the page that gets published as the Claude Artifact "Pedro · Monsterfall".
// The Artifact host adds its own <!doctype>, <html>, <head> and <body>, so this strips ours
// and keeps everything else. Run from the monsterfall folder:  node tools/make-artifact.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const html = readFileSync('index.html', 'utf8');
const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'))
  .replace(/<meta charset[^>]*>\s*/, '').replace(/<meta name="viewport"[^>]*>\s*/, '');
const body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/monsterfall.html', head.trim() + '\n' + body.trim() + '\n');

// List every file the page loads, for the publish step.
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk('src'); walk('vendor/addons'); files.push('vendor/three.module.min.js', 'vendor/fonts.css');
if (existsSync('thumb.jpg')) files.push('thumb.jpg');
writeFileSync('dist/files.json', JSON.stringify(Object.fromEntries(files.map((f) => [f, f])), null, 1));
console.log('dist/monsterfall.html written,', files.length, 'supporting files');
