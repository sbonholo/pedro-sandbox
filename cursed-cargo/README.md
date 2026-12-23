# Pedro · Cursed Cargo (Roblox)

Multiplayer Roblox game. Grab cursed packages from a dark warehouse, carry them (curses and all) back to your van, cash in, buy upgrades.

## Open it
Double-click `dist/CursedCargo.rbxlx` (opens in Roblox Studio), press F5.
To publish: File > Publish to Roblox, then File > Experience Settings > Security > Enable Studio Access to API Services (saving Cash needs it).

## How it plays
- Loading Bay: 4 vans (each player gets one), green/colored DROP CARGO HERE zones, Upgrade Shop.
- Warehouse: Zone 1 Common, Zone 2 Rare, Zone 3 Mythic (deeper = rarer). A Guard patrols and chases.
- E pick up (up to 3 stacked), G drop, Shift run. Deposit several at once: x1.25, x1.5 streak.
- Packages: Screaming Box $50 (screams every 3 s, running makes it louder and the Guard hears), Dizzy Relic $150 (controls flip 3 s every 8 s, camera tilts), Fragile Reactor $200 (jump or hard landing = -50% stability, 0% explodes and throws players), Heavy Gold Idol $500 (45% slower, no jumping, glows through walls for everyone).
- Shop: Speed Trolley $250 (+6 speed carrying), Shove Baton $400 (5 s cooldown, target drops everything), Curse Dampener $600 (curses 50% weaker while held).
- First-play tutorial, 3 steps: go to the warehouse, grab a package, bring it to your van. An arrow shows the way; Skip (K, D-pad down or the button). The Guard leaves a new player alone until it ends (at most `Config.LearningSeconds`). Finished or skipped is saved (`tut`); older saves never see it.

## Code
- `src/ReplicatedStorage/Config.lua`: every number for balancing.
- `src/ServerScriptService`: GameManager (cash, carry, curses, deposit, shop, baton), PackageSpawner, GuardAI, DataStoreManager.
- `src/ReplicatedStorage/Coach.lua`: the tutorial box (the steps are at the end of ClientEffects).
- `src/StarterPlayerScripts/ClientEffects.client.lua`: HUD, curse banner, messages, run/drop, flipped controls, camera tilt and shake, knockback.
- `tools/make_place.py` builds the place file (map included). `tools/check_lua.py` checks script structure.
- Studio-only test shortcut (Server view command bar): `game.ServerStorage.ServerEvents.DebugPickup:Fire(game.Players:GetPlayers()[1], "GoldIdol")`

## Tested in Studio (5 Dec 2026)
Van claimed with name sign, Cash counter and leaderboard, warehouse and shelves, pickup, Guard catch and knockback, carrying 2 (banner, Idol beacon, scream ring), deposit with x1.25 streak, buying the Shove Baton, Reactor stability and explosion. No script errors.
Not tested yet: Dizzy Relic, Shove Baton on another player, Curse Dampener, Speed Trolley, phones, saving (needs publishing).
