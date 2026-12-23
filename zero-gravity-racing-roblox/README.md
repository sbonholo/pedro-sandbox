# Pedro · Zero Gravity Racing (Roblox)

The Roblox version of Zero Gravity Racing. Same five tracks, same ship physics and AI (ported line by line from the browser game), five opponent levels, 1/3/5/10 laps, best-lap leaderboard, and "Race everyone here" for up to 10 players in one Roblox server.

## Play it in Roblox Studio
1. Double-click `dist/ZeroGravityRacing.rbxlx` (it opens in Roblox Studio).
2. Press Play (F5).
3. To put it on Roblox: File > Publish to Roblox. Then Game Settings > Security > turn on "Enable Studio Access to API Services" so saving and the leaderboard work.

## Controls
W gas, S brake, A/D steer, Space boost, Shift drift, Q/E barrel roll, R reset, P pause. Phones get on-screen buttons. Game controllers work.

## First-play tutorial
New players get 3 short steps: press RACE, fly and steer, boost. It moves on when they really do it; Skip (K, X on a controller, or the button), and a Next button if they get stuck. Finished or skipped is saved with the player (`tut`); older saves never see it. Play it again from HOW TO PLAY. Code: `src/client/Coach.lua` (the box) and the end of `Client.client.lua` (the steps).

## For the next session
- Code: `src/shared` (Util, Tracks, TrackData, Sim: pure maths), `src/client` (World, Ships, Client), `src/server`.
- Rebuild the place file: `python3 tools/make_place.py`.
- Check structure (block ends, brackets, unknown names): `python3 tools/check_lua.py src/*/*.lua`.
- `default.project.json` also works with Rojo.

## Not verified yet
- Tested in Roblox Studio on 5 Dec 2026: menu, track, race start, driving, HUD, no script errors. Not yet tested: phones, a full race to the finish, Race everyone here with several players.
- Not in this version: the track builder.
