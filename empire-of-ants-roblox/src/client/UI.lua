-- UI: HUD, goals, toasts, colony menu (Tab), chamber picker (E), map (M)
-- and touch buttons. Built in code so every value is live.
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")

local UI = {}
local player = Players.LocalPlayer
local Config, Net, Cam

local state = nil
local world = nil
local gui: ScreenGui
local refs = {}
local STAT_LABEL = { Population = "Ants", Territory = "Food sites" }
local AntRig = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("AntRig"))
local Settings = require(script.Parent:WaitForChild("Settings"))
local RunService = game:GetService("RunService")
local boostEnd = 0 -- os.clock() when the Egg Boost ends
local pickedSpecies = false -- the species picker shows once when you join
local joinEnd = 0 -- os.clock() when the young queen stops waiting
local joinAnswered = false -- hides the Yes / No box right after a tap
local openPanel = nil -- "Colony" | "Chamber" | "Map" | nil
local colonyTab = "Colony"
local currentRoom = nil

-- palette
local BG = Color3.fromRGB(20, 16, 12)
local BG2 = Color3.fromRGB(36, 29, 22)
local AMBER = Color3.fromRGB(255, 184, 76)
local TEXT = Color3.fromRGB(246, 238, 224)
local SUB = Color3.fromRGB(196, 180, 158)
local GOOD = Color3.fromRGB(146, 222, 120)
local WARN = Color3.fromRGB(255, 160, 92)
-- deep green accents (premium nature look)
local GREEN = Color3.fromRGB(52, 104, 60)
local GREEN_DARK = Color3.fromRGB(34, 62, 38)
local GREEN_LIGHT = Color3.fromRGB(140, 206, 116)
local F_REG = Font.fromEnum(Enum.Font.BuilderSans)
local F_MED = Font.fromEnum(Enum.Font.BuilderSansMedium)
local F_BOLD = Font.fromEnum(Enum.Font.BuilderSansBold)

local FOOD_COLORS = {
	Crumb = Color3.fromRGB(226, 196, 146),
	Sugar = Color3.fromRGB(240, 244, 255),
	Seed = Color3.fromRGB(120, 100, 80),
	Apple = Color3.fromRGB(230, 70, 60),
	Cookie = Color3.fromRGB(196, 146, 84),
	Insect = Color3.fromRGB(90, 60, 40),
	Acorn = Color3.fromRGB(150, 104, 52),
	Berry = Color3.fromRGB(140, 40, 90),
}

-- ---------------------------------------------------------------- tiny builders
local function new(class: string, props: { [string]: any }, children: { Instance }?)
	local o = Instance.new(class)
	for k, v in props do
		if k ~= "Parent" then
			o[k] = v
		end
	end
	for _, c in children or {} do
		c.Parent = o
	end
	if props.Parent then
		o.Parent = props.Parent
	end
	return o
end

local function corner(r: number)
	return new("UICorner", { CornerRadius = UDim.new(0, r) })
end

local function stroke(t: number?)
	return new("UIStroke", { Color = AMBER, Transparency = t or 0.78, Thickness = 1, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end

local function pad(p: number)
	return new("UIPadding", { PaddingLeft = UDim.new(0, p), PaddingRight = UDim.new(0, p), PaddingTop = UDim.new(0, p), PaddingBottom = UDim.new(0, p) })
end

local function list(spacing: number, horizontal: boolean?)
	return new("UIListLayout", {
		Padding = UDim.new(0, spacing),
		FillDirection = horizontal and Enum.FillDirection.Horizontal or Enum.FillDirection.Vertical,
		SortOrder = Enum.SortOrder.LayoutOrder,
		VerticalAlignment = horizontal and Enum.VerticalAlignment.Center or Enum.VerticalAlignment.Top,
	})
end

local function text(props)
	local base = {
		BackgroundTransparency = 1,
		TextColor3 = TEXT,
		FontFace = F_REG,
		TextSize = 15,
		TextXAlignment = Enum.TextXAlignment.Left,
		TextWrapped = true,
		Size = UDim2.new(1, 0, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
	}
	for k, v in props do
		base[k] = v
	end
	return new("TextLabel", base)
end

local function button(props, onClick)
	local base = {
		BackgroundColor3 = BG2,
		BackgroundTransparency = 0.1,
		TextColor3 = TEXT,
		FontFace = F_BOLD,
		TextSize = 16,
		AutoButtonColor = true,
		Size = UDim2.new(0, 120, 0, 44),
	}
	for k, v in props do
		base[k] = v
	end
	local b = new("TextButton", base, { corner(10), stroke(0.7) })
	if onClick then
		b.Activated:Connect(onClick)
	end
	return b
end

local function bar(parent: Instance, color: Color3, order: number)
	local back = new("Frame", { Parent = parent, LayoutOrder = order, Size = UDim2.new(1, 0, 0, 8), BackgroundColor3 = Color3.fromRGB(60, 50, 40), BackgroundTransparency = 0.2 }, { corner(4) })
	local fill = new("Frame", { Parent = back, Size = UDim2.fromScale(0, 1), BackgroundColor3 = color }, {
		corner(4),
		new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(190, 190, 190)), Rotation = 90 }),
	})
	return fill
end

function UI.isTouch(): boolean
	return UserInputService.PreferredInput == Enum.PreferredInput.Touch
end

function UI.getState()
	return state
end

function UI.isMenuOpen(): boolean
	return openPanel ~= nil
end

-- ---------------------------------------------------------------- toasts
local KIND_COLOR = { good = GOOD, warn = WARN, info = AMBER, goal = AMBER, event = Color3.fromRGB(140, 200, 255) }

function UI.toast(msg: string, kind: string?)
	if not refs.toasts then
		return
	end
	local color = KIND_COLOR[kind or "info"] or AMBER
	local f = new("Frame", {
		Parent = refs.toasts,
		Size = UDim2.new(1, 0, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.18,
		LayoutOrder = -math.floor(os.clock() * 100),
	}, { corner(10), stroke(0.75), pad(10) })
	new("Frame", { Parent = f, Size = UDim2.new(0, 4, 1, 0), Position = UDim2.fromOffset(-6, 0), BackgroundColor3 = color, BorderSizePixel = 0 }, { corner(2) })
	local t = text({ Parent = f, Text = msg, TextSize = 15, FontFace = F_MED, Position = UDim2.fromOffset(4, 0), Size = UDim2.new(1, -4, 0, 0) })
	local kids = {}
	for _, c in refs.toasts:GetChildren() do
		if c:IsA("Frame") then
			table.insert(kids, c)
		end
	end
	if #kids > 4 then
		table.sort(kids, function(a, b)
			return a.LayoutOrder > b.LayoutOrder
		end)
		kids[1]:Destroy()
	end
	task.delay(kind == "goal" and 7 or 4.8, function()
		if f.Parent then
			TweenService:Create(f, TweenInfo.new(0.4), { BackgroundTransparency = 1 }):Play()
			TweenService:Create(t, TweenInfo.new(0.4), { TextTransparency = 1 }):Play()
			task.wait(0.45)
			f:Destroy()
		end
	end)
end

-- ---------------------------------------------------------------- HUD
local function buildHUD()
	-- colony card
	local card = new("Frame", {
		Parent = gui,
		Name = "ColonyCard",
		Position = UDim2.fromOffset(12, 12),
		Size = UDim2.fromOffset(290, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.22,
	}, { corner(14), stroke(), pad(12), list(6) })
	refs.card = card
	text({ Parent = card, LayoutOrder = 1, Text = "EMPIRE OF ANTS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER })
	refs.species = text({ Parent = card, LayoutOrder = 2, Text = "Your colony", TextSize = 17, FontFace = F_BOLD })
	refs.level = text({ Parent = card, LayoutOrder = 3, Text = "Level 1", TextSize = 14, TextColor3 = SUB })
	refs.levelBar = bar(card, AMBER, 4)
	local grid = new("Frame", { Parent = card, LayoutOrder = 5, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, {
		new("UIGridLayout", { CellSize = UDim2.new(0.5, -4, 0, 20), CellPadding = UDim2.fromOffset(8, 2), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	refs.stats = {}
	for i, key in { "Population", "Food", "Workers", "Soldiers", "Scouts", "Supers", "Princesses", "Queens", "Eggs", "Larvae", "Pupae", "Allies", "Territory", "Legacy" } do
		refs.stats[key] = text({ Parent = grid, LayoutOrder = i, Text = (STAT_LABEL[key] or key) .. ": 0", TextSize = 14, AutomaticSize = Enum.AutomaticSize.None, TextWrapped = false, TextTruncate = Enum.TextTruncate.AtEnd })
	end
	refs.health = text({ Parent = card, LayoutOrder = 6, Text = "Queen health", TextSize = 13, TextColor3 = SUB })
	refs.healthBar = bar(card, Color3.fromRGB(230, 90, 80), 7)
	refs.boost = text({ Parent = card, LayoutOrder = 8, Text = "", TextSize = 13, FontFace = F_BOLD, TextColor3 = GOOD, Visible = false })
	refs.weather = text({ Parent = card, LayoutOrder = 8, Text = "", TextSize = 13, FontFace = F_BOLD, TextColor3 = Color3.fromRGB(170, 210, 255) })
	-- keyboard help (inside the card so it never covers the bottom prompts)
	refs.help = text({
		Parent = card,
		LayoutOrder = 9,
		Text = "F dig   G put soil back   Z undo dig   R size\nE use   E or click: bite   Q egg type   Space climb\nShift run   Tab colony   M map   WASD move",
		TextSize = 12,
		TextColor3 = SUB,
	})

	-- goal banner
	local goal = new("Frame", {
		Parent = gui,
		Name = "Goal",
		Position = UDim2.fromOffset(330, 12),
		Size = UDim2.fromOffset(420, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.25,
	}, { corner(12), stroke(), pad(10), list(2) })
	refs.goalTitle = text({ Parent = goal, LayoutOrder = 1, Text = "GOAL", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, TextXAlignment = Enum.TextXAlignment.Center })
	refs.goalText = text({ Parent = goal, LayoutOrder = 2, Text = "Loading your colony...", TextSize = 17, FontFace = F_MED, TextXAlignment = Enum.TextXAlignment.Center, RichText = true })
	refs.goal = goal
	-- tutorial extras (progress, controls, skip), shown only during the tutorial
	local tut = new("Frame", { Parent = goal, LayoutOrder = 3, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, Visible = false }, { list(6) })
	refs.tutBox = tut
	refs.tutBar = bar(tut, GREEN_LIGHT, 1)
	refs.tutKeys = text({ Parent = tut, LayoutOrder = 2, Text = "", TextSize = 14, FontFace = F_BOLD, TextColor3 = AMBER, TextXAlignment = Enum.TextXAlignment.Center })
	local row = new("Frame", { Parent = tut, LayoutOrder = 3, Size = UDim2.new(1, 0, 0, 44), BackgroundTransparency = 1 }, {
		new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Right, SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	button({ Parent = row, Text = "Skip tutorial", TextSize = 14, Size = UDim2.fromOffset(130, 44), BackgroundColor3 = GREEN_DARK }, function()
		Net.get("Interact"):FireServer("Tutorial", "skip")
	end)

	-- toasts
	refs.toasts = new("Frame", {
		Parent = gui,
		Name = "Toasts",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -12, 0, 12),
		Size = UDim2.fromOffset(330, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundTransparency = 1,
	}, { list(6) })

	-- bottom: action prompt + dig info
	local bottom = new("Frame", {
		Parent = gui,
		Name = "Bottom",
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -18),
		Size = UDim2.fromOffset(0, 0),
		AutomaticSize = Enum.AutomaticSize.XY,
		BackgroundTransparency = 1,
	}, {
		new("UIListLayout", { Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	refs.prompt = new("TextLabel", {
		Parent = bottom,
		LayoutOrder = 1,
		Size = UDim2.fromOffset(0, 40),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.15,
		TextColor3 = TEXT,
		FontFace = F_BOLD,
		TextSize = 17,
		Text = "",
		Visible = false,
	}, { corner(10), stroke(0.5), new("UIPadding", { PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 14) }) })
	refs.dig = new("TextLabel", {
		Parent = bottom,
		LayoutOrder = 2,
		Size = UDim2.fromOffset(0, 30),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.35,
		TextColor3 = SUB,
		FontFace = F_MED,
		TextSize = 14,
		Text = "",
	}, { corner(8), new("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }) })
end

local function setStat(key: string, value: string)
	local l = refs.stats[key]
	if l then
		l.Text = (STAT_LABEL[key] or key) .. ": " .. value
	end
end

-- ---------------------------------------------------------------- tutorial
local glowBtn, glowTween, glowOld = nil, nil, nil
local function glow(name: string?)
	local btn = name and UI.isTouch() and refs[string.lower(name) .. "Btn"] or nil
	if btn == glowBtn then
		return
	end
	if glowTween then
		glowTween:Cancel()
		glowTween = nil
	end
	if glowBtn and glowOld then
		local st = glowBtn:FindFirstChildOfClass("UIStroke")
		if st then
			st.Color, st.Thickness, st.Transparency = glowOld[1], glowOld[2], glowOld[3]
		end
	end
	glowBtn, glowOld = btn, nil
	local st = btn and btn:FindFirstChildOfClass("UIStroke")
	if st then
		glowOld = { st.Color, st.Thickness, st.Transparency }
		st.Color = GREEN_LIGHT
		st.Transparency = 0
		st.Thickness = 2
		glowTween = TweenService:Create(st, TweenInfo.new(0.55, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true), { Thickness = 6 })
		glowTween:Play()
	end
end

-- a bouncing arrow in the world that shows where to go
local arrow = nil
local function setArrow(pos: Vector3?, label: string?)
	if not pos then
		if arrow then
			arrow.part.Parent = nil
		end
		return
	end
	if not arrow then
		local part = new("Part", { Name = "TutorialArrow", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, Transparency = 1, Size = Vector3.new(1, 1, 1) })
		local bb = new("BillboardGui", { Parent = part, Size = UDim2.fromOffset(170, 104), StudsOffset = Vector3.new(0, 6, 0), AlwaysOnTop = true, LightInfluence = 0, MaxDistance = 2000 })
		local lbl = text({ Parent = bb, Size = UDim2.new(1, 0, 0, 24), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, FontFace = F_BOLD, TextSize = 19, TextColor3 = AMBER, TextStrokeTransparency = 0.25, TextWrapped = false })
		local dist = text({ Parent = bb, Position = UDim2.fromOffset(0, 24), Size = UDim2.new(1, 0, 0, 18), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, FontFace = F_MED, TextSize = 14, TextColor3 = TEXT, TextStrokeTransparency = 0.3, TextWrapped = false })
		new("TextLabel", { Parent = bb, Position = UDim2.fromOffset(0, 42), Size = UDim2.new(1, 0, 0, 60), BackgroundTransparency = 1, Text = "\u{25BC}", TextSize = 54, TextColor3 = AMBER, TextStrokeTransparency = 0.15, FontFace = Font.fromEnum(Enum.Font.Arial) })
		arrow = { part = part, bb = bb, label = lbl, dist = dist }
		RunService.RenderStepped:Connect(function()
			if not arrow.part.Parent then
				return
			end
			arrow.bb.StudsOffset = Vector3.new(0, 6 + math.sin(os.clock() * 3.2) * 0.9, 0)
			local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
			if root then
				local d = (root.Position - arrow.part.Position).Magnitude
				arrow.dist.Text = d < 12 and "You are here!" or string.format("%d studs away", math.floor(d))
			end
		end)
	end
	arrow.part.Position = pos
	arrow.label.Text = label or "Here"
	arrow.part.Parent = workspace.CurrentCamera
end

local function refreshTutorial(): boolean
	local t = state and state.tutorial
	local st = t and Config.TUTORIAL.Steps[t.step]
	if not st then
		refs.tutBox.Visible = false
		glow(nil)
		setArrow(nil)
		return false
	end
	refs.goalTitle.Text = string.format("TUTORIAL   STEP %d OF %d", t.step, t.count)
	refs.goalText.Text = "<b>" .. st.Title .. "</b>\n" .. st.Text
	refs.tutBox.Visible = true
	refs.tutBar.Size = UDim2.fromScale((t.step - 1) / t.count, 1)
	local keys = UI.isTouch() and st.Touch or st.Keys
	refs.tutKeys.Text = keys or ""
	refs.tutKeys.Visible = keys ~= nil
	glow(st.Button)
	setArrow(typeof(t.target) == "Vector3" and t.target or nil, st.Label)
	return true
end

local function refreshHUD()
	if not state then
		return
	end
	refs.species.Text = state.species .. " colony"
	local nextAt = state.nextLevelAt
	if nextAt then
		refs.level.Text = string.format("Level %d   %d / %d ants to level %d", state.level, state.population, nextAt, state.level + 1)
		refs.levelBar.Size = UDim2.fromScale(math.clamp(state.population / nextAt, 0, 1), 1)
	else
		refs.level.Text = "Level " .. state.level .. " (max)"
		refs.levelBar.Size = UDim2.fromScale(1, 1)
	end
	setStat("Population", state.population .. "/" .. state.housing)
	setStat("Food", state.food .. "/" .. state.foodCap)
	setStat("Workers", tostring(state.counts.Worker))
	setStat("Soldiers", tostring(state.counts.Soldier))
	setStat("Supers", tostring(state.counts.SuperSoldier or 0))
	local allies = 0
	for _, r in state.rivals or {} do
		if r.ally then
			allies += 1
		end
	end
	setStat("Allies", tostring(allies))
	setStat("Scouts", tostring(state.counts.Scout))
	setStat("Eggs", tostring(state.brood.Egg))
	setStat("Larvae", tostring(state.brood.Larva) .. (state.brood.Hungry > 0 and " (hungry)" or ""))
	setStat("Pupae", tostring(state.brood.Pupa))
	setStat("Princesses", tostring(state.counts.Princess or 0))
	setStat("Queens", tostring(1 + (state.helperQueens or 0)))
	setStat("Territory", tostring(#state.knownFood))
	setStat("Legacy", tostring(state.legacy or 0))
	if not refreshTutorial() then
		refs.goalTitle.Text = string.format("GOAL %d / %d", state.objectiveIndex, state.objectiveCount)
		refs.goalText.Text = state.objective
	end
end

function UI.setRoom(roomType: string?)
	currentRoom = roomType
end

local digOn, digSize, sprintOn, fillOn = false, 1, false, false
function UI.setFilling(v: boolean)
	fillOn = v
	if refs.fillBtn then
		refs.fillBtn.BackgroundColor3 = v and Color3.fromRGB(110, 120, 60) or BG2
	end
end
function UI.setDigging(v: boolean)
	digOn = v
	if refs.digBtn then
		refs.digBtn.BackgroundColor3 = v and Color3.fromRGB(150, 96, 40) or BG2
	end
end
function UI.setDigSize(i: number)
	digSize = i
	if refs.sizeBtn then
		refs.sizeBtn.Text = Config.DIG.Sizes[i].Name:upper()
	end
end
function UI.setSprint(v: boolean)
	sprintOn = v
	if refs.runBtn then
		refs.runBtn.BackgroundColor3 = v and Color3.fromRGB(150, 96, 40) or BG2
	end
end

local function refreshPrompt(ctx: string?)
	if refs.useBtn then
		refs.useBtn.Text = ctx == "Bite" and "BITE" or "E"
	end
	local char = player.Character
	local soil = char and char:GetAttribute("DigSoil") or ""
	local sizeName = Config.DIG.Sizes[digSize].Name
	local key = UI.isTouch() and "" or "  (R)"
	if fillOn then
		refs.dig.Text = "Putting soil back: " .. sizeName .. key .. (soil ~= "" and ("   " .. soil) or "")
		refs.dig.TextColor3 = TEXT
	elseif digOn then
		refs.dig.Text = "Digging: " .. sizeName .. key .. (soil ~= "" and ("   Soil: " .. soil) or "")
		refs.dig.TextColor3 = TEXT
	else
		refs.dig.Text = "Dig size: " .. sizeName .. key .. (currentRoom and ("   In: " .. Config.CHAMBERS[currentRoom].Display) or "")
		refs.dig.TextColor3 = SUB
	end
	local ekey = UI.isTouch() and "Tap E" or "Press E"
	if ctx == "Welcome" then
		refs.prompt.Text = ekey .. ": welcome the young queen into your colony"
		refs.prompt.Visible = true
	elseif ctx == "Bite" then
		refs.prompt.Text = UI.isTouch() and "Tap BITE (hold to keep biting)" or "Press E or click: bite! (hold to keep biting)"
		refs.prompt.Visible = true
	elseif ctx == "LayEgg" and state then
		local c = Config.CASTES[state.nextCaste]
		local qkey = UI.isTouch() and "EGG button" or "Q"
		refs.prompt.Text = string.format("%s: lay a %s egg (%d food)    %s: change egg type", ekey, c.Display:lower(), c.EggCost, qkey)
		refs.prompt.Visible = true
	elseif ctx == "Designate" then
		refs.prompt.Text = ekey .. ": make this room a chamber"
		refs.prompt.Visible = true
	else
		refs.prompt.Visible = false
	end
end

-- ---------------------------------------------------------------- panels
local function closePanels()
	for _, name in { "colonyPanel", "chamberPanel", "mapPanel", "speciesPanel" } do
		if refs[name] then
			refs[name].Visible = false
		end
	end
	openPanel = nil
	Cam.setMenuOpen(false)
end

local function panel(name: string, title: string, w: number, h: number)
	local f = new("Frame", {
		Parent = gui,
		Name = name,
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.52),
		Size = UDim2.new(0.94, 0, 0.84, 0),
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.06,
		Visible = false,
		ZIndex = 10,
	}, {
		corner(16),
		stroke(0.6),
		new("UISizeConstraint", { MaxSize = Vector2.new(w, h) }),
		new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(196, 222, 198)), Rotation = 90 }),
	})
	text({ Parent = f, Text = title, TextSize = 22, FontFace = F_BOLD, Position = UDim2.fromOffset(18, 14), Size = UDim2.new(1, -90, 0, 30), AutomaticSize = Enum.AutomaticSize.None, ZIndex = 11 })
	new("Frame", { Parent = f, Position = UDim2.fromOffset(18, 52), Size = UDim2.new(1, -36, 0, 2), BorderSizePixel = 0, BackgroundColor3 = Color3.new(1, 1, 1), ZIndex = 11 }, {
		new("UIGradient", { Color = ColorSequence.new(GREEN_LIGHT, AMBER), Transparency = NumberSequence.new(0.1, 0.8) }),
	})
	button({ Parent = f, Text = "X", Size = UDim2.fromOffset(44, 44), AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0, 10), ZIndex = 11 }, closePanels)
	local body = new("ScrollingFrame", {
		Parent = f,
		Name = "Body",
		Position = UDim2.fromOffset(16, 64),
		Size = UDim2.new(1, -32, 1, -76),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		CanvasSize = UDim2.new(),
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		ZIndex = 11,
	}, { list(8) })
	return f, body
end

local function clear(body: Instance)
	for _, c in body:GetChildren() do
		if not c:IsA("UIListLayout") and not c:IsA("UIGridLayout") then
			c:Destroy()
		end
	end
end

local function card(parent: Instance, order: number, highlighted: boolean?)
	return new("Frame", {
		Parent = parent,
		LayoutOrder = order,
		Size = UDim2.new(1, -8, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = highlighted and GREEN_DARK or BG2,
		BackgroundTransparency = 0.1,
		ZIndex = 11,
	}, { corner(10), stroke(highlighted and 0.3 or 0.8), pad(10), list(4) })
end

local function renderColonyTab()
	local body = refs.colonyBody
	clear(body)
	-- tab row
	local tabs = new("Frame", { Parent = body, LayoutOrder = 0, Size = UDim2.new(1, -8, 0, 148), BackgroundTransparency = 1, ZIndex = 11 }, {
		new("UIGridLayout", { CellSize = UDim2.new(1 / 3, -6, 0, 44), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	for i, name in { "Colony", "Eggs", "Soldiers", "Rivals", "Upgrades", "Shop", "Stats", "Settings" } do
		local b = button({ Parent = tabs, LayoutOrder = i, Text = name, ZIndex = 12 }, function()
			colonyTab = name
			renderColonyTab()
		end)
		if colonyTab == name then
			b.BackgroundColor3 = GREEN
			local st = b:FindFirstChildOfClass("UIStroke")
			if st then
				st.Color = GREEN_LIGHT
				st.Transparency = 0.2
			end
		end
	end
	if not state then
		text({ Parent = body, LayoutOrder = 1, Text = "Loading...", ZIndex = 11 })
		return
	end
	if colonyTab == "Colony" then
		local cs = card(body, 1)
		local spd = Config.SPECIES[state.speciesKey or "Garden"] or Config.SPECIES.Garden
		text({ Parent = cs, Text = "SPECIES: " .. string.upper(spd.Display), TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = cs, Text = spd.Fact, TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		button({ Parent = cs, Text = "Change species", Size = UDim2.fromOffset(180, 44), ZIndex = 12 }, function()
			UI.openSpecies()
		end)
		local c1 = card(body, 1)
		text({ Parent = c1, Text = string.format("%s colony   Level %d", state.species, state.level), TextSize = 18, FontFace = F_BOLD, ZIndex = 12 })
		text({ Parent = c1, Text = string.format("Ants %d (room for %d)   Workers %d   Scouts %d   Soldiers %d", state.population, state.housing, state.counts.Worker, state.counts.Scout, state.counts.Soldier), TextColor3 = SUB, ZIndex = 12 })
		text({ Parent = c1, Text = string.format("Food %d / %d   Brood %d / %d (eggs %d, larvae %d, pupae %d)", state.food, state.foodCap, state.brood.Egg + state.brood.Larva + state.brood.Pupa, state.broodCap, state.brood.Egg, state.brood.Larva, state.brood.Pupa), TextColor3 = SUB, ZIndex = 12 })
		text({ Parent = c1, Text = string.format("Queens %d   Princesses %d   Legacy %d   Rival colonies conquered %d   Ant hill %d wide", 1 + (state.helperQueens or 0), state.counts.Princess or 0, state.legacy or 0, state.conquests or 0, (state.moundRadius or 0) * 2), TextColor3 = SUB, ZIndex = 12 })
		local cb = card(body, 2, state.project ~= nil)
		text({ Parent = cb, Text = "WORKERS DIG NEW ROOMS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		if state.project then
			text({ Parent = cb, Text = string.format("%s a new %s: %d%% done. Workers carry the soil up to the ant hill.", state.projectOrdered and "Ordered room! Digging" or "Digging", Config.CHAMBERS[state.project.type].Display, math.floor(state.project.progress * 100)), ZIndex = 12 })
		elseif state.autoBuild then
			text({ Parent = cb, Text = "When your colony runs out of room, food storage or nursery space, workers dig a big new room by themselves.", TextColor3 = SUB, ZIndex = 12 })
		else
			text({ Parent = cb, Text = "Off. You dig every room yourself.", TextColor3 = WARN, ZIndex = 12 })
		end
		button({ Parent = cb, Text = state.autoBuild and "Turn off" or "Turn on", Size = UDim2.fromOffset(140, 44), ZIndex = 12 }, function()
			Net.get("Interact"):FireServer("AutoBuild")
		end)
		local c2 = card(body, 2)
		c2.LayoutOrder = 3
		text({ Parent = c2, Text = "CHAMBERS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		local counts = {}
		for _, ch in state.chambers do
			counts[ch.type] = (counts[ch.type] or 0) + 1
		end
		for _, key in Config.CHAMBER_ORDER do
			local d = Config.CHAMBERS[key]
			text({ Parent = c2, Text = string.format("%s  %d / %d   %s", d.Display, counts[key] or 0, d.Max, d.Desc), TextSize = 14, TextColor3 = (counts[key] or 0) > 0 and TEXT or SUB, ZIndex = 12 })
		end
		local c3 = card(body, 4)
		text({ Parent = c3, Text = "HOW YOUR COLONY GROWS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = c3, Text = "Lay eggs in the Queen Chamber. Eggs become larvae, which eat food, then pupae, then adult ants. Workers find food and catch bugs on the surface and carry it home. More rooms = more ants. Dug a tunnel by mistake? Hold G to put the soil back.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		text({ Parent = c3, Text = "Mating flight: raise Princesses (Q in the Queen Chamber). When the flight season comes they fly away (+Legacy), and a young queen may land by your nest. Press E next to her to make her a helper queen who lays eggs for you.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		text({ Parent = c3, Text = state.saving and "Your colony saves automatically." or "Saving is off in this test (publish the game to turn it on).", TextColor3 = state.saving and GOOD or WARN, TextSize = 13, ZIndex = 12 })
	elseif colonyTab == "Eggs" then
		text({ Parent = body, LayoutOrder = 1, Text = "Choose what the queen's next eggs become:", TextColor3 = SUB, ZIndex = 11 })
		for i, key in Config.CASTE_ORDER do
			local d = Config.CASTES[key]
			local needsPass = d.Pass and not (state.passes and state.passes[d.Pass])
			local unlocked = state.level >= d.Level and not needsPass
			local c = card(body, i + 1, state.nextCaste == key)
			text({ Parent = c, Text = d.Display .. (state.nextCaste == key and "   (selected)" or ""), TextSize = 18, FontFace = F_BOLD, ZIndex = 12 })
			text({ Parent = c, Text = d.Desc, TextColor3 = SUB, ZIndex = 12 })
			text({ Parent = c, Text = string.format("Egg costs %d food. Larva eats %d food.", d.EggCost, d.LarvaFood), TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
			if unlocked then
				button({ Parent = c, Text = state.nextCaste == key and "Selected" or "Choose", Size = UDim2.fromOffset(140, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("SetCaste", key)
				end)
			elseif needsPass then
				text({ Parent = c, Text = "Needs the " .. Config.SHOP[d.Pass].Display .. " pass.", TextColor3 = WARN, ZIndex = 12 })
				button({ Parent = c, Text = "Open shop", Size = UDim2.fromOffset(140, 44), ZIndex = 12 }, function()
					colonyTab = "Shop"
					renderColonyTab()
				end)
			else
				text({ Parent = c, Text = "Unlocks at colony level " .. d.Level .. " (" .. Config.LEVELS[d.Level] .. " ants)", TextColor3 = WARN, ZIndex = 12 })
			end
		end
	elseif colonyTab == "Soldiers" then
		text({ Parent = body, LayoutOrder = 1, Text = string.format("You have %d soldiers and %d super soldiers. Give them an order (raids on a nest you pick are in the Rivals tab):", state.counts.Soldier, state.counts.SuperSoldier or 0), TextColor3 = SUB, ZIndex = 11 })
		local cmds = {
			{ "Entrance", "Guard the entrance", "Stand watch around your nest entrances." },
			{ "Queen", "Protect the queen", "Follow you wherever you go." },
			{ "Patrol", "Patrol the tunnels", "Walk the tunnels and chambers." },
			{ "Food", "Guard food sources", "Watch over the food your ants found." },
			{ "Hunt", "Hunt bugs", "Roam your land and catch crickets, caterpillars, worms and more for food." },
			{ "Attack", "Conquer the nearest enemy nest", "March on the nearest rival colony that is not your ally. Kill the guards, then storm the nest to conquer it and bring home food and pupae." },
		}
		for i, cmd in cmds do
			local c = card(body, i + 1, state.soldierCmd == cmd[1])
			text({ Parent = c, Text = cmd[2] .. (state.soldierCmd == cmd[1] and "   (current order)" or ""), TextSize = 17, FontFace = F_BOLD, ZIndex = 12 })
			text({ Parent = c, Text = cmd[3], TextColor3 = SUB, ZIndex = 12 })
			button({ Parent = c, Text = "Give order", Size = UDim2.fromOffset(140, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("SoldierCmd", cmd[1])
			end)
		end
		if state.counts.Soldier == 0 then
			text({ Parent = body, LayoutOrder = 9, Text = "Soldiers unlock at colony level 3. Then pick Soldier in the Eggs tab.", TextColor3 = WARN, ZIndex = 11 })
		end
	elseif colonyTab == "Rivals" then
		text({ Parent = body, LayoutOrder = 1, Text = "Other ant colonies live in the forest. Steal their food, conquer them, or make them your allies.", TextColor3 = SUB, ZIndex = 11 })
		local order = 2
		local rivals = state.rivals or {}
		local function nameOf(id)
			for _, r in rivals do
				if r.id == id then
					return r.name
				end
			end
			return "rival"
		end
		if state.loot then
			local c = card(body, order, true)
			order += 1
			text({ Parent = c, Text = "FOOD RAID", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
			text({ Parent = c, Text = string.format("Stealing from the %s nest: %d food so far, %d seconds left.", nameOf(state.loot.id), state.loot.taken, state.loot.left), ZIndex = 12 })
			button({ Parent = c, Text = "Stop raid", Size = UDim2.fromOffset(160, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("StopRaid")
			end)
		elseif state.soldierCmd == "Attack" then
			local c = card(body, order, true)
			order += 1
			text({ Parent = c, Text = "ATTACK", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
			text({ Parent = c, Text = "Your soldiers are attacking the " .. (state.attackNest and nameOf(state.attackNest) or "nearest enemy") .. " nest. Kill the guards, then they storm inside.", ZIndex = 12 })
			button({ Parent = c, Text = "Call soldiers home", Size = UDim2.fromOffset(200, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("StopRaid")
			end)
		end
		for _, r in rivals do
			local c = card(body, order, r.ally)
			order += 1
			local tag = r.ally and "   ALLY" or (r.raidingYou and "   ATTACKING YOU!" or "")
			text({ Parent = c, Text = r.name .. " colony" .. tag, TextSize = 18, FontFace = F_BOLD, TextColor3 = r.ally and GOOD or (r.raidingYou and WARN or TEXT), ZIndex = 12 })
			text({ Parent = c, Text = string.format("%d ants   %d food stored   %d steps away", r.pop, r.food, r.dist), TextColor3 = SUB, ZIndex = 12 })
			if r.ally then
				text({ Parent = c, Text = "Your allies help fight raiders at your nest, send food gifts and join your raids.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
				button({ Parent = c, Text = "End alliance", Size = UDim2.fromOffset(160, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("EndAlly", r.id)
				end)
			else
				local row = new("Frame", { Parent = c, Size = UDim2.new(1, 0, 0, 44), BackgroundTransparency = 1, ZIndex = 12 }, { list(8, true) })
				button({ Parent = row, LayoutOrder = 1, Text = "Steal food", Size = UDim2.fromOffset(130, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("RaidNest", { id = r.id, mode = "Steal" })
				end)
				button({ Parent = row, LayoutOrder = 2, Text = "Conquer", Size = UDim2.fromOffset(120, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("RaidNest", { id = r.id, mode = "Conquer" })
				end)
				button({ Parent = row, LayoutOrder = 3, Text = "Make allies: " .. r.cost .. " food", Size = UDim2.fromOffset(200, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("Ally", r.id)
				end)
			end
		end
		if #rivals == 0 then
			text({ Parent = body, LayoutOrder = order, Text = "No rival colonies right now. New ones will move into the forest soon.", TextColor3 = WARN, ZIndex = 11 })
			order += 1
		end
		local h = card(body, order + 1)
		text({ Parent = h, Text = "HOW IT WORKS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = h, Text = "Steal food: your soldiers fight the guards while some workers sneak in and carry food home. The nest will want revenge!", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		text({ Parent = h, Text = "Conquer: your soldiers kill the guards and storm the nest. You win its food, pupae and Legacy +3.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		text({ Parent = h, Text = "Make allies: give them food. Allies never attack you, help fight raiders, bring food gifts and send soldiers on your raids.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
	elseif colonyTab == "Stats" then
		local st = state.stats or {}
		local v = state.statValues or {}
		local c1 = card(body, 1)
		text({ Parent = c1, Text = "COLONY HISTORY", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		local mins = math.floor((st.time or 0) / 60)
		local lines = {
			{ "Ants ever born", st.born or 0 },
			{ "Food collected", math.floor(st.food or 0) },
			{ "Soil dug out", (state.excavated or 0) },
			{ "Rooms built", st.rooms or 0 },
			{ "Enemies defeated", st.kills or 0 },
			{ "Colonies conquered", state.conquests or 0 },
			{ "Princesses flown", st.princesses or 0 },
			{ "Underground discoveries", st.discoveries or 0 },
			{ "Storms survived", st.storms or 0 },
			{ "Deepest tunnel", (state.maxDepth or 0) .. " deep" },
			{ "Time played", string.format("%dh %02dm", math.floor(mins / 60), mins % 60) },
		}
		local grid = new("Frame", { Parent = c1, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, ZIndex = 12 }, {
			new("UIGridLayout", { CellSize = UDim2.new(0.5, -6, 0, 22), CellPadding = UDim2.fromOffset(8, 2), SortOrder = Enum.SortOrder.LayoutOrder }),
		})
		for i, l in lines do
			text({ Parent = grid, LayoutOrder = i, Text = l[1] .. ": " .. tostring(l[2]), TextSize = 14, AutomaticSize = Enum.AutomaticSize.None, TextWrapped = false, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 12 })
		end
		-- achievements
		local got, total = 0, #Config.ACHIEVEMENTS
		for _, a in Config.ACHIEVEMENTS do
			if state.achievements and state.achievements[a.id] then
				got += 1
			end
		end
		local c2 = card(body, 2)
		text({ Parent = c2, Text = string.format("ACHIEVEMENTS  %d / %d", got, total), TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		for _, a in Config.ACHIEVEMENTS do
			local done = state.achievements and state.achievements[a.id]
			local have = math.min(a.Need, math.floor(v[a.Stat] or 0))
			text({
				Parent = c2,
				Text = (done and "[done]  " or "") .. a.Display .. ": " .. a.Desc .. (done and "" or string.format("  (%d / %d)", have, a.Need)) .. "  +" .. a.Food .. " food",
				TextSize = 14,
				TextColor3 = done and GOOD or SUB,
				ZIndex = 12,
			})
		end
		-- discovery journal
		local c3 = card(body, 3)
		text({ Parent = c3, Text = "UNDERGROUND JOURNAL", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = c3, Text = "Dig deep to find secrets. Rarer finds are deeper down.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		for _, key in Config.DISCOVERY_ORDER do
			local d = Config.DISCOVERIES[key]
			local n = state.journal and state.journal[key]
			text({
				Parent = c3,
				Text = n and string.format("%s (found %d)  %s", d.Display, n, d.Desc) or string.format("???  (dig deeper than %d to find it)", d.MinDepth),
				TextSize = 14,
				TextColor3 = n and TEXT or SUB,
				ZIndex = 12,
			})
		end
	elseif colonyTab == "Shop" then
		text({ Parent = body, LayoutOrder = 1, Text = state.free and "Everything in the shop is FREE for you!" or "Grow your empire faster with Robux.", TextColor3 = state.free and GOOD or SUB, TextSize = 16, FontFace = F_BOLD, ZIndex = 11 })
		local function price(d)
			return state.free and "FREE" or ("R$ " .. d.Price)
		end
		local function buy(key, room)
			Net.get("Interact"):FireServer("ShopBuy", { key = key, room = room })
		end
		for i, key in Config.SHOP_ORDER do
			local d = Config.SHOP[key]
			local c = card(body, i + 1, key == "SuperSoldiers" and not (state.passes and state.passes.SuperSoldiers))
			text({ Parent = c, Text = d.Display .. "   " .. price(d), TextSize = 18, FontFace = F_BOLD, ZIndex = 12 })
			text({ Parent = c, Text = d.Desc, TextColor3 = SUB, ZIndex = 12 })
			local label = state.free and "Get it free" or ("Buy  R$ " .. d.Price)
			if key == "SuperSoldiers" then
				if state.passes and state.passes.SuperSoldiers then
					text({ Parent = c, Text = "Unlocked! Pick Super soldier in the Eggs tab (colony level " .. Config.CASTES.SuperSoldier.Level .. ").", TextColor3 = GOOD, ZIndex = 12 })
				else
					button({ Parent = c, Text = label, Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
						buy(key)
					end)
				end
			elseif key == "OrderRoom" then
				if state.project and state.projectOrdered then
					text({ Parent = c, Text = string.format("Digging your %s: %d%% done.%s", Config.CHAMBERS[state.project.type].Display, math.floor(state.project.progress * 100), (state.orderQueue or 0) > 0 and (" " .. state.orderQueue .. " more ordered.") or ""), TextColor3 = GOOD, ZIndex = 12 })
				end
				local counts = {}
				for _, ch in state.chambers do
					counts[ch.type] = (counts[ch.type] or 0) + 1
				end
				local grid = new("Frame", { Parent = c, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, ZIndex = 12 }, {
					new("UIGridLayout", { CellSize = UDim2.new(0.5, -6, 0, 44), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
				})
				for j, room in Config.SHOP_ROOMS do
					local rd = Config.CHAMBERS[room]
					local full = (counts[room] or 0) >= rd.Max
					local b = button({ Parent = grid, LayoutOrder = j, Text = string.format("%s  %d/%d", rd.Display, counts[room] or 0, rd.Max), TextSize = 14, ZIndex = 13 }, function()
						if not full then
							buy(key, room)
						end
					end)
					if full then
						b.TextTransparency = 0.5
						b.AutoButtonColor = false
					end
				end
			elseif key == "HelperQueen" then
				text({ Parent = c, Text = string.format("Helper queens: %d / %d", state.helperQueens or 0, Config.FLIGHT.MaxHelperQueens), TextColor3 = SUB, ZIndex = 12 })
				button({ Parent = c, Text = label, Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
					buy(key)
				end)
			elseif key == "EggBoost" then
				local left = boostEnd - os.clock()
				if left > 0 then
					text({ Parent = c, Text = string.format("Active: %d:%02d left. Buying again adds 10 more minutes.", math.floor(left / 60), math.floor(left % 60)), TextColor3 = GOOD, ZIndex = 12 })
				end
				button({ Parent = c, Text = label, Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
					buy(key)
				end)
			end
		end
	elseif colonyTab == "Upgrades" then
		text({ Parent = body, LayoutOrder = 1, Text = state.level >= 3 and "Spend food to make your colony stronger:" or "Upgrades unlock at colony level 3 (12 ants).", TextColor3 = state.level >= 3 and SUB or WARN, ZIndex = 11 })
		local order = 2
		for _, group in Config.UPGRADE_GROUPS do
			text({ Parent = body, LayoutOrder = order, Text = group == "Queen" and "YOUR QUEEN" or group == "Ants" and "YOUR ANTS" or "YOUR COLONY", TextSize = 13, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 11 })
			order += 1
			for _, key in Config.UPGRADE_ORDER do
				local d = Config.UPGRADES[key]
				if d.Group ~= group then
					continue
				end
			local lvl = state.upgrades[key] or 0
			local cost = d.Costs[lvl + 1]
			local c = card(body, order)
			order += 1
			text({ Parent = c, Text = string.format("%s   %d / %d", d.Display, lvl, #d.Costs), TextSize = 18, FontFace = F_BOLD, ZIndex = 12 })
			text({ Parent = c, Text = d.Desc, TextColor3 = SUB, ZIndex = 12 })
			if cost then
				button({ Parent = c, Text = "Buy: " .. cost .. " food", Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
					Net.get("Interact"):FireServer("Upgrade", key)
				end)
			else
				text({ Parent = c, Text = "Maxed out", TextColor3 = GOOD, ZIndex = 12 })
			end
			end
		end
	elseif colonyTab == "Settings" then
		local function row(parent: Instance)
			return new("Frame", { Parent = parent, Size = UDim2.new(1, 0, 0, 48), BackgroundTransparency = 1, ZIndex = 12 }, {
				new("UIListLayout", { Padding = UDim.new(0, 8), FillDirection = Enum.FillDirection.Horizontal, VerticalAlignment = Enum.VerticalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
			})
		end
		local function stepper(parent: Instance, value: string, minus: () -> (), plus: () -> ())
			local r = row(parent)
			button({ Parent = r, LayoutOrder = 1, Text = "-", TextSize = 22, Size = UDim2.fromOffset(56, 44), ZIndex = 12 }, function()
				minus()
				renderColonyTab()
			end)
			text({ Parent = r, LayoutOrder = 2, Text = value, TextSize = 18, FontFace = F_BOLD, Size = UDim2.fromOffset(80, 44), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 12 })
			button({ Parent = r, LayoutOrder = 3, Text = "+", TextSize = 22, Size = UDim2.fromOffset(56, 44), ZIndex = 12 }, function()
				plus()
				renderColonyTab()
			end)
		end
		local g = card(body, 1)
		text({ Parent = g, Text = "GRAPHICS", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = g, Text = "Low is smoothest on phones and older computers (fewer animated ants, no grass sway, lighter rain, no shadows). High looks best.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		local gr = row(g)
		for i, level in { "Low", "Medium", "High" } do
			local b = button({ Parent = gr, LayoutOrder = i, Text = level, Size = UDim2.new(1 / 3, -6, 0, 44), ZIndex = 12 }, function()
				Settings.set("graphics", level)
				renderColonyTab()
			end)
			if Settings.graphics == level then
				b.BackgroundColor3 = GREEN
			end
		end
		local cs = card(body, 2)
		text({ Parent = cs, Text = "CAMERA SPEED", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = cs, Text = "How fast the camera turns when you drag, move the mouse or use the stick.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		stepper(cs, math.floor(Settings.camSens * 100 + 0.5) .. "%", function()
			Settings.set("camSens", Settings.camSens - 0.1)
		end, function()
			Settings.set("camSens", Settings.camSens + 0.1)
		end)
		local vs = card(body, 3)
		text({ Parent = vs, Text = "SOUND VOLUME", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		text({ Parent = vs, Text = "Birds, digging, rain, thunder and discovery sounds.", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
		stepper(vs, math.floor(Settings.volume * 100 + 0.5) .. "%", function()
			Settings.set("volume", Settings.volume - 0.1)
		end, function()
			Settings.set("volume", Settings.volume + 0.1)
		end)
		local ts = card(body, 4)
		text({ Parent = ts, Text = "TUTORIAL", TextSize = 12, FontFace = F_BOLD, TextColor3 = AMBER, ZIndex = 12 })
		if state.tutorial then
			text({ Parent = ts, Text = string.format("You are on step %d of %d.", state.tutorial.step, state.tutorial.count), TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
			button({ Parent = ts, Text = "Skip tutorial", Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("Tutorial", "skip")
			end)
		else
			text({ Parent = ts, Text = "Play the 10-step guide again. Steps you already did finish by themselves (rewards are only given once).", TextColor3 = SUB, TextSize = 14, ZIndex = 12 })
			button({ Parent = ts, Text = "Start tutorial", Size = UDim2.fromOffset(170, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("Tutorial", "restart")
				closePanels()
			end)
		end
	end
end

local function renderChamberPicker()
	local body = refs.chamberBody
	clear(body)
	text({ Parent = body, LayoutOrder = 0, Text = "What should this room be? Each room type helps your colony in a different way.", TextColor3 = SUB, ZIndex = 11 })
	local counts = {}
	for _, ch in (state and state.chambers or {}) do
		counts[ch.type] = (counts[ch.type] or 0) + 1
	end
	for i, key in Config.CHAMBER_ORDER do
		local d = Config.CHAMBERS[key]
		local have = counts[key] or 0
		local full = have >= d.Max
		local c = card(body, i, key == "Queen" and have == 0)
		text({ Parent = c, Text = string.format("%s   %d / %d", d.Display, have, d.Max), TextSize = 18, FontFace = F_BOLD, ZIndex = 12 })
		text({ Parent = c, Text = d.Desc, TextColor3 = SUB, ZIndex = 12 })
		if full then
			text({ Parent = c, Text = "You have the most allowed.", TextColor3 = WARN, ZIndex = 12 })
		else
			button({ Parent = c, Text = "Make " .. d.Display, Size = UDim2.fromOffset(210, 44), ZIndex = 12 }, function()
				Net.get("Interact"):FireServer("Designate", key)
				closePanels()
			end)
		end
	end
end

-- ---------------------------------------------------------------- species picker
local previews = {} -- [species] = ViewportFrame (built once)

local function speciesPreview(key: string)
	local d = Config.SPECIES[key]
	local vp = new("ViewportFrame", {
		Size = UDim2.fromOffset(110, 110),
		BackgroundColor3 = Color3.fromRGB(58, 74, 44),
		Ambient = Color3.fromRGB(150, 140, 130),
		LightColor = Color3.fromRGB(255, 244, 226),
		LightDirection = Vector3.new(-0.4, -1, -0.3),
		ZIndex = 12,
	}, { corner(10) })
	local ok, model = pcall(AntRig.build, { caste = "Worker", scale = 1, colors = d, shape = d.Shape })
	if ok and model then
		model.Parent = vp
		local cam = Instance.new("Camera")
		cam.FieldOfView = 40
		cam.CFrame = CFrame.lookAt(Vector3.new(9, 5.5, -11), Vector3.new(0, -0.2, -1.6))
		cam.Parent = vp
		vp.CurrentCamera = cam
	end
	return vp
end

local function renderSpeciesPicker()
	local body = refs.speciesBody
	for _, c in body:GetChildren() do
		if not c:IsA("UIListLayout") then
			c.Parent = nil
		end
	end
	local mine = state and state.speciesKey or "Garden"
	text({ Parent = body, LayoutOrder = 0, Text = "Pick the ant you want to be. Each species is good at different things. Your rooms and ants stay: they just turn into the new species. You can change it any time in Tab > Colony.", TextColor3 = SUB, ZIndex = 11 })
	for i, key in Config.SPECIES_ORDER do
		local d = Config.SPECIES[key]
		local isMine = key == mine
		local c = card(body, i, isMine)
		local top = new("Frame", { Parent = c, LayoutOrder = 1, Size = UDim2.new(1, 0, 0, 110), BackgroundTransparency = 1, ZIndex = 12 })
		previews[key] = previews[key] or speciesPreview(key)
		previews[key].Parent = top
		local info = new("Frame", { Parent = top, Position = UDim2.fromOffset(122, 0), Size = UDim2.new(1, -122, 1, 0), BackgroundTransparency = 1, ZIndex = 12 }, { list(2) })
		text({ Parent = info, LayoutOrder = 1, Text = d.Display .. (isMine and "   (your colony)" or ""), TextSize = 19, FontFace = F_BOLD, TextColor3 = isMine and AMBER or TEXT, ZIndex = 12 })
		text({ Parent = info, LayoutOrder = 2, Text = d.Latin or "", TextSize = 12, TextColor3 = SUB, ZIndex = 12 })
		text({ Parent = info, LayoutOrder = 3, Text = d.Fact, TextSize = 14, TextColor3 = SUB, ZIndex = 12 })
		local stats = new("Frame", { Parent = c, LayoutOrder = 2, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, ZIndex = 12 }, {
			new("UIGridLayout", { CellSize = UDim2.new(0.5, -6, 0, 20), CellPadding = UDim2.fromOffset(8, 4), SortOrder = Enum.SortOrder.LayoutOrder }),
		})
		for j, st in Config.SPECIES_STATS do
			local v = d[st[1]] or 1
			local cell = new("Frame", { Parent = stats, LayoutOrder = j, BackgroundTransparency = 1, ZIndex = 12 })
			text({ Parent = cell, Text = st[2], TextSize = 13, Size = UDim2.new(0.48, 0, 1, 0), AutomaticSize = Enum.AutomaticSize.None, TextWrapped = false, ZIndex = 12 })
			local back = new("Frame", { Parent = cell, Position = UDim2.new(0.5, 0, 0.5, -4), Size = UDim2.new(0.5, 0, 0, 8), BackgroundColor3 = Color3.fromRGB(60, 50, 40), ZIndex = 12 }, { corner(4) })
			local fill = math.clamp((v - 0.55) / 1.15, 0.06, 1)
			new("Frame", { Parent = back, Size = UDim2.fromScale(fill, 1), BackgroundColor3 = v > 1.05 and GOOD or (v < 0.95 and WARN or AMBER), ZIndex = 13 }, { corner(4) })
		end
		button({ Parent = c, LayoutOrder = 3, Text = isMine and "Keep playing" or ("Play as " .. d.Display), Size = UDim2.new(1, 0, 0, 44), ZIndex = 12 }, function()
			if not isMine then
				Net.get("Interact"):FireServer("SetSpecies", key)
				if state then
					state.speciesKey = key
				end
			end
			closePanels()
		end)
	end
end

-- ---------------------------------------------------------------- map
local MAP_SIZE = 380
local function worldToMap(p: Vector3): UDim2
	local half = Config.WORLD.HalfSize
	local x = (p.X + half) / (half * 2)
	local y = (p.Z + half) / (half * 2)
	return UDim2.fromScale(math.clamp(x, 0, 1), math.clamp(y, 0, 1))
end

local function dot(parent: Instance, pos: UDim2, size: number, color: Color3, round: boolean?, label: string?)
	local f = new("Frame", {
		Parent = parent,
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = pos,
		Size = UDim2.fromOffset(size, size),
		BackgroundColor3 = color,
		BorderSizePixel = 0,
		ZIndex = 13,
	}, { corner(round and size or 2) })
	if label then
		text({ Parent = f, Text = label, TextSize = 12, FontFace = F_BOLD, Position = UDim2.fromOffset(size + 3, -4), Size = UDim2.fromOffset(120, 14), AutomaticSize = Enum.AutomaticSize.None, TextWrapped = false, ZIndex = 14, TextStrokeTransparency = 0.5 })
	end
	return f
end

local function renderMap()
	local canvas = refs.mapCanvas
	for _, c in canvas:GetChildren() do
		if not c:IsA("UICorner") and not c:IsA("UIStroke") then
			c:Destroy()
		end
	end
	local half = Config.WORLD.HalfSize
	if world then
		for _, plot in world.plots do
			local mine = plot.userId == player.UserId
			local r = world.radius / (half * 2)
			new("Frame", {
				Parent = canvas,
				AnchorPoint = Vector2.new(0.5, 0.5),
				Position = worldToMap(Vector3.new(plot.x, 0, plot.z)),
				Size = UDim2.fromScale(r * 2, r * 2),
				BackgroundColor3 = mine and Color3.fromRGB(255, 184, 76) or Color3.fromRGB(140, 150, 160),
				BackgroundTransparency = mine and 0.75 or 0.85,
				ZIndex = 12,
			}, { corner(1000), new("UIStroke", { Color = mine and AMBER or Color3.fromRGB(180, 190, 200), Transparency = 0.4 }) })
			if plot.owner then
				text({ Parent = canvas, Text = mine and "Your land" or (plot.owner .. "'s colony"), TextSize = 12, FontFace = F_BOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = worldToMap(Vector3.new(plot.x, 0, plot.z - world.radius * 0.8)), Size = UDim2.fromOffset(140, 14), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 13, TextStrokeTransparency = 0.5 })
			end
		end
	end
	-- forest regions: discovered ones in colour with their name, the others unknown
	local F = Config.FOREST
	local known = {}
	for _, n in (state and state.regions) or {} do
		known[n] = true
	end
	for _, name in F.RegionOrder do
		local reg = F.Regions[name]
		for i, rc in reg.Rects do
			local p1 = worldToMap(Vector3.new(rc[1], 0, rc[2]))
			local p2 = worldToMap(Vector3.new(rc[3], 0, rc[4]))
			new("Frame", {
				Parent = canvas,
				Position = p1,
				Size = UDim2.fromScale(p2.X.Scale - p1.X.Scale, p2.Y.Scale - p1.Y.Scale),
				BackgroundColor3 = known[name] and reg.Color or Color3.fromRGB(30, 36, 28),
				BackgroundTransparency = known[name] and 0.45 or 0.1,
				BorderSizePixel = 0,
				ZIndex = 11,
			})
			if i == 1 then
				text({
					Parent = canvas,
					Text = known[name] and string.upper(reg.Display) or "???",
					TextSize = 11,
					FontFace = F_BOLD,
					TextColor3 = known[name] and TEXT or SUB,
					AnchorPoint = Vector2.new(0.5, 0),
					Position = UDim2.fromScale((p1.X.Scale + p2.X.Scale) / 2, p1.Y.Scale + 0.012),
					Size = UDim2.fromOffset(120, 14),
					AutomaticSize = Enum.AutomaticSize.None,
					TextXAlignment = Enum.TextXAlignment.Center,
					ZIndex = 13,
					TextStrokeTransparency = 0.4,
				})
			end
		end
	end
	-- the stream, the pond, the giant trees and logs
	for i = 1, #F.Stream - 1 do
		local a, b = F.Stream[i], F.Stream[i + 1]
		for t = 0, 1, 0.12 do
			dot(canvas, worldToMap(Vector3.new(a[1] + (b[1] - a[1]) * t, 0, a[2] + (b[2] - a[2]) * t)), 5, Color3.fromRGB(90, 160, 210), true)
		end
	end
	new("Frame", { Parent = canvas, AnchorPoint = Vector2.new(0.5, 0.5), Position = worldToMap(Vector3.new(F.Pond[1], 0, F.Pond[2])), Size = UDim2.fromScale(F.Pond[3] / half, F.Pond[3] / half), BackgroundColor3 = Color3.fromRGB(80, 150, 200), BackgroundTransparency = 0.2, ZIndex = 12 }, { corner(1000) })
	for i, t in F.Trees do
		new("Frame", { Parent = canvas, AnchorPoint = Vector2.new(0.5, 0.5), Position = worldToMap(Vector3.new(t[1], 0, t[2])), Size = UDim2.fromScale(t[3] / half, t[3] / half), BackgroundColor3 = Color3.fromRGB(70, 52, 36), BackgroundTransparency = 0.15, ZIndex = 12 }, { corner(1000) })
		if i == 1 then
			text({ Parent = canvas, Text = "MOTHER OAK", TextSize = 10, FontFace = F_BOLD, TextColor3 = AMBER, AnchorPoint = Vector2.new(0.5, 0.5), Position = worldToMap(Vector3.new(t[1], 0, t[2] + t[3] + 60)), Size = UDim2.fromOffset(90, 12), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 13, TextStrokeTransparency = 0.4 })
		end
	end
	for _, l in F.Logs do
		for t = 0, 1, 0.1 do
			dot(canvas, worldToMap(Vector3.new(l[1] + (l[3] - l[1]) * t, 0, l[2] + (l[4] - l[2]) * t)), math.max(4, l[5] / half * 190), Color3.fromRGB(110, 80, 52), true)
		end
	end
	if state then
		for _, f in state.knownFood do
			dot(canvas, worldToMap(f.pos), 8, FOOD_COLORS[f.kind] or AMBER, true)
		end
		for _, ch in state.chambers do
			dot(canvas, worldToMap(ch.pos), 6, Color3.fromRGB(200, 150, 90), false)
		end
		for _, e in state.entrances do
			dot(canvas, worldToMap(e), 9, Color3.fromRGB(70, 50, 30), true, "Nest")
		end
		if state.joinQueen then
			dot(canvas, worldToMap(state.joinQueen), 10, Color3.fromRGB(255, 230, 120), true, "Young queen")
		end
	end
	local rivals = (state and state.rivals) or (world and world.rivals) or {}
	for _, r in rivals do
		local color = r.ally and Color3.fromRGB(110, 220, 120) or (r.species == "Fire" and Color3.fromRGB(220, 70, 40) or Color3.fromRGB(30, 28, 34))
		dot(canvas, worldToMap(Vector3.new(r.x, 0, r.z)), 11, color, true, r.name .. (r.ally and " ALLY" or "") .. " (" .. r.pop .. ")")
	end
	for _, p in Players:GetPlayers() do
		local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
		if root then
			local me = p == player
			local m = new("TextLabel", {
				Parent = canvas,
				AnchorPoint = Vector2.new(0.5, 0.5),
				Position = worldToMap(root.Position),
				Size = UDim2.fromOffset(18, 18),
				BackgroundTransparency = 1,
				Text = "^",
				TextSize = 22,
				FontFace = F_BOLD,
				TextColor3 = me and Color3.fromRGB(255, 230, 120) or Color3.fromRGB(150, 200, 255),
				TextStrokeTransparency = 0.3,
				Rotation = -math.deg(math.atan2(-root.CFrame.LookVector.X, -root.CFrame.LookVector.Z)),
				ZIndex = 15,
			})
			if not me then
				m.Text = "o"
			end
		end
	end
end

local function buildPanels()
	local cp, cb = panel("ColonyPanel", "Your Colony", 640, 520)
	refs.colonyPanel, refs.colonyBody = cp, cb
	local chp, chb = panel("ChamberPanel", "Make a Chamber", 600, 540)
	refs.chamberPanel, refs.chamberBody = chp, chb
	local sp, sb = panel("SpeciesPanel", "Choose your ant species", 720, 640)
	refs.speciesPanel, refs.speciesBody = sp, sb
	local mp, mb = panel("MapPanel", "Forest Map", 440, 520)
	refs.mapPanel = mp
	refs.mapCanvas = new("Frame", {
		Parent = mb,
		LayoutOrder = 1,
		Size = UDim2.fromOffset(MAP_SIZE, MAP_SIZE),
		BackgroundColor3 = Color3.fromRGB(62, 92, 46),
		ZIndex = 12,
	}, { corner(8), stroke(0.5), new("UIAspectRatioConstraint", { AspectRatio = 1 }) })
	text({ Parent = mb, LayoutOrder = 2, Text = "^ you   o other queens   brown dots: your nest   red/black dots: rival ant colonies   green: your allies   small squares: chambers   round dots: food your ants found", TextSize = 13, TextColor3 = SUB, ZIndex = 12 })
end

local function open(name: string)
	closePanels()
	openPanel = name
	Cam.setMenuOpen(true)
	if UI.onMenuOpened then
		UI.onMenuOpened()
	end
	if name == "Colony" then
		renderColonyTab()
		refs.colonyPanel.Visible = true
	elseif name == "Chamber" then
		renderChamberPicker()
		refs.chamberPanel.Visible = true
	elseif name == "Map" then
		renderMap()
		refs.mapPanel.Visible = true
	elseif name == "Species" then
		renderSpeciesPicker()
		refs.speciesPanel.Visible = true
	end
end

function UI.openSpecies()
	open("Species")
end

function UI.toggleColony()
	if openPanel == "Colony" then
		closePanels()
	else
		open("Colony")
	end
end

function UI.toggleMap()
	if openPanel == "Map" then
		closePanels()
	else
		open("Map")
	end
end

function UI.openChamberPicker()
	open("Chamber")
end

-- ---------------------------------------------------------------- touch buttons
local function buildTouch()
	local holder = new("Frame", {
		Parent = gui,
		Name = "TouchButtons",
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.new(1, -16, 1, -170),
		Size = UDim2.fromOffset(280, 230),
		BackgroundTransparency = 1,
		Visible = false,
	})
	refs.touch = holder
	local function round(name: string, label: string, size: number, pos: UDim2)
		return new("TextButton", {
			Parent = holder,
			Name = name,
			Text = label,
			Size = UDim2.fromOffset(size, size),
			AnchorPoint = Vector2.new(0.5, 0.5),
			Position = pos,
			BackgroundColor3 = BG2,
			BackgroundTransparency = 0.15,
			TextColor3 = TEXT,
			FontFace = F_BOLD,
			TextSize = size > 90 and 22 or 15,
			AutoButtonColor = true,
		}, { corner(size), stroke(0.4) })
	end
	refs.digBtn = round("Dig", "DIG", 104, UDim2.new(1, -56, 1, -56))
	refs.useBtn = round("Use", "E", 72, UDim2.new(1, -170, 1, -40))
	refs.sizeBtn = round("Size", "TUNNEL", 64, UDim2.new(1, -150, 1, -130))
	refs.runBtn = round("Run", "RUN", 64, UDim2.new(1, -56, 1, -170))
	refs.eggBtn = round("Egg", "EGG", 60, UDim2.new(1, -205, 1, -112))
	refs.fillBtn = round("Fill", "FILL", 60, UDim2.new(1, -230, 1, -40))
	refs.undoBtn = round("Undo", "UNDO", 60, UDim2.new(1, -235, 1, -180))
	local side = new("Frame", {
		Parent = gui,
		Name = "TouchMenu",
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -12, 0.45, 0),
		Size = UDim2.fromOffset(64, 140),
		BackgroundTransparency = 1,
		Visible = false,
	}, { list(10) })
	refs.touchMenu = side
	refs.colonyBtn = button({ Parent = side, Text = "COLONY", TextSize = 12, Size = UDim2.fromOffset(64, 56), LayoutOrder = 1 })
	refs.mapBtn = button({ Parent = side, Text = "MAP", TextSize = 12, Size = UDim2.fromOffset(64, 56), LayoutOrder = 2 })

	-- route touch buttons through the same input actions as keys
	-- (bindings only exist while the player is on touch, so keys never misfire)
	local ctx = ReplicatedStorage:WaitForChild("Inputs"):WaitForChild("PlayContext")
	local pairsList = {
		{ "Dig", refs.digBtn },
		{ "Interact", refs.useBtn },
		{ "DigSize", refs.sizeBtn },
		{ "Sprint", refs.runBtn },
		{ "Colony", refs.colonyBtn },
		{ "Map", refs.mapBtn },
		{ "EggType", refs.eggBtn },
		{ "Fill", refs.fillBtn },
		{ "Undo", refs.undoBtn },
	}
	local function setTouchBindings(on: boolean)
		for _, pr in pairsList do
			local a = ctx:FindFirstChild(pr[1])
			if a then
				local existing = a:FindFirstChild("TouchButton")
				if on and not existing then
					local b = Instance.new("InputBinding")
					b.Name = "TouchButton"
					b.UIButton = pr[2]
					b.Parent = a
				elseif not on and existing then
					existing:Destroy()
				end
			end
		end
	end

	local function applyDevice()
		local touch = UI.isTouch()
		holder.Visible = touch
		side.Visible = touch
		refs.help.Visible = not touch
		setTouchBindings(touch)
		UI.applyLayout()
	end
	UserInputService:GetPropertyChangedSignal("PreferredInput"):Connect(applyDevice)
	applyDevice()
end

-- ---------------------------------------------------------------- young queen Yes / No box
local function buildJoinAsk()
	local box = new("Frame", {
		Parent = gui,
		Name = "JoinAsk",
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0.22, 0),
		Size = UDim2.fromOffset(380, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = BG,
		BackgroundTransparency = 0.05,
		Visible = false,
		ZIndex = 40,
	}, { corner(14), new("UIStroke", { Color = AMBER, Thickness = 2, Transparency = 0.2 }), pad(16), list(10) })
	text({ Parent = box, LayoutOrder = 1, Text = "A YOUNG QUEEN WANTS TO JOIN!", TextSize = 18, FontFace = F_BOLD, TextColor3 = AMBER, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 41 })
	text({ Parent = box, LayoutOrder = 2, Text = "She landed by your nest. Let her in? She will walk into your Queen Chamber and lay eggs with you.", TextColor3 = TEXT, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 41 })
	refs.joinLeft = text({ Parent = box, LayoutOrder = 3, Text = "", TextSize = 13, TextColor3 = SUB, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 41 })
	local row = new("Frame", { Parent = box, LayoutOrder = 4, Size = UDim2.new(1, 0, 0, 52), BackgroundTransparency = 1, ZIndex = 41 }, {
		new("UIListLayout", { Padding = UDim.new(0, 14), FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local function answer(yes: boolean)
		joinAnswered = true
		box.Visible = false
		Net.get("Interact"):FireServer("QueenAnswer", yes)
	end
	button({ Parent = row, LayoutOrder = 1, Text = "Yes, let her in", Size = UDim2.fromOffset(160, 52), BackgroundColor3 = Color3.fromRGB(46, 110, 52), TextSize = 18, ZIndex = 42 }, function()
		answer(true)
	end)
	button({ Parent = row, LayoutOrder = 2, Text = "No", Size = UDim2.fromOffset(110, 52), BackgroundColor3 = Color3.fromRGB(120, 46, 40), TextSize = 18, ZIndex = 42 }, function()
		answer(false)
	end)
	refs.joinAsk = box
end

local function refreshJoinAsk()
	if not refs.joinAsk then
		return
	end
	local left = joinEnd - os.clock()
	local show = state ~= nil and state.joinQueen ~= nil and left > 0 and not joinAnswered
	refs.joinAsk.Visible = show
	if show then
		refs.joinLeft.Text = string.format("She waits %d more seconds.", math.floor(left))
	end
end

-- ---------------------------------------------------------------- layout
-- keeps the colony card, goal banner and toasts from overlapping on any screen
function UI.applyLayout()
	if not gui or not refs.card then
		return
	end
	local vp = workspace.CurrentCamera.ViewportSize
	local narrow = vp.X < 1000 or UI.isTouch()
	local cardW = narrow and 230 or 290
	refs.card.Size = UDim2.fromOffset(cardW, 0)
	local goal = gui:FindFirstChild("Goal")
	local toastW = math.clamp(vp.X * 0.3, 240, 330)
	refs.toasts.Size = UDim2.fromOffset(toastW, 0)
	local left = cardW + 24
	local middle = vp.X - left - toastW - 24
	refs.help.Visible = not UI.isTouch()
	refs.toasts.AnchorPoint = Vector2.new(1, 0)
	if middle >= 300 then
		-- room between the card and the toasts
		local w = math.min(520, middle)
		goal.Position = UDim2.fromOffset(left + (middle - w) / 2, 12)
		goal.Size = UDim2.fromOffset(w, 0)
		refs.toasts.Position = UDim2.new(1, -12, 0, 12)
	elseif vp.X - left - 12 >= 300 then
		-- goal beside the card, toasts drop below it
		local w = math.min(520, vp.X - left - 12)
		goal.Position = UDim2.fromOffset(left, 12)
		goal.Size = UDim2.fromOffset(w, 0)
		refs.toasts.Position = UDim2.new(1, -12, 0, 12 + goal.AbsoluteSize.Y + 10)
	else
		-- very narrow (phone held upright): goal under the card, toasts above
		-- the bottom prompts so they never cover the colony card; the
		-- tutorial already shows the keys it needs, so the key list hides
		if refs.tutBox and refs.tutBox.Visible then
			refs.help.Visible = false
		end
		goal.Position = UDim2.fromOffset(12, 12 + refs.card.AbsoluteSize.Y + 8)
		goal.Size = UDim2.fromOffset(cardW, 0)
		refs.toasts.AnchorPoint = Vector2.new(0.5, 1)
		refs.toasts.Size = UDim2.fromOffset(math.min(330, vp.X - 24), 0)
		refs.toasts.Position = UDim2.new(0.5, 0, 1, -96)
	end
end

-- ---------------------------------------------------------------- start
function UI.start(deps)
	Config, Net, Cam = deps.Config, deps.Net, deps.Cam
	pcall(function()
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList, false)
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false)
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
	end)
	gui = new("ScreenGui", {
		Name = "EmpireHUD",
		ResetOnSpawn = false,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets,
		Parent = player:WaitForChild("PlayerGui"),
	})
	buildHUD()
	buildPanels()
	buildTouch()
	buildJoinAsk()
	UI.setDigSize(1)
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(UI.applyLayout)
	task.defer(UI.applyLayout)

	Net.get("ColonyState").OnClientEvent:Connect(function(s)
		state = s
		Settings.load(s.settings, Net)
		boostEnd = os.clock() + (s.boostLeft or 0)
		if s.joinLeft then
			joinEnd = os.clock() + s.joinLeft
		else
			joinAnswered = false -- ready for the next young queen
			joinEnd = 0
		end
		refreshHUD()
		if openPanel == "Colony" then
			renderColonyTab()
		end
		if not pickedSpecies then
			-- pick your ant species when the game starts
			pickedSpecies = true
			task.defer(open, "Species")
		end
	end)
	Net.get("WorldInfo").OnClientEvent:Connect(function(w)
		world = w
	end)
	Net.get("Toast").OnClientEvent:Connect(function(msg, kind)
		if typeof(msg) == "string" then
			UI.toast(msg, kind)
		end
	end)

	-- live bits: prompt, health, map
	task.spawn(function()
		while true do
			task.wait(0.2)
			local ok, err = pcall(function()
				UI.applyLayout()
				refreshPrompt(deps.getContext())
				refreshJoinAsk()
				local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
				if hum then
					refs.healthBar.Size = UDim2.fromScale(math.clamp(hum.Health / math.max(1, hum.MaxHealth), 0, 1), 1)
					refs.health.Text = string.format("Queen health %d / %d", math.floor(hum.Health), hum.MaxHealth)
				end
				local wk = workspace:GetAttribute("Weather") or "Clear"
				local wd = Config.WEATHER[wk]
				if wd then
					local wl = math.max(0, (workspace:GetAttribute("WeatherEnds") or 0) - workspace:GetServerTimeNow())
					refs.weather.Text = string.format("Weather: %s%s", wd.Display, wk ~= "Clear" and string.format(" (%d:%02d)", math.floor(wl / 60), math.floor(wl % 60)) or "")
				end
				local left = boostEnd - os.clock()
				refs.boost.Visible = left > 0
				if left > 0 then
					refs.boost.Text = string.format("EGG BOOST  %d:%02d left (brood grows 2x)", math.floor(left / 60), math.floor(left % 60))
				end
				if openPanel == "Map" then
					renderMap()
				end
			end)
			if not ok then
				warn("[EmpireUI] ", err)
			end
		end
	end)
	Net.get("Interact"):FireServer("RequestState")
end

return UI
