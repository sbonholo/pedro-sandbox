export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,l,dt)=>a+(b-a)*(1-Math.exp(-l*dt));
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const angDamp=(a,b,l,dt)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*(1-Math.exp(-l*dt))};
export const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export class Spring{constructor(x=0,k=120,d=12){this.x=x;this.v=0;this.k=k;this.d=d}
 step(t,dt){const n=dt>.02?2:1,h=dt/n;for(let i=0;i<n;i++){this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
