import {buildSync} from 'esbuild';import fs from 'fs';fs.mkdirSync('test/out',{recursive:true});
buildSync({entryPoints:['test/viewer.js'],bundle:true,format:'esm',outfile:'test/out/viewer.js',target:'es2021',loader:{'.bin':'binary'}});
fs.writeFileSync('test/out/viewer.html','<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:1280px;height:720px;display:block}</style><canvas></canvas><script type=module src=viewer.js></script>');
