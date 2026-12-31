import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2021',write:false,legalComments:'none'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');const f=w=>`@font-face{font-family:Grandstander;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const p=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>f(600)+f(900)).replace('/*JS*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/page.html',p);
const i=p.indexOf('<canvas');fs.writeFileSync('index.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+p.slice(0,i)+'</head><body>\n'+p.slice(i)+'</body></html>');console.log((p.length/1024|0)+' KB');
