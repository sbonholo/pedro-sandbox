# Hollow Ward

First-person 3D horror game on Three.js 0.170. Play: https://claude.ai/artifact/99bxJdQqfHzLMPyGJjVZhw

Open `index.html` to play. It is one file, with nothing loaded from other sites.

## Change it

1. `npm install`
2. Edit the files in `src/`
3. `npm run build` makes `index.html` and `dist/artifact.html` (the one to publish)

| File | What it does |
|---|---|
| `src/main.js` | Quests, player, stamina, hiding, monster brain, jump scares, menus, saving |
| `src/level.js` | Map, rooms, furniture, doors, lamps and lighting |
| `src/monster.js` | Monster skeleton and movement |
| `bake-monster.mjs` | Sculpts the monster into `gen/monster.bin` (delete that file to sculpt again) |
| `src/textures.js` | Walls, floors and other surfaces, painted in code |
| `src/audio.js` | All sounds, made in code |
| `src/post.js` | Glow, film grain and fear effects |

Easy things to change: speeds and difficulty are in `DIFF`, and quest text is in `Q`, both in `src/main.js`. The map is the `MAP` letters in `src/level.js`.
