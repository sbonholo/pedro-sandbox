// node build.mjs -> index.html (complete, works offline) and dist/page.html (same game without the outer html tags)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const f64 = (p) => readFileSync('node_modules/@fontsource/' + p + '-normal.woff2').toString('base64');
const fonts = `@font-face{font-family:Lilita;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${f64('lilita-one/files/lilita-one-latin-400')}) format("woff2")}@font-face{font-family:Nunito;font-weight:800;font-display:swap;src:url(data:font/woff2;base64,${f64('nunito/files/nunito-latin-800')}) format("woff2")}`;
const page = readFileSync('src/page.html', 'utf8').replace('/*FONT*/', () => fonts) + `<script>${js}</script>\n`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/page.html', page);
const cut = page.indexOf('<svg width="0"');
writeFileSync('index.html', `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#54b7e6">\n<style>[hidden]{display:none!important}</style>\n${page.slice(0, cut)}</head>\n<body>\n${page.slice(cut)}</body>\n</html>\n`);
console.log('built', (page.length / 1024).toFixed(0) + ' KB');
