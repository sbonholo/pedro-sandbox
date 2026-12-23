# Pedro · Zero Gravity Racing

Pedro's ZERO GRAVITY RACING: a 3D space racer. Five tracks, ten ships, blue rocket engines, and a leaderboard of everyone's best times.

Play: https://claude.ai/artifact/4NbdYESYNuXA6Fop9XWjTo

## On the menu

- **Track:** Asteroid Highway, Nebula Rush, Black Hole Circuit, Planetary Ring, Galaxy Storm.
- **Opponents:** Easy, Normal, Hard, Extreme, Impossible. On Extreme and Impossible the other ships are faster than yours, so you need boost, drift boosts and clean lines.
- **Length:** 1, 3, 5 or 10 laps.
- **Leaderboard:** best race, time trial and lap times for every track. Everyone who opens the game from its Claude link shares one board.

## Build your own track

Press **Build** next to the track name. Draw a loop on the pad (or start from Oval, Bean, Figure 8 or Random), give it a name, and pick the length, hills, corkscrew, obstacles and the space around it. Then **Race it**, **Test drive** or **Save**. Saved tracks appear in the track picker on the menu (up to 12, kept on this device). The game rounds off turns that are too sharp and lifts the road into a bridge where it crosses itself, so every drawing can be raced. In a friends race, a built track is sent to everyone automatically.

## Race friends

Press **Race friends**, then **Make a race**. You get a 5-letter code: send it to your friends. They press Race friends, type the code and press Join. Up to 10 players. The player who made the race picks the track and length and presses **Start race**. In friend races the ships pass through each other, so nobody can be knocked out by lag. Everyone must be able to open the game's Claude link (the owner shares it with them).

## How to play

| | Phone or tablet | Computer |
|---|---|---|
| Steer | Arrow buttons on the left | A and D (or the arrow keys) |
| Gas | Automatic (change it in Settings) | W |
| Brake | BRAKE | S |
| Turbo boost | BOOST | Space |
| Drift | DRIFT | Shift |
| Barrel roll (a quick hop sideways) | ROLL buttons above the arrows | Q and E |
| Back to the middle of the road | | R |
| Pause | Pause button | Esc |

- Orange arrows on the road are boost pads.
- Blue strips refill the boost bar. Drifting refills it a little too.
- Steering: tap for a small move, hold for a big one. Let go and the ship straightens up.
- Drift boost: hold DRIFT through a turn until the sparks under the ship turn blue, then let go for a free burst of speed.
- Rocks with a red blinking light, glowing orange debris and pink energy curtains slow you down.
- Where the road splits, the left lane has boost pads and the right lane refills boost.

The first race shows this in three steps. **How to play, Show me** plays them again.

## For the next session

- Read `ARCHITECTURE.md` first. It lists every module and what is and is not built.
- Tune the driving in `src/game/sim.js` (`TUNE` and `DIFFICULTY`). Tracks, their looks and hand-placed obstacles are in `src/track/tracks.js`.
- After changing the track or the physics, run `node tools/sim-test.mjs` and `node tools/builder-test.mjs`. They run whole races without graphics and must end with `OK`.
- To publish, run `node tools/make-artifact.mjs` and publish `dist/zero-gravity-racing.html` with the files listed in `dist/files.json`. Keep the page's `db` and `user` capabilities (see ARCHITECTURE.md, Leaderboard).
- This is a browser game on Three.js 0.170. No build step: any static file server runs it.
