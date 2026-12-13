import random, math
exec(open('v2.py').read().split("# ================= ICON")[0])
random.seed(21)
W,H=1920,1080
def rays(cx,cy,n,col,op,length=2000,width=0.09):
    s=""
    for i in range(n):
        a=i/n*math.tau
        x1,y1=cx+math.cos(a-width)*length,cy+math.sin(a-width)*length
        x2,y2=cx+math.cos(a+width)*length,cy+math.sin(a+width)*length
        s+=f'<polygon points="{cx},{cy} {x1:.0f},{y1:.0f} {x2:.0f},{y2:.0f}" fill="{col}" opacity="{op}"/>'
    return s
def big_text(x,y,size,txt,fill="url(#gold)",anchor="middle",rot=0):
    return (f'<g filter="url(#textfx)" transform="rotate({rot} {x} {y})">'
      f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="LG" font-size="{size}" fill="none" stroke="#2a1000" stroke-width="{size*0.22:.0f}" stroke-linejoin="round" letter-spacing="2">{txt}</text>'
      f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="LG" font-size="{size}" fill="{fill}" stroke="#fff6c8" stroke-width="{size*0.03:.1f}" letter-spacing="2">{txt}</text></g>')

# ---------- ICON v3: queen close-up, no clutter ----------
icon=f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512"><defs>{DEFS}
<radialGradient id="ib" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#fff2a0"/><stop offset=".35" stop-color="#ffb82e"/><stop offset=".75" stop-color="#e8571c"/><stop offset="1" stop-color="#7a1a0a"/></radialGradient>
<radialGradient id="iv" cx="50%" cy="50%" r="70%"><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
</defs><rect width="512" height="512" fill="url(#ib)"/>{rays(256,230,18,"#fff7c0",.18,900,.08)}
<g opacity=".55">'''
for i in range(26):
    a=random.uniform(0,math.tau); r=random.uniform(205,250)
    icon+=put("W",256+math.cos(a)*r,300+math.sin(a)*r*0.75,0.16,math.degrees(a)+90,shadow=False)
icon+='</g>'
icon+=put("Q",256,262,1.55,0)
icon+='<rect width="512" height="512" fill="url(#iv)"/>'
for (x,y,s) in [(388,92,10),(130,120,7),(410,190,6)]:
    icon+=f'<path d="M{x},{y-s*2} L{x+s*.5},{y-s*.5} L{x+s*2},{y} L{x+s*.5},{y+s*.5} L{x},{y+s*2} L{x-s*.5},{y+s*.5} L{x-s*2},{y} L{x-s*.5},{y-s*.5} Z" fill="#fff"/>'
icon+='</svg>'

# ---------- THUMB v3a: 1 ANT -> 1,000 ANTS ----------
t=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{DEFS}
<linearGradient id="lb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd0ff"/><stop offset="1" stop-color="#2a7fd0"/></linearGradient>
<radialGradient id="rb" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#ff8a1e"/><stop offset="1" stop-color="#b8240c"/></radialGradient>
<linearGradient id="arrowG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7dff6a"/><stop offset="1" stop-color="#1fc23a"/></linearGradient>
<radialGradient id="v4" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
</defs>
<rect width="760" height="{H}" fill="url(#lb)"/><rect x="760" width="{W-760}" height="{H}" fill="url(#rb)"/>
<g>{rays(1340,560,22,"#fff3b0",.2,1600,.07)}</g>
<polygon points="700,0 820,0 760,{H} 640,{H}" fill="#fff" opacity=".9"/>
<ellipse cx="380" cy="760" rx="160" ry="30" fill="#000" opacity=".25" filter="url(#soft)"/>'''
t+=put("W",380,620,0.85,-20)
t+=big_text(380,230,150,"1 ANT")
# swarm
pts=[]
for i in range(260):
    a=random.uniform(0,math.tau); r=abs(random.gauss(0,1))*330+150
    x=1340+math.cos(a)*r*1.35; y=600+math.sin(a)*r*0.75
    if 780<x<1900 and 260<y<1070: pts.append((y,x,a))
pts.sort()
for y,x,a in pts:
    t+=put("S" if random.random()<.12 else "W",x,y,random.uniform(.13,.2),math.degrees(a)+90+random.uniform(-30,30),shadow=False)
t+=put("Q",1340,620,1.3,0)
t+=big_text(1340,230,150,"1,000 ANTS!")
# arrow
t+='<g filter="url(#shadow)" transform="translate(640,560)"><path d="M-110,-45 L60,-45 L60,-110 L190,0 L60,110 L60,45 L-110,45 Z" fill="url(#arrowG)" stroke="#0d4a12" stroke-width="12" stroke-linejoin="round"/></g>'
t+=f'<rect width="{W}" height="{H}" fill="url(#v4)"/>'
t+='</svg>'

# ---------- THUMB v3b: queen hero + army + title ----------
G=820
t2=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{DEFS}
<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a3c"/><stop offset=".55" stop-color="#ffd36b"/><stop offset="1" stop-color="#fff0b8"/></linearGradient>
<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc24a"/><stop offset="1" stop-color="#1e6a24"/></linearGradient>
<radialGradient id="mu" cx="40%" cy="30%" r="70%"><stop offset="0" stop-color="#ff6a5a"/><stop offset=".6" stop-color="#d8261f"/><stop offset="1" stop-color="#8a0f0c"/></radialGradient>
<radialGradient id="v5" cx="40%" cy="55%" r="80%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
</defs><rect width="{W}" height="{H}" fill="url(#sk)"/>{rays(1500,-50,20,"#fff",.16,2200,.06)}'''
# silhouette giant grass + mushrooms
for i in range(70):
    x=random.randint(0,W); h=random.randint(200,700)
    t2+=f'<path d="M{x},{G} Q{x+random.randint(-60,60)},{G-h/2} {x+random.randint(-90,90)},{G-h} Q{x+12},{G-h/2} {x+24},{G} Z" fill="{random.choice(["#2f8a34","#3fa23a","#246e2a"])}" opacity=".85"/>'
for (cx,s) in [(1700,1.2),(1420,.7)]:
    t2+=f'<g transform="translate({cx},{G}) scale({s})" filter="url(#shadow)"><path d="M-30,0 C-34,-120 -26,-220 -18,-260 L18,-260 C26,-220 34,-120 30,0 Z" fill="#f6eedb"/><path d="M-200,-245 C-190,-430 190,-430 200,-245 Q0,-215 -200,-245 Z" fill="url(#mu)"/><ellipse cx="-90" cy="-320" rx="24" ry="18" fill="#fff"/><ellipse cx="10" cy="-370" rx="28" ry="20" fill="#fff"/><ellipse cx="100" cy="-310" rx="22" ry="16" fill="#fff"/></g>'
t2+=f'<rect y="{G}" width="{W}" height="{H-G}" fill="url(#gr)"/>'
# army marching in perspective toward viewer-left
for row in range(5):
    for c in range(9):
        x=820+c*120+row*40+random.randint(-15,15); y=G-30+row*55
        s=.22+row*.04
        t2+=put("S" if (c+row)%5==0 else "W",x,y,s,-90+random.randint(-8,8))
t2+=f'<ellipse cx="480" cy="{G+150}" rx="330" ry="60" fill="#000" opacity=".35" filter="url(#soft)"/>'
t2+=put("Q",480,640,2.25,-8)
t2+=f'<rect width="{W}" height="{H}" fill="url(#v5)"/>'
t2+=big_text(1320,190,165,"EMPIRE")
t2+=big_text(1320,360,165,"OF ANTS")
t2+=big_text(1320,500,70,"RULE THE FOREST!",fill="#ffffff")
t2+='</svg>'

for n,s in [("v3_icon",icon),("v3_thumb1",t),("v3_thumb2",t2)]:
    open(n+".html","w").write(page(s))
