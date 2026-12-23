-- Saves each player's Cash and the tools they bought. Works in Studio without data stores (nothing is saved then).
local DataStoreService = game:GetService("DataStoreService")
local Config = require(game:GetService("ReplicatedStorage"):WaitForChild("Config"))

local DataStoreManager = {}

local store
pcall(function() store = DataStoreService:GetDataStore("CursedCargo_v1") end)

local data = {}   -- [userId] = {cash, tools = {name = true}}
local dirty = {}

local function key(userId) return "p" .. userId end

function DataStoreManager.load(player)
	local saved
	local failed = false
	if store then
		failed = true
		for attempt = 1, 3 do
			local ok, res = pcall(function() return store:GetAsync(key(player.UserId)) end)
			if ok then saved = res failed = false break end
			task.wait(attempt)
		end
	end
	local d = {cash = Config.StartingCash, tools = {}, tut = false} -- tut: the tutorial was finished or skipped
	if type(saved) == "table" then
		d.cash = math.max(0, math.floor(tonumber(saved.cash) or 0))
		if type(saved.tools) == "table" then
			for name in pairs(saved.tools) do
				if Config.Tools[name] then d.tools[name] = true end
			end
		end
		-- Any save from before the tutorial, or with Cash or a tool in it, belongs to a player who knows the game.
		d.tut = saved.tut ~= false or d.cash > 0 or next(d.tools) ~= nil
	elseif failed and not game:GetService("RunService"):IsStudio() then
		d.tut = true -- the save could not be read: this may be a returning player
	end
	data[player.UserId] = d
	return d
end

function DataStoreManager.get(player)
	return data[player.UserId]
end

function DataStoreManager.markDirty(player)
	dirty[player.UserId] = true
end

function DataStoreManager.save(userId)
	local d = data[userId]
	if not d or not store or not dirty[userId] then return end
	dirty[userId] = nil
	local ok, err = pcall(function()
		store:UpdateAsync(key(userId), function()
			return {cash = d.cash, tools = d.tools, tut = d.tut}
		end)
	end)
	if not ok then
		dirty[userId] = true
		warn("Cursed Cargo save failed: " .. tostring(err))
	end
end

function DataStoreManager.release(player)
	DataStoreManager.save(player.UserId)
	data[player.UserId] = nil
	dirty[player.UserId] = nil
end

function DataStoreManager.saveAll()
	for userId in pairs(dirty) do
		task.spawn(DataStoreManager.save, userId)
	end
end

task.spawn(function()
	while true do
		task.wait(Config.AutoSaveSeconds)
		DataStoreManager.saveAll()
	end
end)

game:BindToClose(function()
	for userId in pairs(dirty) do DataStoreManager.save(userId) end
end)

return DataStoreManager
