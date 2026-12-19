import glob,re
head=open('src/00_head.html').read()
js='\n'.join(open(f).read() for f in sorted(glob.glob('src/*.js')))
tail='<script type="importmap">{"imports":{"three":"./three.module.min.js"}}</script>\n<script type="module">\n'+js+'\n</script>\n'
open('index.html','w').write(head+tail+'</body>\n</html>\n')
# artifact variant: content only (host adds doctype/html/head/body skeleton)
art=head
art=re.sub(r'<!doctype html>\s*<html[^>]*>\s*<head>\s*','',art,flags=re.I)
art=re.sub(r'<meta charset="utf-8">\s*','',art)
art=re.sub(r'<meta name="viewport"[^>]*>\s*','',art)
art=art.replace('</head>\n<body>\n','\n')
open('artifact.html','w').write(art+tail)
print(len(head+tail))
