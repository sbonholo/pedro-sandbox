import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:!process.argv.includes('--dev'),format:'iife',write:false,target:'es2022',legalComments:'none'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'),b=f=>fs.readFileSync(f).toString('base64');
const ff=(n,w,fam)=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b(`node_modules/@fontsource/${n}/files/${n}-latin-${w}-normal.woff2`)}) format("woff2")}`;
const fonts=[ff('grenze-gotisch',600,'Grenze Gotisch'),ff('alegreya-sans',500,'Alegreya Sans'),ff('alegreya-sans',700,'Alegreya Sans')].join('\n');
const as='window.ASSETS={'+['mat_a','mat_n','g_a','g_n','r_a','r_n','m_a'].map(k=>`${k}:"${b(`assets/${k}.webp`)}"`).join(',')+`,data:"${b('assets/data.bin')}"};`;
const page=fs.readFileSync('page.html','utf8').replace('/*FONTS*/',()=>fonts).replace('/*ASSETS*/',()=>as).replace('/*GAME*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/warhorn.html',page);const i=page.indexOf('<canvas');
fs.writeFileSync('dist/index.html',`<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n${page.slice(0,i)}</head>\n<body>\n${page.slice(i)}\n</body>\n</html>\n`);console.log('built',(page.length/1024|0)+'KB');
