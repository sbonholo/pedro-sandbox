-- Data: saves and loads each colony (tunnels, chambers, brood, ants, food,
-- upgrades, goals) with DataStores. Positions are stored relative to the
-- player's plot so a colony can come back on any free plot.
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")
local HttpService = game:GetService("HttpService")

local Data = {}
Data.available = false
Data.studio = false -- unpublished Studio test: saves go to ServerStorage.StudioSaves
local G, Config, Colony
local store

function Data.init(g)
	G = g
	Config = g.Config
	Colony = g.Colony
	local ok = pcall(function()
		store = DataStoreService:GetDataStore("EmpireOfAnts_v1")
	end)
	if ok and store then
		-- a quick read tells us whether DataStores are reachable (needs a published place with API access on)
		local ok2 = pcall(function()
			store:GetAsync("probe")
		end)
		Data.available = ok2
	end
	if not Data.available then
		Data.studio = RunService:IsStudio()
		warn("[Empire] DataStores unavailable: colonies will not be saved in this session.")
	end
end

local function studioFolder(): Folder
	local f = ServerStorage:FindFirstChild("StudioSaves")
	if not f then
		f = Instance.new("Folder")
		f.Name = "StudioSaves"
		f.Parent = ServerStorage
	end
	return f
end

local function key(userId: number): string
	return "colony_" .. userId
end

local function r1(n: number): number
	return math.round(n * 10) / 10
end

function Data.serialize(c)
	local o = c.origin
	local nodes = {}
	for id, n in c.nodes do
		local links = {}
		for l in n.links do
			table.insert(links, l)
		end
		table.insert(nodes, { id, r1(n.pos.X - o.X), r1(n.pos.Y - o.Y), r1(n.pos.Z - o.Z), r1(n.r), n.entrance and 1 or 0, links })
	end
	local chambers = {}
	for id, ch in c.chambers do
		table.insert(chambers, { id, ch.type, r1(ch.center.X - o.X), r1(ch.center.Y - o.Y), r1(ch.center.Z - o.Z), ch.node })
	end
	local brood = {}
	for _, b in c.brood do
		table.insert(brood, { b.caste, b.stage, r1(b.t), b.chamber })
	end
	local known = {}
	return {
		v = 1,
		species = c.species,
		food = r1(c.food + G.Ants.depositFood(c)), -- food piles still underground count as food
		stats = c.stats,
		achievements = (function()
			local list = {}
			for id in c.achievements or {} do
				table.insert(list, id)
			end
			return list
		end)(),
		journal = c.journal,
		nextNode = c.nextNode,
		nextChamber = c.nextChamber,
		nodes = nodes,
		chambers = chambers,
		brood = brood,
		counts = { W = c.counts.Worker, S = c.counts.Scout, D = c.counts.Soldier, X = c.counts.SuperSoldier or 0, P = c.counts.Princess or 0, Q = c.counts.Queen or 0 },
		allies = (function()
			local list = {}
			for site in c.allies or {} do
				table.insert(list, site)
			end
			return list
		end)(),
		boostUntil = c.boostUntil or 0,
		stolen = math.floor(c.stolenTotal or 0),
		legacy = c.legacy or 0,
		conquests = c.conquests or 0,
		excavated = c.excavated or 0,
		autoBuild = c.autoBuild ~= false,
		nextCaste = c.nextCaste,
		soldierCmd = c.soldierCmd,
		upgrades = c.upgrades,
		level = c.level,
		objective = c.objective,
		eggsLaid = c.eggsLaid,
		maxDepth = r1(c.maxDepth),
		tutorial = c.tutorial,
		tutV = G.Tutorial.VERSION,
		tutR = c.tutRewarded or 0,
		regions = (function()
			local list = {}
			for name in c.regions or {} do
				table.insert(list, name)
			end
			return list
		end)(),
		settings = c.settings,
		receipts = c.receipts,
		shop = G.Shop.serialize(c),
		savedAt = os.time(),
	}
end

-- Session lock: while a server has a colony open it stamps the save with its
-- JobId. Another server that loads the same colony (the player hopped
-- servers) waits for that lock to be released, so an older copy can never
-- overwrite a newer one. A lock that is not refreshed for LOCK_TTL seconds
-- belongs to a crashed server and is taken over.
local LOCK_TTL = 240
local JOB = game.JobId ~= "" and game.JobId or "studio"

local function lockedByOther(old): boolean
	return type(old) == "table" and type(old.lock) == "table" and old.lock.job ~= JOB and os.time() - (tonumber(old.lock.t) or 0) < LOCK_TTL
end

function Data.load(userId: number)
	if not Data.available then
		-- Studio test without DataStores: a colony copied into the place
		local v = Data.studio and studioFolder():FindFirstChild(key(userId))
		if v and v:IsA("StringValue") and v.Value ~= "" then
			local ok, d = pcall(HttpService.JSONDecode, HttpService, v.Value)
			if ok then
				return true, d
			end
		end
		return true, nil
	end
	for attempt = 1, 8 do
		local waiting = false
		local ok, result = pcall(function()
			return store:UpdateAsync(key(userId), function(old)
				if lockedByOther(old) and attempt < 8 then
					waiting = true
					return nil -- another server still has it open: do not write
				end
				local d = type(old) == "table" and old or {}
				d.lock = { job = JOB, t = os.time() }
				return d, { userId }
			end)
		end)
		if ok and not waiting then
			if type(result) == "table" and result.v == 1 then
				return true, result
			end
			-- first time in the published game: bring over a colony made in Studio
			local folder = ServerStorage:FindFirstChild("StudioSaves")
			local v = folder and folder:FindFirstChild(key(userId))
			if v and v:IsA("StringValue") and v.Value ~= "" then
				local okDecode, d = pcall(HttpService.JSONDecode, HttpService, v.Value)
				if okDecode and type(d) == "table" and d.v == 1 then
					return true, d
				end
			end
			return true, nil -- brand-new queen
		end
		if not ok then
			warn("[Empire] load failed: ", result)
		end
		task.wait(waiting and 3 or attempt)
	end
	return false, nil
end

-- release = true when the player leaves or the server closes
function Data.save(c, release: boolean?): boolean
	if not c.loaded then
		return false
	end
	if not Data.available then
		-- keep a copy inside the running test so it can be carried into the place
		if Data.studio then
			local v = studioFolder():FindFirstChild(key(c.userId)) or Instance.new("StringValue")
			v.Name = key(c.userId)
			v.Value = HttpService:JSONEncode(Data.serialize(c))
			v.Parent = studioFolder()
		end
		return false
	end
	local payload = Data.serialize(c)
	payload.lock = not release and { job = JOB, t = os.time() } or nil
	for attempt = 1, 3 do
		local lost = false
		local ok, err = pcall(function()
			store:UpdateAsync(key(c.userId), function(old)
				if lockedByOther(old) then
					lost = true
					return nil
				end
				return payload, { c.userId }
			end)
		end)
		if ok then
			if lost then
				-- this colony is open on a newer server now: stop saving here
				warn("[Empire] save skipped: colony is open on another server")
				c.loaded = false
				return false
			end
			return true
		end
		warn("[Empire] save failed: ", err)
		task.wait(attempt)
	end
	return false
end

-- rebuild a saved colony in the world
function Data.restore(c, d)
	if type(d) ~= "table" or d.v ~= 1 then
		return
	end
	local o = c.origin
	local savedFood = tonumber(d.food) or c.food
	c.species = Config.SPECIES[d.species] and d.species or "Garden"
	c.nextCaste = Config.CASTES[d.nextCaste] and d.nextCaste or "Worker"
	c.soldierCmd = d.soldierCmd or "Entrance"
	if type(d.upgrades) == "table" then
		for k in c.upgrades do
			c.upgrades[k] = tonumber(d.upgrades[k]) or 0
		end
	end
	c.level = tonumber(d.level) or 1
	c.objective = math.clamp(tonumber(d.objective) or 1, 1, Colony.OBJECTIVE_COUNT)
	c.eggsLaid = tonumber(d.eggsLaid) or 0
	c.maxDepth = tonumber(d.maxDepth) or 0
	c.legacy = tonumber(d.legacy) or 0
	c.conquests = tonumber(d.conquests) or 0
	c.excavated = tonumber(d.excavated) or 0
	c.autoBuild = d.autoBuild ~= false
	c.allies = {}
	for _, site in (type(d.allies) == "table" and d.allies or {}) do
		if type(site) == "number" and Config.RIVALS.Sites[site] then
			c.allies[site] = true
		end
	end
	c.boostUntil = tonumber(d.boostUntil) or 0
	if c.boostUntil < os.time() then
		c.boostUntil = 0
	end
	c.stolenTotal = tonumber(d.stolen) or 0
	if type(d.settings) == "table" then
		c.settings = d.settings
	end
	c.regions = { Woodland = true }
	for _, name in (type(d.regions) == "table" and d.regions or {}) do
		if type(name) == "string" and Config.FOREST.Regions[name] then
			c.regions[name] = true
		end
	end
	c.receipts = {}
	for _, id in (type(d.receipts) == "table" and d.receipts or {}) do
		if type(id) == "string" then
			table.insert(c.receipts, id)
		end
	end
	G.Shop.restore(c, d.shop)
	if type(d.stats) == "table" then
		for k in c.stats do
			c.stats[k] = tonumber(d.stats[k]) or c.stats[k]
		end
	end
	for _, id in (type(d.achievements) == "table" and d.achievements or {}) do
		if type(id) == "string" then
			c.achievements[id] = true
		end
	end
	if type(d.journal) == "table" then
		for k, n in d.journal do
			if Config.DISCOVERIES[k] then
				c.journal[k] = tonumber(n) or 1
			end
		end
	end
	-- tunnels: carve them back out of the soil
	local terrain = workspace.Terrain
	for i, n in d.nodes or {} do
		local pos = o + Vector3.new(n[2], n[3], n[4])
		local node = Colony.addNode(c, pos, n[5], n[6] == 1, nil, n[1])
		node.savedLinks = n[7]
		if n[6] ~= 1 then
			terrain:FillBall(pos, n[5], Enum.Material.Air)
		end
		if i % 40 == 0 then
			task.wait()
		end
	end
	for _, node in c.nodes do
		for _, l in node.savedLinks or {} do
			Colony.link(c, node.id, l)
		end
		node.savedLinks = nil
	end
	if type(d.grid) == "string" and d.grid ~= "" then
		local r = tonumber(d.gridR) or 4.6
		local list = {}
		for x, y, z in d.grid:gmatch("(-?%d+),(-?%d+),(-?%d+)") do
			local pos = o + Vector3.new(tonumber(x), tonumber(y), tonumber(z))
			table.insert(list, Colony.addNode(c, pos, r, false, nil, c.nextNode))
			terrain:FillBall(pos, r, Enum.Material.Air)
			if #list % 40 == 0 then
				task.wait()
			end
		end
		for i, a in list do
			for j = i + 1, #list do
				if (a.pos - list[j].pos).Magnitude <= 8.6 then
					Colony.link(c, a.id, list[j].id)
				end
			end
			if i % 60 == 0 then
				task.wait()
			end
		end
		for _, e in d.entrances or {} do
			local mouth = o + Vector3.new(e[1], e[2], e[3])
			local best = Colony.nearestNode(c, mouth - Vector3.new(0, 6, 0), 16)
			local en = Colony.addNode(c, mouth, r, true, nil, c.nextNode)
			if best then
				Colony.link(c, en.id, best.id)
				-- reopen the hole from the surface down to the tunnel
				for _, t in { 0.1, 0.4, 0.7 } do
					terrain:FillBall(mouth:Lerp(best.pos, t), 3.8, Enum.Material.Air)
				end
			end
		end
	end
	c.nextNode = math.max(c.nextNode, tonumber(d.nextNode) or 1)
	for _, ch in d.chambers or {} do
		if Config.CHAMBERS[ch[2]] then
			local center = o + Vector3.new(ch[3], ch[4], ch[5])
			local nodeId = ch[6] and c.nodes[ch[6]] and ch[6] or nil
			if not nodeId then
				local near = Colony.nearestNode(c, center, 14)
				nodeId = near and near.id or Colony.addNode(c, center, 9, false, nil).id
			end
			Colony.addChamber(c, ch[2], center, nodeId, ch[1])
		end
	end
	c.nextChamber = math.max(c.nextChamber, tonumber(d.nextChamber) or 1)
	for _, b in d.brood or {} do
		local ch = c.chambers[b[4]] or Colony.findChamber(c, "Nursery") or Colony.findChamber(c, "Queen")
		if ch and Config.CASTES[b[1]] then
			local item = { id = c.nextBrood, caste = b[1], stage = b[2], t = tonumber(b[3]) or 0 }
			c.nextBrood += 1
			table.insert(c.brood, item)
			Colony.placeBrood(c, item, ch)
		end
	end
	local counts = d.counts or {}
	local spawnList = { { "Worker", counts.W or 0 }, { "Scout", counts.S or 0 }, { "Soldier", counts.D or 0 }, { "SuperSoldier", counts.X or 0 }, { "Princess", counts.P or 0 } }
	local rng = Random.new()
	for _, pair in spawnList do
		for _ = 1, pair[2] do
			local list = {}
			for _, ch in c.chambers do
				table.insert(list, ch)
			end
			local ch = list[rng:NextInteger(1, math.max(1, #list))]
			if ch then
				G.Ants.spawn(c, pair[1], Colony.floor(c, ch.node), ch.node)
			else
				local n = Colony.randomNode(c, rng)
				if n then
					G.Ants.spawn(c, pair[1], Colony.floor(c, n.id), n.id)
				end
			end
		end
	end
	-- helper queens live in the Queen Chamber
	local qc = Colony.findChamber(c, "Queen")
	for _ = 1, math.min(tonumber(counts.Q) or 0, Config.FLIGHT.MaxHelperQueens) do
		if qc then
			G.Ants.spawn(c, "Queen", Colony.floor(c, qc.node), qc.node)
		end
	end
	Colony.recalc(c)
	-- set food last: adding rooms one by one would cap it before Food Storage counts
	c.food = math.min(savedFood, c.foodCap)
	c.dirty = true
end

return Data
