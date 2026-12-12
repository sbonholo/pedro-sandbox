-- Digging: server-authoritative, continuous digging. While a player holds
-- the dig button, the server bites soil in front of the queen (speed depends
-- on the soil), opens the tunnel and records it in the colony's tunnel graph.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local Digging = {}
local G, Config, Soil, Colony

local states = {} -- [player] = dig state

function Digging.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
end

function Digging.inPlot(c, p: Vector3): boolean
	local d = Vector3.new(p.X - c.origin.X, 0, p.Z - c.origin.Z).Magnitude
	return d <= Config.PLOT_RADIUS
end

local function sampleMaterial(target: Vector3): Enum.Material
	local region = Region3.new(target - Vector3.new(2, 2, 2), target + Vector3.new(2, 2, 2)):ExpandToGrid(4)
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
	return best
end

local function hint(player: Player, st, msg: string)
	local now = os.clock()
	if st.lastHint ~= msg or now - (st.hintAt or 0) > 4 then
		st.lastHint = msg
		st.hintAt = now
		G.toast(player, msg, "warn")
	end
end

-- excavated soil piles up around the entrance like a real ant hill
local function makeMound(mouth: Vector3, r: number)
	local rng = Random.new()
	for i = 1, 9 do
		local a = (i / 9) * math.pi * 2 + rng:NextNumber(-0.25, 0.25)
		local d = r + 2.6 + rng:NextNumber(0, 2.5)
		local x, z = mouth.X + math.cos(a) * d, mouth.Z + math.sin(a) * d
		workspace.Terrain:FillBall(Vector3.new(x, Soil.surfaceHeight(x, z) + 0.3, z), rng:NextNumber(1.6, 2.6), Enum.Material.Ground)
	end
end

function Digging.setState(player: Player, active: any, dir: any, size: any, mode: any)
	if typeof(active) ~= "boolean" then
		return
	end
	local st = states[player]
	if not st then
		st = { active = false, dir = Vector3.new(0, -0.6, -0.8).Unit, size = 1, acc = 0, mode = "dig" }
		states[player] = st
	end
	if mode == "fill" or mode == "dig" then
		if active and mode ~= st.mode then
			st.active = false -- switching between digging and filling starts fresh
		end
		st.mode = mode
	end
	if typeof(dir) == "Vector3" and dir.Magnitude > 0.5 and dir.Magnitude < 1.5 then
		st.dir = dir.Unit
	end
	if typeof(size) == "number" and Config.DIG.Sizes[math.floor(size)] then
		st.size = math.floor(size)
	end
	local char = player.Character
	if active and not st.active then
		-- new digging session: continue an existing tunnel or start a new entrance
		st.acc = 0
		st.lastNode = nil
		st.entranceNode = nil
		st.entranceStage = nil
		st.surfaceStart = false
		local c = Colony.get(player)
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if c and root then
			local p = root.Position
			local onSurface = p.Y > Soil.surfaceHeight(p.X, p.Z) - 3
			local near = Colony.nearestNode(c, p, 9)
			if near and not (onSurface and near.entrance and (Vector3.new(near.pos.X, 0, near.pos.Z) - Vector3.new(p.X, 0, p.Z)).Magnitude > 6) then
				st.lastNode = near.id
			elseif onSurface then
				st.surfaceStart = true
				st.entranceStage = 0
			end
		end
	end
	st.active = active
	if char then
		char:SetAttribute("Digging", active and st.mode == "dig")
		char:SetAttribute("Filling", active and st.mode == "fill")
		char:SetAttribute("DigSize", st.size)
		if not active then
			char:SetAttribute("DigSoil", "")
		end
	end
end

local function bite(player: Player, c, st, root: BasePart, target: Vector3, r: number, mat: Enum.Material)
	local radius = r
	if st.entranceStage and st.entranceStage < 3 then
		st.entranceStage += 1
		radius = math.min(r, ({ 2.3, 3.4, r })[st.entranceStage])
	end
	local soil = Config.SOIL[mat]
	if soil and soil.Unstable then
		radius *= 0.92
	end
	workspace.Terrain:FillBall(target, radius, Enum.Material.Air)

	-- tunnel graph
	if st.surfaceStart and not st.entranceNode then
		local mouth = Vector3.new(target.X, Soil.surfaceHeight(target.X, target.Z), target.Z)
		local e = Colony.addNode(c, mouth, r, true, nil)
		st.entranceNode = e.id
		st.lastNode = e.id
		makeMound(mouth, r)
		G.toast(player, "You broke ground! Keep holding F to dig deeper.", "good")
	end
	local last = st.lastNode and c.nodes[st.lastNode]
	if not last or (last.pos - target).Magnitude >= Config.DIG.NodeSpacing then
		local link = st.lastNode
		if not link then
			local near = Colony.nearestNode(c, target, radius + 10)
			link = near and near.id
		end
		local n = Colony.addNode(c, target, radius, false, link)
		st.lastNode = n.id
	elseif radius > last.r then
		last.r = radius
	end
	Colony.invalidateFloors(c, target, radius)
	st.bites = (st.bites or 0) + 1
	if st.bites % 12 == 0 then
		c.excavated = (c.excavated or 0) + 1
		G.Mound.update(c)
		-- something buried in the soil?
		G.Discoveries.roll(c, target, Soil.surfaceHeight(target.X, target.Z) - target.Y)
	end

	local feet = root.Position.Y - 1.4
	local depth = Soil.surfaceHeight(root.Position.X, root.Position.Z) - feet
	if depth > c.maxDepth then
		c.maxDepth = depth
		if math.floor(depth) % 5 == 0 then
			c.dirty = true
		end
		Colony.checkObjectives(c)
	end
	G.fx(target, mat, radius)
end

-- put soil back in front of the queen (undo a tunnel dug by mistake)
local function fillBite(player: Player, c, st, char: Model, target: Vector3, r: number)
	for _, ch in c.chambers do
		if (ch.center - target).Magnitude < r + 8 then
			hint(player, st, "This is your " .. Config.CHAMBERS[ch.type].Display .. ". Only tunnels can be filled in.")
			char:SetAttribute("DigSoil", "Room (cannot fill)")
			return
		end
	end
	for _, b in c.brood do
		if b.part and (b.part.Position - target).Magnitude < r + 2 then
			hint(player, st, "Brood is lying here. Move it first.")
			return
		end
	end
	local filled = Soil.fillBall(workspace.Terrain, target, r)
	if filled == 0 then
		char:SetAttribute("DigSoil", "Already solid")
		return
	end
	char:SetAttribute("DigSoil", "Filling")
	Colony.removeNodesIn(c, target, r * 0.85)
	Colony.invalidateFloors(c, target, r)
	G.fx(target, Enum.Material.Ground, r * 0.7)
end

local function update(dt: number)
	for player, st in states do
		if not st.active then
			continue
		end
		local c = Colony.get(player)
		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if not c or not root or not hum or hum.Health <= 0 then
			continue
		end
		st.acc += dt
		local size = Config.DIG.Sizes[st.size]
		local r = size.Radius
		if st.mode == "fill" then
			-- fill a ball well in front of the queen so she is never buried
			local fr = r * 0.8
			local look = Vector3.new(st.dir.X, 0, st.dir.Z)
			look = look.Magnitude > 0.05 and look.Unit or root.CFrame.LookVector
			local target = root.Position + look * (fr + 4.2) + Vector3.new(0, math.clamp(st.dir.Y, -0.8, 0.8) * (fr + 3), 0)
			if not Digging.inPlot(c, target) then
				hint(player, st, "Edge of your colony's land.")
				st.acc = 0
				continue
			end
			local interval = 1 / (Config.DIG.BaseBitesPerSecond * 0.9 * (1 + 0.25 * c.upgrades.Digging))
			if st.acc >= interval then
				st.acc = math.min(st.acc - interval, interval)
				fillBite(player, c, st, char, target, fr)
			end
			continue
		end
		local p = root.Position
		local feet = p - Vector3.new(0, 1.4, 0)
		local dir = st.dir
		local onSurface = p.Y > Soil.surfaceHeight(p.X, p.Z) - 3
		if onSurface and dir.Y > -0.55 then
			-- on the surface the queen always bites down into the ground
			local flat = Vector3.new(dir.X, 0, dir.Z)
			flat = flat.Magnitude > 0.01 and flat.Unit or root.CFrame.LookVector
			dir = (flat * 0.8 + Vector3.new(0, -0.6, 0)).Unit
		end
		local horiz = Vector3.new(dir.X, 0, dir.Z)
		local reach = Config.DIG.Reach + r * 0.35
		local vy = dir.Y
		local target = feet + horiz * reach + Vector3.new(0, (r - 0.3) * (1 - math.abs(vy)) + vy * r * 0.85, 0)

		if not Digging.inPlot(c, target) then
			hint(player, st, "Edge of your colony's land. Dig another way.")
			char:SetAttribute("DigSoil", "Edge of your land")
			st.acc = 0
			continue
		end
		if target.Y - r < Config.WORLD.SoilBottom + 3 then
			hint(player, st, "Bedrock below. You cannot dig deeper here.")
			char:SetAttribute("DigSoil", "Bedrock")
			st.acc = 0
			continue
		end
		local mat = sampleMaterial(target)
		local soil = Config.SOIL[mat]
		local rate
		if mat == Enum.Material.Air or mat == Enum.Material.Water then
			rate = 2.5
		elseif soil then
			rate = soil.Rate
		else
			rate = 0.8
		end
		if rate <= 0 then
			hint(player, st, "Too hard to dig: " .. (soil and soil.Name or "solid") .. ". Try another direction.")
			char:SetAttribute("DigSoil", (soil and soil.Name or "Solid") .. " (too hard)")
			st.acc = 0
			continue
		end
		char:SetAttribute("DigSoil", soil and soil.Name or "Open tunnel")
		local interval = 1 / (Config.DIG.BaseBitesPerSecond * rate * (1 + 0.25 * c.upgrades.Digging))
		if st.acc >= interval then
			st.acc = math.min(st.acc - interval, interval)
			bite(player, c, st, root, target, r, mat)
		end
	end
end

function Digging.start()
	G.Net.get("DigState").OnServerEvent:Connect(function(player, active, dir, size, mode)
		Digging.setState(player, active, dir, size, mode)
	end)
	Players.PlayerRemoving:Connect(function(player)
		states[player] = nil
	end)
	RunService.Heartbeat:Connect(update)
end

function Digging.stop(player: Player)
	local st = states[player]
	if st then
		st.active = false
	end
end

return Digging
