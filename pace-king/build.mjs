// Builds one file with everything inside: Three.js, fonts, game. No outside downloads when it runs.
import {build} from 'esbuild'; import fs from 'fs';
const r = await build({entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none'});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = (w, st) => `@font-face{font-family:"Barlow Condensed";font-weight:${w};font-style:${st};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-${st}.woff2`).toString('base64')}) format("woff2")}`;
const p = fs.readFileSync('src/page.html', 'utf8').replace('/*FONTS*/', () => font(700, 'normal') + font(800, 'italic')).replace('/*JS*/', () => js);
const [head, body] = p.split('<!--BODY-->');
fs.mkdirSync('dist', {recursive: true}); fs.writeFileSync('dist/page.html', head + body);
fs.writeFileSync('index.html', '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + head + '</head><body>\n' + body + '</body></html>\n');
console.log((p.length / 1024 | 0) + ' KB');
