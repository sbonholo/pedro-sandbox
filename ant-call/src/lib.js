import * as THREE from 'three';
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const TAU=Math.PI*2;
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function noise3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const a=lerp(lerp(h3(i,j,k),h3(i+1,j,k),u),lerp(h3(i,j+1,k),h3(i+1,j+1,k),u),v),b=lerp(lerp(h3(i,j,k+1),h3(i+1,j,k+1),u),lerp(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v);return lerp(a,b,w)*2-1}
export function fbm(x,y,z,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise3(x,y,z);x=x*2.03+7.1;y=y*2.03+3.3;z=z*2.03+1.7;a*=.5}return s}
// sdf
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const k0=Math.hypot(x/rx,y/ry,z/rz),k1=Math.hypot(x/(rx*rx),y/(ry*ry),z/(rz*rz));return k1<1e-6?-Math.min(rx,ry,rz):k0*(k0-1)/k1};
export const cap=(x,y,z,a,b,r1,r2)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t)};
export function nets(f,lo,hi,h){
 const nx=Math.ceil((hi[0]-lo[0])/h)+1,ny=Math.ceil((hi[1]-lo[1])/h)+1,nz=Math.ceil((hi[2]-lo[2])/h)+1,F=new Float32Array(nx*ny*nz);
 let q=0;for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[q++]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],X=1,Y=nx,Z=nx*ny,C=[0,X,Y,X+Y,Z,X+Z,Y+Z,X+Y+Z],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=i+j*Y+k*Z;let m=0;for(let c=0;c<8;c++)if(F[o+C[c]]<0)m|=1<<c;if(m===0||m===255)continue;
  let x=0,y=0,z=0,n=0;for(const[a,b]of E){const A=m>>a&1,B=m>>b&1;if(A===B)continue;const fa=F[o+C[a]],t=fa/(fa-F[o+C[b]]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);n++}
  id[o]=P.length/3;P.push(lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(k+z/n)*h)}
 const quad=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=i+j*Y+k*Z,s=F[o]<0;
  if(s!==F[o+X]<0)quad(id[o-Y-Z],id[o-Z],id[o],id[o-Y],s);
  if(s!==F[o+Y]<0)quad(id[o-X-Z],id[o-X],id[o],id[o-Z],s);
  if(s!==F[o+Z]<0)quad(id[o-X-Y],id[o-Y],id[o],id[o-X],s)}
 const N=new Float32Array(P.length),e=h*.35;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const l=Math.hypot(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l}
 return{P,N,I}}
export function geoFrom({P,N,I},col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
 if(col){const C=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const c=col(P[i],P[i+1],P[i+2],N[i],N[i+1],N[i+2]);C[i]=c[0];C[i+1]=c[1];C[i+2]=c[2]}g.setAttribute('color',new THREE.BufferAttribute(C,3))}return g}
export const NOISE_GLSL=`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// Sun light broken up by the tree canopy, applied to every lit material
export const SUN=new THREE.Vector3(-.5,.7,-.52).normalize();
export function patchDapple(){
 const C=THREE.ShaderChunk;
 C.lights_pars_begin+=`
float dh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}
float dapple(vec3 w){vec2 p=w.xz-w.y*vec2(${(SUN.x/SUN.y).toFixed(4)},${(SUN.z/SUN.y).toFixed(4)});float n=dn(p*.085+3.)*.62+dn(p*.23)*.38;return mix(.16,1.,smoothstep(.36,.58,n));}
vec3 wpos(vec3 v){return cameraPosition+(-v)*mat3(viewMatrix);}
`;
 C.lights_fragment_begin=C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n directLight.color*=dapple(wpos(vViewPosition));');
}
