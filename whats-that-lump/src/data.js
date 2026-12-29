export const WORLDS=[
 {n:'Bedtime',who:'Dad',cloth:'quilt',key:0,items:['popcorn','candy','duck','book','teddy','clock','guitar','suitcase'],labels:['popcorn','candy','ducks','books','teddies','clocks','guitars','suitcases'],
  sky:['#0b1030','#26306e','#5a4a9a'],day:['#8a5a4a','#ffb56b','#ffe2b0'],floor:'#3a2a4a',amb:'#7f8cff',sun:'#a9bcff',dust:'#ffe9a8',fold:'#2b3a86'},
 {n:'Picnic nap',who:'Grandma',cloth:'gingham',key:1,items:['grape','berry','cupcake','sandwich','soda','pie','melon','basket'],labels:['grapes','berries','cupcakes','sandwiches','sodas','pies','melons','baskets'],
  sky:['#1c4a6e','#3f8a8a','#a5cf7a'],day:['#4fc3f7','#b3ecff','#fff6c4'],floor:'#4b9440',amb:'#bfe6d0',sun:'#d9ecc4',dust:'#fff7a0',fold:'#c22b3a'},
 {n:'Party crash',who:'Chef',cloth:'party',key:2,items:['gumdrop','lolly','donut','hat','gift','drum','car','cake'],labels:['gumdrops','lollies','donuts','hats','gifts','drums','cars','cakes'],
  sky:['#2a0f45','#7a2a80','#ff7a8a'],day:['#ff7ab0','#ffc27a','#fff0c0'],floor:'#5a2358',amb:'#e6a8ff',sun:'#ffc4dc',dust:'#ff9fe0',fold:'#5b35c9'},
 {n:'Snow day',who:'Yeti',cloth:'snow',key:3,items:['snowball','carrot','mitten','penguin','snowman','sled','pine','igloo'],labels:['snowballs','carrots','mittens','penguins','snowmen','sleds','trees','igloos'],
  sky:['#071a3a','#14507a','#5fd0c0'],day:['#7fc8ff','#d8f0ff','#ffffff'],floor:'#8fb8d8',amb:'#9fd0ff',sun:'#c4e2ff',dust:'#ffffff',fold:'#a9cbe6'},
];
export const TIERS=[.22,.34,.5,.75,1.1,1.6,2.3,3], COUNT=[74,56,42,28,17,10,5,3], NOISE=[.9,1.3,5,3,4,14,9,10];
export const UPS=[
 {id:'big',n:'Big belly',d:'Start each night bigger',max:8},
 {id:'fast',n:'Quick paws',d:'Move faster',max:8},
 {id:'soft',n:'Soft steps',d:'Make less noise',max:8},
 {id:'time',n:'Long night',d:'More time before sunrise',max:6},
];
export const upCost=(id,l)=>Math.round((id==='time'?90:60)*Math.pow(1.55,l)/5)*5;
