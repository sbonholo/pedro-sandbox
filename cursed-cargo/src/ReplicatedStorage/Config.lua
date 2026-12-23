-- CURSED CARGO: every number for balancing the game lives here.
local Config = {}

Config.StartingCash = 0
Config.BaseWalkSpeed = 16
Config.SprintBonus = 8 -- extra speed while holding Shift (or the RUN button)
Config.BaseJumpHeight = 7.2
Config.MaxCarry = 3 -- packages a player can stack in their arms

-- Depositing several packages at once pays more: x1, x1.25, x1.5 ...
Config.StreakBonusPerExtra = 0.25

Config.Tiers = {
	Common = {color = Color3.fromRGB(200, 200, 200), maxActive = 8},
	Rare = {color = Color3.fromRGB(80, 150, 255), maxActive = 4},
	Mythic = {color = Color3.fromRGB(255, 190, 40), maxActive = 1},
}
Config.SpawnInterval = 6 -- seconds between spawn checks
Config.DroppedPackageLifetime = 120 -- a dropped package vanishes after this many seconds

-- The cursed packages. Template = the Part in ReplicatedStorage.Packages.
Config.Packages = {
	ScreamingBox = {
		display = "The Screaming Box", tier = "Common", value = 50, speedMult = 0.9,
		curse = "Screams every 3 s. Sprinting makes it louder and the Guard hears you!",
		interval = 3, noiseSeconds = 6,
	},
	DizzyRelic = {
		display = "Dizzy Relic", tier = "Rare", value = 150, speedMult = 0.85,
		curse = "Every 8 s your controls flip for 3 s!",
		interval = 8, duration = 3,
	},
	FragileReactor = {
		display = "Fragile Reactor", tier = "Rare", value = 200, speedMult = 0.85,
		curse = "Don't jump or fall! Stability hits 0 and it EXPLODES.",
		jumpLoss = 50, hardLandingSpeed = 55, blastRadius = 14,
	},
	GoldIdol = {
		display = "Heavy Gold Idol", tier = "Mythic", value = 500, speedMult = 0.55,
		curse = "So heavy: slow, no jumping, and EVERYONE can see you.",
		noJump = true,
	},
}
-- Which package types spawn in each tier (picked at random).
Config.TierPackages = {
	Common = {"ScreamingBox"},
	Rare = {"DizzyRelic", "FragileReactor"},
	Mythic = {"GoldIdol"},
}

-- Upgrade shop. Template = the Tool in ReplicatedStorage.Tools.
Config.Tools = {
	SpeedTrolley = {display = "Speed Trolley", price = 250, info = "+6 speed while carrying", speedBonus = 6},
	ShoveBaton = {display = "Shove Baton", price = 400, info = "Shove a player: they drop everything", cooldown = 5, range = 8, force = 70},
	CurseDampener = {display = "Curse Dampener", price = 600, info = "Curses 50% weaker while held", strength = 0.5},
}
Config.ShopOrder = {"SpeedTrolley", "ShoveBaton", "CurseDampener"}

-- The facility guard.
Config.Guard = {
	patrolSpeed = 9,
	chaseSpeed = 14,
	sightRange = 70,
	catchDistance = 4.5,
	stunSeconds = 2,
	knockback = 60,
}

Config.AutoSaveSeconds = 60

-- The Guard leaves a brand-new player alone while they learn, for at most this many seconds.
Config.LearningSeconds = 240

return Config
