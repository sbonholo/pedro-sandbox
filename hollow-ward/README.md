# Hollow Ward

First-person 3D horror game on Three.js 0.170. Play: https://claude.ai/artifact/99bxJdQqfHzLMPyGJjVZhw

Open `index.html` to play. It is one file, with nothing loaded from other sites.

## Change it

1. `npm install`
2. Edit the files in `src/`
3. `npm run build` makes `index.html` and `dist/artifact.html` (the one to publish)

| File | What it does |
|---|---|
| `src/main.js` | Quests, player, stamina, hiding, monster brain, guide arrow, jump scares, menus, saving |
| `src/level.js` | Map, rooms, furniture, doors, lamps and lighting |
| `src/monster.js` | Monster skin, skeleton and walking (feet plant on the floor) |
| `src/weapons.js` | The sword, knife and metal spike: their shapes, and the rust, scratches and wear on them |
| `src/spiders.js` | The spiders on the ceiling: their shape, how they walk, and the jump onto your face |
| `src/bigspider.js` | The very big spider that drops down when you turn a corner: its shape, its legs, and the jump at your face |
| `src/kit.js` | A small kit for building shapes out of balls, limbs and boxes (used by the patient, the trail and the vents) |
| `src/patient.js` | The patient in the wheelchair: the body, the head that turns |
| `src/trail.js` | The blood trail on the floor, the pool and the shape under the sheet |
| `src/vents.js` | The floor grates and the crawl tunnels under the hallways |
| `src/net.js` | Playing with friends: game codes, who is here, who runs the monster |
| `src/friend.js` | How a friend looks in the game |
| `src/floors.js` | The three floors: room layout, names, colours, quests, pages, and how each monster sees, hears and runs |
| `src/rig.js` | The skeletons of the three monsters |
| `bake-monster.mjs` | Sculpts the monster into `gen/monster0.bin` to `monster2.bin` (delete them to sculpt again) |
| `src/textures.js` | Walls, floors and other surfaces, painted in code |
| `src/sfx.js` | Builds every sound from models of the real thing (steps, creaks, the monster's voice, rain) |
| `src/audio.js` | Plays the sounds in 3D with echo and muffling through walls |
| `src/post.js` | Glow, film grain, fear effects, smooth edges |

Easy things to change: speeds and difficulty are in `DIFF`, weapons (hits, reach) are in `WPN`, and quest text is in `Q`, all in `src/main.js`. The map is the `MAP` letters in `src/level.js`.
