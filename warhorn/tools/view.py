# quick shaded multi-view raster of a mesh for checking
import numpy as np
from PIL import Image
def render(V,F,C=None,views=((0,0),(0.7,0),(1.57,0),(3.14,0)),S=520,out='/tmp/v.png',cen=None,ext=None):
    ims=[]
    cen=(V.max(0)+V.min(0))/2 if cen is None else np.array(cen);ext=(V.max(0)-V.min(0)).max()*1.05 if ext is None else ext
    for yaw,pit in views:
        c,s=np.cos(yaw),np.sin(yaw);R=np.array([[c,0,-s],[0,1,0],[s,0,c]]);cp,sp=np.cos(pit),np.sin(pit);R=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@R
        Q=(V-cen)@R.T;T=Q[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        # dense point splat
        k=n[:,2]>0;T=T[k];n=n[k];col=np.ones((len(F),3))*.75 if C is None else C;col=col[k]
        sh=np.clip(n@np.array([.45,.6,.66]),0,1)*.8+.2;col=np.clip(col*sh[:,None],0,1)
        A=np.zeros((S,S,3))+.18;Z=np.full((S,S),-1e9)
        area=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2*(S/ext)**2
        m=np.minimum(np.ceil(area*4+4),6000).astype(int);idx=np.repeat(np.arange(len(T)),m)
        r1=np.sqrt(np.random.rand(len(idx)));r2=np.random.rand(len(idx))
        p=(1-r1)[:,None]*T[idx,0]+(r1*(1-r2))[:,None]*T[idx,1]+(r1*r2)[:,None]*T[idx,2]
        x=((p[:,0]/ext+.5)*S).astype(int);y=((.5-p[:,1]/ext)*S).astype(int);ok=(x>=0)&(x<S)&(y>=0)&(y<S)
        x,y,z,i=x[ok],y[ok],p[ok,2],idx[ok];o=np.argsort(z);A[y[o],x[o]]=col[i[o]]
        ims.append(A)
    Image.fromarray((np.concatenate(ims,1)*255).astype('uint8')).save(out)
