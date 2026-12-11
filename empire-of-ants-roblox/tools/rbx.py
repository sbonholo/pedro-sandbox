"""Small helpers to write a Roblox place file (.rbxlx) from Python."""
import math
import uuid
from xml.sax.saxutils import escape

MAT = {"Plastic": 256, "SmoothPlastic": 272, "Neon": 288, "Wood": 512, "WoodPlanks": 528, "Marble": 784, "Basalt": 788, "Slate": 800,
       "Concrete": 816, "Granite": 832, "Pavement": 836, "Brick": 848, "Pebble": 864, "Cobblestone": 880, "Rock": 896, "Sandstone": 912,
       "CorrodedMetal": 1040, "DiamondPlate": 1056, "Foil": 1072, "Metal": 1088, "Grass": 1280, "LeafyGrass": 1284, "Sand": 1296,
       "Fabric": 1312, "Ground": 1360, "Asphalt": 1376, "Glass": 1568, "ForceField": 1584}
SHAPE = {"Ball": 0, "Block": 1, "Cylinder": 2}
FACE = {"Right": 0, "Top": 1, "Back": 2, "Left": 3, "Bottom": 4, "Front": 5}


class Node:
    def __init__(self, cls, name, props=None, children=None):
        self.cls, self.name, self.props, self.children = cls, name, props or [], children or []
        self.ref = "RBX" + uuid.uuid4().hex.upper()

    def add(self, *kids):
        self.children.extend(k for k in kids if k is not None)
        return self

    def xml(self):
        p = f'<string name="Name">{escape(self.name)}</string>' + "".join(self.props)
        return f'<Item class="{self.cls}" referent="{self.ref}"><Properties>{p}</Properties>' + "".join(c.xml() for c in self.children) + "</Item>"

    def count(self):
        return 1 + sum(c.count() for c in self.children)


def p_bool(n, v): return f'<bool name="{n}">{"true" if v else "false"}</bool>'
def p_float(n, v): return f'<float name="{n}">{v:.4f}</float>' if isinstance(v, float) else f'<float name="{n}">{v}</float>'
def p_int(n, v): return f'<int name="{n}">{v}</int>'
def p_str(n, v): return f'<string name="{n}">{escape(v)}</string>'
def p_token(n, v): return f'<token name="{n}">{v}</token>'
def p_v3(n, v): return f'<Vector3 name="{n}"><X>{v[0]:.3f}</X><Y>{v[1]:.3f}</Y><Z>{v[2]:.3f}</Z></Vector3>'
def p_color3(n, c): return f'<Color3 name="{n}"><R>{c[0] / 255:.4f}</R><G>{c[1] / 255:.4f}</G><B>{c[2] / 255:.4f}</B></Color3>'
def p_udim2(n, xs, xo, ys, yo): return f'<UDim2 name="{n}"><XS>{xs}</XS><XO>{xo}</XO><YS>{ys}</YS><YO>{yo}</YO></UDim2>'
def p_c3u8(c): return f'<Color3uint8 name="Color3uint8">{0xFF000000 | (int(c[0]) << 16) | (int(c[1]) << 8) | int(c[2])}</Color3uint8>'


# ---------- vector maths ----------
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def length(a): return math.sqrt(dot(a, a))
def unit(a):
    l = length(a)
    return (a[0] / l, a[1] / l, a[2] / l) if l > 1e-9 else (0, 0, 0)


UP = (0, 1, 0)


def basis_cf(pos, right, up, back):
    m = (f"<R00>{right[0]:.6f}</R00><R01>{up[0]:.6f}</R01><R02>{back[0]:.6f}</R02>"
         f"<R10>{right[1]:.6f}</R10><R11>{up[1]:.6f}</R11><R12>{back[1]:.6f}</R12>"
         f"<R20>{right[2]:.6f}</R20><R21>{up[2]:.6f}</R21><R22>{back[2]:.6f}</R22>")
    return f'<CoordinateFrame name="CFrame"><X>{pos[0]:.3f}</X><Y>{pos[1]:.3f}</Y><Z>{pos[2]:.3f}</Z>{m}</CoordinateFrame>'


def look_cf(pos, fwd, up_hint=UP):
    """A CFrame at pos whose -Z (look) points along fwd."""
    f = unit(fwd)
    r = unit(cross(f, up_hint))
    if length(r) < 1e-6:
        r = (1, 0, 0)
    u = unit(cross(r, f))
    return basis_cf(pos, r, u, mul(f, -1))


def yaw_cf(pos, yaw):
    """Rotation about Y by yaw radians (like CFrame.Angles(0, yaw, 0))."""
    c, s = math.cos(yaw), math.sin(yaw)
    return basis_cf(pos, (c, 0, -s), (0, 1, 0), (s, 0, c))


def part(name, cf, size, color=(163, 162, 165), mat="SmoothPlastic", cls="Part", collide=True, transparency=0.0, shape=None,
         query=True, shadow=True, reflect=0.0):
    """cf: an XML CFrame string from basis_cf/look_cf/yaw_cf, or a position tuple."""
    if isinstance(cf, tuple):
        cf = basis_cf(cf, (1, 0, 0), (0, 1, 0), (0, 0, 1))
    props = [cf, p_v3("size", size), p_c3u8(color), p_token("Material", MAT[mat]), p_bool("Anchored", True), p_bool("CanCollide", collide),
             p_float("Transparency", float(transparency)), p_token("TopSurface", 0), p_token("BottomSurface", 0), p_bool("CanQuery", query),
             p_bool("CanTouch", False), p_bool("CastShadow", shadow), p_float("Reflectance", float(reflect))]
    if shape:
        props.append(p_token("shape", SHAPE[shape]))
    return Node(cls, name, props)


def light(cls, color, rng, bright, angle=None, face=None, shadows=False):
    props = [p_color3("Color", color), p_float("Range", float(rng)), p_float("Brightness", float(bright)), p_bool("Shadows", shadows)]
    if angle is not None:
        props.append(p_float("Angle", float(angle)))
    if face is not None:
        props.append(p_token("Face", FACE[face]))
    return Node(cls, cls, props)


def label(text, color=(255, 255, 255), bg=None, font_bold=True):
    props = [p_udim2("Size", 1, 0, 1, 0), p_str("Text", text), p_bool("TextScaled", True), p_color3("TextColor3", color)]
    if bg:
        props += [p_color3("BackgroundColor3", bg), p_float("BackgroundTransparency", 0.0)]
    else:
        props.append(p_float("BackgroundTransparency", 1.0))
    return Node("TextLabel", "Label", props)


def sign_gui(text, face="Back", color=(255, 255, 255), bg=None, ppm=20, light_influence=0.0):
    return Node("SurfaceGui", "SurfaceGui", [p_token("Face", FACE[face]), p_float("PixelsPerStud", float(ppm)), p_token("SizingMode", 1),
                                            p_float("LightInfluence", float(light_influence)), p_float("Brightness", 2.0)], [label(text, color, bg)])


def folder(name, *kids):
    return Node("Folder", name).add(*kids)


# ---------- curves ----------
def catmull_closed(points, step):
    """Closed Catmull-Rom (centripetal-ish uniform) through points, resampled every `step` studs. points: (x, y, z)."""
    n = len(points)
    dense = []
    for i in range(n):
        p0, p1, p2, p3 = points[i - 1], points[i], points[(i + 1) % n], points[(i + 2) % n]
        for k in range(40):
            t = k / 40
            t2, t3 = t * t, t * t * t
            dense.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
                                      (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(3)))
    return resample(dense + [dense[0]], step, closed=True)


def resample(dense, step, closed=False):
    out = [dense[0]]
    acc = 0.0
    for i in range(1, len(dense)):
        a, b = dense[i - 1], dense[i]
        seg = length(sub(b, a))
        while acc + seg >= step:
            t = (step - acc) / seg
            p = add(a, mul(sub(b, a), t))
            out.append(p)
            a = p
            seg = length(sub(b, a))
            acc = 0.0
        acc += seg
    if closed and length(sub(out[-1], out[0])) < step * 0.5:
        out.pop()
    return out


def path_from_segments(start, heading, segs, step=2.0):
    """Builds a flat path from straights ('S', length) and arcs ('L'/'R', radius, degrees). heading: radians, 0 = -Z."""
    x, z = start
    h = heading
    pts = [(x, 0, z)]
    for s in segs:
        if s[0] == "S":
            n = max(1, int(s[1] / step))
            for _ in range(n):
                x += -math.sin(h) * step
                z += -math.cos(h) * step
                pts.append((x, 0, z))
        else:
            r, deg = s[1], s[2]
            turn = math.radians(deg) * (1 if s[0] == "L" else -1)
            arc = abs(turn) * r
            n = max(1, int(arc / step))
            dh = turn / n
            for _ in range(n):
                h += dh / 2
                x += -math.sin(h) * (arc / n)
                z += -math.cos(h) * (arc / n)
                h += dh / 2
                pts.append((x, 0, z))
    return pts
