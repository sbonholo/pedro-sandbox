-- ForestGen: builds the giant forest floor the colonies live in. The layout
-- (trees, logs, stream, pond, cave, stumps) comes from Config.FOREST so the
-- server knows where the obstacles are; plants are scattered per region.
-- Studio runs the steps one by one in Edit mode (see ForestGen.STEPS); a
-- fresh server runs them all once. Colony tunnels are carved again from the
-- save when a player joins, so rebuilding the terrain never loses them.
local ServerStorage = game:GetService("ServerStorage")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Forest = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("Forest"))

local ForestGen = {}

ForestGen.STEPS = { "clear", "terrain", "water", "rocks", "trees", "logs", "plants", "grass", "lighting", "done" }

local M = Enum.Material
local STREAM_SOUND = "rbxassetid://111062329661761" -- bubbling creek

-- the Config table is handed in by ForestGen.step
local CFG = nil
local function Config_FOREST()
	return CFG.FOREST
end
local function Config_PLOTS()
	return CFG.PLOTS
end
local function Config_RIVALS()
	return CFG.RIVALS.Sites
end

local function mk(class: string, props, parent: Instance?)
	local p = Instance.new(class)
	p.Anchored = true
	p.CanTouch = false
	for k, v in props do
		p[k] = v
	end
	p.Parent = parent
	return p
end

local function ball(p: BasePart): BasePart
	local m = Instance.new("SpecialMesh")
	m.MeshType = Enum.MeshType.Sphere
	m.Parent = p
	return p
end

-- a cylinder part from a to b
local function cyl(name: string, a: Vector3, b: Vector3, d: number, props, parent: Instance)
	local len = (b - a).Magnitude
	local p = mk("Part", props, nil)
	p.Name = name
	p.Shape = Enum.PartType.Cylinder
	p.Size = Vector3.new(len, d, d)
	p.CFrame = CFrame.lookAt((a + b) / 2, b) * CFrame.Angles(0, math.pi / 2, 0)
	p.Parent = parent
	return p
end

local function folder(name: string): Folder
	local root = workspace.World:FindFirstChild("Forest")
	if not root then
		root = Instance.new("Folder")
		root.Name = "Forest"
		root.Parent = workspace.World
	end
	local f = root:FindFirstChild(name)
	if not f then
		f = Instance.new("Folder")
		f.Name = name
		f.Parent = root
	end
	return f
end

local function template(name: string): MeshPart?
	local t = ServerStorage:FindFirstChild("Templates")
	return t and t:FindFirstChild(name) :: MeshPart?
end

-- place a copy of a mesh template so it sits on the ground at (x, y, z)
local function placeMesh(name: string, scale: number, x: number, y: number, z: number, rot: CFrame?, parent: Instance, solid: boolean?): MeshPart?
	local t = template(name)
	if not t then
		return nil
	end
	local p = t:Clone()
	p.Size = t.Size * scale
	p.Anchored = true
	p.CanCollide = solid == true
	p.CanQuery = solid == true
	p.CanTouch = false
	local r = rot or CFrame.identity
	local half = p.Size / 2
	local up = math.abs(r.XVector.Y) * half.X + math.abs(r.YVector.Y) * half.Y + math.abs(r.ZVector.Y) * half.Z
	p.CFrame = CFrame.new(x, y + up * 0.9, z) * r
	p.Parent = parent
	return p
end

-- ---------------------------------------------------------------- terrain colors
function ForestGen.terrainColors()
	local T = workspace.Terrain
	pcall(function()
		T.Decoration = false
	end)
	T:SetMaterialColor(M.Ground, Color3.fromRGB(86, 64, 44)) -- leaf litter
	T:SetMaterialColor(M.LeafyGrass, Color3.fromRGB(78, 110, 50)) -- moss
	T:SetMaterialColor(M.Grass, Color3.fromRGB(102, 138, 60)) -- clearing grass
	T:SetMaterialColor(M.Mud, Color3.fromRGB(62, 48, 36))
	T:SetMaterialColor(M.Sandstone, Color3.fromRGB(146, 90, 60))
	T:SetMaterialColor(M.Sand, Color3.fromRGB(176, 156, 116))
	T:SetMaterialColor(M.Rock, Color3.fromRGB(110, 106, 100))
	T:SetMaterialColor(M.Slate, Color3.fromRGB(92, 94, 92))
	T:SetMaterialColor(M.WoodPlanks, Color3.fromRGB(104, 78, 56)) -- roots
	T:SetMaterialColor(M.Basalt, Color3.fromRGB(52, 50, 48))
end

-- ---------------------------------------------------------------- clear the old backyard
function ForestGen.clear()
	local w = workspace.World
	for _, name in { "House", "Fence", "Sidewalk", "Garden", "Tree", "Roots", "Landmarks", "Extras", "Forest" } do
		local m = w:FindFirstChild(name)
		if m then
			m:Destroy()
		end
	end
end

-- ---------------------------------------------------------------- water
local function streamSamples(step: number)
	local out = {}
	local s = Config_FOREST().Stream
	for i = 1, #s - 1 do
		local a, b = Vector2.new(s[i][1], s[i][2]), Vector2.new(s[i + 1][1], s[i + 1][2])
		local n = math.max(1, math.ceil((b - a).Magnitude / step))
		for k = 0, n - 1 do
			table.insert(out, a:Lerp(b, k / n))
		end
	end
	local last = s[#s]
	table.insert(out, Vector2.new(last[1], last[2]))
	return out
end

function ForestGen.water(Soil)
	local F = Config_FOREST()
	local T = workspace.Terrain
	local W = F.StreamWidth
	local pts = streamSamples(10)
	-- wet mud banks, then the channel, then the water
	for i, p in pts do
		local y = Soil.surfaceHeight(p.X, p.Y)
		T:FillCylinder(CFrame.new(p.X, y - 3, p.Y), 6, W / 2 + 16, M.Mud)
		if i % 40 == 0 then
			task.wait()
		end
	end
	for i, p in pts do
		local y = Soil.surfaceHeight(p.X, p.Y)
		T:FillBall(Vector3.new(p.X, y + 10, p.Y), W / 2 + 6, M.Air)
		if i % 40 == 0 then
			task.wait()
		end
	end
	-- the pond: a stepped bowl that the terrain smooths into a basin
	local px, pz, R = F.Pond[1], F.Pond[2], F.Pond[3]
	local py = Soil.surfaceHeight(px, pz)
	T:FillCylinder(CFrame.new(px, py - 3, pz), 6, R + 34, M.Mud)
	for k = 0, 5 do
		T:FillCylinder(CFrame.new(px, py + 2 - k * 5, pz), 10, R - k * 24, M.Air)
	end
	task.wait()
	for i, p in pts do
		local y = Soil.surfaceHeight(p.X, p.Y)
		T:FillCylinder(CFrame.new(p.X, y - 16.5, p.Y), 27, W / 2 - 4, M.Water)
		if i % 40 == 0 then
			task.wait()
		end
	end
	T:FillCylinder(CFrame.new(px, py - 15, pz), 24, R - 2, M.Water)
	-- smooth stones along the banks and a few in the water
	local rng = Random.new(5150)
	for i, p in pts do
		if i % 5 == 0 then
			local y = Soil.surfaceHeight(p.X, p.Y)
			local side = rng:NextNumber() < 0.5 and -1 or 1
			local s = F.Stream
			local dir = Vector2.new(s[#s][1] - s[1][1], s[#s][2] - s[1][2]).Unit
			local perp = Vector2.new(-dir.Y, dir.X) * side
			local off = rng:NextNumber() < 0.25 and rng:NextNumber(0, W * 0.3) or (W / 2 + rng:NextNumber(2, 14))
			local q = p + perp * off
			local r = rng:NextNumber(5, 13)
			T:FillBall(Vector3.new(q.X, y - r * 0.4, q.Y), r, rng:NextNumber() < 0.6 and M.Rock or M.Slate)
		end
	end
	-- lily pads and reeds around the pond
	local P = folder("Water")
	for i = 1, 22 do
		local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(30, R - 20)
		local x, z = px + math.cos(a) * d, pz + math.sin(a) * d
		local r = rng:NextNumber(14, 26)
		local pad = mk("Part", { Name = "LilyPad", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.6, r * 2, r * 2), CFrame = CFrame.new(x, py - 2.7, z) * CFrame.Angles(0, rng:NextNumber(0, 6.28), math.pi / 2), Color = Color3.fromRGB(70 + rng:NextInteger(-8, 8), 126, 54), Material = M.SmoothPlastic, CanCollide = true }, P)
		if i % 4 == 0 then
			ball(mk("Part", { Name = "LilyFlower", Size = Vector3.new(r * 0.5, r * 0.35, r * 0.5), CFrame = pad.CFrame * CFrame.new(1.5, 0, 0), Color = Color3.fromRGB(250, 226, 236), Material = M.SmoothPlastic, CanCollide = false }, P))
		end
	end
	for _ = 1, 34 do
		local a = rng:NextNumber(0, math.pi * 2)
		local d = R + rng:NextNumber(-6, 22)
		local x, z = px + math.cos(a) * d, pz + math.sin(a) * d
		local y = Soil.surfaceHeight(x, z) - 6
		local h = rng:NextNumber(110, 210)
		local top = Vector3.new(x + rng:NextNumber(-8, 8), y + h, z + rng:NextNumber(-8, 8))
		cyl("Reed", Vector3.new(x, y, z), top, 3.2, { Color = Color3.fromRGB(96, 124, 60), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, P)
		if rng:NextNumber() < 0.6 then
			cyl("Cattail", top - (top - Vector3.new(x, y, z)).Unit * 34, top - (top - Vector3.new(x, y, z)).Unit * 4, 8, { Color = Color3.fromRGB(92, 62, 40), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, P)
		end
	end
	-- the sound of running water (the client scales it with the volume setting)
	for _, pt in { F.Stream[2], F.Stream[4], F.Stream[6], { px, pz } } do
		local y = Soil.surfaceHeight(pt[1], pt[2])
		local holder = mk("Part", { Name = "WaterSound", Size = Vector3.one, Transparency = 1, CanCollide = false, CanQuery = false, Position = Vector3.new(pt[1], y, pt[2]) }, P)
		local snd = Instance.new("Sound")
		snd.SoundId = STREAM_SOUND
		snd.Looped = true
		snd.Volume = 0.5
		snd.RollOffMode = Enum.RollOffMode.InverseTapered
		snd.RollOffMinDistance = 40
		snd.RollOffMaxDistance = 380
		snd:SetAttribute("BaseVolume", 0.5)
		snd.Playing = true
		snd.Parent = holder
	end
end

-- ---------------------------------------------------------------- rocks and the crystal cave
function ForestGen.rocks(Soil)
	local F = Config_FOREST()
	local T = workspace.Terrain
	local rng = Random.new(808)
	local R = F.Regions.Rocky.Rects[1]
	local placed = 0
	for _ = 1, 400 do
		if placed >= 16 then
			break
		end
		local x, z = rng:NextNumber(R[1] + 60, R[3] - 60), rng:NextNumber(R[2] + 60, R[4] - 30)
		local r = rng:NextNumber(26, 72)
		local cave = F.Cave
		if not Forest.blocked(x, z, r + 20) and not Forest.isWater(x, z, r + 20) and (Vector2.new(x - cave[1], z - cave[2])).Magnitude > cave[3] + r + 20 and (Vector2.new(x - 740, z + 700)).Magnitude > 200 then
			local y = Soil.surfaceHeight(x, z)
			T:FillBall(Vector3.new(x, y - r * 0.45, z), r, M.Rock)
			for _ = 1, rng:NextInteger(1, 3) do
				local a = rng:NextNumber(0, math.pi * 2)
				T:FillBall(Vector3.new(x + math.cos(a) * r * 0.8, y - r * 0.6, z + math.sin(a) * r * 0.8), r * rng:NextNumber(0.45, 0.7), rng:NextNumber() < 0.5 and M.Slate or M.Rock)
			end
			if rng:NextNumber() < 0.5 then
				T:FillBall(Vector3.new(x, y + r * 0.42, z), r * 0.45, M.LeafyGrass) -- moss cap
				T:FillBall(Vector3.new(x, y - r * 0.45, z), r, M.Rock)
			end
			placed += 1
		end
		task.wait()
	end
	-- the cave: a big stone dome with a hollow and a tunnel entrance facing west
	local cx, cz, cr = F.Cave[1], F.Cave[2], F.Cave[3]
	local cy = Soil.surfaceHeight(cx, cz)
	T:FillBall(Vector3.new(cx, cy + 10, cz), cr * 0.78, M.Rock)
	T:FillBall(Vector3.new(cx + 50, cy, cz - 46), cr * 0.55, M.Slate)
	T:FillBall(Vector3.new(cx - 30, cy - 4, cz + 60), cr * 0.5, M.Rock)
	T:FillBall(Vector3.new(cx, cy + 4, cz), cr * 0.44, M.Air)
	for t = 0, 1, 0.08 do
		local p = Vector3.new(cx - cr * 1.0, cy + 8, cz + 10):Lerp(Vector3.new(cx - 20, cy + 6, cz), t)
		T:FillBall(p, 20, M.Air)
	end
	T:FillCylinder(CFrame.new(cx, cy - 28, cz), 8, cr * 0.42, M.Slate) -- cave floor
	local C = folder("Cave")
	for i = 1, 14 do
		local a = rng:NextNumber(0, math.pi * 2)
		local d = rng:NextNumber(18, cr * 0.36)
		local h = rng:NextNumber(10, 26)
		local col = i % 3 == 0 and Color3.fromRGB(190, 120, 255) or Color3.fromRGB(110, 210, 255)
		local base = Vector3.new(cx + math.cos(a) * d, cy - 24, cz + math.sin(a) * d)
		local cr2 = mk("Part", { Name = "Crystal", Size = Vector3.new(h * 0.35, h, h * 0.35), CFrame = CFrame.new(base + Vector3.new(0, h * 0.4, 0)) * CFrame.Angles(rng:NextNumber(-0.4, 0.4), rng:NextNumber(0, 6.28), rng:NextNumber(-0.4, 0.4)), Color = col, Material = M.Neon, Transparency = 0.15, CanCollide = false }, C)
		if i % 4 == 0 then
			local l = Instance.new("PointLight")
			l.Color, l.Range, l.Brightness = col, 28, 1.4
			l.Parent = cr2
		end
	end
	-- boulders and pebbles around the rest of the forest
	for _ = 1, 22 do
		local x, z = rng:NextNumber(-1440, 1440), rng:NextNumber(-1440, 1440)
		local region = Forest.regionAt(x, z)
		if region ~= "Woodland" and region ~= "Clearing" and not Forest.blocked(x, z, 60) and not Forest.isWater(x, z, 40) then
			local r = rng:NextNumber(18, 44)
			local y = Soil.surfaceHeight(x, z)
			T:FillBall(Vector3.new(x, y - r * 0.5, z), r, M.Rock)
			T:FillBall(Vector3.new(x, y + r * 0.35, z), r * 0.5, M.LeafyGrass)
			T:FillBall(Vector3.new(x, y - r * 0.5, z), r, M.Rock)
		end
	end
	for _ = 1, 90 do
		local x, z = rng:NextNumber(-1460, 1460), rng:NextNumber(-1460, 1460)
		if not Forest.blocked(x, z, 10) and not Forest.isWater(x, z, 10) then
			local r = rng:NextNumber(3, 10)
			T:FillBall(Vector3.new(x, Soil.surfaceHeight(x, z) - r * 0.35, z), r, M.Rock)
		end
	end
end

-- ---------------------------------------------------------------- trees
local KINDS = {
	Mother = { Bark = Color3.fromRGB(80, 64, 50), Ridge = Color3.fromRGB(58, 46, 36), Canopy = Color3.fromRGB(48, 84, 38), Moss = true, Branches = 3 },
	Oak = { Bark = Color3.fromRGB(94, 76, 60), Ridge = Color3.fromRGB(68, 54, 42), Canopy = Color3.fromRGB(56, 92, 42), Moss = true, Branches = 2 },
	Pine = { Bark = Color3.fromRGB(116, 74, 50), Ridge = Color3.fromRGB(84, 52, 36), Canopy = Color3.fromRGB(36, 70, 44), Moss = false, Branches = 1 },
	Birch = { Bark = Color3.fromRGB(224, 220, 210), Ridge = Color3.fromRGB(44, 42, 40), Canopy = Color3.fromRGB(96, 130, 56), Moss = false, Branches = 1, Marks = true },
	Ancient = { Bark = Color3.fromRGB(72, 62, 52), Ridge = Color3.fromRGB(50, 42, 34), Canopy = Color3.fromRGB(42, 74, 36), Moss = true, Branches = 4 },
}

local function root(a: Vector3, dir: Vector3, r: number, L: number, d: number, color: Color3, parent: Instance)
	local up = Vector3.new(0, 1, 0)
	local p0 = a + dir * (r * 0.72) + up * (r * 0.42)
	local p1 = a + dir * (r + L * 0.45) + up * (d * 0.15)
	local p2 = a + dir * (r + L) - up * (d * 0.35)
	cyl("Root", p0, p1, d, { Color = color, Material = M.Wood, CanCollide = true }, parent)
	ball(mk("Part", { Name = "RootBend", Size = Vector3.new(d * 0.95, d * 0.95, d * 0.95), CFrame = CFrame.new(p1), Color = color, Material = M.Wood, CanCollide = true }, parent))
	cyl("Root", p1, p2, d * 0.62, { Color = color, Material = M.Wood, CanCollide = true }, parent)
end

local function buildTree(Soil, spec, parent: Instance, rng, outer: boolean?)
	local x, z, r, kind = spec[1], spec[2], spec[3], spec[4]
	local K = KINDS[kind] or KINDS.Oak
	local y = Soil.surfaceHeight(x, z)
	local m = Instance.new("Model")
	m.Name = kind == "Mother" and "MotherOak" or (kind .. "Tree")
	local center = Vector3.new(x, y, z)
	local H = 2700
	mk("Part", { Name = "Trunk", Shape = Enum.PartType.Cylinder, Size = Vector3.new(H, r * 2, r * 2), CFrame = CFrame.new(x, y - 30 + H / 2, z) * CFrame.Angles(0, 0, math.pi / 2), Color = K.Bark, Material = M.Wood }, m)
	-- bark: deep ridges near the ground, or the dark marks of a birch
	if K.Marks then
		for _ = 1, 16 do
			local a = rng:NextNumber(0, math.pi * 2)
			local h = rng:NextNumber(10, 520)
			mk("Part", { Name = "BarkMark", Size = Vector3.new(r * rng:NextNumber(0.35, 0.7), r * rng:NextNumber(0.04, 0.1), 2), CFrame = CFrame.new(x, y + h, z) * CFrame.Angles(0, a, 0) * CFrame.new(0, 0, -r + 0.6), Color = K.Ridge, Material = M.SmoothPlastic, CanCollide = false }, m)
		end
	elseif not outer then
		local n = math.clamp(math.floor(r / 9), 8, 18)
		for i = 1, n do
			local a = (i / n) * math.pi * 2 + rng:NextNumber(-0.12, 0.12)
			local h = rng:NextNumber(260, 720)
			local w = r * rng:NextNumber(0.12, 0.2)
			mk("Part", { Name = "BarkRidge", Size = Vector3.new(w, h, w * 0.7), CFrame = CFrame.new(x, y - 10 + h / 2, z) * CFrame.Angles(0, a, 0) * CFrame.new(0, 0, -(r - w * 0.12)), Color = K.Ridge:Lerp(K.Bark, rng:NextNumber(0, 0.4)), Material = M.Wood, CanCollide = false }, m)
		end
	end
	-- roots spreading out of the trunk
	local rootColor = K.Bark:Lerp(Color3.fromRGB(120, 92, 66), 0.25)
	if kind == "Mother" then
		-- long roots run along the paths between the four colony plots
		for _, deg in { 0, 90, 180, 270 } do
			local a = math.rad(deg)
			root(center, Vector3.new(math.cos(a), 0, math.sin(a)), r, 230, r * 0.44, rootColor, m)
		end
		for _, deg in { 45, 135, 225, 315 } do
			local a = math.rad(deg)
			root(center, Vector3.new(math.cos(a), 0, math.sin(a)), r, 52, r * 0.5, rootColor, m)
		end
	else
		local n = outer and 3 or (kind == "Ancient" and 11 or (kind == "Birch" and 5 or 7))
		for i = 1, n do
			local a = (i / n) * math.pi * 2 + rng:NextNumber(-0.25, 0.25)
			local L = r * (kind == "Ancient" and rng:NextNumber(1.6, 2.6) or rng:NextNumber(1.0, 1.9))
			root(center, Vector3.new(math.cos(a), 0, math.sin(a)), r, L, r * rng:NextNumber(0.32, 0.46), rootColor, m)
		end
	end
	if not outer then
		-- moss hugging the base on the shady side
		if K.Moss then
			for _ = 1, 3 do
				local a = rng:NextNumber(math.pi * 0.9, math.pi * 1.6)
				local p = center + Vector3.new(math.cos(a), 0, math.sin(a)) * (r * 0.92)
				ball(mk("Part", { Name = "Moss", Size = Vector3.new(r * 0.5, r * rng:NextNumber(0.5, 0.9), r * 0.8), CFrame = CFrame.lookAt(p, center) + Vector3.new(0, r * 0.2, 0), Color = Color3.fromRGB(78 + rng:NextInteger(-8, 8), 112, 48), Material = M.LeafyGrass, CanCollide = false }, m))
			end
		end
		-- big low branches
		for _ = 1, K.Branches do
			local a = rng:NextNumber(0, math.pi * 2)
			local h = rng:NextNumber(520, 1100)
			local dir = Vector3.new(math.cos(a), rng:NextNumber(0.25, 0.6), math.sin(a)).Unit
			local s = Vector3.new(x, y + h, z) + Vector3.new(math.cos(a), 0, math.sin(a)) * r * 0.8
			cyl("Branch", s, s + dir * r * rng:NextNumber(2.5, 4), r * rng:NextNumber(0.22, 0.32), { Color = K.Bark, Material = M.Wood, CanCollide = false }, m)
		end
	end
	-- the canopy far above (mostly lost in the haze, but it casts shade)
	for _ = 1, outer and 1 or 2 do
		ball(mk("Part", { Name = "Canopy", Size = Vector3.new(r * rng:NextNumber(4, 6), r * rng:NextNumber(2, 3), r * rng:NextNumber(4, 6)), Position = Vector3.new(x + rng:NextNumber(-r, r), y + H - 300 + rng:NextNumber(-150, 150), z + rng:NextNumber(-r, r)), Color = K.Canopy, Material = M.LeafyGrass, CanCollide = false, CanQuery = false }, m))
	end
	m.Parent = parent
	return m
end

function ForestGen.trees(Soil)
	local F = Config_FOREST()
	local rng = Random.new(31337)
	local P = folder("Trees")
	for i, spec in F.Trees do
		buildTree(Soil, spec, P, rng)
		if i % 3 == 0 then
			task.wait()
		end
	end
	-- the forest goes on past the edge of the map
	local E = folder("EdgeTrees")
	local half = 1500
	local kinds = { "Oak", "Pine", "Birch", "Ancient", "Oak", "Pine" }
	local n = 28
	for i = 1, n do
		local a = (i / n) * math.pi * 2 + rng:NextNumber(-0.06, 0.06)
		-- a square ring just outside the boundary
		local dx, dz = math.cos(a), math.sin(a)
		local s = (half + rng:NextNumber(160, 420)) / math.max(math.abs(dx), math.abs(dz))
		local x, z = dx * s, dz * s
		buildTree(Soil, { x, z, rng:NextNumber(140, 320), kinds[rng:NextInteger(1, #kinds)] }, E, rng, true)
		if i % 4 == 0 then
			task.wait()
		end
	end
	-- stumps of old trees
	local S = folder("Stumps")
	for _, st in F.Stumps do
		local y = Soil.surfaceHeight(st[1], st[2])
		local t = template("Stump")
		if t then
			placeMesh("Stump", st[3] * 2 / math.max(t.Size.X, t.Size.Z), st[1], y - 4, st[2], CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), S, true)
		else
			mk("Part", { Name = "Stump", Shape = Enum.PartType.Cylinder, Size = Vector3.new(st[3] * 1.6, st[3] * 2, st[3] * 2), CFrame = CFrame.new(st[1], y + st[3] * 0.7, st[2]) * CFrame.Angles(0, 0, math.pi / 2), Color = Color3.fromRGB(96, 74, 54), Material = M.Wood }, S)
		end
	end
end

-- ---------------------------------------------------------------- fallen logs
function ForestGen.logs(Soil)
	local F = Config_FOREST()
	local rng = Random.new(4040)
	local P = folder("Logs")
	for _, l in F.Logs do
		local R = l[5]
		local ya, yb = Soil.surfaceHeight(l[1], l[2]), Soil.surfaceHeight(l[3], l[4])
		local a = Vector3.new(l[1], ya + R * 0.72, l[2])
		local b = Vector3.new(l[3], yb + R * 0.72, l[4])
		local m = Instance.new("Model")
		m.Name = "FallenLog"
		local bark = Color3.fromRGB(98 + rng:NextInteger(-8, 8), 76, 56)
		local log = cyl("Log", a, b, R * 2, { Color = bark, Material = M.Wood, CanCollide = true }, m)
		local axis = (b - a).Unit
		local side = axis:Cross(Vector3.new(0, 1, 0)).Unit
		-- bark strips along the top and sides
		for k = 1, 6 do
			local ang = (k / 6) * math.pi * 1.2 - math.pi * 0.1
			local off = side * math.cos(ang) * R * 0.97 + Vector3.new(0, math.sin(ang) * R * 0.97, 0)
			cyl("BarkStrip", a + axis * 20 + off, b - axis * 20 + off, R * 0.16, { Color = bark:Lerp(Color3.fromRGB(60, 46, 34), 0.5), Material = M.Wood, CanCollide = false }, m)
		end
		-- one end is a clean cut, the other is hollow and dark
		local disc = mk("Part", { Name = "CutEnd", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2, R * 1.92, R * 1.92), CFrame = log.CFrame * CFrame.new(log.Size.X / 2 + 0.2, 0, 0), Color = Color3.fromRGB(196, 160, 112), Material = M.Wood, CanCollide = false }, m)
		mk("Part", { Name = "Ring", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.4, R * 1.1, R * 1.1), CFrame = disc.CFrame, Color = Color3.fromRGB(170, 132, 90), Material = M.Wood, CanCollide = false }, m)
		mk("Part", { Name = "Hollow", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2, R * 1.5, R * 1.5), CFrame = log.CFrame * CFrame.new(-log.Size.X / 2 - 0.2, 0, 0), Color = Color3.fromRGB(28, 22, 18), Material = M.SmoothPlastic, CanCollide = false }, m)
		-- moss on top, shelf fungus on the sides, a few mushrooms
		local len = (b - a).Magnitude
		for _ = 1, math.floor(len / 140) + 2 do
			local p = a + axis * rng:NextNumber(len * 0.1, len * 0.9) + Vector3.new(0, R * 0.92, 0)
			ball(mk("Part", { Name = "Moss", Size = Vector3.new(rng:NextNumber(R * 0.6, R * 1.2), R * 0.35, rng:NextNumber(R * 0.8, R * 1.5)), CFrame = CFrame.lookAt(p, p + axis), Color = Color3.fromRGB(80 + rng:NextInteger(-8, 8), 118, 50), Material = M.LeafyGrass, CanCollide = false }, m))
		end
		for _ = 1, 5 do
			local t = rng:NextNumber(0.15, 0.85)
			local sgn = rng:NextNumber() < 0.5 and -1 or 1
			local p = a:Lerp(b, t) + side * sgn * R * 0.95 + Vector3.new(0, rng:NextNumber(-R * 0.2, R * 0.4), 0)
			ball(mk("Part", { Name = "ShelfFungus", Size = Vector3.new(R * 0.55, R * 0.12, R * 0.4), CFrame = CFrame.lookAt(p, p + side * sgn), Color = Color3.fromRGB(214, 170, 110), Material = M.SmoothPlastic, CanCollide = false }, m))
		end
		for _ = 1, 3 do
			local p = a:Lerp(b, rng:NextNumber(0.2, 0.8)) + Vector3.new(0, R * 0.95, 0)
			placeMesh(rng:NextNumber() < 0.5 and "MushroomCluster" or "FlyAgaric", rng:NextNumber(3, 5), p.X, p.Y, p.Z, CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), m)
		end
		m.Parent = P
		task.wait()
	end
end

-- ---------------------------------------------------------------- plants
local FLOWER_COLORS = {
	Color3.fromRGB(150, 96, 206), Color3.fromRGB(250, 210, 64), Color3.fromRGB(246, 246, 240),
	Color3.fromRGB(96, 136, 232), Color3.fromRGB(242, 146, 186),
}

local function flower(Soil, rng, x: number, z: number, parent: Instance)
	local m = Instance.new("Model")
	m.Name = "Wildflower"
	local y = Soil.surfaceHeight(x, z) - 1
	local h = rng:NextNumber(80, 170)
	local top = Vector3.new(x + rng:NextNumber(-10, 10), y + h, z + rng:NextNumber(-10, 10))
	cyl("Stem", Vector3.new(x, y, z), top, 4, { Color = Color3.fromRGB(86, 128, 58), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, m)
	local col = FLOWER_COLORS[rng:NextInteger(1, #FLOWER_COLORS)]
	local n = rng:NextInteger(5, 7)
	local pr = rng:NextNumber(10, 18)
	for i = 1, n do
		local cf = CFrame.new(top) * CFrame.Angles(0, (i / n) * math.pi * 2, 0) * CFrame.new(0, 0, -pr * 0.55) * CFrame.Angles(0.35, 0, 0)
		ball(mk("Part", { Name = "Petal", Size = Vector3.new(pr * 0.55, 1.2, pr), CFrame = cf, Color = col, Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, m))
	end
	ball(mk("Part", { Name = "Center", Size = Vector3.new(pr * 0.45, pr * 0.3, pr * 0.45), CFrame = CFrame.new(top + Vector3.new(0, 1, 0)), Color = Color3.fromRGB(250, 186, 40), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, m))
	ball(mk("Part", { Name = "Leaf", Size = Vector3.new(10, 1, h * 0.45), CFrame = CFrame.new(x, y + h * 0.25, z) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0) * CFrame.new(0, 0, -h * 0.2) * CFrame.Angles(0.5, 0, 0), Color = Color3.fromRGB(80, 126, 54), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, m))
	m.Parent = parent
end

local function glowMushroom(Soil, rng, x: number, z: number, parent: Instance, light: boolean)
	local m = Instance.new("Model")
	m.Name = "GlowMushroom"
	local y = Soil.surfaceHeight(x, z) - 1
	for k = 1, rng:NextInteger(2, 4) do
		local ox, oz = rng:NextNumber(-10, 10), rng:NextNumber(-10, 10)
		local h = rng:NextNumber(10, 26)
		local w = h * rng:NextNumber(0.7, 1.0)
		cyl("Stem", Vector3.new(x + ox, y, z + oz), Vector3.new(x + ox, y + h, z + oz), w * 0.22, { Color = Color3.fromRGB(200, 236, 255), Material = M.Neon, CanCollide = false, CanQuery = false }, m)
		local cap = ball(mk("Part", { Name = "Cap", Size = Vector3.new(w, w * 0.42, w), CFrame = CFrame.new(x + ox, y + h, z + oz), Color = Color3.fromRGB(80, 200, 255), Material = M.Neon, CanCollide = false, CanQuery = false }, m))
		if light and k == 1 then
			local l = Instance.new("PointLight")
			l.Color, l.Range, l.Brightness = Color3.fromRGB(90, 200, 255), 26, 1.2
			l.Parent = cap
		end
	end
	m.Parent = parent
end

-- a spot in a region away from trunks, water, colony spawns, rival nests and the cave
local function freeSpot(rng, rects, margin: number, plotGap: number?): (number?, number?)
	local F = Config_FOREST()
	for _ = 1, 30 do
		local rc = rects[rng:NextInteger(1, #rects)]
		local x, z = rng:NextNumber(rc[1] + 20, rc[3] - 20), rng:NextNumber(rc[2] + 20, rc[4] - 20)
		local ok = math.abs(x) < 1470 and math.abs(z) < 1470 and not Forest.blocked(x, z, margin) and not Forest.isWater(x, z, margin + 8)
		if ok then
			for _, pc in Config_PLOTS() do
				if (Vector2.new(x - pc.X, z - pc.Z)).Magnitude < (plotGap or 60) then
					ok = false
				end
			end
		end
		if ok and (Vector2.new(x - F.Cave[1], z - F.Cave[2])).Magnitude < F.Cave[3] + margin then
			ok = false
		end
		if ok then
			for _, s in Config_RIVALS() do
				if (Vector2.new(x - s.Pos.X, z - s.Pos.Z)).Magnitude < 90 then
					ok = false
				end
			end
		end
		if ok then
			return x, z
		end
	end
	return nil, nil
end

function ForestGen.plants(Soil)
	local F = Config_FOREST()
	local rng = Random.new(9090)
	local P = folder("Plants")
	for _, name in F.RegionOrder do
		local reg = F.Regions[name]
		local rects = reg.Rects
		local pl = reg.Plants
		local G = Instance.new("Folder")
		G.Name = name
		G.Parent = P
		-- ferns
		for i = 1, pl.Fern or 0 do
			-- big ferns stay out of the colony plots so they never hide a nest
			local x, z = freeSpot(rng, rects, 30, 280)
			if x then
				local y = Soil.surfaceHeight(x, z)
				if not placeMesh("Fern", rng:NextNumber(12, 24), x, y - 2, z, CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), G) then
					for k = 1, 6 do
						local a = k / 6 * math.pi * 2
						ball(mk("Part", { Name = "Frond", Size = Vector3.new(16, 2, 110), CFrame = CFrame.new(x, y + 30, z) * CFrame.Angles(0, a, 0) * CFrame.new(0, 0, -50) * CFrame.Angles(0.35, 0, 0), Color = Color3.fromRGB(66, 120, 48), Material = M.SmoothPlastic, CanCollide = false, CanQuery = false }, G))
					end
				end
			end
			if i % 15 == 0 then
				task.wait()
			end
		end
		-- mushrooms (red fly agarics and brown clusters)
		for i = 1, pl.Mushroom or 0 do
			local x, z = freeSpot(rng, rects, 12)
			if x then
				local y = Soil.surfaceHeight(x, z)
				local red = rng:NextNumber() < 0.3
				placeMesh(red and "FlyAgaric" or "MushroomCluster", red and rng:NextNumber(4, 9) or rng:NextNumber(5, 12), x, y - 1, z, CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), G)
			end
			if i % 20 == 0 then
				task.wait()
			end
		end
		-- rare glowing mushrooms
		for i = 1, pl.Glow or 0 do
			local x, z = freeSpot(rng, rects, 20)
			if x then
				glowMushroom(Soil, rng, x, z, G, i % 2 == 0)
			end
		end
		-- fallen leaves
		for i = 1, pl.Leaf or 0 do
			local x, z = freeSpot(rng, rects, 6)
			if x then
				local y = Soil.surfaceHeight(x, z)
				local p = placeMesh("Leaf", rng:NextNumber(12, 22), x, y, z, CFrame.Angles(0, rng:NextNumber(0, 6.28), 0) * CFrame.Angles(math.pi / 2 + rng:NextNumber(-0.12, 0.12), 0, rng:NextNumber(-0.1, 0.1)), G)
				if p then
					p.CFrame = CFrame.new(x, y + 0.4, z) * p.CFrame.Rotation
				end
			end
			if i % 40 == 0 then
				task.wait()
			end
		end
		-- acorns under the oaks, pine cones under the pines
		for _ = 1, pl.Acorn or 0 do
			local x, z = freeSpot(rng, rects, 8)
			if x then
				local y = Soil.surfaceHeight(x, z)
				placeMesh("Acorn", rng:NextNumber(4, 5.5), x, y - 1, z, CFrame.Angles(0, rng:NextNumber(0, 6.28), 0) * CFrame.Angles(rng:NextNumber() < 0.6 and math.pi / 2 or 0, 0, 0), G)
			end
		end
		for _ = 1, pl.Cone or 0 do
			local x, z = freeSpot(rng, rects, 8)
			if x then
				local y = Soil.surfaceHeight(x, z)
				local yaw = CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
				if not placeMesh("PineCone", rng:NextNumber(7, 11), x, y - 1, z, yaw, G) then
					-- a simple pine cone: stacked woody scales lying on its side
					local len = rng:NextNumber(30, 46)
					local base = CFrame.new(x, y + len * 0.18, z) * yaw
					for k = 0, 4 do
						local w = len * (0.42 - math.abs(k - 1.6) * 0.07)
						ball(mk("Part", { Name = "ConeScale", Size = Vector3.new(len * 0.24, w, w), CFrame = base * CFrame.new(-len * 0.4 + k * len * 0.2, 0, 0), Color = Color3.fromRGB(122 - k * 6, 82, 52), Material = M.Wood, CanCollide = false, CanQuery = false }, G))
					end
				end
			end
		end
		-- wildflowers
		for _ = 1, pl.Flower or 0 do
			local x, z = freeSpot(rng, rects, 10)
			if x then
				flower(Soil, rng, x, z, G)
			end
		end
		task.wait()
	end
	-- fallen twigs and branches on the forest floor
	local T = folder("Twigs")
	for _ = 1, 46 do
		local x, z = freeSpot(rng, { { -1450, -1450, 1450, 1450 } }, 20)
		if x then
			local len, d = rng:NextNumber(60, 220), rng:NextNumber(5, 12)
			local y = Soil.surfaceHeight(x, z) + d * 0.3
			local cf = CFrame.new(x, y, z) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
			local col = Color3.fromRGB(96 + rng:NextInteger(-12, 12), 76, 58)
			mk("Part", { Name = "Twig", Shape = Enum.PartType.Cylinder, Size = Vector3.new(len, d, d), CFrame = cf, Color = col, Material = M.Wood, CanCollide = true }, T)
			local s = cf * CFrame.new(rng:NextNumber(-len * 0.3, len * 0.3), 0, 0)
			mk("Part", { Name = "Twig", Shape = Enum.PartType.Cylinder, Size = Vector3.new(len * 0.35, d * 0.55, d * 0.55), CFrame = s * CFrame.Angles(0, rng:NextNumber(0.5, 1.0), 0) * CFrame.new(len * 0.17, 0, 0), Color = col, Material = M.Wood, CanCollide = false }, T)
		end
	end
end

-- ---------------------------------------------------------------- grass
-- keep grass where the region has it (thick in the clearing, sparse under the
-- big trees), recolour it to deep forest greens, clear it from trunks and water
function ForestGen.grass(from: number?, to: number?)
	local F = Config_FOREST()
	local grass = workspace.World:FindFirstChild("Grass")
	if not grass then
		return 0
	end
	local list = grass:GetDescendants()
	local count = 0
	for i = from or 1, math.min(to or #list, #list) do
		local p = list[i]
		if p:IsA("BasePart") and p.Parent then
			local pos = p.Position
			local cx, cz = math.floor(pos.X / 16), math.floor(pos.Z / 16)
			local h = (math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1 -- the same for a whole clump
			local region = F.Regions[Forest.regionAt(pos.X, pos.Z)]
			if h > region.Grass or Forest.blocked(pos.X, pos.Z, 4) or Forest.isWater(pos.X, pos.Z, 4) then
				p:Destroy()
				count += 1
			else
				local c = p.Color
				local sunny = region == F.Regions.Clearing
				local k = sunny and 0.15 or 0.35
				p.Color = c:Lerp(sunny and Color3.fromRGB(110, 150, 58) or Color3.fromRGB(58, 96, 40), k)
			end
		end
		if i % 2000 == 0 then
			task.wait()
		end
	end
	return #list
end

-- ---------------------------------------------------------------- light and air
function ForestGen.lighting()
	Lighting.ClockTime = 10.2
	Lighting.GeographicLatitude = 38
	Lighting.Ambient = Color3.fromRGB(50, 56, 42)
	Lighting.OutdoorAmbient = Color3.fromRGB(104, 118, 94)
	Lighting.EnvironmentDiffuseScale = 1
	Lighting.EnvironmentSpecularScale = 0.5
	Lighting.ShadowSoftness = 0.18
	local atm = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere", Lighting)
	atm.Density, atm.Offset, atm.Glare, atm.Haze = 0.36, 0.08, 0.35, 1.9
	atm.Color, atm.Decay = Color3.fromRGB(190, 208, 182), Color3.fromRGB(88, 108, 80)
	local rays = Lighting:FindFirstChildOfClass("SunRaysEffect") or Instance.new("SunRaysEffect", Lighting)
	rays.Intensity, rays.Spread = 0.1, 0.75
	local cc = Lighting:FindFirstChild("ColorGrade") or Instance.new("ColorCorrectionEffect")
	cc.Name = "ColorGrade"
	cc.Saturation, cc.Contrast, cc.TintColor = 0.12, 0.08, Color3.fromRGB(248, 252, 236)
	cc.Parent = Lighting
end

-- ---------------------------------------------------------------- steps

-- runs one step; "terrain" takes chunk indices (from, to) and returns the chunk count
function ForestGen.step(WorldGen, Soil, Config, step: string, from: number?, to: number?): number
	CFG = Config
	if step == "clear" then
		ForestGen.clear()
	elseif step == "terrain" then
		ForestGen.terrainColors()
		local list = WorldGen.chunkList(Config.WORLD.HalfSize)
		for i = from or 1, math.min(to or #list, #list) do
			WorldGen.terrainChunk(Soil, list[i][1], list[i][2])
			if i % 3 == 0 then
				task.wait()
			end
		end
		return #list
	elseif step == "water" then
		ForestGen.water(Soil)
	elseif step == "rocks" then
		ForestGen.rocks(Soil)
	elseif step == "trees" then
		ForestGen.trees(Soil)
	elseif step == "logs" then
		ForestGen.logs(Soil)
	elseif step == "plants" then
		ForestGen.plants(Soil)
	elseif step == "grass" then
		return ForestGen.grass(from, to)
	elseif step == "lighting" then
		ForestGen.lighting()
	elseif step == "done" then
		workspace.World:SetAttribute("Forest", true)
	end
	return 0
end

function ForestGen.build(WorldGen, Soil, Config)
	for _, s in ForestGen.STEPS do
		ForestGen.step(WorldGen, Soil, Config, s)
	end
end

return ForestGen
