"""Packs the Blender pictures (art3d/r) into the game's sheets. python3 pack3d.py"""
import json,os
from PIL import Image
R='art3d/r/';F=json.load(open('art/atlas.json'));SZ=json.load(open('art/size.json'));T=[172,166,204,216,222]
def sheet(name,items,W,q):
    x=y=rh=0;pl=[]
    for n,im,ox,oy,s in items:
        b=im.getbbox();im=im.crop(b);ox+=b[0]/s;oy+=b[1]/s
        if x+im.width+4>W:x=0;y+=rh+4;rh=0
        pl.append((n,im,x,y,ox,oy,s));x+=im.width+4;rh=max(rh,im.height)
    o=Image.new('RGBA',(W,y+rh))
    for n,im,X,Y,ox,oy,s in pl:o.paste(im,(X,Y));F[n]=[name,X,Y,im.width,im.height,round(ox,2),round(oy,2),s]
    o.save(f'art/{name}.webp',quality=q,method=6);SZ[name]=[o.width,o.height];print(name,o.size,os.path.getsize(f'art/{name}.webp'))
O=lambda n:Image.open(R+n+'.png').convert('RGBA')
if os.path.exists(R+'keep5.png'):sheet('keeps',[(f'keep{k}',O(f'keep{k}'),-72,-T[k-1],4) for k in range(1,6)],1700,84)
if os.path.exists(R+'portal.png'):sheet('gate',[('gate',O('portal'),-62,-166,4)],600,86)
if os.path.exists(R+'tent5_3.png'):sheet('tents',[(f'tent{i}_{s}',O(f'tent{i}_{s}'),-66,-124,3.2) for s in(1,2,3) for i in range(6)],1700,82)
if os.path.exists(R+'logo.png'):O('logo').crop(O('logo').getbbox()).save('art/logo.webp',quality=88,method=6)
for k in 'LP':
    for i in range(6):
        p=f'{R}{k}{i}.png'
        if os.path.exists(p):Image.open(p).convert('RGBA').save(f'art/sky_{k}{i}.webp',quality=74,alpha_quality=80,method=6);print(k,i,os.path.getsize(f'art/sky_{k}{i}.webp'))
json.dump(F,open('art/atlas.json','w'),separators=(',',':'));json.dump(SZ,open('art/size.json','w'))
