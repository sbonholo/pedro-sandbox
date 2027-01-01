from PIL import Image
import json,numpy as np
J=json.load(open('render/isles.json'));A=json.load(open('art/atlas4.json'));Z=json.load(open('art/size4.json'))
def cut(n,px,src):
    im=Image.open(f'render/png/{n}.png').convert('RGBA');im=im.resize((round(im.width*px/src),round(im.height*px/src)),Image.LANCZOS)
    a=np.asarray(im).astype(float);h=a.shape[0];y=np.linspace(0,1,h)[:,None]
    g=1.05-.42*np.clip((y-.28)/.72,0,1) if not n.endswith('_p') else 1.05-.22*y
    rgb=a[...,:3]*g[...,None] ; rgb=128+(rgb-128)*1.07;a[...,:3]=np.clip(rgb+np.array([0,0,6])*(1-g[...,None]),0,255)
    im=Image.fromarray(a.astype('uint8'),'RGBA');bb=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox();x0,y0=J[n][:2];return im.crop(bb),x0+bb[0]/px,y0+bb[1]/px
for k in['ice','dojo','lava','crypt','palace','candy','ship']:
    im,ox,oy=cut('st_'+k,3,6);im.save(f'art/st_{k}.webp',quality=86,method=6);A['st_'+k]=['st_'+k,0,0,im.width,im.height,round(ox,2),round(oy,2),3];Z['st_'+k]=list(im.size)
y=0;L=[]
for k in['grass','ice','dojo','lava','crypt','palace','candy','ship']:
    im,ox,oy=cut(f'st_{k}_p',4,9);L.append((k,im,y));A[f'st_{k}_p']=['st_p',0,y,im.width,im.height,round(ox,2),round(oy,2),4];y+=im.height+4
S=Image.new('RGBA',(max(i.width for _,i,_ in L),y))
for k,im,yy in L:S.paste(im,(0,yy))
S.save('art/st_p.webp',quality=88,method=6);Z['st_p']=list(S.size)
# the grass island alone, out of the portal sheet
f=A['isl_gp'];im=Image.open('art/portal.webp').convert('RGBA').crop((f[1],f[2],f[1]+f[3],f[2]+f[4]));im.save('art/st_grass.webp',quality=86,method=6);A['st_grass']=['st_grass',0,0,f[3],f[4],f[5],f[6],f[7]];Z['st_grass']=list(im.size)
import os,shutil
if not os.path.exists('art/icons_base.webp'):shutil.copy('art/icons.webp','art/icons_base.webp')
im=Image.open('art/icons_base.webp').convert('RGBA');S2=Image.new('RGBA',(im.width,im.height+260));S2.paste(im,(0,0));x=0
def hue(c,d,sat=1):
    h=np.asarray(c.convert('RGB').convert('HSV')).astype(int);h[...,0]=(h[...,0]+d)%256;h[...,1]=np.clip(h[...,1]*sat,0,255);o=Image.fromarray(h.astype('uint8'),'HSV').convert('RGBA');o.putalpha(c.getchannel('A'));return o
for n,src,d in[('candyp','frostp',96),('stormp','dragonp',150)]:
    f=A['ic_'+src];c=hue(im.crop((f[1],f[2],f[1]+f[3],f[2]+f[4])),d,1.1);S2.paste(c,(x,im.height+2));A['ic_'+n]=[f[0],x,im.height+2,*f[3:]];x+=f[3]+4
S2.save('art/icons.webp',quality=92,method=6);Z['icons']=list(S2.size)
json.dump(A,open('art/atlas5.json','w'),separators=(',',':'));json.dump(Z,open('art/size5.json','w'))
W=Image.new('RGBA',(1560,1980),(120,150,200,255));y=0
for i,n in enumerate(['ice','dojo','lava','crypt','palace','candy','ship']):
    a=Image.open(f'art/st_{n}.webp').convert('RGBA');a.thumbnail((1080,500));W.alpha_composite(a,(0,y));y+=390
S.thumbnail((470,1500));W.alpha_composite(S,(1090,0));W.convert('RGB').save('out/st.png')
