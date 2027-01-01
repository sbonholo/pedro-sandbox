"""Castles, tents, the portal and the title. python build.py <what> <n> out.png [scale] [spp]"""
import sys;from lib import *;from mathutils import Vector
what,n,out=sys.argv[1],int(sys.argv[2]),sys.argv[3];sc=float(sys.argv[4]) if len(sys.argv)>4 else 1;spp=int(sys.argv[5]) if len(sys.argv)>5 else 64
rg=np.random.default_rng(7+n)
# box in game units: x0,x1,y0,y1 and pixels per unit
T=[172,166,204,216,222]
BX={'keep':(-72,72,-12,T[n-1] if what=='keep' else 0,4),'tent':(-66,66,-16,124,3.2),'portal':(-62,62,-10,166,4),'logo':(-190,190,-52,52,3)}[what]
x0,x1,y0,y1,ppu=BX;W=int((x1-x0)*ppu*sc)//2*2;H=int((y1-y0)*ppu*sc)//2*2;s=reset(W,H,spp)
S=.1 # game unit -> blender unit
PIT,YAW=(13,-24) if what in('keep','tent') else (6,-20) if what=='portal' else (-6,0)
p_,y_=math.radians(PIT),math.radians(YAW)
fw=Vector((math.sin(-y_)*math.cos(p_)*-1,math.cos(y_)*math.cos(p_),-math.sin(p_)))
c=D.cameras.new('c');c.type='ORTHO';c.sensor_fit='HORIZONTAL';c.ortho_scale=(x1-x0)*S;c.clip_end=500;co=D.objects.new('c',c);rot=(-fw).to_track_quat('Z','Y');co.rotation_euler=rot.to_euler();up=rot@Vector((0,1,0));rt=rot@Vector((1,0,0));co.location=-fw*80+up*((y0+y1)/2*S)+rt*((x0+x1)/2*S);bpy.context.collection.objects.link(co);s.camera=co
key=(-.62,-.52,.62);light(key,'#fff0d2',4.0,'#a9c4ff',.75,5)
def area(loc,e,col,size):
    l=D.lights.new('a','AREA');l.energy=e;l.color=lin(col)[:3];l.size=size;o=D.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(loc)-Vector((0,0,5))).to_track_quat('Z','Y').to_euler();bpy.context.collection.objects.link(o)
if what!='logo':area((11,9,16),900,'#bcd4ff',5)
# ---- materials
def metal(col,rough=.22): m=Mat('metal');m.bsdf(m.mix(m.ramp(m.noise(2,4),.3,.7),col,tuple(q*.7 for q in lin(col)[:3])+(1,)),rough,1.,m.noise(6,4),.06,.05);return m.m
gold=metal('#ffbe3a',.24);iron=metal('#5c6070',.42)
def wood(col='#9a6435',ax=2):
    m=Mat('wood');st=[3.2,3.2,3.2];st[ax]=.35;f=m.noise(2.2,7,vec=m.obj(),stretch=st);m.bsdf(m.mix(m.ramp(f,.32,.68),col,tuple(q*.38 for q in lin(col)[:3])+(1,)),.72,0,f,.55,.12);return m.m
def stone(col,moss=0,dirt=.5):
    m=Mat('stone');a=m.attr('r').outputs[2];f=m.noise(1.6,7);c_=m.mix(m.math('ADD',m.math('MULTIPLY',a,.8),m.math('MULTIPLY',m.math('SUBTRACT',f,.5),.9)),tuple(q*.52 for q in lin(col)[:3])+(1,),col);z=m.n('SeparateXYZ',Vector=m.pos()).outputs[2]
    if moss:c_=m.mix(m.math('MULTIPLY',m.ramp(m.math('SUBTRACT',m.noise(.45,5),m.math('MULTIPLY',z,.028)),.38,.52),moss),c_,'#5f8a34')
    c_=m.mix(m.ramp(z,0.,1.6,dirt,0.),c_,'#5a4634');m.bsdf(c_,.88,0,m.noise(3.2,7),.6,.12,.25);return m.m
def tile(col):
    m=Mat('tile');a=m.attr('r').outputs[2];c_=m.mix(a,tuple(q*.5 for q in lin(col)[:3])+(1,),col);c_=m.mix(m.ramp(m.noise(1.1,4),.45,.75,0,.1),c_,'#ffffff');gd=col=='#ffb41e';m.bsdf(c_,.34 if gd else .42,.55 if gd else 0,m.noise(4,5),.25,.06,.5);return m.m
def glow(col,e=6): m=Mat('glow');m.bsdf(col,.3,emit=col,es=e);return m.m
def clothm(a,b,k):
    m=Mat('cloth');t=m.attr('r').outputs[2];f=m.noise(9,3);c_=m.mix(t,a,b);c_=m.mix(m.ramp(m.noise(.8,4),.5,.8,0,.28),c_,'#6a5040');m.bsdf(c_,.82,0,m.noise(14,2),.12,.03,.1,trans=.12);return m.m
dark=Mat('dark').bsdf('#120a1c',1.);mort=Mat('mort').bsdf('#6a6058',1.)
def nt(m): return m
# ---- pieces. everything below in blender units
def blocks(cx,cy,r0,r1,z0,z1,m,bw=.95,bh=.52,skip=None,dep=.34):
    """a round wall laid stone by stone"""
    V=[];F_=[];R=[];k=0;rows=max(1,round((z1-z0)/bh));bh=(z1-z0)/rows
    lathe((cx,cy,0),[(0,z0),(r0-.1,z0),(r1-.1,z1),(0,z1)],mort,40)
    for i in range(rows):
        za=z0+i*bh;r=r0+(r1-r0)*(i+.5)/rows;cnt=max(6,round(2*math.pi*r/bw));off=(i%2)*.5+rg.uniform(-.1,.1);cuts=(np.arange(cnt)+off+rg.uniform(-.14,.14,cnt))/cnt*2*math.pi
        for j in range(cnt):
            a0=cuts[j];a1=cuts[(j+1)%cnt]+(2*math.pi if j==cnt-1 else 0);g=.028/r;a0+=g;a1-=g;am=(a0+a1)/2
            if skip and skip(am,za+bh/2):continue
            o=rg.uniform(-.03,.07);zb=za+.028;zc=za+bh-.028;ch=.055;q=[]
            for rr,ins in((r-dep,0),(r+o-ch,0),(r+o,ch)):
                for aa,zz in((a0+ins/r,zb+ins),(am,zb+ins),(a1-ins/r,zb+ins),(a1-ins/r,zc-ins),(am,zc-ins),(a0+ins/r,zc-ins)):q.append((cx+math.cos(aa)*rr,cy+math.sin(aa)*rr,zz))
            V+=q;R+=[rg.uniform(0,1)]*18
            for L in(0,6):F_+=[(k+L+t,k+L+(t+1)%6,k+L+6+(t+1)%6,k+L+6+t) for t in range(6)]
            F_+=[(k+12,k+13,k+16,k+17),(k+13,k+14,k+15,k+16)];k+=18
    return mesh('blocks',V,F_,[m],attrs={'r':R})
def roof(cx,cy,r,z,h,m,flare=.16,rows=None,bw=.62,top=.07):
    rows=rows or max(6,round(h/.42));V=[];F_=[];R=[];k=0;rad=lambda t:max(top,r*((1-t)+flare*(1-t)**6*1.0-flare*.35*math.sin(t*math.pi)))
    lathe((cx,cy,z),[(0,0)]+[(rad(t)-.07,h*t) for t in np.linspace(0,1,14)],dark,36)
    for i in range(rows):
        t0=i/rows;t1=min(1,(i+1.55)/rows);ra,rb=rad(t0),rad(t1);cnt=max(7,round(2*math.pi*ra/bw));off=(i%2)*.5
        for j in range(cnt):
            a0=(j+off)/cnt*2*math.pi;a1=(j+1+off)/cnt*2*math.pi;am=(a0+a1)/2;lift=.085+rg.uniform(0,.045);q=[];g=(a1-a0)*.03
            za=z+h*t0-.02+rg.uniform(-.03,.03);zb=z+h*t1
            for aa,drop in((a0+g,.10),(a0+(a1-a0)*.28,.0),(am,-.05),(a0+(a1-a0)*.72,.0),(a1-g,.10)):q.append((cx+math.cos(aa)*(ra+lift),cy+math.sin(aa)*(ra+lift),za+drop))
            for aa in(a0+g,a0+(a1-a0)*.28,am,a0+(a1-a0)*.72,a1-g):q.append((cx+math.cos(aa)*(rb+.02),cy+math.sin(aa)*(rb+.02),zb))
            for v in q[:5]:q.append((cx+(v[0]-cx)*(1-.09/ra),cy+(v[1]-cy)*(1-.09/ra),v[2]-.035))
            V+=q;R+=[rg.uniform(.25,1)]*15;F_+=[(k+e,k+e+1,k+6+e,k+5+e) for e in range(4)]+[(k+10+e,k+11+e,k+1+e,k+e) for e in range(4)];k+=15
    return mesh('roof',V,F_,[m],attrs={'r':R})
def ring(cx,cy,r,z,t,m,n=48):
    a=np.linspace(0,2*np.pi,9)[:-1];return lathe((cx,cy,z),[(r+math.cos(q)*t,math.sin(q)*t) for q in np.append(a,a[0])],m,n)
def ball(x,y,z,r,m):v,f=ico(3);return mesh('ball',v*r,f,[m],smooth=True,loc=(x,y,z))
def flag(x,y,z,l,h,m,ph=0):
    a,b=np.meshgrid(np.linspace(0,1,26),np.linspace(-1,1,9));mesh('flag',np.c_[(x+a*l).ravel(),(y-.08+np.sin(a*6.2+ph)*.26*a).ravel(),(z+b*h*(1-a*.72)+.12*np.sin(a*5+ph)*a).ravel()],grid(26,9),[m],smooth=True,attrs={'r':np.zeros(26*9)})
def banner(x,y,z,w,h,m,ang=0,r=0,trim=gold):
    r=r+.17
    a,b=np.meshgrid(np.linspace(-1,1,13),np.linspace(0,1,20));zz=z-b*h;zz=zz-np.where(b>.97,(1-np.abs(a))*-.55+.0,0);bul=.10*np.sin(b*7)*b+.05*np.cos(a*6)*b
    o=mesh('ban',np.c_[(a*w).ravel(),(-r-.12-bul).ravel(),(zz-0).ravel()],grid(13,20),[m],smooth=True,loc=(x,y,0),attrs={'r':np.zeros(260)});o.rotation_euler=(0,0,ang)
    q=box((x,y,0),(w*2+.35,.14,.14),trim,rz=ang,bev=.05);q.data.transform(__import__('mathutils').Matrix.Translation((0,-r-.12,z)));
    v,f=ico(2);e=mesh('em',v*np.array([w*.5,.06,w*.5]),f,[trim],smooth=True,loc=(x,y,0));e.data.transform(__import__('mathutils').Matrix.Translation((0,-r-.24,z-h*.42)));e.rotation_euler=(0,0,ang)
VA=.66 # which way the doors look: toward us
def onwall(cx,cy,r,a,z,fn,d=0):
    """build fn at the origin looking to -y, then put it on a round wall"""
    o0=set(bpy.context.collection.objects);fn();M_=__import__('mathutils').Matrix;t=M_.Translation((cx,cy,z))@M_.Rotation(a,4,'Z')@M_.Translation((0,-r-d,0))
    bpy.context.view_layer.update()
    for o in set(bpy.context.collection.objects)-o0:o.matrix_world=t@o.matrix_world
def archpts(w,h,k=9):
    return [(-w,0),(-w,h-w)]+[(-math.cos(t)*w,h-w+math.sin(t)*w) for t in np.linspace(0,math.pi,k)[1:-1]]+[(w,h-w),(w,0)]
def slab(pts,y0,y1,m,sm=False):
    n_=len(pts);V=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts];me=D.meshes.new('slab');me.from_pydata(V,[],[tuple(range(n_)),tuple(range(2*n_-1,n_-1,-1))]+[(i,i+n_,(i+1)%n_+n_,(i+1)%n_) for i in range(n_)]);me.materials.append(m);o=D.objects.new('slab',me);bpy.context.collection.objects.link(o);return o
def window(lit,st,w=.26,h=.95):
    fr=stoneL
    for i in range(7):
        t=i/6*math.pi;box((-math.cos(t)*(w+.1),-.02,h-w+math.sin(t)*(w+.1)),(.24,.3,.2),fr,ry=-(t-math.pi/2)+0,bev=.04)
    for sx in(-1,1):box((sx*(w+.1),-.02,(h-w)/2),(.2,.3,h-w),fr,bev=.04)
    box((0,-.08,-.06),(w*2+.5,.42,.16),fr,bev=.04);slab(archpts(w,h),-.05,.2,glow('#ffc65a',3.2) if lit else dark)
    if lit:box((0,-.08,h*.45),(.05,.05,h*.9),woodD,bev=0);box((0,-.08,h*.5),(w*2,.05,.05),woodD,bev=0)
def door(w,h,tr):
    k=11
    for i in range(k):
        t=i/(k-1)*math.pi;box((-math.cos(t)*(w+.22),-.05,h-w+math.sin(t)*(w+.22)),(.44,.62,(w+.22)*math.pi/k*1.02),stoneL,ry=-t,bev=.06)
    for sx in(-1,1):
        zz=0
        while zz<h-w-.1:hh=rg.uniform(.42,.6);hh=min(hh,h-w-zz);box((sx*(w+.22),-.05,zz+hh/2),(.46+rg.uniform(-.05,.05),.64,hh-.04),stoneL,bev=.06);zz+=hh
    slab(archpts(w,h),-.06,.3,woodD)
    for i in range(6):
        x=-w+(i+.5)*w/3;hh=h-w+math.sqrt(max(.02,w*w-x*x))-.04;box((x,-.1,hh/2),(w/3-.035,.14,hh),woodM,bev=.03)
    for z in(h*.24,h*.64):
        box((0,-.2,z),(w*1.9,.08,.2),tr,bev=.03)
        for x in np.linspace(-w*.8,w*.8,5):ball(x,-.26,z,.06,tr)
    ball(w*.55,-.3,h*.44,.11,tr);ring(0,0,.16,0,.04,tr,16).matrix_world=__import__('mathutils').Matrix.Translation((w*.55,-.34,h*.38))@__import__('mathutils').Matrix.Rotation(1.57,4,'X')
def lantern(x,z):
    box((x,-.3,z+.3),(.08,.6,.08),iron,bev=.02);box((x,-.55,z),(.26,.26,.4),glow('#ffb84a',9),bev=.03);box((x,-.55,z+.24),(.36,.36,.08),iron,bev=.03);box((x,-.55,z-.24),(.34,.34,.08),iron,bev=.03)
def merlons(cx,cy,r,z,m,n_,w=.62,h=.72,d_=.5):
    for i in range(n_):
        a=i/n_*2*math.pi+.1;o=box((cx+math.cos(a)*r,cy+math.sin(a)*r,z+h/2),(d_,w,h),m,rz=a,bev=.07);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[float(rg.uniform(.3,1))]*8)
        o=box((cx+math.cos(a)*r,cy+math.sin(a)*r,z+h+.05),(d_+.12,w+.12,.13),m,rz=a,bev=.04);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[.9]*8)
def corbel(cx,cy,r,z,m,n_):
    for i in range(n_):
        a=i/n_*2*math.pi;o=box((cx+math.cos(a)*(r+.1),cy+math.sin(a)*(r+.1),z),(.5,.3,.46),m,rz=a,bev=.08);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[.5]*8)
def tower(cx,cy,r,h,m,rm=None,rh=3,lit=False,n_w=2,fl=None,big=False,wa=VA):
    lathe((cx,cy,0),[(0,0),(r*1.2,0),(r*1.2,.34),(r*1.1,.5),(0,.5)],stoneL,44)
    blocks(cx,cy,r*1.07,r*.97,.45,h,m,bw=.95 if big else .74,bh=.54 if big else .46);corbel(cx,cy,r,h-.1,stoneL,round(r*7));lathe((cx,cy,h),[(0,0),(r*1.2,0),(r*1.24,.1),(r*1.24,.3),(r*1.16,.4),(0,.4)],stoneL,44)
    if rm:
        blocks(cx,cy,r*1.05,r*1.05,h+.38,h+1.1,m,bw=.7,bh=.36);roof(cx,cy,r*1.36,h+1.05,rh,rm);ring(cx,cy,r*1.44,h+1.03,.09,trim);lathe((cx,cy,h+1.05+rh-.25),[(.15,0),(.2,.1),(.1,.22),(.07,.42)],gold,16);ball(cx,cy,h+1.05+rh+.35,.24,gold)
    else:blocks(cx,cy,r*1.2,r*1.2,h+.38,h+.8,m,bw=.7,bh=.42);lathe((cx,cy,h+.8),[(0,-.02),(r*1.05,-.02)],woodM,30);merlons(cx,cy,r*1.14,h+.78,m,round(r*5.2))
    for i in range(1 if big else n_w):
        z=h*(.60 if big else .34+.36*i);onwall(cx,cy,r*1.02,wa+(.0 if i%2 else .25),z,lambda:window(lit,st))
def ivy(cx,cy,r,a0,a1,z1,k):
    P=[];N_=[]
    for i in range(k):
        t=rg.uniform(0,1)**.8;a=a0+(a1-a0)*(.5+(rg.uniform(-.5,.5))*(1-t*.5)+.10*math.sin(t*9));z=t*z1*(.75+.25*math.sin(a*9));P.append((cx+math.sin(a)*(r+.12),cy-math.cos(a)*(r+.12),z+.2));N_.append((math.sin(a),-math.cos(a),.35))
    P=np.array(P);N_=np.array(N_)+rg.normal(0,.3,(k,3));N_/=np.linalg.norm(N_,axis=1)[:,None];u=np.cross(N_,rg.normal(0,1,(k,3)));u/=np.linalg.norm(u,axis=1)[:,None];t=np.cross(N_,u);q=rg.uniform(.14,.27,k)[:,None];V=np.stack([P-u*q,P+t*q*.7,P+u*q,P-t*q*.7],1).reshape(-1,3);m=Mat('ivy');m.bsdf(m.mix(m.attr('r').outputs[2],'#2f5f1e','#86b83c'),.6,trans=.2);mesh('ivy',V,np.arange(4*k).reshape(k,4),[m.m],attrs={'r':np.repeat(rg.uniform(0,1,k),4)})
def pole(x,y,z0,z1,m,l,h,fm,ph=0):tube([(x,y,z0),(x,y,z1)],.085,m,10);ball(x,y,z1+.08,.17,gold);flag(x+.08,y,z1-h-.15,l,h,fm,ph)
def barrel(x,y,r=.62):
    lathe((x,y,0),[(0,0),(.8*r,0),(.97*r,.45*r),(r,.95*r),(.95*r,1.45*r),(.8*r,1.9*r),(.72*r,1.9*r),(.72*r,1.8*r),(0,1.8*r)],woodM,20)
    for q in(.3,1.55):lathe((x,y,0),[(.9*r,q*r-.07),(1.0*r,q*r-.07),(1.0*r,q*r+.07),(.9*r,q*r+.07)],iron,20)
def crate(x,y,z,a,rz=0):
    box((x,y,z+a/2),(a*.92,)*3,woodM,rz=rz,bev=.02)
    M_=__import__('mathutils').Matrix
    for sx in(-1,1):
        for sy in(-1,1):o=box((x,y,z+a/2),(a*.16,a*.16,a),woodL,rz=rz,bev=.03);o.data.transform(M_.Translation((sx*a*.45,sy*a*.45,0)))
        for sz in(-1,1):
            for ax in(0,1):o=box((x,y,z+a/2),(a,a*.14,a*.16) if ax==0 else (a*.14,a,a*.16),woodL,rz=rz,bev=.03);o.data.transform(M_.Translation((0,sx*a*.46,sz*a*.44) if ax==0 else (sx*a*.46,0,sz*a*.44)))
woodM=wood('#a06a38');woodL=wood('#c48c50');woodD=wood('#6a4024');stoneL=stone('#c9c0b2',0,.35);trim=woodD
if what=='keep':
    st=n;cm=clothm('#2f6fe6','#2f6fe6',0)
    if st==1:
        m=wood('#a8723e')
        for i in range(22):
            a=i/22*2*math.pi;x,y=math.cos(a)*3.1,math.sin(a)*3.1;hh=4.5+.35*math.sin(i*2.3)
            if abs((a+math.pi/2-VA+math.pi)%(2*math.pi)-math.pi)<.34:hh+=1.0
            lathe((x,y,0),[(0,0),(.44,0),(.45,hh),(.4,hh+.1),(.02,hh+.85)],woodL if i%3==0 else m,14,wob=.05,tw=lambda p,q:np.sin(p*5+q*1.3))
        for z in(1.3,3.5):ring(0,0,3.52,z,.14,wood('#8a7a52'),60)
        lathe((0,0,0),[(0,0),(2,0),(1.85,8.3),(0,8.3)],m,20)
        for i in range(18):a=i/18*2*math.pi;box((math.cos(a)*1.9,math.sin(a)*1.9,4.1),(.16,.6,8.2),m if i%2 else woodL,rz=a,bev=.05)
        for z in(5.6,7.8):ring(0,0,2.03,z,.1,iron,40)
        for i in range(10):a=i/10*2*math.pi;tube([(math.cos(a)*1.9,math.sin(a)*1.9,6.7),(math.cos(a)*2.7,math.sin(a)*2.7,8.1)],.12,woodD,8)
        lathe((0,0,8.1),[(0,0),(2.85,0),(2.85,.28),(0,.28)],woodL,30)
        for i in range(20):a=i/20*2*math.pi;box((math.cos(a)*2.66,math.sin(a)*2.66,8.95),(.18,.66,1.15+.12*(i%2)),m if i%2 else woodL,rz=a,bev=.05)
        ring(0,0,2.78,9.1,.08,iron,50)
        for i in range(6):a=i/6*2*math.pi+.3;tube([(math.cos(a)*2.2,math.sin(a)*2.2,8.3),(math.cos(a)*2.2,math.sin(a)*2.2,11)],.16,woodD,8)
        roof(0,0,3.15,10.85,2.9,tile('#c9683a'),bw=.66);ball(0,0,13.8,.24,gold);pole(0,0,13.6,16.1,woodD,2.5,.72,cm)
        onwall(0,0,3.3,VA,0,lambda:(door(1.05,2.9,iron),lantern(-1.5,2.5),lantern(1.5,2.5)),.3);onwall(0,0,1.9,VA+.1,5.9,lambda:window(True,1,.24,.9));barrel(4.2,-2.4);barrel(5.1,-1.9,.5);crate(-3.9,-2.6,0,1.1,.5)
    else:
        cs=[None,None,('#a7a096',.9,None,'#4a78d8'),('#b4b2ba',.35,'#3b6de6',None),('#ece2d0',.0,'#7b3ee6',None),('#fff2d6',0,'#ffb41e',None)][st];m=stone(cs[0],cs[1]);trim=gold if st>3 else woodD
        fl=clothm(['','','#2f6fe6','#2f6fe6','#7b3ee6','#e23446'][st],'#ffffff',0);lit=st>2
        if st==2:
            tower(0,0,3.1,9.3,m,None,big=True,n_w=2,lit=False);tower(-4.1,-.7,1.5,5.9,m,tile('#4a78d8'),2.7);pole(.1,.3,9.9,14.9,woodD,3,.85,fl);ivy(0,0,3.15,1.05,1.9,6.6,1500);ivy(0,0,3.15,-.3,.15,3.4,500);ivy(-4.1,-.7,1.55,-.2,.9,3.6,500)
            banner(0,0,8.4,.75,3.4,fl,.05,3.1,woodD)
        if st==3:
            r=tile(cs[2]);tower(0,0,3.0,10.5,m,r,4.5,lit=True,big=True);tower(-4.1,-.7,1.55,6.9,m,r,3.1,lit=True);tower(3.9,1.3,1.55,8.1,m,r,3.1,lit=True);pole(0,0,16.1,18.7,gold,2.6,.75,fl);banner(0,0,8.9,.8,3.9,fl,.05,3.0);ivy(0,0,3.05,1.2,1.9,4.5,700)
        if st==4:
            r=tile(cs[2]);tower(-2.1,2.5,1.45,13.4,m,r,3.4,lit=True,n_w=3);tower(3.9,1.2,1.5,9.3,m,r,3.4,lit=True);tower(0,0,3.05,11.3,m,r,5.1,lit=True,big=True);tower(-4.1,-.9,1.5,7.5,m,r,3.3,lit=True);ring(0,0,3.68,11.5,.13,gold);ring(0,0,3.16,5.2,.12,gold);pole(0,0,17.6,20,gold,2.7,.8,fl);banner(0,0,9.7,.85,4.3,fl,.1,3.05);banner(0,0,9.7,.85,4.3,fl,1.3,3.05)
        if st==5:
            r=tile(cs[2]);tower(-2.3,2.7,1.45,14.6,m,r,3.6,lit=True,n_w=3);tower(2.7,2.9,1.45,13.4,m,r,3.6,lit=True,n_w=3);tower(4.1,1.0,1.5,10.1,m,r,3.6,lit=True);tower(0,0,3.15,12,m,r,5.3,lit=True,big=True);tower(-4.2,-1.1,1.5,8.3,m,r,3.6,lit=True)
            for z in(12.2,5.7,2.3):ring(0,0,3.26 if z<9 else 3.8,z,.15,gold)
            banner(0,0,10.3,.9,4.8,fl,.1,3.15);banner(0,0,10.3,.9,4.8,fl,1.3,3.15);ball(0,0,19.3,.62,glow('#6fe8ff',5));o=ring(0,0,1.0,0,.11,gold,40);o.location=(0,0,19.3);o.rotation_euler=(.3,.35,0);lathe((0,0,18.2),[(.3,0),(.14,.4),(.3,.75)],gold,16)
        R_=[0,0,3.3,3.2,3.25,3.35][st];onwall(0,0,R_,VA,0,lambda:(door(1.15+.05*st,3.3+.2*st,gold if st>2 else iron),lantern(-1.75-.05*st,2.9),lantern(1.75+.05*st,2.9)),.12)
        for i in range(3):a=VA;box((math.sin(a)*(R_+.75+i*.35),-math.cos(a)*(R_+.75+i*.35),.26-i*.09),(3.4+i*.3,.5,.34-i*.1),stoneL,rz=a,bev=.05)
if what=='tent':
    ci,st=n//10,n%10;TC=[('#2f6fe6','#f6ecd2'),('#2f9e48','#f6ecd2'),('#e08a26','#fff0cc'),('#cf3340','#f8e6d0'),('#1fa7a8','#eafff2'),('#7d3fd6','#ffe9a8')];a,b=TC[ci];cm=clothm(a,b,0);solid=clothm(a,a,0);tr=gold if st>1 else woodD
    def canvas(prof,nst,sag=.08,loc=(0,0,0),open_=None,sc_=None):
        """striped cloth of revolution. prof (r,z)"""
        N=nst*16;ang=np.linspace(0,2*np.pi,N+1);P=np.array(prof,float);t=np.linspace(0,1,40);r=np.interp(t,np.linspace(0,1,len(P)),P[:,0]);z=np.interp(t,np.linspace(0,1,len(P)),P[:,1]);A,_=np.meshgrid(ang,t);u=(A/(2*np.pi)*nst)%1;f=-sag*np.abs(np.sin(A*nst/2))**.7;Rr=r[:,None]*(1+f)+.02*np.sin(A*37+z[:,None]*2);Zz=z[:,None]*np.ones(N+1);V=np.c_[(np.cos(A)*Rr).ravel(),(np.sin(A)*Rr).ravel(),Zz.ravel()];k=((A/(2*np.pi)*nst).astype(int)%2).astype(float);F_=grid(N+1,40)
        if open_ is not None:
            cen=V[F_].mean(1);an=np.arctan2(cen[:,0],-cen[:,1])-open_[0];an=(an+np.pi)%(2*np.pi)-np.pi;F_=F_[~((np.abs(an)<open_[1]*(1.02-.75*np.clip(cen[:,2]/open_[2],0,1)**1.6))&(cen[:,2]<open_[2]))]
        o=mesh('canvas',V,F_,[cm],smooth=True,attrs={'r':k.ravel()},loc=loc);mod(o,'SOLIDIFY',thickness=.05);return o
    def scallop(r,z,nst,l=.45):
        V=[];F_=[];R=[]
        N=nst*12
        for i in range(N+1):
            q=i/N*2*np.pi;u=(i/12)%1;d=l*(.45+.55*math.sin(u*math.pi)**.6);f=1-.03*abs(math.sin(u*math.pi));V+=[(math.cos(q)*r*f,math.sin(q)*r*f,z),(math.cos(q)*r*f*1.03,math.sin(q)*r*f*1.03,z-d)];R+=[((i//12)%2)*1.,((i//12)%2)*1.]
        F_=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(N)];o=mesh('sc',V,F_,[cm],smooth=True,attrs={'r':R});mod(o,'SOLIDIFY',thickness=.05)
    def rope(a_,r,z):
        x,y=math.cos(a_),math.sin(a_);tube([(x*r,y*r,z),(x*(r+.9),y*(r+.9),z*.45),(x*(r+1.9),y*(r+1.9),.1)],.035,Mat('rope').bsdf('#d8c090',.9),6);o=tube([(0,0,-.2),(0,0,.5)],.09,woodD,8);o.location=(x*(r+1.9),y*(r+1.9),0);o.rotation_euler=(0,0,0)
    e=.30
    def flaps(r,h,w):
        for sx in(-1,1):
            tt=np.linspace(0,1,16);aa=np.linspace(0,1,8);A,B=np.meshgrid(aa,tt);an=e+sx*(w*(1.0-.55*B**1.5)+A*.20);rr=r+.10+.14*np.sin(A*9)*(1-B*.6)+.25*A*(1-B);V=np.c_[(np.sin(an)*rr).ravel(),(-np.cos(an)*rr).ravel(),(B*h).ravel()];o=mesh('flap',V,grid(8,16),[solid],smooth=True,attrs={'r':np.zeros(128)});mod(o,'SOLIDIFY',thickness=.05)
            q=e+sx*(w*.72+.14);ball(math.sin(q)*(r+.3),-math.cos(q)*(r+.3),h*.5,.12,gold)
    def inner(r,h):lathe((0,0,0),[(r*.72,0),(r*.62,h)],dark,30);box((math.sin(e)*r*.9,-math.cos(e)*r*.9,.02),(1.6,1.8,.06),clothm('#a83a2a','#a83a2a',0),rz=e,bev=.02)
    def rack(x,y,rz):
        M_=__import__('mathutils').Matrix;o0=set(bpy.context.collection.objects);
        for sx in(-1,1):tube([(sx*.8,0,0),(sx*.8,0,1.7)],.08,woodD,8)
        box((0,0,1.5),(1.9,.12,.12),woodL,bev=.03);box((0,0,.6),(1.9,.12,.12),woodL,bev=.03)
        for i in range(4):
            q=-.6+i*.4
            if ci==1:tube([(q,-.14,.1),(q+.16,-.14,.8),(q+.16,-.14,1.5),(q,-.14,2.2)],.05,woodL,6)
            else:tube([(q,-.14,0),(q,-.14,2.3)],.045,woodL,6);lathe((q,-.14,2.3),[(.11,0),(.02,.5)],iron,4,False)
        bpy.context.view_layer.update()
        for o in set(bpy.context.collection.objects)-o0:o.matrix_world=M_.Translation((x,y,0))@M_.Rotation(rz,4,'Z')@o.matrix_world
    if st==1:
        canvas([(3.0,0),(2.85,2.2)],12,.05,open_=(e,.44,2.0));inner(2.8,2.4);canvas([(3.55,2.15),(2.3,3.05),(1.2,4.15),(.45,5.1),(.1,5.75)],12,.07);scallop(3.56,2.17,12);flaps(2.95,2.1,.44);tube([(0,0,5.4),(0,0,7.3)],.08,woodD,8);ball(0,0,7.35,.16,gold);flag(.08,0,6.75,1.9,.5,solid);barrel(-3.5,-1.6,.6);crate(3.4,-1.9,0,1.0,.4)
        for q in(-2.5,-.75,.4,2.7):rope(q,3.5,2.2)
    if st==2:
        canvas([(3.3,0),(3.05,2.6)],12,.05,open_=(e,.44,2.4));inner(3.1,2.8);canvas([(3.95,2.55),(2.6,3.6),(1.4,4.9),(.5,6.0),(.1,6.8)],12,.07);scallop(3.96,2.57,12,.55);ring(0,0,3.98,2.6,.12,gold);flaps(3.25,2.5,.44);tube([(0,0,6.5),(0,0,8.5)],.08,gold,8);ball(0,0,8.55,.19,gold);flag(.08,0,7.9,2.1,.56,solid);ring(0,0,1.62,4.72,.09,gold,40)
        for sx in(-1,1):tube([(sx*4.3,-1.2,0),(sx*4.3,-1.2,3.3)],.11,woodD,8);ball(sx*4.3,-1.2,3.4,.2,gold);banner(sx*4.3,-1.1,3.1,.5,2.0,solid,.2,.05)
        rack(3.4,-2.6,.3);barrel(-3.3,-2.4,.55)
    if st==3:
        for sx in(-1,1):
            lx=sx*3.25;canvas([(1.55,0),(1.45,2.4)],8,.05,(lx,-.3,0));canvas([(1.95,2.3),(1.1,3.2),(.45,4.2),(.08,4.9)],8,.08,(lx,-.3,0));ring(lx,-.3,1.96,2.35,.1,gold,40);ball(lx,-.3,5.0,.24,gold)
        canvas([(3.2,0),(2.95,3.1)],12,.05,open_=(e,.46,2.8));inner(3.0,3.2);canvas([(3.95,3.05),(2.9,3.9),(1.85,4.9)],12,.06);scallop(3.96,3.07,12,.6);ring(0,0,3.98,3.1,.14,gold);canvas([(1.72,4.8),(1.68,5.7)],12,.04);canvas([(2.3,5.6),(1.5,6.5),(.7,7.7),(.1,8.7)],12,.07);scallop(2.31,5.62,12,.4);ring(0,0,2.33,5.65,.11,gold,44);flaps(3.15,2.9,.46);tube([(0,0,8.4),(0,0,10.4)],.085,gold,8);ball(0,0,10.5,.22,gold);flag(.08,0,9.75,2.3,.62,solid)
        q=e;ball(math.sin(q)*3.95,-math.cos(q)*3.95,3.5,.36,glow('#7ff0ff',5));o=ring(0,0,.46,0,.08,gold,30);o.location=(math.sin(q)*3.95,-math.cos(q)*3.95,3.5);o.rotation_euler=(1.57,0,q);rack(4.3,-2.5,.35)
        o=box((-3.9,-2.4,.35),(1.2,.8,.7),woodM,rz=-.3,bev=.06);o=box((-3.9,-2.4,.62),(1.26,.86,.12),gold,rz=-.3,bev=.03);o=box((-3.9,-2.4,.85),(1.2,.8,.35),woodM,rz=-.3,bev=.14)
if what=='portal':
    # upright ring of carved dark stone, axis toward us
    m=stone('#5f5674',0,.3);ml=stone('#857a9e',0,.2);gl=glow('#c07aff',9);a_,b_=3.75,6.35;cz=7.0;K=20;M_=__import__('mathutils').Matrix
    for i in range(K):
        t=i/K*2*math.pi+.07
        if math.sin(t)<-.97:continue
        x,z=math.cos(t)*a_,cz+math.sin(t)*b_;nx,nz=math.cos(t)*b_,math.sin(t)*a_;an=math.atan2(nz,nx);ds=math.hypot(a_*math.sin(t),b_*math.cos(t))*2*math.pi/K;big=i%2==0
        o=box((x,0,z),(1.95 if big else 1.6,2.3 if big else 1.9,ds*1.0),ml if big else m,ry=-an,bev=.14,seg=3);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[float(rg.uniform(.2,1))]*8)
        if big:
            R_=M_.Translation((x,-1.17,z))@M_.Scale(1.45,4)@M_.Rotation(-an,4,'Y');k=i//2%4
            for q in([[(-.3,0,-.3),(.3,0,0),(-.3,0,.3)],[(-.3,0,0),(.3,0,0)],[(-.3,0,.3),(0,0,-.1),(.3,0,.3)],[(.3,0,-.3),(-.3,0,-.3),(-.3,0,.3)]][k],[(0,0,-.32),(0,0,.32)] if k!=2 else [(0,0,-.1),(0,0,-.35)]):o=tube(q,.06,gl,8);o.matrix_world=R_
        if big and math.sin(t)>-.5:
            o=lathe((0,0,0),[(.3,0),(.26,.35),(.02,1.15 if i%4 else 1.75)],m,5,False);o.matrix_world=M_.Translation((x,0,z))@M_.Rotation(math.pi/2-an,4,'Y')@M_.Translation((0,0,.85))
    for sx in(-1,1):
        for z,w,h in((.45,2.0,.9),(1.25,1.6,.8)):o=box((sx*3.0,-.1,z),(w,2.5-z*.4,h),ml,bev=.12,seg=3);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[.7]*8)
        cr=Mat('cry');cr.bsdf('#8a4af0',.08,emit='#a45aff',es=1.6,spec=.9)
        for i in range(6):o=lathe((sx*(3.3+rg.uniform(-.7,.7)),rg.uniform(-1.5,-.4),0),[(0,-.2),(.3,0),(.34,1.1),(0,1.8)],cr.m,6,False);o.scale=(rg.uniform(.6,1.1),)*2+(rg.uniform(.5,1.35),);o.rotation_euler=(rg.uniform(-.2,.2),sx*rg.uniform(.1,.6),rg.uniform(0,6))
    o=box((0,0,.28),(5,2.7,.56),m,bev=.1,seg=3);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[.5]*8);o=box((0,-1.3,.14),(4,.9,.28),ml,bev=.08);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[.8]*8)
    # skull-like keystone with horns
    o=box((0,-.5,cz+b_),(1.7,1.9,1.7),ml,bev=.3,seg=4);o.data.attributes.new('r','FLOAT','POINT').data.foreach_set('value',[1.]*8)
    for sx in(-1,1):ball(sx*.36,-1.42,cz+b_-.02,.2,glow('#ff7af0',9));tube([(sx*.7,-.4,cz+b_+.5),(sx*1.5,-.5,cz+b_+.9),(sx*1.9,-.5,cz+b_+1.8)],[.34,.22,.02],Mat('horn').bsdf('#e8dcc8',.5),12)
    l=D.lights.new('p','POINT');l.energy=900;l.color=(.55,.2,1);l.shadow_soft_size=1.5;o=D.objects.new('p',l);o.location=(0,-.2,7);bpy.context.collection.objects.link(o)
if what=='logo':
    from fontTools.ttLib import TTFont
    f=TTFont('../art/lilita.woff2');f.flavor=None;f.save('/tmp/lil.ttf');fo=D.fonts.load('/tmp/lil.ttf')
    def text(ex,bev,off,y,m,z=0):
        t=D.curves.new('t','FONT');t.body='WARCAMP';t.font=fo;t.size=8.1;t.align_x='CENTER';t.align_y='CENTER';t.extrude=ex;t.bevel_depth=bev;t.bevel_resolution=4;t.offset=off;t.space_character=1.05;t.materials.append(m);o=D.objects.new('t',t);o.location=(0,y,z);o.rotation_euler=(math.pi/2,0,0);bpy.context.collection.objects.link(o);return o
    g=Mat('g');z=g.n('SeparateXYZ',Vector=g.pos()).outputs[2];c_=g.mix(g.ramp(z,-3,3),'#ff8a14','#ffe27a');sp=g.n('SeparateXYZ',Vector=g.n('NewGeometry').outputs['Normal']).outputs[1];fm=g.ramp(sp,-1.,-.86,1.,0.);h_=g.noise(.9,6);hm=g.noise(5,4);g.bsdf(c_,.27,.85,g.math('ADD',h_,g.math('MULTIPLY',hm,.25)),.25,.14,emit=c_,es=.42)
    text(.55,.34,-.10,-1.2,g.m);pass
    area((-8,-16,9),1500,'#fff2d0',6);area((10,-12,-7),500,'#ff9ad0',6);area((0,-10,14),900,'#ffffff',3)
render(out)
# dark line around the shape, like the fighters have
from PIL import Image,ImageFilter
im=Image.open(out).convert('RGBA');A=im.getchannel('A');k=max(3,int(1.0*ppu*sc)//2*2+1);o=Image.new('RGBA',im.size,(20,12,34,0));
if what!='logo':o.putalpha(A.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(.6)))
if what=='logo':
    import numpy as np
    def fat(r,c,dy=0):
        q=A.resize((A.width//2,A.height//2));b=max(1,r/2);q=q.filter(ImageFilter.GaussianBlur(b)).point(lambda v:min(255,int(max(0,v-14)*9)));q=q.resize(A.size,Image.BICUBIC);l=Image.new('RGBA',im.size,c+(0,));l.putalpha(q)
        for d in range(0,dy+1,2):o.alpha_composite(l,(0,d))
    u=ppu*sc;fat(7.5*u/2,(22,8,40),int(4*u));fat(4.6*u/2,(96,34,128),0)
o.alpha_composite(im);o.save(out);print('ok',out,im.size)
