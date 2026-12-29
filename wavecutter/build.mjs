import{build}from'esbuild';import fs from'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'none'});
const f=w=>fs.readFileSync(`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}.woff2`).toString('base64');
const p=fs.readFileSync('src/page.html','utf8').replace('@@F8@@',()=>f('800-italic')).replace('@@F6@@',()=>f('600-normal'));
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b2026"><title>Pedro · Wavecutter</title></head><body>
${p}<script>${js}</script></body></html>`);console.log((fs.statSync('dist/index.html').size/1024|0)+' KB');
