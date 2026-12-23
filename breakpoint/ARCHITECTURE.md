# Breakpoint: how it is built

Read this first in a new session. It says where everything is, what was tested, and what is not built.

## What it is

A 3D obstacle-survival game that runs in a browser. One person plays against 19 computer players. The arena keeps
changing and breaking; the last one standing wins. Built on Three.js 0.170 (vendored in `vendor/`), plain ES modules,
no build step.

The original brief asked for Unreal Engine 5 "if the project supports it". It does not: Pedro's games are single web
pages published as Claude Artifacts, so this is a web game. See "Not built" at the end for everything that follows
from that.

## Folders

```
index.html            page, all CSS, HUD and menu markup, icons
src/main.js           the loop: renderer, quality settings, camera, match flow, glue between everything
src/three.js          one line: re-exports the vendored Three.js
src/sim/              the game itself. No graphics, no browser. Runs in Node.
  shapes.js           collision shapes (box, cylinder, convex prism) and closest-point tests
  pieces.js           the reusable obstacle parts (see "Obstacles")
  arenas.js           the four arenas and the Speed Run course builder
  player.js           movement and abilities (TUNE holds every movement number)
  bots.js             the computer players
  match.js            a match: players, the director (collapses, events), game modes, results
src/gfx/              drawing
  textures.js         every surface texture, painted in code (colour, bumps, roughness/metal)
  materials.js        the look of each arena (THEMES) and its materials
  geo.js              small geometry helpers (bevelled slabs, gears, merging)
  arenaView.js        turns the sim's pieces into meshes; lights, shadows, fog
  scenery.js          what surrounds each arena (shaft, factory hall, sky, dome and water)
  character.js        the player model, its skeleton and all animation
  fx.js               particles, rings, shield bubbles, confetti
src/core/             audio.js (all sound and music, made in code), input.js (keyboard, mouse, touch, gamepad),
                      save.js (localStorage), board.js (shared Speed Run board), util.js
src/meta/progress.js  XP, levels, ranks, cosmetics, challenges, achievements, the 60 named bots
src/ui/hud.js         menu, every panel, the in-match HUD
src/ui/tutorial.js    the 3-step first match (run, jump, red floor); draws with src/core/tutorial-kit.js
tutorial.test.mjs     a robot plays that tutorial (runner: scripts/tutorial-test/run.mjs in the formigo repo)
tools/sim-test.mjs    plays whole matches without graphics (the main test)
tools/make-artifact.mjs  makes the page that gets published
vendor/               Three.js 0.170, its post-processing add-ons, Barlow fonts (all local, no CDN)
```

## The simulation

- Fixed steps of 1/60 s (`Match.step()`). Same seed and same inputs give the same match.
- A player is only ever moved by an input struct (stick, jump, slide, sprint, ability). The human and the bots go
  through the same `stepPlayer`. That is what would let a server run the match for online play later.
- Collision: each player is two balls (feet and chest) against solids. A solid is a box, an upright cylinder or a
  convex prism, with a rotation matrix, a velocity and a spin, so moving and tilting floors carry players correctly.
  Outlines must be convex.
- `M.hz`, the hazard clock, drives every cyclic machine. Speed-ups and the "Reverse" event change its rate, so
  nothing ever jumps.
- Machines start slow and reach full speed over the first seconds, and keep running slowly after the match ends.

### Movement (`player.js`)

Run, sprint, jump with variable height, coyote time and jump buffering, air control, slide (also under high bars),
ledge climbing (mantle), slope sliding on steep floors, wind drift, knock-back with a short immunity, wading in
shallow water. Every number is in `TUNE`.

Abilities (one equipped at a time, each with a cooldown): Double Jump (level 1), Speed Burst (2), Protective Shield
(4), Short Teleport (6), Slow-Motion Burst (8).

### Obstacles (`pieces.js`)

Each part has `update`, `ttl` (how long this floor will last, for bots), `threats` (what a bot should fear) and
optional `onStep` / `affect`.

| Part | What it does |
|---|---|
| `Deck` | Any floor. Can spin, slide, orbit, rock, float, vanish and come back, break when stepped on, or be a conveyor belt. |
| `Sweeper` | Rotating bars. Low bars are jumped, high bars are slid under. |
| `Pusher` | A wall that travels along a path and shoves. |
| `Jet` | Steam or wind that throws players up or sideways on a timer. |
| `Presser` | A stamping press. |
| `Fallers` | Falling debris, with a warning ring on the floor. |
| `Block` | Plain solids: towers, rails, hurdles, beams. |

An arena is a list of these parts plus start spots, collapse zones and the events it allows. To add an arena, write
one builder function in `arenas.js` and one theme in `materials.js`.

### Arenas (`arenas.js`)

| Arena | Shape | Collapse order |
|---|---|---|
| The Vertical | three rings stacked up a tower, lifts and bridges between | top ring, middle ring, then the outer part of the bottom floor |
| The Industrial | three big gears, conveyors, catwalks with presses and steam | catwalks, hydraulic pads, outer gears |
| The Skyline | a hexagon plaza, floating islands, glass bridges, wind | plaza edge, outer pads, islands, plaza |
| The Aqua Dome | terraces and towers in a pool, the tide keeps rising | the rising water, then the outer towers |

`course(rnd, theme)` builds Speed Run courses: nine sections picked from twelve (gaps, sweep, belt, tiles, spin,
climb, shift, duck, tilt, bridge, press, steam) with a checkpoint pad between each. The course for each arena is
always the same (fixed seed) so times can be compared; the daily course changes every day.

### Director (`match.js`)

Collapses the zones on a clock that speeds up or slows down with how many players are left compared with a target
curve, fires random events (tile drops, purge to green floors, debris, reverse, overdrive, gusts, surge; Chaos adds
low gravity, springy floors, ice and meteor showers), then sudden death, and a hard stop at 285 seconds.

Modes: Classic Survival, Team Survival (four teams of five, each player scores for everyone they outlast), Speed Run
(obstacle course with checkpoints), Chaos (twice the events).

### Bots (`bots.js`)

Bots score the standing spots they can see (how long it will last, distance, danger, crowding, safe during a purge),
walk or jump there, time jumps and slides for bars, and make human mistakes scaled by skill: late reactions, short
jumps, freezing, poor choices. Ranked matches raise bot skill with your rating.

## Graphics

- Sixteen texture sets are painted in code at load: brushed aluminium, steel, tread plate, painted metal, rubber,
  concrete, marble, carbon fibre, plastic, fabric, grating, light panels, hazard stripes, mosaic, belt, smudged
  glass. Each has colour, bump (normal) and a packed occlusion/roughness/metal map. Size is 256, 512 or 1024.
- Each arena has its own sky, fog, sun, fill light, reflection map (baked once from a tiny scene), exposure and
  glow settings (`THEMES`).
- Post-processing: optional soft shading (GTAO, Ultra and Cinematic only), glow, and a final pass with vignette,
  colour and optional motion blur.
- Characters are built in code: 15 bones, weights blended at the joints, three body types, and all animation is
  procedural (run, sprint, jump, fall, land, slide, climb, stumble, knocked flat, emotes, victory poses).
- Quality presets (`PRESETS` in `main.js`): Low, Medium, High, Ultra, Cinematic. Each setting can also be changed on
  its own. The game lowers the picture size by itself when the frame rate drops.

## Sound (`audio.js`)

Everything is made with Web Audio at run time: effects, positional sounds for machines and other players, an
ambience per arena, and a music sequencer with layers that come in as the match gets tense.

## Saving and the shared board

- Progress is saved in the browser (`localStorage`, key `pedro.breakpoint.v1`): level, XP, rating, cosmetics,
  challenges, achievements, stats, last 14 matches, settings.
- **Leaderboard** (`src/core/board.js`): the Artifact's `db` store holds one document per player,
  `times/<player id>`, with their best Speed Run time on every course. Rules: everyone reads `times`, each player
  writes only their own document. Names come from the `user` capability and are never stored. Outside the Claude
  link the game still works and shows this device's times only.
- Publish with these capabilities:
  `{"db": {"rules": [{"path": "times", "read": "view", "write": "owner"}, {"path": "times/{self}", "read": "view", "write": "interact"}]}, "user": {"scopes": ["profile"]}}`

## Testing

- `node tools/sim-test.mjs` plays every arena in every mode with 20 bots and fails if a match has no winner, a
  number goes bad, or too few bots finish a course. Options: an arena or mode name, `-n=5` for more runs, `-v` to
  see who went out where. Run it after any change to `src/sim/`.
- In a browser, these address options help: `?q=low|medium|high|ultra|cinematic`, `?arena=`, `?mode=`,
  `?demo=0.9` (a bot plays for you), `?auto=1` (starts a match), `?fps=1`. `window.__bp` exposes the game state.

### What was tested (version 0.1.0)

- Simulation: all four arenas in all four modes, several seeds each. Every match ended with a winner; every bot
  finished every Speed Run course.
- In headless Chrome (software rendering): the game starts with no errors; all four arenas draw; a full match from
  menu to results in Classic, Team, Chaos and Speed Run; the daily course; keyboard movement, jump, double jump,
  slide, pause; every menu panel at 1280x720, 844x390 and 390x844 (nothing cut off, no button under 44 px, no
  sideways scroll); every graphics setting; Ultra with soft shading; pause when the tab is hidden; the error
  message; saved progress.
- The published page loads in the Claude viewer, and shows a clear message where 3D is not available.
- The leaderboard rules: a signed-in viewer cannot write another player's times.

### Not verified

- Nobody has played it by hand yet. Balance, camera feel and difficulty were tuned from bot matches and screenshots.
- No real phone, tablet or gamepad. Touch was only checked as a layout.
- Sound was never listened to, only checked for errors.
- Real frame rates. The test machine has no graphics card.
- The shared board with two real players.

## Not built

- **Unreal Engine 5, Lumen, Nanite, 4K textures, motion-captured animation.** This is a web game. Textures are
  painted in code up to 1024 px; animation is procedural.
- **Online multiplayer.** There is no server. Opponents are bots and the game says so. The simulation is ready for
  it (deterministic, input-driven), but matchmaking, reconnects, anti-cheat and voice chat do not exist.
- **Ranked seasons, friends, parties, spectating other people's matches, replays.** Ranked is a rating against bots.
- **A store.** Every cosmetic is unlocked by playing.
- **V-sync, display mode and resolution settings.** A browser controls those. There is a frame limit and a picture
  size setting instead.
- **Voices, licensed music, recorded sound.**

## Ideas for next

1. Play it and tune: jump height, bar speeds, how fast each arena collapses.
2. A fifth arena (the parts are reusable; a new one is one builder and one theme).
3. More obstacle parts: swinging hammers, rolling drums, trapdoors, laser gates.
4. Friends races on the Speed Run courses using the Artifact `room` capability, the way Zero Gravity Racing does it.
5. When it outgrows the sandbox, move it to its own repo, `pedro-breakpoint`.
