-- Net: one place that defines every remote the game uses.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local NAMES = {
	"DigState", -- client -> server: (active, direction, sizeIndex)
	"Interact", -- client -> server: (action, arg)
	"ColonyState", -- server -> owner: colony summary for HUD and menus
	"AntSnapshot", -- server -> client: packed positions of nearby ants
	"Toast", -- server -> client: (message, kind)
	"DigFX", -- server -> nearby clients: (position, material, radius)
	"WorldInfo", -- server -> all: plots and owners
	"Event", -- server -> nearby clients: (kind, position, who) e.g. a death puff
}

local Net = {}
local folder: Folder

if RunService:IsServer() then
	folder = ReplicatedStorage:FindFirstChild("EmpireRemotes") :: Folder
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "EmpireRemotes"
		folder.Parent = ReplicatedStorage
	end
	for _, n in NAMES do
		if not folder:FindFirstChild(n) then
			local r = Instance.new("RemoteEvent")
			r.Name = n
			r.Parent = folder
		end
	end
else
	folder = ReplicatedStorage:WaitForChild("EmpireRemotes") :: Folder
end

function Net.get(name: string): RemoteEvent
	return folder:WaitForChild(name) :: RemoteEvent
end

return Net
