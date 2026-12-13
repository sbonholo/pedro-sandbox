"""Builds dist/EmpireOfAnts.rbxlx: every script plus place settings.
The backyard world (terrain, grass, landmarks), the queen rig and the input
actions are built by the server the first time the place runs.
Usage: python3 tools/make_place.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rbx import *  # noqa

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "dist", "EmpireOfAnts.rbxlx")


def read(rel):
    with open(os.path.join(SRC, rel), encoding="utf-8") as f:
        s = f.read()
    assert "]]>" not in s, rel
    return s


def script(cls, name, source):
    return Node(cls, name, [f'<ProtectedString name="Source"><![CDATA[{source}]]></ProtectedString>'])


shared = Node("Folder", "Empire").add(*[script("ModuleScript", n, read(f"shared/{n}.lua")) for n in ("Config", "Net", "AntRig", "Forest", "Store")])
client = Node("Folder", "EmpireClient").add(*[script("ModuleScript", n, read(f"client/{n}.lua")) for n in
                                              ("CameraController", "Animator", "AntRenderer", "Effects", "Controls", "UI", "Settings", "StoreUI")])
server = Node("Folder", "EmpireServer").add(
    script("Script", "Main", read("server/Main.server.lua")),
    *[script("ModuleScript", n, read(f"server/{n}.lua")) for n in ("Soil", "WorldGen", "Colony", "Digging", "Food", "Ants", "Raiders", "Critters", "Rivals", "Flight", "Builder", "Mound", "Enemies", "Data", "Shop", "Weather", "Discoveries", "Tutorial", "ForestGen", "Regions")])

services = [
    Node("Workspace", "Workspace", [p_bool("StreamingEnabled", True), p_float("StreamingTargetRadius", 900.0),
                                    p_float("StreamingMinRadius", 256.0)]).add(Node("Folder", "World"), Node("Folder", "Colonies")),
    Node("Lighting", "Lighting", [p_token("Technology", 4), p_float("ClockTime", 14.2), p_float("Brightness", 3.0), p_bool("GlobalShadows", True),
                                  p_color3("Ambient", (58, 50, 42)), p_color3("OutdoorAmbient", (120, 116, 108)),
                                  p_float("EnvironmentDiffuseScale", 1.0), p_float("EnvironmentSpecularScale", 0.6)]),
    Node("Players", "Players", [p_bool("CharacterAutoLoads", False)]),
    Node("ReplicatedStorage", "ReplicatedStorage").add(shared, client),
    Node("ServerScriptService", "ServerScriptService").add(server),
    Node("ServerStorage", "ServerStorage").add(Node("Folder", "Templates")),
    Node("StarterPlayer", "StarterPlayer", [p_bool("EnableMouseLockOption", False)]).add(
        Node("StarterPlayerScripts", "StarterPlayerScripts").add(script("LocalScript", "EmpireClient", read("client/EmpireClient.client.lua"))),
        Node("StarterCharacterScripts", "StarterCharacterScripts").add(
            script("LocalScript", "Animate", "-- intentionally empty: Empire of Ants animates its own ant rigs\n"))),
]
xml = ('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" '
       'xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">' + "".join(s.xml() for s in services) + "</roblox>")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(xml)
print("wrote", OUT, round(len(xml) / 1e3, 1), "KB")
