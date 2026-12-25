import numpy as np,igl,fast_simplification as fs,sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.spatial import cKDTree
d=np.load('/tmp/body.npz');X,F,E,w,P,Rg,eyes=[d[k] for k in('X','F','E','w','P','R','eyes')]
used=np.unique(F);T=cKDTree(X[used])
h=.0095;lo=np.array([-.86,-.09,-.34]);n=np.array([182,212,82])
ax=[lo[i]+h*np.arange(n[i]) for i in range(3)];GX,GY,GZ=np.meshgrid(*ax,indexing='ij');Q=np.stack([GX,GY,GZ],-1).reshape(-1,3)
import os
if os.path.exists('/tmp/sd.npy') and os.path.getmtime('/tmp/sd.npy')>os.path.getmtime('/tmp/body.npz'):sd=np.load('/tmp/sd.npy')
else:
    sd=igl.signed_distance(Q,X,F,sign_type=igl.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER)[0].reshape(n);np.save('/tmp/sd.npy',sd)
sS=gaussian_filter(sd,2.0);s1=gaussian_filter(sd,1.0)
def smin(a,b,k):
    hh=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-hh)+a*hh-k*hh*(1-hh)
SK=np.array([.94,.97,1.]);WH=np.ones(3)
arm={}
for s,o in((1,5),(-1,9)):
    a=P[o+1];b=P[o+2];c=P[o+3];u=(b-a)/np.linalg.norm(b-a);v=(c-b)/np.linalg.norm(c-b)
    arm[s]=dict(a=a,b=b,c=c,u=u,v=v,Lu=np.linalg.norm(b-a),Lv=np.linalg.norm(c-b))
def along(p,a,u):return (p[...,0]-a[0])*u[0]+(p[...,1]-a[1])*u[1]+(p[...,2]-a[2])*u[2]
PG=np.stack([GX,GY,GZ],-1)
aU={s:along(PG,arm[s]['a'],arm[s]['u']) for s in arm};aV={s:along(PG,arm[s]['b'],arm[s]['v']) for s in arm}
side=np.where(GX>0,1,-1);AU=np.where(GX>0,aU[1],aU[-1]);AV=np.where(GX>0,aV[1],aV[-1]);Lv=arm[1]['Lv'];Lu=arm[1]['Lu']
def perp(sd_):
    q=PG-arm[sd_]['a'];return np.sqrt(np.maximum((q**2).sum(-1)-aU[sd_]**2,0))
PP=np.where(GX>0,perp(1),perp(-1))
def cutarm(f,m):
    f=np.maximum(f,-np.maximum(-(AU+m),PP-.125));return np.where((np.abs(GX)>.235)&(GY>.93)&(AV>-.13),np.maximum(f,.01),f)
def cone(off,flare,top=1.0,a0=.172,b0=.128,zc=-.005):
    t=np.maximum(top-GY,0);a=a0+off+t*flare;b=b0+off+t*flare*.95
    r=np.sqrt((GX/a)**2+((GZ-zc)/b)**2);return (r-1)*np.minimum(a,b)
def tunic(off,flare,bot,sleeve,neck=1.52):
    f=np.maximum(sS-off,.93-GY);belt=np.exp(-((GY-1.045)/.035)**2)*.011;f=f+belt
    sk=np.maximum(cone(off-.006,flare),np.maximum(GY-1.02,bot-GY))
    f=smin(f,sk,.03);f=np.maximum(f,bot-GY)
    if sleeve<0:f=cutarm(f,sleeve+.02)
    else:
        lim=AV-(sleeve-1)*Lv if sleeve>1 else AU-sleeve*Lu
        f=np.maximum(f,np.where((np.abs(GX)>.2)&(GY>.94)|(np.abs(GX)>.43),lim,-1))
    return np.maximum(f,GY-neck)
def mc(f):
    v,t,_,_=marching_cubes(f,0,spacing=(h,)*3);return v+lo,t[:,::-1]
def vnorm(v,t):
    a=v[t];nn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);N=np.zeros_like(v)
    for k in range(3):np.add.at(N,t[:,k],nn)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def fixw(v,t):
    # outward orientation by volume
    a=v[t];return t if np.einsum('ij,ij->i',a[:,0],np.cross(a[:,1],a[:,2])).sum()>0 else t[:,::-1]
def deci(v,t,target):
    if len(t)<=target:return v,t
    a,b=fs.simplify(v.astype('f4'),t.astype('i4'),target_count=int(target));return a.astype(float),b
def noise3(p,f,seed):
    r=np.random.RandomState(seed);o=np.zeros(len(p))
    for _ in range(7):
        k=r.normal(size=3);k/=np.linalg.norm(k);o+=np.sin(p@k*f*r.uniform(.6,1.5)+r.uniform(0,6.28))
    return o/7
parts=[]  # each: v,t,N,layer,color(4),mode
class Part:
    def __init__(s,v,t,layer,col=WH,tint=0,bone=None,hi=800,lo=200,uvs=1.,skirt=None,sway=None,N=None,ao=True,uv=None,cull=None,local=False):
        t=fixw(v,t) if bone is None or not local else t
        s.v,s.t,s.layer,s.tint,s.bone,s.hi,s.lo,s.uvs,s.skirt,s.sway,s.ao,s.uv,s.cull,s.local=v,t,layer,tint,bone,hi,lo,uvs,skirt,sway,ao,uv,cull,local
        s.col=np.broadcast_to(np.asarray(col,float),(len(v),3));s.N=vnorm(v,t) if N is None else N
def samp(f,p):return map_coordinates(f,((p-lo)/h).T,order=1,mode='nearest')
def folds(v,t,amp=.006,seed=1,bot=.55):
    N=vnorm(v,t);an=np.arctan2(v[:,0],v[:,2]+.005);k=np.clip((1.0-v[:,1])/.4,0,1)
    f=np.sin(an*13+2.2*np.sin(an*3+seed)+seed)*.7+np.sin(an*21+seed*2)*.3
    torso=np.exp(-((v[:,1]-1.09)/.05)**2)
    cr=noise3(v*[1,2.2,1],34,seed)
    return v+N*((f*k*amp*2.2)+cr*amp*(.35+.8*torso))[:,None]
# ---------- generic soft pieces
def head_part(skin=(.83,.62,.50),beard=(.28,.18,.11),hi=1500):
    m=(X[F][:,:,1].min(1)>1.475)&(np.abs(X[F][:,:,0]).max(1)<.13);t=F[m];u,inv=np.unique(t,return_inverse=True);v=X[u];t=inv.reshape(-1,3)
    c=np.tile(np.array(skin),(len(v),1));eL=eyes[0];mz=v[:,2].max();y,x,z=v[:,1],np.abs(v[:,0]),v[:,2]
    ey=eL[1];ex=abs(eL[0]);lipy=ey-.071;
    def mixc(m,col):
        nonlocal c;m=np.clip(m,0,1)[:,None];c=c*(1-m)+np.array(col)*m
    front=np.clip((z-.06)/.03,0,1)
    mixc(.35*np.exp(-(((x-.035)/.018)**2+((y-ey+.035)/.02)**2)),(.80,.42,.34))
    mixc(.35*np.exp(-((x/.013)**2+((y-ey+.042)/.018)**2))*front,(.80,.42,.34))
    mixc(.8*np.exp(-(((x-ex)/.024)**4+((y-ey-.021+.12*(x-ex)**2/.024)/.0055)**2))*front,beard)
    mixc(.4*np.exp(-(((x-ex)/.022)**2+((y-ey)/.012)**2)),(.45,.28,.22))
    b=np.clip((ey-.045-y)/.012,0,1)*np.clip((z-.0)/.04,0,1)*np.clip((y-(ey-.135))/.02,0,1)*np.clip(1.6-x/.05,0,1)+np.clip((x-.052)/.01,0,1)*np.clip((ey-.01-y)/.03,0,1)*np.clip((y-(ey-.12))/.02,0,1)*np.clip((z+.0)/.03,0,1)
    b*=1-np.exp(-((x/.026)**4+((y-lipy)/.009)**2))
    mixc(b*.82,beard);mixc(.6*np.exp(-((x/.022)**4+((y-lipy)/.007)**2))*front,(.62,.32,.28))
    return Part(v,t,0,c,hi=hi,lo=260,uvs=1.5)
def eye_part():
    u,inv=np.unique(E,return_inverse=True);v=X[u];t=inv.reshape(-1,3);c=np.tile([.86,.84,.80],(len(v),1))
    for e in eyes:
        r=np.linalg.norm((v-e)[:,:2],axis=1);fr=v[:,2]>e[2]
        c[(r<.0062)&fr]=[.24,.17,.11];c[(r<.003)&fr]=[.02,.02,.02]
    return Part(v,t,11,c,bone=4,hi=160,lo=0,ao=False)
def fist(s,col=(.34,.24,.16),layer=4):
    o=5 if s>0 else 9;H=P[o+3];fb=arm[s]['v'];dd=fb;tt=np.array([0,0,1.])-dd*dd[2];tt/=np.linalg.norm(tt);nn=np.cross(dd,tt)*(1 if s>0 else -1);
    # palm faces the body / down
    if nn[0]*s>0:nn=-nn
    c=H+dd*.078
    def cap(a,b,r):
        ab=b-a;q=np.clip(((Hq-a)@ab)/(ab@ab),0,1);return np.linalg.norm(Hq-a-q[:,None]*ab,axis=1)-r
    hh=.0042;m=26;g=np.stack(np.meshgrid(*[np.arange(-m,m)*hh]*3,indexing='ij'),-1).reshape(-1,3);Hq=g+c
    q=np.stack([(Hq-c)@dd+.012,(Hq-c)@tt,(Hq-c)@nn+.012],-1);b=np.abs(q)-[.030,.032,.008];f=np.linalg.norm(np.maximum(b,0),axis=1)+np.minimum(b.max(1),0)-.011
    for i in range(4):
        tz=tt*(-.033+.022*i);k=c+tz
        f=smin(f,cap(k+dd*.028-nn*.012,k+dd*.040+nn*.012,.0115),.006);f=smin(f,cap(k+dd*.040+nn*.012,k+dd*.012+nn*.034,.0105),.004);f=smin(f,cap(k+dd*.012+nn*.034,k-dd*.008+nn*.022,.0095),.004)
    f=smin(f,cap(c-dd*.03+tt*.03-nn*.0,c+dd*.005+tt*.05+nn*.018,.012),.008);f=smin(f,cap(c+dd*.005+tt*.05+nn*.018,c+dd*.03+tt*.036+nn*.036,.0105),.004)
    f=smin(f,cap(H-dd*.05,H+dd*.03,.034),.02)
    v,t,_,_=marching_cubes(f.reshape(2*m,2*m,2*m),0,spacing=(hh,)*3);v=v+c-m*hh
    return Part(v,t[:,::-1],layer,col,hi=520,lo=90,uvs=1.5),dict(c=c+nn*.018,d=dd,t=tt,n=nn)
gripL=fist(1)[1];gripR=fist(-1)[1]
def boots(col=(.30,.20,.13),top=.40):
    f=np.maximum(s1-.013,GY-top);cuff=np.maximum(s1-.021,np.maximum(GY-top-.01,top-.045-GY));f=np.minimum(f,cuff)
    sole=np.maximum(np.maximum(s1-.017,GY-.018),-.03-GY);f=smin(f,sole,.004)
    v,t=mc(f);return Part(v,t,4,col,hi=1000,lo=200)
def legs(layer,col,tint=0,off=.009,uvs=1.):
    f=np.maximum(np.maximum(gaussian_filter(sd,1.3)-off,GY-.97),.26-GY);v,t=mc(f)
    if layer!=1:
        N=vnorm(v,t);v=v+N*(noise3(v*[1,2.4,1],40,3)*.004)[:,None]
    return Part(v,t,layer,col,tint=tint,hi=700,lo=170,uvs=uvs)
def tun(layer,col,off,flare,bot,sleeve,tint=0,hi=1500,lo=330,neck=1.52,seed=1,cull=None,amp=.006,uvs=1.):
    f=tunic(off,flare,bot,sleeve,neck);v,t=mc(f);v=folds(v,t,amp,seed,bot);p=Part(v,t,layer,col,tint=tint,hi=hi,lo=lo,skirt=bot,cull=cull,uvs=uvs);return p,f
def coif(layer,col,tint=0,mantle=True,hi=800):
    f=np.maximum(s1-.0125,1.47-GY)
    f=np.minimum(f,np.maximum(np.maximum(sS-.040,1.405-GY-.25*np.abs(GX)*0),np.maximum(GY-1.56,np.sqrt(GX**2+(GZ-.01)**2)-.205))) if mantle else f
    f=gaussian_filter(f,.7);hole=np.sqrt((GX/.058)**2+((GY-(eyes[0][1]-.028))/.082)**2)-1
    f=np.maximum(f,-np.maximum(hole*.06,.035-GZ));v,t=mc(f);return Part(v,t,layer,col,tint=tint,hi=hi,lo=170)
def belt(col=(.26,.17,.10),y=1.045,off=.034,w_=.022):
    f=np.maximum(np.abs(GY-y)-w_,sS-off+.004);f=np.maximum(f,-(sS-off+.018));f=np.where(np.abs(GX)>.24,1,f);v,t=mc(f);return Part(v,t,4,col,hi=260,lo=60)
# ---------- parametric
def lathe(prof,seg=22,a=1.,b=1.,cen=(0,0,0),close=True):
    prof=np.array(prof,float);th=np.linspace(0,2*np.pi,seg,endpoint=False);v=[];t=[];uv=[]
    for r,y in prof:
        for q in th:v.append([np.sin(q)*r*a+cen[0],y+cen[1],np.cos(q)*r*b+cen[2]])
    for i in range(len(prof)-1):
        for j in range(seg):
            k=(j+1)%seg;A,B,C,D=i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j;t+=[[A,B,C],[A,C,D]]
    return np.array(v),np.array(t)
def tube(pts,rad,seg=8,flat=1.,axis=None):
    pts=np.array(pts,float);v=[];t=[];rad=np.broadcast_to(rad,(len(pts),))
    for i,p in enumerate(pts):
        T_=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)];T_/=np.linalg.norm(T_)+1e-9;a=np.array([1,0,0.]) if abs(T_[0])<.9 else np.array([0,0,1.])
        if axis is not None:a=np.array(axis,float)
        a=a-T_*(a@T_);a/=np.linalg.norm(a);b=np.cross(T_,a)
        for q in np.linspace(0,2*np.pi,seg,endpoint=False):v.append(p+(a*np.cos(q)+b*np.sin(q)*flat)*rad[i])
    for i in range(len(pts)-1):
        for j in range(seg):
            k=(j+1)%seg;A,B,C,D=i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j;t+=[[A,B,C],[A,C,D]]
    m=len(v);v+= [pts[0],pts[-1]];l=(len(pts)-1)*seg
    for j in range(seg):k=(j+1)%seg;t+=[[m,k,j],[m+1,l+j,l+k]]
    return np.array(v),np.array(t)
def box(c,s,R=None):
    v=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float)*np.array(s)/2;t=np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])
    # split verts for hard edges
    v2=v[t].reshape(-1,3);t2=np.arange(36).reshape(-1,3)
    if R is not None:v2=v2@R.T
    return v2+np.array(c),t2
HC=np.array([0,0,.030])
def helm(kind):
    o=[];St=(.86,.88,.92)
    if kind=='nasal':
        v,t=lathe([(.101,1.738),(.104,1.742),(.105,1.765),(.102,1.79),(.094,1.82),(.076,1.856),(.05,1.886),(.022,1.908),(.0,1.918)],24,.95,1.25,HC);o.append(Part(v,t,5,St,bone=4,hi=420,lo=130,ao=False))
        v,t=lathe([(.1025,1.736),(.1085,1.737),(.1085,1.758),(.105,1.76)],24,.95,1.25,HC);o.append(Part(v,t,5,(.62,.56,.46),bone=4,hi=160,lo=70,ao=False))
        z=HC[2]+.110*1.25;v,t=box((0,1.70,z),(.021,.095,.010));o.append(Part(v,t,5,(.7,.66,.6),bone=4,ao=False))
    if kind=='kettle':
        v,t=lathe([(.168,1.735),(.172,1.733),(.150,1.755),(.112,1.776),(.107,1.782),(.105,1.81),(.092,1.848),(.064,1.876),(.03,1.892),(0,1.897)],26,.97,1.22,HC);o.append(Part(v,t,5,St,bone=4,hi=460,lo=140,ao=False))
        v,t=lathe([(.166,1.731),(.108,1.768),(.10,1.77)],26,.97,1.22,HC);o.append(Part(v,t[:,::-1],5,(.4,.4,.42),bone=4,hi=110,lo=60,ao=False,local=True))
        v,t=box((0,1.842,.022),(.012,.112,.19));o.append(Part(v,t,5,(.7,.7,.72),bone=4,ao=False))
    if kind=='great':
        v,t=lathe([(.112,1.575),(.118,1.58),(.117,1.66),(.114,1.76),(.110,1.80),(.092,1.862),(.080,1.872),(0,1.876)],28,.95,1.27,HC);o.append(Part(v,t,5,St,bone=4,hi=500,lo=150,ao=False))
        for x in(-1,1):
            R=np.array([[np.cos(.42*x),0,np.sin(.42*x)],[0,1,0],[-np.sin(.42*x),0,np.cos(.42*x)]]);v,t=box((x*.044,1.716,.155+.0285),(.066,.011,.012),R);o.append(Part(v,t,11,(.01,.01,.01),bone=4,ao=False))
        v,t=box((0,1.715,.155+.0265),(.016,.26,.008));o.append(Part(v,t,5,(.95,.72,.34),bone=4,ao=False))
        for x in(-1,1):
            R=np.array([[np.cos(.42*x),0,np.sin(.42*x)],[0,1,0],[-np.sin(.42*x),0,np.cos(.42*x)]]);v,t=box((x*.047,1.736,.155+.0245),(.10,.013,.008),R);o.append(Part(v,t,5,(.95,.72,.34),bone=4,ao=False))
            for i in range(4):v,t=box((x*(.022+.013*i),1.645,.155+.024-.0028*i*i*.8),(.005,.03,.006),R);o.append(Part(v,t,11,(.01,.01,.01),bone=4,ao=False,lo=0))
    if kind=='hero':
        v,t=lathe([(.108,1.70),(.112,1.703),(.110,1.76),(.105,1.80),(.090,1.846),(.062,1.880),(.03,1.898),(0,1.903)],28,.95,1.25,HC)
        # cut a face opening
        c=v[t].mean(1);an=np.abs(np.arctan2(c[:,0],c[:,2]-.022));k=~((an<.62)&(c[:,1]<1.752));o.append(Part(v,t[k],5,St,bone=4,hi=520,lo=150,ao=False,local=True,N=vnorm(v,t)))
        for x in(-1,1):
            cp=np.array([[x*.098,1.71,.022],[x*.099,1.66,.03],[x*.088,1.60,.052],[x*.060,1.575,.082]]);v,t=tube(cp,[.030,.034,.032,.018],8,.22,axis=(0,0,1));o.append(Part(v,t,5,St,bone=4,hi=160,lo=40,ao=False))
        v,t=lathe([(.1135,1.752),(.119,1.753),(.118,1.772),(.1125,1.774)],28,.95,1.25,HC);o.append(Part(v,t,5,(1.0,.74,.32),bone=4,hi=170,lo=60,ao=False))
        z=HC[2]+.114*1.25;v,t=box((0,1.708,z),(.018,.10,.008));o.append(Part(v,t,5,(1.0,.74,.32),bone=4,ao=False))
        # plume
        pt=[[0,1.90,.05],[0,1.965,.02],[0,1.975,-.05],[0,1.93,-.125],[0,1.84,-.185],[0,1.73,-.215]];v,t=tube(pt,[.012,.030,.040,.042,.034,.012],9,1.7,axis=(1,0,0));N=vnorm(v,t);v=v+N*(noise3(v,120,5)*.007)[:,None]
        sw=np.clip((1.95-v[:,1])/.22,0,1);o.append(Part(v,t,8,(.95,.92,.88),tint=1,bone=4,hi=240,lo=60,sway=sw*.8,ao=False,uvs=2))
    if kind=='cap':
        v,t=lathe([(.098,1.738),(.101,1.741),(.101,1.775),(.094,1.815),(.075,1.845),(.04,1.862),(0,1.867)],20,.97,1.26,HC);o.append(Part(v,t,4,(.36,.25,.16),bone=4,hi=300,lo=90,ao=False))
        v,t=lathe([(.101,1.734),(.1055,1.735),(.1055,1.75),(.101,1.752)],20,.97,1.26,HC);o.append(Part(v,t,4,(.22,.15,.10),bone=4,hi=120,lo=40,ao=False))
    return o
def plate(kind,col=(.88,.90,.94)):
    o=[]
    for s,b in((1,5),(-1,9)):
        A=arm[s];
        for i,(a0,a1,of) in enumerate(((-.035,.035,.046),(.028,.072,.040),(.064,.108,.036))):
            f=np.maximum(np.maximum(a0-aU[s],aU[s]-a1),sS-of);f=np.maximum(f,-(sS-of+.02));f=np.where(GX*s>.10,f,1);v,t=mc(f);o.append(Part(v,t,5,col,bone=b+1,hi=200,lo=55))
        f=np.maximum(np.maximum(-.045-aV[s],aV[s]-.04),sS-.030);f=np.maximum(f,-(sS-.012));f=np.where(GX*s>.3,f,1);v,t=mc(f);o.append(Part(v,t,5,col,bone=b+2,hi=170,lo=45))
        f=np.maximum(np.maximum(.06-aV[s],aV[s]-(Lv-.01)),sS-.022-.02*np.clip((aV[s]-Lv+.08)/.08,0,1));f=np.maximum(f,-(sS-.006));f=np.where(GX*s>.3,f,1);v,t=mc(f);o.append(Part(v,t,5,col,bone=b+2,hi=200,lo=50))
        k=P[14 if s>0 else 18]
        r=np.sqrt(((GX-k[0])/.066)**2+((GY-k[1])/.075)**2+((GZ-k[2]-.018)/.075)**2)-1;f=np.maximum(r*.066,-(sS-.008));f=np.maximum(f,k[2]-GZ-.01);v,t=mc(f);o.append(Part(v,t,5,col,bone=14 if s>0 else 18,hi=170,lo=45))
        f=np.maximum(np.maximum(.13-GY,GY-(k[1]-.05)),sS-.021);f=np.maximum(f,-(sS-.006));f=np.maximum(f,-.015-GZ);f=np.where(GX*s>0,f,1);v,t=mc(f);o.append(Part(v,t,5,col,bone=14 if s>0 else 18,hi=200,lo=50))
    if kind=='full':
        f=np.maximum(np.maximum(1.10-GY,GY-1.44),sS-.046);f=np.maximum(f,-(sS-.030));f=cutarm(f,.035);f=f-.010*np.exp(-((GX/.07)**2))*(GZ>0);f=gaussian_filter(f,.6);v,t=mc(f);o.append(Part(v,t,5,col,hi=650,lo=140))
    return o
def cape():
    nx,ny=15,16;v=[];sw=[]
    for j in range(ny):
        q=j/(ny-1);y=1.47-q*1.16;wd=.17+.17*q
        for i in range(nx):
            u=i/(nx-1)*2-1;x=u*wd*(1-.1*(1-q));z=-.115-.075*q-.05*np.sin(q*2.2)+.085*u*u*(1-q*.55)+(.012+.03*q)*np.sin(u*9+1)*min(1,q*3);v.append([x,y,z]);sw.append(q**1.4)
    t=[]
    for j in range(ny-1):
        for i in range(nx-1):a=j*nx+i;t+=[[a,a+1,a+nx],[a+1,a+nx+1,a+nx]]
    v=np.array(v);t=np.array(t);N=vnorm(v,t);
    if N[:,2].mean()>0:N=-N;t=t[:,::-1]
    m=len(v);v=np.concatenate([v,v-N*.008]);N=np.concatenate([N,-N]);t=np.concatenate([t,t[:,::-1]+m]);sw=np.array(sw*2)
    col=np.concatenate([np.tile(WH,(m,1)),np.tile([.55,.5,.5],(m,1))])
    return Part(v,t,2,col,tint=1,bone=2,hi=9999,lo=260,sway=sw*1.6,N=N,ao=False,local=True,uvs=1)
# ---------- weapons, in their own bone space (+Y along blade, grip at origin). bones 21 main, 22 off-hand, 23/24 bow limbs, 25 nock, 26 arrow
STL=(.92,.94,.98)
def sword(L=.86,gold=False):
    o=[];prof=[(0,.027),(.55,.022),(.85,.016),(.96,.009),(1,.0008)];v=[];t=[]
    for f,wd in prof:
        y=.075+f*L;v+=[[wd,y,0],[wd*.35,y,.0042],[-wd*.35,y,.0042],[-wd,y,0],[-wd*.35,y,-.0042],[wd*.35,y,-.0042]]
    for i in range(len(prof)-1):
        for j in range(6):k=(j+1)%6;A,B,C,D=i*6+j,i*6+k,(i+1)*6+k,(i+1)*6+j;t+=[[A,C,B],[A,D,C]]
    v=np.array(v);t=np.array(t);v2=v[t].reshape(-1,3);o.append(Part(v2,np.arange(len(v2)).reshape(-1,3),5,STL,bone=21,ao=False,local=True,hi=9e9,lo=9e9))
    G=(1.,.76,.34) if gold else (.55,.54,.55)
    v,t=tube([[-.105,.066,0],[-.05,.062,0],[0,.06,0],[.05,.062,0],[.105,.066,0]],[.010,.0085,.012,.0085,.010],6);o.append(Part(v,t,5,G,bone=21,ao=False,hi=9e9,lo=30))
    v,t=tube([[0,-.075,0],[0,.06,0]],.0145,7);o.append(Part(v,t,4,(.25,.13,.08),bone=21,ao=False,hi=9e9,lo=12))
    v,t=lathe([(0,-.115),(.018,-.11),(.026,-.095),(.018,-.08),(0,-.075)],8);o.append(Part(v,t,5,G,bone=21,ao=False,hi=9e9,lo=16));return o
def spear(L=2.35,lance=False):
    o=[];b=-.95 if not lance else -.75;r=.0155 if not lance else .021
    v,t=tube([[0,b,0],[0,b+L*.5,0],[0,b+L,0]],[r,r*(1.15 if lance else 1),r*.8],7);o.append(Part(v,t,6,(.72,.52,.34),bone=21,ao=False,hi=9e9,lo=9e9,uvs=1))
    y=b+L;v=[];t=[];prof=[(-.10,.016,.016),(0,.014,.014),(.035,.020,.008),(.10,.036,.008),(.20,.022,.006),(.34,.0008,.0008)]
    for f,a,c in prof:v+=[[a,y+f,0],[0,y+f,c],[-a,y+f,0],[0,y+f,-c]]
    for i in range(len(prof)-1):
        for j in range(4):k=(j+1)%4;A,B,C,D=i*4+j,i*4+k,(i+1)*4+k,(i+1)*4+j;t+=[[A,C,B],[A,D,C]]
    v=np.array(v);t=np.array(t);v2=v[t].reshape(-1,3);o.append(Part(v2,np.arange(len(v2)).reshape(-1,3),5,STL,bone=21,ao=False,local=True,hi=9e9,lo=9e9))
    if lance:
        v,t=lathe([(.022,.07),(.085,.075),(.095,.085),(.055,.13),(.024,.20)],14);o.append(Part(v,t,5,(.8,.8,.84),bone=21,ao=False,hi=9e9,lo=40))
        # pennant
        nx=8;v=[];t=[];sw=[]
        for i in range(nx+1):
            f=i/nx
            for j in(0,1):v.append([.005,y-.14-j*.20*(1-f)-.10*f,-.02-f*.42]);sw.append(f*.9)
        for i in range(nx):a=2*i;t+=[[a,a+1,a+2],[a+1,a+3,a+2]]
        v=np.array(v);t=np.array(t);m=len(v);t=np.concatenate([t,t[:,::-1]+m]);N=np.concatenate([np.tile([-1.,0,0],(m,1)),np.tile([1.,0,0],(m,1))]);v=np.concatenate([v,v+[.002,0,0]])
        o.append(Part(v,t,2,WH,tint=1,bone=21,ao=False,local=True,N=N,sway=np.array(sw*2),hi=9e9,lo=9e9))
    return o
def shield(kind,layer=9):
    # local: +Z outward face, +Y up. grip near origin
    o=[];nx,ny=11,13;v=[];uv=[];W_,H_=(.27,.80) if kind=='heater' else (.36,.72) 
    for j in range(ny):
        q=j/(ny-1);y=H_*.5-q*H_
        if kind=='heater':hw=W_*(1 if q<.38 else np.sqrt(max(0,1-((q-.38)/.62)**2))*.98+.02*(1-q))
        else:hw=W_*np.sqrt(max(1e-4,1-(q*2-1)**2))
        for i in range(nx):
            u=i/(nx-1)*2-1;x=u*max(hw,.004);z=.10+(.075*(1-(x/W_)**2) if kind=='heater' else .07*(1-(x/W_)**2-(y/(H_/2))**2));v.append([x,y,z]);uv.append([.5+x/W_*.48,.5+y/H_*.96])
    t=[]
    for j in range(ny-1):
        for i in range(nx-1):a=j*nx+i;t+=[[a,a+nx,a+1],[a+1,a+nx,a+nx+1]]
    v=np.array(v);t=np.array(t);N=vnorm(v,t);uv=np.array(uv)
    o.append(Part(v,t,layer,WH,bone=22,ao=False,local=True,N=N,uv=uv,hi=9e9,lo=90))
    o.append(Part(v-[0,0,.014],t[:,::-1],6,(.62,.45,.3),bone=22,ao=False,local=True,N=-N,hi=9e9,lo=60))
    rim=[];
    top=[(j,0) for j in range(ny)]+[(j,nx-1) for j in range(ny-1,-1,-1)]
    pts=np.array([v[j*nx+i] for j,i in top]);pts=np.concatenate([pts,v[[nx-1-k for k in range(1,nx-1)]],pts[:1]]) if kind=='heater' else np.concatenate([pts,pts[:1]])
    vv,tt=tube(pts-[0,0,.007],.0095,5);o.append(Part(vv,tt,5,(.62,.62,.66),bone=22,ao=False,hi=9e9,lo=110))
    if kind!='heater':vv,tt=lathe([(.075,0),(.07,.012),(.05,.035),(0,.05)],14);vv=vv[:,[0,2,1]]+[0,0,.165];o.append(Part(vv,tt[:,::-1],5,(.8,.8,.84),bone=22,ao=False,hi=9e9,lo=40))
    vv,tt=tube([[-.05,.0,.07],[-.03,0,.03],[.03,0,.03],[.05,0,.07]],.010,5);o.append(Part(vv,tt,4,(.3,.2,.12),bone=22,ao=False,hi=9e9,lo=0));return o
def bow():
    o=[]
    v,t=tube([[0,-.09,0],[0,0,.004],[0,.09,0]],[.0135,.0165,.0135],7);o.append(Part(v,t,4,(.30,.18,.10),bone=22,ao=False,hi=9e9,lo=9e9))
    for s,b in((1,23),(-1,24)):   # limb: origin at riser end, curve toward -Z (string side)
        pt=[[0,s*q*.66,-.17*q**1.9] for q in np.linspace(0,1,8)];v,t=tube(pt,np.linspace(.0145,.0062,8),6);o.append(Part(v,t,6,(.62,.36,.18),bone=b,ao=False,hi=9e9,lo=9e9,uvs=1))
        v,t=tube([[0,0,0],[0,s*.5,0]],.0016,4);o.append(Part(v,t,11,(.85,.8,.68),bone=27 if s>0 else 28,ao=False,hi=9e9,lo=0)) # string half, stretched at runtime
    return o
def arrow_parts(bone=26):
    o=[];v,t=tube([[0,0,0],[0,.76,0]],.0042,5);o.append(Part(v,t,6,(.85,.7,.5),bone=bone,ao=False,hi=9e9,lo=9e9))
    v,t=lathe([(.004,.75),(.010,.765),(0,.81)],5);o.append(Part(v,t,5,(.6,.6,.64),bone=bone,ao=False,hi=9e9,lo=9e9))
    for k in range(3):
        q=k*2.094;a=np.array([np.sin(q),0,np.cos(q)]);v=np.array([[0,.02,0]+a*.004,[0,.13,0]+a*.004,[0,.03,0]+a*.022,[0,.02,0]+a*.018]);t=np.array([[0,3,2],[0,2,1],[0,2,3],[0,1,2]]);o.append(Part(v,t,11,(.9,.88,.82),bone=bone,ao=False,local=True,hi=9e9,lo=9e9))
    return o
def quiver():
    a=np.array([-.10,1.36,-.155]);b=np.array([.12,.92,-.175]);v,t=tube([b,(a+b)/2,a],[.036,.045,.05],9);o=[Part(v,t,4,(.36,.23,.13),bone=2,hi=9e9,lo=50)]
    for i in range(9):
        q=i*2.4;c=a+np.array([np.cos(q)*.03,0,np.sin(q)*.03]);e=c+(a-b)/np.linalg.norm(a-b)*(.11+.03*np.sin(i*3));v,t=tube([c,e],.004,4);o.append(Part(v,t,6,(.8,.65,.45),bone=2,ao=False,hi=9e9,lo=0));v,t=tube([e-(a-b)*.10,e],.013,3,.3);o.append(Part(v,t,11,(.9,.87,.8),bone=2,ao=False,hi=9e9,lo=6))
    return o
# ---------- roles
WPN=dict(wsword=lambda:sword(.92,True),wspear=lambda:spear(2.5),wshield=lambda:shield('heater'),wbow=bow,warrow=arrow_parts,wquiver=quiver)
def role(name):
    if name in WPN:return WPN[name]()
    p=[];gl=(.34,.24,.16)
    if name!='knight':p+=[head_part(beard={'hero':(.20,.12,.07),'sword':(.36,.22,.12),'spear':(.16,.11,.08),'archer':(.45,.30,.17)}[name],hi=1500 if name=='hero' else 900),eye_part()]
    if name=='sword':
        s,fo=tun(2,WH,.036,.30,.60,-.02,1,1250,300);m,_=tun(1,(.86,.88,.92),.022,.24,.66,1.62,0,1100,260,cull=fo,amp=.003);p+=[s,m,coif(1,(.86,.88,.92)),legs(1,(.80,.82,.86)),boots(),belt()]+helm('nasal')+sword()+shield('heater')
    if name=='spear':
        t2,tf=tun(2,WH,.053,.30,.80,-.03,1,900,200,seed=4,amp=.005);s,fo=tun(3,(.82,.74,.60),.032,.24,.62,1.72,0,1500,340,amp=.004,cull=tf);p+=[s,coif(2,WH,1),legs(2,(.40,.33,.27)),boots((.26,.18,.12)),belt(off=.056)]+helm('kettle')+spear()+shield('round')
        p.append(t2)
    if name=='archer':
        s,fo=tun(2,WH,.028,.30,.70,1.55,1,1400,320,seed=2,amp=.009);p+=[s,coif(2,(.62,.58,.5),1),legs(2,(.42,.38,.30)),boots((.33,.23,.14),.30),belt(off=.038)]+helm('cap')+bow()+quiver()+arrow_parts()+sword(.62)
    if name=='knight':
        s,fo=tun(2,WH,.040,.32,.52,-.02,1,1250,300,seed=3);m,_=tun(1,(.86,.88,.92),.024,.26,.60,1.72,0,900,220,cull=fo,amp=.003);p+=[s,m,coif(1,(.8,.82,.86),mantle=False),legs(1,(.8,.82,.86)),boots((.25,.17,.11)),belt(off=.045)]+plate('limbs')+helm('great')+spear(3.1,True)+shield('heater');gl=(.75,.77,.8)
    if name=='hero':
        s,fo=tun(2,WH,.030,.30,.62,-.02,1,1100,260,seed=6);m,_=tun(1,(.8,.82,.86),.022,.24,.68,1.72,0,900,220,cull=fo,amp=.003);p+=[s,m,coif(1,(.8,.82,.86)),legs(1,(.8,.82,.86)),boots((.24,.15,.09)),belt((.34,.19,.10),off=.050,w_=.026)]+plate('full')+helm('hero')+[cape()]
        v,t=lathe([(.03,0),(.03,.008),(.018,.014),(0,.016)],14);v=v[:,[0,2,1]]+[0,1.045,.165];p.append(Part(v,t[:,::-1],5,(1.,.74,.32),bone=0,hi=9e9,lo=20,ao=False));gl=(.75,.77,.8)
    p+=[fist(1,gl,5 if gl[0]>.5 else 4)[0],fist(-1,gl,5 if gl[0]>.5 else 4)[0]];return p
UN=np.minimum(sS-.010,cone(.02,.28)+np.where(GY<.62,1,0))
def finish(ps,lod):
    out=dict(p=[],n=[],uv=[],c=[],w=[],b=[],s=[],l=[]);idx=[];base=0
    for q in ps:
        tg=q.hi if lod==0 else q.lo
        if tg<=0:continue
        v,t,N,c,sw=q.v,q.t,q.N,q.col,q.sway;uv0=q.uv
        if q.cull is not None:
            ins=samp(q.cull,v)<-.007;k=~ins[t].all(1);t=t[k]
        if len(t)>tg*1.15 and uv0 is None and not q.local or (lod and len(t)>tg*1.3):
            v2,t2=deci(v,t,tg);kt=cKDTree(v);_,ii=kt.query(v2);N2=N[ii];fn=vnorm(v2,t2);bad=(N2*fn).sum(1)<.2;N2[bad]=fn[bad];c=c[ii];sw=sw[ii] if sw is not None else None;uv0=uv0[ii] if uv0 is not None else None;v,t,N=v2,t2,N2
        # weights
        if q.bone is not None:wt=np.zeros((len(v),29));wt[:,q.bone]=1
        else:
            dd,ii=T.query(v,k=8);k=1/(dd+.012)**2;k/=k.sum(1,keepdims=True);wt=np.zeros((len(v),29));wt[:,:21]=(w[used][ii]*k[...,None]).sum(1)
            if q.skirt is not None:
                m=v[:,1]<1.02;tt=np.clip((.99-v[:,1])/.33,0,1)**.8;R=np.clip(v[:,0]/.16*.5+.5,0,1);R=R*R*(3-2*R);sk=np.zeros_like(wt);sk[:,0]=1-tt*.82;sk[:,13]=tt*.82*R;sk[:,17]=tt*.82*(1-R)
                mm=np.clip((1.03-v[:,1])/.06,0,1)[:,None]*(np.abs(v[:,0])<.4)[:,None]*(v[:,1]<1.03)[:,None];wt=wt*(1-mm)+sk*mm;sw=np.clip((.90-v[:,1])/.35,0,1)**1.3*.55
        o=np.argsort(-wt,1)[:,:4];ww=np.take_along_axis(wt,o,1);ww/=ww.sum(1,keepdims=True)
        # AO
        a=np.ones(len(v))
        if q.ao:
            for hh in(.02,.05,.09):a*=1-.33*np.clip(1-samp(UN,v+N*hh)/(hh*.8)-.25,0,1)
            if q.bone is None:a*=1-.45*np.clip((.02-samp(sS,v+[0,-.05,0]+N*.03))/.04,0,1)*(v[:,1]>1.3)*(np.abs(v[:,0])<.12)*(q.layer in(0,))
        if sw is None:sw=np.zeros(len(v))
        # uv: box projection in bone-aligned space
        if uv0 is None:
            if q.bone is None or q.bone<21:
                dom=np.argmax(wt[:,:21],1);R=Rg[dom];pa=np.einsum('nij,nj->ni',R,v-P[dom])+P[dom]*0;na=np.einsum('nij,nj->ni',R,N);arm_=((dom>=6)&(dom<=8))|((dom>=10)&(dom<=12))
            else:pa,na,arm_=v,N,np.zeros(len(v),bool)
            fn=na[t].mean(1);axx=np.argmax(np.abs(fn)*[1,.8,1],1);fa=arm_[t[:,0]]
            key=t*4+axx[:,None];uq,inv=np.unique(key,return_inverse=True);ov=uq//4;oa=uq%4;t=inv.reshape(-1,3)
            pp=pa[ov];U=np.where((oa==0)[:,None],pp[:,[2,1]],np.where((oa==1)[:,None],pp[:,[0,2]],pp[:,[0,1]]))
            U=np.where(arm_[ov][:,None],U[:,::-1],U);uv0=U/.42*q.uvs
        else:ov=np.arange(len(v))
        out['p'].append(v[ov]);out['n'].append(N[ov]);out['uv'].append(uv0);cc=np.clip(c[ov]*a[ov][:,None],0,1.27);out['c'].append(np.concatenate([cc,np.full((len(ov),1),q.tint)],1));out['w'].append(ww[ov]);out['b'].append(o[ov]);out['s'].append(sw[ov]);out['l'].append(np.full(len(ov),q.layer));idx.append(t+base);base+=len(ov)
    return {k:np.concatenate(v) for k,v in out.items()},np.concatenate(idx)
if __name__=='__main__':
    import pickle
    R={}
    for nme in sys.argv[1:] or['sword','spear','archer','knight','hero']+list(WPN):
        ps=role(nme)
        for l in(0,1):
            g,i=finish(ps,l);R[nme,l]=(g,i);print(nme,l,len(g['p']),len(i),flush=True)
        pickle.dump({'R':R,'P':P,'Rg':Rg,'gL':gripL,'gR':gripR},open('/tmp/sold.pkl' if len(sys.argv)<2 else '/tmp/sold_t.pkl','wb'))
