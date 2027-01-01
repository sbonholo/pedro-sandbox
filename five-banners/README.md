# Five Banners

Pedro's siege battle game. Five leaders, each with a company of warriors, hold a castle wall against a horde.

- Rowan and the Archers stand on the wall. Order: Volley.
- Elara and the Shield Guard hold the line. Order: Shield Wall.
- Bjorn and the Berserkers. Order: Charge.
- Kage and the Shadows. Order: Ambush.
- Merrin and the Mages. Order: Storm.

Tap a banner to give its order. Tap a foe and the archers aim at it. Tap a ladder to push it down. Break the battering ram before it reaches the gate. Between battles, upgrade the warriors and the leader of each banner, and the gate.

## Files
- `index.html`: the whole game in one file. Open it to play.
- `src/data.js`: the five banners, their looks, the six lands, foes and bosses. Change names and numbers here first.
- `src/game.js`: the battle. `TU` near the top sets how hard the game is.
- `src/view.js`: drawing, buttons and screens.
- `src/gfx.js`, `src/shared.js`, `src/audio.js`: come from Sky Archer and Warcamp (picture loading, the fighters' moves, sounds made live).
- `art/`: Sky Archer pictures, the wall, and `siege.webp` (the battering ram, made by `siege3d.py` with Warcamp's 3D renderer).

## Build
`npm i esbuild && node build.mjs`, then copy `out/index.html` here. `out/page.html` is the version for the Claude artifact.
To make the ram picture again: `python3 siege3d.py` (needs numpy and Pillow).

Save key in the browser: `pedro-five-banners-1`.
