import numpy as np
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);i=np.ones_like(a)
    m={'X':[[i,o,o],[o,c,-s],[o,s,c]],'Y':[[c,o,s],[o,i,o],[-s,o,c]],'Z':[[c,-s,o],[s,c,o],[o,o,i]]}[ax]
    return np.moveaxis(np.array(m),2,0)
def load(p):
    L=open(p).read().split('\n');J=[];st=[];i=0;end=False
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,ch=[]));cur=len(J)-1
        elif t and t[0]=='End': end=True;cur=None
        elif t and t[0]=='{': st.append(cur if cur is not None else -9)
        elif t and t[0]=='}': st.pop()
        elif t and t[0]=='OFFSET':
            if cur is not None:J[cur]['o']=np.array(list(map(float,t[1:4])))
        elif t and t[0]=='CHANNELS': J[cur]['ch']=t[2:]
        i+=1
    n=int(L[i+1].split()[1]);D=np.array([list(map(float,l.split())) for l in L[i+3:i+3+n]])
    k=0;G=[];P=[];Lr=[]
    for j in J:
        R=np.tile(np.eye(3),(n,1,1));T=np.tile(j['o'],(n,1))
        for c in j['ch']:
            v=D[:,k];k+=1
            if 'pos' in c: 
                if j['p']<0:T[:,'XYZ'.index(c[0])]=v
            else: R=R@rot(c[0],np.radians(v))
        Lr.append(R)
        if j['p']<0:G.append(R);P.append(T)
        else:
            g=G[j['p']];G.append(g@R);P.append(P[j['p']]+np.einsum('nij,nj->ni',g,T))
    return J,np.array(G),np.array(P),Lr
