# Pedro · Lickety Swing
One-finger 3D game: a frog swings through an endless garden by its tongue. Hold to stick, let go when the tongue is gold.
- Build: `npm install`, `node build.mjs` (makes `index.html`, and `dist/page.html` for publishing)
- Rules and difficulty: `src/sim.js`. Zones, frogs, goals: `src/data.js`.
- Tests: `node test/soak.mjs` (robot player), `node test/flows.mjs` (all buttons)

- Graphics: `src/gfx.js` (Low, Medium, High; picked automatically, or in the pause menu)
- Phone apps: `store/` (see `store/README.md`)
- Look: `art/` holds the painted skies, far islands and menu icons from Pedro's game Sky Archer (reused from `hatchfire/art/`), and the menu font is Lilita One. Outlines, baked soft shading and bee fuzz are made in code (`src/gfx.js`, `src/frog.js`, `src/world.js`).
- Quick pictures while working: `node test/quick.mjs $PWD/index.html name 0 title,play,z1`
- Store pictures: `node make-store.mjs`, `node test/store-shots.mjs <folder>`, then `python3 test/store-art.py <folder>`
