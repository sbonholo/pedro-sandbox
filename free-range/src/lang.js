// Languages. The game is written in English; this turns whatever text reaches the page into Portuguese or Spanish.
import words from './words.txt'
const AND={pt:' e ',es:' y '},ORDER=['en','pt','es'];export const LANGS=[['en','English'],['pt','Português'],['es','Español']]
const EX=new Map(),PT=[];for(const l of words.split('\n')){const[a,b,c]=l.split('|');if(!c)continue;const o={pt:b,es:c};if(!/\{\d\}/.test(a)){EX.set(a,o);continue}
 const ks=[],re=a.split(/(\{\d\})/).map(p=>/^\{\d\}$/.test(p)?(ks.push(p[1]),/^\{0\}(: | \/ )/.test(a)&&0?'':'(.+?)'):p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('');PT.push({re:new RegExp('^'+re+'$'),ks,o,w:a.replace(/\{\d\}/g,'').length})}
PT.sort((a,b)=>b.w-a.w)
let L='en',memo=new Map();const live=[],miss=new Set()
const low=s=>s[0].toLowerCase()+s.slice(1),up=s=>s[0].toUpperCase()+s.slice(1)
function direct(s,d){let e=EX.get(s);if(e)return e[L];if(/^[a-z]/.test(s)&&(e=EX.get(up(s))))return low(e[L]);if(d>8||!/[A-Za-z]/.test(s))return null
 for(const p of PT){const m=p.re.exec(s);if(m&&!m.slice(1).some(v=>/[a-z)\d]{3}[.!?] /.test(v)))return p.o[L].replace(/\{(\d)\}/g,(_,k)=>{const v=m[p.ks.indexOf(k)+1];return find(v,d+1)??v})}
 return null}
// a text can be several sentences glued together: take the longest run that is known, then the next
function sentences(s,d){const a=s.split(/(?<=[.!?]) /);if(a.length<2)return null;let hit=0;const o=[];for(let i=0;i<a.length;){let j=a.length;for(;j>i;j--){if(!i&&j==a.length)continue;const q=a.slice(i,j).join(' '),t=j-i>1?direct(q,d+1):find(q,d+1);if(t!=null){hit=1;o.push(t);break}}if(j==i){o.push(a[i]);j=i+1}i=j}return hit?o.join(' '):null}
function find(s,d){let m=direct(s,d);if(m!=null||d>8||!/[A-Za-z]/.test(s))return m;
 m=sentences(s,d);if(m!=null)return m;m=/^([+\-$\d.,%×/ ]+ )(.+)$/.exec(s);if(m){const r=find(m[2],d+1);if(r!=null)return m[1]+r}
 const cut=(re,j)=>{const a=s.split(re);if(a.length<2)return null;let hit=0;const r=a.map(q=>{const t=q&&find(q,d+1);if(t!=null&&t!==''){hit=1;return t}return q});return hit?r.join(j):null}
 return cut(', ',', ')??cut(' and ',AND[L])??(/\.$/.test(s)?(m=find(s.slice(0,-1),d+1))&&m+'.':null)}
export function tr(s){if(L=='en'||!s)return s;let r=memo.get(s);if(r!==undefined)return r;const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),k=m[2].replace(/\s+/g,' ');const f=k?find(k,0):null;if(f==null&&/[A-Za-z]{3}/.test(k))miss.add(k);r=f==null?s:m[1]+f+m[3];if(memo.size>4000)memo.clear();memo.set(s,r);return r}
const src=new WeakMap(),AT=['aria-label','title'];
const text=n=>{const v=n.nodeValue,o=src.get(n);if(o&&o.out===v)return;const t=tr(v);src.set(n,{in:v,out:t});if(t!==v)n.nodeValue=t}
const attrs=e=>{for(const a of AT){const v=e.getAttribute(a);if(!v)continue;let o=src.get(e);if(!o)src.set(e,o={});if(o[a]&&o[a].out===v)continue;const t=tr(v);o[a]={in:v,out:t};if(t!==v)e.setAttribute(a,t)}}
const skip=n=>/^(SCRIPT|STYLE)$/.test(n.nodeName)||n.dataset?.raw!=null
function walk(n){if(n.nodeType==3)return n.parentNode&&!skip(n.parentNode)&&text(n);if(n.nodeType!=1||skip(n))return;attrs(n);for(const c of n.childNodes)walk(c)}
function back(n){if(n.nodeType==3){const o=src.get(n);if(o&&o.out===n.nodeValue)n.nodeValue=o.in;src.delete(n);return}if(n.nodeType!=1||skip(n))return;const o=src.get(n);if(o){for(const a of AT)if(o[a]&&o[a].out===n.getAttribute(a))n.setAttribute(a,o[a].in);src.delete(n)}for(const c of n.childNodes)back(c)}
const mo=new MutationObserver(l=>{for(const m of l)if(m.type=='childList')for(const n of m.addedNodes)n.isConnected&&walk(n);else if(m.type=='characterData')m.target.parentNode&&walk(m.target);else attrs(m.target)})
export const lang=()=>L
export function setLang(l){if(!ORDER.includes(l))l='en';mo.disconnect();back(document.body);L=l;memo.clear();document.documentElement.lang=l=='pt'?'pt-BR':l;if(l!='en'){walk(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT})}for(const f of live)f()}
export const guess=()=>{const l=(navigator.language||'en').slice(0,2).toLowerCase();return ORDER.includes(l)?l:'en'}
// painted signs: draw now, and again when the language changes
export const sign=(tex,draw)=>{live.push(()=>{draw();tex.needsUpdate=true});return tex}
export const dump=()=>[...memo.entries()],misses=()=>[...miss],onLang=f=>live.push(f)
