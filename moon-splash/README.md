# Pedro · Moon Splash
One-finger 3D game (Three.js 0.170): a baby orca tries to jump to the Moon while a kraken chases it.
Hold = dive, let go = rise and leap. In the air: hold = spin, let go = line up to land.

- Build: `npm install`, `node build.mjs` (makes `index.html` to play, `dist/page.html` to publish)
- Test: `node test/soak.mjs` (robot runs), `node test/browser.mjs phone|desk|land <folder>` (buttons and pictures)
- Prices, goals and creatures: `src/data.js`. Speed and difficulty: `src/sim.js`.
