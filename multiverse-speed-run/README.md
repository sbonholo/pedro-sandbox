# Pedro · Multiverse Speed Run

A 3D endless runner. A blocky speedster sprints along a glass energy tube high in the sky. Go fast enough and you tear through into the next universe.

Play: https://claude.ai/artifact/QCFmruxdozSaHUztZ2c8P8

## How to play

The first run is a 3-step tutorial (steer, jump, dodge a red ring). HOW TO PLAY has a button to play it again.

| | Phone or tablet | Computer |
|---|---|---|
| Steer | Drag left or right, or hold one side of the screen | A / D or the arrow keys |
| Jump | Swipe up, or the green arrow button | Space, W or the up arrow |
| Blitz | The lightning button when it is full | Shift, E or F |
| Pause | Pause button | Esc or P |
| Change suit | Tap a slot in the bar at the bottom left | 1 to 6 |

- A red ring on the tube, with a red beam above it, shows where something will land. Move out of it.
- Obstacles: floating rocks, laser walls (run through the gap), spinning arms, electric traps (cross while they are off), rotating energy bars and moving rings (jump them), collapsing floor panels (jump or go around), and giant meteors that cover two lanes. There is always a way through.
- Three hits end the run. Blue shield pickups give one back. The gold star is Overdrive. Blitz is your own move: it fills as you collect gems, jump cleanly and dodge closely, then smashes everything for a moment.
- Reach the speed shown at the top to tear into the next universe: Neon City, Deep Space, Meteor Storm, Frozen, Crystal Realm, Inferno, Glitch, Ancient, Dark Matter, Divine, Vortex Core. Then they come round again, faster.
- Four guardians block the way: The Warden, Magma Golem, Void Leviathan and Solar Seraph. Dodge their attacks and grab the golden orbs to strike back. Each one gives a prize the first time.
- Mystery portals appear now and then. They lead to the Gem Vault, the Starlight Rift (collect 10 shards) or the Void Gauntlet (survive it).
- Gems buy upgrades, suits and locker items (lightning colour, trail, aura, running style). Levels give skill points for the skill tree. Rebirth resets gems and upgrades for permanent bonuses.
- Goals: three daily challenges, a weekly challenge, 27 awards, speed milestones, and a different event every day.
- Race: a short sprint against three rivals. Your best run comes back as a ghost.
- Progress saves on your device. A save from version 1 carries over.

The runner and the twelve suits (Comet, Nova, Pulsar, Quasar, Nebula, Prism, Glacier, Ember, Relic, Phantom, Seraph, Singularity) are original characters made for this game.

## Playing with other people

Live races and the shared leaderboard use the Artifact's shared data, so they only work on the published page and only for people the page is shared with.

- Ranks shows top speed, this week and best race time. Nothing is posted until the player taps JOIN. Names are picked from a built-in word list, so nobody can type anything.
- The race lobby shows everyone who has the page open. Tap START and the others in the lobby are pulled into the same race. PRIVATE ROOM lets friends type the same 3-digit code.
- With nobody else there, or when the page is opened as a plain file, the same screens work with bots and the player's own ghost.

When publishing, the page needs these capabilities:

```
{ db: { rules: [{ path: 'scores', read: 'view', write: 'owner' }, { path: 'scores/{self}', write: 'interact' }] }, user: {}, room: {} }
```

## For the next session

- The game is built from the parts in `src/`. After a change, run `node tools/build.mjs`. It writes `index.html` (the complete game in one page) and `dist/multiverse-speed-run.html` (the page to publish as the Artifact, with the files listed in `dist/files.json`).
- To run it: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.
- The files in `src/js/` are joined in name order into one module, so they share one scope and do not import each other.

```
src/body.html          HUD, menus and overlays
src/style.css          all the styles
src/boot.js            error toast and start-up watchdog
src/js/05-tutorial-kit.js  draws the tutorial bubble
src/js/85-tutorial.js  the 3 steps of the first run
tutorial.test.mjs      a robot plays the tutorial (runner: scripts/tutorial-test/run.mjs in the formigo repo)
src/js/00-core.js      numbers to tune: universes, guardians, speeds, prices, suits, locker, skills, awards. Also the save
src/js/10-gfx.js       renderer, graphics levels, bloom, speed blur, skies with far scenery, planets, rock and stone detail
src/js/20-track.js     the glass tube, energy flow inside it, rings, streaks, dust, vortex
src/js/30-props.js     scenery for each universe
src/js/40-hero.js      the runner (rounded armour, elbows and knees), suits, evolutions, animation, aura, trails
src/js/45-fx.js        lightning, shock rings, sonic cone, locker effects
src/js/50-objects.js   gems, orbs, shards, pickups, falling hazards, sparks
src/js/55-obstacles.js rocks, laser walls, bars, rings, spinners, traps, collapsing floor
src/js/60-audio.js     sound effects and music, all made in code
src/js/65-boss.js      the four guardians and their attacks
src/js/66-portal.js    mystery portals and the three secret dimensions
src/js/70-game.js      rules: speed, jump, Blitz, spawning, hits, tears, camera
src/js/72-meta.js      skills, rebirth, awards, milestones, daily and weekly goals, events
src/js/75-race.js      race mode, ghost, lobby, live players, leaderboard
src/js/80-ui.js        HUD, menus, shop, locker, goals, ranks, controls
src/js/90-main.js      picking the graphics level, main loop, pause when the tab is hidden, start-up
vendor/                Three.js 0.170 (MIT), stored locally. No CDN at runtime
thumb.jpg              the picture on the gallery card (publish it with the page)
tools/build.mjs        builds the page
tools/build-postfx.mjs rebuilds vendor/three.postfx.min.js (the Three.js bloom addons in one file)
```

- Address switches for testing: `?q=high`, `?q=medium` or `?q=fast` forces a graphics level, `?debug` exposes the game as `window.__msr`.
- Where the wave spawner keeps things fair: `spawnWave` in `70-game.js` always leaves one lane clear and only moves that lane one step when waves come quickly.

## Tested

Headless Chrome, no console errors:

- Every screen, tab and button by real clicks and taps at 1366 x 768, 1024 x 768 (touch), 844 x 390 (touch), 667 x 375 (touch), 390 x 844 (touch) and 360 x 640 (touch). No button under 44 px, nothing cut off, no page overflow.
- Jump, key and drag steering, and Blitz by key, button and swipe.
- Each obstacle both ways: hit when you should be, safe when you dodge or jump.
- A robot player ran all eleven universes in order into lap 2 and beat the four guardians by collecting orbs. A guardian can also end the run cleanly.
- Portals, the three secret dimensions and their prizes. Skills, rebirth, awards, daily challenges, suit evolutions.
- A version 1 save carries over. Save, reload, storage blocked, damaged save, erase with two taps, pause when the tab is hidden.
- Fairness: a robot that never lapses played 27 minutes at maximum difficulty with no Blitz. About 1,950 waves, 16 hits, none in four of the universes.
- Long session: 14 runs, 103 minutes of play, three rebirths, no errors.
- 80 high-quality frames across every universe, secret dimension and guardian: none black, none blown out.
- Race mode with bots and ghost, and the lobby, private room and leaderboard against a stand-in for the shared data.

## Needs testing by a person

- Live races and the shared leaderboard with real players. Only a stand-in was used here.
- Speed on a real phone, iPhone and iPad. The test browser draws in software, so the real frame rate is unknown. Auto graphics steps down by itself when it is slow.
- Sound and music were checked for errors, not listened to.
- Difficulty, prices and guardian fights were tuned against a robot player, not a person.
- Touch feel: swipe-up to jump and how far a drag moves the runner.
