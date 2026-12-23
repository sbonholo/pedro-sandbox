-- SLIPSTREAM: APEX DRIFT (Roblox) — the player's side: menus, garage, driving, camera, effects, sound,
-- weather and time of day, and the six game modes. The car's physics runs here at a fixed 120 Hz (CarSim),
-- and the car part the server made follows it, so other players see the car move.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local StarterGui = game:GetService("StarterGui")

local player = Players.LocalPlayer
local Shared = ReplicatedStorage:WaitForChild("Slipstream")
local Config = require(Shared:WaitForChild("Config"))
local CarSim = require(Shared:WaitForChild("CarSim"))
local DriftScore = require(Shared:WaitForChild("DriftScore"))
local CarBuilder = require(Shared:WaitForChild("CarBuilder"))
local MapData = require(Shared:WaitForChild("MapData"))
local ClientMods = Shared:WaitForChild("Client")
local UI = require(ClientMods:WaitForChild("UI"))
local Effects = require(ClientMods:WaitForChild("Effects"))
local Audio = require(ClientMods:WaitForChild("Audio"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local Maps = workspace:WaitForChild("Maps")
local CarsFolder = workspace:WaitForChild("Cars")

local S = Config.S
local DT = CarSim.DT
local camera = workspace.CurrentCamera
local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
local C = UI.C

pcall(function() StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList, false) end)
pcall(function() StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false) end)

local function clamp(x, a, b) if x < a then return a elseif x > b then return b end return x end
local function lerp(a, b, t) return a + (b - a) * t end
local function lerpAngle(a, b, t) return a + ((b - a + math.pi) % (2 * math.pi) - math.pi) * t end
local function comma(n)
	local s = tostring(math.floor(n + 0.5))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	return (out:gsub("^,", ""))
end
local function fmtTime(t)
	if not t or t ~= t or t == math.huge then return "-:--.---" end
	local m = math.floor(t / 60)
	return string.format("%d:%06.3f", m, t - m * 60)
end

-- =========================================================================================
-- Profile and settings
-- =========================================================================================
local profile
do
	local ok, res = pcall(function() return Remotes.GetProfile:InvokeServer() end)
	profile = (ok and type(res) == "table") and res or {cash = 0, xp = 0, owned = {kitsune = true}, selected = "kitsune", custom = {}, settings = table.clone(Config.DefaultSettings), records = {}, achievements = {}, stats = {}}
end
local settings = profile.settings
for k, v in pairs(Config.DefaultSettings) do if settings[k] == nil then settings[k] = v end end
local settingsDirty = 0
local function settingsChanged() settingsDirty = 1.5 end
local function level() return Config.levelFromXP(profile.xp) end
local function customOf(carId) return Config.cleanCustom(carId, profile.custom[carId]) end

-- =========================================================================================
-- Screens, sound, effects
-- =========================================================================================
local ui = UI.build(player:WaitForChild("PlayerGui"), touch)
local audio = Audio.new()
UI.onClick = function() audio:play("ui", 0.4, 1.2) end
local fxFolder = Instance.new("Folder")
fxFolder.Name = "SlipstreamLocal"
fxFolder.Parent = workspace
local fx = Effects.new(fxFolder)

-- =========================================================================================
-- Environment: time of day, weather, post effects
-- =========================================================================================
local function ensure(class, name, parent)
	local o = parent:FindFirstChild(name)
	if not o then
		o = Instance.new(class)
		o.Name = name
		o.Parent = parent
	end
	return o
end
local atmos = ensure("Atmosphere", "Atmosphere", Lighting)
local sky = ensure("Sky", "Sky", Lighting)
sky.StarCount = 3000
local bloom = ensure("BloomEffect", "Bloom", Lighting)
local grade = ensure("ColorCorrectionEffect", "Grade", Lighting)
local rays = ensure("SunRaysEffect", "SunRays", Lighting)
local dof = ensure("DepthOfFieldEffect", "DOF", Lighting)
local speedBlur = ensure("BlurEffect", "SpeedBlur", Lighting)
local clouds = ensure("Clouds", "Clouds", workspace.Terrain)
bloom.Intensity, bloom.Size, bloom.Threshold = 0.8, 28, 1.6
rays.Intensity, rays.Spread = 0.06, 0.7
dof.FarIntensity, dof.FocusDistance, dof.InFocusRadius, dof.NearIntensity = 0.12, 60, 120, 0
speedBlur.Size = 0

local mapLights = {}
for _, m in ipairs(Maps:GetChildren()) do
	for _, d in ipairs(m:GetDescendants()) do
		if d:IsA("SpotLight") or d:IsA("PointLight") then table.insert(mapLights, d) end
	end
end
local wetParts, wetOn = nil, false
local env = {rain = 0, night = false, grip = 1}

local function applyEnvironment(seconds)
	local t = Config.Times[settings.time] or Config.Times[1]
	local w = Config.Weathers[settings.weather] or Config.Weathers[1]
	local info = TweenInfo.new(seconds or 0.01, Enum.EasingStyle.Sine)
	local night = t.name == "Night"
	local dim = night or t.name == "Sunset"
	local overcast = w.clouds > 0.7
	local bright = t.brightness * (overcast and 0.6 or 1)
	TweenService:Create(Lighting, info, {ClockTime = t.clock, Brightness = bright, Ambient = t.ambient, OutdoorAmbient = t.outdoor,
		ExposureCompensation = t.exposure, FogEnd = 100000}):Play()
	TweenService:Create(atmos, info, {Density = 0.28 + w.fog * 0.45, Haze = (night and 0.4 or 1.2) + w.fog * 2.5, Glare = night and 0 or 0.4,
		Offset = 0.15, Color = night and Color3.fromRGB(70, 80, 120) or (t.name == "Day" and Color3.fromRGB(200, 215, 235) or Color3.fromRGB(240, 170, 130)),
		Decay = night and Color3.fromRGB(30, 30, 60) or Color3.fromRGB(110, 120, 140)}):Play()
	TweenService:Create(clouds, info, {Cover = w.clouds, Density = 0.4 + w.clouds * 0.4,
		Color = night and Color3.fromRGB(40, 44, 60) or Color3.fromRGB(245, 245, 250)}):Play()
	TweenService:Create(grade, info, {TintColor = t.tint, Saturation = night and 0.05 or 0.12, Contrast = 0.12, Brightness = 0}):Play()
	sky.CelestialBodiesShown = not overcast
	env.night = dim or w.fog > 0.5 or w.rain > 0
	env.rain = w.rain
	env.grip = w.grip
	for _, l in ipairs(mapLights) do l.Enabled = dim or w.rain > 0 or w.fog > 0.5 end
	-- Wet roads shine.
	local wet = w.rain > 0
	if wet ~= wetOn then
		wetOn = wet
		if not wetParts then
			wetParts = {}
			for _, m in ipairs(Maps:GetChildren()) do
				local g = m:FindFirstChild("Ground")
				if g then
					for _, p in ipairs(g:GetDescendants()) do
						if p:IsA("BasePart") then table.insert(wetParts, {p, p.Reflectance, p.Color}) end
					end
				end
			end
		end
		for _, e in ipairs(wetParts) do
			e[1].Reflectance = wet and math.max(e[2], 0.18) or e[2]
			e[1].Color = wet and e[3]:Lerp(Color3.new(0, 0, 0), 0.25) or e[3]
		end
	end
end

local function applySettings()
	local q = settings.quality
	fx:setQuality(q)
	Lighting.GlobalShadows = q >= 2
	local effectsOn = settings.effects == 1
	bloom.Enabled = q >= 2
	rays.Enabled = q >= 3 and effectsOn
	dof.Enabled = q >= 3 and effectsOn
	speedBlur.Enabled = effectsOn
	audio:setVolumes(settings.master, settings.music)
	applyEnvironment(1.5)
end

-- =========================================================================================
-- Input
-- =========================================================================================
local K = Enum.KeyCode
local keys = {}
local pad = {x = 0, r2 = 0, l2 = 0}
local actions = {} -- one-shot presses: camera, reset, pause
UserInputService.InputBegan:Connect(function(io, processed)
	if UserInputService:GetFocusedTextBox() then return end
	keys[io.KeyCode] = true
	local k = io.KeyCode
	if k == K.C or k == K.ButtonY then actions.camera = true end
	if k == K.R or k == K.DPadUp then actions.reset = true end
	if k == K.P or k == K.ButtonStart or (k == K.Escape and false) then actions.pause = true end
end)
UserInputService.InputEnded:Connect(function(io) keys[io.KeyCode] = nil end)
UserInputService.InputChanged:Connect(function(io)
	if io.KeyCode == K.Thumbstick1 then pad.x = math.abs(io.Position.X) > 0.12 and io.Position.X or 0 end
	if io.KeyCode == K.ButtonR2 then pad.r2 = io.Position.Z end
	if io.KeyCode == K.ButtonL2 then pad.l2 = io.Position.Z end
end)

local kbSteer = 0
local function readInput(dt)
	local target = 0
	if keys[K.A] or keys[K.Left] then target -= 1 end
	if keys[K.D] or keys[K.Right] then target += 1 end
	local sens = settings.steerSens
	local rate = (target ~= 0 and (target * kbSteer >= 0 and 3.2 or 7) or 6) * sens
	if kbSteer < target then kbSteer = math.min(target, kbSteer + rate * dt) else kbSteer = math.max(target, kbSteer - rate * dt) end
	local steer = clamp(kbSteer + pad.x * sens + (ui.touchSteer or 0), -1, 1)
	local held = ui.touchHeld
	local handKey = settings.handbrakeKey == 2 and K.LeftShift or K.Space
	local kickKey = settings.handbrakeKey == 2 and K.Space or K.LeftShift
	local throttle = (keys[K.W] or keys[K.Up] or held.gas) and 1 or pad.r2
	local brake = (keys[K.S] or keys[K.Down] or held.brake) and 1 or pad.l2
	local hand = (keys[handKey] or keys[K.ButtonX] or held.hand) and 1 or 0
	local kick = (keys[kickKey] or keys[K.E] or keys[K.ButtonB] or held.kick) and true or false
	return {throttle = throttle, brake = brake, steer = steer, hand = hand, kick = kick}
end
local NO_INPUT = {throttle = 0, brake = 1, steer = 0, hand = 0, kick = false}

-- =========================================================================================
-- Car rigs (the parts of a car model that move: wheels, lights)
-- =========================================================================================
local function makeRig(model, anchored)
	local root = model.PrimaryPart or model:WaitForChild("Root", 5)
	local rig = {model = model, root = root, wheels = {}, heads = {}, tails = {}, carId = model:GetAttribute("CarId")}
	for _, d in ipairs(root:GetChildren()) do
		if d:IsA("Motor6D") and d.Name:sub(1, 6) == "Wheel_" then
			local n = d.Name:sub(7)
			rig.wheels[n] = {motor = d, front = n:sub(1, 1) == "F"}
		end
	end
	for _, d in ipairs(model:GetChildren()) do
		if d.Name == "Headlight" then table.insert(rig.heads, d) end
		if d.Name == "Taillight" then table.insert(rig.tails, d) end
		if d.Name == "Reverse" then rig.reverse = d end
	end
	return rig
end

local function updateRigVisual(rig, spinF, spinR, steer, braking, reversing, headsOn)
	for _, w in pairs(rig.wheels) do
		local spin = w.front and -spinF or -spinR
		w.motor.Transform = CFrame.Angles(0, w.front and steer or 0, 0) * CFrame.Angles(spin, 0, 0)
	end
	for _, t in ipairs(rig.tails) do
		t.Color = braking and Color3.fromRGB(255, 40, 40) or Color3.fromRGB(150, 10, 15)
		local g = t:FindFirstChild("Glow")
		if g then g.Brightness = braking and 3 or (headsOn and 0.8 or 0.2) end
	end
	if rig.reverse then
		rig.reverse.Material = reversing and Enum.Material.Neon or Enum.Material.SmoothPlastic
		rig.reverse.Color = reversing and Color3.fromRGB(255, 255, 255) or Color3.fromRGB(200, 200, 200)
	end
	for _, h in ipairs(rig.heads) do
		local b = h:FindFirstChild("Beam")
		if b then b.Brightness = headsOn and 3.5 or 0 end
	end
end

-- =========================================================================================
-- Game state
-- =========================================================================================
local G = {state = "boot", screen = "title", camMode = settings.camera, carIndex = 1, garageCustom = nil}
local run = nil      -- the current run (driving)
local sim, score, rig, world
local preview = nil  -- the car on show in menus and in the garage

local CAMS = {"Chase", "Drift", "Close", "Wide", "Hood"}

-- The world as the physics sees it: ground height and walls, by raycasts against one map.
local function makeWorld(mapId)
	local m = Maps:FindFirstChild(mapId)
	local gp = RaycastParams.new()
	gp.FilterType = Enum.RaycastFilterType.Include
	gp.FilterDescendantsInstances = {m.Ground}
	local wp = RaycastParams.new()
	wp.FilterType = Enum.RaycastFilterType.Include
	wp.FilterDescendantsInstances = {m.Walls}
	local w = {gp = gp, wp = wp, map = m}
	function w.ground(x, z, y)
		local hit = workspace:Raycast(Vector3.new(x * S, y * S + 14, z * S), Vector3.new(0, -46, 0), gp)
		if hit then return hit.Position.Y / S, hit.Normal.X, hit.Normal.Y, hit.Normal.Z end
		return nil
	end
	function w.cast(x, z, dx, dz, len)
		local origin = Vector3.new(x * S, (sim and sim.y or 0) * S + 1.4, z * S)
		local hit = workspace:Raycast(origin, Vector3.new(dx, 0, dz) * (len * S), wp)
		if hit then return (hit.Position - origin).Magnitude / S, hit.Normal.X, hit.Normal.Z end
		return nil
	end
	return w
end

-- Which drift zone (if any) the point is in.
local function zoneAt(mapInfo, x, z)
	for i, zn in ipairs(mapInfo.zones or {}) do
		local dx, dz = x - zn.x, z - zn.z
		local along = dx * zn.fx + dz * zn.fz
		local lat = dx * zn.fz - dz * zn.fx
		if math.abs(along) <= zn.hz and math.abs(lat) <= zn.hx then return i end
	end
	return nil
end

-- =========================================================================================
-- Menu preview car and cameras
-- =========================================================================================
local function placePreview(where)
	if preview then preview:Destroy() preview = nil end
	local carId = Config.Cars[G.carIndex].id
	local custom = G.screen == "garage" and G.garageCustom or customOf(carId)
	preview = CarBuilder.build(carId, custom, true)
	preview.Name = "Preview"
	if where == "garage" then
		local tt = MapData.garage.turntable
		preview:PivotTo(CFrame.new(tt.x, tt.y, tt.z) * CFrame.Angles(0, G.turn or 0, 0))
	else
		local sp = MapData.circuit.spawn
		preview:PivotTo(CFrame.new(sp.x, sp.y, sp.z) * CFrame.Angles(0, sp.h + math.pi, 0))
	end
	preview.Parent = fxFolder
	local r = makeRig(preview, true)
	updateRigVisual(r, 0, 0, 0.2, false, false, env.night)
end

local orbit = {yaw = 0.6, pitch = 0.18, dist = 30, drag = nil}
local function menuCamera(dt, t)
	camera.CameraType = Enum.CameraType.Scriptable
	if not preview then return end
	local c = preview:GetPivot().Position
	if G.screen == "garage" then
		G.turn = (G.turn or 0) + dt * 0.25
		preview:PivotTo(CFrame.new(c) * CFrame.Angles(0, G.turn, 0))
		local eye = c + Vector3.new(math.sin(orbit.yaw) * orbit.dist, 4 + orbit.pitch * 30, math.cos(orbit.yaw) * orbit.dist)
		camera.CFrame = CFrame.lookAt(eye, c + Vector3.new(0, 2.5, 0))
		camera.FieldOfView = 50
	else
		local a = t * 0.08
		local eye = c + Vector3.new(math.sin(a) * 34, 7 + math.sin(t * 0.21) * 2, math.cos(a) * 34)
		camera.CFrame = CFrame.lookAt(eye, c + Vector3.new(0, 2.5, 0))
		camera.FieldOfView = 55
	end
end
UserInputService.InputBegan:Connect(function(io, processed)
	if G.screen == "garage" and not processed and (io.UserInputType == Enum.UserInputType.MouseButton1 or io.UserInputType == Enum.UserInputType.Touch) then
		orbit.drag = io.Position
	end
end)
UserInputService.InputChanged:Connect(function(io)
	if orbit.drag and (io.UserInputType == Enum.UserInputType.MouseMovement or io.UserInputType == Enum.UserInputType.Touch) then
		local d = io.Position - orbit.drag
		orbit.drag = io.Position
		orbit.yaw -= d.X * 0.008
		orbit.pitch = clamp(orbit.pitch + d.Y * 0.004, 0, 0.8)
	end
	if G.screen == "garage" and io.UserInputType == Enum.UserInputType.MouseWheel then
		orbit.dist = clamp(orbit.dist - io.Position.Z * 3, 18, 50)
	end
end)
UserInputService.InputEnded:Connect(function(io)
	if io.UserInputType == Enum.UserInputType.MouseButton1 or io.UserInputType == Enum.UserInputType.Touch then orbit.drag = nil end
end)

-- =========================================================================================
-- Screens
-- =========================================================================================
local refreshTitle, openGarage, openSettings, openProfile, openModes, openMaps, startRun, endRun, toTitle, showResults, startTutorial

function refreshTitle()
	local lv = level()
	local base, nextXP = Config.xpForLevel(lv), Config.xpForLevel(lv + 1)
	ui.titleLevel.Text = "LEVEL " .. lv
	ui.titleCash.Text = "$" .. comma(profile.cash)
	ui.titleXP.Size = UDim2.fromScale(clamp((profile.xp - base) / math.max(1, nextXP - base), 0, 1), 1)
	local car = Config.car(profile.selected)
	ui.titleCar.Text = "CAR: " .. car.name:upper() .. "  |  " .. Config.Times[settings.time].name:upper() .. ", " .. Config.Weathers[settings.weather].name:upper()
end

function toTitle()
	G.screen = "title"
	G.state = "menu"
	for i, c in ipairs(Config.Cars) do if c.id == profile.selected then G.carIndex = i end end
	placePreview("circuit")
	refreshTitle()
	ui.show("title")
end

ui.onTitle = function(n)
	if n == "PLAY" then openModes()
	elseif n == "GARAGE" then openGarage()
	elseif n == "PROFILE" then openProfile()
	elseif n == "SETTINGS" then openSettings("title") end
end

ui.onBack = function()
	if G.screen == "maps" then openModes()
	elseif G.screen == "settings" and G.settingsReturn == "pause" then
		G.screen = "pause"
		ui.show("hud", "pause")
	else toTitle() end
end

-- ----- Modes and maps -----
function openModes()
	G.screen = "modes"
	for _, c in ipairs(ui.modeGrid:GetChildren()) do if c:IsA("TextButton") then c:Destroy() end end
	for i, m in ipairs(Config.Modes) do
		local card = UI.card(ui.modeGrid, m.name:upper(), m.blurb, function()
			G.mode = m.id
			openMaps()
		end, false, i)
		if i == 1 then G.firstMode = card end -- the tutorial points at it
	end
	ui.show("modes")
end

function openMaps()
	G.screen = "maps"
	local mode = Config.mode(G.mode)
	ui.mapsTitle.Text = mode.name:upper() .. ": SELECT TRACK"
	ui.mapsCar.Text = "Car: " .. Config.car(profile.selected).name .. "   (change it in the Garage)"
	for _, c in ipairs(ui.mapGrid:GetChildren()) do if c:IsA("TextButton") then c:Destroy() end end
	for i, id in ipairs(mode.maps) do
		local m = Config.map(id)
		local locked = level() < m.level
		local body = m.blurb
		local rec
		if G.mode == "challenge" or G.mode == "competition" then rec = profile.records[G.mode .. "_" .. id] and ("Best: " .. comma(profile.records[G.mode .. "_" .. id])) end
		if G.mode == "timeattack" then rec = profile.records["ta_" .. id] and ("Best: " .. fmtTime(profile.records["ta_" .. id])) end
		if locked then body = "LOCKED: reach level " .. m.level .. ".\n" .. body elseif rec then body = rec .. "\n" .. body end
		local card = UI.card(ui.mapGrid, m.name:upper(), body, function()
			if locked then ui.toast("Reach level " .. m.level .. " to drive " .. m.name .. ".", C.bad) return end
			task.spawn(startRun, G.mode, id)
		end, locked, i)
		if i == 1 then G.firstMap = card end
	end
	ui.show("maps")
end

-- ----- Garage -----
local refreshGarage
local garageRebuild = 0
local garageSave = 0
function refreshGarage(rebuildList)
	local car = Config.Cars[G.carIndex]
	local owned = profile.owned[car.id]
	ui.gName.Text = car.name:upper()
	ui.gClass.Text = car.class:upper()
	ui.gBlurb.Text = car.blurb
	for _, c in ipairs(ui.gStats:GetChildren()) do if c:IsA("Frame") then c:Destroy() end end
	UI.bar(ui.gStats, "POWER  " .. car.tune.hp .. " hp", car.tune.hp / 700, C.accent, 1)
	UI.bar(ui.gStats, "WEIGHT  " .. car.spec.mass .. " kg", car.spec.mass / 1800, C.blue, 2)
	UI.bar(ui.gStats, "GRIP", 0.25 + car.tune.grip * 0.75, C.good, 3)
	UI.bar(ui.gStats, "STEERING", 0.25 + car.tune.steer * 0.75, C.accent2, 4)
	local locked = level() < car.level
	if owned then
		ui.gPrice.Text = "OWNED"
		ui.gAction.Text = profile.selected == car.id and "SELECTED" or "SELECT"
	elseif locked then
		ui.gPrice.Text = "$" .. comma(car.price) .. "  -  LEVEL " .. car.level
		ui.gAction.Text = "LOCKED"
	else
		ui.gPrice.Text = "$" .. comma(car.price)
		ui.gAction.Text = "BUY"
	end
	ui.gCash.Text = "You have $" .. comma(profile.cash) .. "   Level " .. level()
	if rebuildList then
		for _, c in ipairs(ui.gCustom:GetChildren()) do if c:IsA("Frame") then c:Destroy() end end
		for i, o in ipairs(Config.CustomOptions) do
			UI.stepper(ui.gCustom, o.label, function()
				local v = G.garageCustom[o.key]
				if o.count then return "#" .. v end
				local e = o.list[v]
				return type(e) == "table" and e[1] or tostring(e)
			end, function(d)
				local n = o.count or #o.list
				local v = G.garageCustom[o.key]
				if o.count then v = (v + d) % n else v = ((v - 1 + d) % n) + 1 end
				G.garageCustom[o.key] = v
				garageRebuild = 0.12
				if profile.owned[car.id] then garageSave = 1 end
			end, i)
		end
	end
end

function openGarage()
	G.screen = "garage"
	for i, c in ipairs(Config.Cars) do if c.id == profile.selected then G.carIndex = i end end
	G.garageCustom = customOf(Config.Cars[G.carIndex].id)
	placePreview("garage")
	refreshGarage(true)
	ui.show("garage")
end

ui.onGarage = function(what)
	if what == "prev" or what == "next" then
		G.carIndex = ((G.carIndex - 1 + (what == "next" and 1 or -1)) % #Config.Cars) + 1
		G.garageCustom = customOf(Config.Cars[G.carIndex].id)
		placePreview("garage")
		refreshGarage(true)
	elseif what == "action" then
		local car = Config.Cars[G.carIndex]
		if profile.owned[car.id] then
			profile.selected = car.id
			profile.custom[car.id] = G.garageCustom
			Remotes.SaveCustom:FireServer(car.id, G.garageCustom)
			ui.toast(car.name .. " selected.", C.good)
		else
			local ok, res = pcall(function() return Remotes.BuyCar:InvokeServer(car.id) end)
			if ok and res then
				ui.toast(res.msg, res.ok and C.good or C.bad)
				if res.profile then profile = res.profile settings = profile.settings end
				for _, a in ipairs(res.achievements or {}) do ui.toast("ACHIEVEMENT: " .. a, C.accent2) end
				if res.ok then
					profile.custom[car.id] = G.garageCustom
					Remotes.SaveCustom:FireServer(car.id, G.garageCustom)
				end
			end
		end
		refreshGarage(false)
	end
end

-- ----- Settings -----
local SETTINGS_UI = {
	{"quality", "Graphics quality", {"Low", "Medium", "High", "Ultra"}},
	{"master", "Master volume", "pct"},
	{"music", "Music volume", "pct"},
	{"steerSens", "Steering sensitivity", "sens"},
	{"camShake", "Camera shake", "shake"},
	{"effects", "Screen effects (blur, rays)", {"Off", "On"}, 0},
	{"assist", "Drift assist", {"Off", "On"}, 0},
	{"units", "Speed units", {"km/h", "mph"}},
	{"camera", "Default camera", CAMS},
	{"handbrakeKey", "Handbrake key", {"Space (Shift = clutch)", "Shift (Space = clutch)"}},
	{"time", "Time of day", (function() local t = {} for i, v in ipairs(Config.Times) do t[i] = v.name end return t end)()},
	{"weather", "Weather", (function() local t = {} for i, v in ipairs(Config.Weathers) do t[i] = v.name end return t end)()},
	{"dynamic", "Changing time and weather", {"Off", "On"}, 0},
}
local settingsBuilt = false
function openSettings(from)
	G.settingsReturn = from
	G.screen = "settings"
	if not settingsBuilt then
		settingsBuilt = true
		for i, s in ipairs(SETTINGS_UI) do
			local key, label, kind, zero = s[1], s[2], s[3], s[4]
			UI.stepper(ui.settingsList, label, function()
				local v = settings[key]
				if kind == "pct" then return math.floor(v * 100 + 0.5) .. "%" end
				if kind == "sens" or kind == "shake" then return string.format("%.2fx", v) end
				return kind[(zero and v + 1) or v] or "?"
			end, function(d)
				local v = settings[key]
				if kind == "pct" then v = clamp(math.floor(v * 10 + 0.5) / 10 + d * 0.1, 0, 1)
				elseif kind == "sens" then v = clamp(v + d * 0.25, 0.5, 2)
				elseif kind == "shake" then v = clamp(v + d * 0.25, 0, 1.5)
				elseif zero then v = (v + d) % #kind
				else v = ((v - 1 + d) % #kind) + 1 end
				settings[key] = v
				if key == "camera" then G.camMode = v end
				if key == "assist" and sim then sim.assist = v end
				applySettings()
				settingsChanged()
			end, i)
		end
		UI.button(ui.settingsList, "PLAY THE TUTORIAL", function()
			ui.onBack()
			startTutorial()
		end, {LayoutOrder = 100})
	end
	if from == "pause" then ui.show("hud", "settings") else ui.show("settings") end
end

-- ----- Profile -----
function openProfile()
	G.screen = "profile"
	local L = ui.profileList
	for _, c in ipairs(L:GetChildren()) do if not c:IsA("UIListLayout") then c:Destroy() end end
	local o = 0
	local function line(t, size, color, font)
		o += 1
		return UI.text(L, t, size or 15, {LayoutOrder = o, TextColor3 = color or C.text, Font = font or UI.F.med})
	end
	local lv = level()
	line(player.DisplayName .. "  -  LEVEL " .. lv, 22, C.text, UI.F.black)
	line(comma(profile.xp - Config.xpForLevel(lv)) .. " / " .. comma(Config.xpForLevel(lv + 1) - Config.xpForLevel(lv)) .. " XP to level " .. (lv + 1) .. "     Cash $" .. comma(profile.cash), 14, C.dim)
	local st = profile.stats or {}
	line("STATS", 16, C.accent, UI.F.black)
	line(string.format("Total drift points %s   Best single drift %s   Runs %s   Touge wins %s   Time driving %d min",
		comma(st.totalScore or 0), comma(st.bestDrift or 0), comma(st.races or 0), comma(st.wins or 0), math.floor((st.driveTime or 0) / 60)), 14)
	line("ACHIEVEMENTS", 16, C.accent, UI.F.black)
	for _, a in ipairs(Config.Achievements) do
		local done = profile.achievements[a.id]
		line((done and "DONE    " or "LOCKED  ") .. a.name .. "  -  " .. a.text, 14, done and C.good or C.dim)
	end
	line("PERSONAL BESTS", 16, C.accent, UI.F.black)
	local any = false
	for _, m in ipairs(Config.Maps) do
		local parts = {}
		if profile.records["challenge_" .. m.id] then table.insert(parts, "Challenge " .. comma(profile.records["challenge_" .. m.id])) end
		if profile.records["competition_" .. m.id] then table.insert(parts, "Competition " .. comma(profile.records["competition_" .. m.id])) end
		if profile.records["ta_" .. m.id] then table.insert(parts, "Time Attack " .. fmtTime(profile.records["ta_" .. m.id])) end
		if #parts > 0 then any = true line(m.name .. ":  " .. table.concat(parts, "   "), 14) end
	end
	if not any then line("No records yet. Go and set some.", 14, C.dim) end
	line("LEADERBOARD: DRIFT CHALLENGE", 16, C.accent, UI.F.black)
	G.boardMap = G.boardMap or 1
	local boardRows = Instance.new("Frame")
	boardRows.BackgroundTransparency = 1
	boardRows.AutomaticSize = Enum.AutomaticSize.Y
	boardRows.Size = UDim2.new(1, 0, 0, 0)
	local function loadBoard()
		for _, c in ipairs(boardRows:GetChildren()) do if not c:IsA("UIListLayout") then c:Destroy() end end
		local mapId = Config.Maps[G.boardMap].id
		local ok, rows = pcall(function() return Remotes.GetBoard:InvokeServer(mapId) end)
		if not ok or not rows or #rows == 0 then
			UI.text(boardRows, "No scores yet on this track.", 14, {TextColor3 = C.dim, Font = UI.F.med})
			return
		end
		for i, r in ipairs(rows) do
			UI.text(boardRows, string.format("%d.  %s", i, tostring(r.name)) .. "  -  " .. comma(r.score), 14, {Font = UI.F.med, LayoutOrder = i})
		end
	end
	o += 1
	UI.stepper(L, "Track", function() return Config.Maps[G.boardMap].name end, function(d)
		G.boardMap = ((G.boardMap - 1 + d) % #Config.Maps) + 1
		task.spawn(loadBoard)
	end, o)
	o += 1
	boardRows.LayoutOrder = o
	UI.list(boardRows, 2)
	boardRows.Parent = L
	task.spawn(loadBoard)
	ui.show("profile")
end

-- =========================================================================================
-- Driving: start, step, end
-- =========================================================================================
local function buildMinimap(mapInfo)
	for _, c in ipairs(ui.mmDots:GetChildren()) do c:Destroy() end
	local minX, maxX, minZ, maxZ = math.huge, -math.huge, math.huge, -math.huge
	for _, p in ipairs(mapInfo.line) do
		minX, maxX = math.min(minX, p[1]), math.max(maxX, p[1])
		minZ, maxZ = math.min(minZ, p[2]), math.max(maxZ, p[2])
	end
	local span = math.max(maxX - minX, maxZ - minZ) * 1.12
	local cx, cz = (minX + maxX) / 2, (minZ + maxZ) / 2
	local function toUV(x, z) return 0.5 + (x - cx) / span, 0.5 + (z - cz) / span end
	for i, p in ipairs(mapInfo.line) do
		if i % 2 == 0 then
			local u, v = toUV(p[1], p[2])
			local d = Instance.new("Frame")
			d.AnchorPoint = Vector2.new(0.5, 0.5)
			d.Position = UDim2.fromScale(u, v)
			d.Size = UDim2.fromOffset(3, 3)
			d.BackgroundColor3 = C.text
			d.BackgroundTransparency = 0.3
			d.BorderSizePixel = 0
			d.Parent = ui.mmDots
		end
	end
	return toUV
end

local feedN = 0
local function feed(text, color)
	feedN += 1
	local l = UI.text(ui.feed, text, 16, {Font = UI.F.black, TextColor3 = color or C.text, LayoutOrder = feedN, TextStrokeTransparency = 0.6})
	local kids = {}
	for _, c in ipairs(ui.feed:GetChildren()) do if c:IsA("TextLabel") then table.insert(kids, c) end end
	if #kids > 4 then
		table.sort(kids, function(a, b) return a.LayoutOrder < b.LayoutOrder end)
		kids[1]:Destroy()
	end
	task.delay(2.2, function()
		if l.Parent then
			UI.tween(l, 0.4, {TextTransparency = 1, TextStrokeTransparency = 1})
			task.wait(0.45)
			l:Destroy()
		end
	end)
end

local msgT = 0
local function message(text, color, seconds)
	ui.hMsg.Text = text
	ui.hMsg.TextColor3 = color or C.accent2
	msgT = seconds or 1.8
end

-- Touge rival: drives the mountain road on a speed plan worked out from the bends.
local function makeRival(pace)
	local path = MapData.touge.path
	local n = #path
	local pts, cum = {}, {0}
	for i, p in ipairs(path) do pts[i] = Vector3.new(p[1], p[2], p[3]) end
	for i = 2, n do cum[i] = cum[i - 1] + (pts[i] - pts[i - 1]).Magnitude / S end -- metres
	local vmax = {}
	for i = 1, n do
		local a, b, c = pts[math.max(1, i - 3)], pts[i], pts[math.min(n, i + 3)]
		local h1 = math.atan2(b.X - a.X, b.Z - a.Z)
		local h2 = math.atan2(c.X - b.X, c.Z - b.Z)
		local d = math.abs((h2 - h1 + math.pi) % (2 * math.pi) - math.pi)
		local len = math.max((c - a).Magnitude / S, 0.1)
		local k = d / len * 2 -- 1/radius, metres
		vmax[i] = math.min(58 * pace, math.sqrt((9.6 * pace) / math.max(k, 1e-4)))
	end
	for i = n - 1, 1, -1 do -- braking pass
		local ds = cum[i + 1] - cum[i]
		vmax[i] = math.min(vmax[i], math.sqrt(vmax[i + 1] ^ 2 + 2 * 8.5 * ds))
	end
	local carDef = Config.Cars[(G.carIndex % #Config.Cars) + 1]
	local model = CarBuilder.build(carDef.id, {paint = 2, finish = 3, spoiler = 3, decal = 2, number = 1, front = 2, rear = 2}, true)
	model.Name = "Rival"
	model.Parent = fxFolder
	local r = {model = model, rig = makeRig(model, true), s = 6, v = 0, idx = 1, lane = -7, n = n, pts = pts, cum = cum, vmax = vmax, spin = 0, finished = false, name = carDef.name}
	local sp = MapData.touge.spawn
	return r
end

local function rivalUpdate(r, dt, going)
	if r.finished then return end
	local i = r.idx
	while i < r.n - 1 and r.cum[i + 1] < r.s do i += 1 end
	r.idx = i
	local target = r.vmax[i]
	if not going then target = 0 end
	if r.v < target then r.v = math.min(target, r.v + 6.5 * dt) else r.v = math.max(target, r.v - 10 * dt) end
	r.s += r.v * dt
	local i2 = math.min(i + 1, r.n)
	local t = clamp((r.s - r.cum[i]) / math.max(r.cum[i2] - r.cum[i], 1e-3), 0, 1)
	local pos = r.pts[i]:Lerp(r.pts[i2], t)
	local ahead = r.pts[math.min(i + 4, r.n)]
	local fwd = (ahead - r.pts[i])
	fwd = Vector3.new(fwd.X, 0, fwd.Z).Unit
	local right = fwd:Cross(Vector3.yAxis)
	-- lean into the inside of the bend
	local nxt = r.pts[math.min(i + 10, r.n)] - r.pts[i]
	local bend = fwd:Cross(Vector3.new(nxt.X, 0, nxt.Z).Unit).Y
	r.lane = lerp(r.lane, clamp(-bend * 30, -8, 8), dt * 1.5)
	local yawOff = clamp(bend * 2.2, -0.45, 0.45) * clamp(r.v / 20, 0, 1)
	local cf = CFrame.lookAt(pos + right * r.lane, pos + right * r.lane + fwd) * CFrame.Angles(0, yawOff, 0)
	r.model:PivotTo(cf)
	r.spin += r.v / 0.34 * dt
	updateRigVisual(r.rig, r.spin, r.spin, -yawOff * 0.6, target < r.v - 1, false, env.night)
	if r.s >= r.cum[math.max(1, r.n - 11)] then r.finished = true r.finishT = run and run.t end
end

local function despawnRun()
	if rig and rig.model and rig.model.Parent then Remotes.Despawn:FireServer() end
	if run and run.rival then run.rival.model:Destroy() end
	if run and run.ghost then run.ghost:Destroy() end
	fx:detach()
	rig, sim, score, world = nil, nil, nil, nil
end

function startRun(modeId, mapId)
	if G.starting then return end
	G.starting = true
	local ok, err = pcall(function()
		ui.fadeTo(true, Config.map(mapId).name:upper())
		despawnRun()
		if preview then preview:Destroy() preview = nil end
		local carId = profile.selected
		local model = Remotes.SpawnCar:InvokeServer(carId, mapId)
		if not model then error("The server could not make the car.") end
		model:WaitForChild("Root", 10)
		task.wait(0.2)
		rig = makeRig(model, false)
		local carDef = Config.car(model:GetAttribute("CarId") or carId)
		sim = CarSim.new(carDef.spec, carDef.tune)
		sim.assist = settings.assist
		local mapInfo = MapData[mapId]
		local sp = mapInfo.spawn
		sim:reset(sp.x / S, sp.z / S, sp.h, sp.y / S, 0)
		world = makeWorld(mapId)
		local gy = world.ground(sim.x, sim.z, sim.y + 2)
		if gy then sim.y = gy end
		score = DriftScore.new()
		fx:attach(rig)
		fx:clearMarks()
		local mode = Config.mode(modeId)
		run = {
			mode = modeId, map = mapId, info = mapInfo, carDef = carDef, t = 0, clock = 0, acc = 0, going = false,
			gates = mapInfo.gates, nextGate = 1, lastGate = nil, lap = 0, lapStart = nil,
			laps = (modeId == "timeattack" and Config.TimeAttackLaps[mapId]) or (modeId == "competition" and Config.CompetitionLaps[mapId]) or 1,
			lapTimes = {}, best = nil, missT = 0, finished = false,
			prev = {x = sim.x, z = sim.z, y = sim.y, h = sim.heading},
		}
		run.toUV = buildMinimap(mapInfo)
		if modeId == "timeattack" then
			run.bestLap = profile.records["ta_" .. mapId]
			run.ghostData, run.rec = nil, {}
		end
		if modeId == "touge" then
			local lv = level()
			local pace = Config.RivalPace[lv >= 6 and 3 or (lv >= 3 and 2 or 1)]
			run.rival = makeRival(pace)
			ui.mmRival.Visible = true
		else
			ui.mmRival.Visible = false
		end
		score.enabled = modeId ~= "timeattack" and modeId ~= "touge"
		ui.chainBox.Visible = score.enabled
		ui.scoreBox.Visible = score.enabled
		ui.tele.Visible = modeId == "practice"
		ui.hMode.Text = mode.name:upper() .. "  -  " .. Config.map(mapId).name:upper()
		ui.hTotal.Text = "0"
		ui.hChain.Text, ui.hMult.Text = "", ""
		G.screen = "hud"
		G.state = "driving"
		G.camSnap = true
		-- Timed and competitive modes count down; free roam and practice go straight away.
		run.countdown = (modeId == "free" or modeId == "practice") and 0 or 3.5
		run.going = run.countdown == 0
		ui.show("hud")
		ui.fadeTo(false)
	end)
	G.starting = false
	if not ok then
		warn("Slipstream start failed: " .. tostring(err))
		ui.fadeTo(false)
		ui.toast("Could not start: " .. tostring(err), C.bad)
		toTitle()
	end
end

local function resetCar(msg)
	if not sim or not run then return end
	local g = run.lastGate and run.gates[run.lastGate]
	local x, y, z, h
	if g then
		x, y, z, h = g.x, g.y, g.z, math.atan2(g.fx, g.fz)
	else
		local sp = run.info.spawn
		x, y, z, h = sp.x, sp.y, sp.z, sp.h
	end
	sim:reset(x / S, z / S, h, y / S, 0)
	sim.assist = settings.assist
	score:resetChain()
	run.prev = {x = sim.x, z = sim.z, y = sim.y, h = sim.heading}
	G.camSnap = true
	if msg then message(msg, C.text) end
end

-- Grades for the drift modes.
local function driftGrade(points, target)
	local r = points / math.max(target, 1)
	if r >= 1 then return "S" elseif r >= 0.75 then return "A" elseif r >= 0.5 then return "B" elseif r >= 0.3 then return "C" end
	return "D"
end

function endRun(reason)
	if not run or run.finished then return end
	run.finished = true
	G.state = "results"
	local sum = score:summary()
	local r = {mode = run.mode, map = run.map, duration = run.t, score = sum.total, best = sum.best, perfectZones = sum.perfectZones}
	local mainText, gradeText, rows = "", "", {}
	local mode = Config.mode(run.mode)
	local targets = Config.ChallengeTargets[run.map] or {20000, 50000, 90000}
	local function row(a, b) table.insert(rows, {a, b}) end
	if run.mode == "timeattack" then
		local best = math.huge
		for _, t in ipairs(run.lapTimes) do best = math.min(best, t) end
		r.time = best < math.huge and best or nil
		mainText = r.time and fmtTime(r.time) or "NO LAP"
		gradeText = (r.time and run.bestLap and r.time <= run.bestLap) and "PB" or ""
		for i, t in ipairs(run.lapTimes) do row("Lap " .. i, fmtTime(t)) end
		if run.bestLap then row("Previous best", fmtTime(run.bestLap)) end
	elseif run.mode == "touge" then
		r.won = run.won == true
		mainText = r.won and "YOU WIN" or "YOU LOSE"
		gradeText = r.won and "1ST" or "2ND"
		row("Your time", fmtTime(run.myFinish))
		row("Rival (" .. run.rival.name .. ")", run.rival.finishT and fmtTime(run.rival.finishT) or "did not finish")
		row("Gap", run.myFinish and run.rival.finishT and string.format("%+.2f s", run.myFinish - run.rival.finishT) or "-")
	else
		mainText = comma(sum.total)
		if run.mode == "challenge" then
			gradeText = (sum.total >= targets[3] and "GOLD") or (sum.total >= targets[2] and "SILVER") or (sum.total >= targets[1] and "BRONZE") or "-"
			row("Targets", "Bronze " .. comma(targets[1]) .. "   Silver " .. comma(targets[2]) .. "   Gold " .. comma(targets[3]))
		elseif run.mode == "competition" then
			local judge = math.min(sum.total / targets[3], 1) * 60 + (sum.line or 0.5) * 25 + math.max(0, 15 - sum.crashes * 5)
			gradeText = (judge >= 90 and "S") or (judge >= 75 and "A") or (judge >= 60 and "B") or (judge >= 45 and "C") or "D"
			row("Judges' score", string.format("%d / 100", math.floor(judge + 0.5)))
		else
			gradeText = driftGrade(sum.total, targets[2])
		end
		row("Best drift", comma(sum.best))
		row("Drifts banked", tostring(sum.drifts))
		row("Average angle", string.format("%d degrees", math.floor(sum.avgAngle + 0.5)))
		row("Time sideways", string.format("%.1f s", sum.driftTime))
		row("Line accuracy (zones)", sum.line and (math.floor(sum.line * 100 + 0.5) .. "%") or "-")
		row("Perfect zones", tostring(sum.perfectZones))
		row("Highest multiplier", string.format("x%.2f", sum.maxMult))
		row("Clean transitions", tostring(sum.transitions))
		row("Crashes and spins", tostring(sum.crashes))
	end
	row("Time", fmtTime(run.t))
	ui.rMode.Text = mode.name:upper() .. "  -  " .. Config.map(run.map).name:upper() .. (reason and ("  -  " .. reason) or "")
	ui.rMain.Text = mainText
	ui.rGrade.Text = gradeText
	for _, c in ipairs(ui.rList:GetChildren()) do if not c:IsA("UIListLayout") then c:Destroy() end end
	local function addRow(a, b, color)
		local f = UI.new("Frame", {Size = UDim2.new(1, 0, 0, 30), BackgroundColor3 = C.panel2, BackgroundTransparency = 0.4}, ui.rList)
		UI.corner(f, 6)
		UI.text(f, a, 14, {Font = UI.F.med, TextColor3 = C.dim, Position = UDim2.fromOffset(10, 0), Size = UDim2.new(0.5, -10, 1, 0)})
		UI.text(f, b, 15, {Font = UI.F.bold, TextColor3 = color or C.text, Position = UDim2.new(0.5, 0, 0, 0), Size = UDim2.new(0.5, -10, 1, 0), TextXAlignment = Enum.TextXAlignment.Right})
		f.LayoutOrder = #ui.rList:GetChildren()
	end
	for _, rw in ipairs(rows) do addRow(rw[1], rw[2]) end
	ui.show("results")
	if run.mode ~= "practice" then
		local ok, res = pcall(function() return Remotes.SubmitResult:InvokeServer(r) end)
		if ok and res then
			if res.profile then profile = res.profile settings = profile.settings end
			addRow("Rewards", "+$" .. comma(res.cash) .. "   +" .. comma(res.xp) .. " XP", C.good)
			if res.levelUp then addRow("LEVEL UP", "Level " .. res.levelUp, C.accent2) end
			for _, k in ipairs(res.records or {}) do addRow("NEW PERSONAL BEST", k:gsub("_", " "):upper(), C.accent2) end
			for _, a in ipairs(res.achievements or {}) do addRow("ACHIEVEMENT", a, C.accent2) end
		end
	end
end

ui.onResults = function(what)
	if what == "retry" and run then
		local m, mp = run.mode, run.map
		despawnRun()
		run = nil
		task.spawn(startRun, m, mp)
	else
		despawnRun()
		run = nil
		toTitle()
	end
end

ui.onHud = function(what)
	if what == "pause" then actions.pause = true
	elseif what == "camera" then actions.camera = true
	elseif what == "reset" then actions.reset = true end
end

ui.onPause = function(n)
	if n == "RESUME" then G.state = "driving" G.screen = "hud" ui.show("hud")
	elseif n == "RESTART" then
		local m, mp = run.mode, run.map
		despawnRun()
		run = nil
		task.spawn(startRun, m, mp)
	elseif n == "CAMERA" then
		G.camMode = G.camMode % #CAMS + 1
		ui.toast("Camera: " .. CAMS[G.camMode], C.blue)
	elseif n == "SETTINGS" then openSettings("pause")
	elseif n == "END RUN" then
		if run.mode == "practice" then despawnRun() run = nil toTitle() else endRun("ended") end
	end
end

-- Checkpoint gates (studs): crossing a gate's line in its direction, within its width.
local function crossed(g, x0, z0, x1, z1)
	local s0 = (x0 - g.x) * g.fx + (z0 - g.z) * g.fz
	local s1 = (x1 - g.x) * g.fx + (z1 - g.z) * g.fz
	local lat = math.abs((x1 - g.x) * g.fz - (z1 - g.z) * g.fx)
	return s0 < 0 and s1 >= 0 and lat < g.hw
end

local function gateLogic(x0, z0, x1, z1)
	local gates = run.gates
	local g = gates[run.nextGate]
	if not g or not crossed(g, x0, z0, x1, z1) then return end
	run.lastGate = run.nextGate
	local closed = run.info.closed
	if run.nextGate == 1 and closed then
		-- start/finish line
		if run.lapStart then
			local lapT = run.t - run.lapStart
			table.insert(run.lapTimes, lapT)
			if run.mode == "timeattack" then
				local pb = run.bestLap and lapT < run.bestLap
				message((pb and "NEW BEST LAP  " or "LAP  ") .. fmtTime(lapT), pb and C.good or C.text, 2.5)
				if not run.ghostBest or lapT < run.ghostBest then
					run.ghostBest = lapT
					run.ghostData = run.rec
				end
				run.rec = {}
			end
			run.lap += 1
			if (run.mode == "timeattack" or run.mode == "competition") and run.lap >= run.laps then
				endRun("finished")
				return
			end
		else
			run.lap = 0
		end
		run.lapStart = run.t
		run.rec = {}
		audio:play("beep", 0.5, 1.4)
	elseif not closed and run.nextGate == #gates then
		-- finish of a point-to-point road
		run.myFinish = run.t
		if run.mode == "touge" then
			run.won = not run.rival.finished
			endRun("finished")
			return
		elseif run.mode == "timeattack" then
			table.insert(run.lapTimes, run.t - (run.lapStart or 0))
			endRun("finished")
			return
		elseif run.mode == "competition" then
			endRun("finished")
			return
		end
		run.lastGate = nil
		run.nextGate = 1
		resetCar("END OF THE PASS: BACK TO THE TOP")
		return
	else
		if run.mode == "timeattack" and run.lapStart then
			message("CHECKPOINT  " .. fmtTime(run.t - run.lapStart), C.text, 1.2)
		end
		audio:play("beep", 0.3, 1.8)
	end
	run.nextGate = math.min(run.nextGate + 1, #gates + 1)
	if run.nextGate > #gates then run.nextGate = 1 end
end

-- One fixed physics step.
local function physicsStep(input)
	local px, pz = sim.x, sim.z
	run.prev.x, run.prev.z, run.prev.y, run.prev.h = sim.x, sim.z, sim.y, sim.heading
	sim.gripScale = env.grip
	sim:step(input, world)
	if score.enabled and run.going then
		score:update(sim, DT, zoneAt(run.info, sim.x * S, sim.z * S))
	end
	gateLogic(px * S, pz * S, sim.x * S, sim.z * S)
	-- Fell off or left the road for too long: back to the last checkpoint.
	if sim.airborne then run.missT += DT else run.missT = 0 end
	if run.missT > 0.7 then
		run.missT = 0
		resetCar("BACK ON TRACK")
	end
end

-- =========================================================================================
-- The frame loop
-- =========================================================================================
local camPos, camLook = nil, nil
local shake = 0
local groundTilt = CFrame.new()
local dynT = 0
local revLit = 0

local function driveFrame(dt, now)
	local paused = G.state ~= "driving"
	if actions.pause then
		actions.pause = false
		if G.state == "driving" then
			G.state = "paused"
			G.screen = "pause"
			ui.pauseNote.Text = (run.mode == "free" and "Free roam: END RUN shows your score." or "")
			ui.show("hud", "pause")
		elseif G.state == "paused" then
			G.state = "driving"
			G.screen = "hud"
			ui.show("hud")
		end
	end
	if actions.camera then
		actions.camera = false
		G.camMode = G.camMode % #CAMS + 1
		message("CAMERA: " .. CAMS[G.camMode]:upper(), C.blue, 1)
	end
	if actions.reset then
		actions.reset = false
		if not paused then resetCar("RESET") end
	end

	-- Countdown
	if not paused and run.countdown > 0 then
		local before = math.ceil(run.countdown)
		run.countdown -= dt
		local after = math.ceil(run.countdown)
		if run.countdown <= 0 then
			run.going = true
			ui.hBig.Text = "GO!"
			audio:play("beep", 0.9, 2)
			task.delay(0.7, function() if ui.hBig.Text == "GO!" then ui.hBig.Text = "" end end)
		elseif after ~= before and after <= 3 then
			ui.hBig.Text = tostring(after)
			audio:play("beep", 0.7, 1)
		end
	end

	-- Physics at a fixed 120 Hz.
	if not paused then
		local input = (run.going and not run.finished) and readInput(dt) or NO_INPUT
		if run.finished then input = {throttle = 0, brake = 0.3, steer = 0, hand = 0, kick = false} end
		run.acc += dt
		local steps = 0
		while run.acc >= DT and steps < 8 do
			physicsStep(input)
			run.acc -= DT
			steps += 1
			if not run then return end
		end
		if steps == 8 then run.acc = 0 end
		if run.going and not run.finished then
			run.t += dt
			if run.mode == "timeattack" and run.lapStart then
				run.recT = (run.recT or 0) + dt
				if run.recT > 0.05 then
					run.recT = 0
					table.insert(run.rec, {run.t - run.lapStart, sim.x, sim.y, sim.z, sim.heading})
				end
			end
		end
		if run.rival then rivalUpdate(run.rival, dt, run.going) end
		if run.mode == "challenge" and run.going and run.t >= (Config.mode("challenge").time or 90) then endRun("time up") end
	end
	if not run or not sim then return end

	-- Place the car between the last two physics steps.
	local a = clamp(run.acc / DT, 0, 1)
	local x = lerp(run.prev.x, sim.x, a) * S
	local z = lerp(run.prev.z, sim.z, a) * S
	local y = lerp(run.prev.y, sim.y, a) * S
	local h = lerpAngle(run.prev.h, sim.heading, a)
	local n = sim.groundN
	local fwd = Vector3.new(math.sin(h), 0, math.cos(h))
	local right = fwd:Cross(Vector3.yAxis)
	local gp = math.atan2(-n:Dot(fwd), n.Y)
	local gr = math.atan2(-n:Dot(right), n.Y)
	groundTilt = groundTilt:Lerp(CFrame.Angles(gp, 0, gr), clamp(dt * 12, 0, 1))
	local lift = (rig.model:GetAttribute("RideLift") or 0)
	local cf = CFrame.new(x, y + sim.heave * S, z) * CFrame.Angles(0, h + math.pi, 0) * groundTilt * CFrame.Angles(-sim.pitch, 0, -sim.roll)
	if rig.root and rig.root.Parent then
		rig.root.CFrame = cf
		rig.root.AssemblyLinearVelocity = Vector3.new(sim.vx, 0, sim.vz) * S
		rig.root.AssemblyAngularVelocity = Vector3.new(0, sim.r, 0)
	end
	local braking = sim.brake > 0.1 or sim.hand > 0.1
	updateRigVisual(rig, sim.spinF, sim.spinR, sim.delta, braking, sim.reversing, env.night)

	-- Effects and sound
	local spd = sim:speed()
	local slide = clamp((math.abs(sim.beta) - 0.14) / 0.45, 0, 1) * clamp(spd / 8, 0, 1)
	local spinSmoke = clamp((sim.slipR - 1.4) * 0.35, 0, 1) * clamp(sim.throttle * 2, 0, 1)
	local intensity = math.max(slide, spinSmoke)
	fx:update(sim, dt, intensity, cf.UpVector)
	for _, e in ipairs(sim.events) do
		if e == "kick" then fx:flame(4) audio:play("shift", 0.5, 0.7)
		elseif e == "limiter" and math.random() < 0.15 then fx:flame(2)
		elseif e == "shift" then audio:play("shift", 0.35, 1) if math.random() < 0.5 then fx:flame(2) end end
	end
	if sim.wall and sim.wall.impact > 1.2 then
		local wp = Vector3.new(sim.wall.x * S, y + 1.2, sim.wall.z * S)
		fx:spark(wp, math.floor(6 + sim.wall.impact * 3))
		shake = math.max(shake, math.min(0.8, sim.wall.impact * 0.08))
		if sim.wall.impact > 2.5 then audio:play("impact", math.min(1, sim.wall.impact / 10), 0.6) end
	end
	audio:update(sim, run.carDef.engine.pitch, env.rain, dt)

	-- Score feed
	for _, e in ipairs(score.events) do
		if e.type == "bonus" then feed(e.text .. "  +" .. comma(e.pts), C.accent2)
		elseif e.type == "bank" then feed("+" .. comma(e.pts), C.good) message("+" .. comma(e.pts), C.good, 1.2)
		elseif e.type == "lose" then feed(e.text .. "  -" .. comma(e.pts), C.bad) message(e.text, C.bad, 1.4)
		elseif e.type == "warn" then feed(e.text, C.bad) end
	end
	table.clear(score.events)

	-- Camera
	local mode = CAMS[G.camMode] or "Chase"
	local P = cf.Position
	local vel = Vector3.new(sim.vx, 0, sim.vz)
	local move = vel.Magnitude > 3 and vel.Unit or fwd
	local dist, height, blend, look = 22, 7.5, 0.55, 14
	if mode == "Drift" then dist, height, blend, look = 21, 6, 0.85, 10
	elseif mode == "Close" then dist, height, blend, look = 14.5, 5, 0.45, 12
	elseif mode == "Wide" then dist, height, blend, look = 33, 12, 0.55, 18 end
	local dir = fwd:Lerp(move, blend)
	dir = dir.Magnitude > 0.01 and dir.Unit or fwd
	local side = Vector3.zero
	if mode == "Drift" then side = right * (-math.sign(sim.beta) * clamp(math.abs(sim.beta), 0, 1) * 9) end
	local wantPos, wantLook
	if mode == "Hood" then
		wantPos = (cf * CFrame.new(0, 3.4, -1.5)).Position
		wantLook = wantPos + cf.LookVector * 20
	else
		wantPos = P - dir * (dist + spd * 0.08) + Vector3.new(0, height, 0) + side
		wantLook = P + dir * look + Vector3.new(0, 2.2, 0)
		-- keep the camera out of walls and buildings
		local hit = workspace:Raycast(P + Vector3.new(0, 3, 0), wantPos - (P + Vector3.new(0, 3, 0)), world.wp)
		if hit then wantPos = hit.Position + (P - hit.Position).Unit * 1.5 + Vector3.new(0, 1, 0) end
	end
	if G.camSnap or not camPos then
		G.camSnap = false
		camPos, camLook = wantPos, wantLook
	end
	local k = mode == "Hood" and 30 or (7 + spd * 0.05)
	camPos = camPos:Lerp(wantPos, clamp(1 - math.exp(-k * dt), 0, 1))
	camLook = camLook:Lerp(wantLook, clamp(1 - math.exp(-(k + 4) * dt), 0, 1))
	shake = math.max(0, shake - dt * 1.5)
	local sh = (shake + intensity * 0.06 + clamp((spd - 45) / 40, 0, 1) * 0.04) * settings.camShake
	local jitter = CFrame.Angles((math.noise(now * 9, 1) * sh) * 0.06, (math.noise(now * 9, 2) * sh) * 0.06, (math.noise(now * 7, 3) * sh) * 0.04)
	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = CFrame.lookAt(camPos, camLook) * jitter
	local fovWant = (mode == "Hood" and 78 or 70) + clamp(spd / 60, 0, 1) * 16
	camera.FieldOfView = lerp(camera.FieldOfView, fovWant, clamp(dt * 3, 0, 1))
	speedBlur.Size = settings.effects == 1 and clamp((spd - 50) / 25, 0, 1) * 3 or 0
	fx:setRain(env.rain, camera.CFrame)

	-- HUD
	local kmh = spd * 3.6
	ui.hSpeed.Text = tostring(math.floor((settings.units == 2 and kmh * 0.6214 or kmh) + 0.5))
	ui.hUnit.Text = settings.units == 2 and "MPH" or "KM/H"
	ui.hGear.Text = sim.gear == -1 and "R" or tostring(sim.gear)
	local lit = math.floor(sim.rpm / CarSim.LIMIT * 24 + 0.5)
	if lit ~= revLit then
		revLit = lit
		for i, f in ipairs(ui.revs) do f.BackgroundTransparency = i <= lit and 0 or 0.8 end
	end
	if score.enabled then
		ui.hTotal.Text = comma(score.total)
		if score:live() then
			ui.hChain.Text = comma(score:pending())
			ui.hChain.TextTransparency = 0
			ui.hMult.Text = string.format("x%.2f   %d deg", score.mult, math.floor(math.deg(math.abs(sim.beta)) + 0.5))
			ui.hChain.TextColor3 = score.grace > 0.05 and C.dim or C.text
		else
			ui.hChain.Text, ui.hMult.Text = "", ""
		end
	end
	-- Mode panel
	local md = run.mode
	if md == "challenge" then
		local left = math.max(0, (Config.mode("challenge").time or 90) - run.t)
		ui.hMain.Text = fmtTime(left):sub(1, -3)
		local tg = Config.ChallengeTargets[run.map]
		local nextT = (score.total < tg[1] and ("BRONZE " .. comma(tg[1]))) or (score.total < tg[2] and ("SILVER " .. comma(tg[2]))) or (score.total < tg[3] and ("GOLD " .. comma(tg[3]))) or "GOLD REACHED"
		ui.hSub.Text = "NEXT: " .. nextT
	elseif md == "competition" then
		ui.hMain.Text = run.info.closed and ("LAP " .. math.min(run.lap + 1, run.laps) .. " / " .. run.laps) or "RUN"
		ui.hSub.Text = "Zones: " .. score.zoneHits .. "   Perfect: " .. score.perfectZones .. "   Crashes: " .. score.crashes
	elseif md == "timeattack" then
		ui.hMain.Text = run.lapStart and fmtTime(run.t - run.lapStart) or "CROSS THE LINE"
		ui.hSub.Text = "LAP " .. math.min(run.lap + 1, run.laps) .. "/" .. run.laps .. "   BEST " .. fmtTime(run.ghostBest or run.bestLap)
	elseif md == "touge" then
		local r = run.rival
		-- where the player is along the road
		local pi0 = run.pIdx or 1
		local best, bestD = pi0, math.huge
		for i = math.max(1, pi0 - 15), math.min(r.n, pi0 + 25) do
			local d = (r.pts[i] - Vector3.new(x, r.pts[i].Y, z)).Magnitude
			if d < bestD then best, bestD = i, d end
		end
		run.pIdx = best
		local gap = r.s - r.cum[best]
		if r.finished then
			ui.hMain.Text = "RIVAL FINISHED"
		elseif gap > 0 then
			ui.hMain.Text = string.format("RIVAL +%d m AHEAD", math.floor(gap))
		else
			ui.hMain.Text = string.format("YOU LEAD BY %d m", math.floor(-gap))
		end
		ui.hSub.Text = "First to the bottom wins"
		ui.hMain.TextColor3 = gap > 0 and C.bad or C.good
	elseif md == "practice" then
		ui.hMain.TextColor3 = C.text
		ui.hMain.Text = "PRACTICE"
		ui.hSub.Text = "R reset   C camera   P pause"
		ui.teleText.Text = string.format(
			"Drift angle   %d deg\nSpeed   %d km/h\nRevs   %d   Gear %s\nRear slip   %.2f\nFront slip   %.2f\nSideways g   %.2f\nThrottle %d%%  Brake %d%%  Hand %d%%\nGrip (weather)   %d%%\nWall gap   %.1f m",
			math.floor(math.deg(math.abs(sim.beta)) + 0.5), math.floor(kmh), math.floor(sim.rpm), sim.gear == -1 and "R" or tostring(sim.gear),
			sim.slipR, sim.slipF, sim.ayS / 9.81, sim.throttle * 100, sim.brake * 100, sim.hand * 100, env.grip * 100, math.min(sim.wallDist, 9))
	else
		ui.hMain.Text = "FREE ROAM"
		ui.hSub.Text = "R reset   C camera   P pause"
	end
	if msgT > 0 then
		msgT -= dt
		if msgT <= 0 then ui.hMsg.Text = "" end
	end
	-- Minimap
	local u, v = run.toUV(x, z)
	ui.mmMe.Position = UDim2.fromScale(u, v)
	if run.rival then
		local rp = run.rival.model:GetPivot().Position
		local ru, rv = run.toUV(rp.X, rp.Z)
		ui.mmRival.Position = UDim2.fromScale(ru, rv)
	end
	-- Time attack ghost: replays the best lap of this session.
	if run.mode == "timeattack" and run.ghostData and run.lapStart and #run.ghostData > 1 then
		if not run.ghost then
			run.ghost = CarBuilder.build(rig.carId, customOf(rig.carId), true)
			for _, p in ipairs(run.ghost:GetDescendants()) do
				if p:IsA("BasePart") and p.Transparency < 1 then p.Transparency = 0.6 p.CastShadow = false end
			end
			run.ghost.Name = "Ghost"
			run.ghost.Parent = fxFolder
		end
		local t = run.t - run.lapStart
		local d = run.ghostData
		local i = 1
		while i < #d and d[i + 1][1] < t do i += 1 end
		local g1, g2 = d[i], d[math.min(i + 1, #d)]
		local f = clamp((t - g1[1]) / math.max(g2[1] - g1[1], 1e-3), 0, 1)
		local gx, gy, gz = lerp(g1[2], g2[2], f) * S, lerp(g1[3], g2[3], f) * S, lerp(g1[4], g2[4], f) * S
		run.ghost:PivotTo(CFrame.new(gx, gy, gz) * CFrame.Angles(0, lerpAngle(g1[5], g2[5], f) + math.pi, 0))
	end
end

-- Other players' cars: smoke and headlights worked out locally.
local function remoteCars(dt)
	for _, m in ipairs(CarsFolder:GetChildren()) do
		if m:GetAttribute("Owner") ~= player.UserId and m.PrimaryPart then
			fx:updateRemote(m, dt)
			if not m:GetAttribute("Tagged") then
				m:SetAttribute("Tagged", true)
				local bb = Instance.new("BillboardGui")
				bb.Size = UDim2.fromOffset(160, 26)
				bb.StudsOffset = Vector3.new(0, 6, 0)
				bb.MaxDistance = 250
				bb.AlwaysOnTop = true
				bb.Parent = m.PrimaryPart
				local t = Instance.new("TextLabel")
				t.Size = UDim2.fromScale(1, 1)
				t.BackgroundTransparency = 1
				t.Font = UI.F.bold
				t.TextSize = 15
				t.TextColor3 = Color3.new(1, 1, 1)
				t.TextStrokeTransparency = 0.4
				t.Text = tostring(m:GetAttribute("OwnerName") or "Driver")
				t.Parent = bb
			end
			for _, h in ipairs(m:GetChildren()) do
				if h.Name == "Headlight" then
					local b = h:FindFirstChild("Beam")
					if b then b.Brightness = env.night and 3.5 or 0 end
				end
			end
		end
	end
end

-- Traffic lights in the city change by themselves.
task.spawn(function()
	local lights = {}
	local city = Maps:FindFirstChild("city")
	if city then
		for _, d in ipairs(city:GetDescendants()) do if d.Name == "TrafficLight" then table.insert(lights, d) end end
	end
	local phase = 0
	while true do
		for i, tl in ipairs(lights) do
			local p = (phase + i) % 3
			for k, name in ipairs({"Red", "Amber", "Green"}) do
				local lamp = tl:FindFirstChild(name)
				if lamp then lamp.Transparency = ((p == 0 and name == "Green") or (p == 1 and name == "Amber") or (p == 2 and name == "Red")) and 0 or 0.85 end
			end
		end
		phase += 1
		task.wait(phase % 3 == 1 and 2 or 6)
	end
end)

local failed = false
local function frame(dt)
	dt = math.min(dt, 0.1)
	local now = os.clock()
	-- settings save (after a quiet moment)
	if settingsDirty > 0 then
		settingsDirty -= dt
		if settingsDirty <= 0 then Remotes.SaveSettings:FireServer(settings) end
	end
	-- garage live preview
	if garageRebuild > 0 then
		garageRebuild -= dt
		if garageRebuild <= 0 and G.screen == "garage" then placePreview("garage") end
	end
	if garageSave > 0 then
		garageSave -= dt
		if garageSave <= 0 and G.screen == "garage" then
			local car = Config.Cars[G.carIndex]
			profile.custom[car.id] = G.garageCustom
			Remotes.SaveCustom:FireServer(car.id, G.garageCustom)
		end
	end
	-- changing time and weather
	if settings.dynamic == 1 then
		dynT += dt
		if dynT > 50 then
			dynT = 0
			settings.time = settings.time % #Config.Times + 1
			if math.random() < 0.35 then settings.weather = math.random(1, #Config.Weathers) end
			applyEnvironment(8)
		end
	end
	if run and sim and (G.state == "driving" or G.state == "paused" or G.state == "results") then
		driveFrame(dt, now)
	else
		menuCamera(dt, now)
		audio:update(nil, 1, env.rain, dt)
		fx:setRain(env.rain, camera.CFrame)
	end
	remoteCars(dt)
end

RunService:BindToRenderStep("Slipstream", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if failed then return end
	local ok, err = pcall(frame, dt)
	if not ok then
		failed = true
		warn("Slipstream error: " .. tostring(err))
		ui.toast("Something went wrong. Back to the menu.", C.bad)
		pcall(function()
			despawnRun()
			run = nil
			toTitle()
		end)
		task.delay(1, function() failed = false end)
	end
end)

-- Pause when the window loses focus (not in menus).
UserInputService.WindowFocusReleased:Connect(function()
	if G.state == "driving" then actions.pause = true end
end)

-- =========================================================================================
-- First-play tutorial: get on the track, steer, drift
-- =========================================================================================
do
	local Coach = require(ClientMods:WaitForChild("Coach"))
	local current
	local function driving() return G.state == "driving" and G.screen == "hud" and not G.starting and run ~= nil end
	function startTutorial()
		if current and current.active() then return end
		local steerT, driftT = 0, 0
		current = Coach.start({
			ignoreInset = true,
			keys = {K.K, K.N}, padKeys = {K.ButtonL1, K.ButtonR1}, padNames = {"Skip (L1)", "Next (R1)"},
			style = {bg = C.panel, text = C.text, accent = C.accent2, onAccent = C.bg, button = C.panel2, fontBold = UI.F.bold, corner = 12},
			steps = {
				{
					say = function()
						if G.screen == "modes" then return "Pick FREE ROAM. No timer, just drive." end
						if G.screen == "maps" then return "Pick a track to start." end
						return "Press PLAY."
					end,
					show = function()
						return G.state == "menu" and not G.starting and (G.screen == "title" or G.screen == "modes" or G.screen == "maps")
					end,
					done = function() return driving() end,
					at = function()
						return (G.screen == "title" and ui.titleButtons.PLAY) or (G.screen == "modes" and G.firstMode) or (G.screen == "maps" and G.firstMap) or nil
					end,
					pick = true,
				},
				{
					say = {keys = "Hold W to drive. Steer with A and D.", pad = "Hold the right trigger to drive. Steer with the left stick.",
						touch = "Hold GAS to drive. Slide STEER to turn."},
					show = driving,
					done = function(dt)
						if driving() and sim and sim:speed() > 6 and math.abs(sim.steerIn) > 0.3 then steerT += dt end
						return steerT > 0.5
					end,
					at = function(dev) return dev == "touch" and {ui.gasBtn, ui.steerPad} or nil end,
				},
				{
					say = function(dev)
						if dev == "touch" then return "Turn and hold HAND BRAKE to drift." end
						if dev == "pad" then return "Turn and hold X to drift." end
						return "Turn and hold " .. (settings.handbrakeKey == 2 and "Shift" or "Space") .. " to drift."
					end,
					show = driving,
					done = function(dt)
						if driving() and sim and sim:kmh() > 25 and math.abs(sim.beta) > math.rad(12) and not sim.reversing then driftT += dt end
						return driftT > 0.4
					end,
					at = function(dev) return dev == "touch" and ui.handBtn or nil end,
				},
			},
			bye = "Long drifts score more. Have fun!",
			place = function(size, step, h, origin)
				if step.pick then
					if G.screen == "title" then
						local x, y, w = Coach.beside(ui.titleButtons.PLAY, size, 300, h, origin)
						if x then return x, y, w end
					end
					-- The cards start at the top, so the box sits at the bottom.
					local w = math.min(440, size.X - 24)
					return (size.X - w) / 2, size.Y - h - 14, w
				end
				-- Driving: between the mode panel and the score. On a phone it takes the mode panel's place.
				local narrow = size.X < 880
				ui.infoBox.Visible = not narrow
				if narrow then return 16, 58, math.min(440, size.X - 248) end
				local w = math.min(460, size.X - 560)
				return (size.X - w) / 2, 62, w
			end,
			onStep = function() audio:play("beep", 0.5, 1.4) end,
			onEnd = function()
				profile.tut = true
				Remotes.TutorialSeen:FireServer()
			end,
			onClose = function() ui.infoBox.Visible = true end,
		})
	end
end

-- Start: title screen over the circuit at the chosen time of day.
applySettings()
applyEnvironment(0.01)
ui.fade.BackgroundTransparency = 0
toTitle()
ui.fadeTo(false)
if profile.tut == false then startTutorial() end
