-- StoreUI: the premium Robux shop, the inventory and the VIP page, plus the
-- SHOP / ITEMS / VIP buttons and boost timers on the HUD.
-- Everything here only shows and asks; the server checks and grants.
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TextChatService = game:GetService("TextChatService")

local shared = ReplicatedStorage:WaitForChild("Empire")
local Store = require(shared:WaitForChild("Store"))
local AntRig = require(shared:WaitForChild("AntRig"))

local StoreUI = {}
local player = Players.LocalPlayer
local Config, Net, Cam, UI

local gui: ScreenGui
local refs = {}
local state = nil -- latest colony state (has .store)
local openWin = nil -- "Shop" | "Inventory" | "VIP" | nil
local category = "Featured"
local selected = nil -- item key shown in the detail pane
local invTab = "Queen"
local preview = { model = nil, yaw = 0, dragging = false, lastX = 0 }
local seenOwn = nil -- owned keys we already celebrated
local lastBoost = { food = 0, build = 0 }
local foodSamples = {} -- { t, food, born, kills } for premium stats

-- ---------------------------------------------------------------- palette
local FOREST = Color3.fromRGB(14, 34, 22)
local FOREST2 = Color3.fromRGB(22, 52, 32)
local FOREST3 = Color3.fromRGB(32, 72, 44)
local GOLD = Color3.fromRGB(255, 200, 70)
local GOLD2 = Color3.fromRGB(214, 150, 40)
local TEXT = Color3.fromRGB(248, 242, 226)
local SUB = Color3.fromRGB(190, 210, 190)
local GOOD = Color3.fromRGB(120, 230, 120)
local RED = Color3.fromRGB(230, 70, 70)
local F_REG = Font.fromEnum(Enum.Font.BuilderSans)
local F_BOLD = Font.fromEnum(Enum.Font.BuilderSansBold)
local F_HEAVY = Font.fromEnum(Enum.Font.FredokaOne)

local BADGE_COLOR = {
	LIMITED = Color3.fromRGB(80, 170, 255), NEW = Color3.fromRGB(90, 210, 110), BEST = Color3.fromRGB(255, 120, 60),
	HOT = Color3.fromRGB(240, 70, 60), RARE = Color3.fromRGB(170, 100, 255), VIP = GOLD, POPULAR = Color3.fromRGB(255, 150, 200),
}

-- ---------------------------------------------------------------- tiny builders
local function new(class: string, props, children)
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
local function stroke(color: Color3?, t: number?, th: number?)
	return new("UIStroke", { Color = color or GOLD, Transparency = t or 0.2, Thickness = th or 2, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end
local function pad(p: number)
	return new("UIPadding", { PaddingLeft = UDim.new(0, p), PaddingRight = UDim.new(0, p), PaddingTop = UDim.new(0, p), PaddingBottom = UDim.new(0, p) })
end
local function vlist(spacing: number, align)
	return new("UIListLayout", { Padding = UDim.new(0, spacing), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = align or Enum.HorizontalAlignment.Left })
end
local function label(props)
	local base = { BackgroundTransparency = 1, TextColor3 = TEXT, FontFace = F_REG, TextSize = 15, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Left, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y }
	for k, v in props do
		base[k] = v
	end
	return new("TextLabel", base)
end
local function gradient(a: Color3, b: Color3, rot: number?)
	return new("UIGradient", { Color = ColorSequence.new(a, b), Rotation = rot or 90 })
end
local function btn(props, onClick)
	local base = { BackgroundColor3 = FOREST3, TextColor3 = TEXT, FontFace = F_BOLD, TextSize = 16, AutoButtonColor = true, Size = UDim2.fromOffset(140, 44) }
	for k, v in props do
		base[k] = v
	end
	local gold = props.Gold
	base.Gold = nil
	if gold then
		base.BackgroundColor3 = GOLD
		base.TextColor3 = Color3.fromRGB(50, 30, 6)
	end
	local b = new("TextButton", base, { corner(10), stroke(gold and Color3.fromRGB(255, 240, 170) or GOLD, gold and 0.1 or 0.55, 2) })
	if gold then
		gradient(Color3.fromRGB(255, 226, 120), GOLD2).Parent = b
	end
	if onClick then
		b.Activated:Connect(function()
			local s = b:FindFirstChildOfClass("UIScale") or new("UIScale", { Parent = b })
			s.Scale = 0.92
			TweenService:Create(s, TweenInfo.new(0.18, Enum.EasingStyle.Back), { Scale = 1 }):Play()
			onClick()
		end)
	end
	return b
end
local function clear(f: Instance)
	for _, c in f:GetChildren() do
		if not c:IsA("UIListLayout") and not c:IsA("UIGridLayout") and not c:IsA("UIPadding") then
			c:Destroy()
		end
	end
end

local function sound(kind: string)
	local ids = { buy = "rbxasset://sounds/electronicpingshort.wav", open = "rbxasset://sounds/switch.wav", unlock = "rbxasset://sounds/victory.wav" }
	local s = Instance.new("Sound")
	s.SoundId = ids[kind] or ids.open
	s.Volume = kind == "unlock" and 0.5 or 0.35
	s.Parent = SoundService
	s:Play()
	s.Ended:Once(function()
		s:Destroy()
	end)
	task.delay(4, function()
		if s.Parent then
			s:Destroy()
		end
	end)
end

-- ---------------------------------------------------------------- state helpers
local function S()
	return state and state.store
end
local function owns(key: string): boolean
	local s = S()
	return s ~= nil and table.find(s.own, key) ~= nil
end
local function isFree(): boolean
	local s = S()
	return s ~= nil and s.free == true
end
local function fmtTime(sec: number): string
	sec = math.max(0, math.floor(sec))
	if sec >= 3600 then
		return string.format("%dh %02dm", sec // 3600, (sec % 3600) // 60)
	end
	return string.format("%d:%02d", sec // 60, sec % 60)
end
local function priceText(d): string
	if isFree() then
		return "FREE"
	end
	return d.Price and ("R$ " .. d.Price) or ""
end

-- what color an item's icon uses
local function itemColor(d): (Color3, Color3)
	local look = d.Look and Store.LOOKS[d.Look]
	if look then
		return look.Body, look.Gaster
	end
	local k = d.Kind
	if k == "Deco" or k == "Entrance" then
		return Color3.fromRGB(110, 90, 60), GOLD
	elseif k == "Pass" then
		return Color3.fromRGB(60, 120, 220), GOLD
	elseif k == "Boost" or k == "EggBoost" then
		return Color3.fromRGB(240, 120, 40), GOLD
	elseif k == "Delivery" then
		return Color3.fromRGB(200, 70, 60), Color3.fromRGB(255, 200, 120)
	elseif k == "Recovery" then
		return Color3.fromRGB(60, 200, 120), TEXT
	end
	return FOREST3, GOLD
end

local GLYPH = {
	DoubleFood = "2x", DoubleBuild = "2x", FoodBoost = "2x", BuildBoost = "2x", SuperSoldiers = "S", VIPColony = "VIP", VIP = "VIP",
	ExtraQueen = "Q", VIPDecor = "VIP", PremiumStats = "%", FoodDelivery = "+150", Recovery = "+HP", EggBoost = "x2", OrderRoom = "R",
	HelperQueen = "Q", DecoSlots = "+10", LightThemes = "Aa", EggBundle = "O", VipCrown = "C",
}

-- the round icon on a card (skins show a little ant silhouette in its colors)
local function icon(parent: Instance, d, size: number)
	local a, b = itemColor(d)
	local holder = new("Frame", { Parent = parent, Size = UDim2.fromOffset(size, size), BackgroundColor3 = a }, { corner(size // 2), stroke(GOLD, 0.35, 2), gradient(a, b, 135) })
	if d.Look then
		-- three blobs = an ant from above
		for i, s in { 0.24, 0.2, 0.32 } do
			new("Frame", {
				Parent = holder,
				AnchorPoint = Vector2.new(0.5, 0.5),
				Position = UDim2.fromScale(0.5, 0.22 + (i - 1) * 0.25),
				Size = UDim2.fromScale(s, s * (i == 3 and 1.25 or 1)),
				BackgroundColor3 = i == 3 and b or a:Lerp(Color3.new(0, 0, 0), 0.25),
			}, { corner(size), stroke(Color3.new(1, 1, 1), 0.6, 1) })
		end
	else
		label({ Parent = holder, Size = UDim2.fromScale(1, 1), AutomaticSize = Enum.AutomaticSize.None, Text = GLYPH[d.Key] or string.upper(d.Name:sub(1, 1)), TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Center, FontFace = F_HEAVY, TextSize = size * 0.36, TextColor3 = TEXT, TextStrokeTransparency = 0.4 })
	end
	return holder
end

local function badge(parent: Instance, text: string, color: Color3)
	local b = label({
		Parent = parent,
		Text = text,
		AutomaticSize = Enum.AutomaticSize.XY,
		Size = UDim2.fromOffset(0, 0),
		Position = UDim2.fromOffset(6, 6),
		BackgroundTransparency = 0,
		BackgroundColor3 = color,
		TextColor3 = Color3.fromRGB(20, 14, 8),
		FontFace = F_BOLD,
		TextSize = 12,
		ZIndex = 5,
	})
	corner(6).Parent = b
	new("UIPadding", { Parent = b, PaddingLeft = UDim.new(0, 6), PaddingRight = UDim.new(0, 6), PaddingTop = UDim.new(0, 2), PaddingBottom = UDim.new(0, 2) })
	return b
end

-- ---------------------------------------------------------------- 3D preview
local function stopPreview()
	if preview.model then
		preview.model:Destroy()
		preview.model = nil
	end
	preview.key = nil
end

-- equip / unequip an ant look on every caste it covers (one request)
local function antButton(parent: Instance, d, size: UDim2?)
	local s = state.store
	local on = s.eq["ant_" .. d.Castes[1]] == d.Key
	return btn({ Parent = parent, Text = on and "EQUIPPED" or "EQUIP", Size = size or UDim2.fromOffset(160, 44), BackgroundColor3 = on and FOREST3 or Color3.fromRGB(50, 140, 70) }, function()
		Net.get("Interact"):FireServer("StoreEquip", { slot = "ants", value = d.Key, off = on })
	end)
end

local function previewModel(d): Model?
	local k = d.Kind
	if k == "Queen" or k == "Ant" or k == "Crown" or k == "Aura" then
		local caste = k == "Ant" and d.Castes and d.Castes[1] or "Queen"
		local sp = Config.SPECIES[(state and state.speciesKey) or "Garden"] or Config.SPECIES.Garden
		local ok, m = pcall(AntRig.build, { caste = caste, scale = 1, colors = sp, shape = sp.Shape })
		if not ok or not m then
			return nil
		end
		Store.applyLook(m, d.Look, sp, false)
		if d.Crown or k == "Crown" then
			Store.addCrown(m)
		end
		return m
	elseif k == "Deco" or k == "Entrance" then
		return Store.buildDeco(d.Key)
	end
	return nil
end

local function showPreview(vp: ViewportFrame, d)
	if preview.key == d.Key and preview.model and preview.model.Parent == vp then
		return -- already showing (keeps the angle while the shop refreshes)
	end
	stopPreview()
	preview.key = d.Key
	for _, c in vp:GetChildren() do
		if c:IsA("Model") or c:IsA("BasePart") then
			c:Destroy()
		end
	end
	local m = previewModel(d)
	if not m then
		vp.Visible = false
		return
	end
	vp.Visible = true
	for _, p in m:GetDescendants() do
		if p:IsA("BasePart") then
			p.Anchored = true
		end
	end
	local cf, size = m:GetBoundingBox()
	m:PivotTo(m:GetPivot() - cf.Position) -- center the model on its bounding box
	m.Parent = vp
	preview.model = m
	preview.yaw = math.rad(150)
	preview.base = m:GetPivot()
	local cam = vp.CurrentCamera or new("Camera", { Parent = vp })
	vp.CurrentCamera = cam
	local r = math.max(size.X, size.Y, size.Z)
	cam.FieldOfView = 40
	cam.CFrame = CFrame.lookAt(Vector3.new(0, r * 0.45, r * 1.55), Vector3.new(0, 0, 0))
end

-- ---------------------------------------------------------------- windows
local function window(name: string, title: string, maxW: number, maxH: number)
	local f = new("Frame", {
		Parent = gui,
		Name = name,
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromScale(0.95, 0.88),
		BackgroundColor3 = FOREST,
		Visible = false,
		ZIndex = 20,
	}, {
		corner(18),
		stroke(GOLD, 0.05, 3),
		new("UISizeConstraint", { MaxSize = Vector2.new(maxW, maxH) }),
		gradient(Color3.fromRGB(255, 255, 255), Color3.fromRGB(150, 180, 150), 90),
		new("UIScale", { Scale = 1 }),
	})
	-- header
	local head = new("Frame", { Parent = f, Size = UDim2.new(1, 0, 0, 58), BackgroundColor3 = FOREST2 }, { corner(18), gradient(Color3.fromRGB(40, 90, 56), FOREST2, 90) })
	label({ Parent = head, Text = title, FontFace = F_HEAVY, TextSize = 26, TextColor3 = GOLD, Position = UDim2.fromOffset(20, 0), Size = UDim2.new(1, -220, 1, 0), AutomaticSize = Enum.AutomaticSize.None, TextYAlignment = Enum.TextYAlignment.Center, TextStrokeTransparency = 0.5 })
	local info = label({ Parent = head, Name = "Info", Text = "", FontFace = F_BOLD, TextSize = 14, TextColor3 = SUB, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -66, 0, 0), Size = UDim2.new(0, 220, 1, 0), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Right, TextYAlignment = Enum.TextYAlignment.Center })
	btn({ Parent = head, Text = "X", Size = UDim2.fromOffset(44, 44), AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), BackgroundColor3 = Color3.fromRGB(120, 40, 36), ZIndex = 22 }, function()
		StoreUI.close()
	end)
	new("Frame", { Parent = f, Position = UDim2.fromOffset(0, 58), Size = UDim2.new(1, 0, 0, 2), BorderSizePixel = 0, BackgroundColor3 = GOLD }, { gradient(GOLD, GOLD2, 0) })
	local body = new("Frame", { Parent = f, Name = "Body", Position = UDim2.fromOffset(0, 62), Size = UDim2.new(1, 0, 1, -62), BackgroundTransparency = 1 })
	return f, body, info
end

local function setVisible(f: Frame, on: boolean)
	local sc = f:FindFirstChildOfClass("UIScale")
	if on then
		f.Visible = true
		sc.Scale = 0.85
		TweenService:Create(sc, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	else
		local t = TweenService:Create(sc, TweenInfo.new(0.14, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Scale = 0.85 })
		t:Play()
		t.Completed:Once(function()
			if openWin == nil or refs[openWin .. "Win"] ~= f then
				f.Visible = false
			end
		end)
	end
end

local function narrow(): boolean
	return workspace.CurrentCamera.ViewportSize.X < 820
end

-- ---------------------------------------------------------------- shop window
local renderGrid, renderDetail

local function actionsFor(d, parent: Instance, compact: boolean?)
	local key = d.Key
	local k = d.Kind
	local has = owns(key)
	local function buy(arg)
		sound("buy")
		Net.get("Interact"):FireServer("StoreBuy", { key = key, arg = arg })
	end
	local w = compact and UDim2.new(1, 0, 0, 44) or UDim2.new(1, 0, 0, 50)
	if k == "Pass" then
		if has then
			label({ Parent = parent, Text = "OWNED", FontFace = F_HEAVY, TextSize = 20, TextColor3 = GOOD, TextXAlignment = Enum.TextXAlignment.Center })
		else
			btn({ Parent = parent, Text = isFree() and "GET FREE" or ("BUY  R$ " .. d.Price), Size = w, Gold = true, TextSize = 19 }, buy)
		end
		return
	end
	if has then
		if k == "Queen" then
			local on = S().eq.queen == key
			btn({ Parent = parent, Text = on and "EQUIPPED (tap to remove)" or "EQUIP", Size = w, BackgroundColor3 = on and FOREST3 or Color3.fromRGB(50, 140, 70) }, function()
				Net.get("Interact"):FireServer("StoreEquip", { slot = "queen", value = not on and key or nil })
			end)
		elseif k == "Ant" then
			antButton(parent, d, w)
		elseif k == "Deco" then
			btn({ Parent = parent, Text = "PLACE IN MY NEST", Size = w, BackgroundColor3 = Color3.fromRGB(50, 140, 70) }, function()
				StoreUI.close()
				Net.get("Interact"):FireServer("DecoPlace", key)
			end)
		elseif k == "Entrance" then
			local on = S().eq.entrance == key
			btn({ Parent = parent, Text = on and "EQUIPPED (tap to remove)" or "EQUIP", Size = w, BackgroundColor3 = on and FOREST3 or Color3.fromRGB(50, 140, 70) }, function()
				Net.get("Interact"):FireServer("StoreEquip", { slot = "entrance", value = not on and key or nil })
			end)
		elseif k == "Theme" or k == "Egg" or k == "Aura" or k == "Crown" or k == "Slots" then
			btn({ Parent = parent, Text = "OPEN IN INVENTORY", Size = w, BackgroundColor3 = Color3.fromRGB(50, 140, 70) }, function()
				invTab = "Looks"
				StoreUI.open("Inventory")
			end)
		else
			label({ Parent = parent, Text = "OWNED", FontFace = F_HEAVY, TextSize = 20, TextColor3 = GOOD, TextXAlignment = Enum.TextXAlignment.Center })
		end
		return
	end
	-- not owned
	if d.Vip then
		btn({ Parent = parent, Text = d.Vip == "Colony" and "GET VIP COLONY" or "GET VIP", Size = w, Gold = true }, function()
			category = "VIP"
			selected = d.Vip == "Colony" and "VIPColony" or "VIP"
			renderGrid()
			renderDetail()
		end)
	elseif d.Reward then
		label({ Parent = parent, Text = "Earned with the VIP daily reward.", TextColor3 = GOLD, FontFace = F_BOLD, TextXAlignment = Enum.TextXAlignment.Center })
	elseif d.Pass then
		local pd = Store.ITEMS[d.Pass]
		btn({ Parent = parent, Text = "GET " .. string.upper(pd.Name), Size = w, Gold = true, TextSize = 14 }, function()
			selected = d.Pass
			category = "Passes"
			renderGrid()
			renderDetail()
		end)
	elseif not Store.onSale(key) then
		label({ Parent = parent, Text = "Not on sale right now.", TextColor3 = SUB, TextXAlignment = Enum.TextXAlignment.Center })
	elseif k == "OrderRoom" then
		label({ Parent = parent, Text = "Pick the room to dig  (" .. priceText(d) .. "):", FontFace = F_BOLD, TextColor3 = GOLD })
		local grid = new("Frame", { Parent = parent, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, {
			new("UIGridLayout", { CellSize = UDim2.new(0.5, -4, 0, 44), CellPadding = UDim2.fromOffset(6, 6), SortOrder = Enum.SortOrder.LayoutOrder }),
		})
		local counts = {}
		for _, ch in (state and state.chambers) or {} do
			counts[ch.type] = (counts[ch.type] or 0) + 1
		end
		for j, room in Config.SHOP_ROOMS do
			local rd = Config.CHAMBERS[room]
			local full = (counts[room] or 0) >= rd.Max
			local b = btn({ Parent = grid, LayoutOrder = j, Text = rd.Display, TextSize = 13, BackgroundColor3 = full and Color3.fromRGB(50, 50, 50) or FOREST3 }, function()
				if not full then
					buy(room)
				end
			end)
			b.AutoButtonColor = not full
		end
	else
		btn({ Parent = parent, Text = isFree() and "GET FREE" or ("BUY  R$ " .. d.Price), Size = w, Gold = true, TextSize = 19 }, function()
			buy()
		end)
	end
end

local function itemsFor(cat: string): { string }
	if cat == "Featured" then
		return Store.featured()
	end
	return Store.ORDER[cat] or {}
end

function renderGrid()
	local grid = refs.grid
	clear(grid)
	refs.gridLayout.CellSize = narrow() and UDim2.fromOffset(128, 172) or UDim2.fromOffset(148, 188)
	for i, key in itemsFor(category) do
		local d = Store.ITEMS[key]
		if d then
			local has = owns(key)
			local card = new("TextButton", {
				Parent = grid,
				LayoutOrder = i,
				Text = "",
				AutoButtonColor = true,
				BackgroundColor3 = selected == key and FOREST3 or FOREST2,
			}, { corner(14), stroke(selected == key and GOLD or GOLD2, selected == key and 0 or 0.55, selected == key and 3 or 2), gradient(Color3.fromRGB(255, 255, 255), Color3.fromRGB(170, 200, 170), 90) })
			local ic = icon(card, d, 74)
			ic.AnchorPoint = Vector2.new(0.5, 0)
			ic.Position = UDim2.new(0.5, 0, 0, 16)
			label({ Parent = card, Text = d.Name, FontFace = F_BOLD, TextSize = 14, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.new(0, 6, 0, 96), Size = UDim2.new(1, -12, 0, 36), AutomaticSize = Enum.AutomaticSize.None, TextYAlignment = Enum.TextYAlignment.Top })
			local pr = has and "OWNED" or (d.Reward and "VIP REWARD" or (d.Vip and "VIP" or (d.Pass and "PASS" or priceText(d))))
			label({ Parent = card, Text = pr, FontFace = F_HEAVY, TextSize = 17, TextColor3 = has and GOOD or GOLD, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, -8), Size = UDim2.new(1, 0, 0, 22), AutomaticSize = Enum.AutomaticSize.None })
			if d.Badge and not has then
				badge(card, d.Badge, BADGE_COLOR[d.Badge] or GOLD)
			end
			if has then
				badge(card, "OWNED", GOOD)
			end
			card.Activated:Connect(function()
				selected = key
				sound("open")
				renderGrid()
				renderDetail()
			end)
		end
	end
	-- fade the cards in
	for _, c in grid:GetChildren() do
		if c:IsA("GuiObject") then
			c.BackgroundTransparency = 0.6
			TweenService:Create(c, TweenInfo.new(0.2), { BackgroundTransparency = 0 }):Play()
		end
	end
end

function renderDetail()
	local pane = refs.detail
	local list = refs.detailList
	clear(list)
	local d = selected and Store.ITEMS[selected]
	pane.Visible = d ~= nil and (not narrow() or refs.showDetail)
	refs.gridBox.Visible = not (narrow() and refs.showDetail and d)
	if not d then
		stopPreview()
		return
	end
	showPreview(refs.viewport, d)
	if not refs.viewport.Visible then
		local big = icon(list, d, 120)
		big.LayoutOrder = 0
	end
	label({ Parent = list, LayoutOrder = 1, Text = d.Name, FontFace = F_HEAVY, TextSize = 22, TextColor3 = GOLD })
	if d.Badge then
		label({ Parent = list, LayoutOrder = 2, Text = d.Badge, FontFace = F_BOLD, TextSize = 13, TextColor3 = BADGE_COLOR[d.Badge] or GOLD })
	end
	label({ Parent = list, LayoutOrder = 3, Text = d.Desc, TextColor3 = SUB, TextSize = 15 })
	if d.Kind == "Ant" then
		label({ Parent = list, LayoutOrder = 4, Text = "Changes: " .. table.concat(d.Castes, ", "):gsub("SuperSoldier", "Super soldier") .. " ants", TextColor3 = SUB, TextSize = 13 })
	end
	if d.Limited then
		label({ Parent = list, LayoutOrder = 4, Text = "Limited time: only in December and January.", TextColor3 = Color3.fromRGB(140, 200, 255), FontFace = F_BOLD, TextSize = 13 })
	end
	if not owns(d.Key) and d.Price and not d.Vip and not d.Reward then
		label({ Parent = list, LayoutOrder = 5, Text = priceText(d), FontFace = F_HEAVY, TextSize = 26, TextColor3 = GOLD })
	end
	local act = new("Frame", { Parent = list, LayoutOrder = 6, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, { vlist(6) })
	actionsFor(d, act)
	if narrow() then
		btn({ Parent = list, LayoutOrder = 7, Text = "< Back", Size = UDim2.new(1, 0, 0, 44) }, function()
			refs.showDetail = false
			renderDetail()
		end)
	end
end

local function renderCats()
	local bar = refs.cats
	clear(bar)
	for i, cat in Store.CATEGORIES do
		local on = cat == category
		local b = btn({
			Parent = bar,
			LayoutOrder = i,
			Text = Store.CAT_NAMES[cat],
			TextSize = 15,
			Size = narrow() and UDim2.fromOffset(124, 44) or UDim2.new(1, 0, 0, 46),
			BackgroundColor3 = on and GOLD or FOREST2,
			TextColor3 = on and Color3.fromRGB(50, 30, 6) or TEXT,
		}, function()
			category = cat
			selected = itemsFor(cat)[1]
			refs.showDetail = false
			renderCats()
			renderGrid()
			renderDetail()
		end)
		b.TextXAlignment = narrow() and Enum.TextXAlignment.Center or Enum.TextXAlignment.Left
		if not narrow() then
			new("UIPadding", { Parent = b, PaddingLeft = UDim.new(0, 12) })
		end
	end
end

local function layoutShop()
	local n = narrow()
	local catW = n and 0 or 178
	local detW = n and 0 or 300
	refs.cats.Position = n and UDim2.fromOffset(10, 6) or UDim2.fromOffset(12, 10)
	refs.cats.Size = n and UDim2.new(1, -20, 0, 52) or UDim2.new(0, catW - 12, 1, -20)
	refs.catsLayout.FillDirection = n and Enum.FillDirection.Horizontal or Enum.FillDirection.Vertical
	refs.cats.ScrollingDirection = n and Enum.ScrollingDirection.X or Enum.ScrollingDirection.Y
	refs.cats.AutomaticCanvasSize = n and Enum.AutomaticSize.X or Enum.AutomaticSize.Y
	local top = n and 64 or 10
	refs.gridBox.Position = UDim2.fromOffset(catW + 10, top)
	refs.gridBox.Size = UDim2.new(1, -(catW + detW + 20), 1, -(top + 10))
	refs.detail.Position = n and UDim2.fromOffset(10, top) or UDim2.new(1, -detW - 10, 0, 10)
	refs.detail.Size = n and UDim2.new(1, -20, 1, -(top + 10)) or UDim2.new(0, detW, 1, -20)
end

local function buildShop()
	local f, body, info = window("ShopWin", "EMPIRE SHOP", 1080, 680)
	refs.ShopWin, refs.shopInfo = f, info
	refs.cats = new("ScrollingFrame", { Parent = body, BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4, CanvasSize = UDim2.new(), ScrollBarImageColor3 = GOLD })
	refs.catsLayout = new("UIListLayout", { Parent = refs.cats, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder })
	refs.gridBox = new("ScrollingFrame", { Parent = body, BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollBarImageColor3 = GOLD })
	refs.grid = refs.gridBox
	refs.gridLayout = new("UIGridLayout", { Parent = refs.gridBox, CellPadding = UDim2.fromOffset(10, 10), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center })
	new("UIPadding", { Parent = refs.gridBox, PaddingTop = UDim.new(0, 4), PaddingBottom = UDim.new(0, 10) })
	-- detail pane
	local det = new("Frame", { Parent = body, BackgroundColor3 = FOREST2, Visible = false, ZIndex = 21 }, { corner(14), stroke(GOLD, 0.4, 2) })
	refs.detail = det
	refs.viewport = new("ViewportFrame", {
		Parent = det,
		Size = UDim2.new(1, -16, 0, 220),
		Position = UDim2.fromOffset(8, 8),
		BackgroundColor3 = Color3.fromRGB(10, 26, 16),
		Ambient = Color3.fromRGB(170, 170, 160),
		LightColor = Color3.fromRGB(255, 244, 220),
		LightDirection = Vector3.new(-1, -2, -1),
	}, { corner(12), gradient(Color3.fromRGB(60, 110, 70), Color3.fromRGB(10, 26, 16), 90) })
	label({ Parent = refs.viewport, Text = "drag to turn", TextSize = 12, TextColor3 = SUB, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -8, 1, -4), Size = UDim2.fromOffset(100, 16), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Right })
	refs.viewport.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			preview.dragging = true
			preview.lastX = input.Position.X
		end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if preview.dragging and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
			preview.yaw += (input.Position.X - preview.lastX) * 0.012
			preview.lastX = input.Position.X
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			preview.dragging = false
		end
	end)
	refs.detailList = new("ScrollingFrame", { Parent = det, Position = UDim2.fromOffset(12, 236), Size = UDim2.new(1, -24, 1, -244), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y }, { vlist(8) })
	refs.viewport:GetPropertyChangedSignal("Visible"):Connect(function()
		refs.detailList.Position = refs.viewport.Visible and UDim2.fromOffset(12, 236) or UDim2.fromOffset(12, 12)
		refs.detailList.Size = refs.viewport.Visible and UDim2.new(1, -24, 1, -244) or UDim2.new(1, -24, 1, -20)
	end)
end

-- ---------------------------------------------------------------- inventory
local INV_TABS = { "Queen", "Ants", "Decor", "Looks", "Boosts", "VIP", "Stats" }

local function invRow(parent: Instance, order: number, d, right: (Frame) -> ())
	local row = new("Frame", { Parent = parent, LayoutOrder = order, Size = UDim2.new(1, -6, 0, 76), BackgroundColor3 = FOREST2 }, { corner(12), stroke(GOLD2, 0.6, 1) })
	local ic = icon(row, d, 56)
	ic.Position = UDim2.fromOffset(10, 10)
	label({ Parent = row, Text = d.Name, FontFace = F_BOLD, TextSize = 16, Position = UDim2.fromOffset(78, 10), Size = UDim2.new(1, -260, 0, 22), AutomaticSize = Enum.AutomaticSize.None })
	label({ Parent = row, Text = d.Desc, TextSize = 13, TextColor3 = SUB, Position = UDim2.fromOffset(78, 32), Size = UDim2.new(1, -260, 0, 40), AutomaticSize = Enum.AutomaticSize.None, TextYAlignment = Enum.TextYAlignment.Top, TextTruncate = Enum.TextTruncate.AtEnd })
	local box = new("Frame", { Parent = row, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), Size = UDim2.fromOffset(170, 44), BackgroundTransparency = 1 }, {
		new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Right, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	right(box)
	return row
end

local function equipBtn(parent: Instance, on: boolean, slot: string, value)
	btn({ Parent = parent, Text = on and "EQUIPPED" or "EQUIP", Size = UDim2.fromOffset(160, 44), BackgroundColor3 = on and FOREST3 or Color3.fromRGB(50, 140, 70) }, function()
		Net.get("Interact"):FireServer("StoreEquip", { slot = slot, value = not on and value or nil })
	end)
end

local function purchaseBtn(parent: Instance, key: string)
	btn({ Parent = parent, Text = "PURCHASE", Size = UDim2.fromOffset(160, 44), Gold = true }, function()
		selected = key
		category = Store.ITEMS[key].Cat
		StoreUI.open("Shop")
	end)
end

local function swatches(parent: Instance, order: number, title: string, keys: { string }, colorOf, slot: string, allowed: (string) -> boolean)
	local box = new("Frame", { Parent = parent, LayoutOrder = order, Size = UDim2.new(1, -6, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = FOREST2 }, { corner(12), pad(10), vlist(8) })
	label({ Parent = box, Text = title, FontFace = F_BOLD, TextSize = 16, TextColor3 = GOLD })
	local row = new("Frame", { Parent = box, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, {
		new("UIGridLayout", { CellSize = UDim2.fromOffset(96, 52), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local cur = S().eq[slot]
	for i, k in keys do
		local ok = allowed(k)
		local b = btn({ Parent = row, LayoutOrder = i, Text = k, TextSize = 14, BackgroundColor3 = colorOf(k), TextStrokeTransparency = 0.3 }, function()
			if ok then
				Net.get("Interact"):FireServer("StoreEquip", { slot = slot, value = cur ~= k and k or nil })
			end
		end)
		if cur == k then
			b:FindFirstChildOfClass("UIStroke").Color = Color3.new(1, 1, 1)
			b:FindFirstChildOfClass("UIStroke").Thickness = 4
			b:FindFirstChildOfClass("UIStroke").Transparency = 0
		end
		if not ok then
			b.TextTransparency = 0.6
			b.BackgroundTransparency = 0.6
			b.Text = k .. " (locked)"
			b.AutoButtonColor = false
		end
	end
	return box
end

local function premiumStats(list: Instance)
	local s = state
	local now = os.clock()
	local first = foodSamples[1]
	local mins = first and math.max(0.5, (now - first.t) / 60) or 1
	local last = foodSamples[#foodSamples]
	local function rate(field)
		if not first or not last or first == last then
			return "measuring..."
		end
		return string.format("%.1f per minute", (last[field] - first[field]) / mins)
	end
	local rows = {
		{ "Food collected", rate("food") },
		{ "Ants born", rate("born") },
		{ "Enemies defeated", rate("kills") },
		{ "Population", tostring(s.population or 0) .. " / " .. tostring(s.housing or 0) },
		{ "Food in storage", string.format("%d / %d", math.floor(s.food or 0), math.floor(s.foodCap or 0)) },
		{ "Rooms", tostring(#(s.chambers or {})) },
		{ "Total food ever", tostring(math.floor((s.stats and s.stats.food) or 0)) },
		{ "Total ants born", tostring((s.stats and s.stats.born) or 0) },
		{ "Total enemies defeated", tostring((s.stats and s.stats.kills) or 0) },
		{ "Time played", fmtTime((s.stats and s.stats.time) or 0) },
		{ "Food bonus now", "x" .. tostring(S().foodMult or 1) },
		{ "Building speed now", "x" .. tostring(S().buildMult or 1) },
	}
	label({ Parent = list, LayoutOrder = 1, Text = "Rates are measured while this window is open and while you play (last " .. math.floor(mins) .. " min).", TextColor3 = SUB, TextSize = 13 })
	for i, r in rows do
		local row = new("Frame", { Parent = list, LayoutOrder = i + 1, Size = UDim2.new(1, -6, 0, 40), BackgroundColor3 = i % 2 == 0 and FOREST2 or FOREST3 }, { corner(8) })
		label({ Parent = row, Text = r[1], FontFace = F_BOLD, Position = UDim2.fromOffset(12, 0), Size = UDim2.new(0.55, 0, 1, 0), AutomaticSize = Enum.AutomaticSize.None, TextYAlignment = Enum.TextYAlignment.Center })
		label({ Parent = row, Text = r[2], TextColor3 = GOLD, FontFace = F_BOLD, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 0), Size = UDim2.new(0.45, 0, 1, 0), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Right, TextYAlignment = Enum.TextYAlignment.Center })
	end
end

local function renderInventory()
	if not S() then
		return
	end
	local tabs, list = refs.invTabs, refs.invList
	clear(tabs)
	for i, t in INV_TABS do
		local on = t == invTab
		btn({ Parent = tabs, LayoutOrder = i, Text = t, TextSize = 14, Size = UDim2.fromOffset(96, 44), BackgroundColor3 = on and GOLD or FOREST2, TextColor3 = on and Color3.fromRGB(50, 30, 6) or TEXT }, function()
			invTab = t
			renderInventory()
		end)
	end
	clear(list)
	local s = S()
	local n = 0
	local function nextOrder()
		n += 1
		return n
	end
	local function ownedOf(kinds: { [string]: boolean })
		local out = {}
		for key, d in Store.ITEMS do
			if kinds[d.Kind] and owns(key) then
				table.insert(out, key)
			end
		end
		table.sort(out)
		return out
	end
	if invTab == "Queen" then
		local keys = ownedOf({ Queen = true })
		if #keys == 0 then
			label({ Parent = list, LayoutOrder = nextOrder(), Text = "You have no queen skins yet.", TextColor3 = SUB })
		end
		for _, key in keys do
			invRow(list, nextOrder(), Store.ITEMS[key], function(box)
				equipBtn(box, s.eq.queen == key, "queen", key)
			end)
		end
		for _, key in Store.ORDER.Queen do
			if not owns(key) and Store.onSale(key) then
				invRow(list, nextOrder(), Store.ITEMS[key], function(box)
					purchaseBtn(box, key)
				end)
			end
		end
	elseif invTab == "Ants" then
		label({ Parent = list, LayoutOrder = nextOrder(), Text = "Each ant type wears one look. Pick a look below; whole-colony looks change every type.", TextColor3 = SUB, TextSize = 13 })
		local keys = ownedOf({ Ant = true })
		for _, key in keys do
			local d = Store.ITEMS[key]
			invRow(list, nextOrder(), d, function(box)
				antButton(box, d)
			end)
		end
		for _, key in Store.ORDER.Ants do
			if not owns(key) then
				invRow(list, nextOrder(), Store.ITEMS[key], function(box)
					purchaseBtn(box, key)
				end)
			end
		end
	elseif invTab == "Decor" then
		label({ Parent = list, LayoutOrder = nextOrder(), Text = string.format("Decoration slots used: %d / %d. Stand inside a room of your nest, then press PLACE.", #s.decos, s.slots), FontFace = F_BOLD, TextColor3 = GOLD })
		for i, key in s.decos do
			local d = Store.ITEMS[key]
			if d then
				invRow(list, nextOrder(), { Key = key, Name = "Placed: " .. d.Name, Desc = "In your nest (#" .. i .. ").", Kind = d.Kind }, function(box)
					btn({ Parent = box, Text = "PICK UP", Size = UDim2.fromOffset(160, 44), BackgroundColor3 = Color3.fromRGB(120, 60, 40) }, function()
						Net.get("Interact"):FireServer("DecoRemove", i)
					end)
				end)
			end
		end
		for _, key in ownedOf({ Deco = true, Entrance = true }) do
			local d = Store.ITEMS[key]
			invRow(list, nextOrder(), d, function(box)
				if d.Kind == "Entrance" then
					equipBtn(box, s.eq.entrance == key, "entrance", key)
				else
					btn({ Parent = box, Text = "PLACE", Size = UDim2.fromOffset(160, 44), BackgroundColor3 = Color3.fromRGB(50, 140, 70) }, function()
						StoreUI.close()
						Net.get("Interact"):FireServer("DecoPlace", key)
					end)
				end
			end)
		end
		for _, key in Store.ORDER.Decor do
			if not owns(key) then
				invRow(list, nextOrder(), Store.ITEMS[key], function(box)
					purchaseBtn(box, key)
				end)
			end
		end
	elseif invTab == "Looks" then
		local themeOk = owns("LightThemes")
		local t = swatches(list, nextOrder(), "Room light colors" .. (themeOk and "" or "  (Premium Colony Customization)"), Store.THEME_ORDER, function(k)
			return Store.THEMES[k]:Lerp(Color3.new(0, 0, 0), 0.35)
		end, "theme", function()
			return themeOk
		end)
		if not themeOk then
			purchaseBtn(t, "LightThemes")
		end
		local eggOk = owns("EggBundle")
		local e = swatches(list, nextOrder(), "Egg colors" .. (eggOk and "" or "  (Cosmetic Egg Bundle)"), Store.EGG_ORDER, function(k)
			return Store.EGGS[k].Color:Lerp(Color3.new(0, 0, 0), 0.3)
		end, "egg", function()
			return eggOk
		end)
		if not eggOk then
			purchaseBtn(e, "EggBundle")
		end
		local passes = state.passes or {}
		local auraAll = passes.ExtraQueen == true
		local a = swatches(list, nextOrder(), "Queen aura" .. (auraAll and "" or "  (Extra Queen Customization, or VIP rewards)"), Store.AURA_ORDER, function(k)
			return Store.AURAS[k]:Lerp(Color3.new(0, 0, 0), 0.35)
		end, "aura", function(k)
			return auraAll or (k == "Blue" and owns("BlueAura")) or (k == "Pink" and owns("PinkAura"))
		end)
		if not auraAll then
			purchaseBtn(a, "ExtraQueen")
		end
		if owns("VipCrown") then
			invRow(list, nextOrder(), Store.ITEMS.VipCrown, function(box)
				equipBtn(box, s.eq.crown == true, "crown", true)
			end)
		end
		label({ Parent = list, LayoutOrder = nextOrder(), Text = string.format("Decoration slots: %d%s", s.slots, owns("DecoSlots") and " (Extra slots owned)" or ""), TextColor3 = SUB })
	elseif invTab == "Boosts" then
		local function boostRow(name: string, left: number, desc: string)
			local row = new("Frame", { Parent = list, LayoutOrder = nextOrder(), Size = UDim2.new(1, -6, 0, 56), BackgroundColor3 = left > 0 and Color3.fromRGB(40, 90, 50) or FOREST2 }, { corner(10), pad(10) })
			label({ Parent = row, Text = name .. ":  " .. (left > 0 and (fmtTime(left) .. " left") or "not active"), FontFace = F_BOLD, TextColor3 = left > 0 and GOOD or TEXT })
			label({ Parent = row, Text = desc, TextSize = 13, TextColor3 = SUB, Position = UDim2.fromOffset(0, 22) })
		end
		boostRow("2x Food", s.food, (state.passes and state.passes.DoubleFood) and "You own the 2x Food pass: always on." or "Food your workers bring home counts double.")
		boostRow("Building Boost", s.build, (state.passes and state.passes.DoubleBuild) and "You own the 2x Building pass: always on." or "Workers dig new rooms twice as fast.")
		boostRow("Egg Boost", state.boostLeft or 0, "Brood grows twice as fast.")
		if s.credit > 0 then
			label({ Parent = list, LayoutOrder = nextOrder(), Text = "Shop credit: R$ " .. s.credit .. " (used first when you buy)", FontFace = F_BOLD, TextColor3 = GOLD })
		end
		for _, key in Store.ORDER.Boosts do
			invRow(list, nextOrder(), Store.ITEMS[key], function(box)
				purchaseBtn(box, key)
			end)
		end
	elseif invTab == "VIP" then
		for _, key in Store.ORDER.VIP do
			local d = Store.ITEMS[key]
			if d.Kind ~= "Pass" then
				invRow(list, nextOrder(), d, function(box)
					if not owns(key) then
						label({ Parent = box, Text = "LOCKED", FontFace = F_BOLD, TextColor3 = SUB, Size = UDim2.fromOffset(160, 44), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Center })
					elseif d.Kind == "Ant" then
						antButton(box, d)
					elseif d.Kind == "Entrance" then
						equipBtn(box, s.eq.entrance == key, "entrance", key)
					elseif d.Kind == "Crown" then
						equipBtn(box, s.eq.crown == true, "crown", true)
					elseif d.Kind == "Deco" then
						btn({ Parent = box, Text = "PLACE", Size = UDim2.fromOffset(160, 44), BackgroundColor3 = Color3.fromRGB(50, 140, 70) }, function()
							StoreUI.close()
							Net.get("Interact"):FireServer("DecoPlace", key)
						end)
					end
				end)
			end
		end
		label({ Parent = list, LayoutOrder = nextOrder(), Text = "VIP daily rewards:", FontFace = F_BOLD, TextColor3 = GOLD })
		for _, key in Store.VIP_REWARDS do
			local d = Store.ITEMS[key]
			invRow(list, nextOrder(), d, function(box)
				if not owns(key) then
					label({ Parent = box, Text = "NOT YET", FontFace = F_BOLD, TextColor3 = SUB, Size = UDim2.fromOffset(160, 44), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Center })
				elseif d.Kind == "Ant" then
					antButton(box, d)
				elseif d.Kind == "Aura" then
					local a = key == "BlueAura" and "Blue" or "Pink"
					equipBtn(box, s.eq.aura == a, "aura", a)
				elseif d.Kind == "Deco" then
					btn({ Parent = box, Text = "PLACE", Size = UDim2.fromOffset(160, 44), BackgroundColor3 = Color3.fromRGB(50, 140, 70) }, function()
						StoreUI.close()
						Net.get("Interact"):FireServer("DecoPlace", key)
					end)
				end
			end)
		end
	elseif invTab == "Stats" then
		if state.passes and state.passes.PremiumStats then
			premiumStats(list)
		else
			label({ Parent = list, LayoutOrder = 1, Text = "Premium Colony Statistics shows food per minute, births, fights and more.", TextColor3 = SUB })
			local box = new("Frame", { Parent = list, LayoutOrder = 2, Size = UDim2.new(1, 0, 0, 50), BackgroundTransparency = 1 })
			purchaseBtn(box, "PremiumStats")
		end
	end
end

local function buildInventory()
	local f, body, info = window("InventoryWin", "INVENTORY", 900, 640)
	refs.InventoryWin, refs.invInfo = f, info
	refs.invTabs = new("ScrollingFrame", { Parent = body, Position = UDim2.fromOffset(12, 8), Size = UDim2.new(1, -24, 0, 52), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 3, ScrollingDirection = Enum.ScrollingDirection.X, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.X }, {
		new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	refs.invList = new("ScrollingFrame", { Parent = body, Position = UDim2.fromOffset(12, 66), Size = UDim2.new(1, -24, 1, -76), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollBarImageColor3 = GOLD }, { vlist(8) })
end

-- ---------------------------------------------------------------- VIP window
local function renderVip()
	local list = refs.vipList
	clear(list)
	local s = S()
	if not s then
		return
	end
	local hero = new("Frame", { Parent = list, LayoutOrder = 1, Size = UDim2.new(1, -6, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = Color3.fromRGB(70, 50, 10) }, { corner(14), stroke(GOLD, 0, 3), pad(14), vlist(8), gradient(Color3.fromRGB(255, 220, 120), Color3.fromRGB(120, 80, 10), 90) })
	label({ Parent = hero, Text = "VIP MEMBERSHIP", FontFace = F_HEAVY, TextSize = 30, TextColor3 = Color3.fromRGB(40, 24, 4), TextXAlignment = Enum.TextXAlignment.Center })
	label({ Parent = hero, Text = s.vip and "You are a VIP member. Thank you!" or "Make your empire legendary.", FontFace = F_BOLD, TextSize = 16, TextColor3 = Color3.fromRGB(50, 30, 6), TextXAlignment = Enum.TextXAlignment.Center })
	local perks = {
		"Golden crown for your queen",
		"Gold VIP name over your queen and a VIP chat tag",
		"VIP golden entrance arches on your nest",
		"VIP Golden Ants: your whole colony in gold",
		"VIP decorations",
		"A free cosmetic every day (new ant colors, auras, decorations)",
	}
	for i, p in perks do
		label({ Parent = list, LayoutOrder = 1 + i, Text = "+  " .. p, FontFace = F_BOLD, TextSize = 16, TextColor3 = TEXT })
	end
	local act = new("Frame", { Parent = list, LayoutOrder = 20, Size = UDim2.new(1, -6, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, { vlist(8, Enum.HorizontalAlignment.Center) })
	if not s.vip then
		btn({ Parent = act, Text = isFree() and "GET VIP FREE" or ("GET VIP  R$ " .. Store.ITEMS.VIP.Price), Size = UDim2.new(1, 0, 0, 56), Gold = true, TextSize = 22 }, function()
			sound("buy")
			Net.get("Interact"):FireServer("StoreBuy", { key = "VIP" })
		end)
		if not s.vipColony then
			btn({ Parent = act, Text = "Or VIP Colony only  R$ " .. Store.ITEMS.VIPColony.Price, Size = UDim2.new(1, 0, 0, 44) }, function()
				Net.get("Interact"):FireServer("StoreBuy", { key = "VIPColony" })
			end)
		end
	else
		local wait = s.vipWait
		local b = btn({ Parent = act, Text = wait > 0 and ("Next daily reward in " .. fmtTime(wait)) or "CLAIM DAILY REWARD", Size = UDim2.new(1, 0, 0, 56), Gold = wait <= 0, TextSize = 20 }, function()
			if wait <= 0 then
				sound("unlock")
				Net.get("Interact"):FireServer("VipClaim")
			end
		end)
		b.AutoButtonColor = wait <= 0
		btn({ Parent = act, Text = "Open my VIP items", Size = UDim2.new(1, 0, 0, 44) }, function()
			invTab = "VIP"
			StoreUI.open("Inventory")
		end)
	end
end

local function buildVip()
	local f, body, info = window("VIPWin", "VIP", 560, 640)
	refs.VIPWin, refs.vipInfo = f, info
	refs.vipList = new("ScrollingFrame", { Parent = body, Position = UDim2.fromOffset(14, 10), Size = UDim2.new(1, -28, 1, -20), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y }, { vlist(10) })
end

-- ---------------------------------------------------------------- open / close
local function render()
	if not openWin or not S() then
		return
	end
	local credit = S().credit or 0
	local infoText = isFree() and "Everything is FREE for you" or (credit > 0 and ("Credit: R$ " .. credit) or "")
	if openWin == "Shop" then
		refs.shopInfo.Text = infoText
		layoutShop()
		renderCats()
		renderGrid()
		renderDetail()
	elseif openWin == "Inventory" then
		refs.invInfo.Text = infoText
		renderInventory()
	elseif openWin == "VIP" then
		refs.vipInfo.Text = infoText
		renderVip()
	end
end

function StoreUI.open(name: string)
	if UI and UI.closeMenus then
		UI.closeMenus()
	end
	for _, w in { "Shop", "Inventory", "VIP" } do
		if w ~= name and refs[w .. "Win"].Visible then
			refs[w .. "Win"].Visible = false
		end
	end
	if name == "Shop" and not selected then
		selected = itemsFor(category)[1]
	end
	if name == "Shop" and narrow() and selected then
		refs.showDetail = false
	end
	openWin = name
	Cam.setMenuOpen(true)
	sound("open")
	render()
	setVisible(refs[name .. "Win"], true)
	refs.shopBtn:SetAttribute("Seen", true)
end

function StoreUI.close()
	if not openWin then
		return
	end
	local w = refs[openWin .. "Win"]
	openWin = nil
	setVisible(w, false)
	stopPreview()
	Cam.setMenuOpen(false)
end

function StoreUI.isOpen(): boolean
	return openWin ~= nil
end

-- ---------------------------------------------------------------- HUD buttons
local function hudButton(order: number, text: string, sub: string, color: Color3, onClick)
	local b = new("TextButton", {
		Parent = refs.hud,
		LayoutOrder = order,
		Size = UDim2.fromOffset(70, 70),
		BackgroundColor3 = color,
		Text = "",
		AutoButtonColor = true,
	}, { corner(18), stroke(Color3.fromRGB(255, 240, 180), 0.1, 3), gradient(Color3.fromRGB(255, 255, 255), Color3.fromRGB(150, 150, 150), 90) })
	label({ Parent = b, Text = text, FontFace = F_HEAVY, TextSize = 22, TextColor3 = TEXT, TextStrokeTransparency = 0.3, Size = UDim2.new(1, 0, 0.65, 0), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Bottom })
	label({ Parent = b, Text = sub, FontFace = F_BOLD, TextSize = 12, TextColor3 = TEXT, TextStrokeTransparency = 0.4, Position = UDim2.fromScale(0, 0.62), Size = UDim2.new(1, 0, 0.35, 0), AutomaticSize = Enum.AutomaticSize.None, TextXAlignment = Enum.TextXAlignment.Center })
	b.Activated:Connect(onClick)
	return b
end

local function buildHud()
	refs.hud = new("Frame", {
		Parent = gui,
		Name = "StoreButtons",
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -12, 0.46, 0),
		Size = UDim2.fromOffset(70, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundTransparency = 1,
	}, { vlist(8, Enum.HorizontalAlignment.Right) })
	refs.shopBtn = hudButton(1, "R$", "SHOP", Color3.fromRGB(230, 160, 30), function()
		if openWin == "Shop" then
			StoreUI.close()
		else
			StoreUI.open("Shop")
		end
	end)
	hudButton(2, "[ ]", "ITEMS", Color3.fromRGB(60, 130, 80), function()
		if openWin == "Inventory" then
			StoreUI.close()
		else
			StoreUI.open("Inventory")
		end
	end)
	refs.vipBtn = hudButton(3, "VIP", "", Color3.fromRGB(200, 150, 20), function()
		if openWin == "VIP" then
			StoreUI.close()
		else
			StoreUI.open("VIP")
		end
	end)
	-- boost timers
	refs.boosts = new("Frame", { Parent = gui, Name = "BoostTimers", AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -92, 0.46, -110), Size = UDim2.fromOffset(190, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1 }, { vlist(4, Enum.HorizontalAlignment.Right) })
	-- attention pulse on the shop button until it is opened once
	task.spawn(function()
		while gui.Parent do
			if not refs.shopBtn:GetAttribute("Seen") then
				local t = TweenService:Create(refs.shopBtn, TweenInfo.new(0.5, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, 1, true), { Rotation = 6 })
				t:Play()
				t.Completed:Wait()
				refs.shopBtn.Rotation = 0
				task.wait(2.5)
			else
				task.wait(1)
			end
		end
	end)
end

local function refreshBoosts()
	local s = S()
	if not s then
		return
	end
	clear(refs.boosts)
	local function pill(order, text, color)
		label({
			Parent = refs.boosts,
			LayoutOrder = order,
			Text = text,
			FontFace = F_BOLD,
			TextSize = 14,
			TextColor3 = Color3.fromRGB(20, 14, 6),
			AutomaticSize = Enum.AutomaticSize.XY,
			Size = UDim2.fromOffset(0, 0),
			BackgroundTransparency = 0,
			BackgroundColor3 = color,
			TextXAlignment = Enum.TextXAlignment.Center,
		}, nil)
	end
	local now = os.clock()
	local fl = math.max(0, (refs.foodEnd or 0) - now)
	local bl = math.max(0, (refs.buildEnd or 0) - now)
	if fl > 0 then
		pill(1, "  2x FOOD  " .. fmtTime(fl) .. "  ", Color3.fromRGB(255, 190, 80))
	end
	if bl > 0 then
		pill(2, "  2x BUILD  " .. fmtTime(bl) .. "  ", Color3.fromRGB(140, 210, 255))
	end
	for _, c in refs.boosts:GetChildren() do
		if c:IsA("TextLabel") then
			corner(8).Parent = c
			new("UIPadding", { Parent = c, PaddingLeft = UDim.new(0, 6), PaddingRight = UDim.new(0, 6), PaddingTop = UDim.new(0, 3), PaddingBottom = UDim.new(0, 3) })
		end
	end
end

-- ---------------------------------------------------------------- notifications
local function celebrate(title: string, d)
	local f = new("Frame", {
		Parent = gui,
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, -140),
		Size = UDim2.fromOffset(360, 110),
		BackgroundColor3 = FOREST,
		ZIndex = 40,
	}, { corner(18), stroke(GOLD, 0, 3), gradient(Color3.fromRGB(80, 140, 90), FOREST, 90) })
	if d then
		local ic = icon(f, d, 76)
		ic.Position = UDim2.fromOffset(16, 17)
		ic.ZIndex = 41
	end
	label({ Parent = f, Text = title, FontFace = F_HEAVY, TextSize = 22, TextColor3 = GOLD, Position = UDim2.fromOffset(104, 18), Size = UDim2.new(1, -116, 0, 28), AutomaticSize = Enum.AutomaticSize.None, ZIndex = 41 })
	label({ Parent = f, Text = d and d.Name or "", FontFace = F_BOLD, TextSize = 17, Position = UDim2.fromOffset(104, 50), Size = UDim2.new(1, -116, 0, 44), AutomaticSize = Enum.AutomaticSize.None, ZIndex = 41 })
	sound("unlock")
	TweenService:Create(f, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Position = UDim2.new(0.5, 0, 0, 90) }):Play()
	task.delay(3.6, function()
		local t = TweenService:Create(f, TweenInfo.new(0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = UDim2.new(0.5, 0, 0, -140) })
		t:Play()
		t.Completed:Wait()
		f:Destroy()
	end)
end

local function onState(s)
	state = s
	local st = s.store
	if not st then
		return
	end
	refs.foodEnd = os.clock() + (st.food or 0)
	refs.buildEnd = os.clock() + (st.build or 0)
	-- celebrate items that just arrived (only after the first state)
	if seenOwn then
		for _, key in st.own do
			if not seenOwn[key] then
				local d = Store.ITEMS[key]
				if d then
					celebrate(d.Kind == "Pass" and "PASS UNLOCKED!" or "ITEM UNLOCKED!", d)
				end
			end
		end
		if (st.food or 0) > 0 and lastBoost.food <= 0 and not (s.passes and s.passes.DoubleFood) then
			celebrate("BOOST STARTED!", Store.ITEMS.FoodBoost)
		end
		if (st.build or 0) > 0 and lastBoost.build <= 0 and not (s.passes and s.passes.DoubleBuild) then
			celebrate("BOOST STARTED!", Store.ITEMS.BuildBoost)
		end
	end
	seenOwn = {}
	for _, key in st.own do
		seenOwn[key] = true
	end
	lastBoost.food = st.food or 0
	lastBoost.build = st.build or 0
	-- premium stats samples (every 10 s, last 10 minutes)
	local now = os.clock()
	local last = foodSamples[#foodSamples]
	if s.stats and (not last or now - last.t >= 10) then
		table.insert(foodSamples, { t = now, food = s.stats.food or 0, born = s.stats.born or 0, kills = s.stats.kills or 0 })
		while #foodSamples > 61 do
			table.remove(foodSamples, 1)
		end
	end
	refs.vipBtn.BackgroundColor3 = st.vip and Color3.fromRGB(255, 200, 40) or Color3.fromRGB(160, 120, 20)
	-- only rebuild an open window when something it shows changed
	local eqs = {}
	for k, v in st.eq do
		table.insert(eqs, k .. "=" .. tostring(v))
	end
	table.sort(eqs)
	local sig = table.concat(st.own, ",") .. "|" .. table.concat(eqs, ",") .. "|" .. table.concat(st.decos, ",") .. "|" .. tostring(st.credit) .. "|" .. tostring(st.vipWait <= 0) .. "|" .. tostring(st.food > 0) .. tostring(st.build > 0) .. "|" .. tostring(st.slots)
	if openWin and sig ~= refs.lastSig and not preview.dragging then
		render()
	end
	refs.lastSig = sig
end

-- ---------------------------------------------------------------- chat tag
local function setupChat()
	pcall(function()
		TextChatService.OnIncomingMessage = function(message: TextChatMessage)
			local props = Instance.new("TextChatMessageProperties")
			local src = message.TextSource
			if src then
				local p = Players:GetPlayerByUserId(src.UserId)
				if p and p:GetAttribute("VIP") then
					props.PrefixText = "<font color=\"#FFD24A\">[VIP]</font> <font color=\"#FFE08A\">" .. message.PrefixText .. "</font>"
				end
			end
			return props
		end
	end)
end

-- ---------------------------------------------------------------- start
function StoreUI.start(deps)
	Config, Net, Cam, UI = deps.Config, deps.Net, deps.Cam, deps.UI
	gui = new("ScreenGui", {
		Name = "EmpireStore",
		ResetOnSpawn = false,
		DisplayOrder = 5,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets,
		Parent = player:WaitForChild("PlayerGui"),
	})
	buildHud()
	buildShop()
	buildInventory()
	buildVip()
	setupChat()
	Net.get("ColonyState").OnClientEvent:Connect(function(s)
		local ok, err = pcall(onState, s)
		if not ok then
			warn("[EmpireStore] ", err)
		end
	end)
	-- spin the preview, tick timers
	RunService.RenderStepped:Connect(function(dt)
		local m = preview.model
		if m and m.Parent and preview.base then
			if not preview.dragging then
				preview.yaw += dt * 0.6
			end
			m:PivotTo(CFrame.Angles(0, preview.yaw, 0) * preview.base)
		end
	end)
	task.spawn(function()
		while gui.Parent do
			task.wait(1)
			pcall(refreshBoosts)
		end
	end)
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(function()
		if openWin then
			render()
		end
	end)
	UserInputService.InputBegan:Connect(function(input, processed)
		if processed then
			return
		end
		if input.KeyCode == Enum.KeyCode.B then
			if openWin == "Shop" then
				StoreUI.close()
			else
				StoreUI.open("Shop")
			end
		elseif input.KeyCode == Enum.KeyCode.Escape and openWin then
			StoreUI.close()
		end
	end)
end

return StoreUI
