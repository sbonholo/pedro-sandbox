# Zero Gravity Racing: architecture and Stage 1 report

Version 0.24.0, 30 Dec 2026. Stage 1 of the blueprint ("core game"), with a few cheap pieces of later stages. Version 0.2.0 reworked the steering (see "Steering" below).

## How it works

One page (`index.html`) loads one entry module (`src/main.js`). `main.js` builds the world once, then runs one loop: read input, step the race, place the ships and camera, draw.

The key idea: **the race runs in track coordinates.** A ship is at `(s, d)`: `s` metres along the lap and `d` metres to the right of the centre line. The road is a closed curve with a frame (forward, right, up) at every 3 metres. Because ships stick to the road's own "up", the road can bank, climb and roll through a full corkscrew, and the same simple physics still works. That is the zero gravity in the name.

```
index.html              page, styles, HUD and menu markup
src/main.js             boot, game loop, states (menu / countdown / race / finished / paused), camera, effects wiring
src/three.js            the only import of the vendored Three.js build
src/core/util.js        maths helpers, seeded random, noise (also runs in Node)
src/core/input.js       keyboard and on-screen buttons as one set of controls
src/core/audio.js       engine, effects and music, all made in code (Web Audio)
src/core/save.js        settings, ship look and records in browser storage
src/track/data.js       the track as pure maths: curve, frames, width, racing line, everything placed on it
src/track/circuit.js    makes race circuits from straights and corners
src/track/levels.js     the Levels game: builds level n and its opponents
src/track/mesh.js       the track you see: deck, edge lights, walls, gantries, pads, rocks, barriers
src/game/sim.js         ship physics, AI drivers, collisions, laps, checkpoints, positions (pure maths)
src/ships/ship.js       the ship, built from code, flames, glow, soft shadow
src/world/space.js      baked nebula sky (also used for reflections), stars, planets, asteroid fields
src/world/rocks.js      asteroid shapes
src/fx/fx.js            engine trails, sparks and fireworks, speed streaks
src/ui/tutorial.js      the first race teaches itself in three steps: steer, boost, blue arrows (the store version has the same file)
src/ui/tutorial-kit.js  draws the tutorial (shared file, do not edit here)
src/ui/hud.js           race HUD, minimap, menu and the sheet with every panel
vendor/                 Three.js r170, its post-processing add-ons, and the Oxanium font (no CDN at runtime)
tools/sim-test.mjs      runs whole races in Node and checks nobody gets stuck
tools/tutorial.test.mjs plays the tutorial in a real browser (runner: scripts/tutorial-test in sbonholo/formigo)
tools/make-artifact.mjs makes the page that is published as the Claude Artifact
```

`src/track/data.js` and `src/game/sim.js` never touch graphics, so the whole race can be tested in Node in two seconds.

## What is in Stage 1

- **Tracks:** five (see version 0.3.0 above). Asteroid Highway, 7.2 km since 0.7.0, Banked sweeps, climbs and drops, a full corkscrew, a tight S section, a see-through grating bridge, a narrow section, and a split road (boost pads on the left, boost refill on the right).
- **Ships:** five designs (Falcon, Manta, Dart, UFO, Rhino), eight paints, five engine colours. Flames and trails grow with throttle and boost.
- **Driving:** momentum, braking, drift, wall scrapes, slopes, and a barrel roll that hops the ship 7 metres sideways.
- **Boost:** an energy bar. It drains while boosting, refills slowly, quickly on blue strips, and a little while drifting. Orange pads give a free kick.
- **Race:** 10 ships, countdown, 3 laps, 3 checkpoints with split times, positions, minimap, finish fireworks, results table.
- **AI:** each driver has its own top speed, skill and lane. They brake for turns, follow a racing line, dodge rocks, debris, barriers and slower ships, pick a lane at the split, and boost on straights. They make mistakes sometimes.
- **Hazards:** rocks with red beacons, debris that slides across the road, half-width energy curtains.
- **Modes:** Race (five levels, 1 to 10 laps) and Time Trial.
- **Graphics:** three levels. Best adds smooth edges and speed blur; Balanced keeps the glow; Fast turns post-processing off. The game steps down by itself if the picture is slower than about 26 frames a second.
- **Sound:** engine pitch follows speed and boost, wind, effects, and a music loop. All made in code.
- **Saved on the device:** settings, ship look, best lap, best race per difficulty, best time trial, wins.

## Version 0.24.0: no memory leak

Every track change left pictures and buffers behind on the graphics chip. The fixes made in the phone app (formigo, 26 Dec) are now in this source too: materials freed after the first new picture (`oldMats`, `draw()`), rock shapes and road pictures made once, the sky kept as one cube, no depth memory for flat buffers. Pictures used only inside a shader go in `group.userData.free`. Check: changing track many times must not raise the number of textures, framebuffers or buffers.

## Version 0.23.0: the picture is never blocky

On slow phones the automatic speed control went down to 655 x 301 dots with no glow and no edge smoothing, and saved that. Now `FLOOR` in main.js is the least the picture is ever drawn with (1.5 dots per screen point, 1.25 only when a race runs under 26 pictures a second on Fast). Every level keeps the glow and edge smoothing; Fast saves time with a smaller glow buffer, no speed blur and fewer rocks. Balanced draws up to 2 dots per point. FXAA also sharpens fine detail a little. Saves from before (settings.rev below 2) start again on Balanced. Older notes about lower limits are out of date.

## Version 0.22.0: harder rivals

Upgrades had made every level easy: a good player with half the upgrades won Impossible by 19 seconds. All five levels in `DIFFICULTY` (sim.js) have faster rivals that take bends better. For a good player in the right ship: Easy to Hard can be won with no upgrades, Extreme needs a few, Impossible needs nearly all. `tools/level-test.mjs` measures it; run it after changing rivals, upgrades or ships.

## Version 0.21.0: ships that look like real aircraft

The hulls looked see-through because many pieces were inside out (faces pointing inward), and the engine glow washed out their colour. All shapes are new, in `src/ships/hulls.js`. Every solid goes through `solid()`, which turns the faces outward and smooths them; use it for every new part. Each ship starts from a known kind of aircraft with its own details: Falcon twin-tail fighter, Manta stealth flying wing, Dart delta interceptor, UFO flying saucer, Rhino armoured attack plane. Keep that rule for new ships: the outline has to be recognisable, but never a copy of one real aircraft. Older notes below about ship shapes describe the previous designs.

## Version 0.20.0: five ships, one for each track

The family asked for the ships back (they were out in 0.17.0 to 0.19.0). `SHIPS` in sim.js has the strengths and `home`, the track each ship is made for: Falcon on Asteroid Highway, Manta on Black Hole Circuit, Dart on Nebula Rush, UFO on Planetary Ring, Rhino (new, armoured) on Galaxy Storm. On its home track a ship has `HOME` times (3.5%) more top speed. To give a ship another track or character, change its line in `SHIPS` and run `node tools/ships-test.mjs`: every ship must be the fastest on its own track, and the averages over all tracks should stay within about 1%. Upgrades (`save.garage.parts`) are shared by all ships. Computer ships only look different.

## Version 0.19.0: upgrades you can feel

The ship without upgrades is unchanged. Each level in `kitOf()` is bigger: Speed 15 km/h, Curves (was Turning) 5% more top speed in curves plus quicker steering, and Pickup, Turbo and Armor about twice as strong. On an empty road all 15 levels together make a lap about 18% faster, and every jump and bend still works (`tools/feel-test.mjs` drives both ships).

## Version 0.18.0: the ship follows the road

Pedro lost control in "little curves". Two causes, both fixed:
- **Hard corners after loops.** `addLoops()` in data.js joined the end of a loop to the road at an angle of 3 to 11 degrees. The join is now rounded off.
- **Quick left-right wiggles** (bends of about 50 m) threw the ship sideways faster than a person can react. The player's ship now follows the road by itself in `move()`; the arrows only choose where on the road it is. A long bend (`bendAt()`, averaged over 120 m) taken too fast still costs speed (`TUNE.scrub`) and pushes the ship out a little (`TUNE.push`). Computer ships drive as before. This replaces the older steering notes below.

Also: the ship straightens faster when the arrow is let go, it is led to one side before a split in the road, and the camera follows the road averaged over 120 m. `tools/feel-test.mjs` fails if a road has a hard corner or if a ship nobody steers touches a wall.

## Version 0.17.0: one ship (undone in 0.20.0)

Pedro asked for one ship with one speed. Manta, Dart, UFO, their pilots and the strengths of each ship were taken out (the code is in commit b4f5665). Only paint, engine glow and upgrades differ. Upgrades bought for the other ships were paid back in coins when an old save is loaded.

## Version 0.16.0: smoother, coins and upgrades, throwing asteroids

**Lag.** `warm()` draws the whole scene once behind the loading screen, through the same passes as a race. Before, shaders were built for the wrong output, built again, and some only during the race. Call it after anything that changes the scene or the passes. `tuneSpeed()` lowers the picture size and then the graphics level when a second runs below 50 frames, and never raises it during a race (each change is a small freeze). `QUALITY.px` caps the dots drawn on big screens. Rivals further than `farShip` metres are one simple mesh (`Ship.setFar`). Everyone starts on Balanced; old saves on Best were moved once (`settings.rev`).

**Coins and upgrades.** `save.garage = { coins, parts }`. 1st place in a race, or in a friends race with 2 or more players, pays `WIN_COINS`. `parts[i]` is 0 to `MAX_UP`; `kitOf()` in sim.js turns it into numbers. Only on this device. Autopilot runs earn nothing.

**Throwing asteroids.** `THROW` and `throwFrom()`, `addShot()`, `fly2()` in sim.js. Only players throw. In friend races each player publishes the newest throw (`th`) and who hit them last (`hb`). The player who is hit decides it on their own screen; the others then remove that asteroid. Test: `node tools/throw-test.mjs`.

## Version 0.15.0 (the ships were taken out in 0.17.0): ships that differ, pilots, pausing together

**Pausing a friends race** (`freezeOnline()`, `pauseTogether()` in main.js): a pause by anyone stops everyone. Each player publishes `pn` (newest pause known) and `pr` (pause agreed to end); the race goes on after 3, 2, 1 when every player still racing has `pr === pn`. Finished or gone players are not waited for. After 20 seconds of waiting a player can go on without the others (`pf`).

**Pilots:** `pilotGeometry()` in ship.js, placed by `pilot` in `DESIGNS`; heads turn with the steering. **UFO:** the fourth ship, with an alien. A fifth is planned: Pedro's family will send ideas.

Each design has its own shape and its own strengths. Numbers: `SHIPS` in game/sim.js (same order as `DESIGNS` in ships/ship.js); the bars on the Ship screen come from `shipBars()`, worked out from them.

- Falcon: the middle of the road, unchanged, so old times still count. Manta: slow but turns, accelerates and survives best. Dart: fastest with the biggest turbo, but hard to turn and fragile. UFO: quickest pickup, turbo lasts longest, weakest armor.
- Only the player's ship uses these numbers. Opponents get theirs from the difficulty, whatever they look like. In friend races everyone's own ship counts.
- A design lists its nozzles in `engines`; flames and glow follow it (four at most).

## Version 0.14.0: every screen fits a phone

No panel scrolls and no word is cut off, from 320x568 up, upright and sideways.

- Upright panels are one column; sideways, `.split` panels are two. How to play and Build have pages (`#hTabs`, `#bTabs`).
- `hud.refit()` makes long words tighter, then smaller (11 px at least), then two lines. Call it after changing text in a button or picker.
- Smallest text is 11 px, tap targets are 44 px.
- `tools/screens-test.cjs` opens every screen at 17 sizes and reports anything that scrolls, is cut off, overlaps or is too small. Run it after any change to a screen.

## Version 0.13.0: live ship preview

The Ship screen has its own room (`src/ships/garage.js`): a turntable with a live ship that changes as you pick a design, paint or engine glow. While it is open only that room is drawn. The camera is aimed with `setViewOffset` so the ship is centred in `#shipStage` on any screen. Picking an engine turns the ship round to show the engines and fires them up. Drag to spin, arrows to change design.

## Version 0.12.0: Levels and stars removed

Pedro asked to take out the Levels game and the stars. Gone: levels.js, circuit.js, tools/levels-test.mjs, the Levels screen, star trails. The big button on the menu is now Race. Loops, tunnels, jumps and the five tracks stay. Level progress stays in the save (`levels`). To bring them back, look at commit 566ae6a. Leaderboards started fresh, because stars gave free speed.

## Version 0.11.0: loops, star trails, neon tunnels (stars removed in 0.12.0)

Pedro asked for funner maps.

- **Loops:** `feat.loops: [{ f, r, side }]` on a track. `addLoops()` in data.js rebuilds the road with the loop in it and moves every other feature so it stays in place. `td.loopAt(s)` says if a point is in a loop. Hazards near a loop are removed. A loop needs about 122 m of nearly straight road on each side; circuit.js finds such places for levels.
- **Star trails** (`feat.stars`) and **neon tunnels** (`feat.tunnels`) are placed by themselves on every track, built ones too. Each star gives a little boost, a full trail gives a burst of speed. Only the player collects them; they come back every lap.
- Built tracks have stars and tunnels but no loops.
- Leaderboards and level times started fresh again (`rev`).

## Version 0.10.0: steering that holds, harder tracks

Pedro said the movements got worse and asked for harder maps.

- **Steering** (`move()` in sim.js): in bends tighter than about 130 m the old grip limit threw the ship into the wall even with the arrow held. Steering into a bend now always holds the road (`TUNE.hold`) and costs speed when too fast (`TUNE.scrub`). The stick answers faster. AI ships use their own rules and did not change.
- **Camera:** a little further back, follows sideways faster, sways less, no shaking during boost, shorter and milder slow motion in jumps (slow motion was taken out in 0.16.0).
- **Levels:** a jump from level 1, snakes (left-right-left swings on a straight, `snakes` in circuit.js), narrow stretches, bigger drops and gaps, more and faster obstacles, also on the way down a drop. Faster opponents. Level times on the device start fresh; levels won are kept.
- **The five tracks:** jumps on all of them, narrow stretches, more obstacles. `rev` went up, so leaderboards start fresh.
- `node tools/feel-test.mjs [levels]` prints steering in numbers and races a phone player who never brakes. Run it after any change to steering or levels.

## Version 0.9.0: no Formula 1

Pedro asked for everything Formula 1 to go and everything else to stay. Removed: the Grand Prix track, grandstands and crowd, pit garages, start lights, grid boxes, red and white kerbs, and advert boards. Kept: Levels with the same tracks, drops, jumps and corkscrews. The sunset sky from Grand Prix is now a sky for levels. Do not bring race-circuit scenery back: the theme is space.

## Version 0.8.0: Levels (Grand Prix and its scenery were removed in 0.9.0)

Pedro asked for a Formula 1 style track, and levels that get harder, more fun and different every time you finish 1st.

- **`src/track/circuit.js`** draws circuits as straights joined by round corners. Give it corner points `[x, z, radius]` and a wish list (drops, jumps, corkscrews); it puts each on a straight long enough for it, starts the race on the longest straight, and turns the corner after a drop into a giant one. A drop is a steep fall plus a slow climb spread over the rest of the lap, so the loop always closes. `SHAPES` holds our own seven layouts.
- **`src/track/levels.js`**: `levelDef(n)` builds level n from its number alone, so it is the same for everyone and the levels never run out. The shape, sky, colours, mirror image, drop height, number of jumps, road width, corner size and obstacles all come from n. `levelAI(n, losses)` sets the other ships: from slower than Easy at level 1 to as fast as Impossible at level 30. After two losses in a row on the newest level they slow down 1% per loss, up to 5%.
- **Playing**: `startLevel(n)` in `main.js`, mode `level`, 2 laps. 1st place opens the next level. Progress is `save.levels = { open, tries, best }`, on this device only. Level times do not go on the shared leaderboard.
- **Circuit dressing** (`def.gp`, in `mesh.js`): five start lights (`trackMesh.lights()`), grid boxes, kerbs, grandstands (`td.stands`, placed in `data.js`), pit garages and boards with made-up brands. Rocks keep clear of the stands.
- **Fixed**: changing the graphics level while paused rebuilt the track and broke the race that was on. It now waits until you are back on the menu.
- `node tools/levels-test.mjs 40` builds and races the first 40 levels with ten ships and with a simple keyboard player.

## Version 0.7.0: gaps to jump and the big drop

Pedro asked for a break in the track that you fly over with a cool animation, and a ramp down a very long drop into a curve. Both are on Asteroid Highway.

- **Gaps** are a track feature: `feat.jumps: [{ f, len, up, g }]` in `tracks.js`. `data.js` turns each into a 36 m ramp (`lift`, `liftAt`) and a stretch with no road (`gap`, `gapAt`). `strip()` in `mesh.js` follows the ramp and skips the gap, so every ribbon (road, barriers, rails) is cut at once. Keep rocks away from the 300 m after a jump; keep the 90 m before it straight.
- **Flying** is `fly()` in `sim.js`: height `h` above the road's line, launch speed `up`, pull `g`. Above 2 m nothing on the road can be touched. The last 90 m before a ramp speeds slow ships up, so only letting go of the gas makes you fall. Falling puts the ship 14 m past the gap at 35 m/s. A landing gives the player 25 boost.
- **Tricks**: steering while leaving the ramp picks a double corkscrew that way, straight gives a backflip. `placeShip()` draws it from `airT / airDur`; it changes nothing in the physics.
- **Slow motion** (taken out in 0.16.0, because it felt like lag) in the middle of a jump scales the time given to `sim.step`, so the race clock slows too and times stay fair. It is off in friend races and with reduced motion.
- **The drop**: `ctrl` climbs to y = 350 and dives to y = -126 at up to 62 degrees. Slopes steeper than 0.25 pull ships faster (`move()`), so they pass 800 km/h. `cam.dive` and `cam.pitch` in `updateCamera()` make the view tip over the crest.
- **Records**: the track is longer, so its times start fresh. `rev: 2` on the track and `trackKey()` in `board.js` give it new record names. Old times stay stored but are not shown.
- Friend races send `y` (height; `h` was already the host flag), `au` (progress through the jump) and `tk` (trick).

## Version 0.6.0: the new look

Pedro sent a reference picture (a screenshot of another racing game) for the mood: sunny blue space, huge broken rocks, hard sunlight, a fast smeared road, orange and white barriers, a big ship with wide blue jets. The mood was followed; ships, tracks, names and layout are this game's own.

- **Road** (`mesh.js`): ribbed steel with dark channels. `smear()` makes a copy of the road picture blurred along the direction of travel; it fades in near the ship with speed (motion blur for one extra texture lookup). `bakeSun()` works out once per track where rocks shade the road and stores it as a 48-wide picture; `sunlit()` makes road and barriers dim the sun with it. Some of the shade comes from loose rubble that is not drawn. The deck is 12 lanes wide in mesh so it does not ripple in the corkscrew.
- **Rocks** (`rocks.js`): cut by random planes so they look broken, with a height picture laid on from three sides for pits and cracks.
- **Ships** (`ship.js`): new hard-edged hulls (`loft()`), big engines, light plates, race numbers, wide jets that partly cover what is behind them so the colour survives a bright road.
- **Themes**: `edge` (barrier colour), `sunPower`, `giants`, and `sky.mist` are new and optional.
- **Camera** closer and higher. Rivals right in front of the lens are hidden. Place numbers (`Tags` in `fx.js`) float over ships up to 260 m ahead.
- **Boost pads are now blue arrows and boost refills are green** (they were orange and blue).
- **Speed display** moved to the lower right corner, or under the place number on touch screens.
- **Cost:** Balanced and Fast use cheaper rock, road and barrier materials. Measured in a software renderer at phone size, drawing takes about 10% longer than 0.5.1. Real phones not measured.

## Version 0.5.1: smoother, sharper, no zoom on phones

- **No page zoom.** iPhones ignore the page's "no zoom" setting, so two fingers at once (steer and boost) zoomed the page. The zoom gesture is now cancelled in `main.js` (gesture events, two-finger moves, double taps), and the page styles block pinch and double-tap zoom everywhere (`touch-action`), while panels still scroll.
- **Smooth motion.** The physics runs 120 steps a second, but ships were drawn at the last step, so they shook slightly when frames came unevenly. `sim.js` now keeps each racer's previous step and `viewOf()` in `main.js` draws ships and points the camera between the two. In a test with uneven frame times the shake in on-screen speed fell from 24% to 4%.
- **Sharper on phones.** Phones start at full sharpness (the automatic resolution still steps down if a phone is slow, now to 60% at most), and when the graphics chip cannot smooth edges itself an FXAA pass removes jagged edges.

## Version 0.5.0: build your own track

- `src/track/builder.js` (no graphics, tested in Node by `tools/builder-test.mjs`) turns a design `{ name, loop: 24 points, opts }` into a track definition. It smooths the drawing, starts the race on the straightest part, scales it to the chosen length, adds hills, then repeats until the track is safe: it rounds off any turn tighter than 125 m (and only grows the track, up to 1.6 times, if that is not enough), flattens hills steeper than 30%, and lifts the later part of the road 75 m wherever it crosses itself. A corkscrew goes on the straightest 270 m. Obstacles use the same automatic placer as the other tracks.
- The same design always gives the same track and the same id (`c` + a hash), so a friends race sends only the design (about 300 bytes in the host's start order) and every screen builds the identical road; leaderboard times for a built track are kept under its id.
- `src/ui/builder.js` is the screen: a drawing pad with a live top-down preview (colour shows height, amber dashes show the corkscrew, red dots show rocks), shape presets, name, option pickers, Race it, Test drive, Save and Delete. Built tracks are saved on the device (`save.custom`, up to 12) and listed after the built-in tracks in the menu's track picker.
- Tested: 8 shapes (presets, a wobbly square, a spiky star) on short and long settings all come out the right length with no turn under 125 m, and 10 AI ships finish each one; drawing with the mouse, saving, reloading, racing, phone layouts; a three-player friends race on a built figure eight, where all three screens built the same track.

## Version 0.4.0: race friends with a code

- `src/net/friends.js` uses the Artifact's live `room`. Making a race picks a 5-letter code (no I, O, 0 or 1) and joins the named room `zg-<code>`. Joining with a wrong code finds no host within 5 seconds and says so; an 11th player is turned away.
- Everything goes through each player's presence (about 30 updates a second while racing): distance, position across the road, angles, speed, boost and drift flags, roll, lap and finish time. The host's presence also carries the track and length and, to start, a start order (`go`) listing the players in grid order. A new `go` starts the countdown on every listed screen. Presence works for every player the platform lets in, so no event permissions are needed.
- Each screen runs only its own ship (`Sim` mode `online`). Other players are drawn from their reports, moved on by their speed between reports, with no collisions between them. Places come from finish times, then distance. Results update live as friends finish.
- A friends race cannot be paused for one player: the pause screen opens and the race goes on. Friend race times go on the best-lap board only.
- Tested with three pages in one browser and a stand-in for the room: wrong code, lobby list, start, three-way race to the finish with matching results on every screen, and a second race. Not yet tested on the real room service with several people.

## Version 0.3.0: tracks, levels, race length, leaderboard, phone speed

Pedro asked for a leaderboard, a choice of tracks and length, harder opponents, and a smoother game on the phone.

- **Five tracks** in `src/track/tracks.js`: Asteroid Highway (hand-placed obstacles), Nebula Rush (long and fast, pink nebula), Black Hole Circuit (short, twisty, two corkscrews, a black hole with a spinning disk), Planetary Ring (a wavy circle above a ringed planet), Galaxy Storm (a figure eight that crosses itself 150 m apart, lightning flashes). The four new tracks get their pads, recharge strips, rocks, debris and curtains from `autoFeatures()` in `data.js`, seeded so every device gets the same track. Each track has its own sky colours, fog, sun, planets and rock colour (`theme`).
- **Five levels**: Easy, Normal, Hard, Extreme, Impossible (`DIFFICULTY` in `sim.js`). Extreme and Impossible ships are faster than the player's top speed, grip harder and boost more. In the tests the autopilot finishes 1st on Easy and last on Impossible on every track.
- **Race length**: 1, 3, 5 or 10 laps.
- **Leaderboard** (`src/core/board.js`): the Artifact's `db` store holds one document per player, `times/<player id>`, with their best time on every board. Rules: everyone reads `times`, each player writes only their own document, and only the owner can change anyone else's. Names come from the `user` capability and are never stored. A player who can only view the artifact sees the board but cannot add times. Outside the Claude viewer, or if the store does not answer, the board shows this device's times.
- **Phone speed**: a real bug made the glow effect draw at the screen's pixels times the pixel ratio again (up to 2.25 times too many pixels): fixed in `buildComposer()`. On phones the glow is now worked out at half size. The picture size now adjusts itself every second to stay near 60 frames a second, and the graphics level drops a step if that is not enough. Shaders are prepared at load and after a track change, so the first boost or crash does not stutter. The minimap draws less often on phones. Balanced graphics has fewer, simpler asteroids.

## Steering (version 0.2.0)

Pedro asked for the left and right movement to feel better. What changed, all in `move()` in `src/game/sim.js`:

- **The stick sets a sideways speed.** Holding left or right points the nose a set angle away from the road, up to 26 metres a second sideways (it was 17). The stick builds up over a quarter of a second, so a tap is a small nudge and a hold is a full move. Letting go straightens the ship quickly.
- **The track carries the ship round gentle bends.** On wide sweeps the ship mostly follows the road by itself. Real turns get no help and still need steering, braking or a drift.
- **Drift is worth using.** It allows a much bigger nose angle and more grip, the tail slides out, and holding a slide for 0.6 seconds charges a free boost that fires when DRIFT is let go. Sparks under the ship show the charge: white, then blue (boost ready), then orange (bigger boost).
- **Barrel roll.** Q and E, or the ROLL buttons on a phone. One full spin and a 7 metre hop sideways, with a one second wait before the next.
- **You can see it.** The ship banks harder, the nose is drawn turned a little further than the physics says, the camera trails behind the ship and leans into the turn, and vapour streams off the wingtips in a hard turn.

The AI drivers still use their own steering code and did not change.

In the tests the simulated beginner's laps went from 44.7 and 40.8 seconds to 41.0 and 38.4, and wall hits over two laps from 9 to 2.

## How it was tested

- `node tools/sim-test.mjs`: full 10-ship races on all three difficulties (everyone finishes, no ship stuck), a player who never steers, two simulated keyboard players who only press left and right, a barrel roll, and a drift boost. Laps: AI 36 to 42 s, simulated beginner 38 to 41 s.
- Headless Chrome at 1366x768, 844x390 (touch) and 390x844 (touch): menu, ship picker, settings, help, a full race to the results screen, time trial, pause, pause when the tab is hidden, every key, the touch buttons, saving and reloading. No console errors, no tap target under 44 px, no page overflow.
- Screenshots were looked at on all three graphics levels.

One real bug was found this way: with smooth edges on, the flame shader took a power of a slightly negative number, which turned the whole picture black. It is fixed (the value is clamped), and noted in `src/ships/ship.js`.

## Not verified

- No test on a real phone, tablet or graphics card. The test browser draws in software at a few frames a second, so real speed is unknown.
- Sound and music were checked for errors, not listened to.
- Not driven by a person yet. Handling was tuned against simulated players only.
- The blueprint mentions a reference picture. It did not arrive with the request, so the look follows the written description.

## Not built yet (and not pretended)

The menu only has buttons that work. These parts of the blueprint are for later stages:

- Career, Tournament, Free Roam.
- Online multiplayer (racing other people live). The leaderboard is shared, but each race is still against AI.
- Currency, XP, levels, unlocks, achievements, daily missions.
- Tilt steering (the Artifact viewer blocks motion sensors unless the page is given that capability), gamepad, a slide-to-steer pad on phones.
- Vertical loops, jumps, real-time shadows (ships have soft blob shadows).

## Next steps

1. Pedro plays it on his phone and on a computer and says what feels wrong.
2. Tune from that: steering numbers (`vLat`, `vLatDrift`, `dash*` in `TUNE`), AI speed, obstacle places, glow.
3. Stage 2 polish: real shadows on Best, ship detail, more sound.
4. Stage 3: a second map is mostly a new `FEAT` list and control points in `src/track/data.js` plus a new sky colour set.
5. If it grows past a test, move it to its own repo `pedro-zero-gravity-racing`.

## Store version

`node tools/make-store.mjs` turns this folder into the web part of the iPhone and Android apps. See `store/README.md`.
