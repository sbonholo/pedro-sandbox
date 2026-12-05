# Pedro · Multiverse Speed Run

A 3D endless runner. A blocky speedster sprints along a glowing energy tube high in the sky. Go fast enough and you tear through into the next universe.

Play: https://claude.ai/artifact/QCFmruxdozSaHUztZ2c8P8

## How to play

| | Phone | Computer |
|---|---|---|
| Steer | Drag left or right, or hold one side of the screen | A / D or the arrow keys |
| Pause | Pause button | Esc or P |
| Change skin | Tap a slot in the bar at the bottom left | 1 to 6 |

- A red ring on the tube, with a red beam above it, shows where something will land. Move out of it.
- Three hits end the run. Blue shield pickups give one back. The gold star is Overdrive: five seconds of smashing through everything.
- Gems buy upgrades (Top Speed, Acceleration, Gem Magnet, Extra Shield) and skins. Each new skin raises your top speed.
- The multiplier grows while you run without getting hit. It makes you faster and richer.
- Reach the speed shown at the top of the screen to tear into the next universe: Neon City, Deep Space, Meteor Storm, Crystal Realm, Glitch Grid, Vortex Core. After that they come round again, faster.
- Progress saves on your device.

The runner and the six skins (Comet, Nova, Pulsar, Quasar, Nebula, Prism) are original characters made for this game.

## For the next session

- The game is built from the parts in `src/`. After a change, run `node tools/build.mjs`. It writes `index.html` (the complete game in one page) and `dist/multiverse-speed-run.html` (the page to publish as the Artifact, with the files listed in `dist/files.json`).
- To run it: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.
- The files in `src/js/` are joined in name order into one module, so they share one scope and do not import each other.

```
src/body.html         HUD, menus and overlays
src/style.css         all the styles
src/boot.js           error toast and start-up watchdog
src/js/00-core.js     numbers to tune: speeds, prices, skins, universes, ranks. Also the save and the track path
src/js/10-gfx.js      renderer, graphics levels, bloom and speed blur, sky
src/js/20-track.js    the energy tube, rings, streaks, dust, vortex
src/js/30-props.js    scenery for each universe
src/js/40-hero.js     the runner, skins, aura and trails
src/js/50-objects.js  gems, pickups, falling hazards, sparks
src/js/60-audio.js    sound effects and music, all made in code
src/js/70-game.js     rules: speed, multiplier, spawning, hits, tears, camera
src/js/80-ui.js       HUD, menus, shop, skins, controls
src/js/90-main.js     picking the graphics level, main loop, pause when the tab is hidden, start-up
vendor/               Three.js 0.170 (MIT), stored locally. No CDN at runtime
tools/build.mjs       builds the page
tools/build-postfx.mjs  rebuilds vendor/three.postfx.min.js (the Three.js bloom addons in one file)
```

- Address switches for testing: `?q=high`, `?q=medium` or `?q=fast` forces a graphics level, `?debug` exposes the game as `window.__msr`.

## Tested

Headless Chrome at 1366 x 768, 844 x 390 (touch) and 390 x 844 (touch). All passed with no console errors:

- Every screen and button. Buying upgrades and skins. Pause, resume, end run, results.
- Keyboard, drag and hold steering in real time.
- Hits, shields, pickups, Overdrive, gems, and tearing through all six universes into the second lap.
- The run pauses when the tab is hidden. Save, reload, same state. Plays with storage blocked. A damaged save is repaired. Erase needs two taps.
- No tap target under 44 px, no page overflow, no requests to other sites.
- Auto graphics steps down by itself when the frame rate stays under about 27 a second.

## Needs testing by a person

- Speed on a real phone. The test browser draws in software, so the real frame rate is unknown.
- Sound and music were checked for errors, not listened to.
- Difficulty and prices were tuned against a robot player, not a person.
- Touch feel: how far a drag moves the runner.
