// The nurse. A different monster: she hides behind the door of Security and only comes out once you have the key card.
// Body, face and teeth come from the same sculpting script (variant 3). The hair, the uniform and the cap are made here.
import * as THREE from 'three';
import {Monster} from './monster.js';
import {lit} from './level.js';
const rand=(a,b)=>a+Math.random()*(b-a);
// a cloth tube hung on one bone: ys/rs = heights and widths, fold = how deep the folds are
function tube(ys,rs,oy,oz,fold,hem,sq=.72){const N=44,P=[],C=[],I=[];const hm=[...Array(N)].map(()=>rand(-1,.6)*hem);
 ys.forEach((y,j)=>{const t=j/(ys.length-1);for(let i=0;i<=N;i++){const a=i/N*6.2832,f=1+fold*t*(Math.sin(a*9+1)*.6+Math.sin(a*5+j*.4)*.4),r=rs[j]*f,x=Math.sin(a)*r,z=Math.cos(a)*r*sq,yy=y+(j==ys.length-1?hm[i%N]:0);P.push(x,yy-oy,z+oz);
  const n=Math.sin(x*37+yy*11)*Math.sin(yy*29+z*31),dirt=.55+.45*Math.min(1,Math.max(0,(yy-.4)/.9)),front=Math.max(0,Math.cos(a)),bl=front*Math.max(0,1-Math.abs(yy-1.62)/.42)+(n>.55?.35:0)+(yy<.62?.25:0);const k=Math.min(1,Math.max(0,bl*1.5-.55+n*.35));
  C.push((.3*(1-k)+.085*k)*dirt,(.31*(1-k)+.004*k)*dirt,(.27*(1-k)+.003*k)*dirt)}});
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;I.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
function hair(){const P=[],N=[];for(let i=0;i<620;i++){const a=rand(0,6.2832),s=Math.sin(a),c=Math.cos(a),front=c>.45;if(front&&Math.abs(s)<.62&&Math.random()<.72)continue; // thin over the face, so it looks out between the strands
  const h=rand(.0,1),r0=.122*Math.sqrt(1-h*h*.85),l=rand(.45,.95),w=rand(.002,.0048),out=front?.02:rand(.015,.05),cx=rand(-.02,.02),cz=rand(-.02,.02);let px=s*r0,py=.225+.118*h,pz=-.07+c*r0*1.05;
  for(let k=0;k<7;k++){const t=(k+1)/7,R=.128+out*Math.min(1,t*3),nx=k<1?s*R:px+cx*.35+s*.002,nz=k<1?-.07+c*R*1.1:pz+cz*.35,ny=k<1?py-.05-h*.07:py-l/6,wa=w*(1-k/8.5),wb=w*(1-(k+1)/8.5),tx=c,tz=-s;
   P.push(px-tx*wa,py,pz-tz*wa,px+tx*wa,py,pz+tz*wa,nx+tx*wb,ny,nz+tz*wb,px-tx*wa,py,pz-tz*wa,nx+tx*wb,ny,nz+tz*wb,nx-tx*wb,ny,nz-tz*wb);for(let q=0;q<6;q++)N.push(s,.25,c);px=nx;py=ny;pz=nz}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
export class Nurse extends Monster{constructor(bytes,T,glow,size=1){super(bytes,T,glow,3,size);const B=this.b,cloth=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}),{grime:.35,ao:0}),blk=lit(new THREE.MeshStandardMaterial({color:'#070606',roughness:.28,side:THREE.DoubleSide}),{grime:0,ao:0});
 const add=(b,g,m)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;x.frustumCulled=false;b.add(x);return x};
 add(B.chest,tube([1.87,1.82,1.72,1.6,1.46],[.1,.215,.2,.178,.15],1.58,.0,.02,0,.86),cloth);add(B.spine,tube([1.5,1.38,1.2,1.12],[.155,.135,.155,.18],1.3,-.01,.03,0,.86),cloth);
 add(B.hips,tube([1.24,1.1,.95,.8,.64,.46],[.15,.19,.215,.24,.265,.29],1.14,0,.13,.075,.85),cloth);
 add(B.head,hair(),blk);const cap=add(B.head,tube([.4,.355,.3],[.075,.098,.122],0,-.09,.0,0,.8),cloth);cap.rotation.z=.16;cap.position.x=.02;
 this.root.visible=false}}
