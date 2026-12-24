/* Pixel-art flags, 24 by 16, one for each country of the works. */
import {art} from './px.js';
const R='#d8232f',W='#ffffff',K='#1b1b1f',B='#1f3f94',G='#1c8a45',Y='#ffcf2e',S='#7cb9e8';
const h3=(a,b,c)=>({r})=>{r(0,0,24,5,a);r(0,5,24,6,b);r(0,11,24,5,c)},v3=(a,b,c)=>({r})=>{r(0,0,8,16,a);r(8,0,8,16,b);r(16,0,8,16,c)},
/* small drawings from rows of text, one letter for each colour */
 dot=(q,x,y,rows,c)=>rows.forEach((s,j)=>[...s].forEach((k,i)=>c[k]&&q.p(x+i,y+j,c[k]))),
 STAR=['..#..','#####','.###.','.#.#.'],
 jack=(q,w,h)=>{const n=h>8;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x+.5)/w,v=(y+.5)/h,a=Math.min(Math.abs(u-v),Math.abs(u+v-1)),cx=Math.abs(x+.5-w/2),cy=Math.abs(y+.5-h/2);q.p(x,y,cx<(n?2:1)||cy<(n?2:1)?R:cx<(n?3:2)||cy<(n?3:2)?W:a<(n?.05:0)?R:a<.14?W:B)}};
const F={
 Egypt:q=>{h3(R,W,K)(q);dot(q,9,5,['.#..#.','######','.####.','..##..','.#..#.'],{'#':'#c8952b'})},
 Brazil:q=>{q.r(0,0,24,16,'#159a49');for(let y=0;y<16;y++)for(let x=0;x<24;x++)if(Math.abs(x-11.5)/10.4+Math.abs(y-7.5)/6.6<=1)q.p(x,y,'#ffd92e');q.d(11.5,7.5,3.7,'#1d3f9b');dot(q,8,6,['###.....','...###..','......##'],{'#':W})},
 USA:q=>{for(let y=0;y<16;y++)q.r(0,y,24,1,(y*7/16|0)%2?W:R);q.r(0,0,11,9,B);for(let y=1;y<9;y+=2)for(let x=1+(y>>1)%2;x<11;x+=2)q.p(x,y,W)},
 Japan:q=>{q.r(0,0,24,16,W);q.d(11.5,7.5,4.6,'#d0202f')},
 France:v3('#23429c',W,R),
 Mexico:q=>{v3('#16804a',W,R)(q);dot(q,9,5,['..##..','.####.','##.##.','.gggg.','..gg..'],{'#':'#8a5a2b',g:'#4f9a4a'})},
 Germany:h3(K,R,Y),
 India:q=>{h3('#ff9a33',W,G)(q);dot(q,9,5,['.####.','#.##.#','##..##','##..##','#.##.#','.####.'],{'#':'#24409a'})},
 Netherlands:h3('#c0272d',W,'#25478f'),
 England:q=>jack(q,24,16),
 Italy:v3('#12934a',W,R),
 Canada:q=>{q.r(0,0,24,16,W);q.r(0,0,6,16,R);q.r(18,0,6,16,R);dot(q,7,3,['....##....','.#.####.#.','.########.','##########','.########.','..######..','..######..','....##....','....##....'],{'#':R})},
 China:q=>{q.r(0,0,24,16,'#de2918');dot(q,2,2,['..#..','.###.','#####','.###.','##.##'],{'#':Y});for(const[x,y]of[[9,1],[11,3],[11,6],[9,8]]){q.p(x,y,Y);q.p(x+1,y,Y)}},
 Chile:q=>{q.r(0,0,24,8,W);q.r(0,8,24,8,R);q.r(0,0,8,8,B);dot(q,1,2,STAR,{'#':W})},
 Greece:q=>{const b='#1d63b8';for(let y=0;y<16;y++)q.r(0,y,24,1,(y*9/16|0)%2?W:b);q.r(0,0,9,9,b);q.r(3,0,2,9,W);q.r(0,3,9,2,W)},
 Cambodia:q=>{q.r(0,0,24,16,'#1b3f97');q.r(0,4,24,8,R);dot(q,7,5,['....##....','.#..##..#.','.##.##.##.','##########','##########'],{'#':W})},
 Mali:v3('#16a34a','#ffd62e',R),
 Hungary:h3('#cf2b3a',W,'#3c7a4c'),
 'Vatican City':q=>{q.r(0,0,12,16,'#ffdf2e');q.r(12,0,12,16,W);dot(q,15,4,['.yyyy.','..yy..','a....b','.a..b.','..ab..','..ba..','.b..a.','bb..aa'],{y:'#d9a520',a:'#a9adb3',b:'#d9a520'})},
 Thailand:q=>{q.r(0,0,24,16,R);q.r(0,3,24,10,W);q.r(0,5,24,6,'#2b2f6b')},
 Argentina:q=>{h3(S,W,S)(q);q.d(11.5,7.5,2.2,'#f5b52e');for(const[x,y]of[[9,5],[14,5],[9,10],[14,10]])q.p(x,y,'#f5b52e')},
 Taiwan:q=>{q.r(0,0,24,16,'#e0202c');q.r(0,0,12,8,'#1c2f8f');q.d(5.5,3.5,1.9,W);for(const[x,y]of[[5,0],[6,7],[2,3],[9,4],[3,1],[8,1],[3,6],[8,6]])q.p(x,y,W)},
 Russia:h3(W,'#2348a6',R),
 Turkey:q=>{q.r(0,0,24,16,'#e01b2b');q.d(8.5,7.5,4.3,W);q.d(10,7.5,3.4,'#e01b2b');dot(q,13,6,['..#.','###.','.###','..#.'],{'#':W})},
 Australia:q=>{q.r(0,0,24,16,'#1c2f7c');jack(q,12,8);dot(q,4,10,STAR,{'#':W});for(const[x,y]of[[17,2],[14,6],[20,5],[17,12],[19,8]]){q.p(x,y,W);if(y!==8){q.p(x+1,y,W);q.p(x,y+1,W);q.p(x+1,y+1,W)}}},
 Singapore:q=>{q.r(0,0,24,8,'#e3263a');q.r(0,8,24,8,W);q.d(5,3.6,2.9,W);q.d(6.4,3.6,2.5,'#e3263a');for(const[x,y]of[[8,1],[6,3],[10,3],[7,5],[9,5]])q.p(x,y,W)},
 Portugal:q=>{q.r(0,0,10,16,'#11734a');q.r(10,0,14,16,'#e0231f');q.d(9.5,7.5,3.7,'#ffd62e');dot(q,8,5,['####','#ww#','#ww#','#ww#','.##.'],{'#':'#c9202a',w:W})},
 Romania:v3('#1d3f9b','#ffd62e',R),
 Iceland:q=>{q.r(0,0,24,16,'#1b4fa3');q.r(6,0,4,16,W);q.r(0,6,24,4,W);q.r(7,0,2,16,R);q.r(0,7,24,2,R)},
 Belgium:v3(K,'#ffd62e','#e8303c'),
 'United Arab Emirates':q=>{h3('#12823f',W,K)(q);q.r(0,0,6,16,R)},
 Guatemala:q=>{v3('#54a5dd',W,'#54a5dd')(q);dot(q,9,5,['..g...','#.gg.#','#.ww.#','#.gg.#','.####.'],{'#':'#4f9a4a',g:'#2f8f5a',w:'#e8d9a8'})},
 Spain:q=>{q.r(0,0,24,16,'#c8202a');q.r(0,4,24,8,'#ffc62e');dot(q,5,5,['.yyy.','#rrw#','#wrr#','#rwr#','..r..'],{y:'#b0701a',r:'#c8202a',w:W,'#':'#d8d8d8'})},
 Jordan:q=>{h3(K,W,'#12823f')(q);for(let y=0;y<16;y++)q.r(0,y,Math.round(12-Math.abs(y-7.5)*1.5),1,R);dot(q,2,6,['.#.','###','###','.#.'],{'#':W})},
 Malaysia:q=>{for(let y=0;y<16;y++)q.r(0,y,24,1,(y>>1)%2?W:'#d8202c');q.r(0,0,12,8,'#182b7a');q.d(4.2,3.5,2.9,Y);q.d(5.3,3.5,2.3,'#182b7a');dot(q,7,2,['.#.','###','###','.#.'],{'#':Y})}
};
F.UK=F['United Kingdom']=F.England;F.Tibet=F.China;F['United States']=F.USA;F.UAE=F['United Arab Emirates'];F.Holland=F.Netherlands;F['The Netherlands']=F.Netherlands;
export const FLAGS=F,made={};
/* the flag as a background picture, drawn the first time it is needed */
export const flag=n=>{const f=F[n];if(!f)return'';return made[n]??=`url("data:image/svg+xml,${encodeURIComponent(art(24,16,f,null).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16" '))}")`};
