-- Builder: workers dig new rooms by themselves when the colony runs out of
-- space (housing, brood or food). They plan a tunnel from the nest to a spot
-- with good soil, scrape it out bite by bite, carry each soil pellet up to the
-- ant hill (which grows), and finish with a big, roomy chamber.
local Builder = {}
local G, Config, Soil, Colony

local rng = Random.new()

local terrainOnly = RaycastParams.new()
terrainOnly.FilterType = Enum.RaycastFilterType.Include
terrainOnly.FilterDescendantsInstances = { workspace.Terrain }

function Builder.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
end

local function soilRate(pos: Vector3): number
	local region = Region3.new(pos - Vector3.new(2, 2, 2), pos + Vector3.new(2, 2, 2)):ExpandToGrid(4)
	local mats, occ = workspace.Terrain:ReadVoxels(region, 4)
	local best, bestOcc = Enum.Material.Air, 0.2
	for ix = 1, mats.Size.X do
		for iy = 1, mats.Size.Y do
			for iz = 1, mats.Size.Z do
				if occ[ix][iy][iz] > bestOcc then
					bestOcc = occ[ix][iy][iz]
					best = mats[ix][iy][iz]
				end
			end
		end
	end
	if best == Enum.Material.Air or best == Enum.Material.Water then
		return 2
	end
	local soil = Config.SOIL[best]
	return soil and soil.Rate or 0.8
end

-- which room the colony needs most right now (nil = no room needed)
function Builder.need(c): string?
	local function canHave(t: string): boolean
		return #Colony.chambersOf(c, t) < Config.CHAMBERS[t].Max
	end
	local pop = Colony.population(c)
	if pop + #c.brood >= c.housing - 2 then
		if canHave("Worker") then
			return "Worker"
		elseif c.counts.Soldier >= 6 and canHave("Soldier") then
			return "Soldier"
		elseif canHave("Expansion") then
			return "Expansion"
		end
	end
	if #c.brood >= c.broodCap - 2 and canHave("Nursery") then
		return "Nursery"
	end
	if c.food >= c.foodCap - 8 and canHave("Food") then
		return "Food"
	end
	return nil
end

-- how many tunnel points are close to a spot (crowded = hard to fit a room),
-- and which way is "outward" (away from the middle of those points)
local function crowd(c, p: Vector3, r: number): (number, number?)
	local n, sx, sz = 0, 0, 0
	for _, o in c.nodes do
		if (o.pos - p).Magnitude < r then
			n += 1
			sx += o.pos.X
			sz += o.pos.Z
		end
	end
	if n == 0 then
		return 0, nil
	end
	local ox, oz = p.X - sx / n, p.Z - sz / n
	return n, (ox * ox + oz * oz > 1) and math.atan2(oz, ox) or nil
end

-- find a good place: off an existing tunnel, deep enough, in good soil,
-- not touching other tunnels or rooms, inside the colony's land.
-- Big nests are packed, so it starts from the tunnels at the edge of the nest
-- (the least crowded ones) and also tries going down into the deep soil.
local function plan(c, ctype: string)
	local B = Config.BUILD
	local R = B.RoomRadius
	local anchors = {}
	for _, n in c.nodes do
		if not n.entrance and Soil.surfaceHeight(n.pos.X, n.pos.Z) - n.pos.Y >= 14 then
			table.insert(anchors, n)
		end
	end
	if #anchors == 0 then
		return nil
	end
	local picks = {}
	for _ = 1, math.min(40, #anchors) do
		local n = anchors[rng:NextInteger(1, #anchors)]
		local count, out = crowd(c, n.pos, 34)
		table.insert(picks, { node = n, crowd = count, out = out })
	end
	table.sort(picks, function(x, y)
		return x.crowd < y.crowd
	end)
	for try = 1, 120 do
		local pick = picks[(try - 1) % math.min(12, #picks) + 1]
		local anchor = pick.node
		-- mostly dig outward, away from the rest of the nest
		local a = (pick.out and rng:NextNumber() < 0.8) and pick.out + rng:NextNumber(-1, 1) or rng:NextNumber(0, math.pi * 2)
		local down = rng:NextNumber() < 0.5 and rng:NextNumber(0.25, 0.7) or 0
		local dir = Vector3.new(math.cos(a), -down, math.sin(a)).Unit
		local len = rng:NextNumber(B.TunnelLength[1], B.TunnelLength[2])
		local center = anchor.pos + dir * (len + R) + Vector3.new(0, rng:NextNumber(-7, 3), 0)
		local ok = true
		local flatFromOrigin = Vector3.new(center.X - c.origin.X, 0, center.Z - c.origin.Z).Magnitude
		if flatFromOrigin > Config.PLOT_RADIUS - R - 10 then
			ok = false
		end
		local depth = Soil.surfaceHeight(center.X, center.Z) - center.Y
		if ok and (depth < R + 8 or center.Y - R < Config.WORLD.SoilBottom + 12) then
			ok = false
		end
		if ok then
			for _, n in c.nodes do
				if n.id ~= anchor.id then
					if (n.pos - center).Magnitude < R + n.r + 5 then
						ok = false
						break
					end
					-- the new tunnel must not cut through other tunnels
					for t = 0.3, 1, 0.1 do
						local p = anchor.pos:Lerp(center, t)
						if (n.pos - p).Magnitude < n.r + B.TunnelRadius + 1.5 then
							ok = false
							break
						end
					end
					if not ok then
						break
					end
				end
			end
		end
		if ok then
			for _, ch in c.chambers do
				if (ch.center - center).Magnitude < Config.CHAMBER_MIN_SPACING + R then
					ok = false
					break
				end
			end
		end
		if ok then
			for _, t in { 0.4, 0.8, 1 } do
				if soilRate(anchor.pos:Lerp(center, t)) <= 0 then
					ok = false
					break
				end
			end
		end
		if ok then
			-- tunnel balls up to the room wall, then the room itself
			local balls = {}
			local toRoom = center - anchor.pos
			local dist = toRoom.Magnitude - R * 0.6
			local nTunnel = math.max(1, math.floor(dist / 4))
			for i = 1, nTunnel do
				table.insert(balls, { pos = anchor.pos + toRoom.Unit * (i * dist / nTunnel), r = B.TunnelRadius, need = B.BitesPerTunnelBall })
			end
			table.insert(balls, { pos = center, r = 7.5, need = B.BitesPerRoomBall, room = true })
			for i = 1, 6 do
				local ang = i / 6 * math.pi * 2 + a
				table.insert(balls, { pos = center + Vector3.new(math.cos(ang) * 5.6, -0.6, math.sin(ang) * 5.6), r = 6.2, need = B.BitesPerRoomBall })
			end
			table.insert(balls, { pos = center + Vector3.new(0, 2.6, 0), r = 6.4, need = B.BitesPerRoomBall })
			return {
				type = ctype,
				center = center,
				anchor = anchor.id,
				lastNode = anchor.id,
				balls = balls,
				i = 1,
				work = 0,
				total = #balls,
			}
		end
	end
	return nil
end

-- ---------------------------------------------------------------- ordered rooms (shop)
-- check there is a good spot before anyone pays
function Builder.canOrder(c, ctype: string): (boolean, string?)
	local p = plan(c, ctype)
	if not p then
		return false, "Your workers found no good soil for a new room. Dig a deeper tunnel first."
	end
	c.orderPlan = { type = ctype, plan = p, t = os.clock() }
	return true
end

local function startOrder(c, ctype: string): boolean
	local cached = c.orderPlan
	local p = cached and cached.type == ctype and os.clock() - cached.t < 60 and cached.plan or plan(c, ctype)
	c.orderPlan = nil
	if not p then
		return false
	end
	p.ordered = true
	c.project = p
	c.dirty = true
	G.toast(c.owner, "Order received! Your workers are digging a new " .. Config.CHAMBERS[ctype].Display .. " twice as fast.", "event")
	return true
end

-- workers dig the room the player picked (queued behind another ordered room)
function Builder.order(c, ctype: string): (boolean, string?)
	if c.project and c.project.ordered then
		c.orderQueue = c.orderQueue or {}
		table.insert(c.orderQueue, ctype)
		G.toast(c.owner, Config.CHAMBERS[ctype].Display .. " ordered. Workers start it right after the room they are digging now.", "event")
		return true
	end
	if startOrder(c, ctype) then
		return true
	end
	return false, "Your workers found no good soil for a new room. Dig a deeper tunnel first."
end

function Builder.progress(c): number
	local p = c.project
	if not p then
		return 0
	end
	return math.clamp((p.i - 1) / p.total, 0, 1)
end

-- a worker finished scraping: add work, open the next balls of soil
function Builder.addWork(c, amount: number)
	local p = c.project
	if not p then
		return
	end
	local sp = Config.SPECIES[c.species] or Config.SPECIES.Garden
	p.work += amount * (1 + 0.25 * c.upgrades.Digging) * (sp.Dig or 1) * (p.ordered and 2 or 1) * G.Shop.buildMult(c)
	while p.i <= #p.balls do
		local ball = p.balls[p.i]
		local need = ball.need / math.max(0.25, soilRate(ball.pos))
		if p.work < need then
			break
		end
		p.work -= need
		workspace.Terrain:FillBall(ball.pos, ball.r, Enum.Material.Air)
		local node = Colony.addNode(c, ball.pos, ball.r, false, p.lastNode)
		Colony.invalidateFloors(c, ball.pos, ball.r)
		if ball.room then
			p.roomNode = node.id
		else
			p.lastNode = node.id
		end
		G.fx(ball.pos, Enum.Material.Ground, ball.r * 0.6)
		p.i += 1
	end
	c.dirty = true
	if p.i > #p.balls then
		local def = Config.CHAMBERS[p.type]
		c.project = nil
		if #Colony.chambersOf(c, p.type) < def.Max then
			Colony.addChamber(c, p.type, p.center, p.roomNode or p.lastNode)
			G.toast(c.owner, "Your workers finished a new " .. def.Display .. "! " .. def.Desc, "good")
			Colony.checkObjectives(c)
		end
		c.nextPlanAt = os.clock() + 8
		-- next ordered room, if any
		while c.orderQueue and #c.orderQueue > 0 do
			local nextType = table.remove(c.orderQueue, 1)
			if #Colony.chambersOf(c, nextType) < Config.CHAMBERS[nextType].Max and startOrder(c, nextType) then
				break
			end
		end
	end
end

-- where diggers should go: the end of the tunnel being dug
function Builder.frontier(c): number?
	local p = c.project
	if not p then
		return nil
	end
	if p.roomNode and c.nodes[p.roomNode] then
		return p.roomNode
	end
	if c.nodes[p.lastNode] then
		return p.lastNode
	end
	return nil
end

function Builder.diggersWanted(c): number
	if not c.project then
		return 0
	end
	if c.project.ordered then
		return math.min(16, math.floor(c.counts.Worker / 3) + 2)
	end
	return math.min(Config.BUILD.MaxDiggers, math.floor(c.counts.Worker / 4) + 1)
end

function Builder.tick(c)
	if not c.loaded then
		return
	end
	local now = os.clock()
	if c.project and c.project.ordered then
		if not c.nodes[c.project.lastNode] then
			-- the tunnel was filled in: start the order again somewhere else
			local t = c.project.type
			c.project = nil
			startOrder(c, t)
		end
		return
	end
	if c.autoBuild == false then
		return
	end
	if c.project then
		-- the tunnel it started from was filled in: plan again
		if not c.nodes[c.project.lastNode] then
			c.project = nil
		end
		return
	end
	if now < (c.nextPlanAt or 0) then
		return
	end
	c.nextPlanAt = now + 6
	if c.counts.Worker < Config.BUILD.MinWorkers or not Colony.findChamber(c, "Queen") then
		return
	end
	local need = Builder.need(c)
	if not need then
		return
	end
	local p = plan(c, need)
	if p then
		c.project = p
		c.dirty = true
		G.toast(c.owner, "Your colony needs more room! Workers are digging a new " .. Config.CHAMBERS[need].Display .. ".", "event")
	else
		c.nextPlanAt = now + 15
		if now - (c.lastNoRoomToast or 0) > 240 then
			c.lastNoRoomToast = now
			G.toast(c.owner, "Workers need a new " .. Config.CHAMBERS[need].Display .. " but your nest is too packed to fit one. Dig a tunnel out into empty soil (deeper or to the side) and they will build from there.", "warn")
		end
	end
end

return Builder
