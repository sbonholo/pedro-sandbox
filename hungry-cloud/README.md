# Hungry Tornado (was Hungry Cloud)

You are a tornado. Everything inside your circle gets sucked up, and every thing makes the circle bigger. Swallow smaller tornadoes, run from bigger ones.

Play: https://claude.ai/artifact/DLsu1kp64gyCJt2eeSgPNw or open `index.html` (one file, works offline against bots).

- Maps: City, Beach, Ocean. Ten sizes; at size 10 you eat the ground. A match ends when the map is gone or after 5 minutes.
- Six tornadoes per match. Real people take the seats first, bots fill the rest.
- Controls: drag anywhere, or arrow keys / WASD. Gust (Shift) moves fast. Lightning (Space) eats things one size too big.
- Stars: 1st place 3, 2nd or 3rd place 2, otherwise 1. Stars unlock looks. Stars, best scores, look and name are saved on the device.

## Files
- `src/main.js` the game: growth is `FRAC`, match length `LIMIT`, players `PLAYERS`, bot thinking is `brain()`
- `src/tornado.js` how a tornado and its circle look; `src/net.js` real people (Artifact `room`)
- `src/models.js` every 3D thing, with the size (`t`) needed to eat it; `src/world.js` the three maps
- `src/materials.js` water and lighting; `src/audio.js` sounds and music

Build: `npm install && node build.mjs` writes `index.html`, `dist/page.html` (for the Artifact, capabilities `room` and `ui`) and `dist/test.html`.
