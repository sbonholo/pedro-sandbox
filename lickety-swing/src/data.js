export const ZONES=[
 {name:'Dewdrop Pond',top:0x2f9be8,mid:0x9fe3f2,low:0xfff1c4,sun:0xfff3c0,fog:0xbfeae6,leaf:0x3fae4a,leaf2:0x1f7d5a,far:0x7cc9b0,water:0x0f7f8c,shallow:0x4fd0bd,light:0xfff2d0,li:2.9,amb:0xbfe8ff,ai:1.5,star:0},
 {name:'Peach Sunset',top:0x6a4fc0,mid:0xff8f7a,low:0xffd884,sun:0xffe2a0,fog:0xffb58c,leaf:0xc7603f,leaf2:0x7a3f78,far:0xd9789a,water:0x7a3f86,shallow:0xff9f7c,light:0xffc58a,li:2.9,amb:0xd9a6ff,ai:1.35,star:.15},
 {name:'Firefly Night',top:0x0b1240,mid:0x274a9c,low:0x57b6c9,sun:0xdff4ff,fog:0x2f6a94,leaf:0x1f8f86,leaf2:0x274b9a,far:0x2b5c96,water:0x0a2358,shallow:0x2aa9b8,light:0xb8dcff,li:2.1,amb:0x6fa0ff,ai:1.7,star:1},
 {name:'Blossom Mist',top:0x7fb7ff,mid:0xffc9de,low:0xfff0f0,sun:0xffffff,fog:0xffd5e2,leaf:0xf07fae,leaf2:0x8a74d6,far:0xe7a9d4,water:0x5a78c9,shallow:0xffb7d3,light:0xfff0f2,li:2.6,amb:0xffd9f2,ai:1.6,star:0},
 {name:'Glow Grotto',top:0x140a33,mid:0x5a1f8f,low:0x18c7a4,sun:0xa8ffe0,fog:0x35307f,leaf:0x7b3fd0,leaf2:0x137f8d,far:0x49309a,water:0x150f4a,shallow:0x1fd6b0,light:0xc9b8ff,li:2.1,amb:0x8f7bff,ai:1.8,star:.7},
];
export const FROGS=[
 {id:'lick',name:'Lick',cost:0,body:0x5fd23c,belly:0xf4ffc9,spot:0x2f9e33,tongue:0xff5b86,hat:''},
 {id:'berry',name:'Berry',cost:100,body:0x3f8cff,belly:0xe2f3ff,spot:0x1b4fc2,tongue:0xff7aa8,hat:'leaf'},
 {id:'mango',name:'Mango',cost:250,body:0xffa51f,belly:0xfff3cf,spot:0xe2592a,tongue:0xff4f6d,hat:'shades'},
 {id:'bubble',name:'Bubblegum',cost:450,body:0xff86c0,belly:0xfff0f7,spot:0xe0489a,tongue:0x8b5bff,hat:'bow'},
 {id:'beat',name:'DJ Ribbit',cost:700,body:0x7d5cff,belly:0xeae2ff,spot:0x4a2fd0,tongue:0x3fe0c0,hat:'phones'},
 {id:'wiz',name:'Merlily',cost:1000,body:0x25c9a5,belly:0xe5fff4,spot:0x0f7f86,tongue:0xffb02e,hat:'wizard'},
 {id:'astro',name:'Astro',cost:1500,body:0xeef4ff,belly:0xffffff,spot:0x8fb0d8,tongue:0xff5b86,hat:'astro'},
 {id:'king',name:'King Croak',cost:2500,body:0xffc928,belly:0xfffbe0,spot:0xe08a00,tongue:0xe0314f,hat:'crown'},
];
export const MISSIONS=[
 ['dist',n=>300+n*250,'Travel {n} m in one run'],
 ['pops',n=>20+n*20,'Eat {n} flies in one run'],
 ['perfects',n=>5+n*5,'Do {n} golden jumps in one run'],
 ['bestFlow',n=>5+n*3,'Reach a golden streak of {n}'],
 ['feverN',n=>1+n,'Super Slurps in one run: {n}'],
 ['score',n=>1000+n*1500,'Score {n} in one run'],
 ['loops',n=>1+Math.floor(n/2),'Full loops in one run: {n}'],
];
