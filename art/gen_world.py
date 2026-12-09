"""Top-down garden world (640 x 360 art px, shown at 2x): ground, paths, pond, fence, trees, house,
wind-sway decoration frames, plot beds (open + locked), lock sign, drifting cloud shadows."""
import os, random, math
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 640, 360
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return "#" + "".join("%02x" % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def RAMP(b): return [mix(b, "#FFFFFF", .45), b, mix(b, "#8C3D6E", .28), mix(b, "#8C3D6E", .5)]
def circle(cx, cy, r): return {(x, y) for y in range(int(cy - r) - 1, int(cy + r) + 2) for x in range(int(cx - r) - 1, int(cx + r) + 2) if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r}
def ellipse(cx, cy, rx, ry): return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def rect(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}
GRASS, LEAF, TRUNK = RAMP("#ABDB93"), RAMP("#95CF7D"), RAMP("#B78463")
PATH, STONE, WATER = RAMP("#E7CFA8"), RAMP("#E4DCE8"), RAMP("#A9D3EE")
FENCE, SOIL, BLOSSOM = RAMP("#FFF8F3"), RAMP("#D9AE8C"), RAMP("#F7B9CB")
TULIPS = [RAMP("#F49AB8"), RAMP("#CBB4EE"), RAMP("#FFDA87")]
px = {}
def put(x, y, c, d=None):
    d = px if d is None else d
    if 0 <= x < W and 0 <= y < H: d[(x, y)] = c
def shade(m, r, d=None, light=True):
    for (x, y) in m:
        c = r[1]
        if (x + 1, y) not in m or (x, y + 1) not in m: c = r[2]
        elif light and ((x - 1, y) not in m or (x, y - 1) not in m): c = r[0]
        put(x, y, c, d)
def outline(m, col, d=None):
    for (x, y) in m:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in m: put(x + dx, y + dy, col, d)
def blob(parts, r, d=None):
    u = set().union(*parts); outline(u, r[3], d)
    for p in parts: shade(p, r, d)

# ---------- ground ----------
random.seed(11)
for y in range(H):
    for x in range(W):
        put(x, y, GRASS[1])
for _ in range(2600):
    put(random.randrange(W), random.randrange(H), GRASS[0])
for _ in range(26):
    cx, cy = random.randrange(W), random.randrange(H)
    for k in ellipse(cx, cy, random.randrange(10, 26), random.randrange(4, 8)): put(*k, mix(GRASS[1], "#FFFFFF", .14))
for _ in range(420):
    x, y = random.randrange(W), random.randrange(H)
    put(x, y, GRASS[2]); put(x + 2, y, GRASS[2]); put(x + 1, y + 1, GRASS[3])

# ---------- paths: from the door down to the plots, and a lane above the plots ----------
path = rect(78, 70, 98, 108) | rect(78, 96, 520, 112) | rect(196, 112, 212, 330)
for k in path: put(*k, PATH[1])
outline(path, PATH[2])
for (x, y) in path:
    if random.random() < 0.03: put(x, y, PATH[0])
for sx, sy in [(82, 74), (90, 84), (82, 94), (110, 100), (140, 104), (170, 100), (200, 104), (230, 100)]:   # stepping stones
    st = ellipse(sx + 3, sy + 2, 4, 3); outline(st, STONE[3]); shade(st, STONE)

# ---------- pond with lily pads ----------
pond = ellipse(560, 70, 48, 28)
shore = ellipse(560, 70, 51, 31)
for k in shore - pond: put(*k, PATH[2])
for (x, y) in pond:
    c = WATER[1]
    if (x, y - 2) not in pond: c = WATER[2]
    if random.random() < 0.04: c = WATER[0]
    put(x, y, c)
outline(shore, WATER[3])
for lx, ly in [(540, 66), (578, 78), (556, 56)]:
    lp = circle(lx, ly, 4.2); shade(lp, LEAF); put(lx, ly - 1, LEAF[3]); put(lx + 1, ly - 2, LEAF[3])
put(578, 76, BLOSSOM[1]); put(579, 76, BLOSSOM[0]); put(578, 77, BLOSSOM[2])

# ---------- fence around the edge ----------
fence = set()
for x in range(0, W, 8):
    fence |= rect(x, 4, x + 2, 14) | rect(x, H - 12, x + 2, H - 2)
fence |= rect(0, 7, W - 1, 8) | rect(0, 11, W - 1, 12) | rect(0, H - 9, W - 1, H - 8) | rect(0, H - 5, W - 1, H - 4)
for y in range(16, H - 12, 8):
    fence |= rect(2, y, 6, y + 3) | rect(W - 7, y, W - 3, y + 3)
fence |= rect(3, 14, 5, H - 12) | rect(W - 6, 14, W - 4, H - 12)
outline(fence, FENCE[3])
for (x, y) in fence:
    c = FENCE[1]
    if (x + 1, y) not in fence or (x, y + 1) not in fence: c = FENCE[2]
    put(x, y, c)

# ---------- trees (static trunk + canopy shading) ----------
TREES = [(24, 160, 14), (612, 190, 13), (590, 316, 15), (26, 312, 12), (130, 318, 11), (470, 330, 12), (618, 120, 10)]
for tx, ty, r in TREES:
    for k in ellipse(tx + 2, ty + r + 2, r * .9, 3.5): put(*k, GRASS[2])          # shadow
    tr = rect(tx - 2, ty + r - 4, tx + 2, ty + r + 2); outline(tr, TRUNK[3]); shade(tr, TRUNK)
    blob([circle(tx, ty, r), circle(tx - r * .5, ty + r * .3, r * .7), circle(tx + r * .55, ty + r * .25, r * .7)], LEAF)
    for k in range(5):
        bx, by = tx + int(r * .6 * math.cos(k * 1.3)), ty + int(r * .5 * math.sin(k * 1.7))
        put(bx, by, BLOSSOM[1]); put(bx + 1, by, BLOSSOM[0]); put(bx, by + 1, BLOSSOM[2])

# ---------- house (same cottage sprite) ----------
house = Image.open(os.path.join(HERE, "house.png")).convert("RGBA")
for y in range(house.height):
    for x in range(house.width):
        r, g, b, a = house.getpixel((x, y))
        if a: put(60 + x, 20 + y, "#%02x%02x%02x" % (r, g, b))

# ---------- decoration that sways in the wind (flowers, bushes) ----------
OBJS = []
def capture(fn, base):
    global px
    keep, px = px, {}
    fn(); OBJS.append((px, base)); px = keep
def tulip(x, y, r):
    cells = {(x + i, y + j): r[int(ch) - 1] for j, row in enumerate(["1.2.2", "11223", ".223."]) for i, ch in enumerate(row) if ch != "."}
    outline(set(cells), r[3])
    for k, c in cells.items(): put(*k, c)
    for j in range(3): put(x + 2, y + 3 + j, LEAF[3])
    put(x + 1, y + 4, LEAF[1]); put(x + 3, y + 5, LEAF[1])
def daisy(x, y):
    cells = {(x + i, y + j): {"1": "#FFFFFF", "y": "#FFDA87"}[ch] for j, row in enumerate([".1.", "1y1", ".1."]) for i, ch in enumerate(row) if ch != "."}
    outline(set(cells), mix("#FFFFFF", "#8C3D6E", .4))
    for k, c in cells.items(): put(*k, c)
    put(x + 1, y + 4, LEAF[3])
def bush(x, y):
    blob([circle(x, y, 5), circle(x + 6, y + 1, 4.5), circle(x - 5, y + 2, 4)], LEAF)
    put(x - 1, y - 2, BLOSSOM[1]); put(x + 5, y, TULIPS[1][1])
random.seed(4)
spots = []
while len(spots) < 70:
    x, y = random.randrange(16, W - 20), random.randrange(24, H - 24)
    if (180 <= x <= 440 and 100 <= y <= 340) or (50 <= x <= 120 and 10 <= y <= 112) or (500 <= x <= 620 and 34 <= y <= 106) or (x, y) in path: continue
    spots.append((x, y))
for i, (x, y) in enumerate(spots):
    if i % 3 == 0: capture(lambda x=x, y=y: daisy(x, y), y + 5)
    else: capture(lambda x=x, y=y, i=i: tulip(x, y, TULIPS[i % 3]), y + 6)
for bx, by in [(30, 40), (150, 40), (250, 40), (330, 36), (470, 40), (30, 230), (612, 250), (480, 200), (170, 250)]:
    capture(lambda bx=bx, by=by: bush(bx, by), by + 6)

def frames():
    out = []
    for k in (0, 1, 2, -1):
        f = {}
        for cells, base in OBJS:
            for (x, y), c in cells.items():
                dy = base - y
                sh = min(k, round(k * dy / 5)) if k >= 0 else (-1 if dy >= 3 else 0)
                f[(x + sh, y)] = c
        out.append(f)
    return out
img = Image.new("RGB", (W, H))
for (x, y), c in px.items(): img.putpixel((x, y), hx(c))
img.save(os.path.join(HERE, "world_ground.png"))
sheet = Image.new("RGBA", (W * 4, H), (0, 0, 0, 0))
for i, f in enumerate(frames()):
    for (x, y), c in f.items():
        if 0 <= x < W and 0 <= y < H: sheet.putpixel((x + i * W, y), hx(c) + (255,))
sheet.save(os.path.join(HERE, "world_sway.png"))

# ---------- plot beds (56 x 56): hedge ring + soil 3x3, and locked (overgrown) ----------
def bed(locked):
    d = {}
    outer = rect(0, 0, 55, 55); inner = rect(4, 4, 51, 51)
    hedge = outer - inner
    for (x, y) in hedge:
        c = LEAF[1] if (x + y) % 3 else LEAF[0]
        if x in (0, 55) or y in (0, 55): c = LEAF[2]
        d[(x, y)] = c
    for i in range(0, 56, 5):                      # little bumps along the hedge
        for (x, y) in [(i, 0), (0, i), (55, i), (i, 55)]: d[(x, y)] = LEAF[3]
    if not locked:
        for (x, y) in inner:
            c = SOIL[1]
            lx, ly = (x - 4) % 16, (y - 4) % 16
            if ly in (4, 9, 14): c = SOIL[2]
            if ly in (3, 8, 13) and lx % 3 == 0: c = SOIL[0]
            if lx == 15 or ly == 15: c = SOIL[3]
            d[(x, y)] = c
    else:
        rnd = random.Random(7)
        for (x, y) in inner:
            d[(x, y)] = GRASS[1] if (x + y) % 5 else mix(GRASS[1], "#FFFFFF", .15)
        for _ in range(34):
            x, y = rnd.randrange(6, 48), rnd.randrange(6, 48)
            d[(x, y)] = GRASS[3]; d[(x + 2, y)] = GRASS[3]; d[(x + 1, y + 1)] = GRASS[2]; d[(x + 1, y - 1)] = LEAF[2]
    im = Image.new("RGBA", (56, 56), (0, 0, 0, 0))
    for (x, y), c in d.items(): im.putpixel((x, y), hx(c) + (255,))
    return im
bed(False).save(os.path.join(HERE, "bed_open.png")); bed(True).save(os.path.join(HERE, "bed_locked.png"))

# ---------- lock sign (18 x 20) ----------
sign = Image.new("RGBA", (18, 20), (0, 0, 0, 0))
d = {}
board = rect(1, 3, 16, 13)
for k in board: d[k] = "#E7C39A"
for x in range(1, 17): d[(x, 8)] = "#C99A7A"
for k in rect(8, 14, 9, 19): d[k] = "#B78463"
lock = rect(6, 6, 11, 11)
for k in lock: d[k] = "#FFDA87"
for k in [(7, 3), (8, 2), (9, 2), (10, 3), (7, 4), (10, 4), (7, 5), (10, 5)]: d[k] = "#C4873E"
d[(8, 8)] = "#5A3A57"; d[(9, 8)] = "#5A3A57"; d[(8, 9)] = "#5A3A57"
for (x, y) in list(board | lock):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        if (x + dx, y + dy) not in d: d[(x + dx, y + dy)] = "#7A5A55"
for (x, y), c in d.items():
    if 0 <= x < 18 and 0 <= y < 20: sign.putpixel((x, y), hx(c) + (255,))
sign.save(os.path.join(HERE, "lock_sign.png"))

# ---------- cloud shadows (dithered, semi-transparent), 2 copies wide so they can drift and wrap ----------
cs = Image.new("RGBA", (W * 2, H), (0, 0, 0, 0))
for cx, cy, rx, ry in [(120, 90, 60, 26), (420, 250, 70, 30), (560, 140, 48, 20)]:
    for (x, y) in ellipse(cx, cy, rx, ry):
        if (x + y) % 2 == 0:
            for off in (0, W):
                if 0 <= x + off < W * 2 and 0 <= y < H: cs.putpixel((x + off, y), (110, 90, 140, 46))
cs.save(os.path.join(HERE, "world_clouds.png"))

# preview
pv = img.convert("RGBA")
pv.alpha_composite(sheet.crop((0, 0, W, H)))
o, l = Image.open(os.path.join(HERE, "bed_open.png")), Image.open(os.path.join(HERE, "bed_locked.png"))
for i in range(9):
    c, r = i % 3, i // 3
    pv.alpha_composite(o if i < 2 else l, (220 + c * 72, 120 + r * 72))
    if i >= 2: pv.alpha_composite(sign, (220 + c * 72 + 19, 120 + r * 72 + 18))
pv.alpha_composite(cs.crop((0, 0, W, H)))
pv.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(HERE, "world_preview.png"))
print("ok", len(OBJS))
