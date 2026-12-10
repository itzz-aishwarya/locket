"""The things each world pushes onto its hearts (the Gift shop keeps its gift boxes, in gen_art.py):
  Bakery       cherry cake, cupcake, macaron stack, cookie jar
  Flower shop  potted tulip, rose, daisy, sunflower
  Toy room     ABC block, teddy bear, beach ball, toy drum
  Moon garden  paper lantern, star jar, crystal, glowing mushroom
Each is drawn on a 44 x 44 cell in the sprite's style: built from parts, every part outlined in the dark ink with a
highlight just inside its top-left edge and shade on its bottom-right (light from the top left). On a heart it glows
pink with sparkles and a little heart tag, like a wrapped gift. Used by gen_art.py for each world's tile sheet."""
from PIL import Image

T, K = 44, '#3A2230'

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def ell(cx, cy, rx, ry): return {(x, y) for y in range(T) for x in range(T) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def box(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1) for x in range(x0, x1)}
def poly(pts):
    out = set()
    for y in range(T):
        for x in range(T):
            px_, py_, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py_) != (y2 > py_) and px_ < (x2 - x1) * (py_ - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))

class Art:
    def __init__(self): self.px, self.solid = {}, set()
    def part(self, mask, base, shade=None, hi=None, line=True):
        """One part: base colour, shade on its bottom-right, a highlight just inside its top-left edge, an ink outline."""
        if not mask: return
        xs = [x for x, _ in mask]; ys = [y for _, y in mask]
        x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
        for (x, y) in mask:
            u, v = (x + .5 - x0) / (x1 - x0), (y + .5 - y0) / (y1 - y0)
            c = base
            if shade and (u > .72 or v > .8): c = shade
            if hi and (x - 1, y - 1) in mask and (x - 2, y - 2) not in mask and u < .6 and v < .6: c = hi
            self.px[(x, y)] = c
        if line:
            for (x, y) in mask:
                if any((x + dx, y + dy) not in mask for dx, dy in N4): self.px[(x, y)] = K
        self.solid |= mask
    def dots(self, pts, c):
        for p in pts: self.px[p] = c
    def image(self, wrapped=False):
        im = Image.new('RGBA', (T, T))
        bottom = max(y for _, y in self.solid)
        xs = [x for x, _ in self.solid]
        for x in range(min(xs) + 2, max(xs) - 1):   # a soft shadow on the floor
            if bottom + 1 < T: im.putpixel((x, min(T - 1, bottom + 1)), (90, 58, 87, 60))
        if wrapped:   # glowing on its heart
            halo = {(x + dx, y + dy) for (x, y) in self.solid for dx in range(-2, 3) for dy in range(-2, 3)} - self.solid
            for (x, y) in halo:
                if 0 <= x < T and 0 <= y < T: im.putpixel((x, y), (247, 185, 203, 170))
        for (x, y), c in self.px.items():
            if 0 <= x < T and 0 <= y < T: im.putpixel((x, y), hx(c))
        if wrapped:
            tag = ell(32, 32, 4.5, 4)
            for p in tag: im.putpixel(p, hx('#F06C9B'))
            for (x, y) in tag:
                if any((x + dx, y + dy) not in tag for dx, dy in N4): im.putpixel((x, y), hx(K))
            for (sx, sy) in ((3, 4), (40, 3), (41, 24)):
                for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): im.putpixel((sx + dx, sy + dy), hx('#FFFFFF'))
        return im

# ---------- Bakery ----------
def cake():
    a = Art()
    a.part(ell(22, 39, 17, 3), '#FFFFFF', '#E6DDE8')                                   # the plate
    a.part(box(8, 25, 37, 39), '#F7B9CB', '#E98AA8', '#FFD6E2')                        # bottom tier
    a.part(box(8, 23, 37, 28) | ell(12, 28, 2, 2.2) | ell(20, 28.5, 2, 2.6) | ell(28, 28, 2, 2.2) | ell(34, 28.5, 1.8, 2.4), '#FFF6EE', '#EADFD5')  # icing drips
    a.part(box(13, 14, 32, 24), '#FFF6EE', '#EADFD5', '#FFFFFF')                       # top tier
    a.part(box(13, 12, 32, 17) | ell(17, 17, 1.8, 2) | ell(25, 17.5, 1.8, 2.3), '#F7B9CB', '#E98AA8')  # pink icing
    a.part(ell(22.5, 9, 3.6, 3.6), '#E0495E', '#B8323F', '#FF9AA8')                    # the cherry
    a.dots([(23, 4), (24, 3), (25, 3)], K)
    a.dots([(16, 31), (22, 33), (29, 31), (12, 35), (32, 35)], '#FFFFFF')               # sprinkles
    return a
def cupcake():
    a = Art()
    wrap = poly([(10, 26), (34, 26), (31, 40), (13, 40)])
    a.part(wrap, '#9FD3F0', '#7FBCE0')
    a.dots([(x, y) for (x, y) in wrap if x % 4 == 0 and (x - 1, y) in wrap and (x + 1, y) in wrap and 27 < y < 39], '#7FBCE0')
    a.part(ell(22, 23, 13, 5.5), '#FFE3EC', '#F4B6CB', '#FFFFFF')
    a.part(ell(22, 17, 10, 5), '#FFE3EC', '#F4B6CB', '#FFFFFF')
    a.part(ell(22, 11.5, 6.5, 4.5), '#FFE3EC', '#F4B6CB', '#FFFFFF')
    a.part(ell(22, 6.5, 3, 3), '#E0495E', '#B8323F', '#FF9AA8')
    a.dots([(15, 22), (27, 21), (20, 16), (25, 17), (18, 23)], '#9ED9BE'); a.dots([(23, 22), (17, 17), (29, 23)], '#FFD86A')
    return a
def macarons():
    a = Art()
    for y, (c, s) in zip((33, 23, 13), (('#C3E8D2', '#9CCFB4'), ('#F7B9CB', '#E98AA8'), ('#DCCBF2', '#B9A0E0'))):
        a.part(ell(22, y + 3, 14, 4), c, s)
        a.part(box(10, y, 35, y + 2), '#FFF6EE', None, None, False)
        a.part(ell(22, y - 2, 14, 4), c, s, '#FFFFFF')
    return a
def cookie_jar():
    a = Art()
    a.part(box(10, 14, 35, 40) - {(10, 14), (34, 14), (10, 39), (34, 39)}, '#E8F4FB', '#C7E3F7', '#FFFFFF')   # the glass
    for (cx, cy) in ((17, 33), (27, 34), (22, 26), (16, 22), (28, 24)):
        a.part(ell(cx, cy, 4, 3.2), '#D9A066', '#B5834E')
        a.dots([(cx - 1, cy - 1), (cx + 1, cy)], '#6B4632')
    a.part(box(12, 9, 33, 15), '#F7B9CB', '#E98AA8', '#FFD6E2')                       # lid
    a.part(ell(22.5, 8, 3, 2.5), '#E98AA8', '#C96F8E')                                 # knob
    return a

# ---------- Flower shop ----------
def pot(a):
    a.part(poly([(13, 27), (32, 27), (29, 40), (16, 40)]), '#E58A5E', '#C96E45')
    a.part(box(11, 24, 34, 29), '#F0A07A', '#D98258', '#FFC4A6')
def stem(a, top=12):
    a.part(box(21, top, 24, 25), '#6DBE6A', '#4E9E4E', None, False)
    a.part(ell(16, 20, 4.5, 2.2), '#8ED07A', '#6DBE6A'); a.part(ell(29, 19, 4.5, 2.2), '#8ED07A', '#6DBE6A')
def tulip():
    a = Art(); pot(a); stem(a)
    a.part(poly([(15, 4), (18, 8), (22, 3), (26, 8), (29, 4), (29, 12), (26, 15), (18, 15), (15, 12)]), '#F0566E', '#C93D55', '#FF95A6')
    return a
def rose():
    a = Art(); pot(a); stem(a)
    a.part(ell(22.5, 10, 7.5, 6.5), '#F49AB8', '#E06C92', '#FFD0E0')
    a.dots([(21, 8), (22, 8), (23, 8), (24, 9), (24, 10), (23, 11), (21, 11), (20, 10), (22, 10)], '#C9557C')
    return a
def daisy():
    a = Art(); pot(a); stem(a, 14)
    for (dx, dy) in ((0, -5), (5, -2), (4, 4), (-4, 4), (-5, -2)):
        a.part(ell(22.5 + dx, 10 + dy, 3.4, 3.4), '#FFFFFF', '#E6DDE8')
    a.part(ell(22.5, 10, 3.4, 3.4), '#FFD86A', '#F2B740')
    return a
def sunflower():
    a = Art(); pot(a); stem(a, 14)
    a.part(ell(22.5, 10, 9, 8.5), '#FFD24A', '#F2B230', '#FFF1B8')
    a.dots([(22, 1), (30, 9), (14, 10), (22, 18), (16, 4), (28, 4), (16, 16), (28, 16)], K)
    a.part(ell(22.5, 10, 4.2, 4), '#8A5A2B', '#6B4320')
    return a

# ---------- Toy room ----------
def block():
    a = Art()
    a.part(poly([(8, 17), (31, 17), (37, 11), (14, 11)]), '#FFD6E2', '#F7B9CB')        # top
    a.part(poly([(31, 17), (37, 11), (37, 34), (31, 40)]), '#E98AA8', '#C96F8E')       # side
    a.part(box(8, 17, 32, 41), '#F7B9CB', '#E98AA8', '#FFE3EC')                        # front
    A = ['..XX..', '.X..X.', 'X....X', 'XXXXXX', 'X....X', 'X....X', 'X....X']
    a.dots([(15 + x, 24 + y) for y, r in enumerate(A) for x, ch in enumerate(r) if ch == 'X'], '#FFFFFF')
    return a
def teddy():
    a = Art()
    a.part(ell(12, 36, 4, 3.4), '#C98A5A', '#A86E44'); a.part(ell(33, 36, 4, 3.4), '#C98A5A', '#A86E44')   # feet
    a.part(ell(22.5, 30, 10, 9), '#C98A5A', '#A86E44', '#E0AA7C')                       # body
    a.part(ell(22.5, 32, 5, 4.5), '#F2D8BE', '#E0BC9A', None, False)                    # tummy
    a.part(ell(9.5, 8, 4, 4), '#C98A5A', '#A86E44'); a.part(ell(35.5, 8, 4, 4), '#C98A5A', '#A86E44')       # ears
    a.part(ell(22.5, 15, 11, 9.5), '#C98A5A', '#A86E44', '#E0AA7C')                     # head
    a.part(ell(22.5, 19, 4.5, 3.2), '#F2D8BE', '#E0BC9A', None, False)                  # muzzle
    a.dots([(18, 13), (18, 14), (27, 13), (27, 14), (21, 18), (22, 18), (23, 18), (24, 18), (22, 19), (23, 19)], K)
    a.dots([(16, 17), (29, 17)], '#F49AB8')
    a.part(box(18, 24, 28, 27), '#F06C9B', '#C94E7C')                                   # bow tie
    return a
def ball():
    a = Art()
    m = ell(22.5, 24, 16, 16)
    a.part(m, '#FFFFFF', '#E6DDE8', '#FFFFFF')
    cols = ['#F0566E', '#FFFFFF', '#7FBCE0', '#FFFFFF', '#FFD86A', '#FFFFFF']
    for (x, y) in m:
        if a.px[(x, y)] == K: continue
        band = int(((x - 6.5) + abs(y - 24) * .35) // 5.5) % 6
        c = cols[band]
        if c != '#FFFFFF': a.px[(x, y)] = c
    a.dots([(15, 13), (16, 13), (14, 14)], '#FFFFFF')
    return a
def drum():
    a = Art()
    a.part(box(8, 18, 37, 39), '#E0495E', '#B8323F', '#FF7A8C')
    a.dots([(x, y) for x in range(9, 36) for y in range(22, 36) if (y - 22) == abs(((x - 9) % 8) - 4) * 3 or (y - 23) == abs(((x - 9) % 8) - 4) * 3], '#FFF6EE')
    a.part(box(8, 34, 37, 39), '#FFD86A', '#F2B740')
    a.part(ell(22.5, 18, 14.5, 4.5), '#FFF6EE', '#EADFD5', '#FFFFFF')
    for i in range(11):   # two drumsticks crossed over the drum
        a.dots([(13 + i, 13 - i), (14 + i, 13 - i), (32 - i, 13 - i), (31 - i, 13 - i)], '#B5834E')
    a.part(ell(24.5, 2.5, 2, 2), '#FFF6EE'); a.part(ell(20.5, 2.5, 2, 2), '#FFF6EE')
    return a

# ---------- Moon garden ----------
def lantern():
    a = Art()
    a.dots([(22, y) for y in range(1, 9)], K)
    a.part(box(16, 8, 29, 12), '#B56A3A', '#8E4F28')
    m = ell(22.5, 23, 13, 12)
    a.part(m, '#FFD86A', '#F2B740', '#FFF1B8')
    a.dots([(x, y) for (x, y) in m if x in (16, 22, 29) and a.px[(x, y)] != K], '#E0A030')
    a.part(box(17, 34, 28, 38), '#B56A3A', '#8E4F28')
    a.dots([(22, 38), (22, 39), (21, 40), (23, 40)], '#F06C9B')
    return a
def star_jar():
    a = Art()
    a.part(box(11, 14, 34, 40) - {(11, 14), (33, 14), (11, 39), (33, 39)}, '#2E3A6B', '#232D55', '#46558F')
    for (cx, cy) in ((17, 22), (27, 20), (22, 29), (15, 34), (29, 33), (23, 18)):
        a.dots([(cx, cy - 1), (cx - 1, cy), (cx, cy), (cx + 1, cy), (cx, cy + 1)], '#FFD86A')
    a.dots([(19, 26), (26, 27), (24, 36), (13, 28), (31, 25)], '#FFF1B8')
    a.part(box(13, 9, 32, 15), '#8E6CC4', '#6E4FA8', '#B9A0E0')
    a.part(ell(22.5, 8, 3, 2.4), '#B9A0E0', '#8E6CC4')
    return a
def crystal():
    a = Art()
    a.part(poly([(10, 26), (15, 18), (19, 26), (17, 40), (12, 40)]), '#C7E3F7', '#8FBCE3', '#FFFFFF')
    a.part(poly([(22.5, 3), (32, 15), (29, 40), (16, 40), (13, 15)]), '#B9A0E0', '#8E6CC4', '#DCCBF2')
    a.dots([(22, y) for y in range(6, 38)] + [(x, 15) for x in range(15, 31)], '#DCCBF2')
    a.part(poly([(30, 30), (34, 22), (38, 30), (36, 40), (31, 40)]), '#F7B9CB', '#E98AA8', '#FFFFFF')
    return a
def mushroom():
    a = Art()
    a.part(box(16, 20, 29, 40) - {(16, 39), (28, 39)}, '#FFF6EE', '#E6DDE8', '#FFFFFF')
    cap = {(x, y) for (x, y) in ell(22.5, 20, 16, 15) if y <= 22}
    a.part(cap, '#7FC8F0', '#4FA3D6', '#C7EEFF')
    for (cx, cy, r) in ((15, 14, 2.6), (24, 10, 3), (30, 16, 2.2), (20, 18, 1.8)):
        a.part(ell(cx, cy, r, r), '#E8FBFF', None, None, False)
    a.dots([(20, 30), (25, 30)], K); a.dots([(22, 32), (23, 32)], K)
    return a

THEMES = {2: [cake, cupcake, macarons, cookie_jar], 3: [tulip, rose, daisy, sunflower],
          4: [block, teddy, ball, drum], 5: [lantern, star_jar, crystal, mushroom]}
def items(world):
    """The world's 4 things, then the same 4 on their hearts."""
    arts = [f() for f in THEMES[world]]
    return [a.image() for a in arts] + [a.image(True) for a in arts]
