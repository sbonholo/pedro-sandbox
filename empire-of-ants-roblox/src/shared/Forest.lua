-- Forest: which forest region a spot is in, and the giant obstacles (tree
-- trunks, fallen logs, the pond) that ants and bugs walk around.
-- Shared by the server (ants, food, discovery) and the client (the map).
local Config = require(script.Parent:WaitForChild("Config"))

local Forest = {}
local F = Config.FOREST

function Forest.regionAt(x: number, z: number): string
	for _, name in F.RegionOrder do
		for _, r in F.Regions[name].Rects do
			if x >= r[1] and x <= r[3] and z >= r[2] and z <= r[4] then
				return name
			end
		end
	end
	return "Woodland"
end

-- ---------------------------------------------------------------- obstacles
-- circles { x, z, radius } for trunks, logs (a row of circles) and the pond
local circles = {}
for _, t in F.Trees do
	table.insert(circles, { t[1], t[2], t[3] + 6 })
end
for _, l in F.Logs do
	local a, b, r = Vector2.new(l[1], l[2]), Vector2.new(l[3], l[4]), l[5]
	local n = math.max(1, math.ceil((b - a).Magnitude / r))
	for i = 0, n do
		local p = a:Lerp(b, i / n)
		table.insert(circles, { p.X, p.Y, r + 6 })
	end
end
for _, st in F.Stumps do
	table.insert(circles, { st[1], st[2], st[3] + 4 })
end
table.insert(circles, { F.Pond[1], F.Pond[2], F.Pond[3] + 4 })
table.insert(circles, { F.Cave[1], F.Cave[2], F.Cave[3] * 0.8 })
Forest.circles = circles

-- a coarse grid so each lookup only checks the obstacles nearby
local CELL = 200
local grid = {}
local function cellKey(cx: number, cz: number): number
	return cx * 1000 + cz
end
for i, c in circles do
	for cx = math.floor((c[1] - c[3]) / CELL), math.floor((c[1] + c[3]) / CELL) do
		for cz = math.floor((c[2] - c[3]) / CELL), math.floor((c[2] + c[3]) / CELL) do
			local k = cellKey(cx, cz)
			grid[k] = grid[k] or {}
			table.insert(grid[k], i)
		end
	end
end

local function near(x0: number, z0: number, x1: number, z1: number)
	local seen, list = {}, {}
	for cx = math.floor(math.min(x0, x1) / CELL), math.floor(math.max(x0, x1) / CELL) do
		for cz = math.floor(math.min(z0, z1) / CELL), math.floor(math.max(z0, z1) / CELL) do
			for _, i in grid[cellKey(cx, cz)] or {} do
				if not seen[i] then
					seen[i] = true
					table.insert(list, circles[i])
				end
			end
		end
	end
	return list
end

-- the obstacle a spot is inside (with an extra margin), or nil
function Forest.blocked(x: number, z: number, margin: number?)
	margin = margin or 0
	for _, c in near(x, z, x, z) do
		local dx, dz = x - c[1], z - c[2]
		if dx * dx + dz * dz < (c[3] + margin) ^ 2 then
			return c
		end
	end
	return nil
end

-- moves a spot that is inside an obstacle to just outside its edge
function Forest.pushOut(x: number, z: number, margin: number?): (number, number)
	local c = Forest.blocked(x, z, margin)
	if not c then
		return x, z
	end
	local dx, dz = x - c[1], z - c[2]
	local d = math.sqrt(dx * dx + dz * dz)
	if d < 0.01 then
		dx, dz, d = 1, 0, 1
	end
	local r = c[3] + (margin or 0) + 2
	return c[1] + dx / d * r, c[2] + dz / d * r
end

local function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): (number, number)
	local dx, dz = bx - ax, bz - az
	local l2 = dx * dx + dz * dz
	local t = l2 > 0 and math.clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) or 0
	local qx, qz = ax + dx * t - px, az + dz * t - pz
	return math.sqrt(qx * qx + qz * qz), t
end

-- how far a spot is from the middle of the stream
function Forest.streamDistance(x: number, z: number): number
	local best = math.huge
	local s = F.Stream
	for i = 1, #s - 1 do
		local d = segDist(x, z, s[i][1], s[i][2], s[i + 1][1], s[i + 1][2])
		if d < best then
			best = d
		end
	end
	return best
end

function Forest.isWater(x: number, z: number, margin: number?): boolean
	margin = margin or 0
	local p = F.Pond
	if (x - p[1]) ^ 2 + (z - p[2]) ^ 2 < (p[3] + margin) ^ 2 then
		return true
	end
	return Forest.streamDistance(x, z) < F.StreamWidth / 2 + margin
end

-- corner points that lead a straight walk from a to b around trunks and logs
function Forest.detour(ax: number, az: number, bx: number, bz: number, depth: number?): { Vector2 }
	depth = depth or 0
	if depth > 4 then
		return {}
	end
	local hit, hitT = nil, math.huge
	for _, c in near(ax, az, bx, bz) do
		local insideA = (ax - c[1]) ^ 2 + (az - c[2]) ^ 2 < c[3] * c[3]
		local insideB = (bx - c[1]) ^ 2 + (bz - c[2]) ^ 2 < c[3] * c[3]
		if not insideA and not insideB then
			local d, t = segDist(c[1], c[2], ax, az, bx, bz)
			if d < c[3] and t > 0 and t < 1 and t < hitT then
				hit, hitT = c, t
			end
		end
	end
	if not hit then
		return {}
	end
	local px, pz = ax + (bx - ax) * hitT, az + (bz - az) * hitT
	local ox, oz = px - hit[1], pz - hit[2]
	local len = math.sqrt(ox * ox + oz * oz)
	if len < 0.01 then
		ox, oz = -(bz - az), bx - ax
		len = math.sqrt(ox * ox + oz * oz)
	end
	local R = hit[3] * 1.2 + 4
	local wx, wz = hit[1] + ox / len * R, hit[2] + oz / len * R
	local out = Forest.detour(ax, az, wx, wz, depth + 1)
	table.insert(out, Vector2.new(wx, wz))
	for _, p in Forest.detour(wx, wz, bx, bz, depth + 1) do
		table.insert(out, p)
	end
	return out
end

return Forest
