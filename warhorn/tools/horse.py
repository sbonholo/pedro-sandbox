import numpy as np,pickle
import soldiers as S
from soldiers import Part,vnorm,fixw,tube,lathe,box,deci,noise3,smin,WH
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.spatial import cKDTree
h=.0135;lo=np.array([-.52,-.06,-1.22]);n=np.array([78,176,218])
G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1);AX=np.abs(G[...,0]);GY=G[...,1];GZ=G[...,2]
A=np.stack([AX,GY,GZ],-1)
def rc(a,b,ra,rb,sx=1.,g=A):
    a=np.array(a,float);b=np.array(b,float);k=np.array([1/sx,1,1]);p=(g-a)*k;ab=(b-a)*k;t=np.clip((p@ab)/(ab@ab),0,1);return (np.linalg.norm(p-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t))*min(1,(1+sx)/2)
def el(c,r,g=A):
    q=(g-np.array(c))/np.array(r);l=np.linalg.norm(q,axis=-1);return (l-1)*min(r)
P=np.array([[0,1.28,-.05],[0,1.36,.50],[0,1.66,.78],[0,1.97,1.03],[0,1.47,-.80],[0,1.20,-.97],
 [-1,1.30,.46],[-1,.96,.38],[-1,.55,.41],[-1,.21,.39],[1,1.30,.46],[1,.96,.38],[1,.55,.41],[1,.21,.39],
 [-1,1.33,-.52],[-1,1.00,-.33],[-1,.61,-.70],[-1,.22,-.66],[1,1.33,-.52],[1,1.00,-.33],[1,.61,-.70],[1,.22,-.66],[0,1.38,-.38]],float)
# left = +X. legs order FL,FR,HL,HR ; set signs / widths
for i,s in((6,1),(10,-1)):P[i:i+4,0]=np.array([.13,.165,.155,.15])*s
for i,s in((14,1),(18,-1)):P[i:i+4,0]=np.array([.12,.185,.145,.145])*s
FL=P[6:10];HL=P[14:18]
def body():
    f=rc((0,1.21,.36),(0,1.20,-.30),.335,.325,.80)          # barrel
    f=smin(f,rc((0,1.30,-.42),(0,1.30,-.62),.275,.235,.98),.12)   # croup
    f=smin(f,rc((.13,1.36,-.52),(.14,1.18,-.60),.17,.18,.85),.10) # haunch
    f=smin(f,rc((0,1.42,.40),(0,1.44,.10),.145,.10,.55),.12)       # withers
    f=smin(f,rc((.10,1.33,.44),(.125,1.10,.58),.15,.145,.75),.09)    # shoulder
    f=smin(f,rc((0,1.12,.62),(0,1.22,.66),.15,.15,1.1),.09)      # breast
    f=smin(f,rc((0,1.36,.55),(0,1.66,.80),.235,.150,.58),.12);f=smin(f,rc((0,1.66,.80),(0,1.93,1.01),.150,.105,.60),.06) # neck
    # head
    H=rc((0,1.945,1.05),(0,1.86,1.16),.105,.105,.78);H=smin(H,rc((0,1.88,1.17),(0,1.62,1.40),.088,.062,.80),.05);H=smin(H,rc((0,1.62,1.40),(0,1.555,1.445),.060,.058,.92),.03)
    H=smin(H,el((.045,1.80,1.10),(.036,.10,.092)),.03);H=smin(H,rc((0,1.76,1.17),(0,1.57,1.39),.055,.036,.75),.03);H=smin(H,el((.062,1.905,1.165),(.022,.030,.034)),.02)
    H=np.maximum(H,-el((.034,1.578,1.478),(.012,.020,.016)))
    f=smin(f,H,.05)
    e=rc((.042,2.03,1.045),(.058,2.125,1.055),.026,.006,.7);f=smin(f,e,.012)
    # foreleg
    F_=[FL[0],FL[1],FL[2],FL[3]]
    f=smin(f,rc((.14,1.16,.44),FL[1],.125,.088,.8),.06);f=smin(f,rc(FL[1],FL[2]+[0,.05,0],.092,.054,.85),.04);f=smin(f,el(FL[2]+[0,0,.004],(.056,.066,.060)),.02)
    f=smin(f,rc(FL[2],FL[3],.042,.040,.85),.02);f=smin(f,el(FL[3]+[0,0,-.006],(.048,.052,.052)),.015)
    f=smin(f,rc(FL[3],(.15,.10,.45),.041,.046),.015)
    # hind
    f=smin(f,rc((.13,1.25,-.50),HL[1],.19,.115,.72),.07);f=smin(f,rc(HL[1],HL[2]+[0,.05,.03],.115,.054,.72),.05);f=smin(f,rc(HL[1]+[0,.02,-.12],HL[2]+[0,.10,.0],.085,.030,.7),.05)
    f=smin(f,rc(HL[2]+[0,.055,-.032],HL[2]+[0,-.03,.0],.034,.042,.85),.025);f=smin(f,rc(HL[2],HL[3],.050,.043,.85),.025);f=smin(f,el(HL[3]+[0,0,-.006],(.049,.053,.053)),.015)
    f=smin(f,rc(HL[3],(.145,.10,-.60),.042,.046),.015);return f
def hoof(z,x):
    f=rc((x,.075,z-.005),(x,.005,z+.03),.052,.068);return np.maximum(np.maximum(f,-GY-.022),GY-.095)
SD=body();SDS=gaussian_filter(SD,1.6)
def mc(f):v,t,_,_=marching_cubes(f,0,spacing=(h,)*3);return v+lo,t[:,::-1]
def samp(f,p):return map_coordinates(f,((p-lo)/h).T,order=1,mode='nearest')
SEG=[(0,(0,1.25,.3),(0,1.25,-.25),.30),(22,(0,1.32,-.45),(0,1.32,-.66),.26),(1,(0,1.40,.60),(0,1.62,.76),.15),(2,(0,1.72,.83),(0,1.92,1.0),.10),(3,(0,1.95,1.08),(0,1.56,1.44),.08)]
for i,s in((6,1),(10,-1),(14,1),(18,-1)):
    q=P[i:i+4];hd=i>=14
    SEG+=[(i,q[0]*[1,.93,1],q[1]*[1,1.06,1],.13 if hd else .11),(i+1,q[1],q[2]*[1,1.05,1],.06),(i+2,q[2],q[3]*[1,1.1,1],.035),(i+3,q[3],q[3]+[0,-.17,.07],.035)]
def weights(v):
    W=np.zeros((len(v),29))
    for b,a,c,r in SEG:
        a=np.array(a);c=np.array(c);ab=c-a;t=np.clip(((v-a)@ab)/(ab@ab),0,1);d=np.maximum(np.linalg.norm(v-a-t[:,None]*ab,axis=1)-r,0)+.018
        ww=d**-3.2
        if b>=6 and b<22:ww=ww*np.where(v[:,0]*a[0]>0,1,.02)*np.clip((1.52-v[:,1])/.25,0,1)
        W[:,b]+=ww
    return W/W.sum(1,keepdims=True)
def skirtw(v,amt=.35):
    W=weights(v);k=np.clip((1.15-v[:,1])/.5,0,1)*(1-amt);B=np.zeros_like(W);b=np.clip((-.2-v[:,2])/.3,0,1);B[:,22]=b;B[:,0]=1-b;return W*(1-k)[:,None]+B*k[:,None]
def capar():
    # draped cloth: body offset above, hanging walls below
    f=np.maximum(SDS-.028,1.08-GY)
    f=np.maximum(f,(GZ*.77+ (GY)*.64)-2.02)   # stop before the head
    t=np.maximum(1.24-GY,0);a=.292+.075*(1-np.exp(-t*5))+t*.05;zc=-.075;c=.845+t*.04
    q=((AX/a)**2.6+(np.abs(GZ-zc)/c)**2.6)**(1/2.6);w=(q-1)*a;w=np.maximum(w,np.maximum(GY-1.27,.50-GY));f=smin(f,w,.13)
    f=np.maximum(f,-np.maximum(np.maximum(AX-.075,.0-GZ),GY-1.02))   # front split
    f=gaussian_filter(f,1.6);v,tt=mc(f);N=vnorm(v,tt);an=np.arctan2(v[:,0]*1.0,v[:,2]);L=np.where(np.abs(v[:,0])>.25,v[:,2]*17,v[:,0]*22);k=np.clip((1.2-v[:,1])/.6,0,1)
    v=v+N*((np.sin(L+1.6*np.sin(v[:,2]*5+v[:,0]*3))*.016*k)+noise3(v*[1,1.6,1],19,8)*.006)[:,None]
    keep=~((v[tt][:,:,1].max(1)<.52));tt=tt[keep]
    return v,tt
def mane(crest=True):
    P_=[];
    ks=np.linspace(0,1,26)
    for i,q in enumerate(ks):
        y=1.60+q*.44;z=.47+q*.57;b=np.array([0,y+.02-.03*np.sin(q*3.1),z-.055+.035*np.sin(q*3.1)]);L=.20+.05*np.sin(i*2.1);sd=1 if i%5 else -.6
        pts=[b,b+[.035*sd,.012,-.02],b+[.085*sd,-.07,-.03-.01*np.sin(i)],b+[.105*sd,-L,-.02+.02*np.sin(i*1.7)]];v,t=tube(pts,[.030,.036,.028,.005],5,.45,axis=(0,0,1));P_.append((v,t,np.repeat([0,.1,.5,1.],5)))
    for s in(-1,0,1):
        b=np.array([.015*s,2.045,1.07]);v,t=tube([b,b+[.01*s,-.03,.06],b+[.02*s,-.12,.105],b+[.022*s,-.20,.125]],[.02,.028,.022,.004],5,.5,axis=(1,0,0));P_.append((v,t,np.repeat([0,.1,.3,.6],5)))
    V=[];T=[];Sw=[];b=0
    for v,t,s in P_:V.append(v);T.append(t+b);Sw.append(np.concatenate([s,[0,s[-1]]]));b+=len(v)
    return np.concatenate(V),np.concatenate(T),np.concatenate(Sw)
def tail():
    V=[];T=[];Sw=[];b=0
    for i in range(9):
        q=i*2.4;r=.03*np.sqrt(i/9);o=np.array([np.cos(q)*r,0,np.sin(q)*r]);e=np.array([np.cos(q)*.075,0,np.sin(q)*.06])
        pts=[np.array([0,1.485,-.83])+o*.6,np.array([0,1.46,-.93])+o,np.array([0,1.26,-1.02])+o+e*.5,np.array([0,.95,-1.04])+e,np.array([0,.62-.05*np.sin(i*3),-1.0])+e*.7]
        v,t=tube(pts,[.022,.028,.032,.028,.004],6);V.append(v);T.append(t+b);Sw.append(np.concatenate([np.repeat([0,.05,.35,.7,1.],6),[0,1.]]));b+=len(v)
    return np.concatenate(V),np.concatenate(T),np.concatenate(Sw)
COAT=.5
def mk(kind):
    o=[]
    v,t=mc(SD);c=np.ones((len(v),3))*.95;y=v[:,1];dk=np.clip((.66-y)/.25,0,1)*(v[:,2]<.9);mz=np.clip((v[:,2]-1.33)/.12,0,1)*np.clip((1.75-y)/.1,0,1)
    d=np.maximum(dk*.75,mz*.6);c*=(1-d)[:,None]*1+d[:,None]*np.array([.24,.21,.20]);c*=(1+.10*noise3(v,9,2))[:,None]
    bl=np.exp(-((v[:,0]/.024)**4))*np.clip((v[:,2]-1.19)/.03,0,1)*np.clip((y-1.60)/.04,0,1)*np.clip((1.93-y)/.04,0,1)*(vnorm(v,t)[:,2]>.2);c=c*(1-bl[:,None]*.0)
    nos=np.exp(-(((np.abs(v[:,0])-.036)/.012)**2+((y-1.578)/.018)**2+((v[:,2]-1.475)/.03)**2));c*=(1-.75*nos)[:,None]
    p=Part(v,t,7,c,tint=COAT,hi=3400 if kind!='cap' else 2600,lo=640,uvs=.8);p.kind='w';o.append(p)
    for z,x in((.44,.15),(-.61,.145)):
        v,t=mc(hoof(z,x));p=Part(v,t,4,(.20,.17,.15),hi=160,lo=40);p.kind='w';o.append(p)
    for s in(1,-1):
        v,t=lathe([(0,-.019),(.014,-.013),(.019,0),(.014,.013),(0,.019)],8,cen=(s*.069,1.905,1.168));p=Part(v,t,11,(.03,.022,.02),hi=9e9,lo=20);p.b=3;o.append(p)
    v,t,sw=mane();p=Part(v,t,8,(.30,.27,.25),tint=COAT,hi=9e9,lo=200,sway=sw*.5);p.kind='w';o.append(p)
    v,t,sw=tail();p=Part(v,t,8,(.30,.27,.25),tint=COAT,hi=9e9,lo=110,sway=sw*.9);p.kind='t';o.append(p)
    lt=(.28,.17,.09) 
    # saddle
    f=np.maximum(SDS-.045,-(SDS-.012));zz=GZ-.02
    pad=np.maximum(np.maximum(f,np.abs(zz)-.25),np.maximum(1.10-GY,-1));seat=rc((0,1.555,-.10),(0,1.55,.13),.075,.06,1.7);can=el((0,1.62,-.20),(.17,.10,.035));pom=el((0,1.62,.21),(.10,.10,.03))
    f2=smin(pad,np.minimum(seat,np.minimum(can,pom)),.03);v,t=mc(f2);p=Part(v,t,4,lt,hi=600,lo=130);p.b=0;o.append(p)
    for s in(1,-1):
        v,t=tube([[s*.31,1.36,.06],[s*.40,1.15,.08],[s*.405,.98,.10]],.012,4,.4);p=Part(v,t,4,lt,hi=9e9,lo=10);p.b=0;o.append(p)
        v,t=tube([[s*.405,.98,.10],[s*.36,.92,.10],[s*.36,.865,.10],[s*.45,.865,.10],[s*.45,.92,.10],[s*.405,.98,.10]],.009,4);p=Part(v,t,5,(.7,.7,.72),hi=9e9,lo=0);p.b=0;o.append(p)
    # bridle + reins
    def strap(pts,r=.010,b=None,lo=12):
        v,t=tube(pts,r,5,.4);p=Part(v,t,4,lt,hi=9e9,lo=lo);p.b=b;p.kind='w' if b is None else None;o.append(p)
    ring=lambda c,ry,rx,dy:[[np.sin(q)*rx,c[1]+np.cos(q)*ry*dy[1],c[2]+np.cos(q)*ry*dy[2]] for q in np.linspace(0,2*np.pi,13)]
    strap(ring((0,1.665,1.352),.098,.070,(0,.68,.73)),b=3);strap(ring((0,1.905,1.105),.145,.088,(0,.80,.55)),b=3)
    for s in(1,-1):
        strap([[s*.083,1.92,1.10],[s*.078,1.78,1.22],[s*.070,1.655,1.345]],b=3)
        v,t=tube([[s*.070,1.61,1.385],[s*.14,1.52,1.05],[s*.20,1.55,.72],[s*.09,1.70,.36]],.008,4,.5);p=Part(v,t,4,lt,hi=9e9,lo=0);p.kind='r';o.append(p)
    if kind=='cap':
        v,t=capar();c=np.ones((len(v),3));hem=np.clip((.62-v[:,1])/.02,0,1);c=c*(1-hem[:,None])+hem[:,None]*np.array([1.2,.95,.5]);p=Part(v,t,2,c,tint=1,hi=3000,lo=620,uvs=.7);p.kind='c';o.append(p)
        # shaffron (steel face plate)
        f=np.maximum(SDS-.022,-(SDS-.006));f=np.maximum(f,-( (GZ-1.05)*.68+(GY-1.86)*.73-.025));f=np.maximum(f,np.maximum(1.62-GY,GY-2.02));f=np.maximum(f,1.10-GZ);f=np.maximum(f,-el((.075,1.905,1.17),(.035,.035,.035)));v,t=mc(f);p=Part(v,t,5,(.86,.88,.92),hi=420,lo=90);p.b=3;o.append(p)
        v,t=lathe([(.03,0),(.022,.03),(0,.16)],8);R=np.array([[1,0,0],[0,.6,-.8],[0,.8,.6]]);v=v@R.T+[0,1.90,1.215];p=Part(v,t,5,(1,.76,.34),hi=9e9,lo=12);p.b=3;o.append(p)
    else:
        f=np.maximum(np.maximum(SDS-.018,-(SDS-.004)),np.abs(GY-1.22+ (GZ-.6)*-.35)-.03);f=np.maximum(f,.20-GZ);v,t=mc(f);p=Part(v,t,4,lt,hi=320,lo=70);p.b=0;o.append(p)
        f=np.maximum(np.maximum(SDS-.030,-(SDS-.006)),np.maximum(np.abs(GZ+.06)-.36,1.02-GY));v,t=mc(f);c=np.ones((len(v),3));p=Part(v,t,2,c,tint=1,hi=500,lo=110);p.b=0;o.append(p)
    return o
def finish(ps,lod):
    out=dict(p=[],n=[],uv=[],c=[],w=[],b=[],s=[],l=[]);idx=[];base=0
    for q in ps:
        tg=q.hi if lod==0 else q.lo
        if tg<=0:continue
        v,t,N,c,sw=q.v,q.t,q.N,q.col,q.sway
        if len(t)>tg*1.1:
            v2,t2=deci(v,t,tg);_,ii=cKDTree(v).query(v2);N2=N[ii];fn=vnorm(v2,t2);bad=(N2*fn).sum(1)<.2;N2[bad]=fn[bad];c=c[ii];sw=sw[ii] if sw is not None else None;v,t,N=v2,t2,N2
        k=getattr(q,'kind',None)
        if getattr(q,'b',None) is not None:W=np.zeros((len(v),29));W[:,q.b]=1
        elif k=='w':W=weights(v)
        elif k=='c':W=skirtw(v);sw=np.clip((1.12-v[:,1])/.6,0,1)**1.3*.8
        elif k=='t':W=np.zeros((len(v),29));a=np.clip((1.30-v[:,1])/.25,0,1);W[:,5]=a;W[:,4]=1-a
        elif k=='r':W=np.zeros((len(v),29));a=np.clip((v[:,2]-.42)/.9,0,1);a=a*a*(3-2*a);W[:,3]=a;W[:,0]=1-a
        o=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,o,1);ww/=ww.sum(1,keepdims=True)
        a=np.ones(len(v))
        for hh in(.04,.09,.16):a*=1-.33*np.clip(1-samp(SDS,v+N*hh)/(hh*.85)-.2,0,1)
        a*=1-.35*np.clip((1.02-v[:,1])/.15,0,1)*np.clip((.13-np.abs(v[:,0]))/.1,0,1)*(np.abs(v[:,2])<.7)
        if sw is None:sw=np.zeros(len(v))
        fn=N[t].mean(1);axx=np.argmax(np.abs(fn)*[1,.8,1],1);key=t*4+axx[:,None];uq,inv=np.unique(key,return_inverse=True);ov=uq//4;oa=uq%4;t=inv.reshape(-1,3);pp=v[ov]
        U=np.where((oa==0)[:,None],pp[:,[2,1]],np.where((oa==1)[:,None],pp[:,[0,2]],pp[:,[0,1]]))/.42*q.uvs
        out['p'].append(v[ov]);out['n'].append(N[ov]);out['uv'].append(U);out['c'].append(np.concatenate([np.clip(c[ov]*a[ov][:,None],0,1.27),np.full((len(ov),1),q.tint)],1));out['w'].append(ww[ov]);out['b'].append(o[ov]);out['s'].append(sw[ov]);out['l'].append(np.full(len(ov),q.layer));idx.append(t+base);base+=len(ov)
    o={k:np.concatenate(v) for k,v in out.items()};o['p'][:,2]*=ZS;o['n'][:,2]/=ZS;o['n']/=np.linalg.norm(o['n'],axis=1,keepdims=True)+1e-9;return o,np.concatenate(idx)
ZS=.90
if __name__=='__main__':
    R={}
    for k in('cap','lite'):
        ps=mk(k)
        for l in(0,1):R[k,l]=finish(ps,l);print(k,l,len(R[k,l][0]['p']),len(R[k,l][1]))
    pickle.dump({'R':R,'P':P*[1,1,ZS]},open('/tmp/horse.pkl','wb'))
    import view;from PIL import Image
    rows=[];LC=np.array([[.9,.9,.9],[.55,.57,.6],[.85]*3,[.85]*3,[.9]*3,[.75,.77,.8],[.8]*3,[.8]*3,[.9]*3,[.7,.2,.2],[.2,.3,.6],[1]*3])
    for k in('lite','cap'):
        g,i=R[k,0];ti=g['c'][:,3:];c=g['c'][:,:3]*LC[g['l'].astype(int)]*np.where(ti>.9,[.62,.1,.1],np.where(ti>.4,[.45,.27,.16],1));view.render(g['p'],i,c[i].mean(1),views=((1.57,0),(.6,.1),(3.7,.1)),S=620,out='/tmp/r.png',cen=(0,1.05,.15),ext=2.8);rows.append(np.array(Image.open('/tmp/r.png')))
    Image.fromarray(np.concatenate(rows)).save('/tmp/h.png')
