-- Settings: the player's own choices (graphics level, camera speed, sound
-- volume). Every client module reads them from here; they are saved with
-- the colony so they come back next time.
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")

local Config = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("Config"))

local Settings = {}
Settings.graphics = UserInputService.PreferredInput == Enum.PreferredInput.Touch and "Medium" or "High"
Settings.camSens = 1
Settings.volume = 1
local changed = Instance.new("BindableEvent")
Settings.Changed = changed.Event
local loaded = false
local net = nil

function Settings.gfx()
	return Config.GRAPHICS[Settings.graphics] or Config.GRAPHICS.High
end

local function apply()
	Lighting.GlobalShadows = Settings.gfx().Shadows
	changed:Fire()
end

local function send()
	if net then
		net.get("Interact"):FireServer("Settings", { g = Settings.graphics, c = Settings.camSens, v = Settings.volume })
	end
end

function Settings.set(key: string, value: any)
	if key == "graphics" and Config.GRAPHICS[value] then
		Settings.graphics = value
	elseif key == "camSens" and typeof(value) == "number" then
		Settings.camSens = math.clamp(math.round(value * 10) / 10, 0.3, 2.5)
	elseif key == "volume" and typeof(value) == "number" then
		Settings.volume = math.clamp(math.round(value * 10) / 10, 0, 1)
	else
		return
	end
	apply()
	send()
end

-- the first colony state from the server carries the saved settings
function Settings.load(saved, netModule)
	net = netModule
	if loaded then
		return
	end
	loaded = true
	if type(saved) == "table" then
		if Config.GRAPHICS[saved.g] then
			Settings.graphics = saved.g
		end
		if typeof(saved.c) == "number" then
			Settings.camSens = math.clamp(saved.c, 0.3, 2.5)
		end
		if typeof(saved.v) == "number" then
			Settings.volume = math.clamp(saved.v, 0, 1)
		end
	end
	apply()
end

return Settings
