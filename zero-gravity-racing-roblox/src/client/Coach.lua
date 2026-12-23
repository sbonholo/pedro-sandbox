-- Coach: the first-play tutorial box. A few short steps that move on by themselves when the player really does
-- the thing. It only adds a small box, a glowing ring and an arrow: it never takes over the controls or stops play.
--
-- Coach.start({
--   steps = {{
--     say = {keys = "...", pad = "...", touch = "..."},   (or a function(device) that returns the words)
--     done = function(dt, device) return true end,        moves on when this is true
--     show = function() return true end,                  optional: hide the box while this is false
--     at = function(device) return button end,            optional: glowing ring on one or two buttons (a list)
--     pick = true,                                        optional: on a controller, select the button from `at`
--     world = function() return position, "label" end,    optional: bouncing arrow in the world
--     wait = 25,                                          seconds until the Next button shows (never stuck)
--   }},
--   bye = "last words", style = {...}, ignoreInset = true, keys = {skip, next}, padKeys = {skip, next},
--   padNames = {"Skip (...)", "Next (...)"}, onClose = function() end,
--   place = function(screenSize, step, boxHeight, origin) return x, y, width end,
--   onStep = function() end, onEnd = function(skipped) end,   (saves "seen": called once, on the last step or Skip)
-- })
local Players = game:GetService("Players")
local UIS = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")

local Coach = {}

-- What the player is using right now: "pad", "touch" or "keys".
function Coach.device()
	local last = UIS:GetLastInputType()
	if last and last.Name:sub(1, 7) == "Gamepad" then return "pad" end
	if UIS.TouchEnabled and not UIS.KeyboardEnabled then return "touch" end
	return "keys"
end

local function new(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props) do o[k] = v end
	o.Parent = parent
	return o
end

function Coach.start(o)
	local st = o.style
	local steps = o.steps
	local index, shownT, cheerT, ended, over = 1, 0, 0, false, false
	local conns = {}
	local arrow, picked

	local gui = new("ScreenGui", {Name = "Coach", ResetOnSpawn = false, IgnoreGuiInset = o.ignoreInset == true, DisplayOrder = 50,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling}, Players.LocalPlayer:WaitForChild("PlayerGui"))
	local full = new("Frame", {Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1}, gui)
	local rings = {}
	for i = 1, 2 do
		local r = new("Frame", {BackgroundTransparency = 1, Visible = false}, full)
		new("UICorner", {CornerRadius = UDim.new(0, st.corner + 4)}, r)
		rings[i] = {frame = r, stroke = new("UIStroke", {Color = st.accent, Thickness = 4}, r)}
	end
	local box = new("Frame", {Name = "Box", BackgroundColor3 = st.bg, BackgroundTransparency = 0.08, BorderSizePixel = 0, Visible = false,
		AutomaticSize = Enum.AutomaticSize.Y, ZIndex = 2}, full)
	new("UICorner", {CornerRadius = UDim.new(0, st.corner)}, box)
	new("UIStroke", {Color = st.accent, Thickness = 2, Transparency = 0.15}, box)
	new("UIPadding", {PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 10), PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 10)}, box)
	local head = new("TextLabel", {Name = "Head", BackgroundTransparency = 1, Font = st.fontBold, TextSize = 13, TextColor3 = st.accent, Text = "",
		TextXAlignment = Enum.TextXAlignment.Left, Size = UDim2.new(1, -10, 0, 16)}, box)
	local words = new("TextLabel", {Name = "Words", BackgroundTransparency = 1, Font = st.fontBold, TextSize = 18, TextColor3 = st.text, Text = "",
		TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, TextWrapped = true,
		Position = UDim2.fromOffset(0, 18), Size = UDim2.new(1, -96, 0, 40), AutomaticSize = Enum.AutomaticSize.Y}, box)
	local function small(name, x)
		local b = new("TextButton", {Name = name, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, x, 0, 6), Size = UDim2.fromOffset(82, 44),
			BackgroundColor3 = st.button, Font = st.fontBold, TextSize = 14, TextColor3 = st.text, Text = name, AutoButtonColor = true, BorderSizePixel = 0}, box)
		new("UICorner", {CornerRadius = UDim.new(0, math.max(4, st.corner - 4))}, b)
		return b
	end
	local skipB, nextB = small("Skip", 0), small("Next", -90)
	nextB.Visible = false
	nextB.BackgroundColor3 = st.accent
	nextB.TextColor3 = st.onAccent

	local function unpick()
		if picked and GuiService.SelectedObject == picked then GuiService.SelectedObject = nil end
		picked = nil
	end
	local function setArrow(pos, label)
		if not pos then
			if arrow then arrow.part.Parent = nil end
			return
		end
		if not arrow then
			local part = new("Part", {Name = "CoachArrow", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, Transparency = 1, Size = Vector3.new(1, 1, 1)}, nil)
			local bb = new("BillboardGui", {Size = UDim2.fromOffset(180, 86), AlwaysOnTop = true, LightInfluence = 0, MaxDistance = 5000}, part)
			local t = new("TextLabel", {BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, 24), Font = st.fontBold, TextSize = 18, TextColor3 = st.accent, TextStrokeTransparency = 0.2, Text = ""}, bb)
			new("TextLabel", {BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 24), Size = UDim2.new(1, 0, 0, 60), Font = Enum.Font.Arial, TextSize = 52, TextColor3 = st.accent, TextStrokeTransparency = 0.2, Text = "\u{25BC}"}, bb)
			arrow = {part = part, bb = bb, text = t}
		end
		arrow.part.Position = pos
		arrow.text.Text = label or ""
		arrow.bb.StudsOffset = Vector3.new(0, 6 + math.sin(os.clock() * 4) * 0.8, 0)
		arrow.part.Parent = workspace.CurrentCamera
	end

	local function close()
		if over then return end
		over = true
		unpick()
		for _, c in ipairs(conns) do c:Disconnect() end
		if arrow then arrow.part:Destroy() end
		gui:Destroy()
		if o.onClose then o.onClose() end
	end
	local function finish(skipped)
		if ended then return end
		ended = true
		if o.onEnd then o.onEnd(skipped) end
	end
	local function skip()
		if over then return end
		finish(true)
		close()
	end
	-- Goes to the next step. The last one saves at once, then says goodbye for a moment.
	local function advance(cheer)
		if over or ended or cheerT > 0 then return end
		unpick()
		if index >= #steps then
			finish(false)
			cheerT = 3
			return
		end
		if cheer and o.onStep then o.onStep() end
		cheerT = cheer and 0.8 or 0.01
	end
	table.insert(conns, skipB.Activated:Connect(skip))
	table.insert(conns, nextB.Activated:Connect(function() advance(false) end))
	table.insert(conns, UIS.InputBegan:Connect(function(io)
		if UIS:GetFocusedTextBox() or not box.Visible then return end
		if io.KeyCode == o.keys[1] or io.KeyCode == o.padKeys[1] then skip()
		elseif (io.KeyCode == o.keys[2] or io.KeyCode == o.padKeys[2]) and nextB.Visible then advance(false) end
	end))

	local function tick(dt)
		local step = steps[index]
		local dev = Coach.device()
		if cheerT > 0 then
			cheerT -= dt
			if cheerT <= 0 then
				if ended then close() return end
				index += 1
				shownT = 0
				step = steps[index]
			end
		elseif step.done(dt, dev) then
			advance(true)
		end
		local cheering = cheerT > 0
		local visible = not step.show or step.show() == true
		box.Visible = visible
		if visible then
			if not cheering then shownT += dt end
			if ended then
				head.Text = o.byeTitle or "YOU ARE READY!"
				words.Text = o.bye
			else
				head.Text = cheering and "NICE!" or string.format("TUTORIAL  %d OF %d", index, #steps)
				if not cheering then words.Text = type(step.say) == "function" and step.say(dev) or step.say[dev] end
			end
			nextB.Visible = not cheering and shownT >= (step.wait or 25)
			skipB.Visible = not ended
			skipB.Text = dev == "keys" and "Skip (" .. o.keys[1].Name .. ")" or (dev == "pad" and o.padNames[1] or "Skip")
			nextB.Text = dev == "keys" and "Next (" .. o.keys[2].Name .. ")" or (dev == "pad" and o.padNames[2] or "Next")
			local size = full.AbsoluteSize
			local x, y, w = o.place(size, step, box.AbsoluteSize.Y, full.AbsolutePosition)
			box.Position = UDim2.fromOffset(x, y)
			box.Size = UDim2.fromOffset(w, 0)
			words.Size = UDim2.new(1, ended and -4 or (nextB.Visible and -184 or -94), 0, 28)
		end
		-- Ring on the buttons.
		local targets = {}
		if visible and not cheering and step.at then
			local t = step.at(dev)
			if typeof(t) == "Instance" then targets = {t} elseif t then targets = t end
		end
		for i, r in ipairs(rings) do
			local t = targets[i]
			r.frame.Visible = t ~= nil
			if t then
				local p = t.AbsolutePosition - full.AbsolutePosition
				r.frame.Position = UDim2.fromOffset(p.X - 5, p.Y - 5)
				r.frame.Size = UDim2.fromOffset(t.AbsoluteSize.X + 10, t.AbsoluteSize.Y + 10)
				r.stroke.Transparency = 0.3 + 0.3 * math.sin(os.clock() * 6)
			end
		end
		if step.pick and dev == "pad" and targets[1] and targets[1] ~= picked then
			picked = targets[1]
			GuiService.SelectedObject = picked
		elseif picked and not targets[1] then
			unpick()
		end
		-- Arrow in the world.
		if visible and not cheering and step.world then setArrow(step.world()) else setArrow(nil) end
	end

	table.insert(conns, RunService.Heartbeat:Connect(function(dt)
		if over then return end
		local ok, err = pcall(tick, dt)
		if not ok then
			-- A tutorial must never break the game: if anything goes wrong it just leaves.
			warn("Tutorial closed: " .. tostring(err))
			close()
		end
	end))
	return {stop = close, active = function() return not over end}
end

-- A place to the right of a button, or nil when there is no room there.
function Coach.beside(target, size, width, height, origin)
	if not target then return nil end
	local p, s = target.AbsolutePosition - origin, target.AbsoluteSize
	local y = math.clamp(p.Y + s.Y / 2 - height / 2, 8, math.max(8, size.Y - height - 8))
	if size.X - (p.X + s.X) >= width + 40 then return p.X + s.X + 28, y, width end
	return nil
end

return Coach
