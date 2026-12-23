# Slipstream: Apex Drift — architecture

Version 0.1.0, 5 Dec 2026. A night drifting game that ships as **one self-contained file**, `index.html`
(Three.js 0.170, all game code, fonts and styles inlined; nothing loads from the network).

## Build and test

```
npm install                       # esbuild + two font packages (build time only)
node tools/build.mjs              # src/ -> index.html (and dist/artifact.html for the Claude Artifact)
node tools/sim-test.mjs           # physics in Node: launch, braking, held drifts per tune, robot laps on all tracks
node tools/plot-tracks.mjs        # track shapes: length, tightest bend, no overlapping road
python3 tools/browser-test.py     # headless Chrome: menu, panels, garage, a run on each track, pause (--touch, --size WxH, --quality)
python3 tools/mode-test.py        # challenge and tandem end with results, tandem mirror, practice telemetry, time attack lap + ghost
```

## Layout

```
src/main.js                game-state manager: boot, menu cinematic, garage, intro + countdown, race, pause, results; fixed 120 Hz physics loop with interpolation
src/sim/car.js             vehicle physics (no graphics): 2D rigid body, bicycle model, combined-slip rear tyre, spinning rear wheel, engine, 6-speed auto box, clutch kick, weight transfer, barrier impulses
src/sim/track.js           track maths: closed centre line every 2 m, height, width, curvature, corner zones, fast projection
src/sim/tracks.js          the three tracks as control points
src/sim/score.js           drift scoring: angle, speed, steadiness, bend, wall proximity; multiplier, bonuses, bank/lose
src/sim/session.js         game modes: timers, targets, medals, laps, sectors, tandem factor, wrong way
src/sim/rival.js           tandem rival: replays the player's own line a few metres behind with its own pace
src/sim/bot.js             robot driver (grip and drift) for the menu and the tests
src/render/car-model.js    the coupe built from code (extruded side profile bent into shape), 6 paints, 4 rim styles, 6 rim colours, 3 sizes
src/render/world.js        road, paint, light pool (a few real lights hop to the nearest lamps), wet-road reflection streaks, reflection map
src/render/env-*.js        Tokyo (city, expressway, tunnels, neon, traffic), Touge (terrain, guardrails, pines, fog, moon), Underground (walls, kerbs, rings, screens)
src/render/fx.js           tyre marks (ring buffer, fade), smoke (instanced puffs), sparks, speed streaks, exhaust flames
src/render/camera.js       spring-damped chase camera (close / standard / wide)
src/render/post.js         bloom, tone mapping, grade (contrast, split tone, vignette, fringe, speed blur, grain)
src/render/garage.js       studio scene for the live preview
src/core/audio.js          Web Audio: engine layers, turbo, blow-off, crackle, squeal, road, wind, impacts, tunnel echo, ambience, synth score
src/core/input.js          keyboard, touch buttons, gamepad
src/core/save.js           settings, car, records in localStorage (guarded)
src/ui/ui.js, style.css    menus, sheets, garage panel, HUD, feed, results; src/index.html is the page template
src/ui/tutorial.js         the 3-step first drive (steps, when each is done); draws with src/core/tutorial-kit.js
tutorial.test.mjs          a robot plays that tutorial (runner: scripts/tutorial-test/run.mjs in the formigo repo)
```

## Physics in one paragraph

The car is a 2D rigid body on the road plane; height, pitch and roll are for drawing. Each 1/120 s step runs two
1/240 s sub-steps. Front tyre: lateral force from slip angle, braking with a friction circle. Rear tyre: combined
slip of wheel spin (slip ratio) and slip angle on one curve that peaks and then falls to a "tail" grip, so wheelspin,
a locked handbrake or a clutch kick all steal sideways grip and let the tail out. The rear wheel has its own spin,
solved with a linearised implicit step so it is stable at any wheelspin. The clutch kick disengages, lets the engine
rev, then re-engages keeping angular momentum. Weight moves front/back with acceleration (suspension sets the speed).
Drift assist (setting, on by default): the front wheels counter-steer toward the direction of travel, and past
41 degrees the body is eased back so a held slide does not spin by itself. Barriers are rigid walls at the road edge
+0.55 m: each body corner is projected onto the track and pushed back with a normal + friction impulse.

## Not built or not verified

- Real phones and graphics cards: only tested in software rendering (about 10 frames a second), so real speed is
  unknown. The game lowers resolution, then quality, by itself if it runs slowly.
- Sound was checked for errors, not listened to. Not played by a person yet; drifting was tuned with test drivers.
- The tandem rival follows your line; it is drawn in a rear-view mirror at the top of the screen.
- Shadows come from the moon only (none in the underground); street lamps are a pool of 2-6 real lights.
