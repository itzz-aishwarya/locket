"""Garden decorations (Shop → Decor): flower pot, lantern, bench, birdbath, rose arch.
One 32 x 32 art-px frame each in decor.png, plus decor_icons.png (the same frames) for the shop. Same ramps/outlines as the garden items."""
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
def outline(px, col):
    m = set(px)
    for (x, y) in m:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in m: px.setdefault((x + dx, y + dy), col)

INK = "#5A3A57"
CLAY, LEAF, ROSE, WOOD, STONE, WATER, GOLD, LILAC = (RAMP(c) for c in ("#E59A74", "#95CF7D", "#F49AB8", "#C99A7A", "#D8CFE0", "#A9D8F2", "#FFD68A", "#CBB4EE"))

def flowers(px, spots, ramp):
    for (x, y) in spots:
        for c in [(x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1)]: px[c] = ramp[1]
        px[(x, y)] = GOLD[0]

def pot():
    px = {}
    leaves = circ(16, 15, 7) | circ(11, 17, 4) | circ(21, 17, 4)
    shade(px, leaves, LEAF)
    flowers(px, [(12, 13), (17, 10), (20, 15), (15, 17)], ROSE)
    body = {(x, y) for y in range(20, 31) for x in range(9 + (y - 20) // 4, 24 - (y - 20) // 4)}
    shade(px, body, CLAY)
    shade(px, rect(8, 19, 23, 21), CLAY)
    return px

def lantern():
    px = {}
    shade(px, rect(15, 10, 16, 30), WOOD)            # post
    shade(px, rect(12, 29, 19, 30), WOOD)            # foot
    shade(px, rect(12, 6, 19, 7), WOOD)              # roof
    px.update({(x, 5): WOOD[2] for x in range(14, 18)})
    glow = rect(12, 8, 19, 14)
    shade(px, glow, GOLD)
    for c in rect(14, 9, 17, 13): px[c] = "#FFF6D8"
    for c in rect(12, 8, 12, 14) | rect(19, 8, 19, 14) | rect(12, 15, 19, 15): px[c] = WOOD[2]
    return px

def bench():
    px = {}
    shade(px, rect(3, 12, 28, 14), WOOD)             # back rail
    shade(px, rect(3, 17, 28, 19), WOOD)             # back rail
    for x in (5, 26): shade(px, rect(x, 12, x + 1, 30), WOOD)
    shade(px, rect(2, 22, 29, 24), WOOD)             # seat
    for x in (5, 26): shade(px, rect(x, 25, x + 1, 30), WOOD)
    shade(px, circ(16, 9, 2.2), ROSE)                # a little heart-ish cushion flower
    px[(16, 9)] = GOLD[0]
    return px

def birdbath():
    px = {}
    bowl = {(x, y) for y in range(12, 17) for x in range(4 + (y - 12), 28 - (y - 12))}
    shade(px, bowl, STONE)
    shade(px, rect(5, 11, 26, 12), WATER)
    px.update({(x, 11): "#FFFFFF" for x in (8, 9, 15)})
    shade(px, rect(13, 17, 18, 27), STONE)           # pedestal
    shade(px, rect(10, 27, 21, 30), STONE)           # base
    bird = circ(22, 8, 2.4) | {(19, 8), (20, 9)}
    shade(px, bird, LILAC)
    px[(23, 7)] = INK; px[(25, 8)] = GOLD[1]
    return px

def arch():
    px = {}
    for x in (3, 26): shade(px, rect(x, 10, x + 2, 30), WOOD)
    top = {(x, y) for x in range(3, 29) for y in range(2, 11) if 9.5 ** 2 <= (x + .5 - 16) ** 2 + ((y + .5 - 14) * 1.35) ** 2 <= 13 ** 2 and y < 12}
    shade(px, top, WOOD)
    vine = {(x, y) for (x, y) in set(px) if (x + y) % 3 == 0}
    for c in vine: px[c] = LEAF[1]
    flowers(px, [(6, 6), (12, 2), (20, 2), (26, 6), (4, 14), (28, 18), (4, 24), (28, 26)], ROSE)
    return px

ITEMS = [pot, lantern, bench, birdbath, arch]
sheet = Image.new("RGBA", (32 * len(ITEMS), 32), (0, 0, 0, 0))
for i, f in enumerate(ITEMS):
    px = f()
    outline(px, INK)
    for (x, y), c in px.items():
        if 0 <= x < 32 and 0 <= y < 32: sheet.putpixel((i * 32 + x, y), hx(c) + (255,))
sheet.save(os.path.join(HERE, "decor.png"))
print("decor.png", sheet.size)
