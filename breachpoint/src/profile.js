// What is kept between visits (in this browser only): callsign, level, credits, rank points, what you own and wear,
// statistics, match history, settings, and the practice ladder of computer rivals.
import {RANKS,rankIx,SEASON,BOT_NAMES} from './shared/catalog.js';
const KEY='breachpoint.v1',coarse=matchMedia('(pointer:coarse)').matches;
const DEF=()=>({name:'OPERATOR',xp:0,cr:500,rp:0,peak:0,sp:0,claimed:0,own:['finish:steel','glove:black','outfit:std','charm:none'],
 eq:{pri:'kestrel',sec:'fang',gear:'frag',finish:'steel',glove:'black',charm:'none',opA:'rook',opD:'halberd',outfit:'std'},
 st:{matches:0,wins:0,losses:0,kills:0,deaths:0,assists:0,hs:0,shots:0,hits:0,plants:0,defuses:0,mvp:0,time:0,cw:0,cl:0,streak:0,best:0},hist:[],rivals:null,
 set:{q:-1,scale:1,fov:74,sens:1,adsSens:.8,tsens:1,invert:false,vol:.8,fx:1,mus:.6,amb:.7,bob:true,toggleAds:false,toggleCrouch:coarse,assist:true,autofire:false,btn:1,fps:false,cap:0,xh:{c:'#e9f7ff',size:7,gap:4,dot:true,dyn:true},radar:true,layout:{},bot:1,rays:true,bloom:true}});
export function loadProfile(){let p=DEF();try{const s=JSON.parse(localStorage.getItem(KEY));if(s){const d=DEF();p={...d,...s,eq:{...d.eq,...s.eq},st:{...d.st,...s.st},set:{...d.set,...s.set,xh:{...d.set.xh,...(s.set?.xh||{})}}}}}catch{}
 if(!p.rivals){let s=77;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};p.rivals=BOT_NAMES.slice(10,34).map((n,i)=>({n,rp:Math.round(40+r()*r()*1500)}))}return p}
export function saveProfile(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}}
export const levelOf=xp=>{let l=1,need=800;while(xp>=need){xp-=need;l++;need=Math.round(need*1.08)}return{l,into:xp,need}};
export const seasonTier=sp=>Math.min(SEASON.tiers.length,Math.floor(sp/SEASON.step));
// Work out what a finished match was worth. r: {mode, ranked, won, me:{kills,deaths,assists,score,hs,shots,hits,plants,defuses}, mvps, time, score:[mine, theirs], top}
export function applyResult(p,r){const m=r.me,xp=Math.round(m.score*.6+(r.won?260:110)+r.time*.25),cr=Math.round((r.won?140:70)+m.kills*4+m.score*.05),before=rankIx(p.rp);let drp=0;
 if(r.ranked){const kd=(m.kills+m.assists*.5)/Math.max(1,m.deaths),perf=Math.max(-6,Math.min(9,Math.round((kd-1)*6))),gap=(r.score[0]-r.score[1])*.8;drp=r.won?Math.round(22+perf+Math.max(0,gap)):Math.round(-17+Math.max(0,perf)+Math.max(-4,gap*.5));p.rp=Math.max(0,p.rp+drp);p.peak=Math.max(p.peak,p.rp);r.won?p.st.cw++:p.st.cl++;
  for(const v of p.rivals)v.rp=Math.max(0,Math.round(v.rp+(Math.random()-.47)*38))}   // the computer rivals on the practice ladder drift a little after each of your ranked matches
 const lv0=levelOf(p.xp).l,t0=seasonTier(p.sp);p.xp+=xp;p.cr+=cr;p.sp+=xp;const lv1=levelOf(p.xp).l,t1=seasonTier(p.sp),got=[];
 for(let t=p.claimed;t<t1;t++){const tr=SEASON.tiers[t];if(tr.cr)p.cr+=tr.cr;else if(!p.own.includes(tr.it))p.own.push(tr.it);got.push(tr)}p.claimed=Math.max(p.claimed,t1);
 const s=p.st;s.matches++;r.won?s.wins++:s.losses++;s.kills+=m.kills;s.deaths+=m.deaths;s.assists+=m.assists;s.hs+=m.hs;s.shots+=m.shots;s.hits+=m.hits;s.plants+=m.plants;s.defuses+=m.defuses;s.mvp+=r.mvps||0;s.time+=r.time;s.streak=r.won?s.streak+1:0;s.best=Math.max(s.best,s.streak);
 p.hist.unshift({d:Date.now(),mode:r.mode,won:r.won,sc:r.score,k:m.kills,dd:m.deaths,a:m.assists,drp,xp});p.hist.length=Math.min(p.hist.length,30);saveProfile(p);
 return{xp,cr,drp,rankUp:rankIx(p.rp)>before,rankDown:rankIx(p.rp)<before,levelUp:lv1>lv0,got}}
