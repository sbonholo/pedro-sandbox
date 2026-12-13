-- AntRenderer: draws every creature from server snapshots: your ants, helper
-- queens, princesses, rival ants, raiders, backyard bugs and flying queens.
-- Near ones get a full jointed, animated rig; far ones a cheap single shape.
-- Rigs are pooled so thousands of hatch/despawn events stay cheap.
local RunService = game:GetService("RunService")

local Renderer = {}
local AntRig, Config, Animator
local Store = require(game:GetService("ReplicatedStorage"):WaitForChild("Empire"):WaitForChild("Store"))

local NEAR, FAR = 120, 135 -- hysteresis between full rig and LOD shape
local Settings = require(script.Parent:WaitForChild("Settings"))
local MAX_RIGS = 70 -- only the closest ones get a full animated rig (big colonies stay smooth; set by the graphics level)
local rigCut = math.huge -- distance of the MAX_RIGS-th closest creature
local rankT = 0
local INTERVAL = 0.2

local folder: Folder
local ants = {} -- [id] = entry
local pools = {} -- [code] = { models }
local lodPool = {}

local CARRY_LOOK = {
	[1] = { size = Vector3.new(1.3, 1.0, 1.1), color = Color3.fromRGB(226, 196, 146), mat = Enum.Material.Sand },
	[2] = { size = Vector3.new(0.9, 0.9, 0.9), color = Color3.fromRGB(250, 250, 255), mat = Enum.Material.Glass, box = true },
	[3] = { size = Vector3.new(0.8, 0.6, 1.5), color = Color3.fromRGB(48, 42, 40), mat = Enum.Material.SmoothPlastic },
	[4] = { size = Vector3.new(1.2, 1.0, 1.2), color = Color3.fromRGB(245, 232, 200), mat = Enum.Material.SmoothPlastic },
	[5] = { size = Vector3.new(1.4, 0.8, 1.2), color = Color3.fromRGB(196, 146, 84), mat = Enum.Material.Sand },
	[6] = { size = Vector3.new(0.95, 0.68, 0.68), color = Color3.fromRGB(246, 242, 228), mat = Enum.Material.SmoothPlastic },
	[7] = { size = Vector3.new(1.6, 1.0, 1.0), color = Color3.fromRGB(242, 232, 204), mat = Enum.Material.SmoothPlastic },
	[8] = { size = Vector3.new(2.1, 1.1, 1.1), color = Color3.fromRGB(212, 184, 138), mat = Enum.Material.SmoothPlastic },
	[10] = { size = Vector3.new(1.3, 0.9, 1.4), color = Color3.fromRGB(58, 50, 40), mat = Enum.Material.SmoothPlastic },
	[11] = { size = Vector3.new(1.1, 1.0, 1.1), color = Color3.fromRGB(150, 116, 82), mat = Enum.Material.Sand }, -- soil pellet
	[12] = { size = Vector3.new(1.0, 1.0, 1.0), color = Color3.fromRGB(110, 30, 70), mat = Enum.Material.SmoothPlastic },
}

local function def(code: number)
	return Config.SNAP[code] or Config.SNAP[1]
end

local function makeCarry(flag: number): Part
	local look = CARRY_LOOK[flag] or CARRY_LOOK[1]
	local p = Instance.new("Part")
	p.Name = "Carry"
	p.Size = look.size
	p.Color = look.color
	p.Material = look.mat
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.CastShadow = false
	if not look.box then
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
	end
	if look.mat == Enum.Material.Glass then
		p.Transparency = 0.15
	end
	return p
end

local function healthBar(m: Model, height: number)
	local bb = Instance.new("BillboardGui")
	bb.Name = "Health"
	bb.Size = UDim2.fromOffset(70, 9)
	bb.StudsOffsetWorldSpace = Vector3.new(0, height, 0)
	bb.MaxDistance = 140
	bb.LightInfluence = 0
	local back = Instance.new("Frame")
	back.Size = UDim2.fromScale(1, 1)
	back.BackgroundColor3 = Color3.fromRGB(30, 20, 16)
	back.BorderSizePixel = 0
	back.Parent = bb
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(230, 80, 60)
	fill.BorderSizePixel = 0
	fill.Parent = back
	bb.Parent = m.PrimaryPart
	return bb
end

local function buildRig(code: number): Model
	local d = def(code)
	local m
	if d.Kind == "Raider" then
		m = AntRig.buildBug(d.Name, d.Scale)
		healthBar(m, 5 * d.Scale)
	elseif d.Kind == "Critter" then
		m = AntRig.buildCritter(d.Name, d.Scale)
		healthBar(m, 4 * d.Scale).Enabled = false
	else
		local sp = Config.SPECIES[d.Species] or Config.SPECIES.Garden
		m = AntRig.build({ caste = d.Caste, scale = d.Scale, colors = sp, shape = sp.Shape, wings = d.Wings })
		if d.Skin then
			-- premium look (no lights or sparkles: dozens of ants would be slow)
			Store.applyLook(m, d.Skin, sp, false)
		end
		if d.Rival then
			healthBar(m, 3.2 * d.Scale / 0.42).Enabled = false
		end
	end
	for _, p in m:GetDescendants() do
		if p:IsA("BasePart") then
			p.CastShadow = false
		end
	end
	return m
end

local function acquireRig(code: number): Model
	pools[code] = pools[code] or {}
	local m = table.remove(pools[code]) or buildRig(code)
	m.Parent = folder
	Animator.register(m)
	return m
end

local function releaseRig(code: number, m: Model)
	Animator.unregister(m)
	local carry = m:FindFirstChild("Carry", true)
	if carry then
		carry:Destroy()
	end
	m:SetAttribute("Look", nil)
	for _, p in m:GetDescendants() do
		local base = p:GetAttribute("BaseT")
		if base then
			p.Transparency = base
		end
	end
	m.Parent = nil
	table.insert(pools[code], m)
end

local function acquireLod(scale: number, color: Color3): Part
	local p = table.remove(lodPool)
	if not p then
		p = Instance.new("Part")
		p.Name = "AntLOD"
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.Material = Enum.Material.SmoothPlastic
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
	end
	p.Color = color
	p.Size = Vector3.new(1.6, 0.9, 6.5) * scale
	p.Parent = folder
	return p
end

local function lodColor(d): Color3
	if d.Skin and Store.LOOKS[d.Skin] then
		return Store.LOOKS[d.Skin].Body
	elseif d.Species then
		return (Config.SPECIES[d.Species] or Config.SPECIES.Garden).Body
	elseif d.Name == "Grasshopper" or d.Name == "Caterpillar" then
		return Color3.fromRGB(110, 160, 64)
	elseif d.Name == "Ladybug" then
		return Color3.fromRGB(214, 34, 30)
	elseif d.Name == "Earthworm" then
		return Color3.fromRGB(180, 104, 100)
	elseif d.Name == "Butterfly" then
		return Color3.fromRGB(240, 130, 30)
	elseif d.Name == "PillBug" then
		return Color3.fromRGB(86, 86, 92)
	end
	return Color3.fromRGB(40, 34, 30)
end

local function setCarry(e, flag: number)
	-- only real items are carried: fight, dig, fly and similar flags are states
	if flag >= 13 or flag == 9 then
		flag = 0
	end
	if e.carryFlag == flag then
		return
	end
	e.carryFlag = flag
	if not e.model then
		return
	end
	local old = e.model:FindFirstChild("Carry", true)
	if old then
		old:Destroy()
	end
	if flag > 0 then
		local head = e.model:FindFirstChild("Head")
		local cp = head and head:FindFirstChild("CarryPoint") :: Attachment
		if head and cp then
			local item = makeCarry(flag)
			item.Size *= math.clamp(e.scale / 0.42, 0.8, 1.4)
			item.CFrame = cp.WorldCFrame
			local w = Instance.new("Weld")
			w.Part0 = head
			w.Part1 = item
			w.C0 = cp.CFrame
			w.Parent = item
			item.Parent = head
		end
	end
end

-- pill bugs roll into a ball; burrowed worms are hidden
local function setLook(e, look: string)
	local m = e.model
	if not m or m:GetAttribute("Look") == look then
		return
	end
	m:SetAttribute("Look", look)
	for _, p in m:GetDescendants() do
		if p:IsA("BasePart") and p ~= m.PrimaryPart then
			if p:GetAttribute("BaseT") == nil then
				p:SetAttribute("BaseT", p.Transparency)
			end
			local base = p:GetAttribute("BaseT")
			if look == "Hidden" then
				p.Transparency = 1
			elseif look == "Rolled" then
				p.Transparency = p.Name == "Rolled" and 0 or 1
			else
				p.Transparency = base
			end
		end
	end
end

local function removeAnt(id: number)
	local e = ants[id]
	if not e then
		return
	end
	if e.model then
		releaseRig(e.code, e.model)
	end
	if e.lod then
		e.lod.Parent = nil
		table.insert(lodPool, e.lod)
	end
	ants[id] = nil
end

function Renderer.onSnapshot(buf: buffer)
	local now = os.clock()
	local count = buffer.readu16(buf, 0)
	local seen = {}
	local o = 2
	for _ = 1, count do
		local id = buffer.readu16(buf, o)
		local code = buffer.readu8(buf, o + 2)
		local carry = buffer.readu8(buf, o + 3)
		local pos = Vector3.new(buffer.readi16(buf, o + 4) / 8, buffer.readi16(buf, o + 6) / 8, buffer.readi16(buf, o + 8) / 8)
		local yaw = buffer.readu8(buf, o + 10) / 255 * math.pi * 2
		local extra = buffer.readu8(buf, o + 11)
		o += 12
		seen[id] = true
		if not Config.SNAP[code] then
			code = 1
		end
		local e = ants[id]
		if e and e.code ~= code then
			removeAnt(id)
			e = nil
		end
		if not e then
			local d = def(code)
			e = {
				code = code,
				def = d,
				scale = d.Scale,
				enemy = d.Kind ~= "Ant" or d.Rival == true,
				from = pos,
				to = pos,
				cur = pos,
				start = now,
				look = Vector3.new(-math.sin(yaw), 0, -math.cos(yaw)),
				yaw = yaw,
				carryFlag = -1,
				carry = carry,
				extra = extra,
			}
			ants[id] = e
		else
			if (pos - e.cur).Magnitude > 30 then
				e.cur = pos
			end
			e.from = e.cur
			e.to = pos
			e.start = now
			e.yaw = yaw
			e.carry = carry
			e.extra = extra
		end
	end
	for id in ants do
		if not seen[id] then
			removeAnt(id)
		end
	end
end

local FLAG_FIGHT, FLAG_DIG, FLAG_FLY, FLAG_ROLLED, FLAG_HIDDEN = 9, 13, 20, 21, 22

local function update(dt: number)
	local now = os.clock()
	local camPos = workspace.CurrentCamera.CFrame.Position
	local parts, cfs = {}, {}
	-- a few times a second, find how far the MAX_RIGS-th closest creature is
	rankT -= dt
	if rankT <= 0 then
		rankT = 0.3
		MAX_RIGS = Settings.gfx().Rigs
		local list = {}
		for _, e in ants do
			table.insert(list, (e.cur - camPos).Magnitude)
		end
		if #list > MAX_RIGS then
			table.sort(list)
			rigCut = list[MAX_RIGS]
		else
			rigCut = math.huge
		end
	end
	for _, e in ants do
		local alpha = math.clamp((now - e.start) / INTERVAL, 0, 1)
		local prev = e.cur
		e.cur = e.from:Lerp(e.to, alpha)
		local moved = e.cur - prev
		local flatMove = Vector3.new(moved.X, 0, moved.Z)
		local speed = dt > 0 and flatMove.Magnitude / dt or 0
		local flying = e.carry == FLAG_FLY
		local want
		if flatMove.Magnitude > 0.004 then
			want = flatMove.Unit
		else
			want = Vector3.new(-math.sin(e.yaw), 0, -math.cos(e.yaw))
		end
		local look = e.look:Lerp(want, 1 - math.exp(-9 * dt))
		if look.Magnitude < 0.01 then
			look = want
		end
		e.look = look.Unit
		local dist = (e.cur - camPos).Magnitude
		local lift = 1.6 * e.scale
		local cf = CFrame.lookAt(e.cur, e.cur + e.look) * CFrame.new(0, lift, 0)
		if (dist < NEAR or (e.model and dist < FAR)) and dist <= rigCut + (e.model and 4 or 0) then
			if not e.model then
				if e.lod then
					e.lod.Parent = nil
					table.insert(lodPool, e.lod)
					e.lod = nil
				end
				e.model = acquireRig(e.code)
				e.carryFlag = -1
			end
			local d = e.def
			local bar = e.model.PrimaryPart:FindFirstChild("Health")
			if bar then
				local hurt = e.extra < 100
				bar.Enabled = d.Kind == "Raider" or hurt
				bar.Frame.Fill.Size = UDim2.fromScale(math.clamp(e.extra / 100, 0, 1), 1)
			end
			if d.Kind == "Ant" then
				setCarry(e, e.carry)
				Animator.setState(e.model, speed, e.carry > 0 and e.carry < 13 and e.carry ~= FLAG_FIGHT, e.carry == FLAG_FIGHT or e.carry == FLAG_DIG, flying)
			else
				setLook(e, e.carry == FLAG_ROLLED and "Rolled" or e.carry == FLAG_HIDDEN and "Hidden" or "Normal")
				Animator.setState(e.model, e.carry == FLAG_ROLLED and 0 or speed, false, e.carry == FLAG_FIGHT, flying)
			end
			table.insert(parts, e.model.PrimaryPart)
			table.insert(cfs, cf)
		else
			if e.model then
				releaseRig(e.code, e.model)
				e.model = nil
			end
			if not e.lod then
				e.lod = acquireLod(e.scale, lodColor(e.def))
			end
			e.lod.Transparency = e.carry == FLAG_HIDDEN and 1 or 0
			table.insert(parts, e.lod)
			table.insert(cfs, CFrame.lookAt(e.cur, e.cur + e.look) * CFrame.new(0, lift * 0.6, 0))
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

-- nearest thing the queen can bite (raiders, rival ants, bugs on the ground)
function Renderer.nearestEnemy(pos: Vector3, range: number)
	local best, bd = nil, range
	for _, e in ants do
		if e.enemy and e.carry ~= FLAG_HIDDEN and e.carry ~= FLAG_FLY then
			local d = Vector3.new(e.cur.X - pos.X, 0, e.cur.Z - pos.Z).Magnitude - e.scale * 2.2
			if d < bd and math.abs(e.cur.Y - pos.Y) < 10 then
				best, bd = e, d
			end
		end
	end
	return best
end
Renderer.nearestRaider = Renderer.nearestEnemy

function Renderer.count(): number
	local n = 0
	for _ in ants do
		n += 1
	end
	return n
end

function Renderer.start(deps)
	AntRig = deps.AntRig
	Config = deps.Config
	Animator = deps.Animator
	folder = Instance.new("Folder")
	folder.Name = "ClientAnts"
	folder.Parent = workspace
	deps.Net.get("AntSnapshot").OnClientEvent:Connect(Renderer.onSnapshot)
	RunService.RenderStepped:Connect(update)
end

return Renderer
