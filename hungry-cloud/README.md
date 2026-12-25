# Hungry Tornado (was Hungry Cloud)

You are a tornado. Everything inside your circle gets sucked up, and every thing makes the circle bigger. Swallow smaller tornadoes, run from bigger ones.

Play: https://claude.ai/artifact/DLsu1kp64gyCJt2eeSgPNw or open `index.html` (one file, works offline against bots).

- Maps: City, Beach, Ocean. Ten sizes; at size 10 you eat the ground. A match ends when the map is gone or after 5 minutes.
- Maps are 324 x 324 (18 x 18 ground tiles) with a city, coast or sea around them to the horizon.
- Power-ups in light beams: Giant circle, Super speed, Lightning. Only you see yours. The storm grows as the map disappears.
- Eight tornadoes per match. Real people take the seats first, bots fill the rest.
- The one rule: what is bigger than your circle can not be eaten, not even with Lightning. `fits` in `src/world.js` measures every thing against the circle.
- The tornado has a cute face and glides straight through things that are still too big, like the black hole games; nothing blocks it. The look Real wind has no face.
- Controls: drag anywhere, or arrow keys / WASD. Gust (Shift) moves fast. Lightning (Space) eats everything far around you that fits.
- Stars: 1st place 3, 2nd or 3rd place 2, otherwise 1. Stars unlock looks. Stars, best scores, look and name are saved on the device.

## Files
- `src/main.js` the game: growth is `FRAC`, match length `LIMIT`, players `PLAYERS`, bot thinking is `brain()`
- `src/tornado.js` how a tornado and its circle look; `src/net.js` real people (Artifact `room`)
- `src/models.js` every 3D thing, with the size (`t`) needed to eat it; `src/world.js` the three maps
- `src/materials.js` surfaces (brick, asphalt, leaves, glass...) and water, all from one noise picture; `src/audio.js` sounds and music

Build: `npm install && node build.mjs` writes `index.html`, `dist/page.html` (for the Artifact, capabilities `room` and `ui`) and `dist/test.html`.
