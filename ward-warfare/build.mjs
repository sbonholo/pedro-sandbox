import {buildSync} from 'esbuild';import fs from 'fs';import {bake} from './bake-soldier.mjs';
fs.mkdirSync('dist',{recursive:true});fs.mkdirSync('gen',{recursive:true});if(!fs.existsSync('gen/soldier.bin'))bake('gen/soldier.bin');if(!fs.existsSync('gen/soldier-lo.bin'))bake('gen/soldier-lo.bin',.0148);
buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',outfile:'dist/g.js',target:'es2021',loader:{'.bin':'binary'}});
const f=w=>`@font-face{font-family:"Barlow Condensed";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const js=fs.readFileSync('dist/g.js','utf8').replace(/<\/script/g,'<\\/script');
const h=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>[500,600,700,800].map(f).join('')).replace('/*JS*/',()=>js);
fs.writeFileSync('dist/artifact.html',h);const k=h.indexOf('</style>')+8;
fs.writeFileSync('index.html','<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+h.slice(0,k)+'\n</head>\n<body>\n'+h.slice(k)+'\n</body>\n</html>\n');fs.rmSync('dist/g.js');console.log((h.length/1e6).toFixed(2)+' MB');
