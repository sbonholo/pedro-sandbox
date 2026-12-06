# Monsterfall: how it is built

## The engine, honestly

The brief asked for Unreal Engine 5 "if the existing development environment supports it". It does not: this game
is built and published from a cloud workspace that can only ship a web page, and there is no Unreal editor, no
asset store and no model, texture or audio files to download. So Monsterfall is a **browser game on Three.js 0.170
(WebGL 2)**, with no build step. It is not an Unreal game and does not look like one. Within that limit, everything
on screen is made by this code: models are assembled from shapes, textures are painted by shaders when the game
loads, animation is computed, and every sound is synthesised.

What that buys: it plays from a link on a computer or a phone, loads in seconds, and the whole source is here.
What it costs: no motion-captured animation, no sculpted characters, no photographic textures, no recorded audio,
no ray tracing. A team with Unreal and an art budget would beat this on every one of those.

## Folders

```
index.html            page shell: styles, HUD, menus, touch buttons, loading screen
src/main.js           start-up, the game loop, screen changes (menu, play, pause, results), settings, benchmark
src/three.js          one place that re-exports the vendored Three.js build and the add-ons used
src/core/             util (maths), config (world numbers), quality (graphics levels), input, audio, save
src/gfx/              renderer + post-processing, texgen (procedural PBR textures), materials, sky + fog + moon,
                      geo (modelling toolkit), fx (particles, lights, trails, telegraphs, portal, shield)
src/world/            collide (collision world), props (cars, lamps, towers...), city (Mission 1 map),
                      fortress (stair, causeway, arena, gate, hall)
src/actors/           rig (skeleton + two-bone IK), kael (model), weapons (sword + 5 guns), cape (cloth),
                      hero (animation), monsters (Shadow, Brute, Alpha, Sky Reaper), colossus (boss)
src/game/             player (movement, combos, guns, abilities), combat (hits, shots, blasts), camera,
                      progress (XP, upgrades, achievements), mission (Mission 1 script)
src/ui/               hud (bars, objective, radar, boss bar, damage numbers, subtitles), menu (all menus)
vendor/               Three.js 0.170 + add-ons, Chakra Petch and Cinzel fonts (inlined), licences
tools/                serve.cjs (local server), make-artifact.mjs (prepares the published page)
```

## Systems

| System | File | Notes |
|---|---|---|
| Rendering | `gfx/renderer.js` | HDR scene pass, bloom, colour grade (vignette, hurt, slow-motion fringe, flash), ACES tone mapping, a planar mirror pass for the wet street and the arena marble, dynamic resolution. |
| Textures | `gfx/texgen.js` | 17 tileable PBR sets (colour, normal, roughness/metal/occlusion, glow) painted on the GPU at load from noise functions. Sizes follow the Textures setting. |
| Lighting | `gfx/sky.js`, `gfx/fx.js` | Moon key light with shadows that follow the action, red rim light from the beam, height fog with light scattering, a sky dome with clouds and lightning, a pool of up to 10 point lights shared by fires, the sword, shots and explosions. |
| Models | `gfx/geo.js`, `actors/*`, `world/*` | Everything is built in code and merged per material, so a whole district is a few draw calls. Characters are skinned meshes on one skeleton each. |
| Animation | `actors/hero.js`, `actors/rig.js` | Procedural: blended poses, damped bones, two-bone IK for arms. Every sword move is an analytic arc, which drives the pose, the blade trail and the hit test from the same numbers. Cape is a small cloth simulation. |
| Combat | `game/player.js`, `game/combat.js` | 5-hit combo, 3-hit launcher, heavy, charged breaker, air slash and plunge, perfect dodge into riposte, finishers on staggered monsters, hit-stop, 5 firearms (bolt, rapid, orb, lobbed shell, hitscan), 5 abilities. |
| Monsters | `actors/monsters.js`, `actors/colossus.js` | State machines with attack warnings drawn on the ground, attack tokens so only two strike at once, stagger and weak points, simple obstacle avoidance. The Colossus has three phases, slam, sweep, rock rain, beam, summons, a collapse you can punish, breakable pillars. |
| Mission | `game/mission.js` | Triggers, waves, energy gates, 6 cinematics with subtitles, 6 checkpoints, pickups, caches that unlock firearms, the ending and the rank. |
| Progression | `game/progress.js` | XP and 20 levels, shards, 13 upgrades, 5 firearms, 4 armour appearances, 13 achievements. |
| Camera | `game/camera.js` | Follow camera with collision, over-the-shoulder aim, lock-on, boss framing, recoil and shake, scripted shots. |
| Sound | `core/audio.js` | Web Audio synthesis: about 70 effects and a score with three layers that fade in for fights and the boss. |
| Input | `core/input.js` | Keyboard + mouse (captured, or free with edge turning if capture is refused), touch (stick, look, buttons), controllers. |
| Saving | `core/save.js` | Settings, progress and the mission checkpoint in this browser's storage. The game runs without it. |

## Graphics settings

Presets Low, Medium, High, Ultra, Cinematic, and Auto (picks from the device, then steps down by itself if the
frame rate stays low). Separate controls for resolution, shadows, textures, effects, anti-aliasing, reflections and
glow. Settings has a benchmark that flies the camera through the city for 8 seconds and reports the measured
average and slowest frame rate on that device. No frame rate is promised anywhere.

Measured in the test browser at High, 1366 x 768 (counts include the shadow and mirror passes):

| Place | Draw calls | Triangles |
|---|---|---|
| Avenue | about 430 | about 1.0 million |
| Transit Plaza fight | about 210 | about 1.0 million |
| Portal fight | about 360 | about 0.6 million |
| Colossus | about 140 | about 0.2 million |

Texture memory at High is about 420 MB (Medium uses textures half that size on each side, so roughly a quarter). The test browser draws with software (no graphics
card), so real frame rates could not be measured here: use the in-game benchmark.

## Standards from the project

- Complete standalone `index.html` (doctype, lang, viewport); libraries and fonts vendored locally.
- Pauses when the tab is hidden, when mouse capture is lost, and on Esc / P.
- Saves at every checkpoint, on every purchase and setting change, and when the page is hidden.
- Touch buttons are 44 px or larger (checked in the test browser at 844 x 390 and 390 x 844).
- A friendly message if something goes wrong; the game keeps your progress.

## How it was tested

A headless Chromium drove the real page. Checks that passed:

- A scripted player ("bot") that cannot be hurt completed the whole mission from the intro to the results screen:
  all four encounters, the Alpha Brute, the Colossus through its three phases, the gate, the record. This found
  and fixed real bugs (hits not registering, a movement bug while firing, shots blocked by invisible walls,
  monsters stuck behind obstacles, a lost objective marker).
- The same bot with normal health, on Normal difficulty, never dodging or using abilities: it cleared every
  encounter and the Alpha Brute (falling a few times), and reached the last third of the Colossus fight but did not
  win it in 15 tries. A player who dodges should; that has not been proven by a person. Over 23 minutes of
  continuous play the counts of textures, models and page elements stayed flat (no leak found).
- Real keyboard, mouse and touch events: move, sprint, jump, the 5-hit combo, charged attack, weapon swap, fire,
  reload, all five abilities, dodge, look, lock-on, pause and resume, the pause, defeat and results screens, respawn.
- Saving: play to a checkpoint, reload the page, Continue from the menu at that checkpoint with level and shards
  kept; buy an upgrade; reset progress.
- The benchmark runs and reports (14 frames per second at Low in the test browser, which has no graphics card).
- Menus: every page opens; buying, equipping, changing graphics settings, reset.
- Screenshots of the city, Kael, each monster, the boss and every menu were looked at and corrected.

## What works

Mission 1 start to finish; Kael with sword, five firearms and five abilities; Shadow, Brute, Alpha Brute, Sky
Reaper and the Colossus; XP, levels, upgrades, unlocks, achievements, armour appearances; main menu with Continue,
New Game, Missions, Character, Weapons, Upgrades, Settings; pause, defeat and results screens; graphics presets and
separate settings; benchmark; saving; keyboard + mouse and touch.

## Not built

- Missions 2 to 5 (The Ancient Fortress, The Volcanic Wastes, The Frozen Kingdom, The Monster Citadel) are listed
  as "Not built yet". The Devourer does not appear.
- No voice acting (subtitles only), no recorded music.
- No online features and no cloud save: progress stays in one browser.
- Counterattacks exist as the Riposte after a perfect dodge; there is no separate block or parry button.

## Needs a person

Things a test script cannot judge. Please try them and say what feels wrong:

- **Feel**: are the sword hits satisfying, is the camera comfortable, are dodges fair? Tuned by reasoning and by
  the bot, never by hands.
- **Sound**: every effect and the music were only checked to run without errors. Nobody has listened to them.
- **Difficulty**: Story / Normal / Hard exist; the numbers are first guesses.
- **Real devices**: frame rate on a real graphics card or phone, touch comfort on a real phone, controllers, and
  whether the Artifact frame allows mouse capture (if not, the mouse still steers without it).
- **Animation**: procedural, so some poses will look stiff next to a hand-animated game.
