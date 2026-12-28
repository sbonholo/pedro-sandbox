import * as T from 'three';
import {P,merge,blob,glowTex} from './world.js';
export function label(txt,bg,fg='#fff',w=256){const c=document.createElement('canvas');c.width=w;c.height=80;const x=c.getContext('2d');x.font='44px "Titan One",sans-serif';const tw=Math.min(w-8,x.measureText(txt).width+44);x.fillStyle=bg;x.beginPath();x.roundRect((w-tw)/2,6,tw,64,32);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,40);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));s.scale.set(w/80*3,3,1);s.renderOrder=8;return s}
export function makeThings(scene){
  const ph=o=>new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:'#ffffff',...o});
  // stars
  const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.62:1.2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
  const sg=new T.ExtrudeGeometry(s,{depth:.25,bevelEnabled:true,bevelSize:.22,bevelThickness:.25,bevelSegments:2});sg.center();
  const N=160,star=new T.InstancedMesh(sg,new T.MeshPhongMaterial({color:'#ffd21f',emissive:'#ff9a00',emissiveIntensity:.55,shininess:90,specular:'#fff',fog:false}),N),out=new T.InstancedMesh(sg,new T.MeshBasicMaterial({color:'#5a2140',side:T.BackSide,fog:false}),N);star.frustumCulled=out.frustumCulled=false;scene.add(star,out);
  const face=(z,k,c='#2a1535')=>[P(new T.SphereGeometry(.42*k,10,8),c,[-.9*k,.2*k,z],[1,1.25,.5]),P(new T.SphereGeometry(.42*k,10,8),c,[.9*k,.2*k,z],[1,1.25,.5]),P(new T.TorusGeometry(.55*k,.13*k,6,14,Math.PI),c,[0,-.3*k,z],1,[0,0,Math.PI])];
  const cols=[['#ff4d6d','#ff9aa8'],['#ffb020','#ffe27a'],['#2fc6a0','#a8f5d0'],['#4c8dff','#a9d0ff']];
  const balloon=cols.map(([a,b])=>merge([P(blob(3.6,4,0),a,[0,0,0],[1,1.12,1],[0,0,0],b),P(new T.ConeGeometry(.7,1.1,10),a,[0,-4.3,0]),P(new T.CylinderGeometry(.06,.06,4.5,5),'#fff',[0,-6.8,0]),...face(3.35,1.25)]));
  const cloud=merge([P(blob(3.2,3,.05),'#3a2c66',[0,0,0],1,[0,0,0],'#7a68b8'),P(blob(2.4,3,.05),'#3a2c66',[-3,-.6,0],1,[0,0,0],'#6c5bab'),P(blob(2.5,3,.05),'#3a2c66',[3,-.5,0],1,[0,0,0],'#6c5bab'),...face(3,1.1,'#ffe44d'),P(new T.BoxGeometry(2.2,.45,.4),'#241a45',[-1.3,1.1,3.1],1,[0,0,-.45]),P(new T.BoxGeometry(2.2,.45,.4),'#241a45',[1.3,1.1,3.1],1,[0,0,.45]),P(new T.ConeGeometry(.7,2.6,4),'#ffe44d',[-.4,-3.6,.6],[1,1,.4],[0,0,.35]),P(new T.ConeGeometry(.55,2.6,4),'#ffe44d',[.2,-5.2,.6],[1,1,.4],[0,0,Math.PI+.35])]);
  const jl=[P(new T.SphereGeometry(2.3,22,12,0,6.3,0,1.75),'#ff3f8e',[0,0,0],[1,1.05,1],[0,0,0],'#ffb3dc'),...face(2.05,.85)];for(let i=0;i<7;i++){const a=i/7*6.28;jl.push(P(new T.CapsuleGeometry(.2,3+(i%3),3,6),'#ff9ad0',[Math.cos(a)*1.4,-2.4-(i%3)*.5,Math.sin(a)*1.4],1,[Math.sin(i)*.2,0,Math.cos(i*2)*.25],'#ff5fa5'))}
  const jelly=merge(jl);
  const ring=merge([P(new T.TorusGeometry(4.6,.55,12,40),'#19e0c8',[0,0,0],[1,1,1],[0,Math.PI/2,0],'#c8fff0'),...[0,1,2,3,4,5].map(i=>P(new T.SphereGeometry(.75,10,8),'#ffffff',[0,Math.cos(i*1.047)*4.6,Math.sin(i*1.047)*4.6]))]);
  const gt=glowTex(),pools={},live=new Map();
  const mk={bounce:()=>{const g=new T.Group(),m=new T.Mesh(balloon[0],ph({emissive:'#40202a'}));const l=label('HOLD','#12a150');l.position.y=6.6;g.add(m,l);return g},storm:()=>{const g=new T.Group();g.add(new T.Mesh(cloud,ph({emissive:'#2a1a50'})));const l=label('LET GO','#e0234e');l.position.y=6;g.add(l);return g},
   jelly:()=>{const g=new T.Group();g.add(new T.Mesh(jelly,ph({emissive:'#7a1248',emissiveIntensity:.6})));const h=new T.Sprite(new T.SpriteMaterial({map:gt,color:'#ff7ac0',opacity:.4,transparent:true,depthWrite:false,fog:false}));h.scale.setScalar(13);g.add(h);return g},ring:()=>{const g=new T.Group();g.add(new T.Mesh(ring,ph({emissive:'#0a7a70',emissiveIntensity:.8})));return g}};
  const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(),E=new T.Euler();
  // kraken
  const K=new T.Group();scene.add(K);const km=new T.MeshPhongMaterial({vertexColors:true,shininess:40,specular:'#c9a0ff'});
  const head=new T.Mesh(merge([P(blob(11,4,.05,2),'#5a1d8c',[-3,5,0],[1.05,1.35,1],[0,0,.25],'#b04de0'),P(blob(9,3,.04,1),'#5a1d8c',[1,-4,0],[1.1,.8,1.05],[0,0,0],'#8a35c0'),...[-1,1].flatMap(z=>[P(new T.SphereGeometry(3.1,20,16),'#ffe95a',[6.2,1.2,z*4.6]),P(new T.SphereGeometry(1.45,14,12),'#220a30',[8.6,1.3,z*4.9],[.7,1.5,1]),P(new T.BoxGeometry(1.4,1.5,7),'#3d0f63',[8,4.4,z*4.6],1,[z*.45,0,-.2])]),P(new T.ConeGeometry(2.2,3.4,4),'#ffb347',[10,-4,0],1,[0,0,-1.9])]),km);K.add(head);
  const TN=8,SG=26,SD=8,tent=[];for(let i=0;i<TN;i++){const g=new T.BufferGeometry(),n=(SG+1)*(SD+1),c=new Float32Array(n*3),ix=[],a=new T.Color('#7a2bb0'),b=new T.Color('#ff8ad0'),cc=new T.Color();for(let j=0;j<=SG;j++)for(let k=0;k<=SD;k++){const q=j*(SD+1)+k;cc.copy(a).lerp(b,Math.max(0,-Math.sin(k/SD*6.283))*.9*(j%2?1:.55));c.set([cc.r,cc.g,cc.b],q*3);if(j<SG&&k<SD)ix.push(q,q+SD+1,q+1,q+1,q+SD+1,q+SD+2)}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix);const m=new T.Mesh(g,km);m.material.side=T.DoubleSide;m.frustumCulled=false;K.add(m);tent.push(m)}
  function kraken(t,x,y,near,grab){K.visible=near>0;if(!K.visible)return;K.position.set(x-12,y,-5);head.rotation.z=Math.sin(t*2)*.05;head.scale.set(1+Math.sin(t*4)*.02,1-Math.sin(t*4)*.03,1);
    tent.forEach((m,i)=>{const p=m.geometry.attributes.position.array,no=m.geometry.attributes.normal.array,a0=(i/(TN-1)-.5)*2.5,len=30+near*12+grab*10;let px=3,py=-4+a0*4,ang=a0*.9-(i<4?.15:0);const z0=Math.sin(i*2.4)*7;
      for(let j=0;j<=SG;j++){const u=j/SG,r=2.5*(1-u)+.35,s=len/SG;ang+=(Math.sin(t*2.6+i*1.9-u*5)*.14+(i%2?-1:1)*u*u*.22*(1-grab))-(a0*.035)*(.3+near*.7);const cx=Math.cos(ang),cy=Math.sin(ang),z=z0*(1-u*.7);
        for(let k=0;k<=SD;k++){const q=(j*(SD+1)+k)*3,b=k/SD*6.283,c=Math.sin(b),d=Math.cos(b);p[q]=px-cy*c*r;p[q+1]=py+cx*c*r;p[q+2]=z+d*r;no[q]=-cy*c;no[q+1]=cx*c;no[q+2]=d}
        px+=cx*s;py+=cy*s}
      m.geometry.attributes.position.needsUpdate=m.geometry.attributes.normal.needsUpdate=true})}
  return {kraken,sync(items,t,seen){let n=0;const keep=new Set();
    for(const i of items){if(i.dead)continue;if(i.k==='star'){if(n<N){const b=1+Math.sin(t*4+i.id)*.08;E.set(0,t*2.4+i.id*.5,Math.sin(t*2+i.id)*.15);Q.setFromEuler(E);V.set(i.x,i.y+Math.sin(t*3+i.id)*.25,0);M.compose(V,Q,S.setScalar(b*1.05));star.setMatrixAt(n,M);M.compose(V,Q,S.set(b*1.32,b*1.32,b*1.5));out.setMatrixAt(n,M);n++}continue}
      keep.add(i.id);let m=live.get(i.id);if(!m){m=(pools[i.k]||(pools[i.k]=[])).pop();if(!m){m=mk[i.k]();scene.add(m)}m.userData.k=i.k;m.userData.t=t;m.visible=true;live.set(i.id,m);if(i.k==='bounce')m.children[0].geometry=balloon[i.id%4]}
      const g=Math.min(1,(t-m.userData.t)*4),e=g*(2-g);m.position.set(i.x,i.y+(i.sky?Math.sin(t*2+i.id)*.5:0),0);m.scale.setScalar(Math.max(.01,e*(i.k==='bounce'?1.05+Math.sin(t*5)*.04:1)));
      if(i.k==='jelly'){const q=Math.sin(t*3.2+i.p);m.children[0].scale.set(1+q*.09,1-q*.12,1+q*.09)}else if(i.k==='ring')m.children[0].rotation.set(t*1.2,.35,0);else if(i.k==='storm')m.rotation.z=Math.sin(t*9)*.05;else m.rotation.z=Math.sin(t*2+i.id)*.12;
      if(i.sky)m.children[1].visible=true}
    for(const[id,m]of live)if(!keep.has(id)){m.visible=false;pools[m.userData.k].push(m);live.delete(id)}
    star.count=out.count=n;star.instanceMatrix.needsUpdate=out.instanceMatrix.needsUpdate=true}};
}
export function makeFx(scene){
  const N=1300,p=new Float32Array(N*3),c=new Float32Array(N*4),z=new Float32Array(N),D=[];for(let i=0;i<N;i++)D.push({l:0});let h=0;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('c4',new T.BufferAttribute(c,4));g.setAttribute('sz',new T.BufferAttribute(z,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:800}},vertexShader:'attribute vec4 c4;attribute float sz;varying vec4 v;uniform float px;void main(){v=c4;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*px/-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec4 v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(v.rgb+.35*smoothstep(.25,0.,length(gl_PointCoord-vec2(.38))),v.a*smoothstep(.5,.40,d));}'});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=7;scene.add(pts);const cc=new T.Color();
  const RB=70,rp=new Float32Array(RB*6),rc=new Float32Array(RB*8),ri=[];for(let i=0;i<RB-1;i++)ri.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setAttribute('color',new T.BufferAttribute(rc,4));rg.setIndex(ri);const rib=new T.Mesh(rg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}));rib.frustumCulled=false;rib.renderOrder=3;scene.add(rib);let hist=[];
  // rings on the surface
  const waves=[];for(let i=0;i<5;i++){const w=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:'#fff',transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}));w.rotation.x=-Math.PI/2;w.visible=false;w.renderOrder=5;scene.add(w);waves.push({w,t:9})}let wi=0;
  return {m,add(x,y,vx,vy,l,s,col,gr=30,a=1,zz=0){const d=D[h];p[h*3]=x;p[h*3+1]=y;p[h*3+2]=zz;cc.set(col);cc.convertLinearToSRGB();c[h*4]=cc.r;c[h*4+1]=cc.g;c[h*4+2]=cc.b;d.vx=vx;d.vy=vy;d.vz=zz*1.5;d.l=d.L=l;d.s=s;d.g=gr;d.a=a;h=(h+1)%N},
   ring(x,s){const o=waves[wi++%5];o.t=0;o.s=s;o.w.position.set(x,1,0);o.w.visible=true},clear(){hist=[]},
   update(dt,x,y,a,w,col,al){for(let i=0;i<N;i++){const d=D[i];if(d.l<=0){z[i]=0;continue}d.l-=dt;d.vy-=d.g*dt;p[i*3]+=d.vx*dt;p[i*3+1]+=d.vy*dt;p[i*3+2]+=d.vz*dt;if(d.g>25&&p[i*3+1]<0&&d.vy<0)d.l=0;const k=Math.max(0,d.l/d.L);c[i*4+3]=d.a*Math.min(1,k*2);z[i]=d.s*(.45+.55*k)}
     g.attributes.position.needsUpdate=g.attributes.c4.needsUpdate=g.attributes.sz.needsUpdate=true;
     for(const o of waves)if(o.w.visible){o.t+=dt;const k=o.t/.9;o.w.scale.setScalar(2+o.s*(1-(1-k)*(1-k)));o.w.material.opacity=Math.max(0,.8*(1-k));if(k>=1)o.w.visible=false}
     hist.unshift([x,y,-Math.sin(a),Math.cos(a),al]);if(hist.length>RB)hist.length=RB;cc.set(col);for(let i=0;i<RB;i++){const q=hist[Math.min(i,hist.length-1)],k=1-i/RB,ww=w*k;rp.set([q[0]+q[2]*ww,q[1]+q[3]*ww,-.6,q[0]-q[2]*ww,q[1]-q[3]*ww,-.6],i*6);rc.set([cc.r,cc.g,cc.b,k*k*q[4],cc.r,cc.g,cc.b,k*k*q[4]],i*8)}
     rg.attributes.position.needsUpdate=rg.attributes.color.needsUpdate=true}};
}
