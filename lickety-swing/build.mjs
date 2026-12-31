import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2021',write:false,legalComments:'none',loader:{'.webp':'dataurl'}});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');const f=w=>`@font-face{font-family:Grandstander;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const b64=p=>fs.readFileSync(p).toString('base64'),lil=`@font-face{font-family:"Lilita One";font-weight:400 900;font-display:block;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')}) format("woff2")}`;
const ic=['heart','trophy','frog','star'].map(n=>`--i-${n}:url(data:image/webp;base64,${b64(`art/ic_${n}.webp`)})`).join(';');
const p=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>f(600)+lil+`:root{${ic}}`).replace('/*JS*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/page.html',p);
const i=p.indexOf('<canvas');fs.writeFileSync('index.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+p.slice(0,i)+'</head><body>\n'+p.slice(i)+'</body></html>');console.log((p.length/1024|0)+' KB');
