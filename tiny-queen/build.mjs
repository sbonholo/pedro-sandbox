import {build} from 'esbuild';import fs from 'fs';
const f=w=>'data:font/woff2;base64,'+fs.readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64');
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2021'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'),css=fs.readFileSync('src/style.css','utf8').replace('F900',()=>f(900)).replace('F700',()=>f(700)),body=fs.readFileSync('src/body.html','utf8');
const t='Pedro · Tiny Queen',meta='<meta name="claude:search" content="Tiny Queen is a cute 3D ant game. You walk a little ant queen with a gold crown around a garden, collect snacks to hatch eggs, grow a colony of ants, and they build a living ladder over the wall. Ten gardens, bosses, power-ups, missions, gems, hats and colors to dress up the queen. Colorful macro garden look, easy to play. Ant colony, swarm, collecting and growing game.">';
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/page.html',`<title>${t}</title>${meta}<style>${css}</style>${body}<script>${js}</script>`);
fs.writeFileSync('dist/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${t}</title>${meta}<style>${css}</style></head><body>${body}<script>${js}</script></body></html>`);
console.log((fs.statSync('dist/index.html').size/1024|0)+' KB');
