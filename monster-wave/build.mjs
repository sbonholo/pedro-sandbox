// npm install, then: node build.mjs  -> dist/page.html (artifact) and index.html (complete page)
import {build} from 'esbuild';import fs from 'fs';
const g=JSON.parse(fs.readFileSync('game.json','utf8')),css=fs.readFileSync('kit.css','utf8');
const font=(n,p,w)=>`@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2021',write:false,legalComments:'inline'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const head=`<title>Pedro · ${g.name}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="claude:search" content="${g.search}">\n<style>${font(g.font[0],g.font[1],g.font[2])}${font('Rubik','rubik',400)}${font('Rubik','rubik',800)}:root{color-scheme:dark;--accent:${g.accent};--ink:${g.ink};--bg:${g.bg};--title:"${g.font[0]}",Rubik,system-ui,sans-serif}\n${css}</style>\n`;
const body=`<div id="app"><canvas id="c"></canvas><div id="ui"></div><div id="boot"><h1>${g.name}</h1><p>Loading the game</p></div></div>\n<script>${js}</script>\n`;
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/page.html',head+body);
fs.writeFileSync('index.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+head+'</head><body>\n'+body+'</body></html>\n');console.log(((head.length+body.length)/1024|0)+' KB');
