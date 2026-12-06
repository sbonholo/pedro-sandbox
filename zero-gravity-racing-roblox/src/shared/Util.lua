-- Small maths helpers shared by the server and the client.
local U = {}

U.TAU = math.pi * 2

function U.clamp(x, a, b)
	if x < a then return a elseif x > b then return b end
	return x
end

function U.lerp(a, b, t)
	return a + (b - a) * t
end

function U.smooth(a, b, x)
	local t = U.clamp((x - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end

function U.damp(a, b, k, dt)
	return a + (b - a) * (1 - math.exp(-k * dt))
end

-- Seeded random numbers, the same on every device.
function U.rng(seed)
	local r = Random.new(seed)
	return function()
		return r:NextNumber()
	end
end

function U.fmtTime(t)
	if t == nil or t ~= t or t == math.huge then return "-:--.--" end
	local m = math.floor(t / 60)
	local s = t - m * 60
	return string.format("%d:%05.2f", m, s)
end

function U.ordinal(n)
	local v = n % 100
	if v >= 11 and v <= 13 then return n .. "th" end
	local last = n % 10
	if last == 1 then return n .. "st" elseif last == 2 then return n .. "nd" elseif last == 3 then return n .. "rd" end
	return n .. "th"
end

return U
