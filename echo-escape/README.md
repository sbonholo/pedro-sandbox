# Echo Escape

A 3D puzzle game. You have ten seconds per try, and every try comes back as an echo that helps you.

- Play: https://claude.ai/artifact/Dfo4pVVuAYtj79WFrEQb5Y
- `index.html` is the whole game in one file. It works offline.
- Rooms are drawn as text maps in `src/levels.js`. Rules are in `src/sim.js`, pictures in `src/view.js`, sound in `src/audio.js`.
- Build: `npm install`, then `node build.mjs`.
- Test: `node test/solve.mjs` beats every room with the real rules and looks for shortcuts.
