// Story text, items, collectibles, achievements and difficulty numbers. All fictional.
export const DIFFS = [
  { id: 'explorer', name: 'Explorer', blurb: 'Relaxed guards, gentler puzzles, no escape timer.', detect: 0.55, range: 0.8, guards: 3, timer: 0, failOnCaught: false, cones: true, mult: 0.8 },
  { id: 'thief', name: 'Thief', blurb: 'The intended experience.', detect: 1, range: 1, guards: 4, timer: 150, failOnCaught: false, cones: true, mult: 1 },
  { id: 'mastermind', name: 'Mastermind', blurb: 'Sharp guards, harder puzzles, caught once and it is over.', detect: 1.5, range: 1.15, guards: 5, timer: 110, failOnCaught: true, cones: false, mult: 1.5 },
];

export const ITEMS = {
  sun: { name: 'Sun Medallion', desc: 'A heavy gold disc stamped with a sun. One of the two seals of the History Wing gate.', kind: 'medal', sym: 'sun' },
  moon: { name: 'Moon Medallion', desc: 'A silvered disc stamped with a crescent. One of the two seals of the History Wing gate.', kind: 'medal', sym: 'moon' },
  crank: { name: 'Brass Crank', desc: 'A hand crank with a square socket. It fits a winch somewhere in the History Wing.', kind: 'crank' },
  starKey: { name: 'Star Key', desc: 'A long key whose bow is a five-pointed star. The Cartographers used it for their most private doors.', kind: 'key' },
  plate: { name: 'Constellation Plate', desc: 'A bronze plate engraved with three rings. Each ring names the sign that must stand at the top of the vault seal.', kind: 'plate' },
  astrolabe: { name: 'The Meridian Astrolabe', desc: 'The lost heart of the Cartographers\' Circle. Its rings still turn by themselves.', kind: 'astrolabe' },
  emerald: { name: 'The Lark Emerald', desc: 'A flawless green stone the size of a robin\'s egg. Optional, and very well watched.', kind: 'gem', color: 0x1fbf6a },
  ring: { name: 'Cartographer\'s Ring', desc: 'A signet ring from the Founder\'s hidden cabinet, engraved with a compass rose and the letters C.C.', kind: 'ring' },
  coins: { name: 'Distraction Coins', desc: 'Throw one to make a noise. Guards walk over to look.', kind: 'coin' },
};

export const SIGILS = [
  { id: 'sg1', where: 'Grand Entrance Hall' }, { id: 'sg2', where: 'Hall of Ancient Sculpture' }, { id: 'sg3', where: 'The Passage North' },
  { id: 'sg4', where: 'History Wing' }, { id: 'sg5', where: 'Chamber of Chimes' }, { id: 'sg6', where: 'Luxury Collection' },
];

export const QUEENS = [
  { name: 'Queen Isolde the Bright', gown: '#8c1c2c' }, { name: 'Queen Maren of the Tides', gown: '#1d4f7a' }, { name: 'Queen Odalys the Just', gown: '#2c6a3c' },
  { name: 'Queen Sabeth the Younger', gown: '#6a3a86' }, { name: 'Queen Liora Goldenhand', gown: '#a8791c' }, { name: 'Queen Verane the Silent', gown: '#3c3c46' },
];
export const SYMBOL_NAMES = { sun: 'Sun', moon: 'Moon', star: 'Star', key: 'Key', wave: 'Wave', crown: 'Crown' };

export const DOCS = {
  brief: { title: 'Juno\'s Briefing', body: `Wren,\n\nThe Meridian Museum closed three hours ago. Somewhere under its dome is the Meridian Astrolabe, taken from the Cartographers' Circle a century back. Our client wants it home.\n\nThe History Wing gate is sealed with two medallions, a Sun and a Moon. The night staff hid them inside the exhibits years ago and nobody remembers the tricks. You will.\n\nGuards patrol with torches. Stay out of their light, crouch behind the display cases, and walk softly: running is loud. If one gets curious, a thrown coin sends him somewhere else.\n\nI'm on the radio the whole way.\n\nJuno` },
  directory: { title: 'Museum Directory', body: `THE MERIDIAN MUSEUM\n\nWEST: Hall of Ancient Sculpture\nEAST: Royal Art Gallery\nNORTH: History Wing (gate sealed after hours)\n  History Wing, west door: Puzzle Chambers of the Circle\n  History Wing, east door: Luxury Collection\n  History Wing, north: Chamber of the Meridian\n\nYour map has been filled in. Open it at any time.` },
  brochure: { title: 'Visitor Leaflet', body: `Highlights of tonight's galleries\n\nHall of Ancient Sculpture. Four muses once watched over the Sleeping Lion. A careless restoration left them looking every which way.\n\nRoyal Art Gallery. Four queens of Meridian hang side by side. Do also see the great seascape, "The Passage North". Staff note: it hangs crooked no matter how often we straighten it. Please do not touch.\n\nFounder's bust. Our founder, A. Meridian, was said to "always keep one eye on his cabinet". Nobody has ever found a cabinet.` },
  lion: { title: 'Plaque: The Sleeping Lion', body: `"Four muses kept watch over the sleeping lion, each lifting her lamp toward him.\n\nWhen all four watch him again, the lion gives up what he guards."\n\nTurn each muse on her pedestal until her lamp points at the lion.` },
  lockbox: { title: 'The Queens\' Coffer', body: `Engraved on the lid:\n\n"Four queens, from the first crowned to the last.\nShow their signs in the order they reigned, left to right, then pull the lever."\n\nEach queen's sign is painted in the corner of her portrait. Their plaques give the years.` },
  letter: { title: 'The Archivist\'s Letter', body: `To my successor,\n\nThe winch for the Circle's chambers has no handle because I removed it. Children kept turning it.\n\nI hid the crank in my drawer cabinet. I will not write down which drawer. Look at the old Carta Meridiana on the west wall instead: I marked the numeral where the river meets the sea.\n\nThe other drawers squeak terribly. The guards always come to look.\n\nH.` },
  mirrors: { title: 'Carved Above the Door', body: `THE CHAMBER OF LIGHT\n\n"Light travels straight until a mirror turns it.\nGuide the lantern's beam into the crystal eye and the way will open."\n\nEach mirror turns a quarter when you touch it. Stone pillars stop the beam.` },
  chimes: { title: 'Carved Above the Door', body: `THE CHAMBER OF CHIMES\n\n"Wind the songbird and listen.\nPlay back what it sang, bell for bell, three times, each song longer than the last."\n\nIf you miss a note, wind the songbird again to hear the song once more.` },
  cabinetNote: { title: 'A Letter in the Hidden Cabinet', body: `Meridian,\n\nThe Circle is finished. We agreed to break the star map and scatter it so no single one of us could sell the route.\n\nYou keep the Astrolabe. The lens went north to the Glass Observatory. The last piece I will not name even here.\n\nIf anyone ever sets the Astrolabe on its plate again, the rings will point to the next place. Hide it well.\n\nYour friend,\nT. Larkspur` },
  passage: { title: 'Chalked on the Passage Wall', body: `THE PASSAGE NORTH\n\nA private corridor of the Cartographers' Circle. The sketches pinned here are fragments of one star map, cut apart on purpose.\n\nThe far end opens behind a bookcase in the Luxury Collection.` },
  vault: { title: 'The Seal of the Meridian', body: `Three rings, six signs on each.\n\nThe seal wakes only when the Star Key is turned in the right-hand post and the Constellation Plate is set in the left.\n\nThen turn each ring until the sign named on the plate stands under the arrow at the top.` },
  ending: { title: 'Inside the Astrolabe', body: `Back in the van, Juno sets the Astrolabe on the Constellation Plate.\n\nThe rings turn by themselves and stop. A hairline of light falls across the engraved map and rests on one small glass dome, far to the north.\n\n"The Glass Observatory," Juno says. "Larkspur's letter was right. The map was cut in three, and we're holding the first piece."\n\nShe starts the engine.\n\n"Get some sleep, Wren. We're not finished."` },
};

export const ACHIEVEMENTS = {
  first: { name: 'First Recovery', desc: 'Complete The Meridian Museum.' },
  ghost: { name: 'Ghost', desc: 'Finish without ever being fully spotted.' },
  swift: { name: 'Swift', desc: 'Finish in under 15 minutes.' },
  collector: { name: 'Collector', desc: 'Find all six Cartographer\'s Sigils.' },
  passage: { name: 'The Passage North', desc: 'Find the corridor behind the crooked seascape.' },
  cabinet: { name: 'One Eye on His Cabinet', desc: 'Find the Founder\'s hidden cabinet.' },
  emerald: { name: 'Light Fingers', desc: 'Take the Lark Emerald while the watch light looks away.' },
  nocoin: { name: 'Empty Pockets', desc: 'Finish without throwing a coin.' },
  mastermind: { name: 'Mastermind', desc: 'Finish on Mastermind difficulty.' },
  srank: { name: 'The Perfect Heist', desc: 'Earn an S rank.' },
};

export const ROOM_THEMES = { wall: ['Midnight Blue', 'Gallery Red', 'Slate'], mood: ['Warm Gallery', 'Moonlit', 'Gold Hour'], floor: ['Dark Oak', 'White Marble', 'Green Marble'] };
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
