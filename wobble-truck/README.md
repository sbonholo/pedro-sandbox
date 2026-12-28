# Wobble Truck
3D physics driving game. Carry wobbly cargo over bumps, bridges, stairs and jumps without dropping it.

Play: https://claude.ai/artifact/VBea1HzsN6HzuDgozFvz2U

- `index.html`: the finished game, open it in a browser
- `src/`: source. Build with `npm install` then `node build.mjs` (writes `dist/index.html` and `dist/page.html`, the page used for the artifact)
- `src/kit.js` and `src/kit.css`: small shared helpers (3D stage, sound, save, buttons)
- `bot.mjs`: a test bot that drives every level at several speeds (`node bot.mjs`)
