# Turns the pictures from store-shots.mjs (and feat.png from store-feature.mjs) into every icon, splash and store screenshot.
# python3 test/store-art.py <folder with icon-raw.png, feat.png, iphone69-*.png, ipad13-*.png, phone-*.png>
import sys,os,glob
from PIL import Image,ImageDraw,ImageFilter
src=sys.argv[1];S='store/';box=tuple(float(v) for v in sys.argv[2].split(',')) if len(sys.argv)>2 else (.2,.3,.6)   # icon crop: left, top, size (fractions of the raw picture)
raw=Image.open(src+'/icon-raw.png').convert('RGB');W=raw.width
x,y,s=[int(v*W) for v in box];icon=raw.crop((x,y,x+s,y+s)).resize((1024,1024),Image.LANCZOS)
icon.save(S+'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
icon.resize((512,512),Image.LANCZOS).convert('RGBA').save(S+'fastlane/android/metadata/en-US/images/icon.png')
# adaptive icon: the launcher crops the outer third away, so the foreground is the same picture seen from further back
m=int(s*.25);fx0,fy0=max(0,x-m),max(0,y-m);fs=min(W-fx0,W-fy0,s+2*m);fg=raw.crop((fx0,fy0,fx0+fs,fy0+fs))
for d,n in[('ldpi',36),('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    p=S+'android/app/src/main/res/mipmap-%s/'%d;icon.resize((n,n),Image.LANCZOS).save(p+'ic_launcher.png');fg.resize((n,n),Image.LANCZOS).save(p+'ic_launcher_foreground.png')
    big=icon.resize((n*4,n*4),Image.LANCZOS).convert('RGBA');mk=Image.new('L',(n*4,n*4),0);ImageDraw.Draw(mk).ellipse((0,0,n*4-1,n*4-1),fill=255);big.putalpha(mk);big.resize((n,n),Image.LANCZOS).save(p+'ic_launcher_round.png')
# splash: the scene out of focus with the icon in the middle
def splash(w,h):
    k=max(w,h)/raw.width;bg=raw.resize((int(raw.width*k)+1,int(raw.height*k)+1),Image.BILINEAR);bg=bg.crop(((bg.width-w)//2,(bg.height-h)//2,(bg.width-w)//2+w,(bg.height-h)//2+h)).filter(ImageFilter.GaussianBlur(max(w,h)/16))
    n=int(min(w,h)*.3);ic=icon.resize((n,n),Image.LANCZOS);mk=Image.new('L',(n*4,n*4),0);ImageDraw.Draw(mk).rounded_rectangle((0,0,n*4-1,n*4-1),radius=int(n*4*.23),fill=255);bg.paste(ic,((w-n)//2,(h-n)//2),mk.resize((n,n),Image.LANCZOS))
    return bg.quantize(256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
for f in glob.glob(S+'android/app/src/main/res/drawable*/splash.png')+glob.glob(S+'ios/App/App/Assets.xcassets/Splash.imageset/*.png'):
    w,h=Image.open(f).size;splash(w,h).save(f,optimize=True)
# store screenshots
def shot(a,b,size=None):
    im=Image.open(a).convert('RGB')
    if size:im=im.resize(size,Image.LANCZOS)
    im.save(b,quality=88,optimize=True)
I=S+'fastlane/ios/screenshots/en-US/';A=S+'fastlane/android/metadata/en-US/images/'
for f in sorted(glob.glob(src+'/iphone69-*.png')):shot(f,I+os.path.basename(f)[:-3]+'jpg')
for f in sorted(glob.glob(src+'/ipad13-*.png'))[:4]:n=os.path.basename(f)[:-3]+'jpg';shot(f,I+n);shot(f,A+'tenInchScreenshots/'+n.replace('ipad13','tablet'),(1536,2048))
for f in sorted(glob.glob(src+'/phone-*.png')):shot(f,A+'phoneScreenshots/'+os.path.basename(f)[:-3]+'jpg')
if os.path.exists(src+'/feat.png'):Image.open(src+'/feat.png').convert('RGB').resize((1024,500),Image.LANCZOS).save(A+'featureGraphic.png',optimize=True)
print('store pictures written')
