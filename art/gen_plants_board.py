"""Static canvas board: every plant's numbers and life cycle, plus full plots at real garden scale."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__))
SHEET, BUG, BED = "/_blob/bafd5fefbfe0c4c07824f27082b31190", "/_blob/cc54bf9c842f20b3846440ceeddbd947", "/_blob/5105341ec5f06d2673a2c1d4460211ed"
INK, INK2, CR = "#5A3A57", "#765473", "#FFFBF6"
R4 = f"0 -4px 0 0 {INK}, 0 4px 0 0 {INK}, -4px 0 0 0 {INK}, 4px 0 0 0 {INK}"
PLANTS = [  # name, tag, packet, sell, time
    ("Strawberry", "Open from start", "30", "17", "1 min"), ("Rose", "Open from start", "60", "33", "3 min"),
    ("Tomato", "Unlock · 200", "90", "50", "10 min"), ("Onion", "Unlock · 400", "120", "67", "20 min"),
    ("Blueberry", "Unlock · 800", "180", "100", "45 min"), ("Grapes", "Unlock · 1,500", "270", "150", "1 h 30"),
    ("Apple", "Unlock · 2,500", "400", "222", "2 h 30"), ("Sunflower", "Unlock · 4,000", "600", "333", "4 h"),
    ("Golden rose", "Day 7 gift only", "free", "150", "30 min"), ("Rainbow tulip", "Day 7 gift only", "free", "200", "1 h"),
    ("Moon daisy", "Day 7 gift only", "free", "350", "4 h")]
GL = {"0": ["###", "#.#", "#.#", "#.#", "###"], "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["###", "..#", "###", "#..", "###"],
      "3": ["###", "..#", ".##", "..#", "###"], "4": ["#.#", "#.#", "###", "..#", "..#"], "5": ["###", "#..", "###", "..#", "###"],
      "6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", "..#", ".#.", ".#."], "8": ["###", "#.#", "###", "#.#", "###"],
      "9": ["###", "#.#", "###", "..#", "###"], "+": ["...", ".#.", "###", ".#.", "..."], "-": ["...", "...", "###", "...", "..."],
      "×": ["...", "#.#", ".#.", "#.#", "..."], "m": [".....", "####.", "#.#.#", "#.#.#", "#.#.#"], "h": ["#..", "#..", "###", "#.#", "#.#"]}
def pnum(v, z=2):   # same pixel digits as the game
    x, d = 0, ""
    for ch in str(v):
        g = GL.get(ch)
        if not g: x += 1; continue
        for r in range(5):
            for c, b in enumerate(g[r]):
                if b == "#": d += f"M{x + c} {r}h1v1h-1z"
        x += len(g[0]) + 1
    w = max(1, x - 1)
    return f'<svg role="img" aria-label="{v}" width="{w * z}" height="{5 * z}" viewBox="0 0 {w} 5" shape-rendering="crispEdges" style="flex: none;"><path fill="currentColor" d="{d}"></path></svg>'
PT = {"1 min": "1m", "3 min": "3m", "10 min": "10m", "20 min": "20m", "45 min": "45m", "1 h 30": "1h30", "2 h 30": "2h30", "4 h": "4h", "30 min": "30m", "1 h": "1h"}
STAGES = ["Seeds", "Sprout", "Growing", "Ready", "Thirsty", "Bugs"]
Z = 3                       # sheet zoom on the board (the garden itself uses 2)
FW, FH = 24 * Z, 32 * Z
COIN = '<svg width="16" height="16" viewBox="0 0 7 7" aria-hidden="true" shape-rendering="crispEdges" style="flex: none;"><path fill="#C4873E" d="M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM0 2h1v3H0zM6 2h1v3H6zM1 5h1v1H1zM5 5h1v1H5zM2 6h3v1H2z"></path><path fill="#FFDA87" d="M2 1h3v1H2zM1 2h5v3H1zM2 5h3v1H2z"></path></svg>'
LEFT, TOP0, ROWH, INFOW = 40, 150, FH + 16, 236
rows = []
for r, (name, tag, pack, sell, t) in enumerate(PLANTS):
    y = TOP0 + r * ROWH
    special = "gift" in tag
    tagbg = "#FFE7A8" if special else ("#D6F0C6" if "Open" in tag else "#EDE2F7")
    rows.append(f'''<div style="position: absolute; left: {LEFT}px; top: {y + 8}px; width: {INFOW}px; display: flex; flex-direction: column; gap: 6px;">
<div style="display: flex; align-items: center; gap: 8px;"><span style="font-size: 20px; line-height: 24px; font-weight: 700;">{name}</span></div>
<span style="align-self: flex-start; display: flex; align-items: center; gap: 4px; padding: 2px 6px; background: {tagbg}; box-shadow: 0 -2px 0 0 {INK}, 0 2px 0 0 {INK}, -2px 0 0 0 {INK}, 2px 0 0 0 {INK}; font-size: 12px; line-height: 16px; font-weight: 700;">{tag.split(" · ")[0]}{(" " + pnum(tag.split(" · ")[1].replace(",", ""))) if " · " in tag else ""}</span>
<span style="display: flex; align-items: center; gap: 4px; font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">Packet {(COIN + pnum(pack)) if pack != "free" else "free"} · Sells {COIN}{pnum(sell)} each · {pnum(PT[t])}</span>
</div>''')
    for c in range(6):
        x = LEFT + INFOW + c * (FW + 16)
        bugs = ""
        if c == 5:
            bugs = (f'<div class="lk-leg" style="position: absolute; left: 14px; top: 44px; width: 36px; height: 36px; background: url({BUG}) 0 0 / 72px 36px no-repeat; image-rendering: pixelated;"></div>'
                    f'<div class="lk-leg" style="position: absolute; left: 40px; top: 18px; width: 36px; height: 36px; background: url({BUG}) 0 0 / 72px 36px no-repeat; image-rendering: pixelated; animation-delay: .18s;"></div>')
        if c == 4 or c == 5:
            badge_icon = "/_blob/e4dcdf86d23adc54898cee8645544cea" if c == 4 else "/_blob/6b37ef638d2b2955094be11a7f7144e7"
            bugs += f'<span style="position: absolute; right: 4px; top: 4px; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; background: {CR}; box-shadow: 0 -2px 0 0 {INK}, 0 2px 0 0 {INK}, -2px 0 0 0 {INK}, 2px 0 0 0 {INK};"><img src="{badge_icon}" alt="" style="width: {12 if c == 4 else 16}px; height: {14 if c == 4 else 16}px; image-rendering: pixelated;"></span>'
        rows.append(f'''<div role="img" aria-label="{name}, {STAGES[c].lower()}" style="position: absolute; left: {x}px; top: {y}px; width: {FW}px; height: {FH}px; background: #E7C3A3; box-shadow: inset 0 -6px 0 0 #D9AE8C;"><div style="position: absolute; inset: 0; background: url({SHEET}) {-c * FW}px {-r * FH}px / {6 * FW}px {11 * FH}px no-repeat; image-rendering: pixelated;"></div>{bugs}</div>''')
heads = "".join(f'<span style="position: absolute; left: {LEFT + INFOW + c * (FW + 16)}px; top: 116px; width: {FW}px; text-align: center; font-size: 12px; line-height: 16px; font-weight: 700; color: {INK2};">{s}</span>' for c, s in enumerate(STAGES))
# full plots at true garden scale (2 screen px per art px): sprites anchored on each spot, back rows first so front rows overlap
GY = TOP0 + 11 * ROWH + 72
plots = []
for i, (r, label) in enumerate(((0, "Strawberries"), (2, "Tomatoes"), (3, "Onions"), (5, "Grapes"), (6, "Apples"), (7, "Sunflowers"))):
    px, py = LEFT + 20 + i * 168, GY + 60
    cells = ""
    for k in range(9):
        cx, cy = px + 8 + (k % 3) * 32, py + 8 + (k // 3) * 32
        cells += f'<div style="position: absolute; left: {cx - 8}px; top: {cy + 28 - 56}px; width: 48px; height: 64px; background: url({SHEET}) {-3 * 48}px {-r * 64}px / 288px 704px no-repeat; image-rendering: pixelated;"></div>'
    plots.append(f'<div aria-hidden="true" style="position: absolute; left: {px}px; top: {py}px; width: 112px; height: 112px; background: url({BED}) 0 0 / 112px 112px no-repeat; image-rendering: pixelated;"></div>{cells}'
                 f'<span style="position: absolute; left: {px}px; top: {py + 128}px; width: 112px; text-align: center; font-size: 12px; line-height: 16px; font-weight: 700;">{label}</span>')
BW, BH = max(LEFT + INFOW + 6 * (FW + 16) + 24, LEFT + 20 + 6 * 168 + 20), GY + 60 + 112 + 72
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Plants sheet</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&amp;display=swap">
<style>body{{margin:0}}.lk-leg{{animation:lk-leg .36s steps(2) infinite}}@keyframes lk-leg{{to{{background-position:-72px 0}}}}@media (prefers-reduced-motion: reduce){{.lk-leg{{animation:none}}}}</style>
</helmet>
<div style="position: relative; width: {BW}px; height: {BH}px; overflow: hidden; background: #FCEFF3; font-family: 'Pixelify Sans', sans-serif; font-variant-ligatures: none; color: {INK};">
<h1 style="position: absolute; left: {LEFT}px; top: 32px; margin: 0; font-size: 28px; line-height: 32px; font-weight: 700;">Plants · life cycle</h1>
<p style="position: absolute; left: {LEFT}px; top: 72px; width: 900px; margin: 0; font-size: 16px; line-height: 20px; font-weight: 500; color: {INK2};">One seed packet plants a whole plot (9 crops), and a full plot sells for about 5× the packet. Each crop asks for help once while growing (water or bugs), and the timer keeps running either way.</p>
{heads}
{"".join(rows)}
<div aria-hidden="true" style="position: absolute; left: 0; top: {GY}px; width: {BW}px; height: {BH - GY}px; background: #A9D98E; box-shadow: inset 0 4px 0 0 #8CC47A;"></div>
<span style="position: absolute; left: {LEFT}px; top: {GY + 20}px; font-size: 20px; line-height: 24px; font-weight: 700;">Ready plots in the garden (real size)</span>
{"".join(plots)}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{BW},"height":{BH}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open(os.path.join(HERE, "project", "Screen-13-Plants.dc.html"), "w", encoding="utf-8").write(html)
cj = os.path.join(HERE, "project", "canvas.json"); c = json.load(open(cj, encoding="utf-8"))
c["boards"]["Screen-13-Plants.dc.html"] = {"x": 2772, "y": 1530, "w": BW, "h": BH, "title": "08 · Plants · life cycle & prices (confirmed)", "radius": 24}
if "Screen-13-Plants.dc.html" not in c["order"]: c["order"].append("Screen-13-Plants.dc.html")
json.dump(c, open(cj, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(BW, BH)
