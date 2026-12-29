# Pedro · Timber Towers
One-finger 3D runner (Three.js 0.170). Sprint along skyscrapers while they topple like dominoes and leap to the next one before the crash.

- `src/game.js` rules (no drawing), `src/data.js` districts, runners, prices, `src/models.js` + `src/shapes.js` shapes, `src/world.js` picture, `src/audio.js` sound, `src/main.js` screens and controls
- Difficulty: `MODES` in game.js, plus `sv.skill` in main.js, which moves up or down after each run
- Build: `npm install`, `node build.mjs`. `index.html` is the complete game; `dist/page.html` is what gets published.
- Tests: `node test/bots.mjs` (robot players), `node test/look.mjs phone|desk|land <folder> basic|tour|all`
