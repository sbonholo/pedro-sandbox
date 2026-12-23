"""Builds CursedCargo.rbxlx: the greybox map, package and tool templates, remotes and all scripts.

Open the file in Roblox Studio and press Play. Usage: python3 tools/make_place.py
"""
import math
import os
import uuid
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "dist", "CursedCargo.rbxlx")

MAT = {"Plastic": 256, "SmoothPlastic": 272, "Neon": 288, "Wood": 512, "WoodPlanks": 528, "Slate": 800, "Concrete": 816,
       "CorrodedMetal": 1040, "DiamondPlate": 1056, "Foil": 1072, "Metal": 1088, "Glass": 1568, "ForceField": 1584}
SHAPE = {"Ball": 0, "Block": 1, "Cylinder": 2}


class Node:
    def __init__(self, cls, name, props=None, children=None):
        self.cls, self.name, self.props, self.children = cls, name, props or [], children or []
        self.ref = "RBX" + uuid.uuid4().hex.upper()

    def add(self, *kids):
        self.children.extend(kids)
        return self

    def xml(self):
        p = f'<string name="Name">{escape(self.name)}</string>' + "".join(self.props)
        return f'<Item class="{self.cls}" referent="{self.ref}"><Properties>{p}</Properties>' + "".join(c.xml() for c in self.children) + "</Item>"


# ---------- property helpers ----------
def p_bool(n, v): return f'<bool name="{n}">{"true" if v else "false"}</bool>'
def p_float(n, v): return f'<float name="{n}">{v}</float>'
def p_str(n, v): return f'<string name="{n}">{escape(v)}</string>'
def p_token(n, v): return f'<token name="{n}">{v}</token>'
def p_v3(n, v): return f'<Vector3 name="{n}"><X>{v[0]}</X><Y>{v[1]}</Y><Z>{v[2]}</Z></Vector3>'
def p_color3(n, c): return f'<Color3 name="{n}"><R>{c[0] / 255}</R><G>{c[1] / 255}</G><B>{c[2] / 255}</B></Color3>'
def p_udim2(n, xs, xo, ys, yo): return f'<UDim2 name="{n}"><XS>{xs}</XS><XO>{xo}</XO><YS>{ys}</YS><YO>{yo}</YO></UDim2>'


def p_cf(pos, rot=(0, 0, 0)):
    # rot = rotation in radians about X, then Y, then Z (like CFrame.Angles)
    ax, ay, az = rot
    cx, sx, cy, sy, cz, sz = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az)
    # R = Rx * Ry * Rz
    r = [[cy * cz, -cy * sz, sy],
         [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
         [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]]
    m = "".join(f"<R{i}{j}>{r[i][j]:.6f}</R{i}{j}>" for i in range(3) for j in range(3))
    return f'<CoordinateFrame name="CFrame"><X>{pos[0]}</X><Y>{pos[1]}</Y><Z>{pos[2]}</Z>{m}</CoordinateFrame>'


def part(name, pos, size, color=(163, 162, 165), mat="SmoothPlastic", cls="Part", anchored=True, collide=True, transparency=0.0,
         shape=None, rot=(0, 0, 0), query=True, shadow=True):
    props = [p_cf(pos, rot), p_v3("size", size), f'<Color3uint8 name="Color3uint8">{0xFF000000 | (color[0] << 16) | (color[1] << 8) | color[2]}</Color3uint8>',
             p_token("Material", MAT[mat]), p_bool("Anchored", anchored), p_bool("CanCollide", collide), p_float("Transparency", transparency),
             p_token("TopSurface", 0), p_token("BottomSurface", 0), p_bool("CanQuery", query), p_bool("CastShadow", shadow)]
    if shape:
        props.append(p_token("shape", SHAPE[shape]))
    return Node(cls, name, props)


def light(name, color, rng, bright, cls="PointLight", angle=None, face=None):
    props = [p_color3("Color", color), p_float("Range", rng), p_float("Brightness", bright)]
    if angle is not None:
        props.append(p_float("Angle", angle))
    if face is not None:
        props.append(p_token("Face", face))
    return Node(cls, name, props)


def prompt(action, obj, dist=10, hold=0.0):
    return Node("ProximityPrompt", "ProximityPrompt", [p_str("ActionText", action), p_str("ObjectText", obj), p_float("MaxActivationDistance", dist),
                                                      p_float("HoldDuration", hold), p_bool("RequiresLineOfSight", False)])


def label(text, color=(255, 255, 255), name="Label"):
    return Node("TextLabel", name, [p_udim2("Size", 1, 0, 1, 0), p_float("BackgroundTransparency", 1), p_str("Text", text), p_bool("TextScaled", True),
                                    p_color3("TextColor3", color), p_float("TextStrokeTransparency", 0.4)])


def surface_sign(text, face=2, color=(255, 255, 255)):
    return Node("SurfaceGui", "SurfaceGui", [p_token("Face", face), p_float("PixelsPerStud", 40), p_token("SizingMode", 1)], [label(text, color)])


def billboard(text, offset, w=200, h=50, color=(255, 255, 255), dist=60):
    return Node("BillboardGui", "BillboardGui", [p_udim2("Size", 0, w, 0, h), p_v3("StudsOffset", offset), p_bool("AlwaysOnTop", False), p_float("MaxDistance", dist)],
                [label(text, color)])


def read(rel):
    with open(os.path.join(SRC, rel), encoding="utf-8") as f:
        s = f.read()
    assert "]]>" not in s
    return s


def script(cls, name, rel):
    return Node(cls, name, [f'<ProtectedString name="Source"><![CDATA[{read(rel)}]]></ProtectedString>'])


# ---------- colours ----------
CONCRETE = (175, 175, 170)
DARK_FLOOR = (55, 55, 60)
WALL = (90, 92, 100)
SHELF = (120, 85, 50)
METAL = (70, 75, 85)

# ---------- Loading Bay ----------
bay = Node("Model", "LoadingBay")
bay.add(part("Floor", (5, -0.5, 0), (190, 1, 130), CONCRETE, "Concrete"))
for i, x in enumerate(range(-80, 100, 20)):  # yellow parking lines
    bay.add(part("Stripe", (x, 0.02, 0), (0.6, 0.05, 30), (230, 190, 40), "SmoothPlastic", collide=False, query=False))
bay.add(part("WallWest", (-90, 3, 0), (2, 6, 130), WALL, "Concrete"))
bay.add(part("WallNorth", (5, 3, -65), (190, 6, 2), WALL, "Concrete"))
bay.add(part("WallSouth", (5, 3, 65), (190, 6, 2), WALL, "Concrete"))
bay.add(part("BaySign", (-60, 8, 64), (40, 6, 0.5), (30, 34, 44), "SmoothPlastic").add(surface_sign("LOADING BAY", face=5, color=(255, 210, 60))))

plots = Node("Folder", "Plots")
PLOT_COLORS = [(220, 60, 60), (60, 120, 230), (60, 200, 100), (240, 200, 50)]
for i, px in enumerate([-66, -22, 22, 66]):
    col = PLOT_COLORS[i]
    plot = Node("Model", f"Plot{i + 1}")
    plot.add(part("VanBody", (px, 4.5, -52), (9, 7, 14), (235, 235, 240), "SmoothPlastic"))
    plot.add(part("VanStripe", (px, 3.5, -52), (9.1, 1.2, 14.1), col, "SmoothPlastic"))
    plot.add(part("VanCab", (px, 3.5, -61.5), (9, 5, 5), col, "SmoothPlastic"))
    plot.add(part("Windshield", (px, 4.6, -64.05), (7.5, 2.2, 0.2), (40, 60, 80), "Glass", transparency=0.3))
    plot.add(part("RearDoors", (px, 4.5, -44.95), (8.6, 6.4, 0.2), (200, 200, 205), "Metal"))
    for wx in (px - 4.3, px + 4.3):
        for wz in (-47, -59):
            plot.add(part("Wheel", (wx, 1.4, wz), (1.2, 2.8, 2.8), (25, 25, 28), "SmoothPlastic", shape="Cylinder"))
    zone = part("DepositZone", (px, 0.15, -36), (12, 0.3, 11), col, "Neon", collide=False, transparency=0.45, query=False)
    zone.add(light("Glow", col, 14, 1.5))
    zone.add(billboard("DROP CARGO HERE", (0, 3, 0), 220, 40, col, 80))
    plot.add(zone)
    plot.add(part("SignPost", (px, 6, -43.2), (0.6, 12, 0.6), METAL, "Metal"))
    plot.add(part("Sign", (px, 12.5, -43), (12, 3, 0.4), (25, 28, 36), "SmoothPlastic").add(surface_sign("Free Van", face=2, color=col)))
    plot.add(part("SpawnPoint", (px, 0.5, -26), (4, 1, 4), col, "SmoothPlastic", collide=False, transparency=1, query=False))
    plots.add(plot)
bay.add(plots)

bay.add(Node("SpawnLocation", "SpawnLocation", [p_cf((-30, 0.5, 30)), p_v3("size", (8, 1, 8)), p_bool("Anchored", True), p_bool("Neutral", True),
                                                 p_float("Duration", 0), p_token("TopSurface", 0), p_token("Material", MAT["SmoothPlastic"]),
                                                 f'<Color3uint8 name="Color3uint8">{0xFF000000 | (90 << 16) | (90 << 8) | 100}</Color3uint8>']))

# Upgrade shop booth.
shop = Node("Folder", "Shop")
bay.add(part("ShopFloor", (20, 0.1, 42), (40, 0.2, 18), (60, 40, 90), "SmoothPlastic", collide=True))
bay.add(part("ShopBack", (20, 5, 51), (40, 10, 1), (50, 30, 80), "SmoothPlastic"))
bay.add(part("ShopRoof", (20, 10.5, 43), (42, 1, 20), (90, 50, 140), "SmoothPlastic"))
for rx in (1, 39):
    bay.add(part("ShopPost", (rx, 5, 34), (1, 10, 1), METAL, "Metal"))
bay.add(part("ShopSign", (20, 12.5, 33.5), (24, 3.5, 0.5), (30, 20, 50), "SmoothPlastic").add(surface_sign("UPGRADE SHOP", face=2, color=(255, 210, 60))))
SHOP = [("SpeedTrolley", "Speed Trolley $250\n+6 speed carrying", (160, 160, 170)),
        ("ShoveBaton", "Shove Baton $400\nShove = they drop", (255, 120, 40)),
        ("CurseDampener", "Curse Dampener $600\nCurses 50% weaker", (170, 90, 255))]
for i, (name, text, col) in enumerate(SHOP):
    x = 7 + i * 13
    ped = part(name, (x, 1.6, 40), (5, 3.2, 5), (40, 40, 50), "Metal")
    ped.add(prompt("Buy", name, 9, 0.2))
    ped.add(billboard(text, (0, 6, 0), 220, 56, col, 70))
    shop.add(ped)
    shop.add(part(name + "Display", (x, 4.4, 40), (2, 2, 2), col, "Neon", shape="Ball", collide=False, query=False))
bay.add(shop)

# ---------- Warehouse ----------
wh = Node("Model", "Warehouse")
H = 22
wh.add(part("Floor", (190, -0.5, 0), (180, 1, 130), DARK_FLOOR, "Concrete"))
wh.add(part("Ceiling", (190, H + 0.5, 0), (184, 1, 134), (40, 40, 44), "Metal"))
wh.add(part("WallNorth", (190, H / 2, -66), (184, H, 2), WALL, "Concrete"))
wh.add(part("WallSouth", (190, H / 2, 66), (184, H, 2), WALL, "Concrete"))
wh.add(part("WallEast", (281, H / 2, 0), (2, H, 134), WALL, "Concrete"))
wh.add(part("Entrance", (100, 0.05, 0), (6, 0.1, 20), (230, 190, 40), "DiamondPlate", collide=False, query=False))


def wall_x(name, x, gaps, door_h=None):
    """A wall across the warehouse at x, from z -65 to 65, with gaps [(z0, z1)]."""
    edges = [-65]
    for a, b in sorted(gaps):
        edges += [a, b]
    edges.append(65)
    for k in range(0, len(edges), 2):
        z0, z1 = edges[k], edges[k + 1]
        if z1 - z0 > 0.1:
            wh.add(part(name, (x, H / 2, (z0 + z1) / 2), (2, H, z1 - z0), WALL, "Concrete"))
    if door_h:
        for a, b in gaps:
            wh.add(part(name + "Lintel", (x, (door_h + H) / 2, (a + b) / 2), (2, H - door_h, b - a), WALL, "Concrete"))


wall_x("WallWest", 100, [(-10, 10)], door_h=16)
wall_x("ZoneWall1", 160, [(-46, -30), (30, 46)], door_h=14)
wall_x("ZoneWall2", 220, [(-8, 8)], door_h=14)
wh.add(part("EntranceSign", (99, 18, 0), (0.5, 3.5, 20), (25, 25, 30), "SmoothPlastic").add(surface_sign("WAREHOUSE - KEEP OUT", face=3, color=(255, 70, 70))))
for x, txt, col in [(130, "ZONE 1  COMMON", (220, 220, 220)), (190, "ZONE 2  RARE", (90, 160, 255)), (250, "ZONE 3  MYTHIC", (255, 190, 40))]:
    wh.add(part("ZoneSign", (x, 17, -64.6), (24, 3, 0.4), (25, 25, 30), "SmoothPlastic").add(surface_sign(txt, face=2, color=col)))

shelves = Node("Folder", "Shelves")
nodes = Node("Folder", "SpawnNodes")
tier_nodes = {"Common": Node("Folder", "Common"), "Rare": Node("Folder", "Rare"), "Mythic": Node("Folder", "Mythic")}
nid = [0]


def node_at(tier, x, y, z):
    nid[0] += 1
    tier_nodes[tier].add(part(f"Node{nid[0]}", (x, y, z), (2, 0.2, 2), (255, 0, 255), "SmoothPlastic", collide=False, transparency=1, query=False, shadow=False))


def shelf(cx, cz, tier, spots):
    s = Node("Model", "Shelf")
    for by in (0.5, 4.0, 7.5):
        s.add(part("Board", (cx, by, cz), (14, 0.4, 3.2), SHELF, "WoodPlanks"))
    for dx in (-6.8, 6.8):
        for dz in (-1.4, 1.4):
            s.add(part("Post", (cx + dx, 4.25, cz + dz), (0.4, 8.5, 0.4), METAL, "Metal"))
    shelves.add(s)
    for dx in spots:
        node_at(tier, cx + dx, 4.3, cz)


for z in (-40, -15, 15, 40):
    shelf(130, z, "Common", (-4.5, 0, 4.5))
for z in (-38, -12, 12, 38):
    shelf(190, z, "Rare", (-4, 4))
for z in (-28, 28):
    shelf(250, z, "Mythic", (0,))
# The idol pedestal at the very back.
wh.add(part("IdolPedestal", (270, 1.5, 0), (5, 3, 5), (60, 50, 30), "Marble" if False else "Slate"))
wh.add(part("IdolGlow", (270, 3.05, 0), (5.2, 0.1, 5.2), (255, 190, 40), "Neon", collide=False, query=False))
node_at("Mythic", 270, 3.1, 0)
for f in tier_nodes.values():
    nodes.add(f)
wh.add(shelves, nodes)

# Dim lamps. Deeper = redder.
for x, col in [(115, (255, 200, 150)), (145, (255, 200, 150)), (175, (180, 200, 255)), (205, (180, 200, 255)), (238, (255, 90, 70)), (268, (255, 90, 70))]:
    for z in (-32, 0, 32):
        lamp = part("Lamp", (x, H - 1, z), (2, 0.4, 2), col, "Neon", collide=False, query=False, shadow=False)
        lamp.add(light("Light", col, 26, 0.8))
        wh.add(lamp)

wh.add(part("Bounds", (190, 11, 0), (180, 22, 130), (255, 0, 0), "SmoothPlastic", collide=False, transparency=1, query=False, shadow=False))

wps = Node("Folder", "GuardWaypoints")
for i, (x, z) in enumerate([(112, 0), (150, 0), (150, 38), (172, 25), (205, 0), (235, 0), (265, 15), (235, -15), (205, 0), (172, -25), (150, -38), (118, -27)]):
    wps.add(part(f"WP{i + 1:02d}", (x, 3, z), (1, 1, 1), (255, 0, 0), "Neon", collide=False, transparency=1, query=False, shadow=False))
wh.add(wps)

guard = Node("Model", "Guard")
groot = part("Root", (150, 3, 0), (2.6, 6, 1.6), (30, 40, 70), "SmoothPlastic", collide=False, query=False)
guard.props.append(f'<Ref name="PrimaryPart">{groot.ref}</Ref>')
head = part("Head", (150, 7, 0), (2, 2, 2), (230, 190, 160), "SmoothPlastic", collide=False, query=False)
head.add(light("Flashlight", (255, 240, 200), 40, 3, "SpotLight", angle=50, face=5))
guard.add(groot, head,
          part("Cap", (150, 8.2, 0), (2.2, 0.5, 2.2), (20, 25, 45), "SmoothPlastic", collide=False, query=False),
          part("Eyes", (150, 7.2, -1.02), (1.4, 0.35, 0.1), (255, 220, 120), "Neon", collide=False, query=False),
          part("Badge", (150, 4.6, -0.82), (0.6, 0.6, 0.1), (255, 200, 40), "Neon", collide=False, query=False),
          part("Torch", (151.6, 4, -1), (0.5, 0.5, 1.6), (40, 40, 40), "Metal", collide=False, query=False),
          billboard("GUARD", (0, 5.5, 0), 120, 30, (255, 80, 80), 120))
wh.add(guard)

# ---------- Packages and tools ----------
packages = Node("Folder", "Packages").add(
    part("ScreamingBox", (0, 0, 0), (2.6, 2.6, 2.6), (150, 40, 35), "WoodPlanks", anchored=True),
    part("DizzyRelic", (0, 0, 0), (2.2, 2.2, 2.2), (150, 70, 230), "Glass", shape="Ball", transparency=0.1),
    part("FragileReactor", (0, 0, 0), (2.8, 2.2, 2.2), (70, 255, 120), "Neon", shape="Cylinder"),
    part("GoldIdol", (0, 0, 0), (1.8, 3.2, 1.8), (255, 195, 40), "Foil"),
)


def tool(name, tip, handle):
    return Node("Tool", name, [p_bool("RequiresHandle", True), p_bool("CanBeDropped", False), p_str("ToolTip", tip)], [handle])


tools = Node("Folder", "Tools").add(
    tool("SpeedTrolley", "+6 speed while carrying", part("Handle", (0, 0, 0), (1.2, 1.2, 3), (160, 160, 170), "Metal", anchored=False, collide=False)),
    tool("ShoveBaton", "Click to shove (5 s cooldown)", part("Handle", (0, 0, 0), (0.4, 0.4, 4), (255, 120, 40), "Neon", anchored=False, collide=False)),
    tool("CurseDampener", "Hold it: curses 50% weaker", part("Handle", (0, 0, 0), (1.4, 1.4, 1.4), (170, 90, 255), "Neon", shape="Ball", anchored=False, collide=False)),
)
remotes = Node("Folder", "Remotes").add(*[Node("RemoteEvent", n) for n in ("Notify", "Curse", "Knockback", "Drop", "Sprint", "TutorialSeen")])

# ---------- Place ----------
place = Node("ROOT", "")
services = [
    Node("Workspace", "Workspace").add(bay, wh),
    Node("Lighting", "Lighting", [p_float("ClockTime", 14), p_float("Brightness", 2.5), p_color3("Ambient", (22, 22, 28)),
                                  p_color3("OutdoorAmbient", (140, 140, 150)), p_bool("GlobalShadows", True)]),
    Node("ReplicatedStorage", "ReplicatedStorage").add(script("ModuleScript", "Config", "ReplicatedStorage/Config.lua"),
                                                         script("ModuleScript", "Coach", "ReplicatedStorage/Coach.lua"), remotes, packages, tools),
    Node("ServerStorage", "ServerStorage").add(Node("Folder", "ServerEvents").add(Node("BindableEvent", "ForceDrop"))),
    Node("ServerScriptService", "ServerScriptService").add(
        script("ModuleScript", "DataStoreManager", "ServerScriptService/DataStoreManager.lua"),
        script("Script", "GameManager", "ServerScriptService/GameManager.server.lua"),
        script("Script", "PackageSpawner", "ServerScriptService/PackageSpawner.server.lua"),
        script("Script", "GuardAI", "ServerScriptService/GuardAI.server.lua")),
    Node("StarterPlayer", "StarterPlayer", [p_bool("EnableMouseLockOption", False)]).add(
        Node("StarterPlayerScripts", "StarterPlayerScripts").add(script("LocalScript", "ClientEffects", "StarterPlayerScripts/ClientEffects.client.lua"))),
]
xml = ('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" '
       'xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">' + "".join(s.xml() for s in services) + "</roblox>")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(xml)
print("wrote", OUT, len(xml), "bytes")
