-- WorldGen: the base of the world (terrain chunks, grass, boundary). The
-- forest itself is built by ForestGen. Older notes: it used to build the giant
-- backyard (soil layers, grass forest, clover,
-- dandelions, pebbles, twigs, house wall, fence, sidewalk, garden, tree, roots,
-- puddle, sandbox, vegetable patch, fallen log, hose, toys, mushrooms, boulders).
-- The middle of the lawn (where colonies live) has deep soil to dig in; the
-- outer lawn is a thinner crust, which keeps the huge backyard light to run.
-- The Studio place already contains a pre-built world (World has attribute
-- Built = true and HalfSize). A fresh place built from this repo builds it at
-- server start; an older, smaller place is expanded with WorldGen.expand.
local Lighting = game:GetService("Lighting")

local WorldGen = {}

local function mk(class: string, props, parent: Instance)
	local p = Instance.new(class)
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in props do
		p[k] = v
	end
	p.Parent = parent
	return p
end

local function ball(p: BasePart)
	local m = Instance.new("SpecialMesh")
	m.MeshType = Enum.MeshType.Sphere
	m.Parent = p
	return p
end

local function cyl(name: string, a: Vector3, b: Vector3, d: number, props, parent: Instance)
	local base = { Name = name, Shape = Enum.PartType.Cylinder, Size = Vector3.new((b - a).Magnitude, d, d), CFrame = CFrame.lookAt((a + b) / 2, b) * CFrame.Angles(0, math.pi / 2, 0) }
	for k, v in props do
		base[k] = v
	end
	return mk("Part", base, parent)
end

function WorldGen.lighting()
	Lighting.ClockTime = 14.2
	Lighting.GeographicLatitude = 35
	Lighting.Brightness = 3
	Lighting.EnvironmentDiffuseScale = 1
	Lighting.EnvironmentSpecularScale = 0.6
	Lighting.Ambient = Color3.fromRGB(58, 50, 42)
	Lighting.OutdoorAmbient = Color3.fromRGB(120, 116, 108)
	Lighting.ShadowSoftness = 0.12
	local atm = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere", Lighting)
	atm.Density, atm.Offset, atm.Glare, atm.Haze = 0.32, 0.12, 0.2, 1.6
	atm.Color, atm.Decay = Color3.fromRGB(205, 214, 220), Color3.fromRGB(110, 120, 130)
	local dof = Lighting:FindFirstChildOfClass("DepthOfFieldEffect") or Instance.new("DepthOfFieldEffect", Lighting)
	dof.FarIntensity, dof.FocusDistance, dof.InFocusRadius, dof.NearIntensity = 0.22, 30, 60, 0
	local bloom = Lighting:FindFirstChildOfClass("BloomEffect") or Instance.new("BloomEffect", Lighting)
	bloom.Intensity, bloom.Size, bloom.Threshold = 0.4, 22, 1.6
	local cc = Lighting:FindFirstChild("ColorGrade") or Instance.new("ColorCorrectionEffect")
	cc.Name = "ColorGrade"
	cc.Saturation, cc.Contrast, cc.TintColor = 0.08, 0.06, Color3.fromRGB(255, 250, 242)
	cc.Parent = Lighting
end

local CHUNK = 128
local DEEP_HALF = 640 -- deep soil inside -640..640 (every colony plot is in here)
local CRUST_BOTTOM = -32

function WorldGen.terrainColors()
	local T = workspace.Terrain
	pcall(function()
		T.Decoration = false
	end)
	T:SetMaterialColor(Enum.Material.Ground, Color3.fromRGB(96, 74, 54))
	T:SetMaterialColor(Enum.Material.Mud, Color3.fromRGB(70, 54, 42))
	T:SetMaterialColor(Enum.Material.Sandstone, Color3.fromRGB(146, 90, 60))
	T:SetMaterialColor(Enum.Material.Sand, Color3.fromRGB(194, 168, 120))
	T:SetMaterialColor(Enum.Material.Rock, Color3.fromRGB(112, 106, 98))
	T:SetMaterialColor(Enum.Material.Basalt, Color3.fromRGB(52, 50, 48))
end

-- one 128 x 128 column of soil; deep in the middle, a crust further out
function WorldGen.terrainChunk(Soil, x0: number, z0: number)
	local T = workspace.Terrain
	local AIR = Enum.Material.Air
	local deep = x0 >= -DEEP_HALF and x0 + CHUNK <= DEEP_HALF and z0 >= -DEEP_HALF and z0 + CHUNK <= DEEP_HALF
	local yBottom = deep and -216 or CRUST_BOTTOM
	local nx, nz = CHUNK / 4, CHUNK / 4
	local ny = deep and 58 or 10
	local region = Region3.new(Vector3.new(x0, yBottom, z0), Vector3.new(x0 + nx * 4, yBottom + ny * 4, z0 + nz * 4))
	local mats, occ = table.create(nx), table.create(nx)
	for ix = 1, nx do
		local mx, ox = table.create(ny), table.create(ny)
		mats[ix], occ[ix] = mx, ox
		for iy = 1, ny do
			mx[iy] = table.create(nz, AIR)
			ox[iy] = table.create(nz, 0)
		end
	end
	for ix = 1, nx do
		local x = x0 + (ix - 0.5) * 4
		for iz = 1, nz do
			local z = z0 + (iz - 0.5) * 4
			local h = Soil.surfaceHeight(x, z)
			for iy = 1, ny do
				local yb = yBottom + (iy - 1) * 4
				if yb >= h then
					break
				end
				mats[ix][iy][iz] = Soil.materialAt(x, yb + 2, z, h)
				occ[ix][iy][iz] = yb + 4 <= h and 1 or math.max(0.05, (h - yb) / 4)
			end
		end
	end
	T:WriteVoxels(region, 4, mats, occ)
end

-- every chunk origin of the lawn; skipHalf leaves an already built middle alone
function WorldGen.chunkList(half: number, skipHalf: number?)
	local list = {}
	local n = math.ceil((half + 40) / CHUNK)
	for cx = -n, n - 1 do
		for cz = -n, n - 1 do
			local x0, z0 = cx * CHUNK, cz * CHUNK
			local inside = skipHalf and x0 >= -skipHalf and x0 + CHUNK <= skipHalf and z0 >= -skipHalf and z0 + CHUNK <= skipHalf
			if not inside then
				table.insert(list, { x0, z0 })
			end
		end
	end
	return list
end

function WorldGen.terrain(Soil, half: number)
	workspace.Terrain:Clear()
	WorldGen.terrainColors()
	for _, ch in WorldGen.chunkList(half) do
		WorldGen.terrainChunk(Soil, ch[1], ch[2])
		task.wait()
	end
end

-- grass clumps; with innerHalf only the ring outside it is planted
function WorldGen.grass(Soil, plots, half: number?, innerHalf: number?, attempts: number?, seed: number?)
	half = half or 600
	local rng = Random.new(seed or 4242)
	local grass = workspace.World:FindFirstChild("Grass") or Instance.new("Folder")
	grass.Name = "Grass"
	grass.Parent = workspace.World
	local sectors = {}
	local function sector(x, z)
		local key = math.floor((x + 1600) / 200) .. "_" .. math.floor((z + 1600) / 200) .. (innerHalf and "o" or "")
		if not sectors[key] then
			sectors[key] = Instance.new("Model")
			sectors[key].Name = "Grass_" .. key
			sectors[key].Parent = grass
		end
		return sectors[key]
	end
	local lim = half - 15
	local function prop(p)
		p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch = true, false, false, false
		p.Material = Enum.Material.SmoothPlastic
	end
	for i = 1, attempts or 1900 do
		local x, z = rng:NextNumber(-lim, lim), rng:NextNumber(-lim, lim)
		if innerHalf and math.abs(x) < innerHalf and math.abs(z) < innerHalf then
			continue
		end
		local dens = math.noise(x / 110, z / 110, 3.9)
		local nearPlot = false
		for _, pc in plots do
			if (Vector3.new(x, 0, z) - Vector3.new(pc.X, 0, pc.Z)).Magnitude < 26 then
				nearPlot = true
			end
		end
		if not nearPlot and (dens > -0.25 or rng:NextNumber() < 0.25) then
			local y = Soil.surfaceHeight(x, z) - 0.6
			local parent = sector(x, z)
			local n = innerHalf and rng:NextInteger(2, 5) or rng:NextInteger(3, 7)
			local baseYaw = rng:NextNumber(0, math.pi * 2)
			local dry = rng:NextNumber() < 0.08
			for j = 1, n do
				local p = Vector3.new(x + rng:NextNumber(-1.6, 1.6), y, z + rng:NextNumber(-1.6, 1.6))
				local H = rng:NextNumber(30, 78) * (dens > 0.2 and 1.15 or 1)
				local W = rng:NextNumber(2.0, 3.3)
				local lean = rng:NextNumber(0.06, 0.32)
				local h1 = H * rng:NextNumber(0.5, 0.62)
				local h2 = H - h1
				local base = CFrame.new(p) * CFrame.Angles(0, baseYaw + (j / n) * math.pi * 2 + rng:NextNumber(-0.4, 0.4), 0) * CFrame.Angles(0, 0, lean)
				local g = rng:NextNumber(-12, 12)
				local isDry = dry and j <= 2
				local c2 = isDry and Color3.fromRGB(176 + g, 160 + g, 102) or Color3.fromRGB(84 + g, 142 + g, 50 + g * 0.5)
				local c1 = (isDry and Color3.fromRGB(150 + g, 136 + g, 84) or Color3.fromRGB(52 + g, 96 + g, 34 + g * 0.5)):Lerp(c2, 0.55)
				local a = Instance.new("Part")
				prop(a)
				a.Size = Vector3.new(0.2, h1 + 0.4, W)
				a.CFrame = base * CFrame.new(0, (h1 + 0.4) / 2, 0)
				a.Color = c1
				a.Parent = parent
				local top = base * CFrame.new(0, h1, 0) * CFrame.Angles(0, 0, lean * rng:NextNumber(0.8, 2.2) + rng:NextNumber(0.05, 0.25))
				local b = Instance.new("WedgePart")
				prop(b)
				b.Size = Vector3.new(0.2, h2, W)
				b.CFrame = top * CFrame.new(0, h2 / 2, 0)
				b.Color = c2
				b.Parent = parent
			end
		end
		if i % 150 == 0 then
			task.wait()
		end
	end
end

local function dandelion(Soil, rng, L, x: number, z: number, height: number)
	local model = Instance.new("Model")
	model.Name = "Dandelion"
	model.Parent = L
	local base = Vector3.new(x, Soil.surfaceHeight(x, z) - 1, z)
	local top = base + Vector3.new(rng:NextNumber(-0.12, 0.12), 1, rng:NextNumber(-0.12, 0.12)).Unit * height
	cyl("Stem", base, top, 5, { Color = Color3.fromRGB(96, 132, 62), Material = Enum.Material.SmoothPlastic, CanCollide = true }, model)
	ball(mk("Part", { Name = "Receptacle", Size = Vector3.new(16, 10, 16), CFrame = CFrame.new(top), Color = Color3.fromRGB(90, 126, 56), Material = Enum.Material.SmoothPlastic, CanCollide = false }, model))
	for ring = 1, 3 do
		local n, r = 14 + ring * 6, 6 + ring * 7
		for i = 1, n do
			local cf = CFrame.new(top + Vector3.new(0, 4 - ring * 1.2, 0)) * CFrame.Angles(0, (i / n) * math.pi * 2 + ring * 0.3, 0) * CFrame.new(0, 0, -r) * CFrame.Angles(0.35 - ring * 0.12, 0, 0)
			ball(mk("Part", { Name = "Petal", Size = Vector3.new(3.2, 0.8, 14), CFrame = cf, Color = Color3.fromRGB(255, 196 + ring * 12, 30 + ring * 6), Material = Enum.Material.SmoothPlastic, CanCollide = false }, model))
		end
	end
	for _ = 1, 7 do
		local len = rng:NextNumber(70, 120)
		local cf = CFrame.new(base + Vector3.new(0, 1.5, 0)) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0) * CFrame.new(0, 0, -len / 2) * CFrame.Angles(0.12, 0, 0)
		ball(mk("Part", { Name = "Leaf", Size = Vector3.new(16, 1, len), CFrame = cf, Color = Color3.fromRGB(70, 118, 44), Material = Enum.Material.SmoothPlastic, CanCollide = true }, model))
	end
end

-- random point on the lawn; with innerHalf only outside the middle square
local function lawnPoint(rng, lim: number, innerHalf: number?)
	for _ = 1, 40 do
		local x, z = rng:NextNumber(-lim, lim), rng:NextNumber(-lim, lim)
		if not innerHalf or math.abs(x) > innerHalf or math.abs(z) > innerHalf then
			return x, z
		end
	end
	return lim * 0.9, lim * 0.9
end

-- dandelions, clover, pebbles, twigs. innerHalf = only the outer ring.
function WorldGen.landmarks(Soil, half: number?, innerHalf: number?)
	half = half or 600
	local rng = Random.new(innerHalf and 7701 or 77)
	local L = workspace.World:FindFirstChild("Landmarks") or Instance.new("Folder")
	L.Name = "Landmarks"
	L.Parent = workspace.World
	local scale = innerHalf and ((half * half - innerHalf * innerHalf) / (600 * 600)) or 1
	-- dandelions
	if innerHalf then
		for _ = 1, math.floor(6 * scale) do
			local x, z = lawnPoint(rng, half - 60, innerHalf + 40)
			dandelion(Soil, rng, L, x, z, rng:NextNumber(200, 280))
			task.wait()
		end
	else
		for _, d in { { -120, -60, 230 }, { 180, 120, 260 }, { -440, 380, 200 }, { 420, -420, 240 }, { 40, 470, 210 }, { -480, -470, 250 } } do
			dandelion(Soil, rng, L, d[1], d[2], d[3])
			task.wait()
		end
	end
	-- clover patches
	for _ = 1, math.floor(14 * scale) do
		local cx, cz = lawnPoint(rng, half - 40, innerHalf)
		for _ = 1, rng:NextInteger(5, 10) do
			local x, z = cx + rng:NextNumber(-40, 40), cz + rng:NextNumber(-40, 40)
			local model = Instance.new("Model")
			model.Name = "Clover"
			model.Parent = L
			local base = Vector3.new(x, Soil.surfaceHeight(x, z) - 0.5, z)
			local top = base + Vector3.new(rng:NextNumber(-3, 3), rng:NextNumber(24, 44), rng:NextNumber(-3, 3))
			cyl("Stem", base, top, 1.4, { Color = Color3.fromRGB(110, 140, 80), Material = Enum.Material.SmoothPlastic, CanCollide = false, CanQuery = false }, model)
			local yaw = rng:NextNumber(0, 6.28)
			for i = 1, 3 do
				local cf = CFrame.new(top) * CFrame.Angles(0, yaw + i * (math.pi * 2 / 3), 0) * CFrame.new(0, 0, -6) * CFrame.Angles(0.18, 0, 0)
				ball(mk("Part", { Name = "Leaflet", Size = Vector3.new(11, 0.5, 12), CFrame = cf, Color = Color3.fromRGB(62, 120, 48), Material = Enum.Material.SmoothPlastic, CanCollide = false, CanQuery = false }, model))
				ball(mk("Part", { Name = "Mark", Size = Vector3.new(6, 0.55, 4), CFrame = cf * CFrame.new(0, 0.05, 1), Color = Color3.fromRGB(150, 186, 120), Material = Enum.Material.SmoothPlastic, CanCollide = false, CanQuery = false }, model))
			end
		end
		task.wait()
	end
	-- pebbles (half-buried terrain rock) and twigs
	for _ = 1, math.floor(70 * scale) do
		local x, z = lawnPoint(rng, half - 20, innerHalf)
		local r = rng:NextNumber(3, 12)
		workspace.Terrain:FillBall(Vector3.new(x, Soil.surfaceHeight(x, z) - r * 0.35, z), r, Enum.Material.Rock)
	end
	for _ = 1, math.floor(22 * scale) do
		local x, z = lawnPoint(rng, half - 40, innerHalf)
		local len, d = rng:NextNumber(50, 150), rng:NextNumber(3.5, 7)
		local cf = CFrame.new(x, Soil.surfaceHeight(x, z) + d * 0.35, z) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
		mk("Part", { Name = "Twig", Shape = Enum.PartType.Cylinder, Size = Vector3.new(len, d, d), CFrame = cf, Color = Color3.fromRGB(96 + rng:NextInteger(-10, 10), 78, 60), Material = Enum.Material.Wood, CanCollide = true }, L)
	end
end

-- the big new parts of the backyard (all in the outer lawn)
function WorldGen.extras(Soil, half: number)
	local rng = Random.new(2027)
	local T = workspace.Terrain
	local X = workspace.World:FindFirstChild("Extras") or Instance.new("Folder")
	X.Name = "Extras"
	X.Parent = workspace.World
	local function model(name: string)
		local m = Instance.new("Model")
		m.Name = name
		m.Parent = X
		return m
	end
	local function ground(x: number, z: number): number
		return Soil.surfaceHeight(x, z)
	end
	local k = half / 1500

	-- puddle: a shallow dip of rain water
	do
		local cx, cz = -800 * k, 950 * k
		local y = ground(cx, cz)
		for i = 1, 5 do
			local r = 130 - i * 14
			T:FillCylinder(CFrame.new(cx, y - 1 - i * 1.2, cz), 2.4, r, Enum.Material.Air)
		end
		T:FillCylinder(CFrame.new(cx, y - 4, cz), 6, 110, Enum.Material.Water)
		for _ = 1, 9 do
			local a, d = rng:NextNumber(0, 6.28), rng:NextNumber(118, 140)
			local x, z = cx + math.cos(a) * d, cz + math.sin(a) * d
			T:FillBall(Vector3.new(x, ground(x, z) - 1.5, z), rng:NextNumber(5, 10), Enum.Material.Mud)
		end
		task.wait()
	end

	-- sandbox: wooden frame full of sand
	do
		local m = model("Sandbox")
		local cx, cz = 1050 * k, 300 * k
		local y = ground(cx, cz)
		local S, H, W = 380, 56, 18
		T:FillBlock(CFrame.new(cx, y - 5, cz), Vector3.new(S - W * 2, 22, S - W * 2), Enum.Material.Sand)
		T:FillBlock(CFrame.new(cx, y + 9, cz), Vector3.new(S - W * 2, 8, S - W * 2), Enum.Material.Sand)
		for _, d in { { 0, -1 }, { 0, 1 }, { -1, 0 }, { 1, 0 } } do
			local size = d[1] == 0 and Vector3.new(S, H, W) or Vector3.new(W, H, S)
			mk("Part", { Name = "Plank", Size = size, Position = Vector3.new(cx + d[1] * (S - W) / 2, y + H / 2 - 6, cz + d[2] * (S - W) / 2), Color = Color3.fromRGB(178, 140, 96), Material = Enum.Material.WoodPlanks }, m)
		end
		-- toy shovel stuck in the sand
		mk("Part", { Name = "ShovelHandle", Size = Vector3.new(14, 260, 14), CFrame = CFrame.new(cx + 60, y + 120, cz - 40) * CFrame.Angles(0.35, 0, 0.2), Color = Color3.fromRGB(60, 140, 230), Material = Enum.Material.SmoothPlastic }, m)
		mk("Part", { Name = "ShovelBlade", Size = Vector3.new(70, 8, 90), CFrame = CFrame.new(cx + 52, y + 8, cz - 82) * CFrame.Angles(0.35 + math.pi / 2, 0, 0.2), Color = Color3.fromRGB(240, 70, 60), Material = Enum.Material.SmoothPlastic }, m)
		task.wait()
	end

	-- vegetable patch: soil rows with lettuce, carrot tops and a tomato plant
	do
		local m = model("VegetablePatch")
		local cx, cz = -1100 * k, -350 * k
		for row = 0, 4 do
			local z = cz + (row - 2) * 90
			T:FillBlock(CFrame.new(cx, ground(cx, z) + 1, z), Vector3.new(420, 10, 46), Enum.Material.Mud)
			for i = 0, 5 do
				local x = cx - 180 + i * 72 + rng:NextNumber(-8, 8)
				local y = ground(x, z) + 4
				if row % 2 == 0 then
					-- lettuce head
					for leaf = 1, 7 do
						local a = leaf / 7 * math.pi * 2
						ball(mk("Part", { Name = "Lettuce", Size = Vector3.new(34, 26, 40), CFrame = CFrame.new(x, y + 12, z) * CFrame.Angles(0, a, 0) * CFrame.new(0, 0, -10) * CFrame.Angles(-0.5, 0, 0), Color = Color3.fromRGB(120 + rng:NextInteger(-10, 10), 186, 80), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
					end
					ball(mk("Part", { Name = "LettuceHeart", Size = Vector3.new(30, 26, 30), Position = Vector3.new(x, y + 14, z), Color = Color3.fromRGB(170, 214, 110), Material = Enum.Material.SmoothPlastic }, m))
				else
					-- carrot tops
					for f = 1, 6 do
						local top = Vector3.new(x + rng:NextNumber(-20, 20), y + rng:NextNumber(70, 110), z + rng:NextNumber(-20, 20))
						cyl("CarrotFrond", Vector3.new(x, y, z), top, 2.2, { Color = Color3.fromRGB(70, 140, 50), Material = Enum.Material.SmoothPlastic, CanCollide = false, CanQuery = false }, m)
						ball(mk("Part", { Name = "Fern", Size = Vector3.new(22, 2, 30), CFrame = CFrame.new(top) * CFrame.Angles(0, f, 0.3), Color = Color3.fromRGB(80, 156, 56), Material = Enum.Material.SmoothPlastic, CanCollide = false, CanQuery = false }, m))
					end
					ball(mk("Part", { Name = "CarrotTop", Size = Vector3.new(14, 8, 14), Position = Vector3.new(x, y - 1, z), Color = Color3.fromRGB(236, 120, 40), Material = Enum.Material.SmoothPlastic }, m))
				end
			end
			task.wait()
		end
		local sx, sz = cx + 260, cz
		local sy = ground(sx, sz)
		mk("Part", { Name = "Stake", Size = Vector3.new(16, 520, 16), Position = Vector3.new(sx, sy + 255, sz), Color = Color3.fromRGB(150, 116, 80), Material = Enum.Material.Wood }, m)
		for i = 1, 6 do
			local y = sy + 80 + i * 60
			ball(mk("Part", { Name = "Tomato", Size = Vector3.new(44, 40, 44), Position = Vector3.new(sx + (i % 2 == 0 and 34 or -34), y, sz + rng:NextNumber(-20, 20)), Color = Color3.fromRGB(220, 50 + i * 8, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
			ball(mk("Part", { Name = "TomatoLeaf", Size = Vector3.new(60, 3, 30), CFrame = CFrame.new(sx, y + 20, sz) * CFrame.Angles(0, i * 1.1, 0.25) * CFrame.new(30, 0, 0), Color = Color3.fromRGB(60, 120, 46), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
		end
		task.wait()
	end

	-- fallen log with moss
	do
		local m = model("FallenLog")
		local cx, cz = 300 * k, 1150 * k
		local y = ground(cx, cz)
		local cf = CFrame.new(cx, y + 36, cz) * CFrame.Angles(0, 0.35, 0)
		mk("Part", { Name = "Log", Shape = Enum.PartType.Cylinder, Size = Vector3.new(720, 92, 92), CFrame = cf, Color = Color3.fromRGB(104, 80, 58), Material = Enum.Material.Wood }, m)
		mk("Part", { Name = "CutEnd", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2, 84, 84), CFrame = cf * CFrame.new(361, 0, 0), Color = Color3.fromRGB(196, 160, 110), Material = Enum.Material.Wood }, m)
		for _ = 1, 10 do
			local off = rng:NextNumber(-330, 330)
			ball(mk("Part", { Name = "Moss", Size = Vector3.new(rng:NextNumber(40, 90), 18, rng:NextNumber(40, 70)), CFrame = cf * CFrame.new(off, 40, rng:NextNumber(-14, 14)), Color = Color3.fromRGB(86, 130, 52), Material = Enum.Material.LeafyGrass, CanCollide = false }, m))
		end
		for _ = 1, 4 do
			local off = rng:NextNumber(-300, 300)
			local p = (cf * CFrame.new(off, 30, 44)).Position
			cyl("ShelfStem", p, p + Vector3.new(0, 4, 0), 4, { Color = Color3.fromRGB(220, 200, 170), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
			ball(mk("Part", { Name = "ShelfFungus", Size = Vector3.new(36, 8, 26), CFrame = CFrame.new(p) * cf.Rotation * CFrame.new(0, 0, 10), Color = Color3.fromRGB(214, 170, 110), Material = Enum.Material.SmoothPlastic }, m))
		end
		task.wait()
	end

	-- coiled garden hose
	do
		local m = model("GardenHose")
		local cx, cz = 1200 * k, -300 * k
		local y = ground(cx, cz)
		local prev
		for i = 0, 72 do
			local a = i / 24 * math.pi * 2
			local r = 150 - i * 0.9
			local p = Vector3.new(cx + math.cos(a) * r, y + 11 + math.floor(i / 24) * 20, cz + math.sin(a) * r)
			if prev then
				cyl("Hose", prev, p, 22, { Color = Color3.fromRGB(40, 140, 60), Material = Enum.Material.SmoothPlastic }, m)
			end
			prev = p
		end
		cyl("Nozzle", prev, prev + Vector3.new(60, 0, 20), 26, { Color = Color3.fromRGB(230, 200, 40), Material = Enum.Material.SmoothPlastic }, m)
		task.wait()
	end

	-- toys left on the lawn
	do
		local m = model("Toys")
		local bx, bz = -400 * k, -1150 * k
		local by = ground(bx, bz)
		mk("Part", { Name = "Ball", Shape = Enum.PartType.Ball, Size = Vector3.new(260, 260, 260), Position = Vector3.new(bx, by + 126, bz), Color = Color3.fromRGB(220, 46, 50), Material = Enum.Material.SmoothPlastic }, m)
		mk("Part", { Name = "BallStripe", Shape = Enum.PartType.Cylinder, Size = Vector3.new(30, 263, 263), CFrame = CFrame.new(bx, by + 126, bz) * CFrame.Angles(0, 0, 0.4), Color = Color3.fromRGB(250, 248, 240), Material = Enum.Material.SmoothPlastic }, m)
		local tx, tz = 500 * k, -1100 * k
		local ty = ground(tx, tz)
		local base = CFrame.new(tx, ty, tz) * CFrame.Angles(0, 0.6, 0)
		mk("Part", { Name = "TruckBed", Size = Vector3.new(170, 40, 300), CFrame = base * CFrame.new(0, 70, 40), Color = Color3.fromRGB(250, 196, 30), Material = Enum.Material.SmoothPlastic }, m)
		mk("Part", { Name = "TruckCab", Size = Vector3.new(160, 110, 110), CFrame = base * CFrame.new(0, 105, -160), Color = Color3.fromRGB(250, 196, 30), Material = Enum.Material.SmoothPlastic }, m)
		mk("Part", { Name = "Window", Size = Vector3.new(130, 50, 4), CFrame = base * CFrame.new(0, 125, -216), Color = Color3.fromRGB(120, 180, 220), Material = Enum.Material.Glass, Transparency = 0.3 }, m)
		for _, w in { { -90, -150 }, { 90, -150 }, { -90, 110 }, { 90, 110 } } do
			mk("Part", { Name = "Wheel", Shape = Enum.PartType.Cylinder, Size = Vector3.new(30, 90, 90), CFrame = base * CFrame.new(w[1], 45, w[2]), Color = Color3.fromRGB(30, 30, 32), Material = Enum.Material.SmoothPlastic }, m)
		end
		task.wait()
	end

	-- fairy ring of mushrooms
	do
		local m = model("MushroomRing")
		local cx, cz = -1250 * k, 1100 * k
		for i = 1, 11 do
			local a = i / 11 * math.pi * 2
			local x, z = cx + math.cos(a) * 130, cz + math.sin(a) * 130
			local y = ground(x, z)
			local h = rng:NextNumber(60, 120)
			local capW = rng:NextNumber(70, 120)
			cyl("Stem", Vector3.new(x, y - 2, z), Vector3.new(x, y + h, z), capW * 0.28, { Color = Color3.fromRGB(240, 232, 214), Material = Enum.Material.SmoothPlastic }, m)
			ball(mk("Part", { Name = "Cap", Size = Vector3.new(capW, capW * 0.45, capW), Position = Vector3.new(x, y + h, z), Color = Color3.fromRGB(176, 120, 76), Material = Enum.Material.SmoothPlastic }, m))
			ball(mk("Part", { Name = "Gills", Size = Vector3.new(capW * 0.9, capW * 0.15, capW * 0.9), Position = Vector3.new(x, y + h - capW * 0.12, z), Color = Color3.fromRGB(222, 200, 170), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
		end
		task.wait()
	end

	-- flower bed by the house: tulips and daisies
	do
		local m = model("FlowerBed")
		local cx, cz = -600 * k, -half + 160
		T:FillBlock(CFrame.new(cx, ground(cx, cz) + 1, cz), Vector3.new(620, 10, 170), Enum.Material.Mud)
		for i = 1, 14 do
			local x, z = cx - 280 + i * 40 + rng:NextNumber(-8, 8), cz + rng:NextNumber(-60, 60)
			local y = ground(x, z)
			local h = rng:NextNumber(260, 420)
			cyl("Stem", Vector3.new(x, y, z), Vector3.new(x, y + h, z), 7, { Color = Color3.fromRGB(80, 140, 60), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
			if i % 2 == 0 then
				local col = ({ Color3.fromRGB(230, 50, 70), Color3.fromRGB(250, 200, 50), Color3.fromRGB(240, 120, 190) })[rng:NextInteger(1, 3)]
				for p = 1, 5 do
					ball(mk("Part", { Name = "TulipPetal", Size = Vector3.new(26, 60, 18), CFrame = CFrame.new(x, y + h + 24, z) * CFrame.Angles(0, p / 5 * math.pi * 2, 0) * CFrame.new(0, 0, -11) * CFrame.Angles(-0.15, 0, 0), Color = col, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
				end
			else
				for p = 1, 14 do
					ball(mk("Part", { Name = "DaisyPetal", Size = Vector3.new(8, 2, 34), CFrame = CFrame.new(x, y + h, z) * CFrame.Angles(0, p / 14 * math.pi * 2, 0) * CFrame.new(0, 0, -19), Color = Color3.fromRGB(252, 252, 246), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
				end
				ball(mk("Part", { Name = "DaisyCenter", Size = Vector3.new(16, 6, 16), Position = Vector3.new(x, y + h + 1, z), Color = Color3.fromRGB(250, 196, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
			end
			for l = 1, 2 do
				ball(mk("Part", { Name = "Leaf", Size = Vector3.new(16, 2, 110), CFrame = CFrame.new(x, y + 40 * l, z) * CFrame.Angles(0, l * 2.1 + i, 0) * CFrame.new(0, 0, -50) * CFrame.Angles(0.5, 0, 0), Color = Color3.fromRGB(70, 130, 56), Material = Enum.Material.SmoothPlastic, CanCollide = false }, m))
			end
		end
		task.wait()
	end

	-- stepping stones from the house into the lawn
	do
		local m = model("SteppingStones")
		for i = 0, 6 do
			local x, z = 200 * k + math.sin(i * 0.7) * 30, -half + 120 + i * 150
			local y = ground(x, z)
			mk("Part", { Name = "Stone", Size = Vector3.new(130, 8, 100), CFrame = CFrame.new(x, y - 3.2, z) * CFrame.Angles(0, i * 0.4, 0), Color = Color3.fromRGB(170 + rng:NextInteger(-12, 12), 166, 156), Material = Enum.Material.Slate }, m)
		end
	end

	-- big boulders half buried in the outer lawn
	for _ = 1, 14 do
		local x, z = lawnPoint(rng, half - 80, 700)
		local r = rng:NextNumber(22, 48)
		T:FillBall(Vector3.new(x, ground(x, z) - r * 0.3, z), r, Enum.Material.Rock)
	end
end

-- house (north), fence (east), sidewalk (south), garden (west), tree, roots
function WorldGen.edges(half: number?)
	half = half or 600
	local W = workspace.World
	local rng = Random.new(91)
	local span = half * 2 + 200
	-- house wall (north)
	local house = Instance.new("Model")
	house.Name = "House"
	house.Parent = W
	mk("Part", { Name = "Foundation", Size = Vector3.new(span, 280, 60), Position = Vector3.new(0, 60, -half - 30), Color = Color3.fromRGB(150, 147, 140), Material = Enum.Material.Concrete }, house)
	mk("Part", { Name = "Footing", Size = Vector3.new(span, 60, 120), Position = Vector3.new(0, -60, -half - 40), Color = Color3.fromRGB(130, 128, 122), Material = Enum.Material.Concrete }, house)
	for i = 0, 10 do
		mk("Part", { Name = "Siding", Size = Vector3.new(span, 166, 18), CFrame = CFrame.new(0, 283 + i * 160, -half - 12) * CFrame.Angles(-0.06, 0, 0), Color = Color3.fromRGB(196, 204, 210), Material = Enum.Material.WoodPlanks }, house)
	end
	mk("Part", { Name = "BackDoor", Size = Vector3.new(380, 820, 10), Position = Vector3.new(-200, 690, -half + 2), Color = Color3.fromRGB(120, 90, 64), Material = Enum.Material.Wood }, house)
	mk("Part", { Name = "Step", Size = Vector3.new(520, 70, 160), Position = Vector3.new(-200, 20, -half + 80), Color = Color3.fromRGB(160, 156, 148), Material = Enum.Material.Concrete }, house)
	mk("Part", { Name = "Downspout", Size = Vector3.new(90, 1700, 70), Position = Vector3.new(380, 1050, -half + 40), Color = Color3.fromRGB(226, 226, 222), Material = Enum.Material.SmoothPlastic }, house)
	mk("Part", { Name = "DownspoutElbow", Size = Vector3.new(90, 90, 170), CFrame = CFrame.new(380, 220, -half + 100) * CFrame.Angles(-0.6, 0, 0), Color = Color3.fromRGB(226, 226, 222), Material = Enum.Material.SmoothPlastic }, house)
	mk("Part", { Name = "SplashBlock", Size = Vector3.new(140, 14, 260), Position = Vector3.new(380, 5, -half + 170), Color = Color3.fromRGB(160, 158, 150), Material = Enum.Material.Concrete }, house)
	workspace.Terrain:FillBlock(CFrame.new(380, -2, -half + 240), Vector3.new(220, 8, 120), Enum.Material.Mud)
	-- fence (east)
	local fence = Instance.new("Model")
	fence.Name = "Fence"
	fence.Parent = W
	local z = -half - 40
	while z < half + 40 do
		mk("Part", { Name = "Board", Size = Vector3.new(18, 1300, 138), Position = Vector3.new(half + 24, 560, z + 69), Color = Color3.fromRGB(150 + rng:NextInteger(-12, 12), 118 + rng:NextInteger(-10, 10), 86), Material = Enum.Material.Wood }, fence)
		z += 142
	end
	for _, y in { 300, 1000 } do
		mk("Part", { Name = "Rail", Size = Vector3.new(40, 90, span), Position = Vector3.new(half + 50, y, 0), Color = Color3.fromRGB(128, 100, 72), Material = Enum.Material.Wood }, fence)
	end
	-- sidewalk (south)
	local sw = Instance.new("Model")
	sw.Name = "Sidewalk"
	sw.Parent = W
	local n = math.ceil(span / 260)
	for i = 0, n do
		mk("Part", { Name = "Slab", Size = Vector3.new(256, 60, 600), Position = Vector3.new(-span / 2 + i * 260, -20, half + 320), Color = Color3.fromRGB(176, 174, 166), Material = Enum.Material.Concrete }, sw)
	end
	-- garden edging + flowers (west)
	local gd = Instance.new("Model")
	gd.Name = "Garden"
	gd.Parent = W
	local zz = -half - 40
	while zz < half + 40 do
		mk("Part", { Name = "Brick", Size = Vector3.new(90, 70, 188), Position = Vector3.new(-half - 35, 22, zz + 95), Color = Color3.fromRGB(150 + rng:NextInteger(-14, 14), 70, 52), Material = Enum.Material.Brick }, gd)
		zz += 194
	end
	mk("Part", { Name = "Mulch", Size = Vector3.new(700, 40, span), Position = Vector3.new(-half - 430, 30, 0), Color = Color3.fromRGB(92, 58, 40), Material = Enum.Material.Wood, CanCollide = false }, gd)
	for _ = 1, math.floor(7 * half / 600) do
		local x, z2 = -half - 160 - rng:NextNumber(0, 400), rng:NextNumber(-half + 40, half - 40)
		local h = rng:NextNumber(900, 1500)
		mk("Part", { Name = "FlowerStem", Shape = Enum.PartType.Cylinder, Size = Vector3.new(h, 26, 26), CFrame = CFrame.new(x, 50 + h / 2, z2) * CFrame.Angles(0, 0, math.pi / 2), Color = Color3.fromRGB(80, 128, 60), Material = Enum.Material.SmoothPlastic, CanCollide = false }, gd)
		local col = ({ Color3.fromRGB(220, 60, 80), Color3.fromRGB(250, 200, 60), Color3.fromRGB(240, 120, 170), Color3.fromRGB(250, 250, 245) })[rng:NextInteger(1, 4)]
		for k = 1, 6 do
			ball(mk("Part", { Name = "Petal", Size = Vector3.new(110, 260, 60), CFrame = CFrame.new(x, 50 + h + 90, z2) * CFrame.Angles(0, k * math.pi / 3, 0) * CFrame.new(0, 0, -40) * CFrame.Angles(-0.3, 0, 0), Color = col, Material = Enum.Material.SmoothPlastic, CanCollide = false }, gd))
		end
	end
	-- giant tree beyond the fence + roots under the lawn
	local tree = Instance.new("Model")
	tree.Name = "Tree"
	tree.Parent = W
	mk("Part", { Name = "Trunk", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2040, 520, 520), CFrame = CFrame.new(half + 550, 1000, -520) * CFrame.Angles(0, 0, math.pi / 2), Color = Color3.fromRGB(90, 76, 62), Material = Enum.Material.Wood }, tree)
	for _ = 1, 9 do
		ball(mk("Part", { Name = "Canopy", Size = Vector3.new(rng:NextNumber(1200, 1900), rng:NextNumber(700, 1000), rng:NextNumber(1200, 1900)), Position = Vector3.new(half + 550 + rng:NextNumber(-900, 600), 2100 + rng:NextNumber(-200, 300), -520 + rng:NextNumber(-900, 900)), Color = Color3.fromRGB(52, 92, 40), Material = Enum.Material.LeafyGrass, CanCollide = false }, tree))
	end
	local roots = Instance.new("Model")
	roots.Name = "Roots"
	roots.Parent = W
	for _ = 1, 9 do
		local a = Vector3.new(half + 40, rng:NextNumber(-28, -10), rng:NextNumber(-600, -100))
		local b = a + Vector3.new(-rng:NextNumber(250, 600), rng:NextNumber(-6, 6), rng:NextNumber(-120, 220))
		local d = rng:NextNumber(7, 18)
		cyl("Root", a, b, d, { Color = Color3.fromRGB(110, 82, 58), Material = Enum.Material.Wood }, roots)
		for _ = 1, 3 do
			local p = a:Lerp(b, rng:NextNumber(0.2, 0.9))
			local q = p + Vector3.new(rng:NextNumber(-70, 70), rng:NextNumber(-8, 6), rng:NextNumber(-70, 70))
			cyl("Rootlet", p, q, d * 0.45, { Color = Color3.fromRGB(128, 98, 70), Material = Enum.Material.Wood }, roots)
		end
	end
	WorldGen.boundary(half)
end

-- invisible walls at the edge of the map
function WorldGen.boundary(half: number)
	local W = workspace.World
	local old = W:FindFirstChild("Boundary")
	if old then
		old:Destroy()
	end
	local bd = Instance.new("Folder")
	bd.Name = "Boundary"
	bd.Parent = W
	local side = half * 2 + 20
	for _, d in { { Vector3.new(0, 200, -half - 3), Vector3.new(side, 800, 6) }, { Vector3.new(0, 200, half + 3), Vector3.new(side, 800, 6) }, { Vector3.new(-half - 3, 200, 0), Vector3.new(6, 800, side) }, { Vector3.new(half + 3, 200, 0), Vector3.new(6, 800, side) } } do
		mk("Part", { Name = "Wall", Position = d[1], Size = d[2], Transparency = 1, CanCollide = true, CanQuery = false, CanTouch = false, CastShadow = false }, bd)
	end
end

local EDGE_MODELS = { "House", "Fence", "Sidewalk", "Garden", "Tree", "Roots", "Boundary" }

-- grows an older, smaller backyard to Config.WORLD.HalfSize without touching
-- the middle (so dug colonies stay exactly where they are). step = which part
-- to build: "terrain" (with from/to chunk indices), "edges", "landmarks",
-- "grass", "extras". Studio runs these one by one; the server runs them all.
function WorldGen.expandStep(Soil, Config, step: string, from: number?, to: number?)
	local world = workspace.World
	local half = Config.WORLD.HalfSize
	local old = world:GetAttribute("HalfSize") or Config.WORLD.OldHalfSize
	if step == "terrain" then
		local list = WorldGen.chunkList(half, DEEP_HALF)
		for i = from or 1, math.min(to or #list, #list) do
			WorldGen.terrainChunk(Soil, list[i][1], list[i][2])
			if i % 4 == 0 then
				task.wait()
			end
		end
		return #list
	elseif step == "edges" then
		for _, name in EDGE_MODELS do
			local m = world:FindFirstChild(name)
			if m then
				m:Destroy()
			end
		end
		WorldGen.edges(half)
	elseif step == "landmarks" then
		WorldGen.landmarks(Soil, half, old)
	elseif step == "grass" then
		local area = (half * half - old * old) / (600 * 600)
		WorldGen.grass(Soil, Config.PLOTS, half, old, math.floor(1900 * area * 0.55), 4343)
	elseif step == "extras" then
		WorldGen.extras(Soil, half)
	elseif step == "done" then
		world:SetAttribute("HalfSize", half)
	end
	return 0
end

function WorldGen.expand(Soil, Config)
	for _, step in { "terrain", "edges", "landmarks", "grass", "extras", "done" } do
		WorldGen.expandStep(Soil, Config, step)
	end
end

-- builds everything once; the Studio place ships with World.Built = true and
-- World.Forest = true. An older backyard place is turned into the forest here.
function WorldGen.ensure(Soil, Config)
	local ForestGen = require(script.Parent.ForestGen)
	local world = workspace:FindFirstChild("World")
	if world and world:GetAttribute("Built") then
		local changed = false
		if (world:GetAttribute("HalfSize") or Config.WORLD.OldHalfSize) < Config.WORLD.HalfSize then
			WorldGen.expand(Soil, Config)
			changed = true
		end
		if not world:GetAttribute("Forest") then
			ForestGen.build(WorldGen, Soil, Config)
			changed = true
		end
		return changed
	end
	if not world then
		world = Instance.new("Folder")
		world.Name = "World"
		world.Parent = workspace
	end
	world:ClearAllChildren()
	local half = Config.WORLD.HalfSize
	WorldGen.lighting()
	WorldGen.boundary(half)
	WorldGen.grass(Soil, Config.PLOTS, 600)
	WorldGen.grass(Soil, Config.PLOTS, half, 600, math.floor(1900 * (half * half - 360000) / 360000 * 0.55), 4343)
	ForestGen.build(WorldGen, Soil, Config) -- terrain, water, rocks, trees, logs, plants
	world:SetAttribute("Built", true)
	world:SetAttribute("HalfSize", half)
	return true
end

return WorldGen
