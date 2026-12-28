export const G=42, FLOOR=-74;
export const UPS=[
 {id:'tail',name:'Strong tail',txt:'Swim faster, jump higher',max:12,c:60},
 {id:'splash',name:'Clean splash',txt:'More speed from good landings',max:8,c:50},
 {id:'kick',name:'Bouncy belly',txt:'Bounce higher off balloons',max:8,c:50},
 {id:'magnet',name:'Star magnet',txt:'Stars fly to you',max:6,c:40}];
export const cost=(u,l)=>Math.round(u.c*Math.pow(1.42,l)/5+.4)*5;
export const PLACES=[{h:45,n:'Seagull sky'},{h:110,n:'The clouds'},{h:220,n:'Jet stream'},{h:360,n:'Northern lights'},{h:600,n:'THE MOON',body:'moon'},{h:1000,n:'SATURN',body:'saturn'},{h:1350,n:'THE SUN',body:'sun'}];
export const SKINS=[
 {n:'Orca',c:0,back:'#1b2340',belly:'#ffffff',patch:'#ffffff',saddle:'#8d9cc4'},
 {n:'Dolphin',c:200,back:'#3d8fe0',belly:'#e8f7ff',saddle:'#62b1f5'},
 {n:'Beluga',c:450,back:'#e9f1fb',belly:'#ffffff',saddle:'#cfdcf0'},
 {n:'Narwhal',c:800,back:'#6b7fb8',belly:'#eef2ff',saddle:'#4e5f96',horn:1,spots:'#495a92'},
 {n:'Shark',c:1300,back:'#5f7686',belly:'#f4f8fa',saddle:'#516675',gills:1},
 {n:'Axolotl',c:2000,back:'#ff8fb4',belly:'#ffe3ec',saddle:'#ff7aa5',frills:'#e23b6d'},
 {n:'Koi',c:3000,back:'#ff6a2b',belly:'#fff4e6',saddle:'#ffffff',spots:'#ffffff'},
 {n:'Star whale',c:5000,back:'#2a1766',belly:'#8a5cff',saddle:'#4a2bb0',stars:1}];
export const GOALS=[
 ['height',50,'Jump 500 m high'],['flips',2,'Do 2 flips in one jump'],['perfect',3,'3 perfect landings in a row'],
 ['stars',60,'Get 60 stars in one run'],['bounce',3,'Bounce on 3 balloons in one run'],['height',110,'Reach the clouds'],
 ['flips',5,'Do 5 flips in one jump'],['dist',2500,'Swim 2,500 m in one run'],['perfect',6,'6 perfect landings in a row'],
 ['height',220,'Reach the jet stream'],['bounce',10,'Bounce on 10 balloons in one run'],['stars',200,'Get 200 stars in one run'],
 ['flips',10,'Do 10 flips in one jump'],['height',360,'Reach the northern lights'],['dist',8000,'Swim 8,000 m in one run'],
 ['perfect',10,'10 perfect landings in a row'],['height',600,'Touch the Moon'],['flips',16,'Do 16 flips in one jump'],
 ['stars',500,'Get 500 stars in one run'],['bounce',25,'Bounce on 25 balloons in one run'],['height',1000,'Touch Saturn'],['height',1350,'Touch the Sun']];
