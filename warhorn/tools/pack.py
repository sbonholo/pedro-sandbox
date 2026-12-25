import numpy as np,pickle,json,zlib,gzip,os
S=pickle.load(open('/tmp/sold.pkl','rb'));H=pickle.load(open('/tmp/horse.pkl','rb'));C=pickle.load(open('/tmp/clips.pkl','rb'))
buf=bytearray();hd=dict(mesh={},clip={})
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
def mesh(k,g,i):
    g={a:np.nan_to_num(b) for a,b in g.items()}
    w=np.round(g['w']*255).astype(int);w[:,0]+=255-w.sum(1);t=g['c'][:,3]
    # drop zero-area
    d=dict(n=len(g['p']),i=len(i)*3)
    d['p']=put(np.round(g['p']*8192).astype('<i2').reshape(-1,3).copy() if 0 else np.concatenate([np.round(np.clip(g['p'],-3.99,3.99)*8192),np.zeros((len(g['p']),1))],1).astype('<i2'))
    d['nr']=put(np.concatenate([np.round(np.clip(g['n'],-1,1)*127),np.zeros((len(g['p']),1))],1).astype('i1'))
    d['uv']=put(np.round(np.clip(g['uv'],-31,31)*1024).astype('<i2'))
    d['c']=put(np.round(np.concatenate([np.clip(g['c'][:,:3]/1.3,0,1),t[:,None]],1)*255).astype('u1'))
    d['w']=put(w.astype('u1'));d['b']=put(g['b'].astype('u1'))
    d['m']=put(np.stack([g['l'],np.clip(g['s']/2,0,1)*255,0*g['l'],0*g['l']],1).astype('u1'))
    d['ix']=put(i.astype('<u2').reshape(-1));hd['mesh'][k]=d
for (n,l),(g,i) in S['R'].items():mesh(f'{n}{l}',g,i)
for (n,l),(g,i) in H['R'].items():mesh(f'{n}{l}',g,i)
for n,(q,h,info) in C.items():
    info=dict(info);info['q']=put(np.round(q*32767).astype('<i2'));info['h']=put(h.astype('<f4'));hd['clip'][n]=info
r=lambda a:np.round(np.asarray(a,float),4).tolist()
hd['P']=r(S['P']);hd['HP']=r(H['P']);hd['gL']={k:r(v) for k,v in S['gL'].items()};hd['gR']={k:r(v) for k,v in S['gR'].items()}
j=json.dumps(hd,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
o=np.array([len(j)],'<u4').tobytes()+j+bytes(buf);z=zlib.compress(o,9);os.makedirs('../assets',exist_ok=True);open('../assets/data.bin','wb').write(z);print(len(o),len(z))
for f in('mat_a','mat_n','g_a','g_n','r_a','r_n','m_a'):open(f'../assets/{f}.webp','wb').write(open(f'/tmp/{f}.webp','rb').read())
