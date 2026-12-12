-- AntRenderer: draws the colony's ants from server snapshots.
-- Near ants get a full jointed, animated rig; far ants a cheap single shape.
-- Rigs are pooled so thousands of hatch/despawn events stay cheap.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Renderer = {}
local AntRig, Config, Animator

local CASTES = { "Worker", "Scout", "Soldier", "Beetle", "Spider" }
local RAIDER = { Beetle = true, Spider = true }

local function scaleOf(caste: string): number
	local d = Config.CASTES[caste] or Config.ENEMIES[caste]
	return d and d.Scale or 0.42
end
local NEAR, FAR = 120, 135 -- hysteresis between full rig and LOD shape
local INTERVAL = 0.2

local folder: Folder
local ants = {} -- [id] = entry
local pools = { Worker = {}, Scout = {}, Soldier = {}, Beetle = {}, Spider = {} }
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
}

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

local function acquireRig(caste: string): Model
	local m = table.remove(pools[caste])
	if not m then
		if RAIDER[caste] then
			m = AntRig.buildBug(caste, scaleOf(caste))
			-- health bar over raiders
			local bb = Instance.new("BillboardGui")
			bb.Name = "Health"
			bb.Size = UDim2.fromOffset(70, 9)
			bb.StudsOffsetWorldSpace = Vector3.new(0, 5 * scaleOf(caste), 0)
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
		else
			m = AntRig.build({ caste = caste, scale = scaleOf(caste), colors = Config.SPECIES.Garden })
		end
		for _, p in m:GetDescendants() do
			if p:IsA("BasePart") then
				p.CastShadow = false
			end
		end
	end
	m.Parent = folder
	Animator.register(m)
	return m
end

local function releaseRig(caste: string, m: Model)
	Animator.unregister(m)
	local carry = m:FindFirstChild("Carry", true)
	if carry then
		carry:Destroy()
	end
	m.Parent = nil
	table.insert(pools[caste], m)
end

local function acquireLod(scale: number): Part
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
		p.Color = Config.SPECIES.Garden.Body
		local m = Instance.new("SpecialMesh")
		m.MeshType = Enum.MeshType.Sphere
		m.Parent = p
	end
	p.Size = Vector3.new(1.6, 0.9, 6.5) * scale
	p.Parent = folder
	return p
end

local function setCarry(e, flag: number)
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

local function removeAnt(id: number)
	local e = ants[id]
	if not e then
		return
	end
	if e.model then
		releaseRig(e.caste, e.model)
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
		local casteCode = buffer.readu8(buf, o + 2)
		local carry = buffer.readu8(buf, o + 3)
		local pos = Vector3.new(buffer.readi16(buf, o + 4) / 8, buffer.readi16(buf, o + 6) / 8, buffer.readi16(buf, o + 8) / 8)
		local yaw = buffer.readu8(buf, o + 10) / 255 * math.pi * 2
		local extra = buffer.readu8(buf, o + 11)
		o += 12
		seen[id] = true
		local caste = CASTES[casteCode] or "Worker"
		local e = ants[id]
		if e and e.caste ~= caste then
			removeAnt(id)
			e = nil
		end
		if not e then
			e = {
				caste = caste,
				scale = scaleOf(caste),
				raider = RAIDER[caste] == true,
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

local function update(dt: number)
	local now = os.clock()
	local camPos = workspace.CurrentCamera.CFrame.Position
	local parts, cfs = {}, {}
	for _, e in ants do
		local alpha = math.clamp((now - e.start) / INTERVAL, 0, 1)
		local prev = e.cur
		e.cur = e.from:Lerp(e.to, alpha)
		local moved = e.cur - prev
		local speed = dt > 0 and moved.Magnitude / dt or 0
		local want
		if moved.Magnitude > 0.004 then
			want = moved.Unit
		else
			want = Vector3.new(-math.sin(e.yaw), 0, -math.cos(e.yaw))
		end
		-- keep ants mostly level unless climbing a real slope
		local look = e.look:Lerp(want, 1 - math.exp(-9 * dt))
		if look.Magnitude < 0.01 then
			look = want
		end
		e.look = look.Unit
		local dist = (e.cur - camPos).Magnitude
		local lift = 1.6 * e.scale
		local cf = CFrame.lookAt(e.cur, e.cur + e.look) * CFrame.new(0, lift, 0)
		if dist < NEAR or (e.model and dist < FAR) then
			if not e.model then
				if e.lod then
					e.lod.Parent = nil
					table.insert(lodPool, e.lod)
					e.lod = nil
				end
				e.model = acquireRig(e.caste)
				e.carryFlag = -1
			end
			if e.raider then
				local bar = e.model.PrimaryPart:FindFirstChild("Health")
				if bar then
					bar.Frame.Fill.Size = UDim2.fromScale(math.clamp(e.extra / 100, 0, 1), 1)
				end
				Animator.setState(e.model, speed, false, e.carry == 9)
			else
				setCarry(e, e.carry == 9 and 0 or e.carry)
				Animator.setState(e.model, speed, e.carry > 0 and e.carry ~= 9, e.carry == 9)
			end
			table.insert(parts, e.model.PrimaryPart)
			table.insert(cfs, cf)
		else
			if e.model then
				releaseRig(e.caste, e.model)
				e.model = nil
			end
			if not e.lod then
				e.lod = acquireLod(e.scale)
			end
			table.insert(parts, e.lod)
			table.insert(cfs, CFrame.lookAt(e.cur, e.cur + e.look) * CFrame.new(0, lift * 0.6, 0))
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

-- nearest raider to a point (for the queen's bite prompt)
function Renderer.nearestRaider(pos: Vector3, range: number)
	local best, bd = nil, range
	for _, e in ants do
		if e.raider then
			local d = Vector3.new(e.cur.X - pos.X, 0, e.cur.Z - pos.Z).Magnitude - e.scale * 2.2
			if d < bd and math.abs(e.cur.Y - pos.Y) < 10 then
				best, bd = e, d
			end
		end
	end
	return best
end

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
