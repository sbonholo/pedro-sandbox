# Starsling

You fly a tiny ship around a planet. Tap to let go and sling to the next planet. Do not let the pink rift catch you.

- Play: https://claude.ai/artifact/5joA96X1gmD8TaX9wo4xdC
- One button: tap, click or press the space bar.
- Hit the middle of a planet's ring for a PERFECT catch. Perfect catches in a row score more and push the rift back.
- Gold shards buy new ships. Missions pay extra shards.
- Six zones, each with its own planets and colours. Mines show up in zone 2, moving planets in zone 3.
- `index.html` is the whole game in one file. It works offline. Three.js 0.170 and the fonts are packed inside it.
- Numbers you can tune (zones, ship prices, missions, how big a perfect catch is): `src/data.js`. Rules and drawing: `src/main.js`. Planet, sky and rift pictures: `src/shaders.js`. Sounds: `src/audio.js`. Screens and style: `src/page.html`.
- Build: `npm install`, then `node build.mjs`.
- Tests: `node test/soak.mjs` (the autopilot plays many fast runs with the real rules), `node test/flows.mjs` (every button), `node test/browser.mjs` (plays on a phone-sized screen and saves pictures).
