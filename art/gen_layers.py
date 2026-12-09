"""Garden backdrop on the unified game grid: 211x98 art px shown at 4x (844x392).
Colours come from the same RAMP formula the avatar uses (light / base / plum-shifted shadow / coloured outline)."""
import math, os, random, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 211, 98
GROUND = 60
px = {}
def clear(x, y): return 24 <= x <= 68 and 62 <= y <= 97

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t):
    a, b = hx(a), hx(b)
    return "#" + "".join("%02x" % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def RAMP(base):
    # same highlight/shadow as the avatar; world outlines are softer so characters (dark ink outline) stand out
    return [mix(base, "#FFFFFF", 0.45), base, mix(base, "#8C3D6E", 0.28), mix(base, "#8C3D6E", 0.5)]

def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: px[(x, y)] = c
def circle(cx, cy, r):
    return {(x, y) for y in range(int(cy - r) - 1, int(cy + r) + 2) for x in range(int(cx - r) - 1, int(cx + r) + 2)
            if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r}
def ellipse(cx, cy, rx, ry):
    return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1}
def rect(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}
def dome(cx, base, hw, ht):
    return {(x, y) for y in range(base - ht, base + 1) for x in range(int(cx - hw), int(cx + hw) + 1)
            if ((x + 0.5 - cx) / hw) ** 2 + ((y + 0.5 - base) / ht) ** 2 <= 1}

def shade_cells(mask, ramp, light=True, deep=1):
    out = {}
    for (x, y) in mask:
        c = ramp[1]
        if any((x, y + k) not in mask for k in range(1, deep + 1)) or (x + 1, y) not in mask: c = ramp[2]
        elif light and ((x, y - 1) not in mask or (x - 1, y) not in mask): c = ramp[0]
        out[(x, y)] = c
    return out
def outline(mask, col):
    for (x, y) in mask:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in mask: put(x + dx, y + dy, col)
def blob(parts, ramp, light=True):
    outline(set().union(*parts), ramp[3])
    for p in parts:
        for k, c in shade_cells(p, ramp, light).items(): put(*k, c)
def sprite(grid, pal, x0, y0, line=None):
    cells = {(x0 + i, y0 + j): pal[ch] for j, r in enumerate(grid) for i, ch in enumerate(r) if ch != "."}
    if line: outline(set(cells), line)
    for k, c in cells.items(): put(*k, c)

# shared pastel bases (same family as the UI tokens and avatar swatches)
CLOUD, MOUNT, HILL, HILL2 = RAMP("#FAF6FF"), RAMP("#DDCDF1"), RAMP("#C1E4C6"), RAMP("#B4DEAE")
GRASS, LEAF, TRUNK = RAMP("#ABDB93"), RAMP("#95CF7D"), RAMP("#B78463")
BLOSSOM, FENCE, SUN = RAMP("#F7B9CB"), RAMP("#FFF8F3"), RAMP("#FFE6A1")
TULIPS = [RAMP("#F49AB8"), RAMP("#CBB4EE"), RAMP("#FFDA87")]
SKY = ["#C7E3F7", "#CCDDF7", "#D6DAF6", "#DFD6F2", "#E9D6EE", "#F3D9EA", "#F9DFE8"]
INK = "#5A3A57"

# sky with dithered band edges
bands = [0, 16, 28, 38, 46, 52, 57]
for y in range(H):
    b = sum(1 for v in bands if y >= v) - 1
    for x in range(W):
        c = SKY[min(b, 6)]
        if b + 1 < len(bands) and y == bands[b + 1] - 1 and (x + y) % 2 == 0: c = SKY[min(b + 1, 6)]
        put(x, y, c)

SKYL = px
px = {}
# sun with dithered glow (own layer so it can rise behind the hills)
for (x, y) in circle(72, 38, 8):
    if (x + y) % 2 == 0: put(x, y, SUN[0])
for (x, y) in circle(72, 38, 6.5): put(x, y, SUN[0])
sun = circle(72, 38, 5)
outline(sun, SUN[3])
for k, c in shade_cells(sun, SUN).items(): put(*k, c)
put(70, 35, "#FFFFFF"); put(71, 35, "#FFFFFF"); put(70, 36, "#FFFFFF")

SUNL = px
px = SKYL
def cloud(x, y, s=1.0):
    blob([circle(x + 4 * s, y + 4 * s, 3.6 * s), circle(x + 9.5 * s, y + 2.6 * s, 4.6 * s), circle(x + 15 * s, y + 4 * s, 3.6 * s),
          rect(int(x + 2 * s), int(y + 4 * s), int(x + 17 * s), int(y + 7 * s))], CLOUD)
# clouds and butterflies live on their own animated layers (see clouds.png and the butterfly sprites)
_sky = dict(px)
for (cx, cy, cs) in [(28, 5, 0.8), (104, 2, 0.7), (150, 9, 0.6), (186, 2, 0.75), (66, 14, 0.5)]:
    cloud(cx, cy, cs)
CLOUD_PX = {k: v for k, v in px.items() if _sky.get(k) != v}
px.clear(); px.update(_sky)
for (x, y) in [(22, 38), (66, 26), (88, 44), (200, 18), (130, 24)]:
    put(x, y, "#FFFFFF")
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)): put(x + d[0], y + d[1], SUN[0])

px = {}
blob([dome(30, GROUND, 56, 24), dome(115, GROUND, 52, 21), dome(190, GROUND, 52, 26)], MOUNT)
for (x, y) in [(30, 36), (29, 37), (31, 37), (190, 34), (189, 35), (191, 35)]: put(x, y, "#FFFFFF")
blob([dome(10, GROUND, 30, 15), dome(75, GROUND, 26, 11), dome(150, GROUND, 44, 17), dome(207, GROUND, 22, 12)], HILL)
for (x, y) in [(2, 46), (20, 47), (66, 51), (84, 51), (140, 46), (160, 45), (200, 51)]:
    blob([circle(x, y, 2.4)], HILL2); put(x, y + 3, TRUNK[2])
blob([dome(45, GROUND + 1, 45, 7), dome(120, GROUND + 1, 38, 6), dome(190, GROUND + 1, 38, 6)], HILL2)

BACK = px
TREE_OBJS, SWAY_OBJS = [], []
px = {}
# blossom tree (left)
trunk = rect(4, 44, 8, 62) | rect(3, 61, 9, 62)
outline(trunk, TRUNK[3])
for k, c in shade_cells(trunk, TRUNK).items(): put(*k, c)
for y in range(47, 60, 3): put(6, y, TRUNK[2])
blob([circle(7, 35, 7), circle(14, 39, 5.5), circle(0, 40, 5.5), circle(8, 43, 6), circle(18, 34, 4)], LEAF)
for (x, y) in [(4, 33), (11, 37), (15, 41), (1, 42), (8, 45), (18, 34), (6, 39)]:
    sprite(["12", "23"], {"1": BLOSSOM[0], "2": BLOSSOM[1], "3": BLOSSOM[2]}, x, y)

TREE_OBJS.append((px, 62))
FRONT = px = {}
# picket fence (waist-high to the avatar)
fence = rect(0, 51, W - 1, 52) | rect(0, 56, W - 1, 57)
for x0 in range(1, W, 7):
    fence |= rect(x0, 49, x0 + 2, 61) | {(x0 + 1, 48)}
outline(fence, FENCE[3])
for (x, y) in fence:
    c = FENCE[1]
    if (x + 1, y) not in fence or (x, y + 1) not in fence: c = FENCE[2]
    elif (x - 1, y) not in fence or (x, y - 1) not in fence: c = FENCE[0]
    put(x, y, c)

# ground
for y in range(GROUND + 1, H):
    for x in range(W): put(x, y, GRASS[1])
for x in range(W): put(x, GROUND + 1, GRASS[3]); put(x, GROUND + 2, GRASS[2])
for (cx, cy, rx, ry) in [(14, 84, 12, 2), (100, 76, 14, 2), (150, 90, 18, 2), (190, 70, 14, 2), (120, 93, 14, 2)]:
    for k in ellipse(cx, cy, rx, ry): put(*k, GRASS[0])
patch = ellipse(46, 91, 22, 4.5)
for k in patch: put(*k, mix(GRASS[0], "#FFFFFF", 0.25))
for k in ellipse(46, 90, 16, 3): put(*k, mix(GRASS[0], "#FFFFFF", 0.4))
random.seed(5)
for _ in range(55):
    x, y = random.randrange(W), random.randrange(GROUND + 4, H - 2)
    if (x, y) in patch: continue
    sprite(["1.1", ".2."], {"1": GRASS[3], "2": GRASS[2]}, x, y)
for _ in range(40):
    put(random.randrange(W), random.randrange(GROUND + 4, H), GRASS[0])

# flowering bush beside the avatar
px = {}
blob([circle(75, 56, 4.5), circle(81, 58, 4), circle(70, 58, 4), circle(76, 61, 4.5)], LEAF)
for (x, y) in [(73, 54), (78, 57), (69, 58), (81, 56), (75, 61)]:
    sprite([".1.", "121", ".2."], {"1": TULIPS[1][0], "2": TULIPS[1][1]}, x, y)
SWAY_OBJS.append((px, 65)); px = FRONT

def tulip(x, y, r):
    global px
    if clear(x, y): return
    prev, px = px, {}
    cells = {(x + i, y + j): r[int(ch) - 1] for j, row in enumerate(["1.2.2", "11223", "12223", ".223."]) for i, ch in enumerate(row) if ch != "."}
    outline(set(cells), r[3])
    for k, c in cells.items(): put(*k, c)
    for j in range(4): put(x + 2, y + 4 + j, LEAF[3])
    put(x + 1, y + 5, LEAF[1]); put(x + 3, y + 6, LEAF[1])
    SWAY_OBJS.append((px, y + 8)); px = prev
def daisy(x, y):
    global px
    if clear(x, y): return
    prev, px = px, {}
    cells = {(x + i, y + j): {"1": "#FFFFFF", "2": "#F1EAF6", "y": SUN[1]}[ch]
             for j, row in enumerate(["..1..", ".121.", "12y21", ".121.", "..1.."]) for i, ch in enumerate(row) if ch != "."}
    outline(set(cells), CLOUD[3])
    for k, c in cells.items(): put(*k, c)
    put(x + 2, y + 6, LEAF[3]); put(x + 2, y + 7, LEAF[3])
    SWAY_OBJS.append((px, y + 8)); px = prev
def mushroom(x, y, r):
    if clear(x, y): return
    sprite([".1122.", "1w2233", "22w2w3", "..cc..", "..cc.."], {"1": r[0], "2": r[1], "3": r[2], "w": "#FFFFFF", "c": "#FFF3E8"}, x, y, r[3])

for (x, y, t) in [(2, 68, 0), (12, 72, 1), (22, 66, 2), (66, 70, 0), (76, 74, 2), (84, 66, 1), (92, 84, 0), (124, 82, 1),
                  (166, 86, 2), (202, 66, 0), (204, 84, 1), (2, 86, 2)]:
    tulip(x, y, TULIPS[t])
for (x, y) in [(14, 80), (26, 76), (70, 82), (106, 88), (140, 84), (186, 90), (204, 76)]:
    daisy(x, y)
# grass around the avatar's spot: tall clumps that sway, plus tiny daisies (the avatar stands in front of them)
def clump(x, y):
    global px
    prev, px = px, {}
    sprite(["1...1", "21.12", ".212.", ".222."], {"1": GRASS[0], "2": GRASS[3]}, x, y)
    SWAY_OBJS.append((px, y + 4)); px = prev
for (x, y) in [(30, 70), (52, 67), (40, 84), (62, 88), (156, 70), (182, 80), (196, 92), (132, 92)]:   # light and balanced on both sides
    clump(x, y)
def tiny_daisy(x, y):
    global px
    prev, px = px, {}
    sprite([".1.", "1y1", ".1.", ".g."], {"1": "#FFFFFF", "y": SUN[1], "g": LEAF[3]}, x, y, CLOUD[3])
    SWAY_OBJS.append((px, y + 4)); px = prev
for (x, y) in [(36, 76), (58, 79), (170, 76), (148, 88)]:
    tiny_daisy(x, y)
mushroom(60, 72, BLOSSOM); mushroom(20, 88, TULIPS[1]); mushroom(150, 82, BLOSSOM)

def butterfly(x, y, r):
    sprite(["11.11", "12b21", ".2.2."], {"1": r[0], "2": r[1], "b": INK}, x, y, r[3])


for x in range(0, W, 2):
    h = 1 + (x * 7) % 3
    for j in range(h): put(x, H - 1 - j, GRASS[3] if j < h - 1 else GRASS[2])

def frames(objs, shear):
    out = []
    for k in (0, 1, 2, -1):          # still, lean, full lean, recoil
        f = {}
        for cells, base in objs:
            for (x, y), c in cells.items():
                f[(x + shear(k, base - y), y)] = c
        out.append(f)
    return out
tree_f = frames(TREE_OBJS, lambda k, dy: round(k * max(0, dy - 14) / 26))
sway_f = frames(SWAY_OBJS, lambda k, dy: (min(k, round(k * dy / 6)) if k >= 0 else (-1 if dy >= 4 else 0)))
def save(d, name, rgba=True, n=1, frames_=None):
    im = Image.new("RGBA" if rgba else "RGB", (W * n, H), (0, 0, 0, 0) if rgba else (0, 0, 0))
    for i, fr in enumerate(frames_ or [d]):
        for (x, y), c in fr.items():
            if 0 <= x < W and 0 <= y < H: im.putpixel((x + i * W, y), hx(c) + ((255,) if rgba else ()))
    im.save(os.path.join(HERE, name))
save(SKYL, "layer_sky.png", rgba=False)
save(BACK, "layer_back.png")
sun_im = Image.new("RGBA", (17, 17), (0, 0, 0, 0))
for (x, y), c in SUNL.items(): sun_im.putpixel((x - 64, y - 30), hx(c) + (255,))
sun_im.save(os.path.join(HERE, "sun.png"))
save(FRONT, "layer_front.png")
save(None, "layer_tree.png", n=4, frames_=tree_f)
save(None, "layer_sway.png", n=4, frames_=sway_f)
# flattened still (frame 0) for previews
flat = dict(SKYL); flat.update(SUNL); flat.update(BACK); flat.update(tree_f[0]); flat.update(FRONT); flat.update(sway_f[0])
px = flat
img = Image.new("RGB", (W, H))
for (x, y), c in px.items(): img.putpixel((x, y), hx(c))
img.save(os.path.join(HERE, "garden_still.png"))

cl = Image.new("RGBA", (W * 2, H), (0, 0, 0, 0))
for (x, y), c in CLOUD_PX.items():
    cl.putpixel((x, y), hx(c) + (255,)); cl.putpixel((x + W, y), hx(c) + (255,))
cl.crop((0, 0, W * 2, 30)).save(os.path.join(HERE, "clouds.png"))
print("ok")
