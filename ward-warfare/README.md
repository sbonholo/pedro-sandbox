# Ward Warfare

Play: https://claude.ai/artifact/NajytSUYZzrsFei1Bnpc4N

A first-person shooter on Three.js 0.170, set in the clinic from Hollow Ward. Team Deathmatch (4 against 4) or
Free-for-all against computer players. Every kill pays money, and so do the money boxes that turn up around the map.
The Armory sells nine guns (two sidearms, an SMG, a shotgun, a marksman rifle, an assault rifle, a sniper rifle, a machine gun
and a rocket launcher), armor, bombs and finishes. You can sprint, slide, dive, vault, throw bombs and hide behind crates
(bullets do not go through them). On touch screens aim assist helps your aim.

This game was called Imposter Ward before (one knife, one gun, find the imposter). That version is in the git
history: commit `cbee917`, folder `imposter-ward/`.

Open `index.html` to play. It is one file, with nothing loaded from other sites.

## Change it

1. `npm install`
2. Edit the files in `src/`
3. `npm run build` makes `index.html` and `dist/artifact.html` (the one to publish)

| File | What it does |
|---|---|
| `src/main.js` | The match, teams, computer players, your movement and shooting, rockets, money boxes, money, the armory, menus, saving |
| `src/soldier.js` | The people: loads them, paints skin, hair and cloth, and moves them (walk, run, strafe, crouch, slide, turn on the spot, lean, breathe, aim, reload, flinch, fall) |
| `src/srig.js` | Their skeleton |
| `src/gait.js` | One recorded step cycle of a real person walking and running. Made by `bake-gait.py` |
| `bake-people.py` | Makes the eight people (`CAST`: face, skin, eyes, hair, build, hat) and their gear into `gen/`. How to run it is at the top of the file |
| `src/arms.js` | The nine guns and the knife: shapes, scopes, metal, wood, and the finishes (`FIN`) |
| `src/floors.js` | The map: where each room is and what it is called |
| `src/level.js` | Builds walls, doors, furniture, the cover crates, lamps and lighting from the map |
| `src/nav.js` | Walls, line of sight and path finding |
| `src/textures.js` | Walls, floors and other surfaces, painted in code |
| `src/sfx.js` | Builds every sound (steps, doors, gunshots, coins) |
| `src/audio.js` | Plays the sounds in 3D with echo |
| `src/post.js` | Glow, film grain, smooth edges |
| `src/fx.js` | Effects: sparks, smoke, dust, fire and blood, and the marks they leave (bullet holes, scorch marks, splats) |

Easy things to change, all at the top of `src/main.js`:

- `WPN`: every gun's damage, speed, magazine, reload time, spread, recoil and price. `BOTGUNS`: what the computer players carry
- `BOX_MAX`, `BOX_PAY`, `BOX_GOLD`: how many money boxes at once, and what they hold
- `TAC`: how long the fast sprint lasts
- `PAY`: money for a kill, a headshot, a knife kill, a win
- `LEN`, `LIMIT`, `RESPAWN`: match length, kills to win, seconds before you are back
- `DIFF`: how well the bots shoot, how fast they react, how often they throw bombs and dodge yours on Easy, Normal and Hard
- `BOMBS`, `BOMB_MAX`, `BOMB_COST`, `BLAST`, `FUSE`: bombs per life, the most you can carry, the price of 2 more, how far a blast reaches, seconds before it goes off
- Where the crates go: the `cover` part of `src/level.js` (search for "crates to take cover behind")
- Blood and aim assist can be switched off in Settings
- The two looks (your side: rust shirt, sand gear, orange patches; the other side: dark with red patches) are `TEAMS` in `src/soldier.js`
- The game is always first person. The camera-behind-you view from version 1.4 is switched off: `third()` in `src/main.js` returns false

## Thanks

- The human bodies, faces, skin, hair, clothes and boots come from MakeHuman (makehumancommunity.org), released as CC0, through the npm package `ara3d-data` 1.4.0. Only heads, necks and hands of the bodies are in the game; under the clothes there is nothing.
- The walk and the run come from the CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. It is free to use in games; the recordings themselves may not be resold.
