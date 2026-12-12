-- Soil: the backyard ground model. Used to build the world and to refill
-- a colony's tunnels when its player leaves the server.
local Soil = {}

local BEDROCK = -200

function Soil.surfaceHeight(x: number, z: number): number
	return math.noise(x / 140, z / 140, 1.3) * 4 + math.noise(x / 45, z / 45, 7.1) * 1.6 + math.noise(x / 15, z / 15, 3.3) * 0.4
end

-- Material for a solid voxel at (x, y, z); h = surface height of that column
function Soil.materialAt(x: number, y: number, z: number, h: number): Enum.Material
	if y < BEDROCK then
		return Enum.Material.Basalt
	end
	local d = h - y
	if d < 3 then
		if math.noise(x / 60, z / 60, 21.7) > 0.32 then
			return Enum.Material.Mud
		end
		return Enum.Material.Ground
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
