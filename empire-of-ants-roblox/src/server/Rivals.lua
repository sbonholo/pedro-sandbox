-- Rivals: wild ant colonies of other species (red fire ants, carpenter ants)
-- living in the outer lawn. Their foragers compete for the same food, their
-- guards defend the nest, and from time to time a war party marches on a
-- player colony. Players can send their soldiers to storm a rival nest: kill
-- the guards, then fight inside until the colony falls. The winner carries
-- home the loot and the pupae, which hatch as new workers.
-- Diplomacy: a colony can also be raided just for its food (workers carry it
-- home while soldiers fight the guards), or made an ally with a gift of food.
-- Allies never attack you, help fight raiders at your nest, send food gifts
-- and join your raids on other nests.
local Rivals = {}
local G, Config, Soil, Colony, Food

local nests = {} -- [nestId] = rival colony
local ants = {} -- [id] = rival ant
local nextNest = 1
local nextId = 40001
local rng = Random.new()
local siteFreeAt = {} -- [siteIndex] = os.clock() when a new colony may settle

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Rivals.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
	Food = g.Food
end

local function groundAt(x: number, z: number): Vector3
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 40, z), Vector3.new(0, -80, 0), terrainOnly)
	return hit and hit.Position or Vector3.new(x, y0, z)
end

local function flat(a: Vector3, b: Vector3): number
	return Vector3.new(a.X - b.X, 0, a.Z - b.Z).Magnitude
end

local function lim(): number
	return Config.WORLD.HalfSize - 40
end

function Rivals.getAnt(id: number)
	return ants[id]
end

-- alliances are kept per nest site, so they last while that colony lives
function Rivals.isAlly(rc, c): boolean
	return rc ~= nil and c ~= nil and c.allies ~= nil and c.allies[rc.site] == true
end

function Rivals.ants()
	return ants
end

function Rivals.nests()
	return nests
end

-- ---------------------------------------------------------------- nests
local function label(rc)
	local p = Instance.new("Part")
	p.Name = "RivalNest"
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Transparency = 1
	p.Size = Vector3.one
	p.Position = rc.pos + Vector3.new(0, rc.moundR * Config.MOUND.HeightRatio + 10, 0)
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(220, 40)
	bb.MaxDistance = 260
	bb.LightInfluence = 0
	local tl = Instance.new("TextLabel")
	tl.Name = "Text"
	tl.BackgroundTransparency = 1
	tl.Size = UDim2.fromScale(1, 1)
	tl.TextColor3 = rc.species == "Fire" and Color3.fromRGB(255, 140, 110) or Color3.fromRGB(220, 214, 230)
	tl.TextStrokeTransparency = 0.4
	tl.FontFace = Font.fromEnum(Enum.Font.BuilderSansBold)
	tl.TextScaled = true
	tl.Parent = bb
	bb.Parent = p
	p.Parent = workspace:FindFirstChild("Colonies") or workspace
	rc.label = p
	rc.labelText = tl
end

local function refreshLabel(rc)
	if rc.labelText then
		rc.labelText.Text = string.format("%s nest  (%d ants, %d food)", rc.display, math.max(0, math.floor(rc.pop)), math.floor(rc.food))
	end
end

function Rivals.found(siteIndex: number)
	local site = Config.RIVALS.Sites[siteIndex]
	local pos = groundAt(site.Pos.X, site.Pos.Z)
	local rc = {
		id = nextNest,
		site = siteIndex,
		species = site.Species,
		display = Config.SPECIES[site.Species].Display,
		pos = pos,
		pop = rng:NextInteger(Config.RIVALS.StartPop[1], Config.RIVALS.StartPop[2]),
		food = rng:NextInteger(Config.RIVALS.StartFood[1], Config.RIVALS.StartFood[2]),
		growT = 0,
		alive = true,
		nextRaid = os.clock() + rng:NextNumber(Config.RIVALS.RaidInterval[1], Config.RIVALS.RaidInterval[2]),
		storm = 0,
		alarmT = 0,
		big = site.Species == "Carpenter" and Config.RIVALS.Carpenter.Scale or 1,
	}
	nextNest += 1
	rc.moundR = math.min(30, 9 + rc.pop * 0.3)
	-- the entrance hole and the hill around it
	workspace.Terrain:FillBall(pos - Vector3.new(0, 3, 0), 4.2, Enum.Material.Air)
	workspace.Terrain:FillBall(pos - Vector3.new(0, 9, 0), 4.2, Enum.Material.Air)
	G.Mound.build(pos, rc.moundR, rc.id + 50)
	label(rc)
	refreshLabel(rc)
	nests[rc.id] = rc
	return rc
end

-- keep Config.RIVALS.Active rival colonies alive
function Rivals.ensure()
	local alive, used = 0, {}
	for _, rc in nests do
		if rc.alive then
			alive += 1
			used[rc.site] = true
		end
	end
	local now = os.clock()
	for i in Config.RIVALS.Sites do
		if alive >= Config.RIVALS.Active then
			break
		end
		if not used[i] and now >= (siteFreeAt[i] or 0) then
			Rivals.found(i)
			alive += 1
		end
	end
end

function Rivals.nearestNest(pos: Vector3)
	local best, bd = nil, math.huge
	for _, rc in nests do
		if rc.alive then
			local d = flat(rc.pos, pos)
			if d < bd then
				best, bd = rc, d
			end
		end
	end
	return best
end

function Rivals.getNest(id: number?)
	local rc = id and nests[id] or nil
	return rc and rc.alive and rc or nil
end

-- the closest colony that is not your ally
function Rivals.nearestEnemyNest(c)
	local best, bd = nil, math.huge
	for _, rc in nests do
		if rc.alive and not Rivals.isAlly(rc, c) then
			local d = flat(rc.pos, c.origin)
			if d < bd then
				best, bd = rc, d
			end
		end
	end
	return best
end

-- ---------------------------------------------------------------- ants
local function surfaceCount(rc, role: string?): number
	local n = 0
	for _, a in ants do
		if a.nest == rc and (not role or a.role == role) then
			n += 1
		end
	end
	return n
end

local function spawnAnt(rc, role: string, task: string)
	local base = role == "Soldier" and Config.RIVALS.Soldier or Config.RIVALS.Worker
	local scale = base.Scale * rc.big
	local id = nextId
	repeat
		nextId = nextId >= 49999 and 40001 or nextId + 1
	until not ants[nextId]
	local a = {
		id = id,
		nest = rc,
		role = role,
		code = Config.SNAP_CODE[rc.species .. role],
		cfg = base,
		damage = base.Damage * (rc.big > 1 and 1.2 or 1),
		pos = rc.pos + Vector3.new(rng:NextNumber(-2, 2), 0, rng:NextNumber(-2, 2)),
		yaw = rng:NextNumber(-math.pi, math.pi),
		hp = base.HP * (rc.big > 1 and 1.3 or 1),
		radius = scale * 2.2,
		task = task,
		carry = 0,
		biteT = 0,
		thinkT = rng:NextNumber(0, 0.4),
		wait = 0,
		mod = Rivals,
	}
	a.maxHp = a.hp
	ants[id] = a
	return a
end

local function removeAnt(a)
	ants[a.id] = nil
end

local function moveToward(a, target: Vector3, dt: number, speedMul: number?): boolean
	local d = Vector3.new(target.X - a.pos.X, 0, target.Z - a.pos.Z)
	local dist = d.Magnitude
	if dist < 0.6 then
		return true
	end
	local step = math.min(a.cfg.Speed * (speedMul or 1) * dt, dist)
	local nx = math.clamp(a.pos.X + d.X / dist * step, -lim(), lim())
	local nz = math.clamp(a.pos.Z + d.Z / dist * step, -lim(), lim())
	a.pos = groundAt(nx, nz)
	a.yaw = math.atan2(-d.X, -d.Z)
	return step >= dist - 0.01
end

-- the player ant (or queen) a rival should bite
local function findTarget(a, range: number, around: Vector3?)
	local best, bd, isQueen = nil, range, false
	local center = around or a.pos
	for _, c in Colony.colonies do
		if Rivals.isAlly(a.nest, c) then
			continue
		end
		for _, ant in c.ants do
			if not ant.node and not ant.dead and ant.task ~= "Flying" then
				local d = flat(ant.pos, a.pos)
				if d < bd and flat(ant.pos, center) < range * 1.6 and math.abs(ant.pos.Y - a.pos.Y) < 8 then
					best, bd, isQueen = ant, d, false
				end
			end
		end
		local char = c.owner.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if root and hum and hum.Health > 0 then
			local p = root.Position
			if p.Y > Soil.surfaceHeight(p.X, p.Z) - 3 then
				local d = flat(p, a.pos)
				if d < bd then
					best, bd, isQueen = hum, d, true
				end
			end
		end
	end
	return best, isQueen
end

local function targetPos(t, isQueen: boolean): Vector3?
	if isQueen then
		local root = t.Parent and t.Parent:FindFirstChild("HumanoidRootPart")
		return root and t.Health > 0 and root.Position or nil
	end
	if t.mod then
		-- a raider or another rival ant (allies fighting for you)
		if t.hp <= 0 or (t.mod == Rivals and ants[t.id] ~= t) then
			return nil
		end
		return t.pos
	end
	if t.dead or t.node then
		return nil -- gone, or safe inside the tunnels
	end
	return t.pos
end

local function bite(a, t, isQueen: boolean)
	if a.biteT > 0 then
		return
	end
	a.biteT = a.role == "Soldier" and Config.RIVALS.Soldier.BiteEvery or 1.1
	a.flag = Config.FLAG.Fight
	if isQueen then
		t:TakeDamage(a.damage * 0.6)
		local c
		for _, col in Colony.colonies do
			if col.owner.Character == t.Parent then
				c = col
			end
		end
		if c and os.clock() - (c.lastRivalBiteToast or 0) > 8 then
			c.lastRivalBiteToast = os.clock()
			G.toast(c.owner, a.nest.display .. "s are biting you! Bite back with E or run into your tunnels.", "warn")
		end
		return
	end
	if t.mod then
		t.mod.damage(t, a.damage, a)
		return
	end
	t.hp -= a.damage
	if t.hp <= 0 then
		G.Ants.kill(t, a.nest.display:lower())
	end
end

local function nearestFood(rc)
	local best, bd = nil, 420
	for _, f in Food.all() do
		if f.pieces > 0 then
			local d = flat(f.pos, rc.pos)
			if d < bd then
				best, bd = f, d
			end
		end
	end
	return best
end

local function nearestEnemySoldier(rc, pos: Vector3, range: number)
	for _, c in Colony.colonies do
		if Rivals.isAlly(rc, c) then
			continue
		end
		for _, ant in c.ants do
			if ant.cfg.Fighter and not ant.node and flat(ant.pos, pos) < range then
				return ant
			end
		end
	end
	return nil
end

-- what an ally soldier helping a player should bite
local function enemyForHelper(a)
	if a.task == "Help" then
		local c = a.helpColony
		if not c then
			return nil
		end
		local best, bd = nil, 70
		for _, e in G.Raiders.list() do
			if e.colony == c and e.hp > 0 then
				local d = flat(e.pos, a.pos)
				if d < bd then
					best, bd = e, d
				end
			end
		end
		for _, o in ants do
			if o.nest ~= a.nest and o.hp > 0 and o.raidColony == c then
				local d = flat(o.pos, a.pos)
				if d < bd then
					best, bd = o, d
				end
			end
		end
		return best
	elseif a.task == "AllyRaid" then
		local tn = a.raidNest
		local best, bd = nil, 40
		for _, o in ants do
			if o.nest == tn and o.hp > 0 then
				local d = flat(o.pos, a.pos)
				if d < bd then
					best, bd = o, d
				end
			end
		end
		return best
	end
	return nil
end

local function stepAnt(a, dt: number)
	local rc = a.nest
	a.biteT -= dt
	a.thinkT -= dt
	if a.biteT < (a.role == "Soldier" and Config.RIVALS.Soldier.BiteEvery or 1.1) - 0.35 then
		a.flag = nil
	end
	if a.wait > 0 then
		a.wait -= dt
		return
	end
	-- look around
	if a.thinkT <= 0 and a.task ~= "Fight" then
		a.thinkT = 0.4
		if a.task == "Help" or a.task == "AllyRaid" then
			local t = enemyForHelper(a)
			if t then
				a.backTask = a.task
				a.task = "Fight"
				a.target, a.targetQueen = t, false
			end
		elseif a.task == "Gift" then
			-- gift bearers just walk
		elseif a.role == "Soldier" then
			local range = a.task == "Guard" and 30 or 22
			local t, isQueen = findTarget(a, range, a.task == "Guard" and rc.pos or nil)
			if t then
				a.backTask = a.backTask or a.task
				a.task = "Fight"
				a.target, a.targetQueen = t, isQueen
			end
		else
			local s = nearestEnemySoldier(rc, a.pos, 12)
			if s and a.task ~= "Return" then
				a.task = "Return"
				a.wait = 0
			end
		end
	end
	if a.task == "Fight" then
		local t, isQueen = a.target, a.targetQueen
		local p = t and targetPos(t, isQueen)
		local tooFar = a.backTask == "Guard" and flat(a.pos, rc.pos) > 90
		if not p or flat(p, a.pos) > 45 or tooFar then
			a.task = a.backTask or "Guard"
			a.target = nil
			return
		end
		local reach = a.radius + (isQueen and 3 or 2)
		if flat(p, a.pos) <= reach then
			a.yaw = math.atan2(-(p.X - a.pos.X), -(p.Z - a.pos.Z))
			bite(a, t, isQueen)
		else
			moveToward(a, p, dt, 1.1)
		end
		return
	end
	if a.task == "Forage" then
		local f = a.foodId and Food.get(a.foodId)
		if not f or f.pieces <= 0 then
			f = nearestFood(rc)
			a.foodId = f and f.id or nil
			if not f then
				a.task = "Wander"
				return
			end
		end
		if moveToward(a, f.pos, dt) or flat(a.pos, f.pos) < f.radius + 1.5 then
			local flag, value = Food.take(f)
			if flag then
				a.carry = flag
				a.carryValue = value
				a.task = "Return"
				a.wait = 0.6
			else
				a.foodId = nil
			end
		end
	elseif a.task == "Return" then
		if moveToward(a, rc.pos, dt) then
			if a.carryValue then
				rc.food += a.carryValue
			end
			if a.stolen then
				rc.food += a.stolen
			end
			a.carry, a.carryValue, a.stolen = 0, nil, nil
			if a.role == "Worker" and rc.alive then
				a.task = "Forage"
				a.foodId = nil
				a.wait = rng:NextNumber(1, 3)
			else
				removeAnt(a)
			end
		end
	elseif a.task == "Wander" then
		if not a.goal or moveToward(a, a.goal, dt) then
			local ang, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(20, 120)
			a.goal = rc.pos + Vector3.new(math.cos(ang) * d, 0, math.sin(ang) * d)
			a.wait = rng:NextNumber(1, 3)
			if rng:NextNumber() < 0.3 then
				a.task = "Forage"
			end
		end
	elseif a.task == "Guard" then
		if not a.goal or moveToward(a, a.goal, dt) then
			local ang, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(8, 26)
			a.goal = rc.pos + Vector3.new(math.cos(ang) * d, 0, math.sin(ang) * d)
			a.wait = rng:NextNumber(1, 4)
		end
	elseif a.task == "Help" then
		-- an ally soldier guarding a player's nest until the danger is gone
		local c = a.helpColony
		local e = c and c.owner.Parent and Colony.nearestEntrance(c, a.pos)
		a.calmT = (a.calmT or 0) + dt
		if not e or a.calmT > 30 then
			a.task = "Return"
			return
		end
		if enemyForHelper(a) then
			a.calmT = 0
		end
		if not a.goal or moveToward(a, a.goal, dt) then
			local ang, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(6, 16)
			a.goal = e.pos + Vector3.new(math.cos(ang) * d, 0, math.sin(ang) * d)
			a.wait = rng:NextNumber(0.5, 1.5)
		end
	elseif a.task == "AllyRaid" then
		local tn = a.raidNest
		if not tn or not tn.alive or os.clock() > (a.giveUpAt or 0) then
			a.task = "Return"
			return
		end
		if not a.goal or moveToward(a, a.goal, dt) then
			local ang, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(4, 14)
			a.goal = tn.pos + Vector3.new(math.cos(ang) * d, 0, math.sin(ang) * d)
			a.wait = rng:NextNumber(0.3, 1)
		end
	elseif a.task == "Gift" then
		local c = a.giftColony
		local e = c and c.owner.Parent and Colony.nearestEntrance(c, a.pos)
		if not e then
			a.task = "Return"
			return
		end
		if moveToward(a, e.pos, dt) or flat(a.pos, e.pos) < 6 then
			Colony.addFood(c, a.giftValue or 0)
			G.toast(c.owner, string.format("Your %s allies brought you %d food as a gift!", rc.display:lower(), a.giftValue or 0), "good")
			a.carry, a.giftValue = 0, nil
			a.task = "Return"
			a.wait = 1
		end
	elseif a.task == "Raid" then
		local c = a.raidColony
		if not c or not c.owner.Parent then
			a.task = "Return"
			return
		end
		local e = Colony.nearestEntrance(c, a.pos)
		if not e then
			a.task = "Return"
			return
		end
		a.backTask = "Raid"
		if flat(a.pos, e.pos) > 7 + a.radius then
			moveToward(a, e.pos, dt)
		else
			a.raidT = (a.raidT or 0) + dt
			local take = math.min(1.5 * dt, c.food, 8 - (a.stolen or 0))
			if take > 0 then
				c.food -= take
				a.stolen = (a.stolen or 0) + take
				c.dirty = true
			end
			if (a.stolen or 0) >= 8 or a.raidT > 25 then
				a.task = "Return"
				a.backTask = "Return"
				if not c.raidLeftToast or os.clock() - c.raidLeftToast > 20 then
					c.raidLeftToast = os.clock()
					G.toast(c.owner, "The " .. rc.display:lower() .. "s are carrying your food home. Send soldiers to stop them!", "warn")
				end
			end
		end
	end
end

-- ---------------------------------------------------------------- war
local function conquer(rc, c)
	rc.alive = false
	siteFreeAt[rc.site] = os.clock() + Config.RIVALS.RespawnDelay
	for _, a in ants do
		if a.nest == rc then
			removeAnt(a)
		end
	end
	if rc.label then
		rc.label:Destroy()
	end
	nests[rc.id] = nil
	for _, col in Colony.colonies do
		if col.allies then
			col.allies[rc.site] = nil
		end
		if col.lootNest == rc.id or col.attackNest == rc.id then
			col.lootNest, col.attackNest = nil, nil
			col.soldierCmd = "Entrance"
			col.dirty = true
		end
	end
	if not c then
		return
	end
	local loot = math.floor(math.min(rc.food + 40, 160))
	Colony.addFood(c, loot)
	-- captured pupae hatch as your workers
	local pupae = 0
	local room = c.broodCap - #c.brood
	local nursery = Colony.findChamber(c, "Nursery") or Colony.findChamber(c, "Queen")
	if nursery then
		for _ = 1, math.min(6, room) do
			local b = { id = c.nextBrood, caste = "Worker", stage = "Pupa", t = 0 }
			c.nextBrood += 1
			table.insert(c.brood, b)
			Colony.placeBrood(c, b, nursery)
			pupae += 1
		end
	end
	c.legacy = (c.legacy or 0) + 3
	c.conquests = (c.conquests or 0) + 1
	c.soldierCmd = "Entrance"
	for _, ant in c.ants do
		if ant.task == "Storm" then
			ant.task = "Idle"
			ant.path = nil
			ant.wait = 0.5
		end
	end
	c.dirty = true
	G.event("conquer", rc.pos, rc.species)
	G.toast(c.owner, string.format("You conquered the %s colony! Your soldiers brought home %d food and %d pupae that will hatch as your workers. Legacy +3.", rc.display, loot, pupae), "good")
	for _, other in Colony.colonies do
		if other ~= c then
			G.toast(other.owner, c.owner.DisplayName .. "'s ants conquered a " .. rc.display .. " colony!", "event")
		end
	end
end

local function raid(rc)
	local best, bd = nil, math.huge
	for _, c in Colony.colonies do
		if c.level >= Config.RIVALS.RaidMinLevel and Colony.entranceCount(c) > 0 and c.loaded and not Rivals.isAlly(rc, c) then
			local d = flat(c.origin, rc.pos)
			if d < bd then
				best, bd = c, d
			end
		end
	end
	if not best or rc.pop < 15 then
		return
	end
	local n = math.min(rng:NextInteger(Config.RIVALS.RaidSize[1], Config.RIVALS.RaidSize[2]), math.floor(rc.pop / 3))
	for _ = 1, n do
		local a = spawnAnt(rc, "Soldier", "Raid")
		a.raidColony = best
		a.backTask = "Raid"
	end
	G.toast(best.owner, string.format("A war party of %d %ss is marching on your nest! Your soldiers will fight them.", n, rc.display:lower()), "event")
end

local function tickNest(rc, dt: number)
	local R = Config.RIVALS
	-- the colony grows when it has food; it also finds some food we never see
	rc.food = math.min(R.MaxFood, rc.food + 0.12 * dt)
	rc.growT += dt
	if rc.growT >= R.GrowEvery then
		rc.growT = 0
		if rc.food >= 3 and rc.pop < R.MaxPop then
			rc.food -= 3
			rc.pop += 1
			local newR = math.min(30, 9 + rc.pop * 0.3)
			if newR > rc.moundR + 1 then
				rc.moundR = newR
				G.Mound.build(rc.pos, newR, rc.id + 50)
			end
		end
	end
	-- soldiers from player colonies storming the nest
	local stormers = {}
	for _, c in Colony.colonies do
		for _, ant in c.ants do
			if ant.task == "Storm" and ant.stormNest == rc.id and flat(ant.pos, rc.pos) < 16 then
				table.insert(stormers, ant)
			end
		end
	end
	local defenders = 0
	for _, a in ants do
		if a.nest == rc and a.role == "Soldier" and flat(a.pos, rc.pos) < 32 then
			defenders += 1
		end
	end
	if #stormers > 0 then
		rc.alarmT = 20
		if defenders == 0 then
			rc.storm += dt * #stormers
			while rc.storm >= R.StormDamageEvery and rc.pop > 0 do
				rc.storm -= R.StormDamageEvery
				rc.pop -= 1
				Colony.addFood(stormers[1].colony, 1)
			end
			if rc.pop <= 0 then
				return conquer(rc, stormers[1].colony)
			end
		end
	end
	rc.alarmT -= dt
	-- allies: help when a friend is attacked, and send food gifts
	rc.allyT = (rc.allyT or 0) - dt
	if rc.allyT <= 0 then
		rc.allyT = 2
		rc.giftAt = rc.giftAt or {}
		for _, c in Colony.colonies do
			if Rivals.isAlly(rc, c) and c.loaded then
				local threatened = false
				for _, e in G.Raiders.list() do
					if e.colony == c and e.hp > 0 then
						threatened = true
					end
				end
				for _, o in ants do
					if o.raidColony == c and o.nest ~= rc then
						threatened = true
					end
				end
				if threatened and rc.pop > 6 then
					local helping = 0
					for _, o in ants do
						if o.nest == rc and o.helpColony == c then
							helping += 1
						end
					end
					if helping < R.AllyHelpers then
						local h = spawnAnt(rc, "Soldier", "Help")
						h.helpColony = c
						if helping == 0 then
							G.toast(c.owner, "Your " .. rc.display:lower() .. " allies are sending soldiers to help you!", "event")
						end
					end
				end
				local at = rc.giftAt[c.userId]
				if not at then
					rc.giftAt[c.userId] = os.clock() + rng:NextNumber(R.AllyGiftEvery[1], R.AllyGiftEvery[2])
				elseif os.clock() > at and rc.food > 30 then
					rc.giftAt[c.userId] = os.clock() + rng:NextNumber(R.AllyGiftEvery[1], R.AllyGiftEvery[2])
					rc.food -= R.AllyGift
					local g = spawnAnt(rc, "Worker", "Gift")
					g.giftColony = c
					g.giftValue = R.AllyGift
					g.carry = 1
				end
			end
		end
	end
	-- ants on the surface come from the colony's population
	rc.spawnT = (rc.spawnT or 0) - dt
	if rc.spawnT <= 0 then
		rc.spawnT = 1
		local onSurface = surfaceCount(rc)
		local foragers = surfaceCount(rc, "Worker")
		local guards = 0
		for _, a in ants do
			if a.nest == rc and a.role == "Soldier" and (a.task == "Guard" or a.backTask == "Guard") then
				guards += 1
			end
		end
		local wantGuards = math.min(R.MaxGuards, 1 + math.floor(rc.pop * 0.1))
		if rc.alarmT > 0 then
			wantGuards = math.min(16, math.max(wantGuards, math.floor(rc.pop * 0.5)))
		end
		if guards < wantGuards and onSurface < rc.pop then
			spawnAnt(rc, "Soldier", "Guard")
		elseif foragers < math.min(R.MaxForagers, math.floor(rc.pop * 0.25)) and onSurface < rc.pop then
			spawnAnt(rc, "Worker", "Forage")
		end
	end
	if os.clock() > rc.nextRaid then
		rc.nextRaid = os.clock() + rng:NextNumber(R.RaidInterval[1], R.RaidInterval[2])
		raid(rc)
	end
end

function Rivals.tick(dt: number)
	for _, rc in nests do
		if rc.alive then
			local ok, err = pcall(tickNest, rc, dt)
			if not ok then
				warn("[Rivals] nest: ", err)
			end
		end
	end
	for _, a in ants do
		local ok, err = pcall(stepAnt, a, dt)
		if not ok then
			warn("[Rivals] ", err)
			removeAnt(a)
		end
	end
	-- labels every so often
	Rivals.labelT = (Rivals.labelT or 0) - dt
	if Rivals.labelT <= 0 then
		Rivals.labelT = 2
		for _, rc in nests do
			refreshLabel(rc)
		end
	end
end

function Rivals.damage(a, amount: number, by)
	if a.hp <= 0 then
		return
	end
	a.hp -= amount
	a.nest.alarmT = math.max(a.nest.alarmT, 10)
	-- fight back against whoever bites
	if by and a.task ~= "Fight" then
		if by.queen and by.colony then
			local char = by.colony.owner.Character
			local hum = char and char:FindFirstChildOfClass("Humanoid")
			if hum then
				a.backTask = a.task ~= "Fight" and a.task or a.backTask
				a.task, a.target, a.targetQueen = "Fight", hum, true
			end
		elseif by.pos then
			a.backTask = a.task ~= "Fight" and a.task or a.backTask
			a.task, a.target, a.targetQueen = "Fight", by, false
		end
	end
	if a.hp <= 0 then
		removeAnt(a)
		local rc = a.nest
		local c = by and (by.colony or by.raidFor)
		-- a food raid never wipes a nest out: the last ants hide with their queen
		local floor = (c and c.lootNest == rc.id) and 1 or 0
		rc.pop = math.max(floor, rc.pop - 1)
		G.event("death", a.pos, a.code)
		local f = Food.spawn("Insect", a.pos, a.role == "Soldier" and 5 or 3)
		if c and f then
			c.known[f.id] = true
			c.dirty = true
		end
		if c and a.role == "Soldier" and os.clock() - (c.lastRivalKillToast or 0) > 10 then
			c.lastRivalKillToast = os.clock()
			G.toast(c.owner, "Your ants killed a " .. rc.display:lower() .. " soldier!", "good")
		end
		if rc.alive and rc.pop <= 0 then
			conquer(rc, c)
		end
	end
end

-- a rival ant one of our soldiers should fight: near the soldier, or near
-- one of our nest entrances (war parties)
function Rivals.findThreat(c, pos: Vector3, sight: number)
	local best, bd = nil, math.huge
	for _, a in ants do
		if a.hp > 0 and not Rivals.isAlly(a.nest, c) and a.task ~= "Gift" and a.helpColony ~= c and a.raidFor ~= c then
			local d = flat(a.pos, pos)
			local near = d < sight
			if not near and (a.task == "Raid" or a.backTask == "Raid") and a.raidColony == c then
				local e = Colony.nearestEntrance(c, a.pos)
				near = e ~= nil and flat(e.pos, a.pos) < sight * 1.4
			end
			if near and d < bd then
				best, bd = a, d
			end
		end
	end
	return best
end

function Rivals.nearestSoldier(pos: Vector3, range: number, c)
	local best, bd = nil, range
	for _, a in ants do
		if a.role == "Soldier" and not Rivals.isAlly(a.nest, c) and a.helpColony ~= c and a.raidFor ~= c then
			local d = flat(a.pos, pos) - a.radius
			if d < bd and math.abs(a.pos.Y - pos.Y) < 10 then
				best, bd = a, d
			end
		end
	end
	return best
end

function Rivals.nearestAnt(pos: Vector3, range: number, c)
	local best, bd = nil, range
	for _, a in ants do
		if not Rivals.isAlly(a.nest, c) and a.helpColony ~= c and a.raidFor ~= c then
			local d = flat(a.pos, pos) - a.radius
			if d < bd and math.abs(a.pos.Y - pos.Y) < 10 then
				best, bd = a, d
			end
		end
	end
	return best
end

function Rivals.removeColony(c)
	for _, a in ants do
		if a.raidColony == c or a.helpColony == c or a.giftColony == c or a.raidFor == c then
			a.raidColony, a.helpColony, a.giftColony, a.raidFor = nil, nil, nil, nil
			a.task = "Return"
		end
		if a.target and not a.targetQueen and a.target.colony == c then
			a.target = nil
			a.task = a.backTask or "Return"
		end
	end
end

-- ---------------------------------------------------------------- diplomacy and raids
function Rivals.allyCost(rc): number
	return math.floor(Config.RIVALS.AllyCostBase + rc.pop * Config.RIVALS.AllyCostPerAnt)
end

function Rivals.makeAlly(c, id: number)
	local rc = Rivals.getNest(id)
	if not rc then
		return G.toast(c.owner, "That colony is gone.", "warn")
	end
	if Rivals.isAlly(rc, c) then
		return G.toast(c.owner, "They are already your allies.", "info")
	end
	if c.lootNest == id or c.attackNest == id then
		return G.toast(c.owner, "They won't trust you while your soldiers attack them. Stop the raid first.", "warn")
	end
	local cost = Rivals.allyCost(rc)
	if c.food < cost then
		return G.toast(c.owner, string.format("You need %d food as a gift to make the %s colony your ally.", cost, rc.display), "warn")
	end
	c.food -= cost
	c.allies = c.allies or {}
	c.allies[rc.site] = true
	-- call off their war parties and fights against you
	for _, a in ants do
		if a.nest == rc then
			if a.raidColony == c then
				a.raidColony = nil
				a.task = "Return"
			elseif a.task == "Fight" and (a.targetQueen or (a.target and a.target.colony == c)) then
				a.target = nil
				a.task = a.backTask == "Raid" and "Return" or (a.backTask or "Guard")
			end
		end
	end
	c.dirty = true
	G.event("join", rc.pos, rc.species)
	G.toast(c.owner, string.format("The %s colony is now your ally! They won't attack you, they help fight raiders at your nest, send food gifts and join your raids.", rc.display), "good")
	Colony.checkObjectives(c)
end

function Rivals.breakAlly(c, id: number)
	local rc = Rivals.getNest(id)
	if rc and c.allies then
		c.allies[rc.site] = nil
		for _, a in ants do
			if a.nest == rc and (a.helpColony == c or a.giftColony == c or a.raidFor == c) then
				a.helpColony, a.giftColony, a.raidFor = nil, nil, nil
				a.task = "Return"
			end
		end
		c.dirty = true
		G.toast(c.owner, "You ended the alliance with the " .. rc.display .. " colony.", "info")
	end
end

-- workers stealing from a nest during a food raid
function Rivals.steal(rc, amount: number): number
	local take = math.min(rc.food, amount)
	if take <= 0 then
		return 0
	end
	rc.food -= take
	rc.alarmT = math.max(rc.alarmT, 20)
	-- they will want revenge
	rc.nextRaid = math.min(rc.nextRaid, os.clock() + 150)
	return take
end

-- allies send soldiers to help with your raid on another nest
function Rivals.jointRaid(c, target)
	local sent, names = 0, {}
	for _, rc in nests do
		if rc.alive and rc ~= target and Rivals.isAlly(rc, c) and rc.pop > 8 then
			for _ = 1, Config.RIVALS.JointRaidSoldiers do
				local a = spawnAnt(rc, "Soldier", "AllyRaid")
				a.raidNest = target
				a.raidFor = c
				a.giveUpAt = os.clock() + 150
				sent += 1
			end
			table.insert(names, rc.display:lower() .. "s")
		end
	end
	if sent > 0 then
		G.toast(c.owner, string.format("Your allies join the raid! %d %s are marching with your soldiers.", sent, table.concat(names, " and ")), "event")
	end
end

-- the list in the Rivals tab
function Rivals.listFor(c)
	local out = {}
	for _, rc in nests do
		if rc.alive then
			local raidingYou = false
			for _, a in ants do
				if a.nest == rc and a.raidColony == c then
					raidingYou = true
				end
			end
			table.insert(out, {
				id = rc.id,
				name = rc.display,
				species = rc.species,
				pop = math.floor(rc.pop),
				food = math.floor(rc.food),
				dist = math.floor(flat(rc.pos, c.origin)),
				ally = Rivals.isAlly(rc, c),
				cost = Rivals.allyCost(rc),
				raidingYou = raidingYou,
				x = rc.pos.X,
				z = rc.pos.Z,
			})
		end
	end
	table.sort(out, function(a, b)
		return a.dist < b.dist
	end)
	return out
end

-- for the map
function Rivals.summary()
	local out = {}
	for _, rc in nests do
		if rc.alive then
			table.insert(out, { x = rc.pos.X, z = rc.pos.Z, species = rc.species, name = rc.display, pop = math.floor(rc.pop) })
		end
	end
	return out
end

return Rivals
