-- CURSED CARGO on the player's screen: Cash counter, curse banner, messages, RUN and DROP,
-- and the curse effects (flipped controls, camera tilt and shake, knockback).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local CollectionService = game:GetService("CollectionService")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local camera = workspace.CurrentCamera
local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled

-- ---------- Screen ----------
local gui = Instance.new("ScreenGui")
gui.Name = "CursedCargoHUD"
gui.ResetOnSpawn = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = player:WaitForChild("PlayerGui")

local function new(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props) do o[k] = v end
	o.Parent = parent
	return o
end
local function corner(o, r) new("UICorner", {CornerRadius = UDim.new(0, r or 10)}, o) end

-- Cash, top right.
local cashBox = new("Frame", {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(190, 54), BackgroundColor3 = Color3.fromRGB(16, 18, 24), BackgroundTransparency = 0.15}, gui)
corner(cashBox, 12)
new("UIStroke", {Color = Color3.fromRGB(80, 220, 120), Thickness = 2, Transparency = 0.2}, cashBox)
local cashLabel = new("TextLabel", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Font = Enum.Font.GothamBlack, TextSize = 28, TextColor3 = Color3.fromRGB(110, 255, 150), Text = "$0"}, cashBox)

-- Curse banner, top centre.
local banner = new("Frame", {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 92), Size = UDim2.new(0.6, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = Color3.fromRGB(90, 10, 20), BackgroundTransparency = 0.1, Visible = false}, gui)
corner(banner, 12)
new("UISizeConstraint", {MaxSize = Vector2.new(620, 400)}, banner)
local bannerStroke = new("UIStroke", {Color = Color3.fromRGB(255, 60, 60), Thickness = 2}, banner)
new("UIPadding", {PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 8), PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12)}, banner)
new("UIListLayout", {Padding = UDim.new(0, 4), SortOrder = Enum.SortOrder.LayoutOrder}, banner)
local bannerTitle = new("TextLabel", {Size = UDim2.new(1, 0, 0, 24), BackgroundTransparency = 1, Font = Enum.Font.GothamBlack, TextSize = 20, TextColor3 = Color3.fromRGB(255, 220, 220), Text = "CURSED!", LayoutOrder = 1}, banner)
local bannerText = new("TextLabel", {Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, Font = Enum.Font.GothamMedium, TextSize = 15, TextColor3 = Color3.fromRGB(255, 235, 235), TextWrapped = true, Text = "", LayoutOrder = 2}, banner)
local bannerHint = new("TextLabel", {Size = UDim2.new(1, 0, 0, 18), BackgroundTransparency = 1, Font = Enum.Font.Gotham, TextSize = 13, TextColor3 = Color3.fromRGB(255, 190, 190), LayoutOrder = 3,
	Text = touch and "Run to your van's green zone. DROP to let go." or "Run to your van's green zone.  G: drop  Shift: run (careful!)"}, banner)

-- Messages, bottom centre.
local feed = new("Frame", {AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -110), Size = UDim2.new(0.7, 0, 0, 200), BackgroundTransparency = 1}, gui)
new("UISizeConstraint", {MaxSize = Vector2.new(560, 200)}, feed)
new("UIListLayout", {Padding = UDim.new(0, 6), VerticalAlignment = Enum.VerticalAlignment.Bottom, SortOrder = Enum.SortOrder.LayoutOrder}, feed)
local COLORS = {
	info = Color3.fromRGB(40, 60, 100), cash = Color3.fromRGB(20, 110, 50), bad = Color3.fromRGB(140, 30, 30),
	warn = Color3.fromRGB(140, 100, 20), curse = Color3.fromRGB(90, 30, 130),
}
local msgCount = 0
local function message(text, kind)
	msgCount += 1
	local box = new("TextLabel", {
		Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = COLORS[kind] or COLORS.info, BackgroundTransparency = 0.1,
		Font = Enum.Font.GothamBold, TextSize = 16, TextColor3 = Color3.new(1, 1, 1), TextWrapped = true, Text = text, LayoutOrder = msgCount,
	}, feed)
	corner(box, 10)
	new("UIPadding", {PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 8), PaddingLeft = UDim.new(0, 10), PaddingRight = UDim.new(0, 10)}, box)
	local kids = {}
	for _, c in ipairs(feed:GetChildren()) do if c:IsA("TextLabel") then table.insert(kids, c) end end
	if #kids > 4 then
		table.sort(kids, function(a, b) return a.LayoutOrder < b.LayoutOrder end)
		kids[1]:Destroy()
	end
	task.delay(4.5, function()
		if box.Parent then
			TweenService:Create(box, TweenInfo.new(0.4), {BackgroundTransparency = 1, TextTransparency = 1}):Play()
			task.wait(0.45)
			box:Destroy()
		end
	end)
end
Remotes.Notify.OnClientEvent:Connect(message)

-- Baton cooldown, under the cash.
local cooldownLabel = new("TextLabel", {AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 64), Size = UDim2.fromOffset(190, 24), BackgroundTransparency = 1, Font = Enum.Font.GothamBold, TextSize = 15, TextColor3 = Color3.fromRGB(255, 210, 120), Text = ""}, gui)
local cooldownUntil = 0

-- ---------- Cash ----------
task.spawn(function()
	local ls = player:WaitForChild("leaderstats", 30)
	local cash = ls and ls:WaitForChild("Cash", 10)
	if not cash then return end
	local shown = cash.Value
	cashLabel.Text = "$" .. shown
	cash.Changed:Connect(function(v)
		local from = shown
		shown = v
		-- Count up so the money feels good.
		local t0 = os.clock()
		while os.clock() - t0 < 0.5 and shown == v do
			local k = (os.clock() - t0) / 0.5
			cashLabel.Text = "$" .. math.floor(from + (v - from) * k)
			task.wait()
		end
		cashLabel.Text = "$" .. shown
		if v > from then
			cashBox.Size = UDim2.fromOffset(210, 60)
			TweenService:Create(cashBox, TweenInfo.new(0.3, Enum.EasingStyle.Back), {Size = UDim2.fromOffset(190, 54)}):Play()
		end
	end)
end)

-- ---------- Curse banner ----------
local learning = false -- the tutorial box is in this place on the screen
local function refreshBanner()
	local text = player:GetAttribute("CurseText") or ""
	local count = player:GetAttribute("Carrying") or 0
	banner.Visible = count > 0 and not learning
	bannerTitle.Text = string.format("CURSED CARGO x%d  ($%d)", count, player:GetAttribute("CarryValue") or 0)
	bannerText.Text = text
end
player:GetAttributeChangedSignal("CurseText"):Connect(refreshBanner)
player:GetAttributeChangedSignal("Carrying"):Connect(refreshBanner)
refreshBanner()

-- ---------- RUN and DROP ----------
local running = false
local function setRun(on)
	if on == running then return end
	running = on
	Remotes.Sprint:FireServer(on)
end
local function dropOne() Remotes.Drop:FireServer() end

UserInputService.InputBegan:Connect(function(input, processed)
	if processed or UserInputService:GetFocusedTextBox() then return end
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.ButtonL3 then setRun(true) end
	if input.KeyCode == Enum.KeyCode.G or input.KeyCode == Enum.KeyCode.ButtonB then dropOne() end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.ButtonL3 then setRun(false) end
end)

if touch then
	local function bigButton(text, pos, color)
		local b = new("TextButton", {AnchorPoint = Vector2.new(1, 1), Position = pos, Size = UDim2.fromOffset(84, 84), BackgroundColor3 = color, BackgroundTransparency = 0.15, Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = Color3.new(1, 1, 1), Text = text, AutoButtonColor = true}, gui)
		corner(b, 42)
		return b
	end
	local run = bigButton("RUN", UDim2.new(1, -120, 1, -150), Color3.fromRGB(40, 90, 170))
	local dropB = bigButton("DROP", UDim2.new(1, -210, 1, -60), Color3.fromRGB(150, 40, 40))
	run.Activated:Connect(function()
		setRun(not running)
		run.Text = running and "WALK" or "RUN"
	end)
	dropB.Activated:Connect(dropOne)
end

-- ---------- Curse effects ----------
local invertUntil, dizzyUntil, shake = 0, 0, 0
local controls
task.spawn(function()
	pcall(function()
		local pm = require(player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 10))
		controls = pm:GetControls()
	end)
end)

Remotes.Curse.OnClientEvent:Connect(function(kind, value)
	if kind == "Dizzy" then
		invertUntil = os.clock() + value
		dizzyUntil = invertUntil
		message("DIZZY! Your controls are flipped!", "curse")
	elseif kind == "Scream" then
		shake = math.max(shake, value and 0.5 or 0.25)
	elseif kind == "Shake" then
		shake = math.max(shake, value or 0.5)
	elseif kind == "Cooldown" then
		cooldownUntil = os.clock() + value
	end
end)

Remotes.Knockback.OnClientEvent:Connect(function(velocity, seconds)
	local c = player.Character
	local hum = c and c:FindFirstChildOfClass("Humanoid")
	local root = c and c:FindFirstChild("HumanoidRootPart")
	if not hum or not root then return end
	hum.PlatformStand = true
	root.AssemblyLinearVelocity = velocity
	root.AssemblyAngularVelocity = Vector3.new(math.random(-6, 6), 0, math.random(-6, 6))
	shake = math.max(shake, 0.6)
	task.delay(seconds or 1, function()
		if hum.Parent then
			hum.PlatformStand = false
			hum:ChangeState(Enum.HumanoidStateType.GettingUp)
		end
	end)
end)

-- Flipped controls: runs right after the normal controls and reverses the move.
RunService:BindToRenderStep("CursedInvert", Enum.RenderPriority.Input.Value + 1, function()
	if os.clock() < invertUntil and controls then
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then
			local mv = controls:GetMoveVector()
			hum:Move(-mv, true)
		end
	end
end)

-- Camera: tilt and wide view while dizzy, shake on screams and hits.
local fov = 70
RunService:BindToRenderStep("CursedCamera", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local t = os.clock()
	local dizzy = t < dizzyUntil
	fov = fov + ((dizzy and 92 or 70) - fov) * math.min(1, dt * 4)
	camera.FieldOfView = fov
	local cf = camera.CFrame
	if dizzy then
		cf = cf * CFrame.Angles(0, 0, math.sin(t * 4) * 0.22)
	end
	if shake > 0 then
		shake = math.max(0, shake - dt)
		local k = shake * 0.6
		cf = cf * CFrame.new((math.random() - 0.5) * k, (math.random() - 0.5) * k, 0)
	end
	camera.CFrame = cf
	-- Pulse the banner red while cursed.
	if banner.Visible then
		bannerStroke.Transparency = 0.5 + 0.5 * math.sin(t * 6)
	end
	if t < cooldownUntil then
		cooldownLabel.Text = string.format("Baton ready in %.1f s", cooldownUntil - t)
	elseif cooldownLabel.Text ~= "" then
		cooldownLabel.Text = ""
	end
end)

-- ---------- First-play tutorial: go to the warehouse, grab a package, bring it to your van ----------
local function startTutorial()
	local Coach = require(ReplicatedStorage:WaitForChild("Coach"))
	local cash = player.leaderstats.Cash
	local cashAtStart = cash.Value
	local function root()
		return player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	end
	local function carrying() return (player:GetAttribute("Carrying") or 0) > 0 end
	local function warehousePart(name)
		local wh = workspace:FindFirstChild("Warehouse")
		return wh and wh:FindFirstChild(name)
	end
	local function entrance()
		local p = warehousePart("Entrance")
		return (p and p.Position or Vector3.new(100, 0, 0)) + Vector3.new(0, 4, 0), "WAREHOUSE"
	end
	local function inWarehouse()
		local r, bounds = root(), warehousePart("Bounds")
		if not r then return false end
		if not bounds then return r.Position.X > 102 end
		local rel = bounds.CFrame:PointToObjectSpace(r.Position)
		return math.abs(rel.X) < bounds.Size.X / 2 and math.abs(rel.Z) < bounds.Size.Z / 2
	end
	-- The closest package nobody holds, easy ones first.
	local function package()
		local r = root()
		local best, bestScore
		for _, pkg in ipairs(CollectionService:GetTagged("CursedPackage")) do
			if r and pkg:IsA("BasePart") and pkg:IsDescendantOf(workspace) and (pkg:GetAttribute("Carrier") or 0) == 0 then
				local score = (pkg.Position - r.Position).Magnitude + (pkg:GetAttribute("Tier") == "Common" and 0 or 1000)
				if not bestScore or score < bestScore then best, bestScore = pkg, score end
			end
		end
		if best then return best.Position, "GRAB THIS" end
		return entrance()
	end
	local function van()
		local bay = workspace:FindFirstChild("LoadingBay")
		local plots = bay and bay:FindFirstChild("Plots")
		for _, plot in ipairs(plots and plots:GetChildren() or {}) do
			local zone = plot:GetAttribute("OwnerId") == player.UserId and plot:FindFirstChild("DepositZone")
			if zone then return zone.Position + Vector3.new(0, 3, 0), "YOUR VAN" end
		end
		return nil
	end
	learning = true
	Coach.start({
		keys = {Enum.KeyCode.K, Enum.KeyCode.N}, padKeys = {Enum.KeyCode.DPadDown, Enum.KeyCode.DPadUp}, padNames = {"Skip (Down)", "Next (Up)"},
		style = {bg = Color3.fromRGB(16, 18, 24), text = Color3.new(1, 1, 1), accent = Color3.fromRGB(110, 255, 150), onAccent = Color3.fromRGB(16, 18, 24),
			button = Color3.fromRGB(50, 56, 70), fontBold = Enum.Font.GothamBold, corner = 12},
		steps = {
			{
				say = {keys = "Follow the arrow to the warehouse. Hold Shift to run.", pad = "Follow the arrow to the warehouse. Hold the left stick in to run.",
					touch = "Follow the arrow to the warehouse. Tap RUN to go faster."},
				done = function() return inWarehouse() or carrying() end,
				world = entrance,
				wait = 40,
			},
			{
				say = {keys = "Hold E to grab a cursed package.", pad = "Hold X to grab a cursed package.", touch = "Hold the button on a package to grab it."},
				done = carrying,
				world = package,
				wait = 40,
			},
			{
				say = function()
					return carrying() and "Carry it to your van's glowing zone to get paid." or "You dropped it. Grab a package again."
				end,
				done = function() return cash.Value > cashAtStart end,
				world = function()
					if carrying() then return van() end
					return package()
				end,
				wait = 60,
			},
		},
		byeTitle = "YOU KNOW THE JOB!",
		bye = "Deeper packages pay more. Watch out for the Guard!",
		place = function(size)
			-- On a phone it stays clear of the RUN button.
			local w = touch and math.clamp(size.X - 448, math.min(300, size.X - 24), 460) or math.min(460, size.X - 24)
			return (size.X - w) / 2, 70, w
		end,
		onEnd = function() Remotes.TutorialSeen:FireServer() end,
		onClose = function()
			learning = false
			refreshBanner()
		end,
	})
	refreshBanner()
end
task.spawn(function()
	if player:WaitForChild("leaderstats", 60) and player:GetAttribute("Learning") then
		player.leaderstats:WaitForChild("Cash", 10)
		startTutorial()
	end
end)
