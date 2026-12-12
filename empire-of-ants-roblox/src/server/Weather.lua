-- Weather: the backyard's sky changes every few minutes (sunny, rain,
-- thunderstorm, wind, heat wave, cold snap, fog). Each kind changes the game
-- (see Config.WEATHER): ants walk slower outside, fewer workers forage, brood
-- grows faster or slower, and the colony eats more or less food. Rain and
-- storms leave puddles on the lawn that really slow down anything walking
-- through them. Clients read workspace attributes for the rain, fog and
-- thunder visuals.
local Weather = {}
local G, Config, Soil, Colony

local rng = Random.new()
local current = "Clear"
local endsAt = 0
local puddles = {} -- { pos, r, part }
local folder: Folder

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Weather.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
	folder = Instance.new("Folder")
	folder.Name = "Puddles"
	folder.Parent = workspace
	endsAt = os.clock() + rng:NextNumber(90, 150)
	workspace:SetAttribute("Weather", current)
end

function Weather.current(): string
	return current
end

function Weather.def()
	return Config.WEATHER[current]
end

-- ---------------------------------------------------------------- puddles
local function clearPuddles()
	for _, p in puddles do
		if p.part then
			p.part:Destroy()
		end
	end
	table.clear(puddles)
end

local function addPuddle(center: Vector3)
	local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(20, 90)
	local x, z = center.X + math.cos(a) * d, center.Z + math.sin(a) * d
	local y0 = Soil.surfaceHeight(x, z)
	local hit = workspace:Raycast(Vector3.new(x, y0 + 40, z), Vector3.new(0, -80, 0), terrainOnly)
	if not hit or hit.Material == Enum.Material.Water then
		return
	end
	local r = rng:NextNumber(5, 11)
	local p = Instance.new("Part")
	p.Name = "Puddle"
	p.Shape = Enum.PartType.Cylinder
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Glass
	p.Color = Color3.fromRGB(120, 140, 150)
	p.Transparency = 0.45
	p.Reflectance = 0.25
	p.Size = Vector3.new(0.12, r * 2, r * 2)
	p.CFrame = CFrame.new(hit.Position + Vector3.new(0, 0.06, 0)) * CFrame.Angles(0, 0, math.rad(90))
	p.Parent = folder
	table.insert(puddles, { pos = hit.Position, r = r, part = p })
end

function Weather.inPuddle(pos: Vector3): boolean
	for _, p in puddles do
		if Vector3.new(pos.X - p.pos.X, 0, pos.Z - p.pos.Z).Magnitude < p.r and math.abs(pos.Y - p.pos.Y) < 4 then
			return true
		end
	end
	return false
end

-- ---------------------------------------------------------------- effects used by other systems
-- walking speed for something on the surface at pos
function Weather.speedAt(pos: Vector3): number
	local s = Config.WEATHER[current].Speed
	if #puddles > 0 and Weather.inPuddle(pos) then
		s *= Config.PUDDLE_SLOW
	end
	return s
end

function Weather.forage(): number
	return Config.WEATHER[current].Forage
end

function Weather.brood(): number
	return Config.WEATHER[current].Brood
end

function Weather.upkeep(): number
	return Config.WEATHER[current].Upkeep
end

function Weather.sight(): number
	return Config.WEATHER[current].Sight or 1
end

-- ---------------------------------------------------------------- changing weather
local function pick(): string
	local total = 0
	for key, d in Config.WEATHER do
		if key ~= current then
			total += d.Weight
		end
	end
	local roll = rng:NextNumber(0, total)
	for key, d in Config.WEATHER do
		if key ~= current then
			roll -= d.Weight
			if roll <= 0 then
				return key
			end
		end
	end
	return "Clear"
end

function Weather.set(key: string)
	local d = Config.WEATHER[key]
	if not d then
		return
	end
	local was = current
	current = key
	endsAt = os.clock() + rng:NextNumber(Config.WEATHER_TIME[1], Config.WEATHER_TIME[2])
	clearPuddles()
	if d.Puddles then
		for _, c in Colony.colonies do
			for _ = 1, d.Puddles do
				addPuddle(c.origin)
			end
		end
	end
	workspace:SetAttribute("Weather", key)
	workspace:SetAttribute("WeatherEnds", workspace:GetServerTimeNow() + (endsAt - os.clock()))
	for _, c in Colony.colonies do
		if key == "Clear" then
			if was ~= "Clear" then
				G.toast(c.owner, "The sky clears up. Sunny again! " .. d.Desc, "event")
			end
		else
			G.toast(c.owner, "Weather: " .. d.Display .. "! " .. d.Desc, "event")
		end
		if d.Shelter then
			G.Ants.shelter(c)
		end
		if was == "Storm" then
			c.stats.storms = (c.stats.storms or 0) + 1
		end
		c.dirty = true
	end
end

-- called every couple of seconds
function Weather.tick()
	if os.clock() < endsAt then
		return
	end
	-- sunny weather in between the wild kinds
	Weather.set(current == "Clear" and pick() or "Clear")
end

-- for the HUD
function Weather.status()
	return current, math.max(0, endsAt - os.clock())
end

return Weather
