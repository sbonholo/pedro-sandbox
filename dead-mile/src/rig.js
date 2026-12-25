// The skeleton every person in the game shares (the hero and all the walkers). They face +Z; L is +X.
export const BONES=[['hips',-1,0,.98,0],['spine',0,0,1.1,-.01],['chest',1,0,1.28,-.02],['neck',2,0,1.5,-.015],['head',3,0,1.59,0],['jaw',4,0,1.628,.005],
['armL',2,.185,1.44,-.02],['foreL',6,.25,1.17,-.03],['handL',7,.29,.925,.02],['armR',2,-.185,1.44,-.02],['foreR',9,-.25,1.17,-.03],['handR',10,-.29,.925,.02],
['legL',0,.095,.93,0],['shinL',12,.105,.5,.015],['footL',13,.11,.085,-.015],['legR',0,-.095,.93,0],['shinR',15,-.105,.5,.015],['footR',16,-.11,.085,-.015]];
// the people that get sculpted: who they are, their size in the game, and what the game needs to know to finish their faces
export const CAST=[
 {id:'hero',scale:1,eyes:'live',teeth:0},
 {id:'walker',scale:1,eyes:'dead',teeth:13,jaw:.5},
 {id:'widow',scale:.94,eyes:'dead',teeth:11,hair:1,jaw:.35},
 {id:'brute',scale:1.13,eyes:'dead',teeth:12,jaw:.3},
 {id:'runner',scale:.98,eyes:'glint',teeth:15,jaw:.6}];
