# Hungry Cloud

Fly a little cloud that eats everything it can fit. The more it eats, the bigger it gets, until it eats the ground too.

Play: https://claude.ai/artifact/DLsu1kp64gyCJt2eeSgPNw or open `index.html` (one file, works offline).

- Maps: City, Beach, Ocean. Ten sizes. Stars for finishing fast. Seven cloud looks to unlock.
- Controls: drag anywhere, or arrow keys / WASD. Gust (Shift) flies fast. Lightning (Space) eats things one size too big.
- Progress and the game in play are saved on the device.

## Files
- `src/models.js` every 3D thing, with the size (`t`) the cloud needs to eat it
- `src/world.js` the three maps
- `src/main.js` the game; growing speed is `FRAC`, star times are `STAR_T`
- `src/materials.js` water, cloud and lighting; `src/audio.js` sounds and music

Build: `npm install && node build.mjs` writes `index.html` (and `dist/page.html` for the Artifact).
