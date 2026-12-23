-- Zero Gravity Racing server: saves each player's progress, keeps the best-lap leaderboard,
-- and runs "race everyone here" (up to 10 players in this server race each other).
-- Every player's own ship is driven on their own screen; the server passes positions around.
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local DSS = game:GetService("DataStoreService")
local IS_STUDIO = game:GetService("RunService"):IsStudio()

Players.CharacterAutoLoads = false

local ZG = RS:WaitForChild("ZG")
local Tracks = require(ZG.Tracks)
local TrackData = require(ZG.TrackData)

local MAX_RACERS = 10

-- Remotes
local net = Instance.new("Folder")
net.Name = "ZGNet"
local function remote(name, class)
	local r = Instance.new(class or "RemoteEvent")
	r.Name = name
	r.Parent = net
	return r
end
local GetSave = remote("GetSave", "RemoteFunction")
local SetSave = remote("SetSave")
local LapTime = remote("LapTime")
local TutorialSeen = remote("TutorialSeen")
local GetBoard = remote("GetBoard", "RemoteFunction")
local Lobby = remote("Lobby")
local State = remote("State", "UnreliableRemoteEvent")
local States = remote("States")
net.Parent = RS

-- ---------- Saving ----------
local playerStore
pcall(function() playerStore = DSS:GetDataStore("ZG_Player_v1") end)
local saves, loaded, dirty = {}, {}, {}

local function defaultSave()
	return {settings = {track = 1, level = 2, laps = 2, paint = 1, engine = 1, autoGas = 0}, best = {}, wins = 0, races = 0, tut = false} -- tut: the tutorial was finished or skipped
end

local function load(plr)
	local data
	local failed = false
	if playerStore then
		local ok, res = pcall(function() return playerStore:GetAsync("u" .. plr.UserId) end)
		if ok and type(res) == "table" then data = res end
		failed = not ok
	end
	local d = defaultSave()
	if data then
		for k, v in pairs(data.settings or {}) do d.settings[k] = v end
		d.best = type(data.best) == "table" and data.best or {}
		d.wins = tonumber(data.wins) or 0
		d.races = tonumber(data.races) or 0
		-- Any save from before the tutorial, or with a race in it, belongs to a player who knows the game.
		d.tut = data.tut ~= false or d.races > 0 or next(d.best) ~= nil
	elseif failed and not IS_STUDIO then
		d.tut = true -- the save could not be read: this may be a returning player
	end
	saves[plr.UserId] = d
	loaded[plr.UserId] = true
end

local function store(userId)
	local d = saves[userId]
	if not d or not playerStore or not dirty[userId] then return end
	dirty[userId] = nil
	pcall(function() playerStore:SetAsync("u" .. userId, d) end)
end

Players.PlayerAdded:Connect(load)
for _, plr in ipairs(Players:GetPlayers()) do task.spawn(load, plr) end

GetSave.OnServerInvoke = function(plr)
	local t0 = os.clock()
	while not loaded[plr.UserId] and os.clock() - t0 < 8 do task.wait(0.1) end
	return saves[plr.UserId] or defaultSave()
end

local SETTING_MAX = {track = #Tracks.list, level = 5, laps = 4, paint = 8, engine = 5, autoGas = 1}
SetSave.OnServerEvent:Connect(function(plr, settings, result)
	local d = saves[plr.UserId]
	if not d then return end
	if type(settings) == "table" then
		for k, max in pairs(SETTING_MAX) do
			local v = tonumber(settings[k])
			if v then d.settings[k] = math.clamp(math.floor(v), (k == "autoGas") and 0 or 1, max) end
		end
	end
	if type(result) == "table" then
		d.races += 1
		if result.won == true then d.wins += 1 end
	end
	dirty[plr.UserId] = true
end)

TutorialSeen.OnServerEvent:Connect(function(plr)
	local d = saves[plr.UserId]
	if not d or d.tut then return end
	d.tut = true
	dirty[plr.UserId] = true
end)

-- ---------- Leaderboard: best lap on every track ----------
local boards = {}
local sessionBoard = {} -- used when Roblox data stores are not switched on (for example in Studio)
local boardCache = {}
local names = {}

local function boardFor(trackId)
	if boards[trackId] == nil then
		local ok, b = pcall(function() return DSS:GetOrderedDataStore("ZG_BestLap_v1_" .. trackId) end)
		boards[trackId] = ok and b or false
	end
	return boards[trackId]
end

local minLap = {}
local function shortestLap(trackId)
	if not minLap[trackId] then minLap[trackId] = TrackData.get(trackId).L / 230 end
	return minLap[trackId]
end

LapTime.OnServerEvent:Connect(function(plr, trackId, t)
	if type(trackId) ~= "string" or not Tracks.find(trackId) or type(t) ~= "number" or t ~= t then return end
	if t < shortestLap(trackId) or t > 3600 then return end -- not a real lap
	local d = saves[plr.UserId]
	if not d then return end
	local old = d.best[trackId]
	if old and old <= t then return end
	d.best[trackId] = t
	dirty[plr.UserId] = true
	sessionBoard[trackId] = sessionBoard[trackId] or {}
	sessionBoard[trackId][plr.UserId] = t
	names[plr.UserId] = plr.DisplayName
	boardCache[trackId] = nil
	local b = boardFor(trackId)
	if b then
		local cs = math.floor(t * 100 + 0.5)
		pcall(function()
			b:UpdateAsync(tostring(plr.UserId), function(prev)
				if prev and prev <= cs then return nil end
				return cs
			end)
		end)
	end
end)

local function nameOf(userId)
	if names[userId] then return names[userId] end
	local plr = Players:GetPlayerByUserId(userId)
	if plr then names[userId] = plr.DisplayName return names[userId] end
	local ok, n = pcall(function() return Players:GetNameFromUserIdAsync(userId) end)
	names[userId] = ok and n or "Racer"
	return names[userId]
end

GetBoard.OnServerInvoke = function(plr, trackId)
	if type(trackId) ~= "string" or not Tracks.find(trackId) then return {list = {}} end
	local c = boardCache[trackId]
	local rows
	if c and os.clock() - c.at < 30 then
		rows = c.rows
	else
		local byUser = {}
		local live = false
		local b = boardFor(trackId)
		if b then
			local ok, pages = pcall(function() return b:GetSortedAsync(true, 20) end)
			if ok and pages then
				live = true
				for _, e in ipairs(pages:GetCurrentPage()) do
					local id = tonumber(e.key)
					if id then byUser[id] = e.value / 100 end
				end
			end
		end
		for id, t in pairs(sessionBoard[trackId] or {}) do
			if not byUser[id] or t < byUser[id] then byUser[id] = t end
		end
		rows = {}
		for id, t in pairs(byUser) do table.insert(rows, {id = id, t = t}) end
		table.sort(rows, function(a, b) return a.t < b.t end)
		while #rows > 20 do table.remove(rows) end
		for _, r in ipairs(rows) do r.name = nameOf(r.id) end
		rows.live = live
		boardCache[trackId] = {at = os.clock(), rows = rows}
	end
	local list = {}
	for i, r in ipairs(rows) do list[i] = {name = r.name, t = r.t, me = r.id == plr.UserId} end
	local d = saves[plr.UserId]
	return {list = list, mine = d and d.best[trackId], live = rows.live}
end

-- ---------- Race everyone here ----------
local lobby = nil -- {host, track, laps, entrants = {userId...}, startAt}
local race = nil  -- {track, laps, entrants, states, t0, firstFinish}

local function lobbyInfo()
	if not lobby then return nil end
	local list = {}
	for _, id in ipairs(lobby.entrants) do
		local plr = Players:GetPlayerByUserId(id)
		table.insert(list, {id = id, name = plr and plr.DisplayName or "?"})
	end
	return {host = lobby.host, track = lobby.track, laps = lobby.laps, startsIn = math.max(0, math.ceil(lobby.startAt - os.clock())), entrants = list}
end

local function broadcastLobby()
	Lobby:FireAllClients("lobby", lobbyInfo(), race ~= nil)
end

local function removeFrom(list, id)
	for i, v in ipairs(list) do
		if v == id then table.remove(list, i) return true end
	end
	return false
end

local function startRace()
	local l = lobby
	lobby = nil
	if not l or #l.entrants == 0 then broadcastLobby() return end
	local list = {}
	for _, id in ipairs(l.entrants) do
		local plr = Players:GetPlayerByUserId(id)
		if plr then table.insert(list, {id = id, name = plr.DisplayName}) end
	end
	if #list == 0 then broadcastLobby() return end
	race = {track = l.track, laps = l.laps, entrants = {}, states = {}, t0 = workspace:GetServerTimeNow() + 4, started = os.clock()}
	for _, e in ipairs(list) do table.insert(race.entrants, e.id) end
	Lobby:FireAllClients("start", {track = l.track, laps = l.laps, entrants = list, t0 = race.t0})
	broadcastLobby()
end

local LAPS = {1, 3, 5, 10}
Lobby.OnServerEvent:Connect(function(plr, op, a, b)
	local id = plr.UserId
	if op == "host" then
		if race then Lobby:FireClient(plr, "busy") return end
		if not lobby then
			local track = (type(a) == "string" and Tracks.find(a)) and a or Tracks.list[1].id
			local laps = table.find(LAPS, b) and b or 3
			lobby = {host = plr.DisplayName, hostId = id, track = track, laps = laps, entrants = {id}, startAt = os.clock() + 20}
		elseif not table.find(lobby.entrants, id) and #lobby.entrants < MAX_RACERS then
			table.insert(lobby.entrants, id)
		end
		broadcastLobby()
	elseif op == "join" then
		if lobby and not table.find(lobby.entrants, id) then
			if #lobby.entrants >= MAX_RACERS then Lobby:FireClient(plr, "full") return end
			table.insert(lobby.entrants, id)
			broadcastLobby()
		end
	elseif op == "leave" then
		if lobby and removeFrom(lobby.entrants, id) then
			if #lobby.entrants == 0 then lobby = nil end
			broadcastLobby()
		end
		if race and removeFrom(race.entrants, id) then race.states[id] = nil end
	elseif op == "go" then
		if lobby and lobby.hostId == id then lobby.startAt = os.clock() end
	elseif op == "hello" then
		Lobby:FireClient(plr, "lobby", lobbyInfo(), race ~= nil)
	end
end)

-- Each racer sends: {dist, d, phi, v, lapDone, finished, finishTime, boosting, bestLap}
State.OnServerEvent:Connect(function(plr, s)
	if not race or type(s) ~= "table" or not table.find(race.entrants, plr.UserId) then return end
	for i = 1, 9 do
		if type(s[i]) ~= "number" or s[i] ~= s[i] then return end
	end
	s.at = os.clock()
	race.states[plr.UserId] = s
	if s[6] == 1 and not race.firstFinish then race.firstFinish = os.clock() end
end)

Players.PlayerRemoving:Connect(function(plr)
	local id = plr.UserId
	if lobby and removeFrom(lobby.entrants, id) then
		if #lobby.entrants == 0 then lobby = nil end
		broadcastLobby()
	end
	if race and removeFrom(race.entrants, id) then race.states[id] = nil end
	store(id)
	saves[id], loaded[id], dirty[id] = nil, nil, nil
end)

-- Positions go out 10 times a second; the lobby clock once a second.
task.spawn(function()
	local tick = 0
	while true do
		task.wait(0.1)
		tick += 1
		if race then
			local packed = {}
			for _, id in ipairs(race.entrants) do
				local s = race.states[id]
				if s then
					table.insert(packed, {id, s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8], s[9]})
				end
			end
			for _, id in ipairs(race.entrants) do
				local plr = Players:GetPlayerByUserId(id)
				if plr then States:FireClient(plr, packed) end
			end
			-- The race is over when everyone has finished or left, 90 s after the first finish, or after 20 minutes.
			local allDone = true
			for _, id in ipairs(race.entrants) do
				local s = race.states[id]
				if not s or s[6] ~= 1 then allDone = false end
			end
			if allDone or #race.entrants == 0 or (race.firstFinish and os.clock() - race.firstFinish > 90) or os.clock() - race.started > 1200 then
				race = nil
				Lobby:FireAllClients("over")
				broadcastLobby()
			end
		end
		if tick % 10 == 0 then
			if lobby then
				if os.clock() >= lobby.startAt then startRace() else broadcastLobby() end
			end
			-- Save changed progress every 30 seconds.
			if tick % 300 == 0 then
				for id in pairs(dirty) do task.spawn(store, id) end
			end
		end
	end
end)

game:BindToClose(function()
	for id in pairs(dirty) do store(id) end
end)
