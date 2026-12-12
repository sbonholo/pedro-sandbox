-- Critters: crickets, grasshoppers, caterpillars, earthworms, ladybugs, pill
-- bugs and butterflies living in the backyard. They wander, hop, fly, roll up
-- or burrow. Ants hunt them: soldiers chase anything close, groups of workers
-- catch the slow ones, the queen bites with E. A caught bug becomes food.
local Critters = {}
local G, Config, Soil, Food

local bugs = {} -- [id] = critter
local nextId = 50001
local rng = Random.new()

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

local RADIUS = { Cricket = 4, Grasshopper = 5, Caterpillar = 6, Earthworm = 7, Ladybug = 3, PillBug = 3.5, Butterfly = 4 }

function Critters.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Food = g.Food
end

local Forest = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Forest"))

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

function Critters.get(id: number)
	return bugs[id]
end

function Critters.list()
	return bugs
end

local function pickKind(): string
	local total = 0
	for _, k in Config.CRITTER_ORDER do
		total += Config.CRITTERS[k].Weight
	end
	local r = rng:NextNumber(0, total)
	for _, k in Config.CRITTER_ORDER do
		r -= Config.CRITTERS[k].Weight
		if r <= 0 then
			return k
		end
	end
	return "Cricket"
end

-- players' queens and colonies: bugs only think when someone is near
local function focusPoints()
	local pts = {}
	for _, c in G.Colony.colonies do
		table.insert(pts, c.origin)
		local char = c.owner.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root then
			table.insert(pts, root.Position)
		end
	end
	return pts
end

function Critters.spawn(kind: string, pos: Vector3)
	local cfg = Config.CRITTERS[kind]
	local b = {
		id = nextId,
		kind = kind,
		cfg = cfg,
		pos = pos,
		ground = pos.Y,
		yaw = rng:NextNumber(-math.pi, math.pi),
		hp = cfg.HP,
		maxHp = cfg.HP,
		radius = RADIUS[kind] * cfg.Scale,
		state = cfg.Flier and "Fly" or "Walk",
		wait = rng:NextNumber(0, 3),
		flag = 0,
		mod = Critters,
		hitT = 0,
		thinkT = 0,
		altitude = cfg.Flier and rng:NextNumber(14, 36) or 0,
		code = Config.SNAP_CODE[kind],
	}
	repeat
		nextId = nextId >= 57999 and 50001 or nextId + 1
	until not bugs[nextId]
	bugs[b.id] = b
	return b
end

-- keep the backyard full of bugs; new ones appear away from the queens
function Critters.ensure()
	local pts = focusPoints()
	-- bugs far from every queen wander off; new ones turn up near the colonies
	if #pts > 0 then
		for id, b in bugs do
			local far = true
			for _, p in pts do
				if flat(p, b.pos) < 900 then
					far = false
					break
				end
			end
			if far and rng:NextNumber() < 0.25 then
				bugs[id] = nil
			end
		end
	end
	local n = 0
	for _ in bugs do
		n += 1
	end
	local tries = 0
	while n < Config.WILDLIFE.Target and tries < 60 do
		tries += 1
		local x, z
		-- most bugs live around the colonies so there is always something to hunt
		if #pts > 0 and rng:NextNumber() < 0.6 then
			local base = pts[rng:NextInteger(1, #pts)]
			local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(70, 320)
			x, z = base.X + math.cos(a) * d, base.Z + math.sin(a) * d
		else
			x, z = rng:NextNumber(-lim(), lim()), rng:NextNumber(-lim(), lim())
		end
		x, z = math.clamp(x, -lim(), lim()), math.clamp(z, -lim(), lim())
		local tooClose = false
		for _, p in pts do
			if flat(p, Vector3.new(x, 0, z)) < 55 then
				tooClose = true
				break
			end
		end
		if not tooClose then
			Critters.spawn(pickKind(), groundAt(x, z))
			n += 1
		end
	end
end

-- ---------------------------------------------------------------- movement
local function stepToward(b, target: Vector3, speed: number, dt: number): boolean
	local d = Vector3.new(target.X - b.pos.X, 0, target.Z - b.pos.Z)
	local dist = d.Magnitude
	if dist < 0.5 then
		return true
	end
	local step = math.min(speed * dt, dist)
	local nx, nz = b.pos.X + d.X / dist * step, b.pos.Z + d.Z / dist * step
	nx, nz = math.clamp(nx, -lim(), lim()), math.clamp(nz, -lim(), lim())
	nx, nz = Forest.pushOut(nx, nz, 2) -- slide around tree trunks and logs
	local g = groundAt(nx, nz)
	b.ground = g.Y
	b.pos = Vector3.new(nx, g.Y + b.altitude, nz)
	b.yaw = math.atan2(-d.X, -d.Z)
	return step >= dist - 0.01
end

local function wanderTarget(b, range: number): Vector3
	local a = rng:NextNumber(0, math.pi * 2)
	local d = rng:NextNumber(range * 0.3, range)
	return Vector3.new(math.clamp(b.pos.X + math.cos(a) * d, -lim(), lim()), 0, math.clamp(b.pos.Z + math.sin(a) * d, -lim(), lim()))
end

-- the nearest ant or queen (any colony, rivals too) close to a bug
local function nearestThreat(b, range: number): Vector3?
	local best, bd = nil, range
	for _, c in G.Colony.colonies do
		for _, ant in c.ants do
			if not ant.node then
				local d = flat(ant.pos, b.pos)
				if d < bd then
					best, bd = ant.pos, d
				end
			end
		end
		local char = c.owner.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root then
			local d = flat(root.Position, b.pos)
			if d < bd and math.abs(root.Position.Y - b.pos.Y) < 12 then
				best, bd = root.Position, d
			end
		end
	end
	return best
end

local function startHop(b, away: Vector3?)
	local hop = b.cfg.Hop
	local dir
	if away then
		dir = Vector3.new(b.pos.X - away.X, 0, b.pos.Z - away.Z)
		if dir.Magnitude < 0.1 then
			dir = Vector3.xAxis
		end
		dir = dir.Unit
		local a = rng:NextNumber(-0.6, 0.6)
		dir = Vector3.new(dir.X * math.cos(a) - dir.Z * math.sin(a), 0, dir.X * math.sin(a) + dir.Z * math.cos(a))
	else
		local a = rng:NextNumber(0, math.pi * 2)
		dir = Vector3.new(math.cos(a), 0, math.sin(a))
	end
	local dist = hop[1] * rng:NextNumber(0.7, 1.2)
	local to = b.pos + dir * dist
	to = Vector3.new(math.clamp(to.X, -lim(), lim()), 0, math.clamp(to.Z, -lim(), lim()))
	b.state = "Hop"
	b.hopFrom = Vector3.new(b.pos.X, b.ground, b.pos.Z)
	b.hopTo = groundAt(to.X, to.Z)
	b.hopT = 0
	b.hopDur = 0.55 + dist / 40
	b.hopH = hop[2]
	b.yaw = math.atan2(-dir.X, -dir.Z)
	b.flag = Config.FLAG.Fly
end

local function startFly(b, away: Vector3?)
	b.state = "Fly"
	b.flyTarget = wanderTarget(b, 160)
	if away then
		local dir = Vector3.new(b.pos.X - away.X, 0, b.pos.Z - away.Z)
		if dir.Magnitude > 0.1 then
			local t = b.pos + dir.Unit * rng:NextNumber(80, 160)
			b.flyTarget = Vector3.new(math.clamp(t.X, -lim(), lim()), 0, math.clamp(t.Z, -lim(), lim()))
		end
	end
	b.flyT = 0
	b.flag = Config.FLAG.Fly
end

local function step(b, dt: number)
	b.hitT -= dt
	b.thinkT -= dt
	local cfg = b.cfg
	if b.state == "Hop" then
		b.hopT += dt
		local u = math.clamp(b.hopT / b.hopDur, 0, 1)
		local p = b.hopFrom:Lerp(b.hopTo, u)
		b.pos = p + Vector3.new(0, math.sin(math.pi * u) * b.hopH, 0)
		if u >= 1 then
			b.ground = b.hopTo.Y
			b.state = "Walk"
			b.flag = 0
			b.wait = rng:NextNumber(0.4, 2)
		end
		return
	elseif b.state == "Fly" then
		b.flyT = (b.flyT or 0) + dt
		local want = cfg.Flier and b.altitude or 22
		b.altitude += math.clamp(want - b.altitude, -8 * dt, 8 * dt)
		if not b.flyTarget then
			b.flyTarget = wanderTarget(b, 140)
		end
		local arrived = stepToward(b, b.flyTarget, cfg.Flier and cfg.Speed or 10, dt)
		b.pos = Vector3.new(b.pos.X, b.ground + b.altitude + math.sin(os.clock() * 3 + b.id) * 1.2, b.pos.Z)
		if arrived then
			if cfg.Flier and rng:NextNumber() < 0.7 then
				b.flyTarget = wanderTarget(b, 140)
				b.altitude = rng:NextNumber(12, 40)
			else
				b.state = "Land"
			end
		end
		return
	elseif b.state == "Land" then
		b.altitude = math.max(0, b.altitude - 10 * dt)
		b.pos = Vector3.new(b.pos.X, b.ground + b.altitude, b.pos.Z)
		if b.altitude <= 0 then
			b.state = "Walk"
			b.flag = 0
			b.wait = cfg.Flier and rng:NextNumber(4, 9) or rng:NextNumber(1, 3)
		end
		return
	elseif b.state == "Roll" then
		b.rollT -= dt
		if b.rollT <= 0 then
			b.state = "Walk"
			b.flag = 0
			b.wait = 0.5
		end
		return
	elseif b.state == "Burrow" then
		b.burrowT -= dt
		if b.burrowT <= 0 then
			-- come up somewhere nearby
			local t = wanderTarget(b, 40)
			local g = groundAt(t.X, t.Z)
			b.pos = g
			b.ground = g.Y
			b.state = "Walk"
			b.flag = 0
			b.wait = 1
		end
		return
	end
	-- Walk
	if b.thinkT <= 0 then
		b.thinkT = 0.4
		local scared = b.hitT > 0 and 30 or nil
		local threat = nearestThreat(b, cfg.Slow and 7 or 14)
		if threat or scared then
			local from = threat or b.pos - Vector3.new(math.sin(b.yaw), 0, math.cos(b.yaw))
			if cfg.Hop then
				return startHop(b, from)
			elseif cfg.Flier or (cfg.Flies and b.hitT > 0 and rng:NextNumber() < 0.3) then
				return startFly(b, from)
			elseif cfg.Rolls and b.hitT > 0 and rng:NextNumber() < 0.5 then
				b.state = "Roll"
				b.rollT = rng:NextNumber(2.5, 4.5)
				b.flag = Config.FLAG.Rolled
				return
			elseif cfg.Burrows and b.hitT > 0 and rng:NextNumber() < 0.12 then
				b.state = "Burrow"
				b.burrowT = rng:NextNumber(10, 20)
				b.flag = Config.FLAG.Hidden
				return
			elseif threat then
				-- slow bugs crawl away as fast as they can
				local away = b.pos + (b.pos - threat) * Vector3.new(1, 0, 1)
				b.target = Vector3.new(away.X, 0, away.Z)
				b.wait = 0
			end
		end
	end
	if b.wait > 0 then
		b.wait -= dt
		return
	end
	if not b.target then
		if cfg.Flier then
			return startFly(b, nil)
		end
		if cfg.Hop and rng:NextNumber() < 0.35 then
			return startHop(b, nil)
		end
		if cfg.Burrows and rng:NextNumber() < 0.04 then
			b.state = "Burrow"
			b.burrowT = rng:NextNumber(15, 30)
			b.flag = Config.FLAG.Hidden
			return
		end
		b.target = wanderTarget(b, cfg.Slow and 25 or 45)
	end
	if stepToward(b, b.target, cfg.Speed, dt) then
		b.target = nil
		b.wait = rng:NextNumber(1, 4)
	end
end

function Critters.tick(dt: number)
	-- how many ants are biting each bug (so hunters spread out)
	for _, b in bugs do
		b.hunters = 0
	end
	for _, c in G.Colony.colonies do
		for _, ant in c.ants do
			local b = ant.task == "Fight" and ant.enemyId and bugs[ant.enemyId]
			if b then
				b.hunters += 1
			end
		end
	end
	local pts = focusPoints()
	local range = Config.WILDLIFE.ActiveRange
	for _, b in bugs do
		local active = false
		for _, p in pts do
			if flat(p, b.pos) < range then
				active = true
				break
			end
		end
		if active then
			local ok, err = pcall(step, b, dt)
			if not ok then
				warn("[Critters] ", err)
				b.state = "Walk"
				b.target = nil
				b.wait = 2
			end
		end
	end
end

-- ---------------------------------------------------------------- hunting
local function catchable(b): boolean
	return b.hp > 0 and b.state ~= "Burrow" and b.state ~= "Fly" and b.state ~= "Hop" and b.altitude < 3
end

-- nearest bug a hunter can reach; slowOnly for workers
function Critters.findPrey(pos: Vector3, range: number, any: boolean?)
	local best, bd = nil, range
	for _, b in bugs do
		if catchable(b) and (any or (b.hunters or 0) < Config.WILDLIFE.MaxHuntersPerBug) then
			local d = flat(b.pos, pos) - b.radius
			if d < bd and math.abs(b.pos.Y - pos.Y) < 10 then
				best, bd = b, d
			end
		end
	end
	return best
end

function Critters.findSlowPrey(pos: Vector3, range: number)
	local best, bd = nil, range
	for _, b in bugs do
		if b.cfg.Slow and catchable(b) and (b.hunters or 0) < Config.WILDLIFE.MaxHuntersPerBug then
			local d = flat(b.pos, pos) - b.radius
			if d < bd and math.abs(b.pos.Y - pos.Y) < 8 then
				best, bd = b, d
			end
		end
	end
	return best
end

local function die(b, by)
	bugs[b.id] = nil
	local c = by and by.colony
	G.event("death", b.pos, b.kind)
	local f = Food.spawnInsect(b.kind, Vector3.new(b.pos.X, b.ground, b.pos.Z))
	if f and c then
		c.known[f.id] = true
		c.dirty = true
		local now = os.clock()
		if now - (c.lastPreyToast or 0) > 8 then
			c.lastPreyToast = now
			local who = by.queen and "You" or "Your ants"
			G.toast(c.owner, who .. " caught " .. G.article(b.cfg.Display) .. "! Workers will carry it home as food.", "good")
		end
	end
end

function Critters.damage(b, amount: number, by)
	if b.hp <= 0 or b.state == "Burrow" then
		return
	end
	if b.state == "Roll" then
		amount *= 0.3 -- armoured ball
	end
	b.hp -= amount
	b.hitT = 1.2
	if b.hp <= 0 then
		die(b, by)
	end
end

return Critters
