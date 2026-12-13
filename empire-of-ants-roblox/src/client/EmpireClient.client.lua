-- Empire of Ants: client entry point.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ScriptContext = game:GetService("ScriptContext")

local player = Players.LocalPlayer
local shared = ReplicatedStorage:WaitForChild("Empire")
local client = ReplicatedStorage:WaitForChild("EmpireClient")

local Config = require(shared:WaitForChild("Config"))
local Net = require(shared:WaitForChild("Net"))
local AntRig = require(shared:WaitForChild("AntRig"))
local Cam = require(client:WaitForChild("CameraController"))
local Animator = require(client:WaitForChild("Animator"))
local Renderer = require(client:WaitForChild("AntRenderer"))
local Effects = require(client:WaitForChild("Effects"))
local Controls = require(client:WaitForChild("Controls"))
local UI = require(client:WaitForChild("UI"))

UI.start({ Config = Config, Net = Net, Cam = Cam, getContext = Controls.getContext })
local StoreUI = require(client:WaitForChild("StoreUI"))
StoreUI.start({ Config = Config, Net = Net, Cam = Cam, UI = UI })
UI.storeOpen = StoreUI.isOpen
UI.openStore = StoreUI.open
UI.onMenuOpened = function()
	Controls.setDigging(false)
end
Cam.start()
Animator.start()
Renderer.start({ AntRig = AntRig, Config = Config, Animator = Animator, Net = Net })
Effects.start(Cam)
Controls.start({ Config = Config, Net = Net, Cam = Cam, UI = UI, Renderer = Renderer })
Effects.startAudio(Cam, Controls.isDigging)
Effects.startWeather(Cam)

-- Roblox's default footstep and jump sounds are for humans, not ants
local function silenceHumanSounds(char: Model)
	local rcs = player:WaitForChild("PlayerScripts"):FindFirstChild("RbxCharacterSounds")
	if rcs and rcs:IsA("BaseScript") then
		rcs.Enabled = false
	end
	local root = char:WaitForChild("HumanoidRootPart", 5)
	if root then
		task.wait(0.5)
		for _, s in root:GetChildren() do
			if s:IsA("Sound") then
				s:Destroy()
			end
		end
	end
end

Net.get("DigFX").OnClientEvent:Connect(function(pos, mat, radius)
	Effects.digBurst(pos, mat, radius or 4, Cam)
end)
local BIG = { Beetle = 3, Spider = 3, Grasshopper = 2.2, Earthworm = 2.2, Caterpillar = 2, Cricket = 2, Butterfly = 1.6, Ladybug = 1.4, PillBug = 1.6, Dig = 2 }
Net.get("Event").OnClientEvent:Connect(function(kind, pos, who)
	if typeof(pos) ~= "Vector3" then
		return
	end
	if kind == "death" then
		Effects.puff(pos, BIG[who] or 1.2)
	elseif kind == "conquer" then
		Effects.puff(pos, 6)
	elseif kind == "join" or kind == "dewing" then
		Effects.puff(pos, 1.5)
	elseif kind == "discovery" then
		Effects.sparkle(pos)
	end
end)

-- soft local glow around your own queen so tunnels are readable but still dark
local glow: PointLight? = nil
local function onCharacter(char: Model)
	task.spawn(silenceHumanSounds, char)
	Cam.snapBehind(char)
	local head = char:WaitForChild("Head", 5)
	if head then
		glow = Instance.new("PointLight")
		glow.Name = "TunnelGlow"
		glow.Color = Color3.fromRGB(255, 214, 170)
		glow.Brightness = 0.6
		glow.Range = 18
		glow.Shadows = false
		glow.Enabled = false
		glow.Parent = head
	end
end
task.spawn(function()
	while true do
		task.wait(0.4)
		if glow and glow.Parent then
			glow.Enabled = Cam.isUnderground()
		end
	end
end)
player.CharacterAdded:Connect(onCharacter)
if player.Character then
	onCharacter(player.Character)
end

-- friendly error toast instead of silent breakage
local lastErr = 0
ScriptContext.Error:Connect(function(message, trace, src)
	if os.clock() - lastErr > 10 then
		lastErr = os.clock()
		UI.toast("Oops, something glitched. Keep playing; it should fix itself.", "warn")
	end
end)

UI.toast("Welcome, Queen! Find a spot in your patch of the forest floor and hold F to dig.", "goal")
