# Monsterfall: Rise of the Last Hero

A third-person action game that runs in the browser. You are Kael, the last Warden of Vael, fighting up a ruined
avenue towards a red beam, with an energy sword, five firearms and five abilities.

Mission 1, **The Fallen City**, is complete and playable from start to finish (a rough guess is 15 to 25 minutes
for a first play; nobody has timed a person yet):
avenue, Transit Plaza, the portal and the Alpha Brute, the fortress stair, the Colossus, and the record that names
the Devourer. Missions 2 to 5 are listed in the game but not built yet.

## Play

Published as the Claude Artifact **Pedro · Monsterfall**. The link is in the table in the sandbox `README.md`.

To run it from this folder (no install, no build step):

```
node tools/serve.cjs
```

Then open the address it prints (http://127.0.0.1:8000).

## Controls

A new player learns the basics in 3 steps at the start of the mission (move, attack, dodge). Pause, Controls plays it again.

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | W A S D | Drag on the left side (a little to walk, all the way to run) |
| Look | Mouse (click the view first) | Drag on the right side |
| Attack / fire | Left click | Sword or gun button |
| Heavy (hold to charge) / aim | Right click | Heavy button; hold the gun button to aim |
| Dodge | Tap Shift | Dodge button |
| Sprint | Keep running in the open and he breaks into a sprint (or keep Shift held after a roll) | Keep the stick pushed all the way |
| Jump, slide | Space (hold for a higher jump), C while sprinting | Jump button |
| Sword and firearms | 1 to 6, Tab, mouse wheel | Weapon button |
| Reload | R | Reload button |
| Dash, Blast, Wave, Shield | Q, E, F, Z | Diamond buttons |
| Ultimate Form | X when the gold bar is full | Big diamond |
| Finisher / examine | G | Gold button |
| Lock on | T or middle click | |
| Pause | Esc or P | Pause button |

Controllers work too (standard layout). They have not been tried on real hardware.

Sword moves: attack x5 is the full combo. Attack, attack, heavy is a Rising Cleave. Hold heavy for a Crescent
Breaker. Dodge at the last moment for a Perfect Dodge, then attack for a Riposte. Attack in the air to plunge.
Staggered monsters glow: get close and use the finisher.

## What changed in 0.2

- **Movement.** Kael's feet now plant on the ground and stay where they land, with a real walk, run and sprint,
  leaning into speed and turns, a proper leap and landing. He starts, stops and turns faster.
- **Music.** Fights and bosses have a new score that is faster and heavier and climbs with the danger.

## Folders

- `index.html` the page: styles, HUD, menus, touch buttons.
- `src/` the game (see `ARCHITECTURE.md`).
- `vendor/` Three.js 0.170 and two fonts, stored here so nothing is downloaded from another site while playing.
- `tools/` the test server and the script that prepares the Artifact page.

## Publish again after a change

```
node tools/make-artifact.mjs
```

Then publish `dist/monsterfall.html` with the files listed in `dist/files.json` to the same Artifact.

## Honest status

See "What works", "Not built" and "Needs a person" at the end of `ARCHITECTURE.md`.
