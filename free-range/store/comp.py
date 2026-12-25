import base64
from playwright.sync_api import sync_playwright
C=[('1','Build your dream farm','#a8301f'),('2','Start small, with four chickens','#2f7d4a'),('3','Every chicken thinks for itself','#c97a12'),('8','Raise cows, pigs and sheep','#2f7d4a'),('4','Drive your own tractor','#a8301f'),('5','Catch rare fish in your pond','#2f6f9a'),('6','Truck your goods to town','#c97a12'),('7','Visit friends and trade animals','#5b2a1c')]
F=open('fonts.css').read()
import os
with sync_playwright() as p:
    b=p.chromium.launch()
    for dev,W,H,fs,top,sw in(('iphone',1320,2868,124,440,1130),('ipad',2064,2752,150,380,1760)):
        os.makedirs('out/'+dev,exist_ok=True);pg=b.new_page(viewport={'width':W,'height':H})
        for n,(k,t,c) in enumerate(C,1):
            f=f'raw/{dev}_{k}.png'
            if not os.path.exists(f):continue
            im=base64.b64encode(open(f,'rb').read()).decode()
            pg.set_content(f"<style>{F}*{{margin:0}}body{{background:{c};height:{H}px;overflow:hidden;text-align:center}}h1{{font:400 {fs}px/1.08 'Bree Serif';color:#fffdf6;height:{top}px;display:flex;align-items:center;justify-content:center;padding:0 90px;text-wrap:balance}}img{{width:{sw}px;border-radius:70px;border:14px solid #fffdf6;box-sizing:border-box;display:block;margin:0 auto}}</style><h1>{t}</h1><img src='data:image/png;base64,{im}'>")
            pg.evaluate("document.fonts.ready");pg.wait_for_timeout(400);o=f"out/{dev}/{n:02d}_{t.replace(' ','_').replace(',','')}.jpg";pg.screenshot(path=o,type='jpeg',quality=93);print(o)
    b.close()
