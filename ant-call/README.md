# Ant Call
Realistic 3D ant game by Pedro. Call the swarm, send it to giant food, open new places, beat the bosses.

Version 2 adds the Flower Garden, a praying mantis boss, six new foods, an aphid farm, amber gems, badges, a minimap, and day and night. Version 1 is git commit 895c1dc.

Version 3 adds DASH, scout levels with powers to pick, power-ups, tunnels, a bird attack, mystery nuts, bonus quests, scout colours, night hunters and the Red Ant Hill. Version 2 is git commit 89619a8.

Version 4 adds Lily Lake (south-east of the nest): a river with a waterfall, a lake with lily pads, lotus flowers with nectar, koi, rocks to climb, and three big branches you can walk all the way around, even upside down. Ants swim. New goals, 4 badges, 6 amber gems and the golden peach. Version 3 is git commit 9f24f36.

Branch controls: walk into a branch to climb it. Up and down on the stick walk along it, left and right walk around it.

- Play: https://claude.ai/artifact/SZsaXyLje9jJ6BfgFY9vhV
- Build: `npm install`, `node build.mjs` (makes `dist/index.html` and `dist/page.html`)
- Tests: `tests/t15.py` branch walking, `tests/t18.py` followers on branches, peach, nectar and no-trap check, `tests/t4b.py` Lily Lake with real touch input, `tests/t9b.py` old save upgrade, `tests/bot.py` robot playthrough
- `src/bug.js` insects and leg animation, `src/world.js` forest, `src/items.js` food, `src/main.js` game rules, `src/post.js` lens blur and colour, `src/audio.js` sound
- Textures: Poly Haven (CC0). Sky light: Poly Haven via @pmndrs/assets (CC0). Font: Barlow Condensed (OFL).
