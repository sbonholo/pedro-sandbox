# Harvest Valley 3D

Pedro's 3D farming simulator. Three.js 0.170, no build step, no outside servers.

Run it: `python3 -m http.server` in this folder, then open the address it prints.

| File | What it does |
| --- | --- |
| `src/data.js` | Prices, recipes, goals, daily missions, achievements, stars |
| `src/game.js` | The farm: money, crops, animals, factories, orders, deliveries, saving |
| `src/vehicles.js` | Tractors, combine, truck, tanker, trailer, field tools |
| `src/town.js` | The town, its people, far houses, the van |
| `src/buildings.js` | Every building and item model |
| `src/flora.js` | Grass, trees, the nine crops |
| `src/world.js` | Land, roads, river, sky, `LANDS` prices |
| `src/animals.js` | How animals think and move, breeds |
| `src/ui.js` | Every menu, small map |
| `src/tutorial.js`, `src/tutorial-kit.js` | The three-step tutorial a new player sees (replay: Menu, How to play) |
| `src/player.js`, `src/input.js`, `src/main.js`, `src/gfx.js`, `src/audio.js` | Farmer, controls, camera and loop, picture quality, sound |

Built on the Sunfield Valley engine (`../sunfield-valley`). The save key is `pedro-harvest-valley-3d-v1`.
