# Pedro · Pace King
3D marathon game (Three.js 0.170). Tap left and right to run, swipe up to jump hurdles, swipe sideways to change lane, grab coins and bottles, fire TURBO, keep your pace in the green, race rivals, win medals and stand on the podium, train, and buy better shoes and healthier food.

- `src/game.js` rules (no drawing): pace, energy, the wall, lanes, jumping, the things on the road, TURBO, sprint zones, hills, rivals, drills, rewards, and the robot player used by the tests. `src/data.js` races, shoes, food, drills, goals.
- `src/runner.js` the athlete and the running, jumping and stumbling motion, `src/world.js` road, scenery, crowd, road items, sparks, podium, camera, `src/bend.js` the curve-and-hill effect, `src/audio.js` sound and the music played by the steps, `src/main.js` screens, saving, goals and controls.
- Controls: any touch is a step. A quick flick up jumps, a quick flick sideways changes lane. Keys: left and right arrows step, W or Space jumps, A and D change lane, Shift fires TURBO, 1 to 3 eat a snack, P pauses.
- Time: each race has `ts` in data.js, the number of race seconds in one real second (10 for the 3K, 28 for the marathon), so the 3K takes about 85 seconds and a marathon about 5 minutes. The scenery goes by 1.6 times faster than real life (`KV` in game.js).
- Rival speeds: `top` in `RACES` (data.js). Set from `node test/bots.mjs`, which plays every race with three kinds of robot (pro, kid, tapper) at three levels and prints their places.
- Build: `npm install`, `node build.mjs`. `index.html` is the complete game; `dist/page.html` is what gets published.
- Tests: `node test/bots.mjs` and `node test/kid.mjs` (robot players, numbers only). `node test/look.mjs phone|land|desk <folder> <script>` opens the game in a hidden browser and saves pictures: `moves` (real swipes, TURBO button, hit, sprint zone, podium), `snack` (snack button and keyboard), `tour` (every screen), `all` (plays every race, drill and the free run, and checks saving), `basic`, `pack`, `ends`, `gait`.
- Save key: `pedro-pace-king-v1` in the browser. A race in progress is saved every km and when paused.
