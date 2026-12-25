import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
N=512;y,x=np.mgrid[0:N,0:N]/N;R=np.random.RandomState(4)
def fbm(s,oc=5,seed=0,ax=(1,1)):
    r=np.random.RandomState(seed);o=np.zeros((N,N));a=1;t=0
    for i in range(oc):
        n=gf(r.normal(size=(N,N)),(s*ax[0]/2**i,s*ax[1]/2**i),mode='wrap');o+=a*n/n.std();t+=a;a*=.55
    return o/o.std()
def nrm(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l,dy/l
def out(alb,h,k,rough):
    nx,ny=nrm(h,k);return np.clip(alb,0,1),np.stack([nx*.5+.5,ny*.5+.5,np.clip(rough,0,1)],-1)
def mono(v,c=(1,1,1)):return v[...,None]*np.array(c)
L=[]
# 0 skin
f=fbm(6,5,1);p=fbm(1.2,2,2);L.append(out(mono(.93+.035*f+.02*p,(1,.98,.965)),p*.5+f*.2,.5,.55+.05*f))
# 1 mail: interlocked rings
h=np.zeros((N,N));C=32
for ro in(0,1):
    u=(x*C+.5*ro)%1-.5;v=(y*C*1+.5*ro)%1-.5;r=np.sqrt(u*u+v*v*1.0);tilt=(v if ro else -v)*.5
    h=np.maximum(h,np.where(np.abs(r-.40)<.17,np.sqrt(np.maximum(0,1-((r-.40)/.17)**2))+tilt*.7,0))
f=fbm(20,4,3);a=.16+.74*np.clip(h,0,1.2)**.8;a*=1+.10*f;rust=np.clip(fbm(26,4,5)-1.1,0,1)
al=mono(a,(.95,.97,1))*(1-rust[...,None]*.5)+mono(a*rust*.5,(1,.62,.36));L.append(out(al,h,2.4,.44+.25*(1-np.clip(h,0,1))+.1*rust))
# 2 linen/wool cloth
K=128;w=np.sin(x*K*2*np.pi)*np.sign(np.sin(y*K*np.pi))*.5+np.sin(y*K*2*np.pi)*.5;f=fbm(22,5,6);wr=fbm(9,3,7,(1,2.4));st=np.clip(fbm(40,5,8)-.7,0,2)
L.append(out(mono(np.clip(.86+.05*w+.05*f+.05*wr-.13*st,0,1),(1,.985,.965)),w*.35+wr*.55+f*.5,.7,.88+.05*w))
# 3 quilted gambeson
q=np.abs(((x*9)%1)-.5)*2;ph=1-q**3.0;stx=np.exp(-((q-1)/.05)**2);row=np.exp(-((((y*9)%1)-.5)/.03)**2)*.35;f=fbm(16,5,9)
h=ph*1.6-row*.5+w*.05+f*.10;L.append(out(mono(np.clip(.60+.30*ph+.05*f+.03*w-.12*st,0,1),(1,.97,.9)),h,2.3,.92+0*x))
# 4 leather
pts=R.rand(900,2);from scipy.spatial import cKDTree
pp=np.concatenate([pts+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);d,_=cKDTree(pp).query(np.stack([x,y],-1).reshape(-1,2),k=2);cr=np.clip((d[:,1]-d[:,0]).reshape(N,N)*90,0,1)
f=fbm(18,5,10);sc=np.clip(fbm(3,3,11,(1,9))-1.4,0,1);L.append(out(mono(np.clip(.72+.16*cr+.09*f+.18*sc,0,1),(1,.96,.92)),cr*.9+f*.4,1.1,.62-.1*cr+.12*f*.5))
# 5 steel plate
s1=fbm(1.0,2,12,(.6,16));s2=fbm(1.0,2,13,(14,.6));f=fbm(24,5,14);dn=fbm(34,2,15);sc=np.zeros((N,N))
for i in range(130):
    a=R.rand()*6.3;l=R.randint(12,110);px,py=R.rand(2)*N
    for t in range(l):sc[int(py+np.sin(a)*t)%N,int(px+np.cos(a)*t)%N]=R.rand()*.5+.5
sc=gf(sc,.6,mode='wrap')*1.6;ru=np.clip(fbm(14,5,16)-1.5,0,1)
al=mono(.80+.03*f+.025*s1+.02*s2-.12*np.clip(-f-1,0,1)+.1*sc,(.96,.98,1));al=al*(1-ru[...,None]*.6)+mono(ru*.6*.45,(1,.66,.42));L.append(out(al,dn*1.6-sc*.7+s1*.06,.55,.30+.05*s1+.07*f+.25*ru+.1*sc))
# 6 wood
g=np.sin((x*14+.6*fbm(40,3,17,(4,1)))*2*np.pi)*.5+.5;f=fbm(2,3,18,(16,.7));L.append(out(mono(np.clip(.70+.17*g+.08*f,0,1),(1,.93,.84)),g*.4+f*.5,.9,.68+.08*f))
# 7 horse coat: short directional hair
hr=fbm(1.2,3,19,(5,.55));f=fbm(34,5,20);dp=fbm(16,3,21);L.append(out(mono(np.clip(.84+.055*hr+.05*f+.025*dp,0,1),(1,.98,.96)),hr*.35,.45,.50+.07*hr+.05*f))
# 8 hair strands
hr=fbm(1.6,3,22,(26,.7));L.append(out(mono(np.clip(.70+.17*hr,0,1.1)),hr,.9,.52+.08*hr))
# 9,10 shields: R=field mask (team) G=shade B=gold mask ; art drawn with PIL
from PIL import ImageDraw,ImageFilter
def sh(kind):
    S=2048;m=Image.new('L',(S,S),0);D=ImageDraw.Draw(m);c=S/2
    def poly(p,f=255):D.polygon([(c+a*S/2,c+b*S/2) for a,b in p],fill=f)
    if kind==0: # ours: sun over chevron
        poly([(-1,.34),(0,-.10),(1,.34),(1,.56),(0,.12),(-1,.56)])
        for i in range(16):
            a=i*np.pi/8;r=.40 if i%2==0 else .31;w_=.075;poly([(np.sin(a-w_*2)*.17,-.42-np.cos(a-w_*2)*.17),(np.sin(a)*r,-.42-np.cos(a)*r),(np.sin(a+w_*2)*.17,-.42-np.cos(a+w_*2)*.17)])
        D.ellipse([c-.19*S/2,c-(.42+.19)*S/2,c+.19*S/2,c-(.42-.19)*S/2],fill=255);D.ellipse([c-.13*S/2,c-(.42+.13)*S/2,c+.13*S/2,c-(.42-.13)*S/2],fill=0);D.ellipse([c-.09*S/2,c-(.42+.09)*S/2,c+.09*S/2,c-(.42-.09)*S/2],fill=255)
    else: # rivals: quartered with a stag-horn fork
        poly([(-1,-1),(0,-1),(0,0),(-1,0)]);poly([(0,0),(1,0),(1,1),(0,1)])
        m2=Image.new('L',(S,S),0);E=ImageDraw.Draw(m2)
        def ln(p,w_):E.line([(c+a*S/2,c+b*S/2) for a,b in p],fill=255,width=int(w_*S/2),joint='curve')
        ln([(0,.52),(0,.05)],.11)
        for s in(-1,1):ln([(0,.10),(s*.22,-.08),(s*.36,-.34),(s*.30,-.60)],.09);ln([(s*.24,-.10),(s*.50,-.26)],.075);ln([(s*.35,-.30),(s*.56,-.52)],.07);ln([(s*.12,-.0),(s*.13,-.30)],.07)
        A=np.array(m)^np.array(m2);m=Image.fromarray(A)
    return np.array(m.resize((N,N),Image.LANCZOS))/255.
for k in(0,1):
    m=sh(k);f=fbm(18,5,30+k);ch=np.clip(fbm(7,5,33+k)-1.35,0,1)*1.4;sc=np.zeros((N,N))
    for i in range(46):
        a=R.normal()*.7+(.8 if i%2 else 2.3);l=R.randint(20,150);px,py=R.rand(2)*N
        for t in range(l):sc[int(np.clip(py+np.sin(a)*t,0,N-1)),int(np.clip(px+np.cos(a)*t,0,N-1))]=1
    sc=np.clip(gf(sc,.9)*2.2,0,1);wear=np.clip(ch+sc,0,1);sd=np.clip(.86+.05*f+.05*(g-.5)-.1*st*.5,0,1)
    a,b=out(np.stack([m,sd,1-wear],-1),-wear*1.2+m*.25+g*.15,1.2,.55+.25*wear);L.append((a,b))
L.append(out(mono(.96+.02*fbm(8,4,40)),fbm(8,4,41)*.1,.3,.6+0*x))
A=np.concatenate([a for a,_ in L]);B=np.concatenate([b for _,b in L])
Image.fromarray((np.clip(A,0,1)*255).astype('uint8')).save('/tmp/mat_a.webp',quality=86,method=6);Image.fromarray((np.clip(B,0,1)*255).astype('uint8')).save('/tmp/mat_n.webp',quality=90,method=6)
import os;print(len(L),os.path.getsize('/tmp/mat_a.webp'),os.path.getsize('/tmp/mat_n.webp'))
W=Image.fromarray((np.clip(np.concatenate([np.concatenate([L[i*6+j][0] for j in range(6)],1) for i in range(2)]),0,1)*255).astype('uint8')).resize((1536,512));W.save('/tmp/mat.png')
