"""Care sprites: ladybug (2 walk frames), broom, water drop. Same ramps/outlines as the garden items."""
import os
from PIL import Image
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_garden_items.py"), encoding="utf-8").read().split("WALL, ROOF")[0])
INK = "#5A3A57"
SHELL, WOOD, STRAW, RIB, WATER = RAMP("#F2737F"), RAMP("#C99A7A"), RAMP("#FFD68A"), RAMP("#F7B9CB"), RAMP("#8FC8EE")
def bug(frame):
    px = {}
    shell = circ(4, 5.5, 3.2)
    shade(px, shell, SHELL)
    for y in range(3, 9): px[(4, y)] = SHELL[3] if (4, y) in shell else px.get((4, y))      # wing split
    for d in ((2, 4), (6, 5), (2, 7), (5, 8)):
        if d in shell: px[d] = INK
    head = rect(3, 1, 4, 2)
    for c in head: px[c] = INK
    px[(3, 1)] = mix(INK, "#FFFFFF", .35)
    body = set(px)
    outline(px, body, mix(SHELL[1], "#3B1F35", .62))
    legs = [(-1, 4), (9, 6), (-1, 8), (0, 5), (8, 7)] if frame == 0 else [(9, 4), (-1, 6), (9, 8), (8, 5), (0, 7)]
    for c in legs: px[c] = INK
    px[(2, -1 + 1)] = INK if frame == 0 else px.get((2, 0)); px[(5, 0)] = INK if frame else px.get((5, 0))
    return {k: v for k, v in px.items() if v}
sheet = Image.new("RGBA", (24, 12), (0, 0, 0, 0))
for f in range(2):
    sheet.alpha_composite(save(bug(f), "_b.png", 12, 12, 2, 1), (f * 12, 0))
sheet.save(os.path.join(HERE, "bug_sheet.png"))
save(bug(0), "bug_icon.png", 12, 12, 2, 1)
# broom, diagonal, 16x16
px = {}
handle = {(13 - i // 1, 1 + i) for i in range(0, 8)} | {(14 - i, 1 + i) for i in range(0, 8)}
shade(px, handle, WOOD)
brist = set()
for y in range(8, 15):
    w = y - 6
    for x in range(6 - w // 2 - (y - 8) // 2, 8 - (y - 8) // 2):
        brist.add((x, y))
brist = {(x, y) for (x, y) in brist if 0 <= x}
shade(px, brist, STRAW)
for (x, y) in brist:
    if (x + y) % 3 == 0: px[(x, y)] = STRAW[2]
band = {(x, y) for (x, y) in brist if y in (8, 9)}
for c in band: px[c] = RIB[1]
for c in {(x, 9) for (x, y) in band}: px[c] = RIB[2] if c in brist else px.get(c)
outline(px, set(k for k, v in px.items() if v), mix(WOOD[1], "#3B1F35", .62))
save({k: v for k, v in px.items() if v}, "broom.png", 18, 18, 1, 1)
# water drop 6x8
px = {}
drop = {(2, 0), (3, 0)} | rect(1, 1, 4, 2) | rect(0, 3, 5, 5) | rect(1, 6, 4, 6)
shade(px, drop, WATER); px[(1, 3)] = "#FFFFFF"; px[(1, 4)] = WATER[0]
outline(px, drop, mix(WATER[1], "#3B1F35", .62))
save(px, "drop.png", 8, 9, 1, 1)
# preview
pv = Image.new("RGBA", (74, 22), (255, 251, 246, 255))
for i, n in enumerate(["bug_sheet.png", "broom.png", "drop.png"]):
    pv.alpha_composite(Image.open(os.path.join(HERE, n)), (2 + [0, 28, 50][i], 2))
pv.resize((592, 176), Image.NEAREST).save(os.path.join(HERE, "care_preview.png"))
os.remove(os.path.join(HERE, "_b.png"))
print("ok")
