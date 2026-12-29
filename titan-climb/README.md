# Pedro · Titan Climb

Play: https://claude.ai/artifact/1BgnnrjGHpph6BNkaST26C

3D giant climbing: climb a walking titan, hold still when it shakes, dodge its hand and rocks, stab four glowing weak spots.

## Controls
Drag to climb (arrow keys on a computer). Hold still on a crystal to stab it. Rest on moss.

## Build
`npm install`, then `node build.mjs`. It writes `dist/page.html` (the artifact page) and `index.html` (the complete standalone page). Three.js 0.170 and the fonts are bundled in, so nothing loads from a CDN while playing.

`kit.js` and `kit.css` are the small shared engine (menus, pause, saving, sound, particles, sky, water) that the five games made on 29 Dec 2026 each carry their own copy of.

No paid credits were used.
