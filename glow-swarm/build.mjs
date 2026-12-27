import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const page=fs.readFileSync('src/page.html','utf8')+'<script>'+js+'</script>\n';
fs.writeFileSync('glow-swarm.html',page);
fs.writeFileSync('index.html','<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}[hidden]{display:none!important}</style></head>\n<body>\n'+page+'</body></html>\n');
