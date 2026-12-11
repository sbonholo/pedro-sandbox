"""Quick structure check for the Luau files (no Luau runtime needed).

Checks: every block has its `end`, brackets match, no stray `until`,
and lists names that are read but never defined (likely typos).
Usage: python3 tools/check_lua.py src/**/*.lua
"""
import re
import sys

KEYWORDS = {"and", "break", "do", "else", "elseif", "end", "false", "for", "function", "if", "in", "local", "nil", "not", "or",
            "repeat", "return", "then", "true", "until", "while", "continue", "type", "export"}
GLOBALS = {"game", "workspace", "script", "Instance", "Vector3", "Vector2", "CFrame", "Color3", "UDim", "UDim2", "Enum", "Random",
           "math", "string", "table", "task", "os", "pairs", "ipairs", "print", "warn", "error", "pcall", "xpcall", "require",
           "tostring", "tonumber", "type", "typeof", "setmetatable", "getmetatable", "select", "next", "unpack", "ColorSequence",
           "NumberSequence", "NumberRange", "TweenInfo", "RaycastParams", "OverlapParams", "Ray", "PhysicalProperties", "Vector3int16", "Rect", "Font", "DateTime", "NumberSequenceKeypoint", "ColorSequenceKeypoint", "rawget", "rawset", "assert", "self", "utf8", "bit32", "buffer", "debug", "Region3", "Content",
           # type names used in casts and annotations
           "Part", "MeshPart", "BasePart", "Model", "Folder", "RemoteEvent", "Humanoid", "Attachment", "Terrain", "Player", "PointLight",
           "InputAction", "GuiButton", "ScreenGui", "Motor6D"}


def tokens(src):
    i, line, n = 0, 1, len(src)
    while i < n:
        c = src[i]
        if c == "\n":
            line += 1
            i += 1
        elif c in " \t\r":
            i += 1
        elif src.startswith("--", i):
            m = re.match(r"--\[(=*)\[", src[i:])
            if m:
                close = "]" + m.group(1) + "]"
                j = src.find(close, i)
                line += src[i:j].count("\n")
                i = j + len(close)
            else:
                j = src.find("\n", i)
                i = n if j < 0 else j
        elif c in "\"'":
            j = i + 1
            while src[j] != c:
                if src[j] == "\\":
                    j += 1
                if src[j] == "\n":
                    raise SyntaxError(f"line {line}: string not closed")
                j += 1
            yield ("str", src[i:j + 1], line)
            i = j + 1
        elif c == "`":
            j = src.find("`", i + 1)
            yield ("str", src[i:j + 1], line)
            i = j + 1
        elif c == "[" and re.match(r"\[(=*)\[", src[i:]):
            m = re.match(r"\[(=*)\[", src[i:])
            close = "]" + m.group(1) + "]"
            j = src.find(close, i)
            line += src[i:j].count("\n")
            yield ("str", "", line)
            i = j + len(close)
        elif c.isalpha() or c == "_":
            m = re.match(r"[A-Za-z_][A-Za-z0-9_]*", src[i:])
            w = m.group(0)
            yield ("kw" if w in KEYWORDS else "name", w, line)
            i += len(w)
        elif c.isdigit():
            m = re.match(r"0x[0-9a-fA-F_]+|\d[\d_]*(\.\d*)?([eE][+-]?\d+)?", src[i:])
            yield ("num", m.group(0), line)
            i += len(m.group(0))
        else:
            for op in ("...", "..=", "==", "~=", "<=", ">=", "+=", "-=", "*=", "/=", "..", "::", "//"):
                if src.startswith(op, i):
                    yield ("op", op, line)
                    i += len(op)
                    break
            else:
                yield ("op", c, line)
                i += 1


def check(path):
    src = open(path, encoding="utf-8").read()
    problems = []
    stack = []
    expect_do = 0
    brackets = []
    toks = list(tokens(src))
    defined = set(GLOBALS)
    used = []
    for k, (kind, v, line) in enumerate(toks):
        prev = toks[k - 1] if k else ("", "", 0)
        if kind == "kw":
            if v in ("function", "if", "repeat"):
                stack.append((v, line))
            elif v in ("for", "while"):
                stack.append((v, line))
                expect_do += 1
            elif v == "do":
                if expect_do:
                    expect_do -= 1
                else:
                    stack.append(("do", line))
            elif v == "end":
                if not stack:
                    problems.append(f"line {line}: extra 'end'")
                else:
                    top = stack.pop()
                    if top[0] == "repeat":
                        problems.append(f"line {line}: 'end' closes a 'repeat' from line {top[1]}")
            elif v == "until":
                if not stack or stack[-1][0] != "repeat":
                    problems.append(f"line {line}: 'until' without 'repeat'")
                else:
                    stack.pop()
        elif kind == "op" and v in "([{":
            brackets.append((v, line))
        elif kind == "op" and v in ")]}":
            want = {")": "(", "]": "[", "}": "{"}[v]
            if not brackets or brackets[-1][0] != want:
                problems.append(f"line {line}: '{v}' does not match")
            else:
                brackets.pop()
        elif kind == "name":
            if prev[1] in (".", ":"):
                continue  # a field
            nxt = toks[k + 1][1] if k + 1 < len(toks) else ""
            if nxt == "=" and prev[1] in ("{", ",", ";"):
                continue  # a table key (or a multiple assignment, checked below)
            used.append((v, line))
    # Definitions: local names, for names, function names and parameters, global assignments.
    for k, (kind, v, line) in enumerate(toks):
        if v in ("local", "for"):
            j = k + 1
            if toks[j][1] == "function":
                j += 1
            while toks[j][0] == "name":
                defined.add(toks[j][1])
                if toks[j + 1][1] == ",":
                    j += 2
                else:
                    break
        elif v == "function":
            j = k + 1
            if toks[j][0] == "name" and toks[j + 1][1] not in (".", ":"):
                defined.add(toks[j][1])
            while toks[j][1] != "(":
                j += 1
            j += 1
            while toks[j][1] != ")":
                if toks[j][0] == "name":
                    defined.add(toks[j][1])
                j += 1
        elif kind == "name" and k + 1 < len(toks) and toks[k + 1][1] == "=" and toks[k - 1][1] not in (".", ":", "{", ","):
            defined.add(v)
    for v, line in stack:
        problems.append(f"line {line}: '{v}' is never closed with 'end'")
    for v, line in brackets:
        problems.append(f"line {line}: '{v}' is never closed")
    unknown = sorted({(v, l) for v, l in used if v not in defined}, key=lambda x: x[1])
    for v, l in unknown:
        problems.append(f"line {l}: '{v}' is used but never defined")
    return problems


if __name__ == "__main__":
    bad = 0
    for p in sys.argv[1:]:
        probs = check(p)
        print(("OK   " if not probs else "FAIL ") + p)
        for q in probs:
            print("     " + q)
        bad += len(probs)
    sys.exit(1 if bad else 0)
