# Pedro · Zero Gravity Racing

Stage 1 of Pedro's ZERO GRAVITY RACING blueprint: a 3D space racer on one track, Asteroid Highway. Ten ships, three laps, blue rocket engines.

Play: https://claude.ai/artifact/4NbdYESYNuXA6Fop9XWjTo

## How to play

| | Phone or tablet | Computer |
|---|---|---|
| Steer | Arrow buttons on the left | A and D (or the arrow keys) |
| Gas | Automatic (change it in Settings) | W |
| Brake | BRAKE | S |
| Turbo boost | BOOST | Space |
| Drift | DRIFT | Shift |
| Barrel roll (a quick hop sideways) | ROLL buttons above the arrows | Q and E |
| Back to the middle of the road | | R |
| Pause | Pause button | Esc |

- Orange arrows on the road are boost pads.
- Blue strips refill the boost bar. Drifting refills it a little too.
- Steering: tap for a small move, hold for a big one. Let go and the ship straightens up.
- Drift boost: hold DRIFT through a turn until the sparks under the ship turn blue, then let go for a free burst of speed.
- Rocks with a red blinking light, glowing orange debris and pink energy curtains slow you down.
- Where the road splits, the left lane has boost pads and the right lane refills boost.

## For the next session

- Read `ARCHITECTURE.md` first. It lists every module and what is and is not built.
- Tune the driving in `src/game/sim.js` (`TUNE` and `DIFFICULTY`). Move things on the track in `src/track/data.js` (`FEAT`).
- After changing the track or the physics, run `node tools/sim-test.mjs`. It runs whole races without graphics and must end with `OK`.
- To publish, run `node tools/make-artifact.mjs` and publish `dist/zero-gravity-racing.html` with the files listed in `dist/files.json`.
- This is a browser game on Three.js 0.170. No build step: any static file server runs it.
