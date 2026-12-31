# Bladeborn

Pedro's warrior game. Merge your sword. Lead your army.

- `index.html`: the whole game in one file. Open it to play.
- `src/`: code. `data.js` holds lands, foes, bosses, army units, rarities and upgrades. `game.js` is the battle, `game2.js` is drawing and menus.
- `art/`: pictures from Sky Archer, plus `swords.webp` (seven sword colours, made by `swords.py`) and `props.webp` (trees and grass, made by `props.py`).
- Build: `npm i esbuild && mkdir -p out && node build.mjs`, then copy `out/index.html` here. `out/page.html` is the version for the Claude artifact.
