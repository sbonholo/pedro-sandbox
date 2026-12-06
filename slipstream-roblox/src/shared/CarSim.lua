-- Vehicle physics, ported line by line from the browser game (src/sim/car.js).
-- A 2D rigid body (position, heading, velocity, yaw rate) on the road plane in METRES, with a front axle and a
-- driven rear axle, a spinning rear wheel, an engine, a 6-speed gearbox, a clutch and weight transfer.
-- The rear tyre uses combined slip: wheelspin, a locked handbrake or a clutch kick all eat sideways grip.
-- The world (ground height, walls) is asked through a small interface so this file has no Roblox parts in it:
--   world.cast(x, z, dx, dz, len) -> dist, nx, nz   (first wall along a flat ray, metres) or nil
--   world.ground(x, z, y)         -> y, nx, ny, nz  (road height and normal under a point) or nil
local CarSim = {}
CarSim.__index = CarSim

local G = 9.81
CarSim.DT = 1 / 120 -- fixed physics step
local SUB = 2       -- tyres run at 240 Hz

local GEARS = {3.45, 2.25, 1.62, 1.24, 1.0, 0.84}
CarSim.GEARS = GEARS
local REVERSE = 3.3
local FINALS = {4.6, 4.1, 3.6}
local IDLE, LIMIT, SHIFT_UP, SHIFT_DOWN = 900, 8000, 7350, 3400
CarSim.IDLE, CarSim.LIMIT = IDLE, LIMIT

local function clamp(x, a, b) if x < a then return a elseif x > b then return b end return x end
local function lerp(a, b, t) return a + (b - a) * t end
local function sign(x) if x > 0 then return 1 elseif x < 0 then return -1 end return 0 end
local function approach(a, b, d) if a < b then return math.min(a + d, b) end return math.max(a - d, b) end
local function wrapAngle(a) return (a + math.pi) % (2 * math.pi) - math.pi end
local function hypot(a, b) return math.sqrt(a * a + b * b) end

-- Engine torque shape, 0..1, peaking near 5600 rpm.
local function torqueShape(rpm)
	local x = rpm / 1000
	return clamp(0.52 + 0.17 * x - 0.0152 * x * x, 0.3, 1)
end
local SHAPE_POWER_PEAK = 0
for r = 1000, LIMIT, 50 do SHAPE_POWER_PEAK = math.max(SHAPE_POWER_PEAK, torqueShape(r) * r) end

-- Tyre force shape from combined normalised slip s (1 = peak). Falls to `tail` when sliding.
local function tyre(s, tail)
	if s <= 1 then return math.sin(s * math.pi * 0.5) end
	return tail + (1 - tail) * math.exp(-(s - 1) * 1.15)
end

CarSim.DEFAULT_TUNE = {hp = 380, grip = 0.5, steer = 0.5, susp = 0.5, gearing = 1, diff = "lsd"}

-- spec: body numbers from Config.Cars (mass, inertia, a, b, halfW, front, rear, cgH, R)
function CarSim.new(spec, tune)
	local self = setmetatable({}, CarSim)
	self.mass = spec.mass or 1280
	self.inertia = spec.inertia or 1900
	self.a = spec.a or 1.22
	self.b = spec.b or 1.33
	self.L = self.a + self.b
	self.cgH = spec.cgH or 0.48
	self.R = spec.R or 0.335
	self.halfW = spec.halfW or 0.93
	self.front = spec.front or 2.3
	self.rear = spec.rear or 2.32
	self.drag = spec.drag or 0.47
	self.wheelI = 1.7
	self.engineI = 0.19
	self.gripScale = 1 -- weather (rain lowers it)
	self.assist = 1
	self:setTune(tune or {})
	self:reset(0, 0, 0, 0, 0)
	return self
end

function CarSim:setTune(t)
	local tt = table.clone(CarSim.DEFAULT_TUNE)
	for k, v in pairs(t) do tt[k] = v end
	self.tune = tt
	self.torqueScale = (tt.hp * 745.7) / (SHAPE_POWER_PEAK * (math.pi * 2) / 60)
	self.final = FINALS[clamp(math.floor(tt.gearing), 0, 2) + 1]
	self.muF0 = 1.05
	self.muR0 = 1.08 + tt.grip * 0.08
	self.tailR = 0.74 + tt.grip * 0.14 + (tt.diff == "welded" and 0.04 or 0)
	self.tailF = 0.86
	self.steerRate = 3.2 + tt.steer * 3.2
	self.maxLock = math.rad(33 + tt.steer * 9)
	self.suspRate = 5 + tt.susp * 14
	self.pitchGain = lerp(0.022, 0.009, tt.susp)
	self.rollGain = lerp(0.034, 0.013, tt.susp)
end

function CarSim:reset(x, z, heading, y, speed)
	speed = speed or 0
	self.x, self.z, self.y, self.heading = x, z, y or 0, heading
	local fx, fz = math.sin(heading), math.cos(heading)
	self.vx, self.vz = fx * speed, fz * speed
	self.r = 0
	self.omega = speed / self.R
	self.rpm = IDLE
	self.gear = 1
	self.shiftT = 0
	self.kickT, self.kicking, self.kickHeld = 0, false, 0
	self.delta = 0
	self.axS, self.ayS = 0, 0
	self.pitch, self.roll, self.pitchV, self.rollV = 0, 0, 0, 0
	self.heave = 0
	self.spinF, self.spinR = 0, 0
	self.u, self.vl, self.beta = speed, 0, 0
	self.slipR, self.slipF, self.kappa = 0, 0, 0
	self.throttle, self.brake, self.hand, self.steerIn = 0, 0, 0, 0
	self.boost = 0
	self.load = 0
	self.wall = nil
	self.wallDist = 9
	self.spinTimer, self.spunOut = 0, false
	self.events = {}
	self.reversing = false
	self.limiter = 0
	self.revT = 0
	self.trackSlopeF = 0
	self.curv = 0
	self.groundN = Vector3.new(0, 1, 0)
	self.airborne = false
end

function CarSim:speed() return hypot(self.vx, self.vz) end
function CarSim:kmh() return self:speed() * 3.6 end

-- One physics step. input: {throttle, brake, steer (-1 left .. 1 right), hand, kick (held)}
function CarSim:step(input, world)
	table.clear(self.events)
	self.wall = nil
	local h = CarSim.DT / SUB
	for _ = 1, SUB do self:substep(input, h) end
	self:collide(world)
	self:post(world)
end

function CarSim:substep(inp, dt)
	local fx, fz = math.sin(self.heading), math.cos(self.heading)
	local lx, lz = fz, -fx
	local u = self.vx * fx + self.vz * fz
	local vl = self.vx * lx + self.vz * lz
	local spd = hypot(u, vl)

	-- driver input -> throttle, brake, gear direction
	local thr = clamp(inp.throttle or 0, 0, 1)
	local brk = clamp(inp.brake or 0, 0, 1)
	local hand = clamp(inp.hand or 0, 0, 1)
	if self.gear == -1 then
		if thr > 0.1 and u > -0.6 then
			self.gear = 1
		else
			thr, brk = brk, thr -- in reverse the brake pedal drives backward
		end
	elseif brk > 0.2 and thr < 0.1 and u < 0.6 and spd < 1.2 and hand < 0.5 then
		self.revT += dt
		if self.revT > 0.25 then self.gear = -1; self.revT = 0 end
	else
		self.revT = 0
	end
	self.throttle, self.brake, self.hand = thr, brk, hand
	self.reversing = self.gear == -1

	-- steering: speed sensitive, plus counter-steer help while sliding
	local beta = 0
	if spd > 2 then beta = math.atan2(vl, math.max(math.abs(u), 0.5) * (u >= 0 and 1 or -1)) end
	local sliding = math.abs(beta) > 0.17 and spd > 6
	local cap = sliding and (self.maxLock + 0.12) or lerp(self.maxLock, 0.27, clamp((spd - 8) / 45, 0, 1))
	local target = -clamp(inp.steer or 0, -1, 1) * cap -- positive delta = left
	if spd > 5 and u > 0 then
		target += self.assist * 0.85 * clamp(beta, -0.9, 0.9) * clamp((spd - 5) / 6, 0, 1) * clamp((math.abs(beta) - 0.07) / 0.14, 0, 1)
	end
	local lock = self.maxLock + (sliding and 0.14 or 0)
	target = clamp(target, -lock, lock)
	self.delta = approach(self.delta, target, self.steerRate * dt * (sliding and 1.35 or 1))
	self.steerIn = inp.steer or 0

	-- loads (weight transfer front/back)
	local Fzs = self.mass * G
	local dFz = clamp(self.mass * self.axS * self.cgH / self.L, -Fzs * 0.33, Fzs * 0.33)
	local FzF = math.max(Fzs * self.b / self.L - dFz, 800)
	local FzR = math.max(Fzs * self.a / self.L + dFz, 800)
	if self.airborne then FzF, FzR = 1, 1 end
	local muF = self.muF0 * self.gripScale
	local muR = self.muR0 * self.gripScale

	-- engine, clutch, gearbox
	local gr = self.gear == -1 and -REVERSE or GEARS[self.gear]
	local Gt = gr * self.final
	local wheelRpm = math.abs(self.omega * Gt) * 60 / (math.pi * 2)
	local kickHeld = inp.kick == true
	if kickHeld and not self.kicking and self.kickHeld == 0 and self.gear > 0 then
		self.kicking = true
		self.kickT = 0
		table.insert(self.events, "clutch")
	end
	self.kickHeld = kickHeld and 1 or 0
	if self.kicking then
		self.kickT += dt
		self.rpm = clamp(self.rpm + (thr * 16000 - 4000) * dt, IDLE, LIMIT)
		if not kickHeld or self.kickT > 0.45 then
			-- re-engage: engine and rear wheels share their spin (angular momentum is kept)
			local Ie = self.engineI * Gt * Gt
			local we = self.rpm * math.pi * 2 / 60 / Gt
			self.omega = (self.wheelI * self.omega + Ie * we) / (self.wheelI + Ie)
			self.kicking = false
			table.insert(self.events, "kick")
		end
	end
	local Tdrive = 0
	local clutchIn = not self.kicking and self.shiftT <= 0
	if not self.kicking then
		local launch = (self.gear == 1 or self.gear == -1) and (IDLE + 300 + thr * 2600) or IDLE
		self.rpm = math.max(wheelRpm, launch)
		if self.rpm >= LIMIT then
			self.rpm = LIMIT - 40 * math.random()
			thr = 0
			self.limiter = 0.08
			table.insert(self.events, "limiter")
		end
	end
	if self.limiter > 0 then self.limiter -= dt; thr = 0 end
	-- turbo pressure follows throttle with lag
	self.boost = approach(self.boost, thr * clamp((self.rpm - 2600) / 2400, 0, 1), (thr > self.boost and 1.4 or 4) * dt)
	if clutchIn then
		local Tmax = self.torqueScale * torqueShape(self.rpm) * (0.82 + 0.18 * self.boost)
		local Teng = thr > 0 and Tmax * thr or -(28 + self.rpm * 0.011)
		local eff = 0.9
		if self.tune.diff == "open" then eff *= 1 - 0.3 * clamp(math.abs(self.ayS) / 8, 0, 1) end
		Tdrive = Teng * Gt * eff
	end
	-- automatic gearbox, decided on road speed (not wheelspin) so it holds gear in a drift
	if self.shiftT > 0 then
		self.shiftT -= dt
	elseif self.gear > 0 and not self.kicking then
		local groundRpm = math.abs(spd / self.R * Gt) * 60 / (math.pi * 2)
		if groundRpm > SHIFT_UP and self.gear < 6 then
			self.gear += 1
			self.shiftT = 0.14
			table.insert(self.events, "shift")
		elseif self.gear > 1 and groundRpm < (thr > 0.3 and SHIFT_DOWN or 2300) and math.abs(u) > 1 then
			self.gear -= 1
			self.shiftT = 0.12
			table.insert(self.events, "down")
		end
	end

	-- rear tyre: combined slip
	local uDen = math.max(math.abs(u), 4)
	local vlR = vl - self.b * self.r
	local alphaR = math.atan2(vlR, math.max(math.abs(u), 2))
	local kappa = (self.omega * self.R - u) / uDen
	local KP, AP = 0.14, 0.155
	local TANAP = math.tan(AP)
	local sx = kappa / KP
	local sy = clamp(math.tan(alphaR), -25, 25) / TANAP
	local sR = hypot(sx, sy) + 1e-6
	local FR = muR * FzR * tyre(sR, self.tailR)
	local FxR = FR * sx / sR
	local FyR = -FR * sy / sR

	-- front tyre: lateral plus braking, friction circle
	local vlF = vl + self.a * self.r
	local alphaF = math.atan2(vlF, math.max(math.abs(u), 2)) - self.delta * (u >= -0.5 and 1 or -1)
	local syF = clamp(math.tan(alphaF), -25, 25) / math.tan(0.13)
	local capF = muF * FzF
	local latF = capF * tyre(math.abs(syF), self.tailF)
	local Bmax = self.mass * G * 1.25
	local FxF = -sign(u) * math.min(brk * Bmax * 0.64, capF * 0.97) * clamp(math.abs(u) * 2, 0, 1)
	local FyFcap = math.sqrt(math.max(capF * capF - FxF * FxF, 0))
	local FyF = -sign(syF) * math.min(latF, FyFcap)
	self.slipF = math.abs(syF)

	-- rear wheel spin (linearised implicit step: stable at any wheelspin)
	local Iw = self.wheelI + (clutchIn and self.engineI * Gt * Gt or 0)
	local kx = sR < 1 and (muR * FzR * math.pi * 0.5 / KP) * (self.R / uDen) or 0
	self.omega += dt * (Tdrive - self.R * FxR) / (Iw + dt * self.R * kx)
	local Tbrake = brk * Bmax * 0.36 * self.R + hand * 5200
	local dw = Tbrake * dt / Iw
	if math.abs(self.omega) <= dw then self.omega = 0 else self.omega -= sign(self.omega) * dw end
	self.kappa = kappa
	self.slipR = sR

	-- body forces in car frame
	local cd, sd = math.cos(self.delta), math.sin(self.delta)
	local Fx = FxR + FxF * cd - FyF * sd
	local Fy = FyR + FyF * cd + FxF * sd
	Fx -= self.drag * u * math.abs(u) + 160 * clamp(u, -1, 1)
	Fy -= 140 * clamp(vl, -1, 1)
	Fx -= self.mass * G * self.trackSlopeF
	local torque = self.a * (FyF * cd + FxF * sd) - self.b * FyR
	if self.tune.diff == "welded" and sR < 1 then torque -= self.r * 900 * clamp(spd / 10, 0, 1) end
	-- drift help: past 41 degrees the body is eased back so a held slide does not spin by itself
	local lim = 0.72
	if spd > 4 and u > 0 and math.abs(beta) > lim and math.abs(beta) < 2.0 then
		local ex = beta - sign(beta) * lim
		torque += self.assist * (16000 * ex - self.r * 900 * clamp(math.abs(ex) * 4, 0, 1))
	end
	torque -= self.r * 260 -- yaw damping

	-- integrate (world frame)
	local ax, ay = Fx / self.mass, Fy / self.mass
	self.vx += (fx * ax + lx * ay) * dt
	self.vz += (fz * ax + lz * ay) * dt
	self.r += (torque / self.inertia) * dt
	if spd < 0.4 and thr < 0.05 and brk + hand > 0.05 then
		self.vx *= 0.85; self.vz *= 0.85; self.r *= 0.8
	end
	self.x += self.vx * dt
	self.z += self.vz * dt
	self.heading = wrapAngle(self.heading + self.r * dt)
	local k = 1 - math.exp(-self.suspRate * dt)
	self.axS += (ax - self.axS) * k
	self.ayS += (ay - self.ayS) * k
	self.load = dFz / Fzs
end

-- Body corner i (1..4: front-left, front-right, rear-left, rear-right) relative to the centre.
function CarSim:corner(i)
	local fx, fz = math.sin(self.heading), math.cos(self.heading)
	local lx, lz = fz, -fx
	local f = i <= 2 and self.front or -self.rear
	local l = (i % 2 == 1) and self.halfW or -self.halfW
	return fx * f + lx * l, fz * f + lz * l
end

-- Walls: push any body corner that went past a wall back out, with a proper impulse.
function CarSim:collide(world)
	if not world then return end
	local minGap = 9
	local fx, fz = math.sin(self.heading), math.cos(self.heading)
	local probes = {}
	for i = 1, 4 do
		local rx, rz = self:corner(i)
		table.insert(probes, {rx, rz})
	end
	table.insert(probes, {fz * self.halfW, -fx * self.halfW})  -- left side
	table.insert(probes, {-fz * self.halfW, fx * self.halfW})  -- right side
	for _, p in ipairs(probes) do
		local rx, rz = p[1], p[2]
		local len = hypot(rx, rz)
		local dx, dz = rx / len, rz / len
		local dist, nx, nz = world.cast(self.x, self.z, dx, dz, len + 1.4)
		if dist then
			local gap = dist - len
			if gap < minGap then minGap = gap end
			if gap < 0 then
				local pen = -gap
				-- push out along the wall normal
				local nl = hypot(nx, nz)
				if nl < 1e-3 then nx, nz = -dx, -dz else nx, nz = nx / nl, nz / nl end
				if nx * dx + nz * dz > 0 then nx, nz = -nx, -nz end
				self.x += nx * pen
				self.z += nz * pen
				local vpx, vpz = self.vx + self.r * rz, self.vz - self.r * rx
				local vn = vpx * nx + vpz * nz
				if vn < 0 then
					local kn = nx * rz - nz * rx
					local e = 0.22
					local j = -(1 + e) * vn / (1 / self.mass + (kn * kn) / self.inertia)
					local tx, tz = -nz, nx
					local vt = vpx * tx + vpz * tz
					local kt = tx * rz - tz * rx
					local jt = clamp(-vt / (1 / self.mass + (kt * kt) / self.inertia), -0.32 * j, 0.32 * j)
					self.vx += (j * nx + jt * tx) / self.mass
					self.vz += (j * nz + jt * tz) / self.mass
					self.r += (j * kn + jt * kt) / self.inertia
					self.r *= 0.96
					local impact = -vn
					if not self.wall or impact > self.wall.impact then
						self.wall = {x = self.x + rx, z = self.z + rz, nx = nx, nz = nz, impact = impact}
					end
				end
			end
		end
	end
	self.wallDist = minGap
end

-- After each physics step: ground height and slope, slip angle, spin-out, body motion for drawing.
function CarSim:post(world)
	local fx, fz = math.sin(self.heading), math.cos(self.heading)
	self.u = self.vx * fx + self.vz * fz
	self.vl = self.vx * fz - self.vz * fx
	local spd = self:speed()
	self.beta = spd > 2 and math.atan2(self.vl, math.abs(self.u) + 0.3) or 0
	if world then
		local y, nx, ny, nz = world.ground(self.x, self.z, self.y)
		if y then
			self.airborne = false
			self.y = y
			self.groundN = Vector3.new(nx, ny, nz)
			self.trackSlopeF = -(nx * fx + nz * fz) / math.max(ny, 0.3)
		else
			self.airborne = true
			self.trackSlopeF = 0
		end
	end
	-- path curvature (how tight the car is turning), for scoring
	self.curv = self.r / math.max(math.abs(self.u), 5)
	-- spun out: body slip beyond 110 degrees for half a second
	local sideways = math.abs(self.beta) > 1.9 and spd > 3
	self.spinTimer = sideways and self.spinTimer + CarSim.DT or math.max(0, self.spinTimer - CarSim.DT * 2)
	self.spunOut = self.spinTimer > 0.5
	self.spinF += (self.u / self.R) * CarSim.DT
	self.spinR += self.omega * CarSim.DT
	-- body pitch/roll as damped springs driven by acceleration
	local kSpring, kDamp = 60 + self.tune.susp * 90, 9 + self.tune.susp * 6
	local pT, rT = -self.axS * self.pitchGain, self.ayS * self.rollGain
	self.pitchV += ((pT - self.pitch) * kSpring - self.pitchV * kDamp) * CarSim.DT
	self.rollV += ((rT - self.roll) * kSpring - self.rollV * kDamp) * CarSim.DT
	self.pitch += self.pitchV * CarSim.DT
	self.roll += self.rollV * CarSim.DT
	self.heave = math.sin(self.spinF * 0.37) * 0.004 * clamp(spd / 30, 0, 1) + math.sin(self.spinF * 1.7) * 0.0015
end

return CarSim
