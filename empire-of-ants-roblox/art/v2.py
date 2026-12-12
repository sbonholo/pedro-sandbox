import random, math
random.seed(11)
FONT="<style>@font-face{font-family:'LG';src:url('node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')}</style>"
def page(svg): return f"<!doctype html><html><head>{FONT}<style>html,body{{margin:0;background:#000}}svg{{display:block}}</style></head><body>{svg}</body></html>"

COMMON = '''
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
<filter id="bokeh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="9"/><feOffset dx="0" dy="14"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="textfx" x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="8"/><feComponentTransfer><feFuncA type="linear" slope=".7"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#ffcc2e"/><stop offset="1" stop-color="#e88a0c"/></linearGradient>
<linearGradient id="crownG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".5" stop-color="#ffc21f"/><stop offset="1" stop-color="#b86e00"/></linearGradient>
'''

def body_grad(id_, base, mid, hi):
    return f'''<radialGradient id="{id_}" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="{hi}"/><stop offset=".35" stop-color="{mid}"/><stop offset="1" stop-color="{base}"/></radialGradient>'''

def ant(id_, base, mid, hi, queen=False, big_head=False):
    """glossy cartoon-real ant, facing up, origin at thorax"""
    g = f"{id_}G"
    out = f'<symbol id="{id_}" viewBox="-160 -170 320 360" overflow="visible"><defs>{body_grad(g,base,mid,hi)}<linearGradient id="{id_}L" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{mid}"/><stop offset="1" stop-color="{base}"/></linearGradient></defs>'
    # legs: coxa -> femur (thick) -> tibia -> tarsus
    legs = [((-14,-14),(-58,-44),(-92,-36),(-118,-62)), ((-16,0),(-66,6),(-100,40),(-124,46)), ((-12,14),(-52,52),(-74,98),(-90,128))]
    for pts in legs:
        for s in (1,-1):
            P = [(x*s,y) for x,y in pts]
            out += f'<path d="M{P[0][0]},{P[0][1]} L{P[1][0]},{P[1][1]}" stroke="{base}" stroke-width="13" stroke-linecap="round"/>'
            out += f'<path d="M{P[1][0]},{P[1][1]} L{P[2][0]},{P[2][1]}" stroke="{base}" stroke-width="9" stroke-linecap="round"/>'
            out += f'<path d="M{P[2][0]},{P[2][1]} L{P[3][0]},{P[3][1]}" stroke="{base}" stroke-width="6" stroke-linecap="round"/>'
            out += f'<path d="M{P[0][0]*0.9},{P[0][1]-2} L{P[1][0]*0.98},{P[1][1]-2}" stroke="{hi}" stroke-width="3" stroke-linecap="round" opacity=".5"/>'
            out += f'<circle cx="{P[1][0]}" cy="{P[1][1]}" r="6" fill="{mid}"/><circle cx="{P[2][0]}" cy="{P[2][1]}" r="4.5" fill="{mid}"/>'
    gs = 1.45 if queen else 1.0
    hs = 1.35 if big_head else 1.0
    # gaster
    out += f'<ellipse cx="0" cy="{58+52*gs}" rx="{40*gs}" ry="{56*gs}" fill="url(#{g})"/>'
    for k in range(1,4):
        yy = 58+52*gs - 40*gs + k*22*gs
        out += f'<path d="M{-36*gs},{yy} Q0,{yy+12*gs} {36*gs},{yy}" stroke="{base}" stroke-width="{3*gs}" fill="none" opacity=".7"/>'
    out += f'<ellipse cx="{-14*gs}" cy="{58+52*gs-26*gs}" rx="{10*gs}" ry="{22*gs}" fill="#fff" opacity=".28" transform="rotate(-18 {-14*gs} {58+52*gs-26*gs})"/>'
    # petiole nodes
    out += f'<ellipse cx="0" cy="38" rx="11" ry="10" fill="url(#{g})"/><ellipse cx="0" cy="54" rx="13" ry="10" fill="url(#{g})"/>'
    # thorax
    out += f'<path d="M0,-44 C26,-44 28,-10 18,10 C12,26 -12,26 -18,10 C-28,-10 -26,-44 0,-44 Z" fill="url(#{g})"/>'
    out += f'<ellipse cx="-8" cy="-26" rx="6" ry="12" fill="#fff" opacity=".3"/>'
    if queen:
        out += f'<ellipse cx="0" cy="-8" rx="30" ry="22" fill="{base}" opacity=".35"/>'
    # head
    hy = -84*hs if big_head else -84
    out += f'<g transform="translate(0,{hy}) scale({hs})">'
    # antennae (elbowed)
    for s in (1,-1):
        out += f'<path d="M{8*s},-22 L{30*s},-62 L{70*s},-78" stroke="{base}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        out += f'<circle cx="{72*s}" cy="-79" r="6" fill="{mid}"/>'
    # mandibles
    for s in (1,-1):
        out += f'<path d="M{14*s},24 Q{30*s},48 {6*s},58 Q{14*s},42 {4*s},30 Z" fill="{base}"/>'
    out += f'<ellipse cx="0" cy="0" rx="36" ry="34" fill="url(#{g})"/>'
    out += f'<ellipse cx="-12" cy="-14" rx="12" ry="8" fill="#fff" opacity=".35" transform="rotate(-25 -12 -14)"/>'
    for s in (1,-1):
        out += f'<ellipse cx="{17*s}" cy="-4" rx="9" ry="12" fill="#0b0604"/><circle cx="{19*s}" cy="-8" r="3.5" fill="#fff"/><circle cx="{14*s}" cy="-1" r="1.6" fill="#fff" opacity=".8"/>'
    if queen:
        out += '<g transform="translate(0,-34)"><path d="M-30,6 L-34,-30 L-16,-12 L0,-38 L16,-12 L34,-30 L30,6 Z" fill="url(#crownG)" stroke="#8a4f00" stroke-width="3.5" stroke-linejoin="round"/><rect x="-31" y="0" width="62" height="10" rx="4" fill="url(#crownG)" stroke="#8a4f00" stroke-width="3"/><circle cx="0" cy="-22" r="6" fill="#ff3b5c" stroke="#7a0016" stroke-width="2"/><circle cx="-18" cy="-4" r="4" fill="#3bd1ff"/><circle cx="18" cy="-4" r="4" fill="#3bd1ff"/><circle cx="-2" cy="-25" r="2" fill="#fff"/></g>'
    out += '</g></symbol>'
    return out

DEFS = COMMON + ant("Q","#2a0f05","#6b2a10","#d77a3c",queen=True) + ant("W","#2b1208","#6e3216","#c9763d") + ant("S","#3a0c06","#8e2412","#f0703e",big_head=True)

def put(sym,x,y,s,rot,shadow=True):
    w,h=320*s,360*s
    f=' filter="url(#shadow)"' if shadow else ''
    return f'<g transform="translate({x:.0f},{y:.0f}) rotate({rot})"{f}><use href="#{sym}" x="{-w/2:.0f}" y="{-h/2:.0f}" width="{w:.0f}" height="{h:.0f}"/></g>'

def title(x,y,size,lines=("EMPIRE","OF ANTS")):
    out=f'<g filter="url(#textfx)">'
    for i,t in enumerate(lines):
        yy=y+i*size*0.98
        out+=f'<text x="{x}" y="{yy:.0f}" text-anchor="middle" font-family="LG" font-size="{size}" fill="none" stroke="#2a1000" stroke-width="{size*0.2:.0f}" stroke-linejoin="round" letter-spacing="3">{t}</text>'
        out+=f'<text x="{x}" y="{yy:.0f}" text-anchor="middle" font-family="LG" font-size="{size}" fill="url(#gold)" stroke="#fff5c0" stroke-width="{size*0.025:.1f}" letter-spacing="3">{t}</text>'
    return out+'</g>'

def leaves(cx,cy,R,n,cols,rx=150,ry=55,op=1):
    s=""
    for i in range(n):
        a=i/n*math.tau+random.uniform(-.2,.2); r=R+random.uniform(-40,40)
        x,y=cx+math.cos(a)*r,cy+math.sin(a)*r
        c=random.choice(cols); ang=math.degrees(a)+90+random.uniform(-25,25)
        s+=f'<g transform="translate({x:.0f},{y:.0f}) rotate({ang:.0f})" opacity="{op}"><ellipse rx="{rx}" ry="{ry}" fill="{c}"/><path d="M{-rx},0 L{rx},0" stroke="#0e2e12" stroke-width="4" opacity=".5"/></g>'
    return s

# ================= ICON =================
icon=f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512"><defs>{DEFS}
<radialGradient id="ibg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".25" stop-color="#9fd86a"/><stop offset=".6" stop-color="#2f7d34"/><stop offset="1" stop-color="#0c2c14"/></radialGradient>
<radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
</defs><rect width="512" height="512" fill="url(#ibg)"/>'''
for i in range(10):
    icon+=f'<circle cx="{random.randint(40,470)}" cy="{random.randint(30,300)}" r="{random.randint(10,28)}" fill="#fff8c8" opacity="{random.uniform(.15,.35):.2f}" filter="url(#bokeh)"/>'
icon+=f'<g filter="url(#blur2)">{leaves(256,256,330,16,["#1d5a25","#277532","#15451c"],rx=150,ry=55)}</g>'
icon+='<ellipse cx="256" cy="372" rx="120" ry="26" fill="#000" opacity=".35" filter="url(#soft)"/>'
icon+=put("Q",256,214,1.02,0)
icon+='<rect width="512" height="512" fill="url(#vig)"/>'
icon+=title(256,420,66)
icon+='</svg>'

# ================= THUMB A: cross-section =================
W,H=1920,1080; G=470
t=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{DEFS}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ec2ff"/><stop offset=".7" stop-color="#cdeefc"/><stop offset="1" stop-color="#f3f7d8"/></linearGradient>
<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f5c30"/><stop offset=".4" stop-color="#633b1b"/><stop offset="1" stop-color="#231207"/></linearGradient>
<radialGradient id="room" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="#ffd98a"/><stop offset=".55" stop-color="#d08a3e"/><stop offset="1" stop-color="#6e3d17"/></radialGradient>
<radialGradient id="sunG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#fff3b0" stop-opacity=".7"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient>
<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
<linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b2414"/><stop offset=".35" stop-color="#7a5232"/><stop offset=".7" stop-color="#5a3a22"/><stop offset="1" stop-color="#2a170b"/></linearGradient>
<radialGradient id="mush" cx="40%" cy="30%" r="70%"><stop offset="0" stop-color="#ff6a5a"/><stop offset=".6" stop-color="#d8261f"/><stop offset="1" stop-color="#8a0f0c"/></radialGradient>
<radialGradient id="vig2" cx="50%" cy="50%" r="75%"><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
</defs><rect width="{W}" height="{G}" fill="url(#sky)"/><circle cx="1560" cy="60" r="420" fill="url(#sunG)"/>'''
for i in range(7):
    x=1250+i*90; t+=f'<polygon points="{x},0 {x+60},0 {x-260},{G} {x-420},{G}" fill="url(#ray)" opacity=".5"/>'
# distant trees (blurred)
t+='<g filter="url(#blur2)" opacity=".7">'
for i in range(18):
    x=i*115+random.randint(-25,25); w=random.randint(36,70)
    t+=f'<rect x="{x}" y="30" width="{w}" height="{G}" fill="#6f9a72"/>'
t+='</g>'
# canopy leaves top
t+=f'<g filter="url(#blur2)">'+''.join(f'<ellipse cx="{random.randint(0,W)}" cy="{random.randint(-40,40)}" rx="{random.randint(120,220)}" ry="{random.randint(40,70)}" fill="{random.choice(["#2f7d34","#3f9a3a","#1f5e27"])}" transform="rotate({random.randint(-25,25)})"/>' for _ in range(22))+'</g>'
for x,w in [(40,210),(1580,260)]:
    t+=f'<rect x="{x}" y="-20" width="{w}" height="{G+60}" fill="url(#bark)"/>'
    for k in range(6): t+=f'<path d="M{x+random.randint(20,w-20)},{random.randint(0,G)} q{random.randint(-10,10)},60 0,120" stroke="#2a170b" stroke-width="5" fill="none" opacity=".6"/>'
# grass back layer
for i in range(120):
    x=random.randint(0,W); h=random.randint(120,320); c=random.choice(["#3f9a3a","#2f7d34","#57b34a","#2a6a2c","#6cc24f"])
    t+=f'<path d="M{x},{G} Q{x+random.randint(-50,50)},{G-h/2} {x+random.randint(-70,70)},{G-h} Q{x+10},{G-h/2} {x+18},{G} Z" fill="{c}"/>'
# mushroom
t+=f'<g filter="url(#shadow)"><path d="M1150,{G} C1145,{G-90} 1150,{G-170} 1160,{G-200} L1206,{G-200} C1214,{G-170} 1218,{G-90} 1214,{G} Z" fill="#f6eedb"/><path d="M1000,{G-185} C1010,{G-330} 1360,{G-330} 1370,{G-185} Q1185,{G-160} 1000,{G-185} Z" fill="url(#mush)"/>'
for (dx,dy,r) in [(-110,-230,18),(-40,-280,22),(40,-260,16),(110,-225,20),(0,-215,12),(-150,-200,10),(150,-200,12)]:
    t+=f'<ellipse cx="{1185+dx}" cy="{G+dy}" rx="{r}" ry="{r*0.8:.0f}" fill="#fff6e6"/>'
t+='</g>'
# acorn & berries
t+=f'<g filter="url(#shadow)"><ellipse cx="760" cy="{G-56}" rx="54" ry="66" fill="#c0803a"/><ellipse cx="744" cy="{G-76}" rx="14" ry="26" fill="#fff" opacity=".25"/><path d="M700,{G-92} Q760,{G-160} 820,{G-92} Q760,{G-76} 700,{G-92} Z" fill="#6b4320"/><rect x="755" y="{G-160}" width="10" height="26" rx="4" fill="#4a2c12"/></g>'
t+=f'<g filter="url(#shadow)"><circle cx="420" cy="{G-40}" r="40" fill="#d1214d"/><circle cx="470" cy="{G-30}" r="30" fill="#b01a42"/><circle cx="408" cy="{G-54}" r="10" fill="#fff" opacity=".45"/></g>'
# soil
t+=f'<rect y="{G}" width="{W}" height="{H-G}" fill="url(#soil)"/>'
for i in range(220):
    t+=f'<circle cx="{random.randint(0,W)}" cy="{random.randint(G+30,H)}" r="{random.randint(3,12)}" fill="{random.choice(["#2c180a","#9a6a3a"])}" opacity=".4"/>'
# roots
for i in range(6):
    x=random.choice([140,1700])+random.randint(-60,60)
    t+=f'<path d="M{x},{G} C{x+random.randint(-150,150)},{G+120} {x+random.randint(-200,200)},{G+220} {x+random.randint(-250,250)},{G+380}" stroke="#7a5232" stroke-width="{random.randint(10,22)}" fill="none" stroke-linecap="round" opacity=".85"/>'
t+=f'<path d="M0,{G} '+" ".join(f"L{x},{G+random.randint(-10,12)}" for x in range(0,W+60,40))+f' L{W},{G+34} L0,{G+34} Z" fill="#4f8a2c"/>'
# hill
t+=f'<path d="M800,{G+8} Q960,{G-130} 1120,{G+8} Z" fill="#b07a42"/><path d="M850,{G} Q960,{G-100} 1070,{G}" stroke="#c99257" stroke-width="10" fill="none" opacity=".6"/><ellipse cx="960" cy="{G-40}" rx="30" ry="15" fill="#1e0f05"/>'
rooms=[(960,660,170,80,"Q"),(600,780,140,64,"N"),(1330,800,150,66,"F"),(870,950,130,58,"W"),(1580,970,120,54,"W"),(330,955,120,54,"S")]
P=f"M960,{G-30} C950,540 960,580 960,600 M960,690 C880,730 700,720 640,760 M960,690 C1060,740 1270,760 1320,780 M630,820 C700,870 820,900 860,930 M1330,850 C1420,900 1520,940 1570,955 M580,820 C480,870 400,910 350,930"
t+=f'<path d="{P}" stroke="#1a0c04" stroke-width="66" fill="none" stroke-linecap="round"/><path d="{P}" stroke="#3a2210" stroke-width="50" fill="none" stroke-linecap="round"/>'
for (x,y,rx,ry,k) in rooms:
    t+=f'<ellipse cx="{x}" cy="{y}" rx="{rx+10}" ry="{ry+10}" fill="#1a0c04"/><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#room)"/><ellipse cx="{x}" cy="{y+ry*0.55:.0f}" rx="{rx*0.8:.0f}" ry="{ry*0.25:.0f}" fill="#000" opacity=".18"/>'
for i in range(11):
    t+=f'<ellipse cx="{525+i*15}" cy="{798-(i%2)*14}" rx="9" ry="13" fill="#fffdf0" stroke="#d8c690" stroke-width="2"/>'
for i in range(3): t+=f'<ellipse cx="{560+i*40}" cy="760" rx="16" ry="9" fill="#fff4d6" stroke="#d8c690" stroke-width="2"/>'
for i in range(9):
    t+=f'<circle cx="{1240+i*22}" cy="{825-(i%3)*16}" r="15" fill="{random.choice(["#d1214d","#e8a83a","#7fc23a","#c0803a"])}" stroke="#00000033" stroke-width="2"/>'
t+=put("Q",960,662,0.62,-90)
for (x,y,r,s) in [(700,722,-115,.25),(1170,745,105,.25),(958,560,0,.25),(790,890,-130,.25),(1450,915,110,.25),(470,890,-120,.25),(880,955,90,.25),(1600,975,-90,.25),(1300,810,40,.22)]:
    t+=put("W",x,y,0.22,r)
t+=put("S",330,950,0.32,-90)
for (x,y,r) in [(560,G-20,-80),(870,G-10,95),(1370,G-12,82)]:
    t+=put("W",x,y,0.3,r)
t+=put("S",1500,G-30,0.5,-95)
# front grass blades at ground line
for i in range(60):
    x=random.randint(0,W); h=random.randint(30,90)
    t+=f'<path d="M{x},{G+20} Q{x+random.randint(-15,15)},{G+20-h/2} {x+random.randint(-20,20)},{G+20-h} Q{x+4},{G-h/3} {x+8},{G+20} Z" fill="{random.choice(["#4f8a2c","#6cc24f"])}"/>'
t+=f'<rect width="{W}" height="{H}" fill="url(#vig2)"/>'
t+=title(470,190,150)
t+='</svg>'

# ================= THUMB B: queen & army =================
t2=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{DEFS}
<radialGradient id="cave" cx="33%" cy="52%" r="85%"><stop offset="0" stop-color="#f0b468"/><stop offset=".35" stop-color="#8e5528"/><stop offset=".75" stop-color="#3a1e0b"/><stop offset="1" stop-color="#140902"/></radialGradient>
<radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff1b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff1b0" stop-opacity="0"/></radialGradient>
<radialGradient id="vig3" cx="45%" cy="50%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></radialGradient>
</defs><rect width="{W}" height="{H}" fill="url(#cave)"/>'''
for i in range(260):
    t2+=f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,H)}" r="{random.randint(4,18)}" fill="{random.choice(["#2a1408","#b07a42"])}" opacity="{random.uniform(.15,.4):.2f}"/>'
# glowing crystals
for (x,y,s) in [(150,880,1),(260,960,.7),(1820,180,.8),(1740,90,.6)]:
    t2+=f'<g transform="translate({x},{y}) scale({s})"><circle r="90" fill="#7fe8ff" opacity=".35" filter="url(#bokeh)"/><polygon points="0,-90 26,-10 0,40 -26,-10" fill="#9ff0ff" stroke="#e9fdff" stroke-width="3"/><polygon points="40,-50 58,0 40,30 22,0" fill="#5fd0f0"/><polygon points="-40,-40 -22,5 -40,32 -58,5" fill="#5fd0f0"/></g>'
# food pile
for i in range(18):
    t2+=f'<circle cx="{300+random.randint(-120,140)}" cy="{1000+random.randint(-40,40)}" r="{random.randint(16,30)}" fill="{random.choice(["#d1214d","#e8a83a","#7fc23a","#c0803a"])}" filter="url(#shadow)"/>'
t2+='<circle cx="640" cy="560" r="470" fill="url(#halo)"/>'
t2+='<ellipse cx="660" cy="930" rx="260" ry="50" fill="#000" opacity=".4" filter="url(#soft)"/>'
t2+=put("Q",650,560,2.45,-12)
# army marching toward queen (facing left)
rows=[(1130,620),(1130,800),(1130,960)]
for r,(x0,y0) in enumerate(rows):
    for c in range(5):
        sym="S" if c==0 else "W"
        s=0.46 if sym=="S" else 0.32
        t2+=put(sym, x0+c*160+random.randint(-15,15), y0+random.randint(-12,12)+ (c%2)*14, s, -90+random.randint(-10,10))
t2+=f'<rect width="{W}" height="{H}" fill="url(#vig3)"/>'
t2+=title(1440,215,150)
t2+=f'<g filter="url(#textfx)"><text x="1440" y="490" text-anchor="middle" font-family="LG" font-size="62" fill="none" stroke="#2a1000" stroke-width="12" stroke-linejoin="round">DIG. GROW. CONQUER.</text><text x="1440" y="490" text-anchor="middle" font-family="LG" font-size="62" fill="#ffffff">DIG. GROW. CONQUER.</text></g>'
t2+='</svg>'

for n,s in [("v2_icon",icon),("v2_thumb1",t),("v2_thumb2",t2)]:
    open(n+".html","w").write(page(s))
