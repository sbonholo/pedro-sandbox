from PIL import Image,ImageFilter,ImageChops
import json,numpy as np,sys
J=json.load(open('render/jobs.json'));P=6;K=24//P;OUT=(26,16,48)
A=json.load(open('art/atlas3.json'));Z=json.load(open('art/size3.json'));ims=[]
for n,x0,y0,w,h in J:
    n0=n
    im=Image.open(f'render/png/{n}.png').convert('RGBA');a=im.getchannel('A')
    # outline: grow the shape, dark, then the picture on top
    r=int(24*.36);g=a.filter(ImageFilter.GaussianBlur(r)).point(lambda v:min(255,max(0,int((v-18)*7))))
    o=Image.new('RGBA',im.size,OUT+(0,));o.putalpha(g);o.alpha_composite(im);o=o.resize((im.width//K,im.height//K),Image.LANCZOS)
    bb=o.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox();c=o.crop(bb);ims.append((n,c,x0+bb[0]/P,y0+bb[1]/P))
ims.sort(key=lambda t:-t[1].height);W=1900;x=y=rh=0;pos=[]
for n,c,ox,oy in ims:
    if x+c.width+4>W:x=0;y+=rh+4;rh=0
    pos.append((n,c,ox,oy,x,y));x+=c.width+4;rh=max(rh,c.height)
S=Image.new('RGBA',(W,y+rh))
for n,c,ox,oy,x,y in pos:S.paste(c,(x,y));A[n]=['cast',x,y,c.width,c.height,round(ox,2),round(oy,2),P]
S.save('art/cast.webp',quality=90,method=6);Z['cast']=list(S.size);json.dump(A,open('art/atlas4.json','w'),separators=(',',':'));json.dump(Z,open('art/size4.json','w'))
b=Image.new('RGBA',S.size,(110,150,190,255));b.alpha_composite(S);b.convert('RGB').save('out/cast.png');print(S.size)
