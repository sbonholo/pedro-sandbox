# Pedro · Wilderness: Eternal Earth

3D open-world survival adventure (Three.js 0.170, vendored). Chapter I: The Ancient Wilderness.

- Open `index.html` (serve the folder over http so `three.module.min.js` loads).
- A new player gets a three-step tutorial (walk, gather, craft an axe): `src/14_tutorial.js`, bubbles in `src/00_tutorial-kit.js`.
- Source lives in `src/` (one file per system). Run `python3 build.py` to rebuild `index.html`.

Systems: procedural terrain with lakes, rivers and a waterfall; instanced forests with wind; streamed grass;
procedurally animated third-person character (walk/jog/sprint, jump/land, crouch, swim/dive, climb, chop, mine,
gather, build, eat, drink, carry); wildlife AI (deer, hares, wolves, foxes, bears, lizards, birds, fish, the
Mossback and the legendary Glimmerstag) with predator/prey and sound/sight senses; survival stats; crafting;
grid building; weather and day/night; procedural audio and music; map, journal, quests; save/load with backup;
keyboard/mouse, gamepad and touch controls.
