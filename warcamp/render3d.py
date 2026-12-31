"""Makes the camps and the keeps: small 3D models drawn with ray marching, lit like the Sky Archer art. python3 render3d.py"""
import numpy as np, sys, os
from PIL import Image, ImageFilter
from multiprocessing import Pool
f32=np.float32
def L(v,ax=-1): return np.sqrt((v*v).sum(ax))
# ---- shapes: p is (N,3), y up ----
def cyl(cx,cy,cz,r,h,rd=.6):
    def f(p):
        a=np.hypot(p[:,0]-cx,p[:,2]-cz)-r+rd; b=np.abs(p[:,1]-cy-h/2)-h/2+rd
        return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-rd
    return f
def cone(cx,cy,cz,r0,r1,h,fold=0,n=12,curve=0,ph=0):
    s=np.hypot(r0-r1,h)/h
    def f(p):
        x=p[:,0]-cx;z=p[:,2]-cz;t=np.clip((p[:,1]-cy)/h,0,1);a=np.hypot(x,z)
        R=r0+(r1-r0)*(t**(1-curve) if curve else t)
        if fold: R=R+fold*(1-t)*np.cos(np.arctan2(z,x)*n+ph)
        d=(a-R)/s; return np.maximum(d,np.abs(p[:,1]-cy-h/2)-h/2)*.75
    return f
def box(cx,cy,cz,a,b,c,rd=.5,ry=0,rz=0):
    co,si=np.cos(ry),np.sin(ry);cz2,sz2=np.cos(rz),np.sin(rz)
    def f(p):
        x=p[:,0]-cx;y=p[:,1]-cy;z=p[:,2]-cz
        x,z=co*x-si*z,si*x+co*z
        x,y=cz2*x+sz2*y,-sz2*x+cz2*y
        q=np.stack([np.abs(x)-a+rd,np.abs(y)-b+rd,np.abs(z)-c+rd],1)
        return L(np.maximum(q,0))+np.minimum(q.max(1),0)-rd
    return f
def sph(cx,cy,cz,r):
    return lambda p: L(p-np.array([cx,cy,cz],f32))-r
def torus(cx,cy,cz,R,r):
    return lambda p: np.hypot(np.hypot(p[:,0]-cx,p[:,2]-cz)-R,p[:,1]-cy)-r
def cap(a,b,r):
    a=np.array(a,f32);b=np.array(b,f32);ab=b-a;k=(ab*ab).sum()
    def f(p):
        t=np.clip(((p-a)@ab)/k,0,1);return L(p-a-t[:,None]*ab)-r
    return f
def flag(x,y,z,l,h,w=1.2,ph=0):
    def f(p):
        u=(p[:,0]-x)/l;q=np.clip(u,0,1);zz=z+np.sin(q*5.5+ph)*w*q
        hh=h*(1-.75*q);d=np.stack([np.abs(p[:,0]-x-l/2)-l/2,np.abs(p[:,1]-y)-hh,np.abs(p[:,2]-zz)-.45],1)
        return (L(np.maximum(d,0))+np.minimum(d.max(1),0))*.6
    return f
def banner(cx,y0,z,w,h):
    def f(p):
        zz=z+np.sin((p[:,1]-y0)*.18)*.5;t=np.clip((y0-p[:,1])/h,0,1)
        notch=np.abs(p[:,0]-cx)*.5
        d=np.stack([np.abs(p[:,0]-cx)-w,p[:,1]-y0,(y0-h+4-notch)-p[:,1],np.abs(p[:,2]-zz)-.5],1)
        return d.max(1)*.7
    return f
def crenel(cx,y,cz,R,n,a,b,c):
    out=[]
    for i in range(n):
        t=i/n*2*np.pi+.2; out.append(box(cx+np.cos(t)*R,y,cz+np.sin(t)*R,a,b,c,.7,ry=-(t)))
    def f(p):
        return np.min([o(p) for o in out],0)
    # fold by angle to stay fast
    def g(p):
        x=p[:,0]-cx;z=p[:,2]-cz;r=np.hypot(x,z);t=np.arctan2(z,x)-.2;k=2*np.pi/n;t=(t+k/2)%k-k/2
        q=np.stack([np.abs(r-R)-c+.6,np.abs(p[:,1]-y)-b+.6,np.abs(r*np.sin(t))-a+.6],1)
        return (L(np.maximum(q,0))+np.minimum(q.max(1),0)-.6)*.9
    return g
# ---- surface colours ----
H=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],f32)**2.2
def nhash(a,b):
    v=np.sin(a*127.1+b*311.7)*43758.5453; return v-np.floor(v)
def vnoise(x,y):
    i=np.floor(x);j=np.floor(y);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (nhash(i,j)*(1-u)+nhash(i+1,j)*u)*(1-v)+(nhash(i,j+1)*(1-u)+nhash(i+1,j+1)*u)*v
def plain(c,g=.2,n=.12):
    c=H(c)
    def f(p,N): return c*(1-n+2*n*vnoise(p[:,0]*.35+p[:,2]*.2,p[:,1]*.35))[:,None],g,None
    return f
def cloth(cx,cz,a,b,n,mix=.5):
    A,B=H(a),H(b)
    def f(p,N):
        t=np.arctan2(p[:,2]-cz,p[:,0]-cx)/(2*np.pi)*n;s=(t-np.floor(t))
        m=np.clip((np.abs(s-.5)-.25)*40,-.5,.5)[:,None]+.5
        w=.9+.2*vnoise(p[:,0]*.8,p[:,1]*.8)+.06*np.sin(p[:,1]*3.2)
        seam=np.clip(np.minimum(np.abs(s-.25),np.abs(s-.75))*60,0,1)*.25+.75
        return (A*(1-m)+B*m)*(w*seam)[:,None],.12,None
    return f
def brick(cx,cz,c,bw=9,bh=5,moss=0,flat=False,mort=.55):
    c=H(c)
    def h(p,N=None):
        u=(p[:,0]-cx) if flat else np.arctan2(p[:,2]-cz,p[:,0]-cx)*np.maximum(np.hypot(p[:,0]-cx,p[:,2]-cz),1)
        r=np.floor(p[:,1]/bh);u=u/bw+.5*(r%2);i=np.floor(u);fu=np.abs(u-i-.5);fv=np.abs(p[:,1]/bh-r-.5)
        e=np.maximum((fu-.5)*bw,(fv-.5)*bh);m=np.clip(-e/.55,0,1);return m,i,r
    def f(p,N):
        m,i,r=h(p);v=nhash(i,r);n=vnoise(p[:,0]*.9+p[:,2],p[:,1]*.9)
        col=c*(.72+.42*v+.22*(n-.5))[:,None]
        if moss:
            g=np.clip((vnoise(p[:,0]*.09+7,p[:,1]*.09)-.5)*3-(p[:,1]/140),0,1)*moss;col=col*(1-g[:,None])+H('#5c8a3a')*g[:,None]
        return col*(mort+(1-mort)*m)[:,None],.12,lambda q:-(1-h(q)[0])*.5+.25*vnoise(q[:,0]*.8+q[:,2],q[:,1]*.8)
    return f
def wood(c,vert=True):
    c=H(c)
    def f(p,N):
        g=vnoise((p[:,0]+p[:,2])*1.6,p[:,1]*.12) if vert else vnoise((p[:,1]+p[:,2])*1.6,p[:,0]*.12)
        return c*(.6+.7*g)[:,None],.15,None
    return f
def tiles(cx,cz,c,bh=4,n=26):
    c=H(c)
    def h(q):
        r=np.floor(q[:,1]/bh);t=np.arctan2(q[:,2]-cz,q[:,0]-cx)/(2*np.pi)*n+.5*(r%2);i=np.floor(t);return r,i,t-i,q[:,1]/bh-r
    def f(p,N):
        r,i,u,v=h(p);return c*(.75+.4*nhash(i,r))[:,None]*(.55+.45*np.clip(np.minimum(v*5,np.minimum(u,1-u)*7),0,1))[:,None],.5,None
    return f
gold=plain('#ffc02e',.95,.05)
def glow(c):
    c=H(c)
    def f(p,N): return c*1.0,-1,None
    return f
# ---- camera, light ----
PIT=np.radians(13);YAW=np.radians(-24)
def basis():
    fw=np.array([np.sin(YAW)*np.cos(PIT),-np.sin(PIT),-np.cos(YAW)*np.cos(PIT)],f32)
    rt=np.array([np.cos(YAW),0,np.sin(YAW)],f32);up=np.cross(rt,fw);return rt,up.astype(f32),fw
KEY=np.array([-.55,.72,.62],f32);KEY/=L(KEY)
def render(prims,mats_list,x0,x1,y0,y1,ppu,ss=2):
    rt,up,fw=basis();s=ppu*ss;W=int((x1-x0)*s);Hh=int((y1-y0)*s)
    X,Y=np.meshgrid((np.arange(W)+.5)/s+x0,y1-(np.arange(Hh)+.5)/s);N=W*Hh
    ro=(X.reshape(-1,1)*rt+Y.reshape(-1,1)*up-fw*260).astype(f32)
    def sd(p): return np.min([f(p) for f,_ in prims],0)
    t=np.zeros(N,f32);act=np.arange(N);hit=np.zeros(N,bool)
    for _ in range(150):
        d=sd(ro[act]+t[act,None]*fw).astype(f32);t[act]+=d*.9
        h=d<.04;hit[act[h]]=1;act=act[(~h)&(t[act]<520)]
        if not len(act):break
    I=np.nonzero(hit)[0];p=ro[I]+t[I,None]*fw
    D=np.stack([f(p) for f,_ in prims],1);mid=D.argmin(1);del D
    def grad(fn,p,e):
        g=np.zeros_like(p)
        for k in range(3):
            o=np.zeros(3,f32);o[k]=e;g[:,k]=(fn(p+o)-fn(p-o))/(2*e)
        return g
    n=grad(sd,p,.12);n/=np.maximum(L(n),1e-5)[:,None]
    ao=np.ones(len(p),f32)
    for k,(e,w) in enumerate([(1.2,.35),(3,.22),(7,.09),(14,.035)]): ao-=np.clip(e-sd(p+n*e),0,None)*w/1.0*(.6)
    ao=np.clip(ao,.18,1)
    sh=np.ones(len(p),f32);tt=np.full(len(p),1.2,f32);a=np.arange(len(p))
    for _ in range(45):
        d=sd(p[a]+n[a]*.5+KEY*tt[a,None]);sh[a]=np.minimum(sh[a],np.clip(7*d/tt[a],0,1));tt[a]+=np.clip(d,.8,14);a=a[(sh[a]>.02)&(tt[a]<150)]
        if not len(a):break
    outs=[]
    for mats in mats_list:
        col=np.zeros((len(p),3),f32);gl=np.zeros(len(p),f32);nn=n.copy()
        for m in range(len(prims)):
            q=np.nonzero(mid==m)[0]
            if not len(q):continue
            c,g,b=mats[m](p[q],n[q]);col[q]=c;gl[q]=g
            if b is not None:
                gr=grad(b,p[q],.25);v=n[q]-gr*.9;nn[q]=v/np.maximum(L(v),1e-5)[:,None]
        dif=np.clip(nn@KEY,0,1)*sh;sky=.5+.5*nn[:,1];hv=KEY-fw;hv/=L(hv)
        sp=np.clip(nn@hv,0,1)**40*sh;fr=np.clip(1+nn@fw,0,1)**3
        bnc=np.clip(-nn[:,1]*.5+.5,0,1)
        out=col*(dif[:,None]*np.array([2.5,2.3,1.95],f32)+(sky*ao)[:,None]*np.array([.42,.52,.78],f32)+(bnc*ao)[:,None]*np.array([.22,.2,.12],f32))
        metal=(gl>.8)[:,None];rf=.5+.5*np.sin((nn@up)*5+1.2);out=np.where(metal,out*.55+col*(rf*1.3)[:,None]*np.array([1.2,1.,.75],f32),out)
        out+=(sp*np.clip(gl,0,1)*1.4)[:,None]+(fr*ao*.35)[:,None]*np.array([.6,.75,1.],f32)
        em=gl<0;out[em]=col[em]*(1.1+1.2*(1-np.clip(1+n[em]@fw,0,1)))[:,None]
        out=out/(1+out*.28);out=np.clip(out,0,1)**(1/2.2)
        im=np.zeros((N,4),f32);im[I,:3]=out;im[I,3]=1;im=Image.fromarray((im.reshape(Hh,W,4)*255).astype('uint8'))
        # dark outline like the other art
        A=im.getchannel('A');k=max(3,int(1.15*s)//2*2+1);big=A.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(ss*.5))
        o=Image.new('RGBA',im.size,(24,14,40,0));o.putalpha(big);o.alpha_composite(im);outs.append(o.resize((W//ss,Hh//ss),Image.LANCZOS))
    return outs
# ---- models ----
def tent(st,a,b):
    """returns [(sdf, colour)]"""
    P=[];cl=lambda x=0,z=0,n=12:cloth(x,z,a,b,n);pole=wood('#7a4a26')
    def ent(x,z,r,h):  # the way in: a dark arch with a cloth flap each side
        s,c=np.sin(.30),np.cos(.30)
        P.append((box(x+s*(r+1.5),h*.42,z+c*(r+1.5),r*.27,h*.46,1.8,.5,ry=.30),plain('#1a1030',.0)))
        P.append((cap((x+s*r-r*.33,h*.92,z+c*r+1.5),(x+s*r-r*.44,1,z+c*r+2.5),2.1),plain(a,.1)))
        P.append((cap((x+s*r+r*.29,h*.92,z+c*r+.3),(x+s*r+r*.40,1,z+c*r+.6),2.1),plain(a,.1)))
    def flg(x,y,z,l=17,h=5):
        P.append((cap((x,y,z),(x,y+17,z),.9),pole if st<2 else gold));P.append((sph(x,y+18,z,1.9),gold));P.append((flag(x+.6,y+12,z,l,h,2.2,x),plain(a,.1)))
    if st==1:
        P+= [(cone(0,0,0,30,27,21,.8,12),cl()),(cone(0,19,0,36,2,36,1.2,12,.18),cl())];ent(0,0,28,21);flg(0,53,0)
        P+= [(cyl(-33,0,15,6.5,13),wood('#a06a36')),(torus(-33,3.5,15,6.6,.8),plain('#6a6a78',.5)),(torus(-33,10,15,6.6,.8),plain('#6a6a78',.5)),(box(33,5,17,6,5,6,.6,ry=.5),wood('#b07a40',False))]
    if st==2:
        P+= [(cone(0,0,0,33,30,25,.9,12),cl()),(cone(0,23,0,40,2,42,1.4,12,.2),cl()),(torus(0,23,0,39.2,1.5),gold),(torus(0,45,0,18.5,1.1),gold)];ent(0,0,31,25);flg(0,63,0,20,6)
        for s in(-1,1): P.append((cap((s*42,0,12),(s*42,30,12),1.5),wood('#8a5a2c')));P.append((sph(s*42,32,12,2.6),gold));P.append((banner(s*42,28,14,5,19),plain(a,.1)))
    if st==3:
        for s in(-1,1): P+= [(cone(s*31,0,4,15,14,24,.5,8),cl(s*31,4,8)),(cone(s*31,23,4,19,1,24,.8,8,.2),cl(s*31,4,8)),(torus(s*31,23,4,18.6,1.2),gold),(sph(s*31,48,4,2.4),gold)]
        P+= [(cone(0,0,0,32,29,31,.9,12),cl()),(cone(0,29,0,39,17,19,1.4,12,.1),cl()),(cyl(0,46,0,16,9),cl()),(cone(0,54,0,22,1.5,31,1,12,.22),cl()),(torus(0,29,0,38.3,1.6),gold),(torus(0,54,0,21.6,1.3),gold)];ent(0,0,30.5,29);flg(0,83,0,23,7)
        P.append((sph(8.5,42,24,3.6),glow('#7ff0ff')));P.append((torus(0,46.5,0,17,1.1),gold))
    return P
def tower(P,x,z,r,h,st,mat,roof=None,rh=0):
    P+= [(cone(x,0,z,r*1.12,r,h),mat),(cyl(x,h-1,z,r*1.18,6),mat)]
    if roof: P+= [(cyl(x,h+4,z,r*.98,9),mat),(cone(x,h+12,z,r*1.35,.8,rh,0,1,.0),tiles(x,z,roof)),(torus(x,h+12.5,z,r*1.32,1.1),gold if st>3 else wood('#6a4424')),(sph(x,h+13+rh,z,2.3),gold)]
    else: P.append((crenel(x,h+8,z,r*1.06,max(7,int(r/2)),2.9,3.6,2.4),mat))
    for y in(h*.35,h*.68):
        s,c=np.sin(.42),np.cos(.42);P.append((box(x+s*r*1.03,y,z+c*r*1.03,1.7,4.2,1.2,.5,ry=.42),plain('#1a1030' if st<4 else '#ffdf7a',0) if st<4 else glow('#ffc85a')))
def gate(P,x,z,r,h,st,mat):
    s,c=np.sin(.5),np.cos(.5);
    P.append((box(x+s*r,h*.45,z+c*r,r*.40,h*.5,2.2,2.5,ry=.5),plain('#cfc6b4' if st>3 else '#8d8796')));P.append((box(x+s*(r+1.6),h*.40,z+c*(r+1.6),r*.29,h*.42,1.8,2,ry=.5),wood('#7a4a26')))
    for y in(.2,.6): P.append((box(x+s*(r+3),h*y,z+c*(r+3),r*.29,1.1,1,.4,ry=.5),gold if st>2 else plain('#55586a',.5)))
def keep(st):
    P=[]
    if st==1:
        w=wood('#a8713c')
        for i in range(16):
            t=i/16*2*np.pi;x,z=np.cos(t)*30,np.sin(t)*30;P.append((cyl(x,0,z,6.3,46+3*np.sin(i*2.3),1),w));P.append((cone(x,45+3*np.sin(i*2.3),z,5.6,.4,9),wood('#d9a566')))
        P+= [(torus(0,14,0,36,1.8),plain('#8a6a3a')),(torus(0,36,0,36,1.8),plain('#8a6a3a')),(cyl(0,40,0,19,42,1),wood('#8f5d30')),(cyl(0,80,0,26,4),wood('#b07a40',False)),(crenel(0,88,0,24.5,11,3.6,5,1.4),w)]
        for s in(-1,1): P.append((cap((s*18,82,10),(s*18,108,10),1.5),w));P.append((cap((s*18,82,-10),(s*18,108,-10),1.5),w))
        P.append((cone(0,106,0,31,1,26),tiles(0,0,'#c4683a',4.5,20)));gate(P,0,0,36,34,1,w)
        P+= [(cap((0,130,0),(0,152,0),1),w),(flag(.6,146,0,24,7,2.5),plain('#3b78e8'))]
    if st==2:
        m=brick(0,0,'#a9a29a',moss=.8);tower(P,0,0,31,92,2,m);gate(P,0,0,33,36,2,m)
        m2=brick(-38,8,'#9d968f',moss=.8);tower(P,-38,10,15,58,2,m2,'#4a72c8',26);P+= [(cap((0,95,0),(0,142,0),1.2),wood('#7a4a26')),(flag(.6,134,0,28,8,2.8),plain('#3b78e8'))]
    if st==3:
        m=brick(0,0,'#b3b0b8');tower(P,0,0,30,104,3,m,'#3c6ae0',44);gate(P,0,0,32,40,3,m)
        for x,z,h in((-40,8,68),(37,-14,80)): tower(P,x,z,15.5,h,3,brick(x,z,'#a6a3ac'),'#3c6ae0',30)
        P+= [(banner(-3,86,33,7,34),plain('#3b78e8')),(cap((0,158,0),(0,180,0),1),gold),(flag(.6,174,0,24,7,2.5),plain('#3b78e8')),(torus(0,104,0,36,1.4),gold)]
    if st==4:
        m=brick(0,0,'#efe6d6',mort=.75);tower(P,0,0,30,112,4,m,'#7a3fe0',50);gate(P,0,0,32,42,4,m)
        for x,z,h in((-40,10,74),(38,-12,92),(-20,-24,132)): tower(P,x,z,14.5,h,4,brick(x,z,'#e8dcc8',mort=.75),'#7a3fe0',34)
        P+= [(banner(-3,94,33,8,40),plain('#7a3fe0')),(torus(0,112,0,36.4,1.8),gold),(torus(0,50,0,34,1.4),gold),(cap((0,172,0),(0,190,0),1),gold),(flag(.6,186,0,26,7.5,2.5),plain('#7a3fe0'))]
    if st==5:
        m=brick(0,0,'#fff3d8',mort=.8);tower(P,0,0,31,118,5,m,'#ffb824',52);gate(P,0,0,33,46,5,m)
        for x,z,h in((-41,12,82),(40,-10,100),(-22,-26,146),(25,-28,134)): tower(P,x,z,14.5,h,5,brick(x,z,'#fbe9c8',mort=.8),'#ffb824',36)
        P+= [(banner(-3,100,34,8.5,44),plain('#e23a4a')),(torus(0,118,0,37.6,2.2),gold),(torus(0,56,0,35,1.7),gold),(torus(0,22,0,36,1.7),gold),(sph(0,190,0,7),glow('#6fe8ff')),(torus(0,190,0,10.5,1.2),gold)]
    return P
TC=[('#2f6fe6','#f6ecd2'),('#2f9e48','#f6ecd2'),('#d8862a','#fff0cc'),('#cf3340','#f8e6d0'),('#1fa7a8','#eafff2'),('#7d3fd6','#ffe9a8')]
def job(j):
    k,st=j
    if k=='t':
        pr=tent(st,*TC[0]);ms=[[c for _,c in tent(st,*t)] for t in TC];R=[(-58,58,-16,92),(-62,62,-16,108),(-66,66,-16,122)][st-1]
        for i,im in enumerate(render(pr,ms,*R,3)): im.save(f'art/r3/tent{i}_{st}.png')
    else:
        pr=keep(st);T=[172,162,200,212,218][st-1];im=render(pr,[[c for _,c in pr]],-72,72,-12,T,3)[0];im.save(f'art/r3/keep{st}.png')
    return j
if __name__=='__main__':
    os.makedirs('art/r3',exist_ok=True);J=[('t',i) for i in(1,2,3)]+[('k',i) for i in range(1,6)]
    if len(sys.argv)>1: J=[(a[0],int(a[1])) for a in sys.argv[1:]]
    with Pool(int(os.environ.get('N',4))) as p:
        for j in p.imap_unordered(job,J): print(j,flush=True)
