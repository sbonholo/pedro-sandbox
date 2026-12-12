-- Food: crumbs, sugar, seeds, fruit and cookies lying on the lawn.
-- Ants discover them, take pieces home, and they shrink until gone.
local TweenService = game:GetService("TweenService")
local ServerStorage = game:GetService("ServerStorage")

local Food = {}
local G, Config, Soil

local foods = {} -- [id] = food
local nextId = 1
local folder: Folder
local rng = Random.new()

Food.FLAGS = { Crumb = 1, Sugar = 2, Seed = 3, Apple = 4, Cookie = 4, Insect = 10, Acorn = 3, Berry = 12, Mushroom = 1 }

-- AI-made meshes in ServerStorage.Templates (a place built from source uses simple shapes)
local TEMPLATE = {
	Crumb = { name = "BreadCrumb", scale = 1.5, solid = false },
	Seed = { name = "Seed", scale = 4.5, solid = false },
	Apple = { name = "Apple", scale = 1.3, solid = true },
	Cookie = { name = "Apple", scale = 4.2, solid = true }, -- a giant crabapple fallen from the trees
	Acorn = { name = "Acorn", scale = 4.4, solid = true },
	Mushroom = { name = "MushroomCluster", scale = 5.5, solid = false },
}
local Forest = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Forest"))

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Food.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	folder = Instance.new("Folder")
	folder.Name = "Food"
	folder.Parent = workspace
end

function Food.groundAt(x: number, z: number): Vector3
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 30, z), Vector3.new(0, -80, 0), terrainOnly)
	return hit and hit.Position or Vector3.new(x, y0, z)
end

local function styleSolid(p: BasePart, solid: boolean)
	p.Anchored = true
	p.CanCollide = solid
	p.CanQuery = solid
	p.CanTouch = false
end

local function buildModel(kind: string, pos: Vector3)
	local model = Instance.new("Model")
	model.Name = kind
	local t = TEMPLATE[kind]
	local tmpl = t and ServerStorage.Templates:FindFirstChild(t.name)
	local radius = 3
	if tmpl then
		local p = tmpl:Clone() :: MeshPart
		p.Size *= t.scale
		styleSolid(p, t.solid)
		p.CFrame = CFrame.new(pos + Vector3.new(0, p.Size.Y * 0.38, 0)) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
		p.Parent = model
		model.PrimaryPart = p
		radius = math.max(p.Size.X, p.Size.Z) / 2
	elseif kind ~= "Sugar" then
		-- fallback shape (a place built from source has no mesh templates)
		local looks = {
			Crumb = { Vector3.new(6, 4, 5), Color3.fromRGB(226, 196, 146), Enum.Material.Sand },
			Seed = { Vector3.new(3.6, 2.2, 6), Color3.fromRGB(52, 46, 42), Enum.Material.SmoothPlastic },
			Apple = { Vector3.new(11, 9, 12), Color3.fromRGB(245, 232, 200), Enum.Material.SmoothPlastic },
			Cookie = { Vector3.new(40, 9, 34), Color3.fromRGB(196, 146, 84), Enum.Material.Sand },
			Acorn = { Vector3.new(9, 12, 9), Color3.fromRGB(150, 104, 52), Enum.Material.SmoothPlastic },
			Insect = { Vector3.new(3.2, 1.8, 6.5), Color3.fromRGB(74, 34, 24), Enum.Material.SmoothPlastic },
			Berry = { Vector3.new(7, 7, 7), Color3.fromRGB(110, 30, 70), Enum.Material.SmoothPlastic },
			Mushroom = { Vector3.new(11, 8, 11), Color3.fromRGB(196, 150, 104), Enum.Material.SmoothPlastic },
		}
		local l = looks[kind] or looks.Crumb
		local p = Instance.new("Part")
		p.Name = kind
		p.Size = l[1]
		p.Color = l[2]
		p.Material = l[3]
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
		styleSolid(p, kind == "Apple" or kind == "Cookie")
		p.CFrame = CFrame.new(pos + Vector3.new(0, l[1].Y * 0.38, 0)) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
		p.Parent = model
		model.PrimaryPart = p
		radius = math.max(l[1].X, l[1].Z) / 2
		if kind == "Acorn" then
			local cap = Instance.new("Part")
			cap.Name = "Cap"
			cap.Size = Vector3.new(10, 4.5, 10)
			cap.Color = Color3.fromRGB(112, 86, 56)
			cap.Material = Enum.Material.Sand
			local cm = Instance.new("SpecialMesh")
			cm.MeshType = Enum.MeshType.Sphere
			cm.Parent = cap
			styleSolid(cap, false)
			cap.CFrame = p.CFrame * CFrame.new(0, 4.6, 0)
			cap.Parent = model
		elseif kind == "Berry" then
			p.Reflectance = 0.15
		end
	else
		-- sugar: a little pile of glassy crystals
		for i = 1, 4 do
			local p = Instance.new("Part")
			p.Name = "Crystal"
			local s = rng:NextNumber(1.6, 2.4)
			p.Size = Vector3.new(s, s, s)
			p.Material = Enum.Material.Glass
			p.Transparency = 0.15
			p.Color = Color3.fromRGB(250, 250, 255)
			p.Reflectance = 0.2
			styleSolid(p, false)
			p.CFrame = CFrame.new(pos + Vector3.new(rng:NextNumber(-1.4, 1.4), s * 0.4 + (i == 4 and s * 0.6 or 0), rng:NextNumber(-1.4, 1.4)))
				* CFrame.Angles(rng:NextNumber(0, 6), rng:NextNumber(0, 6), rng:NextNumber(0, 6))
			p.Parent = model
			if i == 1 then
				model.PrimaryPart = p
			end
		end
		radius = 2.5
	end
	model.Parent = folder
	return model, radius
end

function Food.spawn(kind: string, pos: Vector3, pieces: number?)
	local def = Config.FOOD[kind]
	local model, radius = buildModel(kind, pos)
	if kind == "Insect" then
		radius = 3
	end
	local f = {
		id = nextId,
		kind = kind,
		pos = pos,
		radius = radius,
		pieces = pieces or def.Pieces,
		maxPieces = def.Pieces,
		value = def.Value,
		model = model,
		baseSizes = {},
	}
	for _, p in model:GetChildren() do
		if p:IsA("BasePart") then
			f.baseSizes[p] = p.Size
		end
	end
	model:SetAttribute("FoodId", nextId)
	foods[nextId] = f
	nextId += 1
	return f
end

-- a raider or backyard bug killed by ants: lies on its back and becomes food
function Food.spawnInsect(bugKind: string, pos: Vector3)
	local AntRig = require(game:GetService("ReplicatedStorage").Empire.AntRig)
	local critter = Config.CRITTERS[bugKind]
	local cfg = Config.ENEMIES[bugKind] or critter
	local f = Food.spawn("Insect", pos, critter and critter.Pieces or nil)
	f.model:ClearAllChildren()
	local bug = critter and AntRig.buildCritter(bugKind, critter.Scale) or AntRig.buildBug(bugKind, cfg and cfg.Scale or 1.4)
	for _, p in bug:GetDescendants() do
		if p:IsA("BasePart") then
			p.Anchored = true
			p.CanCollide = false
			p.CanQuery = false
		end
	end
	bug:PivotTo(CFrame.new(pos + Vector3.new(0, 1.1 * (cfg and cfg.Scale or 1.4), 0)) * CFrame.Angles(0, rng:NextNumber(0, 6.28), math.pi))
	bug.Parent = f.model
	f.model.PrimaryPart = bug.PrimaryPart
	f.radius = (cfg and cfg.Scale or 1.4) * 3
	f.baseSizes = {} -- do not shrink a jointed body piece by piece
	return f
end

function Food.get(id: number)
	return foods[id]
end

function Food.all()
	return foods
end

-- each forest region has its own food (acorns in the old forest, nectar in the clearing...)
local function pickKind(pos: Vector3?): string
	local region = Config.FOREST.Regions[pos and Forest.regionAt(pos.X, pos.Z) or "Woodland"]
	local total = 0
	for _, w in region.Food do
		total += w
	end
	local r = rng:NextNumber(0, total)
	for kind, w in region.Food do
		r -= w
		if r <= 0 then
			return kind
		end
	end
	return "Seed"
end

-- food never lands inside a tree trunk, a log or the water
local function freeSpot(x: number, z: number): (number, number)
	x, z = Forest.pushOut(x, z, 10)
	if Forest.isWater(x, z, 12) then
		return nil, nil
	end
	return x, z
end

local function randomLawnPoint(): Vector3
	-- most food lands around the colonies, the rest anywhere in the big yard
	local origins = {}
	for _, c in G.Colony.colonies do
		table.insert(origins, c.origin)
	end
	for _ = 1, 20 do
		local x, z = rng:NextNumber(-Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40), rng:NextNumber(-Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
		if #origins > 0 and rng:NextNumber() < 0.55 then
			local o = origins[rng:NextInteger(1, #origins)]
			local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(60, 420)
			x = math.clamp(o.X + math.cos(a) * d, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
			z = math.clamp(o.Z + math.sin(a) * d, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
		end
		x, z = freeSpot(x, z)
		local ok = x ~= nil
		for _, pc in ok and Config.PLOTS or {} do
			if (Vector3.new(x, 0, z) - Vector3.new(pc.X, 0, pc.Z)).Magnitude < 45 then
				ok = false
			end
		end
		if ok then
			return Food.groundAt(x, z)
		end
	end
	return Food.groundAt(0, 0)
end

function Food.ensureCount()
	local n = 0
	for _ in foods do
		n += 1
	end
	for _ = n + 1, Config.FOOD_TARGET_COUNT do
		local p = randomLawnPoint()
		Food.spawn(pickKind(p), p)
	end
end

function Food.remove(f)
	foods[f.id] = nil
	for _, c in G.Colony.colonies do
		c.known[f.id] = nil
		c.dirty = true
	end
	for _, p in f.model:GetChildren() do
		if p:IsA("BasePart") then
			TweenService:Create(p, TweenInfo.new(1), { Transparency = 1 }):Play()
		end
	end
	task.delay(1.1, function()
		f.model:Destroy()
	end)
end

-- an ant bites off one piece; returns (flag, value) or nil
function Food.take(f)
	if not foods[f.id] or f.pieces <= 0 then
		return nil
	end
	f.pieces -= 1
	local k = 0.45 + 0.55 * (f.pieces / f.maxPieces)
	for p, s in f.baseSizes do
		if p.Parent then
			local bottom = p.Position.Y - p.Size.Y / 2
			p.Size = s * k
			p.Position = Vector3.new(p.Position.X, bottom + p.Size.Y / 2, p.Position.Z)
		end
	end
	if f.pieces <= 0 then
		Food.remove(f)
	end
	return Food.FLAGS[f.kind], f.value
end

-- a few snacks close to a new colony so the first workers find food quickly
function Food.seedNear(origin: Vector3)
	for i = 1, 8 do
		local a = rng:NextNumber(0, math.pi * 2)
		local d = rng:NextNumber(60, i <= 3 and 130 or 260)
		local x = math.clamp(origin.X + math.cos(a) * d, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
		local z = math.clamp(origin.Z + math.sin(a) * d, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
		x, z = Forest.pushOut(x, z, 10)
		local p = Food.groundAt(x, z)
		Food.spawn(i == 1 and "Seed" or pickKind(p), p)
	end
end

function Food.findUndiscovered(c, pos: Vector3, radius: number)
	for id, f in foods do
		if not c.known[id] and f.pieces > 0 then
			local d = Vector3.new(f.pos.X - pos.X, 0, f.pos.Z - pos.Z).Magnitude
			if d < radius + f.radius then
				return f
			end
		end
	end
	return nil
end

-- forest event: a giant crabapple falls from the trees near a colony
function Food.dropCookieNear(c)
	local e = G.Colony.nearestEntrance(c, c.origin)
	local base = e and e.pos or c.origin
	local a = rng:NextNumber(0, math.pi * 2)
	local d = rng:NextNumber(45, 110)
	local x, z = base.X + math.cos(a) * d, base.Z + math.sin(a) * d
	x = math.clamp(x, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
	z = math.clamp(z, -Config.WORLD.HalfSize + 40, Config.WORLD.HalfSize - 40)
	x, z = Forest.pushOut(x, z, 20)
	local ground = Food.groundAt(x, z)
	local f = Food.spawn("Cookie", ground)
	local p = f.model.PrimaryPart
	if p then
		local finalCF = p.CFrame
		p.CFrame = finalCF + Vector3.new(0, 900, 0)
		TweenService:Create(p, TweenInfo.new(1.6, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { CFrame = finalCF }):Play()
	end
	task.delay(1.6, function()
		G.fxAll(ground, Enum.Material.Ground, 14)
	end)
	for _, other in G.Colony.colonies do
		G.toast(other.owner, "A giant crabapple fell from the trees! Your ants will smell it if they find it.", "event")
	end
	return f
end

return Food
