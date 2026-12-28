import esbuild from 'esbuild';import fs from 'fs';
const b=(f,m)=>`data:${m};base64,`+fs.readFileSync(f).toString('base64');
fs.writeFileSync('src/assets.js',fs.readdirSync('assets').map(f=>`export const ${f.split('.')[0]}=${JSON.stringify(b('assets/'+f,f.endsWith('exr')?'application/octet-stream':'image/webp'))};`).join('\n'));
const r=await esbuild.build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2021',legalComments:'none'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');const F='node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-';
const page=fs.readFileSync('src/page.html','utf8').replace('__F6__',b(F+'600-normal.woff2','font/woff2')).replace('__F7__',()=>b(F+'700-normal.woff2','font/woff2'))+'<script>'+js+'</script>\n';
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/page.html',page);const i=page.indexOf('</style>')+8;fs.writeFileSync('dist/index.html','<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'+page.slice(0,i)+'\n</head>\n<body>\n'+page.slice(i)+'</body>\n</html>\n');console.log((page.length/1e6).toFixed(2)+' MB');
