import {T,fin,mg} from './scene.js';
const PI=Math.PI;
/* ---- helpers ---- */
export class Kit{constructor(){this.m={}}a(k,...g){(this.m[k]??=[]).push(...g.flat());return this}out(){return Object.entries(this.m).map(([k,g])=>[k,mg(g)])}}
export const at=(g,x,y,z,ry=0)=>{if(ry)g.rotateY(ry);g.translate(x,y,z);return g};
export const lathe=(p,n,col,x=0,y=0,z=0)=>at(fin(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n),col),x,y,z);
export const cone=(r0,r1,h,x,y,z,col,n=16,ry=0)=>at(fin(new T.CylinderGeometry(r0,r1,h,n),col),x,y+h/2,z,ry);
export const ext=(sh,d,col,k=10)=>fin(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:k}),col);
export const ball=(r,x,y,z,col)=>at(fin(new T.IcosahedronGeometry(r,1),col),x,y,z);
/* wall panel w by h with an arch cut in; pointed for the Taj */
export function panel(w,h,aw,ay,d,col,pt=0,y0=0){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);const o=new T.Path(),r=aw/2;o.moveTo(-r,y0);if(pt){o.lineTo(-r,ay);o.quadraticCurveTo(-r,ay+r*.75,0,ay+r*1.35);o.quadraticCurveTo(r,ay+r*.75,r,ay)}else{o.lineTo(-r,ay);o.absarc(0,ay,r,PI,0,true)}o.lineTo(r,y0);s.holes.push(o);return ext(s,d,col)}
export const onion=(r,col,x,y,z,n=28)=>lathe([[0,0],[r*.82,0],[r*.95,r*.22],[r,r*.5],[r*.93,r*.82],[r*.7,r*1.15],[r*.36,r*1.42],[r*.12,r*1.6],[0,r*1.78]],n,col,x,y,z);
