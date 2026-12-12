-- Enemies: one place to look up and hurt anything ants can fight.
-- Ids: ants 1-39999, rival ants 40001-49999, backyard bugs 50001-57999,
-- wild queens 58001-59999, raiders 60001-65000. Every enemy entity has
-- pos, hp, maxHp, radius and mod (its module, which has damage()).
local Enemies = {}
local G, Config

function Enemies.init(g)
	G = g
	Config = g.Config
end

function Enemies.get(id: number?)
	if not id then
		return nil
	end
	if id > 60000 then
		return G.Raiders.get(id)
	elseif id > 50000 and id < 58000 then
		return G.Critters.get(id)
	elseif id > 40000 and id < 50000 then
		return G.Rivals.getAnt(id)
	end
	return nil
end

function Enemies.damage(e, amount: number, by)
	if e and e.mod and e.hp > 0 then
		e.mod.damage(e, amount, by)
		-- count the kill for the colony that landed the last bite
		local c = by and (by.colony or by.raidFor)
		if e.hp <= 0 and c and c.stats then
			c.stats.kills += 1
		end
	end
end

local function flat(a: Vector3, b: Vector3): number
	return Vector3.new(a.X - b.X, 0, a.Z - b.Z).Magnitude
end

-- what a soldier at pos should attack: raiders first, then rival ants, then
-- (unless it is guarding the queen) a bug to hunt for food
function Enemies.threatFor(c, ant)
	local pos = ant.pos
	local sight = Config.RAIDS.SoldierSight
	local e = G.Raiders.findThreat(c, pos, sight)
	if e then
		return e
	end
	e = G.Rivals.findThreat(c, pos, sight)
	if e then
		return e
	end
	if c.soldierCmd ~= "Queen" and c.soldierCmd ~= "Attack" and c.soldierCmd ~= "Steal" then
		local range = c.soldierCmd == "Hunt" and Config.WILDLIFE.SoldierHuntRange * 2 or Config.WILDLIFE.SoldierHuntRange
		return G.Critters.findPrey(pos, range, false)
	end
	return nil
end

-- the closest thing a worker should run from
function Enemies.nearestDanger(pos: Vector3, range: number, c)
	local e = G.Raiders.nearest(pos, range)
	if e then
		return e
	end
	return G.Rivals.nearestSoldier(pos, range, c)
end

-- the closest thing the queen can bite with E
function Enemies.nearestBiteable(pos: Vector3, range: number, c)
	local best, bd = nil, range
	local function consider(e)
		if e and e.hp > 0 then
			local d = flat(e.pos, pos) - e.radius
			if d < bd and math.abs(e.pos.Y - pos.Y) < 10 then
				best, bd = e, d
			end
		end
	end
	consider(G.Raiders.nearest(pos, range))
	consider(G.Rivals.nearestAnt(pos, range, c))
	consider(G.Critters.findPrey(pos, range, true))
	return best
end

local lastBite = {}
function Enemies.queenBite(player: Player)
	local now = os.clock()
	if now - (lastBite[player] or 0) < Config.RAIDS.QueenBiteCooldown then
		return
	end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local c = G.Colony.get(player)
	local e = Enemies.nearestBiteable(root.Position, Config.RAIDS.QueenBiteRange, c)
	if e then
		lastBite[player] = now
		local mult = 1 + 0.4 * (c and c.upgrades.QueenBite or 0)
		Enemies.damage(e, Config.RAIDS.QueenBite * mult, { colony = c, queen = true })
		char:SetAttribute("BiteUntil", workspace:GetServerTimeNow() + 0.4)
	end
end

function Enemies.forget(player: Player)
	lastBite[player] = nil
end

return Enemies
