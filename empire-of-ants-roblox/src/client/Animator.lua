-- Animator: procedural animation for every ant rig the client can see.
-- Tripod gait (3 legs move while 3 hold), antennae sweeping, mandibles,
-- head bob, digging scrapes, egg-laying gaster bend. Nearby ants only.
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")

local Animator = {}

local rigs = {} -- [model] = data
local LEGS = { "L1", "L2", "L3", "L4", "L5", "L6", "L7", "R1", "R2", "R3", "R4", "R5", "R6", "R7" } -- 4: spiders, 5-7: pill bugs
local PHASE = { L1 = 0, R2 = 0, L3 = 0, R4 = 0, L5 = 0, R6 = 0, L7 = 0, R1 = 0.5, L2 = 0.5, R3 = 0.5, L4 = 0.5, R5 = 0.5, L6 = 0.5, R7 = 0.5 }
local LOD_DIST = 110
local TAU = math.pi * 2

local function collect(model: Model)
	local j = {}
	for _, m in model:GetDescendants() do
		if m:IsA("Motor6D") and m.Name ~= "Fix" then
			j[m.Name] = m
		end
	end
	local signs = {}
	for _, leg in LEGS do
		local hip = j[leg .. "Hip"]
		if hip then
			local fwd = hip.C0.Rotation:VectorToObjectSpace(Vector3.new(0, 0, -1))
			signs[leg] = fwd.X < 0 and 1 or -1
		end
	end
	local segs = {}
	local i = 1
	while j["Seg" .. i] do
		segs[i] = j["Seg" .. i]
		i += 1
	end
	return {
		model = model,
		j = j,
		segs = segs,
		wave = model:GetAttribute("Wave"),
		signs = signs,
		phase = math.random(),
		t = math.random() * 10,
		scale = model:GetAttribute("AntScale") or 1,
		speed = 0,
		carrying = false,
		isChar = model:FindFirstChildOfClass("Humanoid") ~= nil,
	}
end

function Animator.register(model: Model)
	if rigs[model] then
		return rigs[model]
	end
	local d = collect(model)
	rigs[model] = d
	return d
end

function Animator.unregister(model: Model)
	rigs[model] = nil
end

function Animator.setState(model: Model, speed: number, carrying: boolean, fighting: boolean?, flying: boolean?)
	local d = rigs[model]
	if d then
		d.speed = speed
		d.carrying = carrying
		d.fighting = fighting == true
		d.flying = flying == true
	end
end

local function animate(d, dt: number)
	local model = d.model
	local j = d.j
	local speed = d.speed
	local digging, laying = false, false
	local fighting = d.fighting
	if d.isChar then
		local root = model.PrimaryPart
		if not root then
			return
		end
		local v = root.AssemblyLinearVelocity
		speed = Vector3.new(v.X, 0, v.Z).Magnitude + math.abs(v.Y) * 0.3
		digging = model:GetAttribute("Digging") == true
		laying = (model:GetAttribute("LayingUntil") or 0) > workspace:GetServerTimeNow()
		fighting = (model:GetAttribute("BiteUntil") or 0) > workspace:GetServerTimeNow()
	end
	d.t += dt
	local t = d.t
	local s = d.scale
	local stride = 2.8 * s
	d.phase = (d.phase + dt * math.min(speed, 30) / stride) % 1
	local amp = math.clamp(speed / (5 * s), 0, 1)
	local A = 0.42 * amp
	local LIFT = 0.45 * amp
	for idx, leg in LEGS do
		local hip, knee, ankle = j[leg .. "Hip"], j[leg .. "Knee"], j[leg .. "Ankle"]
		if hip then
			local sign = d.signs[leg]
			local q = (d.phase + PHASE[leg]) % 1
			local swing, lift
			if q < 0.5 then
				local u = q / 0.5
				swing = -A + 2 * A * u
				lift = math.sin(math.pi * u) * LIFT
			else
				local u = (q - 0.5) / 0.5
				swing = A - 2 * A * u
				lift = 0
			end
			if amp < 0.05 then
				lift = math.sin(t * 1.7 + idx) * 0.015
			end
			if digging and (leg == "L1" or leg == "R1") then
				swing = 0.45
				lift = 0.25 + math.sin(t * 15 + (leg == "L1" and 0 or math.pi)) * 0.38
			end
			hip.Transform = CFrame.Angles(0, swing * sign, 0) * CFrame.Angles(lift, 0, 0)
			if knee then
				knee.Transform = CFrame.Angles(lift * 0.5, 0, 0)
			end
			if ankle then
				ankle.Transform = CFrame.Angles(-lift * 0.4, 0, 0)
			end
		end
	end
	-- antennae
	for k, side in { "L", "R" } do
		local base, elbow = j["AntBase" .. side], j["AntElbow" .. side]
		local off = k * 1.7
		if base then
			local down = digging and -0.35 or 0
			base.Transform = CFrame.Angles(math.sin(t * 1.4 + off) * 0.16 + down, math.sin(t * 0.9 + off) * 0.22, 0)
		end
		if elbow then
			elbow.Transform = CFrame.Angles(math.sin(t * 2.3 + off) * 0.14, 0, 0)
		end
	end
	-- mandibles
	local open
	if fighting then
		open = 0.3 + 0.32 * math.sin(t * 22) -- snapping jaws
	elseif digging then
		open = 0.22 + 0.24 * math.sin(t * 18)
	else
		open = d.carrying and 0.02 or 0.05 + 0.03 * math.sin(t * 1.3)
	end
	if j.MandL then
		j.MandL.Transform = CFrame.Angles(0, open, 0)
	end
	if j.MandR then
		j.MandR.Transform = CFrame.Angles(0, -open, 0)
	end
	-- head
	if j.HeadJoint then
		if fighting then
			j.HeadJoint.Transform = CFrame.Angles(math.sin(t * 20) * 0.12 + 0.1, math.sin(t * 9) * 0.15, 0)
		elseif digging then
			j.HeadJoint.Transform = CFrame.Angles(math.sin(t * 15) * 0.08 + 0.12, 0, 0)
		else
			j.HeadJoint.Transform = CFrame.Angles(math.sin(t * 1.1) * 0.03, math.sin(t * 0.7) * 0.07, 0)
		end
	end
	-- gaster sway / egg laying bend
	if j.GasterJoint then
		if laying then
			j.GasterJoint.Transform = CFrame.Angles(0.5, 0, 0)
		else
			j.GasterJoint.Transform = CFrame.Angles(math.sin(d.phase * TAU * 2) * 0.04 * amp, math.sin(d.phase * TAU) * 0.07 * amp, 0)
		end
	end
	-- worms and caterpillars: a wave runs down the body
	if #d.segs > 0 then
		local go = math.clamp(speed / (1.5 * s), 0.25, 1)
		for i, seg in d.segs do
			local w = math.sin(t * 5 * go - i * 0.75)
			if d.wave == "Yaw" then
				seg.Transform = CFrame.Angles(0, w * 0.16, 0)
			else
				seg.Transform = CFrame.Angles(w * 0.1, math.sin(t * 1.3 - i * 0.4) * 0.05, 0)
			end
		end
	end
	-- folded ant wings swing out and beat in flight
	local flap = math.sin(t * 38)
	for _, side in { "L", "R" } do
		local sgn = side == "L" and -1 or 1
		for _, name in { "Wing", "Wing2" } do
			local w = j[name .. side]
			if w then
				if d.flying then
					w.Transform = CFrame.Angles(0, 0, sgn * (0.25 + flap * 0.55)) * CFrame.Angles(0, sgn * (name == "Wing" and 1.35 or 1.6), 0)
				else
					w.Transform = CFrame.identity
				end
			end
		end
		-- ladybug wing covers open for flight
		local el = j["Elytra" .. side]
		if el then
			el.Transform = d.flying and CFrame.Angles(0, 0, sgn * 0.9) or CFrame.identity
		end
		-- butterflies flap slowly all the time
		local sail = j["Sail" .. side]
		if sail then
			local beat = d.flying and math.sin(t * 9) or math.sin(t * 2) * 0.3 + 0.2
			sail.Transform = CFrame.Angles(0, 0, sgn * (0.15 + beat * 0.75))
		end
	end
	-- body: bob while walking, tilt toward the dig direction
	if j.Body then
		local pitch = model:GetAttribute("BodyPitch") or 0
		local bob = math.sin(d.phase * TAU * 2) * 0.03 * amp
		j.Body.Transform = CFrame.new(0, bob * s, 0) * CFrame.Angles(pitch, 0, math.sin(d.phase * TAU) * 0.03 * amp)
	end
end

function Animator.start()
	local function onTagged(inst)
		if inst:IsA("Model") and inst:FindFirstChildOfClass("Humanoid") then
			Animator.register(inst)
		end
	end
	for _, inst in CollectionService:GetTagged("AntRig") do
		onTagged(inst)
	end
	CollectionService:GetInstanceAddedSignal("AntRig"):Connect(onTagged)
	CollectionService:GetInstanceRemovedSignal("AntRig"):Connect(function(inst)
		rigs[inst] = nil
	end)

	local camera = workspace.CurrentCamera
	RunService.PreSimulation:Connect(function(dt)
		local camPos = camera.CFrame.Position
		for model, d in rigs do
			if not model.Parent then
				if d.isChar then
					rigs[model] = nil
				end
				continue
			end
			local root = model.PrimaryPart
			if root and (root.Position - camPos).Magnitude < LOD_DIST then
				animate(d, dt)
			end
		end
	end)
end

return Animator
