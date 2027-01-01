"""Makes the battering ram: a small 3D model drawn with the renderer from Warcamp (../warcamp/render3d.py). python3 siege3d.py
Three pictures: the cart, the log that swings, and the near side of the cart that goes over the log."""
import sys,os,json;sys.path.insert(0,'../warcamp')
import numpy as np
from PIL import Image
from render3d import box,cap,sph,plain,wood,render,L,f32
def wheel(cx,cy,cz,r,w):
    def f(p):
        a=np.hypot(p[:,0]-cx,p[:,1]-cy)-r;b=np.abs(p[:,2]-cz)-w
        return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-.8
    return f
def roof(cx,y0,hx,hz,th,sl):
    n=np.array([sl,1],f32);n/=np.hypot(*n)
    def f(p):
        d=(np.abs(p[:,2])*n[0]+(p[:,1]-y0)*n[1]);return np.maximum(np.maximum(np.abs(d)-th,np.abs(p[:,0]-cx)-hx),np.abs(p[:,2])-hz)*.8
    return f
W1=wood('#8f5d30',False);W2=wood('#6e4424');W3=wood('#a9713a',False);IR=plain('#4a4a58',.7,.06);RP=plain('#d8c490',.1);HD=plain('#7a3a2a',.12,.2);RED=plain('#c8302c',.15)
def near(z):
    P=[(box(0,14,z,54,3.2,3.2,1),W1)]
    for x in(-40,40):P+=[(cap((x,14,z),(x,56,z),2.8),W2),(wheel(x,9,z+5,9,2.2),W2),(wheel(x,9,z+5,3,3.4),IR)]
    P.append((cap((-40,52,z),(40,52,z),2.2),W1));return P
def cart():
    P=near(17)+near(-17)
    for x in(-46,0,46):P.append((cap((x,14,-17),(x,14,17),2.4),W1))
    P+=[(roof(0,70,50,24,1.6,.8),HD),(cap((-52,70,0),(52,70,0),2.6),W3),(roof(-30,70.6,4,24.6,1.8,.8),W1),(roof(30,70.6,4,24.6,1.8,.8),W1)]
    P+=[(cap((-50,70,0),(-50,84,0),1.1),W2),(box(-43,80,0,7,4,.5,.4),RED)]
    return P
def log():
    P=[(cap((-62,30,0),(52,30,0),6.4),W3),(cap((-70,30,0),(-60,30,0),7.6),IR),(sph(-74,30,0,7.4),IR),(cap((-40,30,0),(-37,30,0),7.2),IR),(cap((20,30,0),(23,30,0),7.2),IR),(cap((50,30,0),(53,30,0),7),IR)]
    for x in(-28,34):P.append((cap((x,36,0),(x,68,0),.9),RP))
    return P
if __name__=='__main__':
    os.makedirs('art/r3',exist_ok=True);R=(-86,70,-12,92)
    for n,pr in(('ram_cart',cart()),('ram_log',log()),('ram_near',near(17))):
        im=render(pr,[[c for _,c in pr]],*R,3)[0];im.save(f'art/r3/{n}.png');print(n,im.size,flush=True)
    # pack: one sheet, and the atlas knows where each picture is. Origin: the ground under the middle of the cart
    A=json.load(open('art/atlas.json'));SZ=json.load(open('art/size.json'));ims=[Image.open(f'art/r3/{n}.png') for n in('ram_cart','ram_log','ram_near')]
    w=max(i.width for i in ims);o=Image.new('RGBA',(w,sum(i.height+4 for i in ims)));y=0
    for n,i in zip(('ram_cart','ram_log','ram_near'),ims):o.paste(i,(0,y));A[n]=['siege',0,y,i.width,i.height,R[0],-R[3],3];y+=i.height+4
    o.save('art/siege.webp',quality=88,method=6);SZ['siege']=[o.width,o.height];json.dump(A,open('art/atlas.json','w'),separators=(',',':'));json.dump(SZ,open('art/size.json','w'))
    bg=Image.new('RGBA',o.size,(60,80,130,255));bg.alpha_composite(o);bg.convert('RGB').save('/tmp/claude-0/s/255283731660/scratchpad/look/siege.png')
