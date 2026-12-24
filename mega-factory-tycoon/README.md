# Mega Factory Tycoon

Pedro's 3D factory-building tycoon game. Three.js 0.170, bundled into one file, nothing loaded from other sites.

Play: https://claude.ai/artifact/JAAxCFfNqCpwRTYdkymn35

## Files
- `index.html`: the finished game. Open it in a browser.
- `src/data.js`: items, recipes, buildings, prices, research, goals. Change game balance here.
- `src/sim.js`: the factory rules (belts, machines, arms, power, orders, saving). No drawing.
- `src/models.js`, `src/geo.js`: every 3D model, made in code.
- `src/nature.js`: trees and grass.
- `src/render.js`: lighting, world, instancing, smoke, workers, drones, menu pictures.
- `src/tutorial.js`: the guided first lesson. Steps are at the top of the file.
- `src/ui.js`, `src/style.css`: menus. `src/main.js`: camera, touch, mouse, keys. `src/audio.js`: sound. `src/demo.js`: title screen factory.

## Build and test
```
npm install
npm run build      # makes index.html, and page.html for the Claude artifact
npm test           # tests the factory rules
node test/play.mjs # plays the opening in Chrome (also touch.mjs, deep.mjs and tutorial.mjs)
```
