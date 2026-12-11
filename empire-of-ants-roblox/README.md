# Pedro · Empire of Ants (Roblox)

Play as a queen ant in a giant backyard. Dig your own tunnels and rooms, lay eggs, raise workers, scouts and soldiers, and send them out for food.

## Play it in Roblox Studio
1. Open the saved place (or double-click `dist/EmpireOfAnts.rbxlx`).
2. Press Play (F5). A place opened from the `.rbxlx` builds the backyard the first time it runs (a few seconds).
3. To put it on Roblox: File > Publish to Roblox. Then Game Settings > Security > turn on "Enable Studio Access to API Services" so colonies save. Set Max Players to 4.

## Controls
- PC: WASD move, mouse look, hold F dig (aim with the camera), R dig size (Tunnel / Wide / Chamber), E use (lay eggs, make chambers), Space climb, Shift run, Tab colony, M map.
- Phone: joystick, drag to look, DIG / E / SIZE / RUN buttons, COLONY and MAP buttons.
- Controller: R2 dig, X use, B dig size, Y colony, D-pad up map, A climb, right stick look.

## What works (Stages 1 to 4)
- Queen ant: 6 jointed legs with a tripod walk, antennae, mandibles, egg-laying, digging and climbing animations. Fortnite-style over-the-shoulder camera that stays inside tunnels.
- Real continuous digging into terrain. Soil types change speed: soft soil, dense soil, sand (fast, unstable), clay, rock; bedrock and concrete stop you. Dirt particles and falling crumbs. An ant hill of dug-out soil forms around each entrance. Fully enclosed tunnels, no cut-away view.
- Rooms: dig a big room, press E, pick Queen Chamber, Nursery, Food Storage, Worker, Soldier, Main Hall or Expansion. Each changes housing, brood space or food storage.
- Eggs become larvae (they eat food), then pupae, then ants. The queen feeds her first brood herself.
- Workers carry eggs to the nursery, explore, find food, carry pieces home and stock it. Scouts explore far. Soldiers obey 4 orders. Ants follow your real tunnels. Near ants are fully animated; far ants use a cheap shape.
- Backyard: grass forest that sways in the wind, clover, dandelions, pebbles, twigs, house wall, fence, sidewalk, garden, giant tree and roots underground. Day and night. A human sometimes drops a cookie.
- HUD, goals, colony menu (eggs, soldiers, upgrades), map, toasts, saving (published games only), up to 4 players with their own patch of lawn.

## Next stages
5: other insects, rival colonies, combat. 6: humans, weather and rain, seasons, more neighbourhood. 7: alliances and trading, species to unlock. 8: polish.

## For the next session
- Code: `src/shared` (Config, Net, AntRig), `src/server` (Main, WorldGen, Soil, Colony, Digging, Food, Ants, Data), `src/client` (CameraController, Controls, Animator, AntRenderer, Effects, UI).
- Rebuild the place file: `python3 tools/make_place.py`. Check scripts: `python3 tools/check_lua.py src/*/*.lua`. `default.project.json` works with Rojo.
- The Studio place has a pre-built world (`workspace.World` attribute `Built = true`) and AI-made food models in `ServerStorage.Templates`; the `.rbxlx` uses simple food shapes instead.
- Lighting > Technology should be Future (scripts cannot set it).
