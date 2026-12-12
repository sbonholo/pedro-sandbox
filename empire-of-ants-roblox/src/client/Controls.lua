-- Controls: queen movement extras on top of Roblox walking.
-- Hold Dig (F) = dig continuously toward where the camera looks; the queen
-- pushes into the tunnel as it opens. R = dig size. Space = climb walls.
-- Shift = run. E = interact (lay eggs / make chambers / bite / welcome a
-- queen). G = put soil back (fill a tunnel). Tab = colony. M = map.
-- Biting: E or a mouse click when a bug or enemy is near; hold to keep
-- biting. The queen turns to face what she bites.
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Controls = {}
local player = Players.LocalPlayer

local Config, Net, Cam, UI
local digging = false
local filling = false
local sizeIdx = 1
local sprinting = false
local climbHeld = false
local lastSentDir = Vector3.zero
local lastSendT = 0
local context = nil -- "Welcome" | "Bite" | "LayEgg" | "Designate" | nil
local biteHeld = false
local biteT = 0
local deps = {}

local wallParams = RaycastParams.new()
wallParams.FilterType = Enum.RaycastFilterType.Include

function Controls.isDigging(): boolean
	return digging or filling
end

function Controls.isFilling(): boolean
	return filling
end

function Controls.getSize(): number
	return sizeIdx
end

function Controls.getContext()
	return context
end

function Controls.digDirection(): Vector3
	local yaw = Cam.getYaw()
	local p = math.clamp((Cam.getPitch() + 0.2) * 1.4, math.rad(Config.DIG.PitchMin), math.rad(Config.DIG.PitchMax))
	return (CFrame.Angles(0, yaw, 0) * CFrame.Angles(p, 0, 0)).LookVector, p
end

local function humanoid(): Humanoid?
	local char = player.Character
	return char and char:FindFirstChildOfClass("Humanoid")
end

local function sendDig(force: boolean?)
	local dir = Controls.digDirection()
	local now = os.clock()
	local active = digging or filling
	if force or (active and (dir - lastSentDir).Magnitude > 0.05 and now - lastSendT > 0.08) then
		lastSentDir = dir
		lastSendT = now
		Net.get("DigState"):FireServer(active, dir, sizeIdx, filling and "fill" or "dig")
	end
end

-- hold G: put soil back in front of the queen
function Controls.setFilling(on: boolean)
	if on == filling then
		return
	end
	if on and (UI.isMenuOpen() or digging) then
		return
	end
	filling = on
	sendDig(true)
	UI.setFilling(on)
end

function Controls.setDigging(on: boolean)
	if on == digging then
		return
	end
	if on and UI.isMenuOpen() then
		return
	end
	if on and filling then
		filling = false
		UI.setFilling(false)
	end
	digging = on
	local hum = humanoid()
	if hum then
		hum.AutoRotate = not on
	end
	sendDig(true)
	UI.setDigging(on)
end

function Controls.cycleSize()
	sizeIdx = sizeIdx % #Config.DIG.Sizes + 1
	UI.setDigSize(sizeIdx)
	if digging then
		sendDig(true)
	end
end

-- Q: switch what the queen's next eggs become (only unlocked castes)
function Controls.cycleEgg()
	local state = UI.getState()
	if not state then
		return
	end
	local order = Config.CASTE_ORDER
	local i = table.find(order, state.nextCaste) or 1
	for step = 1, #order do
		local key = order[(i - 1 + step) % #order + 1]
		local pass = Config.CASTES[key].Pass
		if state.level >= Config.CASTES[key].Level and (not pass or (state.passes and state.passes[pass])) then
			if key ~= state.nextCaste then
				Net.get("Interact"):FireServer("SetCaste", key)
				state.nextCaste = key
				UI.toast("Next eggs: " .. Config.CASTES[key].Display .. ". " .. Config.CASTES[key].Desc, "info")
			else
				UI.toast("Only workers so far. Scouts unlock at 5 ants, soldiers at 12.", "info")
			end
			return
		end
	end
end

-- bite the closest enemy and turn to face it
function Controls.bite(): boolean
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart
	local e = root and deps.Renderer and deps.Renderer.nearestEnemy(root.Position, Config.RAIDS.QueenBiteRange)
	if not e then
		return false
	end
	local to = Vector3.new(e.cur.X - root.Position.X, 0, e.cur.Z - root.Position.Z)
	if to.Magnitude > 0.1 then
		root.CFrame = CFrame.lookAt(root.Position, root.Position + to)
	end
	Net.get("Interact"):FireServer("Bite")
	biteT = Config.RAIDS.QueenBiteCooldown
	return true
end

function Controls.interact()
	if context == "Welcome" then
		Net.get("Interact"):FireServer("Welcome")
	elseif context == "Bite" then
		Controls.bite()
	elseif context == "LayEgg" then
		Net.get("Interact"):FireServer("LayEgg")
	elseif context == "Designate" then
		UI.openChamberPicker()
	else
		UI.toast("Nothing to use here. Dig a big room underground (R = Chamber size), then press E inside it.", "info")
	end
end

-- share of open space around a point (client copy of the server check)
local function airFraction(center: Vector3, radius: number): number
	local region = Region3.new(center - Vector3.one * radius, center + Vector3.one * radius):ExpandToGrid(4)
	local ok, _, occ = pcall(function()
		return workspace.Terrain:ReadVoxels(region, 4)
	end)
	if not ok or not occ then
		return 0
	end
	local size = occ.Size
	local minP = region.CFrame.Position - region.Size / 2
	local air, total = 0, 0
	for ix = 1, size.X do
		for iy = 1, size.Y do
			for iz = 1, size.Z do
				local p = minP + Vector3.new(ix - 0.5, iy - 0.5, iz - 0.5) * 4
				if (p - center).Magnitude <= radius then
					total += 1
					if occ[ix][iy][iz] < 0.5 then
						air += 1
					end
				end
			end
		end
	end
	return total > 0 and air / total or 0
end

local function updateContext()
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart
	local state = UI.getState()
	if not root or not state then
		context = nil
		return
	end
	local p = root.Position
	if state.joinQueen and Vector3.new(state.joinQueen.X - p.X, 0, state.joinQueen.Z - p.Z).Magnitude < 11 then
		context = "Welcome"
		return
	end
	if deps.Renderer and deps.Renderer.nearestEnemy(p, Config.RAIDS.QueenBiteRange) then
		context = "Bite"
		return
	end
	local inside = nil
	for _, ch in state.chambers do
		if (ch.pos - p).Magnitude < 14 then
			inside = ch
			break
		end
	end
	if inside then
		context = inside.type == "Queen" and "LayEgg" or nil
		UI.setRoom(inside.type)
		return
	end
	UI.setRoom(nil)
	if Cam.isUnderground() and airFraction(p + Vector3.new(0, 3, 0), Config.CHAMBER_CHECK_RADIUS) >= Config.CHAMBER_MIN_AIR then
		context = "Designate"
	else
		context = nil
	end
end

function Controls.start(d)
	deps = d
	Config, Net, Cam, UI = d.Config, d.Net, d.Cam, d.UI
	local ctx = ReplicatedStorage:WaitForChild("Inputs"):WaitForChild("PlayContext")
	local function act(name)
		return ctx:WaitForChild(name) :: InputAction
	end
	act("Dig").Pressed:Connect(function()
		Controls.setDigging(true)
	end)
	act("Dig").Released:Connect(function()
		Controls.setDigging(false)
	end)
	act("Interact").Pressed:Connect(function()
		if not UI.isMenuOpen() then
			biteHeld = context == "Bite"
			Controls.interact()
		end
	end)
	act("Interact").Released:Connect(function()
		biteHeld = false
	end)
	-- a mouse click also bites when something is close enough
	UserInputService.InputBegan:Connect(function(input, processed)
		if input.UserInputType == Enum.UserInputType.MouseButton1 and not processed and not UI.isMenuOpen() and context == "Bite" then
			biteHeld = true
			Controls.bite()
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			biteHeld = false
		end
	end)
	act("Sprint").Pressed:Connect(function()
		sprinting = not sprinting or not UI.isTouch()
		UI.setSprint(sprinting)
	end)
	act("Sprint").Released:Connect(function()
		if not UI.isTouch() then
			sprinting = false
			UI.setSprint(false)
		end
	end)
	task.spawn(function()
		local fill = ctx:WaitForChild("Fill", 30)
		if fill then
			fill.Pressed:Connect(function()
				Controls.setFilling(true)
			end)
			fill.Released:Connect(function()
				Controls.setFilling(false)
			end)
		end
	end)
	act("DigSize").Pressed:Connect(Controls.cycleSize)
	-- Z: undo the last dig
	task.spawn(function()
		local undo = ctx:WaitForChild("Undo", 30)
		if undo then
			undo.Pressed:Connect(function()
				if not UI.isMenuOpen() then
					Controls.setDigging(false)
					Net.get("Interact"):FireServer("UndoDig")
				end
			end)
		end
	end)
	local egg = ctx:FindFirstChild("EggType")
	if egg then
		egg.Pressed:Connect(Controls.cycleEgg)
	end
	act("Colony").Pressed:Connect(function()
		UI.toggleColony()
	end)
	act("Map").Pressed:Connect(function()
		UI.toggleMap()
	end)
	act("Climb").Pressed:Connect(function()
		climbHeld = true
	end)
	act("Climb").Released:Connect(function()
		climbHeld = false
	end)

	wallParams.FilterDescendantsInstances = { workspace.Terrain, workspace:WaitForChild("World") }

	local ctxT = 0
	RunService:BindToRenderStep("EmpireQueenControl", Enum.RenderPriority.Input.Value + 2, function(dt)
		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if not root or not hum or hum.Health <= 0 then
			return
		end
		ctxT -= dt
		if ctxT <= 0 then
			ctxT = 0.25
			updateContext()
		end
		-- holding bite keeps biting
		biteT -= dt
		if biteHeld and biteT <= 0 and not Controls.bite() then
			biteT = 0.2
		end
		local v = root.AssemblyLinearVelocity
		local state = UI.getState()
		local speedMul = (1 + 0.12 * (state and state.upgrades and state.upgrades.QueenSpeed or 0)) * (state and state.speciesSpeed or 1)
		if filling then
			sendDig(false)
			local dir = Controls.digDirection()
			local flat = Vector3.new(dir.X, 0, dir.Z)
			if flat.Magnitude > 0.01 then
				local cur = root.CFrame.LookVector
				local want = cur:Lerp(flat.Unit, 1 - math.exp(-10 * dt))
				if want.Magnitude > 0.01 then
					root.CFrame = CFrame.lookAt(root.Position, root.Position + Vector3.new(want.X, 0, want.Z))
				end
			end
		end
		if digging then
			sendDig(false)
			local dir, pitch = Controls.digDirection()
			local flat = Vector3.new(dir.X, 0, dir.Z)
			if flat.Magnitude > 0.01 then
				flat = flat.Unit
				-- face the dig direction
				local cur = root.CFrame.LookVector
				local want = cur:Lerp(flat, 1 - math.exp(-10 * dt))
				if want.Magnitude > 0.01 then
					root.CFrame = CFrame.lookAt(root.Position, root.Position + Vector3.new(want.X, 0, want.Z))
				end
			end
			hum.WalkSpeed = Config.QUEEN.DigPush
			local push = math.cos(pitch)
			if push > 0.15 then
				hum:Move(flat * push, false)
			else
				hum:Move(Vector3.zero, false)
			end
			if pitch > 0.2 then
				root.AssemblyLinearVelocity = Vector3.new(v.X, math.max(v.Y, Config.QUEEN.ClimbSpeed * math.sin(pitch) * 0.9), v.Z)
			end
			char:SetAttribute("BodyPitch", math.clamp(pitch * 0.6, -0.6, 0.5))
		else
			hum.WalkSpeed = (sprinting and Config.QUEEN.SprintSpeed or Config.QUEEN.WalkSpeed) * speedMul
			char:SetAttribute("BodyPitch", (char:GetAttribute("BodyPitch") or 0) * math.exp(-6 * dt))
			-- climbing: hold Space (or the jump button) against a steep wall
			local wantsClimb = climbHeld or (UI.isTouch() and hum.Jump)
			if wantsClimb then
				local look = root.CFrame.LookVector
				local dirs = { look, -look, root.CFrame.RightVector, -root.CFrame.RightVector }
				local wall = nil
				for i, d in dirs do
					local hit = workspace:Raycast(root.Position, d * (i == 1 and 4 or 3), wallParams)
					if hit and math.abs(hit.Normal.Y) < 0.75 then
						wall = hit
						break
					end
				end
				if wall then
					root.AssemblyLinearVelocity = Vector3.new(v.X * 0.6, Config.QUEEN.ClimbSpeed, v.Z * 0.6) - wall.Normal * 2
					char:SetAttribute("BodyPitch", 0.45)
				end
			end
		end
	end)

	player.CharacterAdded:Connect(function(char)
		digging = false
		filling = false
		UI.setDigging(false)
		UI.setFilling(false)
	end)
end

return Controls
