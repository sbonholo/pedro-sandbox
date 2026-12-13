-- Store: the premium catalog shared by server and client. Every item the
-- Robux shop sells: what it is, its price, how it looks, and the code that
-- builds its 3D model (used both in the world and in the shop preview).
--
-- Cosmetics never change combat. Boosts and passes only speed up food
-- collection and building, never the things free players need.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Store = {}

local rgb = Color3.fromRGB

-- ---------------------------------------------------------------- looks
-- A "look" repaints an ant: colors, material and optional glow/sparkle.
Store.LOOKS = {
	Golden = { Body = rgb(232, 182, 52), Gaster = rgb(214, 160, 36), Leg = rgb(196, 140, 30), Mandible = rgb(150, 100, 20), Material = Enum.Material.Metal, Reflectance = 0.25, Glow = rgb(255, 214, 110), Sparkle = rgb(255, 230, 140) },
	Diamond = { Body = rgb(206, 238, 255), Gaster = rgb(186, 226, 255), Leg = rgb(170, 210, 240), Mandible = rgb(140, 190, 230), Material = Enum.Material.Glass, Reflectance = 0.35, Transparency = 0.15, Glow = rgb(190, 235, 255), Sparkle = rgb(255, 255, 255) },
	Crystal = { Body = rgb(160, 120, 255), Gaster = rgb(186, 140, 255), Leg = rgb(130, 96, 220), Mandible = rgb(100, 70, 190), Material = Enum.Material.Glass, Reflectance = 0.2, Transparency = 0.25, Glow = rgb(170, 120, 255) },
	Shadow = { Body = rgb(18, 16, 22), Gaster = rgb(24, 18, 30), Leg = rgb(30, 24, 38), Mandible = rgb(120, 60, 200), Material = Enum.Material.SmoothPlastic, Reflectance = 0.1, Glow = rgb(140, 70, 255) },
	Royal = { Body = rgb(120, 20, 40), Gaster = rgb(150, 24, 50), Leg = rgb(210, 160, 50), Mandible = rgb(230, 180, 60), Material = Enum.Material.SmoothPlastic, Reflectance = 0.15, Glow = rgb(255, 180, 90) },
	Ancient = { Body = rgb(156, 138, 104), Gaster = rgb(120, 104, 78), Leg = rgb(96, 84, 64), Mandible = rgb(70, 150, 140), Material = Enum.Material.Slate, Glow = rgb(90, 220, 200) },
	Winter = { Body = rgb(220, 240, 255), Gaster = rgb(130, 190, 240), Leg = rgb(200, 226, 250), Mandible = rgb(90, 150, 220), Material = Enum.Material.Ice, Reflectance = 0.1, Glow = rgb(170, 220, 255), Sparkle = rgb(230, 245, 255) },
	BlueCrystal = { Body = rgb(60, 150, 255), Gaster = rgb(90, 180, 255), Leg = rgb(40, 110, 220), Mandible = rgb(20, 80, 180), Material = Enum.Material.Glass, Reflectance = 0.2, Transparency = 0.2, Glow = rgb(90, 170, 255) },
	RoyalFire = { Body = rgb(220, 70, 20), Gaster = rgb(255, 120, 30), Leg = rgb(200, 150, 40), Mandible = rgb(255, 210, 80), Material = Enum.Material.SmoothPlastic, Reflectance = 0.15, Glow = rgb(255, 120, 40) },
	BlackCarpenter = { Body = rgb(14, 14, 14), Gaster = rgb(20, 20, 20), Leg = rgb(60, 40, 28), Mandible = rgb(110, 70, 40), Material = Enum.Material.SmoothPlastic, Reflectance = 0.2 },
	RoyalBuilder = { Body = rgb(70, 50, 150), Gaster = rgb(90, 60, 170), Leg = rgb(220, 180, 70), Mandible = rgb(240, 200, 90), Material = Enum.Material.SmoothPlastic, Reflectance = 0.15 },
	RoseGold = { Body = rgb(232, 150, 140), Gaster = rgb(220, 130, 120), Leg = rgb(200, 120, 110), Mandible = rgb(170, 90, 80), Material = Enum.Material.Metal, Reflectance = 0.2 },
	Emerald = { Body = rgb(30, 170, 100), Gaster = rgb(40, 200, 120), Leg = rgb(20, 120, 70), Mandible = rgb(10, 90, 50), Material = Enum.Material.Glass, Reflectance = 0.2, Transparency = 0.15 },
	Sunset = { Body = rgb(255, 120, 60), Gaster = rgb(240, 70, 110), Leg = rgb(255, 170, 70), Mandible = rgb(180, 40, 90), Material = Enum.Material.SmoothPlastic, Reflectance = 0.1 },
}

-- ---------------------------------------------------------------- catalog
-- Kind: Queen (queen skin), Ant (ant skin for some castes), Deco (place in
-- your nest), Entrance (look of your nest holes), Theme (room light colors),
-- Egg (egg colors), Slots (more decorations), Pass (game pass), Boost /
-- Delivery / Recovery / OrderRoom / HelperQueen / EggBoost (one-time use).
-- Price must match a price in Config.PRODUCT_TIERS (or the pass price).
-- Hidden items are VIP rewards: not sold, only claimed.
Store.ITEMS = {
	-- queen skins
	GoldenQueen = { Cat = "Queen", Kind = "Queen", Name = "Golden Queen", Price = 399, Look = "Golden", Desc = "A shining metallic gold body with a golden glow and sparkles." },
	DiamondQueen = { Cat = "Queen", Kind = "Queen", Name = "Diamond Queen", Price = 799, Look = "Diamond", Badge = "BEST", Desc = "Clear diamond armor with crystal reflections and white sparkles." },
	CrystalQueen = { Cat = "Queen", Kind = "Queen", Name = "Crystal Queen", Price = 499, Look = "Crystal", Desc = "A see-through purple crystal body that glows softly." },
	ShadowQueen = { Cat = "Queen", Kind = "Queen", Name = "Shadow Queen", Price = 299, Look = "Shadow", Desc = "Pitch black with a purple glow. Scary in the dark tunnels." },
	RoyalQueen = { Cat = "Queen", Kind = "Queen", Name = "Royal Queen", Price = 599, Look = "Royal", Crown = true, Desc = "Royal red with golden legs and her own golden crown." },
	AncientQueen = { Cat = "Queen", Kind = "Queen", Name = "Ancient Queen", Price = 999, Look = "Ancient", Badge = "RARE", Desc = "Carved from old stone, with glowing jade jaws. The rarest queen." },
	WinterQueen = { Cat = "Queen", Kind = "Queen", Name = "Winter Queen", Price = 299, Look = "Winter", Limited = { 12, 1 }, Badge = "LIMITED", Desc = "Frozen ice armor with snow sparkles. Only sold in December and January!" },
	-- ant skins (Castes = which ants change)
	GoldenWorker = { Cat = "Ants", Kind = "Ant", Name = "Golden Worker Ant", Price = 149, Look = "Golden", Castes = { "Worker" }, Desc = "Your workers turn shiny gold." },
	DiamondSoldier = { Cat = "Ants", Kind = "Ant", Name = "Diamond Soldier Ant", Price = 249, Look = "Diamond", Castes = { "Soldier" }, Desc = "Soldiers in clear diamond armor." },
	CrystalGuard = { Cat = "Ants", Kind = "Ant", Name = "Crystal Guard Ant", Price = 199, Look = "Crystal", Castes = { "SuperSoldier" }, Desc = "Super soldiers become purple crystal guards." },
	RoyalBuilder = { Cat = "Ants", Kind = "Ant", Name = "Royal Builder Ant", Price = 149, Look = "RoyalBuilder", Castes = { "Worker" }, Desc = "Workers in royal purple and gold." },
	ShadowScout = { Cat = "Ants", Kind = "Ant", Name = "Shadow Scout Ant", Price = 199, Look = "Shadow", Castes = { "Scout" }, Desc = "Scouts turn black with a purple glow." },
	AncientWarrior = { Cat = "Ants", Kind = "Ant", Name = "Ancient Warrior Ant", Price = 299, Look = "Ancient", Castes = { "Soldier", "SuperSoldier" }, Desc = "All your fighters turn to ancient stone." },
	BlueCrystal = { Cat = "Ants", Kind = "Ant", Name = "Blue Crystal Ants", Price = 399, Look = "BlueCrystal", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Desc = "Your whole colony turns to glowing blue crystal." },
	RoyalFire = { Cat = "Ants", Kind = "Ant", Name = "Royal Fire Ants", Price = 599, Look = "RoyalFire", Badge = "HOT", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Desc = "Your whole colony in blazing red and gold." },
	BlackCarpenter = { Cat = "Ants", Kind = "Ant", Name = "Black Carpenter Ants", Price = 299, Look = "BlackCarpenter", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Desc = "Your whole colony in glossy black." },
	VIPGold = { Cat = "VIP", Kind = "Ant", Name = "VIP Golden Ants", Look = "Golden", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Vip = true, Desc = "VIP only: your whole colony in gold." },
	RoseGold = { Cat = "VIP", Kind = "Ant", Name = "Rose Gold Ants", Look = "RoseGold", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Reward = true, Desc = "VIP daily reward: rose gold colony." },
	Emerald = { Cat = "VIP", Kind = "Ant", Name = "Emerald Ants", Look = "Emerald", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Reward = true, Desc = "VIP daily reward: green gem colony." },
	Sunset = { Cat = "VIP", Kind = "Ant", Name = "Sunset Ants", Look = "Sunset", Castes = { "Worker", "Scout", "Soldier", "SuperSoldier" }, Reward = true, Desc = "VIP daily reward: orange and pink colony." },
	-- colony upgrades
	DecoSlots = { Cat = "Upgrades", Kind = "Slots", Name = "Extra Decoration Slots", Price = 49, Desc = "Place 10 more decorations in your nest (5 free + 10)." },
	LightThemes = { Cat = "Upgrades", Kind = "Theme", Name = "Premium Colony Customization", Price = 199, Desc = "Pick the light color of every room: Gold, Ice, Royal, Emerald, Rose or Ember." },
	EggBundle = { Cat = "Upgrades", Kind = "Egg", Name = "Cosmetic Egg Bundle", Price = 99, Desc = "5 egg colors for your nursery: Golden, Pearl, Ruby, Emerald and Sapphire." },
	-- decorations
	CrystalCluster = { Cat = "Decor", Kind = "Deco", Name = "Glowing Crystal Chamber", Price = 99, Desc = "A cluster of glowing crystals that lights up a room." },
	GoldenDecor = { Cat = "Decor", Kind = "Deco", Name = "Golden Nest Decorations", Price = 149, Desc = "A golden urn and piles of gold for your treasure room." },
	PremiumLights = { Cat = "Decor", Kind = "Deco", Name = "Premium Underground Lighting", Price = 79, Desc = "Three floating glow orbs. Great for dark tunnels." },
	RoyalThrone = { Cat = "Decor", Kind = "Deco", Name = "Royal Throne Room", Price = 199, Badge = "NEW", Desc = "A golden throne, red carpet and pillars for your queen." },
	Waterfall = { Cat = "Decor", Kind = "Deco", Name = "Waterfall Decoration", Price = 149, Desc = "A little underground waterfall with a pool." },
	AncientStone = { Cat = "Decor", Kind = "Deco", Name = "Ancient Stone Chambers", Price = 249, Desc = "Old stone pillars and an arch, covered in moss." },
	PremiumEntrance = { Cat = "Decor", Kind = "Entrance", Name = "Premium Nest Entrance", Price = 99, Desc = "Stone arches with lanterns over every hole of your nest." },
	GoldenStatue = { Cat = "VIP", Kind = "Deco", Name = "Golden Queen Statue", Pass = "VIPDecor", Desc = "VIP Decorations pass: a gold statue of a queen ant." },
	VipFountain = { Cat = "VIP", Kind = "Deco", Name = "Golden Fountain", Pass = "VIPDecor", Desc = "VIP Decorations pass: a golden fountain." },
	VipBanner = { Cat = "VIP", Kind = "Deco", Name = "Royal Banners", Pass = "VIPDecor", Desc = "VIP Decorations pass: royal banners on golden poles." },
	GoldenMushroom = { Cat = "VIP", Kind = "Deco", Name = "Golden Mushroom", Reward = true, Desc = "VIP daily reward: a glowing golden mushroom." },
	GlowPebbles = { Cat = "VIP", Kind = "Deco", Name = "Glow Pebbles", Reward = true, Desc = "VIP daily reward: little glowing pebbles." },
	VipEntrance = { Cat = "VIP", Kind = "Entrance", Name = "VIP Golden Entrance", Vip = "Colony", Desc = "VIP: golden arches over every hole of your nest." },
	VipCrown = { Cat = "VIP", Kind = "Crown", Name = "VIP Golden Crown", Vip = true, Desc = "VIP: a golden crown for your queen." },
	BlueAura = { Cat = "VIP", Kind = "Aura", Name = "Blue Aura", Reward = true, Desc = "VIP daily reward: a blue glow around your queen." },
	PinkAura = { Cat = "VIP", Kind = "Aura", Name = "Pink Aura", Reward = true, Desc = "VIP daily reward: a pink glow around your queen." },
	-- game passes (prices are set on the Creator Hub; Config.PASSES holds the ids)
	VIPColony = { Cat = "Passes", Kind = "Pass", Name = "VIP Colony", Price = 399, Desc = "Gold VIP name and chat tag, VIP golden entrance and VIP rewards." },
	DoubleFood = { Cat = "Passes", Kind = "Pass", Name = "2x Food Collection", Price = 299, Badge = "POPULAR", Desc = "Food your workers bring home counts double. Forever." },
	DoubleBuild = { Cat = "Passes", Kind = "Pass", Name = "2x Nest Building Speed", Price = 199, Desc = "Your workers dig new rooms twice as fast. Forever." },
	ExtraQueen = { Cat = "Passes", Kind = "Pass", Name = "Extra Queen Customization", Price = 149, Desc = "Glowing auras for your queen in 6 colors." },
	VIPDecor = { Cat = "Passes", Kind = "Pass", Name = "VIP Exclusive Decorations", Price = 249, Desc = "Unlock the golden queen statue, golden fountain and royal banners." },
	PremiumStats = { Cat = "Passes", Kind = "Pass", Name = "Premium Colony Statistics", Price = 99, Desc = "See food per minute, births, fights and growth in Inventory > Stats." },
	SuperSoldiers = { Cat = "Passes", Kind = "Pass", Name = "Super Soldiers", Price = 149, Desc = "Unlock the giant super soldier egg type forever." },
	VIP = { Cat = "VIP", Kind = "Pass", Name = "VIP Membership", Price = 599, Badge = "VIP", Desc = "Everything in VIP Colony, plus a golden crown, VIP golden ants, VIP decorations and a free cosmetic every day." },
	-- temporary purchases
	FoodBoost = { Cat = "Boosts", Kind = "Boost", Boost = "food", Seconds = 900, Name = "15-Minute 2x Food", Price = 49, Desc = "Food your workers bring home counts double for 15 minutes." },
	BuildBoost = { Cat = "Boosts", Kind = "Boost", Boost = "build", Seconds = 1800, Name = "30-Minute Building Boost", Price = 79, Desc = "Workers dig new rooms twice as fast for 30 minutes." },
	FoodDelivery = { Cat = "Boosts", Kind = "Delivery", Name = "Special Food Delivery", Price = 29, Desc = "150 food delivered to your storage right now." },
	Recovery = { Cat = "Boosts", Kind = "Recovery", Name = "Colony Recovery Boost", Price = 49, Desc = "Heals your queen and every ant to full health right now." },
	EggBoost = { Cat = "Boosts", Kind = "EggBoost", Name = "Egg Boost", Price = 39, Desc = "Eggs, larvae and pupae grow twice as fast for 10 minutes." },
	OrderRoom = { Cat = "Boosts", Kind = "OrderRoom", Name = "Order a Room", Price = 49, Desc = "Pick a room. Up to 16 workers dig it for you right away, twice as fast." },
	HelperQueen = { Cat = "Boosts", Kind = "HelperQueen", Name = "Helper Queen", Price = 99, Desc = "A young queen joins your colony now and lays eggs with you." },
}

Store.CATEGORIES = { "Featured", "Queen", "Ants", "Upgrades", "Decor", "Passes", "Boosts", "VIP" }
Store.CAT_NAMES = { Featured = "Featured", Queen = "Queen Skins", Ants = "Premium Ants", Upgrades = "Colony Upgrades", Decor = "Nest Decorations", Passes = "Game Passes", Boosts = "Boosts", VIP = "VIP" }
Store.ORDER = {
	Queen = { "WinterQueen", "ShadowQueen", "GoldenQueen", "CrystalQueen", "RoyalQueen", "DiamondQueen", "AncientQueen" },
	Ants = { "GoldenWorker", "RoyalBuilder", "ShadowScout", "CrystalGuard", "DiamondSoldier", "AncientWarrior", "BlackCarpenter", "BlueCrystal", "RoyalFire" },
	Upgrades = { "DecoSlots", "EggBundle", "LightThemes" },
	Decor = { "PremiumLights", "CrystalCluster", "PremiumEntrance", "GoldenDecor", "Waterfall", "RoyalThrone", "AncientStone" },
	Passes = { "DoubleFood", "DoubleBuild", "SuperSoldiers", "VIPColony", "VIPDecor", "ExtraQueen", "PremiumStats" },
	Boosts = { "FoodDelivery", "EggBoost", "FoodBoost", "Recovery", "OrderRoom", "BuildBoost", "HelperQueen" },
	VIP = { "VIP", "VIPColony", "VipCrown", "VIPGold", "VipEntrance", "GoldenStatue", "VipFountain", "VipBanner" },
}
-- the VIP daily reward gives these in order (never random)
Store.VIP_REWARDS = { "RoseGold", "GoldenMushroom", "BlueAura", "Emerald", "GlowPebbles", "PinkAura", "Sunset" }
Store.VIP_CLAIM_SECONDS = 20 * 3600
Store.ANT_CASTES = { "Worker", "Scout", "Soldier", "SuperSoldier" }
-- every ant skin gets snapshot codes 180 + index * 4 + caste
Store.ANT_SKINS = { "GoldenWorker", "DiamondSoldier", "CrystalGuard", "RoyalBuilder", "ShadowScout", "AncientWarrior", "BlueCrystal", "RoyalFire", "BlackCarpenter", "VIPGold", "RoseGold", "Emerald", "Sunset" }
Store.SKIN_CODE_BASE = 180
Store.BASE_DECO_SLOTS = 5
Store.EXTRA_DECO_SLOTS = 10
Store.DELIVERY_FOOD = 150

Store.THEMES = {
	Gold = rgb(255, 200, 90), Ice = rgb(150, 210, 255), Royal = rgb(190, 120, 255),
	Emerald = rgb(90, 230, 140), Rose = rgb(255, 130, 170), Ember = rgb(255, 110, 50),
}
Store.THEME_ORDER = { "Gold", "Ice", "Royal", "Emerald", "Rose", "Ember" }
Store.EGGS = {
	Golden = { Color = rgb(255, 210, 80), Material = Enum.Material.Metal },
	Pearl = { Color = rgb(245, 240, 255), Material = Enum.Material.Glass },
	Ruby = { Color = rgb(220, 40, 70), Material = Enum.Material.Glass },
	Emerald = { Color = rgb(50, 200, 110), Material = Enum.Material.Glass },
	Sapphire = { Color = rgb(60, 110, 255), Material = Enum.Material.Glass },
}
Store.EGG_ORDER = { "Golden", "Pearl", "Ruby", "Emerald", "Sapphire" }
Store.AURAS = {
	Gold = rgb(255, 210, 90), Blue = rgb(90, 170, 255), Pink = rgb(255, 120, 200),
	Green = rgb(110, 240, 140), Purple = rgb(170, 110, 255), White = rgb(255, 255, 255),
}
Store.AURA_ORDER = { "Gold", "Blue", "Pink", "Green", "Purple", "White" }

for key, d in Store.ITEMS do
	d.Key = key
end

-- is a limited item on sale this month?
function Store.onSale(key: string): boolean
	local d = Store.ITEMS[key]
	if not d or d.Reward or d.Vip or (d.Pass and d.Kind ~= "Pass") then
		return false
	end
	if d.Limited then
		local m = tonumber(os.date("!%m")) or 1
		return table.find(d.Limited, m) ~= nil
	end
	return d.Price ~= nil
end

-- featured: VIP, the limited item and a weekly pick (same for everyone)
function Store.featured(): { string }
	local out = { "VIP" }
	if Store.onSale("WinterQueen") then
		table.insert(out, "WinterQueen")
	end
	local pool = { "RoyalFire", "DiamondQueen", "RoyalThrone", "DoubleFood", "BlueCrystal", "Waterfall", "GoldenQueen" }
	local week = math.floor(os.time() / (7 * 86400))
	for i = 0, 2 do
		local k = pool[(week + i) % #pool + 1]
		if not table.find(out, k) then
			table.insert(out, k)
		end
	end
	table.insert(out, "FoodDelivery")
	return out
end

function Store.skinCode(skinKey: string, caste: string): number?
	local i = table.find(Store.ANT_SKINS, skinKey)
	local j = table.find(Store.ANT_CASTES, caste)
	if not i or not j then
		return nil
	end
	return Store.SKIN_CODE_BASE + (i - 1) * 4 + (j - 1)
end

-- ---------------------------------------------------------------- applying looks
local BODY = { Mesosoma = true, Pronotum = true, Propodeum = true, Scutellum = true, Head = true, Clypeus = true, Petiole = true, Gaster = true, GasterTip = true, GasterSeg1 = true, GasterSeg2 = true, GasterSeg3 = true, Scutum = true }

local function clearFX(model: Model)
	for _, d in model:GetDescendants() do
		if d.Name == "SkinFX" then
			d:Destroy()
		end
	end
end

-- repaint an ant model with a look; look = nil puts the species colors back
-- (pass them as fallback). effects = false skips lights and sparkles.
function Store.applyLook(model: Model, lookKey: string?, fallback, effects: boolean?)
	local AntRig = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("AntRig"))
	local look = lookKey and Store.LOOKS[lookKey]
	clearFX(model)
	AntRig.recolor(model, look or fallback)
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") and p.Name ~= "HumanoidRootPart" and p.Name ~= "Root" and p.Name ~= "Eye" and p.Name ~= "Ocellus" and not p.Name:find("Wing") then
			if p:GetAttribute("SkinBaseT") == nil then
				p:SetAttribute("SkinBaseT", p.Transparency)
			end
			local baseT = p:GetAttribute("SkinBaseT")
			p.Material = look and look.Material or Enum.Material.SmoothPlastic
			p.Reflectance = look and look.Reflectance or 0
			local t = (look and look.Transparency and BODY[p.Name]) and math.max(baseT, look.Transparency) or baseT
			p.Transparency = t
			if p:GetAttribute("BaseT") ~= nil then
				p:SetAttribute("BaseT", t)
			end
		end
	end
	if look and effects ~= false then
		local gaster = model:FindFirstChild("Gaster", true) or model:FindFirstChild("Mesosoma", true)
		if gaster and look.Glow then
			local l = Instance.new("PointLight")
			l.Name = "SkinFX"
			l.Color = look.Glow
			l.Brightness = 1.2
			l.Range = 8
			l.Parent = gaster
		end
		local meso = model:FindFirstChild("Mesosoma", true)
		if meso and look.Sparkle then
			local e = Instance.new("ParticleEmitter")
			e.Name = "SkinFX"
			e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
			e.Color = ColorSequence.new(look.Sparkle)
			e.LightEmission = 1
			e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.5), NumberSequenceKeypoint.new(1, 0) })
			e.Lifetime = NumberRange.new(0.6, 1.1)
			e.Rate = 6
			e.Speed = NumberRange.new(0.5, 1.5)
			e.SpreadAngle = Vector2.new(180, 180)
			e.Parent = meso
		end
	end
end

-- golden crown on the queen's head
function Store.addCrown(model: Model, color: Color3?)
	local head = model:FindFirstChild("Head", true) :: BasePart?
	local old = model:FindFirstChild("Crown", true)
	if old then
		old:Destroy()
	end
	if not head then
		return
	end
	color = color or rgb(255, 200, 50)
	local crown = Instance.new("Model")
	crown.Name = "Crown"
	local s = head.Size.X / 1.75
	local top = head.CFrame * CFrame.new(0, head.Size.Y * 0.5, 0)
	local function part(size: Vector3, cf: CFrame, col: Color3, shape)
		local p = Instance.new("Part")
		p.Size = size * s
		p.CFrame = cf
		p.Color = col
		p.Material = Enum.Material.Metal
		p.Reflectance = 0.3
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Massless = true
		p.CastShadow = false
		if shape then
			p.Shape = shape
		end
		p.Parent = crown
		local w = Instance.new("WeldConstraint")
		w.Part0 = head
		w.Part1 = p
		w.Parent = p
		return p
	end
	part(Vector3.new(0.3, 1.3, 1.3), top * CFrame.Angles(0, 0, math.rad(90)), color, Enum.PartType.Cylinder)
	for i = 0, 4 do
		local a = i / 5 * math.pi * 2
		part(Vector3.new(0.22, 0.55, 0.22), top * CFrame.new(math.cos(a) * 0.55 * s, 0.4 * s, math.sin(a) * 0.55 * s), color)
		part(Vector3.new(0.16, 0.16, 0.16), top * CFrame.new(math.cos(a) * 0.55 * s, 0.72 * s, math.sin(a) * 0.55 * s), i % 2 == 0 and rgb(230, 40, 70) or rgb(70, 170, 255), Enum.PartType.Ball)
	end
	crown.Parent = model
end

function Store.removeCrown(model: Model)
	local old = model:FindFirstChild("Crown", true)
	if old then
		old:Destroy()
	end
end

function Store.setAura(model: Model, auraKey: string?)
	local root = model:FindFirstChild("HumanoidRootPart") or model.PrimaryPart
	local old = model:FindFirstChild("AuraFX", true)
	while old do
		old:Destroy()
		old = model:FindFirstChild("AuraFX", true)
	end
	local col = auraKey and Store.AURAS[auraKey]
	if not root or not col then
		return
	end
	local l = Instance.new("PointLight")
	l.Name = "AuraFX"
	l.Color = col
	l.Brightness = 2
	l.Range = 14
	l.Parent = root
	local e = Instance.new("ParticleEmitter")
	e.Name = "AuraFX"
	e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	e.Color = ColorSequence.new(col)
	e.LightEmission = 1
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.7), NumberSequenceKeypoint.new(1, 0) })
	e.Transparency = NumberSequence.new(0.2, 1)
	e.Lifetime = NumberRange.new(1, 1.6)
	e.Rate = 10
	e.Speed = NumberRange.new(0.3, 1)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Parent = root
end

-- ---------------------------------------------------------------- decorations
-- Each builder returns a Model whose pivot sits on the floor at its center.
local function mk(parent: Instance, size: Vector3, cf: CFrame, color: Color3, mat: Enum.Material?, shape: Enum.PartType?, alpha: number?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = mat or Enum.Material.SmoothPlastic
	if shape then
		p.Shape = shape
	end
	if alpha then
		p.Transparency = alpha
	end
	p.Parent = parent
	return p
end

local function light(parent: Instance, color: Color3, range: number, brightness: number?)
	local l = Instance.new("PointLight")
	l.Color = color
	l.Range = range
	l.Brightness = brightness or 1.2
	l.Parent = parent
	return l
end

local CYL = Enum.PartType.Cylinder
local BALL = Enum.PartType.Ball
local UP = CFrame.Angles(0, 0, math.rad(90)) -- turns a cylinder upright
local GOLD = rgb(240, 190, 60)

local BUILDERS = {}
BUILDERS.CrystalCluster = function(m)
	local col = rgb(120, 230, 255)
	local spots = { { 0, 0, 0, 1.3, 0 }, { 1.6, 0, 0.4, 0.9, -20 }, { -1.4, 0, 0.6, 1.0, 18 }, { 0.5, 0, -1.4, 0.8, 12 }, { -0.6, 0, 1.6, 0.7, -14 } }
	for _, s in spots do
		local h = 4 * s[4]
		local base = CFrame.new(s[1], 0, s[3]) * CFrame.Angles(math.rad(s[5]), 0, math.rad(s[5] * 0.7))
		mk(m, Vector3.new(0.9 * s[4], h, 0.9 * s[4]), base * CFrame.new(0, h / 2, 0) * CFrame.Angles(0, math.rad(45), 0), col, Enum.Material.Glass, nil, 0.15)
		mk(m, Vector3.new(0.5 * s[4], 0.8 * s[4], 0.5 * s[4]), base * CFrame.new(0, h + 0.2, 0) * CFrame.Angles(math.rad(45), math.rad(45), 0), col, Enum.Material.Neon)
	end
	mk(m, Vector3.new(0.6, 4.6, 4.6), CFrame.new(0, 0.3, 0) * UP, rgb(80, 70, 70), Enum.Material.Slate, CYL)
	light(m:GetChildren()[2], col, 22, 1.6)
end
BUILDERS.GoldenDecor = function(m)
	mk(m, Vector3.new(2.6, 2.6, 2.6), CFrame.new(0, 1.6, 0), GOLD, Enum.Material.Metal, BALL).Reflectance = 0.3
	mk(m, Vector3.new(1.6, 1.4, 1.4), CFrame.new(0, 3.1, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	mk(m, Vector3.new(0.4, 2.0, 2.0), CFrame.new(0, 3.9, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	mk(m, Vector3.new(0.4, 1.8, 1.8), CFrame.new(0, 0.2, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	for i = 1, 14 do
		local a = i * 2.4
		local r = 2.2 + (i % 3) * 0.5
		mk(m, Vector3.new(0.18, 0.8, 0.8), CFrame.new(math.cos(a) * r, 0.1 + (i % 4) * 0.12, math.sin(a) * r) * CFrame.Angles(math.rad(i * 9), 0, math.rad(90 + i * 7)), GOLD, Enum.Material.Metal, CYL)
	end
	light(m:GetChildren()[1], rgb(255, 210, 120), 14, 1)
end
BUILDERS.PremiumLights = function(m)
	for i, x in { -2.5, 0, 2.5 } do
		local h = 3 + (i % 2) * 1.2
		mk(m, Vector3.new(h, 0.25, 0.25), CFrame.new(x, h / 2, 0) * UP, rgb(70, 50, 40), Enum.Material.Wood, CYL)
		local orb = mk(m, Vector3.new(1.1, 1.1, 1.1), CFrame.new(x, h + 0.4, 0), rgb(255, 226, 150), Enum.Material.Neon, BALL)
		mk(m, Vector3.new(1.6, 1.6, 1.6), CFrame.new(x, h + 0.4, 0), rgb(255, 210, 120), Enum.Material.Glass, BALL, 0.7)
		light(orb, rgb(255, 214, 140), 16, 1.3)
	end
end
BUILDERS.RoyalThrone = function(m)
	mk(m, Vector3.new(4, 0.15, 9), CFrame.new(0, 0.08, 1.5), rgb(170, 20, 40), Enum.Material.Fabric)
	mk(m, Vector3.new(4.2, 0.2, 0.3), CFrame.new(0, 0.1, 6), GOLD, Enum.Material.Metal)
	mk(m, Vector3.new(3.4, 1.4, 2.6), CFrame.new(0, 0.7, -2), GOLD, Enum.Material.Metal)
	mk(m, Vector3.new(3.2, 0.5, 2.4), CFrame.new(0, 1.6, -2), rgb(160, 20, 40), Enum.Material.Fabric)
	mk(m, Vector3.new(3.4, 4.4, 0.5), CFrame.new(0, 3.2, -3.1), GOLD, Enum.Material.Metal)
	mk(m, Vector3.new(2.6, 3.4, 0.2), CFrame.new(0, 3.2, -2.8), rgb(160, 20, 40), Enum.Material.Fabric)
	mk(m, Vector3.new(0.9, 0.9, 0.9), CFrame.new(0, 5.6, -3.1), rgb(230, 40, 70), Enum.Material.Neon, BALL)
	for _, x in { -1.6, 1.6 } do
		mk(m, Vector3.new(0.5, 0.5, 2.6), CFrame.new(x, 2.1, -2), GOLD, Enum.Material.Metal)
		mk(m, Vector3.new(6, 0.8, 0.8), CFrame.new(x * 2.4, 3, 1) * UP, rgb(235, 225, 205), Enum.Material.Marble, CYL)
		local cap = mk(m, Vector3.new(1.3, 0.4, 1.3), CFrame.new(x * 2.4, 6.1, 1), GOLD, Enum.Material.Metal)
		light(cap, rgb(255, 210, 140), 14, 1)
	end
end
BUILDERS.Waterfall = function(m)
	local rock = rgb(90, 84, 80)
	mk(m, Vector3.new(6, 7, 1.8), CFrame.new(0, 3.5, -2.4), rock, Enum.Material.Slate)
	mk(m, Vector3.new(2, 5, 2), CFrame.new(-2.8, 2.5, -1.6) * CFrame.Angles(0, 0.3, 0.1), rock, Enum.Material.Slate)
	mk(m, Vector3.new(2, 4, 2), CFrame.new(2.8, 2, -1.6) * CFrame.Angles(0, -0.3, -0.1), rock, Enum.Material.Slate)
	local water = mk(m, Vector3.new(2.2, 6.4, 0.25), CFrame.new(0, 3.6, -1.35), rgb(120, 200, 255), Enum.Material.Glass, nil, 0.3)
	mk(m, Vector3.new(0.6, 6.4, 0.2), CFrame.new(-0.5, 3.6, -1.25), rgb(220, 245, 255), Enum.Material.Neon, nil, 0.6)
	mk(m, Vector3.new(0.6, 5.4, 4.4), CFrame.new(0, 0.3, 0.4) * UP, rgb(60, 150, 220), Enum.Material.Glass, CYL, 0.25)
	mk(m, Vector3.new(0.4, 6, 5), CFrame.new(0, 0.15, 0.4) * UP, rock, Enum.Material.Slate, CYL)
	light(water, rgb(140, 210, 255), 16, 1)
	local e = Instance.new("ParticleEmitter")
	e.Texture = "rbxasset://textures/particles/smoke_main.dds"
	e.Color = ColorSequence.new(rgb(230, 245, 255))
	e.Transparency = NumberSequence.new(0.6, 1)
	e.Size = NumberSequence.new(0.8, 2)
	e.Lifetime = NumberRange.new(0.8, 1.4)
	e.Rate = 8
	e.Speed = NumberRange.new(0.5, 1.2)
	e.Parent = water
end
BUILDERS.AncientStone = function(m)
	local stone = rgb(150, 140, 120)
	local moss = rgb(80, 120, 60)
	for _, x in { -3.2, 3.2 } do
		mk(m, Vector3.new(1.6, 0.6, 1.6), CFrame.new(x, 0.3, 0), stone, Enum.Material.Cobblestone)
		mk(m, Vector3.new(1.2, 6, 1.2), CFrame.new(x, 3.6, 0), stone, Enum.Material.Slate)
		mk(m, Vector3.new(1.25, 1.4, 1.25), CFrame.new(x, 2, 0), moss, Enum.Material.Grass, nil, 0.1)
	end
	mk(m, Vector3.new(8.4, 1.2, 1.8), CFrame.new(0, 7.2, 0), stone, Enum.Material.Cobblestone)
	mk(m, Vector3.new(8.6, 0.35, 1.9), CFrame.new(0, 7.9, 0), moss, Enum.Material.Grass)
	local rune = mk(m, Vector3.new(1, 1, 0.1), CFrame.new(0, 7.2, 0.92), rgb(90, 230, 200), Enum.Material.Neon)
	light(rune, rgb(90, 230, 200), 12, 1)
	mk(m, Vector3.new(2, 0.8, 1.4), CFrame.new(1.2, 0.4, 2.2) * CFrame.Angles(0, 0.6, 0.2), stone, Enum.Material.Slate)
end
BUILDERS.GoldenStatue = function(m)
	mk(m, Vector3.new(3.6, 1.2, 3.6), CFrame.new(0, 0.6, 0), rgb(235, 225, 205), Enum.Material.Marble)
	mk(m, Vector3.new(3.8, 0.2, 3.8), CFrame.new(0, 1.25, 0), GOLD, Enum.Material.Metal)
	local AntRig = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("AntRig"))
	local ok, q = pcall(AntRig.build, { caste = "Queen", scale = 0.55, colors = Store.LOOKS.Golden })
	if ok and q then
		for _, d in q:GetDescendants() do
			if d:IsA("BasePart") then
				d.Anchored = true
				d.CanCollide = false
				d.CanQuery = false
				d.CanTouch = false
				d.Material = Enum.Material.Metal
				d.Reflectance = 0.3
			elseif d:IsA("JointInstance") or d:IsA("Humanoid") then
				d:Destroy()
			end
		end
		local _, size = q:GetBoundingBox()
		q:PivotTo(CFrame.new(0, 1.35 + size.Y / 2, 0) * CFrame.Angles(0, math.rad(180), 0))
		for _, d in q:GetChildren() do
			d.Parent = m
		end
		q:Destroy()
	end
	light(m:GetChildren()[2], rgb(255, 220, 140), 14, 1.2)
end
BUILDERS.VipFountain = function(m)
	mk(m, Vector3.new(0.8, 5.6, 5.6), CFrame.new(0, 0.4, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	mk(m, Vector3.new(0.3, 4.8, 4.8), CFrame.new(0, 0.75, 0) * UP, rgb(90, 180, 255), Enum.Material.Glass, CYL, 0.2)
	mk(m, Vector3.new(3, 0.8, 0.8), CFrame.new(0, 2, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	mk(m, Vector3.new(0.4, 2.4, 2.4), CFrame.new(0, 3.5, 0) * UP, GOLD, Enum.Material.Metal, CYL)
	local top = mk(m, Vector3.new(1, 1, 1), CFrame.new(0, 4.1, 0), rgb(160, 220, 255), Enum.Material.Neon, BALL)
	for i = 0, 5 do
		local a = i / 6 * math.pi * 2
		mk(m, Vector3.new(0.25, 2.4, 0.25), CFrame.new(math.cos(a) * 0.9, 2.6, math.sin(a) * 0.9) * CFrame.Angles(math.sin(a) * 0.5, 0, -math.cos(a) * 0.5), rgb(170, 225, 255), Enum.Material.Glass, nil, 0.3)
	end
	light(top, rgb(160, 220, 255), 14, 1.2)
end
BUILDERS.VipBanner = function(m)
	for _, x in { -2.5, 2.5 } do
		mk(m, Vector3.new(7, 0.3, 0.3), CFrame.new(x, 3.5, 0) * UP, GOLD, Enum.Material.Metal, CYL)
		mk(m, Vector3.new(0.6, 0.6, 0.6), CFrame.new(x, 7.2, 0), GOLD, Enum.Material.Metal, BALL)
		mk(m, Vector3.new(1.8, 3.4, 0.1), CFrame.new(x + (x < 0 and 1 or -1) * 0.1, 5, 0.25), rgb(150, 20, 40), Enum.Material.Fabric)
		local emblem = mk(m, Vector3.new(0.8, 0.8, 0.12), CFrame.new(x + (x < 0 and 1 or -1) * 0.1, 5.2, 0.32), GOLD, Enum.Material.Neon)
		light(emblem, rgb(255, 200, 120), 8, 0.6)
	end
end
BUILDERS.GoldenMushroom = function(m)
	mk(m, Vector3.new(2.4, 0.8, 0.8), CFrame.new(0, 1.2, 0) * UP, rgb(250, 240, 210), Enum.Material.SmoothPlastic, CYL)
	local cap = mk(m, Vector3.new(3.2, 1.6, 3.2), CFrame.new(0, 2.6, 0), GOLD, Enum.Material.Neon, BALL)
	mk(m, Vector3.new(3.4, 0.6, 3.4), CFrame.new(0, 2.2, 0) * UP * CFrame.Angles(0, 0, 0), rgb(200, 150, 40), Enum.Material.Metal, CYL)
	light(cap, rgb(255, 210, 100), 14, 1.2)
end
BUILDERS.GlowPebbles = function(m)
	local cols = { rgb(120, 230, 255), rgb(255, 160, 220), rgb(170, 255, 140), rgb(255, 220, 120) }
	for i = 1, 9 do
		local a = i * 2.2
		local r = 0.6 + (i % 3) * 0.9
		local s = 0.5 + (i % 3) * 0.25
		local p = mk(m, Vector3.new(s, s * 0.7, s), CFrame.new(math.cos(a) * r, s * 0.3, math.sin(a) * r), cols[i % 4 + 1], Enum.Material.Neon, BALL)
		if i % 3 == 0 then
			light(p, cols[i % 4 + 1], 8, 0.8)
		end
	end
end

-- nest entrance arch (also used as the shop preview)
local function arch(m, gold: boolean)
	local col = gold and GOLD or rgb(150, 140, 120)
	local mat = gold and Enum.Material.Metal or Enum.Material.Cobblestone
	for _, x in { -3.4, 3.4 } do
		mk(m, Vector3.new(1, 5, 1), CFrame.new(x, 2.5, 0), col, mat)
		local lamp = mk(m, Vector3.new(0.7, 0.9, 0.7), CFrame.new(x, 5.4, 0), gold and rgb(255, 240, 200) or rgb(255, 200, 120), Enum.Material.Neon)
		light(lamp, gold and rgb(255, 220, 140) or rgb(255, 190, 110), 14, 1)
	end
	for i = 0, 6 do
		local a = math.pi * i / 6
		mk(m, Vector3.new(1.1, 0.9, 1.1), CFrame.new(math.cos(a) * 3.4, 5 + math.sin(a) * 2, 0) * CFrame.Angles(0, 0, a), col, mat)
	end
	if gold then
		mk(m, Vector3.new(1.4, 1.4, 0.2), CFrame.new(0, 7.3, 0.5), rgb(230, 40, 70), Enum.Material.Neon)
	end
end
BUILDERS.PremiumEntrance = function(m)
	arch(m, false)
end
BUILDERS.VipEntrance = function(m)
	arch(m, true)
end

function Store.buildDeco(key: string): Model?
	local f = BUILDERS[key]
	if not f then
		return nil
	end
	local m = Instance.new("Model")
	m.Name = "Deco_" .. key
	f(m)
	m.WorldPivot = CFrame.new()
	return m
end

return Store
