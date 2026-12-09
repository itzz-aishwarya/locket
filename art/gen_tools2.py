"""Held tools, pointing right from the hand: broom (3 sweep frames) and watering can (level / pouring)."""
import os
from PIL import Image
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_garden_items.py"), encoding="utf-8").read().split("WALL, ROOF")[0])
WOOD, STRAW, RIB, CANC, WATER = RAMP("#C99A7A"), RAMP("#FFD68A"), RAMP("#F7B9CB"), RAMP("#B7DDF2"), RAMP("#8FC8EE")
def line(x0, y0, x1, y1):
    n = max(abs(x1 - x0), abs(y1 - y0)); return {(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)}
def broom(flick):                    # handle slopes down from the hand (1,1) to the ground; bristles flick with the sweep
    px = {}
    ex, ey = 14, 13
    h = line(0, 0, ex, ey) | {(x + 1, y) for (x, y) in line(0, 0, ex, ey)}
    shade(px, h, WOOD)
    br = set()
    for j in range(9):               # bristles: a fan along the ground, sheared by the flick
        y = ey + 1 + j // 2; half = 2 + j // 2
        cx = ex + 2 + j // 3 + flick * j // 4
        br |= {(x, y) for x in range(cx - half, cx + half + 1)}
    shade(px, br, STRAW)
    for (x, y) in br:
        if (x + y * 2) % 3 == 0: px[(x, y)] = STRAW[2]
    top = min(y for (_, y) in br)
    for (x, y) in br:
        if y == top: px[(x, y)] = RIB[1]
    outline(px, set(px), mix(WOOD[1], "#3B1F35", .62))
    return px
sheet = Image.new("RGBA", (96, 28), (0, 0, 0, 0))
for f, t in enumerate((-3, 0, 3)):
    sheet.alpha_composite(save(broom(t), "_t.png", 32, 28, 2, 1), (f * 32, 0))
sheet.save(os.path.join(HERE, "broom_sheet.png"))
def can(pour):
    px = {}
    body = rect(3, 6, 12, 14)
    shade(px, body, CANC)
    for x in range(3, 13): px[(x, 9)] = RIB[1]                       # pink band
    hand = {(x, 3) for x in range(4, 11)} | {(3, 4), (3, 5), (11, 4), (11, 5)}   # top handle the fist holds
    for c in hand: px[c] = CANC[2]
    sp = line(13, 8, 20, 3) if not pour else line(13, 10, 19, 15)
    sp |= {(x, y + 1) for (x, y) in sp}
    shade(px, sp, CANC)
    tip = (21, 2) if not pour else (20, 16)
    for dx in (0, 1):
        for dy in (0, 1, 2): px[(tip[0] - 1 + dx, tip[1] - 1 + dy)] = CANC[2]
    px[(4, 7)] = "#FFFFFF"; px[(5, 7)] = CANC[0]
    outline(px, set(px), mix(CANC[1], "#3B1F35", .62))
    return px
sheet = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
for f in range(2):
    sheet.alpha_composite(save(can(f), "_t.png", 24, 24, 1, 2), (f * 24, 0))
sheet.save(os.path.join(HERE, "can_sheet.png"))
os.remove(os.path.join(HERE, "_t.png"))
pv = Image.new("RGBA", (150, 30), (214, 236, 196, 255))
pv.alpha_composite(Image.open(os.path.join(HERE, "broom_sheet.png")), (1, 1)); pv.alpha_composite(Image.open(os.path.join(HERE, "can_sheet.png")), (100, 1))
pv.resize((900, 180), Image.NEAREST).save(os.path.join(HERE, "tools2_preview.png")); print("ok")
