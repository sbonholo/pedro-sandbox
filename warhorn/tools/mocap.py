import numpy as np,bvh,pickle
from scipy.spatial.transform import Rotation as Ro
S=pickle.load(open('/tmp/sold.pkl','rb'));P,Rg=S['P'],S['Rg'];PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19]
MP=['Hips','LowerBack','Spine1','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
D='/home/claude/warhorn/ext/cmu/'
C=[ # name,file,a,b,mode(face),strike
('stand','79_86',20,110,'chest',0),('ready','77_03',420,900,'chest',0),('guard','02_09',40,140,'chest',0),('crouch','76_04',290,400,'chest',0),
('walk','02_01',30,320,'loco',0),('run','09_01',10,140,'loco',0),('jog','16_35',10,155,'loco',0),
('sl1','02_08',95,330,'hand',0),('sl2','02_08',735,985,'hand',0),('sl3','02_08',1050,1290,'hand',0),
('bh1','02_09',160,360,'hand',0),('bh2','02_09',455,650,'hand',0),('bh3','02_09',705,960,'hand',0),
('ovr','02_05',90,275,'end',0),('thr','02_05',630,775,'end',0),('bow','79_86',125,570,'bow',0)]
O={};cache={}
def yawm(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
for nm,f,a,b,mode,_ in C:
    if f not in cache:cache[f]=bvh.load(D+f+'.bvh')
    J,G,Ps,_l=cache[f];N=[j['n'] for j in J];ix=[N.index(m) for m in MP];sc=.0564*1.063
    P_=Ps*sc;fr=np.arange(a,b,4);G0=G[:,0]
    W=np.stack([np.einsum('nij,kj->nik',G[i][fr],G0[i]) for i in ix],1) # n,21,3,3
    hp=P_[0][fr];hr=P_[N.index('RightHand')]-P_[0];sp=np.linalg.norm(np.gradient(hr,axis=0),axis=1)*120
    st=a+20+np.argmax(np.convolve(sp[a+20:b-20],np.ones(7)/7,'same'));info={}
    if mode=='loco':
        v=P_[0][b-1]-P_[0][a];d=v;spd=np.hypot(v[0],v[2])/((b-a)/120);info['speed']=float(spd)
    elif mode=='chest':d=(G[N.index('Spine1')][fr]@np.array([0,0,1.])).mean(0)
    elif mode=='hand':d=hr[st-6:st+16].mean(0);info['hit']=(st-a)/120
    elif mode=='end':
        reach=np.linalg.norm(hr[a:b]*[1,0,1],axis=1);e=a+int(np.argmax(reach));d=hr[e];info['hit']=(e-a)/120-.04
    elif mode=='bow':
        lh=P_[N.index('LeftHand')]-P_[0];d=lh[440:500].mean(0);info['hit']=(505-a)/120
    y=np.arctan2(d[0],d[2])
    if nm=='guard':y=np.radians(20)
    Y=yawm(-y)
    W=np.einsum('ij,nkjl->nkil',Y,W);hp=(hp-hp[0]*[1,0,1])@Y.T
    if mode=='loco':
        # best loop: match pose at k with frame 0.. choose length = one or more full strides
        cost=[]
        for L in range(14,len(fr)-1):
            c=sum(np.linalg.norm(W[s]-W[s+L]) for s in range(0,min(len(fr)-L,6)))/min(len(fr)-L,6);cost.append(c)
        L=14+int(np.argmin(cost));m=min(6,len(fr)-L);print(nm,'loop',L/30,min(cost),spd)
        Wl=W[:L].copy();hl=hp[:L].copy()
        tr=(hp[L-1]-hp[0])/(L-1);hl-=np.arange(L)[:,None]*tr*[1,0,1];
        for k in range(m):
            t=(k+.5)/m;q=Ro.from_matrix(W[k]).as_quat();p=Ro.from_matrix(W[L+k]).as_quat();s=np.sign((q*p).sum(1,keepdims=True));z=p*s*(1-t)+q*t;Wl[k]=Ro.from_quat(z).as_matrix();hl[k]=(hp[L+k]-(L+k)*tr*[1,0,1])*(1-t)+hl[k]*t
        W,hp=Wl,hl;hp[:,[0,2]]-=hp[:,[0,2]].mean(0);info['loop']=1
    elif mode=='chest':hp[:,[0,2]]-=hp[:,[0,2]].mean(0);info['pp']=1
    W=np.einsum('nkij,kjl->nkil',W,Rg)
    # FK on my rig for ground offset
    X=np.zeros((len(W),21,3));X[:,0]=hp
    for i in range(1,21):X[:,i]=X[:,PAR[i]]+np.einsum('nij,j->ni',W[:,PAR[i]],P[i]-P[PAR[i]])
    sole=np.minimum(X[:,[15,19],1]-.085,X[:,[16,20],1]-.035).min(1);off=np.percentile(sole,8);hp[:,1]-=off
    L_=np.stack([W[:,0] if i==0 else np.einsum('nji,njk->nik',W[:,PAR[i]],W[:,i]) for i in range(21)],1)
    q=Ro.from_matrix(L_.reshape(-1,3,3)).as_quat().reshape(len(W),21,4)
    for k in range(1,len(q)):
        s=np.sign((q[k]*q[k-1]).sum(-1,keepdims=True));s[s==0]=1;q[k]*=s
    info.update(n=len(W));O[nm]=(q,hp,info);print(nm,info,'yaw',round(float(np.degrees(y))),'hipY',hp[:,1].min().round(2),hp[:,1].max().round(2))
pickle.dump(O,open('/tmp/clips.pkl','wb'))
