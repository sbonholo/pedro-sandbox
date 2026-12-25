# posed T-pose human body from the CC0 MakeHuman base mesh -> /tmp/body.npz
import numpy as np,json
D='/home/claude/warhorn/ext/mh/'
V=[];F=[];grp='';G={};FG=[]
for l in open(D+'base.obj'):
    if l.startswith('v '):V.append(list(map(float,l.split()[1:4])))
    elif l.startswith('g '):grp=l.split()[1]
    elif l.startswith('f '):
        q=[int(a.split('/')[0])-1 for a in l.split()[1:]]
        F.append(q);FG.append(grp);G.setdefault(grp,set()).update(q)
V=np.array(V)
for f,w in(('caucasian-male-young.target',1),('universal-male-young-maxmuscle-averageweight.target',.55)):
    for l in open(D+f):
        if l[0]=='#' or not l.strip():continue
        a=l.split();V[int(a[0])]+=w*np.array(list(map(float,a[1:4])))
def jt(n):return V[sorted(G['joint-'+n])].mean(0)
body=[f for f,g in zip(F,FG) if g=='body'];
ymin=min(V[i][1] for f in body for i in f);ymax=max(V[i][1] for f in body for i in f)
S=1.80/(ymax-ymin);V=(V-[0,ymin,0])*S
J={}
J['hips']=(jt('pelvis')+jt('l-upper-leg')+jt('r-upper-leg'))/3;J['spine']=jt('spine-3');J['chest']=jt('spine-2')
J['neck']=jt('neck');J['head']=jt('head')
for s in'lr':
    J['clav'+s]=jt(s+'-clavicle');J['uarm'+s]=jt(s+'-shoulder');J['farm'+s]=jt(s+'-elbow');J['hand'+s]=jt(s+'-hand')
    J['thigh'+s]=jt(s+'-upper-leg');J['shin'+s]=jt(s+'-knee');J['foot'+s]=jt(s+'-ankle');J['toe'+s]=jt(s+'-toe-1-1')
    J['fing'+s]=jt(s+'-finger-3-1')
B=['hips','spine','chest','neck','head','clavl','uarml','farml','handl','clavr','uarmr','farmr','handr','thighl','shinl','footl','toel','thighr','shinr','footr','toer']
PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19]
# collapse weights
import gzip
sk=json.load(open(D+'default.mhskel'))['bones'];W=json.load(open(D+'default_weights.mhw'))
base={'root':0,'spine05':0,'spine04':1,'spine03':1,'spine02':2,'spine01':2,'neck01':3,'neck02':3,'neck03':3,'head':4}
def mp(n):
    while n:
        if n in base:return base[n]
        s=n[-2:]
        k={'clavicle':5,'shoulder01':5,'upperarm01':6,'upperarm02':6,'lowerarm01':7,'lowerarm02':7,'wrist':8,'pelvis':0,'upperleg01':13,'upperleg02':13,'lowerleg01':14,'lowerleg02':14,'foot':15}
        if n[:-2] in k:
            v=k[n[:-2]]
            if v==0:return 0
            return v+4 if s=='.R' else v
        if n.startswith('toe'):return 16 if s=='.L' else 20
        n=sk[n]['parent']
    return 0
w=np.zeros((len(V),21))
for n,l in W['weights'].items():
    b=mp(n)
    for i,x in l:w[i,b]+=x
w/=np.maximum(w.sum(1,keepdims=True),1e-9)
J['spine'][1]=1.10;J['chest'][1]=1.27;J['spine'][2]=J['chest'][2]=-.01
P=np.array([J[b] for b in B])
def mr(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
Rg=[np.eye(3)]*21;NP=P.copy()
def dirs(i,j,t):return mr(P[j]-P[i],np.array(t,float))
for o,sx in((5,1),(9,-1)):
    Rg[o+1]=dirs(o+1,o+2,[sx,0,0]);Rg[o+2]=dirs(o+2,o+3,[sx,0,0]);f=J['fing'+'lr'[o==9]]
    Rg[o+3]=mr(f-P[o+3],np.array([sx,0,0.]))
for o in(13,17):
    Rg[o]=dirs(o,o+1,[0,-1,0]);Rg[o+1]=dirs(o+1,o+2,[0,-1,0])
for i in range(1,21):NP[i]=NP[PAR[i]]+Rg[PAR[i]]@(P[i]-P[PAR[i]])
X=V.copy();NP=P.copy()
eye=[f for f,g in zip(F,FG) if g in('helper-l-eye','helper-r-eye')]
def tri(fs):
    o=[]
    for f in fs:
        o.append(f[:3])
        if len(f)==4:o.append([f[0],f[2],f[3]])
    return np.array(o)
dy=min(X[i][1] for f in body for i in f);X[:,1]-=dy;NP[:,1]-=dy
np.savez('/tmp/body.npz',X=X,F=tri(body),E=tri(eye),w=w,P=NP,R=np.array(Rg),eyes=np.array([X[sorted(G['helper-l-eye'])].mean(0),X[sorted(G['helper-r-eye'])].mean(0)]))
for b,p in zip(B,NP):print(b,np.round(p,3))
print('fing',np.round(J['fingl'],3),X.max(0),X.min(0))
