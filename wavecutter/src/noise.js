import * as THREE from 'three';
const P=new Float32Array(65536);{let s=12345;for(let i=0;i<65536;i++){s=Math.imul(s,1103515245)+12345|0;P[i]=((s>>>8)&0xffff)/65535}}
const hs=(x,z)=>P[(Math.imul(x,374761)+Math.imul(z,668265)^Math.imul(x^z,1274126))&65535];
export function hash(x,z){return hs(x|0,z|0)}
export function vn(x,z){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=hs(i,j),b=hs(i+1,j),c=hs(i,j+1),d=hs(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function ridged(x,z,o){let a=.5,s=0,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(vn(x,z)*2-1);n*=n*w;w=Math.min(1,n*1.6);s+=n*a;a*=.5;const t=x*1.62-z*1.18;z=x*1.18+z*1.62;x=t+7.3}return s}
export function fbm(x,z,o){let a=.5,s=0;for(let i=0;i<o;i++){s+=vn(x,z)*a;a*=.5;x=x*2.03+9.1;z=z*2.03+4.7}return s}
// 3D tiling noise: R soft fbm, G cell noise (cloud billows), B fine fbm
export function noise3D(n=48){
  const d=new Uint8Array(n*n*n*4),r=(()=>{let s=99;return()=>{s=Math.imul(s,1664525)+1013904223|0;return(s>>>8)/16777216}})();
  const lat=[4,8,16].map(c=>{const a=new Float32Array(c*c*c);for(let i=0;i<a.length;i++)a[i]=r();return{c,a}});
  const pts=[4,8].map(c=>{const a=new Float32Array(c*c*c*3);for(let i=0;i<a.length;i++)a[i]=r();return{c,a}});
  const val=({c,a},x,y,z)=>{x*=c;y*=c;z*=c;const i=x|0,j=y|0,k=z|0;let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
    const I=(i+1)%c,J=(j+1)%c*c,K=(k+1)%c*c*c,jj=j*c,kk=k*c*c,l=(p,q,t)=>p+(q-p)*t;
    return l(l(l(a[i+jj+kk],a[I+jj+kk],u),l(a[i+J+kk],a[I+J+kk],u),v),l(l(a[i+jj+K],a[I+jj+K],u),l(a[i+J+K],a[I+J+K],u),v),w)};
  const cell=({c,a},x,y,z)=>{x*=c;y*=c;z*=c;const i=x|0,j=y|0,k=z|0;let m=9;for(let K=-1;K<2;K++)for(let J=-1;J<2;J++)for(let I=-1;I<2;I++){
    const q=((i+I+c)%c+((j+J+c)%c)*c+((k+K+c)%c)*c*c)*3,X=i+I+a[q]-x,Y=j+J+a[q+1]-y,Z=k+K+a[q+2]-z,e=X*X+Y*Y+Z*Z;if(e<m)m=e}return Math.max(0,1-Math.sqrt(m))};
  let o=0;for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,y=j/n,z=k/n,a=val(lat[0],x,y,z),b=val(lat[1],x,y,z),c=val(lat[2],x,y,z);
    d[o++]=255*(a*.55+b*.3+c*.15);d[o++]=255*(cell(pts[0],x,y,z)*.65+cell(pts[1],x,y,z)*.35);d[o++]=255*(b*.45+c*.55);d[o++]=255*c}
  const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;
}
