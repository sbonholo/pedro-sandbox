# Pedro · Breakpoint

Pedro's BREAKPOINT: a 3D obstacle-survival game. Twenty players, one arena that keeps falling apart, last one
standing wins. You play against 19 computer players.

Play: https://claude.ai/artifact/AbrWTsrkso22D7fbVjZcoV

## On the menu

- **Play:** starts the mode and arena shown under the button. **Change** picks another.
- **Game modes:** Classic Survival, Team Survival (four teams of five), Speed Run (an obstacle course with
  checkpoints), Chaos (low gravity, ice, meteor showers).
- **Arenas:** The Vertical, The Industrial, The Skyline, The Aqua Dome. Speed Run also has a daily course.
- **Character:** body type, name and which ability you carry.
- **Locker:** outfits, helmets, back items, shoes, gloves, trails and victory poses. Everything is unlocked by
  playing. Nothing is for sale.
- **Ranked:** Classic Survival in a random arena. Finish in the top half and your rating goes up. Bots get better as
  you climb from Bronze to Champion.
- **Leaderboards:** best Speed Run times of everyone who plays through the Claude link, the bot ladder, your record.
- **Challenges:** three a day, three a week, and 20 achievements.
- **Settings:** graphics (Low to Cinematic), sound, controls, saved data.

## How to play

The first match teaches the basics in 3 steps: run, jump, get off a red floor. **How to play** in the menu plays it again.

| | Phone or tablet | Computer |
|---|---|---|
| Move | Left thumb | W A S D |
| Look | Drag on the right side | Mouse (click the game first) or the left and right arrow keys |
| Jump (hold for higher) | Big button | Space |
| Sprint | Push the stick all the way | Shift |
| Slide | Slide button | C |
| Ability | Yellow-ring button | E or right mouse button |
| Emotes | Smiley button | 1 2 3 4 |
| Pause | Pause button | Esc |

A gamepad works too: left stick moves, A jumps, B slides, X uses the ability.

- A floor flashing red is about to drop.
- Green floors are safe during a purge. Everything else drops.
- Orange bars are low: jump. Blue bars are high: slide under.
- A red ring on the floor means something is about to land there.
- Run at a ledge and keep pushing: you climb up.

Abilities unlock with your level: Double Jump (1), Speed Burst (2), Protective Shield (4), Short Teleport (6),
Slow-Motion Burst (8).

## For the next session

- Read `ARCHITECTURE.md` first. It lists every module, what was tested, and what is not built.
- Movement numbers are in `src/sim/player.js` (`TUNE`). Arenas are in `src/sim/arenas.js`. Arena looks are in
  `src/gfx/materials.js` (`THEMES`).
- After changing anything in `src/sim/`, run `node tools/sim-test.mjs`. It plays whole matches without graphics and
  must end with `all matches ended cleanly`.
- To publish, run `node tools/make-artifact.mjs` and publish `dist/breakpoint.html` with the files listed in
  `dist/files.json`. Keep the page's `db` and `user` capabilities (see ARCHITECTURE.md, "Saving and the shared
  board").
- This is a browser game on Three.js 0.170. No build step: any static file server runs it.
- It is not an Unreal Engine game and it has no online multiplayer. ARCHITECTURE.md, "Not built", has the full list.
