"""Packs the rendered camps, keeps and a few flying friends into sheets, and writes art/atlas.json. python3 pack.py"""
import json
from PIL import Image
A=json.load(open('../bladeborn/art/atlas3.json'));H=json.load(open('../hatchfire/art/atlas2.json'));SZ=json.load(open('../bladeborn/art/size3.json'))
used=['coin','dr_red','dr_gold','foes','foes2','hero','icons','mo_frost','mo_magma','pets3','props','swords','wz','portal']
F={k:v for k,v in {**H,**A}.items() if v[0] in used}
def sheet(name,items,W,q):
    x=y=rh=0;pl=[]
    for n,im,ox,oy,s in items:
        if x+im.width+4>W:x=0;y+=rh+4;rh=0
        pl.append((n,im,x,y,ox,oy,s));x+=im.width+4;rh=max(rh,im.height)
    o=Image.new('RGBA',(W,y+rh))
    for n,im,X,Y,ox,oy,s in pl:o.paste(im,(X,Y));F[n]=[name,X,Y,im.width,im.height,ox,oy,s]
    o.save(f'art/{name}.webp',quality=q,method=6);SZ[name]=[o.width,o.height]
F['pine']=F['pine'][:];F['pine'][3]=int(F['pine'][3]*.9)  # the cut picture had a bit of its neighbour
R=[(-58,92),(-62,108),(-66,122)]
sheet('tents',[(f'tent{i}_{s}',Image.open(f'art/r3/tent{i}_{s}.png'),R[s-1][0],-R[s-1][1],3) for s in(1,2,3) for i in range(6)],1620,84)
sheet('keeps',[(f'keep{k}',Image.open(f'art/r3/keep{k}.png'),-72,-t,3) for k,t in zip(range(1,6),[172,162,200,212,218])],1320,86)
it=[]
for n in['griffin','dragon','golddrake','bat','vampire']:
    for i in range(5):
        f=(H|A)[f'pet_{n}_{i}'];im=Image.open(f'../hatchfire/art/{f[0]}.webp').convert('RGBA').crop((f[1],f[2],f[1]+f[3],f[2]+f[4]));it.append((f'pet_{n}_{i}',im,f[5],f[6],f[7]))
sheet('fly',it,1100,86)
json.dump(F,open('art/atlas.json','w'),separators=(',',':'));json.dump(SZ,open('art/size.json','w'))
