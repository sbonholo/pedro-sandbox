// Joins the parts in src/ into the game page. Run from the multiverse-speed-run folder:
//   node tools/build.mjs
// It writes:
//   index.html                       the complete game in one page (needs only the vendor folder beside it)
//   dist/multiverse-speed-run.html   the same page for the Claude Artifact "Pedro · Multiverse Speed Run"
//   dist/files.json                  the files to publish beside that page
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, 'src', p), 'utf8');
const css = read('style.css');
const body = read('body.html');
const boot = read('boot.js');
const js = readdirSync(join(root, 'src/js'))
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `/* ==================== ${f.replace(/^\d+-/, '').replace(/\.js$/, '').toUpperCase()} ==================== */\n` + read('js/' + f))
  .join('\n');

const head = `<meta name="claude:viewport-fit-sides" content="cover">
<title>Pedro · Multiverse Speed Run</title>
<link rel="artifact-thumbnail" href="thumb.jpg">
<style>
${css}</style>`;
const content = `${body}
<script>
${boot}</script>
<script type="module">
${js}</script>`;

writeFileSync(join(root, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#05060f">
${head}
</head>
<body>
${content}
</body>
</html>
`);

// The Artifact viewer adds its own <!doctype>, <html>, <head> and <body>, so that page has no outer tags.
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/multiverse-speed-run.html'), `${head}\n${content}\n`);
const files = ['vendor/three.module.min.js', 'vendor/three.postfx.min.js', 'thumb.jpg'];   // thumb.jpg is the gallery picture
writeFileSync(join(root, 'dist/files.json'), JSON.stringify(Object.fromEntries(files.map((f) => [f, f])), null, 1) + '\n');
console.log('index.html and dist/multiverse-speed-run.html written,', files.length, 'supporting files');
