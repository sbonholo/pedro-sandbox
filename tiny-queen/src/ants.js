import * as T from 'three';
import {part,merge,M,rim,patch,time,C} from './world.js';
export const MAX=230;
export function antGeo(){const S=new T.SphereGeometry(1,14,10),s=new T.SphereGeometry(1,8,6),a=[];const tag=(k,h=[0,0,0],p=0)=>(g,n)=>{const A=new Float32Array(n),H=new Float32Array(n*3),P=new Float32Array(n);A.fill(k);P.fill(p);for(let i=0;i<n;i++)H.set(h,i*3);g.setAttribute('aK',new T.BufferAttribute(A,1));g.setAttribute('aH',new T.BufferAttribute(H,3));g.setAttribute('aP',new T.BufferAttribute(P,1))};
 const c='#fff',d='#b9a3a0',b0=tag(0);
 a.push(part(S,c,M(0,.27,0,.13,.12,.15),b0),part(S,c,M(0,.32,-.27,.19,.175,.24),b0),part(S,d,M(0,.33,-.3,.194,.165,.09),b0),part(S,c,M(0,.4,.2,.215,.195,.19),b0));
 for(const x of [-1,1]){a.push(part(S,'#fff',M(x*.1,.42,.335,.075,.09,.045,0,x*.4),tag(3)),part(S,'#120812',M(x*.103,.415,.36,.055,.07,.035,0,x*.4),tag(3)),part(s,'#fff',M(x*.103-.02,.45,.392,.02,.022,.01),tag(3)));
  const h=[x*.08,.55,.24];a.push(part(new T.CapsuleGeometry(.014,.17,2,6),d,M(x*.12,.64,.27,1,1,1,.3,0,-x*.4),tag(2,h,x)),part(s,c,M(x*.165,.735,.305,.034),tag(2,h,x)));
  for(let r=0;r<3;r++){const hz=[.09,0,-.09][r],fz=[.27,.0,-.25][r],hp=[x*.09,.23,hz],ph=((r+(x>0?1:0))%2)*Math.PI;const kn=new T.Vector3(x*.25,.31,(hz+fz)/2),hi=new T.Vector3(...hp),ft=new T.Vector3(x*.36,.02,fz);const seg=(p,q,w)=>{const g=new T.CylinderGeometry(w*.75,w,p.distanceTo(q),6);const Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize());g.applyMatrix4(new T.Matrix4().compose(p.clone().add(q).multiplyScalar(.5),Q,new T.Vector3(1,1,1)));return g};a.push(part(seg(hi,kn,.028),d,null,tag(1,hp,ph)),part(seg(kn,ft,.022),d,null,tag(1,hp,ph)))}}
 return merge(a)}
const vd='attribute float aK,aP;attribute vec3 aH;attribute vec2 iA;uniform float uT;varying float vK;';
const vb=`vK=aK;if(aK>.5&&aK<1.5){vec3 p=transformed-aH;float s=sin(iA.x+aP)*.5*iA.y,l=max(0.,cos(iA.x+aP))*.5*iA.y*sign(p.x+.0001);float c1=cos(s),s1=sin(s);p.xz=mat2(c1,s1,-s1,c1)*p.xz;float c2=cos(l),s2=sin(l);p.xy=mat2(c2,s2,-s2,c2)*p.xy;transformed=p+aH;}
 else{if(aK>1.5&&aK<2.5){vec3 p=transformed-aH;float r=sin(uT*6.+iA.x*.5+aP)*.22-iA.y*.25;float c=cos(r),s=sin(r);p.yz=mat2(c,s,-s,c)*p.yz;transformed=p+aH;}transformed.y+=abs(sin(iA.x))*.035*iA.y;transformed.x+=sin(iA.x)*.02*iA.y;}`;
export class AntSwarm{constructor(scene){const g=antGeo();this.a=new T.InstancedBufferAttribute(new Float32Array(MAX*2),2).setUsage(T.DynamicDrawUsage);g.setAttribute('iA',this.a);
  const m=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.32,envMapIntensity:.9}),'ant',{vd,vb,u:{uT:time},fd:'varying float vK;',fo:rim('.5,.27,.12',2.5)});
  // eyes keep their own colour (ignore instance tint)
  const ob=m.onBeforeCompile;m.onBeforeCompile=s=>{ob(s);s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nif(aK>2.5)vColor=color;')};
  this.m=new T.InstancedMesh(g,m,MAX);this.m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.m.castShadow=this.m.receiveShadow=true;this.m.frustumCulled=false;this.m.customDepthMaterial=patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),'antd',{vd,vb,u:{uT:time}});for(let i=0;i<MAX;i++)this.m.setColorAt(i,C('#fff'));this.m.count=0;scene.add(this.m);this.O=new T.Object3D();this.O.rotation.order='YXZ'}
 draw(list){const O=this.O,m=this.m;m.count=list.length;for(let i=0;i<list.length;i++){const a=list[i];O.position.set(a.x,a.y,a.z);O.rotation.set(-a.pitch,a.yaw,a.roll||0);const s=Math.max(.001,a.s),q=a.sq||1;O.scale.set(s/Math.sqrt(q),s*q,s/Math.sqrt(q));O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,a.col);this.a.setXY(i,a.ph,a.amp)}m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;this.a.needsUpdate=true}}
