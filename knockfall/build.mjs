import fs from 'fs';import {transformSync} from 'esbuild';
const use=['cast','hero','foes','foes2','icons','props','swords','st_grass','st_ice','st_dojo','st_lava','st_crypt','st_palace','st_candy','pals','st_ship','dr_sky','sky_gold','sky_night','st_p','mo_frost','dr_red','dr_dark','wz','puff1_a','puff1_l','puff2_a','puff2_l','sky_day','sky_ice','sky_sunset','sky_volcano','sky_dusk','sky_castle'].filter(n=>fs.existsSync('art/'+n+'.webp'));
const art={};for(const n of use)art[n+'.webp']='data:image/webp;base64,'+fs.readFileSync('art/'+n+'.webp','base64');
const font='data:font/woff2;base64,'+fs.readFileSync('art/lilita.woff2','base64');
const files=process.env.RIG?['gfx','rig']:['gfx','rig','data','audio','fight','spec','boss','draw','ui'];
const css=`@font-face{font-family:"Lilita One";src:url(${font}) format("woff2");font-display:swap}\n`+(fs.existsSync('src/style.css')?fs.readFileSync('src/style.css','utf8'):'');
const js=files.map(f=>fs.readFileSync(`src/${f}.js`,'utf8')).join('\n')+(process.env.RIG?'\nwindow.X={GFX,RIG,AN,mkp,lerpP}':'');
const code=transformSync(`(()=>{const SKY_SIZE=window.SKY_SIZE;${js}})()`,{minify:!process.env.RIG,target:'es2020'}).code;
const desc='Playable game. A platform fighting game on floating islands: rack up damage and knock rivals off the edge. Fourteen fighters with their own special moves and ultimates, eight lands with a boss in each, survival, buddies to collect, a tournament, boss rush, practice, and versus with crazy rules for one or two players. Outfits, hats and daily jobs to collect.';
const head=`<title>Pedro · Knockfall</title>\n<meta name="claude:search" content="${desc}">\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>${css}</style>`;
const body=(fs.existsSync('src/body.html')&&!process.env.RIG?fs.readFileSync('src/body.html','utf8'):'')+`<script>window.__ART=${JSON.stringify(art)}</script>\n<script>window.SKY_ART=${fs.readFileSync('art/atlas5.json')};window.SKY_SIZE=${fs.readFileSync('art/size5.json')}</script>\n<script>${code}</script>`;
if(process.env.RIG){fs.writeFileSync('out/rig.html','<!doctype html><meta charset=utf-8><body>'+body);console.log('rig')}else{
fs.writeFileSync('out/page.html',head+'\n'+body);
fs.writeFileSync('out/index.html',`<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="theme-color" content="#1b1250">\n<meta name="description" content="${desc}">\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`);
console.log((fs.statSync('out/index.html').size/1e6).toFixed(2)+' MB')}
