# Knockfall

Pedro's platform fighting game. Smash everyone off the island.

- `index.html`: the whole game in one file. Open it to play.
- `src/`: code.
  - `data.js`: fighters, attack numbers, lands, the 48 adventure fights, bosses. Change numbers here first.
  - `rig.js`: how fighters move. Every attack is two poses: drawn back, and the hit.
  - `fight.js`: running, jumping, hitting, knockback, the computer's brain, the camera.
  - `spec.js`: special moves and ultimates. `boss.js`: bosses and how each kind of fight starts and ends.
  - `draw.js`: drawing. `ui.js`: saving, controls, menus. `audio.js`: sounds and music, made live. `gfx.js`: picture loading, from Sky Archer.
- `art/`: pictures. `cast.webp` (eleven fighters, their weapons and the hats) and `st_*.webp` (the islands) were made for this game with `render/`. The rest come from Sky Archer.
- Build: `npm i esbuild && mkdir -p out && node build.mjs`, then copy `out/index.html` here. `out/page.html` is the version for the Claude artifact.
- Make the pictures again: `npm i three playwright-core`, then `node render/run.mjs && python3 render/pack.py` for fighters, `node render/isle.mjs && python3 render/stpack.py` for islands.
