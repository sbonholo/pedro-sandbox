// Each obstacle lives in its platform's own space: x right, z back (you arrive from +z).
import * as T from 'three';
import {mats,box,cyl,paint,grain,merged,rnd,puffMap} from './art.js';
import {fur,dropFur} from './tex.js';
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t),mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
export const NAMES={hurdle:'Logs! Jump over them.',spin:'Lazy Susan. It turns you around!',mallet:'Mallet! Go when it swings away.',trap:'Mousetrap! Go around it or jump.',orange:'Oranges! Dodge them or bounce on top.',fan:'Fan! Steer into the wind.',paw:'Cat paw! Wait for it to lift, then go.',pin:'Rolling pin! Jump over it.'};
export const SIZE={hurdle:[2.5,6.2],spin:[3.6,3.6],mallet:[3,4.6],trap:[2.9,3.6],orange:[2.9,7.5],fan:[2.5,5.2],paw:[3.3,4.7],pin:[5,5]};
// E: {P, hit(p,x,z,up,stun), push(p,x,z), sfx, puff(p,x,y,z,n,o), shake(v)}
export const MAKE={
 hurdle(p,g,E){const m=mats(),zs=[2.1,-2.3],L=p.hw*2-.25,r=.36;for(const z of zs){const geo=grain(new T.CylinderGeometry(r,r*1.06,L,22,1).toNonIndexed(),[.1,9,.1],2.2),l=mesh(geo,m.bark,g,0,r+.02,z);l.rotation.z=Math.PI/2;l.rotation.x=rnd(6);
    const e=new T.CylinderGeometry(r*.93,r*.93,L+.04,22);mesh(e,m.wood,g,0,r+.02,z).rotation.z=Math.PI/2;
    for(const s of[1,-1])mesh(new T.TorusGeometry(r+.03,.035,8,24).rotateY(Math.PI/2),m.iron,g,s*(L/2-.5),r+.02,z)}
  return{zs,step(){},touch(x,z,y,vy){for(const q of zs){const d=z-q;if(Math.abs(d)<.78&&y<.78){if(vy<-2&&y>.36){E.bounce(p,6.8)}else{const s=Math.sign(d)||1;E.push(p,0,s*(.78-Math.abs(d)),0,s,1.4)}}}}}},
 spin(p,g,E){const m=mats(),at=[];const o={at,w:(Math.random()<.5?-1:1)*(.55+p.d*.45),step(h){p.yaw+=o.w*h;p.dyaw=o.w*h},touch(x,z,y){for(const[a,b,r]of at){const dx=x-a,dz=z-b,d=Math.hypot(dx,dz),R=r+.36;if(d<R&&y<2.1)E.push(p,dx/d*(R-d),dz/d*(R-d),dx/d,dz/d,.4)}}};
  [0,Math.PI].forEach((a,i)=>{const x=Math.cos(a)*2.35,z=Math.sin(a)*2.35,r=.5;at.push([x,z,r]);const pts=[[.01,0],[.46,0],[.5,.06],[.5,.2],[.4,.9],[.36,1.35],[.38,1.5]].map(v=>new T.Vector2(...v));mesh(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(26),32),i?m.pepper:m.china,g,x,0,z);
    mesh(new T.LatheGeometry([[.4,0],[.42,.1],[.36,.34],[.2,.47],[.01,.5]].map(v=>new T.Vector2(...v)),32),m.steel,g,x,1.49,z);for(let k=0;k<5;k++)mesh(new T.CylinderGeometry(.025,.025,.02,8),m.iron,g,x+Math.cos(k*1.257)*.12,1.96,z+Math.sin(k*1.257)*.12)});return o},
 mallet(p,g,E){const m=mats(),A=5.1,H=6.3,ir=[],tb=[],a=new T.Group();
  for(const s of[1,-1]){for(const q of[1,-1]){const l=box(.26,H+.5,.26,0,0,0,'#a98468');l.rotateX(q*.13).translate(s*(p.hw-.2),H/2,q*1.75);tb.push(l);ir.push(cyl(.24,.28,.12,s*(p.hw-.2),.06,q*2.15,8))}ir.push(paint(new T.BoxGeometry(.3,.3,2.3).translate(s*(p.hw-.2),H*.62,0),'#fff'))}
  tb.push(box(p.hw*2+.4,.34,.34,0,H,0,'#a98468'));ir.push(paint(new T.CylinderGeometry(.2,.2,1.1,16).rotateX(Math.PI/2).translate(0,H,0),'#fff'));
  g.add(merged(tb,m.timber),merged(ir,m.iron));a.position.y=H;g.add(a);
  const hd=new T.LatheGeometry([[.01,-.95],[.6,-.95],[.72,-.88],[.74,-.5],[.7,0],[.74,.5],[.72,.88],[.6,.95],[.01,.95]].map(v=>new T.Vector2(...v)),28).rotateZ(Math.PI/2);{const u=hd.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.7+.1,u.getY(i)*.35)}
  mesh(hd,m.pin,a,0,-A,0);for(const s of[1,-1])mesh(new T.TorusGeometry(.735,.05,8,32).rotateY(Math.PI/2),m.steel,a,s*.62,-A,0);
  mesh(grain(new T.CylinderGeometry(.11,.13,A-.4,12).toNonIndexed(),[.1,5,.1]),m.pin,a,0,-A/2,0);
  const o={t:rnd(9),w:2.05+p.d*.45,a:0,step(h){const b=o.a;o.t+=h;o.a=Math.sin(o.t*o.w)*1.12;a.rotation.z=o.a;if(b*o.a<0&&E.near(p))E.sfx('whoosh')},pred:s=>Math.sin((o.t+s)*o.w)*1.12*A,touch(x,z,y){const X=Math.sin(o.a)*A,Y=H-Math.cos(o.a)*A;if(Math.abs(z)<1.02&&Math.abs(x-X)<1.3&&Y-.75<y+2.9&&Y+.7>y){const v=Math.cos(o.t*o.w);E.hit(p,Math.sign(v)*6,Math.sign(z||1)*2.2,5.5,.3)}}};return o},
 trap(p,g,E){const m=mats(),W=1.1,D=1.6,t=new T.Group();g.add(t);t.add(merged([box(W*2,.13,D*2,0,.065,0,'#e8cba4')],m.timber));
  const r=[paint(new T.BoxGeometry(W*2-.3,.01,.18).translate(0,.137,1.3),'#b3262d'),paint(new T.BoxGeometry(W*2-.3,.01,.18).translate(0,.137,-1.3),'#b3262d')];t.add(merged(r,m.paint));
  for(const s of[1,-1]){const c=new T.CatmullRomCurve3(Array.from({length:70},(_,i)=>new T.Vector3(s*(.42+i*.0062),.3+Math.sin(i*.8)*.13,Math.cos(i*.8)*.13)));mesh(new T.TubeGeometry(c,200,.022,6),m.steel,t)}
  mesh(new T.CylinderGeometry(.03,.03,W*2-.1,8).rotateZ(Math.PI/2),m.steel,t,0,.3,0);
  const bar=new T.Group();bar.position.y=.3;t.add(bar);const pts=[[-.95,0,0],[-.95,0,1.2],[-.9,0,1.28],[.9,0,1.28],[.95,0,1.2],[.95,0,0]].map(v=>new T.Vector3(...v)),cp=new T.CurvePath();for(let i=0;i<5;i++)cp.add(new T.LineCurve3(pts[i],pts[i+1]));mesh(new T.TubeGeometry(cp,60,.045,8),m.steel,bar);
  mesh(new T.BoxGeometry(.7,.04,.55),m.iron,t,0,.19,-.72).rotation.x=.12;const w=new T.Shape();w.moveTo(-.26,0);w.lineTo(.26,0);w.lineTo(.26,.3);w.closePath();mesh(new T.ExtrudeGeometry(w,{depth:.22,bevelSize:.02,bevelThickness:.02}),m.butter,t,0,.22,-.82);
  const o={W,D,s:0,t:0,step(h){o.t+=h;if(o.s===1&&o.t>.34){o.s=2;o.t=0;E.sfx('snap');E.shake(p,.25);E.puff(p,0,.3,-1,8,{s:.3});const[x,z,y]=E.at(p);if(Math.abs(x)<W+.2&&Math.abs(z)<D+.2&&y<1.1)E.hit(p,x*.8,2.4,9,.35)}
    if(o.s===2&&o.t>1.6){o.s=3;o.t=0}if(o.s===3&&o.t>.7){o.s=0}
    bar.rotation.x=o.s===2?-Math.PI*cl(o.t/.07,0,1)+Math.sin(o.t*60)*.12*Math.exp(-o.t*7):o.s===3?-Math.PI*(1-ease(cl(o.t/.7,0,1))):o.s===1?-Math.sin(o.t*70)*.05:0},
   touch(x,z,y){if(o.s===0&&Math.abs(x)<W&&Math.abs(z)<D&&y<.35){o.s=1;o.t=0;E.sfx('click')}}};return o},
 orange(p,g,E){const m=mats(),R=.76,B=[],geo=new T.SphereGeometry(R,30,22);let lane=0;for(let i=0;i<4;i++){const b=mesh(geo,m.orange,g);const s=new T.Mesh(new T.SphereGeometry(.09,8,6).scale(1,.35,1),new T.MeshStandardMaterial({color:'#4c6b22',roughness:.9}));s.position.y=R-.01;b.add(s);b.visible=false;B.push({b,on:false,x:0,y:0,z:0,vy:0})}
  const o={B,R,t:rnd(1.2),every:2.2-p.d*.5,v:3.6+p.d*1.4,step(h){o.t+=h;if(o.t>o.every){o.t=0;const f=B.find(q=>!q.on);if(f){let l;do l=Math.floor(rnd(3))-1;while(l===lane);lane=l;Object.assign(f,{on:true,x:l*(p.hw-1.05),y:7.5,z:-p.hd+1.3,vy:0});f.b.visible=true;f.b.rotation.set(rnd(6),rnd(6),0)}}
    for(const q of B){if(!q.on)continue;q.vy-=26*h;q.y+=q.vy*h;const over=q.z<p.hd+.2;if(over&&q.y<R){if(q.vy<-6){if(E.near(p))E.sfx('thud');E.puff(p,q.x,.1,q.z,3,{s:.22})}q.y=R;q.vy=q.vy<-3?-q.vy*.32:0}if(q.y<R+2){q.z+=o.v*h;q.b.rotateOnWorldAxis(AX,o.v*h/R)}q.b.position.set(q.x,q.y,q.z);if(q.y<-14){q.on=false;q.b.visible=false}}},
   touch(x,z,y,vy){for(const q of B){if(!q.on)continue;const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz);if(d<R+.4&&y<q.y+R*.95&&y+2.7>q.y-R){if(E.mighty()){q.on=false;q.b.visible=false;E.splat(p,q.x,q.y,q.z);return}if(vy<-1&&y>q.y+.05){E.bounce(p,9.5);return}E.hit(p,(Math.abs(dx)>.1?Math.sign(dx):1)*3.6,3.2,5,.28);return}}}};return o},
 fan(p,g,E){const m=mats(),s=Math.random()<.5?-1:1,X=s*(p.hw+1.6),Y=1.9,f=new T.Group(),ir=[cyl(.13,.2,3.4,0,-1.8,0,14),paint(new T.BoxGeometry(2,.26,.5).translate(-s*.9,-2.3,0),'#fff')];f.position.set(X,Y,0);g.add(f);f.add(merged(ir,m.iron));
  const cage=new T.Group();cage.rotation.y=Math.PI/2;f.add(cage);for(const z of[-.38,.38]){for(const r of[1.75,1.3,.85,.4])mesh(new T.TorusGeometry(r,r>1.7?.07:.02,8,44),m.steel,cage,0,0,z*(r>1.7?1:.99));for(let i=0;i<8;i++){const b=mesh(new T.CylinderGeometry(.018,.018,3.5,6),m.steel,cage,0,0,z);b.rotation.z=i*Math.PI/8}}
  const bl=new T.Group();cage.add(bl);mesh(new T.SphereGeometry(.26,18,14),m.red,bl);for(let i=0;i<4;i++){const h=new T.Group();h.rotation.z=i*Math.PI/2;bl.add(h);const q=new T.SphereGeometry(1,20,12).scale(.46,.72,.035);const b=mesh(q,m.china,h,.1,.92,0);b.rotation.y=.55}
  const o={s,t:rnd(2),k:0,step(h){o.t+=h;const c=o.t%3.4,on=c<2.1;o.k+=((on?1:0)-o.k)*(1-Math.exp(-5*h));bl.rotation.z+=(2+o.k*24)*h;if(o.k>.5&&E.near(p)&&Math.random()<h*26)E.puff(p,s*p.hw,rnd(.2,2.6),rnd(-3,3),1,{s:.16,v:.3,lx:-s*13,up:.1,life:1.4,a:.5})},
   touch(x,z,y){if(Math.abs(z)<3.6&&y>-1&&y<5)E.wind(p,-s*o.k)}};return o},
 paw(p,g,E){const m=mats(),s=Math.random()<.5?-1:1,r=new T.Group();g.add(r);if(s<0)r.rotation.y=Math.PI;const EL=p.hw+3,LEN=EL+1.2,arm=new T.Group();arm.position.set(EL,.95,0);r.add(arm);const Fs=[];
  const tab=(geo,f)=>{geo=geo.index?geo.toNonIndexed():geo;const q=geo.attributes.position,c=new Float32Array(q.count*3),A=new T.Color('#c9762f'),D=new T.Color('#7d3f17'),W=new T.Color('#f3eadf'),k=new T.Color();for(let i=0;i<q.count;i++){const t=f(q.getX(i),q.getY(i),q.getZ(i));k.copy(A).lerp(D,cl(t[0],0,1)).lerp(W,cl(t[1],0,1)).toArray(c,i*3)}geo.setAttribute('color',new T.BufferAttribute(c,3));return geo};
  const furry=(geo,par,x=0,y=0,z=0)=>{const b=new T.Mesh(geo,FM);b.position.set(x,y,z);b.castShadow=true;par.add(b);const f=fur(geo,'#ffffff',{len:.17,dens:15,n:14,vc:true,droop:.5});f.position.set(x,y,z);par.add(f);Fs.push(f)};
  const st=(v)=>Math.pow(Math.max(0,Math.sin(v*2.6)),2)*1.1;
  // forearm, narrowing to a white mitten
  const fa=new T.LatheGeometry([[.01,-.7],[.8,-.5],[1.08,.1],[1.0,1.6],[.82,3],[.78,LEN-1.6],[.86,LEN-.6],[.5,LEN+.1],[.01,LEN+.2]].map(v=>new T.Vector2(...v)),30,0);const pf=new T.SplineCurve([[.01,-.7],[.85,-.45],[1.08,.4],[.96,1.8],[.8,3.2],[.78,LEN-1.5],[.9,LEN-.4],[.01,LEN+.3]].map(v=>new T.Vector2(...v))).getPoints(40);
  furry(tab(new T.LatheGeometry(pf,30).rotateZ(Math.PI/2),(x,y,z)=>[st(-x+Math.sin(z*3)*.2),(-x-(LEN-2))*1.6]),arm);fa.dispose();
  furry(tab(new T.SphereGeometry(1,30,22).scale(1.15,.72,1.25),()=>[0,1]),arm,-LEN,-.12,0);
  for(let i=0;i<4;i++){const q=(i-1.5)*.6;furry(tab(new T.SphereGeometry(1,20,16).scale(.52,.42,.33),()=>[0,1]),arm,-LEN-.95+Math.abs(i-1.5)*.16,-.25,q);mesh(new T.SphereGeometry(.17,14,10).scale(1.2,.5,.9),BN,arm,-LEN-1.05+Math.abs(i-1.5)*.16,-.66,q);const c=mesh(new T.ConeGeometry(.055,.3,10),m.china,arm,-LEN-1.5+Math.abs(i-1.5)*.16,-.38,q);c.rotation.z=Math.PI/2+.5}
  mesh(new T.SphereGeometry(.42,20,14).scale(1,.4,1.25),BN,arm,-LEN-.05,-.78,0);
  furry(tab(new T.SphereGeometry(1.1,24,18),()=>[.2,0]),r,EL,.95,0);furry(tab(new T.CylinderGeometry(1.05,1.75,24,26,22).translate(0,-12,0),(x,y,z)=>[st(y+Math.sin(z*2+x)*.25),0]),r,EL,.9,0);
  for(let i=0;i<5;i++){const c=new T.Sprite(new T.SpriteMaterial({map:puffMap(),color:'#eef1f8',depthWrite:false,transparent:true,opacity:.85}));c.position.set(EL+Math.cos(i*1.4)*1.8,-10.6-p.y0+rnd(1),Math.sin(i*1.4)*1.8);c.scale.set(6.5,4,1);r.add(c)}
  const o={s,T:3.3-p.d*.5,t:rnd(3),th:1,phase:0,Fs,step(h){const t0=o.t;o.t=(o.t+h)%o.T;const a=o.t,S=o.T-1.35;let th;if(a<S)th=1.02+Math.sin(a*3)*.05+(a>S-.45?ease((a-S+.45)/.45)*.22+Math.sin(a*48)*.025:0);else if(a<S+.13)th=1.24*(1-Math.pow((a-S)/.13,2));else if(a<S+.68)th=0;else th=1.02*ease((a-S-.68)/.67);o.th=th;arm.rotation.z=-th;o.dn=a>S+.02&&a<S+.8;
    if(t0<S+.13&&a>=S+.13&&t0<a){E.shake(p,.3);p.bv-=3;E.sfx(E.near(p)?'slam':'');for(let i=0;i<9;i++)E.puff(p,s*-1.4+rnd(-1.6,1.6),.1,rnd(-1.6,1.6),1,{s:.5,v:3.4})}},
   touch(x,z,y){const X=x*s;if(Math.abs(z)>1.62||X<-1.2-1.75)return;const top=o.th<.02?1.05:null,ht=Math.sin(o.th)*(EL-X)+.4;if(o.th>.02&&o.dn!==false&&o.t>o.T-1.35&&o.t<o.T-1.2&&y<ht+1.1&&y+2.8>ht-.4){E.hit(p,0,(z<0?-1:1)*4.6,4.5,.4,1)}else if(top&&y<top){if(y>.55)E.bounce(p,8);else{const k=Math.sign(z)||1;E.push(p,0,k*(1.62-Math.abs(z)),0,k,.5)}}}};return o}
};
const AX=new T.Vector3(1,0,0),FM=new T.MeshStandardMaterial({vertexColors:true,roughness:1}),BN=new T.MeshPhysicalMaterial({color:'#d98a86',roughness:.55,sheen:.6});
export const drop=o=>{if(o.Fs)o.Fs.forEach(dropFur)};
