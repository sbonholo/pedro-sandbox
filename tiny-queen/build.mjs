import {build} from 'esbuild';import fs from 'fs';
const f=w=>'data:font/woff2;base64,'+fs.readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64');
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2021'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'),css=fs.readFileSync('src/style.css','utf8').replace('F900',()=>f(900)).replace('F700',()=>f(700)),body=fs.readFileSync('src/body.html','utf8');
const t='Pedro · Tiny Queen',meta='<meta name="claude:search" content="Tiny Queen is a cute 3D ant adventure. You lead an ant queen through one big backyard and throw your ants at things: they carry snacks and lost treasures home, bite through gates, build a living ladder, and fight bugs and a Beetle King. Level-ups, missions, bug raids, bosses, nest upgrades and a ladybug to ride, a rival Shadow Colony that steals food in tug-of-war fights, pets, ring races, badges and ten places from snow to lava. Swarm action adventure with lush macro garden graphics, hats to buy and an easy difficulty.">';
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/page.html',`<title>${t}</title>${meta}<style>${css}</style>${body}<script>${js}</script>`);
fs.writeFileSync('dist/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${t}</title>${meta}<style>${css}</style></head><body>${body}<script>${js}</script></body></html>`);
console.log((fs.statSync('dist/index.html').size/1024|0)+' KB');
