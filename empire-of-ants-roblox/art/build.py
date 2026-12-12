import random, ant
random.seed(7)
FONT = "<style>@font-face{font-family:'Luckiest Guy';src:url('node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')}</style>"
def page(w,h,svg):
    return f"""<!doctype html><html><head>{FONT}<style>html,body{{margin:0;background:#000}}svg{{display:block}}</style></head><body>{svg}</body></html>"""
defs = ant.ant("worker") + ant.ant("queen", body="#2a1208", hi="#9a4a1e", queen=True) + ant.ant("soldier", body="#4a120c", hi="#b8412a")
def title(x,y,size,anchor="middle"):
    t = lambda txt,yy,s: f'''<text x="{x}" y="{yy}" text-anchor="{anchor}" font-family="Luckiest Guy" font-size="{s}" fill="#ffd54a" stroke="#3b1a05" stroke-width="{s*0.12}" paint-order="stroke" letter-spacing="2">{txt}</text>'''
    return t("EMPIRE",y,size) + t("OF ANTS",y+size*0.95,size)

# ---------- ICON 512 ----------
icon = f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>{defs}
<radialGradient id="bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#7fcf5a"/><stop offset=".55" stop-color="#2f7d34"/><stop offset="1" stop-color="#123d1c"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
'''
# leaf shapes around edges
for i in range(14):
    import math
    a = i/14*math.tau
    cx, cy = 256+math.cos(a)*300, 256+math.sin(a)*300
    icon += f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="120" ry="44" transform="rotate({math.degrees(a)+90:.0f} {cx:.0f} {cy:.0f})" fill="{random.choice(["#1f5e27","#2b7a32","#174a1f"])}" opacity=".9"/>'
icon += '<circle cx="256" cy="230" r="190" fill="url(#glow)"/>'
icon += '<use href="#queen" x="96" y="20" width="320" height="370"/>'
icon += title(256, 438, 64)
icon += '</svg>'

# ---------- THUMB 1: forest cross-section ----------
W,H=1920,1080
ground=430
t1=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>{defs}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0ff"/><stop offset="1" stop-color="#e6f7d8"/></linearGradient>
<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a33"/><stop offset=".5" stop-color="#5e3a1e"/><stop offset="1" stop-color="#2e1a0c"/></linearGradient>
<radialGradient id="room" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#ffcf7a"/><stop offset=".6" stop-color="#c98a45"/><stop offset="1" stop-color="#7a4a22"/></radialGradient>
<radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient>
</defs>
<rect width="{W}" height="{ground}" fill="url(#sky)"/>
<circle cx="1620" cy="120" r="260" fill="url(#sun)"/>
'''
# far trees
for i in range(16):
    x = i*130+random.randint(-30,30)
    t1 += f'<rect x="{x}" y="60" width="{random.randint(40,70)}" height="{ground-60}" fill="#6f8f6a" opacity=".55"/>'
# near giant trunks
for x,w in [(80,170),(1500,230)]:
    t1 += f'<rect x="{x}" y="-20" width="{w}" height="{ground+40}" rx="20" fill="#5a3a22"/><rect x="{x+20}" y="-20" width="{w*0.25:.0f}" height="{ground+40}" fill="#7a5233" opacity=".7"/>'
# giant grass & ferns
for i in range(90):
    x = random.randint(0,W); h=random.randint(80,260); c=random.choice(["#3f9a3a","#2f7d34","#5ab84a","#2a6a2c"])
    t1 += f'<path d="M{x},{ground} Q{x+random.randint(-40,40)},{ground-h/2} {x+random.randint(-60,60)},{ground-h} Q{x+8},{ground-h/2} {x+14},{ground}" fill="{c}"/>'
# mushroom + acorn + berry
t1 += f'<rect x="1150" y="{ground-150}" width="44" height="150" rx="18" fill="#f3ead6"/><ellipse cx="1172" cy="{ground-150}" rx="130" ry="70" fill="#d8352f"/>'
for (dx,dy) in [(-70,-170),(-20,-195),(40,-175),(80,-150),(-90,-140)]:
    t1 += f'<circle cx="{1172+dx}" cy="{ground+dy}" r="13" fill="#fff6e8"/>'
t1 += f'<ellipse cx="720" cy="{ground-48}" rx="48" ry="58" fill="#b5772f"/><path d="M668,{ground-80} Q720,{ground-140} 772,{ground-80} Z" fill="#6b4320"/>'
t1 += f'<circle cx="420" cy="{ground-34}" r="34" fill="#c2224a"/><circle cx="460" cy="{ground-26}" r="26" fill="#a81c40"/>'
# soil
t1 += f'<rect y="{ground}" width="{W}" height="{H-ground}" fill="url(#soil)"/>'
t1 += f'<path d="M0,{ground} '+" ".join(f"L{x},{ground+random.randint(-8,10)}" for x in range(0,W+60,60))+f' L{W},{ground+30} L0,{ground+30} Z" fill="#4a7a2a"/>'
for i in range(140):
    t1 += f'<circle cx="{random.randint(0,W)}" cy="{random.randint(ground+30,H)}" r="{random.randint(3,10)}" fill="#3a2412" opacity=".5"/>'
# ant hill + entrance
t1 += f'<path d="M820,{ground+6} Q960,{ground-110} 1100,{ground+6} Z" fill="#a8743f"/><ellipse cx="960" cy="{ground-30}" rx="26" ry="14" fill="#2a170a"/>'
# tunnels and rooms
rooms=[(960,640,150,70),(620,760,130,60),(1300,780,140,62),(860,930,120,55),(1530,960,110,50),(360,930,110,50)]
path=f"M960,{ground-20} C950,500 960,560 960,600 M960,660 C900,700 700,700 640,740 M960,660 C1050,720 1250,740 1290,760 M640,790 C700,850 820,880 860,910 M1300,830 C1400,880 1500,920 1530,940 M600,790 C500,850 400,890 370,910"
t1 += f'<path d="{path}" stroke="#2a170a" stroke-width="58" fill="none" stroke-linecap="round"/><path d="{path}" stroke="#3d2412" stroke-width="44" fill="none" stroke-linecap="round"/>'
for (x,y,rx,ry) in rooms:
    t1 += f'<ellipse cx="{x}" cy="{y}" rx="{rx+8}" ry="{ry+8}" fill="#2a170a"/><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#room)"/>'
# eggs/larvae in nursery, food in storage
for i in range(9):
    t1 += f'<ellipse cx="{560+i*15}" cy="{775-(i%2)*10}" rx="9" ry="13" fill="#fffbe8" stroke="#d9c8a0" stroke-width="2"/>'
for i in range(6):
    t1 += f'<circle cx="{1240+i*24}" cy="{800-(i%2)*14}" r="14" fill="{random.choice(["#c2224a","#e0a63a","#7fbf3a"])}"/>'
# ants
def put(sym,x,y,s,rot):
    w=260*s; h=300*s
    return f'<g transform="translate({x},{y}) rotate({rot})"><use href="#{sym}" x="{-w/2}" y="{-h/2}" width="{w}" height="{h}"/></g>'
t1 += put("queen",960,640,0.55,-90)
for (x,y,r) in [(700,705,-120),(1150,725,100),(960,520,0),(790,865,-140),(1440,905,110),(470,870,-120),(880,940,90),(330,930,-90)]:
    t1 += put("worker",x,y,0.22,r)
for (x,y,r) in [(560,350,-80),(820,372,95),(1320,350,80)]:
    t1 += put("worker",x,y,0.28,r)
t1 += put("soldier",1240,390,0.42,-95)
# title panel
t1 += f'<g><rect x="40" y="36" width="780" height="300" rx="40" fill="#000" opacity=".35"/></g>'
t1 += title(430, 170, 120)
t1 += '</svg>'

# ---------- THUMB 2: queen close-up with army ----------
t2=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>{defs}
<radialGradient id="cave" cx="38%" cy="50%" r="80%"><stop offset="0" stop-color="#d79a52"/><stop offset=".45" stop-color="#7a4a22"/><stop offset="1" stop-color="#1e1007"/></radialGradient>
<radialGradient id="g2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
</defs>
<rect width="{W}" height="{H}" fill="url(#cave)"/>
'''
for i in range(220):
    t2 += f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,H)}" r="{random.randint(4,16)}" fill="#2a170a" opacity=".35"/>'
t2 += '<circle cx="700" cy="560" r="420" fill="url(#g2)"/>'
t2 += put("queen",700,600,2.2,-15)
for i in range(12):
    t2 += put("soldier" if i%4==0 else "worker", 1150+(i%4)*170+random.randint(-20,20), 560+(i//4)*170+random.randint(-20,20), 0.42 if i%4==0 else 0.3, -90+random.randint(-15,15))
t2 += title(1460, 200, 130)
t2 += f'''<text x="1460" y="470" text-anchor="middle" font-family="Luckiest Guy" font-size="54" fill="#fff" stroke="#3b1a05" stroke-width="8" paint-order="stroke">DIG. GROW. CONQUER.</text>'''
t2 += '</svg>'

for name,w,h,svg in [("icon",512,512,icon),("thumb1",1920,1080,t1),("thumb2",1920,1080,t2)]:
    open(f"{name}.html","w").write(page(w,h,svg))
