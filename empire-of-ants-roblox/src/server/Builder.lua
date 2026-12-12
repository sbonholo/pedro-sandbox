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

-- find a good place: off an existing tunnel, deep enough, in good soil,
-- not touching other tunnels or rooms, inside the colony's land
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
	for _ = 1, 60 do
		local anchor = anchors[rng:NextInteger(1, #anchors)]
		local a = rng:NextNumber(0, math.pi * 2)
		local dir = Vector3.new(math.cos(a), 0, math.sin(a))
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
	p.work += amount * (1 + 0.25 * c.upgrades.Digging)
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
	return math.min(Config.BUILD.MaxDiggers, math.floor(c.counts.Worker / 4) + 1)
end

function Builder.tick(c)
	if c.autoBuild == false or not c.loaded then
		return
	end
	local now = os.clock()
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
		c.nextPlanAt = now + 40
		if now - (c.lastNoRoomToast or 0) > 240 then
			c.lastNoRoomToast = now
			G.toast(c.owner, "Workers need a new " .. Config.CHAMBERS[need].Display .. " but found no good soil. Dig a deeper tunnel to give them space.", "warn")
		end
	end
end

return Builder
