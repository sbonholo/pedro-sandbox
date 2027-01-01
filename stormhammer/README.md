# Stormhammer

Pedro's 3D hammer game. Throw the hammer, call it back, smash monsters twice.

Play: https://claude.ai/artifact/4h4nryyVEAY3HdYo7PZygU

- `index.html`: the whole game in one file. Open it to play.
- `src/data.js`: numbers, hammers, upgrades, power cards. Change the game here first.
- `src/main.js`: rules, controls, menus. `src/rig.js`: how everyone moves. `src/gfx.js`: light, sky, effects, the four lands. `src/audio.js`: sound made in code.
- `tools/sculpt.mjs`: sculpts every 3D model. `tools/ground.py`: paints the floor. Run both with `npm run art`.
- Build: `npm install`, `npm run build`. `dist/page.html` is the version for the Claude page.
