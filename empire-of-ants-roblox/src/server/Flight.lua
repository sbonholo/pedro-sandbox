-- Flight: the mating flight season. Every few in-game hours the air fills
-- with winged queens. Princesses raised in your colony climb the ant hill and
-- fly away to start new colonies (+Legacy). Young queens from other nests
-- flutter down, drop their wings and dig in somewhere; sometimes one lands
-- next to your nest and asks to join. A Yes / No box pops up on your screen
-- (or walk to her and press E). Yes: she walks into your nest and becomes a
-- helper queen who lays eggs by herself, so your colony grows faster.
local Flight = {}
local G, Config, Soil, Colony

local queens = {} -- [id] = wild queen
local nextId = 58001
local rng = Random.new()
local season = { active = false, endsAt = 0, nextAt = 0 }

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Flight.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
	season.nextAt = os.clock() + Config.FLIGHT.FirstDelay
end

local function groundAt(x: number, z: number): Vector3
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 60, z), Vector3.new(0, -100, 0), terrainOnly)
	return hit and hit.Position or Vector3.new(x, y0, z)
end

function Flight.active(): boolean
	return season.active
end

function Flight.list()
	return queens
end

function Flight.helperCount(c): number
	return c.counts.Queen or 0
end

local function spawnQueen(land: Vector3, forColony)
	local id = nextId
	repeat
		nextId = nextId >= 59999 and 58001 or nextId + 1
	until not queens[nextId]
	local start = land + Vector3.new(rng:NextNumber(-60, 60), rng:NextNumber(110, 170), rng:NextNumber(-60, 60))
	local q = {
		id = id,
		pos = start,
		from = start,
		land = land,
		yaw = rng:NextNumber(-math.pi, math.pi),
		state = "Fall",
		t = 0,
		dur = (start - land).Magnitude / rng:NextNumber(9, 13),
		colony = forColony,
		hp = 100,
		maxHp = 100,
		code = Config.SNAP_CODE.WildQueen,
	}
	queens[id] = q
	return q
end

function Flight.startSeason()
	season.active = true
	season.endsAt = os.clock() + Config.FLIGHT.Duration
	local H = Config.WORLD.HalfSize - 60
	for _ = 1, Config.FLIGHT.WildQueens do
		spawnQueen(groundAt(rng:NextNumber(-H, H), rng:NextNumber(-H, H)), nil)
	end
	for _, c in Colony.colonies do
		G.toast(c.owner, "Mating flight! Winged queens fill the sky. Your princesses will fly from the ant hill now.", "event")
		local e = Colony.nearestEntrance(c, c.origin)
		if e and Colony.findChamber(c, "Queen") and Flight.helperCount(c) < Config.FLIGHT.MaxHelperQueens and not c.joinQueen then
			local chance = Config.FLIGHT.JoinChance + Config.FLIGHT.JoinChancePerPrincess * (c.counts.Princess or 0)
			if rng:NextNumber() < math.min(0.95, chance) then
				local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(18, 30)
				local q = spawnQueen(groundAt(e.pos.X + math.cos(a) * d, e.pos.Z + math.sin(a) * d), c)
				c.joinQueen = q
			end
		end
	end
end

-- the player welcomes a young queen (E next to her)
function Flight.accept(player: Player)
	local c = Colony.get(player)
	local q = c and c.joinQueen
	local char = player.Character
	if not q or not char or q.state ~= "Waiting" then
		return
	end
	if Flight.helperCount(c) >= Config.FLIGHT.MaxHelperQueens then
		return G.toast(player, "Your colony already has the most helper queens.", "warn")
	end
	queens[q.id] = nil
	c.joinQueen = nil
	local ant = G.Ants.spawn(c, "Queen", q.pos, nil)
	ant.yaw = q.yaw
	G.event("join", q.pos, "Queen")
	G.toast(player, "The young queen joined your colony! She is walking into your Queen Chamber and will lay eggs by herself.", "good")
	c.dirty = true
end

-- the player answered the Yes / No box
function Flight.answer(player: Player, yes: boolean)
	local c = Colony.get(player)
	local q = c and c.joinQueen
	if not q or q.state ~= "Waiting" then
		return
	end
	if yes then
		return Flight.accept(player)
	end
	c.joinQueen = nil
	q.colony = nil
	q.state = "Dig"
	q.t = 0
	c.dirty = true
	G.toast(player, "You said no. The young queen flew off to start her own colony.", "info")
end

-- seconds left to answer (for the Yes / No box)
function Flight.joinLeft(c): number?
	local q = c.joinQueen
	if q and q.state == "Waiting" then
		return math.max(0, Config.FLIGHT.WaitToJoin - q.t)
	end
	return nil
end

local function step(q, dt: number)
	q.t += dt
	if q.state == "Fall" then
		local u = math.clamp(q.t / q.dur, 0, 1)
		local p = q.from:Lerp(q.land, u)
		q.pos = p + Vector3.new(math.sin(q.t * 1.7 + q.id) * 4, 0, math.cos(q.t * 1.3 + q.id) * 4) * (1 - u)
		local d = q.land - q.from
		q.yaw = math.atan2(-d.X, -d.Z) + math.sin(q.t * 0.8) * 0.6
		if u >= 1 then
			q.pos = q.land
			q.t = 0
			if q.colony then
				q.state = "Waiting"
				G.event("dewing", q.pos, "Queen")
				q.colony.dirty = true
				G.toast(q.colony.owner, "A young queen landed by your nest and wants to join your colony! Pick Yes or No on your screen.", "event")
			else
				q.state = "Wander"
			end
		end
	elseif q.state == "Waiting" then
		q.yaw += math.sin(q.t * 0.7) * dt * 0.8
		if q.t > Config.FLIGHT.WaitToJoin then
			local c = q.colony
			if c then
				c.joinQueen = nil
				c.dirty = true
				G.toast(c.owner, "The young queen got tired of waiting and left to start her own colony.", "warn")
			end
			q.state = "Dig"
			q.t = 0
		end
	elseif q.state == "Wander" then
		local dir = Vector3.new(-math.sin(q.yaw), 0, -math.cos(q.yaw))
		local p = q.pos + dir * 3 * dt
		q.pos = groundAt(p.X, p.Z)
		q.yaw += math.sin(q.t * 1.1 + q.id) * dt
		if q.t > rng:NextNumber(10, 20) then
			q.state = "Dig"
			q.t = 0
		end
	elseif q.state == "Dig" then
		-- digs a hole and disappears into the ground to found a new nest
		q.pos -= Vector3.new(0, 1.2 * dt, 0)
		if q.t > 3.5 then
			G.event("death", q.pos + Vector3.new(0, 2, 0), "Dig")
			queens[q.id] = nil
		end
	end
end

function Flight.tick(dt: number)
	for _, q in queens do
		step(q, dt)
	end
end

-- called every couple of seconds
function Flight.schedule()
	local now = os.clock()
	if season.active then
		if now > season.endsAt then
			season.active = false
			season.nextAt = now + rng:NextNumber(Config.FLIGHT.Every[1], Config.FLIGHT.Every[2])
			for _, c in Colony.colonies do
				G.toast(c.owner, "The mating flight is over.", "info")
			end
		end
	elseif now > season.nextAt then
		local any = false
		for _, c in Colony.colonies do
			if c.level >= 3 then
				any = true
			end
		end
		if any then
			Flight.startSeason()
		else
			season.nextAt = now + 60
		end
	end
end

function Flight.removeColony(c)
	if c.joinQueen then
		queens[c.joinQueen.id] = nil
		c.joinQueen = nil
	end
end

-- seconds until the next flight (for the HUD)
function Flight.status()
	if season.active then
		return true, math.max(0, season.endsAt - os.clock())
	end
	return false, math.max(0, season.nextAt - os.clock())
end

return Flight
