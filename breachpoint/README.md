# Breachpoint: Global Operations

A 3D first-person tactical shooter. First version: the map OLD DISTRICT, full matches against computer players, menus, ranks, unlocks, and controls for computer and touch screens.

Play: https://claude.ai/artifact/H3mnmk2vKkVXzLBCJUtVDd

## How to play

Computer: W A S D move, mouse look, click fire, right click sights, Shift sprint, Space jump, C crouch, R reload, G grenade, Q swap weapon, 1 2 3 pick a weapon, E plant or defuse, B loadout, Tab scores, Esc pause.

Phone or tablet: left thumb moves (push the stick all the way up to sprint), right thumb looks, buttons for Fire, Aim, Jump, Duck, Load, Swap and Throw. Settings > Controls lets you move the buttons and change their size.

## What is in this version

- OLD DISTRICT: an abandoned European old town, 100 m x 84 m. 69 house fronts with real window openings, shutters, balconies, shop fronts and tiled roofs, a plaza with a fountain, an arcade, gateways, two charge points (A market, B yard), about 106 props (cars, van, crates, sandbags, market stalls, cafe tables, trees, lamps).
- Modes: Competitive (first to 7, sides swap after round 6, changes your rank), Casual (first to 4), Team Deathmatch, Free For All, Gun Game, Training Arena, Custom Match.
- Breach rounds: attackers carry a charge and plant it at A or B, defenders stop them or defuse it. Rounds end by elimination, detonation, defusal or the clock.
- 8 weapons you can pick, a knife, 3 grenades (frag, smoke, flash). Every weapon is unlocked from the start.
- Operators with real human bodies: the body is the MakeHuman base body (free to use, CC0), dressed and equipped by this game's own tools. They walk, run, strafe, crouch, aim, reload and fall with feet that plant on the ground.
- 8 operators (4 attack, 4 defence), outfits, weapon finishes, gloves and charms. All of these only change looks. They are bought with credits you earn by playing. No real money anywhere.
- 9 ranks from Rookie to Global Champion, rank points, a 12-step season track, career statistics, match history.
- Sound made in code: guns, steps, impacts, 3D direction, echo indoors and outdoors, music.
- Settings: picture quality (Low to Ultra, or automatic), field of view, sensitivity, sound levels, crosshair, radar, touch layout.
- The game pauses when the tab is hidden and saves progress on the device.

## What is NOT in this version (be honest about it)

- No online play. Every team-mate and opponent is a computer player, and the game says so (they are marked AI). There are no servers, matchmaking, anti-cheat or real leaderboards. The "practice ladder" on the Competitive page is a list of computer rivals.
- One map. BLACK HARBOR, ZERO LAB, FROSTLINE and SKYLINE are shown as "in development" and cannot be picked.
- No screen-space reflections. Lighting is one sun with soft shadows, sky light, fog, glow and light shafts.
- You cannot go inside the buildings. No gamepad support yet.
- The town, weapons and gear are made in code (shapes sculpted and textures painted by the program). It looks like a stylised real town, not like a photo.

## How it is built (for the next session)

One HTML file, no network use at run time. Three.js 0.170 is bundled in by esbuild.

```
npm install
node build.mjs        # writes index.html (standalone) and dist/artifact.html (for publishing)
```

| File | Job |
|---|---|
| `src/shared/sim.js` | The match itself: movement, weapons, damage, rounds, charge, grenades. No drawing code. This is the part a real server would run. |
| `src/shared/level.js` | Walls, bullets hitting things, paths for the computer players. |
| `src/shared/bots.js` | Computer players. They send the same commands a human does. |
| `src/shared/map.js` | OLD DISTRICT as data. |
| `src/shared/catalog.js` | Ranks, operators, outfits, finishes, season track. |
| `src/net.js` | `Server` (checks every command), `LocalTransport` (runs the server on the device), `buildLobby`. To go online, replace `LocalTransport` with one that talks to a real server running `Server`. |
| `src/main.js` | The client: drawing, camera, weapon in your hands, effects, the game loop. |
| `src/world.js`, `src/props.js`, `src/textures.js` | Builds the town. |
| `src/soldier.js`, `src/arms.js` | Operators (skin, clothes, movement) and weapons. |
| `tools/bake.mjs`, `tools/human.mjs`, `tools/sculpt.mjs`, `tools/mh/` | Makes `gen/*.bin` and `src/srig.js`: loads the MakeHuman body, gives it a build, clothes, boots and gear, and bakes your own hands for each weapon grip. `tools/mh/` holds the MakeHuman files used (base body, rig, weights, male shape targets), all CC0, see `tools/mh/LICENSE.ASSETS.md`. |
| `src/post.js` | Glow, light shafts, colour, sharpening. |
| `src/audio.js` | All sound. |
| `src/input.js` | Keyboard, mouse and touch. |
| `src/ui.js`, `src/page.html` | Menus, HUD, styles. |
| `src/profile.js` | Saved progress (`localStorage` key `breachpoint.v1`). |

## Credits

Body shape, skeleton and skin weights: MakeHuman (makehumancommunity.org), released under CC0. Everything else in this folder was made for this game.

## Tests

```
node test/sim-test.mjs comp,casual,tdm,ffa,gun 7     # computer players play whole matches, no browser
node test/play.mjs test/t8.js                        # opens the built game in headless Chrome and plays every mode
node test/play.mjs test/t5.js 844 390 touch          # phone on its side
node test/play.mjs test/t6.js 390 844 touch          # phone upright
node test/play.mjs test/t7.js                        # menus, store, settings, saving, hidden-tab pause
node test/char.mjs walk:rook:walk:side idle:halberd:idle:q:4   # picture strips of an operator moving (test/out/*.png)
```

`test/play.mjs` needs Chrome at `/usr/bin/google-chrome`.
