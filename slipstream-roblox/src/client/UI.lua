-- Every screen of SLIPSTREAM: APEX DRIFT, built in code with one design language:
-- dark glass panels, a red accent, Gotham type, smooth fades and buttons that react.
-- This file only builds and animates. The Client script fills in data and decides what happens on a press.
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local UI = {}

local C = {
	bg = Color3.fromRGB(7, 9, 14), panel = Color3.fromRGB(15, 18, 27), panel2 = Color3.fromRGB(22, 26, 38),
	line = Color3.fromRGB(58, 64, 84), text = Color3.fromRGB(236, 240, 248), dim = Color3.fromRGB(148, 156, 178),
	accent = Color3.fromRGB(235, 45, 75), accent2 = Color3.fromRGB(255, 170, 40), good = Color3.fromRGB(80, 220, 140),
	bad = Color3.fromRGB(255, 80, 80), blue = Color3.fromRGB(70, 150, 255),
}
UI.C = C
local F = {black = Enum.Font.GothamBlack, bold = Enum.Font.GothamBold, med = Enum.Font.GothamMedium, body = Enum.Font.Gotham}
UI.F = F

local function new(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props) do o[k] = v end
	if parent then o.Parent = parent end
	return o
end
UI.new = new
local function corner(o, r) return new("UICorner", {CornerRadius = UDim.new(0, r or 10)}, o) end
local function stroke(o, c, t, tr) return new("UIStroke", {Color = c or C.line, Thickness = t or 1, Transparency = tr or 0.35, ApplyStrokeMode = Enum.ApplyStrokeMode.Border}, o) end
local function pad(o, p) return new("UIPadding", {PaddingTop = UDim.new(0, p), PaddingBottom = UDim.new(0, p), PaddingLeft = UDim.new(0, p), PaddingRight = UDim.new(0, p)}, o) end
UI.corner, UI.stroke, UI.pad = corner, stroke, pad
local function tween(o, t, props, style)
	local tw = TweenService:Create(o, TweenInfo.new(t, style or Enum.EasingStyle.Quint, Enum.EasingDirection.Out), props)
	tw:Play()
	return tw
end
UI.tween = tween

function UI.text(parent, text, size, props)
	local l = new("TextLabel", {
		BackgroundTransparency = 1, Text = text, TextSize = size, Font = F.bold, TextColor3 = C.text,
		Size = UDim2.new(1, 0, 0, size + 6), TextXAlignment = Enum.TextXAlignment.Left, TextWrapped = true,
	}, parent)
	for k, v in pairs(props or {}) do l[k] = v end
	return l
end

function UI.panel(parent, props)
	local f = new("Frame", {BackgroundColor3 = C.panel, BackgroundTransparency = 0.12, BorderSizePixel = 0}, parent)
	corner(f, 12)
	stroke(f)
	for k, v in pairs(props or {}) do f[k] = v end
	return f
end

-- A button that lights up on hover and dips when pressed. kind: "primary" (accent), "ghost", nil.
function UI.button(parent, text, onClick, props, kind)
	local base = kind == "primary" and C.accent or (kind == "ghost" and C.panel or C.panel2)
	local b = new("TextButton", {
		Text = text, Font = F.bold, TextSize = 17, TextColor3 = C.text, BackgroundColor3 = base, AutoButtonColor = false,
		Size = UDim2.new(1, 0, 0, 48), BorderSizePixel = 0,
	}, parent)
	corner(b, 10)
	local st = stroke(b, kind == "primary" and C.accent or C.line, 1, kind == "primary" and 0.6 or 0.35)
	local sc = new("UIScale", {Scale = 1}, b)
	for k, v in pairs(props or {}) do b[k] = v end
	local hover = base:Lerp(Color3.new(1, 1, 1), 0.1)
	b.MouseEnter:Connect(function()
		tween(b, 0.15, {BackgroundColor3 = hover})
		tween(st, 0.15, {Transparency = 0})
	end)
	b.MouseLeave:Connect(function()
		tween(b, 0.2, {BackgroundColor3 = base})
		tween(st, 0.2, {Transparency = kind == "primary" and 0.6 or 0.35})
		tween(sc, 0.15, {Scale = 1})
	end)
	b.MouseButton1Down:Connect(function() tween(sc, 0.08, {Scale = 0.96}) end)
	b.MouseButton1Up:Connect(function() tween(sc, 0.15, {Scale = 1}, Enum.EasingStyle.Back) end)
	b.Activated:Connect(function()
		if UI.onClick then UI.onClick() end
		onClick()
	end)
	b:SetAttribute("Base", base:ToHex())
	return b
end

function UI.setButtonColor(b, color)
	b.BackgroundColor3 = color
end

-- A row with a caption and a value, and < > to change it.
function UI.stepper(parent, caption, getText, onStep, order)
	local row = new("Frame", {Size = UDim2.new(1, 0, 0, 50), BackgroundColor3 = C.panel2, BackgroundTransparency = 0.2, LayoutOrder = order or 0}, parent)
	corner(row, 10)
	new("TextLabel", {BackgroundTransparency = 1, Text = caption, Font = F.med, TextSize = 14, TextColor3 = C.dim, Position = UDim2.fromOffset(14, 0),
		Size = UDim2.new(0.42, -14, 1, 0), TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd}, row)
	local val = new("TextLabel", {BackgroundTransparency = 1, Text = "", Font = F.bold, TextSize = 15, TextColor3 = C.text, Position = UDim2.new(0.42, 46, 0, 0),
		Size = UDim2.new(0.58, -92, 1, 0), TextTruncate = Enum.TextTruncate.AtEnd}, row)
	local function arrow(t, x)
		local b = new("TextButton", {Text = t, Font = F.black, TextSize = 20, TextColor3 = C.text, BackgroundColor3 = C.panel, AutoButtonColor = true,
			Position = x, Size = UDim2.fromOffset(44, 44), AnchorPoint = Vector2.new(0, 0.5)}, row)
		corner(b, 8)
		return b
	end
	local prev = arrow("<", UDim2.new(0.42, 0, 0.5, 0))
	local nxt = arrow(">", UDim2.new(1, -47, 0.5, 0))
	local function refresh() val.Text = getText() end
	prev.Activated:Connect(function() if UI.onClick then UI.onClick() end onStep(-1) refresh() end)
	nxt.Activated:Connect(function() if UI.onClick then UI.onClick() end onStep(1) refresh() end)
	refresh()
	return row, refresh
end

function UI.bar(parent, caption, value, color, order)
	local row = new("Frame", {Size = UDim2.new(1, 0, 0, 30), BackgroundTransparency = 1, LayoutOrder = order or 0}, parent)
	new("TextLabel", {BackgroundTransparency = 1, Text = caption, Font = F.med, TextSize = 13, TextColor3 = C.dim, Size = UDim2.new(0.35, 0, 1, 0),
		TextXAlignment = Enum.TextXAlignment.Left}, row)
	local back = new("Frame", {Position = UDim2.new(0.35, 0, 0.5, -4), Size = UDim2.new(0.65, 0, 0, 8), BackgroundColor3 = C.panel2, BorderSizePixel = 0}, row)
	corner(back, 4)
	local fill = new("Frame", {Size = UDim2.fromScale(0, 1), BackgroundColor3 = color or C.accent, BorderSizePixel = 0}, back)
	corner(fill, 4)
	tween(fill, 0.6, {Size = UDim2.fromScale(math.clamp(value, 0.03, 1), 1)})
	return row, fill
end

local function list(parent, padding)
	return new("UIListLayout", {Padding = UDim.new(0, padding or 8), SortOrder = Enum.SortOrder.LayoutOrder}, parent)
end
UI.list = list

local function scroller(parent, props)
	local s = new("ScrollingFrame", {BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 5, ScrollBarImageColor3 = C.line,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y}, parent)
	for k, v in pairs(props or {}) do s[k] = v end
	return s
end
UI.scroller = scroller

-- ===================================================================================
function UI.build(playerGui, touch)
	local ui = {screens = {}, touch = touch}
	local gui = new("ScreenGui", {Name = "Slipstream", ResetOnSpawn = false, IgnoreGuiInset = true, ZIndexBehavior = Enum.ZIndexBehavior.Sibling}, playerGui)
	ui.gui = gui

	local function screen(name)
		local s = new("CanvasGroup", {Name = name, Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, GroupTransparency = 1, Visible = false}, gui)
		ui.screens[name] = s
		return s
	end
	-- Safe area: keeps everything off the edges and away from Roblox's own buttons at the top.
	local function safe(s, top)
		local f = new("Frame", {Size = UDim2.new(1, -32, 1, -(top or 60) - 16), Position = UDim2.fromOffset(16, top or 60), BackgroundTransparency = 1}, s)
		return f
	end

	-- Shows one screen (or several) with a short fade.
	ui.current = {}
	function ui.show(...)
		local want = {}
		for _, n in ipairs({...}) do want[n] = true end
		for name, s in pairs(ui.screens) do
			if want[name] and not ui.current[name] then
				s.Visible = true
				s.GroupTransparency = 1
				tween(s, 0.35, {GroupTransparency = 0})
			elseif not want[name] and ui.current[name] then
				local tw = tween(s, 0.2, {GroupTransparency = 1})
				tw.Completed:Connect(function() if not ui.current[name] then s.Visible = false end end)
			end
		end
		ui.current = want
	end

	-- --------------------------- Title ---------------------------
	local title = screen("title")
	new("Frame", {Size = UDim2.fromScale(0.6, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.25, BorderSizePixel = 0}, title)
	new("UIGradient", {Transparency = NumberSequence.new({NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(0.7, 0.3), NumberSequenceKeypoint.new(1, 1)})}, title:FindFirstChildOfClass("Frame"))
	local tcol = new("Frame", {Position = UDim2.new(0, 40, 0.5, 0), AnchorPoint = Vector2.new(0, 0.5), Size = UDim2.new(0.42, 0, 0.9, 0), BackgroundTransparency = 1}, title)
	new("UISizeConstraint", {MinSize = Vector2.new(260, 0), MaxSize = Vector2.new(440, 700)}, tcol)
	list(tcol, 10)
	UI.text(tcol, "SLIPSTREAM", 54, {Font = F.black, LayoutOrder = 1, TextScaled = true, Size = UDim2.new(1, 0, 0, 62)})
	local sub = UI.text(tcol, "APEX DRIFT", 22, {Font = F.black, TextColor3 = C.accent, LayoutOrder = 2})
	new("Frame", {Size = UDim2.new(0.5, 0, 0, 3), BackgroundColor3 = C.accent, BorderSizePixel = 0, LayoutOrder = 3}, tcol)
	new("Frame", {Size = UDim2.new(1, 0, 0, 12), BackgroundTransparency = 1, LayoutOrder = 4}, tcol)
	ui.titleButtons = {}
	for i, n in ipairs({"PLAY", "GARAGE", "PROFILE", "SETTINGS"}) do
		ui.titleButtons[n] = UI.button(tcol, n, function() if ui.onTitle then ui.onTitle(n) end end,
			{LayoutOrder = 10 + i, TextXAlignment = Enum.TextXAlignment.Left, Size = UDim2.new(1, 0, 0, i == 1 and 58 or 50), TextSize = i == 1 and 22 or 17},
			i == 1 and "primary" or nil)
		new("UIPadding", {PaddingLeft = UDim.new(0, 18)}, ui.titleButtons[n])
	end
	local pbar = UI.panel(tcol, {Size = UDim2.new(1, 0, 0, 70), LayoutOrder = 30})
	pad(pbar, 12)
	ui.titleLevel = UI.text(pbar, "LEVEL 1", 16, {Font = F.black, Size = UDim2.new(0.5, 0, 0, 22)})
	ui.titleCash = UI.text(pbar, "$0", 16, {Font = F.black, Size = UDim2.new(0.5, 0, 0, 22), Position = UDim2.new(0.5, 0, 0, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = C.good})
	local xpBack = new("Frame", {Position = UDim2.new(0, 0, 0, 32), Size = UDim2.new(1, 0, 0, 8), BackgroundColor3 = C.panel2, BorderSizePixel = 0}, pbar)
	corner(xpBack, 4)
	ui.titleXP = new("Frame", {Size = UDim2.fromScale(0, 1), BackgroundColor3 = C.accent, BorderSizePixel = 0}, xpBack)
	corner(ui.titleXP, 4)
	ui.titleCar = UI.text(title, "", 14, {AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -24, 1, -20), Size = UDim2.fromOffset(420, 20),
		TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = C.dim, Font = F.med})

	-- --------------------------- Mode select ---------------------------
	local modes = screen("modes")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.35, BorderSizePixel = 0}, modes)
	local ms = safe(modes, 56)
	UI.text(ms, "SELECT MODE", 28, {Font = F.black, Size = UDim2.new(1, -140, 0, 36)})
	ui.modesBack = UI.button(ms, "BACK", function() if ui.onBack then ui.onBack() end end, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 0), Size = UDim2.fromOffset(120, 44)})
	ui.modeGrid = scroller(ms, {Position = UDim2.fromOffset(0, 52), Size = UDim2.new(1, 0, 1, -52)})
	new("UIGridLayout", {CellSize = UDim2.new(0.5, -8, 0, 116), CellPadding = UDim2.fromOffset(12, 12), SortOrder = Enum.SortOrder.LayoutOrder}, ui.modeGrid)

	-- --------------------------- Map select ---------------------------
	local mapsS = screen("maps")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.35, BorderSizePixel = 0}, mapsS)
	local mp = safe(mapsS, 56)
	ui.mapsTitle = UI.text(mp, "SELECT TRACK", 28, {Font = F.black, Size = UDim2.new(1, -140, 0, 36)})
	UI.button(mp, "BACK", function() if ui.onBack then ui.onBack() end end, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 0), Size = UDim2.fromOffset(120, 44)})
	ui.mapsCar = UI.text(mp, "", 14, {Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, 0, 0, 20), TextColor3 = C.dim, Font = F.med})
	ui.mapGrid = scroller(mp, {Position = UDim2.fromOffset(0, 70), Size = UDim2.new(1, 0, 1, -70)})
	new("UIGridLayout", {CellSize = UDim2.new(0.333, -10, 0, 150), CellPadding = UDim2.fromOffset(12, 12), SortOrder = Enum.SortOrder.LayoutOrder}, ui.mapGrid)

	-- --------------------------- Garage ---------------------------
	local garage = screen("garage")
	local gl = UI.panel(garage, {Position = UDim2.new(0, 16, 0, 60), Size = UDim2.new(0.3, 0, 1, -76)})
	new("UISizeConstraint", {MinSize = Vector2.new(240, 0), MaxSize = Vector2.new(380, 2000)}, gl)
	pad(gl, 14)
	local glList = scroller(gl, {Size = UDim2.fromScale(1, 1)})
	list(glList, 6)
	ui.gName = UI.text(glList, "", 26, {Font = F.black, LayoutOrder = 1, TextScaled = true, Size = UDim2.new(1, 0, 0, 30)})
	ui.gClass = UI.text(glList, "", 14, {TextColor3 = C.accent, LayoutOrder = 2, Font = F.bold})
	ui.gBlurb = UI.text(glList, "", 13, {TextColor3 = C.dim, LayoutOrder = 3, Font = F.body, Size = UDim2.new(1, 0, 0, 36)})
	ui.gStats = new("Frame", {Size = UDim2.new(1, 0, 0, 130), BackgroundTransparency = 1, LayoutOrder = 4}, glList)
	list(ui.gStats, 2)
	ui.gPrice = UI.text(glList, "", 16, {LayoutOrder = 5, Font = F.black, TextColor3 = C.good})
	local navRow = new("Frame", {Size = UDim2.new(1, 0, 0, 48), BackgroundTransparency = 1, LayoutOrder = 6}, glList)
	ui.gPrev = UI.button(navRow, "<", function() if ui.onGarage then ui.onGarage("prev") end end, {Size = UDim2.new(0.25, -4, 1, 0)})
	ui.gAction = UI.button(navRow, "SELECT", function() if ui.onGarage then ui.onGarage("action") end end, {Size = UDim2.new(0.5, -8, 1, 0), Position = UDim2.new(0.25, 4, 0, 0)}, "primary")
	ui.gNext = UI.button(navRow, ">", function() if ui.onGarage then ui.onGarage("next") end end, {Size = UDim2.new(0.25, -4, 1, 0), Position = UDim2.new(0.75, 4, 0, 0)})
	ui.gBack = UI.button(glList, "BACK", function() if ui.onBack then ui.onBack() end end, {LayoutOrder = 7})
	ui.gCash = UI.text(glList, "", 14, {LayoutOrder = 8, TextColor3 = C.dim, Font = F.med})
	local gr = UI.panel(garage, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 60), Size = UDim2.new(0.32, 0, 1, -76)})
	new("UISizeConstraint", {MinSize = Vector2.new(250, 0), MaxSize = Vector2.new(400, 2000)}, gr)
	pad(gr, 12)
	UI.text(gr, "CUSTOMIZE", 18, {Font = F.black, Size = UDim2.new(1, 0, 0, 24)})
	ui.gCustom = scroller(gr, {Position = UDim2.fromOffset(0, 30), Size = UDim2.new(1, 0, 1, -30)})
	list(ui.gCustom, 6)
	ui.gHint = UI.text(garage, "Drag to turn the camera", 13, {AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(300, 18),
		TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = C.dim, Font = F.med})

	-- --------------------------- Settings ---------------------------
	local settings = screen("settings")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.3, BorderSizePixel = 0}, settings)
	local sp = UI.panel(settings, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.53), Size = UDim2.new(0.9, 0, 1, -90)})
	new("UISizeConstraint", {MaxSize = Vector2.new(620, 2000)}, sp)
	pad(sp, 14)
	UI.text(sp, "SETTINGS", 24, {Font = F.black, Size = UDim2.new(1, -140, 0, 32)})
	UI.button(sp, "BACK", function() if ui.onBack then ui.onBack() end end, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 0), Size = UDim2.fromOffset(120, 44)})
	ui.settingsList = scroller(sp, {Position = UDim2.fromOffset(0, 54), Size = UDim2.new(1, 0, 1, -54)})
	list(ui.settingsList, 6)

	-- --------------------------- Profile ---------------------------
	local profile = screen("profile")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.3, BorderSizePixel = 0}, profile)
	local pp = UI.panel(profile, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.53), Size = UDim2.new(0.92, 0, 1, -90)})
	new("UISizeConstraint", {MaxSize = Vector2.new(900, 2000)}, pp)
	pad(pp, 14)
	UI.text(pp, "DRIVER PROFILE", 24, {Font = F.black, Size = UDim2.new(1, -140, 0, 32)})
	UI.button(pp, "BACK", function() if ui.onBack then ui.onBack() end end, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 0), Size = UDim2.fromOffset(120, 44)})
	ui.profileList = scroller(pp, {Position = UDim2.fromOffset(0, 54), Size = UDim2.new(1, 0, 1, -54)})
	list(ui.profileList, 6)

	-- --------------------------- HUD ---------------------------
	local hud = screen("hud")
	ui.hud = hud
	-- Speed, revs and gear (bottom right)
	local sp2 = new("Frame", {AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -20, 1, -20), Size = UDim2.fromOffset(230, 120), BackgroundTransparency = 1}, hud)
	ui.speedo = sp2
	ui.hSpeed = UI.text(sp2, "0", 58, {Font = F.black, TextXAlignment = Enum.TextXAlignment.Right, Size = UDim2.new(1, -54, 0, 60), Position = UDim2.fromOffset(0, 26), TextStrokeTransparency = 0.6})
	ui.hUnit = UI.text(sp2, "KM/H", 13, {Font = F.bold, TextColor3 = C.dim, TextXAlignment = Enum.TextXAlignment.Right, Size = UDim2.new(1, -54, 0, 16), Position = UDim2.fromOffset(0, 88)})
	ui.hGear = UI.text(sp2, "1", 44, {Font = F.black, TextXAlignment = Enum.TextXAlignment.Center, Size = UDim2.fromOffset(48, 50), Position = UDim2.new(1, -48, 0, 34), TextColor3 = C.accent2})
	ui.revs = {}
	local revRow = new("Frame", {Size = UDim2.new(1, 0, 0, 16), BackgroundTransparency = 1}, sp2)
	for i = 1, 24 do
		local f = new("Frame", {Position = UDim2.new((i - 1) / 24, 1, 1, -((i / 24) * 12 + 4)), Size = UDim2.new(1 / 24, -2, 0, (i / 24) * 12 + 4),
			BackgroundColor3 = i > 20 and C.bad or (i > 16 and C.accent2 or C.text), BackgroundTransparency = 0.8, BorderSizePixel = 0}, revRow)
		ui.revs[i] = f
	end
	-- Drift chain (bottom left)
	local chain = new("Frame", {AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 20, 1, -20), Size = UDim2.fromOffset(340, 170), BackgroundTransparency = 1}, hud)
	ui.chainBox = chain
	ui.hChain = UI.text(chain, "", 44, {Font = F.black, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, -24), Size = UDim2.new(1, 0, 0, 48), TextStrokeTransparency = 0.6})
	ui.hMult = UI.text(chain, "", 20, {Font = F.black, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, 0), Size = UDim2.new(1, 0, 0, 24), TextColor3 = C.accent2})
	ui.feed = new("Frame", {Size = UDim2.new(1, 0, 1, -80), BackgroundTransparency = 1}, chain)
	new("UIListLayout", {Padding = UDim.new(0, 2), VerticalAlignment = Enum.VerticalAlignment.Bottom, SortOrder = Enum.SortOrder.LayoutOrder}, ui.feed)
	-- Mode info (top left) and total score (top right)
	local info = UI.panel(hud, {Position = UDim2.fromOffset(16, 58), Size = UDim2.fromOffset(250, 84), BackgroundTransparency = 0.35})
	pad(info, 10)
	ui.infoBox = info
	ui.hMode = UI.text(info, "", 13, {Font = F.bold, TextColor3 = C.accent, Size = UDim2.new(1, 0, 0, 16)})
	ui.hMain = UI.text(info, "", 26, {Font = F.black, Position = UDim2.fromOffset(0, 16), Size = UDim2.new(1, 0, 0, 30)})
	ui.hSub = UI.text(info, "", 13, {Font = F.med, TextColor3 = C.dim, Position = UDim2.fromOffset(0, 46), Size = UDim2.new(1, 0, 0, 16)})
	local scoreBox = UI.panel(hud, {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 58), Size = UDim2.fromOffset(200, 64), BackgroundTransparency = 0.35})
	pad(scoreBox, 10)
	UI.text(scoreBox, "SCORE", 12, {Font = F.bold, TextColor3 = C.dim, Size = UDim2.new(1, 0, 0, 14), TextXAlignment = Enum.TextXAlignment.Right})
	ui.hTotal = UI.text(scoreBox, "0", 26, {Font = F.black, Position = UDim2.fromOffset(0, 14), Size = UDim2.new(1, 0, 0, 30), TextXAlignment = Enum.TextXAlignment.Right})
	ui.scoreBox = scoreBox
	-- Minimap (under the score)
	local mm = new("Frame", {AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 130), Size = UDim2.fromOffset(150, 150), BackgroundColor3 = C.bg,
		BackgroundTransparency = 0.45, ClipsDescendants = true}, hud)
	corner(mm, 75)
	stroke(mm, C.line, 1, 0.4)
	ui.minimap = mm
	ui.mmDots = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1}, mm)
	ui.mmMe = new("Frame", {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(10, 10), BackgroundColor3 = C.accent, ZIndex = 3}, mm)
	corner(ui.mmMe, 5)
	ui.mmRival = new("Frame", {AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(9, 9), BackgroundColor3 = C.blue, ZIndex = 3, Visible = false}, mm)
	corner(ui.mmRival, 5)
	-- Centre messages
	ui.hBig = UI.text(hud, "", 86, {Font = F.black, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.38), Size = UDim2.new(1, 0, 0, 100),
		TextXAlignment = Enum.TextXAlignment.Center, TextStrokeTransparency = 0.5})
	ui.hMsg = UI.text(hud, "", 22, {Font = F.black, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.24), Size = UDim2.new(1, 0, 0, 30),
		TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = C.accent2, TextStrokeTransparency = 0.5})
	-- Practice telemetry
	local tele = UI.panel(hud, {Position = UDim2.fromOffset(16, 150), Size = UDim2.fromOffset(250, 170), BackgroundTransparency = 0.35, Visible = false})
	pad(tele, 10)
	ui.tele = tele
	ui.teleText = UI.text(tele, "", 14, {Font = F.med, Size = UDim2.fromScale(1, 1), TextYAlignment = Enum.TextYAlignment.Top})
	-- Pause and camera buttons (top centre, clear of Roblox's own buttons)
	ui.pauseBtn = UI.button(hud, "II", function() if ui.onHud then ui.onHud("pause") end end, {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, -30, 0, 10), Size = UDim2.fromOffset(52, 44)})
	ui.camBtn = UI.button(hud, "CAM", function() if ui.onHud then ui.onHud("camera") end end, {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 30, 0, 10), Size = UDim2.fromOffset(60, 44), TextSize = 13})

	-- Touch controls
	ui.touchHeld = {}
	if touch then
		local tf = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1}, hud)
		ui.touchFrame = tf
		-- Steering pad: drag left and right anywhere in the box
		local padF = new("Frame", {AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 20, 1, -20), Size = UDim2.fromOffset(260, 120), BackgroundColor3 = C.bg, BackgroundTransparency = 0.6}, tf)
		corner(padF, 60)
		stroke(padF, C.line, 1, 0.3)
		local knob = new("Frame", {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(70, 70), BackgroundColor3 = C.text, BackgroundTransparency = 0.6}, padF)
		corner(knob, 35)
		UI.text(padF, "STEER", 12, {Font = F.bold, TextColor3 = C.dim, Position = UDim2.new(0, 0, 1, -18), Size = UDim2.new(1, 0, 0, 14), TextXAlignment = Enum.TextXAlignment.Center})
		ui.steerPad, ui.steerKnob = padF, knob
		ui.touchSteer = 0
		local steerInput
		padF.InputBegan:Connect(function(io)
			if io.UserInputType == Enum.UserInputType.Touch and not steerInput then steerInput = io end
		end)
		UserInputService.InputChanged:Connect(function(io)
			if io == steerInput then
				local x = (io.Position.X - padF.AbsolutePosition.X) / padF.AbsoluteSize.X
				ui.touchSteer = math.clamp((x - 0.5) * 2.4, -1, 1)
				knob.Position = UDim2.fromScale(0.5 + ui.touchSteer * 0.38, 0.5)
			end
		end)
		UserInputService.InputEnded:Connect(function(io)
			if io == steerInput then
				steerInput = nil
				ui.touchSteer = 0
				tween(knob, 0.15, {Position = UDim2.fromScale(0.5, 0.5)})
			end
			for b, holder in pairs(ui.touchHeld) do
				if holder == io then ui.touchHeld[b] = nil end
			end
		end)
		local function hold(name, text, pos, size, color)
			local b = new("TextButton", {Text = text, Font = F.black, TextSize = 15, TextColor3 = C.text, BackgroundColor3 = color, BackgroundTransparency = 0.25,
				AutoButtonColor = false, AnchorPoint = Vector2.new(1, 1), Position = pos, Size = size}, tf)
			corner(b, 14)
			b.InputBegan:Connect(function(io)
				if io.UserInputType == Enum.UserInputType.Touch then
					ui.touchHeld[name] = io
					b.BackgroundTransparency = 0
				end
			end)
			b.InputEnded:Connect(function(io)
				if ui.touchHeld[name] == io then ui.touchHeld[name] = nil end
				b.BackgroundTransparency = 0.25
			end)
			return b
		end
		ui.gasBtn = hold("gas", "GAS", UDim2.new(1, -20, 1, -20), UDim2.fromOffset(96, 120), C.good:Lerp(C.bg, 0.4))
		hold("brake", "BRAKE", UDim2.new(1, -126, 1, -20), UDim2.fromOffset(86, 70), C.bad:Lerp(C.bg, 0.4))
		ui.handBtn = hold("hand", "HAND\nBRAKE", UDim2.new(1, -126, 1, -100), UDim2.fromOffset(86, 70), C.accent2:Lerp(C.bg, 0.4))
		hold("kick", "CLUTCH", UDim2.new(1, -20, 1, -150), UDim2.fromOffset(96, 54), C.blue:Lerp(C.bg, 0.4))
		-- Beside the pause and camera buttons: lower down it covered GAS on a phone.
		ui.resetBtn = UI.button(tf, "RESET", function() if ui.onHud then ui.onHud("reset") end end, {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 107, 0, 10), Size = UDim2.fromOffset(82, 44), TextSize = 13})
		-- On phones the speedometer and chain move up above the controls.
		sp2.Position = UDim2.new(1, -240, 1, -150)
		sp2.Size = UDim2.fromOffset(200, 110)
		chain.Position = UDim2.new(0, 300, 1, -20)
		chain.Size = UDim2.fromOffset(240, 150)
		ui.hChain.TextSize = 32
	end

	-- --------------------------- Pause ---------------------------
	local pause = screen("pause")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.35, BorderSizePixel = 0}, pause)
	local pz = UI.panel(pause, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(340, 400)})
	pad(pz, 16)
	list(pz, 8)
	UI.text(pz, "PAUSED", 28, {Font = F.black, LayoutOrder = 1, TextXAlignment = Enum.TextXAlignment.Center})
	ui.pauseNote = UI.text(pz, "", 13, {Font = F.med, TextColor3 = C.dim, LayoutOrder = 2, TextXAlignment = Enum.TextXAlignment.Center})
	ui.pauseButtons = {}
	for i, n in ipairs({"RESUME", "RESTART", "CAMERA", "SETTINGS", "END RUN"}) do
		ui.pauseButtons[n] = UI.button(pz, n, function() if ui.onPause then ui.onPause(n) end end, {LayoutOrder = 10 + i}, i == 1 and "primary" or nil)
	end

	-- --------------------------- Results ---------------------------
	local results = screen("results")
	new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.bg, BackgroundTransparency = 0.3, BorderSizePixel = 0}, results)
	local rp = UI.panel(results, {AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.52), Size = UDim2.new(0.92, 0, 1, -80)})
	new("UISizeConstraint", {MaxSize = Vector2.new(760, 2000)}, rp)
	pad(rp, 16)
	ui.rMode = UI.text(rp, "", 14, {Font = F.bold, TextColor3 = C.accent, Size = UDim2.new(1, 0, 0, 18)})
	ui.rMain = UI.text(rp, "", 48, {Font = F.black, Position = UDim2.fromOffset(0, 18), Size = UDim2.new(0.7, 0, 0, 56), TextScaled = true})
	ui.rGrade = UI.text(rp, "", 64, {Font = F.black, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 0), Size = UDim2.fromOffset(110, 80),
		TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = C.accent2})
	ui.rList = scroller(rp, {Position = UDim2.fromOffset(0, 88), Size = UDim2.new(1, 0, 1, -150)})
	list(ui.rList, 4)
	local rb = new("Frame", {AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, 0), Size = UDim2.new(1, 0, 0, 50), BackgroundTransparency = 1}, rp)
	ui.rRetry = UI.button(rb, "RETRY", function() if ui.onResults then ui.onResults("retry") end end, {Size = UDim2.new(0.5, -6, 1, 0)}, "primary")
	ui.rMenu = UI.button(rb, "MENU", function() if ui.onResults then ui.onResults("menu") end end, {Size = UDim2.new(0.5, -6, 1, 0), Position = UDim2.new(0.5, 6, 0, 0)})

	-- --------------------------- Overlays ---------------------------
	ui.fade = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 1, ZIndex = 50, BorderSizePixel = 0}, gui)
	ui.fadeText = UI.text(ui.fade, "", 18, {Font = F.black, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), TextXAlignment = Enum.TextXAlignment.Center,
		ZIndex = 51, TextTransparency = 1})
	function ui.fadeTo(on, text)
		ui.fadeText.Text = text or ""
		tween(ui.fade, 0.35, {BackgroundTransparency = on and 0 or 1})
		tween(ui.fadeText, 0.35, {TextTransparency = on and 0 or 1})
		if on then task.wait(0.37) end
	end
	local toastHolder = new("Frame", {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 60), Size = UDim2.new(0.6, 0, 0, 200), BackgroundTransparency = 1, ZIndex = 40}, gui)
	new("UISizeConstraint", {MaxSize = Vector2.new(520, 200)}, toastHolder)
	new("UIListLayout", {Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder}, toastHolder)
	local tn = 0
	function ui.toast(text, color)
		tn += 1
		local t = new("TextLabel", {Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = C.panel, BackgroundTransparency = 0.05,
			Text = text, Font = F.bold, TextSize = 15, TextColor3 = C.text, TextWrapped = true, LayoutOrder = tn, ZIndex = 41}, toastHolder)
		corner(t, 10)
		stroke(t, color or C.accent, 1.5, 0)
		pad(t, 10)
		task.delay(3.5, function()
			tween(t, 0.4, {BackgroundTransparency = 1, TextTransparency = 1})
			task.wait(0.45)
			t:Destroy()
		end)
	end
	return ui
end

-- A card for the mode and map grids.
function UI.card(parent, titleText, body, onClick, locked, order, accent)
	local b = new("TextButton", {Text = "", AutoButtonColor = false, BackgroundColor3 = C.panel, BackgroundTransparency = 0.1, LayoutOrder = order or 0}, parent)
	corner(b, 12)
	local st = stroke(b, accent or C.line, 1, 0.3)
	pad(b, 14)
	new("Frame", {Size = UDim2.new(0, 4, 1, 0), Position = UDim2.fromOffset(-14, 0), BackgroundColor3 = locked and C.line or (accent or C.accent), BorderSizePixel = 0}, b)
	UI.text(b, titleText, 20, {Font = F.black, Size = UDim2.new(1, 0, 0, 24), TextColor3 = locked and C.dim or C.text})
	UI.text(b, body, 13, {Font = F.body, TextColor3 = C.dim, Position = UDim2.fromOffset(0, 28), Size = UDim2.new(1, 0, 1, -28), TextYAlignment = Enum.TextYAlignment.Top})
	local sc = new("UIScale", {Scale = 1}, b)
	b.MouseEnter:Connect(function() tween(st, 0.15, {Transparency = 0, Color = locked and C.line or C.accent}) tween(sc, 0.2, {Scale = 1.02}) end)
	b.MouseLeave:Connect(function() tween(st, 0.2, {Transparency = 0.3, Color = accent or C.line}) tween(sc, 0.2, {Scale = 1}) end)
	b.Activated:Connect(function()
		if UI.onClick then UI.onClick() end
		onClick()
	end)
	return b
end

return UI
