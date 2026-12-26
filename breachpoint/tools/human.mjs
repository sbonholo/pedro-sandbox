// Loads the MakeHuman base body (CC0, see tools/mh/LICENSE.ASSETS.md), gives it a fit male build, turns it to face -z,
// scales it to 1.77 m and reduces its 163-bone rig to the 17 bones the game animates.
import fs from 'fs';
const D=new URL('./mh/',import.meta.url);const rd=f=>fs.readFileSync(new URL(f,D));
export const OUR=['hips','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR'];
export function loadHuman({muscle=.45,ideal=.5,race=[1/3,1/3,1/3],height=1.77}={}){
 const txt=rd('base.obj').toString('utf8').split('\n'),V=[],F=[],FG=[];let g='';
 for(const l of txt){if(l[0]=='v'&&l[1]==' '){const a=l.split(' ');V.push(+a[1],+a[2],+a[3])}else if(l[0]=='g')g=l.slice(2).trim();else if(l[0]=='f'&&l[1]==' '){F.push(l.slice(2).trim().split(' ').map(s=>parseInt(s)-1));FG.push(g)}}
 const NV=V.length/3,P=new Float64Array(V),tb=rd('targets-male.bin'),T=new Int16Array(tb.buffer,tb.byteOffset,tb.length/2),names=rd('targets-male.txt').toString().trim().split('\n');
 const add=(name,w)=>{const k=names.indexOf(name);if(k<0)throw new Error('no target '+name);if(!w)return;const o=k*NV*3;for(let i=0;i<NV*3;i++)P[i]+=T[o+i]*w/1000};
 add('caucasian-male-young',race[0]);add('african-male-young',race[1]);add('asian-male-young',race[2]);add('universal-male-young-maxmuscle-averageweight',muscle);
 add('proportions/male-young-averagemuscle-averageweight-idealproportions',ideal*(1-muscle));add('proportions/male-young-maxmuscle-averageweight-idealproportions',ideal*muscle);
 // which vertices belong to the body itself
 const body=new Uint8Array(NV),eye=new Uint8Array(NV);F.forEach((f,i)=>{if(FG[i]=='body')for(const v of f)body[v]=1;else if(FG[i]=='helper-l-eye'||FG[i]=='helper-r-eye')for(const v of f)eye[v]=1});
 let y0=1e9,y1=-1e9;for(let i=0;i<NV;i++)if(body[i]){y0=Math.min(y0,P[i*3+1]);y1=Math.max(y1,P[i*3+1])}const s=height/(y1-y0);
 for(let i=0;i<NV;i++){P[i*3]=-P[i*3]*s;P[i*3+1]=(P[i*3+1]-y0)*s;P[i*3+2]=-P[i*3+2]*s}   // turn round to face -z, feet on the floor, metres
 const sk=JSON.parse(rd('default.mhskel')),J={};for(const k in sk.joints){const a=sk.joints[k];let x=0,y=0,z=0;for(const v of a){x+=P[v*3];y+=P[v*3+1];z+=P[v*3+2]}J[k]=[x/a.length,y/a.length,z/a.length]}
 const head=n=>J[sk.bones[n].head],tail=n=>J[sk.bones[n].tail];
 // their bone -> ours
 const map={};const kids={};for(const n in sk.bones)(kids[sk.bones[n].parent]=kids[sk.bones[n].parent]||[]).push(n);const all=(n,o)=>{map[n]=[[o,1]];for(const k of kids[n]||[])all(k,o)};
 for(const n of['root','pelvis.L','pelvis.R','spine05'])map[n]=[[0,1]];for(const n of['spine04','spine03'])map[n]=[[1,1]];for(const n of['spine02','spine01','clavicle.L','clavicle.R','breast.L','breast.R'])map[n]=[[2,1]];
 for(const n of['neck01','neck02','neck03'])map[n]=[[3,1]];all('head',4);
 for(const[S,a,f,h,l,sh,ft]of[['L',5,6,7,11,12,13],['R',8,9,10,14,15,16]]){map['shoulder01.'+S]=[[2,.55],[a,.45]];map['upperarm01.'+S]=map['upperarm02.'+S]=[[a,1]];map['lowerarm01.'+S]=map['lowerarm02.'+S]=[[f,1]];all('wrist.'+S,h);
  map['upperleg01.'+S]=map['upperleg02.'+S]=[[l,1]];map['lowerleg01.'+S]=map['lowerleg02.'+S]=[[sh,1]];all('foot.'+S,ft)}
 const W=Array.from({length:NV},()=>new Float32Array(17)),mw=JSON.parse(rd('default_weights.mhw')).weights,MW={};
 for(const b in mw){if(!map[b])throw new Error('unmapped bone '+b);MW[b]=mw[b];for(const[v,w]of mw[b])for(const[o,k]of map[b])W[v][o]+=w*k}
 for(const w of W){let t=0;for(const x of w)t+=x;if(t>0)for(let i=0;i<17;i++)w[i]/=t}
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],hipL=head('upperleg01.L'),hipR=head('upperleg01.R'),hc=mid(hipL,hipR);
 const R={hips:[0,hc[1]+.04,hc[2]],spine:head('spine04'),chest:head('spine02'),neck:head('neck01'),head:head('head'),
  armL:head('upperarm01.L'),foreL:head('lowerarm01.L'),handL:head('wrist.L'),armR:head('upperarm01.R'),foreR:head('lowerarm01.R'),handR:head('wrist.R'),
  legL:hipL,shinL:head('lowerleg01.L'),footL:head('foot.L'),legR:hipR,shinR:head('lowerleg01.R'),footR:head('foot.R')};
 for(const k of['spine','chest','neck','head'])R[k]=[0,R[k][1],R[k][2]];for(const k in R)R[k]=R[k].slice();
 return{NV,P,F,FG,body,eye,W,J,R,sk,MW,head,tail,scale:s}}
if((process.argv[1]||'').endsWith('human.mjs')){const H=loadHuman();const f=a=>a.map(v=>v.toFixed(3)).join(', ');for(const k of OUR)console.log(k.padEnd(6),f(H.R[k]));
 let n=0,bx=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(let i=0;i<H.NV;i++)if(H.body[i]){n++;for(let k=0;k<3;k++){bx[k*2]=Math.min(bx[k*2],H.P[i*3+k]);bx[k*2+1]=Math.max(bx[k*2+1],H.P[i*3+k])}}console.log('body verts',n,'box',f(bx),'faces',H.FG.filter(g=>g=='body').length);
 console.log('fingers',f(H.head('finger3-1.R')),'|',f(H.head('finger3-2.R')),'| toe',f(H.tail('foot.R')),'| head top',f(H.tail('head')),'| eyeL',f(H.J['oculi01.L____head']||[0,0,0]));console.log(Object.keys(H.sk.bones).filter(n=>/finger/.test(n)&&/R$/.test(n)).join(' '))}
