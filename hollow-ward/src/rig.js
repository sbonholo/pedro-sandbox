// The monster's skeleton. Shared by the sculpting script and the game.
// It has two heads: each one is the same skull, tilted and moved to its own neck.
export const PV=[0,1.86,-.02];
// the three monsters. m = size of the mouth, eye: shine | red | fire | none
export const KINDS=[
 [{th:-.3,off:[.072,0,0],s:1,m:1,eye:'shine',hair:1,teeth:11},{th:.42,off:[-.078,-.012,0],s:.9,m:1.22,eye:'red',teeth:15}],   // floor 1: two heads
 [{th:.1,off:[0,-.03,.01],s:1.2,m:1.5,eye:'none',teeth:21}],                                                                  // floor 2: no eyes, a mouth in its chest, four arms
 [{th:0,off:[0,.03,.015],s:1,m:1.15,eye:'fire',hair:1,teeth:13},{th:.68,off:[-.13,-.045,-.01],s:.88,m:1.3,eye:'fire',teeth:15},{th:-.68,off:[.13,-.045,-.01],s:.88,m:1.3,eye:'fire',teeth:15}],
 [{th:.13,off:[.01,.07,.02],s:1.06,m:1.8,eye:'shine',teeth:27}],                                                                      // 3: the nurse
 [{th:.24,off:[0,.05,.03],s:1.1,m:1.95,eye:'shine',hair:1,teeth:9}],                                                            // 4: the drowned one: bloated, long arms, wet hair
 [{th:1.02,off:[-.035,.0,.03],s:1.02,m:1.4,eye:'red',teeth:17}],                                                                 // 5: the frozen one: a broken neck, spikes of ice
 [{th:0,off:[0,.17,.03],s:.86,m:2.2,eye:'shine',teeth:31}],                                                                      // 6: the shadow: tall, black, almost only a mouth
 [{th:0,off:[0,.05,.02],s:1.1,m:1.5,eye:'fire',teeth:17},{th:.62,off:[-.13,-.03,-.01],s:.86,m:1.4,eye:'fire',teeth:15},{th:-.62,off:[.13,-.03,-.01],s:.86,m:1.4,eye:'fire',teeth:15},{th:1.2,off:[-.2,-.1,-.03],s:.74,m:1.5,eye:'red',teeth:13},{th:-1.2,off:[.2,-.1,-.03],s:.74,m:1.5,eye:'red',teeth:13}]]; // 7: Hollow: five heads, four arms, horns
export const ARMS=v=>v==1||v==7,HORNS=v=>v==2||v==7;
export const TH=(H,p)=>{const x=p[0]-PV[0],y=p[1]-PV[1],z=p[2]-PV[2],c=Math.cos(H.th),s=Math.sin(H.th);return[(x*c-y*s)*H.s+PV[0]+H.off[0],(x*s+y*c)*H.s+PV[1]+H.off[1],z*H.s+PV[2]+H.off[2]]};
export const TI=(H,x,y,z)=>{x=(x-PV[0]-H.off[0])/H.s;y=(y-PV[1]-H.off[1])/H.s;z=(z-PV[2]-H.off[2])/H.s;const c=Math.cos(H.th),s=Math.sin(H.th);return[x*c+y*s+PV[0],-x*s+y*c+PV[1],z+PV[2]]};
export const ORIG={neck:[0,1.9,0],head:[0,2.03,.06],jaw:[0,2.06,.07]};
const hb=(H,k)=>TH(H,ORIG[k]);
export function rig(v){const HEADS=KINDS[v].map((H,i)=>({...H,n:'neck'+(i?i+1:''),h:'head'+(i?i+1:''),j:'jaw'+(i?i+1:'')}));
const BONES=[['hips',-1,0,1.14,0],['spine',0,0,1.3,-.01],['chest',1,0,1.58,-.03],['neck',2,...hb(HEADS[0],'neck')],['head',3,...hb(HEADS[0],'head')],['jaw',4,...hb(HEADS[0],'jaw')],
['armL',2,.21,1.82,-.02],['foreL',6,.44,1.36,-.04],['handL',7,.6,.88,.02],['armR',2,-.21,1.82,-.02],['foreR',9,-.44,1.36,-.04],['handR',10,-.6,.88,.02],
['legL',0,.11,1.1,0],['shinL',12,.15,.6,.03],['footL',13,.16,.09,-.02],['legR',0,-.11,1.1,0],['shinR',15,-.15,.6,.03],['footR',16,-.16,.09,-.02]];
for(const H of HEADS.slice(1)){const k=BONES.length;BONES.push([H.n,2,...hb(H,'neck')],[H.h,k,...hb(H,'head')],[H.j,k+1,...hb(H,'jaw')])}
if(ARMS(v))for(const[k,s]of[['L',1],['R',-1]]){const n=BONES.length;BONES.push(['arm2'+k,2,s*.15,1.56,.07],['fore2'+k,n,s*.24,1.34,.34],['hand2'+k,n+1,s*.19,1.4,.64])}
return{HEADS,BONES}}
