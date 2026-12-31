# Pedro · Lickety Swing
One-finger 3D game: a frog swings through an endless garden by its tongue. Hold to stick, let go when the tongue is gold.
- Build: `npm install`, `node build.mjs` (makes `index.html`, and `dist/page.html` for publishing)
- Rules and difficulty: `src/sim.js`. Zones, frogs, goals: `src/data.js`.
- Tests: `node test/soak.mjs` (robot player), `node test/flows.mjs` (all buttons)

- Graphics: `src/gfx.js` (Low, Medium, High; picked automatically, or in the pause menu)
- Phone apps: `store/` (see `store/README.md`)
