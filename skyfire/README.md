# Pedro · Skyfire

Play: https://claude.ai/artifact/RnPH3nHr856yxHkVthf55C

3D dragon flying: dive for speed, skim the water, eat embers to grow, burn pirate airships.

## Controls
Drag to fly (arrow keys on a computer). Fire is automatic when an airship is lined up.

## Build
`npm install`, then `node build.mjs`. It writes `dist/page.html` (the artifact page) and `index.html` (the complete standalone page). Three.js 0.170 and the fonts are bundled in, so nothing loads from a CDN while playing.

`kit.js` and `kit.css` are the small shared engine (menus, pause, saving, sound, particles, sky, water) that the five games made on 29 Dec 2026 each carry their own copy of.

No paid credits were used.
