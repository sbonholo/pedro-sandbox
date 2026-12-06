-- Layered car sound: engine (pitch follows the revs), idle, tyre squeal, wind, rain and music, plus one-shots.
-- Sound ids come from Config.Sounds. An empty id leaves that layer silent.
local SoundService = game:GetService("SoundService")
local Config = require(script.Parent.Parent.Config)

local Audio = {}
Audio.__index = Audio

local function make(id, looped, vol, parent)
	if not id or id == "" then return nil end
	local s = Instance.new("Sound")
	s.SoundId = id
	s.Looped = looped
	s.Volume = vol
	s.Parent = parent or SoundService
	return s
end

function Audio.new()
	local self = setmetatable({}, Audio)
	local S = Config.Sounds
	self.master, self.musicVol = 0.8, 0.5
	self.engine = make(S.engine, true, 0)
	self.idle = make(S.idle, true, 0)
	self.skid = make(S.skid, true, 0)
	self.wind = make(S.wind, true, 0)
	self.rain = make(S.rain, true, 0)
	self.music = make(S.music, true, 0)
	self.oneshots = {}
	for _, n in ipairs({"impact", "shift", "ui", "beep"}) do self.oneshots[n] = make(S[n], false, 0.6) end
	for _, s in ipairs({self.engine, self.idle, self.skid, self.wind, self.rain, self.music}) do
		if s then pcall(function() s:Play() end) end
	end
	return self
end

function Audio:setVolumes(master, music)
	self.master, self.musicVol = master, music
	if self.music then self.music.Volume = 0.6 * music * master end
end

function Audio:play(name, volume, pitch)
	local s = self.oneshots[name]
	if not s then return end
	s.Volume = (volume or 0.6) * self.master
	s.PlaybackSpeed = pitch or 1
	pcall(function() s:Play() end)
end

-- car: CarSim (or nil in menus). carPitch: the car's engine character. raining: 0..1
function Audio:update(car, carPitch, raining, dt)
	local m = self.master
	if not car then
		for _, s in ipairs({self.engine, self.idle, self.skid, self.wind}) do
			if s then s.Volume = s.Volume * 0.9 end
		end
	else
		local rpm = car.rpm / 8000
		local thr = car.throttle
		if self.engine then
			self.engine.PlaybackSpeed = (0.55 + rpm * 1.35) * (carPitch or 1)
			self.engine.Volume = (0.25 + 0.55 * rpm) * (0.6 + 0.4 * thr) * m
		end
		if self.idle then
			self.idle.PlaybackSpeed = carPitch or 1
			self.idle.Volume = math.clamp(1 - rpm * 3, 0, 1) * 0.5 * m
		end
		if self.skid then
			local slip = math.clamp((math.abs(car.beta) - 0.15) * 2.5, 0, 1) * math.clamp(car:speed() / 12, 0, 1)
			slip = math.max(slip, math.clamp((car.slipR - 1.2) * 0.6, 0, 1) * math.clamp(car:speed() / 6, 0, 1))
			self.skid.Volume = slip * 0.8 * m
			self.skid.PlaybackSpeed = 0.9 + slip * 0.2
		end
		if self.wind then self.wind.Volume = math.clamp(car:speed() / 60, 0, 1) * 0.4 * m end
	end
	if self.rain then self.rain.Volume = raining * 0.5 * m end
end

return Audio
