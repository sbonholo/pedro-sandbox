/* Pixel-art icons, drawn on a small grid; the dark edge is added around the shape. */
const INK='#14263a';
export function art(w,h,f,o=INK){const g=Array.from({length:h},()=>Array(w).fill(0)),p=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)g[y][x]=c},
 r=(x,y,a,b,c)=>{for(let j=0;j<b;j++)for(let i=0;i<a;i++)p(x+i,y+j,c)},d=(cx,cy,q,c)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x-cx)**2+(y-cy)**2<=q*q)g[y][x]=c},
 l=(x0,y0,x1,y1,c,t=1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=n;i++)r(Math.round(x0+(x1-x0)*i/(n||1)),Math.round(y0+(y1-y0)*i/(n||1)),t,t,c)};
 f({p,r,d,l,g});if(o){const q=g.map(a=>[...a]);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!q[y][x]&&(q[y-1]?.[x]||q[y+1]?.[x]||q[y][x-1]||q[y][x+1]))g[y][x]=o}
 let s='';for(let y=0;y<h;y++)for(let x=0;x<w;){const c=g[y][x];let n=1;while(x+n<w&&g[y][x+n]===c)n++;if(c)s+=`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;x+=n}
 return`<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${s}</svg>`}
/* the rubble dumpster, k from 0 (empty) to 1 (heaped) */
export const dump=k=>art(28,22,({p,r,l})=>{const B='#f07c1d',H='#ffa348',D='#c0560d',n=Math.ceil(k*6);
 /* open top seen a little from above */
 r(3,8,22,2,'#5b2f12');r(4,8,20,1,'#7a431d');
 if(n){const br='#c9503a',b2='#e07a5c',g1='#b9b6ae',g2='#8d8a83',wd='#c98f4e';
  r(5,8,18,2,g2);r(6,8,4,1,g1);r(12,8,4,2,br);r(12,8,4,1,b2);r(18,8,4,1,g1);
  if(n>1){r(7,6,5,2,br);r(7,6,5,1,b2);r(14,6,6,2,g2);r(14,6,5,1,g1)}
  if(n>2){r(10,4,5,2,g2);r(10,4,4,1,g1);r(16,5,4,1,br);r(4,7,3,1,g1);r(21,7,3,1,br)}
  if(n>3){l(17,6,22,1,wd,2);r(12,3,3,1,br)}
  if(n>4){r(8,5,2,1,g1);r(11,2,4,2,br);r(11,2,4,1,b2);r(20,5,3,2,g2);r(20,5,3,1,g1)}
  if(n>5){l(9,5,5,1,'#9aa6ae',1);r(5,5,3,2,g2);r(5,5,3,1,g1)}}
 /* front: sloping ends, ribs, warning band, lifting pins, skids */
 for(let y=10;y<19;y++){const s=Math.floor((y-10)*.5);r(2+s,y,24-2*s,1,y<11?H:y>16?D:B)}
 r(1,10,26,1,H);r(1,11,26,1,D);
 for(const x of[8,14,20]){r(x-1,12,1,6,H);r(x,12,1,6,D)}
 for(let x=5;x<23;x++)for(let y=13;y<16;y++)p(x,y,(x+y)%6<3?'#ffe04a':'#20242a');
 r(1,12,2,2,'#cfd6da');r(25,12,2,2,'#cfd6da');r(7,19,4,1,'#444b52');r(17,19,4,1,'#444b52')});
const tint=(c,f,w=18,h=18)=>art(w,h,f(c),null),cc='currentColor';
export const IC={
 coin:art(16,16,({d,r,p})=>{d(7.5,7.5,6.4,'#d98f0c');d(7.2,7.2,5.8,'#ffc42e');d(7.5,7.5,4.3,'#e9a013');d(7.7,7.7,3.7,'#ffd04a');r(7,5,2,6,'#b87208');r(6,5,1,1,'#b87208');r(6,10,4,1,'#b87208');r(4,3,3,1,'#fff3b8');r(3,4,1,3,'#fff3b8')}),
 skip:dump(.7),
 slow:art(20,20,({r,l,p})=>{r(5,4,3,14,'#ffc42e');for(let y=5;y<18;y+=3){p(5,y,'#b87208');p(6,y+1,'#b87208');p(7,y+2,'#b87208')}r(1,4,18,2,'#ffc42e');for(let x=2;x<18;x+=2)p(x,5,'#b87208');r(1,6,3,3,'#8d99a1');r(1,6,3,1,'#b9c4ca');l(6,1,6,3,'#ffc42e');r(8,6,3,3,'#8fd3ea');r(8,6,1,3,'#d8f3fb');r(15,6,1,4,'#4a555d');r(13,10,5,4,'#c9503a');r(13,10,5,1,'#e88a6c');r(3,18,7,1,'#8d99a1')}),
 fix:art(20,20,({r,l,p,d})=>{l(4,14,11,7,'#c98f4e',3);l(4,14,11,7,'#e6b272',1);r(9,3,3,3,'#8d99a1');l(10,3,15,8,'#8d99a1',4);l(10,3,15,8,'#cdd7dc',2);r(3,15,3,2,'#8a5a28')}),
 crew:art(20,18,({r,d,p,g})=>{d(9.5,10.5,7.6,'#ffc42e');for(let y=11;y<18;y++)g[y].fill(0);r(8,2,3,9,'#ffe07a');r(4,5,2,4,'#ffe9a4');r(14,6,2,5,'#e39d12');r(2,10,16,1,'#e39d12');r(1,12,18,2,'#ffc42e');r(1,13,18,1,'#d98f0c');r(2,11,16,1,'#f0ad1c')}),
 /* a true five-pointed star, the same on both sides */
 star:art(31,31,({p})=>{const V=[...Array(10)].map((_,i)=>{const a=i*Math.PI/5,r=i%2?6.5:14.4;return[15+Math.sin(a)*r,16-Math.cos(a)*r]}),q=(x,y)=>{let s=false;for(let i=0,j=9;i<10;j=i++){const[a,b]=V[i],[c,d]=V[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)s=!s}return s};for(let y=0;y<31;y++)for(let x=0;x<=15;x++)if(q(x+1e-3,y+1e-3))for(const k of[x,30-x])p(k,y,y<11?'#ffdc6b':y<20?'#ffc42e':'#f0a500');for(const[x,y]of[[14,6],[14,7],[13,9],[13,10],[12,12]])p(x,y,'#fff3b8')}),
 world:art(20,20,({d,r,p})=>{d(9.5,9.5,8,'#2f86c4');d(8.6,8.6,6.6,'#4aa7dd');r(5,4,5,3,'#6bbf59');r(4,6,4,3,'#6bbf59');r(6,9,2,2,'#4f9f43');r(8,11,3,4,'#6bbf59');r(9,14,1,2,'#4f9f43');r(12,5,4,4,'#6bbf59');r(13,9,3,2,'#4f9f43');r(4,3,2,1,'#c8ecfa');r(3,4,1,2,'#c8ecfa')}),
 shop:art(20,20,({r,l,d,p})=>{r(1,3,3,1,'#6a7780');r(4,4,1,8,'#6a7780');r(5,5,13,7,'#e2452b');r(5,5,13,1,'#ff8468');for(let x=7;x<17;x+=3)r(x,6,1,5,'#a92c18');r(5,8,13,1,'#a92c18');r(16,10,2,2,0);r(4,13,13,1,'#6a7780');r(6,15,2,2,'#39444c');r(14,15,2,2,'#39444c')}),
 rank:art(20,20,({r,p})=>{r(5,2,10,2,'#ffe07a');r(5,4,10,5,'#ffc42e');r(6,9,8,2,'#ffc42e');r(8,11,4,1,'#e39d12');r(2,3,3,1,'#e39d12');r(2,4,1,3,'#e39d12');r(3,7,2,1,'#e39d12');r(15,3,3,1,'#e39d12');r(17,4,1,3,'#e39d12');r(15,7,2,1,'#e39d12');r(12,3,2,6,'#e39d12');r(6,4,1,4,'#fff3b8');r(9,12,2,2,'#d98f0c');r(6,14,8,3,'#8a5a28');r(6,14,8,1,'#b57c3e')}),
 snd1:art(22,18,({r,p})=>{r(2,6,4,6,'#6a7780');r(2,6,4,1,'#9fb0ba');for(let i=0;i<5;i++)r(6+i,5-i,1,8+i*2,i>2?'#aebcc4':'#8b99a2');for(const[x,a,b]of[[14,7,4],[17,4,10]]){r(x,a,2,b,'#2fa36b');p(x-1,a-1,'#2fa36b');p(x-1,a+b,'#2fa36b')}}),
 mus1:art(20,18,({r,l,d})=>{for(const[c,o]of[['#14263a',1],['#2fa36b',0]]){r(7-o,1-o,11+o*2,3+o*2,c);r(7-o,2-o,2+o*2,12+o*2,c);r(16-o,2-o,2+o*2,10+o*2,c);r(4-o,13-o,5+o*2,3+o*2,c);r(13-o,11-o,5+o*2,3+o*2,c)}}),
 mus0:art(20,18,({r,l,d})=>{for(const[c,o]of[['#14263a',1],['#8b99a2',0]]){r(7-o,1-o,11+o*2,3+o*2,c);r(7-o,2-o,2+o*2,12+o*2,c);r(16-o,2-o,2+o*2,10+o*2,c);r(4-o,13-o,5+o*2,3+o*2,c);r(13-o,11-o,5+o*2,3+o*2,c)}l(4,2,16,15,'#e2452b',2);l(16,2,4,15,'#e2452b',2)}),
 snd0:art(22,18,({r,l})=>{r(2,6,4,6,'#6a7780');r(2,6,4,1,'#9fb0ba');for(let i=0;i<5;i++)r(6+i,5-i,1,8+i*2,i>2?'#aebcc4':'#8b99a2');l(13,5,18,10,'#e2452b',2);l(18,5,13,10,'#e2452b',2)}),
 home:art(20,20,({r,l,p})=>{r(4,9,12,8,'#ffe9c4');r(4,16,12,1,'#d9b98a');for(let i=0;i<8;i++)r(9-i,2+i,2+2*i,1,i<2?'#ff8468':'#d9472f');r(8,12,4,5,'#8a5a28');r(13,11,2,2,'#4aa7dd');r(5,11,2,2,'#4aa7dd')}),
 lens:art(18,18,({r,d})=>{d(7.5,7.5,6.2,INK);d(7.5,7.5,4.6,'#bfe4f2');r(5,4,3,2,'#ffffff');r(7,5,1,5,INK);r(5,7,5,1,INK);for(let i=0;i<5;i++)r(11+i,11+i,3,3,INK);for(let i=0;i<4;i++)r(12+i,12+i,1,1,'#c08a4e')}),
 lock:art(18,18,({r})=>{r(5,2,8,2,'#cdd7dc');r(5,3,2,6,'#8d99a1');r(11,3,2,6,'#8d99a1');r(3,8,12,8,'#ffc42e');r(3,8,12,1,'#ffe07a');r(3,15,12,1,'#d98f0c');r(8,10,2,3,INK)}),
 again:art(20,20,({d,r,g})=>{d(9.5,10.5,7.2,'#2f86c4');d(9.5,10.5,4,0);r(1,3,8,7,0);for(let i=0;i<5;i++)r(9-i,1+i>6?6:2+i,1,1,0);for(let i=0;i<5;i++)r(8-i,5-(4-i),1,9-2*i,'#2f86c4')}),
 help:art(18,20,({r})=>{const c='#2f86c4',h='#7cc4ea';r(5,2,8,3,c);r(5,2,8,1,h);r(3,4,3,4,c);r(11,4,3,5,c);r(9,8,4,3,c);r(8,10,3,3,c);r(8,15,3,3,c);r(8,15,3,1,h)}),
 fresh:art(20,20,({r,l})=>{r(5,2,10,15,'#ffffff');r(5,16,10,1,'#c9d6de');r(8,8,4,1,'#2fa36b');r(9,6,2,7,'#2fa36b');r(6,9,8,2,'#2fa36b');r(9,6,2,1,'#7fdcae')}),
 play:tint(cc,c=>({r})=>{for(let i=0;i<7;i++)r(4+i*1.5|0,2+i,2,14-2*i,c)},16,18),
 x:tint(cc,c=>({l})=>{l(3,3,11,11,c,3);l(11,3,3,11,c,3)},17,17),
 pause:tint(cc,c=>({r})=>{r(2,2,5,14,c);r(10,2,5,14,c)},17,18),
 left:tint(cc,c=>({r})=>{for(let i=0;i<7;i++){r(3+i,8-i,3,1,c);r(3+i,8+i,3,1,c)}},16,17),
 right:tint(cc,c=>({r})=>{for(let i=0;i<7;i++){r(10-i,8-i,3,1,c);r(10-i,8+i,3,1,c)}},16,17),
 rot:tint(cc,c=>({d,r})=>{d(10,11,8,c);d(10,11,5.4,0);r(11,2,9,9,0);for(let i=0;i<6;i++)r(11+i,0+i,1,11-2*i,c)},21,20),
 down:tint(cc,c=>({r})=>{r(8,1,3,7,c);for(let i=0;i<5;i++)r(4+i,8+i,11-2*i,1,c);r(2,15,15,2,c)},19,18)};
