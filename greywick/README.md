# Greywick
First-person 3D haunted house horror game with four floors. Your dog Biscuit runs into an old house at night and you go in after him with a flashlight. Scary, but no blood.

Play: https://claude.ai/artifact/CxLAEGXCHR2Fqz5GdKhnzm

| Floor | What you do | Monster | Its rule |
| --- | --- | --- | --- |
| 1. Downstairs | Find matches, light 3 candles to open the stairs | The pale lady | Do not look at her. She will not come near a lit candle |
| 2. Upstairs | Read 3 numbers, open the key box, run to the attic door | The butler | He hunts by sight. Break his view, then hide in a wardrobe |
| 3. The Attic | Find 3 crank parts, call the dumbwaiter | The dolls | They only move when your light is not on them |
| 4. The Cellar | Find 3 keys, open Biscuit's cage, follow him out | The crawler | It is blind and hunts by sound. Sneak or stand still |

- `index.html`: the finished game, open it in a browser
- `src/`: source. Build with `npm install` then `node build.mjs` (writes `dist/index.html` and `dist/page.html`, the page used for the artifact)
- `src/engine.js`: menus, save, HUD, monsters, the catch scare and the main loop
- `src/core.js`: renderer with the film-look effect, controls, the player and flashlight
- `src/grid.js`: maps, walls, collision, line of sight and path finding
- `src/rig.js`: the monsters and Biscuit, built from shapes and posed in code
- `src/tex.js` and `src/audio.js`: every texture and sound is made by code, there are no image or sound files
- `src/h1.js` to `src/h4.js`: one file per floor
- `src/props.js`: furniture kit and textures shared by the floors
- `src/walls.js`: the scary walls on every floor (eyes that follow you, arms and faces that push out, scratched words, hand prints, claw marks, cracks that glow when a monster is near)

Version 2 of this game had four different places (woods, mine, school, house). That code is in the git history (commit 84c4328).

Settings in the game: softer jump scares, less flashing, guide arrow, picture quality, look speed.
