import base64,re,subprocess
def js(test):
    m=open('main.js').read()
    if not test:m=re.sub(r'/\*TEST\*/.*?/\*END\*/','',m,flags=re.S)
    open('entry.js','w').write(m);subprocess.run(['npx','esbuild','entry.js','--bundle','--minify','--format=iife','--target=es2020','--legal-comments=none','--charset=utf8','--outfile=out.js','--log-level=warning'],check=True)
    return open('out.js').read().replace('</script','<\\/script')
s=open('src.html').read();f=''
for fam,p,w in(('Big Shoulders Display','big-shoulders-display',800),('Barlow Condensed','barlow-condensed',500),('Barlow Condensed','barlow-condensed',700)):
    b=base64.b64encode(open(f'node_modules/@fontsource/{p}/files/{p}-latin-{w}-normal.woff2','rb').read()).decode()
    f+=f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2')}}\n"
s=s.replace('/*FONTS*/',f).replace('/*THUMBS*/',open('thumbs.txt').read());i=s.index('<canvas id="cv"')
H='<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>[hidden]{display:none!important}</style>\n'
full=lambda q:H+q[:i]+'</head>\n<body>\n'+q[i:]+'</body>\n</html>\n'
a=s.replace('/*GAME*/',js(False));open('page.html','w').write(a);open('index.html','w').write(full(a));open('test.html','w').write(full(s.replace('/*GAME*/',js(True))))
