-- The Facility Guard: walks a patrol route through the warehouse. It chases anyone it hears
-- (a Screaming Box carried while sprinting) or sees carrying a package. If it catches you, you drop everything.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local PathfindingService = game:GetService("PathfindingService")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local ForceDrop = ServerStorage:WaitForChild("ServerEvents"):WaitForChild("ForceDrop")
local Warehouse = workspace:WaitForChild("Warehouse")
local guard = Warehouse:WaitForChild("Guard")
local root = guard.PrimaryPart or guard:WaitForChild("Root")
local eyes = guard:FindFirstChild("Eyes")
local bounds = Warehouse:WaitForChild("Bounds") -- a big see-through part covering the inside of the warehouse

local G = Config.Guard
local HEIGHT = root.Position.Y -- the guard keeps its feet on the floor
local waypoints = {}
for _, p in ipairs(Warehouse:WaitForChild("GuardWaypoints"):GetChildren()) do table.insert(waypoints, p) end
table.sort(waypoints, function(a, b) return a.Name < b.Name end)

local function now() return workspace:GetServerTimeNow() end

local function inside(pos)
	local rel = bounds.CFrame:PointToObjectSpace(pos)
	local s = bounds.Size / 2
	return math.abs(rel.X) <= s.X and math.abs(rel.Y) <= s.Y and math.abs(rel.Z) <= s.Z
end

local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude

local function canSee(character, targetRoot)
	local from = root.Position + Vector3.new(0, 2, 0)
	local offset = targetRoot.Position - from
	if offset.Magnitude > G.sightRange then return false end
	rayParams.FilterDescendantsInstances = {guard, workspace:FindFirstChild("ActivePackages")}
	local hit = workspace:Raycast(from, offset, rayParams)
	return hit == nil or hit.Instance:IsDescendantOf(character)
end

local ignoreUntil = {} -- [player] = time; the guard leaves a caught player alone for a moment

local function pickTarget()
	local best, bestScore
	for _, player in ipairs(Players:GetPlayers()) do
		local c = player.Character
		local hum = c and c:FindFirstChildOfClass("Humanoid")
		local r = c and c:FindFirstChild("HumanoidRootPart")
		if hum and hum.Health > 0 and r and not player:GetAttribute("Learning") and inside(r.Position) and (ignoreUntil[player] or 0) < os.clock() then
			local dist = (r.Position - root.Position).Magnitude
			local noisy = (player:GetAttribute("NoiseUntil") or 0) > now()
			local carrying = (player:GetAttribute("Carrying") or 0) > 0
			local score
			if noisy then
				score = dist - 1000 -- heard you: always goes for the noisiest
			elseif carrying and canSee(c, r) then
				score = dist
			end
			if score and (not bestScore or score < bestScore) then best, bestScore = player, score end
		end
	end
	return best
end

-- Movement along a list of points.
local route = {}
local routeAt = 1
local speed = G.patrolSpeed
local patrolIndex = 1
local target = nil
local pauseUntil = 0

local function setRoute(points)
	route = points
	routeAt = 1
end

local function pathTo(goal)
	local path = PathfindingService:CreatePath({AgentRadius = 2.5, AgentHeight = 6, AgentCanJump = false, WaypointSpacing = 6})
	local ok = pcall(function() path:ComputeAsync(root.Position, goal) end)
	if ok and path.Status == Enum.PathStatus.Success then
		local pts = {}
		for _, wp in ipairs(path:GetWaypoints()) do table.insert(pts, wp.Position) end
		return pts
	end
	return {goal}
end

local function setAlert(on)
	if eyes then eyes.Color = on and Color3.fromRGB(255, 40, 40) or Color3.fromRGB(255, 220, 120) end
	local light = guard:FindFirstChild("Flashlight", true)
	if light then light.Color = on and Color3.fromRGB(255, 80, 80) or Color3.fromRGB(255, 240, 200) end
	guard:SetAttribute("Chasing", on)
end

local alertSound = Instance.new("Sound")
alertSound.SoundId = "rbxasset://sounds/electronicpingshort.wav"
alertSound.PlaybackSpeed = 0.6
alertSound.Volume = 1.5
alertSound.RollOffMaxDistance = 120
alertSound.Parent = root

local function catch(player)
	local c = player.Character
	local r = c and c:FindFirstChild("HumanoidRootPart")
	if r then
		local away = Vector3.new(r.Position.X - root.Position.X, 0, r.Position.Z - root.Position.Z)
		away = away.Magnitude > 0.1 and away.Unit or root.CFrame.LookVector
		Remotes.Knockback:FireClient(player, away * G.knockback + Vector3.new(0, 25, 0), 1)
	end
	ForceDrop:Fire(player, "The Guard caught you!")
	ignoreUntil[player] = os.clock() + 5
	target = nil
	setAlert(false)
	pauseUntil = os.clock() + G.stunSeconds
	setRoute({})
end

-- Thinking: 4 times a second.
task.spawn(function()
	while true do
		task.wait(0.25)
		if os.clock() >= pauseUntil then
			local newTarget = pickTarget()
			if newTarget and newTarget ~= target then
				alertSound:Play()
			end
			target = newTarget
			if target then
				setAlert(true)
				speed = G.chaseSpeed
				local r = target.Character and target.Character:FindFirstChild("HumanoidRootPart")
				if r then
					if (r.Position - root.Position).Magnitude < G.catchDistance + 1 then
						catch(target)
					else
						setRoute(pathTo(r.Position))
					end
				end
			else
				setAlert(false)
				speed = G.patrolSpeed
				if #route == 0 or routeAt > #route then
					if #waypoints > 0 then
						patrolIndex = patrolIndex % #waypoints + 1
						setRoute(pathTo(waypoints[patrolIndex].Position))
					end
				end
			end
		end
	end
end)

-- Moving: every frame.
RunService.Heartbeat:Connect(function(dt)
	if os.clock() < pauseUntil then return end
	local goal = route[routeAt]
	if not goal then return end
	local pos = root.Position
	local flat = Vector3.new(goal.X, HEIGHT, goal.Z)
	local offset = flat - pos
	local dist = offset.Magnitude
	if dist < 0.6 then
		routeAt += 1
		return
	end
	local stepLen = math.min(dist, speed * dt)
	local newPos = pos + offset.Unit * stepLen
	guard:PivotTo(CFrame.lookAt(newPos, newPos + Vector3.new(offset.X, 0, offset.Z)))
	-- Catch check every frame while chasing.
	if target then
		local r = target.Character and target.Character:FindFirstChild("HumanoidRootPart")
		if r and (r.Position - newPos).Magnitude < G.catchDistance then catch(target) end
	end
end)
