"""Plant life-cycle sheet: 11 plants x [seeds, sprout, growing, ready, thirsty, bugs]. Each frame 24x32 art px,
base centred at (12, 28) so ready crops spill past their 16x16 spot. Same ramps as the rest of the game:
highlight / base / plum-shifted shadow / darker coloured outline (selective: each part outlines over what is behind)."""
import os, math
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return "#" + "".join("%02x" % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def RAMP(b, ol=.5): return [mix(b, "#FFFFFF", .45), b, mix(b, "#8C3D6E", .28), mix(b, "#3B1F35", ol)]
W, H = 24, 32
LEAF, LEAF2, STEM = RAMP("#8ED07A"), RAMP("#74BE86"), "#5E9E5E"
SOIL = RAMP("#C08C6E")
DRY = {}   # thirsty: greens go pale and yellowish
for r, d in ((LEAF, RAMP("#C8CF86")), (LEAF2, RAMP("#B9C98E"))):
    for a, b in zip(r, d): DRY[a] = b
DRY[STEM] = "#9CA86A"

class Spr:
    def __init__(s): s.px = {}
    def put(s, mask, col, ol=None):
        mask = {(x, y) for (x, y) in mask if -2 <= x < W + 2 and -2 <= y < H + 2}
        if ol:
            for (x, y) in mask:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    c = (x + dx, y + dy)
                    if c not in mask: s.px[c] = ol
        for c in mask: s.px[c] = col(*c) if callable(col) else col
    def dot(s, x, y, c): s.px[(round(x), round(y))] = c
    def img(s):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for (x, y), c in s.px.items():
            if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), hx(c) + (255,))
        return im

def ell(cx, cy, rx, ry): return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
                                 if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def ballcol(cx, cy, rx, ry, R):
    def f(x, y):
        n = (x + .5 - cx) / rx * .55 + (y + .5 - cy) / ry * .85
        return R[2] if n > .5 else R[0] if n < -.55 else R[1]
    return f
def ball(s, cx, cy, rx, ry, R, spec=True):
    s.put(ell(cx, cy, rx, ry), ballcol(cx, cy, rx, ry, R), R[3])
    if spec:
        sx, sy = cx - rx * .45, cy - ry * .5
        s.dot(sx, sy, "#FFFFFF")
        if rx >= 3.5: s.dot(sx + 1, sy, "#FFFFFF"); s.dot(sx, sy + 1, R[0])
def leaf(s, x0, y0, ang, L, Wd, R=LEAF):
    a = math.radians(ang); ux, uy = math.cos(a), -math.sin(a); vx, vy = -uy, ux
    m, side = set(), {}
    for i in range(int(L * 4) + 1):
        t = i / (L * 4); hw = Wd / 2 * math.sin(math.pi * min(1, t * 1.15)) + .3
        for j in range(-int(hw * 4), int(hw * 4) + 1):
            o = j / 4; x, y = round(x0 + ux * t * L + vx * o - .5), round(y0 + uy * t * L + vy * o - .5)
            m.add((x, y)); side[(x, y)] = min(side.get((x, y), 9), abs(o)) if o >= 0 else side.get((x, y), -1)
    def col(x, y):
        d = (x + .5 - x0) * vx + (y + .5 - y0) * vy
        return R[2] if abs(d) < .6 else (R[1] if d < 0 else R[0]) if ang > 90 else (R[0] if d < 0 else R[1])
    s.put(m, col, R[3])
def stem(s, pts, c=STEM):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): s.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c)
def mound(s, rx=6, seed=None):
    s.put(ell(12, 28, rx, 2.4), ballcol(12, 27, rx, 3, SOIL), SOIL[3])
    if seed:
        for x, y in ((10, 27), (13, 28), (15, 27)): s.dot(x, y, seed)
def sparkle(s, x, y, c="#FFFFFF"):
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): s.dot(x + dx, y + dy, c)
def flower5(s, x, y, R, centre="#FFD86A"):
    s.put({(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}, lambda a, b: R[0] if (a, b) != (x + 1, y) and (a, b) != (x, y + 1) else R[1], R[3])
    s.dot(x, y, centre)

# ---------------- palettes ----------------
BERRY, ROSE, ROSE2, TOM, ONI, BLUE, GRAPE, APPLE, SUNP, SUNC, GOLD, WOOD = (RAMP(c) for c in (
    "#F2667E", "#F49AB8", "#E7709A", "#F5775F", "#D7A0D8", "#8DA6EC", "#B48BE0", "#F26A78", "#FFD45E", "#B98159", "#FFD068", "#C99A7A"))
WHITE, TUL1, TUL2, TUL3, MOON = RAMP("#FFF6FA"), RAMP("#FF9EC4"), RAMP("#FFE07A"), RAMP("#9ED8F2"), RAMP("#F1EEFF")

def sprout(s, kind):
    mound(s, 4)
    if kind == "onion":
        stem(s, [(11, 27), (10, 20)], LEAF[2]); stem(s, [(13, 27), (14, 21)], LEAF[1]); return
    stem(s, [(12, 27), (12, 22)])
    big = 1.3 if kind in ("sunflower", "apple") else 1
    leaf(s, 12, 23, 150, 5 * big, 3 * big); leaf(s, 12, 23, 30, 5 * big, 3 * big)

def strawberry_fruit(s, x, y, sz=1.0):
    m = {(a, b) for b in range(int(y - 3 * sz), int(y + 4 * sz) + 1) for a in range(int(x - 4 * sz), int(x + 4 * sz) + 2)
         if abs(a + .5 - x) <= (3.6 * sz) * (1 - max(0, (b + .5 - y)) / (4.6 * sz)) and (b + .5 - y) >= -3.2 * sz}
    s.put(m, ballcol(x, y - .5, 3.6 * sz, 4 * sz, BERRY), BERRY[3])
    for (a, b) in m:
        if (a * 3 + b * 5) % 7 == 0 and s.px.get((a, b)) == BERRY[1]: s.px[(a, b)] = "#FFE9A8"
    s.dot(x - 1.6 * sz, y - 1.8 * sz, "#FFFFFF")
    s.put({(round(x) - 2, round(y - 3.6 * sz)), (round(x) - 1, round(y - 3.6 * sz)), (round(x), round(y - 4.2 * sz)), (round(x) + 1, round(y - 3.6 * sz)), (round(x) + 2, round(y - 3.6 * sz))}, LEAF[1], LEAF[3])

def open_rose(s, x, y, R=ROSE, R2=ROSE2, r=4.5):
    m = ell(x, y, r, r * .9)
    m |= {(round(x + dx), round(y - r * .9) - 1) for dx in (-2, 1)} | {(round(x - r) - 1, round(y)), (round(x + r), round(y) - 1)}
    s.put(m, ballcol(x, y, r, r * .9, R), R[3])
    cx, cy = round(x), round(y)
    for (a, b) in ((-2, -2), (-1, -2), (2, -1), (2, 0), (1, 2), (0, 2), (-3, 0), (-2, 1)): s.dot(cx + a, cy + b, R[2])   # petal edges
    for (a, b) in ((0, -1), (1, -1), (-1, 0), (1, 0), (0, 1)): s.dot(cx + a, cy + b, R2[1])                               # curled centre
    s.dot(cx, cy, R2[2]); s.dot(cx - 1, cy - 1, R2[2])
    s.dot(x - r * .55, y - r * .6, "#FFFFFF"); s.dot(x - r * .55 + 1, y - r * .6, R[0])
def tulip(s, x, y, R):
    m = {(a, b) for b in range(y - 3, y + 4) for a in range(x - 3, x + 4) if (b >= y - 1 or a in (x - 3, x, x + 3)) and abs(a - x) <= 3 - max(0, b - y - 1)}
    s.put(m, lambda a, b: R[0] if a < x else R[1] if a < x + 2 else R[2], R[3])
def daisy(s, x, y, r=4):
    for i in range(8):
        t = i * math.pi / 4
        px, py = x + math.cos(t) * r * .62, y + math.sin(t) * r * .55
        s.put(ell(px, py, r * .42, r * .42), lambda a, b: MOON[0] if b < y else MOON[1], MOON[2])
    s.put(ell(x, y, r * .38 + .3, r * .38 + .3), lambda a, b: "#FFE38A" if (a + b) % 2 else "#F5C95E", "#D9A24E")
def grow(s, k):
    if k in ("strawberry",):
        for a in (150, 110, 70, 30): leaf(s, 12, 27, a, 7, 4.5)
        flower5(s, 8, 19, WHITE); flower5(s, 16, 20, WHITE); ball(s, 12, 24, 1.8, 2, RAMP("#B9E08C"), False)
    elif k in ("rose", "golden"):
        stem(s, [(12, 28), (12, 12)]); leaf(s, 12, 24, 160, 6, 3.5); leaf(s, 12, 20, 25, 6, 3.5); leaf(s, 12, 16, 150, 5, 3)
        ball(s, 12, 11, 2.4, 3, GOLD if k == "golden" else ROSE2, False)
        s.put({(10, 13), (14, 13), (12, 14)}, LEAF[1], LEAF[3])
    elif k == "tomato":
        stem(s, [(17, 28), (17, 6)], WOOD[2]); stem(s, [(18, 28), (18, 6)], WOOD[1])
        stem(s, [(12, 28), (11, 20), (13, 12)])
        for (x, y, a) in ((11, 24, 160), (12, 19, 20), (12, 14, 150), (13, 11, 40)): leaf(s, x, y, a, 6, 3.5)
        for (x, y) in ((9, 18), (14, 22)): ball(s, x, y, 2, 2, RAMP("#B9E08C"))
    elif k == "onion":
        for (x0, a, L) in ((11, 105, 15), (13, 80, 17), (10, 130, 11), (14, 55, 12)): leaf(s, x0, 27, a, L, 2.2, LEAF2)
        s.put(ell(12, 27, 3.4, 2), ballcol(12, 27, 3.4, 2, ONI), ONI[3])
    elif k == "blueberry":
        for (x, y, r) in ((8, 21, 5), (16, 21, 5), (12, 17, 5.5), (12, 23, 6)): s.put(ell(x, y, r, r * .85), ballcol(x, y, r, r, LEAF), LEAF[3])
        for (x, y) in ((9, 20), (14, 18), (15, 23), (10, 24)): ball(s, x, y, 1.3, 1.3, RAMP("#CFE3B0"), False)
    elif k == "grapes":
        stem(s, [(4, 28), (4, 6)], WOOD[1]); stem(s, [(20, 28), (20, 6)], WOOD[1]); stem(s, [(3, 7), (21, 7)], WOOD[2])
        stem(s, [(12, 28), (11, 18), (13, 8)])
        for (x, y, a) in ((11, 22, 160), (12, 16, 25), (12, 10, 150), (14, 8, 10)): leaf(s, x, y, a, 6, 4.5)
        for (x, y) in ((15, 13), (16, 15), (14, 15), (15, 17)): ball(s, x, y, 1.2, 1.2, RAMP("#CFE3B0"), False)
    elif k == "apple":
        s.put({(x, y) for x in (11, 12) for y in range(18, 29)}, lambda x, y: WOOD[1] if x == 11 else WOOD[2], WOOD[3])
        s.put(ell(12, 13, 8, 6.5), ballcol(12, 13, 8, 6.5, LEAF), LEAF[3])
        for (x, y) in ((8, 11), (14, 9), (16, 15), (10, 16)): flower5(s, x, y, WHITE)
    elif k == "sunflower":
        stem(s, [(12, 28), (12, 9)]); stem(s, [(13, 28), (13, 9)], LEAF[2])
        leaf(s, 12, 23, 155, 7, 4); leaf(s, 13, 18, 25, 7, 4)
        ball(s, 12, 7, 3.5, 3, LEAF2, False)
        for x in (9, 15): s.dot(x, 5, SUNP[1])
    elif k == "tulip":
        for a in (115, 70): leaf(s, 12, 27, a, 12, 3.5, LEAF2)
        stem(s, [(12, 27), (12, 12)]); ball(s, 12, 10, 2, 3, LEAF2, False)
        s.dot(12, 8, TUL1[1]); s.dot(11, 8, TUL2[1]); s.dot(13, 8, TUL3[1])
    elif k == "moon":
        for a in (160, 120, 60, 20): leaf(s, 12, 27, a, 7, 3.5, LEAF2)
        stem(s, [(12, 26), (10, 15)]); stem(s, [(13, 26), (15, 17)])
        ball(s, 10, 14, 2, 2, MOON, False); ball(s, 15, 16, 2, 2, MOON, False)

def ready(s, k):
    if k == "strawberry":
        for a in (165, 125, 90, 55, 15): leaf(s, 12, 26, a, 9, 5.5)
        flower5(s, 12, 10, WHITE); flower5(s, 3, 13, WHITE)
        strawberry_fruit(s, 5.5, 20.5, 1.2); strawberry_fruit(s, 18.5, 20, 1.2); strawberry_fruit(s, 12, 23, 1.5)
    elif k in ("rose", "golden"):
        R, R2 = (GOLD, RAMP("#F2B14A")) if k == "golden" else (ROSE, ROSE2)
        stem(s, [(12, 28), (12, 14)]); stem(s, [(12, 22), (6, 16)]); stem(s, [(12, 20), (18, 13)])
        for (x, y, a) in ((12, 26, 160), (12, 25, 20), (9, 19, 150), (15, 17, 30)): leaf(s, x, y, a, 6, 3.5)
        open_rose(s, 6, 13, R, R2, 4); open_rose(s, 18, 11, R, R2, 4); open_rose(s, 12, 8, R, R2, 5)
        if k == "golden":
            for (x, y) in ((2, 5), (21, 3), (3, 20), (21, 19)): sparkle(s, x, y)
    elif k == "tomato":
        stem(s, [(19, 28), (19, 3)], WOOD[2]); stem(s, [(20, 28), (20, 3)], WOOD[1])
        stem(s, [(12, 28), (11, 18), (13, 8)])
        for (x, y, a) in ((11, 25, 165), (12, 20, 20), (11, 14, 155), (13, 9, 40), (12, 6, 120)): leaf(s, x, y, a, 6, 3.5)
        ball(s, 7.5, 17, 4, 3.6, TOM); ball(s, 14.5, 21, 4.6, 4.2, TOM); ball(s, 9, 24.5, 3.4, 3.1, TOM)
        for (x, y) in ((7.5, 13.8), (14.5, 17.2), (9, 21.6)):
            s.put({(round(x) - 1, round(y)), (round(x) + 1, round(y)), (round(x), round(y)), (round(x), round(y) - 1)}, LEAF[1], LEAF[3])
    elif k == "onion":
        for (x0, a, L) in ((11, 100, 16), (13, 78, 18), (10, 125, 13), (14, 55, 13)): leaf(s, x0, 21, a, L, 2.4, LEAF2)
        m = {(x, y) for y in range(15, 29) for x in range(4, 21) if ((x + .5 - 12) / 7.5) ** 2 + ((y + .5 - 23) / 5.6) ** 2 <= 1
             or (abs(x + .5 - 12) <= 1.6 - (y - 15) * .0 and 16 <= y <= 19) or (abs(x + .5 - 12) <= 3.5 and 18 <= y <= 19)}
        s.put(m, ballcol(11, 22, 7.5, 6, ONI), ONI[3])
        for (x, y) in m:   # bulb stripes
            if x in (8, 12, 16) and 19 <= y <= 27 and s.px[(x, y)] != ONI[0]: s.px[(x, y)] = ONI[2]
        s.dot(8, 20, "#FFFFFF"); s.dot(9, 20, "#FFFFFF")
        for x in (10, 12, 14): s.dot(x, 29, "#E8D3B0")
    elif k == "blueberry":
        for (x, y, r) in ((7, 20, 5.5), (17, 20, 5.5), (12, 15, 6), (12, 22, 7)): s.put(ell(x, y, r, r * .85), ballcol(x, y, r, r, LEAF), LEAF[3])
        for (x, y) in ((5, 18), (9, 15), (14, 13), (18, 17), (8, 22), (13, 19), (17, 23), (11, 26), (5, 25)):
            ball(s, x, y, 2.4, 2.3, BLUE)
            s.dot(x, y + 1, BLUE[3])
    elif k == "grapes":
        stem(s, [(2, 28), (2, 3)], WOOD[1]); stem(s, [(21, 28), (21, 3)], WOOD[1]); stem(s, [(1, 4), (22, 4)], WOOD[2])
        for (x, y, a) in ((7, 6, 170), (17, 6, 10), (12, 5, 90)): leaf(s, x, y, a, 6, 5)
        stem(s, [(12, 5), (12, 8)], WOOD[2])
        rows = [(9, 5), (11, 4), (13, 3), (15, 2), (17, 1)]
        for ry, (n, _) in enumerate([(4, 0), (4, 0), (3, 0), (3, 0), (2, 0), (1, 0)]):
            for i in range(n):
                x = 12 - (n - 1) * 1.9 + i * 3.8 + (ry % 2) * .0; y = 10 + ry * 3.1
                ball(s, x, y, 2.1, 2.1, GRAPE)
        for (x, y) in ((4, 18), (19, 14)): sparkle(s, x, y, GRAPE[0])
    elif k == "apple":
        s.put({(x, y) for x in (11, 12, 13) for y in range(18, 29)}, lambda x, y: WOOD[0] if x == 11 else WOOD[1] if x == 12 else WOOD[2], WOOD[3])
        s.put(ell(12, 12, 10.5, 8), ballcol(12, 12, 10.5, 8, LEAF), LEAF[3])
        for (x, y) in ((6, 8), (17, 7), (12, 5)): s.dot(x, y, LEAF[0]); s.dot(x + 1, y, LEAF[0])
        for (x, y, r) in ((6, 15, 3.4), (17, 14, 3.4), (11.5, 18, 4), (14, 9, 3)):
            ball(s, x, y, r, r * .92, APPLE)
            s.dot(x, y - r * .92 - .2, WOOD[3]); s.dot(x + 1, y - r - .8, LEAF[1])
    elif k == "sunflower":
        stem(s, [(12, 28), (12, 12)]); stem(s, [(13, 28), (13, 12)], LEAF[2])
        leaf(s, 12, 24, 160, 7, 4.5); leaf(s, 13, 19, 20, 7, 4.5)
        petals = set()
        for i in range(12):
            a = i * math.pi / 6
            petals |= ell(12 + math.cos(a) * 6.2, 9 + math.sin(a) * 5.6, 2.3, 2.3)
        s.put(petals, lambda x, y: SUNP[0] if y < 7 else SUNP[2] if y > 12 else SUNP[1], SUNP[3])
        s.put(ell(12, 9, 4.4, 4), lambda x, y: SUNC[2] if (x + y) % 2 else SUNC[1], SUNC[3])
        s.dot(10, 7, SUNC[0]); s.dot(11, 7, SUNC[0])
    elif k == "tulip":
        for a in (120, 65): leaf(s, 12, 27, a, 12, 3.5, LEAF2)
        stem(s, [(12, 27), (12, 13)]); stem(s, [(12, 24), (6, 17)]); stem(s, [(12, 23), (18, 16)])
        tulip(s, 6, 14, TUL2); tulip(s, 18, 13, TUL3); tulip(s, 12, 9, TUL1)
        for (x, y) in ((2, 6), (21, 5)): sparkle(s, x, y, "#FFFFFF")
    elif k == "moon":
        glow = ell(12, 13, 11.5, 11) - ell(12, 13, 9.5, 9)
        for (x, y) in glow:
            if (x + y) % 2 == 0: s.dot(x, y, "#E4DAFF")
        for a in (165, 125, 55, 15): leaf(s, 12, 27, a, 7, 3.5, LEAF2)
        stem(s, [(12, 27), (12, 12)]); stem(s, [(12, 24), (6, 18)]); stem(s, [(12, 23), (18, 17)])
        daisy(s, 6, 17, 4.6); daisy(s, 18, 16, 4.6); daisy(s, 12, 8, 5.4)
        for (x, y) in ((3, 6), (21, 8)): sparkle(s, x, y, "#FFF6B8")

PLANTS = [("strawberry", "#FFE9A8"), ("rose", "#E7709A"), ("tomato", "#F5775F"), ("onion", "#D7A0D8"), ("blueberry", "#8DA6EC"),
          ("grapes", "#B48BE0"), ("apple", "#F26A78"), ("sunflower", "#B98159"), ("golden", "#FFD068"), ("tulip", "#FF9EC4"), ("moon", "#F1EEFF")]
def frames(k, seed):
    out = []
    s = Spr(); mound(s, 6, seed); out.append(s.img())
    s = Spr(); sprout(s, k); out.append(s.img())
    s = Spr(); mound(s, 5); grow(s, k); g = s; out.append(s.img())
    s = Spr(); mound(s, 6); ready(s, k); out.append(s.img())
    t = Spr()                                                    # thirsty: pale and drooping
    for (x, y) in sorted(g.px, key=lambda c: c[1], reverse=True):
        dy = 2 if y < 16 else 1 if y < 24 else 0
        t.px[(x, y + dy)] = DRY.get(g.px[(x, y)], g.px[(x, y)])
    out.append(t.img())
    out.append(g.img())                                          # bugs: overlay added in the sheet
    return out
if __name__ == "__main__":
    sheet = Image.new("RGBA", (W * 6, H * len(PLANTS)), (0, 0, 0, 0))
    for r, (k, seed) in enumerate(PLANTS):
        for c, im in enumerate(frames(k, seed)): sheet.alpha_composite(im, (c * W, r * H))
    sheet.save(os.path.join(HERE, "plants_sheet.png"))
    bed = (226, 190, 160, 255)
    pv = Image.new("RGBA", (W * 6 + 14, H * len(PLANTS) + 2 * len(PLANTS)), (200, 230, 180, 255))
    for r in range(len(PLANTS)):
        for c in range(6):
            tile = Image.new("RGBA", (W, H), bed)
            tile.alpha_composite(sheet.crop((c * W, r * H, (c + 1) * W, (r + 1) * H)))
            pv.alpha_composite(tile, (c * (W + 2) + 1, r * (H + 2) + 1))
    pv.resize((pv.width * 4, pv.height * 4), Image.NEAREST).save(os.path.join(HERE, "plants_preview.png"))
    print("ok")
