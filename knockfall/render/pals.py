from PIL import Image
import json
A=json.load(open('art/atlas5.json'));Z=json.load(open('art/size5.json'));K=['bee','frog','fox','turtle','owl','bat','ghost','icewolf','lion','phoenix','starfox','thunder','dragon','golddrake'];L=[];C={};q=.7
src=json.load(open('art/atlas3.json'))
for n,f in src.items():
    if n.startswith('pet_') and n[4:].rsplit('_',1)[0] in K:
        im=C.setdefault(f[0],Image.open('art/'+f[0]+'.webp').convert('RGBA'));c=im.crop((f[1],f[2],f[1]+f[3],f[2]+f[4]));c=c.resize((max(1,round(f[3]*q)),max(1,round(f[4]*q))),Image.LANCZOS);L.append((n,c,f))
L.sort(key=lambda t:-t[1].height);x=y=h=0;P=[]
for n,c,f in L:
    if x+c.width>1500:x=0;y+=h+3;h=0
    P.append((n,c,f,x,y));x+=c.width+3;h=max(h,c.height)
S=Image.new('RGBA',(1500,y+h))
for n,c,f,x,y in P:S.paste(c,(x,y));A[n]=['pals',x,y,c.width,c.height,f[5],f[6],f[7]*q]
S.save('art/pals.webp',quality=86,method=6);Z['pals']=list(S.size);json.dump(A,open('art/atlas5.json','w'),separators=(',',':'));json.dump(Z,open('art/size5.json','w'));print(S.size)
