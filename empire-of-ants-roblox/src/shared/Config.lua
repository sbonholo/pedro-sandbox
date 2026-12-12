--!strict
-- Empire of Ants: shared tuning values. Change numbers here, not inside systems.
local Config = {}

Config.VERSION = 1

-- World (1 stud is roughly 1.5 mm, so the queen is about 1 cm long)
Config.WORLD = {
	HalfSize = 600, -- the backyard lawn spans -600..600 on X and Z
	SurfaceY = 0,
	SoilBottom = -200,
	BedrockBottom = -216,
}

-- Each player gets their own patch of the lawn for their colony
Config.PLOTS = {
	Vector3.new(-290, 0, -250),
	Vector3.new(290, 0, -250),
	Vector3.new(-290, 0, 300),
	Vector3.new(290, 0, 300),
}
Config.PLOT_RADIUS = 240

Config.QUEEN = {
	Scale = 0.85,
	WalkSpeed = 12,
	SprintSpeed = 20,
	DigPush = 6,
	ClimbSpeed = 8,
	JumpHeight = 2.4,
	MaxHealth = 100,
}

Config.DIG = {
	TickRate = 0.1, -- seconds between soil bites
	Reach = 3.4, -- how far in front of the queen the soil opens
	Sizes = {
		{ Name = "Tunnel", Radius = 4.7 },
		{ Name = "Wide", Radius = 6.5 },
		{ Name = "Chamber", Radius = 9.5 },
	},
	NodeSpacing = 4,
	PitchMin = -88,
	PitchMax = 65,
	BaseBitesPerSecond = 6,
}

-- Soil types (Roblox terrain materials) and how fast they dig. Rate 0 = cannot dig.
Config.SOIL = {
	[Enum.Material.Ground] = { Name = "Soft soil", Rate = 1.0 },
	[Enum.Material.LeafyGrass] = { Name = "Topsoil", Rate = 1.0 },
	[Enum.Material.Grass] = { Name = "Topsoil", Rate = 1.0 },
	[Enum.Material.Mud] = { Name = "Dense soil", Rate = 0.6 },
	[Enum.Material.Sand] = { Name = "Sand", Rate = 1.6, Unstable = true },
	[Enum.Material.Sandstone] = { Name = "Clay", Rate = 0.4 },
	[Enum.Material.Rock] = { Name = "Rocky ground", Rate = 0.2 },
	[Enum.Material.Basalt] = { Name = "Bedrock", Rate = 0 },
	[Enum.Material.Concrete] = { Name = "Concrete", Rate = 0 },
	[Enum.Material.Pavement] = { Name = "Concrete", Rate = 0 },
	[Enum.Material.Asphalt] = { Name = "Asphalt", Rate = 0 },
	[Enum.Material.Brick] = { Name = "Brick", Rate = 0 },
}

Config.CHAMBERS = {
	Queen = { Display = "Queen Chamber", Max = 1, Housing = 6, Light = Color3.fromRGB(255, 196, 140), Desc = "The heart of the colony. The queen lays eggs here." },
	Nursery = { Display = "Nursery", Max = 4, Brood = 14, Light = Color3.fromRGB(255, 232, 200), Desc = "Workers raise eggs, larvae and pupae here." },
	Food = { Display = "Food Storage", Max = 4, FoodCap = 160, Light = Color3.fromRGB(240, 200, 120), Desc = "Workers stack food here. Raises food storage." },
	Worker = { Display = "Worker Chamber", Max = 6, Housing = 14, Light = Color3.fromRGB(210, 190, 160), Desc = "Room for 14 more ants." },
	Soldier = { Display = "Soldier Chamber", Max = 3, Housing = 8, Light = Color3.fromRGB(230, 150, 120), Desc = "Barracks. Soldiers rest here." },
	Main = { Display = "Main Hall", Max = 1, Housing = 10, Light = Color3.fromRGB(220, 205, 175), Desc = "Connects the colony. Room for 10 ants." },
	Expansion = { Display = "Expansion", Max = 10, Housing = 10, Light = Color3.fromRGB(200, 190, 170), Desc = "Extra room for 10 ants." },
}
Config.CHAMBER_ORDER = { "Queen", "Nursery", "Food", "Worker", "Soldier", "Main", "Expansion" }
Config.CHAMBER_CHECK_RADIUS = 7.5
Config.CHAMBER_MIN_AIR = 0.55
Config.CHAMBER_MIN_SPACING = 15
Config.CHAMBER_MIN_DEPTH = 10

Config.BASE = {
	Housing = 0,
	Brood = 6,
	FoodCap = 60,
	StartFood = 32, -- the queen's body reserves feed her first brood
}

Config.CASTES = {
	Worker = { Display = "Worker", Scale = 0.42, Speed = 9, EggCost = 4, LarvaFood = 2, Level = 1, HP = 40, Damage = 3, Desc = "Collects food, raises brood, keeps tunnels clean." },
	Scout = { Display = "Scout", Scale = 0.4, Speed = 13, EggCost = 5, LarvaFood = 2, Level = 2, HP = 35, Damage = 3, Desc = "Explores far away and finds new food." },
	Soldier = { Display = "Soldier", Scale = 0.6, Speed = 8.5, EggCost = 9, LarvaFood = 5, Level = 3, HP = 160, Damage = 20, Desc = "Huge head and jaws. Hunts down beetles and spiders that raid your nest." },
}
Config.CASTE_ORDER = { "Worker", "Scout", "Soldier" }

Config.BROOD = {
	EggTime = 25,
	LarvaTime = 40,
	PupaTime = 30,
	LayCooldown = 2.5,
}

Config.LEVELS = { 0, 5, 12, 25, 50, 100, 200, 400 } -- population needed for each colony level

Config.UPGRADES = {
	Digging = { Display = "Strong Mandibles", Desc = "+25% digging speed per level", Costs = { 40, 90, 180 } },
	Brood = { Display = "Royal Jelly", Desc = "Brood grows 20% faster per level", Costs = { 50, 110, 220 } },
	Foraging = { Display = "Trail Pheromones", Desc = "Ants walk 15% faster per level", Costs = { 40, 90, 180 } },
}
Config.UPGRADE_ORDER = { "Digging", "Brood", "Foraging" }

Config.FOOD = {
	Crumb = { Display = "Bread crumb", Value = 2, Pieces = 14 },
	Sugar = { Display = "Sugar crystal", Value = 3, Pieces = 5 },
	Seed = { Display = "Seed", Value = 4, Pieces = 6 },
	Apple = { Display = "Apple piece", Value = 3, Pieces = 30 },
	Cookie = { Display = "Cookie", Value = 3, Pieces = 90 },
	Insect = { Display = "Dead insect", Value = 5, Pieces = 14 },
}

-- Raiders: insects that attack colonies above ground. Soldiers fight them.
-- They never enter tunnels, and at worst steal a little food: never a wipe-out.
Config.ENEMIES = {
	Beetle = { Display = "ground beetle", Scale = 1.45, Speed = 7, HP = 220, Damage = 16, BiteEvery = 1.0, Steal = 14, Weight = 6 },
	Spider = { Display = "wolf spider", Scale = 1.5, Speed = 12, HP = 140, Damage = 24, BiteEvery = 0.9, Steal = 10, Weight = 4 },
}
Config.RAIDS = {
	MinPopulation = 12, -- raids start once soldiers are unlocked (colony level 3)
	FirstDelay = 150, -- seconds after a colony first qualifies
	Interval = { 150, 260 },
	MaxActive = 2,
	SpawnDistance = { 190, 260 },
	SoldierSight = 70,
	WorkerFlee = 16,
	QueenDamage = 9,
	QueenBite = 22,
	QueenBiteCooldown = 0.7,
}
Config.FOOD_TARGET_COUNT = 36 -- food sources kept on the lawn
Config.FOOD_DISCOVER_RADIUS = 28

Config.SPECIES = {
	Garden = {
		Display = "Black Garden Ant",
		Body = Color3.fromRGB(46, 35, 30),
		Gaster = Color3.fromRGB(38, 30, 27),
		Leg = Color3.fromRGB(70, 53, 42),
		Mandible = Color3.fromRGB(96, 56, 32),
	},
}

Config.SAVE_INTERVAL = 90

return Config
