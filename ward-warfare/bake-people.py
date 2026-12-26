# Makes the people in the game: real human bodies, faces, hair, clothes and boots, put on the game's skeleton.
# The human data is MakeHuman (CC0, free for any use), from the npm package ara3d-data 1.4.0:
#   npm pack ara3d-data@1.4.0   (unpack it, then)   python3 bake-people.py <folder>/package/assets
# Output: gen/people.bin (all the shapes), gen/skin*.webp, gen/hair*.webp, gen/cloth.webp, gen/cloth-n.webp.
# Only the head, neck and hands of a body are kept. Nothing under the clothes goes into the game.
import gzip,struct,json,sys,os
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification
import numpy as np
from PIL import Image
D=sys.argv[1].rstrip('/')+'/';OUT=sys.argv[2] if len(sys.argv)>2 else 'gen/'
def pack(f):
    b=gzip.decompress(open(D+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n].decode().strip());o=8+n
    ty={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1'};return h['meta'],{a['name']:np.frombuffer(b,ty.get(a['type'],'<u2'),a['length'],o+a['offset']) for a in h['arrays']}
BM,BA=pack('base.pack');TM,TA=pack('targets.pack');BASE=BA['positions'].reshape(-1,3).astype(float);NV=len(BASE)
def target(name):
    o,n,s=TM['targets'][name];s_=slice(o,o+n);i=np.cumsum(TA['idx'][s_].astype(int));d=np.zeros((NV,3))
    for k,c in enumerate('xyz'):d[i,k]=(np.cumsum(TA[c+'lo'][s_].astype(int)|(TA[c+'hi'][s_].astype(int)<<8))&65535).astype(np.uint16).astype(np.int16)*s
    return d
# ---------- the skeleton (the same numbers as src/srig.js) ----------
BONES=[('hips',-1,0,.98,0),('spine',0,0,1.07,0),('chest',1,0,1.23,0),('neck',2,0,1.52,0),('head',3,0,1.635,0),('armL',2,-.178,1.455,0),('foreL',5,-.305,1.23,0),('handL',6,-.43,1.01,0),('armR',2,.178,1.455,0),('foreR',8,.305,1.23,0),('handR',9,.43,1.01,0),
 ('legL',0,-.1,.955,0),('shinL',11,-.11,.53,0),('footL',12,-.115,.125,0),('legR',0,.1,.955,0),('shinR',14,.11,.53,0),('footR',15,.115,.125,0)]
BI={b[0]:i for i,b in enumerate(BONES)};BP=np.array([b[2:] for b in BONES],float)
def ours(n):                                                                       # which of our 17 bones a MakeHuman bone belongs to
    s=n[-1] if n[-2:] in('.L','.R') else '';b=n.split('.')[0]
    if b.startswith(('finger','metacarpal','wrist')):return'hand'+s
    if b.startswith('lowerarm'):return'fore'+s
    if b.startswith('upperarm'):return'arm'+s
    if b.startswith(('clavicle','shoulder','breast')) or b in('spine01','spine02'):return'chest'
    if b in('spine03','spine04'):return'spine'
    if b in('spine05','root','pelvis'):return'hips'
    if b.startswith('upperleg'):return'leg'+s
    if b.startswith('lowerleg'):return'shin'+s
    if b.startswith(('foot','toe')):return'foot'+s
    if b in('neck01','neck02'):return'neck'
    return'head'
MB=BM['bones'];MI={b['name']:i for i,b in enumerate(MB)};MAP=np.array([BI[ours(b['name'])] for b in MB])
FW=np.zeros((NV,len(MB)))                                                           # weight of every bone on every point
for v in range(NV):
    a,b=BA['wOff'][v],BA['wOff'][v+1];FW[v,BA['wBone'][a:b]]=BA['wVal'][a:b]
FW/=np.maximum(FW.sum(1,keepdims=True),1e-9)
rot=lambda ax,a:(lambda x,y,z,c,s:np.array([[c+x*x*(1-c),x*y*(1-c)-z*s,x*z*(1-c)+y*s],[y*x*(1-c)+z*s,c+y*y*(1-c),y*z*(1-c)-x*s],[z*x*(1-c)-y*s,z*y*(1-c)+x*s,c+z*z*(1-c)]]))(*(ax/np.linalg.norm(ax)),np.cos(a),np.sin(a))
def align(u,v):
    u=u/np.linalg.norm(u);v=v/np.linalg.norm(v);c=np.cross(u,v);s=np.linalg.norm(c);return np.eye(3) if s<1e-8 else rot(c,np.arctan2(s,u@v))
def proxy(f,V):
    m,a=pack('proxies/'+f+'.pack');r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);sc=np.array([abs(V[p,k]-V[q,k])/d for k,(p,q,d) in enumerate(m['scale'])])
    F=lambda X:np.einsum('ij,ijk->ik',w,X[r]);return F(V)+a['offsets'].reshape(-1,3)*sc,F(FW),a
def faces(sz,fv,fu,keep=None):                                                      # corners -> triangles of (point, uv) pairs
    T=[];o=0
    for i,n in enumerate(sz):
        n=int(n);q=[(int(fv[o+k]),int(fu[o+k])) for k in range(n)];o+=n
        if keep is not None and not keep[[p for p,_ in q]].all():continue
        T.append((q[0],q[1],q[2]))
        if n==4 and q[3][0]!=q[2][0]:T.append((q[0],q[2],q[3]))
    return T
def curl(V):                                                                        # close the hands round a grip: fingers bend at three joints, the thumb folds over
    J=lambda n:V[BM['joints'][n]].mean(0);M={i:np.eye(4) for i in range(len(MB))};mk=lambda R,p:np.block([[R,(p-R@p)[:,None]],[np.zeros((1,3)),np.ones((1,1))]])
    for s in'LR':
        w=J(f'wrist.{s}____head');i=J(f'finger2-1.{s}____head');l=J(f'finger5-1.{s}____head');n=np.cross(i-w,l-w)*(1 if s=='L' else -1);n/=np.linalg.norm(n)   # n: out of the back of the hand or the palm
        th=J(f'finger1-3.{s}____tail');palm=np.sign((th-(i+l)/2)@n) or 1;n=n*palm                       # the thumb hangs on the palm side
        for f in range(1,6):
            acc=np.eye(4)
            for k in range(1,4):
                h=J(f'finger{f}-{k}.{s}____head');t=J(f'finger{f}-{k}.{s}____tail');d=t-h;d/=np.linalg.norm(d)
                if f==1:ax=np.cross(d,(l-i));ang=[.25,.45,.5][k-1];ax=np.cross(d,n+.6*(l-i)/np.linalg.norm(l-i))
                else:ax=np.cross(d,n);ang=([.55,.75,.4] if f==2 else [.95,1.25,.7])[k-1]
                acc=acc@mk(rot(ax,ang),h);M[MI[f'finger{f}-{k}.{s}']]=acc
    A=np.array([M[i] for i in range(len(MB))]);return A
class Person:
    def __init__(p,cfg):
        V=BASE.copy()
        for t,w in cfg['shape'].items():V+=target(t)*w
        p.V=V;p.cfg=cfg;Jr=lambda n:V[BM['joints'][n]].mean(0);y0=V[BA['regions']<255][:,1].min();ytop=V[BA['regions']<255][:,1].max();p.k=cfg.get('h',1.8)/(ytop-y0);F=np.diag([-1.,1.,-1.])*p.k   # to metres, facing -z
        g=lambda q:F@(np.asarray(q)-np.array([0,y0,0]));J=lambda n:g(Jr(n));p.g=lambda X:(X-np.array([0,y0,0]))@F.T
        H={'sole':0}
        for s in'LR':H['arm'+s]=J(f'upperarm01.{s}____head');H['fore'+s]=J(f'lowerarm01.{s}____head');H['hand'+s]=J(f'wrist.{s}____head');H['leg'+s]=J(f'upperleg01.{s}____head');H['shin'+s]=J(f'lowerleg01.{s}____head');H['foot'+s]=J(f'foot.{s}____head')
        H['hips']=J('root____tail');H['spine']=J('spine04____head');H['chest']=J('spine02____head');H['neck']=J('neck01____head');H['head']=J('head____head')
        p.H=H;M=np.zeros((17,4,4))
        nxt={'arm':'fore','fore':'hand','leg':'shin','shin':'foot'}
        for n,i in BI.items():
            b,s=(n[:-1],n[-1]) if n[-1] in'LR' else(n,'');R=np.eye(3);h=H[n];to=BP[i]
            if b in nxt:
                m=nxt[b]+s;u=H[m]-h;v=BP[BI[m]]-to;R=align(u,v);d=v/np.linalg.norm(v);R=(np.eye(3)+(np.linalg.norm(v)/np.linalg.norm(u)-1)*np.outer(d,d))@R
            elif b=='hand':u=H['hand'+s]-H['fore'+s];v=BP[BI['hand'+s]]-BP[BI['fore'+s]];R=align(u,v)
            elif b in('hips','spine','chest'):
                m={'hips':'spine','spine':'chest','chest':'neck'}[b];R=np.diag([1,(BP[BI[m]]-to)[1]/(H[m]-h)[1],1])
            elif b=='neck':R=np.diag([1,(BP[BI['head']]-to)[1]/(H['head']-h)[1],1])
            elif b=='foot':to=np.array([to[0],h[1]-(p.H['sole']),to[2]])
            if b in('hips','spine','chest','neck','head'):to=np.array([0,to[1],to[2]+{'hips':0,'spine':.0,'chest':.0,'neck':.01,'head':.012}[b]])
            M[i,:3,:3]=R;M[i,:3,3]=to-R@h;M[i,3,3]=1
        p.M=M;p.C=curl(V)
        print(cfg['name'],{k:v.round(3).tolist() for k,v in H.items() if k[-1]!='R' and k!='sole'},'height',(ytop-y0)*p.k)
    def place(p,X,W):                                                              # points X with bone weights W: close the hands, then onto our skeleton
        h=np.c_[X,np.ones(len(X))];X=np.einsum('ij,jkl,il->ik',W,p.C,h)[:,:3];X=np.c_[p.g(X),np.ones(len(X))];w=np.zeros((len(X),17));np.add.at(w.T,MAP,W.T);return np.einsum('ij,jkl,il->ik',w,p.M,X)[:,:3],w
UV=BA['uvs'].reshape(-1,2);REG=BA['regions'];NF=len(BA['faceVerts'])//4
def normals(X,T):
    n=np.zeros_like(X);f=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])
    for k in range(3):np.add.at(n,T[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
# ---------- where things sit in the pictures (x, y, width, height, from the top left, 0..1) ----------
SKIN=[((.635,.175,.365,.69),(0,0,540/1024,1)),((.22,.02,.33,.18),(544/1024,0,480/1024,230/1024)),((.005,.36,.15,.1),(544/1024,234/1024,300/1024,200/1024)),((.75,.86,.18,.13),(848/1024,234/1024,176/1024,200/1024)),((.36,.8,.405,.19),(544/1024,438/1024,480/1024,225/1024))]
EYE=(544/1024,667/1024,256/1024,256/1024)
def remap(u,src,dst):x=(u[0]-src[0])/src[2];y=((1-u[1])-src[1])/src[3];return(dst[0]+min(max(x,.002),.998)*dst[2],dst[1]+min(max(y,.002),.998)*dst[3])
class Mesh:                                                                          # collects triangles; corners that share point, picture place and colour share a vertex
    def __init__(m):m.P=[];m.N=[];m.U=[];m.C=[];m.K=[];m.W=[];m.T=[];m.n=0
    def add(m,X,N,W,tris,uvf,col,kind):
        ids={};P=[];
        for t in tris:
            o=[]
            for p,u in t:
                q=(p,u)
                if q not in ids:
                    ids[q]=m.n;m.n+=1;m.P.append(X[p]);m.N.append(N[p]);m.W.append(W[p]);m.U.append(uvf(u,t));m.C.append(col(p,t) if callable(col) else col);m.K.append(kind)
                o.append(ids[q])
            m.T.append(o)
def tri_idx(tr):return np.array([[c[0] for c in t] for t in tr])
def person_parts(cfg):
    p=Person(cfg);V=p.V;skin=Mesh();hair=Mesh();cloth=Mesh()
    sn,sw,sa=proxy('outfit_'+cfg.get('outfit','male_casualsuit03'),V);hid=np.zeros(NV,bool);hid[sa['deleteVerts']]=1
    bn,bw,ba=proxy('shoes_shoes02',V);hid[ba['deleteVerts']]=1
    p.H['sole']=p.g(bn)[:,1].min();
    for s in'LR':p.M[BI['foot'+s],1,3]-=p.H['sole']
    X,w=p.place(V,FW);p.X,p.w=X,w
    # skin: head, neck and hands only, and the bit of chest an open collar shows
    fv=BA['faceVerts'].reshape(-1,4);fu=BA['faceUVs'].reshape(-1,4);ok=(REG<2)|(REG==6)|((REG==2)&(X[:,1]>1.40)&(abs(X[:,0])<.11))|((REG==5)&(X[:,1]<1.06));f=[i for i in range(NF) if ok[fv[i]].all() and not hid[fv[i]].all()]
    allT=np.array([[a,b,c] for i in range(NF) if REG[fv[i,0]]<10 for a,b,c in((fv[i,0],fv[i,1],fv[i,2]),(fv[i,0],fv[i,2],fv[i,3]))]);N=normals(X,allT)
    tr=faces([4]*len(f),fv[f].ravel(),fu[f].ravel())
    def suv(u,t):
        c=np.mean([UV[q[1]] for q in t],0);c=(c[0],1-c[1])
        for s,d in SKIN:
            if s[0]<=c[0]<=s[0]+s[2] and s[1]<=c[1]<=s[1]+s[3]:return remap(UV[u],s,d)
        return remap(UV[u],*SKIN[1])
    skin.add(X,N,w,tr,suv,(255,255,255),1)
    en,ew,ea=proxy('eyes_low-poly',V);E,we=p.place(en,ew);we[:]=0;we[:,BI['head']]=1;et=faces(ea['faceSizes'],ea['faceVerts'],ea['faceUVs']);eu=ea['uvs'].reshape(-1,2);skin.add(E,normals(E,tri_idx(et)),we,et,lambda u,t:remap(eu[u],(0,0,1,1),EYE),(255,255,255),2)
    # hair, eyebrows, eyelashes: strands on a see-through picture
    def strands(f,rect,col):
        h,hw,ha=proxy(f,V);Y,_=p.place(h,hw);W=np.zeros((len(Y),17));W[:,BI['head']]=1
        if f.startswith('hair'):
            lo=np.clip((1.60-Y[:,1])/.12,0,1);W[:,BI['head']]=1-lo;W[:,BI['chest']]=lo
        t=faces(ha['faceSizes'],ha['faceVerts'],ha['faceUVs']);u_=ha['uvs'].reshape(-1,2);n=normals(Y,tri_idx(t))
        if f.startswith('hair'):c=np.array([0,1.70,0.]);r=Y-c;n=n+1.2*r/np.linalg.norm(r,axis=1,keepdims=True);n/=np.linalg.norm(n,axis=1,keepdims=True)   # soft light over the whole head of hair
        hair.add(Y,n,W,t,lambda u,q:remap(u_[u],(0,0,1,1),rect),col,3);return Y
    strands('eyebrows_'+cfg['brow'],(0,.75,.25,.25),cfg['haircol']);strands('eyelashes_eyelashes01',(.25,.75,.25,.25),(20,16,14))
    p.hairY=strands('hair_'+cfg['hair'],(0,0,1,.75),cfg['haircol']) if cfg.get('hair') else None
    # clothes and boots. Trousers and shirt are told apart by where they are, so the game can colour them
    Y,W=p.place(sn,sw);st=faces(sa['faceSizes'],sa['faceVerts'],sa['faceUVs']);su=sa['uvs'].reshape(-1,2);n=normals(Y,tri_idx(st));p.cloth=(Y,n,W,tri_idx(st))
    # which piece: join triangles that touch in the picture, then look at how high each piece is
    par=list(range(len(su)))
    def fd(a):
        while par[a]!=a:par[a]=par[par[a]];a=par[a]
        return a
    for t in st:
        a,b,c=(fd(q[1]) for q in t);par[b]=a;par[fd(t[2][1])]=fd(a)
    low={}
    for t in st:
        r=fd(t[0][1]);low[r]=min(low.get(r,9),min(Y[q[0]][1] for q in t))
    for kind,sel in((4,False),(5,True)):
        cloth.add(Y,n,W,[t for t in st if (low[fd(t[0][1])]<.7)==sel],lambda u,t:remap(su[u],(0,0,1,1),(0,0,.5,1)),(255,255,255),kind)
    B,BW=p.place(bn,bw);bt=faces(ba['faceSizes'],ba['faceVerts'],ba['faceUVs']);bu=ba['uvs'].reshape(-1,2);cloth.add(B,normals(B,tri_idx(bt)),BW,bt,lambda u,t:remap(bu[u],(0,0,1,1),(.5,0,.25,.5)),(255,255,255),6);p.boots=B
    # which way each hand points at rest (wrist to knuckles, and little finger to first finger), and where its palm is
    p.hands=[]
    for s in'LR':
        q=lambda n:np.append(p.g(V[BM['joints'][n+'.'+s+'____head']].mean(0)),1);M=p.M[BI['hand'+s]];w_,i_,l_,t_=[(M@q(n))[:3] for n in('wrist','finger2-1','finger5-1','finger1-3')];c=(i_+l_)/2;d=c-w_;u=i_-l_;d/=np.linalg.norm(d);u-=d*(u@d);u/=np.linalg.norm(u);n=np.cross(d,u);n*=np.sign(n@(t_-c)) or 1
        p.hands.append([np.round(v,4).tolist() for v in(d,u,c+n*.028-d*.012-BP[BI['hand'+s]])])
    p.parts=(skin,hair,cloth);return p
# ---------- gear: soft shapes joined together and wrapped round the real clothes, then turned into a skin ----------
class Field:                                                                         # a block of space; every shape is a distance to its surface
    def __init__(f,lo,hi,h):
        f.lo=np.array(lo,float);f.h=h;f.n=np.ceil((np.array(hi)-f.lo)/h).astype(int)+1;f.x,f.y,f.z=np.meshgrid(*[f.lo[k]+np.arange(f.n[k])*h for k in range(3)],indexing='ij');f.S=[]
        r=np.random.RandomState(7);q=lambda s:(lambda a:a/a.std())(gaussian_filter(r.randn(*f.n),s/h));f.no=q(.022);f.nf=q(.009)
    def cloud(f,X,N,reach=.09):                                                      # signed distance to a surface given as points
        d=np.full(f.x.shape,reach);Q=np.stack([f.x,f.y,f.z],-1).reshape(-1,3);t=cKDTree(X);e,i=t.query(Q,k=4,distance_upper_bound=reach);ok=np.isfinite(e[:,3]);w=1/(e[ok]+.002);j=i[ok];s=(((Q[ok][:,None]-X[j])*N[j]).sum(-1)*w).sum(1)/w.sum(1)
        o=np.full(len(Q),reach);o[ok]=np.sign(s)*np.maximum(np.abs(s),e[ok][:,0]*(np.abs(s)>.004));inside=~ok&False;return gaussian_filter(o.reshape(f.x.shape),.9)
    def box(f,c,r,rad):
        q=[np.abs(a-c[k])-r[k]+rad for k,a in enumerate((f.x,f.y,f.z))];return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-rad
    def ell(f,c,r):
        q=np.sqrt(((f.x-c[0])/r[0])**2+((f.y-c[1])/r[1])**2+((f.z-c[2])/r[2])**2);return(q-1)*min(r)
    def cap(f,a,b,r1,r2=None):
        r2=r1 if r2 is None else r2;a=np.array(a,float);b=np.array(b,float);d=b-a;h=np.clip(((f.x-a[0])*d[0]+(f.y-a[1])*d[1]+(f.z-a[2])*d[2])/(d@d),0,1);return np.sqrt((f.x-a[0]-d[0]*h)**2+(f.y-a[1]-d[1]*h)**2+(f.z-a[2]-d[2]*h)**2)-(r1+(r2-r1)*h)
    def put(f,d,col,kind,bone):f.S.append((d,col,kind,bone))
    def mesh(f,keep):
        d=np.stack([s[0] for s in f.S]);u=d.min(0);v,t,_,_=marching_cubes(u,0,spacing=(f.h,)*3);v+=f.lo
        if keep<len(t):v,t=fast_simplification.simplify(v.astype(np.float32),t.astype(np.int32),target_count=keep)
        v=np.asarray(v,float);t=np.asarray(t);g=np.gradient(gaussian_filter(u,.6),f.h);ix=((v-f.lo)/f.h);i0=np.clip(np.round(ix).astype(int),0,f.n-1);n=np.stack([a[tuple(i0.T)] for a in g],1);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        if np.sum(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])*n[t[:,0]])<0:t=t[:,::-1]
        return v,n,t,d[(slice(None),)+tuple(i0.T)].argmin(0)
sm=lambda a,b,k:(lambda h:np.minimum(a,b)-h*h*k*.25)(np.maximum(k-np.abs(a-b),0)/k)
def surf(P,sel,m=60000):                                                              # spread points evenly over chosen triangles
    X,N,_,T=P;T=T[sel];a=np.linalg.norm(np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]),axis=1);r=np.random.RandomState(1);i=r.choice(len(T),m,p=a/a.sum());u=r.rand(m,2);u[u.sum(1)>1]=1-u[u.sum(1)>1];w=np.c_[1-u.sum(1),u];q=T[i];n=np.einsum('ij,ijk->ik',w,N[q]);return np.einsum('ij,ijk->ik',w,X[q]),n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
DK,MD,LT=(52,50,46),(78,76,68),(104,100,86)                                           # gear greys; the game multiplies them by the team's colours
def body_gear(p):
    X,N,W,T=p.cloth;wt=W[T].mean(1);tor=wt[:,[BI[n] for n in('hips','spine','chest','neck')]].sum(1)>.55;leg=wt[:,[BI[n] for n in('legL','legR','shinL','shinR','hips')]].sum(1)>.5
    f=Field((-.24,.40,-.29),(.24,1.56,.37),.0062);t=f.cloud(*surf(p.cloth,tor));l=f.cloud(*surf(p.cloth,leg));x,y,z=f.x,f.y,f.z;ax=np.abs(x);A=np.maximum
    pts=surf(p.cloth,tor)[0]
    def front(cx,cy):k=(abs(pts[:,0]-cx)<.03)&(abs(pts[:,1]-cy)<.03);return pts[k,2].min()
    def back(cx,cy):k=(abs(pts[:,0]-cx)<.03)&(abs(pts[:,1]-cy)<.03);return pts[k,2].max()
    sh=lambda d,a,b:A(a-d,d-b)                                                        # a layer between a and b away from the cloth
    # plate carrier: hugs the chest and back, open at the arms, two straps over the shoulders, a wide band round the waist
    arm=.118+.055*np.clip((1.30-y)/.06,0,1)
    v=A(sh(t,-.004,.017+.0015*f.no),A(ax-arm,A(y-1.405,1.012-y)));v=sm(v,A(sh(t,-.004,.013),A(np.abs(ax-.092)-.024,1.34-y)),.01);f.put(v,LT,7,'t')
    for cy in(1.15,1.20,1.25,1.30,1.35):f.put(A(sh(t,.0,.0215),A(ax-arm+.012,np.abs(y-cy)-.0085)),MD,7,'t')          # webbing rows
    zf=front(0,1.29);f.put(f.box((0,1.285,zf-.017),(.098,.108,.013),.012),LT,7,'t')                                     # front plate
    for i,cx in enumerate((-.074,0,.074)):
        zc=front(cx,1.17)-.036;f.put(f.box((cx,1.165,zc),(.032,.058,.016),.009),MD,7,'t');f.put(f.box((cx,1.213,zc-.003),(.034,.018,.018),.007),LT,7,'t');f.put(f.box((cx,1.196,zc-.021),(.007,.014,.003),.002),DK,7,'t')   # magazine pouches with flaps
    f.put(f.box((-.03,1.335,zf-.038),(.045,.026,.011),.007),MD,7,'t');f.put(f.box((.055,1.342,zf-.032),(.026,.016,.005),.004),(255,255,255),8,'t')     # small pouch, team patch
    f.put(f.box((-.128,1.30,front(-.11,1.3)-.02),(.021,.05,.016),.007),DK,7,'t');f.put(f.cap((-.135,1.35,front(-.11,1.3)-.02),(-.148,1.52,front(-.11,1.3)+.02),.0035),DK,7,'t')      # radio
    # pack: a stuffed bag with a lid, front pocket, side pouches, straps, a rolled mat
    zb=back(0,1.28);b=f.box((0,1.27,zb+.075),(.135,.185,.068),.05)+.0035*f.no;f.put(b,MD,9,'t');f.put(f.ell((0,1.452,zb+.07),(.142,.05,.092))+.003*f.no,LT,9,'t');f.put(f.box((0,1.205,zb+.148),(.092,.082,.026),.022)+.0025*f.no,LT,9,'t')
    for s in(-1,1):f.put(f.box((s*.148,1.215,zb+.068),(.028,.078,.042),.022)+.002*f.no,LT,9,'t');f.put(A(np.abs(b)-.007,A(np.abs(x-s*.062)-.011,zb+.03-z)),DK,7,'t');f.put(A(sh(t,-.002,.024),A(np.abs(ax-.092)-.017,1.37-y)),DK,7,'t')
    f.put(f.box((0,1.345,zb+.147),(.04,.028,.006),.004),(255,255,255),8,'t');f.put(f.cap((-.125,1.058,zb+.07),(.125,1.058,zb+.07),.047)+.0025*f.no,LT,9,'t')
    for s in(-1,1):f.put(A(np.abs(f.cap((-.125,1.058,zb+.07),(.125,1.058,zb+.07),.047))-.006,np.abs(x-s*.07)-.011),DK,7,'t')
    # belt with pouches, holster on the right thigh, knee pads
    q=np.minimum(t,l);f.put(A(sh(q,-.004,.013),np.abs(y-1.005)-.021),DK,7,'t');f.put(f.box((0,1.005,front(0,1.0)-.012),(.022,.017,.007),.004),(120,118,112),7,'t')
    for s in(-1,1):f.put(f.box((s*.155,.985,.03),(.024,.045,.038),.012)+.001*f.no,MD,7,'t')
    f.put(f.box((-.09,.975,.115),(.045,.05,.026),.014)+.0015*f.no,MD,7,'t')
    f.put(f.box((.195,.80,-.005),(.017,.075,.042),.012),DK,7,'l');f.put(f.box((.198,.885,.012),(.012,.03,.022),.007),(34,34,36),7,'l');f.put(A(sh(l,-.003,.008),A(np.abs(y-.79)-.012,.02-x)),DK,7,'l');f.put(A(sh(l,-.003,.008),A(np.abs(y-.90)-.01,A(.13-x,np.abs(z)-.05))),DK,7,'l')
    for s in(-1,1):f.put(A(sh(l,-.004,.017),A(np.sqrt(((y-.535)/.072)**2+((x-s*.11)/.06)**2)*.06-.06,z+.03)),DK,7,'l');f.put(A(sh(l,-.002,.006),A(np.abs(np.abs(y-.535)-.035)-.009,A(-s*x+.02,z*0-1))),DK,7,'l')
    return f.mesh(8600)
def head_gear(p,kind):
    m=p.parts[0];K=np.array(m.K);P=np.array(m.P);N=np.array(m.N);k=(K==1)&(P[:,1]>1.55)&(np.abs(P[:,2]-0)<.2);HX,HN=P[k],N[k];top=HX[:,1].max();cz=(HX[HX[:,1]>1.68][:,2].min()+HX[:,2].max())/2;rx=np.abs(HX[HX[:,1]>1.70][:,0]).max();rz=(HX[:,2].max()-HX[HX[:,1]>1.72][:,2].min())/2
    f=Field((-.19,1.42,-.23),(.19,1.88,.22),.0045);x,y,z=f.x,f.y,f.z;A=np.maximum;cy=top-.115;sk=lambda g:f.ell((0,cy,cz),(rx+g,.115+g,rz+g))
    if kind=='cap':
        o=sk(.014)+.0006*f.no;f.put(A(o,A(-(o+.007),cy+.012-y-.10*np.clip(z-cz,0,1))),(150,150,150),10,'h')
        b=A(np.abs(y-(cy+.022-2.6*x*x-.18*(-z+cz-rz)))-.0035,A(np.sqrt((x/.082)**2+((z-(cz-rz+.012))/.088)**2)*.08-.08,z-(cz-rz+.03)));f.put(sm(b,b+1,.01),(120,120,120),10,'h');f.put(f.ell((0,cy+.128,cz),(.008,.005,.008)),(150,150,150),10,'h')
        f.put(A(np.abs(o)-.0045,A(np.abs(y-(cy+.055))-.02,A(np.abs(x)-.03,z-cz))),(255,255,255),8,'h')
    elif kind=='beanie':
        o=sm(sk(.013),f.ell((0,cy+.035,cz+.02),(rx+.004,.105,rz)),.03)+.0011*np.sin(np.arctan2(x,z-cz)*46);lim=cy+.018-y-.22*np.clip(z-cz,0,1);f.put(A(o,A(-(o+.01),lim)),(150,150,150),10,'h');f.put(A(o-.006,A(-(o+.01),A(lim,-lim-.038))),(118,118,118),10,'h')
    elif kind=='helmet':
        o=sm(f.ell((0,cy+.004,cz+.004),(rx+.03,.142,rz+.03)),f.ell((0,cy-.02,cz+.045),(rx+.022,.11,rz-.005)),.03);edge=cy-.004-y+.0*z;edge=np.where(z>cz-.02,edge-.06*np.clip((z-cz+.02)/.09,0,1),edge+.012)
        f.put(A(o,A(-(o+.012),edge)),(150,150,150),10,'h')
        for s in(-1,1):f.put(f.box((s*(rx+.031),cy+.028,cz+.005),(.005,.009,.05),.003),(60,60,60),7,'h');f.put(f.cap((s*(rx+.012),cy-.03,cz+.0),(s*.052,cy-.142,cz-.055),.0045),(50,48,44),7,'h');f.put(f.cap((s*(rx+.012),cy-.045,cz+.05),(s*.06,cy-.125,cz-.03),.004),(50,48,44),7,'h')
        f.put(f.cap((-.052,cy-.142,cz-.055),(.052,cy-.142,cz-.055),.004)+0*x,(50,48,44),7,'h') if 0 else None
        f.put(f.box((0,cy+.062,cz-rz-.018),(.019,.02,.009),.004),(50,50,50),7,'h');f.put(A(np.abs(o)-.006,A(np.abs(y-(cy+.045))-.01,-.03-(z-cz)*0)),(255,255,255),8,'h')
        g=f.box((0,cy+.082,cz-rz+.004),(.07,.024,.02),.016);f.put(g,(30,30,32),7,'h');f.put(f.box((0,cy+.084,cz-rz-.009),(.06,.017,.012),.01),(20,24,30),2,'h')
    elif kind=='hood':
        o=sm(f.ell((0,cy-.012,cz+.006),(rx+.036,.142,rz+.036)),f.ell((0,cy-.02,cz+.06),(rx+.018,.115,rz-.005)),.05);o=sm(o,f.cap((0,1.60,.055),(0,1.52,.06),.088,.115),.06);o=sm(o,f.cap((-.075,1.495,.03),(.075,1.495,.03),.062),.05)
        o=o+.0028*f.no+.0022*np.sin((y*70+f.no*1.3+np.abs(x)*30))*np.clip((1.62-y)/.08,0,1);w=.0105;s=A(o,-(o+w));face=np.sqrt((x/.079)**2+((y-(cy-.035))/(.125))**2)*.079-.079;cut=A(face,z-(cz+.012));s=A(s,-cut);nb=A(np.sqrt((x/.06)**2+((y-1.53)/.10)**2)*.06-.06,z-.0);s=A(s,-nb)
        rim=A(np.abs(face)-.0065,A(np.abs(o+w/2)-.0095,z-(cz+.005)));f.put(sm(s,rim,.008),(255,255,255),11,'n')
    if kind in('cap','headset','beanie'):                                                 # ear cups, a band over the top, a microphone
        for s in(-1,1):
            f.put(f.ell((s*(rx+.022),cy-.045,cz+.012),(.021,.038,.031)),(58,58,56),7,'h');f.put(f.ell((s*(rx+.038),cy-.045,cz+.012),(.007,.024,.019)),(92,92,86),7,'h')
        if kind!='beanie':o=sk(.022);f.put(A(np.abs(o)-.004,A(np.abs(z-cz-.012)-.009,cy-.045-y)),(48,48,46),7,'h')
        f.put(f.cap((-(rx+.024),cy-.06,cz-.01),(-.055,cy-.118,cz-rz+.018),.0032),(40,40,40),7,'h');f.put(f.ell((-.047,cy-.12,cz-rz+.006),(.011,.007,.007)),(30,30,30),7,'h')
    return f.mesh(3200 if kind!='hood' else 3600) if f.S else None
def add_gear(p,g,F):
    v,n,t,own=g;m=p.parts[2];X,_,W,_=p.cloth;tree=cKDTree(X);_,i=tree.query(v,k=4);wn=W[i].mean(1);w=np.zeros((len(v),17));S=F
    for k in range(len(v)):
        b=S[own[k]][3]
        if b=='h':w[k,BI['head']]=1
        elif b=='n':a=np.clip((v[k,1]-1.54)/.09,0,1);w[k,BI['head']]=a;w[k,BI['chest']]=1-a
        elif b=='l':q=wn[k].copy();q[[BI['chest'],BI['spine']]]=0;w[k]=q/max(q.sum(),1e-6)
        else:
            q=wn[k].copy();q[[BI[a] for a in('armL','armR','foreL','foreR','legL','legR','handL','handR')]]=0
            if v[k,2]>.13 or v[k,1]>1.2:q[:]=0;a=np.clip((v[k,1]-1.05)/.13,0,1);q[BI['chest']]=a;q[BI['spine']]=1-a
            w[k]=q/max(q.sum(),1e-6)
    b=m.n
    for k in range(len(v)):s=S[own[k]];m.P.append(v[k]);m.N.append(n[k]);m.W.append(w[k]);m.U.append((.80,.95));m.C.append(s[1]);m.K.append(s[2])
    m.n+=len(v);m.T+=[[int(a)+b,int(c)+b,int(d)+b] for a,c,d in t]
_f=Field.mesh
def _m(f,k):r=_f(f,k);return r,f.S
Field.mesh=_m
# ---------- the cast ----------
mac=lambda race,sex,age='young',mus='average',wei='average':{f'macrodetails/{race}-{sex}-{age}':1.,f'macrodetails/universal-{sex}-{age}-{mus}muscle-{wei}weight':1.}
mix=lambda *q:{k:sum(w*d.get(k,0) for w,d in q) for k in {k for _,d in q for k in d}}
grim={f'expression/units/caucasian/{k}':v for k,v in{'eyebrows-left-down':.35,'eyebrows-right-down':.35,'eye-left-slit':.25,'eye-right-slit':.25,'mouth-compression':.3}.items()}   # a tense, focused look instead of a blank one
CAST=[
 dict(name='m1',sex='m',skin='young_caucasian_male',eye='blue',brow='eyebrow001',hair='short04',haircol=(112,80,52),head='headset',h=1.82,shape={**mix((.5,mac('caucasian','male')),(.5,mac('caucasian','male',mus='max'))),'chin/chin-width-incr':.35,'nose/nose-hump-incr':.4,'cheek/l-cheek-volume-decr':.5,'cheek/r-cheek-volume-decr':.5,**grim}),
 dict(name='m2',sex='m',skin='young_african_male',eye='darkbrown',brow='eyebrow003',hair='short01',haircol=(150,140,135),head='helmet',h=1.85,shape={**mac('african','male',mus='max'),'head/head-rectangular':.4,**grim}),
 dict(name='m3',sex='m',skin='middleage_asian_male',eye='blackbrown',brow='eyebrow005',hair='short04',haircol=(120,112,108),head='hood',h=1.76,shape={**mix((.6,mac('asian','male')),(.4,mac('asian','male',mus='max'))),'cheek/l-cheek-bones-incr':.5,'cheek/r-cheek-bones-incr':.5,**grim}),
 dict(name='m4',sex='m',skin='middleage_caucasian_male',eye='grey',brow='eyebrow007',hair='short04',haircol=(135,95,62),head='cap',h=1.84,shape={**mix((.75,mac('caucasian','male',mus='max')),(.25,mac('caucasian','male','old'))),'head/head-square':.6,'chin/chin-cleft-incr':.5,'nose/nose-flaring-incr':.4,**grim}),
 dict(name='m5',sex='m',skin='young_caucasian_male2',eye='brown',brow='eyebrow002',hair='short04',haircol=(90,76,68),head='hood',h=1.79,shape={**mix((.6,mac('caucasian','male')),(.4,mac('african','male',mus='max'))),'head/head-oval':.5,'nose/nose-curve-convex':.5,**grim}),
 dict(name='f1',sex='f',skin='young_caucasian_female',eye='green',brow='eyebrow009',hair='ponytail01',haircol=(190,140,88),head='cap',h=1.74,shape={**mac('caucasian','female',mus='max'),'head/head-diamond':.3,**grim}),
 dict(name='f2',sex='f',skin='young_african_female',eye='darkbrown',brow='eyebrow010',hair='braid01',haircol=(66,54,48),head='headset',h=1.75,shape={**mac('african','female',mus='max'),**grim}),
 dict(name='f3',sex='f',skin='young_asian_female',eye='blackbrown',brow='eyebrow011',hair='short04',haircol=(100,90,88),head='hood',h=1.72,shape={**mix((.7,mac('asian','female')),(.3,mac('asian','female',mus='max'))),**grim})]
def tex(n):return Image.open(D+'textures/'+n)
def crop(im,s,d,size):W,H=im.size;q=im.crop((int(s[0]*W),int(s[1]*H),int((s[0]+s[2])*W),int((s[1]+s[3])*H))).resize((max(1,round(d[2]*size[0])),max(1,round(d[3]*size[1]))),Image.LANCZOS);return q,(round(d[0]*size[0]),round(d[1]*size[1]))
def skin_picture(c,S=1024):
    im=tex('skin_'+c['skin']+'.jpg').convert('RGB');o=Image.new('RGB',(S,S),im.getpixel((int(.8*im.width),int(.30*im.height))))
    for s,d in SKIN:q,at=crop(im,s,d,(S,S));o.paste(q,at)
    q,at=crop(tex('eyes_'+c['eye']+'.png').convert('RGBA'),(0,0,1,1),EYE,(S,S));bg=Image.new('RGBA',q.size,(214,206,200,255));bg.alpha_composite(q);o.paste(bg.convert('RGB'),at);o.save(OUT+f"skin-{c['name']}.webp",quality=84,method=6)
def hair_picture(h,brow,name,S=1024):
    o=Image.new('RGBA',(S,S),(60,50,44,0))
    def put(f,d):
        q,at=crop(tex(f).convert('RGBA'),(0,0,1,1),d,(S,S));a=np.array(q).astype(float);k=a[...,3:]/255
        if f.startswith('hair'):l=a[...,:3].mean(-1,keepdims=True);m=(l*k).sum()/k.sum();a[...,:3]=np.clip((l/m)**.75*145,0,235)                          # grey, so the game can give it any colour
        else:a[...,:3]=np.clip(a[...,:3]*.3+60,0,255) if 'brow' in f else 255
        w=np.maximum(gaussian_filter(k,(4,4,0)),1e-4);a[...,:3]=np.where(k>.2,a[...,:3],gaussian_filter(a[...,:3]*k,(4,4,0))/w);o.paste(Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA'),at)
    put('hair_'+h+'.png',(0,0,1,.75));put('eyebrows_'+brow+'.png',(0,.75,.25,.25));put('eyelashes_eyelashes01.png',(.25,.75,.25,.25));o.resize((768,768),Image.LANCZOS).save(OUT+name,quality=80,alpha_quality=85,method=6)
def cloth_picture():
    from PIL import ImageDraw
    m,a=pack('proxies/outfit_male_casualsuit03.pack');S=1024;u=a['uvs'].reshape(-1,2);n=np.array(tex('outfit_male_casualsuit03_normal.jpg').convert('RGB').resize((S,S),Image.LANCZOS)).astype(float)
    dye=np.array(tex('outfit_male_casualsuit03_dye.jpg').convert('L').resize((S,S),Image.LANCZOS)).astype(float);isl=Image.new('L',(S,S));d=ImageDraw.Draw(isl);o=0
    for k in map(int,a['faceSizes']):q=[(u[i][0]*S,(1-u[i][1])*S) for i in a['faceUVs'][o:o+4][:k]];o+=k;d.polygon(q,fill=255)
    isl=np.array(isl)>0;jeans=np.zeros_like(isl);jeans[:int(.60*S),:int(.85*S)]=1;xx=np.arange(S)[None]/S;jeans&=(xx>.045)&(xx<.82);trousers=isl&jeans
    from scipy.ndimage import label,distance_transform_edt
    lb,k=label(isl);tr=np.zeros_like(isl)
    for i in range(1,k+1):
        w=lb==i
        if w.sum()>.09*S*S:tr|=w
    nx,ny=(n[...,0]-127)/127,(n[...,1]-127)/127;nx[~isl]=ny[~isl]=0;fold=gaussian_filter(np.gradient(nx,axis=1)-np.gradient(ny,axis=0),1.2);fold=fold/max(fold.std(),1e-6)
    r=np.random.RandomState(3);weave=gaussian_filter(r.randn(S,S),(.4,1.4))*9+gaussian_filter(r.randn(S,S),(1.4,.4))*9+gaussian_filter(r.randn(S,S),24)*120;edge=distance_transform_edt(isl)
    al=np.where(tr,150+(dye-dye[tr].mean())*.85,205)+weave*.8-np.clip(fold,-2.5,2.5)*7-22*np.exp(-((edge-7)/1.6)**2);al=np.where(isl,al,190)
    out=np.full((S,2*S,3),200.);out[:,:S]=al[...,None];nr=np.zeros((S,2*S,3));nr[...]=(128,128,255);w=isl[...,None];nr[:,:S]=np.where(w,n,(128,128,255));b=tex('outfit_shoes02.jpg').convert('RGB').resize((512,512),Image.LANCZOS);out[:512,S:S+512]=np.array(b)*1.15;out[820:,S+440:S+840]=255
    Image.fromarray(out.clip(0,255).astype('uint8')).save(OUT+'cloth.webp',quality=82,method=6);Image.fromarray(nr.clip(0,255).astype('uint8')).save(OUT+'cloth-n.webp',quality=80,method=6)
def finish(p):                                                                       # all the parts of a person as one block of numbers
    cy=np.array(p.parts[0].P);cy=cy[np.array(p.parts[0].K)==1][:,1].max()-.115;hd=p.cfg['head'];h=p.parts[1]
    if hd in('cap','beanie','helmet'):                                                # hair that would poke through a hat goes away
        lim=cy+(.012 if hd!='helmet' else -.03);K=h.K;h.T=[t for t in h.T if h.P[t[0]][1]<1.60 or K[t[0]]!=3 or min(h.P[i][1] for i in t)<lim and max(h.P[i][1] for i in t)<lim+.03 or h.U[t[0]][1]>.75]
    if hd in('cap','beanie','helmet'):                                                # the top of the head shrinks a little so it never shows through the hat
        m=p.parts[0];X=np.array(m.P);k=(np.array(m.K)==1)&(X[:,1]>cy-.01);zc=(X[k][:,2].min()+X[k][:,2].max())/2;c=np.array([0,cy-.01,zc]);t=np.clip((X[k][:,1]-cy+.01-(.03 if hd!='helmet' else .0))/.03,0,1)[:,None];X[k]=c+(X[k]-c)*(1-.12*t);m.P=list(X)
    P=np.concatenate([np.array(m.P) for m in p.parts]);N=np.concatenate([np.array(m.N) for m in p.parts]);U=np.concatenate([np.array(m.U) for m in p.parts]);C=np.concatenate([np.array(m.C) for m in p.parts]).astype(float);K=np.concatenate([np.array(m.K) for m in p.parts]);W=np.concatenate([np.array(m.W) for m in p.parts]);T=[];o=0;G=[]
    for m in p.parts:T.append(np.array(m.T)+o);G.append(len(m.T)*3);o+=m.n
    T=np.concatenate(T);solid=K!=3;tree=cKDTree(P[solid]);ao=np.ones(len(P))                 # soft shadow where things sit close to each other
    for d in(.015,.035,.075):e,_=tree.query(P+N*d);ao-=np.clip(1-e/d,0,1)/3
    ao=np.clip(.32+.68*np.clip(ao*1.15,0,1),0,1);ao[K==2]=np.maximum(ao[K==2],.75);ao[K==3]=np.maximum(ao[K==3],.7);C=C*ao[:,None]
    used=np.unique(T);re=np.zeros(len(P),int);re[used]=np.arange(len(used));T=re[T];P,N,U,C,K,W=(q[used] for q in(P,N,U,C,K,W));n=len(P);assert n<65536
    i4=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,i4,1);w4/=w4.sum(1,keepdims=True);w8=np.round(w4*255).astype(int);w8[:,0]+=255-w8.sum(1)
    b=struct.pack('<5I',n,*G,0)+np.round(P*8000).astype('<i2').tobytes()+np.round(U.clip(0,1)*65535).astype('<u2').tobytes()+T.astype('<u2').tobytes()+np.round(N*127).clip(-127,127).astype('i1').tobytes()+C.clip(0,255).astype('u1').tobytes()+K.astype('u1').tobytes()+i4.astype('u1').tobytes()+w8.astype('u1').tobytes()
    print(p.cfg['name'],n,'points',len(T),'triangles');return b+b'\0'*(-len(b)%4)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None;R=[];meta=[]
    for c in CAST:
        if only and c['name'] not in only:continue
        p=person_parts(c);add_gear(p,*body_gear(p));add_gear(p,*head_gear(p,c['head']));R.append(finish(p));skin_picture(c);hair_picture(c['hair'],c['brow'],f"hair-{c['name']}.webp");meta.append(dict(n=c['name'],sex=c['sex'],h=round(c['h']/1.8,3),hands=p.hands))
    cloth_picture();j=json.dumps(meta).encode();j+=b' '*(-len(j)%4);raw=struct.pack('<2I',len(j),len(R))+j+b''.join(struct.pack('<I',len(b))+b for b in R);open(OUT+'people.bin','wb').write(gzip.compress(raw,9,mtime=0));print('people.bin',os.path.getsize(OUT+'people.bin')//1000,'KB')
