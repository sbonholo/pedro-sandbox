import sys;sys.path.insert(0,'/home/claude/warhorn/tools')
import bvh,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
f=sys.argv[1];step=int(sys.argv[2]);s0=int(sys.argv[3]) if len(sys.argv)>3 else 0;e0=int(sys.argv[4]) if len(sys.argv)>4 else 10**9
J,G,P,_=bvh.load(f+'.bvh');N=[j['n'] for j in J];n=P.shape[1]
fr=list(range(s0,min(n,e0),step));c=14;r=-(-len(fr)//c)
fig,ax=plt.subplots(r,c,figsize=(c*1.5,r*1.9));ax=np.array(ax).reshape(-1)
hr=N.index('RightHand')
sp=np.linalg.norm(np.gradient(P[hr]-P[0],axis=0),axis=1)*120*0.056
for a in ax:a.axis('off')
for a,i in zip(ax,fr):
    # face-relative view: 3/4
    h=P[N.index('LeftUpLeg')][i]-P[N.index('RightUpLeg')][i];th=np.arctan2(h[2],h[0])+0.7
    Q=P[:,i]-P[0,i]*[1,0,1];x=Q[:,0]*np.cos(th)+Q[:,2]*np.sin(th);y=Q[:,1]
    for k,j in enumerate(J):
        if j['p']>=0:a.plot([x[j['p']],x[k]],[y[j['p']],y[k]],color='r' if 'Right' in j['n'] else 'b' if 'Left' in j['n'] else 'k',lw=1.6)
    fw=G[hr][i]@np.array([-1,0,0]);a.set_xlim(-16,16);a.set_ylim(-1,34);a.set_aspect('equal');a.set_title(f'{i} {sp[i]:.1f}',fontsize=7)
plt.tight_layout(pad=.1);plt.savefig('/tmp/s_'+f+'.png',dpi=70)
