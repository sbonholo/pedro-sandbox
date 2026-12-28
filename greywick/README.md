# Greywick
First-person 3D horror game in four chapters. Your dog Biscuit runs off at night and you go after him with a flashlight. Scary, but no blood.

Play: https://claude.ai/artifact/CxLAEGXCHR2Fqz5GdKhnzm

| Chapter | Place | Monster | Its rule |
| --- | --- | --- | --- |
| 1 | Greywick Woods | The stag thing | It only moves when you are not looking at it |
| 2 | The Old Mine | The crawler | It is blind and hunts by sound. Sneak or stand still |
| 3 | Greywick School | The caretaker | He hunts by sight. Break his view, then hide in a locker |
| 4 | The Graves House | The pale lady | Do not look at her. She will not come near a lit candle |

- `index.html`: the finished game, open it in a browser
- `src/`: source. Build with `npm install` then `node build.mjs` (writes `dist/index.html` and `dist/page.html`, the page used for the artifact)
- `src/engine.js`: menus, save, HUD, monsters, the catch scare and the main loop
- `src/core.js`: renderer with the film-look effect, controls, the player and flashlight
- `src/grid.js`: maps, walls, collision, line of sight and path finding
- `src/rig.js`: the monsters and Biscuit, built from shapes and posed in code
- `src/tex.js` and `src/audio.js`: every texture and sound is made by code, there are no image or sound files
- `src/ch1.js` to `src/ch4.js`: one file per chapter

Settings in the game: softer jump scares, less flashing, guide arrow, picture quality, look speed.
