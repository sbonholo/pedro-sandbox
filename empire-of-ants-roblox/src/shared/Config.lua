--!strict
-- Empire of Ants: shared tuning values. Change numbers here, not inside systems.
local Config = {}

Config.VERSION = 1

-- World (1 stud is roughly 1.5 mm, so the queen is about 1 cm long)
Config.WORLD = {
	HalfSize = 1500, -- the backyard lawn spans -1500..1500 on X and Z
	OldHalfSize = 600, -- size before the big expansion (Studio place upgrade)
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

-- ---------------------------------------------------------------- the forest
-- The whole game takes place on a forest floor seen by an ant. Colonies live
-- in the Woodland Floor around the Mother Oak; eight regions surround it.
-- Rects = { x1, z1, x2, z2 } areas (first match wins). Ground = top soil mix,
-- Grass = share of grass blades kept, Plants = how many ferns / mushrooms /
-- leaves to scatter, Food = what workers find there.
Config.FOREST = {
	RegionOrder = { "Woodland", "Dense", "Ancient", "Rocky", "LogValley", "Stream", "Mushroom", "Clearing" },
	Regions = {
		Woodland = {
			Display = "Woodland Floor", Color = Color3.fromRGB(92, 120, 66),
			Desc = "Home. Soft soil under the Mother Oak, with seeds, acorns and berries.",
			Rects = { { -640, -640, 640, 640 } },
			Ground = { Moss = 0.3, Mud = 0.15 }, Grass = 0.85,
			Plants = { Fern = 40, Mushroom = 14, Leaf = 140, Acorn = 30, Stump = 2, Flower = 0 },
			Food = { Seed = 4, Acorn = 2, Berry = 2, Mushroom = 1.5, Sugar = 1 },
		},
		Dense = {
			Display = "Dense Forest", Color = Color3.fromRGB(50, 88, 46),
			Desc = "Thick ferns and moss between huge trunks. More acorns and berries.",
			Rects = { { -500, -1500, 500, -640 } },
			Ground = { Moss = 0.5, Mud = 0.2 }, Grass = 0.25,
			Plants = { Fern = 70, Mushroom = 18, Leaf = 90, Acorn = 24, Stump = 2, Flower = 0 },
			Food = { Acorn = 3, Berry = 3, Mushroom = 2, Seed = 1 },
		},
		Ancient = {
			Display = "Ancient Forest", Color = Color3.fromRGB(64, 78, 52),
			Desc = "Gigantic old trees with enormous roots. Rare glowing mushrooms grow here.",
			Rects = { { -1500, -1500, -500, -640 } },
			Ground = { Moss = 0.7, Mud = 0.15 }, Grass = 0.08,
			Plants = { Fern = 45, Mushroom = 22, Glow = 12, Leaf = 60, Acorn = 30, Stump = 1, Flower = 0 },
			Food = { Acorn = 4, Mushroom = 3, Berry = 1 },
		},
		Rocky = {
			Display = "Rocky Forest", Color = Color3.fromRGB(120, 116, 108),
			Desc = "Boulders, hard stony soil and a hidden cave full of crystals.",
			Rects = { { 500, -1500, 1500, -640 } },
			Ground = { Rock = 0.35, Moss = 0.15 }, Grass = 0.2,
			Plants = { Fern = 18, Mushroom = 6, Leaf = 30, Cone = 40, Stump = 1, Flower = 0 },
			Food = { Seed = 3, Berry = 1 },
		},
		LogValley = {
			Display = "Fallen Log Valley", Color = Color3.fromRGB(112, 84, 58),
			Desc = "Enormous fallen trees, shelf fungus and bugs hiding in the rotting wood.",
			Rects = { { -1500, -640, -640, 640 } },
			Ground = { Moss = 0.35, Mud = 0.25 }, Grass = 0.3,
			Plants = { Fern = 35, Mushroom = 20, Leaf = 80, Acorn = 10, Stump = 2, Flower = 0 },
			Food = { Mushroom = 2, Berry = 2, Seed = 1, Acorn = 1 },
		},
		Stream = {
			Display = "Forest Stream", Color = Color3.fromRGB(70, 120, 140),
			Desc = "A cool stream runs into a pond. Wet soil, smooth stones, berries on the banks.",
			Rects = { { 640, -640, 1500, 640 }, { 500, 640, 1500, 1500 } },
			Ground = { Mud = 0.45, Moss = 0.2 }, Grass = 0.45,
			Plants = { Fern = 40, Mushroom = 8, Leaf = 50, Acorn = 6, Stump = 1, Flower = 6 },
			Food = { Berry = 3, Seed = 2, Sugar = 1 },
		},
		Mushroom = {
			Display = "Mushroom Grove", Color = Color3.fromRGB(150, 96, 70),
			Desc = "A damp, misty grove full of mushrooms of every kind.",
			Rects = { { -1500, 640, -500, 1500 } },
			Ground = { Mud = 0.5, Moss = 0.35 }, Grass = 0.12,
			Plants = { Fern = 30, Mushroom = 90, Glow = 6, Leaf = 50, Acorn = 6, Stump = 2, Flower = 0 },
			Food = { Mushroom = 6, Berry = 1 },
		},
		Clearing = {
			Display = "Forest Clearing", Color = Color3.fromRGB(150, 178, 82),
			Desc = "Open sunny ground with tall grass, wildflowers, nectar and seeds.",
			Rects = { { -500, 640, 500, 1500 } },
			Ground = { Grass = 0.6, Moss = 0.1 }, Grass = 1,
			Plants = { Fern = 10, Mushroom = 4, Leaf = 40, Acorn = 4, Stump = 0, Flower = 40 },
			Food = { Seed = 4, Sugar = 4, Berry = 2, Apple = 1 },
		},
	},
	-- giant trees: x, z, trunk radius, kind (Oak, Pine, Birch, Ancient). The first is the Mother Oak.
	Trees = {
		{ 0, 25, 95, "Mother" },
		{ 0, -560, 70, "Birch" }, { 0, 600, 72, "Oak" }, { -600, 25, 62, "Pine" }, { 600, 25, 60, "Birch" },
		{ -330, -820, 90, "Oak" }, { 10, -930, 110, "Oak" }, { 300, -800, 80, "Birch" }, { -150, -1180, 120, "Pine" },
		{ 220, -1210, 100, "Oak" }, { -380, -1380, 90, "Birch" }, { 420, -1380, 105, "Pine" }, { 0, -1420, 70, "Birch" },
		{ -1050, -1060, 300, "Ancient" }, { -700, -1270, 200, "Ancient" }, { -1300, -650, 170, "Ancient" },
		{ 650, -1200, 80, "Pine" }, { 880, -1380, 70, "Pine" }, { 1360, -1200, 90, "Pine" },
		{ 800, -320, 80, "Birch" }, { 830, 260, 90, "Oak" }, { 1360, 280, 70, "Birch" }, { 1370, -460, 80, "Oak" },
		{ 0, 1380, 90, "Oak" },
		{ -1250, 820, 110, "Oak" }, { -850, 1310, 90, "Oak" }, { -1330, 1330, 80, "Birch" },
		{ -1380, -120, 75, "Pine" }, { 780, 1300, 85, "Birch" },
	},
	-- fallen logs: x1, z1, x2, z2, radius
	Logs = {
		{ -1440, -330, -920, -180, 85 },
		{ -1350, 180, -880, 380, 110 },
		{ -1060, -80, -780, -20, 60 },
		{ 300, -1000, 560, -1080, 45 },
	},
	-- old stumps: x, z, radius
	Stumps = {
		{ -560, -560, 60 }, { 560, -560, 55 }, { 560, 560, 55 }, { -150, -760, 70 }, { 600, -950, 55 },
		{ -800, -450, 60 }, { -1100, 1050, 60 }, { -700, 1000, 50 }, { 1300, 800, 55 },
	},
	-- the stream (a line of points from the north edge) and the pond it fills
	Stream = { { 1250, -1520 }, { 1160, -1120 }, { 1080, -720 }, { 1130, -300 }, { 1030, 100 }, { 1080, 500 }, { 1100, 880 } },
	StreamWidth = 64,
	Pond = { 1100, 1110, 230 },
	-- a stone outcrop with a crystal cave inside
	Cave = { 960, -1060, 150 },
}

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
	[Enum.Material.Limestone] = { Name = "Ant hill soil", Rate = 1.5 },
	[Enum.Material.LeafyGrass] = { Name = "Topsoil", Rate = 1.0 },
	[Enum.Material.Grass] = { Name = "Topsoil", Rate = 1.0 },
	[Enum.Material.Mud] = { Name = "Dense soil", Rate = 0.6 },
	[Enum.Material.Sand] = { Name = "Sand", Rate = 1.6, Unstable = true },
	[Enum.Material.Sandstone] = { Name = "Clay", Rate = 0.4 },
	[Enum.Material.Rock] = { Name = "Rocky ground", Rate = 0.2 },
	[Enum.Material.Slate] = { Name = "Stone", Rate = 0.2 },
	[Enum.Material.WoodPlanks] = { Name = "Tree root", Rate = 0.35 },
	[Enum.Material.Basalt] = { Name = "Bedrock", Rate = 0 },
	[Enum.Material.Concrete] = { Name = "Concrete", Rate = 0 },
	[Enum.Material.Pavement] = { Name = "Concrete", Rate = 0 },
	[Enum.Material.Asphalt] = { Name = "Asphalt", Rate = 0 },
	[Enum.Material.Brick] = { Name = "Brick", Rate = 0 },
}

Config.CHAMBERS = {
	Queen = { Display = "Queen Chamber", Max = 1, Housing = 6, Light = Color3.fromRGB(255, 196, 140), Desc = "The heart of the colony. The queen lays eggs here." },
	Nursery = { Display = "Nursery", Max = 20, Brood = 14, Light = Color3.fromRGB(255, 232, 200), Desc = "Workers raise eggs, larvae and pupae here." },
	Food = { Display = "Food Storage", Max = 20, FoodCap = 160, Light = Color3.fromRGB(240, 200, 120), Desc = "Workers stack food here. Raises food storage." },
	Worker = { Display = "Worker Chamber", Max = 50, Housing = 14, Light = Color3.fromRGB(210, 190, 160), Desc = "Room for 14 more ants." },
	Soldier = { Display = "Soldier Chamber", Max = 30, Housing = 8, Light = Color3.fromRGB(230, 150, 120), Desc = "Barracks. Soldiers rest here." },
	Main = { Display = "Main Hall", Max = 2, Housing = 10, Light = Color3.fromRGB(220, 205, 175), Desc = "Connects the colony. Room for 10 ants." },
	Expansion = { Display = "Expansion", Max = 50, Housing = 10, Light = Color3.fromRGB(200, 190, 170), Desc = "Extra room for 10 ants." },
	Mushroom = { Display = "Mushroom Garden", Max = 10, Housing = 2, FoodPerMin = 5, Light = Color3.fromRGB(190, 230, 170), Desc = "Workers grow fungus here. Makes 5 food every minute, rain or shine." },
	Healing = { Display = "Healing Chamber", Max = 5, Housing = 4, Light = Color3.fromRGB(150, 210, 255), Desc = "Hurt ants come here and heal 3 times faster." },
	RoyalNursery = { Display = "Royal Nursery", Max = 3, Brood = 8, Light = Color3.fromRGB(255, 214, 110), Desc = "Raises princesses and super soldiers 50% faster. Room for 8 more brood." },
}
Config.CHAMBER_ORDER = { "Queen", "Nursery", "Food", "Worker", "Soldier", "Main", "Expansion", "Mushroom", "Healing", "RoyalNursery" }
Config.HEALING_BOOST = 3 -- how much faster ants heal with a Healing Chamber
Config.ROYAL_BROOD_BOOST = 1.5 -- princess / super soldier brood speed with a Royal Nursery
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
	Worker = { Display = "Worker", Scale = 0.42, Speed = 9, EggCost = 4, LarvaFood = 2, Level = 1, HP = 40, Damage = 3, Desc = "Collects food, raises brood, digs new rooms, carries soil to the ant hill." },
	Scout = { Display = "Scout", Scale = 0.4, Speed = 13, EggCost = 5, LarvaFood = 2, Level = 2, HP = 35, Damage = 3, Desc = "Explores far away and finds new food and prey." },
	Soldier = { Display = "Soldier", Scale = 0.6, Speed = 8.5, EggCost = 9, LarvaFood = 5, Level = 3, HP = 160, Damage = 20, Fighter = true, Desc = "Huge head and jaws. Fights raiders and rival ants, hunts bugs for food." },
	SuperSoldier = { Display = "Super soldier", Scale = 0.85, Speed = 7.5, EggCost = 22, LarvaFood = 12, Level = 5, HP = 480, Damage = 55, Fighter = true, Pass = "SuperSoldiers", Desc = "A giant with a huge armored head. It plugs tunnels like a door and crushes raiders. Three soldiers in one." },
	Princess = { Display = "Princess", Scale = 0.78, Speed = 7, EggCost = 30, LarvaFood = 12, Level = 4, HP = 70, Damage = 5, Winged = true, Desc = "Young winged queen. Flies away in the mating flight to start a new colony (+Legacy)." },
	-- helper queens that joined your colony (not laid as eggs)
	Queen = { Display = "Helper queen", Scale = 0.8, Speed = 5, EggCost = 0, LarvaFood = 0, Level = 99, HP = 300, Damage = 10, Desc = "A queen that joined your colony. She lays eggs by herself." },
}
Config.CASTE_ORDER = { "Worker", "Scout", "Soldier", "SuperSoldier", "Princess" }

Config.BROOD = {
	EggTime = 25,
	LarvaTime = 40,
	PupaTime = 30,
	LayCooldown = 2.5,
}

Config.LEVELS = { 0, 5, 12, 25, 50, 100, 200, 400 } -- population needed for each colony level

Config.UPGRADES = {
	-- colony
	Digging = { Group = "Colony", Display = "Strong Mandibles", Desc = "+25% digging speed for you and your workers per level", Costs = { 40, 90, 180 } },
	Brood = { Group = "Colony", Display = "Royal Jelly", Desc = "Brood grows 20% faster per level", Costs = { 50, 110, 220 } },
	Foraging = { Group = "Colony", Display = "Trail Pheromones", Desc = "Ants walk 15% faster per level", Costs = { 40, 90, 180 } },
	-- ants
	Armor = { Group = "Ants", Display = "Tough Shells", Desc = "All ants get +25% health per level", Costs = { 60, 130, 260 } },
	Jaws = { Group = "Ants", Display = "Sharp Jaws", Desc = "All ants bite 25% harder per level", Costs = { 60, 130, 260 } },
	Carry = { Group = "Ants", Display = "Strong Backs", Desc = "Workers bring home 30% more food per trip per level", Costs = { 50, 110, 220 } },
	-- queen
	QueenHealth = { Group = "Queen", Display = "Royal Armor", Desc = "Queen gets +40 health per level", Costs = { 50, 110, 220 } },
	QueenBite = { Group = "Queen", Display = "Queen's Jaws", Desc = "Queen bites 40% harder per level", Costs = { 50, 110, 220 } },
	QueenSpeed = { Group = "Queen", Display = "Royal Legs", Desc = "Queen walks and runs 12% faster per level", Costs = { 40, 90, 180 } },
	Fertility = { Group = "Queen", Display = "Fertile Queen", Desc = "Queens lay eggs 25% faster per level (you and helper queens)", Costs = { 60, 130, 260 } },
}
Config.UPGRADE_ORDER = { "Digging", "Brood", "Foraging", "Armor", "Jaws", "Carry", "QueenHealth", "QueenBite", "QueenSpeed", "Fertility" }
Config.UPGRADE_GROUPS = { "Colony", "Ants", "Queen" }

Config.FOOD = {
	Crumb = { Display = "Plant bits", Value = 2, Pieces = 14 },
	Sugar = { Display = "Nectar drop", Value = 3, Pieces = 5 },
	Seed = { Display = "Seed", Value = 4, Pieces = 6 },
	Apple = { Display = "Fallen fruit", Value = 3, Pieces = 30 },
	Cookie = { Display = "Giant crabapple", Value = 3, Pieces = 90 },
	Mushroom = { Display = "Mushroom", Value = 4, Pieces = 16 },
	Insect = { Display = "Dead insect", Value = 5, Pieces = 14 },
	Acorn = { Display = "Acorn", Value = 4, Pieces = 24 },
	Berry = { Display = "Fallen berry", Value = 3, Pieces = 12 },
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
	QueenBite = 30,
	QueenBiteCooldown = 0.45,
	QueenBiteRange = 14, -- how far away the queen can reach with a bite
}
Config.FOOD_TARGET_COUNT = 80 -- food sources kept on the forest floor
Config.FOOD_DISCOVER_RADIUS = 28

-- Ant species. Players pick one when the game starts (switching keeps the
-- colony). Stats are multipliers: 1 = normal. Size changes how big the ants
-- look, Shape changes head/jaws/legs/gaster. Rival colonies use Fire and
-- Carpenter.
Config.SPECIES = {
	Garden = {
		Display = "Black Garden Ant", Latin = "Lasius niger",
		Body = Color3.fromRGB(46, 35, 30), Gaster = Color3.fromRGB(38, 30, 27), Leg = Color3.fromRGB(70, 53, 42), Mandible = Color3.fromRGB(96, 56, 32),
		Speed = 1.0, Bite = 1.0, HP = 1.0, Dig = 1.15, Brood = 1.2, Carry = 1.0,
		Fact = "The everyday forest-floor ant. Tough, busy and grows its colony fast.",
	},
	Fire = {
		Display = "Red Fire Ant", Latin = "Solenopsis invicta",
		Body = Color3.fromRGB(150, 58, 30), Gaster = Color3.fromRGB(70, 30, 22), Leg = Color3.fromRGB(160, 76, 40), Mandible = Color3.fromRGB(110, 40, 20),
		Speed = 1.05, Bite = 1.35, HP = 0.85, Dig = 1.0, Brood = 1.15, Carry = 0.9,
		Fact = "A burning sting and huge colonies. Weak alone, scary in a crowd.",
	},
	Carpenter = {
		Display = "Carpenter Ant", Latin = "Camponotus pennsylvanicus",
		Body = Color3.fromRGB(26, 24, 26), Gaster = Color3.fromRGB(34, 30, 32), Leg = Color3.fromRGB(110, 60, 36), Mandible = Color3.fromRGB(70, 36, 22),
		Size = 1.15, Shape = { head = 1.08, mand = 1.1 },
		Speed = 0.95, Bite = 1.15, HP = 1.3, Dig = 1.3, Brood = 0.85, Carry = 1.1,
		Fact = "Big black ants that chew tunnels through wood. Strong but slow to grow.",
	},
	Leafcutter = {
		Display = "Leafcutter Ant", Latin = "Atta cephalotes",
		Body = Color3.fromRGB(150, 82, 40), Gaster = Color3.fromRGB(128, 66, 34), Leg = Color3.fromRGB(170, 98, 52), Mandible = Color3.fromRGB(90, 44, 20),
		Size = 1.05, Shape = { head = 1.15, legs = 1.12, gaster = 0.85 },
		Speed = 0.95, Bite = 0.9, HP = 0.95, Dig = 1.35, Brood = 1.1, Carry = 1.45,
		Fact = "Farmers! They cut leaves to grow fungus and carry loads 20 times their weight.",
	},
	Army = {
		Display = "Army Ant", Latin = "Eciton burchellii",
		Body = Color3.fromRGB(122, 64, 38), Gaster = Color3.fromRGB(96, 50, 30), Leg = Color3.fromRGB(140, 80, 50), Mandible = Color3.fromRGB(60, 30, 18),
		Shape = { mand = 1.55, legs = 1.12 },
		Speed = 1.25, Bite = 1.3, HP = 1.0, Dig = 0.8, Brood = 1.25, Carry = 0.9,
		Fact = "Fearless hunters that march in giant swarms and eat everything in their path.",
	},
	Bullet = {
		Display = "Bullet Ant", Latin = "Paraponera clavata",
		Body = Color3.fromRGB(58, 34, 26), Gaster = Color3.fromRGB(44, 26, 22), Leg = Color3.fromRGB(96, 56, 36), Mandible = Color3.fromRGB(40, 22, 16),
		Size = 1.35, Shape = { thorax = 1.1 },
		Speed = 0.95, Bite = 1.65, HP = 1.5, Dig = 0.9, Brood = 0.7, Carry = 1.0,
		Fact = "The most painful sting of any insect. Few ants, but each one is a tank.",
	},
	Weaver = {
		Display = "Weaver Ant", Latin = "Oecophylla smaragdina",
		Body = Color3.fromRGB(214, 120, 40), Gaster = Color3.fromRGB(196, 132, 60), Leg = Color3.fromRGB(226, 146, 70), Mandible = Color3.fromRGB(120, 60, 20),
		Size = 1.05, Shape = { legs = 1.22, gaster = 0.85 },
		Speed = 1.25, Bite = 1.1, HP = 0.9, Dig = 0.85, Brood = 1.05, Carry = 1.1,
		Fact = "Fast, agile acrobats that sew leaves together with silk to build nests.",
	},
	Harvester = {
		Display = "Harvester Ant", Latin = "Pogonomyrmex barbatus",
		Body = Color3.fromRGB(130, 46, 30), Gaster = Color3.fromRGB(110, 40, 28), Leg = Color3.fromRGB(150, 66, 44), Mandible = Color3.fromRGB(70, 26, 16),
		Size = 1.1, Shape = { head = 1.12 },
		Speed = 1.0, Bite = 1.05, HP = 1.15, Dig = 1.2, Brood = 0.95, Carry = 1.3,
		Fact = "Seed collectors that stock huge food stores deep underground.",
	},
	Honeypot = {
		Display = "Honeypot Ant", Latin = "Myrmecocystus mimicus",
		Body = Color3.fromRGB(170, 120, 70), Gaster = Color3.fromRGB(230, 170, 60), Leg = Color3.fromRGB(186, 136, 84), Mandible = Color3.fromRGB(110, 70, 36),
		Shape = { gaster = 1.3 },
		Speed = 0.95, Bite = 0.9, HP = 1.0, Dig = 1.0, Brood = 1.0, Carry = 1.1, Storage = 1.6,
		Fact = "Some workers become living honey jars, so the colony stores much more food.",
	},
	TrapJaw = {
		Display = "Trap-jaw Ant", Latin = "Odontomachus bauri",
		Body = Color3.fromRGB(110, 62, 34), Gaster = Color3.fromRGB(90, 50, 28), Leg = Color3.fromRGB(140, 86, 50), Mandible = Color3.fromRGB(150, 90, 40),
		Size = 1.1, Shape = { head = 1.1, mand = 2.0 },
		Speed = 1.15, Bite = 1.45, HP = 0.95, Dig = 0.95, Brood = 0.9, Carry = 1.0,
		Fact = "The fastest jaws on Earth: they snap shut in less than a millisecond.",
	},
}
Config.SPECIES_ORDER = { "Garden", "Fire", "Carpenter", "Leafcutter", "Army", "Bullet", "Weaver", "Harvester", "Honeypot", "TrapJaw" }
Config.SPECIES_STATS = {
	{ "Speed", "Speed" },
	{ "Bite", "Strength" },
	{ "HP", "Toughness" },
	{ "Dig", "Digging" },
	{ "Brood", "Breeding" },
	{ "Carry", "Carrying" },
}

-- ---------------------------------------------------------------- wildlife
-- Bugs living in the backyard. Ants hunt them for food (soldiers hunt, groups
-- of workers catch the slow ones, the queen can bite with E). None of them
-- hurt ants: they hop, fly, roll up or crawl away instead.
Config.CRITTERS = {
	Cricket = { Display = "cricket", Scale = 1.0, Speed = 5, HP = 45, Pieces = 12, Weight = 5, Hop = { 18, 7 }, Slow = false },
	Grasshopper = { Display = "grasshopper", Scale = 1.25, Speed = 5, HP = 60, Pieces = 16, Weight = 4, Hop = { 30, 11 }, Slow = false },
	Caterpillar = { Display = "caterpillar", Scale = 1.0, Speed = 2, HP = 55, Pieces = 18, Weight = 5, Slow = true },
	Earthworm = { Display = "earthworm", Scale = 1.0, Speed = 2.4, HP = 70, Pieces = 22, Weight = 4, Slow = true, Burrows = true },
	Ladybug = { Display = "ladybug", Scale = 0.9, Speed = 3, HP = 35, Pieces = 8, Weight = 4, Flies = true, Slow = true },
	PillBug = { Display = "pill bug", Scale = 0.95, Speed = 2.6, HP = 60, Pieces = 12, Weight = 4, Rolls = true, Slow = true },
	Butterfly = { Display = "butterfly", Scale = 1.6, Speed = 9, HP = 30, Pieces = 8, Weight = 3, Flier = true },
}
Config.CRITTER_ORDER = { "Cricket", "Grasshopper", "Caterpillar", "Earthworm", "Ladybug", "PillBug", "Butterfly" }
Config.WILDLIFE = {
	Target = 70, -- bugs kept alive in the backyard
	ActiveRange = 520, -- bugs further than this from every queen rest (cheap)
	WorkerHuntRange = 18, -- workers join a hunt on slow bugs this close
	SoldierHuntRange = 55,
	MaxHuntersPerBug = 4,
}

-- ---------------------------------------------------------------- rival colonies
Config.RIVALS = {
	Sites = {
		{ Species = "Fire", Pos = Vector3.new(-720, 0, 640) },
		{ Species = "Carpenter", Pos = Vector3.new(740, 0, -700) },
		{ Species = "Fire", Pos = Vector3.new(660, 0, 760) },
		{ Species = "Carpenter", Pos = Vector3.new(-700, 0, -740) },
	},
	Active = 3, -- rival nests alive at once (a conquered one is replaced later)
	StartPop = { 18, 30 },
	MaxPop = 90,
	GrowEvery = 30, -- seconds per new ant while they have food
	RespawnDelay = 480,
	Worker = { Scale = 0.42, Speed = 8.5, HP = 40, Damage = 4 },
	Soldier = { Scale = 0.6, Speed = 8, HP = 130, Damage = 15, BiteEvery = 0.8 },
	Carpenter = { Scale = 1.15 }, -- carpenter ants are bigger and tougher
	MaxForagers = 14,
	MaxGuards = 8,
	RaidMinLevel = 3,
	RaidInterval = { 360, 560 },
	RaidSize = { 4, 7 },
	StormDamageEvery = 2.5, -- one rival ant dies per soldier this often while storming
	StartFood = { 60, 140 }, -- food stored in a rival nest (you can steal it)
	MaxFood = 400,
	LootPerTrip = 5, -- food one worker steals per trip
	LootTime = 180, -- a food raid lasts at most this long
	AllyCostBase = 60, -- food gift to make a colony your ally
	AllyCostPerAnt = 2,
	AllyHelpers = 4, -- ally soldiers that come to help when you are attacked
	AllyGiftEvery = { 150, 240 },
	AllyGift = 12,
	JointRaidSoldiers = 3, -- each ally sends this many soldiers to your raids
}

-- ---------------------------------------------------------------- smarter ants
Config.SMART = {
	HealBelow = 0.4, -- hurt ants go home to rest below this much health
	RegenPerSec = 0.03, -- share of max health regained per second underground
	RecruitMinPieces = 10, -- big food: the finder lays a scent trail and recruits helpers
	RecruitMax = 6,
	AlarmRange = 80, -- a fighting soldier calls nearby soldiers to help
	AlarmRecruit = 3,
	DangerMemory = 60, -- seconds workers avoid a spot where a nestmate was killed
	DangerRadius = 26,
	EntranceCheckEvery = 10,
}

-- ---------------------------------------------------------------- Robux shop
-- The full catalog (skins, decorations, boosts...) lives in Empire.Store.
-- HOW TO TURN ON ROBUX SALES (Creator Hub > your game > Monetization):
-- 1. Passes: make one game pass for each entry in Config.PASSES below, with
--    the price shown, and paste its id into Id.
-- 2. Developer Products: make ONE product for each price in
--    Config.PRODUCT_TIERS (name it e.g. "Shop item 49") with exactly that
--    price, and paste its id next to the price. Every non-pass item is sold
--    through the product with its price; the server remembers which item the
--    player picked. Id 0 = not for sale yet (nobody can be charged).
Config.PASSES = {
	SuperSoldiers = { Id = 0, Price = 149 },
	VIP = { Id = 0, Price = 599 },
	VIPColony = { Id = 0, Price = 399 },
	DoubleFood = { Id = 0, Price = 299 },
	DoubleBuild = { Id = 0, Price = 199 },
	ExtraQueen = { Id = 0, Price = 149 },
	VIPDecor = { Id = 0, Price = 249 },
	PremiumStats = { Id = 0, Price = 99 },
}
Config.PRODUCT_TIERS = {
	[29] = 0, [39] = 0, [49] = 0, [79] = 0, [99] = 0, [149] = 0, [199] = 0,
	[249] = 0, [299] = 0, [399] = 0, [499] = 0, [599] = 0, [799] = 0, [999] = 0,
}
-- old name, still used by a few checks
Config.SHOP = {
	SuperSoldiers = { Kind = "Pass", Id = 0, Price = 149, Display = "Super Soldiers" },
}
Config.SHOP_ROOMS = { "Nursery", "Food", "Worker", "Soldier", "Expansion", "Mushroom", "Healing", "RoyalNursery" }
Config.EGG_BOOST_SECONDS = 600
Config.FREE_USERS = {
	[4873216920] = true, -- Pedro (the game's creator)
}

-- ---------------------------------------------------------------- tutorial
-- Ten steps for a brand-new queen (about 5-8 minutes). Text = what to do,
-- Keys / Touch = the controls to show, Button = touch button that glows,
-- Label = words on the arrow in the world.
Config.TUTORIAL = {
	StepFood = 5,
	FinalFood = 40,
	FinalLegacy = 1,
	Steps = {
		{ Title = "Meet your queen", Text = "You are the queen ant. Your whole empire starts with you. Walk to the arrow.", Keys = "WASD to walk, move the mouse to look", Touch = "Left thumb to walk, drag the screen to look", Label = "Walk here" },
		{ Title = "Dig your nest", Text = "Aim down and dig a tunnel 8 deep into your patch of the forest floor.", Keys = "Hold F to dig, aim with the mouse", Touch = "Hold DIG, drag to aim down", Button = "Dig", Label = "Dig here" },
		{ Title = "Make the Queen Chamber", Text = "Switch to Chamber size and dig out a big round room at the end of your tunnel. Then press E inside it and pick Queen Chamber.", Keys = "R for Chamber size, hold F, then E inside the room", Touch = "Tap TUNNEL until it says CHAMBER, hold DIG, then E", Button = "Size", Label = "Dig your room here" },
		{ Title = "Lay eggs", Text = "Stand in your Queen Chamber and lay 3 eggs. Each egg costs a little food.", Keys = "Press E 3 times in the Queen Chamber", Touch = "Tap E 3 times in the Queen Chamber", Button = "Use", Label = "Queen Chamber" },
		{ Title = "Egg, larva, pupa, ant", Text = "Eggs hatch into larvae. Larvae eat food and grow into pupae. Pupae turn into adult ants. Watch your first egg hatch.", Label = "Your brood" },
		{ Title = "Your first worker", Text = "Wait for your first worker to come out of its pupa. Workers feed the brood, find food and dig for you.", Label = "Your brood" },
		{ Title = "Collect food", Text = "Workers search the forest floor and carry food home. Bring 3 food home. The arrow shows food near your nest.", Keys = "Walk out with WASD, Shift to run", Touch = "Tap RUN to go faster", Button = "Run", Label = "Food" },
		{ Title = "Build a Nursery", Text = "Dig another big room and make it a Nursery. Workers move the eggs and larvae there.", Keys = "R for Chamber size, hold F, then E inside", Touch = "TUNNEL until CHAMBER, hold DIG, then E", Button = "Size" },
		{ Title = "Explore the forest", Text = "Go up to the surface and walk to the arrow. The forest is full of food, bugs and rival ants, and new regions to discover.", Keys = "Space to climb, Shift to run, M for the map", Touch = "RUN to go faster, MAP to see the forest", Button = "Run", Label = "Explore here" },
		{ Title = "Grow to 5 ants", Text = "Lay more eggs in the Queen Chamber and grow to 5 ants. That reaches colony level 2 and unlocks Scouts.", Keys = "E in the Queen Chamber", Touch = "E in the Queen Chamber", Button = "Use", Label = "Queen Chamber" },
	},
}

-- ---------------------------------------------------------------- graphics settings
-- Players pick these in Tab > Settings. Phones start on Medium.
Config.GRAPHICS = {
	Low = { Rigs = 30, Rain = 0.35, GrassSway = 0, Shadows = false },
	Medium = { Rigs = 50, Rain = 0.65, GrassSway = 1, Shadows = true },
	High = { Rigs = 70, Rain = 1, GrassSway = 2, Shadows = true },
}

-- ---------------------------------------------------------------- mating flight
Config.FLIGHT = {
	Every = { 540, 720 }, -- seconds between flight seasons
	FirstDelay = 240,
	Duration = 100,
	JoinChance = 0.7, -- a wild queen lands near your nest
	JoinChancePerPrincess = 0.1,
	WaitToJoin = 150, -- seconds she waits for you to welcome her
	MaxHelperQueens = 6,
	WildQueens = 10, -- extra winged queens fluttering down around the backyard
	HelperLayEvery = 18, -- seconds per egg from each helper queen
	HelperFoodReserve = 12,
}

-- ---------------------------------------------------------------- building
Config.BUILD = {
	RoomRadius = 11, -- workers dig big, roomy chambers
	TunnelRadius = 4.6,
	TunnelLength = { 18, 30 },
	MinWorkers = 6,
	MaxDiggers = 12,
	WorkPerBite = 1,
	BitesPerTunnelBall = 2,
	BitesPerRoomBall = 3,
	DigTime = 3.2, -- seconds a worker scrapes before carrying the soil out
	SoilPellet = 11, -- carry flag for a soil pellet
}

-- ---------------------------------------------------------------- ant hill
Config.MOUND = {
	BaseRadius = 7,
	PerAnt = 0.32,
	PerPellet = 0.02,
	MaxRadius = 46,
	HeightRatio = 0.34,
	HoleRadius = 4.6,
}

-- ---------------------------------------------------------------- snapshot codes
-- Every creature the clients draw: code -> how to build it. The server packs
-- the code in each snapshot record; the client looks it up here.
Config.SNAP = {
	[1] = { Name = "Worker", Kind = "Ant", Caste = "Worker", Species = "Garden", Scale = 0.42 },
	[2] = { Name = "Scout", Kind = "Ant", Caste = "Scout", Species = "Garden", Scale = 0.4 },
	[3] = { Name = "Soldier", Kind = "Ant", Caste = "Soldier", Species = "Garden", Scale = 0.6 },
	[4] = { Name = "Beetle", Kind = "Raider", Scale = 1.45 },
	[5] = { Name = "Spider", Kind = "Raider", Scale = 1.5 },
	[6] = { Name = "FireWorker", Kind = "Ant", Caste = "Worker", Species = "Fire", Scale = 0.42, Rival = true },
	[7] = { Name = "FireSoldier", Kind = "Ant", Caste = "Soldier", Species = "Fire", Scale = 0.6, Rival = true },
	[8] = { Name = "Queen", Kind = "Ant", Caste = "Queen", Species = "Garden", Scale = 0.8 },
	[9] = { Name = "Princess", Kind = "Ant", Caste = "Queen", Species = "Garden", Scale = 0.78, Wings = true },
	[10] = { Name = "Cricket", Kind = "Critter", Scale = 1.0 },
	[11] = { Name = "Grasshopper", Kind = "Critter", Scale = 1.25 },
	[12] = { Name = "Caterpillar", Kind = "Critter", Scale = 1.0 },
	[13] = { Name = "Earthworm", Kind = "Critter", Scale = 1.0 },
	[14] = { Name = "Ladybug", Kind = "Critter", Scale = 0.9 },
	[15] = { Name = "PillBug", Kind = "Critter", Scale = 0.95 },
	[16] = { Name = "Butterfly", Kind = "Critter", Scale = 1.6 },
	[17] = { Name = "WildQueen", Kind = "Ant", Caste = "Queen", Species = "Garden", Scale = 0.8, Wings = true },
	[18] = { Name = "CarpenterWorker", Kind = "Ant", Caste = "Worker", Species = "Carpenter", Scale = 0.48, Rival = true },
	[19] = { Name = "CarpenterSoldier", Kind = "Ant", Caste = "Soldier", Species = "Carpenter", Scale = 0.69, Rival = true },
}
-- player ants: one code per species and caste (100 + species * 8 + caste)
Config.PLAYER_CASTES = { "Worker", "Scout", "Soldier", "SuperSoldier", "Queen", "Princess" }
for i, sp in Config.SPECIES_ORDER do
	for j, caste in Config.PLAYER_CASTES do
		local size = Config.SPECIES[sp].Size or 1
		Config.SNAP[100 + (i - 1) * 8 + (j - 1)] = {
			Name = "P_" .. sp .. "_" .. caste,
			Kind = "Ant",
			Caste = caste == "Princess" and "Queen" or caste,
			Species = sp,
			Scale = Config.CASTES[caste].Scale * size,
			Wings = caste == "Princess" or nil,
		}
	end
end
-- premium ant skins: 180 + skin index * 4 + caste (see Empire.Store)
do
	local Store = require(script.Parent:WaitForChild("Store"))
	for i, key in Store.ANT_SKINS do
		local item = Store.ITEMS[key]
		for j, caste in Store.ANT_CASTES do
			Config.SNAP[Store.SKIN_CODE_BASE + (i - 1) * 4 + (j - 1)] = {
				Name = "S_" .. key .. "_" .. caste,
				Kind = "Ant",
				Caste = caste,
				Species = "Garden",
				Skin = item.Look,
				Scale = Config.CASTES[caste].Scale,
			}
		end
	end
end
Config.SNAP_CODE = {}
for code, d in Config.SNAP do
	Config.SNAP_CODE[d.Name] = code
end
function Config.antCode(species: string, caste: string): number
	return Config.SNAP_CODE["P_" .. species .. "_" .. caste] or Config.SNAP_CODE["P_Garden_" .. caste] or 1
end
-- snapshot flags (byte 3): 1-5, 10, 12 food carried, 6-8 brood carried,
-- 9 fighting, 11 soil pellet, 13 digging, 20 flying, 21 rolled up, 22 hidden
Config.FLAG = { Fight = 9, Soil = 11, Dig = 13, Fly = 20, Rolled = 21, Hidden = 22 }

Config.SAVE_INTERVAL = 90

-- ---------------------------------------------------------------- weather
-- Each kind changes the game: Speed = ants walking on the surface, Forage =
-- share of workers that go out for food, Brood = how fast brood grows,
-- Upkeep = food the colony eats. Weights pick the next weather.
Config.WEATHER = {
	Clear = { Display = "Sunny", Weight = 5, Speed = 1, Forage = 1, Brood = 1, Upkeep = 1, Desc = "Perfect foraging weather." },
	Rain = { Display = "Rain", Weight = 3, Speed = 0.8, Forage = 0.6, Brood = 1, Upkeep = 1, Puddles = 10, Desc = "Ants walk slower outside and puddles form. Fewer workers go out." },
	Storm = { Display = "Thunderstorm", Weight = 1, Speed = 0.6, Forage = 0.25, Brood = 1, Upkeep = 1, Puddles = 18, Shelter = true, Desc = "Ants run home for shelter! Deep puddles slow everyone down." },
	Wind = { Display = "Windy", Weight = 2, Speed = 0.85, Forage = 0.8, Brood = 1, Upkeep = 1, Desc = "Strong wind pushes the grass around. Ants walk a bit slower outside." },
	Heat = { Display = "Heat wave", Weight = 2, Speed = 1.05, Forage = 0.7, Brood = 1.2, Upkeep = 1.6, Desc = "Brood grows faster, but the colony gets thirsty and eats more food." },
	Cold = { Display = "Cold snap", Weight = 2, Speed = 0.75, Forage = 0.6, Brood = 0.7, Upkeep = 0.8, Desc = "Ants get sluggish and brood grows slower. Mushroom Gardens keep making food." },
	Fog = { Display = "Fog", Weight = 2, Speed = 1, Forage = 0.9, Brood = 1, Upkeep = 1, Sight = 0.5, Desc = "Thick fog. Ants only find food that is close to them." },
}
Config.WEATHER_TIME = { 150, 280 } -- seconds each weather lasts
Config.PUDDLE_SLOW = 0.45 -- walking speed inside a puddle

-- ---------------------------------------------------------------- underground discoveries
-- Rolled while the queen digs. MinDepth in studs below the surface.
Config.DISCOVERY_CHANCE = 0.09 -- per chunk of soil dug (every 12 bites)
Config.DISCOVERIES = {
	Seeds = { Display = "Buried Seeds", Weight = 30, MinDepth = 0, Food = { "Seed", 10 }, Desc = "A squirrel buried these long ago." },
	Remains = { Display = "Old Insect Remains", Weight = 20, MinDepth = 6, Food = { "Insect", 12 }, Desc = "A beetle shell full of food." },
	Roots = { Display = "Giant Root System", Weight = 14, MinDepth = 8, Sap = 60, Desc = "Thick roots full of sweet sap." },
	Den = { Display = "Underground Insect Den", Weight = 10, MinDepth = 14, Food = { "Insect", 24 }, Cavity = 6, Desc = "An empty grub den packed with food." },
	Cache = { Display = "Hidden Food Chamber", Weight = 8, MinDepth = 18, Food = { "Acorn", 30 }, Cavity = 8, Desc = "A secret pantry hidden underground." },
	Crystal = { Display = "Rare Crystal", Weight = 6, MinDepth = 22, Legacy = 1, Desc = "A glowing mineral, very rare." },
	Ancient = { Display = "Ancient Ant Nest", Weight = 3, MinDepth = 30, Legacy = 3, Sap = 120, Cavity = 10, Desc = "The ruins of a colony from long ago." },
}
Config.DISCOVERY_ORDER = { "Seeds", "Remains", "Roots", "Den", "Cache", "Crystal", "Ancient" }

-- ---------------------------------------------------------------- achievements
-- Stat = which colony number to check, Need = how much. Food = reward.
Config.ACHIEVEMENTS = {
	{ id = "FirstEgg", Display = "First Egg", Desc = "Lay your first egg.", Stat = "eggs", Need = 1, Food = 10 },
	{ id = "FirstWorker", Display = "First Worker", Desc = "Hatch your first ant.", Stat = "born", Need = 1, Food = 10 },
	{ id = "Ants100", Display = "100 Ants", Desc = "Grow your colony to 100 ants.", Stat = "pop", Need = 100, Food = 50 },
	{ id = "Ants500", Display = "500 Ants", Desc = "Grow your colony to 500 ants.", Stat = "pop", Need = 500, Food = 150 },
	{ id = "Ants1000", Display = "1,000 Ants", Desc = "Grow your colony to 1,000 ants.", Stat = "pop", Need = 1000, Food = 300 },
	{ id = "Born1000", Display = "Mother of Thousands", Desc = "1,000 ants born in your colony.", Stat = "born", Need = 1000, Food = 200 },
	{ id = "FirstSoldier", Display = "First Soldier", Desc = "Raise a soldier.", Stat = "soldiers", Need = 1, Food = 20 },
	{ id = "FirstSuper", Display = "First Super Soldier", Desc = "Raise a super soldier.", Stat = "supers", Need = 1, Food = 50 },
	{ id = "FirstPrincess", Display = "First Princess", Desc = "Send a princess on the mating flight.", Stat = "princesses", Need = 1, Food = 40 },
	{ id = "FirstQueen", Display = "Royal Family", Desc = "Welcome a helper queen.", Stat = "queens", Need = 1, Food = 40 },
	{ id = "FirstConquest", Display = "First Conquest", Desc = "Conquer a rival colony.", Stat = "conquests", Need = 1, Food = 60 },
	{ id = "Conqueror", Display = "Conqueror", Desc = "Conquer 10 rival colonies.", Stat = "conquests", Need = 10, Food = 250 },
	{ id = "FirstAlliance", Display = "First Alliance", Desc = "Make a rival colony your ally.", Stat = "allies", Need = 1, Food = 40 },
	{ id = "Hunter", Display = "Hunter", Desc = "Defeat 50 bugs and enemies.", Stat = "kills", Need = 50, Food = 60 },
	{ id = "Warlord", Display = "Warlord", Desc = "Defeat 500 bugs and enemies.", Stat = "kills", Need = 500, Food = 250 },
	{ id = "Rooms10", Display = "Architect", Desc = "Have 10 rooms.", Stat = "rooms", Need = 10, Food = 40 },
	{ id = "Rooms50", Display = "Master Architect", Desc = "Have 50 rooms.", Stat = "rooms", Need = 50, Food = 200 },
	{ id = "DeepDigger", Display = "Deep Digger", Desc = "Dig 60 deep.", Stat = "depth", Need = 60, Food = 60 },
	{ id = "FirstDiscovery", Display = "Explorer", Desc = "Find something buried underground.", Stat = "discoveries", Need = 1, Food = 20 },
	{ id = "Regions4", Display = "Pathfinder", Desc = "Discover 4 forest regions.", Stat = "regions", Need = 4, Food = 60 },
	{ id = "Regions8", Display = "Forest Explorer", Desc = "Discover all 8 forest regions.", Stat = "regions", Need = 8, Food = 200 },
	{ id = "Treasure", Display = "Treasure Hunter", Desc = "Make 20 underground discoveries.", Stat = "discoveries", Need = 20, Food = 150 },
	{ id = "AllFinds", Display = "Archaeologist", Desc = "Find every kind of underground discovery.", Stat = "findKinds", Need = 7, Food = 300 },
	{ id = "Hoarder", Display = "Food Hoarder", Desc = "Collect 5,000 food in total.", Stat = "food", Need = 5000, Food = 200 },
	{ id = "Weather", Display = "Storm Survivor", Desc = "Live through a thunderstorm.", Stat = "storms", Need = 1, Food = 30 },
	{ id = "Legend", Display = "Legendary Empire", Desc = "Reach 30 Legacy.", Stat = "legacy", Need = 30, Food = 500 },
}

return Config
