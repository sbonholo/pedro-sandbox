-- Puts cursed packages on the warehouse shelves. Deeper zones get rarer packages:
-- Workspace.Warehouse.SpawnNodes.Common / Rare / Mythic hold the shelf spots.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Templates = ReplicatedStorage:WaitForChild("Packages")
local Nodes = workspace:WaitForChild("Warehouse"):WaitForChild("SpawnNodes")

local TAG = "CursedPackage"
local active = Instance.new("Folder")
active.Name = "ActivePackages"
active.Parent = workspace

local function now() return workspace:GetServerTimeNow() end

local function countTier(tier)
	local n = 0
	for _, pkg in ipairs(CollectionService:GetTagged(TAG)) do
		if pkg:GetAttribute("Tier") == tier and pkg.Parent then n += 1 end
	end
	return n
end

local function spawnOne(tier)
	local folder = Nodes:FindFirstChild(tier)
	if not folder then return false end
	local free = {}
	for _, node in ipairs(folder:GetChildren()) do
		if node:IsA("BasePart") and not node:GetAttribute("Busy") then table.insert(free, node) end
	end
	if #free == 0 then return false end
	local node = free[math.random(#free)]
	local kinds = Config.TierPackages[tier]
	local kind = kinds[math.random(#kinds)]
	local template = Templates:FindFirstChild(kind)
	local def = Config.Packages[kind]
	if not template or not def then return false end

	local pkg = template:Clone()
	pkg.Name = kind
	pkg.Anchored = true
	pkg.CanCollide = true
	pkg.CFrame = node.CFrame * CFrame.new(0, pkg.Size.Y / 2 + 0.05, 0) * CFrame.Angles(0, math.random() * math.pi * 2, 0)
	pkg:SetAttribute("Type", kind)
	pkg:SetAttribute("Tier", tier)
	pkg:SetAttribute("Carrier", 0)
	pkg:SetAttribute("DroppedAt", 0)

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Pick up"
	prompt.ObjectText = def.display .. " ($" .. def.value .. ")"
	prompt.HoldDuration = 0.25
	prompt.MaxActivationDistance = 11
	prompt.RequiresLineOfSight = false
	prompt.KeyboardKeyCode = Enum.KeyCode.E
	prompt.Parent = pkg

	local glow = Instance.new("PointLight")
	glow.Color = Config.Tiers[tier].color
	glow.Range = tier == "Mythic" and 18 or 10
	glow.Brightness = tier == "Mythic" and 3 or 1.5
	glow.Parent = pkg

	node:SetAttribute("Busy", true)
	-- The shelf spot is free again once the package is taken.
	local conn
	conn = pkg:GetAttributeChangedSignal("Carrier"):Connect(function()
		if pkg:GetAttribute("Carrier") ~= 0 then
			node:SetAttribute("Busy", nil)
			conn:Disconnect()
		end
	end)
	pkg.Destroying:Connect(function() node:SetAttribute("Busy", nil) end)

	pkg.Parent = active
	CollectionService:AddTag(pkg, TAG)
	return true
end

-- Fill the shelves, then top them up every few seconds.
local order = {"Common", "Rare", "Mythic"}
while true do
	for _, tier in ipairs(order) do
		local want = Config.Tiers[tier].maxActive
		local have = countTier(tier)
		for _ = have + 1, want do
			if not spawnOne(tier) then break end
		end
	end
	-- Dropped packages left alone too long, or fallen out of the world, disappear.
	for _, pkg in ipairs(CollectionService:GetTagged(TAG)) do
		local dropped = pkg:GetAttribute("DroppedAt") or 0
		if pkg.Parent and pkg:GetAttribute("Carrier") == 0 and ((dropped > 0 and now() - dropped > Config.DroppedPackageLifetime) or pkg.Position.Y < -50) then
			pkg:Destroy()
		end
	end
	task.wait(Config.SpawnInterval)
end
