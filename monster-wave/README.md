# Pedro · Monster Wave

Play: https://claude.ai/artifact/2rLVdFxwrZwqteWB3EpKJC

3D surfing: hold to climb, let go to drop and speed up, flip off the top, stay ahead of the crash while the wave grows.

## Controls
Hold (or Space) to climb and to flip in the air. Let go before landing.

## Build
`npm install`, then `node build.mjs`. It writes `dist/page.html` (the artifact page) and `index.html` (the complete standalone page). Three.js 0.170 and the fonts are bundled in, so nothing loads from a CDN while playing.

`kit.js` and `kit.css` are the small shared engine (menus, pause, saving, sound, particles, sky, water) that the five games made on 29 Dec 2026 each carry their own copy of.

No paid credits were used.
