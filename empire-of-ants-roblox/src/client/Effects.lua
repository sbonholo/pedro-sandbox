-- Effects: soil dust and falling dirt crumbs where ants dig, a gentle wind
-- sway for the giant grass blades near the camera, sparkles for underground
-- discoveries, and the weather (rain, storms with thunder and lightning,
-- wind, heat, cold and fog) read from the server's workspace attributes.
local Debris = game:GetService("Debris")
local RunService = game:GetService("RunService")

local Effects = {}

local fxFolder: Folder
local emitterPart: Part
local dust: ParticleEmitter
local liveCrumbs = 0
local MAX_CRUMBS = 60
local rng = Random.new()
local windMul = 1 -- grass sways harder in wind and storms
local Settings = require(script.Parent:WaitForChild("Settings"))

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
	-- forest water sounds follow the volume setting
	task.spawn(function()
		while true do
			local w = workspace:FindFirstChild("World")
			local water = w and w:FindFirstChild("Forest") and w.Forest:FindFirstChild("Water")
			if water then
				for _, snd in water:GetDescendants() do
					if snd:IsA("Sound") then
						snd.Volume = (snd:GetAttribute("BaseVolume") or 0.5) * Settings.volume
					end
				end
			end
			task.wait(1.5)
		end
	end)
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
				ap.Volume = mix[key] * Settings.volume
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
	local reach = Settings.gfx().GrassSway -- 0 = no sway (Low graphics)
	if reach <= 0 then
		return
	end
	for dx = -reach, reach do
		for dz = -reach, reach do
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
		local gust = (0.5 + 0.5 * math.sin(t * 0.35) * math.sin(t * 0.13 + 1)) * windMul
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

-- ---------------------------------------------------------------- discoveries
function Effects.sparkle(pos: Vector3)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.Transparency = 1
	p.Size = Vector3.new(4, 4, 4)
	p.Position = pos
	local e = Instance.new("ParticleEmitter")
	e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	e.Rate = 0
	e.Lifetime = NumberRange.new(0.8, 1.6)
	e.Speed = NumberRange.new(3, 9)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.6), NumberSequenceKeypoint.new(1, 0) })
	e.Color = ColorSequence.new(Color3.fromRGB(255, 236, 170), Color3.fromRGB(255, 200, 110))
	e.LightEmission = 0.6
	e.Drag = 2
	e.Parent = p
	p.Parent = fxFolder
	e:Emit(40)
	local s = Instance.new("Sound")
	s.SoundId = "rbxassetid://4612374393"
	s.Volume = 0.6 * Settings.volume
	s.Parent = p
	s:Play()
	Debris:AddItem(p, 3)
end

-- ---------------------------------------------------------------- weather
local LOOK = {
	-- atmosphere density, haze, sky brightness, cloud cover, color tint, rain rate
	-- (forest: a soft green haze between the trunks)
	Clear = { 0.36, 1.9, 2.9, 0.45, Color3.fromRGB(248, 252, 234), 0 },
	Rain = { 0.45, 2.8, 2.0, 0.85, Color3.fromRGB(226, 238, 232), 700 },
	Storm = { 0.52, 3.3, 1.4, 0.95, Color3.fromRGB(210, 224, 226), 1500 },
	Wind = { 0.38, 2.3, 2.6, 0.65, Color3.fromRGB(246, 250, 236), 0 },
	Heat = { 0.32, 2.4, 3.3, 0.2, Color3.fromRGB(255, 240, 210), 0 },
	Cold = { 0.4, 2.0, 2.3, 0.6, Color3.fromRGB(224, 236, 250), 0 },
	Fog = { 0.7, 4.6, 2.2, 0.75, Color3.fromRGB(230, 240, 232), 0 },
}

function Effects.startWeather(cam)
	local Lighting = game:GetService("Lighting")
	local ok, err = pcall(function()
		local atm = Lighting:FindFirstChildOfClass("Atmosphere")
		local grade = Lighting:FindFirstChild("ColorGrade")
		local clouds = workspace.Terrain:FindFirstChildOfClass("Clouds")
		if not clouds then
			clouds = Instance.new("Clouds")
			clouds.Parent = workspace.Terrain
		end
		local flash = Instance.new("ColorCorrectionEffect")
		flash.Name = "Lightning"
		flash.Parent = Lighting

		-- rain: a pool of thin falling streaks around the camera, moved in one
		-- batch every frame (works on every graphics setting, off underground)
		local MAX_DROPS = 260
		local rainFolder = Instance.new("Folder")
		rainFolder.Name = "Rain"
		rainFolder.Parent = fxFolder
		local drops, dropPos = {}, {}
		local HIDE = CFrame.new(0, -5000, 0)
		for i = 1, MAX_DROPS do
			local d = Instance.new("Part")
			d.Anchored = true
			d.CanCollide = false
			d.CanQuery = false
			d.CanTouch = false
			d.CastShadow = false
			d.Material = Enum.Material.Glass
			d.Color = Color3.fromRGB(196, 210, 226)
			d.Transparency = 0.45
			d.Size = Vector3.new(0.09, 2.8, 0.09)
			d.CFrame = HIDE
			d.Parent = rainFolder
			drops[i] = d
			dropPos[i] = nil
		end
		local dropCF = table.create(MAX_DROPS, HIDE)

		-- rain and thunder sounds
		local rainSound = Instance.new("Sound")
		rainSound.SoundId = "rbxassetid://9112856553"
		rainSound.Looped = true
		rainSound.Volume = 0
		rainSound.Parent = fxFolder
		rainSound:Play()
		local thunder = Instance.new("Sound")
		thunder.SoundId = "rbxassetid://9113169432"
		thunder.Volume = 0.8
		thunder.Parent = fxFolder

		local cur = { 0.36, 1.9, 2.9, 0.45, Color3.fromRGB(248, 252, 234) }
		local rainShown = false
		local nextBolt = os.clock() + 10
		RunService.RenderStepped:Connect(function(dt)
			local kind = workspace:GetAttribute("Weather") or "Clear"
			local look = LOOK[kind] or LOOK.Clear
			local under = cam.isUnderground()
			local k = math.min(1, dt * 0.6)
			for i = 1, 4 do
				cur[i] += (look[i] - cur[i]) * k
			end
			cur[5] = cur[5]:Lerp(look[5], k)
			if atm then
				atm.Density = cur[1]
				atm.Haze = cur[2]
			end
			Lighting.Brightness = cur[3]
			clouds.Cover = cur[4]
			clouds.Density = 0.4 + cur[4] * 0.4
			if grade then
				grade.TintColor = cur[5]
			end
			windMul = (kind == "Wind" or kind == "Storm") and 2.6 or 1
			local camPos = workspace.CurrentCamera.CFrame.Position
			local want = under and 0 or math.floor(look[6] / 1500 * MAX_DROPS * Settings.gfx().Rain)
			local moveRain = want > 0 or rainShown
			rainShown = want > 0
			local slant = kind == "Storm" and 0.25 or 0.08
			local dir = Vector3.new(slant * 70, -70, slant * 20)
			local fall = dir * dt
			local turn = CFrame.lookAt(Vector3.zero, dir.Unit) * CFrame.Angles(math.rad(90), 0, 0)
			for i = 1, moveRain and MAX_DROPS or 0 do
				local p = dropPos[i]
				if i > want then
					if p then
						dropPos[i] = nil
						dropCF[i] = HIDE
					end
				else
					if not p or p.Y < camPos.Y - 25 or math.abs(p.X - camPos.X) > 70 or math.abs(p.Z - camPos.Z) > 70 then
						p = camPos + Vector3.new(rng:NextNumber(-60, 60), rng:NextNumber(15, 55), rng:NextNumber(-60, 60))
					else
						p += fall
					end
					dropPos[i] = p
					dropCF[i] = turn + p
				end
			end
			if moveRain then
				workspace:BulkMoveTo(drops, dropCF, Enum.BulkMoveMode.FireCFrameChanged)
			end
			local wantVol = look[6] > 0 and (under and 0.08 or (kind == "Storm" and 0.55 or 0.35)) or 0
			wantVol *= Settings.volume
			rainSound.Volume += (wantVol - rainSound.Volume) * math.min(1, dt * 1.5)
			-- lightning and thunder in a storm
			if kind == "Storm" and os.clock() > nextBolt then
				nextBolt = os.clock() + rng:NextNumber(7, 18)
				if not under then
					flash.Brightness = 0.55
				end
				task.delay(rng:NextNumber(0.4, 1.6), function()
					thunder.Volume = (under and 0.3 or 0.8) * Settings.volume
					thunder.PlaybackSpeed = rng:NextNumber(0.8, 1)
					thunder:Play()
				end)
			end
			flash.Brightness = math.max(0, flash.Brightness - dt * 3)
		end)
	end)
	if not ok then
		warn("[Empire] weather fx off: ", err)
	end
end

return Effects
