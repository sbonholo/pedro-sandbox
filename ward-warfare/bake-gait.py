# Takes one step cycle of a real person walking and one of a real person running, and writes src/gait.js.
# The recordings are from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, created with funding from NSF EIA-0196217;
# free to use in games), as packed in the npm package ara3d (MIT).
#   python3 -I bake-gait.py <folder>/package/dist/index.js > src/gait.js
import re,base64,sys,numpy as np
s=open(sys.argv[1]).read();N=24
def mats(q):
    x,y,z,w=q[...,0],q[...,1],q[...,2],q[...,3];return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def take(name):
    b=s[re.search(r'[,{]'+name+r':\{duration',s).start():][:40000];fr=int(re.search(r'frames:(\d+)',b).group(1));tz=float(re.search(r'travel:\[[^,]*,[^,]*,([^\]]*)\]',b).group(1));B=re.search(r'bones:\[(.*?)\]',b).group(1).replace('`','').split(',')
    q=np.frombuffer(base64.b64decode(re.search(r'rot:`([^`]*)`',b).group(1)),'<i2').reshape(fr,len(B),4)/32767;h=np.frombuffer(base64.b64decode(re.search(r'hips:`([^`]*)`',b).group(1)),'<i2').reshape(fr,3)/10000
    R=mats(q/np.linalg.norm(q,axis=2,keepdims=True))[:-1];h=h[:-1];d={k:np.array([float(v) for v in x.split(',')]) for k,x in re.findall(r'(\w+):\[([^\]]*)\]',re.search(r'dir:\{(.*?)\}',b).group(1))};bi={k:mats(np.array([float(v) for v in x.split(',')])) for k,x in re.findall(r'(\w+):\[([^\]]*)\]',re.search(r'bias:\{(.*?)\}',b).group(1))}
    return R,h,{n:i for i,n in enumerate(B)},d,bi,tz
def cyc(a,shift):                                                                     # N evenly spaced moments of a loop, starting at `shift`
    n=len(a);t=(shift+np.arange(N)/N)%1*n;i=np.floor(t).astype(int);f=t-i;return a[i%n]*(1-f)+a[(i+1)%n]*f
o={}
for name in('walk','run'):
    R,h,I,d,bi,tz=take(name);L=.955;F={}
    for S,sg in(('Left',1),('Right',-1)):
        hip=np.einsum('nij,j->ni',R[:,I['Hips']],np.array([sg*.1,-.025,0]));p=h*L+hip+R[:,I[S+'UpLeg']]@d[S+'UpLeg']*.425+R[:,I[S+'Leg']]@d[S+'Leg']*.405
        w=R[:,I[S+'Foot']]@bi[S+'Foot'];f=w[:,:,2];F[S]=(p[:,2],p[:,1],np.arctan2(f[:,1],np.hypot(f[:,0],f[:,2])))
    st=np.argmax(F['Left'][0])/len(h);G=[]
    for k in range(3):G.append((cyc(F['Left'][k],st)+cyc(F['Right'][k],st+.5))/2)          # both legs the same, half a step apart
    z,y,pt=G;on=np.arange(1,7) if name=='run' else np.arange(2,11);tz=-np.polyfit(on/N,z[on],1)[0]/L           # the stride that keeps the standing foot still on the floor
    y=y-np.sort(y)[:4].mean();flat=np.median(pt[np.argsort(y)[:6]]);pt=pt-flat
    def ang(b):m=R[:,I[b]];return np.stack([np.arctan2(m[:,1,2]*-1,m[:,1,1]),np.arctan2(m[:,0,2],m[:,2,2]),np.arctan2(-m[:,0,1],m[:,0,0])],1)          # pitch, turn, lean to a side
    def sym(b):
        a=ang(b);c=np.stack([cyc(a[:,k],st) for k in range(3)],1);e=np.stack([cyc(a[:,k],st+.5) for k in range(3)],1);c=(c+e*np.array([1,-1,-1]))/2;c[:,1]-=c[:,1].mean();c[:,2]-=c[:,2].mean();return c
    H=sym('Hips');C=sym('Spine2');by=cyc(h[:,1],st)*L;by=(by+np.roll(by,N//2))/2;bx=cyc(h[:,0],st)*L;bx=(bx-np.roll(bx,N//2))/2
    o[name]=dict(stride=round(tz*L,3),foot=z/(tz*L),lift=y,toe=pt,bob=by-by.mean(),low=[float(L-by.mean())],sway=bx,hip=H,chest=C)
    print(name,'stride',round(tz*L,2),'m, foot',z.min().round(2),z.max().round(2),'lift',y.max().round(2),'toe',pt.min().round(2),pt.max().round(2),'hips',by.mean().round(3),'bob',np.ptp(by).round(3),'pelvis turn',np.ptp(H[:,1]).round(2),'chest turn',np.ptp(C[:,1]).round(2),'chest pitch',C[:,0].mean().round(2),file=sys.stderr)
r=lambda a:'['+','.join(('%.3f'%v).replace('0.','.',1) if abs(v)<1 else '%.3f'%v for v in np.asarray(a).ravel())+']'
print("// Made by bake-gait.py. One step cycle of a real person walking and running (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu).\n// It starts when the left heel lands. foot: how far ahead of the hips, in strides. lift: height of the ankle. toe: toes up or down. bob, sway: the hips. hip, chest: pitch, turn, lean.")
for k,v in o.items():print(f"export const {k.upper()}={{"+','.join(f'{a}:{b if a=="stride" else r(b)}' for a,b in v.items())+"};")
