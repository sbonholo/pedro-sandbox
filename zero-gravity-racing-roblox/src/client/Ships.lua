-- Rocket ships built from parts. Each ship faces -Z (forward) with its centre at the origin.
local Ships = {}

Ships.PAINTS = {
	{name = "Ice Blue", c = Color3.fromRGB(70, 160, 255)},
	{name = "Racing Red", c = Color3.fromRGB(230, 50, 60)},
	{name = "Volt Yellow", c = Color3.fromRGB(250, 210, 40)},
	{name = "Toxic Green", c = Color3.fromRGB(60, 220, 110)},
	{name = "Royal Purple", c = Color3.fromRGB(150, 80, 240)},
	{name = "Sunset Orange", c = Color3.fromRGB(255, 130, 40)},
	{name = "Ghost White", c = Color3.fromRGB(230, 236, 245)},
	{name = "Shadow Black", c = Color3.fromRGB(40, 42, 50)},
}
Ships.ENGINES = {
	{name = "Blue", c = Color3.fromRGB(60, 170, 255)},
	{name = "Cyan", c = Color3.fromRGB(60, 255, 240)},
	{name = "Purple", c = Color3.fromRGB(190, 90, 255)},
	{name = "Green", c = Color3.fromRGB(90, 255, 120)},
	{name = "Orange", c = Color3.fromRGB(255, 140, 40)},
}

local function p(model, props)
	local x = Instance.new(props.Class or "Part")
	props.Class = nil
	x.Anchored = true
	x.CanCollide = false
	x.CanQuery = false
	x.CanTouch = false
	x.CastShadow = false
	x.TopSurface = Enum.SurfaceType.Smooth
	x.BottomSurface = Enum.SurfaceType.Smooth
	if props.Shape then x.Shape = props.Shape end
	for k, v in pairs(props) do
		if k ~= "Shape" then x[k] = v end
	end
	x.Parent = model
	return x
end

-- paint, engine: Color3. label: name shown over the ship (or nil).
function Ships.make(paint, engine, label)
	local m = Instance.new("Model")
	m.Name = "Ship"
	local dark = Color3.fromRGB(36, 40, 52)
	local root = p(m, {Name = "Root", Size = Vector3.new(1, 1, 1), Transparency = 1, CFrame = CFrame.new()})
	m.PrimaryPart = root
	-- Body and nose
	p(m, {Name = "Body", Size = Vector3.new(2.4, 0.9, 5), CFrame = CFrame.new(0, 0.1, 0.6), Color = paint, Material = Enum.Material.SmoothPlastic})
	p(m, {Class = "WedgePart", Name = "Nose", Size = Vector3.new(2.4, 0.9, 2.8), CFrame = CFrame.new(0, 0.1, -3.3) * CFrame.Angles(0, math.pi, 0), Color = paint, Material = Enum.Material.SmoothPlastic})
	p(m, {Name = "Cockpit", Shape = Enum.PartType.Ball, Size = Vector3.new(1.5, 1.5, 1.5), CFrame = CFrame.new(0, 0.6, -0.6), Color = Color3.fromRGB(120, 220, 255), Material = Enum.Material.Glass, Transparency = 0.3})
	-- Wings
	for _, sd in ipairs({-1, 1}) do
		p(m, {Name = "Wing", Size = Vector3.new(2.8, 0.22, 2.4), CFrame = CFrame.new(sd * 2.3, 0, 1.4) * CFrame.Angles(0, sd * 0.35, sd * -0.08), Color = paint:Lerp(Color3.new(0, 0, 0), 0.25), Material = Enum.Material.SmoothPlastic})
		p(m, {Name = "WingTip", Size = Vector3.new(0.3, 0.9, 1.6), CFrame = CFrame.new(sd * 3.65, 0.3, 2.1), Color = dark, Material = Enum.Material.Metal})
		p(m, {Name = "TipLight", Size = Vector3.new(0.32, 0.2, 1.4), CFrame = CFrame.new(sd * 3.65, 0.8, 2.1), Color = engine, Material = Enum.Material.Neon})
	end
	-- Engines and flames
	local flames = {}
	for _, sd in ipairs({-0.75, 0.75}) do
		p(m, {Name = "Engine", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.4, 1, 1), CFrame = CFrame.new(sd, 0.05, 3.3) * CFrame.Angles(0, math.pi / 2, 0), Color = dark, Material = Enum.Material.Metal})
		local f = p(m, {Name = "Flame", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2, 0.8, 0.8), CFrame = CFrame.new(sd, 0.05, 4.8) * CFrame.Angles(0, math.pi / 2, 0), Color = engine, Material = Enum.Material.Neon, Transparency = 0.2})
		table.insert(flames, f)
	end
	local glow = Instance.new("PointLight")
	glow.Color = engine
	glow.Range = 12
	glow.Brightness = 2
	glow.Parent = flames[1]
	-- Trails from the wing tips
	local a0 = Instance.new("Attachment")
	a0.Position = Vector3.new(0, 0.1, 3.6)
	a0.Parent = root
	local a1 = Instance.new("Attachment")
	a1.Position = Vector3.new(0, 0.1, 4.6)
	a1.Parent = root
	local trail = Instance.new("Trail")
	trail.Attachment0 = a0
	trail.Attachment1 = a1
	trail.Color = ColorSequence.new(engine, engine:Lerp(Color3.new(1, 1, 1), 0.3))
	trail.Transparency = NumberSequence.new(0.2, 1)
	trail.Lifetime = 0.35
	trail.LightEmission = 1
	trail.FaceCamera = true
	trail.WidthScale = NumberSequence.new(1, 0.2)
	trail.Parent = root
	if label then
		local bb = Instance.new("BillboardGui")
		bb.Size = UDim2.fromOffset(160, 28)
		bb.StudsOffset = Vector3.new(0, 3.2, 0)
		bb.AlwaysOnTop = true
		bb.MaxDistance = 400
		bb.Parent = root
		local t = Instance.new("TextLabel")
		t.Size = UDim2.fromScale(1, 1)
		t.BackgroundTransparency = 1
		t.Font = Enum.Font.GothamBold
		t.TextSize = 16
		t.TextColor3 = Color3.new(1, 1, 1)
		t.TextStrokeTransparency = 0.4
		t.Text = label
		t.Parent = bb
	end
	local base = {}
	for i, f in ipairs(flames) do base[i] = f.CFrame end
	local ship = {model = m, flames = flames, glow = glow, flameBase = base}
	-- throttle 0..1, boost true/false. Call before moving the ship.
	function ship.setFlame(throttle, boost)
		local len = boost and 3.6 or (0.6 + 1.8 * throttle)
		for i, f in ipairs(flames) do
			f.Size = Vector3.new(len, boost and 1 or 0.8, boost and 1 or 0.8)
			f.Transparency = 0.1 + (1 - throttle) * 0.5
		end
		glow.Brightness = boost and 5 or 1 + throttle * 2
		ship.flameLen = len
	end
	ship.setFlame(0, false)
	return ship
end

-- Puts the ship at cf, keeping the flames attached at the back.
function Ships.place(ship, cf)
	ship.model:PivotTo(cf)
	-- Flames grow backwards from the engine nozzle.
	local off = CFrame.new(-((ship.flameLen or 2) / 2 - 1), 0, 0)
	for i, f in ipairs(ship.flames) do
		f.CFrame = cf * ship.flameBase[i] * off
	end
end

return Ships
