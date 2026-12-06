-- The race itself: ship physics, AI drivers, collisions, laps and positions.
-- Pure maths on track coordinates (s along, d across). A line-by-line port of the browser game's sim.js.
local U = require(script.Parent.Util)
local clamp, damp, lerp, smooth = U.clamp, U.damp, U.lerp, U.smooth

local Sim = {}
Sim.__index = Sim

local TUNE = {
	vmax = 140, accel = 62, brake = 92, latA = 108,
	boostV = 1.36, boostA = 1.9, boostDrain = 27, boostRegen = 2.2,
	rechargeRate = 42, driftCharge = 10, padKick = 20, padTime = 1.5,
	shipHalf = 1.7,
	vLat = 26, vLatDrift = 60,
	dashDist = 7, dashTime = 0.36, dashCool = 1.0,
}
Sim.TUNE = TUNE
local H = 1 / 120 -- physics step

Sim.DIFFICULTY = {
	easy = {v = {0.84, 0.92}, skill = {0.7, 0.82}, grid = 5, band = 1, label = "Easy"},
	normal = {v = {0.895, 0.972}, skill = {0.8, 0.92}, grid = 7, band = 0.6, label = "Normal"},
	hard = {v = {0.955, 1.012}, skill = {0.86, 0.94}, grid = 9, band = 0.25, label = "Hard"},
	extreme = {v = {1.0, 1.06}, skill = {0.92, 0.98}, grid = 9, band = 0.1, label = "Extreme", grip = 1.06, boostAt = {35, 60}},
	impossible = {v = {1.07, 1.14}, skill = {0.96, 1.0}, grid = 9, band = 0, label = "Impossible", grip = 1.14, boostAt = {20, 40}},
}
Sim.DIFF_ORDER = {"easy", "normal", "hard", "extreme", "impossible"}
local NAMES = {"Vega", "Orion", "Nyx", "Atlas", "Lyra", "Draco", "Juno", "Rigel", "Astra"}
local LOOK = {0, 22, 48, 80, 118, 162, 212, 270}
local IDLE = {steer = 0, gas = false, brake = true, boost = false, drift = false}

local function sign(x)
	return x > 0 and 1 or (x < 0 and -1 or 0)
end

local function makeRacer(id, isPlayer)
	return {
		id = id, isPlayer = isPlayer, name = isPlayer and "You" or NAMES[((id - 1) % #NAMES) + 1], look = id,
		s = 0, dist = 0, d = 0, v = 0, phi = 0, vphi = 0, steer = 0, slip = 0,
		energy = 55, boosting = false, drifting = false, inRecharge = false,
		padT = 0, hitT = 0, wallT = 0, resetCool = 0, stuckT = 0, bumpT = 0,
		pm = 0.19, driftT = 0, dashT = 0, dashDir = 1, dashCool = 0, rollT = 0,
		vmax = TUNE.vmax, vmax0 = TUNE.vmax, latA = TUNE.latA, skill = 0.9,
		lane = 0, lineGain = 0.8, side = 1, inSplit = false, boostOn = false, boostAt = 60,
		auto = not isPlayer, lapDone = -1, lapStart = 0, lapTimes = {}, bestLap = math.huge, cpNext = 1, splits = {},
		finished = false, finishTime = 0, place = 1,
		ctl = {steer = 0, gas = false, brake = false, boost = false, drift = false},
	}
end

function Sim.new(td, o)
	local self = setmetatable({td = td, racers = {}, events = {}, blocks = {}, tick = 0}, Sim)
	self:reset(o or {mode = "race", difficulty = "normal", laps = 3})
	return self
end

-- o: {mode = "race" | "trial" | "online", difficulty, laps, slot (grid place in online races), seed}
function Sim:reset(o)
	local td = self.td
	self.mode, self.laps, self.diff = o.mode, o.laps, o.difficulty
	self.time, self.raceTime, self.running, self.acc = 0, 0, false, 0
	self.pendReset, self.pendDash = false, 0
	self.events = {}
	local D = Sim.DIFFICULTY[o.difficulty] or Sim.DIFFICULTY.normal
	self.band = D.band
	local rnd = U.rng(o.seed or 20261205)
	local count = (o.mode == "trial" or o.mode == "online") and 1 or 10
	local ais = {}
	for i = 1, count - 1 do
		local r = makeRacer(i, false)
		local q = (i - 1 + rnd() * 0.8) / 8.8
		r.vmax0 = TUNE.vmax * lerp(D.v[2], D.v[1], q)
		r.vmax = r.vmax0
		r.skill = lerp(D.skill[2], D.skill[1], clamp(q + (rnd() - 0.5) * 0.3, 0, 1))
		r.lane = (rnd() * 2 - 1) * 3.5
		r.lineGain = 0.55 + rnd() * 0.45
		r.boostAt = D.boostAt and (D.boostAt[1] + rnd() * (D.boostAt[2] - D.boostAt[1])) or (45 + rnd() * 40)
		if D.grip then r.latA = TUNE.latA * D.grip end
		r.side = rnd() < 0.5 and -1 or 1
		table.insert(ais, r)
	end
	table.sort(ais, function(a, b) return a.vmax0 > b.vmax0 end)
	local p = makeRacer(0, true)
	p.auto = o.autopilot == true
	local order = table.clone(ais)
	local slot = count == 1 and 0 or D.grid
	table.insert(order, math.min(slot, #order) + 1, p)
	for k, r in ipairs(order) do
		local gk = (count == 1 and o.slot) or (k - 1)
		local dist, d = td.grid(gk)
		r.dist, r.s, r.d = dist, td.wrap(dist), d
	end
	self.racers = {p}
	for _, r in ipairs(ais) do table.insert(self.racers, r) end
	self.player = p
	self:standings()
end

function Sim:emit(kind, r, v)
	table.insert(self.events, {type = kind, r = r, v = v})
end

-- Advance the race by dt seconds. input = the player's controls.
function Sim:step(dt, input)
	if input.reset then self.pendReset = true end
	if input.dash and input.dash ~= 0 then self.pendDash = input.dash end
	self.acc += dt
	local nsub = 0
	while self.acc >= H and nsub < 14 do
		self:sub(H, input)
		self.acc -= H
		nsub += 1
	end
	if nsub == 14 then self.acc = 0 end
	self:standings()
end

function Sim:sub(h, input)
	self.time += h
	self.tick += 1
	if self.running then self.raceTime += h end
	local pd = self.player.dist
	for _, r in ipairs(self.racers) do
		local c
		if r.isPlayer and not r.auto then
			c = r.ctl
			c.steer, c.gas, c.brake, c.boost, c.drift = input.steer, input.gas, input.brake, input.boost, input.drift
			if self.pendReset and self.running then self:resetRacer(r) end
			if self.pendDash ~= 0 and self.running and r.dashCool <= 0 and r.v > 25 then
				r.dashT = TUNE.dashTime
				r.dashDir = self.pendDash > 0 and 1 or -1
				r.dashCool = TUNE.dashCool
				self:emit("dash", r, r.dashDir)
			end
			self.pendReset = false
			self.pendDash = 0
		else
			-- Opponents speed up a little when far behind the player and ease off when far ahead.
			local gap = r.isPlayer and 0 or clamp((pd - r.dist) / 600, -0.5, 0.5)
			r.vmax = r.vmax0 * (1 + self.band * 0.1 * gap) * (r.finished and 0.55 or 1)
			if (self.tick + r.id) % 4 == 0 then c = self:ai(r) else c = r.ctl end -- the AI thinks 30 times a second
		end
		if not self.running then c = IDLE end
		self:move(r, c, h)
	end
	self:collide()
	if self.running then self:progress() end
end

function Sim:move(r, c, h)
	local td, T, F = self.td, TUNE, self.td.feat
	local k, hw, slope = td.kappaAt(r.s), td.hwAt(r.s), td.slopeAt(r.s)
	local prevS = r.s
	r.padT = math.max(0, r.padT - h)
	r.hitT = math.max(0, r.hitT - h)
	r.wallT = math.max(0, r.wallT - h)
	r.resetCool = math.max(0, r.resetCool - h)
	r.bumpT = math.max(0, r.bumpT - h)

	-- Boost energy
	local want = c.boost and r.energy > 0.5 and r.v > 12
	r.boosting = want and (r.boosting or r.energy >= 6)
	if r.boosting then
		r.energy = math.max(0, r.energy - T.boostDrain * h)
		if r.energy <= 0 then r.boosting = false end
	else
		r.energy = math.min(100, r.energy + T.boostRegen * h)
	end

	-- Speed
	local pad = r.padT > 0
	local vmax = r.vmax * (r.boosting and T.boostV or 1) + (pad and 26 or 0)
	local A = T.accel * (r.boosting and T.boostA or 1) + (pad and 45 or 0)
	local a = 0
	if c.gas or r.boosting or pad then
		a += A * (1 - r.v / vmax)
	else
		a -= 4 + 16 * (r.v / T.vmax)
	end
	if c.brake then a -= T.brake end
	a -= slope * 22
	a -= math.abs(math.sin(r.phi - r.vphi)) * 30 * (r.v / T.vmax)
	if r.wallT > 0 then a -= 22 end
	r.v = math.max(0, r.v + a * h)

	-- Steering. phi = where the nose points, vphi = where the ship is really going, both from the road direction.
	local human = r.isPlayer and not r.auto
	local stick = clamp(c.steer, -1, 1)
	local building = math.abs(stick) > math.abs(r.steer) and stick * r.steer >= 0
	r.steer = damp(r.steer, stick, human and (building and 7.5 or 14) or 10, h)
	r.drifting = c.drift == true and r.v > 35
	local low = math.min(1, r.v / 14)
	local sdot = (r.v * math.cos(r.vphi)) / clamp(1 - k * r.d, 0.6, 1.6)
	-- For the player the track pulls the ship around gentle bends by itself; real turns get no help.
	local bend = k * sdot * (human and (1 - 0.6 * (1 - smooth(1 / 400, 1 / 190, math.abs(k)))) or 1)
	if human then
		local drift = r.drifting
		r.pm = damp(r.pm, math.asin(math.min(0.6, (drift and T.vLatDrift or T.vLat) / math.max(r.v, 20))), 7, h)
		local wmax = math.min(1.7, (drift and 230 or 155) / math.max(r.v, 30))
		local yaw = clamp((r.steer * r.pm - r.phi) * (drift and 6 or 8.5), -wmax, wmax) * low
		r.phi = clamp(r.phi + (yaw - bend) * h, -r.pm, r.pm)
	else
		local wmax = math.min(1.3, r.latA / math.max(r.v, 30))
		if r.drifting then wmax *= 1.5 end
		r.phi += (r.steer * wmax * low - bend) * h
	end
	local cap = ((r.drifting and 1.3 or 1.05) * r.latA) / math.max(r.v, 30)
	local turn = clamp((r.phi - r.vphi) * (r.drifting and 4 or (human and 12 or 9)), -cap, cap)
	r.vphi += (turn - bend) * h
	r.slip = r.phi - r.vphi
	local sliding = r.drifting and math.abs(r.slip) > 0.1 and r.v > 60
	if sliding then r.energy = math.min(100, r.energy + T.driftCharge * h) end
	if human then
		-- Drift boost: hold a real slide for a moment, then let go for a free kick of speed.
		if sliding and math.abs(r.steer) > 0.5 then
			r.driftT += h
		elseif not r.drifting then
			if r.driftT >= 0.6 then
				local lv = math.min(r.driftT, 2)
				r.padT = math.max(r.padT, 0.4 + 0.35 * lv)
				r.v += 4 + 5 * lv
				self:emit("driftboost", r, lv >= 1.4 and 2 or 1)
			end
			r.driftT = 0
		end
	end

	-- Move
	r.dashCool = math.max(0, r.dashCool - h)
	if r.dashT > 0 then
		local u = 1 - r.dashT / T.dashTime
		r.d += r.dashDir * T.dashDist * (math.pi / (2 * T.dashTime)) * math.sin(math.pi * u) * h
		r.dashT = math.max(0, r.dashT - h)
	end
	r.d += r.v * math.sin(r.vphi) * h
	local adv = sdot * h
	r.s = td.wrap(r.s + adv)
	r.dist += adv

	-- Boost pads and recharge strips
	for _, p in ipairs(F.pads) do
		if r.padT < 0.9 and r.s >= p.s0 and r.s <= p.s1 and r.d > p.d0 and r.d < p.d1 then
			r.padT = T.padTime
			r.v = math.min(r.v + T.padKick, r.vmax * T.boostV + 30)
			self:emit("pad", r)
		end
	end
	r.inRecharge = false
	for _, z in ipairs(F.recharge) do
		if r.s >= z.s0 and r.s <= z.s1 and r.d > z.d0 and r.d < z.d1 then
			r.energy = math.min(100, r.energy + T.rechargeRate * h)
			r.inRecharge = true
		end
	end

	-- Rocks, drifting debris, energy barriers
	for _, rk in ipairs(F.rocks) do self:hitRock(r, rk.s, rk.d, rk.r, rk, h) end
	for _, mv in ipairs(F.movers) do self:hitRock(r, mv.s, td.moverD(mv, self.time), mv.r, nil, h) end
	for _, b in ipairs(F.barriers) do
		if r.hitT <= 0 and td.delta(b.s, prevS) > 0 and td.delta(b.s, r.s) <= 0 and r.d > b.d0 - 0.9 and r.d < b.d1 + 0.9 then
			r.v *= 0.55
			r.energy = math.max(0, r.energy - 18)
			r.hitT = 0.4
			self:emit("zap", r)
		end
	end

	-- Side walls and the island in the split section
	local lim = hw - T.shipHalf - 0.2
	if r.d > lim then self:wall(r, lim, 1) elseif r.d < -lim then self:wall(r, -lim, -1) end
	local iw = td.islandAt(r.s)
	if iw > 0 then
		local il = iw + T.shipHalf
		if math.abs(r.d) < il then
			local side = r.d ~= 0 and sign(r.d) or (r.vphi >= 0 and 1 or -1)
			self:wall(r, side * il, -side)
		end
	end

	-- An AI that gets stuck is put back on the road.
	if r.auto and self.running and not r.finished then
		r.stuckT = r.v < 6 and r.stuckT + h or 0
		if r.stuckT > 1.5 then
			r.stuckT = 0
			self:resetRacer(r)
		end
	end
end

function Sim:wall(r, lim, dir)
	r.d = lim
	local into = math.sin(r.vphi) * dir
	if into > 0 then
		local imp = into * r.v
		if imp > 6 then r.v *= 1 - math.min(0.4, into * 0.7) end
		r.vphi = -r.vphi * 0.2
		r.phi = r.phi * 0.55 - dir * 0.02
		if imp > 5 then self:emit("wall", r, imp) end
	end
	r.wallT = 0.12
end

function Sim:hitRock(r, rs, rd, rr, rk, h)
	local td = self.td
	local dsr = td.delta(rs, r.s)
	local sum = rr + TUNE.shipHalf
	if dsr > sum or dsr < -sum then return end
	local dd = r.d - rd
	if dsr * dsr + dd * dd >= sum * sum then return end
	local side = dd >= 0 and 1 or -1
	if rk then
		if side > 0 and not rk.roomR then side = -1 elseif side < 0 and not rk.roomL then side = 1 end
	end
	if r.hitT <= 0 then
		local head = clamp(1 - math.abs(dd) / sum, 0, 1)
		r.v *= 1 - (0.25 + 0.4 * head)
		r.vphi += side * 0.12
		r.phi += side * 0.06
		r.hitT = 0.6
		r.energy = math.max(0, r.energy - 8)
		self:emit("crash", r, head)
	end
	-- Slide sideways around it; hold position until clear.
	r.d += side * 45 * h
	local dd2 = r.d - rd
	local rem = sum * sum - dd2 * dd2
	if rem > 0 and dsr > 0 then
		local ns = rs - math.sqrt(rem)
		local back = td.delta(r.s, ns)
		if back > 0 then
			r.s = td.wrap(ns)
			r.dist -= back
		end
	end
end

function Sim:collide()
	local R, td = self.racers, self.td
	local n = #R
	for i = 1, n do
		for j = i + 1, n do
			local a, b = R[i], R[j]
			local dsr = td.delta(b.s, a.s)
			local dd = b.d - a.d
			if dsr <= 5.2 and dsr >= -5.2 and dd <= 3.5 and dd >= -3.5 then
				local nx, ny = dsr / 5.2, dd / 3.5
				if nx * nx + ny * ny < 1 then
					if math.abs(ny) >= math.abs(nx) * 0.8 then
						local wantD = 3.5 * math.sqrt(1 - nx * nx)
						local push = (wantD - math.abs(dd)) * 0.5 + 0.01
						local sg = dd >= 0 and 1 or -1
						a.d -= sg * push
						b.d += sg * push
						a.vphi -= sg * 0.012
						b.vphi += sg * 0.012
						local rel = math.abs(a.v * math.sin(a.vphi) - b.v * math.sin(b.vphi))
						if rel > 4 and a.bumpT <= 0 and b.bumpT <= 0 then
							a.bumpT, b.bumpT = 0.5, 0.5
							self:emit("bump", a.isPlayer and a or b, rel)
						end
					else
						local front = dsr > 0 and b or a
						local rear = dsr > 0 and a or b
						local dv = rear.v - front.v
						if dv > 0 then
							rear.v -= dv * 0.6
							front.v += dv * 0.3
							if dv > 6 and rear.bumpT <= 0 then
								rear.bumpT, front.bumpT = 0.5, 0.5
								self:emit("bump", rear.isPlayer and rear or front, dv)
							end
						end
						rear.d += (rear.d - front.d >= 0 and 1 or -1) * 0.02
						local pen = (5.2 * math.sqrt(1 - ny * ny) - math.abs(dsr)) * 0.5
						rear.s = td.wrap(rear.s - pen)
						rear.dist -= pen
						front.s = td.wrap(front.s + pen)
						front.dist += pen
					end
				end
			end
		end
	end
	for _, r in ipairs(R) do
		local lim = td.hwAt(r.s) - TUNE.shipHalf - 0.2
		if r.d > lim then r.d = lim elseif r.d < -lim then r.d = -lim end
	end
end

function Sim:progress()
	local L, cps = self.td.L, self.td.feat.checkpoints
	for _, r in ipairs(self.racers) do
		if not r.finished then
			local lap = math.floor(r.dist / L)
			if lap > r.lapDone then
				if r.lapDone >= 0 then
					local t = self.raceTime - r.lapStart
					table.insert(r.lapTimes, t)
					local best = t < r.bestLap
					if best then r.bestLap = t end
					self:emit("lap", r, {time = t, best = best})
				end
				r.lapDone = lap
				r.lapStart = self.raceTime
				r.cpNext = 1
				r.splits = {}
				if lap >= self.laps then
					r.finished = true
					r.finishTime = self.raceTime
					r.auto = true
					self:emit("finish", r)
				end
			end
			if r.lapDone >= 0 and r.cpNext <= #cps and r.dist >= r.lapDone * L + cps[r.cpNext] then
				local t = self.raceTime - r.lapStart
				table.insert(r.splits, t)
				self:emit("checkpoint", r, {idx = r.cpNext, time = t})
				r.cpNext += 1
			end
		end
	end
end

function Sim:standings()
	local list = table.clone(self.racers)
	table.sort(list, function(a, b)
		if a.finished and b.finished then return a.finishTime < b.finishTime end
		if a.finished ~= b.finished then return a.finished end
		return a.dist > b.dist
	end)
	for i, r in ipairs(list) do r.place = i end
	return list
end

-- Estimated finish time for someone still racing (used on the results screen).
function Sim:estimate(r)
	if r.finished then return r.finishTime end
	local left = self.laps * self.td.L - r.dist
	local avg = math.max(60, r.dist > 100 and r.dist / math.max(self.raceTime, 1) or 110)
	return self.raceTime + left / avg
end

function Sim:resetRacer(r)
	if r.resetCool > 0 then return end
	local iw = self.td.islandAt(r.s)
	r.d = iw > 0 and ((r.d >= 0 and 1 or -1) * (iw + 8)) or 0
	r.phi, r.vphi, r.v, r.hitT, r.resetCool = 0, 0, 35, 1, 2
	self:emit("reset", r)
end

local function dodge(d, lo, hi, lim)
	if d <= lo or d >= hi then return d end
	local toLo = d - lo < hi - d
	if toLo and lo < -lim then
		toLo = false
	elseif not toLo and hi > lim then
		toLo = true
	end
	return toLo and lo or hi
end

-- The AI driver. Returns controls for racer r.
function Sim:ai(r)
	local td, F, c = self.td, self.td.feat, r.ctl
	local look = 20 + r.v * 0.3
	local sA = r.s + look
	local hwA = math.min(td.hwAt(sA), td.hwAt(r.s + look * 0.5)) - 2.8
	local dT = td.lineAt(sA) * r.lineGain + r.lane

	-- Things in the way. Only the nearest group matters, so a slalom is taken one gate at a time.
	local horizon = 30 + r.v * 0.9
	local B = self.blocks
	local nb = 0
	local function add(ahead, lo, hi, car)
		nb += 1
		local b = B[nb]
		if not b then
			b = {}
			B[nb] = b
		end
		b.ahead, b.lo, b.hi, b.car = ahead, lo, hi, car == true
	end
	for _, rk in ipairs(F.rocks) do
		local ahead = td.delta(rk.s, r.s)
		if ahead > -3 and ahead < horizon then add(ahead, rk.d - rk.r - 3.2, rk.d + rk.r + 3.2) end
	end
	for _, mv in ipairs(F.movers) do
		local ahead = td.delta(mv.s, r.s)
		if ahead > -3 and ahead < horizon then
			-- Debris slides across the road: pass behind it.
			local tA = self.time + ahead / math.max(r.v, 30)
			local md = td.moverD(mv, tA)
			local lo, hi = md - mv.r - 4, md + mv.r + 4
			if math.cos(mv.w * tA + mv.ph) > 0 then
				if lo > -hwA then hi = 999 end
			elseif hi < hwA then
				lo = -999
			end
			add(ahead, lo, hi)
		end
	end
	for _, b in ipairs(F.barriers) do
		local ahead = td.delta(b.s, r.s)
		if ahead > -1 and ahead < horizon + 40 then add(ahead, b.d0 - 2.8, b.d1 + 2.8) end
	end
	for _, o in ipairs(self.racers) do
		if o ~= r then
			local ahead = td.delta(o.s, r.s)
			if ahead > 2 and ahead < 14 + r.v * 0.3 and o.v < r.v - 1.5 then add(ahead, o.d - 4.2, o.d + 4.2, true) end
		end
	end
	local first = 1e9
	for i = 1, nb do
		if not B[i].car and B[i].ahead < first then first = B[i].ahead end
	end
	for i = 1, nb do
		if B[i].car then dT = dodge(dT, B[i].lo, B[i].hi, hwA) end
	end
	for i = 1, nb do
		if not B[i].car and B[i].ahead <= first + 35 then dT = dodge(dT, B[i].lo, B[i].hi, hwA) end
	end
	dT = clamp(dT, -hwA, hwA)

	-- Split road: pick a lane before the island and stay in it.
	local iwA = math.max(td.islandAt(sA), td.islandAt(r.s + look * 0.5), td.islandAt(r.s + 5), td.islandAt(r.s + look * 2))
	if iwA > 0 then
		if not r.inSplit then
			r.inSplit = true
			r.side = r.energy < 45 and 1 or ((r.d + r.lane > 0) and 1 or -1)
		end
		local min = iwA + 5.5
		if dT * r.side < min then dT = r.side * math.min(min + 2, hwA) end
	else
		r.inSplit = false
	end

	local k = td.kappaAt(r.s)
	local sdot = (r.v * math.cos(r.vphi)) / clamp(1 - k * r.d, 0.6, 1.6)
	local wmax = math.min(1.3, r.latA / math.max(r.v, 30))
	-- Aim for a sideways speed that closes the gap to the target line.
	local tau = first < 60 and 0.42 or 0.6
	local vLat = clamp((dT - r.d) / tau, -26, 26)
	local phiDes = math.asin(clamp(vLat / math.max(r.v, 25), -0.5, 0.5))
	c.steer = clamp((k * sdot + (phiDes - r.phi) * 3.5) / wmax, -1, 1)

	local vAllow = 999
	for i = 1, #LOOK do
		local kk = math.abs(td.kappaAt(r.s + LOOK[i]))
		local vt2 = (r.latA * r.skill) / math.max(kk, 1e-4)
		local va = math.sqrt(vt2 + 2 * 75 * LOOK[i])
		if va < vAllow then vAllow = va end
	end
	c.gas = r.v < vAllow
	c.brake = r.v > vAllow + 5
	local open = vAllow > r.vmax * 1.3 and math.abs(r.phi) < 0.15
	if not r.boostOn and r.energy > r.boostAt and open then r.boostOn = true end
	if r.boostOn and (r.energy < 4 or not open) then r.boostOn = false end
	c.boost = r.boostOn and not r.finished
	c.drift = false
	return c
end

return Sim
