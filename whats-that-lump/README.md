# Pedro · What's That Lump?
One-finger 3D game (Three.js 0.170). You are a creature hiding under a blanket. Hold and drag to sneak, pull snacks under, grow, and let go to hide when the sleeper wakes. Swallow the sleeper before sunrise.

- `src/field.js` blanket shape, in JS and GLSL (keep both in step)
- `src/game.js` rules, `src/data.js` worlds, sizes and prices, `src/models.js` toys and creatures, `src/world.js` picture, `src/audio.js` sound, `src/main.js` screens and controls
- Build: `npm install`, `node build.mjs`. `index.html` is the complete game; `dist/page.html` is what gets published.
- Tests: `node test/bots.mjs` (robot players), `node test/look.mjs phone|desk|land <folder> basic|tour|wide`
