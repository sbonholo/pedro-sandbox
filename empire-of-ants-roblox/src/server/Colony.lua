-- Colony: one colony per player. Owns the tunnel graph, chambers, brood
-- (eggs -> larvae -> pupae), food store, upgrades and the objective chain.
local Players = game:GetService("Players")

local Colony = {}
local G, Config, Soil

local colonies = {} -- [userId] = colony
Colony.colonies = colonies

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

local BROOD_LOOK = {
	Egg = { size = Vector3.new(0.95, 0.68, 0.68), color = Color3.fromRGB(246, 242, 228) },
	Larva = { size = Vector3.new(1.75, 1.05, 1.05), color = Color3.fromRGB(242, 232, 204) },
	Pupa = { size = Vector3.new(2.35, 1.2, 1.2), color = Color3.fromRGB(212, 184, 138) },
}
Colony.BROOD_FLAGS = { Egg = 6, Larva = 7, Pupa = 8 }

local OBJECTIVES = {
	{ text = "Walk to a good spot in your patch and hold F to start digging", done = function(c) return Colony.entranceCount(c) > 0 end },
	{ text = "Keep holding F and aim down. Dig 20 deep", done = function(c) return c.maxDepth >= 20 end },
	{ text = "Press R for Chamber size, dig out a big room, then press E inside it and pick Queen Chamber", done = function(c) return Colony.findChamber(c, "Queen") ~= nil end },
	{ text = "Stand in your Queen Chamber and press E to lay 3 eggs", done = function(c) return c.eggsLaid >= 3 end },
	{ text = "Wait for your first workers to hatch (egg, larva, pupa, ant)", done = function(c) return Colony.population(c) >= 1 end },
	{ text = "Dig another room and make it a Nursery", done = function(c) return Colony.findChamber(c, "Nursery") ~= nil end },
	{ text = "Dig a Food Storage room so workers can stock food", done = function(c) return Colony.findChamber(c, "Food") ~= nil end },
	{ text = "Grow to 5 ants to unlock Scouts (Tab to choose eggs)", done = function(c) return Colony.population(c) >= 5 end },
	{ text = "Dig a Worker Chamber for more room", done = function(c) return Colony.findChamber(c, "Worker") ~= nil end },
	{ text = "Grow to 12 ants to unlock Soldiers and upgrades", done = function(c) return Colony.population(c) >= 12 end },
	{ text = "Grow to 25 ants", done = function(c) return Colony.population(c) >= 25 end },
	{ text = "Grow to 50 ants and rule the forest floor", done = function(c) return Colony.population(c) >= 50 end },
	{ text = "Grow to 100 ants", done = function(c) return Colony.population(c) >= 100 end },
	{ text = "Raise a princess and send her on the mating flight (Q in the Queen Chamber)", done = function(c) return (c.legacy or 0) >= 1 end },
	{ text = "Welcome a young queen into your colony during a mating flight", done = function(c) return (c.counts.Queen or 0) >= 1 end },
	{ text = "Conquer a rival ant colony (Tab, Rivals, Conquer)", done = function(c) return (c.conquests or 0) >= 1 end },
	{ text = "Steal 30 food from a rival nest (Tab, Rivals, Steal food)", done = function(c) return (c.stolenTotal or 0) >= 30 end },
	{ text = "Make a rival colony your ally (Tab, Rivals, Make allies)", done = function(c)
		for _ in c.allies or {} do
			return true
		end
		return false
	end },
	{ text = "Raise a super soldier (Tab, Eggs)", done = function(c) return (c.counts.SuperSoldier or 0) >= 1 end },
	{ text = "Keep growing your empire!", done = function() return false end },
}
Colony.OBJECTIVE_COUNT = #OBJECTIVES

function Colony.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
end

-- ---------------------------------------------------------------- create
function Colony.new(player: Player, plotIndex: number)
	local p = Config.PLOTS[plotIndex]
	local origin = Vector3.new(p.X, Soil.surfaceHeight(p.X, p.Z), p.Z)
	local folder = Instance.new("Folder")
	folder.Name = "Colony_" .. player.UserId
	folder.Parent = workspace:WaitForChild("Colonies")
	local c = {
		owner = player,
		userId = player.UserId,
		plot = plotIndex,
		origin = origin,
		folder = folder,
		species = "Garden",
		food = Config.BASE.StartFood,
		foodCap = Config.BASE.FoodCap,
		housing = Config.BASE.Housing,
		broodCap = Config.BASE.Brood,
		nodes = {},
		nextNode = 1,
		chambers = {},
		nextChamber = 1,
		brood = {},
		nextBrood = 1,
		ants = {},
		counts = { Worker = 0, Scout = 0, Soldier = 0, SuperSoldier = 0, Princess = 0, Queen = 0 },
		allies = {}, -- [rival site index] = true
		boostUntil = 0, -- Egg Boost (os.time)
		stolenTotal = 0,
		dangerSpots = {},
		-- lifetime numbers for Tab > Stats and achievements
		stats = { born = 0, food = 0, rooms = 0, kills = 0, princesses = 0, discoveries = 0, storms = 0, time = 0 },
		achievements = {}, -- [id] = true
		journal = {}, -- [discovery kind] = times found
		deposits = {}, -- food piles found underground
		nextCaste = "Worker",
		soldierCmd = "Entrance",
		upgrades = { Digging = 0, Brood = 0, Foraging = 0, Armor = 0, Jaws = 0, Carry = 0, QueenHealth = 0, QueenBite = 0, QueenSpeed = 0, Fertility = 0 },
		excavated = 0,
		legacy = 0,
		conquests = 0,
		autoBuild = true,
		project = nil,
		level = 1,
		objective = 1,
		eggsLaid = 0,
		maxDepth = 0,
		known = {},
		layReadyAt = 0,
		dirty = true,
		lastSent = 0,
		loaded = false,
		tutorial = 1, -- tutorial step (11 = done, -1 = skipped)
		regions = { Woodland = true }, -- forest regions this colony has discovered
		tutRewarded = 0, -- last tutorial step that paid its reward
		receipts = {}, -- Robux purchase ids already granted (never twice)
		settings = nil, -- the player's graphics / camera / sound choices
	}
	colonies[player.UserId] = c
	return c
end

function Colony.get(player: Player)
	return colonies[player.UserId]
end

function Colony.population(c): number
	return c.counts.Worker + c.counts.Scout + c.counts.Soldier + (c.counts.SuperSoldier or 0) + (c.counts.Princess or 0)
end

function Colony.broodCount(c): number
	return #c.brood
end

-- ---------------------------------------------------------------- graph
function Colony.addNode(c, pos: Vector3, r: number, entrance: boolean?, linkTo: number?, forceId: number?)
	local id = forceId or c.nextNode
	c.nextNode = math.max(c.nextNode, id + 1)
	local n = { id = id, pos = pos, r = r, links = {}, entrance = entrance or false }
	c.nodes[id] = n
	if linkTo and c.nodes[linkTo] then
		n.links[linkTo] = true
		c.nodes[linkTo].links[id] = true
	end
	c.graphVer = (c.graphVer or 0) + 1
	if not forceId then
		for oid, o in c.nodes do
			if oid ~= id and not n.links[oid] and not (o.entrance and entrance) then
				if (o.pos - pos).Magnitude < (o.r + r) * 0.7 then
					n.links[oid] = true
					o.links[id] = true
				end
			end
		end
	end
	c.dirty = true
	return n
end

function Colony.link(c, a: number, b: number)
	if c.nodes[a] and c.nodes[b] and a ~= b then
		c.nodes[a].links[b] = true
		c.nodes[b].links[a] = true
		c.graphVer = (c.graphVer or 0) + 1
	end
end

function Colony.nearestNode(c, pos: Vector3, maxDist: number?)
	local best, bd = nil, maxDist or math.huge
	for _, n in c.nodes do
		local d = (n.pos - pos).Magnitude
		if d < bd then
			best, bd = n, d
		end
	end
	return best
end

function Colony.invalidateFloors(c, pos: Vector3, radius: number)
	for _, n in c.nodes do
		if not n.entrance and (n.pos - pos).Magnitude < radius + n.r + 2 then
			n.floor = nil
		end
	end
end

function Colony.floor(c, id: number): Vector3
	local n = c.nodes[id]
	if not n then
		return c.origin
	end
	if n.floor then
		return n.floor
	end
	if n.entrance then
		n.floor = Vector3.new(n.pos.X, Soil.surfaceHeight(n.pos.X, n.pos.Z) - 0.4, n.pos.Z)
	else
		local hit = workspace:Raycast(n.pos + Vector3.new(0, 1, 0), Vector3.new(0, -(n.r + 10), 0), terrainOnly)
		n.floor = hit and hit.Position or (n.pos - Vector3.new(0, n.r * 0.8, 0))
	end
	return n.floor
end

-- the queen filled soil back in: forget the tunnel pieces that are gone
function Colony.removeNodesIn(c, pos: Vector3, radius: number): number
	local chamberNodes = {}
	for _, ch in c.chambers do
		chamberNodes[ch.node] = true
	end
	local removed, count = {}, 0
	for id, n in c.nodes do
		if not chamberNodes[id] and (n.pos - pos).Magnitude <= radius then
			removed[id] = true
			count += 1
		end
	end
	if count == 0 then
		return 0
	end
	for id in removed do
		local n = c.nodes[id]
		for other in n.links do
			local o = c.nodes[other]
			if o then
				o.links[id] = nil
			end
		end
		c.nodes[id] = nil
		if c.mounds then
			c.mounds[id] = nil
		end
	end
	c.graphVer = (c.graphVer or 0) + 1
	G.Ants.onNodesRemoved(c, removed)
	c.dirty = true
	return count
end

-- breadth-first search over the tunnel graph
function Colony.path(c, a: number, b: number)
	if a == b then
		return { a }
	end
	if not c.nodes[a] or not c.nodes[b] then
		return nil
	end
	local prev = { [a] = a }
	local queue = { a }
	local head = 1
	while head <= #queue do
		local id = queue[head]
		head += 1
		for nb in c.nodes[id].links do
			if not prev[nb] and c.nodes[nb] then
				prev[nb] = id
				if nb == b then
					local out = { b }
					local cur = b
					while cur ~= a do
						cur = prev[cur]
						table.insert(out, 1, cur)
					end
					return out
				end
				table.insert(queue, nb)
			end
		end
	end
	return nil
end

function Colony.entranceCount(c): number
	local n = 0
	for _, node in c.nodes do
		if node.entrance then
			n += 1
		end
	end
	return n
end

-- nearest hole to pos that is joined to the tunnels at fromNode (default: the
-- Queen Chamber), so ants never pick a lonely half-dug hole as their way in
function Colony.nearestEntrance(c, pos: Vector3, fromNode: number?)
	local list = {}
	for _, n in c.nodes do
		if n.entrance then
			table.insert(list, { n = n, d = (Vector3.new(n.pos.X, 0, n.pos.Z) - Vector3.new(pos.X, 0, pos.Z)).Magnitude })
		end
	end
	if #list == 0 then
		return nil
	end
	table.sort(list, function(a, b)
		return a.d < b.d
	end)
	local root = fromNode
	if not (root and c.nodes[root]) then
		local qc = Colony.findChamber(c, "Queen")
		root = qc and qc.node
	end
	if root and c.nodes[root] and #list > 1 then
		-- joined-up pieces of the tunnel graph, worked out once per change
		-- (a path search for every call made big colonies lag)
		local comp = Colony.components(c)
		for _, e in list do
			if comp[e.n.id] == comp[root] then
				return e.n
			end
		end
	end
	return list[1].n
end

-- which connected piece of the tunnel graph each node belongs to (cached)
function Colony.components(c)
	if c.compCache and c.compVer == (c.graphVer or 0) then
		return c.compCache
	end
	local comp, label = {}, 0
	for id in c.nodes do
		if not comp[id] then
			label += 1
			comp[id] = label
			local stack = { id }
			while #stack > 0 do
				local cur = table.remove(stack)
				local n = c.nodes[cur]
				if n then
					for nb in n.links do
						if not comp[nb] and c.nodes[nb] then
							comp[nb] = label
							table.insert(stack, nb)
						end
					end
				end
			end
		end
	end
	c.compCache, c.compVer = comp, (c.graphVer or 0)
	return comp
end

function Colony.randomNode(c, rng: Random)
	local ids = {}
	for id, n in c.nodes do
		if not n.entrance then
			table.insert(ids, id)
		end
	end
	if #ids == 0 then
		return nil
	end
	return c.nodes[ids[rng:NextInteger(1, #ids)]]
end

-- share of open space in a ball (used to check a room is big enough)
function Colony.airFraction(center: Vector3, radius: number): number
	local region = Region3.new(center - Vector3.one * radius, center + Vector3.one * radius):ExpandToGrid(4)
	local _, occ = workspace.Terrain:ReadVoxels(region, 4)
	local size = occ.Size
	local minP = region.CFrame.Position - region.Size / 2
	local air, total = 0, 0
	for ix = 1, size.X do
		for iy = 1, size.Y do
			for iz = 1, size.Z do
				local p = minP + Vector3.new(ix - 0.5, iy - 0.5, iz - 0.5) * 4
				if (p - center).Magnitude <= radius then
					total += 1
					if occ[ix][iy][iz] < 0.5 then
						air += 1
					end
				end
			end
		end
	end
	return total > 0 and air / total or 0
end

-- ---------------------------------------------------------------- chambers
function Colony.findChamber(c, ctype: string)
	for _, ch in c.chambers do
		if ch.type == ctype then
			return ch
		end
	end
	return nil
end

function Colony.chambersOf(c, ctype: string)
	local out = {}
	for _, ch in c.chambers do
		if ch.type == ctype then
			table.insert(out, ch)
		end
	end
	return out
end

function Colony.chamberAt(c, pos: Vector3)
	for _, ch in c.chambers do
		if (ch.center - pos).Magnitude < 13 then
			return ch
		end
	end
	return nil
end

function Colony.recalc(c)
	local housing, brood, foodCap = Config.BASE.Housing, Config.BASE.Brood, Config.BASE.FoodCap
	for _, ch in c.chambers do
		local d = Config.CHAMBERS[ch.type]
		housing += d.Housing or 0
		brood += d.Brood or 0
		foodCap += d.FoodCap or 0
	end
	-- honeypot ants store much more food
	foodCap = math.floor(foodCap * ((Config.SPECIES[c.species] or Config.SPECIES.Garden).Storage or 1))
	c.housing, c.broodCap, c.foodCap = housing, brood, foodCap
	c.hasHealing = Colony.findChamber(c, "Healing") ~= nil
	c.hasRoyal = Colony.findChamber(c, "RoyalNursery") ~= nil
	c.mushrooms = #Colony.chambersOf(c, "Mushroom")
	c.food = math.min(c.food, foodCap)
end

local function chamberFloor(center: Vector3): Vector3
	local hit = workspace:Raycast(center + Vector3.new(0, 1, 0), Vector3.new(0, -20, 0), terrainOnly)
	return hit and hit.Position or (center - Vector3.new(0, 4, 0))
end

function Colony.buildChamberVisual(c, ch)
	local def = Config.CHAMBERS[ch.type]
	local holder = Instance.new("Part")
	holder.Name = "Chamber_" .. ch.type
	holder.Anchored = true
	holder.CanCollide = false
	holder.CanQuery = false
	holder.CanTouch = false
	holder.Transparency = 1
	holder.Size = Vector3.new(1, 1, 1)
	holder.Position = ch.center + Vector3.new(0, 2, 0)
	local light = Instance.new("PointLight")
	light.Color = def.Light
	light.Brightness = 0.7
	light.Range = 24
	light.Shadows = ch.type == "Queen" -- shadows only in the Queen Chamber (dozens of shadow lights are slow)
	light.Parent = holder
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(160, 26)
	bb.StudsOffset = Vector3.new(0, 3, 0)
	bb.MaxDistance = 45
	bb.LightInfluence = 0
	bb.AlwaysOnTop = false
	local tl = Instance.new("TextLabel")
	tl.BackgroundTransparency = 1
	tl.Size = UDim2.fromScale(1, 1)
	tl.Text = def.Display
	tl.TextColor3 = Color3.fromRGB(255, 236, 200)
	tl.TextTransparency = 0.25
	tl.TextStrokeTransparency = 0.6
	tl.FontFace = Font.fromEnum(Enum.Font.BuilderSansBold)
	tl.TextScaled = true
	tl.Parent = bb
	bb.Parent = holder
	Colony.decorateChamber(ch, holder)
	holder.Parent = c.folder
	ch.visual = holder
	local theme = c.store and c.store.eq.theme
	if theme and G.Shop.has(c, "LightThemes") then
		light.Color = G.Shop.themeColor(theme) or light.Color
	end
end

-- special rooms look different: mushrooms, glowing moss, a golden cradle
local DECOR_RNG = Random.new()
local function decor(holder: Instance, props)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in props do
		p[k] = v
	end
	p.Parent = holder
	return p
end

function Colony.decorateChamber(ch, holder: Instance)
	local floor = ch.floor
	local rng = DECOR_RNG
	if ch.type == "Mushroom" then
		for _ = 1, 9 do
			local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(1.5, 6)
			local base = floor + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			local h = rng:NextNumber(0.8, 2.2)
			decor(holder, { Size = Vector3.new(0.35, h, 0.35), CFrame = CFrame.new(base + Vector3.new(0, h / 2, 0)), Material = Enum.Material.SmoothPlastic, Color = Color3.fromRGB(236, 228, 206) })
			local capR = rng:NextNumber(0.9, 1.8)
			decor(holder, { Shape = Enum.PartType.Ball, Size = Vector3.new(capR * 1.6, capR * 0.7, capR * 1.6), CFrame = CFrame.new(base + Vector3.new(0, h, 0)), Material = Enum.Material.SmoothPlastic, Color = Color3.fromRGB(236, 226, 200):Lerp(Color3.fromRGB(196, 168, 120), rng:NextNumber()) })
		end
		decor(holder, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.3, 12, 12), CFrame = CFrame.new(floor + Vector3.new(0, 0.1, 0)) * CFrame.Angles(0, 0, math.rad(90)), Material = Enum.Material.Grass, Color = Color3.fromRGB(96, 110, 70) })
	elseif ch.type == "Healing" then
		for _ = 1, 7 do
			local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(1, 6)
			decor(holder, { Shape = Enum.PartType.Ball, Size = Vector3.new(2.2, 0.6, 2.2) * rng:NextNumber(0.7, 1.3), CFrame = CFrame.new(floor + Vector3.new(math.cos(a) * d, 0.15, math.sin(a) * d)), Material = Enum.Material.Neon, Color = Color3.fromRGB(110, 190, 170), Transparency = 0.35 })
		end
	elseif ch.type == "RoyalNursery" then
		decor(holder, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.6, 9, 9), CFrame = CFrame.new(floor + Vector3.new(0, 0.3, 0)) * CFrame.Angles(0, 0, math.rad(90)), Material = Enum.Material.Fabric, Color = Color3.fromRGB(150, 40, 60) })
		for i = 1, 8 do
			local a = i / 8 * math.pi * 2
			decor(holder, { Size = Vector3.new(0.5, 1.6, 0.5), CFrame = CFrame.new(floor + Vector3.new(math.cos(a) * 4.8, 0.8, math.sin(a) * 4.8)), Material = Enum.Material.Foil, Color = Color3.fromRGB(230, 180, 70) })
		end
	end
end

function Colony.addChamber(c, ctype: string, center: Vector3, nodeId: number, forceId: number?)
	local id = forceId or c.nextChamber
	c.nextChamber = math.max(c.nextChamber, id + 1)
	local ch = { id = id, type = ctype, center = center, node = nodeId, floor = chamberFloor(center) }
	Colony.buildChamberVisual(c, ch)
	c.chambers[id] = ch
	if not forceId then
		c.stats.rooms += 1
	end
	Colony.recalc(c)
	c.dirty = true
	return ch
end

function Colony.designate(c, player: Player, ctype: string)
	local def = Config.CHAMBERS[ctype]
	if not def then
		return
	end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local p = root.Position
	if Soil.surfaceHeight(p.X, p.Z) - p.Y < Config.CHAMBER_MIN_DEPTH then
		return G.toast(player, "Chambers must be underground. Dig deeper first.", "warn")
	end
	if not G.Digging.inPlot(c, p) then
		return G.toast(player, "This is outside your colony's land.", "warn")
	end
	if #Colony.chambersOf(c, ctype) >= def.Max then
		return G.toast(player, "You already have the most " .. def.Display .. " rooms allowed.", "warn")
	end
	local center = p + Vector3.new(0, 3, 0)
	for _, ch in c.chambers do
		if (ch.center - center).Magnitude < Config.CHAMBER_MIN_SPACING then
			return G.toast(player, "This room is already your " .. Config.CHAMBERS[ch.type].Display .. ". Dig a new room further away.", "warn")
		end
	end
	if Colony.airFraction(center, Config.CHAMBER_CHECK_RADIUS) < Config.CHAMBER_MIN_AIR then
		return G.toast(player, "Room too small. Press R for Chamber size and dig it bigger.", "warn")
	end
	local node = Colony.nearestNode(c, center, 6)
	if not node then
		local near = Colony.nearestNode(c, center, 24)
		node = Colony.addNode(c, center, 9, false, near and near.id)
	end
	Colony.addChamber(c, ctype, center, node.id)
	G.toast(player, def.Display .. " built! " .. def.Desc, "good")
	Colony.checkObjectives(c)
end

-- ---------------------------------------------------------------- brood
local function broodPart(c, b)
	local look = BROOD_LOOK[b.stage]
	local p = b.part
	if not p then
		p = Instance.new("Part")
		p.Name = "Brood"
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Material = Enum.Material.SmoothPlastic
		p.Reflectance = 0.05
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
		p.Parent = c.folder
		b.part = p
	end
	local mult = b.caste == "Soldier" and 1.3 or b.caste == "SuperSoldier" and 1.65 or b.caste == "Princess" and 1.7 or 1
	p.Size = look.size * mult
	p.Color = look.color
	p.Material = Enum.Material.SmoothPlastic
	local egg = b.stage == "Egg" and G.Shop.eggLook(c)
	if egg then
		p.Color = egg.Color
		p.Material = egg.Material
	end
	return p
end

-- repaint one brood piece (egg colors changed)
function Colony.refreshBrood(c, b)
	broodPart(c, b)
end

local function broodSlotPos(c, ch, slot: number): Vector3
	local a = slot * 2.39996
	local r = 1.0 + math.sqrt(slot) * 1.15
	local off = Vector3.new(math.cos(a) * r, 0, math.sin(a) * r)
	local hit = workspace:Raycast(ch.center + off + Vector3.new(0, 2, 0), Vector3.new(0, -24, 0), terrainOnly)
	return hit and hit.Position or (ch.floor + off)
end

function Colony.placeBrood(c, b, ch)
	b.chamber = ch.id
	local slot = 0
	for _, o in c.brood do
		if o ~= b and o.chamber == ch.id and not o.carrier then
			slot += 1
		end
	end
	local p = broodPart(c, b)
	local pos = broodSlotPos(c, ch, slot)
	p.CFrame = CFrame.new(pos + Vector3.new(0, p.Size.Y / 2, 0)) * CFrame.Angles(0, slot * 1.3, 0)
	p.Transparency = 0
end

function Colony.layEgg(c, player: Player)
	local qc = Colony.findChamber(c, "Queen")
	if not qc then
		return G.toast(player, "Make a Queen Chamber first: dig a big room and press E inside it.", "warn")
	end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	if (root.Position - qc.center).Magnitude > 16 then
		return G.toast(player, "Go to your Queen Chamber to lay eggs.", "warn")
	end
	local now = os.clock()
	if now < c.layReadyAt then
		return
	end
	local caste = c.nextCaste
	local cdef = Config.CASTES[caste]
	if not cdef or c.level < cdef.Level then
		caste = "Worker"
		cdef = Config.CASTES.Worker
	end
	if cdef.Pass and not G.Shop.owns(player, cdef.Pass) then
		return G.toast(player, cdef.Display .. "s need the " .. Config.SHOP[cdef.Pass].Display .. " pass (Tab > Shop).", "warn")
	end
	if #c.brood >= c.broodCap then
		return G.toast(player, "Brood is full (" .. c.broodCap .. "). Dig a Nursery for more room.", "warn")
	end
	if Colony.population(c) + #c.brood >= c.housing then
		return G.toast(player, "No room for more ants. Dig a Worker Chamber or Expansion.", "warn")
	end
	if c.food < cdef.EggCost then
		return G.toast(player, "Not enough food. A " .. cdef.Display .. " egg needs " .. cdef.EggCost .. " food.", "warn")
	end
	c.food -= cdef.EggCost
	c.layReadyAt = now + Config.BROOD.LayCooldown / (1 + 0.25 * (c.upgrades.Fertility or 0))
	local b = { id = c.nextBrood, caste = caste, stage = "Egg", t = 0 }
	c.nextBrood += 1
	table.insert(c.brood, b)
	Colony.placeBrood(c, b, qc)
	c.eggsLaid += 1
	char:SetAttribute("LayingUntil", workspace:GetServerTimeNow() + 1.3)
	c.dirty = true
	Colony.checkObjectives(c)
end

function Colony.removeBrood(c, b)
	local i = table.find(c.brood, b)
	if i then
		table.remove(c.brood, i)
	end
	if b.part then
		b.part:Destroy()
		b.part = nil
	end
	c.dirty = true
end

function Colony.setBroodStage(c, b, stage: string)
	b.stage = stage
	b.t = 0
	if b.part then
		local pos = b.part.Position - Vector3.new(0, b.part.Size.Y / 2, 0)
		broodPart(c, b)
		b.part.CFrame = CFrame.new(pos + Vector3.new(0, b.part.Size.Y / 2, 0)) * b.part.CFrame.Rotation
	end
	c.dirty = true
end

-- brood that should be carried from the queen chamber to a nursery with space
function Colony.broodNeedingMove(c)
	local nurseries = Colony.chambersOf(c, "Nursery")
	if #nurseries == 0 then
		return nil
	end
	for _, b in c.brood do
		if not b.carrier and not b.reserved then
			local ch = c.chambers[b.chamber]
			if ch and ch.type ~= "Nursery" then
				return b, nurseries[math.random(1, #nurseries)]
			end
		end
	end
	return nil
end

function Colony.tickBrood(c, dt: number)
	local boosted = os.time() < (c.boostUntil or 0)
	local mult = (1 + 0.2 * c.upgrades.Brood) * ((Config.SPECIES[c.species] or Config.SPECIES.Garden).Brood or 1) * (boosted and 2 or 1) * G.Weather.brood()
	-- mushroom gardens make food all the time
	if (c.mushrooms or 0) > 0 then
		Colony.addFood(c, c.mushrooms * Config.CHAMBERS.Mushroom.FoodPerMin / 60 * dt)
	end
	-- claustral founding: until the first workers hatch, the queen feeds the
	-- larvae from her own body reserves, so a new colony can never starve
	local founding = Colony.population(c) == 0
	if founding and c.food < 8 then
		c.food = math.min(c.foodCap, c.food + 0.25 * dt)
	end
	-- helper queens lay eggs by themselves
	local helpers = c.counts.Queen or 0
	local qc = helpers > 0 and Colony.findChamber(c, "Queen")
	if qc then
		c.helperLayT = (c.helperLayT or 0) + dt * helpers * (1 + 0.25 * (c.upgrades.Fertility or 0))
		local every = Config.FLIGHT.HelperLayEvery
		if c.helperLayT >= every then
			c.helperLayT = 0
			local caste = c.nextCaste
			if caste == "Princess" or not Config.CASTES[caste] or c.level < Config.CASTES[caste].Level then
				caste = "Worker"
			end
			if Config.CASTES[caste].Pass and not G.Shop.owns(c.owner, Config.CASTES[caste].Pass) then
				caste = "Worker"
			end
			local cdef = Config.CASTES[caste]
			if #c.brood < c.broodCap and Colony.population(c) + #c.brood < c.housing and c.food >= cdef.EggCost + Config.FLIGHT.HelperFoodReserve then
				c.food -= cdef.EggCost
				local b = { id = c.nextBrood, caste = caste, stage = "Egg", t = 0 }
				c.nextBrood += 1
				table.insert(c.brood, b)
				Colony.placeBrood(c, b, qc)
				c.eggsLaid += 1
				c.dirty = true
			end
		end
	end
	for i = #c.brood, 1, -1 do
		local b = c.brood[i]
		local cdef = Config.CASTES[b.caste]
		local mult = mult
		if c.hasRoyal and (b.caste == "Princess" or b.caste == "SuperSoldier") then
			mult *= Config.ROYAL_BROOD_BOOST
		end
		if b.stage == "Egg" then
			b.t += dt * mult
			if b.t >= Config.BROOD.EggTime then
				Colony.setBroodStage(c, b, "Larva")
			end
		elseif b.stage == "Larva" then
			local need = founding and 0 or cdef.LarvaFood / Config.BROOD.LarvaTime * dt * mult
			if c.food >= need then
				c.food -= need
				b.t += dt * mult
				b.hungry = false
			else
				if not b.hungry then
					G.toast(c.owner, "Your larvae are hungry! Workers need to bring food.", "warn")
				end
				b.hungry = true
			end
			if b.t >= Config.BROOD.LarvaTime then
				Colony.setBroodStage(c, b, "Pupa")
			end
		elseif b.stage == "Pupa" then
			b.t = math.min(b.t + dt * mult, Config.BROOD.PupaTime)
			if b.t >= Config.BROOD.PupaTime and not b.carrier then
				local ch = c.chambers[b.chamber]
				local at = b.part and b.part.Position or (ch and ch.floor) or c.origin
				local nodeId = ch and ch.node or nil
				Colony.removeBrood(c, b)
				G.Ants.spawn(c, b.caste, at, nodeId)
				c.stats.born += 1
				if Colony.population(c) == 1 then
					G.toast(c.owner, "Your first worker hatched! She will look for food.", "good")
				end
				Colony.checkObjectives(c)
			end
		end
	end
end

-- ---------------------------------------------------------------- food, levels, upgrades
function Colony.addFood(c, amount: number)
	if amount > 0 then
		c.stats.food += math.min(amount, math.max(0, c.foodCap - c.food))
	end
	c.food = math.clamp(c.food + amount, 0, c.foodCap)
	c.dirty = true
end

function Colony.updateLevel(c)
	local pop = Colony.population(c)
	local lvl = 1
	for i, need in Config.LEVELS do
		if pop >= need then
			lvl = i
		end
	end
	if lvl > c.level then
		c.level = lvl
		local unlocked = {}
		for caste, d in Config.CASTES do
			if d.Level == lvl then
				table.insert(unlocked, d.Display:sub(-1) == "s" and d.Display .. "es" or d.Display .. "s")
			end
		end
		local msg = "Colony level " .. lvl .. "!"
		if #unlocked > 0 then
			msg ..= " Unlocked: " .. table.concat(unlocked, ", ") .. ". Press Q in the Queen Chamber to switch egg type."
		end
		if lvl == 3 then
			msg ..= " Upgrades unlocked."
		end
		G.toast(c.owner, msg, "good")
		c.dirty = true
	end
end

function Colony.buyUpgrade(c, player: Player, key: string)
	local def = Config.UPGRADES[key]
	if not def then
		return
	end
	if c.level < 3 then
		return G.toast(player, "Upgrades unlock at colony level 3 (12 ants).", "warn")
	end
	local lvl = c.upgrades[key]
	local cost = def.Costs[lvl + 1]
	if not cost then
		return G.toast(player, def.Display .. " is fully upgraded.", "info")
	end
	if c.food < cost then
		return G.toast(player, "Not enough food. Need " .. cost .. ".", "warn")
	end
	c.food -= cost
	c.upgrades[key] = lvl + 1
	G.toast(player, def.Display .. " level " .. (lvl + 1) .. "!", "good")
	if G.onUpgrade then
		G.onUpgrade(c, player, key, lvl, lvl + 1)
	end
	c.dirty = true
end

function Colony.checkObjectives(c)
	local changed = false
	-- if the player already did a later goal (for example built the Queen
	-- Chamber before reaching 20 deep), jump past everything up to it
	for i = #OBJECTIVES - 1, c.objective + 1, -1 do
		if OBJECTIVES[i].done(c) then
			c.objective = i
			changed = true
			break
		end
	end
	while c.objective < #OBJECTIVES and OBJECTIVES[c.objective].done(c) do
		c.objective += 1
		changed = true
	end
	if changed then
		if not G.Tutorial.active(c) then -- one guide at a time
			G.toast(c.owner, "New goal: " .. OBJECTIVES[c.objective].text, "goal")
		end
		c.dirty = true
	end
	Colony.updateLevel(c)
end

-- ---------------------------------------------------------------- achievements
function Colony.statValues(c)
	local allies = 0
	for _ in c.allies or {} do
		allies += 1
	end
	local kinds = 0
	for _ in c.journal or {} do
		kinds += 1
	end
	local rooms = 0
	for _ in c.chambers do
		rooms += 1
	end
	return {
		regions = G.Regions.count(c),
		eggs = c.eggsLaid,
		born = c.stats.born,
		pop = Colony.population(c),
		soldiers = c.counts.Soldier,
		supers = c.counts.SuperSoldier or 0,
		princesses = c.stats.princesses,
		queens = c.counts.Queen or 0,
		conquests = c.conquests or 0,
		allies = allies,
		kills = c.stats.kills,
		rooms = rooms,
		depth = c.maxDepth,
		discoveries = c.stats.discoveries,
		findKinds = kinds,
		food = c.stats.food,
		storms = c.stats.storms,
		legacy = c.legacy or 0,
	}
end

function Colony.checkAchievements(c)
	local v = Colony.statValues(c)
	for _, a in Config.ACHIEVEMENTS do
		if not c.achievements[a.id] and (v[a.Stat] or 0) >= a.Need then
			c.achievements[a.id] = true
			Colony.addFood(c, a.Food)
			G.event("achievement", c.origin, a.id)
			G.toast(c.owner, "ACHIEVEMENT: " .. a.Display .. "! " .. a.Desc .. " +" .. a.Food .. " food.", "good")
			c.dirty = true
		end
	end
end

-- ---------------------------------------------------------------- species
function Colony.setSpecies(c, key: string)
	if not Config.SPECIES[key] or c.species == key then
		return
	end
	local old = c.species
	c.species = key
	G.Ants.applySpecies(c, old, key)
	Colony.recalc(c)
	local char = c.owner.Character
	if char then
		G.AntRig.recolor(char, Config.SPECIES[key])
	end
	c.dirty = true
	G.toast(c.owner, "Your ants are now " .. Config.SPECIES[key].Display .. "s! " .. Config.SPECIES[key].Fact, "good")
end

-- ---------------------------------------------------------------- food raids
function Colony.startLoot(c, rc)
	c.lootNest = rc.id
	c.attackNest = nil
	-- the raid clock starts when the ants get there: add the walk to the nest
	local walk = Vector3.new(rc.pos.X - c.origin.X, 0, rc.pos.Z - c.origin.Z).Magnitude
	local speed = Config.CASTES.Worker.Speed * (1 + 0.15 * (c.upgrades.Foraging or 0))
	c.lootUntil = os.clock() + Config.RIVALS.LootTime + walk / speed * 1.4
	c.lootTaken = 0
	c.soldierCmd = "Steal"
	c.dirty = true
end

function Colony.endLoot(c, why: string?)
	if not c.lootNest then
		return
	end
	local taken = math.floor(c.lootTaken or 0)
	c.stolenTotal = (c.stolenTotal or 0) + taken
	c.lootNest = nil
	c.lootTaken = 0
	if c.soldierCmd == "Steal" then
		c.soldierCmd = "Entrance"
	end
	for _, ant in c.ants do
		if ant.task == "Escort" or ant.task == "Loot" then
			ant.task = "Idle"
			ant.path = nil
			ant.wait = 0.3
		end
	end
	c.dirty = true
	G.toast(c.owner, (why and (why .. " ") or "") .. "Raid over: your workers stole " .. taken .. " food.", taken > 0 and "good" or "info")
	Colony.checkObjectives(c)
end

-- ---------------------------------------------------------------- entrances
-- is an entrance plugged (by soil, a cave-in or a growing ant hill)?
function Colony.entranceBlocked(c, e): boolean
	local base = Soil.surfaceHeight(e.pos.X, e.pos.Z)
	local p = Vector3.new(e.pos.X, math.max(e.pos.Y, base) + 1, e.pos.Z)
	local hit = workspace:Raycast(p - Vector3.new(0, 4, 0), Vector3.new(0, 40, 0), terrainOnly)
	return hit ~= nil
end

function Colony.openEntrance(c, e)
	local base = Soil.surfaceHeight(e.pos.X, e.pos.Z)
	local top = base + 30
	local bottom = math.min(e.pos.Y, base) - 4
	workspace.Terrain:FillCylinder(CFrame.new(e.pos.X, (top + bottom) / 2, e.pos.Z), top - bottom, Config.MOUND.HoleRadius, Enum.Material.Air)
	G.fx(Vector3.new(e.pos.X, base, e.pos.Z), Enum.Material.Ground, 3)
end

-- smart: workers notice a blocked way out and dig it open again
function Colony.checkEntrances(c)
	local now = os.clock()
	if now < (c.nextEntranceCheck or 0) then
		return
	end
	c.nextEntranceCheck = now + Config.SMART.EntranceCheckEvery
	for id, n in c.nodes do
		if n.entrance and next(n.links) ~= nil and Colony.entranceBlocked(c, n) then
			if not G.Ants.sendClearer(c, id) then
				-- nobody free: open it anyway so the colony is never trapped
				Colony.openEntrance(c, n)
			end
		end
	end
end

-- ---------------------------------------------------------------- state for the owner's HUD
function Colony.snapshot(c)
	local broodCounts = { Egg = 0, Larva = 0, Pupa = 0, Hungry = 0 }
	for _, b in c.brood do
		broodCounts[b.stage] += 1
		if b.hungry then
			broodCounts.Hungry += 1
		end
	end
	local chambers = {}
	for _, ch in c.chambers do
		table.insert(chambers, { id = ch.id, type = ch.type, pos = ch.center })
	end
	local entrances = {}
	for _, n in c.nodes do
		if n.entrance then
			table.insert(entrances, n.pos)
		end
	end
	local food = {}
	for id in c.known do
		local f = G.Food.get(id)
		if f then
			table.insert(food, { pos = f.pos, kind = f.kind, pieces = f.pieces })
		end
	end
	local nextLevel = Config.LEVELS[c.level + 1]
	return {
		species = Config.SPECIES[c.species].Display,
		level = c.level,
		nextLevelAt = nextLevel,
		population = Colony.population(c),
		counts = c.counts,
		food = math.floor(c.food),
		foodCap = c.foodCap,
		housing = c.housing,
		broodCap = c.broodCap,
		brood = broodCounts,
		chambers = chambers,
		entrances = entrances,
		knownFood = food,
		nextCaste = c.nextCaste,
		soldierCmd = c.soldierCmd,
		upgrades = c.upgrades,
		objective = OBJECTIVES[c.objective].text,
		objectiveIndex = c.objective,
		objectiveCount = #OBJECTIVES,
		plotCenter = c.origin,
		plotRadius = Config.PLOT_RADIUS,
		maxDepth = math.floor(c.maxDepth),
		saving = G.Data.available or G.Data.studio,
		legacy = c.legacy or 0,
		conquests = c.conquests or 0,
		autoBuild = c.autoBuild ~= false,
		project = c.project and { type = c.project.type, progress = G.Builder.progress(c) } or nil,
		joinQueen = c.joinQueen and c.joinQueen.state == "Waiting" and c.joinQueen.pos or nil,
		joinLeft = G.Flight.joinLeft(c),
		flightActive = G.Flight.active(),
		helperQueens = c.counts.Queen or 0,
		moundRadius = math.floor(G.Mound.target(c)),
		speciesKey = c.species,
		speciesSpeed = 1 + (((Config.SPECIES[c.species] or Config.SPECIES.Garden).Speed or 1) - 1) * 0.6,
		free = G.Shop.isFree(c.owner),
		passes = G.Shop.passesFor(c.owner),
		store = G.Shop.clientState(c),
		boostLeft = math.max(0, (c.boostUntil or 0) - os.time()),
		rivals = G.Rivals.listFor(c),
		loot = c.lootNest and { id = c.lootNest, taken = math.floor(c.lootTaken or 0), left = math.max(0, math.floor((c.lootUntil or 0) - os.clock())) } or nil,
		attackNest = c.attackNest,
		orderQueue = c.orderQueue and #c.orderQueue or 0,
		projectOrdered = c.project and c.project.ordered or false,
		stats = c.stats,
		statValues = Colony.statValues(c),
		achievements = c.achievements,
		journal = c.journal,
		deposits = c.deposits and #c.deposits or 0,
		excavated = c.excavated or 0,
		tutorial = G.Tutorial.snapshot(c),
		regions = G.Regions.snapshot(c),
		settings = c.settings,
	}
end

function Colony.flush(c, force: boolean?)
	if not c.dirty and not force then
		return
	end
	local now = os.clock()
	if not force and now - c.lastSent < 0.35 then
		return
	end
	c.dirty = false
	c.lastSent = now
	if c.owner.Parent then
		G.Net.get("ColonyState"):FireClient(c.owner, Colony.snapshot(c))
	end
end

-- ---------------------------------------------------------------- remove (player left)
function Colony.destroy(c)
	colonies[c.userId] = nil
	G.Ants.removeColony(c)
	G.Raiders.removeColony(c)
	G.Rivals.removeColony(c)
	G.Flight.removeColony(c)
	for _, b in c.brood do
		if b.part then
			b.part:Destroy()
		end
	end
	c.folder:Destroy()
	-- give the soil back so the next colony gets a fresh patch
	local i = 0
	for _, n in c.nodes do
		Soil.refillBall(workspace.Terrain, n.pos, n.r)
		i += 1
		if i % 25 == 0 then
			task.wait()
		end
	end
end

return Colony
