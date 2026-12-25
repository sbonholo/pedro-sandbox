// Builds one self-contained page: node build.mjs
import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync } from 'node:fs';
const F = n => r(`node_modules/@fontsource/grandstander/files/grandstander-latin-${n}-normal.woff2`).toString('base64');
const fonts = [600, 800].map(n => `@font-face{font-family:Grandstander;font-weight:${n};font-display:block;src:url(data:font/woff2;base64,${F(n)}) format("woff2")}`).join('');
mkdirSync('dist', { recursive: true });
const search = '<meta name="claude:search" content="A 3D arcade game where you are a tornado with a circle around it. Everything inside the circle gets sucked up, and each thing makes the circle bigger, from soda cans to skyscrapers and the ground itself. Rival tornadoes, bots or real people online, can be swallowed if you are bigger. Three maps: city, beach and ocean. A cute tornado with a face, eight looks to wear, realistic maps, flying wreckage and a growing storm. Like the black hole swallowing games.">';
for (const test of [false, true]) {
  const o = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !test, format: 'iife', target: 'es2021', write: false, legalComments: 'none', define: { TESTING: String(test) } });
  const js = o.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = fonts + r('src/style.css', 'utf8'), body = r('src/body.html', 'utf8');
  const head = `<title>Pedro · Hungry Tornado</title>\n${search}\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="theme-color" content="#2f8fe6">\n<style>${css}</style>`;
  w(test ? 'dist/test.html' : 'index.html', `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n${head}\n</head>\n<body>\n${body}\n<script>${js}</script>\n</body>\n</html>\n`);
  if (!test) w('dist/page.html', `${head}\n${body}\n<script>${js}</script>\n`);
}
console.log('built', (r('index.html').length / 1024).toFixed(0) + ' KB');
