-- Soil: the forest ground model. Used to build the world and to refill
-- a colony's tunnels when its player leaves the server. The top layer
-- changes with the forest region (moss, leaf litter, mud, stone, grass) and
-- tree roots wind through the upper soil, thickest near the big trees.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("Config"))
local Forest = require(ReplicatedStorage:WaitForChild("Empire"):WaitForChild("Forest"))

local Soil = {}

local BEDROCK = -200

-- per column: region ground mix and how close the nearest big tree is
-- (cached for the last column, because the world is built column by column)
local lastX, lastZ, lastInfo = nil, nil, nil
local function column(x: number, z: number)
	if x == lastX and z == lastZ then
		return lastInfo
	end
	local region = Config.FOREST.Regions[Forest.regionAt(x, z)]
	local near = 0
	for _, t in Config.FOREST.Trees do
		local d = math.sqrt((x - t[1]) ^ 2 + (z - t[2]) ^ 2)
		local reach = t[3] * 3.2
		if d < reach then
			near = math.max(near, 1 - d / reach)
		end
	end
	lastX, lastZ = x, z
	lastInfo = { ground = region.Ground, near = near, wet = Forest.isWater(x, z, 46) }
	return lastInfo
end

-- top layer of the forest floor for this column
local function topMaterial(x: number, z: number, info): Enum.Material
	local g = info.ground
	local n = (math.noise(x / 70, z / 70, 21.7) + 1) / 2 -- 0..1 patches
	local n2 = (math.noise(x / 33, z / 33, 5.3) + 1) / 2
	if info.wet then
		return Enum.Material.Mud
	end
	if g.Rock and n2 > 1 - g.Rock then
		return n > 0.5 and Enum.Material.Slate or Enum.Material.Rock
	end
	if g.Grass and n > 1 - g.Grass then
		return Enum.Material.Grass
	end
	if g.Moss and n < g.Moss then
		return Enum.Material.LeafyGrass -- moss
	end
	if g.Mud and n2 < g.Mud then
		return Enum.Material.Mud
	end
	return Enum.Material.Ground -- leaf litter
end

function Soil.surfaceHeight(x: number, z: number): number
	return math.noise(x / 140, z / 140, 1.3) * 4 + math.noise(x / 45, z / 45, 7.1) * 1.6 + math.noise(x / 15, z / 15, 3.3) * 0.4
end

-- Material for a solid voxel at (x, y, z); h = surface height of that column
function Soil.materialAt(x: number, y: number, z: number, h: number): Enum.Material
	if y < BEDROCK then
		return Enum.Material.Basalt
	end
	local d = h - y
	local info = column(x, z)
	if d < 3 then
		return topMaterial(x, z, info)
	end
	-- tree roots: winding tubes in the upper soil, thicker near big trees
	if d < 70 and info.near > 0 then
		local tube = math.abs(math.noise(x / 46, y / 26, z / 46 + 311))
		if tube < 0.018 + 0.06 * info.near * (1 - d / 70) then
			return Enum.Material.WoodPlanks -- (terrain has no plain Wood)
		end
	end
	if d > 4 and math.noise(x / 13, y / 11, z / 13 + 77) > 0.55 then
		return Enum.Material.Rock -- buried pebbles
	end
	if d > 6 and d < 130 and math.noise(x / 38, y / 28, z / 38 + 50) > 0.38 then
		return Enum.Material.Sand -- sand pockets
	end
	if d > 18 and math.noise(x / 30, y / 24, z / 30 + 100) > 0.5 then
		return Enum.Material.Rock -- buried stones
	end
	if d < 45 then
		return Enum.Material.Ground
	elseif d < 95 then
		return Enum.Material.Mud
	elseif d < 145 then
		return Enum.Material.Sandstone -- clay layer
	end
	if math.noise(x / 20, y / 20, z / 20 + 9) > 0.05 then
		return Enum.Material.Rock
	end
	return Enum.Material.Mud
end

-- Refill a ball of air back with the right soil (voxel accurate)
function Soil.refillBall(terrain: Terrain, center: Vector3, radius: number)
	local r = radius + 4
	local region = Region3.new(center - Vector3.new(r, r, r), center + Vector3.new(r, r, r)):ExpandToGrid(4)
	local mats, occ = terrain:ReadVoxels(region, 4)
	local size = mats.Size
	local minP = region.CFrame.Position - region.Size / 2
	for ix = 1, size.X do
		local x = minP.X + (ix - 0.5) * 4
		for iz = 1, size.Z do
			local z = minP.Z + (iz - 0.5) * 4
			local h = Soil.surfaceHeight(x, z)
			for iy = 1, size.Y do
				local y = minP.Y + (iy - 0.5) * 4
				local p = Vector3.new(x, y, z)
				if (p - center).Magnitude <= radius + 2 and y < h - 2 then
					mats[ix][iy][iz] = Soil.materialAt(x, y, z, h)
					occ[ix][iy][iz] = 1
				end
			end
		end
	end
	terrain:WriteVoxels(region, 4, mats, occ)
end

-- Put soil back into a ball (the queen filling a tunnel she dug by mistake).
-- Fills up to the ground surface with the soil that belongs at that depth.
-- Returns how many voxels were filled.
function Soil.fillBall(terrain: Terrain, center: Vector3, radius: number): number
	local r = radius + 4
	local region = Region3.new(center - Vector3.new(r, r, r), center + Vector3.new(r, r, r)):ExpandToGrid(4)
	local mats, occ = terrain:ReadVoxels(region, 4)
	local size = mats.Size
	local minP = region.CFrame.Position - region.Size / 2
	local filled = 0
	for ix = 1, size.X do
		local x = minP.X + (ix - 0.5) * 4
		for iz = 1, size.Z do
			local z = minP.Z + (iz - 0.5) * 4
			local h = Soil.surfaceHeight(x, z)
			for iy = 1, size.Y do
				local y = minP.Y + (iy - 0.5) * 4
				local d = (Vector3.new(x, y, z) - center).Magnitude
				if d <= radius and y - 2 < h and occ[ix][iy][iz] < 1 and mats[ix][iy][iz] ~= Enum.Material.Water then
					local want = y + 2 <= h and 1 or math.clamp((h - (y - 2)) / 4, 0.05, 1)
					if want > occ[ix][iy][iz] then
						mats[ix][iy][iz] = Soil.materialAt(x, y, z, h)
						occ[ix][iy][iz] = want
						filled += 1
					end
				end
			end
		end
	end
	if filled > 0 then
		terrain:WriteVoxels(region, 4, mats, occ)
	end
	return filled
end

return Soil
