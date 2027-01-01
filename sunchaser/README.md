# Sunchaser

Ride sand dunes, fly with a wing, outrun the sunset. 3D (Three.js 0.170), no outside downloads.

Play: https://claude.ai/artifact/N11cNMYGADYzMa3Ri7M1Ae

- `index.html`: the finished game, one file
- `src/core.js`: game rules (speed, dunes, things on the track). Change difficulty here: `pace`
- `src/gfx.js`: graphics, the five lands (`WORLDS`), rider, whale
- `src/audio.js`: sounds and music
- `src/main.js`: menus, boards, upgrades, missions, controls
- `src/page.html`: screens and styles

Build: `npm install`, then `node build.mjs` (makes `index.html` and `dist/artifact.html`).
Test the difficulty with robot riders: `node sim.mjs`
