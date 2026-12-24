# AFTERWORLD: architecture and Phase 1 report

Version 0.1.0, 4 Dec 2026. This file answers the "before coding" questions in the blueprint and reports what Phase 1 delivers.

## Engine choice, stated plainly

The blueprint names Unreal Engine 5. This prototype is **not** Unreal. It is a browser game written in JavaScript on Three.js 0.170, because that is what can be built, run and tested in a Claude session and played from a link on a phone. An Unreal project needs a PC with the Unreal Editor to compile and run, and nothing here can do that.

What carries over to Unreal later is the design, not the code: the module boundaries below, the world rules (height function, sites, build grid, save format) and the tuned numbers. If the game moves to Unreal, each module becomes a C++ class or subsystem with the same job.

## Architecture

One page (`index.html`) loads one entry module (`src/main.js`). `main.js` builds the world once, then runs a single loop: read input, update systems, render. Systems do not call each other directly where it can be avoided. They share a small event bus (`core/events.js`) and plain data.

```
index.html            page, styles, HUD markup, icon sprite
src/main.js           boot, game loop, state (title / play / paused), save and load wiring
src/three.js          the only import of the vendored Three.js build
src/core/             config, seeded noise, events, save, audio, geometry helpers, colliders
src/world/            heightfield (pure maths), terrain mesh, sky and day cycle, water, flora,
                      grass, landmarks, ambient life and particles
src/player/           input (keyboard, mouse, touch), player controller and model, camera
src/systems/          inventory, gathering, building, tasks
src/ui/hud.js         HUD, build bar, map, and every menu
vendor/               Three.js r170 and two fonts, stored locally (no CDN at runtime)
tools/make-artifact.mjs   makes the page that is published as the Claude Artifact
```

### Systems in Phase 1

| System | File | What it does |
|---|---|---|
| World shape | `world/heightfield.js` | One seeded island, 640 x 640 units. Hills, mountains, a lake, a waterfall cliff, a headland and an islet. Pure maths, tested in Node. |
| Terrain | `world/terrain.js` | Mesh, vertex colours, and two lookup textures (height, colour + grass mask) used by the grass and water shaders. |
| Sky | `world/sky.js` | Sky dome with clouds and stars, sun and moon light, fog, a 12 minute day. |
| Water | `world/water.js` | Sea, lake, pond and waterfall. Depth tint and shore foam read the height texture. |
| Flora | `world/flora.js` | About 1,250 trees and 320 gatherable rocks, bushes and crystals, drawn as instanced meshes split into sectors. Every gatherable thing is a node with a stable id. |
| Grass | `world/grass.js` | A patch of tufts that wraps around the player, planted on the terrain inside the shader. |
| Landmarks | `world/landmarks.js` | Six hand-built places, light beams for undiscovered ones, the discovery record. |
| Player | `player/player.js` | Third-person movement, jump, sprint and energy, collisions with terrain, props, floors, stairs and walls. |
| Camera | `player/camera.js` | Orbit camera that avoids the ground and tree tops. |
| Input | `player/input.js` | One interface for keyboard, mouse (pointer lock or drag) and touch (stick + look). |
| Inventory | `systems/inventory.js` | Counts of wood, stone, crystal, berries. Pay and refund. |
| Gathering | `systems/gather.js` | Nearest-target pick, hit, yield, regrow. |
| Building | `systems/build.js` | Nine piece types on a 4 unit grid, 3 unit levels, wood or stone, ghost preview, remove with refund, instanced rendering. |
| Tutorial | `ui/tutorial.js` | First play only, three steps the player really does: walk to the stone, look around, chop a tree. `ui/tutorial-kit.js` draws it (shared file, do not edit here). Again from How to play. Test: `tools/tutorial.test.mjs`. |
| Tasks | `systems/tasks.js` | Ten goals that check real progress. |
| Save | `core/save.js` | One JSON record in `localStorage`. Autosave every 8 seconds and when the tab is hidden. |

### Dependencies

- Three.js 0.170 (MIT), vendored at `vendor/three.module.min.js`.
- Marcellus and Figtree fonts (SIL Open Font License), embedded in `vendor/fonts.css`.
- Nothing else. No build step is needed to run: any static file server works.

### Order of work

1. Height function and its Node test (so the land could be checked before any graphics).
2. Terrain, sky, water, flora, grass.
3. Player, camera, input.
4. Inventory and gathering.
5. Building, with collisions so buildings can be walked on and into.
6. Landmarks, tasks, HUD, save.
7. Browser tests at desktop, phone portrait and phone landscape sizes.

## Phase 1 status

### Works (tested in headless Chrome)

- One explorable region with day and night, water, forest, mountains and six landmarks.
- Third-person movement, jump, sprint with energy, camera, on keyboard and mouse and on touch.
- Gathering wood, stone, crystal and berries. Nodes regrow after a few minutes.
- Inventory, and eating berries.
- Building: floor, wall, doorway, window, roof, stairs, fence, campfire, crystal lantern. Two-storey buildings and bridges over water work and can be walked on. Pieces can be removed for a full refund.
- Discovery archive with name, location, discoverer, date and importance. Map with fog of war. Compass.
- Save and load of the whole world state, on this device.
- A new player can follow the task line from the first step to bridging the channel.

Automated checks that passed: walk to the Arrival Stone and discover it; chop, break, pick and mine; blocked by the obelisk, by walls and by deep water; walk through a doorway; climb stairs to an upper floor; build a bridge of floors and cross to the islet; place and remove from the touch build bar; every menu opens and closes; no tap target under 44 px; no page overflow at 390 x 844 or 844 x 390; save, reload, and compare state.

### Not built yet (and not pretended)

- **Multiplayer, accounts, trading, cloud saves.** Phase 3. The game is single player and the save is local.
- **Creatures.** Birds and fireflies are scenery. Real animals with behaviour are Phase 2.
- **Weather and environmental evolution.** Phase 2 and Phase 6.
- **More regions, civilizations, events, shop.** Later phases.
- Friends, Civilizations and Explore are not in the menu, because they would be dead buttons.
- Character options are colours and a name only.

### Needs testing by a person

- Speed on a real phone, especially an older one. The game drops to faster graphics by itself if it runs under about 27 frames a second, but that rule has only been exercised on a software renderer.
- Sound and music have been checked for errors, not listened to.
- Touch feel: stick size, look speed, and placing pieces with a thumb.
- Whether a new player understands levels (the up arrow) when adding a roof.
- Balance: how long the bridge takes to afford, and how fast things regrow.

## Running it

```
cd afterworld
python3 -m http.server 8000      # then open http://localhost:8000
node tools/make-artifact.mjs     # rebuilds dist/afterworld.html for publishing
```
