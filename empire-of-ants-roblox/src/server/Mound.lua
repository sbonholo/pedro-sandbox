-- Mound: the ant hill. Soil that workers carry out of the nest piles up around
-- every entrance as a crater-topped mound that keeps growing with the colony
-- (more ants and more dug soil = a bigger hill). Rival nests use it too.
local Mound = {}
local G, Config, Soil

function Mound.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
end

local HILL = Enum.Material.Limestone -- loose excavated soil (lighter than the lawn)

function Mound.colorTerrain()
	workspace.Terrain:SetMaterialColor(HILL, Color3.fromRGB(150, 116, 82))
end

-- height of the hill at distance d from the hole
local function profile(d: number, R: number, hole: number, H: number): number
	if d >= R then
		return 0
	end
	local rim = hole + 0.35 * (R - hole)
	if d <= hole then
		return 0
	elseif d <= rim then
		local u = (d - hole) / (rim - hole)
		return H * (0.18 + 0.82 * math.sin(u * math.pi / 2))
	end
	local u = (d - rim) / (R - rim)
	return H * (1 - u ^ 1.7)
end

-- grow (never shrink) a hill of radius R around a nest entrance. holes = every
-- entrance of the colony, so one hill never buries a neighbouring way in.
function Mound.build(mouth: Vector3, R: number, seed: number?, holes: { Vector3 }?)
	local T = workspace.Terrain
	local hole = Config.MOUND.HoleRadius
	local H = R * Config.MOUND.HeightRatio
	local base = Soil.surfaceHeight(mouth.X, mouth.Z)
	local lo = Vector3.new(mouth.X - R - 4, base - 8, mouth.Z - R - 4)
	local hi = Vector3.new(mouth.X + R + 4, base + H + 10, mouth.Z + R + 4)
	local region = Region3.new(lo, hi):ExpandToGrid(4)
	local mats, occ = T:ReadVoxels(region, 4)
	local size = mats.Size
	local minP = region.CFrame.Position - region.Size / 2
	local s = seed or 0
	local changed = false
	for ix = 1, size.X do
		local x = minP.X + (ix - 0.5) * 4
		for iz = 1, size.Z do
			local z = minP.Z + (iz - 0.5) * 4
			local d = Vector3.new(x - mouth.X, 0, z - mouth.Z).Magnitude
			local dHole = d
			for _, hp in holes or {} do
				dHole = math.min(dHole, Vector3.new(x - hp.X, 0, z - hp.Z).Magnitude)
			end
			if d < R + 2 then
				local h0 = Soil.surfaceHeight(x, z)
				local wobble = 1 + 0.1 * math.noise(x / 9, z / 9, s)
				local top = h0 + profile(d, R, hole, H) * wobble
				for iy = 1, size.Y do
					local y = minP.Y + (iy - 0.5) * 4
					if dHole < hole * 0.85 then
						-- keep the way in open through the whole hill
						if y > h0 - 3 and occ[ix][iy][iz] > 0 then
							occ[ix][iy][iz] = 0
							mats[ix][iy][iz] = Enum.Material.Air
							changed = true
						end
					elseif y + 2 > h0 and y - 2 < top then
						local want = math.clamp((top - (y - 2)) / 4, 0.05, 1)
						if want > occ[ix][iy][iz] + 0.05 then
							occ[ix][iy][iz] = want
							mats[ix][iy][iz] = HILL
							changed = true
						end
					end
				end
			end
		end
	end
	if changed then
		T:WriteVoxels(region, 4, mats, occ)
	end
end

function Mound.target(c): number
	local m = Config.MOUND
	local pop = G.Colony.population(c)
	return math.min(m.MaxRadius, m.BaseRadius + m.PerAnt * pop + m.PerPellet * (c.excavated or 0))
end

-- rebuild a colony's hills when they should be bigger than last time
function Mound.update(c, force: boolean?)
	if G.Colony.entranceCount(c) == 0 then
		return
	end
	local R = Mound.target(c)
	c.mounds = c.mounds or {}
	local holes = {}
	for _, n in c.nodes do
		if n.entrance then
			table.insert(holes, n.pos)
		end
	end
	for id, n in c.nodes do
		if n.entrance then
			local built = c.mounds[id] or 0
			if force or R > built + 0.75 then
				c.mounds[id] = R
				Mound.build(n.pos, R, id, holes)
			end
		end
	end
end

return Mound
