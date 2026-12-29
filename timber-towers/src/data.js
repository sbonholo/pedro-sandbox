export const ZONES=[
 {n:'Sunrise Heights',sky:['#ff9a5a','#ffd9a0','#5cc4f0','#1f7fd6'],fog:'#ffcf9e',sun:'#ffe2b0',si:3.4,hem:'#bfe0ff',gr:'#d99a78',hi:1.1,wall:['#f3e9dc','#e8785a','#3f7fc4'],glow:.25,sp:[-.4,.32,-1],stars:0},
 {n:'Glass District',sky:['#d8f3ff','#a6e0ff','#3fa8f5','#0f62c9'],fog:'#c4e9ff',sun:'#fff6de',si:3.7,hem:'#d4efff',gr:'#7fa8c4',hi:1.2,wall:['#dfeef7','#27a3a8','#f2b53a'],glow:.12,sp:[.5,.75,-.5],stars:0},
 {n:'Sunset Strip',sky:['#ff4e6a','#ff9a4f','#8a3fb8','#2a1a6e'],fog:'#ff8a6a',sun:'#ffb27a',si:3.3,hem:'#d08aff',gr:'#a0486a',hi:1.05,wall:['#ffd9c4','#7a3fa8','#f0596a'],glow:.7,sp:[.3,.16,-1],stars:.2},
 {n:'Neon Night',sky:['#5a2ab8','#2a1a78','#120f48','#060620'],fog:'#33208a',sun:'#9fb2ff',si:1.7,hem:'#8a7bff',gr:'#c43a9a',hi:1.15,wall:['#4a4f9a','#24305f','#5f2f8a'],glow:2.3,sp:[-.5,.6,-.6],stars:1},
 {n:'Storm Row',sky:['#8fa4b0','#5d7484','#33465a','#1a2636'],fog:'#7990a0',sun:'#d4e6f2',si:1.8,hem:'#a9c0d0',gr:'#3f5060',hi:1.15,wall:['#b8c4cc','#4a6a7a','#c98a4a'],glow:1.2,sp:[.2,.8,-.4],stars:0,rain:1},
];
export const RUNNERS=[{n:'Dash',cost:0,k:'dash'},{n:'Ninja',cost:300,k:'ninja'},{n:'Chicken',cost:600,k:'chicken'},{n:'Robot',cost:1000,k:'robot'},{n:'Astronaut',cost:1600,k:'astro'},{n:'Dino',cost:2400,k:'dino'},{n:'King',cost:3500,k:'king'},{n:'Golden Dash',cost:6000,k:'gold'}];
export const UPS=[{id:'shield',n:'Spare hat',d:'Start with a free hit',max:2,c:[400,1800]},{id:'turbo',n:'Rampage time',d:'Smash for longer',max:8,c:80},{id:'charge',n:'Rampage charge',d:'Fill it up faster',max:8,c:80},{id:'worth',n:'Coin value',d:'Earn 10% more coins',max:8,c:100}];
export const upCost=(u,l)=>Array.isArray(u.c)?u.c[Math.min(l,u.c.length-1)]:Math.round(u.c*1.6**l/10)*10;
