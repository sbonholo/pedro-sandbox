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
		character = true -> HumanoidRootPart + Humanoid (player queen)
	}
]]
function AntRig.build(params)
	local caste = params.caste or "Worker"
	local shape = CASTE_SHAPE[caste] or CASTE_SHAPE.Worker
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

function AntRig.groundOffset(scale: number): number
	return -GROUND * scale -- root height above the ground
end

return AntRig
