# Pedro · Runaway Rails

Play: https://claude.ai/artifact/ByPhqceTW1zVz9uSttSvRs

3D train roof runner: three lanes, jump gaps, duck bars and tunnels, grab gold, reach the engine before the bridge timer ends.

## Controls
Swipe left/right/up/down (arrow keys on a computer). Tap also jumps.

## Build
`npm install`, then `node build.mjs`. It writes `dist/page.html` (the artifact page) and `index.html` (the complete standalone page). Three.js 0.170 and the fonts are bundled in, so nothing loads from a CDN while playing.

`kit.js` and `kit.css` are the small shared engine (menus, pause, saving, sound, particles, sky, water) that the five games made on 29 Dec 2026 each carry their own copy of.

No paid credits were used.
