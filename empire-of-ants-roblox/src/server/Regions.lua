-- Regions: exploring the forest. When the queen or one of her scouts first
-- walks into a forest region, the colony discovers it: a message, a little
-- food, and the region appears with its name on the map (saved).
local Regions = {}
local G, Config, Forest

function Regions.init(g)
	G = g
	Config = g.Config
	Forest = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Forest"))
end

function Regions.count(c): number
	local n = 0
	for _ in c.regions or {} do
		n += 1
	end
	return n
end

local function discover(c, name: string, pos: Vector3, by: string)
	c.regions = c.regions or {}
	if c.regions[name] then
		return
	end
	c.regions[name] = true
	c.dirty = true
	local r = Config.FOREST.Regions[name]
	if name == "Woodland" then
		return -- home: known from the start, no fanfare
	end
	c.food = math.min(c.foodCap, c.food + 15)
	local n, total = Regions.count(c), #Config.FOREST.RegionOrder
	G.toast(c.owner, string.format("New region found by %s: %s! %s (%d of %d regions, +15 food)", by, r.Display, r.Desc, n, total), "good")
	G.event("discovery", pos, r.Display)
	if G.Colony.checkAchievements then
		G.Colony.checkAchievements(c)
	end
end

-- every 2 seconds: where are the queen and the scouts?
function Regions.tick(c)
	c.regions = c.regions or {}
	local char = c.owner and c.owner.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if root then
		local p = root.Position
		discover(c, Forest.regionAt(p.X, p.Z), p, "your queen")
	end
	for _, ant in c.ants do
		if ant.caste == "Scout" and not ant.node then
			local name = Forest.regionAt(ant.pos.X, ant.pos.Z)
			if not c.regions[name] then
				discover(c, name, ant.pos, "a scout")
			end
		end
	end
end

function Regions.snapshot(c)
	local list = {}
	for name in c.regions or {} do
		table.insert(list, name)
	end
	return list
end

return Regions
