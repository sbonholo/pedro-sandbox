-- Builds the track you see out of Roblox parts, plus the space around it, from TrackData.
-- Everything is made on this player's screen only (the server never builds tracks).
local Lighting = game:GetService("Lighting")
local U = require(script.Parent.Util)

local World = {}

local ORANGE = Color3.fromRGB(255, 150, 40)
local BLUE = Color3.fromRGB(40, 200, 255)
local PINK = Color3.fromRGB(255, 70, 180)

local function part(props, parent)
	local p = Instance.new("Part")
	if props.Shape then p.Shape = props.Shape end -- shape first, so the size is not changed after
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in pairs(props) do
		if k ~= "Shape" then p[k] = v end
	end
	p.Parent = parent
	return p
end

-- A frame on the road at distance s, d across, h up: right, up, forward vectors.
local function roadCF(td, s, d, h)
	local P, T, R, N = td.frame(s)
	return CFrame.fromMatrix(P + R * d + N * h, R, N, -T)
end
World.roadCF = roadCF

function World.setSky(theme)
	for _, c in ipairs(Lighting:GetChildren()) do
		if c.Name == "ZGSky" or c.Name == "ZGBloom" or c.Name == "ZGColor" or c:IsA("Atmosphere") or c:IsA("Sky") then c:Destroy() end
	end
	Lighting.ClockTime = 0
	Lighting.Brightness = 1.2
	Lighting.Ambient = theme.ambient
	Lighting.OutdoorAmbient = theme.ambient
	Lighting.EnvironmentDiffuseScale = 0.4
	Lighting.EnvironmentSpecularScale = 0.6
	Lighting.FogColor = theme.fog
	Lighting.FogStart = 1500
	Lighting.FogEnd = 9000
	Lighting.GlobalShadows = false
	local sky = Instance.new("Sky")
	sky.Name = "ZGSky"
	sky.StarCount = 5000
	sky.CelestialBodiesShown = false
	sky.Parent = Lighting
	local bloom = Instance.new("BloomEffect")
	bloom.Name = "ZGBloom"
	bloom.Intensity = 0.9
	bloom.Size = 30
	bloom.Threshold = 0.85
	bloom.Parent = Lighting
	local cc = Instance.new("ColorCorrectionEffect")
	cc.Name = "ZGColor"
	cc.Saturation = 0.15
	cc.Contrast = 0.1
	cc.TintColor = theme.fog:Lerp(Color3.new(1, 1, 1), 0.85)
	cc.Parent = Lighting
end

-- Returns {folder, update(time)}.
function World.build(td, parent)
	local theme = td.def.theme
	local folder = Instance.new("Folder")
	folder.Name = "Track_" .. td.id
	local deckF = Instance.new("Folder")
	deckF.Name = "Road"
	deckF.Parent = folder
	World.setSky(theme)

	local n, pos, R, N, hw, isl = td.n, td.pos, td.R, td.N, td.hw, td.isl
	local neon = theme.neon
	local deckA = theme.deck
	local deckB = theme.deck:Lerp(Color3.new(1, 1, 1), 0.06)
	local bridge = td.feat.bridge
	local step = 2 -- one deck piece every 6 studs
	local seg = 0
	for i = 0, n - 1, step do
		local j = (i + step) % n
		local a, b = pos[i], pos[j]
		local fwd = (b - a).Unit
		local up = (N[i] + N[j]).Unit
		local right = fwd:Cross(up).Unit
		up = right:Cross(fwd).Unit
		local len = (b - a).Magnitude + 0.5
		local w = hw[i] + hw[j]
		local mid = (a + b) / 2
		local cf = CFrame.fromMatrix(mid, right, up, -fwd)
		local s = i * td.ds
		local onBridge = bridge and s > bridge.s0 and s < bridge.s1
		seg += 1
		part({
			Name = "Deck", Size = Vector3.new(w, 0.6, len), CFrame = cf * CFrame.new(0, -0.3, 0),
			Color = (math.floor(seg / 3) % 2 == 0) and deckA or deckB,
			Material = onBridge and Enum.Material.DiamondPlate or Enum.Material.Metal,
			Transparency = onBridge and 0.25 or 0,
		}, deckF)
		-- Glowing walls on both edges.
		for _, sd in ipairs({-1, 1}) do
			part({
				Name = "Edge", Size = Vector3.new(0.5, 1.4, len), CFrame = cf * CFrame.new(sd * (w / 2 + 0.25), 0.7, 0),
				Color = neon, Material = Enum.Material.Neon, Transparency = 0.15,
			}, deckF)
		end
		-- Centre dashes.
		if seg % 3 == 0 and isl[i] <= 0 then
			part({ Name = "Dash", Size = Vector3.new(0.5, 0.05, 3), CFrame = cf * CFrame.new(0, 0.03, 0), Color = Color3.fromRGB(200, 220, 255), Material = Enum.Material.Neon, Transparency = 0.4 }, deckF)
		end
		-- The island that splits the road.
		local iw = (isl[i] + isl[j]) / 2
		if iw > 0.2 then
			part({ Name = "Island", Size = Vector3.new(iw * 2, 1.6, len), CFrame = cf * CFrame.new(0, 0.8, 0), Color = Color3.fromRGB(30, 34, 46), Material = Enum.Material.Metal }, deckF)
			part({ Name = "IslandGlow", Size = Vector3.new(iw * 2 + 0.1, 0.2, len), CFrame = cf * CFrame.new(0, 1.6, 0), Color = ORANGE, Material = Enum.Material.Neon }, deckF)
		end
	end

	-- Start line, gantries over the road.
	local function gantry(s, color, thick)
		local h = td.hwAt(s)
		local base = roadCF(td, s, 0, 0)
		for _, sd in ipairs({-1, 1}) do
			part({ Name = "Pillar", Size = Vector3.new(1.2, 14, 1.2), CFrame = base * CFrame.new(sd * (h + 1.2), 7, 0), Color = Color3.fromRGB(50, 56, 72), Material = Enum.Material.Metal }, folder)
		end
		part({ Name = "Beam", Size = Vector3.new(2 * h + 3.6, 1.4, 1.6), CFrame = base * CFrame.new(0, 14, 0), Color = Color3.fromRGB(50, 56, 72), Material = Enum.Material.Metal }, folder)
		part({ Name = "BeamGlow", Size = Vector3.new(2 * h + 3.6, thick, 1.7), CFrame = base * CFrame.new(0, 13.2, 0), Color = color, Material = Enum.Material.Neon }, folder)
	end
	gantry(0, Color3.new(1, 1, 1), 0.6)
	for k = 0, 11 do
		local sq = part({ Name = "Checker", Size = Vector3.new(td.hwAt(0) * 2 / 12, 0.06, 3), CFrame = roadCF(td, 0, -td.hwAt(0) + (k + 0.5) * td.hwAt(0) * 2 / 12, 0.03), Material = Enum.Material.SmoothPlastic }, folder)
		sq.Color = k % 2 == 0 and Color3.new(1, 1, 1) or Color3.new(0.05, 0.05, 0.05)
	end
	local g = 220
	while g < td.L - 150 do
		gantry(g, neon, 0.4)
		g += 220
	end

	-- Boost pads (orange) and recharge strips (blue).
	for _, p in ipairs(td.feat.pads) do
		local sMid = (p.s0 + p.s1) / 2
		local cf = roadCF(td, sMid, (p.d0 + p.d1) / 2, 0.06)
		part({ Name = "Pad", Size = Vector3.new(p.d1 - p.d0, 0.1, p.s1 - p.s0), CFrame = cf, Color = ORANGE, Material = Enum.Material.Neon, Transparency = 0.1 }, folder)
		for k = 0, 2 do
			part({ Name = "Arrow", Size = Vector3.new(4, 0.12, 1), CFrame = roadCF(td, p.s0 + 4 + k * 5, (p.d0 + p.d1) / 2, 0.08), Color = Color3.fromRGB(255, 240, 200), Material = Enum.Material.Neon }, folder)
		end
	end
	for _, z in ipairs(td.feat.recharge) do
		local s = z.s0
		while s < z.s1 do
			local l = math.min(12, z.s1 - s)
			part({ Name = "Recharge", Size = Vector3.new(z.d1 - z.d0, 0.1, l + 0.3), CFrame = roadCF(td, s + l / 2, (z.d0 + z.d1) / 2, 0.05), Color = BLUE, Material = Enum.Material.Neon, Transparency = 0.35 }, folder)
			s += 12
		end
	end

	-- Rocks with a red beacon, drifting debris, energy curtains.
	local beacons = {}
	for _, rk in ipairs(td.feat.rocks) do
		local cf = roadCF(td, rk.s, rk.d, rk.r * 0.7)
		part({ Name = "Rock", Shape = Enum.PartType.Ball, Size = Vector3.one * (rk.r * 2), CFrame = cf * CFrame.Angles(rk.s, rk.d, 0), Color = theme.rock, Material = Enum.Material.Slate }, folder)
		table.insert(beacons, part({ Name = "Beacon", Shape = Enum.PartType.Ball, Size = Vector3.one * 0.9, CFrame = cf * CFrame.new(0, rk.r * 1.05, 0), Color = Color3.fromRGB(255, 40, 50), Material = Enum.Material.Neon }, folder))
	end
	local movers = {}
	for _, mv in ipairs(td.feat.movers) do
		local p = part({ Name = "Debris", Shape = Enum.PartType.Ball, Size = Vector3.one * (mv.r * 2), Color = ORANGE, Material = Enum.Material.Neon }, folder)
		local light = Instance.new("PointLight")
		light.Color = ORANGE
		light.Range = 14
		light.Brightness = 2
		light.Parent = p
		table.insert(movers, {p = p, mv = mv})
	end
	for _, b in ipairs(td.feat.barriers) do
		part({ Name = "Curtain", Size = Vector3.new(b.d1 - b.d0, 4, 0.5), CFrame = roadCF(td, b.s, (b.d0 + b.d1) / 2, 2), Color = PINK, Material = Enum.Material.ForceField, Transparency = 0.1 }, folder)
		part({ Name = "CurtainEdge", Size = Vector3.new(b.d1 - b.d0, 0.3, 0.6), CFrame = roadCF(td, b.s, (b.d0 + b.d1) / 2, 4), Color = PINK, Material = Enum.Material.Neon }, folder)
	end

	-- Asteroids floating around the road.
	local rnd = U.rng(theme.seed or 1)
	local sceneF = Instance.new("Folder")
	sceneF.Name = "Space"
	sceneF.Parent = folder
	for k = 1, 140 do
		local s = rnd() * td.L
		local P, _, Rv, Nv = td.frame(s)
		local side = rnd() < 0.5 and -1 or 1
		local off = Rv * side * (70 + rnd() * 500) + Nv * (-160 + rnd() * 260)
		local size = 6 + rnd() ^ 2.5 * 70
		part({
			Name = "Asteroid", Shape = Enum.PartType.Ball, Size = Vector3.new(size, size * (0.7 + rnd() * 0.3), size * (0.8 + rnd() * 0.4)),
			CFrame = CFrame.new(P + off) * CFrame.Angles(rnd() * 6, rnd() * 6, rnd() * 6),
			Color = theme.rock:Lerp(Color3.new(0, 0, 0), rnd() * 0.5), Material = (k % 3 == 0) and Enum.Material.Basalt or Enum.Material.Slate,
		}, sceneF)
	end
	for _, pl in ipairs(theme.planets or {}) do
		local at = Vector3.new(pl.at[1], pl.at[2], pl.at[3])
		local d = math.min(pl.r * 2, 2048)
		part({ Name = "Planet", Shape = Enum.PartType.Ball, Size = Vector3.one * d, CFrame = CFrame.new(at), Color = pl.color, Material = Enum.Material.SmoothPlastic }, sceneF)
		part({ Name = "Air", Shape = Enum.PartType.Ball, Size = Vector3.one * math.min(d * 1.06, 2048), CFrame = CFrame.new(at), Color = pl.color:Lerp(Color3.new(1, 1, 1), 0.3), Material = Enum.Material.Neon, Transparency = 0.85 }, sceneF)
		if pl.ring then
			local rd = math.min(d * 2.1, 2048)
			part({ Name = "Ring", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2, rd, rd), CFrame = CFrame.new(at) * CFrame.Angles(0, 0, math.pi / 2 + (pl.tilt or 0)), Color = pl.color:Lerp(Color3.new(1, 1, 1), 0.4), Material = Enum.Material.Neon, Transparency = 0.6 }, sceneF)
		end
	end
	if theme.blackHole then
		local bh = theme.blackHole
		local at = Vector3.new(bh.at[1], bh.at[2], bh.at[3])
		local d = math.min(bh.r * 2, 2048)
		part({ Name = "BlackHole", Shape = Enum.PartType.Ball, Size = Vector3.one * d, CFrame = CFrame.new(at), Color = Color3.new(0, 0, 0), Material = Enum.Material.SmoothPlastic }, sceneF)
		local disk = part({ Name = "Disk", Shape = Enum.PartType.Cylinder, Size = Vector3.new(4, 2048, 2048), CFrame = CFrame.new(at) * CFrame.Angles(0.5, 0, math.pi / 2), Color = Color3.fromRGB(255, 140, 50), Material = Enum.Material.Neon, Transparency = 0.45 }, sceneF)
		table.insert(movers, {spin = disk, base = disk.CFrame})
	end

	folder.Parent = parent

	local flashT = 0
	local self = {folder = folder}
	function self.update(time, dt)
		for _, m in ipairs(movers) do
			if m.mv then
				m.p.CFrame = roadCF(td, m.mv.s, td.moverD(m.mv, time), m.mv.r * 0.9)
			elseif m.spin then
				m.spin.CFrame = m.base * CFrame.Angles(time * 0.15, 0, 0)
			end
		end
		local on = (time % 1) < 0.5
		for _, b in ipairs(beacons) do b.Transparency = on and 0 or 0.8 end
		-- Lightning in the storm.
		if theme.storm then
			flashT -= dt
			if flashT <= 0 then
				flashT = 3 + math.random() * 6
				task.spawn(function()
					for _ = 1, 2 do
						Lighting.Ambient = Color3.new(0.8, 0.85, 1)
						task.wait(0.06)
						Lighting.Ambient = theme.ambient
						task.wait(0.08)
					end
				end)
			end
		end
	end
	function self.destroy()
		folder:Destroy()
	end
	return self
end

return World
