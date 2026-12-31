from PIL import Image,ImageDraw
import numpy as np, json
A=json.load(open('art/atlas3.json'));Z=json.load(open('art/size3.json'));h=Image.open('art/hero.webp').convert('RGBA')
def crop(n):
    f=A[n];return h.crop((f[1],f[2],f[1]+f[3],f[2]+f[4]))
def tint(im,hu,sat,vk,gain=1):
    x=np.asarray(im.convert('RGB').convert('HSV')).astype(float)/255;m=((x[...,1]<.3)&(x[...,2]>.3)).astype(float)
    x[...,0]=x[...,0]*(1-m)+hu*m;x[...,1]=x[...,1]*(1-m)+np.clip(sat*(1.15-x[...,2]*.6),0,1)*m;x[...,2]=np.clip(x[...,2]*(1-m)+(x[...,2]**vk)*gain*m,0,1)
    q=Image.fromarray((x*255).astype('uint8'),'HSV').convert('RGB').convert('RGBA');q.putalpha(im.getchannel('A'));return q
s1,s2=crop('sword'),crop('sword2')
L=[s1,tint(s1,.33,.8,.8),tint(s1,.58,.9,.75),tint(s2,.76,.8,.75),tint(s2,.115,.95,.7,1.05),tint(s2,.985,.95,.75),tint(s2,.5,.55,.5,1.12)]
S=Image.new('RGBA',(250,88*7))
for i,im in enumerate(L):
    S.paste(im,(0,88*i));A['sw%d'%i]=['swords',0,88*i,im.width,im.height,-7.5,-7.0,6.0]
S.save('art/swords.webp',quality=92,method=6);Z['swords']=list(S.size)
json.dump(A,open('art/atlas3.json','w'),separators=(',',':'));json.dump(Z,open('art/size3.json','w'))
P=Image.new('RGBA',(1100,700),(70,120,70,255));P.alpha_composite(S,(0,0));d=ImageDraw.Draw(P)
for i in range(12):
    f=A['bow%d'%i];b=h.crop((f[1],f[2],f[1]+f[3],f[2]+f[4]));P.alpha_composite(b,(270+i*68,10));d.text((280+i*68,330),str(i),fill='white')
for i,n in enumerate(['ally','ranger','knight','ninja','viking','bandit','guard','boss','giant','master','bossp','giantp','masterp','clover','duel','crown','lion','shadowwolf']):
    f=A.get('ic_'+n)
    if f:
        ic=Image.open('art/icons.webp').convert('RGBA').crop((f[1],f[2],f[1]+112,f[2]+112));P.alpha_composite(ic,(270+(i%7)*116,360+(i//7)*116));d.text((270+(i%7)*116,360+(i//7)*116),n,fill='yellow')
P.convert('RGB').save('out/sw.png')
