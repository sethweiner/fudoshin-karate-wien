#!/usr/bin/env python3
"""
Keeps the site on its own design system. build.py runs this first and stops
when a component sets its own type size or spacing instead of using a token.

Allowed: var(--…), 0, auto, em on glyphs, vw/vh between two tokens in clamp(),
and a line marked /* optical */ for pixel corrections on drawn icons.
"""
import re
from pathlib import Path

ROOT = Path(__file__).parent
FILES = ["index_template.html", "js/i18n.js", "css/design.css"]
# Values css/design.css still sets by hand (fluid sizes, icon nudges). The number may only go down
KNOWN = {"css/design.css": 48}
TYPE = r"font|font-size|line-height|letter-spacing|font-family|font-weight"
SPACE = r"(?:margin|padding)(?:-[a-z]+)*|(?:row-|column-)?gap"
DECL = re.compile(rf"(?<![\w-])({TYPE}|{SPACE})\s*:\s*([^;}}\"']+)")


def bad(prop, value):
    v = re.sub(r"var\(--[\w-]+\)", "", value).replace("!important", "")
    if re.fullmatch(SPACE, prop):
        if "clamp(" in v:
            v = re.sub(r"[\d.]+v[wh]", "", v)
        return re.search(r"\d*\.?\d+(?:px|r?em|vw|vh|%|pt)", v)
    if prop == "font-size" and re.fullmatch(r"\s*[\d.]+em\s*", v):
        return None
    return re.sub(r"\b(?:inherit|0)\b", "", v).strip()


def problems():
    out = []
    for name in FILES:
        text = (ROOT / name).read_text(encoding="utf-8")
        text = re.sub(r"/\*(?!\s*optical).*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), text, flags=re.S)
        spans = [(m.start(1), m.end(1)) for m in re.finditer(r"<style>(.*?)</style>", text, re.S)]
        if name.endswith(".css"):
            spans = [(0, len(text))]
        spans += [(m.start(1), m.end(1)) for m in re.finditer(r'style="([^"]*)"', text)]
        lines = text.split("\n")
        for a, b in spans:
            for m in DECL.finditer(text[a:b]):
                n = text.count("\n", 0, a + m.start())
                if "optical" not in lines[n] and bad(m[1], m[2]):
                    out.append(f"{name}:{n + 1}  {m[1]}: {m[2].strip()}")
    return out


def check():
    found = problems()
    for name, limit in KNOWN.items():
        own = [f for f in found if f.startswith(name + ":")]
        if len(own) <= limit:
            found = [f for f in found if f not in own]
            print(f"  {name}: {len(own)} values still set by hand (at most {limit})")
    if found:
        raise SystemExit("✗ Not on the design system, use a --type, --track or --space token:\n  " + "\n  ".join(found))
    print("✓ Design system: every other size and spacing uses a token")


if __name__ == "__main__":
    check()
