-- Effects: soil dust and falling dirt crumbs where ants dig, and a gentle
-- wind sway for the giant grass blades near the camera.
local Debris = game:GetService("Debris")
local RunService = game:GetService("RunService")

local Effects = {}

local fxFolder: Folder
local emitterPart: Part
local dust: ParticleEmitter
local liveCrumbs = 0
local MAX_CRUMBS = 60
local rng = Random.new()

local function materialColor(mat: Enum.Material): Color3
	local ok, c = pcall(function()
		return workspace.Terrain:GetMaterialColor(mat)
	end)
	if ok and c then
		return c
	end
	return Color3.fromRGB(96, 74, 54)
end

function Effects.digBurst(pos: Vector3, mat: Enum.Material, radius: number, cam)
	if typeof(pos) ~= "Vector3" then
		return
	end
	local color = materialColor(typeof(mat) == "EnumItem" and mat or Enum.Material.Ground)
	if mat == Enum.Material.Air then
		color = Color3.fromRGB(110, 90, 70)
	end
	emitterPart.Position = pos
	dust.Color = ColorSequence.new(color:Lerp(Color3.new(1, 1, 1), 0.15), color)
	dust:Emit(math.clamp(math.floor(radius * 1.6), 4, 16))
	local n = math.min(6, MAX_CRUMBS - liveCrumbs)
	for _ = 1, n do
		local p = Instance.new("Part")
		local s = rng:NextNumber(0.3, 0.75)
		p.Shape = Enum.PartType.Ball
		p.Size = Vector3.new(s, s, s)
		p.Color = color:Lerp(Color3.new(0, 0, 0), rng:NextNumber(0, 0.25))
		p.Material = Enum.Material.Ground
		p.CanCollide = true
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.CFrame = CFrame.new(pos + Vector3.new(rng:NextNumber(-1.5, 1.5), rng:NextNumber(-0.5, 1.5), rng:NextNumber(-1.5, 1.5)))
			* CFrame.Angles(rng:NextNumber(0, 6), rng:NextNumber(0, 6), 0)
		p.AssemblyLinearVelocity = Vector3.new(rng:NextNumber(-8, 8), rng:NextNumber(4, 14), rng:NextNumber(-8, 8))
		p.Parent = fxFolder
		liveCrumbs += 1
		Debris:AddItem(p, 1.4)
		task.delay(1.4, function()
			liveCrumbs -= 1
		end)
	end
	if cam then
		local camPos = workspace.CurrentCamera.CFrame.Position
		if (camPos - pos).Magnitude < 14 then
			cam.addShake(0.012)
		end
	end
end

-- a soft dust puff where a fighter falls
function Effects.puff(pos: Vector3, size: number)
	emitterPart.Position = pos + Vector3.new(0, 1, 0)
	dust.Color = ColorSequence.new(Color3.fromRGB(150, 130, 110), Color3.fromRGB(90, 75, 60))
	dust:Emit(math.floor(8 * size))
end

-- ---------------------------------------------------------------- sound
-- Audio API: birds and breeze above ground, a low earthy hum underground,
-- and a soil-crunch loop while you dig. Crossfades as you go underground.
local SOUNDS = {
	day = { asset = "rbxassetid://9116970137", volume = 0.35 }, -- morning birds
	under = { asset = "rbxassetid://9112795463", volume = 0.22 }, -- hollow earth hum
	dig = { asset = "rbxassetid://9126272282", volume = 0.5 }, -- soil crunching
}

function Effects.startAudio(cam, isDigging)
	local ok, err = pcall(function()
		local out = Instance.new("AudioDeviceOutput")
		out.Name = "EmpireOutput"
		out.Parent = fxFolder
		local players = {}
		for key, s in SOUNDS do
			local ap = Instance.new("AudioPlayer")
			ap.Name = "Sound_" .. key
			ap.Asset = s.asset
			ap.Looping = true
			ap.Volume = 0
			ap.Parent = fxFolder
			local w = Instance.new("Wire")
			w.SourceInstance = ap
			w.TargetInstance = out
			w.Parent = ap
			players[key] = ap
			ap:Play()
		end
		local mix = { day = 0, under = 0, dig = 0 }
		RunService.RenderStepped:Connect(function(dt)
			local under = cam.isUnderground()
			local target = {
				day = under and 0 or SOUNDS.day.volume,
				under = under and SOUNDS.under.volume or 0,
				dig = isDigging() and SOUNDS.dig.volume or 0,
			}
			for key, ap in players do
				local speed = key == "dig" and 10 or 1.5
				mix[key] += (target[key] - mix[key]) * math.min(1, dt * speed)
				ap.Volume = mix[key]
			end
			if mix.dig > 0.02 then
				players.dig.PlaybackSpeed = 0.9 + math.sin(os.clock() * 3) * 0.08
			end
		end)
	end)
	if not ok then
		warn("[Empire] audio off: ", err)
	end
end

-- ---------------------------------------------------------------- grass wind
local blades = {} -- list of { lower, upper, pivot, offL, offU, phase }
local cells = {} -- spatial grid of blade indexes
local CELL = 48
local active = {}

local function cellKey(x: number, z: number): string
	return math.floor(x / CELL) .. "," .. math.floor(z / CELL)
end

local function indexGrass()
	local world = workspace:FindFirstChild("World")
	local grass = world and world:FindFirstChild("Grass")
	if not grass then
		return
	end
	blades = {}
	cells = {}
	for _, model in grass:GetChildren() do
		local ch = model:GetChildren()
		for i = 1, #ch - 1 do
			local a, b = ch[i], ch[i + 1]
			if a.ClassName == "Part" and b.ClassName == "WedgePart" then
				local pivot = a.CFrame * CFrame.new(0, -a.Size.Y / 2, 0)
				table.insert(blades, {
					lower = a,
					upper = b,
					pivot = pivot,
					offL = pivot:ToObjectSpace(a.CFrame),
					offU = pivot:ToObjectSpace(b.CFrame),
					phase = pivot.Position.X * 0.045 + pivot.Position.Z * 0.03,
					flex = 0.5 + (a.Size.Y + b.Size.Y) / 90,
				})
				local k = cellKey(pivot.Position.X, pivot.Position.Z)
				cells[k] = cells[k] or {}
				table.insert(cells[k], #blades)
			end
		end
	end
end

local function refreshActive()
	local camPos = workspace.CurrentCamera.CFrame.Position
	active = {}
	local cx, cz = math.floor(camPos.X / CELL), math.floor(camPos.Z / CELL)
	for dx = -2, 2 do
		for dz = -2, 2 do
			local list = cells[(cx + dx) .. "," .. (cz + dz)]
			if list then
				for _, i in list do
					local b = blades[i]
					if b.lower.Parent and b.upper.Parent then
						table.insert(active, b)
					end
				end
			end
		end
	end
end

function Effects.start(cam)
	fxFolder = Instance.new("Folder")
	fxFolder.Name = "ClientFX"
	fxFolder.Parent = workspace
	emitterPart = Instance.new("Part")
	emitterPart.Name = "DustEmitter"
	emitterPart.Anchored = true
	emitterPart.CanCollide = false
	emitterPart.CanQuery = false
	emitterPart.Transparency = 1
	emitterPart.Size = Vector3.new(2, 2, 2)
	emitterPart.Parent = fxFolder
	dust = Instance.new("ParticleEmitter")
	dust.Texture = "rbxasset://textures/particles/smoke_main.dds"
	dust.Rate = 0
	dust.Lifetime = NumberRange.new(0.8, 1.6)
	dust.Speed = NumberRange.new(2, 7)
	dust.SpreadAngle = Vector2.new(180, 180)
	dust.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.8), NumberSequenceKeypoint.new(1, 3.2) })
	dust.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.45), NumberSequenceKeypoint.new(1, 1) })
	dust.Drag = 3
	dust.Acceleration = Vector3.new(0, -2, 0)
	dust.LightInfluence = 1
	dust.Rotation = NumberRange.new(0, 360)
	dust.RotSpeed = NumberRange.new(-40, 40)
	dust.Parent = emitterPart

	-- grass wind sway
	task.spawn(function()
		task.wait(3)
		indexGrass()
		local n = 0
		while true do
			refreshActive()
			task.wait(0.6)
			n += 1
			if #blades == 0 or n % 20 == 0 then
				indexGrass() -- streaming brings new blades in as the queen travels
			end
		end
	end)
	local t = 0
	RunService.RenderStepped:Connect(function(dt)
		if cam.isUnderground() or #active == 0 then
			return
		end
		t += dt
		local gust = 0.5 + 0.5 * math.sin(t * 0.35) * math.sin(t * 0.13 + 1)
		local parts, cfs = {}, {}
		for _, b in active do
			local sway = (math.sin(t * 1.6 + b.phase) * 0.025 + gust * 0.03) * b.flex
			local rot = b.pivot * CFrame.Angles(sway * 0.6, 0, sway)
			table.insert(parts, b.lower)
			table.insert(cfs, rot * b.offL)
			table.insert(parts, b.upper)
			table.insert(cfs, rot * b.offU * CFrame.Angles(0, 0, sway * 0.8))
		end
		workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end)
end

return Effects
