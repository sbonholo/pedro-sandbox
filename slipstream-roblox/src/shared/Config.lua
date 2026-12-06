-- SLIPSTREAM: APEX DRIFT (Roblox). Every number for balancing lives here.
local Config = {}

Config.S = 2.5 -- studs per metre: the physics runs in metres, the world is drawn in studs

-- The cars. spec = body for the physics (metres, kg). tune = engine and handling. dims = how it is drawn.
Config.Cars = {
	{
		id = "kitsune", name = "Kitsune 86", class = "Lightweight hatchback", style = "hatch", price = 0, level = 1,
		blurb = "Light and nimble. Easy to throw sideways, easy to catch.",
		spec = {mass = 980, inertia = 1350, a = 1.08, b = 1.22, halfW = 0.86, front = 2.0, rear = 2.05, cgH = 0.46, R = 0.31, drag = 0.42},
		tune = {hp = 260, grip = 0.45, steer = 0.7, susp = 0.55, gearing = 0, diff = "lsd"},
		dims = {L = 4.05, W = 1.70, H = 1.34, R = 0.31, track = 1.46},
		engine = {pitch = 1.15}, paint = 1,
	},
	{
		id = "ronin", name = "Ronin S15", class = "Balanced drift coupe", style = "coupe", price = 6000, level = 2,
		blurb = "The all-rounder: turbo power, long slides, sharp transitions.",
		spec = {mass = 1280, inertia = 1900, a = 1.22, b = 1.33, halfW = 0.9, front = 2.3, rear = 2.32, cgH = 0.48, R = 0.335, drag = 0.47},
		tune = {hp = 380, grip = 0.5, steer = 0.5, susp = 0.5, gearing = 1, diff = "lsd"},
		dims = {L = 4.45, W = 1.72, H = 1.28, R = 0.335, track = 1.5},
		engine = {pitch = 1.0}, paint = 4,
	},
	{
		id = "titan", name = "Titan V8", class = "Heavy muscle car", style = "muscle", price = 14000, level = 4,
		blurb = "Huge torque and a heavy tail. Smoky, wild, needs respect.",
		spec = {mass = 1650, inertia = 2700, a = 1.35, b = 1.45, halfW = 0.97, front = 2.5, rear = 2.5, cgH = 0.52, R = 0.35, drag = 0.52},
		tune = {hp = 560, grip = 0.3, steer = 0.35, susp = 0.4, gearing = 2, diff = "welded"},
		dims = {L = 4.8, W = 1.92, H = 1.33, R = 0.35, track = 1.62},
		engine = {pitch = 0.78}, paint = 2,
	},
	{
		id = "raiden", name = "Raiden GT-R", class = "Super car", style = "super", price = 30000, level = 6,
		blurb = "Fast and grippy. Hard to unsettle, brutal once it slides.",
		spec = {mass = 1480, inertia = 2150, a = 1.25, b = 1.4, halfW = 1.0, front = 2.3, rear = 2.35, cgH = 0.42, R = 0.34, drag = 0.4},
		tune = {hp = 650, grip = 0.8, steer = 0.55, susp = 0.7, gearing = 2, diff = "lsd"},
		dims = {L = 4.6, W = 1.96, H = 1.18, R = 0.34, track = 1.66},
		engine = {pitch = 1.3}, paint = 7,
	},
}
function Config.car(id)
	for _, c in ipairs(Config.Cars) do if c.id == id then return c end end
	return Config.Cars[1]
end

-- Customization choices. Every one changes the real car.
Config.Paints = {
	{"Arctic White", Color3.fromRGB(235, 238, 242)}, {"Rosso Red", Color3.fromRGB(200, 25, 35)}, {"Midnight Black", Color3.fromRGB(22, 23, 27)},
	{"Bayside Blue", Color3.fromRGB(20, 70, 190)}, {"Lime Rush", Color3.fromRGB(120, 210, 40)}, {"Sunset Orange", Color3.fromRGB(240, 110, 20)},
	{"Gunmetal", Color3.fromRGB(75, 80, 88)}, {"Royal Purple", Color3.fromRGB(100, 40, 170)}, {"Sakura Pink", Color3.fromRGB(240, 120, 170)},
	{"Racing Yellow", Color3.fromRGB(250, 205, 30)}, {"Teal Wave", Color3.fromRGB(20, 160, 160)}, {"Silver", Color3.fromRGB(180, 185, 192)},
}
Config.Finishes = {
	{"Gloss", 0.12, 0}, {"Matte", 0, 0}, {"Metallic", 0.28, 0.06}, {"Pearl", 0.32, 0.14}, {"Chrome", 0.65, 0.25},
}
Config.WheelStyles = {"Five Spoke", "Mesh", "Deep Dish", "Turbine"}
Config.WheelColors = {
	{"Silver", Color3.fromRGB(190, 192, 198)}, {"Gunmetal", Color3.fromRGB(60, 62, 68)}, {"Black", Color3.fromRGB(20, 20, 22)},
	{"Bronze", Color3.fromRGB(150, 110, 50)}, {"Gold", Color3.fromRGB(210, 170, 60)}, {"White", Color3.fromRGB(240, 240, 240)},
	{"Red", Color3.fromRGB(200, 30, 40)}, {"Blue", Color3.fromRGB(40, 90, 210)},
}
Config.Tints = {{"Clear", 0.55}, {"Light", 0.35}, {"Dark", 0.15}, {"Limo", 0.04}} -- glass transparency
Config.Spoilers = {"None", "Ducktail", "GT Wing", "Big Wing"}
Config.FrontBumpers = {"Stock", "Lip", "Aggressive"}
Config.RearBumpers = {"Stock", "Diffuser"}
Config.Skirts = {"Off", "On"}
Config.Exhausts = {"Single", "Dual", "Quad", "Side Pipes"}
Config.Decals = {"None", "Racing Stripes", "Side Stripe", "Two-Tone", "Drift Kanji"}
Config.Interiors = {{"Black", Color3.fromRGB(25, 25, 28)}, {"Red", Color3.fromRGB(150, 20, 25)}, {"Tan", Color3.fromRGB(170, 130, 90)}, {"Blue", Color3.fromRGB(30, 50, 120)}}
Config.Heights = {{"Slammed", -0.07}, {"Low", -0.035}, {"Stock", 0}, {"Lifted", 0.05}} -- metres
Config.Underglow = {{"Off"}, {"Blue", Color3.fromRGB(40, 120, 255)}, {"Pink", Color3.fromRGB(255, 60, 200)}, {"Green", Color3.fromRGB(40, 255, 120)}, {"Purple", Color3.fromRGB(150, 60, 255)}, {"Orange", Color3.fromRGB(255, 130, 30)}}

-- The order of the options in the garage, and how many choices each has.
Config.CustomOptions = {
	{key = "paint", label = "Paint", list = Config.Paints},
	{key = "finish", label = "Finish", list = Config.Finishes},
	{key = "wheels", label = "Wheels", list = Config.WheelStyles},
	{key = "wheelColor", label = "Wheel colour", list = Config.WheelColors},
	{key = "tint", label = "Window tint", list = Config.Tints},
	{key = "spoiler", label = "Spoiler", list = Config.Spoilers},
	{key = "front", label = "Front bumper", list = Config.FrontBumpers},
	{key = "rear", label = "Rear bumper", list = Config.RearBumpers},
	{key = "skirts", label = "Side skirts", list = Config.Skirts},
	{key = "exhaust", label = "Exhaust", list = Config.Exhausts},
	{key = "decal", label = "Decals", list = Config.Decals},
	{key = "number", label = "Race number", count = 100},
	{key = "interior", label = "Interior", list = Config.Interiors},
	{key = "height", label = "Suspension", list = Config.Heights},
	{key = "glow", label = "Underglow", list = Config.Underglow},
}
function Config.defaultCustom(carId)
	local c = Config.car(carId)
	return {
		paint = c.paint or 1, finish = 1, wheels = 1, wheelColor = 1, tint = 2, spoiler = c.style == "super" and 3 or 1,
		front = 1, rear = 1, skirts = 1, exhaust = c.style == "muscle" and 3 or 2, decal = 1, number = 7, interior = 1, height = 3, glow = 1,
	}
end
function Config.cleanCustom(carId, t)
	local d = Config.defaultCustom(carId)
	if type(t) ~= "table" then return d end
	for _, o in ipairs(Config.CustomOptions) do
		local v = tonumber(t[o.key])
		local n = o.count or #o.list
		if v then
			v = math.floor(v)
			if o.key == "number" then d.number = math.clamp(v, 0, 99) elseif v >= 1 and v <= n then d[o.key] = v end
		end
	end
	return d
end

-- Maps. The parts live in Workspace.Maps.<id>; MapData (generated) has their lines and checkpoints.
Config.Maps = {
	{id = "circuit", name = "Apex Drift Circuit", blurb = "Professional drift circuit: grandstands, clipping zones, floodlights.", level = 1},
	{id = "city", name = "Neon District", blurb = "Night city streets: neon storefronts, intersections and a parking lot.", level = 2},
	{id = "touge", name = "Mount Haruna Pass", blurb = "Mountain road: hairpins, guardrails, forest, a tunnel and a long drop.", level = 3},
}
function Config.map(id)
	for _, m in ipairs(Config.Maps) do if m.id == id then return m end end
	return Config.Maps[1]
end

-- Game modes: which maps they run on and their rules.
Config.Modes = {
	{id = "free", name = "Free Roam", blurb = "Drive anywhere. Drift for fun, no timer.", maps = {"circuit", "city", "touge"}},
	{id = "practice", name = "Practice", blurb = "Live telemetry: drift angle, slip, revs and grip. Learn the car.", maps = {"circuit", "city", "touge"}},
	{id = "challenge", name = "Drift Challenge", blurb = "90 seconds. Score as much as you can. Bronze, silver, gold.", maps = {"circuit", "city", "touge"}, time = 90},
	{id = "competition", name = "Drift Competition", blurb = "Judged run through the clipping zones. Angle, speed, line and style.", maps = {"circuit", "touge"}},
	{id = "timeattack", name = "Time Attack", blurb = "Through every checkpoint, against the clock and your ghost.", maps = {"circuit", "city", "touge"}},
	{id = "touge", name = "Touge Battle", blurb = "Race a rival down the mountain. First to the bottom wins.", maps = {"touge"}},
}
function Config.mode(id)
	for _, m in ipairs(Config.Modes) do if m.id == id then return m end end
	return Config.Modes[1]
end
Config.ChallengeTargets = {
	circuit = {25000, 60000, 110000}, city = {20000, 50000, 95000}, touge = {20000, 50000, 90000},
}
Config.TimeAttackLaps = {circuit = 2, city = 1, touge = 1}
Config.CompetitionLaps = {circuit = 2, touge = 1}
Config.RivalPace = {0.80, 0.88, 0.95} -- rival speed against the "perfect" speed, by player level band

-- Rewards (the server checks and pays them).
Config.Rewards = {
	cashPerPoint = 1 / 25, xpPerPoint = 1 / 40,
	timeAttackCash = 400, timeAttackXP = 300, pbBonusCash = 500,
	tougeWinCash = 2500, tougeWinXP = 1500, tougeLoseCash = 600, tougeLoseXP = 300,
	medalCash = {300, 900, 2000},
}
Config.StartingCash = 2500
function Config.levelFromXP(xp) return math.floor(math.sqrt(math.max(0, xp) / 400)) + 1 end
function Config.xpForLevel(level) return (level - 1) ^ 2 * 400 end

Config.Achievements = {
	{id = "first", name = "First Slide", text = "Bank your first drift."},
	{id = "chain10k", name = "Ten Thousand", text = "Bank a single drift worth 10,000."},
	{id = "chain50k", name = "Drift King", text = "Bank a single drift worth 50,000."},
	{id = "gold", name = "Gold Standard", text = "Win gold in a Drift Challenge."},
	{id = "perfect", name = "Clipping Point", text = "Drift a whole zone: PERFECT ZONE."},
	{id = "touge", name = "Downhill Legend", text = "Win a Touge Battle."},
	{id = "garage", name = "Collector", text = "Buy a new car."},
	{id = "level5", name = "Pro Driver", text = "Reach level 5."},
}

-- Times of day and weather.
Config.Times = {
	{name = "Day", clock = 13.5, brightness = 3, ambient = Color3.fromRGB(110, 115, 125), outdoor = Color3.fromRGB(140, 140, 150), tint = Color3.fromRGB(255, 252, 245), exposure = 0},
	{name = "Golden Hour", clock = 17.6, brightness = 2.6, ambient = Color3.fromRGB(120, 95, 80), outdoor = Color3.fromRGB(160, 120, 90), tint = Color3.fromRGB(255, 225, 190), exposure = 0.1},
	{name = "Sunset", clock = 18.4, brightness = 1.6, ambient = Color3.fromRGB(100, 70, 90), outdoor = Color3.fromRGB(120, 80, 100), tint = Color3.fromRGB(255, 200, 190), exposure = 0.2},
	{name = "Night", clock = 0.5, brightness = 1, ambient = Color3.fromRGB(40, 45, 70), outdoor = Color3.fromRGB(55, 60, 90), tint = Color3.fromRGB(215, 225, 255), exposure = 0.35},
}
Config.Weathers = {
	{name = "Clear", grip = 1, rain = 0, fog = 0, clouds = 0.2},
	{name = "Cloudy", grip = 1, rain = 0, fog = 0.15, clouds = 0.75},
	{name = "Rain", grip = 0.8, rain = 1, fog = 0.3, clouds = 0.95},
	{name = "Fog", grip = 0.95, rain = 0, fog = 0.75, clouds = 0.6},
}

Config.DefaultSettings = {
	quality = 3,        -- 1 Low, 2 Medium, 3 High, 4 Ultra
	master = 0.8, music = 0.5,
	steerSens = 1, camShake = 1, effects = 1, assist = 1, units = 1, -- units 1 km/h, 2 mph
	time = 4, weather = 1, dynamic = 0, camera = 1, handbrakeKey = 1, -- handbrake 1 Space, 2 Shift
}

-- Sounds. Roblox only plays sounds from its own library: pick engine sounds in the Creator Store (Toolbox, Audio)
-- and paste the ids here. With an empty id that layer stays silent; everything else still works.
Config.Sounds = {
	engine = "",       -- a steady engine loop (its speed follows the revs)
	idle = "",         -- engine idling
	skid = "",         -- tyre squeal loop
	music = "",        -- background music
	rain = "",         -- rain loop
	wind = "",         -- wind loop
	impact = "rbxasset://sounds/swoosh.wav",
	shift = "rbxasset://sounds/clickfast.wav",
	ui = "rbxasset://sounds/clickfast.wav",
	beep = "rbxasset://sounds/electronicpingshort.wav",
}

return Config
