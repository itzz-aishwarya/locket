"""Own-garden art: cottage, soil tile, crop stages, tool icons, HUD locket icon. Same ramps/outlines as everything else."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return "#" + "".join("%02x" % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def RAMP(b, ot=0.62): return [mix(b, "#FFFFFF", .45), b, mix(b, "#8C3D6E", .28), mix(b, "#3B1F35", ot)]
def rect(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}
def circ(cx, cy, r): return {(x, y) for y in range(int(cy - r) - 1, int(cy + r) + 2) for x in range(int(cx - r) - 1, int(cx + r) + 2) if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r}
def shade(px, m, r, hl=True):
    for (x, y) in m:
        c = r[1]
        if (x + 1, y) not in m or (x, y + 1) not in m: c = r[2]
        elif hl and ((x - 1, y) not in m or (x, y - 1) not in m): c = r[0]
        px[(x, y)] = c
def outline(px, m, col):
    for (x, y) in m:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in m: px.setdefault((x + dx, y + dy), col)
def save(px, name, w, h, ox=1, oy=1):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for (x, y), c in px.items():
        if 0 <= x + ox < w and 0 <= y + oy < h: im.putpixel((x + ox, y + oy), hx(c) + (255,))
    im.save(os.path.join(HERE, name)); return im
def grid(px, rows, pal, x0, y0):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ".": px[(x0 + i, y0 + j)] = pal[ch]

WALL, ROOF, TRIM, DOOR, GLASS = RAMP("#F7B9CB"), RAMP("#CBB4EE"), RAMP("#FFF3E8"), RAMP("#FFF8F3"), RAMP("#C7E3F7")
LEAF, SOIL, BERRY, ROSE, GOLD = RAMP("#95CF7D"), RAMP("#D9AE8C"), RAMP("#F27C9A"), RAMP("#F49AB8"), RAMP("#FFD68A")

# ---------------- cottage (48 x 46 art) ----------------
px = {}
walls = rect(4, 19, 43, 45)
shade(px, walls, WALL)
for y in range(22, 45, 4):                                    # siding lines
    for x in range(5, 43):
        if (x, y) in walls and px[(x, y)] == WALL[1]: px[(x, y)] = WALL[2] if x % 2 else WALL[1]
roof = set()
for y in range(0, 20):
    half = 6 + y * 1.15
    roof |= {(x, y) for x in range(int(24 - half), int(24 + half) + 1) if 0 <= x < 48}
shade(px, roof, ROOF)
for y in range(3, 20, 3):                                     # shingle rows
    for x in range(48):
        if (x, y) in roof and (x + y) % 4: px[(x, y)] = ROOF[2]
chim = rect(33, 2, 37, 10); shade(px, chim, WALL); outline(px, chim, WALL[3])
door = rect(20, 30, 27, 45); shade(px, door, DOOR)
grid(px, ["X.X", "XXX", ".X."], {"X": ROSE[1]}, 22, 33)       # heart window in the door
px[(26, 38)] = GOLD[2]
for wx in (8, 33):
    win = rect(wx, 25, wx + 6, 31); shade(px, win, GLASS)
    for c in rect(wx, 28, wx + 6, 28) | rect(wx + 3, 25, wx + 3, 31): px[c] = TRIM[1]
    px[(wx + 1, 26)] = "#FFFFFF"
    box = rect(wx - 1, 32, wx + 7, 33); shade(px, box, RAMP("#C99A7A"))
    for i, col in enumerate([ROSE[1], "#FFDA87", "#CBB4EE", ROSE[1]]):
        px[(wx + i * 2, 31)] = col
outline(px, set(px), WALL[3])
for c in [(x, 46) for x in range(3, 45)]: px[c] = mix(LEAF[2], "#5A3A57", .3)
save(px, "house.png", 50, 48)

# ---------------- soil tile (16 x 16) ----------------
px = {}
t = rect(0, 0, 15, 15); shade(px, t, SOIL)
for y in (3, 7, 11):
    for x in range(1, 15): px[(x, y)] = SOIL[2]
    for x in range(2, 14, 3): px[(x, y - 1)] = SOIL[0]
outline(px, t, SOIL[3])
save(px, "soil.png", 18, 18)

# ---------------- crops (12 x 14 each, drawn on transparent) ----------------
def crop(stage):
    p = {}
    if stage == "seed":
        grid(p, ["..XXXX..", ".XYYYYX.", "XYYZYYYX"], {"X": SOIL[3], "Y": SOIL[0], "Z": "#FFDA87"}, 2, 10)
    elif stage == "sprout":
        grid(p, ["LL..LL", ".LLLL.", "..SS..", "..SS.."], {"L": LEAF[1], "S": LEAF[3]}, 3, 8)
    elif stage == "grow":
        m = circ(6, 7, 3.6) | circ(3.5, 9, 2.6) | circ(8.5, 9, 2.6)
        shade(p, m, LEAF); outline(p, m, LEAF[3])
        p[(6, 12)] = LEAF[3]; p[(6, 13)] = LEAF[3]
    elif stage == "berry":
        m = circ(6, 7, 3.6) | circ(3.5, 9, 2.6) | circ(8.5, 9, 2.6)
        shade(p, m, LEAF); outline(p, m, LEAF[3])
        for (bx, by) in [(3, 9), (8, 10), (6, 6)]:
            b = {(bx, by), (bx + 1, by), (bx, by + 1), (bx + 1, by + 1)}
            for c in b: p[c] = BERRY[1]
            p[(bx, by)] = BERRY[0]; p[(bx + 1, by + 1)] = BERRY[2]
    elif stage == "rose":
        for y in range(6, 14): p[(6, y)] = LEAF[3]
        grid(p, ["LL", ".L"], {"L": LEAF[1]}, 7, 9); grid(p, ["LL", "L."], {"L": LEAF[1]}, 4, 11)
        m = circ(6.5, 4, 3.2); shade(p, m, ROSE); outline(p, m, ROSE[3])
        for c in [(6, 3), (7, 4), (5, 4)]: p[c] = ROSE[2]
        p[(5, 2)] = ROSE[0]
    return p
sheet = Image.new("RGBA", (14 * 5, 16), (0, 0, 0, 0))
for i, st in enumerate(["seed", "sprout", "grow", "berry", "rose"]):
    im = Image.new("RGBA", (14, 16), (0, 0, 0, 0))
    for (x, y), c in crop(st).items():
        if 0 <= x + 1 < 14 and 0 <= y + 1 < 16: im.putpixel((x + 1, y + 1), hx(c) + (255,))
    sheet.paste(im, (i * 14, 0))
sheet.save(os.path.join(HERE, "crops.png"))

# ---------------- tool icons (10 x 10) ----------------
def icon(rows, pal, name):
    p = {}; grid(p, rows, pal, 0, 0); save(p, name, 10, 10, 0, 0)
INK = "#5A3A57"
icon(["..XXXXXX..", ".XPPPPPPX.", ".XPWWWWPX.", ".XPWFFWPX.", ".XPWFFWPX.", ".XPWWWWPX.", ".XPPPPPPX.", ".XPPPPPPX.", ".XXXXXXXX.", ".........."],
     {"X": INK, "P": "#F7B9CB", "W": "#FFFBF6", "F": "#E98AA8"}, "tool_seeds.png")
icon(["..........", "......XX..", ".XXXXX.X..", "XBBBBBXX..", "XBWBBBBXXX", "XBBBBBBX.X", "XBBBBBBX..", "XBBBBBBX..", ".XXXXXX...", ".........."],
     {"X": INK, "B": "#C7E3F7", "W": "#FFFFFF"}, "tool_can.png")
icon(["...XXXX...", "..X....X..", "..X....X..", "XXXXXXXXXX", "XTTTTTTTTX", "XTDTDTDTTX", "XTTTTTTTTX", ".XTDTDTDX.", ".XXXXXXXX.", ".........."],
     {"X": INK, "T": "#E7C39A", "D": "#C99A7A"}, "tool_basket.png")
icon(["..........", ".XX...XX..", "XPPX.XPPX.", "XPWPXPPPX.", "XPPPPPPPX.", ".XPPPPPX..", "..XPPPX...", "...XPX....", "....X.....", ".........."],
     {"X": "#C4873E", "P": "#F7B9CB", "W": "#FFFFFF"}, "icon_locket.png")

# preview
prev = Image.new("RGBA", (130, 60), (169, 219, 147, 255))
prev.alpha_composite(Image.open(os.path.join(HERE, "house.png")), (2, 2))
for i in range(4): prev.alpha_composite(Image.open(os.path.join(HERE, "soil.png")), (56 + (i % 2) * 17, 4 + (i // 2) * 17))
prev.alpha_composite(sheet, (56, 40))
for i, f in enumerate(["tool_seeds.png", "tool_can.png", "tool_basket.png", "icon_locket.png"]):
    prev.alpha_composite(Image.open(os.path.join(HERE, f)), (94 + (i % 2) * 12, 4 + (i // 2) * 12))
prev.resize((520, 240), Image.NEAREST).save(os.path.join(HERE, "garden_items_preview.png"))
print("ok")
