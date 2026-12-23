-- Empire of Ants: server entry point. Wires every system together and runs
-- the simulation loops.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local folder = script.Parent
local G = {}
G.Config = require(ReplicatedStorage.Empire.Config)
G.Net = require(ReplicatedStorage.Empire.Net)
G.Soil = require(folder.Soil)
G.Colony = require(folder.Colony)
G.Digging = require(folder.Digging)
G.Food = require(folder.Food)
G.Ants = require(folder.Ants)
G.Raiders = require(folder.Raiders)
G.Critters = require(folder.Critters)
G.Rivals = require(folder.Rivals)
G.Flight = require(folder.Flight)
G.Builder = require(folder.Builder)
G.Mound = require(folder.Mound)
G.Enemies = require(folder.Enemies)
G.Data = require(folder.Data)
G.Shop = require(folder.Shop)
G.Weather = require(folder.Weather)
G.Discoveries = require(folder.Discoveries)
G.Tutorial = require(folder.Tutorial)
G.Regions = require(folder.Regions)
G.AntRig = require(ReplicatedStorage.Empire.AntRig)

local Config, Colony, Soil = G.Config, G.Colony, G.Soil

Players.CharacterAutoLoads = false

-- ---------------------------------------------------------------- helpers
function G.toast(player: Player?, msg: string, kind: string?)
	if player and player.Parent then
		G.Net.get("Toast"):FireClient(player, msg, kind or "info")
	end
end

-- "a berry", "an acorn"
function G.article(word: string): string
	return (string.match(word, "^[AEIOUaeiou]") and "an " or "a ") .. word
end

function G.fx(pos: Vector3, mat: Enum.Material, radius: number)
	local remote = G.Net.get("DigFX")
	for _, p in Players:GetPlayers() do
		local char = p.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root and (root.Position - pos).Magnitude < 160 then
			remote:FireClient(p, pos, mat, radius)
		end
	end
end

function G.event(kind: string, pos: Vector3, who: string?)
	local remote = G.Net.get("Event")
	for _, p in Players:GetPlayers() do
		local char = p.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root and (root.Position - pos).Magnitude < 250 then
			remote:FireClient(p, kind, pos, who)
		end
	end
end

function G.fxAll(pos: Vector3, mat: Enum.Material, radius: number)
	G.Net.get("DigFX"):FireAllClients(pos, mat, radius)
end

-- ---------------------------------------------------------------- setup
-- the backyard (only built here when the place does not already contain it)
require(folder.WorldGen).ensure(Soil, Config)

-- the player character is the queen ant rig
if not game.StarterPlayer:FindFirstChild("StarterCharacter") then
	local AntRig = require(ReplicatedStorage.Empire.AntRig)
	local q = AntRig.build({ caste = "Queen", scale = Config.QUEEN.Scale, colors = Config.SPECIES.Garden, character = true })
	q.Name = "StarterCharacter"
	q.Parent = game.StarterPlayer
end

-- input actions: keyboard, gamepad (touch buttons are bound by the client UI)
if not ReplicatedStorage:FindFirstChild("Inputs") then
	local inputs = Instance.new("Folder")
	inputs.Name = "Inputs"
	local ctx = Instance.new("InputContext")
	ctx.Name = "PlayContext"
	ctx.Parent = inputs
	local defs = {
		{ "Dig", Enum.KeyCode.F, Enum.KeyCode.ButtonR2 },
		{ "Interact", Enum.KeyCode.E, Enum.KeyCode.ButtonX },
		{ "Sprint", Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL3 },
		{ "DigSize", Enum.KeyCode.R, Enum.KeyCode.ButtonB },
		{ "Colony", Enum.KeyCode.Tab, Enum.KeyCode.ButtonY },
		{ "Map", Enum.KeyCode.M, Enum.KeyCode.DPadUp },
		{ "Climb", Enum.KeyCode.Space, Enum.KeyCode.ButtonA },
		{ "EggType", Enum.KeyCode.Q, Enum.KeyCode.DPadRight },
		{ "Fill", Enum.KeyCode.G, Enum.KeyCode.DPadDown },
	}
	for _, d in defs do
		local a = Instance.new("InputAction")
		a.Name = d[1]
		for i, key in { d[2], d[3] } do
			local b = Instance.new("InputBinding")
			b.Name = i == 1 and "Keyboard" or "Gamepad"
			b.KeyCode = key
			b.Parent = a
		end
		a.Parent = ctx
	end
	local stick = Instance.new("InputAction")
	stick.Name = "CameraStick"
	stick.Type = Enum.InputActionType.Direction2D
	local sb = Instance.new("InputBinding")
	sb.Name = "Gamepad"
	sb.KeyCode = Enum.KeyCode.Thumbstick2
	sb.Parent = stick
	stick.Parent = ctx
	inputs.Parent = ReplicatedStorage
end

-- keys added after the first version: fill soil (G) and undo the last dig (Z)
do
	local ctx = ReplicatedStorage:FindFirstChild("Inputs") and ReplicatedStorage.Inputs:FindFirstChild("PlayContext")
	for _, d in { { "Fill", Enum.KeyCode.G, Enum.KeyCode.DPadDown }, { "Undo", Enum.KeyCode.Z, Enum.KeyCode.DPadLeft } } do
		if ctx and not ctx:FindFirstChild(d[1]) then
			local a = Instance.new("InputAction")
			a.Name = d[1]
			for i, key in { d[2], d[3] } do
				local b = Instance.new("InputBinding")
				b.Name = i == 1 and "Keyboard" or "Gamepad"
				b.KeyCode = key
				b.Parent = a
			end
			a.Parent = ctx
		end
	end
end

for _, name in { "Colony", "Digging", "Food", "Ants", "Raiders", "Critters", "Rivals", "Flight", "Builder", "Mound", "Enemies", "Data", "Shop", "Weather", "Discoveries", "Tutorial", "Regions" } do
	G[name].init(G)
end
G.Mound.colorTerrain()
G.Digging.start()
G.Food.ensureCount()
G.Critters.ensure()
G.Rivals.ensure()

-- upgrades that change things right away
function G.onUpgrade(c, player: Player, key: string, old: number, new: number)
	if key == "Armor" then
		G.Ants.applyArmor(c, old, new)
	elseif key == "QueenHealth" then
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then
			hum.MaxHealth = Config.QUEEN.MaxHealth + 40 * new
			hum.Health = hum.MaxHealth
		end
	end
end

-- ---------------------------------------------------------------- plots
local plotOwner = {} -- [plotIndex] = userId

local function freePlot(): number?
	for i = 1, #Config.PLOTS do
		if not plotOwner[i] then
			return i
		end
	end
	return nil
end

local function broadcastWorld()
	local plots = {}
	for i, p in Config.PLOTS do
		local uid = plotOwner[i]
		local owner = uid and Players:GetPlayerByUserId(uid)
		table.insert(plots, { index = i, x = p.X, z = p.Z, owner = owner and owner.DisplayName or nil, userId = uid })
	end
	G.Net.get("WorldInfo"):FireAllClients({ plots = plots, radius = Config.PLOT_RADIUS, rivals = G.Rivals.summary() })
end

-- ---------------------------------------------------------------- characters
local function spawnPoint(c): Vector3
	local qc = Colony.findChamber(c, "Queen")
	if qc then
		return qc.floor + Vector3.new(0, 2.2, 0)
	end
	local o = c.origin
	return Vector3.new(o.X, Soil.surfaceHeight(o.X, o.Z) + 2.5, o.Z)
end

local function setupCharacter(player: Player, char: Model)
	local c = Colony.get(player)
	local hum = char:WaitForChild("Humanoid") :: Humanoid
	hum.WalkSpeed = Config.QUEEN.WalkSpeed
	hum.MaxHealth = Config.QUEEN.MaxHealth + 40 * (c and c.upgrades.QueenHealth or 0)
	hum.Health = hum.MaxHealth
	if c and c.species ~= "Garden" then
		G.AntRig.recolor(char, Config.SPECIES[c.species] or Config.SPECIES.Garden)
	end
	if c then
		task.defer(G.Shop.applyQueen, c)
	end
	if c then
		local pos = spawnPoint(c)
		char:PivotTo(CFrame.new(pos) * CFrame.Angles(0, math.rad(math.random(0, 359)), 0))
	end
	hum.Died:Connect(function()
		G.Digging.stop(player)
		task.wait(4)
		if player.Parent then
			player:LoadCharacter()
		end
	end)
end

local function spawnQueen(player: Player)
	local c = Colony.get(player)
	if not c then
		return
	end
	local pos = spawnPoint(c)
	pcall(function()
		player:RequestStreamAroundAsync(pos, 8)
	end)
	if player.Parent then
		player:LoadCharacter()
	end
end

local function onPlayerAdded(player: Player)
	local plot = freePlot()
	if not plot then
		player:Kick("This part of the forest is full (4 colonies). Please join another server!")
		return
	end
	plotOwner[plot] = player.UserId
	player.CharacterAdded:Connect(function(char)
		setupCharacter(player, char)
	end)
	local c = Colony.new(player, plot)
	G.Food.seedNear(c.origin)
	local ok, data = G.Data.load(player.UserId)
	if not player.Parent then
		return
	end
	if ok and data then
		G.Data.restore(c, data)
		G.toast(player, "Welcome back! Your colony is waiting underground.", "good")
	elseif not ok then
		G.toast(player, "Could not load your saved colony. Starting fresh (it will not overwrite your save).", "warn")
	end
	c.loaded = ok
	G.Tutorial.onLoad(c, ok and data or nil, ok)
	pcall(G.Shop.applyAll, c)
	G.Mound.update(c, true)
	Colony.checkObjectives(c)
	broadcastWorld()
	spawnQueen(player)
	Colony.flush(c, true)
	if not G.Data.available then
		task.delay(6, function()
			G.toast(player, "Saving is off until the game is published with API access on.", "info")
		end)
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayerAdded, p)
end

Players.PlayerRemoving:Connect(function(player)
	local c = Colony.get(player)
	for i, uid in plotOwner do
		if uid == player.UserId then
			plotOwner[i] = nil
		end
	end
	if c then
		c.leaving = true
		G.Data.save(c, true)
		Colony.destroy(c)
	end
	broadcastWorld()
end)

-- server shutting down: save every colony and wait until all saves finish
game:BindToClose(function()
	local left = 0
	for _, c in Colony.colonies do
		if not c.leaving then
			left += 1
			task.spawn(function()
				pcall(G.Data.save, c, true)
				left -= 1
			end)
		end
	end
	local deadline = os.clock() + (RunService:IsStudio() and 2 or 25)
	while left > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
end)

-- ---------------------------------------------------------------- remotes
local lastInteract = {}
G.Net.get("Interact").OnServerEvent:Connect(function(player, action, arg)
	local now = os.clock()
	if now - (lastInteract[player] or 0) < 0.12 then
		return
	end
	lastInteract[player] = now
	local c = Colony.get(player)
	if not c or typeof(action) ~= "string" then
		return
	end
	if action == "Designate" and typeof(arg) == "string" then
		Colony.designate(c, player, arg)
	elseif action == "LayEgg" then
		Colony.layEgg(c, player)
	elseif action == "SetCaste" and typeof(arg) == "string" and Config.CASTES[arg] then
		local pass = Config.CASTES[arg].Pass
		if pass and not G.Shop.owns(player, pass) then
			G.toast(player, Config.CASTES[arg].Display .. "s need the " .. Config.SHOP[pass].Display .. " pass. Open Tab > Shop.", "warn")
		elseif c.level >= Config.CASTES[arg].Level then
			c.nextCaste = arg
			c.dirty = true
		else
			G.toast(player, Config.CASTES[arg].Display .. "s unlock at colony level " .. Config.CASTES[arg].Level .. ".", "warn")
		end
	elseif action == "SoldierCmd" and (arg == "Entrance" or arg == "Queen" or arg == "Patrol" or arg == "Food" or arg == "Hunt" or arg == "Attack") then
		if arg == "Attack" then
			local rc = G.Rivals.nearestEnemyNest(c)
			if not rc then
				return G.toast(player, "There is no enemy nest to raid right now.", "warn")
			end
			if c.counts.Soldier + (c.counts.SuperSoldier or 0) < 4 then
				G.toast(player, "Only " .. (c.counts.Soldier + (c.counts.SuperSoldier or 0)) .. " soldiers. A raid works best with 8 or more!", "warn")
			end
			G.toast(player, "Your soldiers march on the " .. rc.display .. " nest! Kill the guards, then they storm inside.", "event")
			G.Rivals.jointRaid(c, rc)
		end
		if c.lootNest then
			Colony.endLoot(c)
		end
		c.attackNest = nil
		c.soldierCmd = arg
		for _, ant in c.ants do
			if ant.cfg.Fighter then
				ant.path = nil
				ant.task = "Idle"
				ant.wait = 0
			end
		end
		c.dirty = true
	elseif action == "SetSpecies" and typeof(arg) == "string" and Config.SPECIES[arg] then
		Colony.setSpecies(c, arg)
	elseif action == "RaidNest" and typeof(arg) == "table" and typeof(arg.id) == "number" then
		local rc = G.Rivals.getNest(arg.id)
		if not rc then
			return G.toast(player, "That colony is gone.", "warn")
		end
		if G.Rivals.isAlly(rc, c) then
			return G.toast(player, "They are your allies! End the alliance first if you really want to attack them.", "warn")
		end
		local fighters = c.counts.Soldier + (c.counts.SuperSoldier or 0)
		if fighters == 0 then
			return G.toast(player, "You need soldiers to raid. Lay soldier eggs first (Tab > Eggs).", "warn")
		end
		if c.lootNest then
			Colony.endLoot(c)
		end
		if arg.mode == "Steal" then
			if rc.food < 5 then
				return G.toast(player, "That nest has almost no food to steal.", "warn")
			end
			Colony.startLoot(c, rc)
			G.toast(player, string.format("Food raid on the %s nest! Your soldiers fight the guards while workers carry their food home.", rc.display), "event")
		else
			c.attackNest = rc.id
			c.soldierCmd = "Attack"
			G.toast(player, "Your soldiers march on the " .. rc.display .. " nest! Kill the guards, then they storm inside.", "event")
		end
		for _, ant in c.ants do
			if ant.cfg.Fighter then
				ant.path = nil
				ant.task = "Idle"
				ant.wait = 0
			end
		end
		if fighters < 6 then
			G.toast(player, "Only " .. fighters .. " soldiers. Raids work best with 8 or more!", "warn")
		end
		G.Rivals.jointRaid(c, rc)
		c.dirty = true
	elseif action == "StopRaid" then
		if c.lootNest then
			Colony.endLoot(c)
		end
		if c.attackNest or c.soldierCmd == "Attack" then
			c.attackNest = nil
			c.soldierCmd = "Entrance"
			for _, ant in c.ants do
				if ant.cfg.Fighter then
					ant.path = nil
					ant.task = "Idle"
					ant.wait = 0
				end
			end
			G.toast(player, "Your soldiers are coming home.", "info")
		end
		c.dirty = true
	elseif action == "Ally" and typeof(arg) == "number" then
		G.Rivals.makeAlly(c, arg)
	elseif action == "EndAlly" and typeof(arg) == "number" then
		G.Rivals.breakAlly(c, arg)
	elseif action == "StoreBuy" and typeof(arg) == "table" and typeof(arg.key) == "string" then
		G.Shop.buy(player, arg.key, typeof(arg.arg) == "string" and arg.arg or nil)
	elseif action == "StoreEquip" and typeof(arg) == "table" and typeof(arg.slot) == "string" then
		G.Shop.equip(player, arg.slot, (typeof(arg.value) == "string" or arg.value == true) and arg.value or nil, arg.off == true)
	elseif action == "DecoPlace" and typeof(arg) == "string" then
		G.Shop.place(player, arg)
	elseif action == "DecoRemove" and typeof(arg) == "number" then
		G.Shop.removeDeco(player, arg)
	elseif action == "VipClaim" then
		G.Shop.claimVip(player)
	elseif action == "ShopBuy" and typeof(arg) == "table" and typeof(arg.key) == "string" then
		G.Shop.buy(player, arg.key, arg.room)
	elseif action == "UndoDig" then
		G.Digging.undo(player)
	elseif action == "Bite" then
		G.Enemies.queenBite(player)
	elseif action == "Welcome" then
		G.Flight.accept(player)
	elseif action == "QueenAnswer" and typeof(arg) == "boolean" then
		G.Flight.answer(player, arg)
	elseif action == "AutoBuild" then
		c.autoBuild = not (c.autoBuild ~= false)
		if not c.autoBuild then
			c.project = nil
		end
		G.toast(player, c.autoBuild and "Workers will dig new rooms by themselves when you need space." or "Workers will not dig new rooms. You dig them yourself.", "info")
		c.dirty = true
	elseif action == "Upgrade" and typeof(arg) == "string" then
		Colony.buyUpgrade(c, player, arg)
	elseif action == "Tutorial" and (arg == "skip" or arg == "next" or arg == "restart") then
		G.Tutorial.command(c, arg)
	elseif action == "Settings" and typeof(arg) == "table" then
		-- only keep known values; the client applies them
		local g = Config.GRAPHICS[arg.g] and arg.g or nil
		local cam = typeof(arg.c) == "number" and math.clamp(math.round(arg.c * 10) / 10, 0.3, 2.5) or 1
		local vol = typeof(arg.v) == "number" and math.clamp(math.round(arg.v * 10) / 10, 0, 1) or 1
		c.settings = { g = g, c = cam, v = vol }
	elseif action == "RequestState" then
		Colony.flush(c, true)
		broadcastWorld()
	end
end)
Players.PlayerRemoving:Connect(function(player)
	lastInteract[player] = nil
	G.Enemies.forget(player)
end)

-- ---------------------------------------------------------------- loops
-- ants: 10 Hz simulation
task.spawn(function()
	local last = os.clock()
	while true do
		task.wait(0.1)
		local now = os.clock()
		local dt = math.min(now - last, 0.3)
		G.Ants.tick(dt)
		G.Raiders.tick(dt)
		G.Critters.tick(dt)
		G.Rivals.tick(dt)
		G.Flight.tick(dt)
		last = now
	end
end)

-- snapshots: 5 Hz
task.spawn(function()
	while true do
		task.wait(0.2)
		local ok, err = pcall(G.Ants.sendSnapshots)
		if not ok then
			warn("[Empire] snapshot: ", err)
		end
	end
end)

-- brood growth, colony upkeep, HUD sync: 2 Hz
task.spawn(function()
	while true do
		task.wait(0.5)
		for _, c in Colony.colonies do
			local ok, err = pcall(function()
				Colony.tickBrood(c, 0.5)
				G.Tutorial.tick(c)
				c.regionT = (c.regionT or 0) + 0.5
				if c.regionT >= 2 then
					c.regionT = 0
					G.Regions.tick(c)
				end
				G.Builder.tick(c)
				Colony.checkEntrances(c)
				c.shopT = (c.shopT or 0) + 0.5
				if c.shopT >= 1 then
					c.shopT = 0
					G.Shop.tick(c)
				end
				if c.lootNest and (os.clock() > (c.lootUntil or 0) or not G.Rivals.getNest(c.lootNest)) then
					Colony.endLoot(c)
				end
				if c.attackNest and not G.Rivals.getNest(c.attackNest) then
					c.attackNest = nil
				end
				if (c.boostUntil or 0) > 0 and os.time() >= c.boostUntil then
					c.boostUntil = 0
					G.toast(c.owner, "Your Egg Boost is over.", "info")
				end
				local pop = Colony.population(c)
				if pop > 0 then
					c.food = math.max(0, c.food - pop * 0.004 * 0.5 * G.Weather.upkeep())
				end
				c.stats.time += 0.5
				-- remind the player when the colony has no room to grow
				if pop > 0 and c.housing > 0 and pop + #c.brood >= c.housing and not c.project and os.clock() - (c.fullHintAt or 0) > 180 then
					c.fullHintAt = os.clock()
					if c.autoBuild ~= false then
						G.toast(c.owner, string.format("Your colony is full (%d / %d ants). Workers are looking for space to dig a new room. You can also dig one yourself (R = Chamber size, then E inside).", pop, c.housing), "warn")
					else
						G.toast(c.owner, string.format("Your colony is full (%d / %d ants), so no new eggs can hatch. Dig a big room (R = Chamber size), press E inside and pick Worker Chamber or Expansion. Or turn on auto-build in Tab > Colony.", pop, c.housing), "warn")
					end
				end
				c.achT = (c.achT or 0) + 0.5
				if c.achT >= 2 then
					c.achT = 0
					Colony.checkAchievements(c)
				end
				c.dirty = c.dirty or #c.brood > 0
				Colony.flush(c)
			end)
			if not ok then
				warn("[Empire] colony tick: ", err)
			end
		end
	end
end)

-- raids: beetles and spiders come for colonies that are big enough
task.spawn(function()
	while true do
		task.wait(2)
		local ok, err = pcall(G.Raiders.schedule)
		if not ok then
			warn("[Empire] raids: ", err)
		end
		ok, err = pcall(G.Flight.schedule)
		if not ok then
			warn("[Empire] flight: ", err)
		end
		ok, err = pcall(G.Weather.tick)
		if not ok then
			warn("[Empire] weather: ", err)
		end
	end
end)

-- food refill and world events
task.spawn(function()
	local nextCookie = os.clock() + 240
	while true do
		task.wait(10)
		G.Food.ensureCount()
		local ok, err = pcall(function()
			G.Critters.ensure()
			G.Rivals.ensure()
			broadcastWorld()
		end)
		if not ok then
			warn("[Empire] wildlife: ", err)
		end
		if os.clock() > nextCookie then
			nextCookie = os.clock() + math.random(300, 480)
			local list = {}
			for _, c in Colony.colonies do
				if Colony.entranceCount(c) > 0 then
					table.insert(list, c)
				end
			end
			if #list > 0 then
				G.Food.dropCookieNear(list[math.random(1, #list)])
			end
		end
	end
end)

-- autosave
task.spawn(function()
	while true do
		task.wait(Config.SAVE_INTERVAL)
		for _, c in Colony.colonies do
			if not c.leaving then
				task.spawn(G.Data.save, c)
			end
		end
	end
end)

-- slow day and night cycle (one day = 24 minutes)
task.spawn(function()
	local Lighting = game:GetService("Lighting")
	while true do
		task.wait(1)
		Lighting.ClockTime = (Lighting.ClockTime + 24 / (24 * 60)) % 24
	end
end)

-- Studio-only test hooks: set workspace attribute ForceWeather (e.g. "Storm")
-- or ForceDiscovery (e.g. "Crystal") from the command bar to try them out
if RunService:IsStudio() then
	workspace:GetAttributeChangedSignal("ForceWeather"):Connect(function()
		local key = workspace:GetAttribute("ForceWeather")
		if key and key ~= "" then
			G.Weather.set(key)
		end
	end)
	workspace:GetAttributeChangedSignal("ForceDiscovery"):Connect(function()
		local key = workspace:GetAttribute("ForceDiscovery")
		if not key or key == "" or not Config.DISCOVERIES[key] then
			return
		end
		for _, c in Colony.colonies do
			local root = c.owner.Character and c.owner.Character:FindFirstChild("HumanoidRootPart")
			if root then
				G.Discoveries.reveal(c, key, root.Position + root.CFrame.LookVector * 6)
			end
		end
	end)
end

print("[Empire of Ants] server ready")
