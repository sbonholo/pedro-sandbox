"""Builds Ink Boss. Reads src.html, embeds the two fonts and tutorial-kit.js, writes:
  index.html     complete standalone page (open it in any browser)
  ink-boss.html  body-only version used for the Claude artifact
Run:  python3 build.py
"""
import base64, os, sys
here = os.path.dirname(os.path.abspath(__file__))
def font(name, file, weight):
    data = base64.b64encode(open(os.path.join(here, 'fonts', file), 'rb').read()).decode()
    return "@font-face{font-family:%s;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}" % (name, weight, data)
src = open(os.path.join(here, 'src.html')).read()
src = src.replace('/*FONTS*/', font('Rye', 'rye-400.woff2', 400) + font('Nunito', 'nunito-700.woff2', 700))
src = src.replace('/*TUTORIALKIT*/', open(os.path.join(here, 'tutorial-kit.js')).read())
if '--debug' in sys.argv:  # exposes internals for the test scripts
    src = src.replace('/*DBG*/', 'window.__dbg={ST,stamp,face,PPL,body,PART,B,COL,S,cx,mk,save,mode:()=>mode,items:()=>items,pain:()=>pain,frac:()=>frac};')
head, rest = src.split('</style>', 1)
page = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        + head + '[hidden]{display:none!important}:root{padding-top:env(safe-area-inset-top,0px)}\n</style>\n</head>\n<body>'
        + rest + '</body>\n</html>\n')
if '--debug' in sys.argv:
    open(os.path.join(here, 'dbg.html'), 'w').write(page)
else:
    open(os.path.join(here, 'ink-boss.html'), 'w').write(src)
    open(os.path.join(here, 'index.html'), 'w').write(page)
