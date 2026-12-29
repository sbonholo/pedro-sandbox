import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const cache={};
const prim=(k,hi)=>cache[k+hi]??=(()=>{let g;const n=hi>0?44:hi<0?9:13;
 if(k==='s')g=new THREE.SphereGeometry(1,n,Math.round(n*.7));
 else if(k==='b')g=new RoundedBoxGeometry(2,2,2,2,.22);
 else if(k==='c')g=new THREE.LatheGeometry([[0,-1],[.9,-1],[.98,-.96],[1,-.88],[1,.88],[.98,.96],[.9,1],[0,1]].map(p=>new THREE.Vector2(...p)),n+4);
 else if(k==='k')g=new THREE.LatheGeometry([[0,-1],[.94,-1],[1,-.93],[.09,.95],[0,1]].map(p=>new THREE.Vector2(...p)),n+4);
 else if(k==='t')g=new THREE.TorusGeometry(1,.38,hi>0?14:8,hi>0?32:hi<0?12:18);
 else if(k==='r')g=new THREE.TorusGeometry(1,.1,8,24);
 else if(k==='h')g=new THREE.SphereGeometry(1,n,Math.round(n*.5),0,Math.PI*2,0,Math.PI/2);
 const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');const i=q;return i})();
const M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();
// part: [shape, colour, x,y,z, sx,sy,sz, rx,ry,rz]   y of 0 is the ground
export function mesh(parts,hi=0){const gs=parts.map(([k,col,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0])=>{const g=prim(k,hi).clone();
  g.applyMatrix4(M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(sx,sy,sz)));C.set(col);const p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const e=1+.1*Math.min(1,Math.max(-1,(p.getY(i)-y)/Math.max(sy,.01)));c[i*3]=C.r*e;c[i*3+1]=C.g*e;c[i*3+2]=C.b*e}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g});return mergeGeometries(gs)}
