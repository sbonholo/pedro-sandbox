-- Tutorial: the first-time guide for a new queen. Three steps (dig, make the
-- Queen Chamber, lay eggs), each checked here on the server so progress saves
-- and rewards are never given twice. After that the goal banner takes over.
-- The client shows the step card, the world arrow and the glowing button.
local Tutorial = {}
local G, Config, Colony, Soil

Tutorial.DONE = 11
Tutorial.SKIPPED = -1
Tutorial.VERSION = 3 -- saved with the colony; older saves belong to players who know the game
local NEXT_AFTER = 60 -- seconds on one step before the Next button shows

local function root(c): BasePart?
	local char = c.owner and c.owner.Character
	return char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function onSurface(p: Vector3): boolean
	return p.Y > Soil.surfaceHeight(p.X, p.Z) - 3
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

-- each step: what makes it done, and where the arrow points when it starts
local STEPS = {
	{ -- 1 dig your nest
		enter = function(c)
			local r = root(c)
			c.tutTarget = r and onSurface(r.Position) and Colony.entranceCount(c) == 0 and r.Position + Vector3.new(0, -1, 0) or nil
			return true
		end,
		done = function(c)
			return Colony.entranceCount(c) > 0 and c.maxDepth >= 8
		end,
	},
	{ -- 2 queen chamber
		enter = function(c)
			c.tutTarget = deepestNode(c)
			return true
		end,
		done = function(c)
			return Colony.findChamber(c, "Queen") ~= nil
		end,
	},
	{ -- 3 lay 3 eggs
		enter = function(c)
			c.tutBase = c.eggsLaid
			c.tutTarget = chamberFloor(c, "Queen")
			return true
		end,
		done = function(c)
			return c.eggsLaid >= math.min(3, (c.tutBase or 0) + 3) or Colony.population(c) >= 1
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
	c.tutAt = os.clock()
	c.tutNext = false
	if Tutorial.active(c) then
		c.tutEntered = STEPS[c.tutorial].enter(c)
	end
	c.dirty = true
end

-- after a save loads: only a brand-new colony gets the tutorial. A colony that
-- left in the middle of these three steps carries on; every other saved colony
-- skips it, and so does one whose save could not be read (loaded = false).
function Tutorial.onLoad(c, data, loaded: boolean)
	if type(data) ~= "table" and loaded then
		c.tutorial = 1
	elseif type(data) == "table" and tonumber(data.tutV) == Tutorial.VERSION then
		c.tutorial = tonumber(data.tutorial) or Tutorial.DONE
		c.tutRewarded = tonumber(data.tutR) or 0
	else
		c.tutorial = Tutorial.DONE
		c.tutRewarded = #STEPS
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
		-- (no Legacy here: Legacy counts as the mating flight goal and would skip ten goals)
		G.toast(c.owner, string.format("You are ready! Your eggs become workers who bring food home. +%d food", Config.TUTORIAL.FinalFood), "good")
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
		c.tutorial = c.tutorial >= #STEPS and Tutorial.DONE or c.tutorial + 1
		enter(c)
		if not c.tutEntered then
			break
		end
	end
	-- arrows that follow things that move or appear later
	local s = c.tutorial
	local want = c.tutTarget
	if s == 2 then
		want = deepestNode(c)
	elseif s == 3 and not want then
		want = chamberFloor(c, "Queen")
	end
	if want ~= c.tutTarget then
		c.tutTarget = want
		c.dirty = true
	end
	-- never stuck: a Next button shows after a while
	if Tutorial.active(c) and not c.tutNext and os.clock() - c.tutAt >= NEXT_AFTER then
		c.tutNext = true
		c.dirty = true
	end
end

function Tutorial.command(c, what: string)
	if what == "skip" and Tutorial.active(c) then
		c.tutorial = Tutorial.SKIPPED
		c.tutTarget = nil
		c.dirty = true
		G.toast(c.owner, "Tutorial skipped. You can start it again in Tab > Settings.", "info")
	elseif what == "next" and Tutorial.active(c) and c.tutNext then
		-- moves on without the reward
		c.tutorial = c.tutorial >= #STEPS and Tutorial.DONE or c.tutorial + 1
		enter(c)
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
	return { step = c.tutorial, count = #STEPS, target = c.tutTarget, next = c.tutNext }
end

return Tutorial
