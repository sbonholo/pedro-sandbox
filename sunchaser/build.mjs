import{buildSync}from'esbuild';import fs from'fs';
const r=buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2020',legalComments:'none'});
const b=f=>'data:font/woff2;base64,'+fs.readFileSync('node_modules/@fontsource/'+f).toString('base64');
let p=fs.readFileSync('src/page.html','utf8').replace('__RIGHT__',()=>b('righteous/files/righteous-latin-400-normal.woff2')).replace('__O5__',()=>b('outfit/files/outfit-latin-500-normal.woff2')).replace('__O7__',()=>b('outfit/files/outfit-latin-700-normal.woff2'));
p+='\n<script>'+r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')+'</script>\n';
const T='<title>Pedro · Sunchaser</title>',M='<meta name="claude:search" content="Sunchaser is a 3D dune riding game: hold to dive down giant sand dunes, let go to fly with a glider wing, and outrun the sunset. Steer, flip, collect orbs, ride under sand whales, cross five lands and buy boards. Endless runner, sandboarding and gliding arcade game.">';
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/artifact.html',T+'\n'+M+'\n<meta name="claude:viewport-fit-sides" content="cover">\n'+p);
fs.writeFileSync('index.html',`<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#3a2058">${T}</head>\n<body>\n${p}</body>\n</html>\n`);
console.log((fs.statSync('index.html').size/1024|0)+' KB');
