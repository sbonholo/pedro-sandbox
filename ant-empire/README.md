# Ant Empire: Colony Evolution

3D ant colony game. Play: open `index.html`, or https://claude.ai/artifact/M4JShMDeBeyASfTtywpGhT

- `src/world.js` soil cutaway, forest floor, plants, food models
- `src/models.js` ants, spider, beetle, food pieces (animated in the shader)
- `src/sim.js` ant AI, digging, rooms, brood, food, species, research, enemies, saving. All costs and numbers are at the top.
- `src/main.js` camera, input, drawing. `src/ui.js` menus. `src/audio.js` sound. `src/page.html` page and styles.

Build: `npm install && node build.mjs` writes `dist/index.html` and `dist/artifact.html`.
