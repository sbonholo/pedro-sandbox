-- Tutorial: the first-time guide for a new queen. Ten steps, each checked
-- here on the server so progress saves and rewards are never given twice.
-- The client shows the step card, the world arrow and the glowing button.
local Tutorial = {}
local G, Config, Colony, Soil

Tutorial.DONE = 11
Tutorial.SKIPPED = -1

local function root(c): BasePart?
	local char = c.owner and c.owner.Character
	return char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function onSurface(p: Vector3): boolean
	return p.Y > Soil.surfaceHeight(p.X, p.Z) - 3
end

local function surfacePoint(x: number, z: number): Vector3
	return Vector3.new(x, Soil.surfaceHeight(x, z) + 1.5, z)
end

local function nearestEntrance(c, p: Vector3): Vector3?
	local best, bd = nil, math.huge
	for _, n in c.nodes do
		if n.entrance then
			local d = (n.pos - p).Magnitude
			if d < bd then
				best, bd = n.pos, d
			end
		end
	end
	return best
end

local function deepestNode(c): Vector3?
	local best = nil
	for _, n in c.nodes do
		if not best or n.pos.Y < best.Y then
			best = n.pos
		end
	end
	return best
end

local function chamberFloor(c, ctype: string): Vector3?
	local ch = Colony.findChamber(c, ctype)
	return ch and ch.floor
end

local function broodSpot(c): Vector3?
	for _, b in c.brood do
		if b.part and b.part.Parent then
			return b.part.Position
		end
	end
	return chamberFloor(c, "Nursery") or chamberFloor(c, "Queen")
end

local function nearestFood(c): Vector3?
	local from = nearestEntrance(c, c.origin) or c.origin
	local best, bd = nil, math.huge
	for id in c.known do
		local f = G.Food.get(id)
		if f and f.pieces > 0 then
			local d = (f.pos - from).Magnitude
			if d < bd then
				best, bd = f.pos, d
			end
		end
	end
	if best then
		return best
	end
	for _, f in G.Food.all() do
		if f.pieces > 0 and G.Digging.inPlot(c, f.pos) then
			local d = (f.pos - from).Magnitude
			if d < bd then
				best, bd = f.pos, d
			end
		end
	end
	return best
end

-- where the "explore" arrow goes: 55 studs out from the nest, inside the plot
local function exploreTarget(c): Vector3
	local from = nearestEntrance(c, c.origin) or c.origin
	local dir = Vector3.new(c.origin.X - from.X, 0, c.origin.Z - from.Z)
	if dir.Magnitude < 20 then
		dir = Vector3.new(-c.origin.X, 0, -c.origin.Z) -- toward the middle of the yard
	end
	dir = dir.Magnitude > 0.1 and dir.Unit or Vector3.new(1, 0, 0)
	local p = from + dir * 55
	if not G.Digging.inPlot(c, p) then
		p = from - dir * 55
	end
	return surfacePoint(p.X, p.Z)
end

-- each step: what makes it done, and where the arrow points when it starts
local STEPS = {
	{ -- 1 meet your queen: walk to the arrow
		enter = function(c)
			local r = root(c)
			if not r then
				return false
			end
			local look = Vector3.new(r.CFrame.LookVector.X, 0, r.CFrame.LookVector.Z)
			look = look.Magnitude > 0.1 and look.Unit or Vector3.new(0, 0, -1)
			local p = r.Position + look * 18
			if not G.Digging.inPlot(c, p) then
				p = r.Position - look * 18
			end
			c.tutStart = r.Position
			c.tutTarget = surfacePoint(p.X, p.Z)
			return true
		end,
		done = function(c)
			local r = root(c)
			if not r or not c.tutStart then
				return false
			end
			local p = r.Position
			local moved = Vector3.new(p.X - c.tutStart.X, 0, p.Z - c.tutStart.Z).Magnitude
			return moved >= 16 or (c.tutTarget and (p - c.tutTarget).Magnitude < 7)
		end,
	},
	{ -- 2 dig your nest
		enter = function(c)
			local r = root(c)
			c.tutTarget = r and onSurface(r.Position) and Colony.entranceCount(c) == 0 and r.Position + Vector3.new(0, -1, 0) or nil
			return true
		end,
		done = function(c)
			return Colony.entranceCount(c) > 0 and c.maxDepth >= 8
		end,
	},
	{ -- 3 queen chamber
		enter = function(c)
			c.tutTarget = deepestNode(c)
			return true
		end,
		done = function(c)
			return Colony.findChamber(c, "Queen") ~= nil
		end,
	},
	{ -- 4 lay 3 eggs
		enter = function(c)
			c.tutBase = c.eggsLaid
			c.tutTarget = chamberFloor(c, "Queen")
			return true
		end,
		done = function(c)
			return c.eggsLaid >= math.min(3, (c.tutBase or 0) + 3) or Colony.population(c) >= 1
		end,
	},
	{ -- 5 egg -> larva -> pupa -> ant
		enter = function(c)
			c.tutTarget = broodSpot(c)
			return true
		end,
		done = function(c)
			for _, b in c.brood do
				if b.stage ~= "Egg" then
					return true
				end
			end
			return Colony.population(c) >= 1
		end,
	},
	{ -- 6 first worker hatches
		enter = function(c)
			c.tutTarget = broodSpot(c)
			return true
		end,
		done = function(c)
			return Colony.population(c) >= 1
		end,
	},
	{ -- 7 workers bring food home
		enter = function(c)
			c.tutBase = c.stats.food
			c.tutTarget = nearestFood(c)
			return true
		end,
		done = function(c)
			return c.stats.food >= (c.tutBase or 0) + 3
		end,
	},
	{ -- 8 nursery
		enter = function(c)
			c.tutTarget = nil
			return true
		end,
		done = function(c)
			return Colony.findChamber(c, "Nursery") ~= nil
		end,
	},
	{ -- 9 explore the backyard
		enter = function(c)
			c.tutTarget = exploreTarget(c)
			return true
		end,
		done = function(c)
			local r = root(c)
			if not r then
				return false
			end
			local p = r.Position
			if c.tutTarget and (p - c.tutTarget).Magnitude < 10 then
				return true
			end
			local e = nearestEntrance(c, p)
			return onSurface(p) and e ~= nil and Vector3.new(p.X - e.X, 0, p.Z - e.Z).Magnitude >= 50
		end,
	},
	{ -- 10 grow to 5 ants (colony level 2)
		enter = function(c)
			c.tutTarget = chamberFloor(c, "Queen")
			return true
		end,
		done = function(c)
			return Colony.population(c) >= 5
		end,
	},
}
Tutorial.COUNT = #STEPS

function Tutorial.init(g)
	G = g
	Config = g.Config
	Colony = g.Colony
	Soil = g.Soil
end

function Tutorial.active(c): boolean
	return (c.tutorial or 0) >= 1 and c.tutorial <= #STEPS
end

local function enter(c)
	c.tutEntered = false
	c.tutTarget = nil
	if Tutorial.active(c) then
		c.tutEntered = STEPS[c.tutorial].enter(c)
	end
	c.dirty = true
end

-- after a save loads: old colonies that are already past the basics skip it
function Tutorial.onLoad(c, data)
	local saved = type(data) == "table" and tonumber(data.tutorial) or nil
	c.tutRewarded = type(data) == "table" and tonumber(data.tutR) or 0
	if saved then
		c.tutorial = saved
	elseif type(data) == "table" and data.v == 1 then
		-- a colony from before the tutorial existed
		c.tutorial = (Colony.population(c) >= 5 or (c.objective or 1) > 10) and Tutorial.DONE or 1
		if c.tutorial == Tutorial.DONE then
			c.tutRewarded = #STEPS
		end
	else
		c.tutorial = 1
	end
	enter(c)
end

local function reward(c, step: number)
	if step <= (c.tutRewarded or 0) then
		return
	end
	c.tutRewarded = step
	local d = Config.TUTORIAL.Steps[step]
	if step == #STEPS then
		c.food = math.min(c.foodCap, c.food + Config.TUTORIAL.FinalFood)
		c.legacy = (c.legacy or 0) + Config.TUTORIAL.FinalLegacy
		G.toast(c.owner, string.format("Tutorial complete! +%d food and +%d Legacy. Your colony is yours to grow. Tab opens the colony menu.", Config.TUTORIAL.FinalFood, Config.TUTORIAL.FinalLegacy), "good")
		G.event("discovery", (root(c) and root(c).Position) or c.origin, "Tutorial")
	else
		c.food = math.min(c.foodCap, c.food + Config.TUTORIAL.StepFood)
		G.toast(c.owner, string.format("Done: %s  +%d food", d.Title, Config.TUTORIAL.StepFood), "good")
	end
end

-- 2 Hz from the colony loop
function Tutorial.tick(c)
	if not Tutorial.active(c) then
		return
	end
	if not c.tutEntered then
		enter(c)
		if not c.tutEntered then
			return
		end
	end
	local guard = 0
	while Tutorial.active(c) and STEPS[c.tutorial].done(c) and guard < #STEPS do
		guard += 1
		reward(c, c.tutorial)
		c.tutorial += 1
		enter(c)
		if not c.tutEntered then
			break
		end
	end
	-- arrows that follow things that move or appear later
	local s = c.tutorial
	local want = c.tutTarget
	if s == 3 then
		want = deepestNode(c)
	elseif s == 5 or s == 6 then
		want = broodSpot(c)
	elseif s == 7 then
		want = nearestFood(c)
	elseif (s == 4 or s == 10) and not want then
		want = chamberFloor(c, "Queen")
	end
	if want ~= c.tutTarget then
		c.tutTarget = want
		c.dirty = true
	end
end

function Tutorial.command(c, what: string)
	if what == "skip" and Tutorial.active(c) then
		c.tutorial = Tutorial.SKIPPED
		c.tutTarget = nil
		c.dirty = true
		G.toast(c.owner, "Tutorial skipped. You can start it again in Tab > Settings.", "info")
	elseif what == "restart" then
		c.tutorial = 1
		enter(c)
		G.toast(c.owner, "Tutorial started. Steps you already did finish by themselves.", "info")
	end
end

function Tutorial.snapshot(c)
	if not Tutorial.active(c) then
		return nil
	end
	return { step = c.tutorial, count = #STEPS, target = c.tutTarget }
end

return Tutorial
