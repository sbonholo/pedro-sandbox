// What you see through the windows, and what has crept in through them. All of it is worked out in code.
// The view is one shader on the glass: every line of sight carries on outside and meets drifting clouds, the moon, fractal mountains, a dead city, a pine forest and bare trees.
import * as THREE from 'three';
import {U,lit} from './level.js';
let sd=99;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},rr=(a,b)=>a+rn()*(b-a);
let treeTex=null;
// bare trees, grown by one rule: a branch bends a little, gets thinner, and splits
function trees(){if(treeTex)return treeTex;const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.strokeStyle='#000';g.lineCap='round';
 const grow=(x,y,a,w)=>{while(w>.5){const l=5+w*.5,nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;for(const o of[-1024,0,1024]){g.lineWidth=w;g.beginPath();g.moveTo(x+o,y);g.lineTo(nx+o,ny);g.stroke()}x=nx;y=ny;a+=rr(-.2,.2)+(-1.57-a)*.02;w*=.955;if(rn()<.16&&w<15){const s=rn()<.5?-1:1;grow(x,y,a+s*rr(.4,.95),w*rr(.5,.75));a-=s*.12}}};
 for(const[x,w]of[[110,20],[330,13],[560,24],[720,11],[900,16]])grow(x,516,-1.57+rr(-.1,.1),w);
 treeTex=new THREE.CanvasTexture(c);treeTex.wrapS=THREE.RepeatWrapping;treeTex.generateMipmaps=true;treeTex.anisotropy=4;return treeTex}
export function paneMat(floor,fog){const sky=[[[.012,.03,.075],[.075,.135,.25],[.5,.68,1.]],[[.035,.02,.035],[.3,.115,.045],[1.,.62,.4]],[[.008,.014,.07],[.06,.1,.32],[.55,.68,1.]],[[.006,.035,.035],[.05,.2,.17],[.6,1.,.85]],[[.02,.04,.07],[.17,.24,.33],[.8,.92,1.]],[[.045,.02,.05],[.27,.12,.19],[1.,.75,.85]],[[.006,.004,.016],[.035,.03,.08],[.6,.52,1.]],[[.05,.006,.008],[.3,.05,.04],[1.,.32,.22]]][floor-1];
 const m=new THREE.ShaderMaterial({uniforms:{uNoise:U.uNoise,uTime:U.uTime,uFlash:U.uFlash,tr:{value:trees()},top:{value:new THREE.Color(...sky[0])},hor:{value:new THREE.Color(...sky[1])},moon:{value:new THREE.Color(...sky[2])},hgt:{value:1+floor*3.4},fogc:{value:fog},cl:{value:6}},
 vertexShader:`varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`precision highp float;varying vec3 vW;varying vec2 vU;uniform sampler2D uNoise,tr;uniform float uTime,uFlash,hgt;uniform vec3 top,hor,moon,fogc;uniform int cl;
 float N(vec2 p){return textureLod(uNoise,p,0.).r;}float h1(float n){return fract(sin(n*127.1)*43758.5);}
 float ridge(float x,float r){float a=.5,s=0.,f=.00011;for(int i=0;i<5;i++){float n=1.-abs(textureLod(uNoise,vec2(x*f,r+float(i)*.137),0.).r*2.-1.);s+=a*n*n;a*=.48;f*=2.13;}return s;} // fractal sum: every step adds smaller, sharper hills
 void main(){vec3 d=normalize(vW-cameraPosition);float side=sign(d.z),f=max(abs(d.z),.06),ax=d.x/f*side,el=d.y/f;float x0=vW.x*side+side*300.,y0=vW.y+hgt;
  vec3 c=mix(hor*.6,top*.6,smoothstep(-.04,.38,el));vec2 mp=vec2(ax-.13,el-.2);float mr=length(mp);
  // clouds: a few slices through a thick layer, each hiding light from the ones behind it
  float acc=0.;vec3 cc=vec3(0.);float disc=smoothstep(.052,.047,mr);
  if(el>-.03){float e=el+.1;for(int i=0;i<cl;i++){float k=float(i)/float(cl);vec2 p=vec2(ax,1.)/e*(1.+k*.24);float n=N(p*.1+vec2(uTime*.0021,k*.03))*.6+N(p*.27+vec2(uTime*.0034,k*.06))*.27+textureLod(uNoise,p*.6+uTime*.004,0.).g*.13;float den=smoothstep(.4,.6,n)*smoothstep(-.02,.08,el);
    float a=den*3./float(cl);vec3 li=moon*(.06+.24*exp(-mr*6.)+.6*exp(-mr*20.))*(.25+.75*(1.-k))*(1.15-den*.7)+hor*.12+vec3(.6,.7,1.)*uFlash*.8*n;cc+=(1.-acc)*a*li;acc+=(1.-acc)*min(a,1.);}}
  c+=moon*(disc*(1.35+.55*N(mp*3.+.3))+.22*exp(-mr*9.));c=c*(1.-acc)+cc;c+=vec3(.25,.32,.5)*uFlash*.5;
  vec3 lm=moon*.05+hor*.1+vec3(.3,.36,.5)*uFlash*.4;float y;
  for(int i=0;i<3;i++){float D=i==0?2600.:i==1?1300.:520.,X=x0+ax*D;y=y0+el*D;float am=i==0?620.:i==1?250.:62.,h=(ridge(X,float(i)*.31)-.28)*am;
   if(i==2){ // the city stands in front of the second row of mountains
    for(int q=0;q<2;q++){float DD=q==0?980.:700.,bw=q==0?23.:19.,xx=x0+ax*DD,yy=y0+el*DD,id=floor(xx/bw),fx=fract(xx/bw);float cl2=smoothstep(.42,.62,N(vec2(id*.0061,.71)));float hh=(12.+95.*h1(id+float(q)*37.)*h1(id*1.7+3.))*cl2;hh+=step(.45,fx)*step(fx,.55)*step(.7,h1(id*3.1))*9.*cl2;float gap=step(.06,fx)*step(fx,.94);if(gap>0.&&yy<hh+14.&&yy>-60.){vec3 b=mix(hor*.3,lm*.25,q==0?.35:.7);vec2 wc=vec2(fx*7.,yy/3.6),wi=floor(wc),wf=fract(wc);float on=step(.955,h1(wi.x*7.3+wi.y*13.7+id*3.9))*step(.25,wf.x)*step(wf.x,.75)*step(.3,wf.y)*step(wf.y,.75)*step(.5,wi.x)*step(wi.x,5.5);c=b+on*vec3(.55,.36,.14)*(.6+.4*step(.1,fract(uTime*.13+h1(wi.y+id))));}}}
   if(y<h){float sl=(ridge(X+D*.006,float(i)*.31)-.28)*am-h;float li=clamp(.5+sl/(D*.004)*.35,.08,1.);vec3 b=lm*(i==0?1.3:i==1?.75:.32)*(.35+li);float mist=smoothstep(h,h-am*.5,y);c=mix(b,hor*.45,(i==0?.42:i==1?.28:.1)+mist*.3);}}
  // pine forest, two rows
  for(int i=0;i<2;i++){float D=i==0?125.:70.,X=x0+ax*D+float(i)*31.;y=y0+el*D;float w=i==0?3.4:2.9,id=floor(X/w),fx=abs(fract(X/w)-.5)*2.;float h=2.4+3.6*h1(id*1.3+float(i));float k=(h-y)/h,saw=.14*fract(k*7.);if(y<.6+1.2*h1(id)||(k>0.&&fx<k*.95+saw*step(.05,k)-.1))c=mix(lm*.12,hor*.34,(i==0?.3:.12)*(1.+.8*smoothstep(4.,-3.,y)));}
  {float D=13.,X=x0+ax*D+sin(uTime*.6+y0)*.05;y=y0+el*D;vec2 q=vec2(X/21.,y/10.5);if(q.y>0.&&q.y<1.)c=mix(c,lm*.05,texture2D(tr,q).a);if(y<0.)c=lm*.08;}
  // rain outside, dirt on the glass
  {float D=4.,X=x0+ax*D,Y=y0+el*D;float r=textureLod(uNoise,vec2(X*.9+Y*.05,Y*.018+uTime*.42),0.).b;c+=(hor*.5+moon*.05+uFlash*.3)*smoothstep(.72,.95,r)*.16;}
  float dirt=N(vU*.45+vW.x*.13);c*=.62+.38*smoothstep(.62,.4,dirt);c=mix(c,hor*.22,.1*smoothstep(.35,.0,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y))));
  float bx=abs(fract((vU.x*256.)/62.+.5)-.5)*62.,by=abs(vU.y*320.-161.);if(bx<3.6||by<4.6||vU.y<.016||vU.y>.984)c=vec3(.0033,.0047,.006)+lm*.05;
  float z=distance(vW,cameraPosition)*.05;gl_FragColor=vec4(mix(fogc,c*1.5,exp(-z*z)),1.);}`});return m}
// ivy: it came in round the window frames and climbs the wall. One shape per room.
export function ivy(L,seed){sd=seed*7919+5;const by={};const col=new THREE.Color();for(const w of L.windows){const id=w.zone,a=by[id]||(by[id]={p:[],n:[],c:[]});const nz=w.nz,push=(x,y,o,c)=>{a.p.push(w.x+x,y,w.z+nz*o);a.c.push(c.r,c.g,c.b)};
  const n=3+(rn()*4|0);for(let s=0;s<n;s++){const sg=rn()<.5?-1:1;let x=sg*rr(.52,.62),y=rr(1.1,2.45),an=sg>0?rr(-.5,1.5):rr(1.6,3.6),len=18+rn()*34|0;
   for(let i=0;i<len;i++){const nx=x+Math.cos(an)*.045,ny=y+Math.sin(an)*.045;an+=rr(-.38,.38);if(ny>2.86||ny<.15||(Math.abs(nx)<.5&&ny>1.15&&ny<2.35)||Math.abs(nx)>1.55){an+=1.9;continue}
    const t=.006*(1-i/len*.6),px=-Math.sin(an)*t,py=Math.cos(an)*t;col.set('#3a2c1c');for(const[qx,qy]of[[x-px,y-py],[nx-px,ny-py],[nx+px,ny+py],[x-px,y-py],[nx+px,ny+py],[x+px,y+py]]){push(qx,qy,.012,col);a.n.push(0,0,nz)}
    if(rn()<.8){const r=rr(.022,.05)*(1-i/len*.35),b=an+(rn()<.5?1:-1)*rr(.6,1.5),cx=nx,cy=ny,o=rr(.014,.03),lift=rr(.008,.035);col.setHSL(rr(.17,.29),rr(.2,.45),rr(.09,.2));const T=(u,v)=>[cx+Math.cos(b)*u*r-Math.sin(b)*v*r,cy+Math.sin(b)*u*r+Math.cos(b)*v*r];
     const tip=T(2,0),l1=T(.75,.8),l2=T(.75,-.8),l3=T(1.25,.42),l4=T(1.25,-.42),mid=T(1,0),b0=T(0,0);for(const[A,B,D,k]of[[b0,l1,mid,1],[l1,l3,mid,1],[l3,tip,mid,1],[b0,mid,l2,-1],[l2,mid,l4,-1],[l4,mid,tip,-1]])for(const q of[A,B,D]){push(q[0],q[1],q===mid?o+lift:q===b0?.012:o+lift*.35,col);a.n.push(-Math.sin(b)*k*.45+rr(-.1,.1),Math.cos(b)*k*.45+.15,nz*.85)}}
    x=nx;y=ny}}}
 const m=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide}),{grime:.3});for(const id in by){const a=by[id],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));const o=new THREE.Mesh(g,m);o.receiveShadow=true;L.chunks[id].add(o)}}
