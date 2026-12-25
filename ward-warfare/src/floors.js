// The map: where the rooms are, what they are called and how the place looks.
// level.js builds the building from this. Each letter in `map` is one room, a dot is hallway.
export const FLOORS=[null,
{name:'Blackwood Clinic',seed:5150,exit:'stairs',
 map:['AAABBBCCCDDDEEE','.FFFGGG.HHHIII.','.JJJKKK.LLLMMM.','NNNOOOPPPQQQRRR'],
 names:{A:'Room 1',B:'Room 2',C:'Lobby',D:'Room 3',E:'Security',F:'Nurses',G:'Room 4',H:'Pharmacy',I:'Washroom',J:'Surgery',K:'Room 5',L:'Kitchen',M:'Room 6',N:'Storage',O:'Cold Room',P:'Playroom',Q:'Workshop',R:'Generator'},
 look:{wall:'#ffffff',floor:'#ffffff',ceil:'#ffffff',lamp:'#f1efe0',fog:'#06090b',amb:[.02,.024,.03]}}];
