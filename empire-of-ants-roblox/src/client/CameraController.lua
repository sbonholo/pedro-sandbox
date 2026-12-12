-- CameraController: Fortnite-style third-person camera that follows the
-- queen from behind, over the shoulder. Works above ground and inside
-- tunnels (pulls in when walls are close so the queen stays visible).
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Cam = {}
local Settings = require(script.Parent:WaitForChild("Settings"))

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera

local yaw, pitch = 0, -0.28
local zoom = 14
local curDist = 14
local underground = false
local menuOpen = false
local shake = 0
local MOUSE_SENS = 0.0034
local TOUCH_SENS = 0.0062
local STICK_SENS = 2.6
local PITCH_MIN, PITCH_MAX = -1.35, 0.95

local castParams = RaycastParams.new()
castParams.FilterType = Enum.RaycastFilterType.Exclude
local upParams = RaycastParams.new()
upParams.FilterType = Enum.RaycastFilterType.Include
upParams.FilterDescendantsInstances = { workspace.Terrain }

local touches = {}

function Cam.setMenuOpen(v: boolean)
	menuOpen = v
end

function Cam.isUnderground(): boolean
	return underground
end

function Cam.getYaw(): number
	return yaw
end

function Cam.getPitch(): number
	return pitch
end

function Cam.addShake(a: number)
	shake = math.max(shake, a)
end

local function refreshFilter()
	local list = { workspace:FindFirstChild("ClientAnts"), workspace:FindFirstChild("ClientFX") }
	local world = workspace:FindFirstChild("World")
	if world and world:FindFirstChild("Grass") then
		table.insert(list, world.Grass)
	end
	if workspace:FindFirstChild("Food") then
		table.insert(list, workspace.Food)
	end
	if workspace:FindFirstChild("Colonies") then
		table.insert(list, workspace.Colonies)
	end
	if world and world:FindFirstChild("Boundary") then
		table.insert(list, world.Boundary)
	end
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(list, p.Character)
		end
	end
	castParams.FilterDescendantsInstances = list
end

function Cam.start()
	local stick = ReplicatedStorage:WaitForChild("Inputs"):WaitForChild("PlayContext"):WaitForChild("CameraStick")

	UserInputService.InputChanged:Connect(function(input, gp)
		if input.UserInputType == Enum.UserInputType.MouseWheel and not gp and not menuOpen then
			zoom = math.clamp(zoom - input.Position.Z * 2, 7, 30)
		end
	end)
	UserInputService.TouchStarted:Connect(function(touch, gp)
		if gp then
			return
		end
		local vp = camera.ViewportSize
		if touch.Position.X > vp.X * 0.38 then
			touches[touch] = touch.Position
		end
	end)
	UserInputService.TouchMoved:Connect(function(touch)
		local last = touches[touch]
		if last and not menuOpen then
			local d = touch.Position - last
			touches[touch] = touch.Position
			yaw -= d.X * TOUCH_SENS * Settings.camSens
			pitch = math.clamp(pitch - d.Y * TOUCH_SENS * Settings.camSens, PITCH_MIN, PITCH_MAX)
		end
	end)
	UserInputService.TouchEnded:Connect(function(touch)
		touches[touch] = nil
	end)

	local filterT = 0
	RunService:BindToRenderStep("EmpireCamera", Enum.RenderPriority.Camera.Value + 1, function(dt)
		camera.CameraType = Enum.CameraType.Scriptable
		camera.FieldOfView = 72
		if menuOpen then
			UserInputService.MouseBehavior = Enum.MouseBehavior.Default
			UserInputService.MouseIconEnabled = true
		else
			UserInputService.MouseBehavior = Enum.MouseBehavior.LockCenter
			UserInputService.MouseIconEnabled = false
			local md = UserInputService:GetMouseDelta()
			yaw -= md.X * MOUSE_SENS * Settings.camSens
			pitch = math.clamp(pitch - md.Y * MOUSE_SENS * Settings.camSens, PITCH_MIN, PITCH_MAX)
			local s = stick:GetState()
			if typeof(s) == "Vector2" and s.Magnitude > 0.12 then
				yaw -= s.X * STICK_SENS * Settings.camSens * dt
				pitch = math.clamp(pitch + s.Y * STICK_SENS * Settings.camSens * 0.7 * dt, PITCH_MIN, PITCH_MAX)
			end
		end

		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart
		if not root then
			return
		end
		filterT -= dt
		if filterT <= 0 then
			filterT = 1
			refreshFilter()
		end

		local up = workspace:Raycast(root.Position, Vector3.new(0, 90, 0), upParams)
		underground = up ~= nil

		local rot = CFrame.Angles(0, yaw, 0) * CFrame.Angles(pitch, 0, 0)
		local right = (CFrame.Angles(0, yaw, 0)).RightVector
		local shoulder = underground and 0.7 or 1.3
		local focus = root.Position + Vector3.new(0, underground and 1.4 or 2.0, 0) + right * shoulder
		local want = underground and math.min(zoom, 9) or zoom
		local back = rot.LookVector * -1
		local hit = workspace:Spherecast(focus, 0.9, back * want, castParams)
		local target = want
		if hit then
			target = math.max(1.6, hit.Distance - 0.25)
		end
		if target < curDist then
			curDist = target + (curDist - target) * math.exp(-30 * dt)
		else
			curDist = target + (curDist - target) * math.exp(-4 * dt)
		end
		local camPos = focus + back * curDist
		local cf = CFrame.lookAt(camPos, camPos + rot.LookVector)
		if shake > 0.001 then
			shake *= math.exp(-8 * dt)
			cf *= CFrame.Angles((math.random() - 0.5) * shake, (math.random() - 0.5) * shake, 0)
		end
		camera.CFrame = cf
		camera.Focus = CFrame.new(focus)
	end)
end

function Cam.snapBehind(char: Model)
	local root = char:WaitForChild("HumanoidRootPart", 5) :: BasePart
	if root then
		local lv = root.CFrame.LookVector
		yaw = math.atan2(-lv.X, -lv.Z)
		pitch = -0.28
	end
end

return Cam
