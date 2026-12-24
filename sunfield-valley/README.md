# Sunfield Valley

Pedro's 3D open-world farming simulator. You move a free camera and tap things; there is no walking character. Runs in the browser on Three.js 0.170. No build step.

**Run it on a computer:** in this folder run `python3 -m http.server`, then open http://localhost:8000

## Files

| File | What it does |
|---|---|
| `index.html` | Page, styles, buttons |
| `src/main.js` | Start, free camera, tapping things, weather, drawing loop, automatic picture size |
| `src/game.js` | Farm rules: money, levels, crops, buildings, orders, goals, what a tap does, saving |
| `src/animals.js` | The nine animals: prices, needs, choices and movement |
| `src/drive.js` | Driving the tractor |
| `src/world.js` | Land shape, roads, river, water, sky, time of day |
| `src/flora.js` | Grass, flowers, trees, rocks, crops |
| `src/buildings.js` | Buildings, tractor, machines, items, and their prices |
| `src/kit.js` | Modelling kit used by buildings and crops |
| `src/textures.js` | All textures, painted by code |
| `src/gfx.js` | Graphics levels, final picture, particles, rain, birds |
| `src/creatures.js`, `src/creatures-data.js` | Animal and farmer models (data is made by the tool below) |
| `src/audio.js` | All sounds and music, made by code |
| `src/input.js`, `src/ui.js` | Controls and menus |
| `src/tutorial.js`, `src/tutorial-kit.js` | The three-step tutorial a new player sees (replay: Menu, How to play) |
| `tools/bake.mjs` | Sculpts the animals and farmer. Needs `npm i meshoptimizer@0.22.0`, then `node tools/bake.mjs` |

## Easy things to change

- Animal prices and speed: top of `src/animals.js`
- Crop prices and growing time: `CROPS` in `src/flora.js` (1 day = 10 minutes)
- Building prices: `BUILD` in `src/buildings.js`
- Goals: `GOALS` in `src/game.js`

Three.js is MIT. The fonts Zilla Slab and Figtree are SIL OFL. Licences are in `vendor/`.
