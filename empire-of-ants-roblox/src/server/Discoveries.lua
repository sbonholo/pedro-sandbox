-- Discoveries: secrets buried in the soil. While the queen digs, every chunk
-- of soil has a small chance to break into something: buried seeds, old
-- insect remains, a giant root system, an insect den, a hidden food chamber,
-- a rare glowing crystal or (very deep and very rare) an ancient ant nest.
-- Each one has its own look in the tunnel wall and a real reward (a food
-- pile your workers carry home, sap straight into the store, or Legacy). Finds are
-- written in the colony's discovery journal (Tab > Stats).
local Discoveries = {}
local G, Config, Soil, Colony

local rng = Random.new()

function Discoveries.init(g)
	G = g
	Config = g.Config
	Soil = g.Soil
	Colony = g.Colony
end

local function part(props): BasePart
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in props do
		p[k] = v
	end
	return p
end

-- what the find looks like in the tunnel (kept as a little landmark)
local function decorate(c, key: string, at: Vector3)
	local model = Instance.new("Model")
	model.Name = "Discovery_" .. key
	if key == "Roots" then
		for i = 1, 4 do
			local dir = Vector3.new(rng:NextNumber(-1, 1), rng:NextNumber(-0.3, 0.3), rng:NextNumber(-1, 1)).Unit
			local len = rng:NextNumber(10, 18)
			part({
				Parent = model,
				Shape = Enum.PartType.Cylinder,
				Size = Vector3.new(len, 1.1 - i * 0.12, 1.1 - i * 0.12),
				CFrame = CFrame.lookAt(at, at + dir) * CFrame.Angles(0, math.rad(90), 0),
				Material = Enum.Material.Wood,
				Color = Color3.fromRGB(122, 86, 58),
			})
		end
	elseif key == "Crystal" then
		local hue = rng:NextNumber(0.5, 0.85)
		for i = 1, 5 do
			local h = rng:NextNumber(1.6, 3.2)
			local p = part({
				Parent = model,
				Size = Vector3.new(0.6, h, 0.6),
				CFrame = CFrame.new(at + Vector3.new(rng:NextNumber(-1.4, 1.4), -2 + h / 2, rng:NextNumber(-1.4, 1.4))) * CFrame.Angles(rng:NextNumber(-0.5, 0.5), rng:NextNumber(0, 6.28), rng:NextNumber(-0.5, 0.5)),
				Material = Enum.Material.Glass,
				Color = Color3.fromHSV(hue, 0.55, 1),
				Transparency = 0.15,
			})
			if i == 1 then
				local l = Instance.new("PointLight")
				l.Color = Color3.fromHSV(hue, 0.6, 1)
				l.Range = 14
				l.Brightness = 1.4
				l.Parent = p
			end
		end
	elseif key == "Ancient" then
		-- old crumbling pillars and a faded royal chamber floor
		for i = 1, 6 do
			local a = i / 6 * math.pi * 2
			part({
				Parent = model,
				Size = Vector3.new(1.4, rng:NextNumber(3, 6), 1.4),
				CFrame = CFrame.new(at + Vector3.new(math.cos(a) * 7, -2, math.sin(a) * 7)) * CFrame.Angles(rng:NextNumber(-0.2, 0.2), 0, rng:NextNumber(-0.2, 0.2)),
				Material = Enum.Material.Limestone,
				Color = Color3.fromRGB(176, 160, 132),
			})
		end
		local l = part({ Parent = model, Size = Vector3.new(1, 1, 1), Transparency = 1, Position = at })
		local light = Instance.new("PointLight")
		light.Color = Color3.fromRGB(255, 210, 150)
		light.Range = 22
		light.Brightness = 0.9
		light.Parent = l
	elseif key == "Remains" or key == "Den" then
		for _ = 1, key == "Den" and 6 or 3 do
			part({
				Parent = model,
				Shape = Enum.PartType.Ball,
				Size = Vector3.new(1.6, 1, 2.2) * rng:NextNumber(0.7, 1.2),
				CFrame = CFrame.new(at + Vector3.new(rng:NextNumber(-3, 3), -2.5, rng:NextNumber(-3, 3))) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0),
				Material = Enum.Material.SmoothPlastic,
				Color = Color3.fromRGB(70, 52, 36),
				Reflectance = 0.05,
			})
		end
	else
		return -- seeds and the cache are shown by the food itself
	end
	model.Parent = c.folder
end

local function pickKind(depth: number): string?
	local total = 0
	for _, key in Config.DISCOVERY_ORDER do
		local d = Config.DISCOVERIES[key]
		if depth >= d.MinDepth then
			total += d.Weight
		end
	end
	if total <= 0 then
		return nil
	end
	local roll = rng:NextNumber(0, total)
	for _, key in Config.DISCOVERY_ORDER do
		local d = Config.DISCOVERIES[key]
		if depth >= d.MinDepth then
			roll -= d.Weight
			if roll <= 0 then
				return key
			end
		end
	end
	return nil
end

function Discoveries.reveal(c, key: string, at: Vector3)
	local d = Config.DISCOVERIES[key]
	if d.Cavity then
		workspace.Terrain:FillBall(at, d.Cavity, Enum.Material.Air)
		Colony.invalidateFloors(c, at, d.Cavity)
		local near = Colony.nearestNode(c, at, d.Cavity + 10)
		Colony.addNode(c, at, d.Cavity, false, near and near.id)
	end
	decorate(c, key, at)
	local reward = {}
	if d.Food then
		-- a pile of food in the tunnel: workers come and carry it home
		local fdef = Config.FOOD[d.Food[1]]
		local amount = d.Food[2] * (fdef and fdef.Value or 3)
		local pile = Instance.new("Model")
		pile.Name = "FoodDeposit"
		local color = d.Food[1] == "Seed" and Color3.fromRGB(150, 118, 76) or d.Food[1] == "Acorn" and Color3.fromRGB(150, 104, 52) or Color3.fromRGB(96, 66, 42)
		for _ = 1, 7 do
			part({
				Parent = pile,
				Shape = Enum.PartType.Ball,
				Size = Vector3.one * rng:NextNumber(0.9, 1.6),
				Position = at + Vector3.new(rng:NextNumber(-2.2, 2.2), -2.6, rng:NextNumber(-2.2, 2.2)),
				Material = Enum.Material.SmoothPlastic,
				Color = color,
			})
		end
		pile.Parent = c.folder
		G.Ants.addDeposit(c, at, amount, pile)
		table.insert(reward, amount .. " food for your workers to carry home")
	end
	if d.Sap then
		Colony.addFood(c, d.Sap)
		table.insert(reward, "+" .. d.Sap .. " food")
	end
	if d.Legacy then
		c.legacy = (c.legacy or 0) + d.Legacy
		table.insert(reward, "Legacy +" .. d.Legacy)
	end
	c.journal = c.journal or {}
	local first = not c.journal[key]
	c.journal[key] = (c.journal[key] or 0) + 1
	c.stats.discoveries = (c.stats.discoveries or 0) + 1
	G.event("discovery", at, key)
	G.toast(c.owner, string.format("DISCOVERY%s: %s! %s %s.", first and " (new!)" or "", d.Display, d.Desc, table.concat(reward, ", ")), "event")
	c.dirty = true
end

-- called from digging every chunk of soil
function Discoveries.roll(c, at: Vector3, depth: number)
	if depth < 2 or rng:NextNumber() > Config.DISCOVERY_CHANCE then
		return
	end
	local key = pickKind(depth)
	if key then
		Discoveries.reveal(c, key, at)
	end
end

return Discoveries
