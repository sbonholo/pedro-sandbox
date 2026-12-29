# Pedro · Last Petal

Play: https://claude.ai/artifact/DLs37Zue91Cb2mk6L3uRtY

3D samurai duels: tap to block when the gold ring closes, then strike once; six rivals with different tricks.

## Controls
Tap (or Space) to block, tap again to strike.

## Build
`npm install`, then `node build.mjs`. It writes `dist/page.html` (the artifact page) and `index.html` (the complete standalone page). Three.js 0.170 and the fonts are bundled in, so nothing loads from a CDN while playing.

`kit.js` and `kit.css` are the small shared engine (menus, pause, saving, sound, particles, sky, water) that the five games made on 29 Dec 2026 each carry their own copy of.

No paid credits were used.
