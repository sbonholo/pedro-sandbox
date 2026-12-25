# Stonefist

Pedro's realistic 3D giant-ape brawler. You are Stonefist, the giant ape of a misty rock canyon, and six rival gorilla troops want your rock.

Play: https://claude.ai/artifact/DoieNbTbHYEXkCajJdGmNJ (artifact name: Pedro · Stonefist)

## What is in it
- Original giant ape hero with shell fur, a skeleton and foot/knuckle planting (knuckle-walk, gallop, fighting stance).
- Moves: 3-hit punch combo, uppercut, leap slam, shoulder charge, boulder throw, guard, chest-beat roar (fury).
- Rivals: scouts, brutes, rock throwers, chargers and three silverback bosses (Twinscar, Old Ironback, Gravemaw).
- Six phases, each with its own weather: dawn mist, humid noon, rain, red dusk, moon night, thunder storm.
- Canyon: cliffs, waterfalls, pool, boulders, breakable palms, ferns, drifting mist.
- Saves the phase you reached, pauses when the tab is hidden, touch buttons on phones.
- 1.1: sharper picture on phones, fur tufts that stay visible at any distance with a soft sheen, sky-based lighting and reflections (wet rock, pool), colour grading, grass, closer portrait camera, arc touch pad.

## Files
- `index.html` is the finished game (one file, Three.js 0.170 bundled inside, no CDNs).
- `src/main.js` game rules, controls, rivals, phases, sound.
- `src/ape.js` ape model, fur, poses and moves. `src/world.js` canyon, plants, weather.
- `bake.mjs` sculpts the ape meshes into `src/apes.js`.

## Build
```
npm install
node bake.mjs     # only when the ape shape changes
node build.mjs    # writes dist/index.html and dist/stonefist.html (artifact version)
```
