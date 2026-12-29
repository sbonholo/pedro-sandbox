import sys
from PIL import Image
out,mode,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]);ims=[Image.open(f'{out}/{mode}-{k}.png') for k in sys.argv[4:]]
w,h=ims[0].size;W=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
for i,m in enumerate(ims): W.paste(m,(w*(i%cols),h*(i//cols)))
W.save(f'{out}/sheet.png')
