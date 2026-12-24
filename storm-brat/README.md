# Storm Brat

You are a baby tornado. Eat everything smaller than you, grow, and throw it at Calm Corp's robots.

- Play: https://claude.ai/artifact/Ji1LES7u62dtABE6pHwi4n
- `index.html` is the whole game in one file. It works offline (the shared high-score board only works in the link above).
- Balance numbers, storms, upgrades and bosses: `src/data.js`. Lands: `src/world.js`. Rules: `src/game.js`. Models: `src/models.js`. Pictures: `src/view.js`. Sound: `src/audio.js`.
- Build: `npm install`, then `node build.mjs`.
- Test: `node test/play.mjs` finishes the whole story and every timed round with the real rules.
