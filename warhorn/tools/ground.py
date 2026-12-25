import numpy as np;from PIL import Image;from scipy.ndimage import gaussian_filter as gf
import os
T='/home/claude/warhorn/ext/t3d/Terrain3D-main/project/demo/assets/textures/'
def o(f,s=1024):return np.array(Image.open(T+f).convert('RGBA').resize((s,s),Image.LANCZOS))/255.
g=o('ground037_alb_ht.png');n=o('ground037_nrm_rgh.png');r=o('rock023_alb_ht.png');rn=o('rock023_nrm_rgh.png')
def sv(a,p,q):Image.fromarray((np.clip(a[...,:3],0,1)*255).astype('uint8')).save(p,quality=q,method=6);print(p,os.path.getsize(p))
# pack: normal xy + (height or rough) in blue
def pk(nr,al):return np.stack([nr[...,0],nr[...,1],al[...,3]],-1)
print(g.mean((0,1)),r.mean((0,1)),n.mean((0,1)))
sv(g,'/tmp/g_a.webp',84);sv(pk(n,g),'/tmp/g_n.webp',82);sv(r,'/tmp/r_a.webp',80);sv(pk(rn,r),'/tmp/r_n.webp',82)
# mud from the same photo: remove the moss, darken, wet
l=g[...,:3].mean(-1);exg=np.clip((g[...,1]-(g[...,0]+g[...,2])/2)*5,0,1);m=(l*(1-.35*exg));m=m/m.mean();mud=np.stack([.33*m**1.25,.25*m**1.25,.175*m**1.2],-1);sv(mud,'/tmp/m_a.webp',80)
