-- Every track: its shape (control points of a closed loop, in studs: x, height, z),
-- the special sections on it, and the look of the space around it.
-- Positions along a track are fractions of a lap (0..1). Tracks with auto = true get their pads,
-- recharge strips, rocks, debris and energy curtains placed by autoFeatures() in TrackData.
-- Same shapes as the browser game (1 metre there = 1 stud here).

local function ring(count, fn)
	local out = {}
	for i = 0, count - 1 do
		out[#out + 1] = fn(i / count * math.pi * 2, i)
	end
	return out
end

local C = Color3.fromRGB

local Tracks = {}

Tracks.list = {
	{
		id = "highway", name = "Asteroid Highway", blurb = "Blue space, giant rocks, a corkscrew and a split road.",
		ctrl = {
			{0, 0, 0}, {360, 0, 0}, {720, 14, -30}, {1010, 70, -190}, {1120, 120, -470},
			{1010, 100, -740}, {760, 40, -850}, {520, -30, -760}, {420, -70, -540}, {200, -60, -420},
			{-20, -30, -560}, {-250, 20, -540}, {-450, 70, -680}, {-700, 100, -760}, {-900, 80, -560},
			{-880, 40, -300}, {-720, 10, -90}, {-440, 0, 0},
		},
		feat = {
			twists = { {a = 0.04, b = 0.1, turns = 1} },
			narrow = { {a = 0.655, b = 0.715, hw = 9.5} },
			split = {a = 0.262, b = 0.348, hw = 22, island = 2.6},
			bridge = {a = 0.43, b = 0.47},
			pads = {
				{f = 0.018, d = 0}, {f = 0.118, d = -6}, {f = 0.198, d = -5}, {f = 0.288, d = -12}, {f = 0.318, d = -12},
				{f = 0.79, d = -4}, {f = 0.865, d = 6}, {f = 0.955, d = -5},
			},
			recharge = {
				{a = 0.15, b = 0.168, d0 = -11, d1 = -3}, {a = 0.28, b = 0.33, d0 = 7, d1 = 17},
				{a = 0.9, b = 0.918, d0 = 2, d1 = 11},
			},
			rocks = {
				{f = 0.135, d = 8, r = 3}, {f = 0.185, d = 9, r = 3.2}, {f = 0.24, d = 7, r = 2.6},
				{f = 0.62, d = 6, r = 3.2}, {f = 0.775, d = 7, r = 3}, {f = 0.8, d = 9.5, r = 2.6},
				{f = 0.845, d = 6, r = 3.4}, {f = 0.893, d = -8, r = 3}, {f = 0.975, d = 8, r = 2.8},
			},
			movers = {
				{f = 0.218, c = 0, amp = 8.5, w = 0.6, ph = 0.4, r = 2.3}, {f = 0.636, c = 0, amp = 8, w = 0.7, ph = 2.1, r = 2.2},
				{f = 0.822, c = 0, amp = 9, w = 0.55, ph = 4.0, r = 2.4},
			},
			barriers = { {f = 0.372, side = -1}, {f = 0.398, side = 1}, {f = 0.745, side = 1}, {f = 0.938, side = 1} },
		},
		theme = {
			ambient = C(40, 60, 120), fog = C(10, 28, 70), neon = C(60, 170, 255), deck = C(34, 40, 56), rock = C(120, 118, 125),
			seed = 3,
			planets = {
				{r = 900, at = {5200, 900, -2600}, color = C(70, 130, 230), ring = true, tilt = 0.3},
				{r = 260, at = {-1700, 600, 1500}, color = C(190, 90, 50)},
				{r = 500, at = {-3800, -1000, -3600}, color = C(150, 210, 240)},
			},
		},
	},
	{
		id = "nebula", name = "Nebula Rush", blurb = "A long, fast run through pink and purple clouds.", auto = true, seed = 21, rocks = 8,
		ctrl = {
			{0, 0, 0}, {650, 0, 0}, {1250, 30, -90}, {1750, 110, -380}, {1950, 170, -820}, {1820, 150, -1270},
			{1420, 70, -1560}, {880, -10, -1620}, {420, -80, -1420}, {40, -110, -1520}, {-420, -70, -1780},
			{-980, 10, -1720}, {-1400, 80, -1360}, {-1520, 110, -860}, {-1280, 70, -400}, {-720, 20, -90},
		},
		feat = {
			twists = { {a = 0.045, b = 0.1, turns = 1} },
			bridge = {a = 0.56, b = 0.6},
			split = {a = 0.3, b = 0.37, hw = 22, island = 2.6},
		},
		theme = {
			ambient = C(110, 50, 120), fog = C(42, 13, 61), neon = C(255, 90, 210), deck = C(44, 34, 56), rock = C(170, 150, 185),
			seed = 37,
			planets = {
				{r = 950, at = {-4800, 1200, -4200}, color = C(220, 90, 190), tilt = -0.25},
				{r = 400, at = {3800, 700, 1600}, color = C(90, 220, 210)},
				{r = 220, at = {1600, -700, -4000}, color = C(220, 110, 140)},
			},
		},
	},
	{
		id = "blackhole", name = "Black Hole Circuit", blurb = "Dark, tight and twisty, next to a giant black hole.", auto = true, seed = 33, rocks = 7, barriers = 3,
		ctrl = {
			{0, 0, 0}, {320, 0, 0}, {560, 20, -110}, {640, 50, -380}, {500, 80, -600}, {250, 60, -620},
			{80, 20, -760}, {120, -20, -1020}, {380, -40, -1130}, {620, -10, -1300}, {520, 30, -1560},
			{180, 60, -1600}, {-150, 70, -1440}, {-260, 40, -1150}, {-480, 10, -950}, {-560, -10, -620},
			{-440, -10, -300}, {-220, 0, -40},
		},
		feat = {
			twists = { {a = 0.035, b = 0.085, turns = 1}, {a = 0.585, b = 0.63, turns = -1} },
			narrow = { {a = 0.84, b = 0.89, hw = 10} },
		},
		theme = {
			ambient = C(70, 40, 90), fog = C(18, 6, 8), neon = C(255, 140, 60), deck = C(36, 30, 34), rock = C(150, 135, 128),
			seed = 71,
			blackHole = {at = {-2600, 900, -3600}, r = 650},
			planets = { {r = 220, at = {3200, -600, 1400}, color = C(200, 80, 40)} },
		},
	},
	{
		id = "ring", name = "Planetary Ring", blurb = "Fly a giant circle high above a ringed planet.", auto = true, seed = 47, rocks = 8,
		ctrl = ring(16, function(a)
			local r = 1150 + 250 * math.sin(3 * a)
			return {r * math.sin(a), 140 * math.sin(2 * a + 0.6) + 40, -1150 + r * math.cos(a)}
		end),
		feat = {
			twists = { {a = 0.43, b = 0.48, turns = 1} },
			split = {a = 0.68, b = 0.75, hw = 22, island = 2.6},
			bridge = {a = 0.2, b = 0.24},
		},
		theme = {
			ambient = C(60, 110, 130), fog = C(11, 38, 48), neon = C(90, 230, 255), deck = C(32, 44, 52), rock = C(190, 180, 160),
			seed = 113,
			planets = {
				{r = 900, at = {0, -1300, -1150}, color = C(220, 170, 90), ring = true, tilt = 0.12},
				{r = 200, at = {3000, 500, -4000}, color = C(140, 200, 250)},
			},
		},
	},
	{
		id = "storm", name = "Galaxy Storm", blurb = "A figure eight under a blazing galaxy. The road crosses itself.", auto = true, seed = 59, rocks = 9, movers = 5,
		ctrl = ring(18, function(a)
			return {1250 * math.sin(a), 75 * math.cos(a) + 55 * math.sin(3 * a), -760 * math.sin(2 * a)}
		end),
		feat = {
			twists = { {a = 0.14, b = 0.19, turns = 1}, {a = 0.64, b = 0.69, turns = -1} },
			narrow = { {a = 0.4, b = 0.45, hw = 10} },
		},
		theme = {
			ambient = C(80, 90, 160), fog = C(16, 20, 54), neon = C(140, 160, 255), deck = C(34, 36, 56), rock = C(180, 185, 210),
			seed = 151, storm = true,
			planets = {
				{r = 800, at = {4600, -1000, 2400}, color = C(120, 170, 255), tilt = 0.3},
				{r = 330, at = {-3400, 1000, -2600}, color = C(230, 100, 220), tilt = -0.2},
			},
		},
	},
}

function Tracks.find(id)
	for _, t in ipairs(Tracks.list) do
		if t.id == id then return t end
	end
	return nil
end

function Tracks.index(id)
	for i, t in ipairs(Tracks.list) do
		if t.id == id then return i end
	end
	return 1
end

return Tracks
