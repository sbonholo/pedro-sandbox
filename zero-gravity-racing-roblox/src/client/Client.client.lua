-- Zero Gravity Racing: everything on the player's screen. Menu, race, camera, controls, HUD.
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local UIS = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local SoundService = game:GetService("SoundService")

local player = Players.LocalPlayer
local ZG = RS:WaitForChild("ZG")
local U = require(ZG:WaitForChild("Util"))
local Tracks = require(ZG:WaitForChild("Tracks"))
local TrackData = require(ZG:WaitForChild("TrackData"))
local Sim = require(ZG:WaitForChild("Sim"))
local World = require(ZG:WaitForChild("World"))
local Ships = require(ZG:WaitForChild("Ships"))
local Net = RS:WaitForChild("ZGNet")

local clamp, fmt = U.clamp, U.fmtTime
local LAPS = {1, 3, 5, 10}
local touch = UIS.TouchEnabled and not UIS.KeyboardEnabled

-- The ship is flown with our own controls, so switch off the walking controls.
task.spawn(function()
	pcall(function()
		local pm = require(player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 10))
		pm:GetControls():Disable()
	end)
end)
pcall(function() StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false) end)
pcall(function() StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false) end)

local camera = workspace.CurrentCamera

-- Defined further down.
local refreshMenu, loadTrack, startRace, showPanel, openBoard, toMenu, togglePause, loadBoard, boardBack, startTutorial
local G

-- ---------- Saved progress ----------
local save = {settings = {track = 1, level = 2, laps = 2, paint = 1, engine = 1, autoGas = 0}, best = {}, wins = 0, races = 0}
local settings = save.settings
local settingsDirty = 0
task.spawn(function()
	local ok, res = pcall(function() return Net.GetSave:InvokeServer() end)
	if ok and type(res) == "table" then
		save = res
		settings = save.settings
		if refreshMenu then refreshMenu() end
		if startTutorial and save.tut == false then startTutorial() end
	end
end)
local function changed()
	settingsDirty = 2 -- send after 2 quiet seconds
end

-- ---------- Sounds (built-in Roblox sounds) ----------
local function sound(id, vol)
	local s = Instance.new("Sound")
	s.SoundId = id
	s.Volume = vol or 0.5
	s.Parent = SoundService
	return s
end
local SND = {
	beep = sound("rbxasset://sounds/electronicpingshort.wav", 0.6),
	go = sound("rbxasset://sounds/electronicpingshort.wav", 0.9),
	boost = sound("rbxasset://sounds/swoosh.wav", 0.5),
	click = sound("rbxasset://sounds/clickfast.wav", 0.4),
	hit = sound("rbxasset://sounds/swoosh.wav", 0.3),
}
SND.go.PlaybackSpeed = 1.6
SND.hit.PlaybackSpeed = 0.5
local function play(name)
	local s = SND[name]
	if s then pcall(function() s:Play() end) end
end

-- ---------- Screen ----------
local COL = {
	bg = Color3.fromRGB(6, 11, 26), panel = Color3.fromRGB(12, 22, 48), line = Color3.fromRGB(60, 120, 220),
	text = Color3.fromRGB(233, 243, 255), dim = Color3.fromRGB(150, 172, 210), accent = Color3.fromRGB(40, 180, 255),
	amber = Color3.fromRGB(255, 182, 39), red = Color3.fromRGB(255, 66, 87), green = Color3.fromRGB(70, 230, 140),
}
local FONT, FONT_B = Enum.Font.Gotham, Enum.Font.GothamBold

local gui = Instance.new("ScreenGui")
gui.Name = "ZeroGravity"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = player:WaitForChild("PlayerGui")

local function new(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props) do o[k] = v end
	o.Parent = parent
	return o
end
local function round(o, r) new("UICorner", {CornerRadius = UDim.new(0, r or 10)}, o) end
local function outline(o, c) new("UIStroke", {Color = c or COL.line, Thickness = 1, Transparency = 0.35, ApplyStrokeMode = Enum.ApplyStrokeMode.Border}, o) end
local function text(t, size, parent, props)
	local l = new("TextLabel", {
		BackgroundTransparency = 1, Text = t, TextSize = size, Font = FONT_B, TextColor3 = COL.text,
		Size = UDim2.new(1, 0, 0, size + 8), TextWrapped = true,
	}, parent)
	for k, v in pairs(props or {}) do l[k] = v end
	return l
end
local function button(t, parent, onClick, props)
	local b = new("TextButton", {
		Text = t, TextSize = 18, Font = FONT_B, TextColor3 = COL.text, BackgroundColor3 = COL.panel,
		Size = UDim2.new(1, 0, 0, 50), AutoButtonColor = true,
	}, parent)
	round(b, 10)
	outline(b)
	for k, v in pairs(props or {}) do b[k] = v end
	b.Activated:Connect(function()
		play("click")
		onClick()
	end)
	return b
end
local function panel(name, maxW, maxH)
	local f = new("Frame", {
		Name = name, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.94, 0.92),
		BackgroundColor3 = COL.bg, BackgroundTransparency = 0.08, Visible = false,
	}, gui)
	round(f, 16)
	outline(f)
	new("UISizeConstraint", {MaxSize = Vector2.new(maxW, maxH)}, f)
	local sc = new("ScrollingFrame", {
		Size = UDim2.new(1, -24, 1, -24), Position = UDim2.fromOffset(12, 12), BackgroundTransparency = 1,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollBarThickness = 6, BorderSizePixel = 0,
		ScrollingDirection = Enum.ScrollingDirection.Y,
	}, f)
	new("UIListLayout", {Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center}, sc)
	return f, sc
end
local order = 0
local function o()
	order += 1
	return order
end

-- Friendly message that pops up for a few seconds.
local toastF = new("TextLabel", {
	AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -24), Size = UDim2.fromOffset(420, 44), Visible = false,
	BackgroundColor3 = COL.panel, TextColor3 = COL.text, Font = FONT_B, TextSize = 16, TextWrapped = true, ZIndex = 50,
}, gui)
round(toastF, 10)
outline(toastF, COL.amber)
new("UISizeConstraint", {MaxSize = Vector2.new(420, 80)}, toastF)
toastF.Size = UDim2.new(0.9, 0, 0, 44)
local toastId = 0
local function toast(msg)
	toastId += 1
	local my = toastId
	toastF.Text = msg
	toastF.Visible = true
	task.delay(4, function()
		if toastId == my then toastF.Visible = false end
	end)
end

-- ---------- Menu ----------
local menu, menuList = panel("Menu", 440, 720)
text("ZERO GRAVITY", 32, menuList, {LayoutOrder = o(), TextColor3 = COL.accent})
text("RACING", 20, menuList, {LayoutOrder = o(), TextColor3 = COL.text, Size = UDim2.new(1, 0, 0, 24)})
local blurb = text("", 14, menuList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 36)})

local refreshers = {}
local function stepper(caption, getText, onStep, parent)
	local row = new("Frame", {Size = UDim2.new(1, 0, 0, 52), BackgroundColor3 = COL.panel, LayoutOrder = o()}, parent)
	round(row, 10)
	outline(row)
	local prev = button("<", row, function() onStep(-1) end, {Size = UDim2.fromOffset(52, 52), TextSize = 22})
	local nxt = button(">", row, function() onStep(1) end, {Size = UDim2.fromOffset(52, 52), Position = UDim2.new(1, -52, 0, 0), TextSize = 22})
	prev.BackgroundTransparency, nxt.BackgroundTransparency = 1, 1
	text(caption, 12, row, {Position = UDim2.new(0, 58, 0, 4), Size = UDim2.new(1, -116, 0, 16), TextColor3 = COL.dim, Font = FONT})
	local val = text("", 18, row, {Position = UDim2.new(0, 58, 0, 20), Size = UDim2.new(1, -116, 0, 26)})
	local function refresh() val.Text = getText() end
	table.insert(refreshers, refresh)
	return refresh
end
local function cycle(key, n, dir)
	settings[key] = ((settings[key] - 1 + dir) % n) + 1
	changed()
	refreshMenu()
	if key == "track" then task.spawn(function() loadTrack(Tracks.list[settings.track].id) end) end
end

stepper("TRACK", function() return Tracks.list[settings.track].name end, function(d) cycle("track", #Tracks.list, d) end, menuList)
stepper("OPPONENTS", function() return Sim.DIFFICULTY[Sim.DIFF_ORDER[settings.level]].label end, function(d) cycle("level", 5, d) end, menuList)
stepper("LENGTH", function() local n = LAPS[settings.laps] return n == 1 and "1 lap" or n .. " laps" end, function(d) cycle("laps", 4, d) end, menuList)
stepper("SHIP PAINT", function() return Ships.PAINTS[settings.paint].name end, function(d) cycle("paint", #Ships.PAINTS, d) end, menuList)
stepper("ENGINE GLOW", function() return Ships.ENGINES[settings.engine].name end, function(d) cycle("engine", #Ships.ENGINES, d) end, menuList)
stepper("GAS", function() return (touch or settings.autoGas == 1) and "Automatic" or "Hold W" end, function() settings.autoGas = 1 - settings.autoGas changed() refreshMenu() end, menuList)
local bestLine = text("", 14, menuList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.amber, Size = UDim2.new(1, 0, 0, 20)})

local raceBtn = button("RACE", menuList, function() startRace("race") end, {LayoutOrder = o(), BackgroundColor3 = Color3.fromRGB(20, 110, 200), TextSize = 22, Size = UDim2.new(1, 0, 0, 58)})
button("TIME TRIAL", menuList, function() startRace("trial") end, {LayoutOrder = o()})
local hostBtn = button("RACE EVERYONE HERE", menuList, function()
	Net.Lobby:FireServer("host", Tracks.list[settings.track].id, LAPS[settings.laps])
end, {LayoutOrder = o()})
button("LEADERBOARD", menuList, function() openBoard() end, {LayoutOrder = o()})
button("HOW TO PLAY", menuList, function() showPanel("help") end, {LayoutOrder = o()})

function refreshMenu()
	for _, f in ipairs(refreshers) do f() end
	local t = Tracks.list[settings.track]
	blurb.Text = t.blurb
	local b = save.best and save.best[t.id]
	bestLine.Text = b and ("Your best lap here: " .. fmt(b)) or "No lap time here yet."
end

-- ---------- Lobby banner (race everyone in this server) ----------
local banner = new("Frame", {
	AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 10), Size = UDim2.new(0.94, 0, 0, 104), Visible = false,
	BackgroundColor3 = COL.panel, ZIndex = 20,
}, gui)
round(banner, 12)
outline(banner, COL.amber)
new("UISizeConstraint", {MaxSize = Vector2.new(560, 104)}, banner)
local bannerText = text("", 15, banner, {Position = UDim2.fromOffset(12, 6), Size = UDim2.new(1, -24, 0, 42), ZIndex = 21, TextXAlignment = Enum.TextXAlignment.Left})
local bannerRow = new("Frame", {Position = UDim2.new(0, 12, 1, -54), Size = UDim2.new(1, -24, 0, 48), BackgroundTransparency = 1, ZIndex = 21}, banner)
new("UIListLayout", {FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8)}, bannerRow)
local joinBtn = button("JOIN", bannerRow, function() Net.Lobby:FireServer("join") end, {Size = UDim2.new(0.32, 0, 1, 0), BackgroundColor3 = Color3.fromRGB(20, 110, 200), ZIndex = 22})
local leaveBtn = button("LEAVE", bannerRow, function() Net.Lobby:FireServer("leave") end, {Size = UDim2.new(0.32, 0, 1, 0), ZIndex = 22})
local goBtn = button("START NOW", bannerRow, function() Net.Lobby:FireServer("go") end, {Size = UDim2.new(0.32, 0, 1, 0), ZIndex = 22})
local lobbyInfo = nil

-- ---------- Help ----------
local help, helpList = panel("Help", 520, 640)
text("HOW TO PLAY", 24, helpList, {LayoutOrder = o(), TextColor3 = COL.accent})
local helpText = touch and
	"Steer with the arrow buttons on the left. Gas is automatic.\nBOOST: turbo (uses the blue bar). DRIFT: slide through turns. BRAKE: slow down.\nROLL buttons: a quick hop sideways."
	or "W gas, S brake, A and D (or arrows) steer.\nSpace: turbo boost. Shift: drift. Q and E: barrel roll (a quick hop sideways).\nR: back to the middle of the road. P: pause.\nA game controller works too."
text(helpText, 16, helpList, {LayoutOrder = o(), Font = FONT, Size = UDim2.new(1, 0, 0, 110), TextXAlignment = Enum.TextXAlignment.Left})
text("Orange arrows are boost pads. Blue strips refill your boost. Hold DRIFT through a turn until the sparks come, then let go for a free boost. Red rocks, glowing orange debris and pink energy curtains slow you down. Where the road splits, the left lane has boost pads and the right lane refills boost.", 15, helpList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 130), TextXAlignment = Enum.TextXAlignment.Left})
text("RACE EVERYONE HERE: everyone in this Roblox server can press JOIN. Up to 10 racers. Invite friends with Roblox's Invite button, or they join you from your profile.", 15, helpList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 80), TextXAlignment = Enum.TextXAlignment.Left})
button("PLAY THE TUTORIAL", helpList, function() showPanel("menu") startTutorial() end, {LayoutOrder = o()})
button("BACK", helpList, function() showPanel("menu") end, {LayoutOrder = o()})

-- ---------- Leaderboard ----------
local board, boardList = panel("Board", 480, 680)
local boardTrack = settings.track
text("BEST LAP LEADERBOARD", 22, boardList, {LayoutOrder = o(), TextColor3 = COL.accent})
stepper("TRACK", function() return Tracks.list[boardTrack].name end, function(d)
	boardTrack = ((boardTrack - 1 + d) % #Tracks.list) + 1
	loadBoard()
end, boardList)
local boardRows = new("Frame", {Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, LayoutOrder = o()}, boardList)
new("UIListLayout", {Padding = UDim.new(0, 4), SortOrder = Enum.SortOrder.LayoutOrder}, boardRows)
local boardNote = text("", 13, boardList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 34)})
button("BACK", boardList, function() showPanel(boardBack or "menu") end, {LayoutOrder = o()})

local function row(parent, a, b, c, color)
	local r = new("Frame", {Size = UDim2.new(1, 0, 0, 30), BackgroundColor3 = COL.panel, BackgroundTransparency = 0.3}, parent)
	round(r, 6)
	text(a, 15, r, {Size = UDim2.new(0, 44, 1, 0), TextColor3 = color or COL.dim})
	-- Names come from other players: set as plain text only.
	text(b, 15, r, {Position = UDim2.fromOffset(46, 0), Size = UDim2.new(1, -150, 1, 0), TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = color or COL.text, Font = FONT, TextTruncate = Enum.TextTruncate.AtEnd})
	text(c, 15, r, {Position = UDim2.new(1, -104, 0, 0), Size = UDim2.new(0, 96, 1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = color or COL.text})
	return r
end

local boardReq = 0
function loadBoard()
	for _, f in ipairs(refreshers) do f() end
	for _, c in ipairs(boardRows:GetChildren()) do
		if c:IsA("Frame") then c:Destroy() end
	end
	boardNote.Text = "Loading..."
	boardReq += 1
	local my = boardReq
	local id = Tracks.list[boardTrack].id
	task.spawn(function()
		local ok, res = pcall(function() return Net.GetBoard:InvokeServer(id) end)
		if my ~= boardReq then return end
		if not ok or type(res) ~= "table" then
			boardNote.Text = "Could not load the leaderboard. Try again in a moment."
			return
		end
		for i, r in ipairs(res.list or {}) do
			row(boardRows, tostring(i), tostring(r.name), fmt(r.t), r.me and COL.amber or nil).LayoutOrder = i
		end
		if #(res.list or {}) == 0 then boardNote.Text = "No times yet. Race this track and set the first one!" else boardNote.Text = "" end
		if res.mine then boardNote.Text ..= "Your best: " .. fmt(res.mine) end
		if res.live == false then boardNote.Text ..= "  (Times from this server only. Publish the game to keep them.)" end
	end)
end

-- ---------- HUD ----------
local hud = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Visible = false}, gui)
local function box(parent, props)
	local f = new("Frame", {BackgroundColor3 = COL.bg, BackgroundTransparency = 0.35}, parent)
	round(f, 10)
	for k, v in pairs(props) do f[k] = v end
	return f
end
local posBox = box(hud, {Position = UDim2.new(0, 14, 0, 64), Size = UDim2.fromOffset(130, 70)})
local posText = text("1/10", 30, posBox, {Size = UDim2.new(1, 0, 0, 38), Position = UDim2.fromOffset(0, 2)})
local lapText = text("LAP 1/3", 15, posBox, {Size = UDim2.new(1, 0, 0, 20), Position = UDim2.fromOffset(0, 44), TextColor3 = COL.dim})
local timeBox = box(hud, {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 14), Size = UDim2.fromOffset(170, 62)})
local timeText = text("0:00.00", 26, timeBox, {Size = UDim2.new(1, 0, 0, 32), Position = UDim2.fromOffset(0, 2)})
local bestText = text("BEST -:--.--", 13, timeBox, {Size = UDim2.new(1, 0, 0, 18), Position = UDim2.fromOffset(0, 38), TextColor3 = COL.dim})
local pauseBtn = button("II", hud, function() togglePause() end, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(56, 56), TextSize = 22})
local speedBox = box(hud, {AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(220, 66)})
local speedText = text("0", 28, speedBox, {Size = UDim2.new(1, 0, 0, 32), Position = UDim2.fromOffset(0, 2)})
local barBack = new("Frame", {Position = UDim2.new(0, 12, 0, 42), Size = UDim2.new(1, -24, 0, 12), BackgroundColor3 = Color3.fromRGB(20, 30, 60)}, speedBox)
round(barBack, 6)
local barFill = new("Frame", {Size = UDim2.fromScale(0.5, 1), BackgroundColor3 = COL.accent}, barBack)
round(barFill, 6)
local bigText = text("", 64, hud, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.36), Size = UDim2.new(1, 0, 0, 80), TextStrokeTransparency = 0.5})
local msgText = text("", 22, hud, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.new(1, 0, 0, 30), TextColor3 = COL.amber, TextStrokeTransparency = 0.5})
local msgT = 0
local function message(t, color)
	msgText.Text = t
	msgText.TextColor3 = color or COL.amber
	msgT = 1.6
end
if touch then
	-- On phones the HUD sits higher so it clears the touch buttons.
	speedBox.Position = UDim2.new(0.5, 0, 1, -14)
	speedBox.Size = UDim2.fromOffset(160, 60)
end

-- ---------- Touch controls ----------
local tc = {steerL = false, steerR = false, boost = false, drift = false, brake = false}
local oneShot = {dash = 0, reset = false}
local touchF = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Visible = false}, hud)
local held = {}
local function hold(name, label, props, onDown)
	local b = new("TextButton", {
		Text = label, TextSize = 18, Font = FONT_B, TextColor3 = COL.text, BackgroundColor3 = COL.panel, BackgroundTransparency = 0.25,
		AutoButtonColor = false,
	}, touchF)
	round(b, 14)
	outline(b)
	for k, v in pairs(props) do b[k] = v end
	b.InputBegan:Connect(function(io)
		if io.UserInputType == Enum.UserInputType.Touch or io.UserInputType == Enum.UserInputType.MouseButton1 then
			if name then tc[name] = true end
			held[io] = name
			b.BackgroundColor3 = COL.accent
			if onDown then onDown() end
		end
	end)
	b.InputEnded:Connect(function(io)
		if held[io] ~= nil or io.UserInputType == Enum.UserInputType.MouseButton1 then
			if name then tc[name] = false end
			held[io] = nil
			b.BackgroundColor3 = COL.panel
		end
	end)
	return b
end
UIS.TouchEnded:Connect(function(io)
	local name = held[io]
	if name then tc[name] = false end
	held[io] = nil
end)
local tcBtn = {} -- the buttons the tutorial points at
tcBtn.steerL = hold("steerL", "<", {Position = UDim2.new(0, 16, 1, -112), Size = UDim2.fromOffset(96, 96), TextSize = 34})
tcBtn.steerR = hold("steerR", ">", {Position = UDim2.new(0, 124, 1, -112), Size = UDim2.fromOffset(96, 96), TextSize = 34})
hold(nil, "ROLL", {Position = UDim2.new(0, 16, 1, -176), Size = UDim2.fromOffset(96, 52), TextSize = 14}, function() oneShot.dash = -1 end)
hold(nil, "ROLL", {Position = UDim2.new(0, 124, 1, -176), Size = UDim2.fromOffset(96, 52), TextSize = 14}, function() oneShot.dash = 1 end)
tcBtn.boost = hold("boost", "BOOST", {Position = UDim2.new(1, -112, 1, -112), Size = UDim2.fromOffset(96, 96), BackgroundColor3 = Color3.fromRGB(20, 80, 160)})
hold("drift", "DRIFT", {Position = UDim2.new(1, -220, 1, -112), Size = UDim2.fromOffset(96, 96)})
hold("brake", "BRAKE", {Position = UDim2.new(1, -112, 1, -176), Size = UDim2.fromOffset(96, 52), TextSize = 14})

-- ---------- Pause ----------
local pauseP, pauseList = panel("Pause", 400, 380)
text("PAUSED", 28, pauseList, {LayoutOrder = o(), TextColor3 = COL.accent})
local pauseNote = text("", 14, pauseList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 36)})
button("RESUME", pauseList, function() togglePause() end, {LayoutOrder = o(), BackgroundColor3 = Color3.fromRGB(20, 110, 200)})
local restartBtn = button("RESTART", pauseList, function() startRace(G.mode) end, {LayoutOrder = o()})
button("QUIT TO MENU", pauseList, function() toMenu() end, {LayoutOrder = o()})

-- ---------- Results ----------
local results, resultsList = panel("Results", 480, 720)
local resTitle = text("", 30, resultsList, {LayoutOrder = o(), TextColor3 = COL.amber, Size = UDim2.new(1, 0, 0, 40)})
local resSub = text("", 15, resultsList, {LayoutOrder = o(), Font = FONT, TextColor3 = COL.dim, Size = UDim2.new(1, 0, 0, 40)})
local resRows = new("Frame", {Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, LayoutOrder = o()}, resultsList)
new("UIListLayout", {Padding = UDim.new(0, 4), SortOrder = Enum.SortOrder.LayoutOrder}, resRows)
local againBtn = button("RACE AGAIN", resultsList, function() startRace(G.mode) end, {LayoutOrder = o(), BackgroundColor3 = Color3.fromRGB(20, 110, 200)})
button("LEADERBOARD", resultsList, function() boardBack = "results" openBoard() end, {LayoutOrder = o()})
button("MENU", resultsList, function() toMenu() end, {LayoutOrder = o()})

local loading = text("Building the track...", 26, gui, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Visible = false, TextColor3 = COL.accent})

local panels = {menu = menu, help = help, board = board, pause = pauseP, results = results}
function showPanel(name)
	for k, p in pairs(panels) do p.Visible = (k == name) end
	G.panel = name
end
function openBoard()
	boardTrack = settings.track
	if G.state == "menu" then boardBack = "menu" end
	showPanel("board")
	loadBoard()
end

-- ---------- Game state ----------
G = {state = "menu", panel = "menu", td = nil, world = nil, sim = nil, ships = {}, remotes = {}, mode = "race", camCF = CFrame.new(), shake = 0}
local trackFolder = Instance.new("Folder")
trackFolder.Name = "ZeroGravityTrack"
trackFolder.Parent = workspace

function loadTrack(id)
	if G.td and G.td.id == id and G.world then return end
	loading.Visible = true
	task.wait() -- let the message show
	if G.world then G.world.destroy() end
	G.td = TrackData.get(id)
	G.world = World.build(G.td, trackFolder)
	loading.Visible = false
end

local function clearShips()
	for _, s in pairs(G.ships) do s.model:Destroy() end
	for _, r in pairs(G.remotes) do if r.ship then r.ship.model:Destroy() end end
	G.ships = {}
	G.remotes = {}
end

local function paintFor(id)
	return Ships.PAINTS[(id * 3) % #Ships.PAINTS + 1].c, Ships.ENGINES[(id % #Ships.ENGINES) + 1].c
end

function startRace(mode, online)
	G.mode = mode
	if mode ~= "online" then G.online = nil end
	local tdef = Tracks.list[settings.track]
	local laps = LAPS[settings.laps]
	if mode == "online" then
		tdef = Tracks.find(online.track) or tdef
		laps = online.laps
		G.online = online
	end
	showPanel(nil)
	banner.Visible = false
	loadTrack(tdef.id)
	clearShips()
	G.sim = Sim.new(G.td, {mode = mode, difficulty = Sim.DIFF_ORDER[settings.level], laps = laps, slot = online and online.slot or nil})
	for _, r in ipairs(G.sim.racers) do
		local paint, engine
		if r.isPlayer then
			paint, engine = Ships.PAINTS[settings.paint].c, Ships.ENGINES[settings.engine].c
		else
			paint, engine = paintFor(r.id)
		end
		local s = Ships.make(paint, engine, nil)
		s.model.Parent = trackFolder
		G.ships[r] = s
	end
	if online then
		for k, e in ipairs(online.entrants) do
			if e.id ~= player.UserId then
				local paint, engine = paintFor(k + 3)
				local s = Ships.make(paint, engine, e.name)
				s.model.Parent = trackFolder
				local dist, d = G.td.grid(k - 1)
				G.remotes[e.id] = {name = e.name, ship = s, st = {dist, d, 0, 0, -1, 0, 0, 0, 0}, at = os.clock()}
			end
		end
	end
	G.bestLap = save.best and save.best[tdef.id] or nil
	G.state = "countdown"
	G.snapCam = true
	G.cdShown = nil
	G.cdEnd = online and nil or os.clock() + 3.5
	G.paused = false
	G.finishedAt = nil
	G.sendT = 0
	hud.Visible = true
	touchF.Visible = touch
	pauseBtn.Visible = true
	bigText.Text = ""
	msgText.Text = ""
	camera.CameraType = Enum.CameraType.Scriptable
end

function toMenu()
	if G.mode == "online" and G.online and not G.online.over then Net.Lobby:FireServer("leave") end
	G.state = "menu"
	G.paused = false
	G.online = nil
	clearShips()
	G.sim = nil
	hud.Visible = false
	showPanel("menu")
	refreshMenu()
	banner.Visible = lobbyInfo ~= nil
end

function togglePause()
	if G.state ~= "race" and G.state ~= "countdown" then return end
	if G.paused then
		G.paused = false
		showPanel(nil)
	else
		G.paused = true
		pauseNote.Text = G.mode == "online" and "This is a race with other players, so it keeps going while this screen is open." or ""
		restartBtn.Visible = G.mode ~= "online"
		showPanel("pause")
	end
end

-- ---------- Input ----------
local keys = {}
local padX = 0
local K = Enum.KeyCode
UIS.InputBegan:Connect(function(io, processed)
	if UIS:GetFocusedTextBox() then return end
	if io.UserInputType == Enum.UserInputType.Keyboard or io.UserInputType == Enum.UserInputType.Gamepad1 then
		keys[io.KeyCode] = true
		local k = io.KeyCode
		if k == K.Q or k == K.ButtonL1 then oneShot.dash = -1 end
		if k == K.E or k == K.ButtonR1 then oneShot.dash = 1 end
		if k == K.R or k == K.ButtonY then oneShot.reset = true end
		if k == K.P or k == K.ButtonStart then togglePause() end
	end
end)
UIS.InputEnded:Connect(function(io)
	keys[io.KeyCode] = nil
end)
UIS.InputChanged:Connect(function(io)
	if io.KeyCode == K.Thumbstick1 then
		local x = io.Position.X
		padX = math.abs(x) > 0.15 and x or 0
	end
end)
UIS.WindowFocusReleased:Connect(function()
	if G.state == "race" and not G.paused and G.mode ~= "online" then togglePause() end
end)

local function readInput()
	local steer = 0
	if keys[K.A] or keys[K.Left] or keys[K.DPadLeft] or tc.steerL then steer -= 1 end
	if keys[K.D] or keys[K.Right] or keys[K.DPadRight] or tc.steerR then steer += 1 end
	steer = clamp(steer + padX, -1, 1)
	local brake = keys[K.S] or keys[K.Down] or keys[K.ButtonL2] or tc.brake
	local auto = touch or settings.autoGas == 1
	local gas = keys[K.W] or keys[K.Up] or keys[K.ButtonR2] or (auto and not brake)
	local input = {
		steer = steer, gas = gas == true, brake = brake == true,
		boost = (keys[K.Space] or keys[K.ButtonA] or tc.boost) == true,
		drift = (keys[K.LeftShift] or keys[K.RightShift] or keys[K.ButtonB] or tc.drift) == true,
		dash = oneShot.dash, reset = oneShot.reset,
	}
	oneShot.dash, oneShot.reset = 0, false
	return input
end
local IDLE_IN = {steer = 0, gas = false, brake = false, boost = false, drift = false, dash = 0, reset = false}

-- ---------- Places, results ----------
local function everyone()
	-- Every racer in this race as {name, me, finished, time, dist}.
	local list = {}
	if not G.sim then return list end
	for _, r in ipairs(G.sim.racers) do
		table.insert(list, {name = r.isPlayer and "You" or r.name, me = r.isPlayer, finished = r.finished, time = r.finished and r.finishTime or G.sim:estimate(r), dist = r.dist, best = r.bestLap})
	end
	for _, rm in pairs(G.remotes) do
		local st = rm.st
		table.insert(list, {name = rm.name, me = false, finished = st[6] == 1, time = st[7], dist = st[1], best = st[9] > 0 and st[9] or math.huge, racing = st[6] ~= 1})
	end
	table.sort(list, function(a, b)
		if a.finished and b.finished then return a.time < b.time end
		if a.finished ~= b.finished then return a.finished end
		return a.dist > b.dist
	end)
	return list
end

local function drawResults()
	for _, c in ipairs(resRows:GetChildren()) do
		if c:IsA("Frame") then c:Destroy() end
	end
	local list = everyone()
	local myPlace = 1
	for i, e in ipairs(list) do
		if e.me then myPlace = i end
		local t
		if e.finished then t = fmt(e.time) elseif e.racing then t = "racing" else t = "~" .. fmt(e.time) end
		row(resRows, U.ordinal(i), e.name, t, e.me and COL.amber or nil).LayoutOrder = i
	end
	local p = G.sim.player
	if G.mode == "trial" then
		resTitle.Text = "TIME " .. fmt(p.finishTime)
	else
		resTitle.Text = myPlace == 1 and "YOU WIN!" or ("You finished " .. U.ordinal(myPlace))
	end
	local sub = "Best lap " .. fmt(p.bestLap)
	if G.newBest then sub ..= "  NEW PERSONAL BEST!" end
	if G.mode == "online" and G.online and not G.online.over then sub ..= "\nWaiting for the others to finish..." end
	resSub.Text = sub
	againBtn.Visible = G.mode ~= "online"
	return myPlace
end

local function finishRace()
	G.state = "finished"
	G.finishedAt = os.clock()
	local place = drawResults()
	if G.mode ~= "online" then
		Net.SetSave:FireServer(settings, {won = place == 1 and G.mode == "race"})
	end
	task.delay(2.2, function()
		if G.state == "finished" then
			touchF.Visible = false
			pauseBtn.Visible = false
			showPanel("results")
		end
	end)
end

local function onEvents()
	local sim = G.sim
	local p = sim.player
	for _, e in ipairs(sim.events) do
		if e.r == p then
			if e.type == "lap" then
				local t = e.v.time
				Net.LapTime:FireServer(G.td.id, t)
				if not G.bestLap or t < G.bestLap then
					if G.bestLap then G.newBest = true end
					G.bestLap = t
					save.best = save.best or {}
					save.best[G.td.id] = t
					message("BEST LAP " .. fmt(t), COL.green)
				else
					message("LAP " .. fmt(t))
				end
				if p.lapDone == sim.laps - 1 and sim.laps > 1 then
					task.delay(1.7, function() if G.state == "race" then message("FINAL LAP!", COL.red) end end)
				end
			elseif e.type == "pad" then
				play("boost")
			elseif e.type == "driftboost" then
				play("boost")
				message(e.v == 2 and "SUPER DRIFT BOOST!" or "DRIFT BOOST!", COL.accent)
			elseif e.type == "crash" or e.type == "zap" then
				play("hit")
				G.shake = 0.35
			elseif e.type == "wall" then
				G.shake = math.max(G.shake, 0.15)
			elseif e.type == "finish" then
				finishRace()
			end
		end
	end
	sim.events = {}
end

Net.Lobby.OnClientEvent:Connect(function(kind, a, raceOn)
	if kind == "lobby" then
		lobbyInfo = a
		if a then
			local names = {}
			local mine = false
			for _, e in ipairs(a.entrants) do
				table.insert(names, e.name)
				if e.id == player.UserId then mine = true end
			end
			local t = Tracks.find(a.track)
			bannerText.Text = string.format("%s is starting a race: %s, %d %s. Starts in %d s.\nRacers (%d/10): %s", a.host, t and t.name or a.track, a.laps, a.laps == 1 and "lap" or "laps", a.startsIn, #a.entrants, table.concat(names, ", "))
			joinBtn.Visible = not mine
			leaveBtn.Visible = mine
			goBtn.Visible = mine and a.host == player.DisplayName
			banner.Visible = G.state == "menu"
		else
			banner.Visible = false
		end
		hostBtn.Text = raceOn and "RACE RUNNING IN THIS SERVER" or "RACE EVERYONE HERE"
	elseif kind == "start" then
		local slot
		for k, e in ipairs(a.entrants) do
			if e.id == player.UserId then slot = k - 1 end
		end
		if slot then
			startRace("online", {track = a.track, laps = a.laps, entrants = a.entrants, t0 = a.t0, slot = slot})
		elseif G.state == "menu" then
			toast("A race started without you. Press RACE EVERYONE HERE to start the next one.")
		end
	elseif kind == "busy" then
		toast("A race is already running in this server. Wait for it to finish.")
	elseif kind == "full" then
		toast("That race is full (10 players).")
	elseif kind == "over" then
		if G.mode == "online" and G.online then
			G.online.over = true
			if G.state == "finished" then drawResults() end
		end
	end
end)
Net.States.OnClientEvent:Connect(function(packed)
	if G.mode ~= "online" then return end
	for _, st in ipairs(packed) do
		local rm = G.remotes[st[1]]
		if rm then
			rm.st = {st[2], st[3], st[4], st[5], st[6], st[7], st[8], st[9], st[10]}
			rm.at = os.clock()
		end
	end
end)
Net.Lobby:FireServer("hello")

-- ---------- Drawing ships and the camera ----------
local function shipCF(td, s, d, phi, steer, slip, drifting, roll, t)
	local P, T, R, N = td.frame(s)
	local fwd = (T * math.cos(phi) + R * math.sin(phi)).Unit
	local right = fwd:Cross(N).Unit
	local up = right:Cross(fwd).Unit
	local bob = math.sin(t * 3 + s * 0.05) * 0.12
	local cf = CFrame.fromMatrix(P + R * d + N * (1.3 + bob), right, up, -fwd)
	local bank = -steer * 0.45 - (drifting and slip * 0.9 or 0)
	return cf * CFrame.Angles(0, 0, bank + roll)
end

local function placeShips(dt)
	local sim, td = G.sim, G.td
	local T = Sim.TUNE
	for r, s in pairs(G.ships) do
		local roll = 0
		if r.dashT > 0 then roll = -r.dashDir * U.TAU * (1 - r.dashT / T.dashTime) end
		s.setFlame(clamp(r.v / T.vmax, 0, 1), r.boosting or r.padT > 0)
		Ships.place(s, shipCF(td, r.s, r.d, r.phi * (r.isPlayer and 1.25 or 1), r.steer, r.slip, r.drifting, roll, sim.time))
	end
	for _, rm in pairs(G.remotes) do
		local st = rm.st
		local age = math.min(os.clock() - rm.at, 0.5)
		local dist = st[1] + st[4] * age
		rm.ship.setFlame(clamp(st[4] / T.vmax, 0, 1), st[8] == 1)
		Ships.place(rm.ship, shipCF(td, td.wrap(dist), st[2], st[3], 0, 0, false, 0, sim.time))
	end
end

local function chaseCamera(dt)
	local td, p = G.td, G.sim.player
	local P, T, R, N = td.frame(p.s)
	local look = (T * math.cos(p.phi * 0.5) + R * math.sin(p.phi * 0.5)).Unit
	local shipPos = P + R * p.d + N * 1.3
	local back = 11 + p.v * 0.025
	local eye = shipPos - look * back + N * 3.6
	local target = shipPos + T * 14 + N * 1.2
	local want = CFrame.lookAt(eye, target, N) * CFrame.Angles(0, 0, -p.steer * 0.06)
	if G.snapCam then
		G.snapCam = false
		G.camCF = want
	end
	G.camCF = G.camCF:Lerp(want, 1 - math.exp(-9 * dt))
	local cf = G.camCF
	if G.shake > 0 then
		G.shake = math.max(0, G.shake - dt)
		local k = G.shake * 0.8
		cf = cf * CFrame.new((math.random() - 0.5) * k, (math.random() - 0.5) * k, 0)
	end
	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = cf
	local boost = (p.boosting or p.padT > 0) and 10 or 0
	camera.FieldOfView = U.damp(camera.FieldOfView, 70 + clamp(p.v / 140, 0, 1.4) * 14 + boost, 4, dt)
end

local function menuCamera(t)
	if not G.td then return end
	local P, T, R, N = G.td.frame(30)
	local a = t * 0.12
	local eye = P + Vector3.new(math.sin(a) * 70, 26 + math.sin(t * 0.3) * 6, math.cos(a) * 70)
	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = CFrame.lookAt(eye, P)
	camera.FieldOfView = 70
end

-- ---------- The loop ----------
local function updateHud()
	local sim, p = G.sim, G.sim.player
	local list = G.mode == "online" and everyone() or nil
	local place, count = p.place, #sim.racers
	if list then
		count = #list
		for i, e in ipairs(list) do if e.me then place = i end end
	end
	posText.Text = G.mode == "trial" and "TRIAL" or (place .. "/" .. count)
	lapText.Text = "LAP " .. math.clamp(p.lapDone + 1, 1, sim.laps) .. "/" .. sim.laps
	local lapT = p.lapDone >= 0 and (sim.raceTime - p.lapStart) or 0
	timeText.Text = fmt(sim.raceTime)
	bestText.Text = "LAP " .. fmt(lapT) .. "   BEST " .. fmt(G.bestLap)
	speedText.Text = math.floor(p.v * 3.6 + 0.5) .. " km/h"
	barFill.Size = UDim2.fromScale(clamp(p.energy / 100, 0, 1), 1)
	barFill.BackgroundColor3 = p.boosting and COL.amber or (p.inRecharge and COL.green or COL.accent)
end

local function frame(dt)
	dt = math.min(dt, 0.1)
	local t = os.clock()
	if G.world then G.world.update(t, dt) end
	if settingsDirty > 0 then
		settingsDirty -= dt
		if settingsDirty <= 0 then Net.SetSave:FireServer(settings) end
	end
	if G.state == "menu" then
		menuCamera(t)
		return
	end
	local sim = G.sim
	if not sim then return end
	local online = G.mode == "online"
	local frozen = G.paused and not online
	if not frozen then
		if G.state == "countdown" then
			local left
			if online then left = G.online.t0 - workspace:GetServerTimeNow() else left = G.cdEnd - os.clock() end
			local n = math.ceil(left)
			if left <= 0 then
				sim.running = true
				G.state = "race"
				bigText.Text = "GO!"
				play("go")
				task.delay(0.8, function() if bigText.Text == "GO!" then bigText.Text = "" end end)
			elseif n <= 3 and n ~= G.cdShown then
				G.cdShown = n
				bigText.Text = tostring(n)
				play("beep")
			end
			sim:step(dt, IDLE_IN)
		else
			sim:step(dt, G.state == "race" and readInput() or IDLE_IN)
		end
		onEvents()
	end
	placeShips(dt)
	chaseCamera(dt)
	updateHud()
	if msgT > 0 then
		msgT -= dt
		if msgT <= 0 then msgText.Text = "" end
	end
	-- Friends race: tell the server where this ship is, 15 times a second.
	if online then
		G.sendT -= dt
		if G.sendT <= 0 then
			G.sendT = 1 / 15
			local p = sim.player
			Net.State:FireServer({p.dist, p.d, p.phi, p.v, p.lapDone, p.finished and 1 or 0, p.finishTime, (p.boosting or p.padT > 0) and 1 or 0, p.bestLap < math.huge and p.bestLap or 0})
		end
		if G.state == "finished" and G.panel == "results" then
			G.resT = (G.resT or 0) - dt
			if G.resT <= 0 then
				G.resT = 0.5
				drawResults()
			end
		end
	end
end

-- If anything goes wrong, say so kindly and go back to the menu instead of freezing.
local failed = false
RunService:BindToRenderStep("ZeroGravity", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if failed then return end
	local ok, err = pcall(frame, dt)
	if not ok then
		failed = true
		warn("Zero Gravity Racing error: " .. tostring(err))
		toast("Oops, something went wrong. Back to the menu.")
		pcall(toMenu)
		task.delay(0.5, function() failed = false end)
	end
end)

-- ---------- First-play tutorial: start a race, steer, boost ----------
do
	local Coach = require(ZG:WaitForChild("Coach"))
	local current
	-- Brings RACE into view: on a phone it starts below the edge of the menu list.
	local function showRace()
		local below = raceBtn.AbsolutePosition.Y + raceBtn.AbsoluteSize.Y + 14 - (menuList.AbsolutePosition.Y + menuList.AbsoluteSize.Y)
		if below > 0 then menuList.CanvasPosition += Vector2.new(0, below) end
	end
	local function racing()
		if G.paused or G.panel then return false end
		-- On a small screen the big 3, 2, 1 needs the room first.
		return G.state == "race" or (G.state == "countdown" and gui.AbsoluteSize.Y >= 560)
	end
	function startTutorial()
		if current and current.active() then return end
		local scrolled, steerT, boostT = false, 0, 0
		current = Coach.start({
			ignoreInset = true,
			keys = {Enum.KeyCode.K, Enum.KeyCode.N}, padKeys = {Enum.KeyCode.ButtonX, Enum.KeyCode.ButtonR3}, padNames = {"Skip (X)", "Next (R3)"},
			style = {bg = COL.panel, text = COL.text, accent = COL.amber, onAccent = COL.bg, button = Color3.fromRGB(30, 48, 92), fontBold = FONT_B, corner = 12},
			steps = {
				{
					say = {keys = "Press RACE to start.", pad = "Press RACE to start.", touch = "Tap RACE to start."},
					show = function() return G.state == "menu" and G.panel == "menu" and not loading.Visible end,
					done = function() return G.state ~= "menu" end,
					at = function()
						if not scrolled and raceBtn.AbsoluteSize.Y > 0 then
							scrolled = true
							showRace()
						end
						local mid = raceBtn.AbsolutePosition.Y + raceBtn.AbsoluteSize.Y / 2
						local top = menuList.AbsolutePosition.Y
						return mid > top and mid < top + menuList.AbsoluteSize.Y and raceBtn or nil
					end,
					pick = true,
				},
				{
					say = function(dev)
						if dev == "touch" then return "Hold the arrows to steer. The gas is automatic." end
						if dev == "pad" then return "Hold the right trigger to fly. Steer with the left stick." end
						return settings.autoGas == 1 and "Hold A and D to steer. The gas is automatic." or "Hold W to fly. Steer with A and D."
					end,
					show = racing,
					done = function(dt)
						local p = G.state == "race" and not G.paused and G.sim and G.sim.player
						if p and p.v > 30 and math.abs(p.steer) > 0.3 then steerT += dt end
						return steerT > 0.5
					end,
					at = function(dev) return dev == "touch" and {tcBtn.steerL, tcBtn.steerR} or nil end,
				},
				{
					say = {keys = "Hold Space to boost.", pad = "Hold A to boost.", touch = "Hold BOOST to go faster."},
					show = racing,
					done = function(dt)
						local p = G.state == "race" and not G.paused and G.sim and G.sim.player
						if p and p.boosting then boostT += dt end
						return boostT > 0.4
					end,
					at = function(dev) return dev == "touch" and tcBtn.boost or barBack end,
					wait = 15,
				},
			},
			bye = "Blue strips refill your boost. Good race!",
			place = function(size, step, h, origin)
				if step.pick then
					local x, y, w = Coach.beside(raceBtn, size, 330, h, origin)
					if x then return x, y, w end
					w = math.min(440, size.X - 20)
					return (size.X - w) / 2, banner.Visible and 122 or 8, w
				end
				-- In a race: under the clock, or under the place counter when the screen is narrow.
				local w = math.clamp(size.X - 300, 300, 440)
				if (size.X - w) / 2 >= 148 then return (size.X - w) / 2, 84, w end
				w = math.min(440, size.X - 20)
				return (size.X - w) / 2, 142, w
			end,
			onStep = function() play("beep") end,
			onEnd = function()
				save.tut = true
				Net.TutorialSeen:FireServer()
			end,
		})
	end
end

-- Start on the menu with the chosen track behind it.
showPanel("menu")
refreshMenu()
task.spawn(function()
	loadTrack(Tracks.list[settings.track].id)
end)
if save.tut == false then startTutorial() end
