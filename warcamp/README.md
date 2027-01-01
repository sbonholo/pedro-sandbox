# Warcamp

Pedro's base game. Tap a tent and a warrior comes out. Foes never stop coming. Break their portal to win the day.

- `index.html`: the whole game in one file. Open it to play.
- `src/`: `data.js` holds camps, looks, lands, foes and bosses. `game.js` is the battle. `view.js` is drawing, buttons and screens. `shared.js`, `gfx.js` and `audio.js` come from Bladeborn and Sky Archer.
- `art/`: Sky Archer pictures, plus tents and castles made by `render3d.py` (3D models drawn in Python), packed by `pack.py`.
- Build: `npm i esbuild && mkdir -p out && node build.mjs`, then copy `out/index.html` here. `out/page.html` is the version for the Claude artifact.

Version 2 (31 Dec 2026): sharp characters on every phone, three sword moves with smooth walking, three heroes, bats, golden foes, flying chests, quests, combos and a camera that leans in for big moments.

Version 3 (1 Jan 2027): a battle line that moves with the fight, stars and a pick of 1 from 3 boosts after each day (14 boosts, they last for the land), stronger waves, freezing taps.

Version 4 (1 Jan 2027): the lands, castles, tents, portal and title are 3D models drawn with Blender. `art3d/land.py` and `art3d/build.py` make the pictures (pip install bpy), `pack3d.py` packs them, then `node build.mjs`.
