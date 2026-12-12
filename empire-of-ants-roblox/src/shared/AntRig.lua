-- AntRig: builds a fully jointed ant (6 legs x 3 segments, antennae, mandibles,
-- head, thorax, petiole, segmented gaster). Used for the player queen and for
-- every worker, scout and soldier. Design units: queen length ~9.5 at scale 1.
local CollectionService = game:GetService("CollectionService")

local AntRig = {}

local CASTE_SHAPE = {
	Queen = { head = 1.0, gaster = 1.0, thorax = 1.0, legs = 1.0, mand = 1.0, queen = true },
	Worker = { head = 1.1, gaster = 0.72, thorax = 0.85, legs = 1.05, mand = 1.0 },
	Scout = { head = 1.05, gaster = 0.66, thorax = 0.82, legs = 1.15, mand = 0.95 },
	Soldier = { head = 1.6, gaster = 0.8, thorax = 0.95, legs = 1.05, mand = 1.7 },
	-- super soldier: an enormous armored head that plugs a tunnel like a door
	SuperSoldier = { head = 2.25, gaster = 0.85, thorax = 1.08, legs = 1.0, mand = 2.0 },
}

local GROUND = -1.6 -- feet height in design units (root at y = 0)

local function newPart(parent: Instance, name: string, size: Vector3, cf: CFrame, color: Color3, ball: boolean?): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.Reflectance = 0
	p.Anchored = false
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if ball then
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
	end
	p.Parent = parent
	return p
end

local function joint(name: string, p0: BasePart, p1: BasePart, jointCF: CFrame): Motor6D
	local m = Instance.new("Motor6D")
	m.Name = name
	m.Part0 = p0
	m.Part1 = p1
	m.C0 = p0.CFrame:ToObjectSpace(jointCF)
	m.C1 = p1.CFrame:ToObjectSpace(jointCF)
	m.Parent = p0
	return m
end

local function lookCF(a: Vector3, b: Vector3): CFrame
	local dir = b - a
	local up = Vector3.yAxis
	if math.abs(dir.Unit:Dot(up)) > 0.98 then
		up = Vector3.zAxis
	end
	return CFrame.lookAt((a + b) / 2, b, up)
end

-- capsule-ish segment between two points (cylinder along X)
local function segment(parent, name, a: Vector3, b: Vector3, d: number, color: Color3): Part
	local len = (b - a).Magnitude
	local p = newPart(parent, name, Vector3.new(len, d, d), lookCF(a, b) * CFrame.Angles(0, math.pi / 2, 0), color)
	p.Shape = Enum.PartType.Cylinder
	return p
end

-- ellipsoid stretched between two points (long axis along X)
local function ellipsoidBetween(parent, name, a: Vector3, b: Vector3, h: number, w: number, color: Color3): Part
	local len = (b - a).Magnitude
	return newPart(parent, name, Vector3.new(len, h, w), lookCF(a, b) * CFrame.Angles(0, math.pi / 2, 0), color, true)
end

--[[
	params = {
		caste = "Queen" | "Worker" | "Scout" | "Soldier",
		scale = number,
		colors = { Body, Gaster, Leg, Mandible },
		shape = { head, mand, legs, gaster, thorax } species multipliers (optional),
		character = true -> HumanoidRootPart + Humanoid (player queen)
	}
]]
function AntRig.build(params)
	local caste = params.caste or "Worker"
	local base = CASTE_SHAPE[caste] or CASTE_SHAPE.Worker
	local shape = base
	if params.shape then
		local m = params.shape
		shape = {
			head = base.head * (m.head or 1),
			gaster = base.gaster * (m.gaster or 1),
			thorax = base.thorax * (m.thorax or 1),
			legs = base.legs * (m.legs or 1),
			mand = base.mand * (m.mand or 1),
			queen = base.queen,
		}
	end
	local s = params.scale or 1
	local colors = params.colors
	local cBody: Color3 = colors.Body
	local cGaster: Color3 = colors.Gaster
	local cLeg: Color3 = colors.Leg
	local cMand: Color3 = colors.Mandible
	local cEye = Color3.fromRGB(12, 11, 11)

	local function P(x: number, y: number, z: number): Vector3
		return Vector3.new(x, y, z) * s
	end
	local function S(x: number, y: number, z: number): Vector3
		return Vector3.new(x, y, z) * s
	end

	local model = Instance.new("Model")
	model.Name = caste

	-- Root
	local root: Part
	if params.character then
		root = newPart(model, "HumanoidRootPart", S(2.0, 1.0, 3.6), CFrame.new(), cBody)
		root.CanCollide = true
		root.CanQuery = true
		root.CanTouch = true
		root.Massless = false
	else
		root = newPart(model, "Root", S(0.4, 0.4, 0.4), CFrame.new(), cBody)
		root.Anchored = true
	end
	root.Transparency = 1
	root.CastShadow = false
	model.PrimaryPart = root

	local mw = shape.thorax
	-- Thorax (mesosoma)
	local meso = newPart(model, "Mesosoma", S(1.35 * mw, 1.35, 2.7), CFrame.new(P(0, 0.15, -1.55)), cBody, true)
	joint("Body", root, meso, CFrame.new(P(0, 0.15, -1.2)))
	local pron = newPart(model, "Pronotum", S(1.2 * mw, 1.15, 1.15), CFrame.new(P(0, 0.32, -2.42)), cBody, true)
	joint("Fix", meso, pron, pron.CFrame)
	local prop = newPart(model, "Propodeum", S(1.0 * mw, 1.05, 0.95), CFrame.new(P(0, 0.12, -0.5)), cBody, true)
	joint("Fix", meso, prop, prop.CFrame)
	if shape.queen then
		local scutum = newPart(model, "Scutum", S(1.15, 0.78, 1.6), CFrame.new(P(0, 0.62, -1.75)), cBody:Lerp(Color3.new(0.35, 0.2, 0.12), 0.18), true)
		joint("Fix", meso, scutum, scutum.CFrame)
		local scutellum = newPart(model, "Scutellum", S(0.8, 0.5, 0.62), CFrame.new(P(0, 0.6, -0.92)), cBody, true)
		joint("Fix", meso, scutellum, scutellum.CFrame)
		for _, side in { -1, 1 } do
			local stub = newPart(model, "WingScar", S(0.5, 0.12, 0.7), CFrame.new(P(0.58 * side, 0.58, -1.42)) * CFrame.Angles(0, 0, -0.4 * side), cBody:Lerp(Color3.new(0.5, 0.42, 0.3), 0.25), true)
			joint("Fix", meso, stub, stub.CFrame)
		end
	end

	-- Head group
	local hs = shape.head
	local J = P(0, 0.3, -2.85)
	local function H(x: number, y: number, z: number): Vector3
		return J + Vector3.new(x, y, z) * s * hs
	end
	local head = newPart(model, "Head", S(1.75, 1.45, 1.6) * hs, CFrame.new(H(0, 0.05, -0.72)), cBody, true)
	joint("HeadJoint", meso, head, CFrame.new(J))
	local clyp = newPart(model, "Clypeus", S(0.9, 0.55, 0.45) * hs, CFrame.new(H(0, -0.25, -1.38)), cBody, true)
	joint("Fix", head, clyp, clyp.CFrame)
	for _, side in { -1, 1 } do
		local eye = newPart(model, "Eye", S(0.42, 0.6, 0.55) * hs, CFrame.new(H(0.8 * side, 0.2, -0.62)), cEye, true)
		eye.Reflectance = 0.08
		joint("Fix", head, eye, eye.CFrame)
	end
	if shape.queen then
		for _, o in { Vector3.new(0, 0.72, -0.78), Vector3.new(-0.18, 0.68, -0.52), Vector3.new(0.18, 0.68, -0.52) } do
			local oc = newPart(model, "Ocellus", S(0.14, 0.14, 0.14), CFrame.new(H(o.X, o.Y, o.Z)), Color3.fromRGB(120, 80, 30), true)
			oc.Reflectance = 0.3
			joint("Fix", head, oc, oc.CFrame)
		end
	end
	-- Mandibles
	local ms = shape.mand
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		local hinge = H(0.42 * side, -0.35, -1.4)
		local tip = hinge + Vector3.new(-0.38 * side, -0.05, -0.95) * s * hs * ms
		local mand = ellipsoidBetween(model, "Mandible" .. tag, hinge, tip, 0.24 * s * hs * ms, 0.36 * s * hs * ms, cMand)
		joint("Mand" .. tag, head, mand, CFrame.new(hinge))
	end
	-- Antennae (elbowed: scape + funiculus + club)
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		local base = H(0.42 * side, 0.25, -1.25)
		local elbow = base + Vector3.new(0.55 * side, 0.85, -0.85) * s * hs
		local tipA = elbow + Vector3.new(0.5 * side, -0.35, -1.85) * s * hs
		local scape = segment(model, "Scape" .. tag, base, elbow, 0.16 * s * hs, cLeg)
		joint("AntBase" .. tag, head, scape, CFrame.new(base))
		local fun = segment(model, "Funiculus" .. tag, elbow, tipA, 0.13 * s * hs, cLeg)
		joint("AntElbow" .. tag, scape, fun, CFrame.new(elbow))
		local dir = (tipA - elbow).Unit
		local club = ellipsoidBetween(model, "Club" .. tag, tipA - dir * 0.3 * s * hs, tipA + dir * 0.25 * s * hs, 0.24 * s * hs, 0.24 * s * hs, cLeg)
		joint("Fix", fun, club, club.CFrame)
	end
	local fx = Instance.new("Attachment")
	fx.Name = "MouthFX"
	fx.Position = head.CFrame:PointToObjectSpace(H(0, -0.3, -2.2))
	fx.Parent = head

	-- Petiole + gaster
	local pj = P(0, 0.05, -0.15)
	local pet = newPart(model, "Petiole", S(0.55, 1.0, 0.42), CFrame.new(P(0, 0.18, 0.05)), cBody, true)
	joint("Petiole", meso, pet, CFrame.new(pj))
	local gs = shape.gaster
	local G = P(0, 0.12, 0.25)
	local function GP(x: number, y: number, z: number): Vector3
		return G + Vector3.new(x, y, z) * s * gs
	end
	local g1 = newPart(model, "Gaster", S(2.35, 2.0, 2.4) * gs, CFrame.new(GP(0, 0.22, 1.75)), cGaster, true)
	joint("GasterJoint", pet, g1, CFrame.new(G))
	local band = cGaster:Lerp(Color3.new(0.45, 0.38, 0.3), 0.12)
	local g0 = newPart(model, "GasterSeg1", S(1.95, 1.72, 1.4) * gs, CFrame.new(GP(0, 0.18, 0.85)), band, true)
	joint("Fix", g1, g0, g0.CFrame)
	local g2 = newPart(model, "GasterSeg3", S(2.02, 1.72, 1.5) * gs, CFrame.new(GP(0, 0.16, 2.78)), band, true)
	joint("Fix", g1, g2, g2.CFrame)
	local g3 = newPart(model, "GasterTip", S(1.05, 0.85, 0.85) * gs, CFrame.new(GP(0, 0.0, 3.52)), cGaster, true)
	joint("Fix", g1, g3, g3.CFrame)
	local ga = Instance.new("Attachment")
	ga.Name = "EggPoint"
	ga.Position = g1.CFrame:PointToObjectSpace(GP(0, -0.4, 3.9))
	ga.Parent = g1

	-- Legs: hip -> coxa -> femur -> tibia -> tarsus
	local L = shape.legs
	local legDefs = {
		{ idx = 1, hip = Vector3.new(0.5, -0.3, -2.3), knee = Vector3.new(1.85, 0.4, -2.9), ankle = Vector3.new(2.45, -1.0, -3.6), foot = Vector3.new(2.7, GROUND, -4.2) },
		{ idx = 2, hip = Vector3.new(0.55, -0.3, -1.55), knee = Vector3.new(1.95, 0.45, -1.5), ankle = Vector3.new(2.7, -1.0, -1.4), foot = Vector3.new(3.15, GROUND, -1.3) },
		{ idx = 3, hip = Vector3.new(0.55, -0.3, -0.85), knee = Vector3.new(1.85, 0.45, -0.2), ankle = Vector3.new(2.5, -1.0, 0.9), foot = Vector3.new(2.8, GROUND, 1.7) },
	}
	local fd, td, sd = 0.27, 0.2, 0.14
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		for _, d in legDefs do
			local name = tag .. d.idx
			local hip0 = Vector3.new(d.hip.X * mw * side, d.hip.Y, d.hip.Z)
			local function spread(v: Vector3): Vector3
				local off = Vector3.new(v.X * side - hip0.X, 0, v.Z - hip0.Z) * L
				return Vector3.new(hip0.X + off.X, v.Y, hip0.Z + off.Z)
			end
			local hip = hip0 * s
			local knee = spread(d.knee) * s
			local ankle = spread(d.ankle) * s
			local foot = spread(d.foot) * s
			local flat = Vector3.new(foot.X - hip.X, 0, foot.Z - hip.Z).Unit
			local coxa = newPart(model, name .. "Coxa", S(0.42, 0.5, 0.42), CFrame.new(hip), cLeg, true)
			joint("Fix", meso, coxa, coxa.CFrame)
			local femur = segment(model, name .. "Femur", hip, knee, fd * s, cLeg)
			joint(name .. "Hip", meso, femur, CFrame.lookAt(hip, hip + flat))
			local kb = newPart(model, name .. "KneeBall", S(fd * 1.15, fd * 1.15, fd * 1.15), CFrame.new(knee), cLeg, true)
			joint("Fix", femur, kb, kb.CFrame)
			local tibia = segment(model, name .. "Tibia", knee, ankle, td * s, cLeg)
			joint(name .. "Knee", femur, tibia, CFrame.lookAt(knee, knee + flat))
			local tarsus = segment(model, name .. "Tarsus", ankle, foot, sd * s, cLeg)
			joint(name .. "Ankle", tibia, tarsus, CFrame.lookAt(ankle, ankle + flat))
			local claw = newPart(model, name .. "Claw", S(0.2, 0.16, 0.2), CFrame.new(foot), cLeg:Lerp(Color3.new(), 0.3), true)
			joint("Fix", tarsus, claw, claw.CFrame)
		end
	end

	local carry = Instance.new("Attachment")
	carry.Name = "CarryPoint"
	carry.Position = head.CFrame:PointToObjectSpace(H(0, -0.45, -2.3))
	carry.Parent = head

	-- wings (princesses and queens on their mating flight). Rest pose: folded
	-- flat over the gaster; the Animator swings them out and flaps in flight.
	if params.wings then
		local wingColor = Color3.fromRGB(214, 220, 226)
		for _, w in { { "Wing", 0.62, 0.66, -1.75, 6.4, 2.3 }, { "Wing2", 0.5, 0.56, -1.05, 4.9, 1.8 } } do
			for _, side in { -1, 1 } do
				local tag = side < 0 and "L" or "R"
				local hinge = P(w[2] * side, w[3], w[4])
				local len, wid = w[5] * s, w[6] * s
				local wing = newPart(model, w[1] .. tag, Vector3.new(wid, 0.06 * s, len), CFrame.new(hinge + Vector3.new(0.3 * side * s, 0.12 * s + (w[1] == "Wing" and 0.05 * s or 0), len / 2)), wingColor, true)
				wing.Transparency = 0.45
				wing.Reflectance = 0.15
				wing.Material = Enum.Material.Glass
				local vein = newPart(model, w[1] .. "Vein" .. tag, Vector3.new(0.08 * s, 0.07 * s, len * 0.8), wing.CFrame * CFrame.new(-wid * 0.25 * side, 0, -len * 0.05), Color3.fromRGB(110, 96, 80))
				vein.Transparency = 0.3
				joint("Fix", wing, vein, vein.CFrame)
				joint(w[1] .. tag, meso, wing, CFrame.new(hinge))
			end
		end
	end

	if params.character then
		local hum = Instance.new("Humanoid")
		hum.RigType = Enum.HumanoidRigType.R15
		hum.HipHeight = 1.6 * s - root.Size.Y / 2
		hum.RequiresNeck = false
		hum.BreakJointsOnDeath = false
		hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
		hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
		hum.UseJumpPower = false
		hum.JumpHeight = 2.4
		hum.AutoJumpEnabled = false
		hum.MaxSlopeAngle = 70
		hum.Parent = model
		local animator = Instance.new("Animator")
		animator.Parent = hum
	end

	model:SetAttribute("AntCaste", caste)
	model:SetAttribute("AntScale", s)
	CollectionService:AddTag(model, "AntRig")
	return model
end

-- repaint an ant (the player queen after picking another species)
local BODY_PARTS = { Mesosoma = true, Pronotum = true, Propodeum = true, Scutellum = true, Head = true, Clypeus = true, Petiole = true }
local LEG_WORDS = { "Coxa", "Femur", "KneeBall", "Tibia", "Tarsus", "Scape", "Funiculus", "Club" }
function AntRig.recolor(model: Model, colors)
	local band = colors.Gaster:Lerp(Color3.new(0.45, 0.38, 0.3), 0.12)
	for _, p in model:GetDescendants() do
		if not p:IsA("BasePart") or p.Name == "HumanoidRootPart" or p.Name == "Root" then
			continue
		end
		local n = p.Name
		if BODY_PARTS[n] then
			p.Color = colors.Body
		elseif n == "Scutum" then
			p.Color = colors.Body:Lerp(Color3.new(0.35, 0.2, 0.12), 0.18)
		elseif n == "WingScar" then
			p.Color = colors.Body:Lerp(Color3.new(0.5, 0.42, 0.3), 0.25)
		elseif n == "Gaster" or n == "GasterTip" then
			p.Color = colors.Gaster
		elseif n == "GasterSeg1" or n == "GasterSeg3" then
			p.Color = band
		elseif n:sub(1, 8) == "Mandible" then
			p.Color = colors.Mandible
		elseif n:find("Claw") then
			p.Color = colors.Leg:Lerp(Color3.new(), 0.3)
		else
			for _, w in LEG_WORDS do
				if n:find(w) then
					p.Color = colors.Leg
					break
				end
			end
		end
	end
end

-- Raider insects: ground beetle (6 legs, armoured wing cases) and wolf spider
-- (8 legs, eye cluster, fangs, palps). Same joint names as the ants so the
-- client Animator walks them with the same gait code.
local BUGS = {
	Beetle = {
		body = Color3.fromRGB(22, 26, 24),
		shell = Color3.fromRGB(28, 44, 38),
		leg = Color3.fromRGB(30, 30, 30),
		legs = {
			{ "1", Vector3.new(0.9, -0.1, -1.9), Vector3.new(2.4, 0.6, -2.6), Vector3.new(3.0, -0.9, -3.4), Vector3.new(3.3, -1.6, -3.9) },
			{ "2", Vector3.new(1.0, -0.1, -1.0), Vector3.new(2.7, 0.6, -1.0), Vector3.new(3.5, -0.9, -0.8), Vector3.new(3.9, -1.6, -0.6) },
			{ "3", Vector3.new(1.0, -0.1, -0.2), Vector3.new(2.5, 0.6, 0.6), Vector3.new(3.2, -0.9, 1.9), Vector3.new(3.5, -1.6, 2.8) },
		},
		legD = { 0.4, 0.3, 0.18 },
	},
	Spider = {
		body = Color3.fromRGB(92, 70, 50),
		shell = Color3.fromRGB(110, 84, 58),
		leg = Color3.fromRGB(86, 66, 48),
		legs = {
			{ "1", Vector3.new(1.0, 0, -2.0), Vector3.new(2.0, 1.7, -3.4), Vector3.new(2.9, 0.2, -4.6), Vector3.new(3.2, -1.6, -5.4) },
			{ "2", Vector3.new(1.1, 0, -1.4), Vector3.new(2.6, 1.8, -2.0), Vector3.new(3.8, 0.1, -2.6), Vector3.new(4.3, -1.6, -2.9) },
			{ "3", Vector3.new(1.1, 0, -0.8), Vector3.new(2.6, 1.7, -0.2), Vector3.new(3.7, 0.1, 0.4), Vector3.new(4.2, -1.6, 0.8) },
			{ "4", Vector3.new(1.0, 0, -0.2), Vector3.new(2.2, 1.6, 1.4), Vector3.new(3.0, 0.1, 2.8), Vector3.new(3.3, -1.6, 3.7) },
		},
		legD = { 0.34, 0.28, 0.2 },
	},
}

function AntRig.buildBug(kind: string, scale: number)
	local def = BUGS[kind] or BUGS.Beetle
	local s = scale
	local function P(x: number, y: number, z: number): Vector3
		return Vector3.new(x, y, z) * s
	end
	local model = Instance.new("Model")
	model.Name = kind
	local root = newPart(model, "Root", P(0.4, 0.4, 0.4), CFrame.new(), def.body)
	root.Anchored = true
	root.Transparency = 1
	root.CastShadow = false
	model.PrimaryPart = root
	local dark = def.body:Lerp(Color3.new(0, 0, 0), 0.45)
	local thorax, head, abdomen
	if kind == "Spider" then
		thorax = newPart(model, "Mesosoma", P(2.6, 1.4, 3.0), CFrame.new(P(0, 0.3, -1.0)), def.body, true)
		joint("Body", root, thorax, CFrame.new(P(0, 0.3, -1.0)))
		local stripe = newPart(model, "Stripe", P(0.6, 1.46, 2.7), CFrame.new(P(0, 0.32, -1.0)), dark, true)
		joint("Fix", thorax, stripe, stripe.CFrame)
		head = newPart(model, "Head", P(1.4, 0.95, 0.9), CFrame.new(P(0, 0.6, -2.45)), def.body, true)
		joint("HeadJoint", thorax, head, CFrame.new(P(0, 0.4, -2.2)))
		for _, e in { { -0.32, 0.95, -2.78, 0.38 }, { 0.32, 0.95, -2.78, 0.38 }, { -0.42, 0.6, -2.88, 0.2 }, { -0.14, 0.58, -2.92, 0.2 }, { 0.14, 0.58, -2.92, 0.2 }, { 0.42, 0.6, -2.88, 0.2 } } do
			local eye = newPart(model, "Eye", P(e[4], e[4], e[4]), CFrame.new(P(e[1], e[2], e[3])), Color3.fromRGB(10, 10, 10), true)
			eye.Reflectance = 0.2
			joint("Fix", head, eye, eye.CFrame)
		end
		for _, side in { -1, 1 } do
			local tag = side < 0 and "L" or "R"
			local hinge = P(0.3 * side, 0.15, -2.75)
			local fang = segment(model, "Mandible" .. tag, hinge, P(0.24 * side, -0.75, -3.15), 0.36 * s, Color3.fromRGB(30, 22, 18))
			joint("Mand" .. tag, head, fang, CFrame.new(hinge))
			-- pedipalps (animated like antennae)
			local base, elbow, tip = P(0.55 * side, 0.1, -2.6), P(0.85 * side, 0.35, -3.3), P(0.75 * side, -0.9, -3.75)
			local a = segment(model, "Scape" .. tag, base, elbow, 0.22 * s, def.leg)
			joint("AntBase" .. tag, head, a, CFrame.new(base))
			local b = segment(model, "Funiculus" .. tag, elbow, tip, 0.2 * s, def.leg)
			joint("AntElbow" .. tag, a, b, CFrame.new(elbow))
		end
		abdomen = newPart(model, "Gaster", P(2.8, 2.3, 3.6), CFrame.new(P(0, 0.75, 2.3)), def.shell, true)
		joint("GasterJoint", thorax, abdomen, CFrame.new(P(0, 0.45, 0.5)))
		local band = newPart(model, "Band", P(0.9, 2.36, 3.1), CFrame.new(P(0, 0.78, 2.3)), dark, true)
		joint("Fix", abdomen, band, band.CFrame)
	else
		thorax = newPart(model, "Mesosoma", P(2.6, 1.25, 2.0), CFrame.new(P(0, 0.45, -1.4)), def.body, true)
		thorax.Reflectance = 0.1
		joint("Body", root, thorax, CFrame.new(P(0, 0.45, -1.4)))
		head = newPart(model, "Head", P(1.6, 1.0, 1.25), CFrame.new(P(0, 0.3, -2.9)), def.body, true)
		joint("HeadJoint", thorax, head, CFrame.new(P(0, 0.3, -2.4)))
		for _, side in { -1, 1 } do
			local tag = side < 0 and "L" or "R"
			local eye = newPart(model, "Eye", P(0.3, 0.35, 0.35), CFrame.new(P(0.72 * side, 0.45, -3.05)), Color3.fromRGB(12, 12, 12), true)
			joint("Fix", head, eye, eye.CFrame)
			local hinge = P(0.45 * side, 0.1, -3.4)
			local mand = ellipsoidBetween(model, "Mandible" .. tag, hinge, P(0.12 * side, 0.05, -4.5), 0.28 * s, 0.4 * s, Color3.fromRGB(40, 30, 24))
			joint("Mand" .. tag, head, mand, CFrame.new(hinge))
			local base, elbow, tip = P(0.6 * side, 0.45, -3.3), P(1.1 * side, 0.75, -3.9), P(1.6 * side, 0.6, -5.0)
			local a = segment(model, "Scape" .. tag, base, elbow, 0.14 * s, def.leg)
			joint("AntBase" .. tag, head, a, CFrame.new(base))
			local b = segment(model, "Funiculus" .. tag, elbow, tip, 0.12 * s, def.leg)
			joint("AntElbow" .. tag, a, b, CFrame.new(elbow))
		end
		abdomen = newPart(model, "Gaster", P(2.6, 1.0, 4.2), CFrame.new(P(0, 0.2, 1.6)), def.body, true)
		joint("GasterJoint", thorax, abdomen, CFrame.new(P(0, 0.4, -0.5)))
		for _, side in { -1, 1 } do
			local wing = newPart(model, "WingCase", P(1.5, 1.35, 4.6), CFrame.new(P(0.7 * side, 0.6, 1.6)), def.shell, true)
			wing.Reflectance = 0.18
			joint("Fix", abdomen, wing, wing.CFrame)
		end
	end
	-- legs
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		for _, d in def.legs do
			local name = tag .. d[1]
			local function m(v: Vector3): Vector3
				return Vector3.new(v.X * side, v.Y, v.Z) * s
			end
			local hip, knee, ankle, foot = m(d[2]), m(d[3]), m(d[4]), m(d[5])
			local flat = Vector3.new(foot.X - hip.X, 0, foot.Z - hip.Z).Unit
			local femur = segment(model, name .. "Femur", hip, knee, def.legD[1] * s, def.leg)
			joint(name .. "Hip", thorax, femur, CFrame.lookAt(hip, hip + flat))
			local kb = newPart(model, name .. "KneeBall", Vector3.one * def.legD[1] * 1.15 * s, CFrame.new(knee), def.leg, true)
			joint("Fix", femur, kb, kb.CFrame)
			local tibia = segment(model, name .. "Tibia", knee, ankle, def.legD[2] * s, def.leg)
			joint(name .. "Knee", femur, tibia, CFrame.lookAt(knee, knee + flat))
			local tarsus = segment(model, name .. "Tarsus", ankle, foot, def.legD[3] * s, def.leg)
			joint(name .. "Ankle", tibia, tarsus, CFrame.lookAt(ankle, ankle + flat))
		end
	end
	model:SetAttribute("AntCaste", kind)
	model:SetAttribute("AntScale", s)
	CollectionService:AddTag(model, "AntRig")
	return model
end

-- ---------------------------------------------------------------- backyard bugs
-- Built at scale 1 = real size relative to the ants (a cricket is about three
-- worker ants long). Root at y = 0, ground at y = -1.6 * scale like the ants.
-- Joint names drive the client Animator: L1..L7 Hip/Knee/Ankle legs, Seg1..N
-- body waves, WingL/R folded wings, SailL/R butterfly wings, ElytraL/R
-- ladybug wing covers, AntBase/AntElbow antennae.
local function legPair(model, body: BasePart, s: number, idx: number, hip: Vector3, knee: Vector3, ankle: Vector3, foot: Vector3, d: { number }, color: Color3)
	for _, side in { -1, 1 } do
		local tag = (side < 0 and "L" or "R") .. idx
		local function m(v: Vector3): Vector3
			return Vector3.new(v.X * side, v.Y, v.Z) * s
		end
		local h, k, a, f = m(hip), m(knee), m(ankle), m(foot)
		local flat = Vector3.new(f.X - h.X, 0, f.Z - h.Z)
		flat = flat.Magnitude > 0.01 and flat.Unit or Vector3.new(side, 0, 0)
		local femur = segment(model, tag .. "Femur", h, k, d[1] * s, color)
		joint(tag .. "Hip", body, femur, CFrame.lookAt(h, h + flat))
		local tibia = segment(model, tag .. "Tibia", k, a, d[2] * s, color)
		joint(tag .. "Knee", femur, tibia, CFrame.lookAt(k, k + flat))
		local tarsus = segment(model, tag .. "Tarsus", a, f, d[3] * s, color)
		joint(tag .. "Ankle", tibia, tarsus, CFrame.lookAt(a, a + flat))
	end
end

local function antennaPair(model, head: BasePart, s: number, base: Vector3, elbow: Vector3, tip: Vector3, d: number, color: Color3)
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		local function m(v: Vector3): Vector3
			return Vector3.new(v.X * side, v.Y, v.Z) * s
		end
		local b, e, t = m(base), m(elbow), m(tip)
		local a1 = segment(model, "Scape" .. tag, b, e, d * s, color)
		joint("AntBase" .. tag, head, a1, CFrame.new(b))
		local a2 = segment(model, "Funiculus" .. tag, e, t, d * 0.8 * s, color)
		joint("AntElbow" .. tag, a1, a2, CFrame.new(e))
	end
end

local function rootPart(model: Model, s: number)
	local root = newPart(model, "Root", Vector3.one * 0.4 * s, CFrame.new(), Color3.new())
	root.Anchored = true
	root.Transparency = 1
	root.CastShadow = false
	model.PrimaryPart = root
	return root
end

local CRITTER_BUILD = {}

-- cricket / grasshopper: long jumping hind legs, folded wings
local function hopper(model: Model, s: number, c)
	local root = rootPart(model, s)
	local P = function(x, y, z)
		return Vector3.new(x, y, z) * s
	end
	local thorax = newPart(model, "Mesosoma", P(2.4, 2.2, 3.2), CFrame.new(P(0, 0.9, -1.2)), c.body, true)
	joint("Body", root, thorax, CFrame.new(P(0, 0.9, -1.2)))
	local head = newPart(model, "Head", P(2.2, 2.4, 2.2), CFrame.new(P(0, 1.2, -3.4)), c.head, true)
	joint("HeadJoint", thorax, head, CFrame.new(P(0, 1.1, -2.6)))
	for _, side in { -1, 1 } do
		local eye = newPart(model, "Eye", P(0.6, 0.8, 0.7), CFrame.new(P(0.95 * side, 1.6, -3.7)), Color3.fromRGB(20, 18, 16), true)
		eye.Reflectance = 0.15
		joint("Fix", head, eye, eye.CFrame)
		local mand = newPart(model, "Mandible" .. (side < 0 and "L" or "R"), P(0.5, 0.6, 0.6), CFrame.new(P(0.4 * side, 0.2, -4.4)), c.dark, true)
		joint("Mand" .. (side < 0 and "L" or "R"), head, mand, CFrame.new(P(0.4 * side, 0.3, -4.2)))
	end
	local abd = newPart(model, "Gaster", P(2.4, 2.1, 6.2), CFrame.new(P(0, 0.8, 2.6)), c.abdomen, true)
	joint("GasterJoint", thorax, abd, CFrame.new(P(0, 0.9, 0.2)))
	for i = 1, 4 do
		local band = newPart(model, "Band", P(2.45, 2.15, 0.25), CFrame.new(P(0, 0.8, 0.6 + i * 1.1)), c.dark, true)
		joint("Fix", abd, band, band.CFrame)
	end
	for _, side in { -1, 1 } do
		local wing = newPart(model, "Tegmen", P(1.2, 0.25, 7.4), CFrame.new(P(0.75 * side, 1.95, 1.6)) * CFrame.Angles(0, 0, -0.35 * side), c.wing, true)
		joint("Fix", thorax, wing, wing.CFrame)
	end
	local tipZ = c.long and 5.8 or 5.9
	for _, side in { -1, 1 } do
		local cercus = segment(model, "Cercus", P(0.5 * side, 0.9, tipZ), P(1.2 * side, 1.2, tipZ + 2.2), 0.18 * s, c.dark)
		joint("Fix", abd, cercus, cercus.CFrame)
	end
	local antLen = c.long and 1 or 0.42
	antennaPair(model, head, s, Vector3.new(0.5, 2.0, -4.0), Vector3.new(1.4, 3.6, -6.5) * Vector3.new(1, 1, 1), Vector3.new(2.6, 4.2, -4.0 - 12 * antLen), 0.14, c.dark)
	legPair(model, thorax, s, 1, Vector3.new(0.8, 0.3, -2.2), Vector3.new(2.0, 0.9, -3.0), Vector3.new(2.5, -0.6, -3.6), Vector3.new(2.7, -1.6, -4.1), { 0.35, 0.25, 0.18 }, c.leg)
	legPair(model, thorax, s, 2, Vector3.new(0.9, 0.3, -1.2), Vector3.new(2.3, 0.9, -1.1), Vector3.new(2.9, -0.6, -0.9), Vector3.new(3.2, -1.6, -0.7), { 0.35, 0.25, 0.18 }, c.leg)
	-- big jumping legs: femur angled up and back, tibia down to the ground
	legPair(model, thorax, s, 3, Vector3.new(0.9, 0.5, -0.4), Vector3.new(1.9, 3.4, 3.6), Vector3.new(2.2, -0.9, 5.8), Vector3.new(2.3, -1.6, 7.0), { 0.75, 0.28, 0.2 }, c.leg)
	return model
end

CRITTER_BUILD.Cricket = function(model, s)
	return hopper(model, s, {
		body = Color3.fromRGB(46, 34, 26), head = Color3.fromRGB(38, 28, 22), abdomen = Color3.fromRGB(52, 38, 28),
		dark = Color3.fromRGB(24, 18, 14), wing = Color3.fromRGB(70, 52, 36), leg = Color3.fromRGB(64, 46, 32), long = true,
	})
end

CRITTER_BUILD.Grasshopper = function(model, s)
	return hopper(model, s, {
		body = Color3.fromRGB(104, 150, 62), head = Color3.fromRGB(116, 160, 70), abdomen = Color3.fromRGB(126, 160, 72),
		dark = Color3.fromRGB(70, 96, 40), wing = Color3.fromRGB(150, 160, 90), leg = Color3.fromRGB(110, 150, 66), long = false,
	})
end

-- caterpillar / earthworm: chain of segments that the Animator waves
local function segmented(model: Model, s: number, n: number, len: number, width: number, colorAt, wave: string, prolegs: boolean)
	local root = rootPart(model, s)
	model:SetAttribute("Wave", wave)
	local step = len / n
	local prev = root
	local first
	for i = 1, n do
		local z = -len / 2 + (i - 0.5) * step
		local taper = 1 - math.abs((i - 0.5) / n - 0.45) * (wave == "Yaw" and 0.9 or 0.35)
		local w = width * taper
		local seg = newPart(model, "Seg" .. i, Vector3.new(w, w * 0.92, step * 1.45) * s, CFrame.new(Vector3.new(0, -1.6 + w * 0.46, z) * s), colorAt(i, n), true)
		joint("Seg" .. i, prev, seg, CFrame.new(Vector3.new(0, -1.6 + w * 0.46, z - step * 0.5) * s))
		if prolegs and i > 2 and i ~= 5 and i ~= 6 then
			for _, side in { -1, 1 } do
				local leg = newPart(model, "Proleg", Vector3.new(0.5, 0.55, 0.5) * s, CFrame.new(Vector3.new(w * 0.38 * side, -1.6 + 0.2, z) * s), Color3.fromRGB(90, 120, 50), true)
				joint("Fix", seg, leg, leg.CFrame)
			end
		end
		if i == 1 then
			first = seg
		end
		prev = seg
	end
	return first
end

CRITTER_BUILD.Caterpillar = function(model, s)
	local head = segmented(model, s, 11, 13, 2.2, function(i)
		if i == 1 then
			return Color3.fromRGB(60, 70, 36)
		end
		return i % 2 == 0 and Color3.fromRGB(120, 176, 64) or Color3.fromRGB(96, 150, 54)
	end, "Pitch", true)
	for _, side in { -1, 1 } do
		local eye = newPart(model, "Eye", Vector3.new(0.35, 0.35, 0.35) * s, head.CFrame * CFrame.new(Vector3.new(0.6 * side, 0.3, -0.9) * s), Color3.fromRGB(14, 14, 12), true)
		joint("Fix", head, eye, eye.CFrame)
		local horn = segment(model, "Feeler", (head.CFrame * CFrame.new(Vector3.new(0.4 * side, 0.9, -0.3) * s)).Position, (head.CFrame * CFrame.new(Vector3.new(0.9 * side, 2.2, -0.9) * s)).Position, 0.18 * s, Color3.fromRGB(30, 30, 26))
		joint("Fix", head, horn, horn.CFrame)
	end
	-- yellow and black stripes along the back
	for _, d in model:GetChildren() do
		if d:IsA("BasePart") and d.Name:match("^Seg%d+$") and tonumber(d.Name:sub(4)) % 2 == 1 and d.Name ~= "Seg1" then
			local stripe = newPart(model, "Stripe", Vector3.new(d.Size.X * 0.7, d.Size.Y * 0.4, d.Size.Z * 0.5), d.CFrame * CFrame.new(0, d.Size.Y * 0.32, 0), Color3.fromRGB(236, 210, 70), true)
			joint("Fix", d, stripe, stripe.CFrame)
		end
	end
	return model
end

CRITTER_BUILD.Earthworm = function(model, s)
	segmented(model, s, 16, 26, 1.6, function(i, n)
		if i >= 5 and i <= 7 then
			return Color3.fromRGB(206, 120, 110) -- clitellum band
		end
		return Color3.fromRGB(180 - i * 2, 104, 100 + (i % 2) * 6)
	end, "Yaw", false)
	for _, p in model:GetChildren() do
		if p:IsA("BasePart") then
			p.Reflectance = 0.12
		end
	end
	return model
end

CRITTER_BUILD.Ladybug = function(model, s)
	local root = rootPart(model, s)
	local P = function(x, y, z)
		return Vector3.new(x, y, z) * s
	end
	local body = newPart(model, "Mesosoma", P(3.6, 1.6, 4.4), CFrame.new(P(0, 0.0, 0)), Color3.fromRGB(20, 20, 20), true)
	joint("Body", root, body, CFrame.new(P(0, 0, 0)))
	local head = newPart(model, "Head", P(1.8, 1.2, 1.3), CFrame.new(P(0, 0.0, -2.5)), Color3.fromRGB(22, 22, 22), true)
	joint("HeadJoint", body, head, CFrame.new(P(0, 0.1, -2.1)))
	for _, side in { -1, 1 } do
		local spot = newPart(model, "Cheek", P(0.55, 0.5, 0.4), CFrame.new(P(0.55 * side, 0.2, -2.9)), Color3.fromRGB(245, 245, 240), true)
		joint("Fix", head, spot, spot.CFrame)
	end
	antennaPair(model, head, s, Vector3.new(0.4, 0.4, -3.0), Vector3.new(0.8, 0.9, -3.6), Vector3.new(1.0, 0.8, -4.3), 0.1, Color3.fromRGB(20, 20, 20))
	local pron = newPart(model, "Pronotum", P(3.0, 1.4, 1.5), CFrame.new(P(0, 0.55, -1.6)), Color3.fromRGB(24, 24, 24), true)
	joint("Fix", body, pron, pron.CFrame)
	for _, side in { -1, 1 } do
		local mark = newPart(model, "Mark", P(0.8, 0.6, 0.8), CFrame.new(P(0.85 * side, 0.85, -1.75)), Color3.fromRGB(246, 246, 240), true)
		joint("Fix", pron, mark, mark.CFrame)
	end
	local spots = { { 0.75, 0.2, -0.4 }, { 1.1, -0.05, 1.0 }, { 0.5, 0.15, 1.8 }, { 1.3, -0.3, -0.2 } }
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		local hinge = P(0.15 * side, 1.25, -0.9)
		local shell = newPart(model, "Elytra" .. tag, P(2.0, 2.6, 4.6), CFrame.new(P(0.95 * side, 0.55, 0.65)), Color3.fromRGB(214, 34, 30), true)
		shell.Reflectance = 0.12
		joint("Elytra" .. tag, body, shell, CFrame.new(hinge))
		for _, sp in spots do
			local dot = newPart(model, "Spot", P(0.75, 0.75, 0.75), CFrame.new(P(sp[1] * side, 1.6 + sp[2], sp[3])), Color3.fromRGB(16, 16, 16), true)
			joint("Fix", shell, dot, dot.CFrame)
		end
		local wing = newPart(model, "Wing" .. tag, P(1.6, 0.06, 4.0), CFrame.new(P(0.6 * side, 0.9, 1.0)), Color3.fromRGB(200, 196, 190), true)
		wing.Transparency = 0.5
		wing.Material = Enum.Material.Glass
		joint("Wing" .. tag, body, wing, CFrame.new(P(0.3 * side, 0.95, -1.0)))
	end
	legPair(model, body, s, 1, Vector3.new(0.9, -0.5, -1.2), Vector3.new(1.8, -0.4, -1.8), Vector3.new(2.2, -1.1, -2.2), Vector3.new(2.3, -1.6, -2.5), { 0.22, 0.18, 0.14 }, Color3.fromRGB(18, 18, 18))
	legPair(model, body, s, 2, Vector3.new(1.0, -0.5, -0.2), Vector3.new(2.1, -0.4, -0.2), Vector3.new(2.5, -1.1, -0.1), Vector3.new(2.7, -1.6, 0.0), { 0.22, 0.18, 0.14 }, Color3.fromRGB(18, 18, 18))
	legPair(model, body, s, 3, Vector3.new(0.9, -0.5, 0.8), Vector3.new(1.9, -0.4, 1.4), Vector3.new(2.3, -1.1, 1.9), Vector3.new(2.4, -1.6, 2.3), { 0.22, 0.18, 0.14 }, Color3.fromRGB(18, 18, 18))
	return model
end

CRITTER_BUILD.PillBug = function(model, s)
	local root = rootPart(model, s)
	local P = function(x, y, z)
		return Vector3.new(x, y, z) * s
	end
	local body = newPart(model, "Mesosoma", P(3.2, 1.5, 6.4), CFrame.new(P(0, -0.5, 0)), Color3.fromRGB(70, 70, 74), true)
	joint("Body", root, body, CFrame.new(P(0, -0.5, 0)))
	for i = 1, 8 do
		local z = -3.0 + i * 0.72
		local w = 3.6 - math.abs(i - 4.5) * 0.18
		local plate = newPart(model, "Plate", P(w, 2.0, 1.0), CFrame.new(P(0, -0.15, z)), i % 2 == 0 and Color3.fromRGB(96, 96, 102) or Color3.fromRGB(84, 84, 90), true)
		plate.Reflectance = 0.08
		joint("Fix", body, plate, plate.CFrame)
	end
	local head = newPart(model, "Head", P(1.8, 1.0, 1.0), CFrame.new(P(0, -0.6, -3.3)), Color3.fromRGB(60, 60, 64), true)
	joint("HeadJoint", body, head, CFrame.new(P(0, -0.5, -3.0)))
	antennaPair(model, head, s, Vector3.new(0.5, -0.4, -3.6), Vector3.new(1.2, -0.1, -4.2), Vector3.new(1.7, -1.0, -4.9), 0.12, Color3.fromRGB(60, 60, 60))
	for i = 1, 7 do
		local z = -2.6 + (i - 1) * 0.85
		legPair(model, body, s, i, Vector3.new(0.9, -0.9, z), Vector3.new(1.5, -0.8, z - 0.1), Vector3.new(1.8, -1.3, z - 0.15), Vector3.new(1.9, -1.6, z - 0.2), { 0.16, 0.14, 0.1 }, Color3.fromRGB(110, 106, 100))
	end
	-- rolled-up ball, hidden until the pill bug is scared
	local ball = newPart(model, "Rolled", P(3.4, 3.4, 3.4), CFrame.new(P(0, 0.1, 0)), Color3.fromRGB(86, 86, 92), true)
	ball.Transparency = 1
	ball.Reflectance = 0.08
	joint("Fix", root, ball, ball.CFrame)
	return model
end

CRITTER_BUILD.Butterfly = function(model, s)
	local root = rootPart(model, s)
	local P = function(x, y, z)
		return Vector3.new(x, y, z) * s
	end
	local body = newPart(model, "Mesosoma", P(0.7, 0.7, 4.4), CFrame.new(P(0, 0, 0.4)), Color3.fromRGB(30, 26, 24), true)
	joint("Body", root, body, CFrame.new(P(0, 0, 0)))
	local head = newPart(model, "Head", P(0.9, 0.9, 0.9), CFrame.new(P(0, 0.1, -2.0)), Color3.fromRGB(30, 26, 24), true)
	joint("HeadJoint", body, head, CFrame.new(P(0, 0.1, -1.7)))
	antennaPair(model, head, s, Vector3.new(0.15, 0.4, -2.3), Vector3.new(0.6, 1.6, -3.6), Vector3.new(0.9, 2.0, -4.6), 0.08, Color3.fromRGB(30, 26, 24))
	local orange, black = Color3.fromRGB(240, 130, 30), Color3.fromRGB(26, 22, 20)
	for _, side in { -1, 1 } do
		local tag = side < 0 and "L" or "R"
		local hinge = P(0.3 * side, 0.15, -0.2)
		local fore = newPart(model, "Sail" .. tag, P(5.4, 0.08, 3.6), CFrame.new(P(2.9 * side, 0.15, -0.9)) * CFrame.Angles(0, -0.35 * side, 0), orange, true)
		joint("Sail" .. tag, body, fore, CFrame.new(hinge))
		local hind = newPart(model, "HindWing", P(4.0, 0.08, 3.2), CFrame.new(P(2.3 * side, 0.12, 1.7)) * CFrame.Angles(0, 0.4 * side, 0), orange:Lerp(Color3.new(1, 1, 1), 0.08), true)
		joint("Fix", fore, hind, hind.CFrame)
		for _, e in { { fore, 5.6, 3.8 }, { hind, 4.2, 3.4 } } do
			local edge = newPart(model, "Edge", Vector3.new(e[2], 0.07, e[3]) * s, e[1].CFrame * CFrame.new(0, -0.01 * s, 0), black, true)
			joint("Fix", e[1], edge, edge.CFrame)
		end
		for i = 1, 4 do
			local dotP = fore.CFrame * CFrame.new(P(side * (1.6 + i * 0.25), 0.05, -1.2 + i * 0.4))
			local dot = newPart(model, "Dot", P(0.35, 0.1, 0.35), dotP, Color3.fromRGB(250, 248, 240), true)
			joint("Fix", fore, dot, dot.CFrame)
		end
	end
	return model
end

function AntRig.buildCritter(kind: string, scale: number)
	local model = Instance.new("Model")
	model.Name = kind
	local build = CRITTER_BUILD[kind] or CRITTER_BUILD.Cricket
	build(model, scale)
	model:SetAttribute("AntCaste", kind)
	model:SetAttribute("AntScale", scale)
	CollectionService:AddTag(model, "AntRig")
	return model
end

function AntRig.groundOffset(scale: number): number
	return -GROUND * scale -- root height above the ground
end

return AntRig
