# Trust Nothing
2D trick platformer. 16 tiny levels where the floor, the spikes and even the door lie to you.

Play: https://claude.ai/artifact/FuEmzeZRGWdqrAgXjWAXhX

- `index.html`: the finished game, open it in a browser
- `src/`: source. Build with `npm install` then `node build.mjs` (writes `dist/index.html` and `dist/page.html`, the page used for the artifact)
- `src/kit.js` and `src/kit.css`: small shared helpers (3D stage, sound, save, buttons)
- `solve.mjs`: proves every level can be finished (`node solve.mjs`, slow for a few levels)
