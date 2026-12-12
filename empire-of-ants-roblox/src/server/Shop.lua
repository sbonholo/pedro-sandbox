-- Shop: Robux items. One game pass (Super Soldiers) and three developer
-- products (Order a Room, Helper Queen, Egg Boost). Everything is free for
-- the players in Config.FREE_USERS (Pedro) and for the game's creator.
-- Ids come from the Creator Dashboard; an id of 0 means "not for sale yet".
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local Shop = {}
local G, Config, Colony

local ownsCache = {} -- [userId] = { [passKey] = true/false }
local pending = {} -- [userId] = { key, arg } for the product being bought
local granted = {} -- [purchaseId] = true (never grant one receipt twice)

function Shop.init(g)
	G = g
	Config = g.Config
	Colony = g.Colony
	MarketplaceService.ProcessReceipt = Shop.processReceipt
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, bought)
		if not bought then
			return
		end
		for key, d in Config.SHOP do
			if d.Kind == "Pass" and d.Id == passId then
				ownsCache[player.UserId] = ownsCache[player.UserId] or {}
				ownsCache[player.UserId][key] = true
				local c = Colony.get(player)
				if c then
					c.dirty = true
				end
				G.toast(player, "Thank you! " .. d.Display .. " unlocked.", "good")
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		ownsCache[p.UserId] = nil
		pending[p.UserId] = nil
	end)
end

function Shop.isFree(player: Player): boolean
	if Config.FREE_USERS[player.UserId] then
		return true
	end
	return game.CreatorType == Enum.CreatorType.User and game.CreatorId ~= 0 and game.CreatorId == player.UserId
end

function Shop.owns(player: Player, key: string): boolean
	if Shop.isFree(player) then
		return true
	end
	local d = Config.SHOP[key]
	if not d or d.Kind ~= "Pass" or d.Id == 0 then
		return false
	end
	local cache = ownsCache[player.UserId]
	if not cache then
		cache = {}
		ownsCache[player.UserId] = cache
	end
	if cache[key] == nil then
		local ok, has = pcall(MarketplaceService.UserOwnsGamePassAsync, MarketplaceService, player.UserId, d.Id)
		cache[key] = ok and has == true
	end
	return cache[key]
end

-- what the HUD shows
function Shop.passesFor(player: Player)
	local out = {}
	for key, d in Config.SHOP do
		if d.Kind == "Pass" then
			out[key] = Shop.owns(player, key)
		end
	end
	return out
end

-- can this item be used right now? (checked before taking anyone's Robux)
local function check(c, key: string, arg): (boolean, string?)
	if key == "SuperSoldiers" then
		if Shop.owns(c.owner, key) then
			return false, "You already have Super Soldiers."
		end
		return true
	elseif key == "OrderRoom" then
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
	elseif key == "HelperQueen" then
		if not Colony.findChamber(c, "Queen") then
			return false, "Make your Queen Chamber first."
		end
		if (c.counts.Queen or 0) >= Config.FLIGHT.MaxHelperQueens then
			return false, "Your colony already has the most helper queens (" .. Config.FLIGHT.MaxHelperQueens .. ")."
		end
		return true
	elseif key == "EggBoost" then
		return true
	end
	return false, "Unknown item."
end

local function grant(c, key: string, arg)
	local player = c.owner
	if key == "SuperSoldiers" then
		ownsCache[player.UserId] = ownsCache[player.UserId] or {}
		ownsCache[player.UserId][key] = true
		G.toast(player, "Super Soldiers unlocked! Tab > Eggs, pick Super soldier, then lay eggs in the Queen Chamber.", "good")
	elseif key == "OrderRoom" then
		local ok, err = G.Builder.order(c, arg)
		if not ok then
			G.toast(player, err or "Workers could not start that room.", "warn")
			return false
		end
	elseif key == "HelperQueen" then
		local qc = Colony.findChamber(c, "Queen")
		if not qc then
			return false
		end
		G.Ants.spawn(c, "Queen", Colony.floor(c, qc.node), qc.node)
		G.event("join", qc.floor, "Queen")
		G.toast(player, "A young queen joined your colony! She lives in your Queen Chamber and lays eggs too.", "good")
		Colony.checkObjectives(c)
	elseif key == "EggBoost" then
		c.boostUntil = math.max(os.time(), c.boostUntil or 0) + Config.EGG_BOOST_SECONDS
		G.toast(player, "Egg Boost! Your brood grows twice as fast for 10 minutes.", "good")
	end
	c.dirty = true
	return true
end

-- the player pressed Buy in the shop
function Shop.buy(player: Player, key: string, arg)
	local c = Colony.get(player)
	local d = Config.SHOP[key]
	if not c or not d then
		return
	end
	local ok, why = check(c, key, arg)
	if not ok then
		return G.toast(player, why or "You can't buy that right now.", "warn")
	end
	if Shop.isFree(player) then
		if grant(c, key, arg) then
			G.toast(player, d.Display .. " is free for you!", "info")
		end
		return
	end
	if d.Id == 0 then
		return G.toast(player, d.Display .. " is not for sale yet. It opens when the game is published.", "info")
	end
	pending[player.UserId] = { key = key, arg = arg }
	if d.Kind == "Pass" then
		MarketplaceService:PromptGamePassPurchase(player, d.Id)
	else
		MarketplaceService:PromptProductPurchase(player, d.Id)
	end
end

-- Roblox calls this for every developer product bought, and again after a
-- crash or rejoin until it returns PurchaseGranted. The purchase id is saved
-- with the colony, so one purchase can never be granted twice.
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
		return Enum.ProductPurchaseDecision.NotProcessedYet -- try again when the colony is loaded
	end
	if hasReceipt(c, purchaseId) then
		granted[purchaseId] = true
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	local key
	for k, d in Config.SHOP do
		if d.Kind == "Product" and d.Id ~= 0 and d.Id == info.ProductId then
			key = k
		end
	end
	if not key then
		warn("[Empire] unknown product id ", info.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local p = pending[info.PlayerId]
	local arg = p and p.key == key and p.arg or nil
	if key == "OrderRoom" and not arg then
		-- no room picked (rejoined): dig whatever the colony needs most
		arg = G.Builder.need(c) or "Expansion"
	end
	local ok, result = pcall(grant, c, key, arg)
	if not ok then
		warn("[Empire] grant failed: ", result)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	if result == false and key == "OrderRoom" then
		-- workers could not start that room: give an Expansion instead
		local ok2, r2 = pcall(grant, c, key, "Expansion")
		if not ok2 or r2 == false then
			-- no room can be dug right now: never take Robux for nothing
			pcall(grant, c, "EggBoost")
		end
	end
	c.receipts = c.receipts or {}
	table.insert(c.receipts, purchaseId)
	while #c.receipts > 60 do
		table.remove(c.receipts, 1)
	end
	pending[info.PlayerId] = nil
	-- save right away so the purchase survives a crash
	if G.Data.available and not G.Data.save(c) then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- already recorded here, so a retry will not grant it again
	end
	granted[purchaseId] = true
	return Enum.ProductPurchaseDecision.PurchaseGranted
end

return Shop
