"""Builds ZeroGravityRacing.rbxlx (a Roblox place file) from the scripts in src/.

Open the file in Roblox Studio, press Play to test, then File > Publish to Roblox.
Usage: python3 tools/make_place.py
"""
import os
import uuid
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "dist", "ZeroGravityRacing.rbxlx")


def ref():
    return "RBX" + uuid.uuid4().hex.upper()


def read(rel):
    with open(os.path.join(SRC, rel), encoding="utf-8") as f:
        s = f.read()
    assert "]]>" not in s, rel
    return s


def script(cls, name, rel):
    return (f'<Item class="{cls}" referent="{ref()}"><Properties>'
            f'<string name="Name">{escape(name)}</string>'
            f'<ProtectedString name="Source"><![CDATA[{read(rel)}]]></ProtectedString>'
            f'</Properties></Item>')


def item(cls, name, children="", props=""):
    return (f'<Item class="{cls}" referent="{ref()}"><Properties><string name="Name">{escape(name)}</string>{props}</Properties>'
            f'{children}</Item>')


modules = "".join(script("ModuleScript", n, rel) for n, rel in [
    ("Util", "shared/Util.lua"), ("Tracks", "shared/Tracks.lua"), ("TrackData", "shared/TrackData.lua"),
    ("Sim", "shared/Sim.lua"), ("World", "client/World.lua"), ("Ships", "client/Ships.lua"),
    ("Coach", "client/Coach.lua"),
])

place = ('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" '
         'xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">'
         + item("Workspace", "Workspace")
         + item("Lighting", "Lighting", props='<float name="ClockTime">0</float><bool name="GlobalShadows">false</bool>')
         + item("Players", "Players", props='<bool name="CharacterAutoLoads">false</bool>')
         + item("ReplicatedStorage", "ReplicatedStorage", item("Folder", "ZG", modules))
         + item("ServerScriptService", "ServerScriptService", script("Script", "ZeroGravityServer", "server/Server.server.lua"))
         + item("StarterPlayer", "StarterPlayer",
                item("StarterPlayerScripts", "StarterPlayerScripts", script("LocalScript", "ZeroGravityClient", "client/Client.client.lua")),
                props='<bool name="EnableMouseLockOption">false</bool>')
         + '</roblox>')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(place)
print("wrote", OUT, len(place), "bytes")
