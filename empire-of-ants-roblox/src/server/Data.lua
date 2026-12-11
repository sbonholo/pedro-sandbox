-- Data: saves and loads each colony (tunnels, chambers, brood, ants, food,
-- upgrades, goals) with DataStores. Positions are stored relative to the
-- player's plot so a colony can come back on any free plot.
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")

local Data = {}
Data.available = false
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
		warn("[Empire] DataStores unavailable: colonies will not be saved in this session.")
	end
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
		food = r1(c.food),
		nextNode = c.nextNode,
		nextChamber = c.nextChamber,
		nodes = nodes,
		chambers = chambers,
		brood = brood,
		counts = { W = c.counts.Worker, S = c.counts.Scout, D = c.counts.Soldier },
		nextCaste = c.nextCaste,
		soldierCmd = c.soldierCmd,
		upgrades = c.upgrades,
		level = c.level,
		objective = c.objective,
		eggsLaid = c.eggsLaid,
		maxDepth = r1(c.maxDepth),
		savedAt = os.time(),
	}
end

function Data.load(userId: number)
	if not Data.available then
		return true, nil
	end
	for attempt = 1, 3 do
		local ok, result = pcall(function()
			return store:GetAsync(key(userId))
		end)
		if ok then
			return true, result
		end
		task.wait(attempt)
	end
	return false, nil
end

function Data.save(c): boolean
	if not Data.available or not c.loaded then
		return false
	end
	local payload = Data.serialize(c)
	for attempt = 1, 3 do
		local ok, err = pcall(function()
			store:SetAsync(key(c.userId), payload, { c.userId })
		end)
		if ok then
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
	c.food = tonumber(d.food) or c.food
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
	c.nextNode = math.max(c.nextNode, tonumber(d.nextNode) or 1)
	for _, ch in d.chambers or {} do
		if Config.CHAMBERS[ch[2]] then
			Colony.addChamber(c, ch[2], o + Vector3.new(ch[3], ch[4], ch[5]), ch[6], ch[1])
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
	local spawnList = { { "Worker", counts.W or 0 }, { "Scout", counts.S or 0 }, { "Soldier", counts.D or 0 } }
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
	Colony.recalc(c)
	c.food = math.min(c.food, c.foodCap)
	c.dirty = true
end

return Data
