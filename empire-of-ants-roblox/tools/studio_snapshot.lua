-- Run with execute_luau in the SERVER data model during a Studio playtest of an
-- unpublished place (no DataStores). Rebuilds a save of the first player's
-- colony from what is in the world: carved tunnels (terrain air under the
-- lawn), chamber markers and brood. HUD numbers are passed in via HUD below.
-- Output: compact JSON to store in ServerStorage.StudioSaves.colony_<userId>.
local HUD = HUD or { food = 0, W = 0, S = 0, D = 0, level = 1, objective = 1, maxDepth = 0 }
local Http = game:GetService("HttpService")
local Soil = require(game.ServerScriptService.EmpireServer.Soil)
local Config = require(game.ReplicatedStorage.Empire.Config)
local plr = game.Players:GetPlayers()[1]
local folder = workspace.Colonies:FindFirstChild("Colony_" .. plr.UserId)
-- which plot: the plot centre nearest to the colony's chambers (or the queen)
local probe = plr.Character and plr.Character:GetPivot().Position or Vector3.zero
for _, ch in folder:GetChildren() do
	if ch.Name:sub(1, 8) == "Chamber_" then
		probe = ch.Position
		break
	end
end
local plot, bd = 1, math.huge
for i, p in Config.PLOTS do
	local d = (Vector3.new(p.X, 0, p.Z) - Vector3.new(probe.X, 0, probe.Z)).Magnitude
	if d < bd then
		plot, bd = i, d
	end
end
local pc = Config.PLOTS[plot]
local o = Vector3.new(pc.X, Soil.surfaceHeight(pc.X, pc.Z), pc.Z)
-- tunnels: 8-stud cells that are mostly air below the surface
local R = Config.PLOT_RADIUS
local cells = {}
local T = workspace.Terrain
for x0 = math.floor((o.X - R) / 8) * 8, o.X + R, 8 do
	for z0 = math.floor((o.Z - R) / 8) * 8, o.Z + R, 8 do
		if (x0 + 4 - o.X) ^ 2 + (z0 + 4 - o.Z) ^ 2 <= R * R then
			local surf = Soil.surfaceHeight(x0 + 4, z0 + 4)
			local region = Region3.new(Vector3.new(x0, -200, z0), Vector3.new(x0 + 8, 16, z0 + 8))
			local _, occ = T:ReadVoxels(region, 4)
			local minY = region.CFrame.Position.Y - region.Size.Y / 2
			for iy = 1, occ.Size.Y - 1, 2 do
				local y = minY + (iy - 1) * 4
				if y + 8 < surf - 1.5 then
					local air = 0
					for dx = 1, 2 do
						for dy = 0, 1 do
							for dz = 1, 2 do
								if occ[dx][iy + dy][dz] < 0.5 then
									air += 1
								end
							end
						end
					end
					if air >= 4 then
						table.insert(cells, { math.round(x0 + 4 - o.X), math.round(y + 4 - o.Y), math.round(z0 + 4 - o.Z) })
					end
				end
			end
		end
	end
	task.wait()
end
-- entrances: top cells whose column opens to the sky
local entrances = {}
local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Include
params.FilterDescendantsInstances = { T }
for _, c in cells do
	local world = o + Vector3.new(c[1], c[2], c[3])
	local surf = Soil.surfaceHeight(world.X, world.Z)
	if surf - world.Y < 14 then
		local up = workspace:Raycast(world, Vector3.new(0, surf - world.Y + 6, 0), params)
		if not up then
			table.insert(entrances, { c[1], math.round(surf - o.Y), c[3] })
		end
	end
end
local parts = {}
for _, c in cells do
	table.insert(parts, c[1] .. "," .. c[2] .. "," .. c[3])
end
-- chambers and brood
local chambers, brood = {}, {}
local chs = {}
for _, ch in folder:GetChildren() do
	if ch.Name:sub(1, 8) == "Chamber_" then
		local c = ch.Position - Vector3.new(0, 2, 0) - o
		table.insert(chambers, { #chambers + 1, ch.Name:sub(9), math.round(c.X * 10) / 10, math.round(c.Y * 10) / 10, math.round(c.Z * 10) / 10 })
		table.insert(chs, ch.Position - Vector3.new(0, 2, 0))
	end
end
for _, b in folder:GetChildren() do
	if b.Name == "Brood" and b.Transparency < 1 then
		local len = b.Size.X
		local soldier = false
		local stage
		for name, base in { Egg = 0.95, Larva = 1.75, Pupa = 2.35 } do
			if math.abs(len - base) < 0.05 then
				stage = name
			elseif math.abs(len - base * 1.3) < 0.05 then
				stage, soldier = name, true
			end
		end
		local best, bdist = 1, math.huge
		for i, cp in chs do
			if (cp - b.Position).Magnitude < bdist then
				best, bdist = i, (cp - b.Position).Magnitude
			end
		end
		if stage then
			table.insert(brood, { soldier and "Soldier" or "Worker", stage, 0, best })
		end
	end
end
return Http:JSONEncode({
	v = 1,
	plot = plot,
	grid = table.concat(parts, ";"),
	gridR = 4.6,
	entrances = entrances,
	chambers = chambers,
	brood = brood,
	food = HUD.food,
	counts = { W = HUD.W, S = HUD.S, D = HUD.D },
	level = HUD.level,
	objective = HUD.objective,
	maxDepth = HUD.maxDepth,
	species = "Garden",
	upgrades = { Digging = 0, Brood = 0, Foraging = 0 },
	nextCaste = "Worker",
	soldierCmd = "Entrance",
	eggsLaid = #brood + HUD.W + HUD.S + HUD.D,
})
