# Pedro · Pace King
3D marathon game (Three.js 0.170). Tap a left and a right foot button to run, keep your pace in the green, race rivals, win medals and coins, train, and buy better shoes and healthier food.

- `src/game.js` rules (no drawing): pace, energy, the wall, rivals, drills, rewards. `src/data.js` races, shoes, food, drills.
- `src/runner.js` the athlete and the running motion, `src/world.js` road, scenery, crowd, camera, `src/bend.js` the curve-and-hill effect, `src/audio.js` sound, `src/main.js` screens, saving and controls.
- One real second is 10 race seconds, and 1 km of race is 100 m of scenery (`TS` in data.js). A marathon takes about 12 to 20 minutes.
- Rival speeds: `top` in `RACES` (data.js). Set from `node test/bots.mjs`, which prints how fast a runner with given levels can finish each race.
- Build: `npm install`, `node build.mjs`. `index.html` is the complete game; `dist/page.html` is what gets published.
- Tests: `node test/bots.mjs` and `node test/kid.mjs` (robot players, numbers only), `node test/look.mjs phone|land|desk <folder> basic|tour|pack|ends|gait|all` (opens the game in a hidden browser and saves pictures; `all` plays every race and checks saving).
- Save key: `pedro-pace-king-v1` in the browser. A race in progress is saved every km and when paused.
