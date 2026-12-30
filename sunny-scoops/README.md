# Pedro · Sunny Scoops
Play: https://claude.ai/artifact/FiKGpUv2AYdCwhycsL5Pbm

3D beach ice cream vendor game (Three.js 0.170). Chop palms for wood, buy wheels and a cooler at the market, build your own cart at the workbench, buy tubs and cones, then push the cart along the beach and stack the scoops people ask for. Earn money, upgrade the cart, unlock 12 flavors and 3 toppings, build a beach shop that sells for you, build a house, and fish from the pier. You never lose money.

- `src/data.js` every price and number: flavors, toppings, cart upgrades, axes, rods, shop and house levels, fish, food, day length.
- `src/state.js` the saved game, the five first steps (`TUT`), the big goals (`GOALS`) and the three daily jobs.
- `src/world.js` the place: ground height, sea and sky shaders, day and night colours (`KEYS`), boardwalk, market, camp, pier, towels, lamps, collisions. `PL` holds where everything is.
- `src/models.js` palms, the cart (`makeCart`), the shop and house at three sizes, stalls, cone drawing for bubbles and buttons.
- `src/people.js` the body shape, looks and poses. `src/folk.js` beach visitors, the line at the cart, serving and paying, the bell, shop visitors.
- `src/game.js` you, the cart, chopping, building, the day, the big button, the camera, the arrow, the pills. `src/panels.js` every sheet and what its buttons do. `src/fishing.js` the fishing game. `src/audio.js` sounds and the tune, all made by code. `src/ui.js` icons, toasts, sheets. `src/main.js` start-up, controls, picture quality.
- Controls: left side of the screen is the stick, drag the right side to look, pinch or mouse wheel to zoom. The big button does what is near you. Keys: WASD or arrows, E or Space for the big button, B bell, Q park or take the cart, 1 to 9 scoops, Enter gives the cone, G goals, I bag, P or Esc pause.
- Camera: pushing the stick forward and a bit sideways swings the camera round behind you (steering). Straight sideways or backward does not turn it.
- Money: a sale pays each matching scoop's price, plus topping and cone extras, times tips (perfect and fast, umbrella level, streak, food). A wrong cone still pays at least $1. The shop fills a till while you play, and for up to two hours while you are away.
- Build: `npm install`, `node build.mjs` (`--dev` skips the squeeze). `index.html` is the complete game; `dist/page.html` is what gets published.
- Tests: `node test/look.mjs phone|land|desk <folder> <script>` opens the game in a hidden browser and saves pictures. Scripts: `basic`, `tour` (every place and time of day), `play` (the first steps like a real player), `late` (upgrades, flavors, shop, house, fishing, sleeping, saving), `close` (close pictures and camera steering), `monkey` (a wild random player; `RICH=1` gives it money).
- Save key: `pedro-sunny-scoops-v1` in the browser. Saved every 8 seconds, after buying, and when the tab is hidden.
