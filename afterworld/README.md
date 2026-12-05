# Pedro · Afterworld

"The world doesn't belong to the developers. It belongs to the players."

Phase 1 of AFTERWORLD: one region to explore, gather in and build in. Single player. Saves on your device.

Play: https://claude.ai/artifact/H2HdnzK9g1wfJ7AeL6B35k

## How to play

| | Phone | Computer |
|---|---|---|
| Move | Drag on the left half | W A S D (Shift to sprint) |
| Look | Drag on the right half | Click the view, move the mouse |
| Gather | Hold the big round button | E or click |
| Jump | Arrow button | Space |
| Build | Hammer button, then Place | B, then click or E |

Follow the task at the top of the screen. Lights in the sky mark places nobody has found yet.

## For the next session

- Read `ARCHITECTURE.md` first. It lists every module and what is and is not built.
- Tune numbers in `src/core/config.js`.
- After a change, run `node tools/make-artifact.mjs` and publish `dist/afterworld.html` with the files listed in `dist/files.json`.
- This is a browser prototype (Three.js 0.170), not an Unreal Engine project.
