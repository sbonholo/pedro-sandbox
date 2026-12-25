// The monster's skeleton. Shared by the sculpting script and the game.
// It has two heads: each one is the same skull, tilted and moved to its own neck.
export const PV=[0,1.86,-.02];
export const HEADS=[{th:-.3,off:[.072,0,0],s:1,n:'neck',h:'head',j:'jaw',m:1},{th:.42,off:[-.078,-.012,0],s:.9,n:'neck2',h:'head2',j:'jaw2',m:1.22}];
export const TH=(H,p)=>{const x=p[0]-PV[0],y=p[1]-PV[1],z=p[2]-PV[2],c=Math.cos(H.th),s=Math.sin(H.th);return[(x*c-y*s)*H.s+PV[0]+H.off[0],(x*s+y*c)*H.s+PV[1]+H.off[1],z*H.s+PV[2]+H.off[2]]};
export const TI=(H,x,y,z)=>{x=(x-PV[0]-H.off[0])/H.s;y=(y-PV[1]-H.off[1])/H.s;z=(z-PV[2]-H.off[2])/H.s;const c=Math.cos(H.th),s=Math.sin(H.th);return[x*c+y*s+PV[0],-x*s+y*c+PV[1],z+PV[2]]};
export const ORIG={neck:[0,1.9,0],head:[0,2.03,.06],jaw:[0,2.06,.07]};
const hb=(H,k)=>TH(H,ORIG[k]);
export const BONES=[['hips',-1,0,1.14,0],['spine',0,0,1.3,-.01],['chest',1,0,1.58,-.03],['neck',2,...hb(HEADS[0],'neck')],['head',3,...hb(HEADS[0],'head')],['jaw',4,...hb(HEADS[0],'jaw')],
['armL',2,.21,1.82,-.02],['foreL',6,.44,1.36,-.04],['handL',7,.6,.88,.02],['armR',2,-.21,1.82,-.02],['foreR',9,-.44,1.36,-.04],['handR',10,-.6,.88,.02],
['legL',0,.11,1.1,0],['shinL',12,.15,.6,.03],['footL',13,.16,.09,-.02],['legR',0,-.11,1.1,0],['shinR',15,-.15,.6,.03],['footR',16,-.16,.09,-.02],
['neck2',2,...hb(HEADS[1],'neck')],['head2',18,...hb(HEADS[1],'head')],['jaw2',19,...hb(HEADS[1],'jaw')]];
