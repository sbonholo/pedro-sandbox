// node build.mjs -> index.html (complete, works offline) and dist/page.html (same game without the outer html tags)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = w => `@font-face{font-family:Grandstander;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const page = readFileSync('src/page.html', 'utf8').replace('/*FONT*/', () => font(600) + font(800)) + `<script>${js}</script>\n`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/page.html', page);
const cut = page.indexOf('<svg width="0"');
writeFileSync('index.html', `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#0c4350">\n<style>[hidden]{display:none!important}</style>\n${page.slice(0, cut)}</head>\n<body>\n${page.slice(cut)}</body>\n</html>\n`);
console.log('built', (page.length / 1024).toFixed(0) + ' KB');
