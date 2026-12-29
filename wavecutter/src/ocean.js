// Ocean wave spectrum: a JONSWAP-style wind spectrum turned into real waves by an inverse FFT every frame.
import * as THREE from 'three';
const N=64, L=210, G=9.81;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export class Ocean{
  constructor(){
    const r=rng(77),n2=N*N;
    this.N=N;this.L=L;
    this.h0=new Float32Array(n2*2);this.w=new Float32Array(n2);this.kx=new Float32Array(n2);this.kz=new Float32Array(n2);
    this.a=new Float32Array(n2*2);this.b=new Float32Array(n2*2);this.tmp=new Float32Array(N*2);
    this.h=new Float32Array(n2);this.dx=new Float32Array(n2);this.dz=new Float32Array(n2);
    const wind=13,wd=[.35,-.94],wp=.855*G/wind;
    let sum=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const q=j*N+i,kx=2*Math.PI*(i<N/2?i:i-N)/L,kz=2*Math.PI*(j<N/2?j:j-N)/L,k=Math.hypot(kx,kz);
      this.kx[q]=kx;this.kz[q]=kz;const w=Math.sqrt(G*k);this.w[q]=w;
      if(k<1e-6||i===N/2||j===N/2)continue;
      const sg=w<=wp?.07:.09,gm=Math.pow(3.3,Math.exp(-((w-wp)**2)/(2*sg*sg*wp*wp)));
      const S=Math.exp(-1.25*Math.pow(wp/w,4))/Math.pow(w,5)*gm;          // JONSWAP S(w)
      const c=(kx*wd[0]+kz*wd[1])/k,D=(c>0?1:.12)*c*c;                     // direction spread
      const P=S*D*(.5*Math.sqrt(G/k))/k;
      const amp=Math.sqrt(P),u=Math.sqrt(-2*Math.log(r()+1e-9)),v=2*Math.PI*r();
      this.h0[q*2]=amp*u*Math.cos(v);this.h0[q*2+1]=amp*u*Math.sin(v);sum+=2*amp*amp*u*u;
    }
    const s=.8/Math.sqrt(sum);for(let i=0;i<n2*2;i++)this.h0[i]*=s;
    this.A=new Uint16Array(n2*4);this.B=new Uint16Array(n2*4);
    const mk=d=>{const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
    this.dispTex=mk(this.A);this.slopeTex=mk(this.B);
    this.rev=new Uint8Array(N);for(let i=0;i<N;i++){let x=i,y=0;for(let b=0;b<6;b++){y=y<<1|x&1;x>>=1}this.rev[i]=y}
    this.cos=new Float32Array(N/2);this.sin=new Float32Array(N/2);for(let i=0;i<N/2;i++){this.cos[i]=Math.cos(2*Math.PI*i/N);this.sin[i]=Math.sin(2*Math.PI*i/N)}
    this.update(0);
  }
  line(d,o,st){
    const t=this.tmp,R=this.rev;
    for(let i=0;i<N;i++){const q=(o+R[i]*st)*2;t[i*2]=d[q];t[i*2+1]=d[q+1]}
    for(let s=1;s<N;s<<=1){const step=N/2/s;for(let k=0;k<N;k+=s<<1)for(let j=0;j<s;j++){
      const c=this.cos[j*step],n=this.sin[j*step],p=(k+j)*2,q=(k+j+s)*2,re=t[q]*c-t[q+1]*n,im=t[q]*n+t[q+1]*c;
      t[q]=t[p]-re;t[q+1]=t[p+1]-im;t[p]+=re;t[p+1]+=im}}
    for(let i=0;i<N;i++){const q=(o+i*st)*2;d[q]=t[i*2];d[q+1]=t[i*2+1]}
  }
  ifft(d){for(let j=0;j<N;j++)this.line(d,j*N,1);for(let i=0;i<N;i++)this.line(d,i,N)}
  update(t){
    const{h0,a,b,h,dx,dz}=this;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const q=j*N+i,m=((N-j)%N)*N+(N-i)%N,c=Math.cos(this.w[q]*t),s=Math.sin(this.w[q]*t);
      const re=h0[q*2]*c-h0[q*2+1]*s+h0[m*2]*c-h0[m*2+1]*s, im=h0[q*2]*s+h0[q*2+1]*c-h0[m*2]*s-h0[m*2+1]*c;
      const k=Math.hypot(this.kx[q],this.kz[q])||1,ux=this.kx[q]/k,uz=this.kz[q]/k;
      // h + i*Dx packed in one transform, Dz in the other ; D = -i k/|k| h
      const xr=im*ux,xi=-re*ux; a[q*2]=re-xi;a[q*2+1]=im+xr; b[q*2]=im*uz;b[q*2+1]=-re*uz;
    }
    this.ifft(a);this.ifft(b);
    for(let q=0;q<N*N;q++){h[q]=a[q*2];dx[q]=-a[q*2+1]*.9;dz[q]=-b[q*2]*.9}
    const e=L/N,H=THREE.DataUtils.toHalfFloat;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const q=j*N+i,l=j*N+(i+N-1)%N,r=j*N+(i+1)%N,u=((j+N-1)%N)*N+i,d=((j+1)%N)*N+i;
      const sx=(h[r]-h[l])/(2*e),sz=(h[d]-h[u])/(2*e);
      const J=(1+(dx[r]-dx[l])/(2*e))*(1+(dz[d]-dz[u])/(2*e))-(dx[d]-dx[u])*(dz[r]-dz[l])/(4*e*e);
      this.A[q*4]=H(dx[q]);this.A[q*4+1]=H(h[q]);this.A[q*4+2]=H(dz[q]);this.A[q*4+3]=H(J);
      this.B[q*4]=H(sx);this.B[q*4+1]=H(sz);this.B[q*4+2]=H(h[q]);this.B[q*4+3]=15360;
    }
    this.dispTex.needsUpdate=this.slopeTex.needsUpdate=true;
  }
  height(x,z){
    let u=x/L*N-.5,v=z/L*N-.5;const i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;
    const w=k=>((k%N)+N)%N,i0=w(i),i1=w(i+1),j0=w(j)*N,j1=w(j+1)*N,h=this.h;
    return (h[j0+i0]*(1-u)+h[j0+i1]*u)*(1-v)+(h[j1+i0]*(1-u)+h[j1+i1]*u)*v;
  }
}
