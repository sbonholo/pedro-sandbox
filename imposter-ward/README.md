# Imposter Ward

Play: https://claude.ai/artifact/NajytSUYZzrsFei1Bnpc4N

A first-person 3D imposter game on Three.js 0.170. You and seven computer players are locked in a clinic for 3 minutes.
One is the imposter with a knife, one is the sheriff with a revolver, the rest are innocents.

It uses the building, lighting, sound and people from Hollow Ward (`../hollow-ward`).

Open `index.html` to play. It is one file, with nothing loaded from other sites.

## Change it

1. `npm install`
2. Edit the files in `src/`
3. `npm run build` makes `index.html` and `dist/artifact.html` (the one to publish)

| File | What it does |
|---|---|
| `src/main.js` | The round, roles, the computer players, your controls, coins, hiding, menus, saving |
| `src/arms.js` | The knife and the revolver: their shapes, the polished metal and wood, and the finishes you can buy (`FIN`) |
| `src/people.js` | How a person looks and moves: walking, aiming, stabbing, falling |
| `src/floors.js` | The map: where each room is and what it is called |
| `src/level.js` | Builds the walls, doors, furniture, lamps and lighting from the map |
| `src/nav.js` | Walls, line of sight and path finding |
| `src/textures.js` | Walls, floors and other surfaces, painted in code |
| `src/sfx.js` | Builds every sound (steps, doors, the gunshot, coins) |
| `src/audio.js` | Plays the sounds in 3D with echo |
| `src/post.js` | Glow, film grain, smooth edges |

Easy things to change, all at the top of `src/main.js`: `ROUND` (seconds in a round), `GRACE` (seconds before the imposter bot may attack),
`STAB` and `RELOAD` (weapon speed), `NAMES` (the bots' names) and `DIFF` (how good the bots are on Easy, Normal and Hard).
Finishes and their prices are `FIN` in `src/arms.js`.
