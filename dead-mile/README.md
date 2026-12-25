# Dead Mile

An original 3D zombie survival story in five chapters, on Three.js 0.170. Play: https://claude.ai/artifact/7KEKDS1XuKyQ3BjvyiypsZ

You are Jonah Reyes, a tow truck driver. His daughter Mara is locked inside the radio station on Signal Hill, forty miles up Route 9. Every chapter is one stop on that road.

Open `index.html` to play. It is one file, with nothing loaded from other sites.

| Mile | Chapter | What happens |
|---|---|---|
| 0 | The Yard | Get your pistol, fit a battery in the truck, open the gate with walkers on it |
| 9 | Pell Crossing | Find three fuel cans in a foggy town. A car alarm goes off |
| 21 | Halvorsen Farm | Start the generator, take the shotgun, hold the farmyard against the corn |
| 34 | Blackwater Bridge | Cross a jammed bridge in a storm, take the rifle, turn the winch, stop the Warden |
| 40 | Signal Hill | Start the station generator and hold out for 90 seconds |

## Change it

1. `npm install`
2. Edit the files in `src/`
3. `npm run build` makes `index.html` and `dist/artifact.html` (the one to publish)

| File | What it does |
|---|---|
| `src/main.js` | The hero, guns, walkers' brains, story steps, screens, saving |
| `src/levels.js` | The five chapters: every building, car, walker, pickup and line of the story |
| `src/world.js` | The building kit (roads, cars, buildings, trees, lamps, fire, sky, rain), what is solid, and the map walkers use to find their way |
| `src/char.js` | How bodies move: feet that plant, arms that reach the gun, walkers that shamble, lunge, fall and crawl |
| `src/rig.js` | The skeleton everybody shares, and the list of people |
| `bake.mjs` | Sculpts the hero and the four kinds of walker into `gen/*.bin` (delete a file to sculpt it again) |
| `src/tex.js` | Road, brick, wood, rust and the rest, painted in code |
| `src/sfx.js` | Builds every sound (gunshots, moans, steps, rain, radio) |
| `src/audio.js` | Plays the sounds in 3D |
| `src/post.js` | Glow, film grain, colour, smooth edges |
| `src/ui.js` | Keyboard, mouse, touch, and the saved game |

Easy things to change, all near the top of `src/main.js`: guns are in `WP` (bullets, damage, speed), walkers are in `ZT` (health, speed, bite), and what you carry at the start of a chapter is in `KIT`. Story text and the things to do are the `steps` lists in `src/levels.js`.

## Test

`node tools/test.mjs run:0:4 640 360` lets a robot play all five chapters in a hidden browser and prints each step it finishes. `node tools/test.mjs look` takes pictures of the title and the first chapter. Set `OUT=<folder>` for where pictures go.
