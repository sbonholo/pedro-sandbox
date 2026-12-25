// A test robot that plays the game: walks the route to each goal, shoots what it sees, holds what needs holding.
(()=>{const d=__dm,{G,P,I}=d;let tgt=null,dist=null,tk=0,stuck=0,lx=0,lz=0;d.log={minHp:100,deaths:0,steps:[],t0:performance.now()};
const flood=(tx,tz)=>{const n=d.world.L.nav,{w,h,blk}=n,D=new Uint16Array(w*h).fill(65535),q=new Int32Array(w*h);let cx=Math.floor(tx-n.x0),cz=Math.floor(tz-n.z0);cx=Math.max(0,Math.min(w-1,cx));cz=Math.max(0,Math.min(h-1,cz));let s=cz*w+cx;
 if(blk[s]){let f=0;for(let r=1;r<5&&!f;r++)for(let a=-r;a<=r&&!f;a++)for(let b=-r;b<=r&&!f;b++){const x=cx+a,z=cz+b;if(x>=0&&z>=0&&x<w&&z<h&&!blk[z*w+x]){s=z*w+x;f=1}}}
 let a=0,b=0;q[b++]=s;D[s]=0;while(a<b){const c=q[a++],dd=D[c]+1,x=c%w,z=c/w|0;for(const[ox,oz]of[[-1,0],[1,0],[0,-1],[0,1]]){const X=x+ox,Z=z+oz;if(X<0||Z<0||X>=w||Z>=h)continue;const k=Z*w+X;if(!blk[k]&&D[k]>dd){D[k]=dd;q[b++]=k}}}return D};
const dirTo=()=>{const n=d.world.L.nav,cx=Math.floor(P.x-n.x0),cz=Math.floor(P.z-n.z0);let best=dist[cz*n.w+cx],bx=0,bz=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const X=cx+a,Z=cz+b;if(X<0||Z<0||X>=n.w||Z>=n.h)continue;const v=dist[Z*n.w+X];if(v<best&&(!a||!b||(!n.blk[cz*n.w+X]&&!n.blk[Z*n.w+cx]))){best=v;bx=a;bz=b}}if(!bx&&!bz)return null;return[n.x0+cx+bx+.5-P.x,n.z0+cz+bz+.5-P.z]};
G.bot=()=>{if(d.mode!='play')return;tk++;const L=d.world.L,s=L.steps[G.step];if(!s)return;if(d.log.steps[d.log.steps.length-1]!==G.ch+':'+G.step)d.log.steps.push(G.ch+':'+G.step);d.log.minHp=Math.min(d.log.minHp,P.hp);if(d.log.god&&P.hp<60)P.hp=100;
 I.tx=I.tz=0;I.fire=false;I.useT=false;I.aimTog=false;I.tfar=false;if(P.hp<50&&P.meds)I.heal=true;
 // shoot the nearest walker that is awake and in sight
 let z=null,zd=1e9;for(const q of G.zs){if(q.dead||!q.alert&&q.d>9)continue;if(q.d<zd&&(q.los||q.d<3)){zd=q.d;z=q}}
 const w=d.WP[P.cur];if(z&&w&&zd<(P.cur=='shotgun'?11:30)){const c=d.camera.position,hx=z.head.x-c.x,hy=z.head.y-c.y,hz=z.head.z-c.z,l=Math.hypot(hx,hy,hz);P.yaw=Math.atan2(hx,hz);P.pit=Math.asin(hy/l);I.aimTog=true;I.fire=tk%3==0;if(P.guns[P.cur]==0)I.reload=true;if(zd<1.6)I.shove=true;
  if(P.guns[P.cur]==0&&P.res[w.ammo]==0){for(const k in d.WP)if(P.guns[k]!=null&&(P.guns[k]>0||P.res[d.WP[k].ammo]>0)){I.swap=Object.keys(d.WP).indexOf(k)+1}}if(zd<5){I.tz=-1}return}
 if(z&&!w&&zd<2)I.shove=true;
 let at=s.at;if(s.t=='kill'){let n=null,nd=1e9;for(const q of G.zs)if(q.tag==s.tag&&!q.dead&&q.d<nd){nd=q.d;n=q}at=n?[n.x,n.z]:null}if(s.t=='time')at=[0,90];
 // grab useful things close to the route
 for(const p of L.picks)if(!p.got&&p.g.visible&&!p.story&&Math.hypot(p.x-P.x,p.z-P.z)<9&&(p.kind=='med'||p.kind=='ammo'||P.guns.shotgun!=null&&p.kind=='shells'||P.guns.rifle!=null&&p.kind=='rounds')){at=[p.x,p.z];break}
 if(!at)return;const key=at[0].toFixed(0)+','+at[1].toFixed(0)+','+G.ch;if(key!==tgt||tk%40==0){tgt=key;dist=flood(at[0],at[1])}
 const near=Math.hypot(P.x-at[0],P.z-at[1]);if(s.t=='hold'&&s.at==at&&near<2){I.useT=true;return}
 let v=near<1.6?[at[0]-P.x,at[1]-P.z]:dirTo()||[at[0]-P.x,at[1]-P.z];P.yaw+=(((Math.atan2(v[0],v[1])-P.yaw+Math.PI*3)%(Math.PI*2))-Math.PI)*.35;P.pit*=.9;I.tz=1;I.tfar=tk%200<120;
 if(tk%50==0){if(Math.hypot(P.x-lx,P.z-lz)<.3)stuck++;else stuck=0;lx=P.x;lz=P.z;if(stuck>3){d.log.stuck=(d.log.stuck||0)+1;P.x+=(Math.random()-.5)*2;P.z+=(Math.random()-.5)*2;stuck=0}}}})();
