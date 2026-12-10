"""Petal Dash parallax backgrounds: per world a sky, a far layer and a near layer, each 422 x 195 art px (one full
screen at 2x) and seamless left to right (shapes wrap round, waves use whole periods of 422).
Background shapes use a soft tinted outline instead of the ink (like the garden's clouds), so the level in front reads
first. Suggested scroll speeds: sky 0.1, far 0.3, near 0.6 of the camera."""
import math
from PIL import Image
from dash_lib import *

W, H = 422, 195
TAU = math.pi * 2


class Layer:
    def __init__(self, opaque=None):
        self.im = Image.new('RGBA', (W, H), hx(opaque) if opaque else (0, 0, 0, 0))
    def put(self, x, y, c):
        if 0 <= y < H: put(self.im, x % W, y, c)
    def shape(self, mask, base, hi=None, sh=None, line=None, hi_rows=1, sh_rows=2):
        """Fill a (wrapping) mask: a lighter rim along its top, a shade band along its bottom/right, a soft outline."""
        m = {(x % W, y) for (x, y) in mask if 0 <= y < H}
        has = lambda x, y: (x % W, y) in m or y >= H
        for (x, y) in m:
            c = base
            if sh and any(not has(x + d, y) for d in range(1, sh_rows + 1)) or sh and any(not has(x, y + d) for d in range(1, sh_rows + 1)): c = sh
            if hi and any(not has(x, y - d) for d in range(1, hi_rows + 1)): c = hi
            if line and any(not has(x + dx, y + dy) for dx, dy in N4): c = line
            self.im.putpixel((x, y), hx(c) if isinstance(c, str) else c)
        return m

def bands(layer, stops):
    """stops: [(y_start, colour), ...] flat horizontal bands, no dithering."""
    for i, (y0, c) in enumerate(stops):
        y1 = stops[i + 1][0] if i + 1 < len(stops) else H
        for y in range(y0, y1):
            for x in range(W): layer.im.putpixel((x, y), hx(c))

def wave(x, base, parts):
    return base + sum(a * math.sin(TAU * k * x / W + ph) for (k, a, ph) in parts)
def under(fn, x0=0, x1=W):
    return {(x, y) for x in range(x0, x1) for y in range(max(0, int(fn(x))), H)}
def cloud_mask(cx, cy, s):
    """A pixel cumulus about 6s wide: three puffs on a flat bottom."""
    m = ell(cx, cy, 1.6 * s, 1.1 * s) | ell(cx - 1.6 * s, cy + .3 * s, 1.2 * s, .8 * s) | ell(cx + 1.7 * s, cy + .35 * s, 1.1 * s, .75 * s) | ell(cx + .4 * s, cy - .6 * s, 1.1 * s, .9 * s)
    return {(x, y) for (x, y) in m if y <= cy + .9 * s}
def twinkle(layer, x, y, c='#FFFFFF', arm=None, big=False):
    layer.put(x, y, c)
    for dx, dy in N4: layer.put(x + dx, y + dy, arm or c)
    if big:
        for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)): layer.put(x + dx, y + dy, arm or c)
def rnd_pts(seed, n, x0, x1, y0, y1, gap=10):
    import random
    r = random.Random(seed); pts = []
    while len(pts) < n:
        p = (r.randrange(x0, x1), r.randrange(y0, y1))
        if all(min(abs(p[0] - q[0]), W - abs(p[0] - q[0])) + abs(p[1] - q[1]) > gap for q in pts): pts.append(p)
    return pts


# ---------- Candy Clouds ----------
def candy():
    sky = Layer()
    bands(sky, [(0, '#F4C2D8'), (26, '#F7CCDF'), (52, '#F9D6E5'), (80, '#FBDFEB'), (110, '#FDE8F0'), (142, '#FEF0F5')])
    # a pastel rainbow arching over the sky
    cx, cy = 300, 170
    for i, c in enumerate(['#F7B9CB', '#FFD3B5', '#FFE6A1', '#C3E8D2', '#C7E3F7', '#D9C6F2']):
        r0 = 118 - i * 6
        for x in range(cx - r0 - 1, cx + r0 + 2):
            for y in range(0, cy):
                d = math.hypot(x + .5 - cx, y + .5 - cy)
                if r0 - 6 < d <= r0: sky.put(x, y, mix(c, '#FFFFFF', .25))
    for (x, y, s) in ((40, 36, 6), (150, 22, 5), (238, 60, 4), (380, 30, 7), (100, 74, 3.5)):
        sky.shape(cloud_mask(x, y, s), '#FFFFFF', None, '#F9E3EC', '#EBC2D4', sh_rows=1)
    for (x, y) in rnd_pts(3, 14, 0, W, 6, 110, 26): twinkle(sky, x, y, '#FFFFFF', '#FFF1B8')

    far = Layer()
    # a candy castle far away
    def castle(x0):
        m = box(x0, 96, x0 + 50, 140) | box(x0 + 6, 78, x0 + 16, 140) | box(x0 + 34, 78, x0 + 44, 140) | box(x0 + 19, 66, x0 + 31, 140)
        roofs = poly([(x0 + 4, 79), (x0 + 11, 62), (x0 + 18, 79)]) | poly([(x0 + 32, 79), (x0 + 39, 62), (x0 + 46, 79)]) | poly([(x0 + 17, 67), (x0 + 25, 46), (x0 + 33, 67)])
        far.shape(m, '#EADCF6', '#F5EEFB', '#DCC9EE', '#C9B3E2')
        far.shape(roofs, '#F7C6D8', '#FCE0EA', '#EFADC5', '#DE9BB6')
        for (wx, wy) in ((x0 + 10, 88), (x0 + 38, 88), (x0 + 24, 78), (x0 + 24, 110)):
            far.shape(rbox(wx, wy, wx + 3, wy + 5, 1), '#FFF1B8', None, None, None)
        far.shape(heart(x0 + 25, 44, 2), '#F49AB8', None, None, None)
    castle(150)
    bank = under(lambda x: wave(x, 138, [(3, 6, 0), (7, 3, 1.3), (13, 2, .4)]))
    for k in range(18):   # rounded tops: puffs along the bank's top edge
        bx = k * W / 18 + 6
        bank |= ell(bx, wave(bx, 138, [(3, 6, 0), (7, 3, 1.3), (13, 2, .4)]) + 2, 13, 9)
    far.shape(bank, '#F9DDE8', '#FDEEF3', None, '#EDC0D2')

    near = Layer()
    for (x, h, c) in ((40, 120, '#F49AB8'), (205, 128, '#C3E8D2'), (330, 116, '#CBB4EE')):   # lollipop trees
        near.shape(box(x - 1, h, x + 2, 175), '#FFFFFF', None, '#EDE2EA', '#D9B8C8')
        near.shape(ell(x + .5, h - 8, 11, 11), lite(c, .2), lite(c, .55), c, mix(c, INK, .25))
        for (x2, y2) in ell(x + .5, h - 8, 7, 7) - ell(x + .5, h - 8, 5, 5):
            if (math.atan2(y2 - h + 8, x2 - x) * 2) % TAU < 3: near.put(x2, y2, '#FFFFFF')
    puffs = under(lambda x: wave(x, 168, [(5, 4, .7), (11, 3, 2.1), (2, 3, 0)]))
    for k in range(24):
        bx = k * W / 24 + 3
        puffs |= ell(bx, wave(bx, 168, [(5, 4, .7), (11, 3, 2.1), (2, 3, 0)]) + 2, 10, 8)
    near.shape(puffs, '#FFFFFF', None, '#F7E1EA', '#E7B8CB')
    return [sky.im, far.im, near.im]


# ---------- Strawberry Fields ----------
def berry():
    sky = Layer()
    bands(sky, [(0, '#A9D6F2'), (30, '#B6DDF4'), (60, '#C3E3F6'), (92, '#D0EAF8'), (124, '#DCF0FA'), (156, '#E8F5FB')])
    for r, c in ((30, '#E9F3D8'), (24, '#FBF4CF'), (18, '#FFF1B8')):   # the sun with soft rings
        sky.shape(ell(70, 42, r, r), c)
    sky.shape(ell(70, 42, 14, 14), '#FFE58A', '#FFF6C4', None, '#F5C860')
    for (x, y, s) in ((150, 30, 6), (260, 52, 4.5), (360, 24, 7), (20, 88, 4), (210, 96, 3.5)):
        sky.shape(cloud_mask(x, y, s), '#FFFFFF', None, '#EEF0F8', '#C9A9C6', sh_rows=1)

    far = Layer()
    h1 = lambda x: wave(x, 118, [(2, 10, 0), (5, 5, 1.1), (9, 2, 2.3)])
    far.shape(under(h1), '#C4E7CE', '#DDF2E3', None, '#9FCFB2')
    h2 = lambda x: wave(x, 142, [(3, 8, 2.2), (7, 4, .5)])
    m2 = far.shape(under(h2), '#AEDDB2', '#C7EAC8', None, '#86C08F')
    for (x, y) in m2:   # strawberry rows: dashed red dots along curved furrows
        if (y - int(h2(x))) % 7 == 4 and x % 6 in (1, 2) and y > h2(x) + 3: far.put(x, y, '#F28A9E')
        elif (y - int(h2(x))) % 7 == 5 and x % 6 in (1, 2) and y > h2(x) + 3: far.put(x, y, '#93CC96')
    # a little pink barn on the far hill and two round trees
    bx = 300; by = int(h1(bx)) + 2
    far.shape(box(bx, by - 14, bx + 18, by + 2), '#F7B9CB', '#FCDCE6', '#E98AA8', '#D9849F')
    far.shape(poly([(bx - 2, by - 13), (bx + 9, by - 22), (bx + 20, by - 13)]), '#C9A6E8', '#E3CCF7', None, '#A784CE')
    far.shape(rbox(bx + 6, by - 8, bx + 12, by + 2, 1), '#FFFFFF', None, None, '#D9849F')
    for tx in (110, 190, 345):
        ty = int(h1(tx))
        far.shape(box(tx - 1, ty - 4, tx + 2, ty + 3), '#C9A27E')
        far.shape(ell(tx + .5, ty - 9, 7, 7), '#9BD39E', '#B8E2B7', '#86C08F', '#6FAE7C')

    near = Layer()
    h3 = lambda x: wave(x, 160, [(4, 5, .3), (9, 4, 1.9), (17, 2, .2)])
    hedge = under(h3)
    for k in range(26):
        bx = k * W / 26
        hedge |= ell(bx, h3(bx) + 3, 10, 9)
    near.shape(hedge, '#8ED07A', '#ADDE98', '#76BC6A', '#5E9E5E')
    for (x, y) in rnd_pts(11, 34, 0, W, 150, 192, 9):
        if (x % W, y) in hedge and y > h3(x) + 4:
            near.put(x, y, '#F0566E'); near.put(x + 1, y, '#F0566E'); near.put(x, y + 1, '#C93D55'); near.put(x + 1, y + 1, '#C93D55')
            near.put(x, y - 1, '#6DBE6A')
    for (x, y) in rnd_pts(5, 18, 0, W, 150, 190, 14):
        if (x % W, y) in hedge and y > h3(x) + 5: twinkle(near, x, y, '#FFFFFF', '#FFFFFF'); near.put(x, y, '#FFD86A')
    return [sky.im, far.im, near.im]


# ---------- Teacup Town ----------
def tea():
    sky = Layer()
    bands(sky, [(0, '#F8D2CC'), (28, '#F9DACF'), (56, '#FBE2D4'), (88, '#FCEADB'), (122, '#FEF1E4'), (156, '#FFF6EC')])
    # bunting: two swags of tiny flags across the sky
    for k in range(4):
        x0 = k * W / 4
        for x in range(int(x0), int(x0 + W / 4) + 1):
            t = (x - x0) / (W / 4)
            y = 14 + 16 * 4 * t * (1 - t)
            sky.put(x, int(y), '#C9A3B6')
        for i in range(1, 8):
            t = i / 8; fx = x0 + t * W / 4; fy = 14 + 16 * 4 * t * (1 - t)
            c = ['#F7B9CB', '#C3E8D2', '#FFE6A1', '#C7E3F7', '#CBB4EE'][(k * 7 + i) % 5]
            sky.shape(poly([(fx - 3, fy), (fx + 3, fy), (fx, fy + 6)]), c, None, None, mix(c, INK, .3))
    for (x, y, s) in ((60, 62, 5), (190, 48, 6.5), (330, 70, 4.5)):
        sky.shape(cloud_mask(x, y, s), '#FFFFFF', None, '#F6EEE8', '#D9B5B5', sh_rows=1)

    far = Layer()
    cols = [('#E8D5F2', '#C8ADDF', '#B79ACF'), ('#F9D3DF', '#EEB0C4', '#D99AB0'), ('#FBE0C8', '#F0BF97', '#D9A47C'), ('#D3E9EF', '#A9CDD9', '#93B7C4')]
    x = 0; i = 0
    import random
    r = random.Random(7)
    while x < W - 30:
        w = r.choice((26, 30, 34)); h = r.choice((34, 42, 50)); c = cols[i % 4]; base = 150
        if i % 5 == 2:   # a teapot-shaped house
            far.shape(ell(x + w / 2, base - 16, w / 2 + 2, 17) - box(0, base, W, H) | box(x, base - 4, x + w, H), c[0], lite(c[0], .45), None, c[2])
            far.shape(ell(x + w / 2, base - 34, 5, 3), c[1], None, None, c[2])
            far.shape(poly([(x + w + 1, base - 18), (x + w + 9, base - 28), (x + w + 10, base - 26), (x + w + 3, base - 10)]), c[0], None, None, c[2])
            far.shape(rbox(int(x + w / 2 - 3), base - 10, int(x + w / 2 + 3), base, 1), '#FFF1B8', None, None, c[2])
            x += w + 14
        else:
            far.shape(box(x, base - h, x + w, H), c[0], lite(c[0], .45), None, c[2])
            far.shape(poly([(x - 3, base - h + 1), (x + w / 2, base - h - 14), (x + w + 3, base - h + 1)]), c[1], lite(c[1], .4), None, c[2])
            for wy in range(base - h + 6, base - 8, 12):
                for wx in (x + 5, x + w - 10):
                    far.shape(rbox(wx, wy, wx + 5, wy + 6, 1), '#FFF1B8', '#FFFFFF', None, c[2])
            x += w + r.choice((4, 8, 12))
        i += 1

    near = Layer()
    h3 = lambda x: wave(x, 166, [(4, 4, 1.0), (9, 3, .2)])
    hedge = under(h3)
    for k in range(26):
        bx = k * W / 26
        hedge |= ell(bx, h3(bx) + 3, 10, 8)
    near.shape(hedge, '#BFE3C9', '#D6F0DC', '#A3D3B1', '#86BA97')
    for (x, y) in rnd_pts(21, 26, 0, W, 156, 190, 11):
        if (x % W, y) in hedge and y > h3(x) + 4:
            c = ['#F7B9CB', '#FFFFFF', '#F49AB8'][x % 3]
            for dx, dy in N4: near.put(x + dx, y + dy, c)
            near.put(x, y, '#FFD86A')
    for lx in (70, 280):   # lamp posts
        near.shape(box(lx, 118, lx + 3, 176), '#B9A0D2', None, '#9F86BE', '#866DA8')
        near.shape(ell(lx + 1.5, 112, 6, 7), '#FFF1B8', '#FFFFFF', '#FFD86A', '#E0B860')
        near.shape(poly([(lx - 6, 107), (lx + 1.5, 100), (lx + 9, 107)]), '#B9A0D2', None, None, '#866DA8')
    return [sky.im, far.im, near.im]


# ---------- Moonlit Garden ----------
def moon():
    sky = Layer()
    bands(sky, [(0, '#2E2C63'), (30, '#363372'), (62, '#3F3B80'), (96, '#4A458E'), (130, '#564F9B'), (162, '#625AA6')])
    for r, c in ((34, '#433F86'), (28, '#4F4A94'), (23, '#5D57A2')):
        sky.shape(ell(320, 48, r, r), c)
    sky.shape(ell(320, 48, 18, 18), '#FFF6D8', '#FFFFFF', '#F2E4B0', '#E0CC8E')
    for (x, y, r) in ((313, 42, 3), (326, 55, 2.2), (318, 57, 1.5)): sky.shape(ell(x, y, r, r), '#F2E4B0')
    for (x, y) in rnd_pts(9, 40, 0, W, 4, 130, 14):
        if (x - 320) ** 2 + (y - 48) ** 2 > 40 ** 2:
            if (x * 7 + y) % 5 == 0: twinkle(sky, x, y, '#FFFFFF', '#FFF1B8')
            else: sky.put(x, y, '#FFF1B8' if x % 2 else '#C7E3F7')
    for (x, y, s) in ((80, 70, 5), (200, 40, 4)):
        sky.shape(cloud_mask(x, y, s), '#6B63AE', None, '#5D56A0', '#4F4892', sh_rows=1)

    far = Layer()
    h1 = lambda x: wave(x, 124, [(2, 9, .5), (5, 5, 2.0), (11, 2, .3)])
    far.shape(under(h1), '#4B4589', '#5F58A0', None, '#3F3A78')
    for tx in (40, 120, 230, 300, 390):   # round silhouette trees
        ty = int(h1(tx))
        far.shape(box(tx - 1, ty - 6, tx + 2, ty + 4), '#3F3A78')
        far.shape(ell(tx + .5, ty - 10, 8, 6) | ell(tx + .5, ty - 17, 5.5, 5), '#554E96', '#6A62AC', None, '#3F3A78')
    cx = 175; cy = int(h1(cx))
    far.shape(box(cx, cy - 12, cx + 16, cy + 4), '#5C5599', None, None, '#3F3A78')   # a cottage with lit windows
    far.shape(poly([(cx - 2, cy - 11), (cx + 8, cy - 20), (cx + 18, cy - 11)]), '#6D64AE', None, None, '#3F3A78')
    far.shape(rbox(cx + 3, cy - 8, cx + 7, cy - 3, 1), '#FFE6A1'); far.shape(rbox(cx + 9, cy - 8, cx + 13, cy - 3, 1), '#FFE6A1')
    for (x, y) in rnd_pts(4, 16, 0, W, 130, 175, 16): far.put(x, y, '#FFF1B8')

    near = Layer()
    h3 = lambda x: wave(x, 162, [(4, 5, .9), (9, 3, 2.6), (15, 2, 1.1)])
    hedge = under(h3)
    for k in range(26):
        bx = k * W / 26
        hedge |= ell(bx, h3(bx) + 3, 10, 9)
    near.shape(hedge, '#3F6F8C', '#548BA6', '#355E78', '#2A4A63')
    for (x, y) in rnd_pts(31, 24, 0, W, 154, 192, 12):
        if (x % W, y) in hedge and y > h3(x) + 4:
            for dx, dy in N4: near.put(x + dx, y + dy, '#E3CCF7' if x % 2 else '#C7E3F7')
            near.put(x, y, '#FFF1B8')
    for (x, y) in rnd_pts(8, 14, 0, W, 112, 150, 20):   # fireflies
        near.put(x, y, '#FFF1B8'); near.put(x + 1, y, (255, 241, 184, 120)); near.put(x - 1, y, (255, 241, 184, 120))
        near.put(x, y - 1, (255, 241, 184, 120)); near.put(x, y + 1, (255, 241, 184, 120))
    return [sky.im, far.im, near.im]


BG = {'candy': candy, 'berry': berry, 'tea': tea, 'moon': moon}
_cache = {}
def layers(world):
    if world not in _cache: _cache[world] = BG[world]()
    return _cache[world]
def stacked(world):
    ls = layers(world)
    out = Image.new('RGBA', (W, H * 3))
    for i, l in enumerate(ls): out.alpha_composite(l, (0, i * H))
    return out
def composite(world, off=(0, 0, 0)):
    """The three layers over each other, each scrolled by its own offset (for mockups)."""
    ls = layers(world)
    out = Image.new('RGBA', (W, H))
    for l, o in zip(ls, off):
        o %= W
        out.alpha_composite(l.crop((o, 0, W, H)), (0, 0))
        if o: out.alpha_composite(l.crop((0, 0, o, H)), (W - o, 0))
    return out
