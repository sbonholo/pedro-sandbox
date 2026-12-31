from PIL import Image
import numpy as np, json
A=json.load(open('art/atlas.json'));Z=json.load(open('art/size.json'))
old=json.load(open('art/atlas2.json'));old.update({k:A[k] for k in A if A[k][0]=='wall'})
g=Image.open('art/isl_g.webp').convert('RGBA');i=Image.open('art/isl_i.webp').convert('RGBA');c=Image.open('art/isl_c.webp').convert('RGBA');h=Image.open('art/hero.webp').convert('RGBA')
def bb(im): return im.crop(im.getbbox())
tree=g.crop((400,0,560,172));pine=i.crop((372,0,470,146))
castle=c.crop((4,4,558,679)).resize((369,450),Image.LANCZOS)
f=A['tuft'];tuft=h.crop((f[1],f[2],f[1]+f[3],f[2]+f[4]))
def hue(im,hh,s,v,dv=0):
    a=np.asarray(im).astype(float)/255;x=np.asarray(im.convert('RGB').convert('HSV')).astype(float)/255
    m=((x[...,0]>.17)&(x[...,0]<.45)).astype(float)
    x[...,0]=x[...,0]*(1-m)+(hh+(x[...,0]-.27)*.4)*m;x[...,1]=np.clip(x[...,1]*(1+(s-1)*m),0,1);x[...,2]=np.clip(x[...,2]*(1+(v-1)*m)+dv*m,0,1)
    q=Image.fromarray((np.mod(x,1.0001)*255).astype('uint8'),'HSV').convert('RGB').convert('RGBA');q.putalpha(im.getchannel('A'));return q
L=[('tree0',tree),('tree1',hue(tree,.09,1.05,1.45)),('tree3',hue(tree,.76,.8,1.05)),('tree5',hue(tree,.13,.9,1.6)),('pine',pine),('castle2',castle),
('tuft0',tuft),('tuft1',hue(tuft,.115,.95,1.35)),('tuft2',hue(tuft,.55,.16,1.2,.38)),('tuft3',hue(tuft,.74,.75,1.0)),('tuft4',hue(tuft,.03,.7,.42)),('tuft5',hue(tuft,.19,.6,1.35))]
W=1100;x=y=rh=0;S=Image.new('RGBA',(W,1200));n={}
for k,im in L:
    if x+im.width+6>W:x=0;y+=rh+6;rh=0
    S.paste(im,(x,y));old[k]=['props',x,y,im.width,im.height,-im.width/2/4,-im.height/4,4];x+=im.width+6;rh=max(rh,im.height)
S=S.crop((0,0,W,y+rh));S.save('art/props.webp',quality=88,method=6);Z['props']=list(S.size)
json.dump(old,open('art/atlas3.json','w'),separators=(',',':'));json.dump(Z,open('art/size3.json','w'))
b=Image.new('RGBA',S.size,(90,110,150,255));b.alpha_composite(S);b.convert('RGB').save('out/props.png')
