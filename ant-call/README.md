# Ant Call
Realistic 3D ant game by Pedro. Call the swarm, send it to giant food, open new places, beat the bosses.

Version 2 adds the Flower Garden, a praying mantis boss, six new foods, an aphid farm, amber gems, badges, a minimap, and day and night. Version 1 is git commit 895c1dc.

Version 3 adds DASH, scout levels with powers to pick, power-ups, tunnels, a bird attack, mystery nuts, bonus quests, scout colours, night hunters and the Red Ant Hill. Version 2 is git commit 89619a8.

Version 4 adds Lily Lake (south-east of the nest): a river with a waterfall, a lake with lily pads, lotus flowers with nectar, koi, rocks to climb, and three big branches you can walk all the way around, even upside down. Ants swim. New goals, 4 badges, 6 amber gems and the golden peach. Version 3 is git commit 9f24f36.

Version 5 fixes the glowing dots on the ants and the blocky picture on phones, then adds the Great Lake (east of Lily Lake, about three times bigger): four more sticks to walk around, six giant flowers to climb to the top (pollen, gems, a view), dragonflies, more lily pads and lotus, and Oak Island with a giant old oak. Dig into the oak with 24 ants and it becomes your tree house: food can be carried there, and inside there are tunnels and three rooms to dig out (Nursery: 20 more ants, Pantry: food worth more, Glow Cave: one more heart). Version 4 is git commit d846b99 (4.1 with only the picture fixes is 0c99d23).

Version 6 adds a real brook: it starts at a spring by the nest, runs along the path with stones, pebbles, foam and flowing water, and ends in Lily Lake. Ants wade through it. New things to do: ride the leaf boat from the twig dam down the brook and across both lakes to Oak Island (steer, collect drops, your team rides too); at the top of any giant flower press DASH to float down on a dandelion seed and steer; drink dew drops for a heart and a speed boost; hear the water when you are near it. Rocks have a rougher, layered shape. Ants left at a gate come back to you if you walk away. Version 5 is git commit c782c5c.

Version 7 makes everything at the lakes much bigger and lets you climb all of it. A CLIMB button shows up next to any plant: grass, clover, garden flowers, cattails, mushrooms (upside down under the cap and over the top) and the big trees, all over the map. Plants sway in the wind and your ant sways with them. The old oak can be climbed on the outside to the top. Giant flowers are taller and you can walk on the petals and the golden heart; there are 3 more, plus 5 giant cattails. DASH turns into FLOAT when you are high up. New neighbours: a painted turtle that swims in the Great Lake and carries you and your team on its shell, and four frogs that throw you into the sky. New close-up detail: leaf veins, petal lines, cattail fuzz, flower hearts, shelf mushrooms on the oak, dew on the lily pads, pebbles on every shore, smoother water edges. Mushroom caps are no longer inside out. Version 6 is git commit 5716bc1.

Version 8 adds a giant pike boss in the Great Lake (it jumps at you; DASH out of the red ring, make it land on the shore, then SEND the ants while it is stuck) and dragonflies you can fly anywhere with your team (FLY button next to one, push up to go higher, LAND to come down). Far-away plants and big far objects are drawn less, so it is lighter than version 7. New code is in `src/beasts.js` and in `src/main.js` (`updPike`, `fly`, `updFly`). Tests: `tests/s60.py`, `tests/t61.py` (real touch), `tests/t62.py`, `tests/t9e.py`. Version 7 is git commit f5c2811.

Climb controls: press CLIMB (E on a keyboard) next to a plant, push up to climb, push sideways to go around, FLOAT to fly down.

Flower controls: walk into the stalk, push up to climb, push sideways to go around.

Branch controls: walk into a branch to climb it. Up and down on the stick walk along it, left and right walk around it.

- Play: https://claude.ai/artifact/SZsaXyLje9jJ6BfgFY9vhV
- Build: `npm install`, `node build.mjs` (makes `dist/index.html` and `dist/page.html`)
- Tests: `tests/t50.py` CLIMB on every kind of plant, `tests/t51.py` giant flowers, cattails and the oak up and down with a team, `tests/t54.py` climb, float, turtle and frog with real touch, `tests/t55.py` never stuck after climbing, `tests/t9d.py` version 6 save and the big trees, `tests/t40.py` brook, leaf boat, seed float, dew, no-trap check, `tests/t4c.py` leaf boat and seed float with real touch, `tests/t32.py` flowers, oak door, rooms, food to the tree house, no-trap check, `tests/t33.py` the new sticks, `tests/t9c.py` version 4 save, `tests/t15.py` branch walking, `tests/t18.py` followers on branches, peach, nectar and no-trap check, `tests/t4b.py` Lily Lake with real touch input, `tests/t9b.py` old save upgrade, `tests/bot.py` robot playthrough
- `src/climb.js` climbing any plant, `src/pond.js` turtle and frogs, `src/bug.js` insects and leg animation, `src/world.js` forest, `src/items.js` food, `src/main.js` game rules, `src/post.js` lens blur and colour, `src/audio.js` sound
- Textures: Poly Haven (CC0). Sky light: Poly Haven via @pmndrs/assets (CC0). Font: Barlow Condensed (OFL).
