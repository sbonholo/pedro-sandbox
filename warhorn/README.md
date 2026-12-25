# Warhorn

Pedro's realistic 3D medieval battle game. Open `index.html` to play (it works offline).

- Build: `npm i`, then `node build.mjs` (writes `dist/index.html` and `dist/warhorn.html`).
- `src/rig.js` animation, riding and falls. `src/game.js` soldiers, archers, riders, orders. `src/world.js` ground, sky, trees, castle. `src/main.js` camp, battles, controls. `src/audio.js` sounds.
- `tools/` makes the models and motion in `assets/` (Python). They need the free source files below in `ext/`.

## Free sources
- Ground and rock photos: ambientCG Ground037 and Rock023 (CC0), through the Terrain3D demo.
- Human body: MakeHuman base mesh (CC0).
- Motion: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
