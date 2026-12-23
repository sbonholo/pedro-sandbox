# Pedro · Slipstream: Apex Drift (Roblox)

The Roblox version of Slipstream: Apex Drift. A drift racing game with the browser version's car physics and drift scoring, ported to Luau.

## Open it
Double-click `dist/SlipstreamApexDrift.rbxlx` (Roblox Studio), press F5.
Publish: File > Publish to Roblox, then File > Experience Settings > Security > Enable Studio Access to API Services (saving and leaderboards need it).

## What is in it
- **Physics** (`src/shared/CarSim.lua`): line-by-line port of the browser game's car.js. 120 Hz, tyres at 240 Hz, weight transfer, combined-slip rear tyre, spinning rear wheel, 6-speed gearbox, clutch kick, handbrake, drift assist, wall impulses. Rain lowers grip.
- **Scoring** (`DriftScore.lua`): angle, speed, steadiness, turn tightness, wall proximity, drift zones; multiplier to x5; clean transition, near wall, long and marathon drift, high speed, perfect zone; chains lost on crash or spin; no points for spinning on the spot.
- **4 cars** (`CarBuilder.lua`), different shapes and handling: Kitsune 86 (light hatch), Ronin S15 (coupe), Titan V8 (heavy muscle), Raiden GT-R (super car). Wheels spin and steer, discs and calipers, interior, headlights (beams at night), brake and reverse lights, exhausts with flames.
- **Customization**: paint (12), finish (gloss, matte, metallic, pearl, chrome), 4 wheel styles, 8 wheel colours, tint, 4 spoilers, front and rear bumpers, skirts, 4 exhausts, decals, race number, interior, ride height, underglow. Applied to the real car.
- **Maps** (`tools/maps.py`): Apex Drift Circuit (grandstands with fans, floodlights, kerbs, clipping zones, pit building), Neon District (city blocks, neon shops, lit windows, traffic lights that cycle, parking lot, intersections), Mount Haruna Pass (2.8 km downhill, hairpins, guardrails, forest, tunnel, mountains). Garage showroom with turntable.
- **Modes**: Free Roam, Practice (live telemetry), Drift Challenge (90 s, medals), Drift Competition (judged run, grade), Time Attack (laps, checkpoints, ghost of your best lap), Touge Battle (race a rival down the mountain).
- **Time and weather**: day, golden hour, sunset, night; clear, cloudy, rain (wet shiny roads, less grip), fog; optional changing cycle.
- **Camera**: chase, drift, close, wide, hood (C).
- **Progression**: cash, XP and levels, cars and tracks unlock by level, 8 achievements, personal bests, a Drift Challenge leaderboard per track.
- **Tutorial**: brand-new drivers get 3 short steps (PLAY > FREE ROAM > a track, drive and steer, hold the handbrake to drift). It moves on when they really do it; Skip (K, L1 or the button), and a Next button if they get stuck. Finished or skipped is saved in the profile (`tut`); older saves never see it. Play it again in Settings. Code: `src/client/Coach.lua` (the box) and the last part of `Client.client.lua` (the steps).
- **Controls**: keyboard (WASD, Space handbrake, Shift clutch kick, C camera, R reset, P pause), gamepad, phone (steering pad, GAS, BRAKE, HANDBRAKE, CLUTCH).

## Sound
Roblox only plays sounds from its own library. Engine, tyre squeal, wind, rain and music need sound ids from the Creator Store: paste them in `Config.Sounds` (ReplicatedStorage > Slipstream > Config). Until then those layers are silent; beeps, clicks and impacts use Roblox's built-in sounds.

## Build
- `python3 tools/make_place.py` builds the place file (and `src/shared/MapData.lua`).
- `python3 tools/check_lua.py src/*/*.lua` checks script structure.

## Not verified yet
Not yet opened in Roblox Studio: the computer was offline when it was built. First Play is the real test.
