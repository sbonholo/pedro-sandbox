-- Shop: everything players can buy with Robux, checked and granted only on
-- the server. Catalog: ReplicatedStorage.Empire.Store. Ids: Config.PASSES and
-- Config.PRODUCT_TIERS.
--
-- How a purchase works
-- * Game passes: Roblox's pass prompt; ownership is always checked with
--   MarketplaceService on the server (cached per session).
-- * Everything else: one developer product per price. Before the prompt the
--   server saves which item the player picked for that price (c.store.pend).
--   ProcessReceipt grants that item. If nothing was picked (or the item can't
--   be granted any more) the Robux become shop credit, so nothing is lost.
--   Receipt ids are saved with the colony: one receipt is never granted twice.
-- * Free users (Pedro) and the game's creator get everything free.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Store = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("Store"))

local Shop = {}
local G, Config, Colony

local passCache = {} -- [userId] = { [passKey] = bool }
local granted = {} -- [purchaseId] = true this session
local tierById = {} -- [productId] = price

-- ---------------------------------------------------------------- setup
function Shop.init(g)
	G = g
	Config = g.Config
	Colony = g.Colony
	for price, id in Config.PRODUCT_TIERS do
		if id ~= 0 then
			tierById[id] = price
		end
	end
	MarketplaceService.ProcessReceipt = Shop.processReceipt
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, bought)
		if not bought then
			return
		end
		for key, d in Config.PASSES do
			if d.Id == passId then
				passCache[player.UserId] = passCache[player.UserId] or {}
				passCache[player.UserId][key] = true
				local c = Colony.get(player)
				if c then
					Shop.onPassGranted(c, key)
				end
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		passCache[p.UserId] = nil
	end)
end

function Shop.isFree(player: Player): boolean
	if Config.FREE_USERS[player.UserId] then
		return true
	end
	return game.CreatorType == Enum.CreatorType.User and game.CreatorId ~= 0 and game.CreatorId == player.UserId
end

function Shop.owns(player: Player, passKey: string): boolean
	if Shop.isFree(player) then
		return true
	end
	local d = Config.PASSES[passKey]
	if not d or d.Id == 0 then
		return false
	end
	local cache = passCache[player.UserId]
	if not cache then
		cache = {}
		passCache[player.UserId] = cache
	end
	if cache[passKey] == nil then
		local ok, has = pcall(MarketplaceService.UserOwnsGamePassAsync, MarketplaceService, player.UserId, d.Id)
		if not ok then
			return false -- try again next time (do not cache a failure)
		end
		cache[passKey] = has == true
	end
	return cache[passKey]
end

function Shop.passesFor(player: Player)
	local out = {}
	for key in Config.PASSES do
		out[key] = Shop.owns(player, key)
	end
	return out
end

-- ---------------------------------------------------------------- colony data
local function st(c)
	if not c.store then
		c.store = { own = {}, eq = {}, decos = {}, boosts = {}, pend = {}, credit = 0, vipClaim = 0, rewards = 0 }
	end
	return c.store
end
Shop.state = st

local function isVip(c): boolean
	return Shop.owns(c.owner, "VIP")
end
local function isVipColony(c): boolean
	return isVip(c) or Shop.owns(c.owner, "VIPColony")
end

-- does this colony have the item (bought, earned or unlocked by a pass)?
function Shop.has(c, key: string): boolean
	local d = Store.ITEMS[key]
	if not d then
		return false
	end
	if d.Kind == "Pass" then
		return Shop.owns(c.owner, key)
	end
	if d.Vip == "Colony" then
		return isVipColony(c)
	elseif d.Vip then
		return isVip(c)
	end
	if d.Pass then
		return Shop.owns(c.owner, d.Pass)
	end
	if Shop.isFree(c.owner) and not d.Reward then
		return true
	end
	return st(c).own[key] == true
end

function Shop.slots(c): number
	return Store.BASE_DECO_SLOTS + (Shop.has(c, "DecoSlots") and Store.EXTRA_DECO_SLOTS or 0)
end

-- ---------------------------------------------------------------- multipliers
local function boostLeft(c, kind: string): number
	return math.max(0, (st(c).boosts[kind] or 0) - os.time())
end

-- food your workers bring home (never above 2x: pass and boost don't stack)
function Shop.foodMult(c): number
	if Shop.owns(c.owner, "DoubleFood") or boostLeft(c, "food") > 0 then
		return 2
	end
	return 1
end

function Shop.buildMult(c): number
	if Shop.owns(c.owner, "DoubleBuild") or boostLeft(c, "build") > 0 then
		return 2
	end
	return 1
end

-- snapshot code for one of this colony's ants (premium skin or species look)
function Shop.antCode(c, caste: string): number
	local skin = c.store and c.store.eq["ant_" .. caste]
	if skin then
		local code = Store.skinCode(skin, caste)
		if code then
			return code
		end
	end
	return Config.antCode(c.species, caste)
end

-- ---------------------------------------------------------------- visuals
local function speciesColors(c)
	return Config.SPECIES[c.species] or Config.SPECIES.Garden
end

-- the player's queen: skin, crown, aura and VIP name tag
function Shop.applyQueen(c)
	local char = c.owner.Character
	if not char then
		return
	end
	local s = st(c)
	local skin = s.eq.queen and Shop.has(c, s.eq.queen) and s.eq.queen or nil
	local look = skin and Store.ITEMS[skin].Look
	Store.applyLook(char, look, speciesColors(c), true)
	local crown = (skin and Store.ITEMS[skin].Crown) or (s.eq.crown and Shop.has(c, "VipCrown"))
	if crown then
		Store.addCrown(char)
	else
		Store.removeCrown(char)
	end
	local aura = s.eq.aura
	local auraOk = aura and (Shop.owns(c.owner, "ExtraQueen") or (aura == "Blue" and Shop.has(c, "BlueAura")) or (aura == "Pink" and Shop.has(c, "PinkAura")))
	Store.setAura(char, auraOk and aura or nil)
	-- VIP tag over the queen and in chat
	local vip = isVipColony(c)
	c.owner:SetAttribute("VIP", vip or nil)
	local head = char:FindFirstChild("Head", true)
	local old = char:FindFirstChild("VipTag", true)
	if old then
		old:Destroy()
	end
	if vip and head then
		local bb = Instance.new("BillboardGui")
		bb.Name = "VipTag"
		bb.Size = UDim2.fromOffset(200, 28)
		bb.StudsOffsetWorldSpace = Vector3.new(0, 4.5, 0)
		bb.MaxDistance = 90
		bb.LightInfluence = 0
		local tl = Instance.new("TextLabel")
		tl.BackgroundTransparency = 1
		tl.Size = UDim2.fromScale(1, 1)
		tl.Text = "VIP  " .. c.owner.DisplayName
		tl.TextColor3 = Color3.fromRGB(255, 214, 80)
		tl.TextStrokeTransparency = 0.3
		tl.FontFace = Font.fromEnum(Enum.Font.BuilderSansBold)
		tl.TextScaled = true
		tl.Parent = bb
		bb.Parent = head
	end
end

-- every chamber light in the room theme color (or its normal color)
function Shop.applyTheme(c)
	local theme = st(c).eq.theme
	local col = theme and Shop.has(c, "LightThemes") and Store.THEMES[theme]
	for _, ch in c.chambers or {} do
		local holder = ch.visual
		local light = holder and holder:FindFirstChildOfClass("PointLight")
		if light then
			light.Color = col or Config.CHAMBERS[ch.type].Light
		end
	end
end

function Shop.themeColor(key: string): Color3?
	return Store.THEMES[key]
end

-- egg color for the brood parts (nil = normal eggs)
function Shop.eggLook(c)
	local e = c.store and c.store.eq.egg
	if e and Shop.has(c, "EggBundle") then
		return Store.EGGS[e]
	end
	return nil
end

local function decoFolder(c, name: string): Folder
	local f = c.folder:FindFirstChild(name)
	if not f then
		f = Instance.new("Folder")
		f.Name = name
		f.Parent = c.folder
	end
	return f :: Folder
end

-- placed decorations: one model each, rebuilt from the saved list
function Shop.buildDecos(c)
	local f = decoFolder(c, "Decorations")
	f:ClearAllChildren()
	for i, d in st(c).decos do
		if Shop.has(c, d.k) then
			local m = Store.buildDeco(d.k)
			if m then
				m.Name = "Deco_" .. i
				m:PivotTo(CFrame.new(c.origin + Vector3.new(d.x, d.y, d.z)) * CFrame.Angles(0, d.r or 0, 0))
				m.Parent = f
			end
		end
	end
end

-- an arch over every nest entrance
local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }
function Shop.buildEntrances(c)
	local f = decoFolder(c, "Entrances")
	f:ClearAllChildren()
	local key = st(c).eq.entrance
	if not key or not Shop.has(c, key) then
		c.entranceSig = nil
		return
	end
	local sig = key
	for _, n in c.nodes or {} do
		if n.entrance then
			local top = workspace:Raycast(n.pos + Vector3.new(0, 30, 0), Vector3.new(0, -60, 0), terrainOnly)
			local base = top and top.Position or n.pos
			local m = Store.buildDeco(key)
			if m then
				local out = Vector3.new(n.pos.X - c.origin.X, 0, n.pos.Z - c.origin.Z)
				local yaw = out.Magnitude > 0.1 and math.atan2(-out.X, -out.Z) or 0
				m:PivotTo(CFrame.new(base - Vector3.new(0, 0.6, 0)) * CFrame.Angles(0, yaw, 0))
				m.Parent = f
			end
			sig ..= string.format("|%d", n.id or 0)
		end
	end
	c.entranceSig = sig
end

function Shop.applyAll(c)
	Shop.applyQueen(c)
	Shop.applyTheme(c)
	Shop.buildDecos(c)
	Shop.buildEntrances(c)
	c.dirty = true
end

-- ---------------------------------------------------------------- granting
local function toast(c, msg: string, kind: string?)
	G.toast(c.owner, msg, kind or "good")
end

-- can the item be bought right now? (checked before anyone is charged)
local function check(c, key: string, arg): (boolean, string?)
	local d = Store.ITEMS[key]
	if not d then
		return false, "Unknown item."
	end
	if d.Kind == "Pass" then
		if Shop.owns(c.owner, key) then
			return false, "You already have " .. d.Name .. "."
		end
		return true
	end
	if not Store.onSale(key) then
		return false, d.Limited and (d.Name .. " is not on sale right now.") or (d.Name .. " can't be bought.")
	end
	local k = d.Kind
	if k == "Queen" or k == "Ant" or k == "Deco" or k == "Entrance" or k == "Theme" or k == "Egg" or k == "Slots" then
		if Shop.has(c, key) then
			return false, "You already own " .. d.Name .. "."
		end
		return true
	elseif k == "Delivery" then
		if c.food >= c.foodCap - 1 then
			return false, "Your food storage is full. Build more Food Storage first."
		end
		return true
	elseif k == "Recovery" or k == "Boost" or k == "EggBoost" then
		return true
	elseif k == "OrderRoom" then
		if type(arg) ~= "string" or not table.find(Config.SHOP_ROOMS, arg) then
			return false, "Pick a room first."
		end
		if not Colony.findChamber(c, "Queen") then
			return false, "Make your Queen Chamber first."
		end
		if #Colony.chambersOf(c, arg) >= Config.CHAMBERS[arg].Max then
			return false, "You already have the most " .. Config.CHAMBERS[arg].Display .. " rooms."
		end
		if c.counts.Worker < 4 then
			return false, "You need at least 4 workers to dig a room."
		end
		return G.Builder.canOrder(c, arg)
	elseif k == "HelperQueen" then
		if not Colony.findChamber(c, "Queen") then
			return false, "Make your Queen Chamber first."
		end
		if (c.counts.Queen or 0) >= Config.FLIGHT.MaxHelperQueens then
			return false, "Your colony already has the most helper queens (" .. Config.FLIGHT.MaxHelperQueens .. ")."
		end
		return true
	end
	return false, "Unknown item."
end

local function heal(c)
	local char = c.owner.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if hum and hum.Health > 0 then
		hum.Health = hum.MaxHealth
	end
	for _, ant in c.ants or {} do
		ant.hp = ant.maxHp or G.Ants.maxHpOf(c, ant.caste)
	end
end

-- give the item. Returns false when it could not be given (no charge kept).
local function grant(c, key: string, arg): boolean
	local d = Store.ITEMS[key]
	local s = st(c)
	local k = d.Kind
	if k == "Queen" or k == "Ant" or k == "Deco" or k == "Entrance" or k == "Theme" or k == "Egg" or k == "Slots" then
		s.own[key] = true
		-- wear it right away
		if k == "Queen" then
			s.eq.queen = key
		elseif k == "Ant" then
			for _, caste in d.Castes do
				s.eq["ant_" .. caste] = key
			end
		elseif k == "Entrance" then
			s.eq.entrance = key
		elseif k == "Theme" then
			s.eq.theme = s.eq.theme or "Gold"
		elseif k == "Egg" then
			s.eq.egg = s.eq.egg or "Golden"
		end
		Shop.applyAll(c)
		toast(c, d.Name .. " unlocked!" .. (k == "Deco" and " Open Inventory and press Place inside your nest." or ""))
	elseif k == "Boost" then
		s.boosts[d.Boost] = math.max(os.time(), s.boosts[d.Boost] or 0) + d.Seconds
		toast(c, d.Name .. " started! " .. d.Desc)
	elseif k == "Delivery" then
		Colony.addFood(c, Store.DELIVERY_FOOD)
		toast(c, "Special Food Delivery! " .. Store.DELIVERY_FOOD .. " food arrived in your storage.")
	elseif k == "Recovery" then
		heal(c)
		toast(c, "Colony Recovery! Your queen and every ant are back to full health.")
	elseif k == "EggBoost" then
		c.boostUntil = math.max(os.time(), c.boostUntil or 0) + Config.EGG_BOOST_SECONDS
		toast(c, "Egg Boost! Your brood grows twice as fast for 10 minutes.")
	elseif k == "OrderRoom" then
		local ok, err = G.Builder.order(c, arg)
		if not ok then
			G.toast(c.owner, err or "Workers could not start that room.", "warn")
			return false
		end
	elseif k == "HelperQueen" then
		local qc = Colony.findChamber(c, "Queen")
		if not qc then
			return false
		end
		G.Ants.spawn(c, "Queen", Colony.floor(c, qc.node), qc.node)
		G.event("join", qc.floor, "Queen")
		toast(c, "A young queen joined your colony! She lives in your Queen Chamber and lays eggs too.")
		Colony.checkObjectives(c)
	else
		return false
	end
	c.dirty = true
	return true
end

function Shop.onPassGranted(c, key: string)
	local d = Store.ITEMS[key]
	local s = st(c)
	if key == "VIP" then
		s.eq.crown = true
		for _, caste in Store.ANT_CASTES do
			s.eq["ant_" .. caste] = "VIPGold"
		end
		s.eq.entrance = "VipEntrance"
	elseif key == "VIPColony" then
		s.eq.entrance = s.eq.entrance or "VipEntrance"
	elseif key == "ExtraQueen" then
		s.eq.aura = s.eq.aura or "Gold"
	end
	Shop.applyAll(c)
	toast(c, "Thank you! " .. (d and d.Name or key) .. " unlocked." .. (key == "SuperSoldiers" and " Tab > Eggs, pick Super soldier." or ""))
end

-- ---------------------------------------------------------------- buying
-- the player pressed Buy
function Shop.buy(player: Player, key: string, arg)
	local c = Colony.get(player)
	local d = Store.ITEMS[key]
	if not c or not c.loaded or not d then
		return
	end
	local ok, why = check(c, key, arg)
	if not ok then
		return G.toast(player, why or "You can't buy that right now.", "warn")
	end
	if Shop.isFree(player) then
		if d.Kind == "Pass" then
			Shop.onPassGranted(c, key)
		else
			grant(c, key, arg)
		end
		return
	end
	local s = st(c)
	if d.Kind == "Pass" then
		local pass = Config.PASSES[key]
		if not pass or pass.Id == 0 then
			return G.toast(player, d.Name .. " is not for sale yet.", "info")
		end
		MarketplaceService:PromptGamePassPurchase(player, pass.Id)
		return
	end
	-- shop credit from an earlier purchase pays first
	if (s.credit or 0) >= d.Price then
		if grant(c, key, arg) then
			s.credit -= d.Price
			c.dirty = true
		end
		return
	end
	local id = Config.PRODUCT_TIERS[d.Price]
	if not id or id == 0 then
		return G.toast(player, d.Name .. " is not for sale yet.", "info")
	end
	s.pend[tostring(d.Price)] = { k = key, a = type(arg) == "string" and arg or nil }
	c.dirty = true
	if G.Data.available then
		G.Data.save(c) -- remember the pick, even if the player leaves mid-purchase
	end
	MarketplaceService:PromptProductPurchase(player, id)
end

local function hasReceipt(c, id: string): boolean
	return table.find(c.receipts or {}, id) ~= nil
end

function Shop.processReceipt(info)
	local purchaseId = tostring(info.PurchaseId)
	if granted[purchaseId] then
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	local player = Players:GetPlayerByUserId(info.PlayerId)
	local c = player and Colony.get(player)
	if not c or not c.loaded then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- retried when the colony is loaded
	end
	if hasReceipt(c, purchaseId) then
		granted[purchaseId] = true
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	local price = tierById[info.ProductId]
	if not price then
		warn("[Empire] unknown product id ", info.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local s = st(c)
	local p = s.pend[tostring(price)]
	s.pend[tostring(price)] = nil
	local key = p and p.k
	local done = false
	if key and Store.ITEMS[key] and Store.ITEMS[key].Price == price then
		local okCheck = check(c, key, p.a)
		if not okCheck and Store.ITEMS[key].Kind == "OrderRoom" then
			p.a = G.Builder.need(c) or "Expansion"
			okCheck = check(c, key, p.a)
		end
		if okCheck then
			local ok, r = pcall(grant, c, key, p.a)
			done = ok and r == true
			if not ok then
				warn("[Empire] grant failed: ", r)
			end
		end
	end
	if not done then
		-- never take Robux for nothing: keep it as shop credit
		s.credit = (s.credit or 0) + price
		G.toast(player, string.format("%d Robux saved as shop credit. Pick any item: it is paid from your credit first.", price), "info")
	end
	c.receipts = c.receipts or {}
	table.insert(c.receipts, purchaseId)
	while #c.receipts > 80 do
		table.remove(c.receipts, 1)
	end
	c.dirty = true
	if G.Data.available and not G.Data.save(c) then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- recorded here, so a retry will not grant twice
	end
	granted[purchaseId] = true
	return Enum.ProductPurchaseDecision.PurchaseGranted
end

-- ---------------------------------------------------------------- equip
-- slot: queen | ant_<caste> | entrance | theme | egg | aura | crown
function Shop.equip(player: Player, slot: string, value, offFlag: boolean?)
	local c = Colony.get(player)
	if not c or type(slot) ~= "string" then
		return
	end
	local s = st(c)
	if slot == "ants" then
		-- an ant look on every caste it covers (off = take it off)
		local d = Store.ITEMS[value]
		if not d or d.Kind ~= "Ant" or not Shop.has(c, value) then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		for _, caste in d.Castes do
			if offFlag then
				if s.eq["ant_" .. caste] == value then
					s.eq["ant_" .. caste] = nil
				end
			else
				s.eq["ant_" .. caste] = value
			end
		end
		c.dirty = true
		return
	end
	if value == nil or value == false then
		s.eq[slot] = nil
	elseif slot == "queen" or slot == "entrance" then
		local d = Store.ITEMS[value]
		local want = slot == "queen" and "Queen" or "Entrance"
		if not d or d.Kind ~= want or not Shop.has(c, value) then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		s.eq[slot] = value
	elseif slot:sub(1, 4) == "ant_" then
		local caste = slot:sub(5)
		local d = Store.ITEMS[value]
		if not d or d.Kind ~= "Ant" or not table.find(d.Castes, caste) or not Shop.has(c, value) then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		s.eq[slot] = value
	elseif slot == "theme" then
		if not Shop.has(c, "LightThemes") or not Store.THEMES[value] then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		s.eq.theme = value
	elseif slot == "egg" then
		if not Shop.has(c, "EggBundle") or not Store.EGGS[value] then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		s.eq.egg = value
	elseif slot == "aura" then
		local ok = Store.AURAS[value] and (Shop.owns(player, "ExtraQueen") or (value == "Blue" and Shop.has(c, "BlueAura")) or (value == "Pink" and Shop.has(c, "PinkAura")))
		if not ok then
			return G.toast(player, "You don't own that yet.", "warn")
		end
		s.eq.aura = value
	elseif slot == "crown" then
		if not Shop.has(c, "VipCrown") then
			return G.toast(player, "The golden crown is for VIP members.", "warn")
		end
		s.eq.crown = true
	else
		return
	end
	if slot == "queen" or slot == "aura" or slot == "crown" then
		Shop.applyQueen(c)
	elseif slot == "theme" then
		Shop.applyTheme(c)
	elseif slot == "entrance" then
		Shop.buildEntrances(c)
	elseif slot == "egg" then
		for _, b in c.brood do
			if b.part then
				Colony.refreshBrood(c, b)
			end
		end
	end
	c.dirty = true
end

-- ---------------------------------------------------------------- decorations
function Shop.place(player: Player, key: string)
	local c = Colony.get(player)
	local d = Store.ITEMS[key]
	if not c or not d or d.Kind ~= "Deco" then
		return
	end
	if not Shop.has(c, key) then
		return G.toast(player, "You don't own " .. d.Name .. " yet.", "warn")
	end
	local s = st(c)
	if #s.decos >= Shop.slots(c) then
		return G.toast(player, string.format("All %d decoration slots are used. Remove one, or get Extra Decoration Slots.", Shop.slots(c)), "warn")
	end
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local pos = root.Position
	-- must be inside your own nest (in a tunnel or room, not outside)
	local inside = false
	for _, n in c.nodes or {} do
		if not n.entrance and (n.pos - pos).Magnitude <= n.r + 3 then
			inside = true
			break
		end
	end
	if not inside then
		return G.toast(player, "Stand inside a room of your own nest to place a decoration.", "warn")
	end
	local hit = workspace:Raycast(pos, Vector3.new(0, -14, 0), terrainOnly)
	local floor = hit and hit.Position or (pos - Vector3.new(0, 3, 0))
	for _, o in s.decos do
		if (c.origin + Vector3.new(o.x, o.y, o.z) - floor).Magnitude < 4 then
			return G.toast(player, "Too close to another decoration. Move a little.", "warn")
		end
	end
	local look = root.CFrame.LookVector
	local rel = floor - c.origin
	table.insert(s.decos, { k = key, x = math.floor(rel.X * 10) / 10, y = math.floor(rel.Y * 10) / 10, z = math.floor(rel.Z * 10) / 10, r = math.atan2(-look.X, -look.Z) })
	Shop.buildDecos(c)
	c.dirty = true
	toast(c, d.Name .. " placed! (" .. #s.decos .. " / " .. Shop.slots(c) .. " slots)")
end

function Shop.removeDeco(player: Player, index: number)
	local c = Colony.get(player)
	if not c or type(index) ~= "number" then
		return
	end
	local s = st(c)
	if s.decos[index] then
		table.remove(s.decos, index)
		Shop.buildDecos(c)
		c.dirty = true
		G.toast(player, "Decoration picked up. It stays in your Inventory.", "info")
	end
end

-- ---------------------------------------------------------------- VIP daily reward
function Shop.vipWait(c): number
	return math.max(0, (st(c).vipClaim or 0) + Store.VIP_CLAIM_SECONDS - os.time())
end

function Shop.claimVip(player: Player)
	local c = Colony.get(player)
	if not c then
		return
	end
	if not isVip(c) then
		return G.toast(player, "Daily rewards are for VIP members.", "warn")
	end
	local wait = Shop.vipWait(c)
	if wait > 0 then
		return G.toast(player, string.format("Next VIP reward in %dh %02dm.", math.floor(wait / 3600), math.floor(wait % 3600 / 60)), "info")
	end
	local s = st(c)
	local reward
	for _, key in Store.VIP_REWARDS do
		if not s.own[key] then
			reward = key
			break
		end
	end
	s.vipClaim = os.time()
	if reward then
		s.own[reward] = true
		toast(c, "VIP reward: " .. Store.ITEMS[reward].Name .. "! Find it in your Inventory.")
	else
		s.rewards = (s.rewards or 0) + 1
		Colony.addFood(c, 100)
		toast(c, "VIP reward: you own every VIP cosmetic, so here are 100 food instead!")
	end
	c.dirty = true
end

-- ---------------------------------------------------------------- tick (1 Hz)
function Shop.tick(c)
	local s = st(c)
	for kind, t in s.boosts do
		if t > 0 and os.time() >= t then
			s.boosts[kind] = nil
			G.toast(c.owner, kind == "food" and "Your 2x Food boost is over." or "Your Building Boost is over.", "info")
			c.dirty = true
		end
	end
	-- entrances: rebuild when holes are added or closed
	if s.eq.entrance then
		local sig = s.eq.entrance
		for _, n in c.nodes or {} do
			if n.entrance then
				sig ..= string.format("|%d", n.id or 0)
			end
		end
		if sig ~= c.entranceSig then
			Shop.buildEntrances(c)
		end
	end
	-- a VIP pass bought on the website shows up while playing
	local vip = isVipColony(c)
	if (c.owner:GetAttribute("VIP") == true) ~= vip then
		Shop.applyQueen(c)
	end
end

-- ---------------------------------------------------------------- client state
function Shop.clientState(c)
	local s = st(c)
	local own = {}
	for key in Store.ITEMS do
		if Shop.has(c, key) then
			table.insert(own, key)
		end
	end
	local decos = {}
	for i, d in s.decos do
		decos[i] = d.k
	end
	return {
		own = own,
		eq = s.eq,
		decos = decos,
		slots = Shop.slots(c),
		food = boostLeft(c, "food"),
		build = boostLeft(c, "build"),
		credit = s.credit or 0,
		vip = isVip(c),
		vipColony = isVipColony(c),
		vipWait = Shop.vipWait(c),
		free = Shop.isFree(c.owner),
		foodMult = Shop.foodMult(c),
		buildMult = Shop.buildMult(c),
	}
end

-- ---------------------------------------------------------------- saving
function Shop.serialize(c)
	local s = st(c)
	local own = {}
	for key, v in s.own do
		if v then
			table.insert(own, key)
		end
	end
	return {
		own = own,
		eq = s.eq,
		decos = s.decos,
		boosts = s.boosts,
		pend = s.pend,
		credit = s.credit,
		vipClaim = s.vipClaim,
		rewards = s.rewards,
	}
end

function Shop.restore(c, d)
	local s = st(c)
	if type(d) ~= "table" then
		return
	end
	for _, key in (type(d.own) == "table" and d.own or {}) do
		if Store.ITEMS[key] then
			s.own[key] = true
		end
	end
	if type(d.eq) == "table" then
		for k, v in d.eq do
			if type(k) == "string" and (type(v) == "string" or v == true) then
				s.eq[k] = v
			end
		end
	end
	for _, o in (type(d.decos) == "table" and d.decos or {}) do
		if type(o) == "table" and Store.ITEMS[o.k] and tonumber(o.x) and tonumber(o.y) and tonumber(o.z) then
			table.insert(s.decos, { k = o.k, x = tonumber(o.x), y = tonumber(o.y), z = tonumber(o.z), r = tonumber(o.r) or 0 })
		end
	end
	if type(d.boosts) == "table" then
		for k, v in d.boosts do
			if (k == "food" or k == "build") and tonumber(v) then
				s.boosts[k] = tonumber(v)
			end
		end
	end
	if type(d.pend) == "table" then
		for price, p in d.pend do
			if type(p) == "table" and Store.ITEMS[p.k] then
				s.pend[tostring(price)] = { k = p.k, a = type(p.a) == "string" and p.a or nil }
			end
		end
	end
	s.credit = math.max(0, tonumber(d.credit) or 0)
	s.vipClaim = tonumber(d.vipClaim) or 0
	s.rewards = tonumber(d.rewards) or 0
end

return Shop
