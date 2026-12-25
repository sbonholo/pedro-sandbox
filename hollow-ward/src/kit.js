// A small kit that builds one mesh out of balls, limbs, boxes and flat pieces, coloured per corner.
// col is [r,g,b], or a function of the finished position that returns one.
import * as THREE from 'three';
const Y=new THREE.Vector3(0,1,0);
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function kit(){const P=[],N=[],C=[],U=[],v=V(),nm=new THREE.Matrix3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),one=V(1,1,1);
 const push=(geo,col)=>{const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;nm.getNormalMatrix(M);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);const c=typeof col=='function'?col(v.x,v.y,v.z):col;C.push(c[0],c[1],c[2]);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0)}
  g.dispose();if(g!==geo)geo.dispose()};
 const rot=r=>r?Q.setFromEuler(E.set(r[0],r[1],r[2],'YXZ')):Q.identity();
 const k={
  ball(c,r,col,seg=16,r3){M.compose(c,rot(r3),r.isVector3?r:V(r,r,r));push(new THREE.SphereGeometry(1,seg,Math.max(6,seg*.7|0)),col);return k},
  limb(a,b,r1,r2,col,seg=8){const d=b.clone().sub(a),l=d.length();Q.setFromUnitVectors(Y,d.clone().normalize());M.compose(a.clone().addScaledVector(d,.5),Q,one);push(new THREE.CylinderGeometry(r2,r1,l,seg,1),col);return k},
  box(c,s,col,r3){M.compose(c,rot(r3),one);push(new THREE.BoxGeometry(s.x,s.y,s.z),col);return k},
  // a flat piece: centre, half-vector along its width, half-vector along its height. uv = [u0,v0,u1,v1]
  quad(c,ux,vy,col,uv=[0,0,1,1]){const n=ux.clone().cross(vy).normalize(),q=[[-1,-1,uv[0],uv[1]],[1,-1,uv[2],uv[1]],[1,1,uv[2],uv[3]],[-1,-1,uv[0],uv[1]],[1,1,uv[2],uv[3]],[-1,1,uv[0],uv[3]]];
   for(const[i,j,a,b]of q){v.copy(c).addScaledVector(ux,i).addScaledVector(vy,j);P.push(v.x,v.y,v.z);const cc=typeof col=='function'?col(v.x,v.y,v.z):col;C.push(cc[0],cc[1],cc[2]);N.push(n.x,n.y,n.z);U.push(a,b)}return k},
  get count(){return P.length/3},
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}};return k}
