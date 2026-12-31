from PIL import Image
import numpy as np, json, colorsys
A=json.load(open('art/atlas.json'));SZ=json.load(open('art/size.json'))
def hsv(im):
    a=np.asarray(im.convert('RGBA')).astype(float)/255;r,g,b,al=[a[...,i] for i in range(4)]
    h=np.asarray(im.convert('RGB').convert('HSV')).astype(float)/255
    return h[...,0],h[...,1],h[...,2],al
def back(h,s,v,al):
    q=Image.fromarray((np.clip(np.stack([h%1,s,v],-1),0,1)*255).astype('uint8'),'HSV').convert('RGB').convert('RGBA')
    q.putalpha(Image.fromarray((al*255).astype('uint8')));return q
def redmask(h,s): # 1 where red/orange-red, 0 in yellow belly
    d=np.minimum(h,1-h);return np.clip((.085-d)/.03,0,1)*np.clip((s-.25)/.15,0,1)
def part(im,n,fn):
    f=A[n];x,y,w,hh=f[1:5];c=im.crop((x,y,x+w,y+hh));im.paste(fn(c),(x,y))
red=Image.open('art/dr_red.webp').convert('RGBA');sky=Image.open('art/dr_sky.webp').convert('RGBA')
BODY=['dr_red_body','dr_red_head','dr_red_heado'];WING=[k for k in A if k.startswith('dr_red_') and k not in BODY]
def mk(src,body,wing,out):
    im=src.copy()
    for n in BODY: part(im,n,body)
    for n in WING: part(im,n,wing)
    im.save('art/dr_%s.webp'%out,quality=84,method=6)
def green(c):
    h,s,v,a=hsv(c);m=redmask(h,s);return back(h*(1-m)+.31*m,s*(1-.12*m),v*(1-.05*m),a)
def dark(c):
    h,s,v,a=hsv(c);m=redmask(h,s);return back(h,s*(1-.6*m),v*(1-.68*m),a)
idt=lambda c:c
mk(red,green,idt,'green');mk(red,dark,idt,'dark')
def viol(c):
    h,s,v,a=hsv(c);m=((h>.45)&(h<.72)).astype(float);return back(h+(.755-.59)*m,np.clip(s*(1+.12*m),0,1),v,a)
def white(c):
    h,s,v,a=hsv(c);m=((h>.45)&(h<.72)).astype(float);return back(h,s*(1-.78*m),np.clip(v*(1-m)+(.32+.78*v)*m,0,1),a)
mk(sky,viol,viol,'violet');mk(sky,white,white,'white')
# golden baby
p=Image.open('art/pets2.webp').convert('RGBA');W=0;fr=[]
for i in range(5):
    f=A['pet_dragon_%d'%i];c=p.crop((f[1],f[2],f[1]+f[3],f[2]+f[4]))
    h,s,v,a=hsv(c);g=((h>.2)&(h<.47)).astype(float);r=redmask(h,s)
    fr.append((back(h*(1-g)*(1-r)+.115*g+.075*r,s*(1+.1*g),np.clip(v*(1+.42*g+.15*r),0,1),a),f))
H=max(c.height for c,_ in fr);W=sum(c.width+4 for c,_ in fr);S=Image.new('RGBA',(W,H));x=0
for i,(c,f) in enumerate(fr):
    S.paste(c,(x,0));A['pet_golddrake_%d'%i]=['pets4',x,0]+f[3:];x+=c.width+4
S.save('art/pets4.webp',quality=86,method=6)
for v in ['green','dark','violet','white']:
    for k in BODY+WING: A[k.replace('_red_','_%s_'%v)]=['dr_'+v]+A[k][1:]
for k in list(A):
    if A[k][0]=='wall' : del A[k]
json.dump(A,open('art/atlas2.json','w'),separators=(',',':'))
ims=[Image.open('art/dr_%s.webp'%v).convert('RGBA') for v in ['green','dark','violet','white']]+[S]
T=Image.new('RGBA',(1600,1050),(90,110,150,255))
for i,m in enumerate(ims):
    m=m.copy();m.thumbnail((790,420));T.alpha_composite(m,((i%2)*800,(i//2)*400 if i<4 else 800))
T.convert('RGB').save('rc.png')
