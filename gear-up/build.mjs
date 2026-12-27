import {build} from 'esbuild';import {readFileSync as r,writeFileSync as w,mkdirSync} from 'fs';
const b=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'none',target:'es2020'});
const f=p=>'data:font/woff2;base64,'+r('node_modules/@fontsource/'+p).toString('base64');mkdirSync('dist',{recursive:true});
const page=r('src/ui.html','utf8').replace('FONT1',()=>f('saira-stencil-one/files/saira-stencil-one-latin-400-normal.woff2')).replace('FONT2',()=>f('saira/files/saira-latin-600-normal.woff2')).replace('SCRIPT',()=>b.outputFiles[0].text.replaceAll('</script','<\\/script'));
w('dist/page.html',page);w('index.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n</head><body>\n'+page+'\n</body></html>\n');console.log(page.length);
