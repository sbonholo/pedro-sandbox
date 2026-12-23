# traces the outlines and takes the pictures; run after changing more.js
import json,subprocess,base64,sys
from h import *
open('thumbs.txt','w').write('data:,') if 'full' in sys.argv else 0
with sync_playwright() as p:
    g=page(p,dpr=1);ids=g.evaluate('__t.LM.map(l=>[l.id,!!l.one])');pl={}
    fine={};old=json.loads(open('plans.js').read().split('PLANS=')[1].split(';\n')[0]) # the old outlines only keep the order of the works
    for i,(k,o) in enumerate(ids):
        fine[k]=[]
        for w in(14,17,20):
            r=g.evaluate(f'__t.rast({i},{w})');n=-(-w//4)
            if w==14:fine[k].append(round(r['H'],4))
            fine[k].append(''.join('%0*x'%(n,int(x,2)) for x in r['g']))
    th=[k for k,_ in ids]
    if 'full' not in sys.argv:th=json.loads(open('plans.js').read().split('THUMB=')[1].split(';')[0]) # the pictures keep their places
    open('plans.js','w').write('/* made by gen.py */\nexport const PLANS='+json.dumps(old)+';\nexport const FINE='+json.dumps(fine)+';\nexport const THUMB='+json.dumps(th)+';\n')
    if 'full' in sys.argv:
        u=g.evaluate('''async()=>{const c=document.createElement('canvas');c.width=1300;c.height=1550;const x=c.getContext('2d');x.imageSmoothingQuality='high';for(let i=0;i<__t.LM.length;i++)x.drawImage(__t.shot(i),(i%10)*130,(i/10|0)*155,130,155);return c.toDataURL('image/webp',.8)}''')
        open('thumbs.txt','w').write(u);open('thumbs.webp','wb').write(base64.b64decode(u.split(',')[1]));print('thumbs',len(u))
subprocess.run(['python3','build.py'])
