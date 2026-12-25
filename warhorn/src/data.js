import {unzlibSync} from 'fflate';
import * as THREE from 'three';
export let H,CL={};let buf;
export function b64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
export function loadData(s){const u=unzlibSync(b64(s));buf=u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);const n=new Uint32Array(buf,0,1)[0];H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));const o=4+n;
 for(const k in H.clip){const c=H.clip[k],q=new Int16Array(buf,o+c.q,c.n*84),f=new Float32Array(c.n*84);for(let i=0;i<f.length;i++)f[i]=q[i]/32767;CL[k]={...c,q:f,h:new Float32Array(buf.slice(o+c.h,o+c.h+c.n*12)),dur:c.n/30}}
 H.off=o}
export function geo(k){const m=H.mesh[k],o=H.off,g=new THREE.InstancedBufferGeometry(),A=(n,C,at,s,no)=>g.setAttribute(n,new THREE.BufferAttribute(new C(buf,o+m[at],m.n*s),s,no));
 A('position',Int16Array,'p',4,false);A('normal',Int8Array,'nr',4,true);A('uv0',Int16Array,'uv',2,false);A('col',Uint8Array,'c',4,true);A('wt',Uint8Array,'w',4,true);A('bn',Uint8Array,'b',4,false);A('mt',Uint8Array,'m',4,false);
 g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf,o+m.ix,m.i),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e6);return g}
export function img(b){return new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error('picture failed to load'));i.src='data:image/webp;base64,'+b})}
