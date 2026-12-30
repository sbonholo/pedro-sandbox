// Builds one file with everything inside: Three.js, the font and the game. Nothing is downloaded when it runs.
import {build} from 'esbuild'; import fs from 'fs';
const r = await build({entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', target: 'es2021', write: false, legalComments: 'none'});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = w => `@font-face{font-family:"Baloo 2";font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/baloo-2/files/baloo-2-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const p = fs.readFileSync('src/page.html', 'utf8').replace('/*FONTS*/', () => font(600) + font(700) + font(800)).replace('/*JS*/', () => js);
const [head, body] = p.split('<!--BODY-->');
fs.mkdirSync('dist', {recursive: true}); fs.writeFileSync('dist/page.html', head + body);
fs.writeFileSync('index.html', '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + head + '</head><body>\n' + body + '</body></html>\n');
console.log((p.length / 1024 | 0) + ' KB');
