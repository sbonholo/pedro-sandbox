-- Raiders: ground beetles and wolf spiders that walk in from the lawn to raid
-- a colony. They bite ants (and the queen) above ground, steal a little food at
-- the entrance, and run off when badly hurt. Soldier ants hunt them down.
-- Raiders never go into tunnels, so a colony can lose food or a few ants, but
-- never everything. Dead raiders become food that workers carry home.
local Raiders = {}
local G, Config, Soil, Colony, Food

local enemies = {} -- [id] = raider
local nextId = 60001
local rng = Random.new()
local CODE = { Beetle = 4, Spider = 5 }
Raiders.CODE = CODE

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Raiders.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
	Food = g.Food
end

local Forest = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Forest"))

local function groundAt(x: number, z: number): Vector3
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 25, z), Vector3.new(0, -60, 0), terrainOnly)
	return hit and hit.Position or Vector3.new(x, y0, z)
end

local function flatDist(a: Vector3, b: Vector3): number
	return Vector3.new(a.X - b.X, 0, a.Z - b.Z).Magnitude
end

function Raiders.get(id: number?)
	return id and enemies[id] or nil
end

function Raiders.list()
	return enemies
end

function Raiders.activeFor(c): number
	local n = 0
	for _, e in enemies do
		if e.colony == c then
			n += 1
		end
	end
	return n
end

local function pickKind(): string
	local total = 0
	for _, d in Config.ENEMIES do
		total += d.Weight
	end
	local r = rng:NextNumber(0, total)
	for kind, d in Config.ENEMIES do
		r -= d.Weight
		if r <= 0 then
			return kind
		end
	end
	return "Beetle"
end

function Raiders.spawn(c, kind: string?)
	local ent = Colony.nearestEntrance(c, c.origin)
	if not ent then
		return nil
	end
	kind = kind or pickKind()
	local cfg = Config.ENEMIES[kind]
	local a = rng:NextNumber(0, math.pi * 2)
	local d = rng:NextNumber(Config.RAIDS.SpawnDistance[1], Config.RAIDS.SpawnDistance[2])
	local x = math.clamp(ent.pos.X + math.cos(a) * d, -Config.WORLD.HalfSize + 30, Config.WORLD.HalfSize - 30)
	local z = math.clamp(ent.pos.Z + math.sin(a) * d, -Config.WORLD.HalfSize + 30, Config.WORLD.HalfSize - 30)
	local start = groundAt(x, z)
	local e = {
		id = nextId,
		kind = kind,
		cfg = cfg,
		colony = c,
		pos = start,
		home = start,
		yaw = 0,
		hp = cfg.HP,
		maxHp = cfg.HP,
		state = "Approach",
		biteT = 0,
		stolen = 0,
		radius = cfg.Scale * 2.2,
		hitT = 0,
		mod = Raiders,
	}
	nextId = nextId >= 65000 and 60001 or nextId + 1
	enemies[e.id] = e
	local hint = c.counts.Soldier == 0 and " Lay soldier eggs to fight raiders (Q in the Queen Chamber picks the egg type)." or " Your soldiers will attack it."
	G.toast(c.owner, "A " .. cfg.Display .. " is coming to raid your nest!" .. hint, "event")
	return e
end

local function remove(e)
	enemies[e.id] = nil
end

local function die(e)
	remove(e)
	local c = e.colony
	G.event("death", e.pos, e.kind)
	local f = Food.spawnInsect(e.kind, e.pos)
	if f and c then
		c.known[f.id] = true
		c.dirty = true
	end
	if c then
		G.toast(c.owner, "Your ants killed the " .. e.cfg.Display .. "! Workers will carry it home as food.", "good")
	end
end

function Raiders.damage(e, amount: number, by)
	if e.hp <= 0 then
		return
	end
	e.hp -= amount
	e.hitT = 0.3
	e.lastHitBy = by
end

local function moveToward(e, target: Vector3, dt: number)
	local flat = Vector3.new(target.X - e.pos.X, 0, target.Z - e.pos.Z)
	local d = flat.Magnitude
	if d < 0.05 then
		return
	end
	local stepLen = math.min(e.cfg.Speed * dt, d)
	local nx, nz = e.pos.X + flat.X / d * stepLen, e.pos.Z + flat.Z / d * stepLen
	nx, nz = Forest.pushOut(nx, nz, 2) -- slide around tree trunks and logs
	e.pos = groundAt(nx, nz)
	e.yaw = math.atan2(-flat.X, -flat.Z)
end

-- nearest ant or queen to bite: soldiers biting it first, then anyone close
local function pickPrey(e)
	local c = e.colony
	local best, bd, isQueen = nil, 11 + e.radius, false
	for _, ant in c.ants do
		if not ant.node then
			local d = flatDist(ant.pos, e.pos)
			if ant.enemyId == e.id then
				d -= 4 -- fight back against attackers first
			end
			if d < bd and math.abs(ant.pos.Y - e.pos.Y) < 8 then
				best, bd = ant, d
			end
		end
	end
	local char = c.owner and c.owner.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if root and hum and hum.Health > 0 then
		local p = root.Position
		local onSurface = p.Y > Soil.surfaceHeight(p.X, p.Z) - 3
		local d = flatDist(p, e.pos)
		if onSurface and d < bd then
			best, bd, isQueen = hum, d, true
		end
	end
	return best, bd, isQueen
end

local function bite(e, prey, isQueen: boolean)
	if e.biteT > 0 then
		return
	end
	e.biteT = e.cfg.BiteEvery
	if isQueen then
		prey:TakeDamage(Config.RAIDS.QueenDamage)
		G.toast(e.colony.owner, "The " .. e.cfg.Display .. " is biting you! Bite back with E or run into your tunnels.", "warn")
		return
	end
	prey.hp -= e.cfg.Damage
	if prey.hp <= 0 then
		G.Ants.kill(prey, e.cfg.Display)
	end
end

local function step(e, dt: number)
	local c = e.colony
	if not c or not c.owner.Parent then
		return remove(e)
	end
	if e.hp <= 0 then
		return die(e)
	end
	e.biteT -= dt
	e.hitT -= dt
	if e.state ~= "Flee" and e.hp < e.maxHp * 0.25 then
		e.state = "Flee"
		G.toast(c.owner, "The " .. e.cfg.Display .. " is running away! Chase it down.", "good")
	end
	if e.state == "Flee" then
		local away = e.pos + (e.pos - (Colony.nearestEntrance(c, e.pos) or { pos = c.origin }).pos) * Vector3.new(1, 0, 1)
		moveToward(e, flatDist(e.pos, e.home) > 20 and e.home or away, dt * 1.1)
		if flatDist(e.pos, c.origin) > Config.PLOT_RADIUS + 120 then
			remove(e)
		end
		return
	end
	local prey, d, isQueen = pickPrey(e)
	if prey then
		local target = isQueen and prey.Parent.HumanoidRootPart.Position or prey.pos
		if d <= e.radius + 2.5 then
			e.yaw = math.atan2(-(target.X - e.pos.X), -(target.Z - e.pos.Z))
			bite(e, prey, isQueen)
		else
			moveToward(e, target, dt)
		end
		return
	end
	if e.state == "Approach" then
		local ent = Colony.nearestEntrance(c, e.pos)
		if not ent then
			e.state = "Flee"
			return
		end
		if flatDist(e.pos, ent.pos) < 7 + e.radius then
			e.state = "Raid"
			e.raidT = 8
			G.toast(c.owner, "A " .. e.cfg.Display .. " is stealing food at your nest entrance!", "warn")
		else
			moveToward(e, ent.pos, dt)
		end
	elseif e.state == "Raid" then
		e.raidT -= dt
		local take = math.min(1.8 * dt, c.food, e.cfg.Steal - e.stolen)
		if take > 0 then
			c.food -= take
			e.stolen += take
			c.dirty = true
		end
		if e.raidT <= 0 or e.stolen >= e.cfg.Steal then
			e.state = "Flee"
			G.toast(c.owner, "The " .. e.cfg.Display .. " stole " .. math.floor(e.stolen) .. " food and left.", "warn")
		end
	end
end

function Raiders.tick(dt: number)
	for _, e in enemies do
		local ok, err = pcall(step, e, dt)
		if not ok then
			warn("[Raiders] ", err)
			remove(e)
		end
	end
end

-- start raids on colonies big enough to defend themselves
function Raiders.schedule()
	local now = os.clock()
	for _, c in Colony.colonies do
		if Colony.population(c) >= Config.RAIDS.MinPopulation and Colony.entranceCount(c) > 0 then
			if not c.nextRaid then
				c.nextRaid = now + Config.RAIDS.FirstDelay
			elseif now >= c.nextRaid then
				c.nextRaid = now + rng:NextNumber(Config.RAIDS.Interval[1], Config.RAIDS.Interval[2])
				if Raiders.activeFor(c) < Config.RAIDS.MaxActive then
					Raiders.spawn(c)
				end
			end
		end
	end
end

-- the threat a soldier should go after: close to it, or close to its nest
function Raiders.findThreat(c, pos: Vector3, sight: number)
	local best, bd = nil, math.huge
	for _, e in enemies do
		if e.hp > 0 then
			local d = (e.pos - pos).Magnitude
			local near = d < sight
			if not near and e.colony == c then
				local ent = Colony.nearestEntrance(c, e.pos)
				near = ent ~= nil and flatDist(ent.pos, e.pos) < sight * 1.4
			end
			if near and d < bd then
				best, bd = e, d
			end
		end
	end
	return best
end

function Raiders.nearest(pos: Vector3, range: number)
	local best, bd = nil, range
	for _, e in enemies do
		local d = flatDist(e.pos, pos) - e.radius
		if e.hp > 0 and d < bd and math.abs(e.pos.Y - pos.Y) < 10 then
			best, bd = e, d
		end
	end
	return best
end

-- the queen bites with E
local lastBite = {}
function Raiders.queenBite(player: Player)
	local now = os.clock()
	if now - (lastBite[player] or 0) < Config.RAIDS.QueenBiteCooldown then
		return
	end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local e = Raiders.nearest(root.Position, 7)
	if e then
		lastBite[player] = now
		Raiders.damage(e, Config.RAIDS.QueenBite, nil)
		char:SetAttribute("BiteUntil", workspace:GetServerTimeNow() + 0.4)
	end
end

function Raiders.removeColony(c)
	for _, e in enemies do
		if e.colony == c then
			remove(e)
		end
	end
end

return Raiders
