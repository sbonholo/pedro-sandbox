"""The four places: Apex Drift Circuit, Neon District (city), Mount Haruna Pass (touge) and the Garage showroom.
Each returns (Node, meta). meta goes into the generated MapData module (spawns, gates, zones, lines)."""
import math
import random
from rbx import *

ASPHALT = (44, 45, 50)
CONCRETE = (175, 176, 180)
WHITE = (235, 235, 235)
RED = (200, 30, 35)
YELLOW = (240, 190, 40)


def tangents(pts, closed):
    n = len(pts)
    out = []
    for i in range(n):
        a = pts[i - 1] if (closed or i > 0) else pts[i]
        b = pts[(i + 1) % n] if (closed or i < n - 1) else pts[i]
        out.append(unit(sub(b, a)))
    return out


def left_of(t):
    # left of a flat tangent (Y up): up x t
    return unit(cross(UP, (t[0], 0, t[2])))


def curvature(pts, closed, k=3):
    n = len(pts)
    out = []
    for i in range(n):
        if not closed and (i < k or i >= n - k):
            out.append(0.0)
            continue
        a, b, c = pts[(i - k) % n], pts[i], pts[(i + k) % n]
        h1 = math.atan2(b[0] - a[0], b[2] - a[2])
        h2 = math.atan2(c[0] - b[0], c[2] - b[2])
        d = (h2 - h1 + math.pi) % (2 * math.pi) - math.pi
        out.append(d / max(length(sub(c, a)), 1e-6) * 2)  # signed 1/radius
    return out


def offset(o, p):
    return (p[0] + o[0], p[1] + o[1], p[2] + o[2])


def seg_part(name, a, b, width, thick, color, mat, lift=0.0, extra=0.6, **kw):
    """A flat strip from a to b (3D), its top surface at the a-b line + lift."""
    f = sub(b, a)
    ln = length(f)
    r = unit(cross(unit(f), UP))
    u = unit(cross(r, unit(f)))
    mid = add(mul(add(a, b), 0.5), mul(u, lift - thick / 2))
    return part(name, basis_cf(mid, r, u, mul(unit(f), -1)), (width, thick, ln + extra), color, mat, **kw)


def wall_part(name, a, b, height, thick, color, mat, transparency=0.0, **kw):
    """A vertical wall from a to b (flat direction), standing on the line."""
    f = sub(b, a)
    f = (f[0], 0, f[2])
    ln = length(f)
    r = unit(cross(unit(f), UP))
    mid = add(mul(add(a, b), 0.5), (0, height / 2, 0))
    return part(name, basis_cf(mid, r, UP, mul(unit(f), -1)), (thick, height, ln + 0.4), color, mat, transparency=transparency, **kw)


def gate(p, t, hw):
    return {"x": round(p[0], 2), "y": round(p[1], 2), "z": round(p[2], 2), "fx": round(t[0], 4), "fz": round(t[2], 4), "hw": hw}


def zone(p, t, lat_off, hx, hz):
    l = left_of(t)
    c = add(p, mul(l, lat_off))
    return {"x": round(c[0], 2), "z": round(c[2], 2), "fx": round(t[0], 4), "fz": round(t[2], 4), "hx": hx, "hz": hz}


def heading_of(t):
    # sim heading: forward = (sin h, cos h) in (x, z)
    return math.atan2(t[0], t[2])


def tree(o, pos, rnd, scale=1.0):
    h = (14 + rnd.random() * 12) * scale
    nodes = [part("Trunk", (pos[0], pos[1] + h * 0.3, pos[2]), (1.6 * scale, h * 0.6, 1.6 * scale), (90, 65, 45), "Wood", collide=False, query=False)]
    green = (40 + rnd.randint(0, 25), 90 + rnd.randint(0, 40), 45 + rnd.randint(0, 20))
    for k, (rr, yy) in enumerate([(9, 0.45), (7, 0.68), (4.5, 0.88)]):
        nodes.append(part("Leaves", (pos[0], pos[1] + h * yy, pos[2]), (rr * 2 * scale, rr * 1.6 * scale, rr * 2 * scale),
                          green, "LeafyGrass", collide=False, query=False, shape="Ball"))
    return nodes


# =====================================================================================
def circuit():
    O = (0, 0, 0)
    ctrl = [(-260, 0, -130), (0, 0, -160), (230, 0, -150), (340, 0, -60), (330, 0, 40), (230, 0, 80), (140, 0, 30), (60, 0, 80), (50, 0, 170),
            (140, 0, 240), (270, 0, 230), (340, 0, 300), (250, 0, 355), (0, 0, 335), (-190, 0, 320), (-330, 0, 250), (-320, 0, 140),
            (-210, 0, 100), (-190, 0, 20), (-280, 0, -60)]
    pts = catmull_closed(ctrl, 6)
    n = len(pts)
    T = tangents(pts, True)
    K = curvature(pts, True)
    W = 40
    rnd = random.Random(4)
    ground, walls, deco = folder("Ground"), folder("Walls"), folder("Deco")
    ground.add(part("Plaza", (0, -1, 100), (980, 2, 820), (110, 112, 118), "Concrete"))
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        bend = math.acos(max(-1.0, min(1.0, dot(T[i], T[(i + 1) % n]))))
        ground.add(seg_part("Road", a, b, W, 0.4, ASPHALT, "Asphalt", lift=0.2, extra=0.6 + W * bend))
        l = left_of(T[i])
        tight = abs(K[i]) > 1 / 70
        for sd in (-1, 1):
            off = mul(l, sd * (W / 2 - 1.4))
            if tight:
                col = RED if (i // 2) % 2 == 0 else WHITE
                deco.add(seg_part("Kerb", add(a, off), add(b, off), 2.8, 0.1, col, "SmoothPlastic", lift=0.26, extra=0.1, collide=False, query=False))
            else:
                deco.add(seg_part("EdgeLine", add(a, off), add(b, off), 0.7, 0.06, WHITE, "SmoothPlastic", lift=0.23, extra=0.1, collide=False, query=False))
    # Barriers both sides (concrete, with red/white caps)
    for sd in (-1, 1):
        for i in range(n):
            j = (i + 1) % n
            a = add(pts[i], mul(left_of(T[i]), sd * (W / 2 + 1.5)))
            b = add(pts[j], mul(left_of(T[j]), sd * (W / 2 + 1.5)))
            walls.add(wall_part("Barrier", a, b, 3.6, 2.0, CONCRETE, "Concrete"))
            cap = RED if (i // 4) % 2 == 0 else WHITE
            deco.add(wall_part("Cap", add(a, (0, 3.6, 0)), add(b, (0, 3.6, 0)), 0.5, 2.1, cap, "SmoothPlastic", collide=False, query=False))
    # Start line, checkers and gantry
    t0, p0 = T[0], pts[0]
    l0 = left_of(t0)
    for k in range(16):
        for row in range(2):
            c = add(add(p0, mul(l0, -W / 2 + (k + 0.5) * W / 16)), mul(t0, (row - 0.5) * 2.5))
            col = WHITE if (k + row) % 2 == 0 else (15, 15, 15)
            deco.add(part("Checker", look_cf(add(c, (0, 0.23, 0)), t0), (W / 16, 0.05, 2.5), col, "SmoothPlastic", collide=False, query=False))
    for sd in (-1, 1):
        deco.add(part("GantryPost", look_cf(add(add(p0, mul(l0, sd * (W / 2 + 5))), (0, 13, 0)), t0), (2.5, 26, 2.5), (40, 42, 48), "Metal"))
    beam = part("GantryBeam", look_cf(add(p0, (0, 25, 0)), t0), (W + 14, 4, 2.5), (30, 32, 38), "Metal")
    beam.add(sign_gui("SLIPSTREAM  APEX DRIFT", "Front", (255, 255, 255), (200, 20, 40), 10), )
    deco.add(beam)
    deco.add(part("GantryGlow", look_cf(add(p0, (0, 22.8, 0)), t0), (W + 14, 0.4, 2.6), (255, 40, 60), "Neon", collide=False, query=False))
    # Drift zones on the outside of the tightest corners
    zones = []
    order = sorted(range(n), key=lambda i: -abs(K[i]))
    chosen = []
    for i in order:
        if abs(K[i]) < 1 / 90:
            break
        if all(min(abs(i - c), n - abs(i - c)) > 30 for c in chosen) and min(i, n - i) > 12:
            chosen.append(i)
        if len(chosen) >= 6:
            break
    for i in sorted(chosen):
        outer = -1 if K[i] > 0 else 1  # turning left -> outside is right
        z = zone(pts[i], T[i], outer * (W / 2 - 7), 7, 26)
        zones.append(z)
        zc = (z["x"], 0.27, z["z"])
        deco.add(part("ZoneMark", look_cf(zc, T[i]), (14, 0.06, 52), (255, 120, 20), "Neon", transparency=0.65, collide=False, query=False))
        for e in (-1, 1):
            post = add(add(pts[i], mul(left_of(T[i]), outer * (W / 2 + 0.5))), mul(T[i], e * 24))
            deco.add(part("ClipPost", add(post, (0, 4, 0)), (1.2, 8, 1.2), (255, 140, 0), "Neon", collide=False, query=False))
    # Grandstands along the start straight, outside the barrier
    for gi, i0 in enumerate([8, 22, 36]):
        p = pts[i0]
        t = T[i0]
        out = left_of(t)  # outside of the start straight
        base = add(p, mul(out, W / 2 + 16))
        stand = Node("Model", "Grandstand")
        for row in range(7):
            c = add(base, mul(out, row * 4.5))
            stand.add(part("Step", look_cf(add(c, (0, 1.2 + row * 2.4, 0)), t), (78, 2.4, 4.5), (70, 74, 84), "Concrete"))
            stand.add(part("StepFill", look_cf(add(c, (0, (row * 2.4) / 2, 0)), t), (78, row * 2.4 + 0.01, 4.5), (60, 62, 70), "Concrete", collide=False, query=False))
            for k in range(0, 26):
                if rnd.random() < 0.7:
                    pc = add(add(c, mul(t, -38 + k * 3)), (0, 2.4 + row * 2.4 + 1.1, 0))
                    shirt = rnd.choice([(220, 40, 40), (40, 90, 220), (240, 240, 240), (30, 30, 30), (240, 200, 40), (60, 180, 90), (250, 120, 30)])
                    stand.add(part("Fan", look_cf(pc, t), (1.4, 2.2, 1.0), shirt, "SmoothPlastic", collide=False, query=False, shadow=False))
        top = add(base, mul(out, 30))
        for e in (-1, 1):
            stand.add(part("RoofPost", add(add(top, mul(t, e * 38)), (0, 14, 0)), (1.2, 28, 1.2), (60, 62, 70), "Metal"))
        stand.add(part("Roof", look_cf(add(add(base, mul(out, 15)), (0, 28.5, 0)), t), (82, 1, 34), (200, 30, 45), "Metal"))
        deco.add(stand)
    # Floodlight towers
    lights = folder("Lights")
    for k in range(12):
        i = int(k * n / 12)
        p = add(pts[i], mul(left_of(T[i]), (W / 2 + 12) * (1 if k % 2 else -1)))
        lights.add(part("Tower", add(p, (0, 30, 0)), (1.6, 60, 1.6), (70, 72, 80), "Metal"))
        head = part("Lamp", add(p, (0, 60.5, 0)), (8, 2, 4), (255, 250, 235), "Neon", collide=False, query=False)
        head.add(light("SpotLight", (255, 245, 225), 80, 1.6, angle=80, face="Bottom"))
        lights.add(head)
    # Sponsor boards
    words = ["SLIPSTREAM", "APEX DRIFT", "KITSUNE TYRES", "RONIN OIL", "TITAN MOTORS", "RAIDEN RACING", "NIGHT SHIFT", "GRIP ZERO"]
    for k, wd in enumerate(words):
        i = int((k + 0.5) * n / len(words))
        p = add(pts[i], mul(left_of(T[i]), (W / 2 + 8) * (-1 if k % 2 else 1)))
        board = part("Board", look_cf(add(p, (0, 9, 0)), mul(left_of(T[i]), 1 if k % 2 else -1)), (36, 8, 1), (20, 22, 28), "SmoothPlastic")
        board.add(sign_gui(wd, "Front", (255, 255, 255), rnd.choice([(200, 20, 40), (20, 80, 200), (20, 20, 24), (240, 140, 20)]), 8))
        deco.add(board)
        deco.add(part("BoardPost", add(p, (0, 2.5, 0)), (1, 5, 1), (60, 60, 66), "Metal"))
    # Pit building inside the start straight
    pit = add(pts[20], mul(left_of(T[20]), -70))  # inside the start straight
    deco.add(part("PitBuilding", look_cf(add(pit, (0, 12, 0)), T[20]), (30, 24, 120), (220, 222, 228), "Concrete"))
    pb = part("PitSign", look_cf(add(pit, (0, 26, 0)), T[20]), (2, 4, 60), (200, 20, 40), "SmoothPlastic")
    pb.add(sign_gui("PIT LANE", "Left", WHITE, None, 8)).add(sign_gui("PIT LANE", "Right", WHITE, None, 8))
    deco.add(pb)
    # Checkpoint gates (invisible: the race code checks them)
    gates = [gate(pts[int(k * n / 8)], T[int(k * n / 8)], W / 2 + 4) for k in range(8)]
    sp = n - 5
    meta = {
        "spawn": {"x": pts[sp][0], "y": 0.2, "z": pts[sp][2], "h": heading_of(T[sp])},
        "gates": gates, "zones": zones, "closed": True,
        "line": [[round(p[0], 1), round(p[2], 1)] for p in pts[::3]],
        "length": round(n * 6),
    }
    return Node("Model", "circuit").add(ground, walls, deco, lights), meta


# =====================================================================================
def city():
    O = (0, 0, 2600)
    rnd = random.Random(11)
    ground, walls, deco, lights = folder("Ground"), folder("Walls"), folder("Deco"), folder("Lights")
    COLS, ROWS, BS, RW = 5, 4, 170, 56
    X = COLS * BS + (COLS + 1) * RW
    Z = ROWS * BS + (ROWS + 1) * RW
    x0, z0 = -X / 2, -Z / 2
    road_x = [x0 + RW / 2 + k * (BS + RW) for k in range(COLS + 1)]  # roads running along z
    road_z = [z0 + RW / 2 + k * (BS + RW) for k in range(ROWS + 1)]  # roads running along x
    P = lambda x, y, z: offset(O, (x, y, z))
    ground.add(part("Street", P(0, -1, 0), (X + 40, 2, Z + 40), ASPHALT, "Asphalt"))
    # Boundary walls
    for (cx, cz, sx, sz) in [(0, -Z / 2 - 3, X + 50, 6), (0, Z / 2 + 3, X + 50, 6), (-X / 2 - 3, 0, 6, Z + 50), (X / 2 + 3, 0, 6, Z + 50)]:
        walls.add(part("CityWall", P(cx, 8, cz), (sx, 16, sz), (90, 92, 100), "Concrete"))
    palettes = [((70, 75, 90), "Concrete"), ((120, 110, 100), "Brick"), ((40, 60, 80), "Glass"), ((150, 150, 155), "Concrete"), ((90, 60, 55), "Brick"),
                ((60, 64, 72), "SmoothPlastic"), ((200, 200, 205), "Concrete")]
    shops = ["RAMEN", "ARCADE", "24/7", "KARAOKE", "TUNING", "SUSHI", "TYRES", "PACHINKO", "CAFE", "HOTEL", "NOODLES", "GARAGE", "MANGA", "CLUB"]
    neon = [(255, 50, 150), (40, 200, 255), (255, 200, 40), (120, 255, 120), (180, 80, 255), (255, 90, 40)]
    zones = []
    for c in range(COLS):
        for r in range(ROWS):
            bx = x0 + RW + c * (BS + RW) + BS / 2
            bz = z0 + RW + r * (BS + RW) + BS / 2
            ground.add(part("Sidewalk", P(bx, 0.25, bz), (BS, 0.5, BS), (150, 150, 152), "Pavement"))
            kind = "park" if (c, r) == (3, 1) else ("lot" if (c, r) == (1, 2) else "build")
            if kind == "lot":
                ground.add(part("Lot", P(bx, 0.3, bz), (BS - 16, 0.6, BS - 16), (52, 53, 58), "Asphalt"))
                for k in range(-5, 6):
                    deco.add(part("LotLine", P(bx + k * 12, 0.62, bz - 35), (0.5, 0.05, 22), WHITE, "SmoothPlastic", collide=False, query=False))
                    deco.add(part("LotLine", P(bx + k * 12, 0.62, bz + 35), (0.5, 0.05, 22), WHITE, "SmoothPlastic", collide=False, query=False))
                for k in (-4, -1, 3):
                    car = rnd.choice([(200, 30, 40), (30, 30, 34), (220, 220, 225), (40, 80, 180)])
                    walls.add(part("ParkedCar", P(bx + k * 12 + 6, 2.2, bz - 35), (5, 3, 11), car, "SmoothPlastic", reflect=0.1))
                    deco.add(part("ParkedRoof", P(bx + k * 12 + 6, 4.4, bz - 34), (4.2, 1.6, 5), (20, 25, 35), "Glass", collide=False, query=False))
                zones.append({"x": bx, "z": bz + O[2], "fx": 1, "fz": 0, "hx": 60, "hz": 25})
                deco.add(part("ZoneMark", P(bx, 0.63, bz), (120, 0.05, 50), (255, 120, 20), "Neon", transparency=0.75, collide=False, query=False))
                continue
            if kind == "park":
                deco.add(part("Grass", P(bx, 0.55, bz), (BS - 12, 0.1, BS - 12), (60, 120, 60), "Grass", collide=False, query=False))
                deco.add(part("Fountain", P(bx, 1.5, bz), (24, 2, 24), (170, 170, 175), "Concrete"))
                walls.add(part("FountainWall", P(bx, 2, bz), (26, 4, 26), (160, 160, 165), "Concrete", transparency=1))
                deco.add(part("Water", P(bx, 2.6, bz), (20, 0.2, 20), (60, 140, 200), "Glass", transparency=0.3, collide=False, query=False))
                for _ in range(14):
                    tx, tz = bx + rnd.uniform(-70, 70), bz + rnd.uniform(-70, 70)
                    if abs(tx - bx) < 20 and abs(tz - bz) < 20:
                        continue
                    deco.add(*tree(O, P(tx, 0.5, tz), rnd, 0.8))
                continue
            # Two buildings per block
            split_x = rnd.random() < 0.5
            for half in (-1, 1):
                if split_x:
                    cx, cz, sx, sz = bx + half * BS / 4, bz, BS / 2 - 14, BS - 20
                else:
                    cx, cz, sx, sz = bx, bz + half * BS / 4, BS - 20, BS / 2 - 14
                h = rnd.choice([50, 70, 90, 120, 160, 200, 260])
                col, mat = rnd.choice(palettes)
                walls.add(part("Building", P(cx, h / 2 + 0.5, cz), (sx, h, sz), col, mat, reflect=0.15 if mat == "Glass" else 0.0))
                deco.add(part("RoofTop", P(cx, h + 1.2, cz), (sx - 4, 1.4, sz - 4), (50, 52, 58), "Concrete", collide=False, query=False))
                # Lit windows (bands on all four faces)
                wc = rnd.choice([(255, 220, 160), (200, 230, 255), (255, 240, 200)])
                for y in range(18, int(h) - 6, 20):
                    for (dx, dz, wx, wz) in [(0, sz / 2 + 0.15, sx - 6, 0.3), (0, -sz / 2 - 0.15, sx - 6, 0.3), (sx / 2 + 0.15, 0, 0.3, sz - 6), (-sx / 2 - 0.15, 0, 0.3, sz - 6)]:
                        if rnd.random() < 0.85:
                            deco.add(part("Windows", P(cx + dx, y + 0.5, cz + dz), (wx, 4, wz), wc, "Neon", transparency=0.35, collide=False, query=False, shadow=False))
                # Storefront and a neon sign on the street side
                face_z = 1 if (cz > bz or not split_x and half > 0) else -1
                if split_x:
                    face_z = 1 if rnd.random() < 0.5 else -1
                sz_face = cz + face_z * (sz / 2 + 0.3)
                deco.add(part("Storefront", P(cx, 5.5, sz_face), (sx - 10, 9, 0.4), (30, 40, 55), "Glass", transparency=0.2, collide=False, query=False, reflect=0.2))
                sgn = part("ShopSign", P(cx, 14, sz_face + face_z * 0.4), (min(sx - 14, 40), 5, 0.6), (15, 15, 20), "SmoothPlastic", collide=False, query=False)
                sgn.add(sign_gui(rnd.choice(shops), "Back" if face_z > 0 else "Front", rnd.choice(neon), None, 10))
                deco.add(sgn)
    # Road markings: dashed centre lines and crosswalks
    for xr in road_x:
        for zc in range(int(z0), int(z0 + Z), 24):
            if any(abs(zc - zr) < RW / 2 + 4 for zr in road_z):
                continue
            deco.add(part("Dash", P(xr, 0.06, zc + 6), (0.7, 0.06, 11), YELLOW, "SmoothPlastic", collide=False, query=False))
    for zr in road_z:
        for xc in range(int(x0), int(x0 + X), 24):
            if any(abs(xc - xr) < RW / 2 + 4 for xr in road_x):
                continue
            deco.add(part("Dash", P(xc + 6, 0.06, zr), (11, 0.06, 0.7), YELLOW, "SmoothPlastic", collide=False, query=False))
    for xr in road_x[1:-1]:
        for zr in road_z[1:-1]:
            for k in range(-4, 5):
                deco.add(part("Zebra", P(xr + k * 5.5, 0.06, zr - RW / 2 - 4), (3, 0.06, 7), WHITE, "SmoothPlastic", collide=False, query=False))
                deco.add(part("Zebra", P(xr - RW / 2 - 4, 0.06, zr + k * 5.5), (7, 0.06, 3), WHITE, "SmoothPlastic", collide=False, query=False))
            # Traffic light on one corner
            tl = Node("Model", "TrafficLight")
            bx, bz = xr + RW / 2 + 2, zr + RW / 2 + 2
            tl.add(part("Pole", P(bx, 9, bz), (0.8, 18, 0.8), (40, 40, 44), "Metal"))
            tl.add(part("Arm", P(bx - 9, 17.5, bz), (18, 0.6, 0.6), (40, 40, 44), "Metal"))
            tl.add(part("Box", P(bx - 16, 15.5, bz), (2, 6, 2), (25, 25, 28), "Metal"))
            for k, (nm, cl) in enumerate([("Red", (255, 40, 40)), ("Amber", (255, 170, 20)), ("Green", (40, 255, 90))]):
                tl.add(part(nm, P(bx - 16, 17.4 - k * 1.9, bz - 1.05), (1.3, 1.3, 0.2), cl, "Neon", collide=False, query=False))
            deco.add(tl)
    # Intersection drift zones (four central crossings)
    for xr in road_x[1:3]:
        for zr in road_z[1:3]:
            zones.append({"x": xr, "z": zr + O[2], "fx": 0, "fz": 1, "hx": RW / 2, "hz": RW / 2})
            deco.add(part("ZoneMark", P(xr, 0.07, zr), (RW - 6, 0.05, RW - 6), (255, 120, 20), "Neon", transparency=0.8, collide=False, query=False))
    # Street lights
    k = 0
    for xr in road_x:
        for zc in range(int(z0) + 60, int(z0 + Z) - 40, 200):
            side = 1 if k % 2 else -1
            k += 1
            px, pz = xr + side * (RW / 2 + 3), zc
            lights.add(part("LampPost", P(px, 11, pz), (0.8, 22, 0.8), (50, 52, 58), "Metal"))
            head = part("Lamp", P(px - side * 5, 21.5, pz), (6, 0.8, 2), (255, 220, 170), "Neon", collide=False, query=False)
            head.add(light("PointLight", (255, 215, 160), 45, 1.3))
            lights.add(head)
    for zr in road_z:
        for xc in range(int(x0) + 100, int(x0 + X) - 40, 220):
            side = 1 if k % 2 else -1
            k += 1
            px, pz = xc, zr + side * (RW / 2 + 3)
            lights.add(part("LampPost", P(px, 11, pz), (0.8, 22, 0.8), (50, 52, 58), "Metal"))
            head = part("Lamp", P(px, 21.5, pz - side * 5), (2, 0.8, 6), (255, 220, 170), "Neon", collide=False, query=False)
            head.add(light("PointLight", (255, 215, 160), 45, 1.3))
            lights.add(head)
    # The time-attack loop: the outer ring road, clockwise
    xa, xb, za, zb = road_x[0], road_x[-1], road_z[0], road_z[-1]
    ring = [(xa, za), (xb, za), (xb, zb), (xa, zb)]
    loop = []
    for i in range(4):
        a, b = ring[i], ring[(i + 1) % 4]
        steps = int(math.hypot(b[0] - a[0], b[1] - a[1]) / 12)
        for s in range(steps):
            t = s / steps
            loop.append((a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t + O[2]))
    LT = tangents(loop, True)
    gates = [gate(loop[int(k * len(loop) / 8 + 6) % len(loop)], LT[int(k * len(loop) / 8 + 6) % len(loop)], RW / 2 + 2) for k in range(8)]
    sp = 2
    meta = {
        "spawn": {"x": loop[sp][0], "y": 0, "z": loop[sp][2], "h": heading_of(LT[sp])},
        "gates": gates, "zones": zones, "closed": True,
        "line": [[round(p[0], 1), round(p[2], 1)] for p in loop[::2]],
        "grid": {"x": [round(v, 1) for v in road_x], "z": [round(v + O[2], 1) for v in road_z], "w": RW},
        "length": round(len(loop) * 12),
    }
    return Node("Model", "city").add(ground, walls, deco, lights), meta


# =====================================================================================
def touge():
    O = (5200, 0, 0)
    segs = [("S", 160), ("L", 90, 80), ("S", 120), ("R", 70, 110), ("S", 140), ("L", 38, 165), ("S", 160), ("R", 40, 170), ("S", 220), ("L", 110, 70),
            ("S", 220), ("R", 80, 95), ("S", 120), ("L", 42, 170), ("S", 180), ("R", 45, 160), ("S", 200), ("L", 140, 50), ("S", 160)]
    flat = path_from_segments((0, 0), 0, segs, 6)
    # Arc ranges (for drift zones at the hairpins)
    total = 0
    arcs = []
    for s in segs:
        ln = s[1] if s[0] == "S" else math.radians(s[2]) * s[1]
        if s[0] != "S" and s[2] >= 150:
            arcs.append((total + ln / 2, 1 if s[0] == "L" else -1))
        total += ln
    pts = []
    acc = 0.0
    for i, p in enumerate(flat):
        if i:
            acc += length(sub(p, flat[i - 1]))
        y = 240 - 200 * (acc / total) + 8 * math.sin(acc / 170)
        pts.append(offset(O, (p[0], y, p[2])))
    n = len(pts)
    T = tangents(pts, False)
    W = 34
    rnd = random.Random(21)
    ground, walls, deco, lights = folder("Ground"), folder("Walls"), folder("Deco"), folder("Lights")
    tunnel = (int(n * 0.47), int(n * 0.55))
    for i in range(n - 1):
        a, b = pts[i], pts[i + 1]
        bend = math.acos(max(-1.0, min(1.0, dot(T[i], T[i + 1]))))
        ground.add(seg_part("Road", a, b, W, 1.0, (50, 51, 56), "Asphalt", lift=0.0, extra=0.8 + W * bend))
        l = left_of(T[i])
        for sd in (-1, 1):
            off = mul(l, sd * (W / 2 - 1.2))
            deco.add(seg_part("EdgeLine", add(a, off), add(b, off), 0.6, 0.06, WHITE, "SmoothPlastic", lift=0.03, extra=0.1, collide=False, query=False))
        if (i // 2) % 2 == 0:
            deco.add(seg_part("CentreLine", a, b, 0.6, 0.06, YELLOW, "SmoothPlastic", lift=0.03, extra=0, collide=False, query=False))
        # Earth under the road so it does not float
        if i % 2 == 0 and i + 2 < n:
            deco.add(seg_part("Earth", add(a, (0, -1.2, 0)), add(pts[i + 2], (0, -1.2, 0)), W + 30, 50, (95, 85, 70), "Ground", lift=0, extra=4 + W * bend * 2, collide=False, query=False))
        for sd in (-1, 1):
            off = mul(l, sd * (W / 2 + 0.8))
            ga, gb = add(a, off), add(b, off)
            walls.add(wall_part("RailWall", ga, gb, 4, 1.0, (200, 200, 205), "Metal", transparency=1, query=True))
            if tunnel[0] <= i <= tunnel[1]:
                deco.add(wall_part("TunnelWall", ga, gb, 20, 2.0, (120, 120, 118), "Concrete"))
            else:
                deco.add(seg_part("Rail", add(ga, (0, 2.6, 0)), add(gb, (0, 2.6, 0)), 0.4, 1.1, (205, 208, 212), "Metal", lift=0, extra=0.2, collide=False, query=False, reflect=0.2))
                if i % 3 == 0:
                    deco.add(part("RailPost", add(ga, (0, 1.2, 0)), (0.5, 2.4, 0.5), (150, 150, 155), "Metal", collide=False, query=False))
                if i % 2 == 0 and i + 2 < n:
                    shoulder = add(add(a, mul(l, sd * (W / 2 + 12))), (0, -0.6, 0))
                    shoulder_b = add(add(pts[i + 2], mul(left_of(T[i + 2]), sd * (W / 2 + 12))), (0, -0.6, 0))
                    deco.add(seg_part("Verge", shoulder, shoulder_b, 22, 1, (70, 110, 55), "LeafyGrass", lift=0, extra=3 + 22 * bend * 2, collide=False, query=False))
        if tunnel[0] <= i <= tunnel[1]:
            deco.add(seg_part("TunnelRoof", add(a, (0, 20, 0)), add(b, (0, 20, 0)), W + 6, 2, (110, 110, 108), "Concrete", lift=1, collide=False, query=False))
            if i % 4 == 0:
                strip = seg_part("TunnelLight", add(a, (0, 19.9, 0)), add(b, (0, 19.9, 0)), 3, 0.3, (255, 200, 120), "Neon", lift=0, collide=False, query=False)
                if i % 12 == 0:
                    strip.add(light("PointLight", (255, 190, 110), 40, 1.2))
                lights.add(strip)
        # Trees beyond the rails
        if i % 5 == 0 and not (tunnel[0] - 3 <= i <= tunnel[1] + 3):
            for sd in (-1, 1):
                if rnd.random() < 0.75:
                    p = add(a, mul(l, sd * (W / 2 + 18 + rnd.random() * 40)))
                    deco.add(*tree(O, add(p, (0, -1, 0)), rnd, 1.0 + rnd.random() * 0.5))
    # Mountains around the pass
    for k in range(26):
        i = rnd.randint(0, n - 1)
        p = add(pts[i], mul(left_of(T[i]), (1 if rnd.random() < 0.5 else -1) * rnd.uniform(220, 700)))
        sz = rnd.uniform(240, 700)
        deco.add(part("Mountain", (p[0], p[1] - sz * 0.25, p[2]), (sz, sz * rnd.uniform(0.8, 1.3), sz), (90 + rnd.randint(0, 30), 95 + rnd.randint(0, 30), 90), "Rock",
                      shape="Ball", collide=False, query=False))
        if rnd.random() < 0.4:
            deco.add(part("Snow", (p[0], p[1] + sz * 0.3, p[2]), (sz * 0.45, sz * 0.25, sz * 0.45), (240, 242, 248), "Sand", shape="Ball", collide=False, query=False))
    deco.add(part("Valley", offset(O, (-300, -40, -900)), (2000, 2, 2200), (60, 90, 50), "Grass", collide=False, query=False))
    # Start and finish gantries
    for idx, text in [(8, "HARUNA PASS  START"), (n - 12, "FINISH")]:
        p, t = pts[idx], T[idx]
        l = left_of(t)
        for sd in (-1, 1):
            deco.add(part("GantryPost", look_cf(add(add(p, mul(l, sd * (W / 2 + 3))), (0, 11, 0)), t), (1.6, 22, 1.6), (40, 40, 46), "Metal"))
        b = part("Banner", look_cf(add(p, (0, 20, 0)), t), (W + 8, 4, 1), (20, 20, 26), "SmoothPlastic")
        b.add(sign_gui(text, "Front", WHITE, (200, 20, 40), 8)).add(sign_gui(text, "Back", WHITE, (200, 20, 40), 8))
        deco.add(b)
    zones = []
    acc = 0.0
    cum = [0.0]
    for i in range(1, n):
        cum.append(cum[-1] + length(sub((pts[i][0], 0, pts[i][2]), (pts[i - 1][0], 0, pts[i - 1][2]))))
    for s_mid, turn in arcs:
        i = min(range(n), key=lambda k: abs(cum[k] - s_mid))
        outer = -turn
        z = zone(pts[i], T[i], outer * (W / 2 - 6), 6, 22)
        zones.append(z)
        deco.add(part("ZoneMark", look_cf((z["x"], pts[i][1] + 0.08, z["z"]), T[i]), (12, 0.06, 44), (255, 120, 20), "Neon", transparency=0.65, collide=False, query=False))
    gates = [gate(pts[i], T[i], W / 2 + 4) for i in range(60, n - 14, 70)]
    gates.append(gate(pts[n - 12], T[n - 12], W / 2 + 4))
    sp = 2
    meta = {
        "spawn": {"x": pts[sp][0], "y": pts[sp][1], "z": pts[sp][2], "h": heading_of(T[sp])},
        "gates": gates, "zones": zones, "closed": False,
        "line": [[round(p[0], 1), round(p[2], 1)] for p in pts[::3]],
        "path": [[round(p[0], 1), round(p[1], 1), round(p[2], 1)] for p in pts],
        "length": round(cum[-1]),
    }
    return Node("Model", "touge").add(ground, walls, deco, lights), meta


# =====================================================================================
def garage():
    O = (-2600, 0, 0)
    P = lambda x, y, z: offset(O, (x, y, z))
    g = Node("Model", "Garage")
    g.add(part("Floor", P(0, -0.5, 0), (170, 1, 120), (14, 14, 18), "SmoothPlastic", reflect=0.35))
    g.add(part("Ceiling", P(0, 40.5, 0), (170, 1, 120), (20, 20, 24), "SmoothPlastic"))
    for (x, z, sx, sz) in [(0, -60, 170, 1), (0, 60, 170, 1), (-85, 0, 1, 120), (85, 0, 1, 120)]:
        g.add(part("Wall", P(x, 20, z), (sx, 40, sz), (32, 33, 38), "SmoothPlastic", reflect=0.05))
    for z in (-59.3, 59.3):
        for y in (4, 36):
            g.add(part("Trim", P(0, y, z), (168, 0.4, 0.3), (255, 40, 70), "Neon", collide=False, query=False))
    for x in range(-60, 61, 30):
        g.add(part("CeilingStrip", P(x, 40, 0), (2, 0.3, 100), (235, 240, 255), "Neon", collide=False, query=False))
    g.add(part("Turntable", P(0, 0.4, 0), (60, 0.8, 60), (40, 40, 46), "Metal", reflect=0.2))
    g.add(part("TurntableRing", P(0, 0.42, 0), (64, 0.7, 64), (255, 40, 70), "Neon", collide=False, query=False))
    for (x, z) in [(-40, -35), (40, -35), (-40, 35), (40, 35)]:
        lamp = part("Spot", P(x, 39, z), (3, 1, 3), (255, 255, 255), "Neon", collide=False, query=False)
        lamp.add(light("SpotLight", (255, 250, 245), 90, 2.5, angle=55, face="Bottom", shadows=True))
        g.add(lamp)
    logo = part("Logo", P(0, 24, -59.2), (90, 14, 0.4), (20, 20, 24), "SmoothPlastic")
    logo.add(sign_gui("SLIPSTREAM GARAGE", "Back", (255, 255, 255), None, 10))
    g.add(logo)
    for x in (-70, 70):
        g.add(part("Cabinet", P(x, 5, -50), (12, 10, 6), (200, 25, 40), "Metal", reflect=0.2))
        for k in range(4):
            g.add(part("TyreStack", P(x, 1.5 + k * 2.2, 45), (5, 2, 5), (20, 20, 22), "SmoothPlastic"))
    meta = {"turntable": {"x": O[0], "y": 0.8, "z": O[2]}}
    return g, meta
