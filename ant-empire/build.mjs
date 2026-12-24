import {build} from 'esbuild';import {readFileSync as R,writeFileSync as W,mkdirSync} from 'fs';
const f=w=>'data:font/woff2;base64,'+R(`node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-${w}-normal.woff2`).toString('base64');
mkdirSync('dist',{recursive:true});
for(const dev of [true,false]){const r=await build({entryPoints:['src/main.js'],bundle:true,minify:!dev,format:'iife',target:'es2020',write:false,legalComments:'none',define:{DEV:String(dev)}});
 const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');const page=R('src/page.html','utf8').replace('%F500%',()=>f(500)).replace('%F800%',()=>f(800)).replace('%JS%',()=>js);
 const i=page.indexOf('<body');const full='<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">\n<meta name="apple-mobile-web-app-capable" content="yes">\n'+page.slice(0,i)+'</head>\n'+page.slice(i)+'</body>\n</html>\n';
 if(dev)W('dist/dev.html',full);else{W('dist/index.html',full);W('dist/artifact.html',page.replace('<body class="intro">',''))}}
console.log('ok',(R('dist/index.html').length/1e6).toFixed(2)+'MB');
