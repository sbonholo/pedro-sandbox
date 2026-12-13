-- Ants: server simulation of every worker, scout and soldier.
-- Ants are data, not physics objects: they walk the tunnel graph underground
-- and sampled ground lines on the surface. Clients get packed snapshots and
-- draw/animate the ants themselves (distance-based detail).
local Players = game:GetService("Players")

local Ants = {}
local G, Config, Soil, Colony, Food

local all = {} -- [id] = ant
local nextId = 1
local rng = Random.new()


local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Ants.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
	Food = g.Food
end

-- the colony's species stats (speed, bite, health, digging, breeding, carrying)
local function sp(c)
	return Config.SPECIES[c.species] or Config.SPECIES.Garden
end
Ants.speciesOf = sp

local function maxHpOf(c, caste: string): number
	return Config.CASTES[caste].HP * (1 + 0.25 * (c.upgrades.Armor or 0)) * (sp(c).HP or 1)
end
Ants.maxHpOf = maxHpOf

local Forest = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Forest"))

local function groundAt(x: number, z: number): Vector3
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 25, z), Vector3.new(0, -60, 0), terrainOnly)
	return hit and hit.Position or Vector3.new(x, y0, z)
end

local function speedOf(ant): number
	local boost = (ant.fleeT and ant.fleeT > 0) and 1.4 or 1
	-- weather (rain, cold, puddles) only slows ants walking outside
	local sky = ant.node and 1 or G.Weather.speedAt(ant.pos)
	return ant.cfg.Speed * (1 + 0.15 * ant.colony.upgrades.Foraging) * boost * (sp(ant.colony).Speed or 1) * sky
end

-- ---------------------------------------------------------------- spawn / remove
function Ants.spawn(c, caste: string, pos: Vector3, nodeId: number?)
	local id = nextId
	repeat
		nextId = nextId % 39999 + 1 -- ids above 40000 belong to other creatures
	until not all[nextId]
	local ant = {
		id = id,
		colony = c,
		caste = caste,
		cfg = Config.CASTES[caste],
		pos = pos,
		node = nodeId,
		yaw = rng:NextNumber(-math.pi, math.pi),
		task = "Idle",
		carry = 0,
		wait = rng:NextNumber(0.5, 2),
		pi = 1,
		scanT = 0,
		hp = maxHpOf(c, caste),
	}
	ant.maxHp = ant.hp
	all[id] = ant
	table.insert(c.ants, ant)
	c.counts[caste] = (c.counts[caste] or 0) + 1
	c.dirty = true
	return ant
end

-- an ant dies (bitten by a raider)
function Ants.kill(ant, killer: string?)
	local c = ant.colony
	if not all[ant.id] then
		return
	end
	all[ant.id] = nil
	ant.dead = true
	local i = table.find(c.ants, ant)
	if i then
		table.remove(c.ants, i)
	end
	c.counts[ant.caste] = math.max(0, (c.counts[ant.caste] or 1) - 1)
	local b = ant.brood
	if b and table.find(c.brood, b) then
		b.carrier = nil
		b.reserved = nil
		local ch = c.chambers[b.chamber] or Colony.findChamber(c, "Nursery") or Colony.findChamber(c, "Queen")
		if ch then
			Colony.placeBrood(c, b, ch)
		end
	end
	c.dirty = true
	G.event("death", ant.pos, ant.caste)
	local now = os.clock()
	-- nestmates remember where one of them was killed and avoid it for a while
	if not ant.node then
		c.dangerSpots = c.dangerSpots or {}
		table.insert(c.dangerSpots, { pos = ant.pos, untilT = now + Config.SMART.DangerMemory })
		if #c.dangerSpots > 12 then
			table.remove(c.dangerSpots, 1)
		end
	end
	if ant.caste == "Queen" then
		G.toast(c.owner, "A helper queen was killed" .. (killer and (" by a " .. killer) or "") .. "!", "warn")
	elseif now - (c.lastDeathToast or 0) > 6 then
		c.lastDeathToast = now
		G.toast(c.owner, "A " .. ant.cfg.Display:lower() .. " was killed" .. (killer and (" by a " .. killer) or "") .. ".", "warn")
	end
end

-- an ant leaves the colony for good without dying (a princess flying away)
function Ants.retire(ant)
	local c = ant.colony
	if not all[ant.id] then
		return
	end
	all[ant.id] = nil
	ant.dead = true
	local i = table.find(c.ants, ant)
	if i then
		table.remove(c.ants, i)
	end
	c.counts[ant.caste] = math.max(0, (c.counts[ant.caste] or 1) - 1)
	c.dirty = true
end

-- Tough Shells upgrade: give every living ant the extra health right away
function Ants.applyArmor(c, oldLevel: number, newLevel: number)
	local k = (1 + 0.25 * newLevel) / (1 + 0.25 * oldLevel)
	for _, ant in c.ants do
		ant.hp *= k
		ant.maxHp = (ant.maxHp or ant.hp) * k
	end
end

-- the colony switched species: health follows the new species
function Ants.applySpecies(c, oldKey: string, newKey: string)
	local old = Config.SPECIES[oldKey] or Config.SPECIES.Garden
	local new = Config.SPECIES[newKey] or Config.SPECIES.Garden
	local k = (new.HP or 1) / (old.HP or 1)
	for _, ant in c.ants do
		ant.hp *= k
		ant.maxHp = (ant.maxHp or ant.hp) * k
	end
end

local function inDanger(c, pos: Vector3): boolean
	local now = os.clock()
	for _, d in c.dangerSpots or {} do
		if d.untilT > now and Vector3.new(d.pos.X - pos.X, 0, d.pos.Z - pos.Z).Magnitude < Config.SMART.DangerRadius then
			return true
		end
	end
	return false
end

-- tunnels were filled in: ants standing in or walking through them move on
function Ants.onNodesRemoved(c, removed)
	for _, ant in c.ants do
		local hit = ant.node and removed[ant.node]
		if not hit and ant.pathNodes then
			for i = ant.pi or 1, #ant.pathNodes do
				local n = ant.pathNodes[i]
				if n and removed[n] then
					hit = true
					break
				end
			end
		end
		if hit then
			ant.path = nil
			ant.pathNodes = nil
			if ant.node and removed[ant.node] then
				local near = Colony.nearestNode(c, ant.pos, 40)
				if near then
					ant.node = near.id
					ant.pos = Colony.floor(c, near.id)
				else
					ant.node = nil
					ant.pos = groundAt(ant.pos.X, ant.pos.Z)
				end
			end
			if ant.task ~= "Fight" then
				ant.task = "Idle"
			end
			ant.wait = 0.3
		end
	end
end

function Ants.removeColony(c)
	for _, ant in c.ants do
		all[ant.id] = nil
	end
	c.ants = {}
end

-- ---------------------------------------------------------------- navigation
local function pushGraph(c, fromId: number, toId: number, pts, nodes): boolean
	local ids = Colony.path(c, fromId, toId)
	if not ids then
		return false
	end
	for i = 2, #ids do
		table.insert(pts, Colony.floor(c, ids[i]))
		table.insert(nodes, ids[i])
	end
	return true
end

local function pushStraight(a: Vector3, b: Vector3, pts, nodes, endNode)
	local flat = Vector3.new(b.X - a.X, 0, b.Z - a.Z)
	local n = math.max(1, math.floor(flat.Magnitude / 6))
	for i = 1, n - 1 do
		local p = a + flat * (i / n)
		table.insert(pts, groundAt(p.X, p.Z))
		table.insert(nodes, false)
	end
	table.insert(pts, b)
	table.insert(nodes, endNode or false)
end

-- walk across the forest floor, going around tree trunks, logs and the pond
local function pushSurface(a: Vector3, b: Vector3, pts, nodes, endNode)
	if not endNode and Forest.blocked(b.X, b.Z) then
		local bx, bz = Forest.pushOut(b.X, b.Z, 2)
		b = groundAt(bx, bz)
	end
	local from = a
	for _, w in Forest.detour(a.X, a.Z, b.X, b.Z) do
		local wp = groundAt(w.X, w.Y)
		pushStraight(from, wp, pts, nodes)
		from = wp
	end
	pushStraight(from, b, pts, nodes, endNode)
end

function Ants.goNode(ant, targetId: number): boolean
	local c = ant.colony
	if not c.nodes[targetId] then
		return false
	end
	local pts, nodes = {}, {}
	if ant.node and c.nodes[ant.node] then
		if not pushGraph(c, ant.node, targetId, pts, nodes) then
			return false
		end
	else
		local e = Colony.nearestEntrance(c, ant.pos, targetId)
		if not e then
			return false
		end
		pushSurface(ant.pos, Colony.floor(c, e.id), pts, nodes, e.id)
		if not pushGraph(c, e.id, targetId, pts, nodes) then
			return false
		end
	end
	ant.path, ant.pathNodes, ant.pi = pts, nodes, 1
	return true
end

function Ants.goSurface(ant, dest: Vector3): boolean
	local c = ant.colony
	local pts, nodes = {}, {}
	if ant.node and c.nodes[ant.node] then
		local e = Colony.nearestEntrance(c, dest, ant.node)
		if not e then
			return false
		end
		if not pushGraph(c, ant.node, e.id, pts, nodes) then
			return false
		end
		pushSurface(Colony.floor(c, e.id), dest, pts, nodes, false)
	else
		pushSurface(ant.pos, dest, pts, nodes, false)
	end
	ant.path, ant.pathNodes, ant.pi = pts, nodes, 1
	return true
end

function Ants.goChamber(ant, ch, wander: boolean): boolean
	if not Ants.goNode(ant, ch.node) then
		return false
	end
	local off = Vector3.new(rng:NextNumber(-1, 1), 0, rng:NextNumber(-1, 1))
	if off.Magnitude < 0.05 then
		off = Vector3.xAxis
	end
	off = off.Unit * (wander and rng:NextNumber(1.5, 5.5) or rng:NextNumber(0.5, 2))
	local hit = workspace:Raycast(ch.center + off + Vector3.new(0, 2, 0), Vector3.new(0, -22, 0), terrainOnly)
	if hit then
		table.insert(ant.path, hit.Position)
		table.insert(ant.pathNodes, ch.node)
	end
	return true
end

-- ---------------------------------------------------------------- decisions
local function knownFoods(c)
	local list = {}
	for id in c.known do
		local f = Food.get(id)
		if f and f.pieces > 0 then
			table.insert(list, f)
		end
	end
	return list
end

local function countTask(c, task: string): number
	local n = 0
	for _, a in c.ants do
		if a.task == task then
			n += 1
		end
	end
	return n
end

local function randomChamber(c, ctype: string?)
	local list = {}
	for _, ch in c.chambers do
		if not ctype or ch.type == ctype then
			table.insert(list, ch)
		end
	end
	if #list == 0 then
		return nil
	end
	return list[rng:NextInteger(1, #list)]
end

local function homeNode(c): number?
	local q = Colony.findChamber(c, "Queen")
	if q then
		return q.node
	end
	local n = Colony.randomNode(c, rng)
	return n and n.id
end

local function goFood(ant, f): boolean
	local c = ant.colony
	local e = Colony.nearestEntrance(c, f.pos)
	local from = e and e.pos or ant.pos
	local dir = Vector3.new(from.X - f.pos.X, 0, from.Z - f.pos.Z)
	if dir.Magnitude < 0.1 then
		dir = Vector3.xAxis
	end
	dir = dir.Unit
	local side = Vector3.new(-dir.Z, 0, dir.X) * rng:NextNumber(-f.radius * 0.6, f.radius * 0.6)
	local p = f.pos + dir * (f.radius * 0.7) + side
	if Ants.goSurface(ant, groundAt(p.X, p.Z)) then
		ant.task = "ToFood"
		ant.foodId = f.id
		return true
	end
	return false
end

local function exploreTarget(c, radius: number): Vector3
	local a = rng:NextNumber(0, math.pi * 2)
	local d = rng:NextNumber(radius * 0.3, radius)
	local x = math.clamp(c.origin.X + math.cos(a) * d, -Config.WORLD.HalfSize + 30, Config.WORLD.HalfSize - 30)
	local z = math.clamp(c.origin.Z + math.sin(a) * d, -Config.WORLD.HalfSize + 30, Config.WORLD.HalfSize - 30)
	return groundAt(x, z)
end

local function startExplore(ant, legs: number, radius: number): boolean
	if Colony.entranceCount(ant.colony) == 0 then
		return false
	end
	ant.legs = legs
	ant.exploreRadius = radius
	if Ants.goSurface(ant, exploreTarget(ant.colony, radius)) then
		ant.task = "Explore"
		return true
	end
	return false
end

local function goHome(ant): boolean
	local h = homeNode(ant.colony)
	if h and Ants.goNode(ant, h) then
		ant.task = "Return"
		return true
	end
	return false
end

local function decideSoldier(ant)
	local c = ant.colony
	local cmd = c.soldierCmd
	if cmd == "Queen" then
		local char = c.owner.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root then
			local qp = root.Position
			local ok = false
			if qp.Y < Soil.surfaceHeight(qp.X, qp.Z) - 3 then
				local n = Colony.nearestNode(c, qp, 30)
				ok = n ~= nil and Ants.goNode(ant, n.id)
			else
				ok = Ants.goSurface(ant, groundAt(qp.X + rng:NextNumber(-7, 7), qp.Z + rng:NextNumber(-7, 7)))
			end
			if ok then
				ant.task = "Guard"
				return
			end
		end
	elseif cmd == "Patrol" then
		local n = Colony.randomNode(c, rng)
		if n and Ants.goNode(ant, n.id) then
			ant.task = "Guard"
			return
		end
	elseif cmd == "Attack" or cmd == "Steal" then
		local rc = cmd == "Steal" and G.Rivals.getNest(c.lootNest) or G.Rivals.getNest(c.attackNest) or (cmd == "Attack" and G.Rivals.nearestEnemyNest(c))
		if rc then
			local a = (ant.id % 12) / 12 * math.pi * 2 + rng:NextNumber(-0.3, 0.3)
			local d = cmd == "Steal" and rng:NextNumber(8, 16) or rng:NextNumber(3, 8)
			if Ants.goSurface(ant, groundAt(rc.pos.X + math.cos(a) * d, rc.pos.Z + math.sin(a) * d)) then
				ant.task = cmd == "Steal" and "Escort" or "Storm"
				ant.stormNest = rc.id
				return
			end
		end
	elseif cmd == "Hunt" then
		if Colony.entranceCount(c) > 0 and startExplore(ant, 2, Config.PLOT_RADIUS * 1.3) then
			ant.task = "Hunt"
			return
		end
	elseif cmd == "Food" then
		local list = knownFoods(c)
		if #list > 0 then
			local f = list[rng:NextInteger(1, #list)]
			local a = rng:NextNumber(0, math.pi * 2)
			if Ants.goSurface(ant, groundAt(f.pos.X + math.cos(a) * (f.radius + 6), f.pos.Z + math.sin(a) * (f.radius + 6))) then
				ant.task = "Guard"
				return
			end
		end
	end
	-- default: guard the entrance
	local entrances = {}
	for _, n in c.nodes do
		if n.entrance then
			table.insert(entrances, n)
		end
	end
	if #entrances > 0 then
		local e = entrances[rng:NextInteger(1, #entrances)]
		local a = rng:NextNumber(0, math.pi * 2)
		local d = rng:NextNumber(6, 13)
		if Ants.goSurface(ant, groundAt(e.pos.X + math.cos(a) * d, e.pos.Z + math.sin(a) * d)) then
			ant.task = "Guard"
			return
		end
	end
	ant.wait = 3
end

local function goExcavate(ant): boolean
	local c = ant.colony
	local n = G.Builder.frontier(c)
	if n and Ants.goNode(ant, n) then
		ant.task = "Excavate"
		return true
	end
	return false
end

local function goHaul(ant): boolean
	-- carry the soil pellet up the tunnel and onto the ant hill
	local c = ant.colony
	local e = Colony.nearestEntrance(c, ant.pos, ant.node)
	if not e or not Ants.goNode(ant, e.id) then
		return false
	end
	local a = rng:NextNumber(0, math.pi * 2)
	local d = Config.MOUND.HoleRadius + rng:NextNumber(2, 6)
	table.insert(ant.path, groundAt(e.pos.X + math.cos(a) * d, e.pos.Z + math.sin(a) * d))
	table.insert(ant.pathNodes, false)
	ant.task = "HaulSoil"
	return true
end

local function decide(ant)
	local c = ant.colony
	if ant.cfg.Fighter then
		return decideSoldier(ant)
	end
	-- hurt ants rest in a chamber until they heal (a Healing Chamber if there is one)
	if ant.hp < (ant.maxHp or ant.hp) * Config.SMART.HealBelow then
		local ch = randomChamber(c, "Healing") or randomChamber(c)
		if ch and Ants.goChamber(ant, ch, true) then
			ant.task = "Heal"
			return
		end
	end
	if ant.caste == "Queen" then
		-- helper queens stay in the Queen Chamber and lay eggs
		local qc = Colony.findChamber(c, "Queen")
		if qc and Ants.goChamber(ant, qc, true) then
			ant.task = "Nurse"
			return
		end
		ant.wait = 3
		return
	end
	if ant.caste == "Princess" then
		if G.Flight.active() and Colony.entranceCount(c) > 0 then
			local e = Colony.nearestEntrance(c, ant.pos, ant.node)
			if e and Ants.goNode(ant, e.id) then
				local a = rng:NextNumber(0, math.pi * 2)
				local d = Config.MOUND.HoleRadius + rng:NextNumber(2, 5)
				table.insert(ant.path, groundAt(e.pos.X + math.cos(a) * d, e.pos.Z + math.sin(a) * d))
				table.insert(ant.pathNodes, false)
				ant.task = "ToFlight"
				return
			end
		end
		local target = randomChamber(c, "Queen") or randomChamber(c)
		if target and Ants.goChamber(ant, target, true) then
			ant.task = "Nurse"
			return
		end
		ant.wait = 4
		return
	end
	if ant.caste == "Scout" then
		if not startExplore(ant, 3, Config.PLOT_RADIUS * 1.4) then
			ant.wait = 4
		end
		return
	end
	-- Worker: 1) move brood to the nursery
	local b, nursery = Colony.broodNeedingMove(c)
	if b then
		local from = c.chambers[b.chamber]
		if from and Ants.goChamber(ant, from, false) then
			b.reserved = ant.id
			ant.brood = b
			ant.dest = nursery
			ant.task = "FetchBrood"
			return
		end
	end
	-- 2) dig the new room the colony needs
	if c.project and countTask(c, "Excavate") + countTask(c, "Digging") + countTask(c, "HaulSoil") < G.Builder.diggersWanted(c) then
		if rng:NextNumber() < 0.8 and goExcavate(ant) then
			return
		end
	end
	-- 3) carry home food piles found underground
	if ant.caste == "Worker" and c.deposits and #c.deposits > 0 then
		local dep = c.deposits[1]
		if countTask(c, "ToDeposit") < math.min(8, math.max(2, math.floor(c.counts.Worker * 0.2))) and Ants.goNode(ant, dep.node) then
			ant.task = "ToDeposit"
			ant.depositId = dep.id
			return
		end
	end
	-- 3b) food raid: carry food out of a rival nest while the soldiers fight
	if ant.caste == "Worker" and c.lootNest then
		local rc = G.Rivals.getNest(c.lootNest)
		local busy = countTask(c, "Loot") + countTask(c, "LootHome")
		if rc and busy < math.min(14, math.max(2, math.floor(c.counts.Worker * 0.2))) and rng:NextNumber() < 0.7 then
			local a = rng:NextNumber(0, math.pi * 2)
			local d = rng:NextNumber(3, 6)
			if Ants.goSurface(ant, groundAt(rc.pos.X + math.cos(a) * d, rc.pos.Z + math.sin(a) * d)) then
				ant.task = "Loot"
				return
			end
		end
	end
	-- 4) forage known food, or explore to find some
	if c.food < c.foodCap - 1 then
		local list = {}
		for _, f in knownFoods(c) do
			-- smart: skip food where a nestmate was just killed
			if not inDanger(c, f.pos) then
				table.insert(list, f)
			end
		end
		local workers = c.counts.Worker
		-- a few workers keep exploring so the colony's territory keeps growing
		if #list > 0 and workers >= 4 and countTask(c, "Explore") < math.floor(workers / 5) and rng:NextNumber() < 0.3 then
			if startExplore(ant, 2, Config.PLOT_RADIUS * 1.2) then
				return
			end
		end
		if #list > 0 then
			-- smart: more foragers when food is low, more nurses and diggers when it is plenty
			local fill = c.food / math.max(1, c.foodCap)
			local share = (fill < 0.3 and 0.9 or fill < 0.7 and 0.7 or 0.45) * G.Weather.forage()
			if countTask(c, "ToFood") + countTask(c, "ReturnFood") < math.max(1, math.ceil(workers * share)) then
				table.sort(list, function(x, y)
					return (x.pos - c.origin).Magnitude < (y.pos - c.origin).Magnitude
				end)
				local f = list[math.min(#list, rng:NextInteger(1, 2))]
				if goFood(ant, f) then
					return
				end
			end
		elseif countTask(c, "Explore") < math.max(1, math.ceil(workers * 0.5)) then
			if startExplore(ant, 2, Config.PLOT_RADIUS) then
				return
			end
		end
	end
	-- 5) nurse brood, tend the mushroom gardens, or rest in a chamber
	local target
	local roll = rng:NextNumber()
	if #c.brood > 0 and roll < 0.55 then
		target = randomChamber(c, "Nursery") or randomChamber(c, "RoyalNursery") or randomChamber(c, "Queen")
	elseif roll < 0.75 then
		target = randomChamber(c, "Mushroom")
	end
	target = target or randomChamber(c)
	if target and Ants.goChamber(ant, target, true) then
		ant.task = "Nurse"
		return
	end
	local n = Colony.randomNode(c, rng)
	if n and Ants.goNode(ant, n.id) then
		ant.task = "Wander"
		return
	end
	ant.wait = 3
end

local function onArrive(ant)
	local c = ant.colony
	local t = ant.task
	if t == "ToFood" then
		local f = Food.get(ant.foodId or -1)
		if f and f.pieces > 0 then
			local flag, value = Food.take(f)
			if flag then
				ant.carry = flag
				ant.carryValue = value
				ant.wait = 0.7
				local store = randomChamber(c, "Food") or Colony.findChamber(c, "Queen")
				local ok = store ~= nil and Ants.goChamber(ant, store, true)
				if not ok then
					local h = homeNode(c)
					ok = h ~= nil and Ants.goNode(ant, h)
				end
				if ok then
					ant.task = "ReturnFood"
					return
				end
				Colony.addFood(c, value * G.Shop.foodMult(c))
				ant.carry = 0
			end
		end
		ant.task = "Idle"
	elseif t == "ToDeposit" then
		-- a food pile found underground: grab a load and carry it to storage
		local dep
		for _, d in c.deposits or {} do
			if d.id == ant.depositId then
				dep = d
			end
		end
		ant.depositId = nil
		local take = dep and math.min(dep.left, 4 * (sp(c).Carry or 1)) or 0
		if take > 0 then
			Ants.takeDeposit(c, dep, take)
			ant.carry = 3
			ant.carryValue = take
			ant.wait = 0.6
			local store = randomChamber(c, "Food") or Colony.findChamber(c, "Queen")
			if store and Ants.goChamber(ant, store, true) then
				ant.task = "LootHome"
				return
			end
			Colony.addFood(c, take)
			ant.carry = 0
			ant.carryValue = nil
		end
		ant.task = "Idle"
	elseif t == "ReturnFood" or t == "LootHome" then
		if ant.carry > 0 then
			local stolen = t == "LootHome"
			Colony.addFood(c, (ant.carryValue or 1) * (stolen and 1 or (1 + 0.3 * (c.upgrades.Carry or 0)) * (sp(c).Carry or 1) * G.Shop.foodMult(c)))
			ant.carry = 0
			ant.carryValue = nil
			ant.wait = 0.6
		end
		local f = Food.get(ant.foodId or -1)
		if f and f.pieces > 0 and c.food < c.foodCap - 1 and goFood(ant, f) then
			return
		end
		ant.task = "Idle"
	elseif t == "Explore" then
		ant.legs = (ant.legs or 1) - 1
		if ant.legs > 0 and Ants.goSurface(ant, exploreTarget(c, ant.exploreRadius or Config.PLOT_RADIUS)) then
			return
		end
		if not goHome(ant) then
			ant.task = "Idle"
			ant.wait = 2
		end
	elseif t == "FetchBrood" then
		local b = ant.brood
		if b and table.find(c.brood, b) and not b.carrier then
			b.carrier = ant.id
			if b.part then
				b.part.Transparency = 1
			end
			ant.carry = Colony.BROOD_FLAGS[b.stage]
			ant.wait = 0.8
			if ant.dest and c.chambers[ant.dest.id] and Ants.goChamber(ant, ant.dest, false) then
				ant.task = "DeliverBrood"
				return
			end
			b.carrier = nil
			b.reserved = nil
			ant.carry = 0
			if b.part then
				b.part.Transparency = 0
			end
		elseif b then
			b.reserved = nil
		end
		ant.brood = nil
		ant.task = "Idle"
	elseif t == "DeliverBrood" then
		local b = ant.brood
		if b and table.find(c.brood, b) then
			b.carrier = nil
			b.reserved = nil
			local dest = (ant.dest and c.chambers[ant.dest.id]) or c.chambers[b.chamber]
			if dest then
				Colony.placeBrood(c, b, dest)
			end
			c.dirty = true
		end
		ant.carry = 0
		ant.brood = nil
		ant.dest = nil
		ant.task = "Idle"
		ant.wait = 1
	elseif t == "Excavate" then
		if c.project then
			ant.task = "Digging"
			ant.carry = Config.FLAG.Dig
			ant.wait = Config.BUILD.DigTime * rng:NextNumber(0.85, 1.15)
			return
		end
		ant.task = "Idle"
	elseif t == "HaulSoil" then
		ant.carry = 0
		c.excavated = (c.excavated or 0) + 1
		G.Mound.update(c)
		ant.wait = 0.5
		if c.project and goExcavate(ant) then
			return
		end
		ant.task = "Idle"
	elseif t == "ToFlight" then
		ant.task = "Flying"
		ant.flyT = 0
		ant.carry = Config.FLAG.Fly
		ant.flyDir = Vector3.new(rng:NextNumber(-1, 1), 0, rng:NextNumber(-1, 1))
		G.event("flight", ant.pos, "Princess")
	elseif t == "Storm" or t == "Escort" then
		ant.wait = rng:NextNumber(0.5, 1.5)
		if t == "Escort" and not G.Rivals.getNest(c.lootNest) then
			ant.task = "Idle"
		end
	elseif t == "Loot" then
		local rc = G.Rivals.getNest(c.lootNest)
		local take = rc and G.Rivals.steal(rc, Config.RIVALS.LootPerTrip * (sp(c).Carry or 1) * (1 + 0.3 * (c.upgrades.Carry or 0))) or 0
		if take > 0 then
			ant.carry = 3
			ant.carryValue = take
			ant.wait = 0.8
			c.lootTaken = (c.lootTaken or 0) + take
			local store = randomChamber(c, "Food") or Colony.findChamber(c, "Queen")
			if store and Ants.goChamber(ant, store, true) then
				ant.task = "LootHome"
				return
			end
			Colony.addFood(c, take)
			ant.carry = 0
		elseif rc and c.lootNest == rc.id then
			G.Colony.endLoot(c, "The " .. rc.display:lower() .. " nest has no food left.")
		end
		if not goHome(ant) then
			ant.task = "Idle"
		end
	elseif t == "Heal" then
		ant.task = ant.hp >= (ant.maxHp or ant.hp) * 0.95 and "Idle" or "Heal"
		ant.wait = 2
		if ant.task == "Heal" then
			-- stay put while healing (re-check in a moment)
			ant.path = { ant.pos }
			ant.pathNodes = { ant.node or false }
			ant.pi = 1
		end
	elseif t == "ClearHole" then
		local e = ant.clearNode and c.nodes[ant.clearNode]
		if e then
			G.Colony.openEntrance(c, e)
			if os.clock() - (c.lastClearToast or 0) > 30 then
				c.lastClearToast = os.clock()
				G.toast(c.owner, "Your workers dug a blocked entrance open again.", "info")
			end
		end
		ant.clearNode = nil
		ant.task = "Idle"
		ant.wait = 1
	elseif t == "Hunt" then
		ant.legs = (ant.legs or 1) - 1
		if ant.legs > 0 and Ants.goSurface(ant, exploreTarget(c, Config.PLOT_RADIUS * 1.3)) then
			return
		end
		ant.task = "Idle"
		ant.wait = 1
	elseif t == "Nurse" then
		ant.task = "Idle"
		ant.wait = ant.caste == "Queen" and rng:NextNumber(6, 14) or rng:NextNumber(3, 8)
	elseif t == "Guard" then
		ant.task = "Idle"
		ant.wait = c.soldierCmd == "Queen" and 0.5 or rng:NextNumber(2, 6)
	else
		ant.task = "Idle"
		ant.wait = rng:NextNumber(1, 4)
	end
end

-- ---------------------------------------------------------------- simulation step
local function scan(ant)
	local c = ant.colony
	if ant.caste == "Queen" or ant.task == "Flying" or ant.task == "Digging" then
		return
	end
	-- soldiers go after raiders, rival ants and bugs to hunt
	if ant.cfg.Fighter and ant.task ~= "Fight" then
		local e = G.Enemies.threatFor(c, ant)
		if e then
			ant.task = "Fight"
			ant.enemyId = e.id
			ant.path = nil
			ant.repathT = 0
			-- smart: alarm scent calls nearby soldiers to the fight (not for small prey)
			if not e.mod or e.mod ~= G.Critters then
				local called = 0
				for _, o in c.ants do
					if called >= Config.SMART.AlarmRecruit then
						break
					end
					if o ~= ant and o.cfg.Fighter and o.task ~= "Fight" and not o.node and (o.pos - ant.pos).Magnitude < Config.SMART.AlarmRange then
						o.task = "Fight"
						o.enemyId = e.id
						o.path = nil
						o.repathT = 0
						called += 1
					end
				end
			end
			return
		end
	end
	-- ants on the surface can discover food
	if ant.node then
		return
	end
	-- workers and scouts run home when a raider or rival soldier is close
	if not ant.cfg.Fighter and ant.task ~= "Fight" and ant.task ~= "Loot" and (not ant.fleeT or ant.fleeT <= 0) then
		local e = G.Enemies.nearestDanger(ant.pos, Config.RAIDS.WorkerFlee, c)
		if e then
			ant.fleeT = 5
			if ant.task == "DeliverBrood" or ant.task == "FetchBrood" or ant.task == "ReturnFood" or ant.task == "LootHome" or ant.task == "Return" then
				-- already heading home with something: keep the job, just hurry
			elseif goHome(ant) then
				return
			end
		end
	end
	-- workers gang up on slow bugs (caterpillars, worms, pill bugs, ladybugs)
	if ant.caste == "Worker" and ant.carry == 0 and ant.task ~= "Fight" and ant.task ~= "HaulSoil" and ant.task ~= "FetchBrood" and ant.task ~= "DeliverBrood" then
		local b = G.Critters.findSlowPrey(ant.pos, Config.WILDLIFE.WorkerHuntRange)
		if b then
			ant.task = "Fight"
			ant.enemyId = b.id
			ant.path = nil
			ant.repathT = 0
			return
		end
	end
	local f = Food.findUndiscovered(c, ant.pos, Config.FOOD_DISCOVER_RADIUS * G.Weather.sight())
	if f then
		c.known[f.id] = true
		c.dirty = true
		-- smart: big food gets a scent trail and the finder recruits helpers
		local recruited = 0
		if f.pieces >= Config.SMART.RecruitMinPieces then
			local want = math.min(Config.SMART.RecruitMax, math.floor(f.pieces / 5))
			for _, o in c.ants do
				if recruited >= want then
					break
				end
				if o.caste == "Worker" and o ~= ant and o.carry == 0 and (o.task == "Nurse" or o.task == "Wander" or o.task == "Idle") and not o.brood then
					if goFood(o, f) then
						recruited += 1
					end
				end
			end
		end
		G.toast(c.owner, "A " .. ant.cfg.Display:lower() .. " found " .. G.article(Config.FOOD[f.kind].Display:lower()) .. "!" .. (recruited > 0 and (" She laid a scent trail and " .. recruited .. " workers are on their way.") or " Workers will carry it home."), "good")
		if ant.caste == "Worker" and ant.task == "Explore" and ant.carry == 0 then
			goFood(ant, f)
		end
	end
end

-- walk along the current path; true when the end is reached
local function moveAlong(ant, dt: number): boolean
	local path = ant.path
	local i = ant.pi
	local target = path[i]
	local move = speedOf(ant) * dt
	while target do
		local delta = target - ant.pos
		local dist = delta.Magnitude
		if dist > move then
			ant.pos += delta / dist * move
			if delta.X * delta.X + delta.Z * delta.Z > 0.0001 then
				ant.yaw = math.atan2(-delta.X, -delta.Z)
			end
			break
		end
		ant.pos = target
		local nodeId = ant.pathNodes[i]
		ant.node = nodeId or nil
		move -= dist
		i += 1
		target = path[i]
	end
	ant.pi = i
	if not target then
		ant.path = nil
		ant.pathNodes = nil
		return true
	end
	return false
end

-- soldiers surround a raider and bite it until it dies or runs too far
local function fightStep(ant, dt: number)
	local e = G.Enemies.get(ant.enemyId)
	local c = ant.colony
	local maxChase = ant.cfg.Fighter and 220 or 40
	-- smart: a badly hurt worker gives up the fight and runs home
	if not ant.cfg.Fighter and ant.hp < (ant.maxHp or ant.hp) * 0.3 then
		ant.enemyId = nil
		ant.carry = 0
		ant.fleeT = 4
		if not goHome(ant) then
			ant.task = "Idle"
		end
		return
	end
	local gone = e and (e.flag == Config.FLAG.Fly or e.flag == Config.FLAG.Hidden)
	if not e or e.hp <= 0 or gone or (e.pos - ant.pos).Magnitude > maxChase then
		ant.task = "Idle"
		ant.enemyId = nil
		ant.carry = 0
		ant.path = nil
		ant.wait = 0.5
		return
	end
	local flat = Vector3.new(e.pos.X - ant.pos.X, 0, e.pos.Z - ant.pos.Z)
	local reach = e.radius + 2.2
	if not ant.node and flat.Magnitude <= reach and math.abs(e.pos.Y - ant.pos.Y) < 8 then
		ant.carry = 9 -- fighting
		ant.path = nil
		if flat.Magnitude > 0.01 then
			ant.yaw = math.atan2(-flat.X, -flat.Z)
		end
		G.Enemies.damage(e, ant.cfg.Damage * (1 + 0.25 * (c.upgrades.Jaws or 0)) * (sp(c).Bite or 1) * dt, ant)
		return
	end
	ant.carry = 0
	ant.repathT = (ant.repathT or 0) - dt
	if not ant.path or ant.repathT <= 0 then
		ant.repathT = ant.node and 2 or 0.5
		local a = (ant.id % 8) / 8 * math.pi * 2
		local ring = e.pos + Vector3.new(math.cos(a), 0, math.sin(a)) * (reach - 0.8)
		if not Ants.goSurface(ant, groundAt(ring.X, ring.Z)) then
			ant.task = "Idle"
			ant.enemyId = nil
			ant.wait = 1
			return
		end
	end
	if moveAlong(ant, dt) then
		ant.path = nil
	end
end

local function step(ant, dt: number)
	if ant.fleeT and ant.fleeT > 0 then
		ant.fleeT -= dt
	end
	-- wounds heal slowly inside the nest
	if ant.node and ant.maxHp and ant.hp < ant.maxHp then
		local heal = ant.task == "Heal" and ant.colony.hasHealing and Config.HEALING_BOOST or 1
		ant.hp = math.min(ant.maxHp, ant.hp + ant.maxHp * Config.SMART.RegenPerSec * heal * dt)
	end
	if ant.task == "Flying" then
		-- a princess on her mating flight: up, up and away
		ant.flyT += dt
		local drift = ant.flyDir * 4 + Vector3.new(math.sin(ant.flyT * 2 + ant.id) * 2, 0, math.cos(ant.flyT * 1.7) * 2)
		ant.pos += (drift + Vector3.new(0, 9, 0)) * dt
		ant.yaw += dt * 0.8
		ant.node = nil
		if ant.flyT > 16 then
			local c = ant.colony
			c.legacy = (c.legacy or 0) + 1
			c.stats.princesses = (c.stats.princesses or 0) + 1
			G.toast(c.owner, "Your princess flew away to start a new colony! Legacy +1.", "good")
			Ants.retire(ant)
		end
		return
	end
	if ant.wait > 0 then
		ant.wait -= dt
		if ant.wait <= 0 and ant.task == "Digging" then
			-- scraped a mouthful of soil: carry it out to the ant hill
			G.Builder.addWork(ant.colony, Config.BUILD.WorkPerBite)
			ant.carry = Config.FLAG.Soil
			if not goHaul(ant) then
				ant.carry = 0
				ant.task = "Idle"
			end
		end
		return
	end
	ant.scanT -= dt
	if ant.scanT <= 0 then
		ant.scanT = 0.5
		scan(ant)
	end
	if ant.task == "Fight" then
		fightStep(ant, dt)
		return
	end
	if not ant.path then
		decide(ant)
		return
	end
	if moveAlong(ant, dt) then
		onArrive(ant)
	end
end

function Ants.tick(dt: number)
	for _, ant in all do
		local ok, err = pcall(step, ant, dt)
		if not ok then
			warn("[Ants] ", err)
			ant.path = nil
			ant.task = "Idle"
			ant.wait = 2
		end
	end
end

-- smart: send the nearest free worker to dig a blocked entrance open
function Ants.sendClearer(c, entranceId: number): boolean
	for _, ant in c.ants do
		if ant.clearNode == entranceId then
			return true
		end
	end
	local best, bd = nil, math.huge
	local e = c.nodes[entranceId]
	if not e then
		return false
	end
	for _, ant in c.ants do
		if ant.caste == "Worker" and ant.node and ant.carry == 0 and not ant.brood and (ant.task == "Nurse" or ant.task == "Wander" or ant.task == "Idle") then
			local d = (ant.pos - e.pos).Magnitude
			if d < bd then
				best, bd = ant, d
			end
		end
	end
	if best and Ants.goNode(best, entranceId) then
		best.task = "ClearHole"
		best.clearNode = entranceId
		return true
	end
	return false
end

-- ---------------------------------------------------------------- food piles found underground
function Ants.addDeposit(c, pos: Vector3, amount: number, model: Model?)
	local n = Colony.nearestNode(c, pos, 24)
	if not n then
		Colony.addFood(c, amount)
		if model then
			model:Destroy()
		end
		return
	end
	c.deposits = c.deposits or {}
	c.nextDeposit = (c.nextDeposit or 0) + 1
	table.insert(c.deposits, { id = c.nextDeposit, node = n.id, left = amount, total = amount, model = model })
end

function Ants.takeDeposit(c, dep, amount: number)
	dep.left -= amount
	if dep.model then
		local k = math.clamp(dep.left / dep.total, 0, 1)
		for i, p in dep.model:GetChildren() do
			if p:IsA("BasePart") then
				p.Transparency = (i / 8) > k and 1 or 0
			end
		end
	end
	if dep.left <= 0.01 then
		if dep.model then
			dep.model:Destroy()
		end
		local i = table.find(c.deposits, dep)
		if i then
			table.remove(c.deposits, i)
		end
	end
end

-- food still lying in deposits (saved as food so nothing is lost)
function Ants.depositFood(c): number
	local n = 0
	for _, d in c.deposits or {} do
		n += d.left
	end
	return n
end

-- thunderstorm: ants outside run home for shelter
function Ants.shelter(c)
	for _, ant in c.ants do
		if not ant.node and not ant.cfg.Fighter and ant.caste ~= "Queen" and ant.task ~= "Flying" and ant.task ~= "ReturnFood" and ant.task ~= "LootHome" and ant.task ~= "Fight" then
			ant.fleeT = 3
			if not goHome(ant) then
				ant.task = "Idle"
			end
		end
	end
end

-- ---------------------------------------------------------------- snapshots
local RECORD = 12
local RANGE = 280
local MAX_PER_SNAPSHOT = 450

local function writeRecord(buf, o: number, id: number, code: number, flag: number, pos: Vector3, yaw: number, extra: number)
	buffer.writeu16(buf, o, id)
	buffer.writeu8(buf, o + 2, code)
	buffer.writeu8(buf, o + 3, math.clamp(flag, 0, 255))
	buffer.writei16(buf, o + 4, math.clamp(math.round(pos.X * 8), -32768, 32767))
	buffer.writei16(buf, o + 6, math.clamp(math.round(pos.Y * 8), -32768, 32767))
	buffer.writei16(buf, o + 8, math.clamp(math.round(pos.Z * 8), -32768, 32767))
	buffer.writeu8(buf, o + 10, math.floor(((yaw % (2 * math.pi)) / (2 * math.pi)) * 255))
	buffer.writeu8(buf, o + 11, math.clamp(math.floor(extra), 0, 255))
end

local function hpPct(e): number
	return math.clamp(math.ceil(e.hp / math.max(1, e.maxHp) * 100), 0, 100)
end

function Ants.sendSnapshots()
	local remote = G.Net.get("AntSnapshot")
	local FLAG = Config.FLAG
	for _, player in Players:GetPlayers() do
		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if not root then
			continue
		end
		local center = root.Position
		local recs = {}
		local function near(p: Vector3): boolean
			return (p - center).Magnitude < RANGE and #recs < MAX_PER_SNAPSHOT
		end
		for _, e in G.Raiders.list() do
			if near(e.pos) then
				table.insert(recs, { e.id, G.Raiders.CODE[e.kind], (e.biteT > e.cfg.BiteEvery - 0.35) and FLAG.Fight or 0, e.pos, e.yaw, hpPct(e) })
			end
		end
		for _, a in G.Rivals.ants() do
			if near(a.pos) then
				table.insert(recs, { a.id, a.code, a.flag or a.carry or 0, a.pos, a.yaw, hpPct(a) })
			end
		end
		for _, q in G.Flight.list() do
			if near(q.pos) then
				table.insert(recs, { q.id, q.code, q.state == "Fall" and FLAG.Fly or 0, q.pos, q.yaw, 100 })
			end
		end
		for _, b in G.Critters.list() do
			if near(b.pos) then
				table.insert(recs, { b.id, b.code, b.flag or 0, b.pos, b.yaw, hpPct(b) })
			end
		end
		for _, ant in all do
			if near(ant.pos) then
				local hp = ant.maxHp or maxHpOf(ant.colony, ant.caste)
				table.insert(recs, { ant.id, G.Shop.antCode(ant.colony, ant.caste), ant.carry or 0, ant.pos, ant.yaw, math.clamp(math.ceil(ant.hp / hp * 100), 0, 100) })
			end
		end
		local buf = buffer.create(2 + #recs * RECORD)
		buffer.writeu16(buf, 0, #recs)
		local o = 2
		for _, r in recs do
			writeRecord(buf, o, r[1], r[2], r[3], r[4], r[5], r[6])
			o += RECORD
		end
		remote:FireClient(player, buf)
	end
end

return Ants
