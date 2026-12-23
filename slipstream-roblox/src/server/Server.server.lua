-- SLIPSTREAM: APEX DRIFT server. Saves progress, sells cars, spawns each player's car (the player's own screen
-- drives it), checks results and pays rewards, keeps the leaderboards and achievements.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")

Players.CharacterAutoLoads = false

local Shared = ReplicatedStorage:WaitForChild("Slipstream")
local Config = require(Shared:WaitForChild("Config"))
local CarBuilder = require(Shared:WaitForChild("CarBuilder"))
local MapData = require(Shared:WaitForChild("MapData"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local CarsFolder = workspace:WaitForChild("Cars")

local store
pcall(function() store = DataStoreService:GetDataStore("Slipstream_v1") end)

local profiles, dirty = {}, {}
local cars = {} -- [player] = model

-- ---------- Profiles ----------
local function newProfile()
	local p = {
		cash = Config.StartingCash, xp = 0, owned = {kitsune = true}, selected = "kitsune", custom = {},
		settings = table.clone(Config.DefaultSettings), records = {}, achievements = {},
		stats = {totalScore = 0, bestDrift = 0, races = 0, wins = 0, driveTime = 0},
		tut = false, -- the tutorial was finished or skipped
	}
	return p
end

local function cleanProfile(data)
	local p = newProfile()
	if type(data) ~= "table" then return p end
	p.cash = math.max(0, math.floor(tonumber(data.cash) or p.cash))
	p.xp = math.max(0, math.floor(tonumber(data.xp) or 0))
	if type(data.owned) == "table" then
		for _, c in ipairs(Config.Cars) do if data.owned[c.id] then p.owned[c.id] = true end end
	end
	if type(data.selected) == "string" and p.owned[data.selected] then p.selected = data.selected end
	if type(data.custom) == "table" then
		for _, c in ipairs(Config.Cars) do
			if type(data.custom[c.id]) == "table" then p.custom[c.id] = Config.cleanCustom(c.id, data.custom[c.id]) end
		end
	end
	if type(data.settings) == "table" then
		for k, v in pairs(Config.DefaultSettings) do
			if type(data.settings[k]) == type(v) then p.settings[k] = data.settings[k] end
		end
	end
	if type(data.records) == "table" then
		for k, v in pairs(data.records) do
			if type(k) == "string" and type(v) == "number" then p.records[k] = v end
		end
	end
	if type(data.achievements) == "table" then
		for _, a in ipairs(Config.Achievements) do if data.achievements[a.id] then p.achievements[a.id] = true end end
	end
	if type(data.stats) == "table" then
		for k in pairs(p.stats) do p.stats[k] = tonumber(data.stats[k]) or 0 end
	end
	-- Any save from before the tutorial, or with a run in it, belongs to a driver who knows the game.
	p.tut = data.tut ~= false or p.stats.races > 0
	return p
end

local function load(player)
	local data
	local failed = false
	if store then
		failed = true
		for attempt = 1, 3 do
			local ok, res = pcall(function() return store:GetAsync("p" .. player.UserId) end)
			if ok then data = res failed = false break end
			task.wait(attempt)
		end
	end
	local p = cleanProfile(data)
	-- The save could not be read: this may be a returning driver, so no tutorial (Studio without data stores still shows it).
	if failed and not game:GetService("RunService"):IsStudio() then p.tut = true end
	profiles[player.UserId] = p
end

local function save(userId)
	local p = profiles[userId]
	if not p or not store or not dirty[userId] then return end
	dirty[userId] = nil
	local ok, err = pcall(function()
		store:UpdateAsync("p" .. userId, function() return p end)
	end)
	if not ok then
		dirty[userId] = true
		warn("Slipstream save failed: " .. tostring(err))
	end
end

local function touch(player) dirty[player.UserId] = true end

local function waitProfile(player)
	local t0 = os.clock()
	while not profiles[player.UserId] and os.clock() - t0 < 10 do task.wait(0.1) end
	return profiles[player.UserId]
end

local function award(player, p, id, list)
	if not p.achievements[id] then
		p.achievements[id] = true
		for _, a in ipairs(Config.Achievements) do
			if a.id == id then table.insert(list, a.name) end
		end
	end
end

-- ---------- Requests ----------
Remotes.GetProfile.OnServerInvoke = function(player)
	return waitProfile(player)
end

Remotes.SaveSettings.OnServerEvent:Connect(function(player, settings)
	local p = profiles[player.UserId]
	if not p or type(settings) ~= "table" then return end
	for k, v in pairs(Config.DefaultSettings) do
		if type(settings[k]) == type(v) then
			p.settings[k] = type(v) == "number" and math.clamp(settings[k], 0, 10) or settings[k]
		end
	end
	touch(player)
end)

Remotes.TutorialSeen.OnServerEvent:Connect(function(player)
	local p = profiles[player.UserId]
	if not p or p.tut then return end
	p.tut = true
	touch(player)
end)

Remotes.SaveCustom.OnServerEvent:Connect(function(player, carId, custom)
	local p = profiles[player.UserId]
	if not p or type(carId) ~= "string" or not p.owned[carId] then return end
	p.custom[carId] = Config.cleanCustom(carId, custom)
	p.selected = carId
	touch(player)
end)

Remotes.BuyCar.OnServerInvoke = function(player, carId)
	local p = profiles[player.UserId]
	local car = type(carId) == "string" and Config.car(carId)
	if not p or not car or car.id ~= carId then return {ok = false, msg = "Unknown car."} end
	if p.owned[carId] then return {ok = true, msg = "You already own it."} end
	local level = Config.levelFromXP(p.xp)
	if level < car.level then return {ok = false, msg = "Reach level " .. car.level .. " to unlock the " .. car.name .. "."} end
	if p.cash < car.price then return {ok = false, msg = "You need $" .. (car.price - p.cash) .. " more."} end
	p.cash -= car.price
	p.owned[carId] = true
	p.selected = carId
	local got = {}
	award(player, p, "garage", got)
	touch(player)
	return {ok = true, msg = "The " .. car.name .. " is yours!", profile = p, achievements = got}
end

-- Builds the player's car on the map and hands its physics to the player's screen.
Remotes.SpawnCar.OnServerInvoke = function(player, carId, mapId)
	local p = waitProfile(player)
	if not p then return nil end
	if type(carId) ~= "string" or not p.owned[carId] then carId = p.selected end
	local mapInfo = MapData[mapId]
	if not mapInfo or not mapInfo.spawn then return nil end
	if cars[player] then cars[player]:Destroy() end
	local model = CarBuilder.build(carId, p.custom[carId], false)
	model.Name = player.Name .. "_Car"
	model:SetAttribute("Owner", player.UserId)
	model:SetAttribute("OwnerName", player.DisplayName)
	local s = mapInfo.spawn
	model:PivotTo(CFrame.new(s.x, s.y + 2, s.z) * CFrame.Angles(0, s.h + math.pi, 0))
	model.Parent = CarsFolder
	local root = model.PrimaryPart
	-- The car floats: gravity is cancelled so it stays exactly where the driver's screen puts it.
	local att = Instance.new("Attachment")
	att.Parent = root
	local vf = Instance.new("VectorForce")
	vf.Attachment0 = att
	vf.RelativeTo = Enum.ActuatorRelativeTo.World
	vf.ApplyAtCenterOfMass = true
	vf.Force = Vector3.new(0, root.AssemblyMass * workspace.Gravity, 0)
	vf.Parent = root
	pcall(function() root:SetNetworkOwner(player) end)
	cars[player] = model
	p.selected = carId
	return model
end

Remotes.Despawn.OnServerEvent:Connect(function(player)
	if cars[player] then cars[player]:Destroy() cars[player] = nil end
end)

-- Results from a finished run. The numbers are checked against what is physically possible before paying.
Remotes.SubmitResult.OnServerInvoke = function(player, r)
	local p = profiles[player.UserId]
	if not p or type(r) ~= "table" then return nil end
	local mode = Config.mode(r.mode)
	local map = Config.map(r.map)
	if mode.id ~= r.mode or map.id ~= r.map then return nil end
	local duration = math.clamp(tonumber(r.duration) or 0, 0, 3600)
	local score = math.max(0, math.floor(tonumber(r.score) or 0))
	local best = math.max(0, math.floor(tonumber(r.best) or 0))
	-- A drift earns at most about 9,000 points a second at x5 with every bonus.
	if score > (duration + 5) * 9000 then score = math.floor((duration + 5) * 9000) end
	best = math.min(best, score)
	local out = {cash = 0, xp = 0, records = {}, achievements = {}}
	local R = Config.Rewards
	if mode.id == "challenge" or mode.id == "competition" or mode.id == "free" then
		local k = mode.id == "free" and 0.5 or 1
		out.cash += math.floor(score * R.cashPerPoint * k)
		out.xp += math.floor(score * R.xpPerPoint * k)
		if mode.id == "challenge" then
			local tg = Config.ChallengeTargets[map.id]
			local medal = (score >= tg[3] and 3) or (score >= tg[2] and 2) or (score >= tg[1] and 1) or 0
			if medal > 0 then out.cash += R.medalCash[medal] end
			if medal == 3 then award(player, p, "gold", out.achievements) end
			out.medal = medal
		end
		local key = mode.id .. "_" .. map.id
		if mode.id ~= "free" and score > (p.records[key] or 0) then
			p.records[key] = score
			table.insert(out.records, key)
			-- the global board keeps the best challenge score per map
			if mode.id == "challenge" then
				pcall(function()
					DataStoreService:GetOrderedDataStore("Slipstream_Challenge_" .. map.id):UpdateAsync(tostring(player.UserId), function(old)
						if old and old >= score then return nil end
						return score
					end)
				end)
			end
		end
	elseif mode.id == "timeattack" then
		local t = tonumber(r.time)
		local length = (MapData[map.id].length or 1000) / Config.S * (Config.TimeAttackLaps[map.id] or 1)
		if t and t > length / 90 then -- faster than 90 m/s average is not real
			out.cash += R.timeAttackCash
			out.xp += R.timeAttackXP
			local key = "ta_" .. map.id
			if not p.records[key] or t < p.records[key] then
				p.records[key] = t
				table.insert(out.records, key)
				out.cash += R.pbBonusCash
			end
		end
	elseif mode.id == "touge" then
		if r.won == true then
			out.cash += R.tougeWinCash
			out.xp += R.tougeWinXP
			p.stats.wins += 1
			award(player, p, "touge", out.achievements)
		else
			out.cash += R.tougeLoseCash
			out.xp += R.tougeLoseXP
		end
	end
	if best > 0 then award(player, p, "first", out.achievements) end
	if best >= 10000 then award(player, p, "chain10k", out.achievements) end
	if best >= 50000 then award(player, p, "chain50k", out.achievements) end
	if (tonumber(r.perfectZones) or 0) > 0 then award(player, p, "perfect", out.achievements) end
	p.stats.totalScore += score
	p.stats.bestDrift = math.max(p.stats.bestDrift, best)
	p.stats.races += 1
	p.stats.driveTime += duration
	local before = Config.levelFromXP(p.xp)
	p.cash += out.cash
	p.xp += out.xp
	local after = Config.levelFromXP(p.xp)
	if after >= 5 then award(player, p, "level5", out.achievements) end
	out.levelUp = after > before and after or nil
	out.profile = p
	touch(player)
	task.spawn(save, player.UserId)
	return out
end

-- Top 10 Drift Challenge scores on a map.
local boardCache = {}
Remotes.GetBoard.OnServerInvoke = function(player, mapId)
	if type(mapId) ~= "string" or not MapData[mapId] then return {} end
	local c = boardCache[mapId]
	if c and os.clock() - c.at < 30 then return c.rows end
	local rows = {}
	local ok, pages = pcall(function() return DataStoreService:GetOrderedDataStore("Slipstream_Challenge_" .. mapId):GetSortedAsync(false, 10) end)
	if ok and pages then
		for _, e in ipairs(pages:GetCurrentPage()) do
			local id = tonumber(e.key)
			local name = "Driver"
			if id then
				local okN, n = pcall(function() return Players:GetNameFromUserIdAsync(id) end)
				if okN then name = n end
			end
			table.insert(rows, {name = name, score = e.value})
		end
	else
		-- No data stores (Studio without API access): show the players here.
		for _, plr in ipairs(Players:GetPlayers()) do
			local p = profiles[plr.UserId]
			local s = p and p.records["challenge_" .. mapId]
			if s then table.insert(rows, {name = plr.DisplayName, score = s}) end
		end
		table.sort(rows, function(a, b) return a.score > b.score end)
	end
	boardCache[mapId] = {at = os.clock(), rows = rows}
	return rows
end

Players.PlayerAdded:Connect(load)
for _, plr in ipairs(Players:GetPlayers()) do task.spawn(load, plr) end
Players.PlayerRemoving:Connect(function(player)
	if cars[player] then cars[player]:Destroy() cars[player] = nil end
	save(player.UserId)
	profiles[player.UserId] = nil
	dirty[player.UserId] = nil
end)

task.spawn(function()
	while true do
		task.wait(60)
		for id in pairs(dirty) do task.spawn(save, id) end
	end
end)
game:BindToClose(function()
	for id in pairs(dirty) do save(id) end
end)
