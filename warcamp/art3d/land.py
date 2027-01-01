"""The six lands. python land.py <0-5> <L|P> out.png [scale] [spp]"""
import sys;from lib import *
wi=int(sys.argv[1]);kind=sys.argv[2];out=sys.argv[3];sc=float(sys.argv[4]) if len(sys.argv)>4 else 1;spp=int(sys.argv[5]) if len(sys.argv)>5 else 40
# picture size in game units: width, above the tree line, below it, pixels per unit, pitch
GW,UP,DN,PX=(760,150,280,2.7) if kind=='L' else (430,170,580,2.5)
W=int(GW*PX*sc)//2*2;H=int((UP+DN)*PX*sc)//2*2
K=[dict(g=('#6f9e30','#98bf44','#4a7a26'),blade=('#3f6e1e','#b4d655'),dirt=('#a87a48','#d2a368'),leaf=('#3f8f24','#8fd044'),trunk='#6b4a30',hill=('#6fae58','#8cc0a0'),haze='#cfe8f4',sun='#fff1cf',amb='#a9ccff',e=4.4,ae=.85,rock='#a9a6a0',fl=('#ffffff','#ffd84a','#ff8fb0')),
dict(g=('#a88c3e','#c8ab54','#856c2c'),blade=('#9a641c','#f2c25a'),dirt=('#8c6c4e','#ba946e'),leaf=('#c8501c','#ffae3a'),trunk='#5a3a28',hill=('#a8603c','#b87a80'),haze='#f6c9b4',sun='#ffe8c8',amb='#c9b0e0',e=4.3,ae=.8,rock='#a3958c',fl=('#ffb43a','#fff0b0','#ff7a3a')),
dict(g=('#dcebf7','#f6fbff','#b4d2ea'),blade=('#a9c8dc','#ffffff'),dirt=('#9fb6cc','#c9d9e8'),leaf=('#2f6a66','#5a9a8c'),trunk='#5a4a48',hill=('#a9cbe4','#8fb4d2'),haze='#bfe2f4',sun='#fff4e2',amb='#8fbcf0',e=3.3,ae=.75,rock='#8fa0b4',fl=None),
dict(g=('#7763a4','#9784c6','#5a4888'),blade=('#584490','#b9a2ee'),dirt=('#7d6c92','#aa98ba'),leaf=('#5a2aa8','#b46af0'),trunk='#3a2848',hill=('#4a2f8a','#6a4ab0'),haze='#b08ae6',sun='#f4e8ff',amb='#a598ee',e=3.9,ae=.85,rock='#77699a',fl=('#7ffcff','#ff9af0','#e0c8ff')),
dict(g=('#5c4c4a','#77635c','#403434'),blade=('#3c2c2a','#90644c'),dirt=('#7c6050','#a58270'),leaf=('#5a2a1c','#a0482a'),trunk='#2c2022',hill=('#4a221c','#6a2c20'),haze='#c4683f',sun='#ffdcc0',amb='#a06a78',e=3.4,ae=.75,rock='#574a4c',fl=None),
dict(g=('#b7a443','#dccb68','#8f8230'),blade=('#a08c30','#fff09a'),dirt=('#b98f58','#e0bd88'),leaf=('#c79a26','#ffe070'),trunk='#7a5a3a',hill=('#c9b868','#c0b0c8'),haze='#fdf0d2',sun='#fff0cc',amb='#c6ccff',e=4.3,ae=.85,rock='#c8beae',fl=('#ffffff','#ffb4c8','#9ac0ff'))][wi]
s=reset(W,H,spp);light((-.72,-.34,.66),K['sun'],K['e'],K['amb'],K['ae'],3)
# ---- camera: the tree line (y=0) is GW wide and sits UP below the top; nearer ground is a little larger
aspect=(UP+DN)/GW;v0=(UP-(UP+DN)/2)/GW;v1=aspect/2;want=1.42 if kind=='L' else 1.75;best=None
for p in np.radians(np.linspace(8,60,300)):
    # h,D for a given focal length: depth(D)=F*GW/10
    for F in(1.4,1.8,2.3,3.,4.):
        a=p+math.atan(v0/F);dep=F*GW/10;r=dep/math.cos(a-p);h=r*math.sin(a);d=r*math.cos(a);a1=p+math.atan(v1/F)
        if a<=.02 or a1>=1.5:continue
        d1=h/math.tan(a1);ra=dep/(d1*math.cos(p)+h*math.sin(p));e=abs(ra-want)+.10*abs(math.degrees(a)-(20 if kind=='L' else 24))/10
        if best is None or e<best[0]:best=(e,p,F,h,d,d1,ra)
_,p,F,h,d,d1,ra=best;print('cam pitch',math.degrees(p),'F',F,'h',h,'D',d,'near',d1,'ratio',ra)
c=D.cameras.new('c');c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=36*F;c.clip_end=5000;co=D.objects.new('c',c);co.location=(0,-d,h);co.rotation_euler=(math.pi/2-p,0,0);bpy.context.collection.objects.link(co);s.camera=co
def ywhere(u): # game units below the tree line -> world y
    a=p+math.atan(((UP+u)-(UP+DN)/2)/GW/F);return -d+h/math.tan(a)
def xhalf(y): return (F and ((d+y)*math.cos(p)+h*math.sin(p))/F/2)
rg=np.random.default_rng(wi*10+(kind=='P'))
road=ywhere(62 if kind=='L' else 100);rw=(ywhere(36 if kind=='L' else 62)-ywhere(90 if kind=='L' else 142))/2;camp=ywhere(168 if kind=='L' else 330);near=ywhere(DN)-3
hz=(K['haze'],d*1.0,d+62,.66);hz2=(K['haze'],d+10,d+230,.9)
def rd(x): return road+1.1*np.sin(x*.075+wi)+.5*np.sin(x*.19+2)
SL=h/d*1.02
def dirtm(x,y):
    n=(fbm(x*.22,y*.22,3)-.47)*5.5;r=1-np.abs(y-rd(x))/rw;m=np.clip(r*2.2+n*.55,0,1)
    k=np.clip((camp-y)/4+n*.9+.1,0,1)*.9;f=np.clip((fbm(x*.11+9,y*.11,8)-.60)*9,0,1)*.7;return np.clip(np.maximum(np.maximum(m,k),f*(y<-3)),0,1)
def hgt(x,y):
    m=dirtm(x,y);ru=0
    for q in(-.34,.34):ru=ru+np.exp(-((y-rd(x)-q*rw*1.1-.15*np.sin(x*.4))/.38)**2)
    up=np.maximum(y-5,0);return .55*(fbm(x*.16,y*.16,5)-.5)+.12*(fbm(x*1.1,y*1.1,6)-.5)-.28*m-.16*ru*m-up*SL*np.clip(up/6,0,1)
# ---- ground
def SP(q): return q.math('ADD',q.ramp(q.noise(.075,2,stretch=(1,1.5,1)),.36,.6,.70,1.12),0.)
x1=xhalf(40)+4;nx=int(900 if sc>=.9 else 500);ys=np.concatenate([np.linspace(near,1,int(nx*.7)),np.linspace(1.2,46,90)]);xs=np.linspace(-x1,x1,nx);X,Y=np.meshgrid(xs,ys);Z=hgt(X,Y);m=dirtm(X,Y)
M=Mat('ground',hz);ps=M.pos();big=M.noise(.16,3);mid=M.noise(.9,5);fine=M.noise(5.5,5,.65);dm=M.ramp(M.math('ADD',M.attr('dirt').outputs[2],M.math('MULTIPLY',M.math('SUBTRACT',mid,.5),.75)),.32,.62)
gr=M.mix(M.ramp(big,.38,.62),K['g'][0],K['g'][1]);gr=M.mix(M.ramp(mid,.35,.7),K['g'][2],gr);di=M.mix(M.ramp(mid,.3,.7),K['dirt'][0],K['dirt'][1]);di=M.mix(M.math('MULTIPLY',M.ramp(fine,.5,.75),.5),di,K['dirt'][0]);col=M.mix(dm,gr,di)
em=None;es=0.
if wi==4:
    v=M.n('TexVoronoi',{'feature':'DISTANCE_TO_EDGE'},Vector=M.n('VectorMath',{'operation':'ADD'},in0=ps,in1=M.n('TexNoise',Vector=ps,Scale=.5).outputs[1]).outputs[0],Scale=.16);cr=M.ramp(v.outputs[0],.0,.026,1.,0.);gate=M.ramp(M.noise(.07,2),.50,.60);cr=M.math('MULTIPLY',cr,gate);cr=M.math('MULTIPLY',cr,M.math('SUBTRACT',1.,M.math('MULTIPLY',dm,.85)));col=M.mix(cr,col,'#200a08');em=M.mix(M.ramp(v.outputs[0],0,.02),'#ffc040','#ff4a10');es=M.math('MULTIPLY',cr,2.6)
col=M.mix(1.,col,M.n('CombineColor',in0=SP(M),in1=SP(M),in2=SP(M)).outputs[0],'MULTIPLY')
M.bsdf(col,.9 if wi!=2 else .55,0,M.math('ADD',fine,M.math('MULTIPLY',mid,.25)),.4,.14,.2,em,es)
mesh('ground',np.c_[X.ravel(),Y.ravel(),Z.ravel()],grid(len(xs),len(ys)),[M.m],smooth=True,attrs={'dirt':m.ravel()})
# ---- hills far away
for i,(yy,base,amp,f,cl) in enumerate([(62,3,7,.035,0),(120,8,16,.021,1)]):
    hm=Mat('hill%d'%i,hz2 if i else hz);a=K['hill'][cl];hm.bsdf(hm.mix(hm.ramp(hm.noise(.35,6),.35,.7),a,K['g'][2] if i==0 else a),.95,0,hm.noise(.7,5),.6,1.)
    xx=np.linspace(-xhalf(yy)*1.15,xhalf(yy)*1.15,300);tt=np.linspace(0,1,40);A,B=np.meshgrid(xx,tt);top=base+amp*(fbm(xx*f+i*5+wi*3,xx*0+wi,20+i)*1.9-.35);
    if wi in(2,4) and i:top=base+amp*(np.abs(((xx*f*1.1+wi)%1)-.5)*1.5+.9*fbm(xx*f*4,xx*0+3,31)-.2)*.85
    Zh=top*np.sin(B*np.pi/2)-SL*(yy-6);Yh=yy-12+B*12;mesh('hill',np.c_[A.ravel(),Yh.ravel(),(Zh+.4*fbm(A*.4,Yh*.4,4)).ravel()],grid(300,40),[hm.m],smooth=True)
# ---- grass
def clump(n,ht,wd,sp,name,col=None,glow=0):
    V=[];Fc=[];C=[]
    for i in range(n):
        a=rg.uniform(0,6.28);r=sp*math.sqrt(rg.uniform(0,1));b=np.array([math.cos(a)*r,math.sin(a)*r,0]);q=rg.uniform(0,6.28);side=np.array([math.cos(q),math.sin(q),0])*wd*.5;ln=np.array([math.cos(a)*.35+rg.normal(0,.3),math.sin(a)*.35+rg.normal(0,.3),0])*ht;hh=ht*rg.uniform(.55,1.1);k=len(V)
        for j,t in enumerate((0,.4,.75,1)):
            o=b+ln*t*t+np.array([0,0,hh*t]);w=side*(1-t*.9 if t<1 else .06);V+=[o-w,o+w];C+=[t,t]
        Fc+=[(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2) for j in range(3)]
    g=Mat(name,hz);t=g.attr('t').outputs[2];big=g.noise(.16,3);tip=g.mix(g.ramp(big,.38,.62),K['blade'][1],K['g'][1]);tip=g.mix(g.math('MULTIPLY',g.rand(),.45),tip,K['g'][2]);q=SP(g);g.bsdf(g.mix(1.,g.mix(g.ramp(t,0.,.85),K['blade'][0],tip),g.n('CombineColor',in0=q,in1=q,in2=q).outputs[0],'MULTIPLY') if col is None else col,.6,trans=.35,spec=.15)
    return mesh(name,V,Fc,[g.m],smooth=True,attrs={'t':C})
dens=1 if sc>=.7 else .6
def pts(n,y0,y1,test):
    y=rg.uniform(0,1,n)*(y1-y0)+y0;x=rg.uniform(-1,1,n)*(xhalf(y)+2);k=test(x,y)>rg.uniform(0,1,n);x,y=x[k],y[k];return np.c_[x,y,hgt(x,y)-.03]
area=(abs(near)+22)*2*xhalf(near/2);ng=int(area*(5.2 if wi!=4 else .5)*(.28 if wi==2 else 1))
for i in range(3):
    P=pts(ng//3,near,22,lambda x,y:np.clip(1-dirtm(x,y)*1.5,0,1)*(.35+.65*np.clip((fbm(x*.3,y*.3,40)-.30)*4,0,1)));scatter(clump(13,.62,.1,.42,'g%d'%i),P,rg.uniform(.65,1.25,len(P)),rg=rg)
P=pts(int(area*.20),near,20,lambda x,y:np.clip((fbm(x*.16+4,y*.16,50)-.52)*9,0,1)*(dirtm(x,y)<.25)*np.where((y>road-rw*2)&(y<-2),.12,1.));scatter(clump(26,1.5,.13,.5,'tall'),P,rg.uniform(.7,1.3,len(P)),rg=rg)
# ---- stones
v,f=ico(3)
for i in range(4):
    q=v*(1+.28*nz3(v,1.6,i)[:,None]+.07*nz3(v,5,i+9)[:,None]);q=q*np.array([1,.8,.62]);r=Mat('rock%d'%i,hz);cc=r.mix(r.ramp(r.noise(1.2,5),.3,.7),K['rock'],lin(K['rock'])[:3] and tuple(a*.55 for a in lin(K['rock'])[:3])+(1,));
    top=r.ramp(r.n('SeparateXYZ',Vector=r.n('NewGeometry').outputs['Normal']).outputs[2],.45,.8);cc=r.mix(r.math('MULTIPLY',top,.85 if wi==2 else .35 if wi!=4 else 0.),cc,'#ffffff' if wi==2 else K['g'][0]);r.bsdf(cc,.85,0,r.noise(3,6),.5,.15)
    o=mesh('rock%d'%i,q,f,[r.m],smooth=True);a=pts(int(area*.045),near,10,lambda x,y:np.where(dirtm(x,y)>.4,.55,.12));S=rg.uniform(.08,.34,len(a))**1.0;b=pts(14,-1,9,lambda x,y:.6+0*x);b2=pts(5,near,camp,lambda x,y:.35+0*x);P=np.r_[a,b,b2];S=np.r_[S,rg.uniform(.6,1.7,len(b)),rg.uniform(.4,.8,len(b2))];scatter(o,P,S,tilt=.2,rg=rg)
# ---- flowers, mushrooms, crystals
if K['fl']:
    for i,cl in enumerate(K['fl']):
        fv=[(0,0,.0)];ff=[]
        for j in range(5):
            a=j/5*6.283;k=len(fv);fv+=[(math.cos(a-.45)*.6,math.sin(a-.45)*.6,.12),(math.cos(a)*1.,math.sin(a)*1.,.2),(math.cos(a+.45)*.6,math.sin(a+.45)*.6,.12)];ff.append((0,k,k+1,k+2))
        g=Mat('fl%d'%i,hz);g.bsdf(cl,.6,trans=.3,emit=cl if wi==3 else None,es=1.6 if wi==3 else 0);P=pts(int(area*.16),near,8,lambda x,y:np.clip((fbm(x*.22+i*7,y*.22,60)-.56)*9,0,1)*(dirtm(x,y)<.2));P[:,2]+=.55;o=mesh('fl',fv,ff,[g.m]);scatter(o,P,rg.uniform(.14,.25,len(P)),tilt=.3,rg=rg)
# ---- trees
def leafmesh(blobs,n,size,mats,drop=.25):
    """leaves pinned on round shapes. blobs: (x,y,z,r,squash)"""
    B=np.array(blobs,float);w=B[:,3]**2;idx=rg.choice(len(B),n,p=w/w.sum());N=rg.normal(0,1,(n,3));N/=np.linalg.norm(N,axis=1)[:,None];b=B[idx];P=b[:,:3]+N*(b[:,3]*(1-.22*rg.uniform(0,1,n)**2))[:,None]*np.c_[np.ones(n),np.ones(n),b[:,4]]
    keep=np.ones(n,bool)
    for q in B:keep&=(np.linalg.norm((P-q[:3])/np.array([1,1,q[4]]),axis=1)>q[3]*.76)
    P,N=P[keep],N[keep];n=len(P);N=N+rg.normal(0,.42,(n,3));N/=np.linalg.norm(N,axis=1)[:,None];dn=np.array([0,0,-1.])+rg.normal(0,.5,(n,3));u=dn-N*(dn*N).sum(1)[:,None];u/=np.linalg.norm(u,axis=1)[:,None]+1e-6;t=np.cross(N,u);s=size*rg.uniform(.7,1.3,n)[:,None]
    V=np.stack([P-u*s*.5,P+t*s*.36+N*s*.12,P+u*s*.62-N*s*.1,P-t*s*.36+N*s*.12],1).reshape(-1,3);r=np.repeat(rg.uniform(0,1,n),4);zz=V[:,2];hh=(zz-zz.min())/(np.ptp(zz)+1e-6);return V,np.arange(4*n).reshape(n,4),r,hh
lm=Mat('leaf',hz);a=lm.attr('r').outputs[2];hh=lm.attr('hh').outputs[2];lc=lm.mix(lm.math('ADD',lm.math('MULTIPLY',a,.55),lm.math('MULTIPLY',hh,.55)),K['leaf'][0],K['leaf'][1])
if wi==2:lc=lm.mix(lm.math('MULTIPLY',lm.ramp(lm.n('SeparateXYZ',Vector=lm.n('NewGeometry').outputs['Normal']).outputs[2],-.1,.45),lm.ramp(a,.1,.35)),lc,'#f4faff')
lm.bsdf(lc,.55,trans=.3,spec=.2)
bk=Mat('bark',hz);bk.bsdf(bk.mix(bk.ramp(bk.noise(3,5,stretch=(1,1,.18)),.35,.65),K['trunk'],tuple(q*.45 for q in lin(K['trunk'])[:3])+(1,)),.9,0,bk.noise(3,6,stretch=(1,1,.2)),.9,.2)
def join(parts,name):
    V=[];F_=[];mi=[];r=[];h_=[];k=0
    for(v,f,a,b,m)in parts:V.append(v);F_.append(f+k);k+=len(v);mi.append(np.full(len(f),m));r.append(a);h_.append(b)
    return mesh(name,np.concatenate(V),np.concatenate(F_),[lm.m,bk.m],np.concatenate(mi),attrs={'r':np.concatenate(r),'hh':np.concatenate(h_)},loc=(0,0,-500))
def part(o,m=1):
    me=o.data;v=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);f=np.array([q.vertices[:] for q in me.polygons]);D.objects.remove(o);return v,f,np.zeros(len(v)),np.zeros(len(v)),m
def oak(k):
    bl=[(0,0,9.2,2.9,.85)]
    for i in range(8):a=i/8*6.283+rg.uniform(-.3,.3);R=rg.uniform(2.2,3.1);bl.append((math.cos(a)*R,math.sin(a)*R*.8,7.9+rg.uniform(-.5,1.3),rg.uniform(1.55,2.2),.82))
    bl+=[(rg.uniform(-1,1),0,11.3,1.8,.85)];pa=[(*leafmesh(bl,9000,.62,0),0),part(tube([(0,0,-.4),(.1,0,1.4),(-.1,.1,3.2),(.15,0,5.2),(.1,0,7.6)],[1.05,.66,.55,.52,.3],bk.m,12))]
    for i in range(5):a=i*1.3+k;pa.append(part(tube([(0,0,4.2+i*.35),(math.cos(a)*1.2,math.sin(a),5.9+i*.3),(math.cos(a)*2.4,math.sin(a)*1.8,7.8)],[.34,.24,.1],bk.m,7)))
    for i in range(5):a=i*1.257+.4;pa.append(part(tube([(0,0,.7),(math.cos(a)*.9,math.sin(a)*.9,.1),(math.cos(a)*1.7,math.sin(a)*1.7,-.3)],[.42,.28,.08],bk.m,7)))
    return join(pa,'oak')
def pine(k):
    pa=[part(tube([(0,0,-.4),(0,0,2),(0,0,12.5)],[.55,.42,.06],bk.m,10))]
    for i in range(8):
        t=i/7;z=1.9+t*9.6;R=3.5*(1-t)**.85+.35;n=int(1500*(1-t*.75));a=rg.uniform(0,6.283,n);r=R*np.sqrt(rg.uniform(.08,1,n))*(1+.13*np.sin(a*7+i*2));P=np.c_[np.cos(a)*r,np.sin(a)*r,z+ (R-r)*.62-.25*(r/R)**2*1.4];u=np.c_[np.cos(a),np.sin(a),np.full(n,-.5)]+rg.normal(0,.2,(n,3));u/=np.linalg.norm(u,axis=1)[:,None];tt=np.cross(u,(0,0,1.));tt/=np.linalg.norm(tt,axis=1)[:,None];s_=.62*rg.uniform(.7,1.2,n)[:,None];N=np.cross(tt,u)
        V=np.stack([P-u*s_*.4,P+tt*s_*.3-N*s_*.1,P+u*s_*.8,P-tt*s_*.3-N*s_*.1],1).reshape(-1,3);pa.append((V,np.arange(4*n).reshape(n,4),np.repeat(rg.uniform(0,1,n),4),np.full(4*n,t),0))
    return join(pa,'pine')
def dead(k):
    pa=[part(tube([(0,0,-.5),(.2,0,2),(-.3,0,4.4),(.3,0,6.6),(.9,0,8.6)],[1.1,.7,.5,.3,.05],bk.m,10))]
    for i in range(7):
        a=rg.uniform(0,6.28);z=2.6+i*.75;q=np.array([(0,0,z),(math.cos(a)*1.4,math.sin(a)*.8,z+.9),(math.cos(a)*2.3,math.sin(a)*1.3,z+2.3),(math.cos(a)*2.7,math.sin(a)*1.4,z+3.3)]);pa.append(part(tube(q*np.array([1,1,1]),[.3,.2,.1,.02],bk.m,7)))
    return join(pa,'dead')
mk={2:pine,4:dead}.get(wi,oak);T=[mk(i) for i in range(3)];xh=xhalf(6)
def tree(x,y,s): put(T[int(rg.integers(3))],(x,y,hgt(np.array(x),np.array(y)).item()-.1),s*rg.uniform(.9,1.12),rg.uniform(0,6.28))
# near row frames the field, back rows make a wood
sp=8.5;n=int(xh*2/sp)+1
for i in range(n):
    x=-xh+i*sp+rg.uniform(-2,2);
    if rg.uniform()<(.86 if wi!=4 else .5):tree(x,rg.uniform(2.5,6),.92)
for row,(y0,y1,sp,pr,s_) in enumerate([(11,16,7.5,.72,.92),(21,29,8,.66,.9),(36,46,9,.6,.95)]):
    for i in range(int(xhalf(y1)*2/sp)+2):
        if rg.uniform()<(pr if wi!=4 else .3):tree(-xhalf(y1)+i*sp+rg.uniform(-2.4,2.4),rg.uniform(y0,y1),s_)
# bushes along the edge
if wi not in(4,):
    V,f_,r,h_=leafmesh([(0,0,.5,1.,.8),(1,.1,.35,.75,.8),(-.95,0,.3,.7,.8),(.2,-.5,.25,.7,.8)],2400,.34,0);bu=mesh('bush',V,f_,[lm.m],attrs={'r':r,'hh':h_});P=pts(int(xh*1.3),.4,9,lambda x,y:.75+0*x);scatter(bu,P,rg.uniform(.7,1.7,len(P)),tilt=.03,rg=rg)
# ---- old fence, barrels, hay, spikes: people fight here
wd=Mat('wood',hz);wd.bsdf(wd.mix(wd.ramp(wd.noise(2.5,6,vec=wd.obj(),stretch=(.25,3,3)),.3,.7),'#8a5c36' if wi not in(3,4) else '#54403e','#4c2f1c' if wi not in(3,4) else '#2c2024'),.8,0,wd.noise(3,5,vec=wd.obj(),stretch=(.3,3,3)),.5,.1);wd=wd.m
snow=wi==2
def hz_(x,y):return hgt(np.array(x),np.array(y)).item()
def fence(x0,x1,y):
    x=x0
    while x<x1:
        z=hz_(x,y);box((x,y,z+.9),(.34,.34,2.2),wd,rz=rg.uniform(-.2,.2),ry=rg.uniform(-.09,.09))
        if x+2.9<x1 and rg.uniform()<.88:
            for q in(.75,1.45):box((x+1.45,y-.18,z+q),(3.1,.14,.3),wd,ry=rg.uniform(-.06,.06))
        x+=2.9
def stakes(x,y,n,d_=1):
    for i in range(n):
        zx=hz_(x+i*.8,y);o=tube([(0,0,-.5),(0,0,2.1),(0,0,2.75)],[.2,.19,.01],wd,8);o.location=(x+i*.8,y+rg.uniform(-.2,.2),zx);o.rotation_euler=(0,.45*d_+rg.uniform(-.1,.1),rg.uniform(-.2,.2))
w0=xhalf(0)
for a,b in([(-w0*.62,-w0*.30),(w0*.12,w0*.46)] if kind=='L' else [(-w0*.35,w0*.2)]):fence(a,b,.2)
stakes(w0*(.55 if kind=='L' else .35),-.6,4,-1)
ir=Mat('iron',hz);ir.bsdf('#6a6c78',.4,.8);ir=ir.m
def barrel(x,y,r=1.):
    z=hz_(x,y);lathe((x,y,z),[(0,0),(.55*r,0),(.68*r,.45*r),(.7*r,.8*r),(.66*r,1.2*r),(.55*r,1.6*r),(.5*r,1.6*r),(.5*r,1.5*r),(0,1.5*r)],wd,20)
    for q in(.35,1.25):lathe((x,y,z),[(.665*r,q*r-.07),(.70*r,q*r-.07),(.70*r,q*r+.07),(.665*r,q*r+.07)],ir,20)
for(x,y) in([(-w0*.66,-.3),(-w0*.69,-.9)] if kind=='L' else [(-w0*.5,-.2)]):barrel(x,y)
box((w0*(.49 if kind=='L' else .5),-.2,hz_(w0*.49,-.2)+.6),(1.3,1.3,1.3),wd,rz=.4,bev=.08)
# a long cloth on a pole, twice
cl=Mat('cloth',hz);cl.bsdf(['#d8412f','#b8342e','#2f6fd0','#8a3ae0','#c22a1a','#e0a020'][wi],.8,0,cl.noise(5,3),.2,.05,trans=.25);
for x in([-w0*.28,w0*.50] if kind=='L' else [w0*.28]):
    y=.6;z=hz_(x,y);tube([(x,y,z-.3),(x,y,z+6.2)],.13,wd,8);box((x+.9,y,z+5.9),(2.3,.14,.14),wd,bev=.03);a,b=np.meshgrid(np.linspace(0,1,14),np.linspace(0,1,24));zz=z+5.85-b*3.3;ends=np.where(b>.98,np.abs(a-.5)*1.1,0);mesh('bn',np.c_[(x+.1+a*1.75).ravel(),(y-.12+.18*np.sin(b*5+a*3)*b).ravel(),(zz+ends).ravel()],grid(14,24),[cl.m],smooth=True)
# special things of each land
if wi==3:
    cap_=Mat('cap');cap_.bsdf('#8a4ae8',.4,emit='#6a7aff',es=1.1);st=Mat('stem');st.bsdf('#d8c8f0',.7,emit='#9a8aff',es=.25);V=pts(60,near,6,lambda x,y:np.where(dirtm(x,y)<.3,.6,0)*((y>-3)|(y<camp)))
    for q in V:
        s_=rg.uniform(.35,1.0);lathe(tuple(q),[(.16*s_,0),(.12*s_,.9*s_)],st.m,10);lathe(tuple(q),[(.02,.82*s_),(.62*s_,.72*s_),(.66*s_,.84*s_),(.45*s_,1.2*s_),(.02,1.38*s_)],cap_.m,18)
if wi in(2,3):
    cr=Mat('crys');cr.bsdf('#8fdcff' if wi==2 else '#9a6aff',.1,emit='#5ab8ff' if wi==2 else '#a060ff',es=.9,spec=.8)
    for x in np.linspace(-w0*.85,w0*.9,6 if kind=='L' else 4)+rg.uniform(-2,2,6 if kind=='L' else 4):
        y=rg.uniform(.4,3);z=hz_(x,y)
        for j in range(5):
            o=lathe((x+rg.uniform(-.8,.8),y+rg.uniform(-.4,.4),z-.3),[(0,0),(.34,.0),(.38,1.6),(0,2.5)],cr.m,6,False);o.scale=(rg.uniform(.5,1.1),)*2+(rg.uniform(.5,1.35),);o.rotation_euler=(rg.uniform(-.3,.3),rg.uniform(-.5,.5),rg.uniform(0,6))
if wi==4:
    for x in np.linspace(-w0*.95,w0*.95,8 if kind=='L' else 5):
        y=rg.uniform(3,14);z=hz_(x,y);v_,f_=ico(3);q=v_*np.array([1.5,1.3,rg.uniform(2.5,5.5)]);q=q*(1+.25*nz3(q,.9,int(x*7)%50)[:,None]);g=Mat('spire',hz);g.bsdf(g.mix(g.ramp(g.noise(.8,6),.3,.7),'#4a3a3c','#1e1618'),.8,0,g.noise(2,6),.9,.4);mesh('spire',q,f_,[g.m],loc=(x,y,z))
render(out);print('ok',out,W,H)
