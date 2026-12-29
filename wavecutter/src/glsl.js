export const SKY=`
uniform vec3 uZen,uHor,uSunC,uSunD;
vec3 skyCol(vec3 d){
  float y=max(d.y,0.),m=max(dot(d,uSunD),0.);
  vec3 c=mix(uHor,uZen,pow(y,.42));
  c+=uSunC*(pow(m,5.)*.16+pow(m,40.)*.30)*(1.-y*.5);
  return c;
}`;
export const FS=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`;
export const RAY=`
uniform mat4 uInvVP;uniform vec3 uCam;
vec3 rayDir(vec2 uv){vec4 p=uInvVP*vec4(uv*2.-1.,1.,1.);return normalize(p.xyz/p.w-uCam);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
export const DEPTH=`
uniform float uNear,uFar;
float linD(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}`;
// Volumetric clouds: ray-march through a slab of 3D noise, with a few steps toward the sun
export const CLOUDS=`
precision highp sampler3D;
varying vec2 vUv;uniform sampler3D tN;uniform float uT,uCover;uniform int uSteps,uLight;
${SKY}${RAY}
const float B=700.,T=1500.;
float dens(vec3 p,bool fine){
  float h=(p.y-B)/(T-B);vec3 q=p*.00021+vec3(uT*.0016,0.,uT*.0008);
  vec4 a=texture(tN,q);float s=a.r*.62+a.g*.5;
  s-=mix(.76,.46,uCover)+h*h*.22+smoothstep(.22,0.,h)*.35;
  if(s<=0.)return 0.;
  if(fine){vec4 b=texture(tN,q*5.3+a.r*.1);s-=(b.b*.5+b.g*.5)*.16*(1.-s);}
  return clamp(s*3.2,0.,1.);
}
void main(){
  vec3 d=rayDir(vUv);gl_FragColor=vec4(0.,0.,0.,1.);
  if(d.y<.035)return;
  vec3 ro=uCam;float t0=(B-ro.y)/d.y,t1=min((T-ro.y)/d.y,t0+5200.);
  float st=(t1-t0)/float(uSteps),t=t0+st*ign(gl_FragCoord.xy);
  float mu=dot(d,uSunD),ph=.55+.9*pow(max(mu,0.),6.)+1.6*pow(max(mu,0.),28.),tr=1.;vec3 c=vec3(0.);
  for(int i=0;i<40;i++){
    if(i>=uSteps||tr<.03)break;
    vec3 p=ro+d*t;float s=dens(p,true);
    if(s>.004){
      float l=0.;for(int j=0;j<4;j++){if(j>=uLight)break;l+=dens(p+uSunD*(70.+110.*float(j)),false);}
      float hh=(p.y-B)/(T-B),sh=exp(-l*2.4*(4./float(uLight))*.55)*(1.-exp(-s*7.)*.55);
      vec3 li=uSunC*sh*ph*.95+mix(uHor*.22+uZen*.35,uZen*.7+uHor*.3,hh)*.8;
      float a=1.-exp(-s*st*.012);c+=tr*a*li;tr*=1.-a;
    }
    t+=st;
  }
  float f=smoothstep(.035,.2,d.y);
  gl_FragColor=vec4(c*f,mix(1.,tr,f));
}`;
export const SKYFS=`
varying vec2 vUv;uniform sampler2D tCloud;uniform float uClouds;uniform vec2 uCTex;
${SKY}${RAY}
void main(){
  vec3 d=rayDir(vUv);
#ifdef PLAIN
  gl_FragColor=vec4(mix(uHor,uZen,clamp(d.y*1.6,0.,1.)),1.);return;
#endif
  vec3 c=skyCol(d);float m=dot(d,uSunD);
  float disc=smoothstep(.99935,.9998,m);
  vec4 cl=vec4(0.,0.,0.,1.);
  if(uClouds>.5){vec2 e=uCTex*.75;cl=(texture2D(tCloud,vUv+e*vec2(1.,.4))+texture2D(tCloud,vUv+e*vec2(-.4,1.))+texture2D(tCloud,vUv+e*vec2(-1.,-.4))+texture2D(tCloud,vUv+e*vec2(.4,-1.)))*.25;}
  c+=uSunC*disc*14.;
  gl_FragColor=vec4(c*cl.a+cl.rgb,1.);
}`;
// Ocean surface
export const OCVS=`
uniform sampler2D tDisp;uniform float uL;uniform vec2 uOff;
varying vec3 vW;varying float vJ;varying vec4 vC;
void main(){
  vec3 p=position;p.xz+=uOff;
#ifndef PLAIN
  float dist=length(p.xz-cameraPosition.xz),f=1.-smoothstep(350.,1100.,dist);
  vec4 d=texture2D(tDisp,p.xz/uL);
  p+=d.xyz*f;vJ=mix(1.,d.w,f);
#else
  vJ=1.;
#endif
  vW=p;vC=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=vC;
}`;
export const OCFS=`
varying vec3 vW;varying float vJ;varying vec4 vC;
uniform sampler2D tCol,tDep,tSlope;uniform float uL,uT,uFoam,uBoost;uniform int uSSR;uniform vec3 uDeep,uShal,uPl;
uniform mat4 uVP;
${SKY}${DEPTH}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 uv=vC.xy/vC.w*.5+.5;float sd=linD(texture2D(tDep,uv).r),wd=vC.w;
  if(sd<wd)discard;
#ifdef PLAIN
  gl_FragColor=vec4(uShal*.55+uDeep,1.);return;
#endif
  vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
  vec2 q=vW.xz,s=texture2D(tSlope,q/uL).xy;
  mat2 r1=mat2(.8,.6,-.6,.8),r2=mat2(.28,.96,-.96,.28);
  float fd=1./(1.+dist*.006);
  s+=(texture2D(tSlope,r1*q/uL*4.7+uT*.013).xy*.9+texture2D(tSlope,r2*q/uL*15.3-uT*.03).xy*.7*fd)*mix(.45,1.,fd);
  s*=mix(.55,1.,fd);
  vec3 N=normalize(vec3(-s.x,1.,-s.y));
  float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F*=mix(.72,1.,fd);
  vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;R=normalize(R);
  vec3 refl=skyCol(R);
  // Ray-marched reflections: walk the reflected ray across the picture until it hits something
  if(uSSR>0){
    float st=1.4+dist*.035,t=st*(.4+.6*h2(gl_FragCoord.xy));bool hit=false;vec2 hu=vec2(0.);
    for(int i=0;i<28;i++){
      if(i>=uSSR)break;
      vec4 c=uVP*vec4(vW+R*t,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;
      if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;
      float g=linD(texture2D(tDep,u).r);
      if(g<c.w&&c.w-g<st*3.+2.&&g<uFar*.9){
        float lo=t-st,hi=t;for(int j=0;j<4;j++){float m=.5*(lo+hi);vec4 e=uVP*vec4(vW+R*m,1.);vec2 w=e.xy/e.w*.5+.5;if(linD(texture2D(tDep,w).r)<e.w){hi=m;hu=w;}else lo=m;}
        if(hu.x==0.)hu=u;hit=true;break;}
      t+=st;st*=1.32;
    }
    vec4 far=uVP*vec4(vW+R*900.,1.);vec2 fu=far.xy/far.w*.5+.5;
    vec2 pick=hit?hu:fu;vec2 ed=smoothstep(vec2(0.),vec2(.09),pick)*smoothstep(vec2(0.),vec2(.09),1.-pick);
    bool ok=hit||(far.w>0.&&texture2D(tDep,fu).r>.9999);
    if(ok)refl=mix(refl,min(texture2D(tCol,pick).rgb,vec3(3.2)),ed.x*ed.y);
  }
  float thick=(sd-wd),deep=1.-exp(-thick*.09);
  float sss=pow(max(dot(-V,uSunD),0.),3.)*max(vW.y+.5,0.)*.34;
  vec3 body=mix(uShal,uDeep,deep*.55+.45*nv)+uShal*sss*uSunC*.55;
  refl=min(refl,vec3(2.4))*.86;vec3 c=mix(body,refl,F);
  vec3 H=normalize(V+uSunD);float sp=pow(max(dot(N,H),0.),mix(90.,420.,fd));
  c+=uSunC*sp*mix(.35,2.2,fd);
  // foam: breaking crests, shore contact, craft wake
  float n=nz(q*.9+uT*.2)*.6+nz(q*2.7-uT*.3)*.4;
  float fo=smoothstep(.62,.30,vJ+n*.18)*.85;
  fo+=smoothstep(3.2,0.,thick)*smoothstep(.25,.75,n+.25*sin(thick*3.-uT*2.4))*.95;
  vec2 pd=q-uPl.xz;float al=clamp(1.-(uPl.y-vW.y)/7.,0.,1.);
  if(pd.y>-1.){float w=.8+pd.y*.24,e=abs(abs(pd.x)-w);float f1=nz(q*vec2(7.,3.)),f2=nz(q*vec2(17.,8.)+3.),ff=f1*.6+f2*.4;fo+=al*(smoothstep(.75,0.,e)*smoothstep(.25,.6,ff)+smoothstep(w,0.,abs(pd.x))*smoothstep(.42,.72,ff)*.8)*smoothstep(10.5,.5,pd.y)*smoothstep(-1.,1.,pd.y);}
  fo=clamp(fo*uFoam,0.,1.)*(.25+.75*fd);
  c=mix(c,(uHor*.55+uZen*.35+uSunC*.42),fo);
  // craft shadow helps judge height
  vec2 sh=pd/vec2(2.7,2.1);float sr=1.+max(uPl.y-1.,0.)*.03;c*=1.-.55*exp(-dot(sh,sh)/(sr*sr))*clamp(1.4-uPl.y*.02,.35,1.);
  gl_FragColor=vec4(c,1.);
}`;
// Volumetric fog and steam, marched at quarter size
export const FOG=`
precision highp sampler3D;
varying vec2 vUv;uniform sampler2D tDep;uniform sampler3D tN;uniform float uT,uFogD;uniform int uSteps;uniform vec4 uVent[4];
${SKY}${RAY}${DEPTH}
void main(){
  vec3 d=rayDir(vUv);float dp=texture2D(tDep,vUv).r;
  vec4 fwd=uInvVP*vec4(0.,0.,1.,1.);vec3 f=normalize(fwd.xyz/fwd.w-uCam);
  float tm=dp>.99999?700.:linD(dp)/max(dot(d,f),.1);
  if(d.y<0.)tm=min(tm,-uCam.y/d.y);tm=min(tm,520.);
  float tr=1.,mu=max(dot(d,uSunD),0.),ph=.5+1.7*pow(mu,8.);vec3 c=vec3(0.);float j=ign(gl_FragCoord.xy),pt=0.;
  for(int i=0;i<24;i++){
    if(i>=uSteps)break;
    float a=(float(i)+j)/float(uSteps),t=tm*a*a;float dt=tm*(2.*a/float(uSteps));vec3 p=uCam+d*t;
    vec3 q=p*.011+vec3(uT*.02,-uT*.012,uT*.03);float n=texture(tN,q).r;
    float s=uFogD*exp(-max(p.y,0.)*.055)*max(n-.36,0.)*2.6;
    float al=1.-exp(-s*dt);vec3 li=uSunC*ph*.26+uHor*.34+uZen*.34;c+=tr*al*li;tr*=1.-al;
  }
  // steam columns: find where the ray crosses each one and march only there
  vec3 sc=vec3(0.);float st=1.;float dl=max(length(d.xz),.05);
  for(int k=0;k<4;k++){vec4 v=uVent[k];if(v.w<=0.)continue;
    vec2 o=v.xy-uCam.xz,dn=d.xz/dl;float tc=dot(o,dn),ms=length(o-dn*tc),R=v.z*2.6;if(ms>R)continue;
    float hw=sqrt(R*R-ms*ms),t0=max((tc-hw)/dl,0.),t1=min((tc+hw)/dl,tm);if(t1<=t0)continue;
    float ds=(t1-t0)/7.;
    for(int i=0;i<7;i++){vec3 p=uCam+d*(t0+ds*(float(i)+j));if(p.y>95.||p.y<0.)continue;
      vec2 e=p.xz-v.xy;e.x-=p.y*.10;float r=v.z*(.42+p.y*.022),g=dot(e,e)/(r*r);
      float m=texture(tN,vec3(p.x*.028,p.y*.022-uT*.30,p.z*.028)).g*.65+texture(tN,vec3(p.x*.08,p.y*.06-uT*.62,p.z*.08)).g*.35;
      float s=max(exp(-g*1.3)*1.25-(1.-m)*1.35,0.)*smoothstep(95.,30.,p.y)*.42,al=1.-exp(-s*ds);
      vec3 li=uSunC*(.20+.30*m+pow(mu,6.)*.6)+uHor*.45+uZen*.3;sc+=st*al*li;st*=1.-al;}
  }
  gl_FragColor=vec4(sc+c*st,tr*st);
}`;
export const FOGB=`varying vec2 vUv;uniform sampler2D tCol;uniform vec2 uDir;
void main(){vec4 c=vec4(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture2D(tCol,vUv+vec2(float(x),float(y))*uDir);gl_FragColor=c/9.;}`;
// God rays: smear the bright sky away from the sun, blocked by whatever stands in front
export const RAYS=`
varying vec2 vUv;uniform sampler2D tCol,tDep;uniform vec2 uSun;uniform float uOn;uniform int uSteps;
${`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`}
void main(){
  vec3 c=vec3(0.);if(uOn<.01){gl_FragColor=vec4(0.);return;}
  vec2 dl=(uSun-vUv)*.86/float(uSteps),u=vUv+dl*ign(gl_FragCoord.xy);float w=1.;
  for(int i=0;i<32;i++){if(i>=uSteps)break;
    float sky=step(.9999,texture2D(tDep,u).r);vec3 s=texture2D(tCol,u).rgb;float l=dot(s,vec3(.3,.5,.2));
    c+=min(s,vec3(5.))*sky*smoothstep(1.0,3.0,l)*w;w*=.955;u+=dl;}
  gl_FragColor=vec4(c/float(uSteps)*uOn,1.);
}`;
export const BRIGHT=`varying vec2 vUv;uniform sampler2D tCol;uniform vec2 uPx;
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)*2.-1.,float(i/2)*2.-1.)*uPx;vec3 s=min(texture2D(tCol,vUv+o).rgb,vec3(9.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(1.5,3.6,l)*.25;}gl_FragColor=vec4(c,1.);}`;
export const BLUR=`varying vec2 vUv;uniform sampler2D tCol;uniform vec2 uDir;
void main(){vec3 c=texture2D(tCol,vUv).rgb*.2;float w[4];w[0]=.16;w[1]=.12;w[2]=.08;w[3]=.04;
for(int i=0;i<4;i++){vec2 o=uDir*(float(i)*1.5+1.);c+=(texture2D(tCol,vUv+o).rgb+texture2D(tCol,vUv-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}`;
export const FINAL=`
varying vec2 vUv;uniform sampler2D tCol,tDep,tFog,tRays,tBloom,tStreak;uniform vec2 uFPx,uSun;uniform float uFog,uRays,uBloom,uAna,uSunV,uT,uHurt,uSpeed,uAsp,uHaze;
${SKY}${RAY}${DEPTH}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float oval(vec2 p,vec2 c,vec2 r){vec2 e=(p-c)/r;e.x*=uAsp;return smoothstep(1.,.2,length(e));}
void main(){
  vec2 u=vUv;
#ifdef PLAIN
  gl_FragColor=vec4(pow(clamp(texture2D(tCol,u).rgb*.72,0.,1.),vec3(1./2.2)),1.);return;
#endif
  vec2 k=(u-.5);float r2=dot(k,k);
  vec3 c=texture2D(tCol,u).rgb;
  if(uAna>0.){float ca=.0016+.006*uSpeed*r2;c.r=texture2D(tCol,u+k*ca).r;c.b=texture2D(tCol,u-k*ca).b;}
  vec3 d=rayDir(u);float dp=texture2D(tDep,u).r;
  vec4 fw=uInvVP*vec4(0.,0.,1.,1.);vec3 f=normalize(fw.xyz/fw.w-uCam);
  bool sky=dp>.99999;float t=linD(dp)/max(dot(d,f),.1);
  if(d.y<0.){float w=-uCam.y/d.y;if(sky||w<t){t=w;sky=false;}}
  if(!sky){vec3 h=normalize(vec3(d.x,max(d.y,.01),d.z));c=mix(c,skyCol(h),1.-exp(-pow(t*uHaze,1.35)));}
  if(uFog>0.){vec2 e=uFPx;vec4 g=vec4(0.);for(int i=0;i<8;i++){float a=float(i)*2.4,q=sqrt((float(i)+.5)/8.)*1.2;g+=texture2D(tFog,u+e*q*vec2(cos(a),sin(a)))*.125;}c=c*g.a+g.rgb;}
  if(uRays>0.)c+=texture2D(tRays,u).rgb*uRays;
  c+=texture2D(tBloom,u).rgb*uBloom;
  if(uAna>0.){
    vec3 s=texture2D(tStreak,u).rgb;c+=dot(s,vec3(.4))*vec3(.22,.48,1.)*uAna;
    vec2 a=.5-(uSun-.5)*.55,b=.5-(uSun-.5)*1.15,e=.5+(uSun-.5)*.35;
    c+=uSunV*uAna*(oval(u,a,vec2(.10,.17))*vec3(.05,.10,.16)+oval(u,b,vec2(.17,.28))*vec3(.05,.035,.09)+oval(u,e,vec2(.035,.06))*vec3(.15,.10,.05));
  }
  c=aces(c*.98);c=pow(c,vec3(1./2.2));
  c=mix(c,c*c*(3.-2.*c),.5);
  c*=1.-r2*.62;c=mix(c,vec3(.75,.12,.08),uHurt*r2*1.6);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.;
  gl_FragColor=vec4(c,1.);
}`;
