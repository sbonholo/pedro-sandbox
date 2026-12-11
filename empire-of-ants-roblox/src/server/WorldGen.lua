-- WorldGen: builds the giant backyard (soil layers, grass forest, clover,
-- dandelions, pebbles, twigs, house wall, fence, sidewalk, garden, tree, roots).
-- The Studio place already contains a pre-built world (World has attribute
-- Built = true). A fresh place built from this repo builds it at server start.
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

function WorldGen.terrain(Soil)
	local T = workspace.Terrain
	T:Clear()
	pcall(function()
		T.Decoration = false
	end)
	T:SetMaterialColor(Enum.Material.Ground, Color3.fromRGB(96, 74, 54))
	T:SetMaterialColor(Enum.Material.Mud, Color3.fromRGB(70, 54, 42))
	T:SetMaterialColor(Enum.Material.Sandstone, Color3.fromRGB(146, 90, 60))
	T:SetMaterialColor(Enum.Material.Sand, Color3.fromRGB(194, 168, 120))
	T:SetMaterialColor(Enum.Material.Rock, Color3.fromRGB(112, 106, 98))
	T:SetMaterialColor(Enum.Material.Basalt, Color3.fromRGB(52, 50, 48))
	local AIR = Enum.Material.Air
	for cx = 0, 9 do
		for cz = 0, 9 do
			local x0, z0 = -640 + cx * 128, -640 + cz * 128
			local nx, ny, nz = 32, 58, 32
			local region = Region3.new(Vector3.new(x0, -216, z0), Vector3.new(x0 + nx * 4, -216 + ny * 4, z0 + nz * 4))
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
						local yb = -216 + (iy - 1) * 4
						if yb >= h then
							break
						end
						mats[ix][iy][iz] = Soil.materialAt(x, yb + 2, z, h)
						occ[ix][iy][iz] = yb + 4 <= h and 1 or math.max(0.05, (h - yb) / 4)
					end
				end
			end
			T:WriteVoxels(region, 4, mats, occ)
			task.wait()
		end
	end
end

function WorldGen.grass(Soil, plots)
	local rng = Random.new(4242)
	local grass = Instance.new("Folder")
	grass.Name = "Grass"
	grass.Parent = workspace.World
	local sectors = {}
	local function sector(x, z)
		local key = math.floor((x + 600) / 200) .. "_" .. math.floor((z + 600) / 200)
		if not sectors[key] then
			sectors[key] = Instance.new("Model")
			sectors[key].Name = "Grass_" .. key
			sectors[key].Parent = grass
		end
		return sectors[key]
	end
	local function prop(p)
		p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch = true, false, false, false
		p.Material = Enum.Material.SmoothPlastic
	end
	for i = 1, 1900 do
		local x, z = rng:NextNumber(-585, 585), rng:NextNumber(-585, 585)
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
			local n = rng:NextInteger(3, 7)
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

function WorldGen.landmarks(Soil)
	local rng = Random.new(77)
	local L = Instance.new("Folder")
	L.Name = "Landmarks"
	L.Parent = workspace.World
	-- dandelions
	for _, d in { { -120, -60, 230 }, { 180, 120, 260 }, { -440, 380, 200 }, { 420, -420, 240 }, { 40, 470, 210 }, { -480, -470, 250 } } do
		local model = Instance.new("Model")
		model.Name = "Dandelion"
		model.Parent = L
		local base = Vector3.new(d[1], Soil.surfaceHeight(d[1], d[2]) - 1, d[2])
		local top = base + Vector3.new(rng:NextNumber(-0.12, 0.12), 1, rng:NextNumber(-0.12, 0.12)).Unit * d[3]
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
		task.wait()
	end
	-- clover patches
	for _ = 1, 14 do
		local cx, cz = rng:NextNumber(-560, 560), rng:NextNumber(-560, 560)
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
	for _ = 1, 70 do
		local x, z = rng:NextNumber(-580, 580), rng:NextNumber(-580, 580)
		local r = rng:NextNumber(3, 12)
		workspace.Terrain:FillBall(Vector3.new(x, Soil.surfaceHeight(x, z) - r * 0.35, z), r, Enum.Material.Rock)
	end
	for _ = 1, 22 do
		local x, z = rng:NextNumber(-560, 560), rng:NextNumber(-560, 560)
		local len, d = rng:NextNumber(50, 150), rng:NextNumber(3.5, 7)
		local cf = CFrame.new(x, Soil.surfaceHeight(x, z) + d * 0.35, z) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
		mk("Part", { Name = "Twig", Shape = Enum.PartType.Cylinder, Size = Vector3.new(len, d, d), CFrame = cf, Color = Color3.fromRGB(96 + rng:NextInteger(-10, 10), 78, 60), Material = Enum.Material.Wood, CanCollide = true }, L)
	end
end

function WorldGen.edges()
	local W = workspace.World
	local rng = Random.new(91)
	-- house wall (north)
	local house = Instance.new("Model")
	house.Name = "House"
	house.Parent = W
	mk("Part", { Name = "Foundation", Size = Vector3.new(1400, 280, 60), Position = Vector3.new(0, 60, -630), Color = Color3.fromRGB(150, 147, 140), Material = Enum.Material.Concrete }, house)
	mk("Part", { Name = "Footing", Size = Vector3.new(1400, 60, 120), Position = Vector3.new(0, -60, -640), Color = Color3.fromRGB(130, 128, 122), Material = Enum.Material.Concrete }, house)
	for i = 0, 10 do
		mk("Part", { Name = "Siding", Size = Vector3.new(1400, 166, 18), CFrame = CFrame.new(0, 283 + i * 160, -612) * CFrame.Angles(-0.06, 0, 0), Color = Color3.fromRGB(196, 204, 210), Material = Enum.Material.WoodPlanks }, house)
	end
	mk("Part", { Name = "Downspout", Size = Vector3.new(90, 1700, 70), Position = Vector3.new(380, 1050, -560), Color = Color3.fromRGB(226, 226, 222), Material = Enum.Material.SmoothPlastic }, house)
	mk("Part", { Name = "DownspoutElbow", Size = Vector3.new(90, 90, 170), CFrame = CFrame.new(380, 220, -500) * CFrame.Angles(-0.6, 0, 0), Color = Color3.fromRGB(226, 226, 222), Material = Enum.Material.SmoothPlastic }, house)
	mk("Part", { Name = "SplashBlock", Size = Vector3.new(140, 14, 260), Position = Vector3.new(380, 5, -430), Color = Color3.fromRGB(160, 158, 150), Material = Enum.Material.Concrete }, house)
	workspace.Terrain:FillBlock(CFrame.new(380, -2, -360), Vector3.new(220, 8, 120), Enum.Material.Mud)
	-- fence (east)
	local fence = Instance.new("Model")
	fence.Name = "Fence"
	fence.Parent = W
	local z = -640
	while z < 640 do
		mk("Part", { Name = "Board", Size = Vector3.new(18, 1300, 138), Position = Vector3.new(624, 560, z + 69), Color = Color3.fromRGB(150 + rng:NextInteger(-12, 12), 118 + rng:NextInteger(-10, 10), 86), Material = Enum.Material.Wood }, fence)
		z += 142
	end
	for _, y in { 300, 1000 } do
		mk("Part", { Name = "Rail", Size = Vector3.new(40, 90, 1300), Position = Vector3.new(650, y, 0), Color = Color3.fromRGB(128, 100, 72), Material = Enum.Material.Wood }, fence)
	end
	-- sidewalk (south)
	local sw = Instance.new("Model")
	sw.Name = "Sidewalk"
	sw.Parent = W
	for i = 0, 4 do
		mk("Part", { Name = "Slab", Size = Vector3.new(256, 60, 600), Position = Vector3.new(-512 + i * 260, -20, 920), Color = Color3.fromRGB(176, 174, 166), Material = Enum.Material.Concrete }, sw)
	end
	-- garden edging + flowers (west)
	local gd = Instance.new("Model")
	gd.Name = "Garden"
	gd.Parent = W
	local zz = -640
	while zz < 640 do
		mk("Part", { Name = "Brick", Size = Vector3.new(90, 70, 188), Position = Vector3.new(-635, 22, zz + 95), Color = Color3.fromRGB(150 + rng:NextInteger(-14, 14), 70, 52), Material = Enum.Material.Brick }, gd)
		zz += 194
	end
	mk("Part", { Name = "Mulch", Size = Vector3.new(700, 40, 1400), Position = Vector3.new(-1030, 30, 0), Color = Color3.fromRGB(92, 58, 40), Material = Enum.Material.Wood, CanCollide = false }, gd)
	for _ = 1, 7 do
		local x, z2 = -760 - rng:NextNumber(0, 400), rng:NextNumber(-560, 560)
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
	mk("Part", { Name = "Trunk", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2040, 520, 520), CFrame = CFrame.new(1150, 1000, -520) * CFrame.Angles(0, 0, math.pi / 2), Color = Color3.fromRGB(90, 76, 62), Material = Enum.Material.Wood }, tree)
	for _ = 1, 9 do
		ball(mk("Part", { Name = "Canopy", Size = Vector3.new(rng:NextNumber(1200, 1900), rng:NextNumber(700, 1000), rng:NextNumber(1200, 1900)), Position = Vector3.new(1150 + rng:NextNumber(-900, 600), 2100 + rng:NextNumber(-200, 300), -520 + rng:NextNumber(-900, 900)), Color = Color3.fromRGB(52, 92, 40), Material = Enum.Material.LeafyGrass, CanCollide = false }, tree))
	end
	local roots = Instance.new("Model")
	roots.Name = "Roots"
	roots.Parent = W
	for _ = 1, 9 do
		local a = Vector3.new(640, rng:NextNumber(-90, -14), rng:NextNumber(-600, -100))
		local b = a + Vector3.new(-rng:NextNumber(250, 600), rng:NextNumber(-40, 20), rng:NextNumber(-120, 220))
		local d = rng:NextNumber(7, 18)
		cyl("Root", a, b, d, { Color = Color3.fromRGB(110, 82, 58), Material = Enum.Material.Wood }, roots)
		for _ = 1, 3 do
			local p = a:Lerp(b, rng:NextNumber(0.2, 0.9))
			local q = p + Vector3.new(rng:NextNumber(-70, 70), rng:NextNumber(-50, 10), rng:NextNumber(-70, 70))
			cyl("Rootlet", p, q, d * 0.45, { Color = Color3.fromRGB(128, 98, 70), Material = Enum.Material.Wood }, roots)
		end
	end
	-- invisible boundary
	local bd = Instance.new("Folder")
	bd.Name = "Boundary"
	bd.Parent = W
	for _, d in { { Vector3.new(0, 200, -603), Vector3.new(1220, 800, 6) }, { Vector3.new(0, 200, 603), Vector3.new(1220, 800, 6) }, { Vector3.new(-603, 200, 0), Vector3.new(6, 800, 1220) }, { Vector3.new(603, 200, 0), Vector3.new(6, 800, 1220) } } do
		mk("Part", { Name = "Wall", Position = d[1], Size = d[2], Transparency = 1, CanCollide = true, CanQuery = false, CanTouch = false, CastShadow = false }, bd)
	end
end

-- builds everything once; the Studio place ships with World.Built = true
function WorldGen.ensure(Soil, Config)
	local world = workspace:FindFirstChild("World")
	if world and world:GetAttribute("Built") then
		return false
	end
	if not world then
		world = Instance.new("Folder")
		world.Name = "World"
		world.Parent = workspace
	end
	world:ClearAllChildren()
	WorldGen.lighting()
	WorldGen.terrain(Soil)
	WorldGen.edges()
	WorldGen.landmarks(Soil)
	WorldGen.grass(Soil, Config.PLOTS)
	world:SetAttribute("Built", true)
	return true
end

return WorldGen
