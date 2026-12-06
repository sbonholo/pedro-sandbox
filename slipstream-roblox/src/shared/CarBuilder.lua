-- Builds a car model from parts: four different body styles, real wheels (tyre, rim, spokes, brake disc, caliper),
-- lights, interior, exhausts and every customization part. Used by the server (cars people drive) and the garage.
-- The model faces -Z (forward). Root is at ground level between the axles, at the centre of gravity.
local Config = require(script.Parent.Config)

local CarBuilder = {}
local S = Config.S

local DARK = Color3.fromRGB(28, 29, 33)
local TRIM = Color3.fromRGB(15, 15, 17)

-- One part, placed in model space (studs). size and pos are in metres.
local function mk(model, root, name, size, cf, color, material, props)
	local p = Instance.new((props and props.class) or "Part")
	p.Name = name
	if props and props.shape then p.Shape = props.shape end
	p.Size = Vector3.new(math.max(size.X, 0.02) * S, math.max(size.Y, 0.02) * S, math.max(size.Z, 0.02) * S)
	p.CFrame = CFrame.new(cf.Position * S) * cf.Rotation
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Anchored = false
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if props then
		if props.reflect then p.Reflectance = props.reflect end
		if props.transparency then p.Transparency = props.transparency end
		if props.noShadow then p.CastShadow = false end
	end
	p.Parent = model
	if root then
		local w = Instance.new("WeldConstraint")
		w.Part0 = root
		w.Part1 = p
		w.Parent = p
	end
	return p
end

local function at(x, y, z) return CFrame.new(x, y, z) end

-- Turns a Config option index into its value.
local function opt(list, i) return list[i] or list[1] end

function CarBuilder.build(carId, custom, anchored)
	local car = Config.car(carId)
	custom = Config.cleanCustom(carId, custom)
	local d, sp = car.dims, car.spec
	local L, W, H, R, track = d.L, d.W, d.H, d.R, d.track
	local style = car.style
	local a, b = sp.a, sp.b

	local paint = opt(Config.Paints, custom.paint)[2]
	local fin = opt(Config.Finishes, custom.finish)
	local reflect = fin[2]
	if fin[3] > 0 then paint = paint:Lerp(Color3.new(1, 1, 1), fin[3]) end
	local paintMat = Enum.Material.SmoothPlastic
	local glassT = opt(Config.Tints, custom.tint)[2]
	local wheelCol = opt(Config.WheelColors, custom.wheelColor)[2]
	local interior = opt(Config.Interiors, custom.interior)[2]
	local lift = opt(Config.Heights, custom.height)[2]

	local model = Instance.new("Model")
	model.Name = "Car_" .. carId
	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.new(1, 1, 1)
	root.Transparency = 1
	root.CanCollide = false
	root.CanQuery = false
	root.CanTouch = false
	root.Anchored = anchored == true
	root.CFrame = CFrame.new()
	root.Parent = model
	model.PrimaryPart = root

	local function body(name, size, cf, color, mat, props)
		props = props or {}
		if props.reflect == nil and (color == paint) then props.reflect = reflect end
		return mk(model, root, name, size, cf, color or paint, mat or paintMat, props)
	end

	-- Overall layout along the length (z: -front .. +rear).
	local front = -(L * 0.5) - (a - b) * 0.5 -- the nose
	local rear = front + L
	local clear = 0.13 + lift
	local shapes = {
		hatch = {hood = 0.27, cabin = 0.47, beltH = 0.47, roofW = 0.86, rearWin = "steep", nose = 0.18},
		coupe = {hood = 0.34, cabin = 0.34, beltH = 0.46, roofW = 0.82, rearWin = "fast", nose = 0.2},
		muscle = {hood = 0.40, cabin = 0.30, beltH = 0.5, roofW = 0.8, rearWin = "fast", nose = 0.16},
		super = {hood = 0.24, cabin = 0.32, beltH = 0.44, roofW = 0.78, rearWin = "deck", nose = 0.26},
	}
	local sh = shapes[style] or shapes.coupe
	local lowerH = H * sh.beltH - clear
	local beltY = clear + lowerH
	local hoodEnd = front + L * sh.hood
	local cabinEnd = hoodEnd + L * sh.cabin
	local roofY = H

	-- Lower body (sills to belt line)
	body("Body", Vector3.new(W, lowerH, L - 0.2), at(0, clear + lowerH / 2, (front + rear) / 2))
	-- Rounded front and rear ends
	body("NoseCap", Vector3.new(W - 0.1, lowerH * 0.8, 0.2), at(0, clear + lowerH * 0.45, front + 0.1))
	body("TailCap", Vector3.new(W - 0.08, lowerH * 0.9, 0.2), at(0, clear + lowerH * 0.5, rear - 0.1))
	-- Hood: slopes down toward the nose
	local hoodLen = hoodEnd - front
	local hoodRise = (style == "super" and 0.05) or 0.1
	body("HoodBase", Vector3.new(W * 0.97, 0.04, hoodLen), at(0, beltY + 0.02, front + hoodLen / 2))
	body("HoodSlope", Vector3.new(W * 0.95, hoodRise, hoodLen * 0.92), at(0, beltY + 0.04 + hoodRise / 2, front + hoodLen * 0.54), paint, nil, {class = "WedgePart"})
	if style == "muscle" then
		body("HoodScoop", Vector3.new(0.55, 0.1, 0.8), at(0, beltY + hoodRise + 0.09, front + hoodLen * 0.55))
		mk(model, root, "ScoopIntake", Vector3.new(0.45, 0.06, 0.02), at(0, beltY + hoodRise + 0.1, front + hoodLen * 0.55 - 0.41), TRIM)
	end
	-- Rear deck / trunk
	local deckLen = rear - cabinEnd
	body("Trunk", Vector3.new(W * 0.96, 0.06, deckLen), at(0, beltY + 0.03, cabinEnd + deckLen / 2))

	-- Cabin: windscreen, glass house, roof, rear window
	local cabinLen = cabinEnd - hoodEnd
	local roofW = W * sh.roofW
	local glassH = roofY - beltY - 0.05
	local glass = Color3.fromRGB(20, 26, 34)
	local wsLen = cabinLen * (style == "super" and 0.42 or 0.3)
	local rwLen = cabinLen * ((sh.rearWin == "steep" and 0.12) or (sh.rearWin == "deck" and 0.35) or 0.3)
	mk(model, root, "Windscreen", Vector3.new(roofW, glassH, wsLen), at(0, beltY + glassH / 2, hoodEnd + wsLen / 2), glass, Enum.Material.Glass,
		{class = "WedgePart", transparency = glassT, reflect = 0.3})
	local midLen = cabinLen - wsLen - rwLen
	mk(model, root, "SideGlass", Vector3.new(roofW, glassH, midLen), at(0, beltY + glassH / 2, hoodEnd + wsLen + midLen / 2), glass, Enum.Material.Glass,
		{transparency = glassT, reflect = 0.3})
	body("Roof", Vector3.new(roofW + 0.04, 0.06, midLen + 0.1), at(0, roofY - 0.02, hoodEnd + wsLen + midLen / 2))
	local rw = mk(model, root, "RearWindow", Vector3.new(roofW, glassH, rwLen), at(0, beltY + glassH / 2, cabinEnd - rwLen / 2) * CFrame.Angles(0, math.pi, 0),
		glass, Enum.Material.Glass, {class = "WedgePart", transparency = glassT, reflect = 0.3})
	if sh.rearWin == "steep" then rw.Size = Vector3.new(roofW * S, glassH * S, 0.14 * S) end
	-- Pillars (body colour) so the glass house looks framed
	for _, sx in ipairs({-1, 1}) do
		body("Pillar", Vector3.new(0.05, glassH, 0.06), at(sx * (roofW / 2 + 0.01), beltY + glassH / 2, hoodEnd + wsLen + 0.02))
		body("Pillar", Vector3.new(0.05, glassH, 0.06), at(sx * (roofW / 2 + 0.01), beltY + glassH / 2, cabinEnd - rwLen))
		-- Mirrors
		body("Mirror", Vector3.new(0.16, 0.1, 0.08), at(sx * (roofW / 2 + 0.12), beltY + 0.12, hoodEnd + wsLen + 0.05))
		-- Door line and handle
		mk(model, root, "DoorLine", Vector3.new(0.01, lowerH * 0.85, 0.02), at(sx * (W / 2 + 0.003), clear + lowerH * 0.5, hoodEnd + cabinLen * 0.62), TRIM)
		mk(model, root, "Handle", Vector3.new(0.02, 0.03, 0.12), at(sx * (W / 2 + 0.01), beltY - 0.08, hoodEnd + cabinLen * 0.55), TRIM)
	end
	-- Interior you can see through the glass
	local seatZ = hoodEnd + wsLen + midLen * 0.4
	for _, sx in ipairs({-0.22, 0.22}) do
		mk(model, root, "Seat", Vector3.new(0.4, 0.12, 0.45), at(sx * W, beltY - 0.12, seatZ), interior, Enum.Material.Fabric, {noShadow = true})
		mk(model, root, "SeatBack", Vector3.new(0.4, 0.55, 0.1), at(sx * W, beltY + 0.15, seatZ + 0.25), interior, Enum.Material.Fabric, {noShadow = true})
	end
	mk(model, root, "Dash", Vector3.new(roofW * 0.95, 0.16, 0.3), at(0, beltY + 0.02, hoodEnd + wsLen * 0.6), DARK, nil, {noShadow = true})
	local wheelPart = mk(model, root, "SteeringWheel", Vector3.new(0.03, 0.36, 0.36), at(0.22 * W, beltY + 0.12, hoodEnd + wsLen + 0.08) * CFrame.Angles(0, math.pi / 2, 0) * CFrame.Angles(0, 0, 0.35),
		TRIM, nil, {shape = Enum.PartType.Cylinder, noShadow = true})
	wheelPart.Name = "SteeringWheel"

	-- Front: bumper, grille, headlights
	local bumperH = lowerH * 0.55
	mk(model, root, "Grille", Vector3.new(W * 0.5, bumperH * 0.5, 0.03), at(0, clear + bumperH * 0.75, front - 0.005), TRIM)
	local headY = beltY - 0.06
	local heads = {}
	for _, sx in ipairs({-1, 1}) do
		local hx = sx * (W / 2 - (style == "super" and 0.22 or 0.25))
		local hl = mk(model, root, "Headlight", Vector3.new(style == "super" and 0.42 or 0.32, 0.09, 0.04), at(hx, headY, front + 0.005), Color3.fromRGB(240, 245, 255), Enum.Material.Neon, {noShadow = true})
		hl.Transparency = 0.15
		table.insert(heads, hl)
		local light = Instance.new("SpotLight")
		light.Name = "Beam"
		light.Face = Enum.NormalId.Front
		light.Range = 55
		light.Angle = 60
		light.Brightness = 0
		light.Shadows = false
		light.Color = Color3.fromRGB(255, 245, 225)
		light.Parent = hl
		-- Indicator strip
		mk(model, root, "Indicator", Vector3.new(0.12, 0.04, 0.03), at(sx * (W / 2 - 0.06), headY - 0.08, front + 0.01), Color3.fromRGB(255, 150, 20), Enum.Material.Neon, {noShadow = true})
	end
	-- Rear: taillights, reverse lights, plate, exhausts
	local tails = {}
	local tailY = beltY - 0.07
	for _, sx in ipairs({-1, 1}) do
		local tl = mk(model, root, "Taillight", Vector3.new(style == "muscle" and 0.5 or 0.34, 0.09, 0.04), at(sx * (W / 2 - 0.24), tailY, rear - 0.005), Color3.fromRGB(150, 10, 15), Enum.Material.Neon, {noShadow = true})
		table.insert(tails, tl)
		local glow = Instance.new("SurfaceLight")
		glow.Name = "Glow"
		glow.Face = Enum.NormalId.Back
		glow.Range = 8
		glow.Brightness = 0.5
		glow.Color = Color3.fromRGB(255, 30, 30)
		glow.Parent = tl
	end
	local rev = mk(model, root, "Reverse", Vector3.new(0.12, 0.06, 0.04), at(0.18, tailY - 0.12, rear - 0.004), Color3.fromRGB(200, 200, 200), Enum.Material.SmoothPlastic, {noShadow = true})
	mk(model, root, "Plate", Vector3.new(0.52, 0.12, 0.02), at(0, clear + bumperH * 0.7, rear + 0.005), Color3.fromRGB(235, 235, 225), nil, {noShadow = true})

	-- Exhausts
	local exhausts = {}
	local exN = custom.exhaust
	local exPos = {}
	if exN == 1 then exPos = {{0.45, rear}}
	elseif exN == 2 then exPos = {{-0.4, rear}, {0.4, rear}}
	elseif exN == 3 then exPos = {{-0.5, rear}, {-0.36, rear}, {0.36, rear}, {0.5, rear}}
	else exPos = {{-W / 2 - 0.02, a + 0.2, true}, {W / 2 + 0.02, a + 0.2, true}} end
	for _, e in ipairs(exPos) do
		local side = e[3]
		local cf = side and at(e[1], clear + 0.05, e[2]) or at(e[1], clear + 0.08, e[2] + 0.04)
		local pipe = mk(model, root, "Exhaust", Vector3.new(0.18, 0.09, 0.09), cf * CFrame.Angles(0, math.pi / 2, 0), Color3.fromRGB(150, 150, 155), Enum.Material.Metal,
			{shape = Enum.PartType.Cylinder})
		local att = Instance.new("Attachment")
		att.Name = "ExhaustOut"
		att.Position = side and Vector3.new(0, 0, 0) or Vector3.new(0, 0, 0)
		att.Parent = pipe
		table.insert(exhausts, pipe)
	end

	-- Front bumper options
	if custom.front >= 2 then
		body("FrontLip", Vector3.new(W * 0.96, 0.04, 0.22), at(0, clear - 0.02, front + 0.1), TRIM, Enum.Material.SmoothPlastic)
	end
	if custom.front == 3 then
		for _, sx in ipairs({-1, 1}) do
			mk(model, root, "Canard", Vector3.new(0.02, 0.06, 0.2), at(sx * (W / 2 + 0.01), clear + 0.12, front + 0.15), TRIM)
		end
		mk(model, root, "Splitter", Vector3.new(W * 1.02, 0.02, 0.32), at(0, clear - 0.05, front + 0.12), TRIM, Enum.Material.SmoothPlastic)
	end
	-- Rear bumper options
	if custom.rear == 2 then
		mk(model, root, "Diffuser", Vector3.new(W * 0.8, 0.06, 0.3), at(0, clear - 0.01, rear - 0.12), TRIM)
		for i = -2, 2 do
			mk(model, root, "Fin", Vector3.new(0.02, 0.1, 0.28), at(i * 0.16, clear + 0.02, rear - 0.12), TRIM)
		end
	end
	if custom.skirts == 2 then
		for _, sx in ipairs({-1, 1}) do
			body("Skirt", Vector3.new(0.06, 0.1, L * 0.5), at(sx * (W / 2 + 0.02), clear + 0.03, (front + rear) / 2 + (b - a) * 0.3))
		end
	end
	-- Wide fenders on the muscle car and the super car
	if style == "muscle" or style == "super" then
		for _, wz in ipairs({-a, b}) do
			for _, sx in ipairs({-1, 1}) do
				body("Flare", Vector3.new(0.08, lowerH * 0.55, R * 2.4), at(sx * (W / 2 + 0.03), clear + lowerH * 0.7, wz))
			end
		end
	end
	if style == "super" then
		for _, sx in ipairs({-1, 1}) do
			mk(model, root, "SideIntake", Vector3.new(0.02, lowerH * 0.45, 0.5), at(sx * (W / 2 + 0.005), clear + lowerH * 0.55, cabinEnd + 0.05), TRIM)
		end
	end

	-- Spoilers
	local trunkY = beltY + 0.06
	if custom.spoiler == 2 then
		body("Ducktail", Vector3.new(W * 0.9, 0.1, 0.28), at(0, trunkY + 0.05, rear - 0.16) * CFrame.Angles(0, math.pi, 0), paint, nil, {class = "WedgePart"})
	elseif custom.spoiler >= 3 then
		local big = custom.spoiler == 4
		local postH = big and 0.42 or 0.22
		local wingW = W * (big and 1.0 or 0.88)
		for _, sx in ipairs({-0.32, 0.32}) do
			mk(model, root, "WingPost", Vector3.new(0.04, postH, 0.12), at(sx * W, trunkY + postH / 2, rear - 0.25), TRIM)
		end
		body("Wing", Vector3.new(wingW, 0.04, big and 0.36 or 0.28), at(0, trunkY + postH + 0.02, rear - 0.24) * CFrame.Angles(math.rad(-6), 0, 0), big and TRIM or paint)
		for _, sx in ipairs({-1, 1}) do
			mk(model, root, "Endplate", Vector3.new(0.02, big and 0.2 or 0.12, big and 0.4 or 0.3), at(sx * wingW / 2, trunkY + postH + 0.02, rear - 0.24), TRIM)
		end
	end

	-- Decals
	local stripe = (paint.R + paint.G + paint.B) / 3 > 0.55 and Color3.fromRGB(20, 20, 24) or Color3.fromRGB(240, 240, 240)
	if custom.decal == 2 then
		for _, sx in ipairs({-0.12, 0.12}) do
			mk(model, root, "Stripe", Vector3.new(0.16, 0.012, hoodLen * 0.95), at(sx, beltY + 0.1 + hoodRise * 0.5, front + hoodLen * 0.52) * CFrame.Angles(math.atan(hoodRise / hoodLen), 0, 0), stripe, nil, {noShadow = true})
			mk(model, root, "Stripe", Vector3.new(0.16, 0.012, midLen), at(sx, roofY + 0.015, hoodEnd + wsLen + midLen / 2), stripe, nil, {noShadow = true})
			mk(model, root, "Stripe", Vector3.new(0.16, 0.012, deckLen * 0.95), at(sx, beltY + 0.065, cabinEnd + deckLen / 2), stripe, nil, {noShadow = true})
		end
	elseif custom.decal == 3 then
		for _, sx in ipairs({-1, 1}) do
			mk(model, root, "SideStripe", Vector3.new(0.012, 0.06, L * 0.8), at(sx * (W / 2 + 0.006), clear + lowerH * 0.35, (front + rear) / 2), stripe, nil, {noShadow = true})
		end
	elseif custom.decal == 4 then
		mk(model, root, "TwoTone", Vector3.new(W + 0.01, lowerH * 0.38, L - 0.18), at(0, clear + lowerH * 0.19, (front + rear) / 2), DARK, nil, {noShadow = true})
	end
	-- Race number (and the kanji) on both doors
	for _, sx in ipairs({-1, 1}) do
		local panel = mk(model, root, "DoorPanel", Vector3.new(0.01, lowerH * 0.7, 0.62), at(sx * (W / 2 + 0.004), clear + lowerH * 0.55, hoodEnd + cabinLen * 0.4), paint, nil,
			{transparency = 1, noShadow = true})
		local sg = Instance.new("SurfaceGui")
		sg.Face = sx > 0 and Enum.NormalId.Right or Enum.NormalId.Left
		sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sg.PixelsPerStud = 40
		sg.LightInfluence = 1
		sg.Parent = panel
		local t = Instance.new("TextLabel")
		t.Size = UDim2.fromScale(1, 1)
		t.BackgroundTransparency = 1
		t.TextScaled = true
		t.Font = Enum.Font.GothamBlack
		t.TextColor3 = stripe
		t.Text = custom.decal == 5 and "ドリフト" or tostring(custom.number)
		t.Parent = sg
	end

	-- Underglow
	local glowOpt = opt(Config.Underglow, custom.glow)
	if glowOpt[2] then
		local g = mk(model, root, "Underglow", Vector3.new(W * 0.8, 0.02, L * 0.7), at(0, clear - 0.04, (front + rear) / 2), glowOpt[2], Enum.Material.Neon, {noShadow = true})
		local pl = Instance.new("PointLight")
		pl.Color = glowOpt[2]
		pl.Range = 14
		pl.Brightness = 2
		pl.Parent = g
	end

	-- Wheels: a hub on a Motor6D (so it can spin, steer and move with the suspension) with the parts welded to it.
	local wheels = {}
	local tyreW = (style == "muscle" or style == "super") and 0.28 or 0.22
	local function wheel(name, x, z, isFront)
		local side = x > 0 and 1 or -1
		local center = Vector3.new(x, R, z)
		local hub = mk(model, nil, "Hub_" .. name, Vector3.new(0.05, 0.05, 0.05), CFrame.new(center), TRIM, nil, {transparency = 1})
		local function wp(n, size, cf, color, mat, props)
			local p = mk(model, nil, n, size, cf, color, mat, props)
			local w = Instance.new("WeldConstraint")
			w.Part0 = hub
			w.Part1 = p
			w.Parent = p
			return p
		end
		local axleCF = CFrame.new(center) -- cylinder axis is X = the axle
		wp("Tyre", Vector3.new(tyreW, R * 2, R * 2), axleCF, Color3.fromRGB(22, 22, 24), Enum.Material.SmoothPlastic, {shape = Enum.PartType.Cylinder})
		local rimR = R * 0.68
		local face = side * (tyreW / 2 + 0.003)
		wp("Rim", Vector3.new(0.02, rimR * 2, rimR * 2), axleCF * CFrame.new(face, 0, 0), wheelCol, Enum.Material.Metal, {shape = Enum.PartType.Cylinder, reflect = 0.2})
		wp("Disc", Vector3.new(0.02, rimR * 1.6, rimR * 1.6), axleCF * CFrame.new(face * 0.3, 0, 0), Color3.fromRGB(110, 110, 115), Enum.Material.Metal, {shape = Enum.PartType.Cylinder})
		wp("CenterCap", Vector3.new(0.03, 0.08, 0.08), axleCF * CFrame.new(face + side * 0.01, 0, 0), TRIM, nil, {shape = Enum.PartType.Cylinder})
		local style = custom.wheels
		local spokes = (style == 1 and 5) or (style == 2 and 10) or (style == 3 and 6) or 8
		local spokeW = (style == 2 and 0.025) or 0.05
		for i = 1, spokes do
			local ang = (i / spokes) * math.pi * 2
			local len = rimR * 0.95
			local twist = style == 4 and 0.5 or 0
			local cf = axleCF * CFrame.new(face + side * 0.012, 0, 0) * CFrame.Angles(ang, 0, 0) * CFrame.new(0, len / 2, 0) * CFrame.Angles(0, 0, 0) * CFrame.Angles(0, twist, 0)
			wp("Spoke", Vector3.new(0.025, len, spokeW), cf, style == 3 and wheelCol:Lerp(Color3.new(0, 0, 0), 0.2) or wheelCol, Enum.Material.Metal)
		end
		if style == 3 then
			-- deep dish lip
			wp("Lip", Vector3.new(0.03, rimR * 2.04, rimR * 2.04), axleCF * CFrame.new(face + side * 0.015, 0, 0), Color3.fromRGB(210, 210, 215), Enum.Material.Metal, {shape = Enum.PartType.Cylinder, reflect = 0.4})
		end
		-- Brake caliper (does not spin)
		mk(model, root, "Caliper", Vector3.new(0.06, 0.16, 0.1), CFrame.new(x - side * 0.02, R + rimR * 0.45, z + 0.05), Color3.fromRGB(200, 30, 30), nil, {noShadow = true})
		local motor = Instance.new("Motor6D")
		motor.Name = "Wheel_" .. name
		motor.Part0 = root
		motor.Part1 = hub
		motor.C0 = CFrame.new(center * S)
		motor.Parent = root
		wheels[name] = {motor = motor, front = isFront, side = side, base = center * S}
	end
	local tw = track / 2
	wheel("FL", tw, -a, true)
	wheel("FR", -tw, -a, true)
	wheel("RL", tw, b, false)
	wheel("RR", -tw, b, false)

	-- Attachments for effects (smoke at the rear tyres, sparks under the car)
	for _, n in ipairs({"RL", "RR", "FL", "FR"}) do
		local wi = wheels[n]
		local att = Instance.new("Attachment")
		att.Name = "Contact_" .. n
		att.Position = Vector3.new(wi.base.X, 0.1, wi.base.Z)
		att.Parent = root
	end
	local spark = Instance.new("Attachment")
	spark.Name = "Spark"
	spark.Parent = root

	model:SetAttribute("CarId", carId)
	model:SetAttribute("RideLift", lift)
	return model
end

return CarBuilder
