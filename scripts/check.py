"""Offline consistency checks. Never opens a serial port."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
app = (ROOT / "controller/EyeGaze.cs").read_text(encoding="utf-8-sig")
sketch = (ROOT / "firmware/EyeGaze/EyeGaze.ino").read_text(encoding="utf-8-sig")


def require(condition, reason):
    if not condition:
        raise SystemExit(reason)


def matrix(source, start):
    data = source.split(start, 1)[1].split(";", 1)[0]
    return [int(x) for x in re.findall(r"\d+", data)]


require(all("GAZE6 READY" in src for src in (app, sketch)), "Handshake mismatch")
require("Serial.begin(115200)" in sketch and "ports.Text,115200" in app,
        "Serial speed mismatch")
require(matrix(sketch, "channel[COUNT] =") == [0, 5, 3, 4, 1, 2],
        "Wiring changed. Review the channel map.")
rows = matrix(sketch, "const Limits defaults=")
require(len(rows) == 18 and rows == matrix(app, "int[,] limits="),
        "Controller and firmware defaults differ")
for ch in range(6):
    a, b, c = rows[3*ch:3*ch+3]
    if ch in (0, 5):
        valid = 700 <= a <= b-30 and 1200 <= b <= 1800 and b+30 <= c <= 2300
    else:
        valid = (b == 0 and 1000 <= min(a, c) and max(a, c) <= 2000
                 and (c-a if ch in (1, 4) else a-c) >= 30)
    require(valid, f"Invalid limits for channel {ch}")
for f in [*ROOT.glob("*.md"), *(ROOT/"docs").glob("*.md")]:
    for dest in re.findall(r"\]\(([^)]+)\)", f.read_text(encoding="utf-8-sig")):
        if "://" not in dest and not dest.startswith("#"):
            require((f.parent / dest.split("#")[0]).is_file(), f"{f.name}: {dest}")
print("OK: handshake, baud rate, channel map, six default ranges, document links")
