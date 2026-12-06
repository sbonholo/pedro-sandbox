# Pedro · The Perfect Heist

A first-person stealth, exploration and puzzle game. Mission one: recover the Meridian Astrolabe from a sleeping museum.

Play: https://claude.ai/artifact/Qq8UF3czmcu3jf6BM8s1SL

## How to play

| | Computer | Phone or tablet |
|---|---|---|
| Move | W A S D | Drag on the left side |
| Look | Click the view, move the mouse | Drag on the right side |
| Run (loud) | Hold Shift | RUN button |
| Crouch (quiet, hides behind cases) | C | CROUCH button |
| Interact | E or click | USE button |
| Throw a coin (distracts guards) | Q | COIN button |
| Map / Inventory and clues | M / Tab | Pause button |
| Pause | Esc | II button |

Every key can be changed in Settings, Controls.

Stay out of the guards' sight cones. Bright rooms let them see further. Crouch behind display cases, stand still behind curtains, walk instead of run. Read plaques and letters: every puzzle has a clue, and nothing needs guessing.

## What is in the game

- Eight rooms plus two secret areas, each with its own look and lighting.
- Six puzzles: turning statues, the queens' coffer, the Archivist's drawers, a mirror and light beam chamber, a bell-song chamber and the three-ring vault seal. Answers are shuffled every new game.
- Guards and a night curator with patrols, suspicion, investigating, chasing, searching and radio calls.
- Three difficulties, scoring with ranks, ten achievements, six hidden sigils, two optional treasures.
- A Collection Room you can walk around, with nine display cases to fill and a look you can change.
- Autosave at every step, manual save from the pause menu, Continue from the title screen.

## For the next session

- Read `ARCHITECTURE.md` first. It lists every module, what is real and what is a stand-in.
- After a change, run `node tools/make-artifact.mjs` and publish `dist/perfect-heist.html` with the files listed in `dist/files.json`.
- This is a browser game (Three.js 0.170). It is not an Unreal Engine project, and there are no Nanite, Lumen or motion-captured assets in it.
- Mission two, The Glass Observatory, is shown as locked. It has not been built.
