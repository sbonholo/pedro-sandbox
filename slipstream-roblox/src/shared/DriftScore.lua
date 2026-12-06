-- Drift scoring, ported from the browser game (src/sim/score.js).
-- A "chain" is a run of drifting with no break longer than 1.3 s. Points per second depend on drift angle, speed,
-- steady steering, how tight the turn is, closeness to a wall and being inside a marked drift zone.
-- The multiplier grows while the chain lasts and with clean direction changes. The chain is banked when it ends
-- and lost on a crash or a spin. Spinning on the spot scores nothing (needs 25 km/h, moving forward, under 75 degrees).
local DriftScore = {}
DriftScore.__index = DriftScore

local D = math.pi / 180
local function clamp(x, a, b) if x < a then return a elseif x > b then return b end return x end
local function sign(x) return x > 0 and 1 or (x < 0 and -1 or 0) end

function DriftScore.new()
	local self = setmetatable({}, DriftScore)
	self.total, self.best = 0, 0
	self.extra = 1
	self.enabled = true
	self.events = {}
	self.drifts = 0         -- banked chains
	self.angleSum, self.angleT = 0, 0 -- for the average angle on the results
	self.driftTime = 0
	self.zoneHits, self.zonesSeen = 0, 0
	self.perfectZones = 0
	self.maxMult = 1
	self.transitions = 0
	self.crashes = 0
	self:resetChain()
	return self
end

function DriftScore:resetChain()
	self.chain, self.mult, self.chainT, self.grace, self.dir = 0, 1, 0, 9, 0
	self.multT, self.proxT, self.highT = 0, 0, 0
	self.flags = {}
	self.zone, self.zoneHit, self.zoneSeen = nil, 0, 0
	self.lastSteer, self.jitter = 0, 0
	self.rate = 0
end

function DriftScore:drifting() return self.grace < 0.05 end
function DriftScore:live() return self.chain > 0 and self.grace < 1.3 end
function DriftScore:pending() return self.chain * self.mult end

function DriftScore:emit(kind, text, pts)
	table.insert(self.events, {type = kind, text = text, pts = pts or 0})
end

function DriftScore:bonus(text, pts, multAdd)
	self.chain += pts
	if multAdd and multAdd > 0 then self.mult = math.min(5, self.mult + multAdd) end
	self.maxMult = math.max(self.maxMult, self.mult)
	self:emit("bonus", text, pts)
end

function DriftScore:bank()
	if self.chain > 0 then
		local pts = math.floor(self.chain * self.mult + 0.5)
		self.total += pts
		if pts > self.best then self.best = pts end
		self.drifts += 1
		self:emit("bank", "BANKED", pts)
	end
	self:resetChain()
end

function DriftScore:lose(text)
	if self.chain > 50 then self:emit("lose", text, math.floor(self.chain * self.mult)) end
	self.crashes += 1
	self:resetChain()
end

-- car: CarSim. zone: the drift zone part the car is in (or nil).
function DriftScore:update(car, dt, zone)
	if not self.enabled then return end
	local kmh = car:kmh()
	local ang = math.abs(car.beta)
	local drifting = ang > 12 * D and kmh > 25 and car.u > 0 and not car.reversing

	if car.wall and car.wall.impact > 2.5 then self:lose("CRASH") return end
	if car.spunOut then self:lose("SPUN OUT") return end
	if car.wall and car.wall.impact > 0.6 and self.chain > 0 then
		self.chain *= 0.75
		self.proxT = 0
		if not self.flags.scrape then self:emit("warn", "WALL TOUCH  -25%") self.flags.scrape = true end
	end

	-- steering steadiness (how much the steering is being sawed back and forth)
	local ds = math.abs((car.steerIn or 0) - self.lastSteer) / dt
	self.lastSteer = car.steerIn or 0
	self.jitter += (ds - self.jitter) * math.min(1, dt * 3)

	-- drift zones: drift a whole marked zone from entry to exit for PERFECT ZONE
	if zone ~= self.zone then
		if self.zone and self.zoneSeen > 0.5 then
			self.zonesSeen += 1
			if self.zoneHit / self.zoneSeen > 0.9 and self.chain > 0 then
				self.zoneHits += 1
				self.perfectZones += 1
				self:bonus("PERFECT ZONE", 1500, 0.5)
			elseif self.zoneHit / self.zoneSeen > 0.5 then
				self.zoneHits += 1
			end
		end
		self.zone, self.zoneHit, self.zoneSeen = zone, 0, 0
	end
	if zone then
		self.zoneSeen += dt
		if drifting then self.zoneHit += dt end
	end

	if drifting then
		local dir = sign(car.beta)
		if self.dir ~= 0 and dir ~= self.dir and self.chainT > 0.6 then
			self.transitions += 1
			self:bonus("CLEAN TRANSITION", 750, 0.5)
		end
		self.dir = dir
		self.grace = 0
		self.chainT += dt
		self.driftTime += dt
		self.angleSum += ang * dt
		self.angleT += dt
		-- points per second
		local angleF = clamp((ang - 12 * D) / (33 * D), 0, 1) ^ 0.8
		if ang > 75 * D then angleF *= 1 - clamp((ang - 75 * D) / (45 * D), 0, 0.6) end
		angleF = 0.25 + angleF * 0.75
		local speedF = clamp((kmh / 100) ^ 1.1, 0.25, 2.2)
		local stabF = 1.15 - clamp(self.jitter / 10, 0, 0.35)
		local cornerF = 1 + clamp(math.abs(car.curv or 0) * 55, 0, 0.6)
		local near = car.wallDist < 1.4
		local proxF = near and (1 + 1.6 * (1 - math.max(car.wallDist, 0) / 1.4)) or 1
		local zoneF = zone and 1.3 or 1
		self.rate = 280 * angleF * speedF * stabF * cornerF * proxF * zoneF * self.extra
		self.chain += self.rate * dt
		self.multT += dt
		if self.multT > 1.5 then
			self.multT = 0
			self.mult = math.min(5, self.mult + 0.25)
			self.maxMult = math.max(self.maxMult, self.mult)
		end
		if near then
			self.proxT += dt
			if self.proxT > 0.45 and not self.flags.prox then self:bonus("NEAR WALL", 600, 0.25) self.flags.prox = true end
		elseif self.proxT > 0 then
			self.proxT = 0
			self.flags.prox = false
		end
		if self.chainT > 5 and not self.flags.long then self:bonus("LONG DRIFT", 1000) self.flags.long = true end
		if self.chainT > 12 and not self.flags.mara then self:bonus("MARATHON DRIFT", 3000, 0.5) self.flags.mara = true end
		if kmh > 110 then
			self.highT += dt
			if self.highT > 1 and not self.flags.high then self:bonus("HIGH SPEED", 900, 0.25) self.flags.high = true end
		end
	else
		self.grace += dt
		self.rate = 0
		if self.chain > 0 and self.grace > 1.3 then self:bank() end
	end
end

-- Final numbers for the results screen.
function DriftScore:summary()
	if self.chain > 0 then self:bank() end
	local avgAngle = self.angleT > 0 and math.deg(self.angleSum / self.angleT) or 0
	local line = self.zonesSeen > 0 and self.zoneHits / self.zonesSeen or nil
	return {
		total = self.total, best = self.best, drifts = self.drifts, avgAngle = avgAngle,
		driftTime = self.driftTime, line = line, perfectZones = self.perfectZones,
		maxMult = self.maxMult, transitions = self.transitions, crashes = self.crashes,
	}
end

return DriftScore
