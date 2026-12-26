// Builds the game into one file. index.html is the whole game (open it to play); dist/artifact.html is the same
// thing without the page wrapper, for publishing as a Claude Artifact. Nothing is loaded from other sites.
import {buildSync} from 'esbuild';import fs from 'fs';import {bakeAll} from './tools/bake.mjs';
fs.mkdirSync('dist',{recursive:true});bakeAll(false);
buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',outfile:'dist/g.js',target:'es2021',loader:{'.bin':'binary'}});
const font=(pkg,fam,w)=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const fonts=[500,600,700].map(w=>font('chakra-petch','Chakra Petch',w)).join('')+[500,600].map(w=>font('barlow-condensed','Barlow Condensed',w)).join('');
const js=fs.readFileSync('dist/g.js','utf8').replace(/<\/script/g,'<\\/script');
const h=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>fonts).replace('/*JS*/',()=>js);
fs.writeFileSync('dist/artifact.html',h);const k=h.indexOf('</style>')+8;
fs.writeFileSync('index.html','<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+h.slice(0,k)+'\n</head>\n<body>\n'+h.slice(k)+'\n</body>\n</html>\n');fs.rmSync('dist/g.js');console.log((h.length/1e6).toFixed(2)+' MB');
