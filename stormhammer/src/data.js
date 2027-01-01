// Numbers and names. Change the game here first.
export const FOES={
 grunt:{hp:3,sp:3.5,r:.62,s:.92,cost:1,gold:2,wind:.5,reach:1.9},
 skitter:{hp:1.6,sp:5.4,r:.45,s:1,cost:1,gold:1,wind:.4,reach:4.6},
 hexer:{hp:3,sp:2.8,r:.55,s:.95,cost:2,gold:3,wind:.6,reach:9},
 bulwark:{hp:7,sp:2.9,r:.75,s:1.08,cost:3,gold:5,wind:.7,reach:2},
 brute:{hp:20,sp:2.7,r:1.05,s:.78,cost:6,gold:10,wind:.8,reach:3.4},
 boss:{hp:130,sp:2.8,r:1.9,s:1.42,cost:0,gold:60,wind:1,reach:5}};
export const BOSS=['Old Boulder','Frostjaw','Cinder King','Void Titan'];
export const HAMS=[['storm','Old Thunder',0,'Lightning jumps to one more enemy',[.5,1.6,2.8]],['frost','Frostbite',300,'Hits slow enemies down',[.9,2,2.8]],['ember','Coalheart',800,'Hits set enemies on fire',[3.2,1,.2]],['void','Starwell',1600,'Pulls enemies in where it lands',[2,.6,3]],['sun','Sunbreaker',3000,'Every catch makes a blast',[3,2,.6]]];
export const UPS=[['pow','Strength','+12% damage',60],['hp','Armor','+1 heart every 2 levels',80],['spd','Boots','Run faster',60],['sto','Storm','Storm charges faster',70]];
// id, name, text, most levels, colour, picture
export const CARDS=[
 ['chain','Chain lightning','Lightning jumps to 1 more enemy',4,'#4fd2ff','M13 2 5 13h6l-2 9 9-12h-6z'],
 ['big','Giant hammer','Bigger hammer, +20% damage',4,'#ffb52e','M4 4h16v8H4zM10 12h4v10h-4z'],
 ['fast','Quick hands','Hammer flies 20% faster',3,'#8cf06a','M3 6h9l-2-3 8 6-8 6 2-3H3zM5 17h8v2H5z'],
 ['twin','Twin hammers','Throw 2 small side hammers',2,'#c69bff','M2 5h8v5H7v10H5V10H2zM14 5h8v5h-3v10h-2V10h-3z'],
 ['boom','Thunder landing','Hammer explodes where it lands',4,'#ff7a45','M12 1l2.5 6L21 5l-2 6 5 3-6 2 1 7-6-4-5 4 0-7-6-2 5-3-3-6 7 2z'],
 ['back','Lightning path','The way back hits much harder',4,'#5ff0e0','M20 6a9 9 0 1 0 1 9h-4a5 5 0 1 1-1-6l-3 3h9V3z'],
 ['rico','Bounce','Hammer bounces to another enemy',3,'#ffe14f','M2 20 8 6l5 12 4-9-3 .5L19 3l3 7-2.500-.7L13 24 8 12 5 20z'],
 ['dash','Spark dash','Dashing hurts enemies',3,'#4f9dff','M2 7h8v2H2zM1 12h9v2H1zM4 17h6v2H4zM12 5l10 7-10 7z'],
 ['orb','Storm orbs','Sparks circle around you',3,'#7fb6ff','M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM4 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM20 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'],
 ['crit','Lucky strike','15% chance of a triple hit',3,'#ff5f9a','M12 2l3 7 7 .6-5.400 4.700L18.300 22 12 18l-6.300 4 1.700-7.700L2 9.600 9 9z'],
 ['vamp','Life spark','Every 22 kills heal 1 heart',2,'#ff4d63','M12 21s-9-5.800-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.200-9 12-9 12z'],
 ['heart','Big heart','+1 heart and heal 2',5,'#ff4d63','M12 21s-9-5.800-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.200-9 12-9 12z'],
 ['hot','Hot catch','Perfect catches hit 40% harder',3,'#ffcf3f','M12 1c2 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 2-7 2 1 3 2 3 4 2-2 3-5 2-10z'],
 ['volt','Full charge','Storm charges 35% faster',3,'#62e3ff','M7 2h10v3h3v17H4V5h3zM13 7l-5 7h3l-1 6 6-8h-3z']];
