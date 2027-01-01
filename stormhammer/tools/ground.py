# Paints the arena floor: R light and dark, G stone mask, B glowing runes, plus a bump map
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
N=2048;S=40.;rs=np.random.RandomState(4)
def noise(f):
    a=rs.rand(f,f);return np.clip(zoom(a,N/f,order=3,mode='grid-wrap',grid_mode=True)[:N,:N],0,1)
def fbm(f,o=5):
    t=0;w=.5;s=0
    for i in range(o):t=t+noise(f*2**i)*w;s+=w;w*=.5
    return t/s
y,x=np.mgrid[0:N,0:N]/N*S-S/2
n=fbm(6);d=fbm(40,5)
wx=x+(fbm(24,3)-.5)*.5;wy=y+(fbm(24,3)-.5)*.5
r=np.hypot(wx,wy);a=np.arctan2(wy,wx)
H=np.zeros((N,N));pave=np.zeros((N,N));tone=np.ones((N,N))*.5;rune=np.zeros((N,N))
edges=[0,1.5,2.7,3.9,4.75,6.1,7.6,9.1]
for i in range(len(edges)-1):
    r0,r1=edges[i],edges[i+1];m=(r>=r0)&(r<r1);k=[1,7,12,36,22,28,32][i];off=rs.rand()
    u=(a/(2*np.pi)+off)%1*k;c=np.floor(u).astype(int)%k;fu=u-np.floor(u);mid=(r0+r1)/2
    de=np.minimum(np.minimum(fu,1-fu)*2*np.pi*mid/k if k>1 else 9,np.minimum(r-r0 if r0 else 9,r1-r))
    hh=rs.rand(k);keep=rs.rand(k)>[0,0,0,0,.06,.2,.5][i]
    e=np.clip(de/.13,0,1)**.6;h=e*(.8+.35*hh[c])+(d-.5)*.35
    H=np.where(m&keep[c],h,H);tone=np.where(m&keep[c],.35+.45*hh[c]+(d-.5)*.5,tone);pave=np.where(m&keep[c],np.clip(de/.07,0,1),pave)
# runes carved in the narrow ring, plus a bolt in the middle
R=np.hypot(x,y);A=np.arctan2(y,x)
def seg(px,py,x0,y0,x1,y1):
    t=np.clip(((px-x0)*(x1-x0)+(py-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1);return np.hypot(px-x0-t*(x1-x0),py-y0-t*(y1-y0))
D=np.full((N,N),9.)
for k in range(18):
    t=A-k*np.pi/9-np.pi/18;t=(t+np.pi)%(2*np.pi)-np.pi;u=t*4.32;v=R-4.32;near=(abs(u)<.6)&(abs(v)<.5)
    pts=[(-.18+.18*rs.randint(0,3),-.24+.16*rs.randint(0,4)) for _ in range(5)]
    for p,q in zip(pts,pts[1:]):
        if p!=q:D=np.where(near,np.minimum(D,seg(u,v,*p,*q)),D)
for s in [(.35,-.95,-.4,.1),(-.4,.1,.35,-.02),(.35,-.02,-.3,1.)]:D=np.minimum(D,seg(x,y,*s))
D=np.minimum(D,abs(R-1.28));D=np.minimum(D,np.where(R>3,abs(R-3.95)+.01,9));D=np.minimum(D,np.where(R<5,abs(R-4.7)+.01,9))
rune=np.clip(1-(D-.03)/.035,0,1)*(.55+.45*(fbm(30,3)>.42));H=H-np.clip(1-(D-.03)/.05,0,1)*.45
# pebbles and dirt outside
gr=1-np.clip(pave,0,1)
P=np.full((N,N),0.)
for _ in range(420):
    q=rs.rand()*2*np.pi;p=8+rs.rand()*10.5;cx,cy=p*np.cos(q),p*np.sin(q);w=.07+rs.rand()**3*.33
    i0,i1=[int(np.clip((cy+o*w*1.6+S/2)/S*N,0,N)) for o in(-1,1)];j0,j1=[int(np.clip((cx+o*w*1.6+S/2)/S*N,0,N)) for o in(-1,1)]
    X=x[i0:i1,j0:j1]-cx;Y=y[i0:i1,j0:j1]-cy;g=rs.rand()*3;u=X*np.cos(g)+Y*np.sin(g);v=(-X*np.sin(g)+Y*np.cos(g))*1.35
    h=np.clip(1-np.hypot(u,v)/w+(d[i0:i1,j0:j1]-.5)*.9,0,1)**.5*min(1,w*5)
    pv=pave[i0:i1,j0:j1];ok=(h>.15)&(pv<.5);H[i0:i1,j0:j1]=np.where(ok,h*.9,H[i0:i1,j0:j1]);tone[i0:i1,j0:j1]=np.where(ok,.3+.5*rs.rand()+(d[i0:i1,j0:j1]-.5)*.4,tone[i0:i1,j0:j1]);pave[i0:i1,j0:j1]=np.where(ok,np.clip((h-.15)*6,0,1),pv)
gt=.5+(n-.5)*1.1+(d-.5)*1.1;tone=np.where(pave>.5,tone,gt);H=np.where(pave>.05,H,d*.55+n*.2)
ao=np.clip(1-(G(H,7)-H)*1.5,.35,1.15);tone=np.clip(tone*ao,0,1)
H2=G(H,1.1);gy,gx=np.gradient(H2);k=7.;nz=1/np.sqrt(1+(gx*k)**2+(gy*k)**2);nx=-gx*k*nz;ny=-gy*k*nz
f=lambda a:(np.clip(a,0,1)*255).astype('uint8')
Image.fromarray(np.dstack([f(tone),f(pave),f(rune)])).save('art/ground.webp',quality=86,method=6)
Image.fromarray(np.dstack([f(nx*.5+.5),f(ny*.5+.5),f(nz)])).save('art/groundn.webp',quality=84,method=6)
