import re,json
old=open('info.js').read();es=old[old.index('export const ES='):old.index('/* name and place in German')]
R=[l.split('|') for l in (open('facts1.txt').read().strip()+'\n'+open('facts2.txt').read().strip()).split('\n')];N={l.split('|')[0]:l.strip().split('|')[1:] for l in open('names.txt')}
def fr(s):
    s=re.sub(r' ([;:!?»%])','\u00a0\\1',s).replace('« ','«\u00a0');return re.sub(r'(?<=\d) (?=\d{3}\b)','\u00a0',s)
J=lambda s:json.dumps(s,ensure_ascii=False)
o="/* Made by mkinfo.py. What each work is and why it matters, in six languages: year, then pt, en, es, de, fr, ja.\n   year: number (negative is BC), 'c' before it means about, 's12' is a century */\nexport const INFO={\n"
o+=',\n'.join(f"{r[0]}:[{r[1] if re.fullmatch(r'-?[0-9]+',r[1]) else J(r[1])},"+','.join(J(fr(t) if k==4 else t) for k,t in enumerate(r[2:]))+']' for r in R)+'};\n'
o+=es
o+="/* name and place in German, French and Japanese */\nexport const MORE={\n"+',\n'.join(f"{k}:"+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in N.items())+'};\n'
o+="""const ROM=[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']],rom=n=>{let s='';for(const[v,r]of ROM)while(n>=v){s+=r;n-=v}return s},ord=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
/* L: 0 pt, 1 en, 2 es, 3 de, 4 fr, 5 ja */
export function yearOf(y,L){if(y==='')return'';
 if(typeof y==='string'&&y[0]==='s'){const a=y.slice(1).split('-').map(Number),two=a.length>1;return[()=>'Século'+(two?'s ':' ')+a.map(rom).join('–'),()=>a.map(ord).join('–')+(two?' centuries':' century'),()=>'Siglo'+(two?'s ':' ')+a.map(rom).join('–'),()=>a.map(n=>n+'.').join('–')+' Jahrhundert',()=>a.map(n=>rom(n)+(n===1?'er':'e')).join('–')+(two?' siècles':' siècle'),()=>a.join('〜')+'世紀'][L]()}
 const c=typeof y==='string',n=+(c?y.slice(1):y),v=Math.abs(n),bc=[v+' a.C.',v+' BC',v+' a. C.',v+' v. Chr.',v+' av. J.-C.','紀元前'+v+'年'],ad=[v+' d.C.','AD '+v,v+' d. C.',v+' n. Chr.',v+' apr. J.-C.',v+'年'],s=n<0?bc[L]:v<1000?ad[L]:L===5?v+'年':''+v;return c?L===5?s+'頃':['c. ','c. ','c. ','um ','vers '][L]+s:s}
"""
open('info.js','w').write(o)
