// Writes the phone-app version of the game to store/www (run after node build.mjs)
import fs from 'fs';
let h=fs.readFileSync('index.html','utf8');const r=(a,b)=>{if(!h.includes(a))throw Error('missing: '+a);h=h.split(a).join(b)};
r('Pedro · Lickety Swing','Lickety Swing');r('If the game looks stuck, reload the page.','If the game looks stuck, restart the app.');r('Please reload, or try another browser.','Please restart the app.');r('This device could not start 3D graphics. Try another browser.','This device could not start 3D graphics.');
fs.mkdirSync('store/www',{recursive:true});fs.writeFileSync('store/www/index.html',h);
const lic=[['Three.js','node_modules/three/LICENSE'],['Grandstander font','node_modules/@fontsource/grandstander/LICENSE'],['Lilita One font','node_modules/@fontsource/lilita-one/LICENSE']].map(([n,p])=>n+'\n\n'+fs.readFileSync(p,'utf8')).join('\n\n----------\n\n');fs.writeFileSync('store/www/licenses.txt',lic);console.log('store/www ready');
