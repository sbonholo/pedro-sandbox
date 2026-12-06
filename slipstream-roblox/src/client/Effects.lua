-- Drift effects: layered tyre smoke that thickens with the slide and fades slowly, tyre marks that stay on the road
-- (a pool of parts, oldest reused), sparks on wall hits, exhaust flames on shifts and clutch kicks, and rain.
local Workspace = game:GetService("Workspace")

local Effects = {}
Effects.__index = Effects

local SMOKE = "rbxasset://textures/particles/smoke_main.dds"
local SPARK = "rbxasset://textures/particles/sparkles_main.dds"
local FIRE = "rbxasset://textures/particles/fire_main.dds"

local function seq(a, b) return NumberSequence.new(a, b) end

local function smokeEmitter(parent)
	local e = Instance.new("ParticleEmitter")
	e.Name = "TyreSmoke"
	e.Texture = SMOKE
	e.Color = ColorSequence.new(Color3.fromRGB(235, 235, 238), Color3.fromRGB(200, 200, 205))
	e.LightEmission = 0.05
	e.LightInfluence = 1
	e.Size = NumberSequence.new({NumberSequenceKeypoint.new(0, 2.5), NumberSequenceKeypoint.new(0.4, 9), NumberSequenceKeypoint.new(1, 16)})
	e.Transparency = NumberSequence.new({NumberSequenceKeypoint.new(0, 0.55), NumberSequenceKeypoint.new(0.3, 0.6), NumberSequenceKeypoint.new(1, 1)})
	e.Lifetime = NumberRange.new(2.2, 3.6)
	e.Speed = NumberRange.new(2, 6)
	e.SpreadAngle = Vector2.new(35, 35)
	e.Drag = 1.6
	e.Acceleration = Vector3.new(0, 1.8, 0)
	e.Rotation = NumberRange.new(0, 360)
	e.RotSpeed = NumberRange.new(-25, 25)
	e.Rate = 0
	e.EmissionDirection = Enum.NormalId.Back
	e.Parent = parent
	return e
end

function Effects.new(folder)
	local self = setmetatable({}, Effects)
	self.folder = folder
	self.quality = 3
	self.marks = {}
	self.markIndex = 0
	self.markMax = 260
	self.lastMark = {}
	self.markT = 0
	self.rig = nil
	self.remote = {} -- other players' cars: their smoke emitters
	-- Rain: a box above the camera that drops streaks.
	local rainBox = Instance.new("Part")
	rainBox.Name = "RainBox"
	rainBox.Anchored = true
	rainBox.CanCollide = false
	rainBox.CanQuery = false
	rainBox.CanTouch = false
	rainBox.Transparency = 1
	rainBox.Size = Vector3.new(140, 1, 140)
	rainBox.Parent = folder
	local rain = Instance.new("ParticleEmitter")
	rain.Texture = SPARK
	rain.Color = ColorSequence.new(Color3.fromRGB(190, 205, 230))
	rain.LightEmission = 0.3
	rain.Size = seq(0.18, 0.18)
	rain.Squash = seq(3, 3)
	rain.Orientation = Enum.ParticleOrientation.VelocityParallel
	rain.Transparency = seq(0.35, 0.35)
	rain.Lifetime = NumberRange.new(0.8, 1.1)
	rain.Speed = NumberRange.new(80, 95)
	rain.EmissionDirection = Enum.NormalId.Bottom
	rain.Rate = 0
	rain.Parent = rainBox
	self.rainBox, self.rain = rainBox, rain
	return self
end

function Effects:setQuality(q)
	self.quality = q
	self.markMax = ({90, 180, 260, 400})[q] or 260
end

-- Attaches smoke, sparks and flames to the player's car.
function Effects:attach(rig)
	self:detach()
	self.rig = rig
	rig.smoke = {}
	for _, n in ipairs({"RL", "RR"}) do
		local att = rig.root:FindFirstChild("Contact_" .. n)
		if att then rig.smoke[n] = smokeEmitter(att) end
	end
	local sp = Instance.new("ParticleEmitter")
	sp.Texture = SPARK
	sp.Color = ColorSequence.new(Color3.fromRGB(255, 220, 120), Color3.fromRGB(255, 120, 30))
	sp.LightEmission = 1
	sp.Size = seq(0.5, 0.1)
	sp.Lifetime = NumberRange.new(0.2, 0.5)
	sp.Speed = NumberRange.new(20, 45)
	sp.SpreadAngle = Vector2.new(60, 60)
	sp.Acceleration = Vector3.new(0, -60, 0)
	sp.Rate = 0
	sp.Parent = rig.root:FindFirstChild("Spark")
	rig.sparks = sp
	rig.flames = {}
	for _, d in ipairs(rig.model:GetDescendants()) do
		if d:IsA("Attachment") and d.Name == "ExhaustOut" then
			local f = Instance.new("ParticleEmitter")
			f.Texture = FIRE
			f.Color = ColorSequence.new(Color3.fromRGB(120, 170, 255), Color3.fromRGB(255, 140, 40))
			f.LightEmission = 1
			f.Size = seq(0.9, 0.2)
			f.Lifetime = NumberRange.new(0.08, 0.16)
			f.Speed = NumberRange.new(10, 16)
			f.SpreadAngle = Vector2.new(8, 8)
			f.EmissionDirection = Enum.NormalId.Left
			f.Rate = 0
			f.Parent = d
			table.insert(rig.flames, f)
		end
	end
end

function Effects:detach()
	self.rig = nil
	table.clear(self.lastMark)
end

function Effects:flame(count)
	if not self.rig then return end
	for _, f in ipairs(self.rig.flames) do f:Emit(count or 3) end
end

function Effects:spark(worldPos, count)
	if not self.rig or not self.rig.sparks then return end
	self.rig.sparks.Parent.WorldPosition = worldPos
	self.rig.sparks:Emit(count or 12)
end

local function markPart(self)
	self.markIndex = self.markIndex % self.markMax + 1
	local p = self.marks[self.markIndex]
	if not p then
		p = Instance.new("Part")
		p.Name = "TyreMark"
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.Material = Enum.Material.SmoothPlastic
		p.Color = Color3.fromRGB(12, 12, 14)
		p.Parent = self.folder
		self.marks[self.markIndex] = p
	end
	return p
end

-- intensity 0..1 of the slide (smoke and marks), each frame.
function Effects:update(car, dt, intensity, groundUp)
	local rig = self.rig
	if not rig then return end
	local q = ({0.35, 0.7, 1, 1.4})[self.quality] or 1
	local spd = car:speed()
	for n, e in pairs(rig.smoke) do
		local rate = intensity > 0.05 and (8 + 70 * intensity) * q or 0
		e.Rate = rate
		e.Size = NumberSequence.new({NumberSequenceKeypoint.new(0, 2 + intensity * 2), NumberSequenceKeypoint.new(0.4, 6 + intensity * 6), NumberSequenceKeypoint.new(1, 10 + intensity * 10)})
	end
	-- Tyre marks: a short dark strip between the last and the current tyre position.
	self.markT += dt
	if self.markT > 0.04 then
		self.markT = 0
		for _, n in ipairs({"RL", "RR"}) do
			local att = rig.root:FindFirstChild("Contact_" .. n)
			if att then
				local pos = att.WorldPosition
				local last = self.lastMark[n]
				if intensity > 0.12 and spd > 3 then
					if last and (pos - last).Magnitude > 0.6 and (pos - last).Magnitude < 12 then
						local p = markPart(self)
						local mid = (pos + last) / 2
						local up = groundUp or Vector3.yAxis
						local dir = (pos - last)
						p.Size = Vector3.new(0.85, 0.04, dir.Magnitude + 0.3)
						p.CFrame = CFrame.lookAt(mid - up * 0.05, mid - up * 0.05 + dir, up)
						p.Transparency = 0.45 - 0.25 * intensity
					end
					self.lastMark[n] = pos
				else
					self.lastMark[n] = nil
				end
			end
		end
	end
end

-- Smoke for other players' cars, worked out from how their car moves.
function Effects:updateRemote(model, dt)
	local root = model.PrimaryPart
	if not root then return end
	local r = self.remote[model]
	if not r then
		r = {}
		for _, n in ipairs({"RL", "RR"}) do
			local att = root:FindFirstChild("Contact_" .. n)
			if att then r[n] = smokeEmitter(att) end
		end
		self.remote[model] = r
		model.Destroying:Connect(function() self.remote[model] = nil end)
	end
	local v = root.AssemblyLinearVelocity
	local flat = Vector3.new(v.X, 0, v.Z)
	local intensity = 0
	if flat.Magnitude > 8 then
		local look = root.CFrame.LookVector
		local ang = math.acos(math.clamp(flat.Unit:Dot(Vector3.new(look.X, 0, look.Z).Unit), -1, 1))
		intensity = math.clamp((ang - 0.2) / 0.6, 0, 1)
	end
	for _, e in pairs(r) do e.Rate = intensity > 0.05 and (10 + 50 * intensity) or 0 end
end

function Effects:setRain(amount, camCF)
	local q = ({0.4, 0.7, 1, 1.3})[self.quality] or 1
	self.rain.Rate = amount * 900 * q
	if amount > 0 and camCF then
		self.rainBox.CFrame = CFrame.new(camCF.Position + Vector3.new(0, 45, 0) + camCF.LookVector * 30)
	end
end

-- Old marks fade out slowly.
function Effects:clearMarks()
	for _, p in ipairs(self.marks) do p.Transparency = 1 end
end

return Effects
