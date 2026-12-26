# Ward Warfare

Play: https://claude.ai/artifact/NajytSUYZzrsFei1Bnpc4N

A shooter on Three.js 0.170, set in the clinic from Hollow Ward. You see your soldier from behind, or through your own eyes (View button or T). Team Deathmatch (4 against 4) or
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
| `src/soldier.js` | The soldier: paints the sculpted body and moves it (walk, run, strafe, crouch, slide, turn on the spot, lean, breathe, aim, reload, flinch, fall) |
| `src/srig.js` | The soldier's skeleton |
| `bake-soldier.mjs` | Sculpts the soldier (hood, mask, goggles, jacket, big pack with straps, pads, boots) into `gen/soldier.bin`. Delete that file to sculpt again |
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
- The two looks (your side: rust jacket, sand hood, orange bands; the other side: dark with red bands) are `TEAMS` in `src/soldier.js`
- The camera behind you: search for "The camera behind you" in `src/main.js` (how far back, how far to the side, how high)
