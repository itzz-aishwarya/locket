"""Detailed app avatar (decision 68), 64 x 96 art px: the same items as the in-game avatar, drawn with more pixels.
Rounded light-from-top-left shading (4-5 tone ramps, warm highlights, purple-leaning shadows), coloured inner
outlines with an ink silhouette, hair strands and a shine band, big layered eyes, blush, outfit folds and lace.
This first pass draws one look (the default: pigtails, sparkly eyes, frock) as the quality sample.
Run: python art/gen_avatar_hd.py  -> art/avatar_hd_sample.png (and a 6x preview)"""
import math, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 96
INK = '#5A3A57'

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def ramp(base, shadow='#7B6AA8', deep='#4A3266'):
    """hi, light, base, shade, deep: highlights warm toward cream, shadows cool (periwinkle/plum), never grey."""
    return [mix(base, '#FFF8EC', .62), mix(base, '#FFF8EC', .3), base, mix(base, shadow, .22), mix(base, deep, .42)]

def ell(cx, cy, rx, ry): return {(x, y) for y in range(H) for x in range(W) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def rect(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}
def poly(pts):
    out = set()
    for y in range(H):
        for x in range(W):
            px, py, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def mirror(m): return {(W - 1 - x, y) for (x, y) in m}

class Canvas:
    def __init__(self): self.px = {}
    def fill(self, mask, colour):
        for c in mask: self.px[c] = colour
    def sphere(self, mask, r, cx, cy, rx, ry, light=(-.55, -.65, .52), bands=(.78, .5, .12, -.25)):
        """Shade a roughly round shape as if lit from the top left: hi / light / base / shade / deep."""
        lx, ly, lz = light; n = math.sqrt(lx * lx + ly * ly + lz * lz); lx, ly, lz = lx / n, ly / n, lz / n
        for (x, y) in mask:
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            dz = math.sqrt(max(0, 1 - min(1, dx * dx + dy * dy)))
            i = dx * lx + dy * ly + dz * lz
            k = 0 if i > bands[0] else 1 if i > bands[1] else 2 if i > bands[2] else 3 if i > bands[3] else 4
            self.px[(x, y)] = r[k]
    def flat(self, mask, r, up=1, down=3):
        """Flat-ish cloth/skin: base, a light edge at the top-left, a shade edge at the bottom-right."""
        for (x, y) in mask:
            k = 2
            if (x + 1, y) not in mask or (x, y + 1) not in mask or (x + 1, y + 1) not in mask: k = down
            elif (x - 1, y) not in mask or (x, y - 1) not in mask: k = up
            self.px[(x, y)] = r[k]
    def outline(self, mask, colour, only_outside_of=None):
        """A 1 px line around a shape (pixels just outside it), not drawn over 'only_outside_of'."""
        keep = only_outside_of or set()
        for (x, y) in list(mask):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                c = (x + dx, y + dy)
                if c not in mask and c not in keep and 0 <= c[0] < W and 0 <= c[1] < H: self.px[c] = colour
    def save(self, path, scale=1):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for (x, y), c in self.px.items():
            if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), hx(c) + (255,))
        if scale > 1: im = im.resize((W * scale, H * scale), Image.NEAREST)
        im.save(path)

# ---------- the default look ----------
SKIN = ramp('#EDBE9C', '#C0607A', '#7A3A4A')  # tone 4: warm rosy shadows
HAIR = ramp('#F7B9CB')              # pink
EYE = '#6B4632'                     # brown
CLOTH = ramp('#C3E8D2')             # mint frock
CREAM = ramp('#FFF6EA')
RIBBON = ramp('#E98AA8')
SHOE = ramp('#E98AA8')

cv = Canvas()
shapes = set()   # everything drawn, for the ink silhouette at the end

# Back hair (behind everything): the mass behind the head and the two pigtails.
back = ell(32, 33, 23, 21)
tails = set()
for side in (1, -1):
    t = set()
    for k in range(9):          # a curving chain of blobs that hangs from the side of the head and flicks outward
        a = k / 8
        cx = 32 + side * (21 + 5.5 * math.sin(a * 2.2) - 2 * a)
        cy = 34 + a * 34
        r = 6.2 - a * 2.6
        t |= ell(cx, cy, r, r * 1.05)
    tails |= t
cv.sphere(back, [HAIR[3], HAIR[3], HAIR[3], HAIR[4], HAIR[4]], 32, 30, 23, 21)
for side in (1, -1):
    t = {c for c in tails if (c[0] - 32) * side > 0}
    cv.sphere(t, HAIR, 32 + side * 24, 46, 8, 22)
    for k in range(1, 5):       # strand lines down each tail
        x0 = 32 + side * (19 + k * 1.4)
        for y in range(40, 70):
            x = round(x0 + side * 4 * math.sin((y - 36) / 14))
            if (x, y) in t and (y + k) % 7 < 4: cv.px[(x, y)] = HAIR[3]
cv.outline(tails | back, HAIR[4])
shapes |= tails | back

# Body: legs and socks, shoes, then the frock and arms.
legs = rect(26, 80, 29, 89) | rect(34, 80, 37, 89)
cv.flat(legs, SKIN, up=2)
socks = rect(26, 86, 29, 89) | rect(34, 86, 37, 89)
cv.flat(socks, CREAM, up=0)
for x in (26, 34): cv.fill({(x + 1, 86), (x + 2, 86)}, CREAM[1])
shoes = ell(27.4, 91.5, 3.6, 2.4) | ell(35.6, 91.5, 3.6, 2.4)
cv.sphere(shoes, SHOE, 31.5, 90, 9, 4)
cv.fill({(26, 90), (34, 90)}, '#FFFFFF')                       # shine
cv.fill({(x, 88) for x in (26, 27, 28, 29, 34, 35, 36, 37)}, SHOE[3])  # strap
shapes |= legs | shoes

arms = poly([(20, 52), (24, 54), (21, 66), (17, 66)]) | mirror(poly([(20, 52), (24, 54), (21, 66), (17, 66)]))
cv.flat(arms, SKIN)
hands = ell(18.6, 67.2, 2.8, 2.6) | ell(45.4, 67.2, 2.8, 2.6)
cv.sphere(hands, SKIN, 32, 66, 16, 3)
shapes |= arms | hands

skirt = poly([(23, 60), (41, 60), (51, 81), (13, 81)])
cv.flat(skirt, CLOTH, up=1, down=3)
for i, x0 in enumerate((19, 25, 32, 39, 45)):          # soft folds fanning out from the waist
    for y in range(64, 81):
        x = round(32 + (x0 - 32) * (y - 56) / 25)
        if (x, y) in skirt:
            cv.px[(x, y)] = CLOTH[3] if i != 1 else CLOTH[1]
            if i != 1 and (x - 1, y) in skirt and y > 70: cv.px[(x - 1, y)] = CLOTH[1]   # lit side of each fold
lace = set()
for x in range(12, 53):                                    # scalloped lace hem
    for y in (81, 82, 83):
        if (y == 81) or (y == 82 and x % 3 != 0) or (y == 83 and x % 3 == 1):
            if 12 + (y - 81) <= x <= 52 - (y - 81): lace.add((x, y))
cv.fill(lace, CREAM[1])
cv.fill({(x, 82) for x in range(13, 52) if x % 3 == 1}, CREAM[3])
bodice = poly([(23, 50), (41, 50), (42, 61), (22, 61)])
cv.flat(bodice, CLOTH, up=1, down=3)
cv.fill({(x, 60) for x in range(22, 43)}, CLOTH[3])           # waist seam
sleeves = ell(21, 54, 5.2, 4.6) | ell(43, 54, 5.2, 4.6)
for cx in (21, 43): cv.sphere({c for c in sleeves if abs(c[0] - cx) < 7}, CLOTH, cx, 53, 5.2, 4.6)
cv.fill({(x, 58) for x in range(17, 26)} | {(x, 58) for x in range(39, 48)}, CREAM[2])  # sleeve cuffs
collar = ell(28.5, 51.4, 4.6, 2.6) | ell(35.5, 51.4, 4.6, 2.6)
cv.flat(collar, CREAM, up=0)
bow = {(29, 53), (30, 53), (30, 54), (29, 55), (30, 55), (31, 54), (32, 54), (33, 53), (34, 53), (33, 54), (33, 55), (34, 55)}
cv.fill(bow, RIBBON[2]); cv.fill({(31, 54), (32, 54)}, RIBBON[4]); cv.fill({(29, 53), (33, 53)}, RIBBON[1])
for y in (57, 59): cv.fill({(32, y)}, CREAM[0])                 # buttons
shapes |= skirt | lace | bodice | sleeves | collar
cv.outline(skirt | bodice | sleeves, CLOTH[4], only_outside_of=shapes - (skirt | bodice | sleeves))

# Head: neck shadow, face, ears.
neck = rect(29, 46, 35, 50)
cv.flat(neck, SKIN); cv.fill({(x, 48) for x in range(29, 36)} | {(x, 49) for x in range(30, 35)}, SKIN[3])
head = ell(32, 32, 18.5, 16.5)
cv.flat(head, SKIN, up=1, down=3)
shapes |= neck | head

# Eyes: lash line, a gradient iris, two highlights, a lower lash; brows sit under the bangs.
IRIS = ramp(EYE)
def eye(cx, flip):
    top = 35
    rows_ = [
        '..KKKKKKK.K',
        '.KKKKKKKKK.',
        'KDDDDDDDDK.',
        'KWWDPPDDDK.',
        'KWWDPPPDDK.',
        'KIIIPPPIIK.',
        'KIIIIIIIIK.',
        '.KILLLLIK..',
        '..KLLLLK...',
        '...KKKK....',
    ]
    pal = {'K': '#3B2233', 'I': IRIS[2], 'D': IRIS[3], 'L': IRIS[1], 'P': mix(EYE, '#2A1822', .6), 'W': '#FFFFFF'}
    for j, r in enumerate(rows_):
        for i, ch in enumerate(r):
            if ch == '.': continue
            x = cx - 5 + (10 - i if flip else i)
            cv.px[(x, top + j)] = pal[ch]
    cv.px[(cx + (2 if not flip else -3), top + 6)] = '#FFFFFF'              # small lower highlight
eye(22, False); eye(42, True)
for (x0, x1) in ((16, 20), (44, 48)):                                     # blush with a little shine
    cv.fill({(x, y) for x in range(x0, x1 + 1) for y in (46, 47)}, mix(SKIN[2], '#F27C9A', .45))
    cv.px[(x0 + 1, 46)] = mix(SKIN[1], '#FFFFFF', .4)
cv.fill({(31, 47), (33, 47)}, '#B8566E'); cv.fill({(32, 48)}, '#B8566E')             # a small cat-like smile

# Front hair: a rounded cap with scalloped bangs, side locks that frame the face, strands and a shine band.
cap = ell(32, 27, 21.5, 17)
bang_edge = lambda x: 30 + 4 * (1 - abs(((x - 13) % 7) - 3.5) / 3.5) ** 1.6 + (0 if 17 < x < 47 else -3)
front = {(x, y) for (x, y) in cap if y < bang_edge(x)}
locks = poly([(11, 24), (19, 25), (17, 46), (13, 49), (11, 40)]) | mirror(poly([(11, 24), (19, 25), (17, 46), (13, 49), (11, 40)]))
front |= locks
cv.sphere(front, HAIR, 30, 22, 22, 18, bands=(.82, .52, .1, -.35))
for x0 in (16, 22, 27, 33, 38, 44, 49):                                   # strand separations
    for y in range(12, 31):
        x = round(x0 + (x0 - 32) * (y - 12) / 40)
        if (x, y) in front and (x, y + 1) in front and y > 16 + abs(x0 - 32) // 4: cv.px[(x, y)] = HAIR[3]
for x in range(17, 46):                                                   # the shine band ("angel ring")
    y = round(17 - 5 * math.sin((x - 17) / 28 * math.pi)) + 2
    for yy in (y, y + 1):
        if (x, yy) in front and x % 5 != 0: cv.px[(x, yy)] = HAIR[0]
cv.outline(front, HAIR[4], only_outside_of=head - front)
for (x, y) in head - front:                                               # a soft shadow the bangs cast on the face
    if (x, y - 1) in front or (x, y - 2) in front or ((x - 1, y) in front and x > 32) or ((x + 1, y) in front and x < 32):
        if cv.px.get((x, y)) in (SKIN[1], SKIN[2]): cv.px[(x, y)] = SKIN[3]
shapes |= front
for cx, cy in ((12, 23), (52, 23)):                                       # bows where the pigtails tie
    loops = poly([(cx, cy), (cx - 5, cy - 3), (cx - 6, cy + 1), (cx - 4, cy + 3)]) | poly([(cx, cy), (cx + 5, cy - 3), (cx + 6, cy + 1), (cx + 4, cy + 3)])
    tails_ = poly([(cx, cy + 1), (cx - 3, cy + 7), (cx - 1, cy + 7)]) | poly([(cx, cy + 1), (cx + 3, cy + 7), (cx + 1, cy + 7)])
    cv.flat(tails_, RIBBON, up=2, down=3)
    cv.sphere(loops, RIBBON, cx, cy - 1, 7, 4)
    cv.fill(ell(cx + .5, cy + .5, 1.6, 1.6), RIBBON[3]); cv.px[(cx, cy)] = RIBBON[1]
    cv.outline(loops | tails_, RIBBON[4], only_outside_of=shapes)
    shapes |= loops | tails_

# Ink silhouette around the whole figure.
cv.outline(shapes, INK)
cv.save(os.path.join(HERE, 'avatar_hd_sample.png'))
cv.save(os.path.join(HERE, 'avatar_hd_sample_x6.png'), 6)
print('ok')
