# Pedro · Empire of Ants (Roblox)

Play as a queen ant in a giant backyard. Dig your own tunnels and rooms, lay eggs, raise workers, scouts and soldiers, and send them out for food.

## Play it in Roblox Studio
1. Open the saved place (or double-click `dist/EmpireOfAnts.rbxlx`).
2. Press Play (F5). A place opened from the `.rbxlx` builds the backyard the first time it runs (a few seconds).
3. To put it on Roblox: File > Publish to Roblox. Then Game Settings > Security > turn on "Enable Studio Access to API Services" so colonies save. Set Max Players to 4.

## Controls
- PC: WASD move, mouse look, hold F dig (aim with the camera), hold G fill soil back in, R dig size (Tunnel / Wide / Chamber), E or click bite, E use (lay eggs, make chambers, welcome a young queen, bite a bug), Q egg type, Space climb, Shift run, Tab colony, M map.
- Phone: joystick, drag to look, DIG / FILL / E / SIZE / RUN buttons, COLONY and MAP buttons.
- Controller: R2 dig, D-pad down fill, X use, B dig size, Y colony, D-pad up map, A climb, right stick look.

## What works (Stages 1 to 4)
- Queen ant: 6 jointed legs with a tripod walk, antennae, mandibles, egg-laying, digging and climbing animations. Fortnite-style over-the-shoulder camera that stays inside tunnels.
- Real continuous digging into terrain. Soil types change speed: soft soil, dense soil, sand (fast, unstable), clay, rock; bedrock and concrete stop you. Dirt particles and falling crumbs. An ant hill of dug-out soil forms around each entrance. Fully enclosed tunnels, no cut-away view.
- Rooms: dig a big room, press E, pick Queen Chamber, Nursery, Food Storage, Worker, Soldier, Main Hall or Expansion. Each changes housing, brood space or food storage.
- Eggs become larvae (they eat food), then pupae, then ants. The queen feeds her first brood herself.
- Workers carry eggs to the nursery, explore, find food, carry pieces home and stock it. Scouts explore far. Soldiers obey 4 orders. Ants follow your real tunnels. Near ants are fully animated; far ants use a cheap shape.
- Backyard: grass forest that sways in the wind, clover, dandelions, pebbles, twigs, house wall, fence, sidewalk, garden, giant tree and roots underground. Day and night. A human sometimes drops a cookie.
- HUD, goals, colony menu (eggs, soldiers, upgrades), map, toasts, saving (published games only), up to 4 players with their own patch of lawn.

## Stage 5 and 6 (Dec 2026)
- Soldiers and raids: beetles and wolf spiders raid the nest; soldiers defend (orders: Entrance, Queen, Food, Hunt, Raid a rival nest).
- Backyard 2.5x bigger (3000 x 3000 studs): puddle, sandbox with shovel, vegetable patch, fallen log, garden hose, toy ball and truck, mushroom ring, flower bed, stepping stones, boulders. Deep soil in the middle, thin crust outside.
- Bugs: crickets and grasshoppers (hop), caterpillars and earthworms (slow, burrow), ladybugs and butterflies (fly), pill bugs (roll up). Workers gang up on slow bugs; soldiers hunt; kills become food.
- Ant hill: one real pile of light soil around each entrance that grows with the colony and every pellet workers carry out.
- Fill (G): put soil back into a tunnel dug by mistake (never inside rooms or on brood).
- Workers build rooms by themselves when the colony needs space, food storage or brood room: big rooms (about 24 studs wide), dug bite by bite, soil carried to the ant hill. Toggle in Tab > Colony.
- Upgrades for the colony, the ants (armor, jaws, carry) and the queen (health, bite, speed, fertility).
- Mating flight season: princesses (Q egg type, level 4) fly away for Legacy; young queens fall from the sky and one may land by your nest. Welcome her (E) and she lays eggs too (up to 6 helper queens).
- Rival colonies: red fire ants and big black carpenter ants with their own hills. They forage, fight for food and send war parties. Raid and conquer a rival nest for food, pupae and Legacy; it comes back later.

## Stage 7 (Dec 2026)
- 10 ant species to pick when you join (Garden, Red Fire, Carpenter, Leafcutter, Army, Bullet, Weaver, Harvester, Honeypot, Trap-jaw). Each changes speed, bite, health, digging, breeding and carrying, plus colors and body shape. Change any time in Tab > Colony; the colony stays.
- Super soldiers (game pass): giant armored soldiers, colony level 5, picked in the Eggs tab.
- Shop (Tab > Shop): Super Soldiers pass, Order a Room (workers dig the room you pick, fast), Helper Queen, Egg Boost (brood 2x for 10 minutes). Free for Pedro (`Config.FREE_USERS`) and the game's creator. Robux ids go in `Config.SHOP` (0 = not for sale yet).
- Rivals tab: steal food from a nest (soldiers fight while workers carry food home), conquer a nest, or make an ally with a food gift. Allies never attack, send soldiers when you are raided, bring food gifts and join your raids.
- More rooms for a giant colony: up to 20 Nurseries, 20 Food Storages, 50 Worker Chambers, 30 Soldier Chambers, 2 Main Halls and 50 Expansions.
- A young queen landing by your nest pops up a Yes / No box. Yes: she walks into your nest and lays eggs too.
- Easier biting: E or mouse click (BITE button on phones), longer reach, hold to keep biting, the queen turns to face the target.
- Smarter ants: hurt ants rest and heal in the nest, workers avoid places where a nestmate died, scouts lay scent trails to big food, soldiers call nearby soldiers to a fight, more foragers when food is low, workers dig blocked entrances open.

## Expansion Phase 1 (Dec 2026)
- Weather every few minutes: Sunny, Rain, Thunderstorm, Windy, Heat wave, Cold snap, Fog. Each changes ant speed outside, how many workers forage, brood speed and food upkeep. Rain and storms leave puddles that slow ants; in a storm ants run home for shelter. Client: rain streaks, fog, clouds, lightning, thunder and rain sounds, stronger grass sway in wind. HUD shows the weather and time left.
- Underground discoveries while digging (deeper = rarer): Buried Seeds, Old Insect Remains, Giant Root System, Insect Den, Hidden Food Chamber, Rare Crystal, Ancient Ant Nest. Each has its own look; food piles are carried home by workers; crystals and ancient nests give Legacy.
- New rooms: Mushroom Garden (5 food per minute, workers tend it), Healing Chamber (hurt ants heal 3x faster), Royal Nursery (princesses and super soldiers grow 50% faster, +8 brood).
- Tab > Stats: colony history (ants born, food collected, rooms, enemies defeated, discoveries, storms, time played), 24 achievements with food rewards, underground journal. All saved.
- Put dirt back: hold G to fill soil in front of the queen (bigger and faster now), or press Z (UNDO on phones, D-pad left on controllers) to undo the whole last dig: the queen steps back to where she started and the soil goes back in. Up to 5 digs can be undone. Rooms and brood are never filled.
- Studio test hooks: set workspace attribute ForceWeather ("Storm") or ForceDiscovery ("Crystal") during a playtest.

## Master Expansion, Phase A: getting ready to publish (Dec 2026)
- First-time tutorial, 3 steps: dig a nest, make the Queen Chamber, lay 3 eggs. Server-checked steps, +5 food per step, +40 food at the end, rewards only once (saved). Bouncing arrow in the world, glowing touch button, keys, phone or controller controls shown, progress bar, Skip (K, L1 or the button) and a Next button after 60 seconds on one step. Restart it in Tab > Settings. Only brand-new colonies get it; every older save skips it. The goal banner takes over after it. (It had 10 steps until Dec 23.)
- Tab > Settings: graphics Low / Medium / High (animated ants 30 / 50 / 70, grass sway, rain amount, shadows), camera speed, sound volume. Saved with the colony. Phones start on Medium.
- Saving: DataStore session lock (UpdateAsync + JobId), so a player who hops servers never gets an older colony written over a newer one; a crashed server's lock is taken over after 4 minutes. Saves on leave release the lock; server shutdown waits until every save finishes (up to 25 s).
- Robux shop: purchase ids are saved with the colony and checked before granting, so a purchase is never granted twice, even after a crash or rejoin. A purchase is saved right away before Roblox is told it was granted. If an ordered room cannot be dug, you get an Expansion room or an Egg Boost instead. Config.lua explains where to paste the Pass and Product ids.
- UI: deep green accents (selected tabs and cards), soft gradients on panels and bars, accent line under panel titles.

## The Forest (Dec 2026)
The backyard is gone: the game now takes place on a giant forest floor (Config.FOREST, built by `server/ForestGen.lua`).
- Colonies live in the Woodland Floor around the Mother Oak (trunk 190 wide; its long roots run along the paths between the four plots). Eight regions: Woodland Floor, Dense Forest, Ancient Forest (300-wide ancient trees, glowing mushrooms), Rocky Forest (boulders, crystal cave), Fallen Log Valley (giant fallen logs with moss and shelf fungus), Forest Stream (stream into a pond with lily pads, reeds and creek sounds), Mushroom Grove, Forest Clearing (tall grass, wildflowers).
- 29 giant trees (oak, pine, birch, ancient) with bark ridges, roots, moss and branches; a ring of trees past the map edge; 9 old stumps; AI-made meshes for ferns, mushrooms, acorns and stumps.
- Soil: the top layer changes by region (moss, leaf litter, mud, stone, grass) and tree roots (Tree root, digs at 0.35 speed) wind through the upper soil near big trees.
- Food by region (acorns, berries, mushrooms, seeds, nectar, fallen fruit); the cookie event is now a giant crabapple falling from the trees.
- Ants route around trunks, logs, stumps, the pond and the cave (`shared/Forest.lua` detour); bugs and raiders slide around them.
- Exploring: the queen or a scout entering a new region discovers it (+15 food, saved, achievements Pathfinder and Forest Explorer). The map (M) shows discovered regions, the stream, pond, trees and logs.
- Forest light: green haze, sun rays, softer shadows. Old backyard models are kept in `ServerStorage.BackyardBackup`.
- Not built yet: Tropical and Mountain regions, new wildlife (centipedes, snails, mantises, wasps...), seasons, leaves covering entrances, region unlocks by progression.

## Next stages
Phase B: backyard events (humans, mower, floods), rival personalities, colony stages, ant personalities, encyclopedia, seasons, day/night behavior, aphid farming, music, player alliances/trading/wars, game modes, endgame, daily rewards. Phase C: more species, deeper architecture, more wildlife, research tree, new backyard areas, server events, customization, advanced stats.

## For the next session
- Code: `src/shared` (Config, Net, AntRig), `src/server` (Main, WorldGen, Soil, Colony, Digging, Food, Ants, Data, Raiders, Enemies, Critters, Mound, Builder, Flight, Rivals, Shop, Weather, Discoveries, Tutorial, ForestGen, Regions), `src/shared` also has Forest (regions + obstacles), `src/client` (CameraController, Controls, Animator, AntRenderer, Effects, UI, Settings).
- Snapshot record ids: ants 1-39999, rival ants 40001-49999, bugs 50001-57999, wild queens 58001-59999, raiders 60001+. Creature codes in `Config.SNAP`.
- A smaller Studio place is grown in Edit mode with `WorldGen.expandStep` (terrain in chunk batches, then edges, landmarks, grass, extras, done); dug tunnels in the middle are untouched.
- Studio test saves live in `ServerStorage.StudioSaves` (copy the Server value back to Edit before stopping a playtest).
- Rebuild the place file: `python3 tools/make_place.py`. Check scripts: `python3 tools/check_lua.py src/*/*.lua`. `default.project.json` works with Rojo.
- The Studio place has a pre-built world (`workspace.World` attribute `Built = true`) and AI-made food models in `ServerStorage.Templates`; the `.rbxlx` uses simple food shapes instead.
- Lighting > Technology should be Future (scripts cannot set it).
