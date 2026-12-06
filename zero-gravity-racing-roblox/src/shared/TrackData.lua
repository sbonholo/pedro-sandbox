-- The shape of a track as pure maths (no parts). Same method as the browser game's data.js.
-- A position on the track is (s, d): s = studs along the lap, d = studs to the right of the centre line.
-- Arrays here are 0-based (index 0 .. n-1) to match the original code.
local U = require(script.Parent.Util)
local Tracks = require(script.Parent.Tracks)

local clamp, smooth, TAU = U.clamp, U.smooth, U.TAU
local BASE_HW = 15 -- half width of the road

local function blur(src, n, w, passes)
	local a = src
	for _ = 1, passes do
		local out = {}
		local sum = 0
		for j = -w, w do
			sum += a[(j + n) % n]
		end
		for i = 0, n - 1 do
			out[i] = sum / (2 * w + 1)
			sum += a[(i + w + 1) % n] - a[(i - w + n) % n]
		end
		a = out
	end
	return a
end

-- A closed centripetal Catmull-Rom curve (the same maths as Three.js CatmullRomCurve3).
local function makeCurve(ctrl)
	local l = #ctrl
	local function P(k)
		return ctrl[(k % l) + 1]
	end
	return function(t)
		local p = l * t
		local ip = math.floor(p)
		local w = p - ip
		local p0, p1, p2, p3 = P(ip - 1), P(ip), P(ip + 1), P(ip + 2)
		local dt0 = (p1 - p0).Magnitude ^ 0.5
		local dt1 = (p2 - p1).Magnitude ^ 0.5
		local dt2 = (p3 - p2).Magnitude ^ 0.5
		if dt1 < 1e-4 then dt1 = 1 end
		if dt0 < 1e-4 then dt0 = dt1 end
		if dt2 < 1e-4 then dt2 = dt1 end
		local t1 = ((p1 - p0) / dt0 - (p2 - p0) / (dt0 + dt1) + (p2 - p1) / dt1) * dt1
		local t2 = ((p2 - p1) / dt1 - (p3 - p1) / (dt1 + dt2) + (p3 - p2) / dt2) * dt1
		local c2 = p1 * -3 + p2 * 3 - t1 * 2 - t2
		local c3 = p1 * 2 - p2 * 2 + t1 + t2
		return p1 + t1 * w + c2 * (w * w) + c3 * (w * w * w)
	end
end

-- Places pads, recharge strips, rocks, drifting debris and energy curtains on a track that does not list them.
-- Hazards go on gentle stretches only, never near the start, a twist, the split or the bridge. Seeded.
local function autoFeatures(def, L, n, k0, hw)
	local rnd = U.rng(def.seed or 7)
	local function kAt(f)
		return math.abs(k0[math.floor(f * n + 0.5) % n])
	end
	local function maxK(f, span)
		local k = 0
		local g = f - span
		while g <= f + span do
			k = math.max(k, kAt(g % 1))
			g += 0.002
		end
		return k
	end
	local function hwAt(f)
		return hw[math.floor(f * n + 0.5) % n]
	end
	local busy = { {0.94, 1.0}, {0.0, 0.045}, {0.245, 0.258}, {0.495, 0.508}, {0.745, 0.758} }
	local F = def.feat
	for _, t in ipairs(F.twists or {}) do table.insert(busy, {t.a - 0.015, t.b + 0.015}) end
	if F.split then table.insert(busy, {F.split.a - 0.02, F.split.b + 0.01}) end
	if F.bridge then table.insert(busy, {F.bridge.a - 0.01, F.bridge.b + 0.01}) end
	for _, nr in ipairs(F.narrow or {}) do table.insert(busy, {nr.a - 0.015, nr.b + 0.015}) end
	local used = {}
	local function free(f, gap)
		for _, b in ipairs(busy) do
			if f > b[1] and f < b[2] then return false end
		end
		for _, u in ipairs(used) do
			if math.abs(u - f) < gap then return false end
		end
		return true
	end
	-- On a twisty track there are few gentle stretches, so each round of tries accepts a little more curve.
	local function pick(count, gap, kmax, span)
		local out = {}
		for _, relax in ipairs({1, 1.5, 2.2}) do
			local i = 0
			while i < 300 and #out < count do
				local f = 0.05 + rnd() * 0.88
				if free(f, gap) and maxK(f, span) < kmax * relax then
					table.insert(out, f)
					table.insert(used, f)
				end
				i += 1
			end
		end
		table.sort(out)
		return out
	end
	local lenK = 5000 / L
	local padD = {0, -6, 6, -4, 4, 0, -7}
	local res = {pads = {}, recharge = {}, rocks = {}, movers = {}, barriers = {}}
	for i, f in ipairs(pick(7, 0.035 * lenK, 1 / 450, 0.012)) do
		table.insert(res.pads, {f = f, d = padD[((i - 1) % 7) + 1]})
	end
	for i, f in ipairs(pick(3, 0.05 * lenK, 1 / 500, 0.015)) do
		local side = (i - 1) % 2 == 1 and 1 or -1
		local h = hwAt(f)
		table.insert(res.recharge, {a = f, b = f + 85 / L, d0 = side < 0 and -h + 2 or 2, d1 = side < 0 and -2 or h - 2})
	end
	for i, f in ipairs(pick(def.rocks or 8, 0.025 * lenK, 1 / 300, 0.01)) do
		local r = 2.6 + rnd() * 0.8
		local side = (i - 1) % 2 == 1 and 1 or -1
		table.insert(res.rocks, {f = f, d = side * (5.5 + rnd() * 3), r = r})
	end
	for i, f in ipairs(pick(def.movers or 3, 0.022 * lenK, 1 / 300, 0.012)) do
		table.insert(res.movers, {f = f, c = 0, amp = 8, w = 0.55 + rnd() * 0.2, ph = (i - 1) * 2.1, r = 2.3})
	end
	for i, f in ipairs(pick(def.barriers or 3, 0.022 * lenK, 1 / 400, 0.012)) do
		table.insert(res.barriers, {f = f, side = (i - 1) % 2 == 1 and 1 or -1})
	end
	return res
end

local cache = {}

local function build(id)
	local def = Tracks.find(id) or Tracks.list[1]
	local FEAT = def.feat
	local ctrl = {}
	for _, p in ipairs(def.ctrl) do
		table.insert(ctrl, Vector3.new(p[1], p[2], p[3]))
	end
	local getPoint = makeCurve(ctrl)

	-- Even spacing along the curve: measure it finely, then walk it.
	local D = 8000
	local lens = {[0] = 0}
	local prev = getPoint(0)
	local total = 0
	for j = 1, D do
		local p = getPoint(j / D)
		total += (p - prev).Magnitude
		lens[j] = total
		prev = p
	end
	local L = total
	local n = math.floor(L / 3 + 0.5)
	local ds = L / n
	local pos = {}
	local lo = 0
	for k = 0, n - 1 do
		local target = k / n * L
		while lo < D - 1 and lens[lo + 1] < target do lo += 1 end
		local seg = lens[lo + 1] - lens[lo]
		local t = (lo + (seg > 0 and (target - lens[lo]) / seg or 0)) / D
		pos[k] = getPoint(t)
	end

	local UP = Vector3.yAxis
	local T, R0, N0 = {}, {}, {}
	for i = 0, n - 1 do
		local t = (pos[(i + 1) % n] - pos[(i - 1 + n) % n]).Unit
		local r = t:Cross(UP).Unit
		T[i] = t
		R0[i] = r
		N0[i] = r:Cross(t).Unit
	end
	local dT = {}
	for i = 0, n - 1 do
		dT[i] = (T[(i + 1) % n] - T[(i - 1 + n) % n]) * (1 / (2 * ds))
	end

	-- Flat curvature, used for banking and the racing line.
	local k0 = {}
	for i = 0, n - 1 do k0[i] = dT[i]:Dot(R0[i]) end
	k0 = blur(k0, n, 5, 2)

	-- Roll of the road: banking in turns, plus full corkscrew twists.
	local bank = {}
	for i = 0, n - 1 do bank[i] = -clamp(k0[i] * 62, -0.44, 0.44) end
	bank = blur(bank, n, 14, 2)
	local roll = {}
	for i = 0, n - 1 do
		local th = bank[i]
		local s = i * ds
		for _, tw in ipairs(FEAT.twists or {}) do
			local t = clamp((s - tw.a * L) / ((tw.b - tw.a) * L), 0, 1)
			th += TAU * tw.turns * (t * t * t * (t * (6 * t - 15) + 10))
		end
		roll[i] = th
	end
	local R, N = {}, {}
	for i = 0, n - 1 do
		local c, sn = math.cos(roll[i]), math.sin(roll[i])
		R[i] = R0[i] * c + N0[i] * sn
		N[i] = N0[i] * c - R0[i] * sn
	end
	local kappa, slope = {}, {}
	for i = 0, n - 1 do
		kappa[i] = dT[i]:Dot(R[i])
		slope[i] = T[i].Y
	end
	kappa = blur(kappa, n, 4, 2)

	-- Road half width and the island that splits the road in two.
	local ramp = 45
	local hw, isl = {}, {}
	local sp = FEAT.split or {a = 2, b = 2.1, hw = BASE_HW, island = 0}
	for i = 0, n - 1 do
		local s = i * ds
		local w = BASE_HW
		local function mix(a, b, target)
			w += (target - BASE_HW) * smooth(a * L - ramp, a * L, s) * (1 - smooth(b * L, b * L + ramp, s))
		end
		for _, nr in ipairs(FEAT.narrow or {}) do mix(nr.a, nr.b, nr.hw) end
		mix(sp.a, sp.b, sp.hw)
		hw[i] = w
		local iw = sp.island * smooth(sp.a * L + 20, sp.a * L + 62, s) * (1 - smooth(sp.b * L - 62, sp.b * L - 20, s))
		isl[i] = iw < 0.05 and 0 or iw
	end

	-- Racing line for the AI: drift toward the inside of the turn that is coming.
	local line = {}
	for i = 0, n - 1 do line[i] = clamp(k0[(i + 14) % n] * 2600, -1, 1) * (hw[i] - 5) end
	line = blur(line, n, 24, 2)

	local function wrap(s)
		return s % L
	end
	local function delta(a, b)
		local x = (a - b) % L
		if x > L / 2 then x -= L end
		return x
	end
	local function at(arr, s)
		local u = wrap(s) / ds
		local fl = math.floor(u)
		local i0 = fl % n
		local a = arr[i0]
		return a + (arr[(i0 + 1) % n] - a) * (u - fl)
	end
	local function frame(s)
		local u = wrap(s) / ds
		local fl = math.floor(u)
		local i0 = fl % n
		local i1 = (i0 + 1) % n
		local f = u - fl
		return pos[i0]:Lerp(pos[i1], f), T[i0]:Lerp(T[i1], f).Unit, R[i0]:Lerp(R[i1], f).Unit, N[i0]:Lerp(N[i1], f).Unit
	end

	local function m(f)
		return f * L
	end
	local auto = def.auto and autoFeatures(def, L, n, k0, hw) or {}
	local function list(name)
		return FEAT[name] or auto[name] or {}
	end
	local feat = {
		twists = {}, pads = {}, recharge = {}, rocks = {}, movers = {}, barriers = {},
		checkpoints = {m(0.25), m(0.5), m(0.75)},
		split = FEAT.split and {s0 = m(sp.a), s1 = m(sp.b)} or nil,
		bridge = FEAT.bridge and {s0 = m(FEAT.bridge.a), s1 = m(FEAT.bridge.b)} or nil,
	}
	for _, t in ipairs(FEAT.twists or {}) do table.insert(feat.twists, {s0 = m(t.a), s1 = m(t.b)}) end
	for _, p in ipairs(list("pads")) do table.insert(feat.pads, {s0 = m(p.f), s1 = m(p.f) + 18, d0 = p.d - 3.6, d1 = p.d + 3.6}) end
	for _, p in ipairs(list("recharge")) do table.insert(feat.recharge, {s0 = m(p.a), s1 = m(p.b), d0 = p.d0, d1 = p.d1}) end
	for _, p in ipairs(list("rocks")) do table.insert(feat.rocks, {s = m(p.f), d = p.d, r = p.r}) end
	for _, p in ipairs(list("movers")) do table.insert(feat.movers, {s = m(p.f), c = p.c, amp = p.amp, w = p.w, ph = p.ph, r = p.r}) end
	for _, p in ipairs(list("barriers")) do
		local h = at(hw, m(p.f))
		table.insert(feat.barriers, {s = m(p.f), side = p.side, d0 = p.side < 0 and -h or 3, d1 = p.side < 0 and -3 or h})
	end
	-- Which side of a rock has room to squeeze past.
	for _, rk in ipairs(feat.rocks) do
		local h = at(hw, rk.s)
		rk.roomL = rk.d - rk.r + h > 5.2
		rk.roomR = h - (rk.d + rk.r) > 5.2
	end

	local td = {
		id = def.id, name = def.name, def = def, L = L, n = n, ds = ds,
		pos = pos, T = T, R = R, N = N, kappa = kappa, slope = slope, hw = hw, isl = isl, line = line, roll = roll, feat = feat,
		wrap = wrap, delta = delta, at = at, frame = frame,
	}
	function td.kappaAt(s) return at(kappa, s) end
	function td.hwAt(s) return at(hw, s) end
	function td.islandAt(s) return at(isl, s) end
	function td.lineAt(s) return at(line, s) end
	function td.slopeAt(s) return at(slope, s) end
	function td.moverD(mv, time) return mv.c + mv.amp * math.sin(mv.w * time + mv.ph) end
	-- Start grid: two columns behind the line. k = 0 is pole position.
	function td.grid(k)
		return -(12 + math.floor(k / 2) * 11 + (k % 2) * 5.5), (k % 2 == 1) and 5 or -5
	end
	function td.index(s) return math.floor(wrap(s) / ds + 0.5) % n end
	return td
end

local TrackData = {}

-- Built once per track and kept (it takes a moment).
function TrackData.get(id)
	if not cache[id] then cache[id] = build(id) end
	return cache[id]
end

return TrackData
