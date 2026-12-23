-- CURSED CARGO game manager (server): players and their vans, Cash, carrying packages,
-- the curses, depositing, the upgrade shop and the Shove Baton. The server decides everything.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local CollectionService = game:GetService("CollectionService")
local ProximityPromptService = game:GetService("ProximityPromptService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Data = require(script.Parent:WaitForChild("DataStoreManager"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local ServerEvents = ServerStorage:WaitForChild("ServerEvents")
local ToolsFolder = ReplicatedStorage:WaitForChild("Tools")

local LoadingBay = workspace:WaitForChild("LoadingBay")
local PlotsFolder = LoadingBay:WaitForChild("Plots")
local ShopFolder = LoadingBay:WaitForChild("Shop")

local TAG = "CursedPackage"
local carrying = {}  -- [player] = {package parts, first picked first}
local sprinting = {} -- [player] = true while running
local playerPlot = {} -- [player] = plot model
local lastShove = {}

local function now() return workspace:GetServerTimeNow() end

local function notify(player, text, kind)
	Remotes.Notify:FireClient(player, text, kind or "info")
end

local function getHumanoid(player)
	local c = player.Character
	return c and c:FindFirstChildOfClass("Humanoid"), c and c:FindFirstChild("HumanoidRootPart")
end

-- ---------- Cash ----------
local function setCash(player, value)
	local d = Data.get(player)
	if not d then return end
	d.cash = math.max(0, math.floor(value))
	local ls = player:FindFirstChild("leaderstats")
	if ls and ls:FindFirstChild("Cash") then ls.Cash.Value = d.cash end
	Data.markDirty(player)
end

local saveQueued = {}
local function saveSoon(player)
	if saveQueued[player] then return end
	saveQueued[player] = true
	task.delay(6, function()
		saveQueued[player] = nil
		if player.Parent then Data.save(player.UserId) end
	end)
end

-- ---------- Tools ----------
local function ownsTool(player, name)
	local c = player.Character
	local bp = player:FindFirstChild("Backpack")
	return (c and c:FindFirstChild(name) ~= nil) or (bp and bp:FindFirstChild(name) ~= nil)
end

local function holdingTool(player, name)
	local c = player.Character
	local t = c and c:FindFirstChild(name)
	return t ~= nil and t:IsA("Tool")
end

local function dampened(player)
	return holdingTool(player, "CurseDampener")
end

local function giveTool(player, name)
	local template = ToolsFolder:FindFirstChild(name)
	if not template then return end
	local gear = player:FindFirstChild("StarterGear")
	if gear and not gear:FindFirstChild(name) then template:Clone().Parent = gear end
	local bp = player:FindFirstChild("Backpack")
	if bp and not ownsTool(player, name) then template:Clone().Parent = bp end
end

-- ---------- Movement (speed and jumping) ----------
local function refreshMovement(player)
	local hum = getHumanoid(player)
	if not hum then return end
	local list = carrying[player] or {}
	local mult, noJump = 1, false
	local damp = dampened(player)
	for _, pkg in ipairs(list) do
		local def = Config.Packages[pkg:GetAttribute("Type")]
		if def then
			local m = def.speedMult
			if def.noJump and damp then m = 1 - (1 - m) * (1 - Config.Tools.CurseDampener.strength) end
			mult *= m
			if def.noJump then noJump = true end
		end
	end
	local speed = Config.BaseWalkSpeed * mult
	if #list > 0 and ownsTool(player, "SpeedTrolley") then speed += Config.Tools.SpeedTrolley.speedBonus end
	if sprinting[player] then speed += Config.SprintBonus end
	if player:GetAttribute("Stunned") then speed = 0 end
	hum.WalkSpeed = speed
	hum.JumpHeight = noJump and 0 or Config.BaseJumpHeight
	hum.JumpPower = noJump and 0 or 50
end

-- What the curse banner on the player's screen says.
local function refreshCarryInfo(player)
	local list = carrying[player] or {}
	local lines, value = {}, 0
	for _, pkg in ipairs(list) do
		local def = Config.Packages[pkg:GetAttribute("Type")]
		if def then
			table.insert(lines, def.display .. ": " .. def.curse)
			value += def.value
		end
	end
	player:SetAttribute("Carrying", #list)
	player:SetAttribute("CarryValue", value)
	player:SetAttribute("CurseText", table.concat(lines, "\n"))
	refreshMovement(player)
end

-- ---------- Carrying ----------
local function isCarriedBy(pkg, player)
	return pkg.Parent ~= nil and pkg:GetAttribute("Carrier") == player.UserId
end

-- Stacks the carried packages in front of the player.
local function layoutCarry(player)
	local _, root = getHumanoid(player)
	if not root then return end
	local height = 0
	for _, pkg in ipairs(carrying[player] or {}) do
		local w = pkg:FindFirstChild("CarryWeld")
		if w then w:Destroy() end
		pkg.CFrame = root.CFrame * CFrame.new(0, -0.6 + height + pkg.Size.Y / 2, -2.6)
		height += pkg.Size.Y + 0.1
		local weld = Instance.new("WeldConstraint")
		weld.Name = "CarryWeld"
		weld.Part0 = root
		weld.Part1 = pkg
		weld.Parent = pkg
	end
end

local startCurse -- defined below

local function pickup(player, pkg, force)
	local hum, root = getHumanoid(player)
	if not hum or hum.Health <= 0 or not root then return end
	if player:GetAttribute("Stunned") then return end
	if (pkg:GetAttribute("Carrier") or 0) ~= 0 then return end
	if not force and (pkg.Position - root.Position).Magnitude > 16 then return end
	local list = carrying[player] or {}
	carrying[player] = list
	if #list >= Config.MaxCarry then
		notify(player, "Your arms are full! Take these to your van.", "warn")
		return
	end
	local def = Config.Packages[pkg:GetAttribute("Type")]
	if not def then return end
	pkg.Anchored = false
	pkg.CanCollide = false
	pkg.Massless = true
	pkg:SetAttribute("Carrier", player.UserId)
	pkg:SetAttribute("DroppedAt", 0)
	local prompt = pkg:FindFirstChildOfClass("ProximityPrompt")
	if prompt then prompt.Enabled = false end
	table.insert(list, pkg)
	layoutCarry(player)
	refreshCarryInfo(player)
	notify(player, "Picked up " .. def.display .. " ($" .. def.value .. "). " .. def.curse, "curse")
	startCurse(player, pkg)
end

local function drop(player, pkg)
	local list = carrying[player]
	if not list then return end
	local idx = table.find(list, pkg)
	if not idx then return end
	table.remove(list, idx)
	local w = pkg:FindFirstChild("CarryWeld")
	if w then w:Destroy() end
	if pkg.Parent then
		local _, root = getHumanoid(player)
		if root then pkg.CFrame = root.CFrame * CFrame.new(math.random(-10, 10) / 10, 0.5, -3.2) end
		pkg.Massless = false
		pkg.CanCollide = true
		pkg.Anchored = false
		pkg:SetAttribute("Carrier", 0)
		pkg:SetAttribute("DroppedAt", now())
		pcall(function() pkg:SetNetworkOwner(nil) end)
		local prompt = pkg:FindFirstChildOfClass("ProximityPrompt")
		if prompt then prompt.Enabled = true end
	end
	layoutCarry(player)
	refreshCarryInfo(player)
end

local function dropAll(player)
	local list = carrying[player]
	if not list then return end
	for i = #list, 1, -1 do drop(player, list[i]) end
end

-- Removes a package for good (deposited or exploded).
local function consume(player, pkg)
	local list = carrying[player]
	if list then
		local idx = table.find(list, pkg)
		if idx then table.remove(list, idx) end
	end
	pkg:SetAttribute("Carrier", -1)
	pkg:Destroy()
	layoutCarry(player)
	refreshCarryInfo(player)
end

-- ---------- Curses ----------
local function pulseRing(position, color, big)
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Anchored = true
	ring.CanCollide = false
	ring.CanQuery = false
	ring.CanTouch = false
	ring.Material = Enum.Material.Neon
	ring.Color = color
	ring.Transparency = 0.2
	ring.Size = Vector3.new(0.3, 2, 2)
	ring.CFrame = CFrame.new(position) * CFrame.Angles(0, 0, math.pi / 2)
	ring.Parent = workspace
	local size = big and 60 or 34
	TweenService:Create(ring, TweenInfo.new(0.9, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {Size = Vector3.new(0.3, size, size), Transparency = 1}):Play()
	Debris:AddItem(ring, 1)
end

local function explode(player, pkg)
	local def = Config.Packages.FragileReactor
	local pos = pkg.Position
	local boom = Instance.new("Explosion")
	boom.Position = pos
	boom.BlastPressure = 0
	boom.DestroyJointRadiusPercent = 0
	boom.BlastRadius = def.blastRadius
	boom.Parent = workspace
	pulseRing(pos, Color3.fromRGB(80, 255, 120), true)
	consume(player, pkg)
	-- Everyone close by is thrown and knocked over.
	for _, other in ipairs(Players:GetPlayers()) do
		local _, root = getHumanoid(other)
		if root then
			local offset = root.Position - pos
			if offset.Magnitude < def.blastRadius then
				local dir = offset.Magnitude > 0.1 and offset.Unit or Vector3.new(0, 1, 0)
				Remotes.Knockback:FireClient(other, dir * 55 + Vector3.new(0, 35, 0), 2)
				Remotes.Curse:FireClient(other, "Shake", 1)
			end
		end
	end
	notify(player, "BOOM! The Fragile Reactor exploded.", "bad")
end

local function makeStabilityBar(pkg)
	local bb = Instance.new("BillboardGui")
	bb.Name = "Stability"
	bb.Size = UDim2.fromOffset(120, 22)
	bb.StudsOffset = Vector3.new(0, pkg.Size.Y / 2 + 1.4, 0)
	bb.AlwaysOnTop = true
	bb.Parent = pkg
	local back = Instance.new("Frame")
	back.Size = UDim2.fromScale(1, 1)
	back.BackgroundColor3 = Color3.fromRGB(20, 20, 24)
	back.BorderSizePixel = 0
	back.Parent = bb
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(80, 255, 120)
	fill.BorderSizePixel = 0
	fill.Parent = back
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBold
	label.TextSize = 13
	label.TextColor3 = Color3.new(1, 1, 1)
	label.Text = "STABILITY 100%"
	label.Parent = back
	return bb
end

local function setStability(pkg, value)
	value = math.clamp(value, 0, 100)
	pkg:SetAttribute("Stability", value)
	local bb = pkg:FindFirstChild("Stability") or makeStabilityBar(pkg)
	local back = bb:FindFirstChildOfClass("Frame")
	local fill = back and back:FindFirstChild("Fill")
	if fill then
		fill.Size = UDim2.fromScale(value / 100, 1)
		fill.BackgroundColor3 = value > 50 and Color3.fromRGB(80, 255, 120) or Color3.fromRGB(255, 80, 60)
	end
	local label = back and back:FindFirstChildOfClass("TextLabel")
	if label then label.Text = "STABILITY " .. math.floor(value) .. "%" end
	return value
end

function startCurse(player, pkg)
	local kind = pkg:GetAttribute("Type")
	local def = Config.Packages[kind]
	if kind == "ScreamingBox" then
		task.spawn(function()
			local sound = pkg:FindFirstChild("Scream")
			if not sound then
				sound = Instance.new("Sound")
				sound.Name = "Scream"
				sound.SoundId = "rbxasset://sounds/uuhhh.mp3"
				sound.RollOffMaxDistance = 160
				sound.Parent = pkg
			end
			while isCarriedBy(pkg, player) do
				local damp = dampened(player)
				task.wait(def.interval * (damp and 2 or 1))
				if not isCarriedBy(pkg, player) then break end
				local loud = sprinting[player] == true
				sound.PlaybackSpeed = loud and 1.7 or 1
				sound.Volume = (loud and 2 or 1.2) * (dampened(player) and 0.5 or 1)
				sound:Play()
				pulseRing(pkg.Position, Color3.fromRGB(255, 40, 40), loud)
				Remotes.Curse:FireClient(player, "Scream", loud)
				if loud then player:SetAttribute("NoiseUntil", now() + def.noiseSeconds) end
			end
		end)
	elseif kind == "DizzyRelic" then
		task.spawn(function()
			while isCarriedBy(pkg, player) do
				local damp = dampened(player)
				task.wait(def.interval * (damp and 2 or 1))
				if not isCarriedBy(pkg, player) then break end
				local dur = def.duration * (dampened(player) and 0.5 or 1)
				pulseRing(pkg.Position, Color3.fromRGB(170, 80, 255), false)
				Remotes.Curse:FireClient(player, "Dizzy", dur)
			end
		end)
	elseif kind == "FragileReactor" then
		task.spawn(function()
			local stability = setStability(pkg, pkg:GetAttribute("Stability") or 100)
			local lastVy, minVy = 0, 0
			while isCarriedBy(pkg, player) do
				task.wait()
				local hum, root = getHumanoid(player)
				if not root or not hum then break end
				local vy = root.AssemblyLinearVelocity.Y
				local loss = 0
				-- A jump: the player suddenly shoots upward.
				if vy > 14 and lastVy < 5 then
					loss = def.jumpLoss
				end
				-- A hard landing: falling fast, then suddenly stopped.
				if vy < -5 then
					minVy = math.min(minVy, vy)
				elseif minVy < 0 and vy > -2 then
					if minVy < -def.hardLandingSpeed then loss = math.max(loss, def.jumpLoss) end
					minVy = 0
				end
				lastVy = vy
				if loss > 0 then
					loss *= dampened(player) and 0.5 or 1
					stability = setStability(pkg, stability - loss)
					Remotes.Curse:FireClient(player, "Shake", 0.5)
					if stability <= 0 then
						explode(player, pkg)
						break
					else
						notify(player, "Careful! Reactor stability " .. math.floor(stability) .. "%", "bad")
					end
				end
			end
		end)
	elseif kind == "GoldIdol" then
		if not pkg:FindFirstChild("Beacon") then
			local h = Instance.new("Highlight")
			h.Name = "Beacon"
			h.FillColor = Color3.fromRGB(255, 200, 40)
			h.OutlineColor = Color3.fromRGB(255, 255, 200)
			h.FillTransparency = 0.35
			h.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
			h.Parent = pkg
			local bb = Instance.new("BillboardGui")
			bb.Name = "BeaconLabel"
			bb.Size = UDim2.fromOffset(160, 30)
			bb.StudsOffset = Vector3.new(0, 3.5, 0)
			bb.AlwaysOnTop = true
			bb.Parent = pkg
			local t = Instance.new("TextLabel")
			t.Size = UDim2.fromScale(1, 1)
			t.BackgroundTransparency = 1
			t.Font = Enum.Font.GothamBlack
			t.TextSize = 18
			t.TextColor3 = Color3.fromRGB(255, 210, 60)
			t.TextStrokeTransparency = 0.3
			t.Text = "GOLD IDOL $500"
			t.Parent = bb
		end
		for _, other in ipairs(Players:GetPlayers()) do
			if other ~= player then notify(other, player.DisplayName .. " has the GOLD IDOL! Shove them to steal it.", "curse") end
		end
	end
end

-- ---------- Vans (plots) ----------
local function plotSign(plot, text)
	local sign = plot:FindFirstChild("Sign")
	local label = sign and sign:FindFirstChild("SurfaceGui") and sign.SurfaceGui:FindFirstChild("Label")
	if label then label.Text = text end
end

local function claimPlot(player)
	for _, plot in ipairs(PlotsFolder:GetChildren()) do
		if (plot:GetAttribute("OwnerId") or 0) == 0 then
			plot:SetAttribute("OwnerId", player.UserId)
			playerPlot[player] = plot
			plotSign(plot, player.DisplayName .. "'s Van")
			return plot
		end
	end
	return nil
end

local function releasePlot(player)
	local plot = playerPlot[player]
	if plot then
		plot:SetAttribute("OwnerId", 0)
		plotSign(plot, "Free Van")
	end
	playerPlot[player] = nil
end

local function deposit(player)
	local list = carrying[player]
	if not list or #list == 0 then return end
	local total, count = 0, #list
	for _, pkg in ipairs(list) do
		local def = Config.Packages[pkg:GetAttribute("Type")]
		total += def and def.value or 0
	end
	local mult = 1 + Config.StreakBonusPerExtra * (count - 1)
	local pay = math.floor(total * mult)
	local zone = playerPlot[player]:FindFirstChild("DepositZone")
	for i = #list, 1, -1 do
		local pkg = list[i]
		pkg:SetAttribute("Carrier", -1)
		pkg:Destroy()
	end
	carrying[player] = {}
	refreshCarryInfo(player)
	local d = Data.get(player)
	if d then setCash(player, d.cash + pay) end
	saveSoon(player)
	if zone then pulseRing(zone.Position + Vector3.new(0, 1, 0), Color3.fromRGB(80, 255, 120), true) end
	local msg = "+$" .. pay
	if count > 1 then msg ..= "  (" .. count .. " at once: x" .. mult .. " STREAK!)" end
	notify(player, msg, "cash")
end

-- Checks 6 times a second whether a carrier is standing in their own van's deposit zone.
task.spawn(function()
	while true do
		task.wait(0.15)
		for player, list in pairs(carrying) do
			if #list > 0 and playerPlot[player] then
				local zone = playerPlot[player]:FindFirstChild("DepositZone")
				local _, root = getHumanoid(player)
				if zone and root then
					local rel = zone.CFrame:PointToObjectSpace(root.Position)
					if math.abs(rel.X) <= zone.Size.X / 2 and math.abs(rel.Z) <= zone.Size.Z / 2 and rel.Y > -2 and rel.Y < 12 then
						deposit(player)
					end
				end
			end
		end
	end
end)

-- ---------- Shop ----------
local function buy(player, name)
	local def = Config.Tools[name]
	local d = Data.get(player)
	if not def or not d then return end
	if d.tools[name] then
		giveTool(player, name)
		notify(player, "You already own the " .. def.display .. ".", "info")
		return
	end
	if d.cash < def.price then
		notify(player, "You need $" .. (def.price - d.cash) .. " more for the " .. def.display .. ".", "bad")
		return
	end
	setCash(player, d.cash - def.price)
	d.tools[name] = true
	Data.markDirty(player)
	giveTool(player, name)
	saveSoon(player)
	notify(player, "Bought the " .. def.display .. "! " .. def.info, "cash")
end

-- ---------- Shove Baton ----------
local function wireBaton(tool)
	if tool:GetAttribute("Wired") then return end
	tool:SetAttribute("Wired", true)
	tool.Activated:Connect(function()
		local player = Players:GetPlayerFromCharacter(tool.Parent)
		if not player then return end
		local def = Config.Tools.ShoveBaton
		local t = os.clock()
		if (lastShove[player] or 0) + def.cooldown > t then
			notify(player, string.format("Baton recharging: %.1f s", lastShove[player] + def.cooldown - t), "info")
			return
		end
		local _, root = getHumanoid(player)
		if not root then return end
		local best, bestDist
		for _, other in ipairs(Players:GetPlayers()) do
			if other ~= player then
				local hum, oroot = getHumanoid(other)
				if hum and hum.Health > 0 and oroot then
					local offset = oroot.Position - root.Position
					local dist = offset.Magnitude
					if dist < def.range and (dist < 3 or root.CFrame.LookVector:Dot(offset.Unit) > 0.2) and (not bestDist or dist < bestDist) then
						best, bestDist = other, dist
					end
				end
			end
		end
		lastShove[player] = t
		Remotes.Curse:FireClient(player, "Cooldown", def.cooldown)
		if not best then return end
		local _, oroot = getHumanoid(best)
		local dir = (oroot.Position - root.Position)
		dir = Vector3.new(dir.X, 0, dir.Z)
		dir = dir.Magnitude > 0.1 and dir.Unit or root.CFrame.LookVector
		local had = #(carrying[best] or {})
		dropAll(best)
		Remotes.Knockback:FireClient(best, dir * def.force + Vector3.new(0, 30, 0), 1.2)
		notify(best, player.DisplayName .. " shoved you!" .. (had > 0 and " You dropped your packages." or ""), "bad")
		notify(player, "Shoved " .. best.DisplayName .. "!" .. (had > 0 and " Grab their loot!" or ""), "cash")
	end)
end

-- ---------- Players ----------
local function onCharacter(player, character)
	carrying[player] = {}
	sprinting[player] = nil
	player:SetAttribute("Stunned", nil)
	refreshCarryInfo(player)
	local hum = character:WaitForChild("Humanoid", 10)
	local root = character:WaitForChild("HumanoidRootPart", 10)
	if not hum or not root then return end
	local plot = playerPlot[player]
	local spawn = plot and plot:FindFirstChild("SpawnPoint")
	if spawn then
		task.defer(function() character:PivotTo(spawn.CFrame + Vector3.new(0, 4, 0)) end)
	end
	hum.Died:Connect(function() dropAll(player) end)
	character.ChildAdded:Connect(function(child)
		if child:IsA("Tool") then
			if child.Name == "ShoveBaton" then wireBaton(child) end
			refreshMovement(player)
		end
	end)
	character.ChildRemoved:Connect(function(child)
		if child:IsA("Tool") then refreshMovement(player) end
	end)
	refreshMovement(player)
end

local function onPlayer(player)
	local d = Data.load(player)
	if not player.Parent then return end
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local cash = Instance.new("IntValue")
	cash.Name = "Cash"
	cash.Value = d.cash
	cash.Parent = ls
	-- A brand-new player: their screen shows the tutorial, and the Guard leaves them alone for now.
	local learning = not d.tut
	if learning then
		player:SetAttribute("Learning", true)
		task.delay(Config.LearningSeconds, function()
			if player.Parent then player:SetAttribute("Learning", nil) end
		end)
	end
	ls.Parent = player
	if not claimPlot(player) then
		notify(player, "All 4 vans are taken. You'll get one when a player leaves.", "warn")
	end
	player.CharacterAdded:Connect(function(c) onCharacter(player, c) end)
	if player.Character then task.spawn(onCharacter, player, player.Character) end
	player:WaitForChild("Backpack", 10)
	for name in pairs(d.tools) do giveTool(player, name) end
	if not learning then
		notify(player, "Welcome to CURSED CARGO! Grab cursed packages in the warehouse and bring them to your van.", "info")
	end
end

Players.PlayerAdded:Connect(onPlayer)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(onPlayer, p) end

Players.PlayerRemoving:Connect(function(player)
	dropAll(player)
	carrying[player] = nil
	sprinting[player] = nil
	lastShove[player] = nil
	releasePlot(player)
	Data.release(player)
	-- Give a waiting player the free van.
	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= player and not playerPlot[other] then
			if claimPlot(other) then notify(other, "A van is free: it's yours now!", "cash") end
			break
		end
	end
end)

-- ---------- Requests from players ----------
ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
	local part = prompt.Parent
	if not part then return end
	if CollectionService:HasTag(part, TAG) then
		pickup(player, part)
	elseif part.Parent == ShopFolder and Config.Tools[part.Name] then
		buy(player, part.Name)
	end
end)

Remotes.Drop.OnServerEvent:Connect(function(player)
	local list = carrying[player]
	if list and #list > 0 then drop(player, list[#list]) end
end)

-- The tutorial was finished or skipped: never show it again.
Remotes.TutorialSeen.OnServerEvent:Connect(function(player)
	local d = Data.get(player)
	if not d or d.tut then return end
	d.tut = true
	player:SetAttribute("Learning", nil)
	Data.markDirty(player)
	saveSoon(player)
end)

Remotes.Sprint.OnServerEvent:Connect(function(player, on)
	sprinting[player] = on == true or nil
	refreshMovement(player)
end)

-- The Guard (GuardAI) catches a player: they drop everything.
ServerEvents:WaitForChild("ForceDrop").Event:Connect(function(player, reason)
	if not player or not player.Parent then return end
	local had = #(carrying[player] or {})
	dropAll(player)
	player:SetAttribute("Stunned", true)
	refreshMovement(player)
	notify(player, reason .. (had > 0 and " You dropped your packages!" or ""), "bad")
	task.delay(Config.Guard.stunSeconds, function()
		if player.Parent then
			player:SetAttribute("Stunned", nil)
			refreshMovement(player)
		end
	end)
end)

-- Studio-only test shortcut: in the command bar (Server view) run
-- game.ServerStorage.ServerEvents.DebugPickup:Fire(game.Players:GetPlayers()[1], "GoldIdol")
if game:GetService("RunService"):IsStudio() then
	local dbg = Instance.new("BindableEvent")
	dbg.Name = "DebugPickup"
	dbg.Parent = ServerEvents
	dbg.Event:Connect(function(player, kind)
		for _, pkg in ipairs(CollectionService:GetTagged(TAG)) do
			if pkg:GetAttribute("Carrier") == 0 and (not kind or pkg:GetAttribute("Type") == kind) then
				pickup(player, pkg, true)
				return
			end
		end
	end)
end

-- Keep plots tidy at start.
for _, plot in ipairs(PlotsFolder:GetChildren()) do
	plot:SetAttribute("OwnerId", 0)
	plotSign(plot, "Free Van")
end
for _, item in ipairs(ShopFolder:GetChildren()) do
	local def = Config.Tools[item.Name]
	local prompt = item:FindFirstChildOfClass("ProximityPrompt")
	if def and prompt then
		prompt.ActionText = "Buy $" .. def.price
		prompt.ObjectText = def.display
	end
end

