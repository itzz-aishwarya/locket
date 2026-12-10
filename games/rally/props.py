"""Sweet Rally roadside props, one set per track. Feet at the bottom centre of each sprite; the game scales them by
distance. Drawn with the same part/puff helpers as everything else (pix.py)."""
import math, random
from PIL import Image
from pix import *

SHADOW = (90, 58, 87, 70)
NIGHT_GLOW = (247, 185, 203)        # glows on the night track lean pink so they stay clean over navy

def puffs(a, blobs, base, shade, hi, line=True, rim=2):
    """Cloud-like clusters (tree crowns, clouds): each puff shaded on its own bottom-right, one outline around all."""
    U = set()
    for b in blobs:
        for (x, y) in b:
            near_br = any((x + k, y + k) not in b or (x, y + k) not in b for k in range(1, rim + 1))
            near_tl = (x - 2, y - 2) not in b and (x + 2, y + 2) in b
            a.px[(x, y)] = shade if near_br else (hi if near_tl and hi else base)
        U |= b
    if line: a.outline(U)
    a.solid |= U
    return U

def foot_shadow(a, cx, y, rx):
    a.fill(ell(cx, y, rx, max(1.5, rx / 5)), SHADOW)

def flower(a, x, y, petal='#FFFFFF', mid='#E98AA8'):
    a.dots([(x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1)], petal); a.dots([(x, y)], mid)

def glow(a, mask_fn, rings=((3, 40), (1.5, 65)), c=(255, 230, 161)):
    """A soft flat glow around a light: two translucent bands (outer fainter), no dither."""
    (r1, a1), (r2, a2) = rings
    a.fill(mask_fn(r1) - mask_fn(r2), c + (a1,)); a.fill(mask_fn(r2) - mask_fn(0), c + (a2,))

def chevron_sign(board, arrow, post=('#B9A0E0', '#8E6CC4', '#DCCBF2'), right=False):
    a = Art(40, 44)
    foot_shadow(a, 20, 42.5, 8)
    a.part(box(18, 24, 22, 43), *post, rim=1)
    a.part(rbox(2, 4, 38, 26, 2), *board)
    for x0 in (9, 20):
        m = poly([(x0 + 8, 8), (x0 + 3, 15), (x0 + 8, 22), (x0 + 4, 22), (x0 - 1, 15), (x0 + 4, 8)])
        a.part(m, *arrow, rim=1)
    im = a.image()
    return im.transpose(Image.FLIP_LEFT_RIGHT) if right else im

# ---------- Sakura Boulevard ----------
def cherry_tree(big=True):
    W, H = (64, 88) if big else (48, 64)
    a = Art(W, H); k = 1 if big else .72; cx = W / 2
    foot_shadow(a, cx, H - 1.5, 14 * k)
    tr = poly([(cx - 3.5 * k, H - 1), (cx + 3.5 * k, H - 1), (cx + 2.5 * k, H - 26 * k), (cx + 9 * k, H - 38 * k), (cx + 6 * k, H - 40 * k),
               (cx, H - 31 * k), (cx - 6 * k, H - 41 * k), (cx - 9 * k, H - 39 * k), (cx - 2.5 * k, H - 26 * k)])
    a.part(tr, '#C08A63', '#93623F', '#DDAE84', rim=2)
    sc = W / 64
    B = [(32, 34, 20, 16), (14, 42, 12, 10), (50, 42, 12, 10), (21, 22, 13, 11), (43, 22, 13, 11), (32, 13, 13, 11), (24, 41, 12, 9), (40, 41, 12, 9), (32, 29, 14, 12)]
    top = 0 if big else 1
    blobs = [ell(cx + (x - 32) * sc, top + y * sc, rx * sc, ry * sc) for (x, y, rx, ry) in B]
    U = puffs(a, blobs, '#F7B9CB', '#E98AA8', '#FFE3EC')
    rnd = random.Random(7 if big else 8)
    pts = sorted(U)
    for _ in range(int(18 * sc)):
        x, y = rnd.choice(pts)
        if all((x + dx, y + dy) in U and a.px.get((x + dx, y + dy)) != K for dx in (-2, 0, 2) for dy in (-2, 0, 2)):
            flower(a, x, y, '#FFFFFF' if rnd.random() < .6 else '#FFE3EC', '#E98AA8' if rnd.random() < .6 else '#FFD86A')
    for (x, y) in ((3, H - 30), (W - 5, H - 22), (7, H - 12), (W - 9, H - 38)):
        a.dots([(x, y), (x + 1, y), (x, y + 1)], '#F7B9CB'); a.dots([(x + 1, y + 1)], '#E98AA8')
    return a.image()

def heart_lamp():
    a = Art(28, 72)
    foot_shadow(a, 14, 70.5, 6)
    a.part(rbox(8, 64, 20, 71, 1), '#B9A0E0', '#8E6CC4', '#DCCBF2', rim=1)
    a.part(box(12, 22, 16, 65), '#B9A0E0', '#8E6CC4', '#DCCBF2', rim=1)
    a.part(ell(10.5, 36, 3.4, 2.6) | ell(17.5, 36, 3.4, 2.6), '#F7B9CB', '#E98AA8', None)
    a.part(box(12.5, 35, 15.5, 38), '#E98AA8', None, None)
    a.part(box(10, 18, 18, 23), '#8E6CC4', '#6E4FA8', None, rim=1)
    glow(a, lambda r: heart(14, 11, 8.5 + r), ((4.5, 40), (2.6, 65)))
    a.part(heart(14, 11, 8.5), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.part(box(12, 0, 16, 3), '#8E6CC4', None, None)
    return a.image()

def blossom_bush():
    a = Art(44, 28)
    foot_shadow(a, 22, 26.5, 18)
    puffs(a, [ell(10, 18, 9, 8), ell(34, 18, 9, 8), ell(22, 14, 12, 10), ell(16, 20, 9, 6.5), ell(29, 20, 9, 6.5)], '#9ED98B', '#6DBE6A', '#C9F0B4')
    for (x, y, c) in ((10, 14, '#F7B9CB'), (19, 9, '#FFFFFF'), (27, 12, '#F7B9CB'), (35, 16, '#FFFFFF'), (15, 20, '#FFFFFF'), (25, 20, '#F49AB8'), (31, 7, '#F49AB8'), (6, 19, '#FFFFFF')):
        flower(a, x, y, c, '#FFD86A')
    return a.image()

def sakura_gate():
    """An overhead arch across the road: pink posts and a beam with a heart plaque and lanterns."""
    a = Art(192, 96)
    for x in (10, 182):
        foot_shadow(a, x, 94.5, 9)
        a.part(box(x - 5, 22, x + 5, 95), '#F49AB8', '#E06C92', '#FFD0E0')
        a.part(box(x - 7, 86, x + 7, 95), '#B9A0E0', '#8E6CC4', None, rim=1)
    a.part(box(4, 26, 188, 33), '#F49AB8', '#E06C92', '#FFD0E0', rim=2)
    a.part(poly([(0, 12), (192, 12), (186, 21), (6, 21)]), '#E98AA8', '#C9557C', '#F7B9CB', rim=2)
    a.part(poly([(-2, 8), (194, 8), (192, 13), (0, 13)]), '#8E6CC4', None, None)
    a.part(rbox(78, 17, 114, 40, 2), '#FFFBF6', '#EADFD5', '#FFFFFF')
    a.part(heart(96, 28.5, 6.5), '#F7B9CB', '#E98AA8', '#FFE3EC')
    for x in (36, 60, 132, 156):
        a.dots([(x, y) for y in range(33, 37)], K)
        a.part(ell(x + .5, 42, 5, 6), '#FFE6A1', '#F2C46B', '#FFF6D6')
        a.part(box(x - 2, 35, x + 3, 37), '#E98AA8', None, None)
        a.part(box(x - 2, 47, x + 3, 49), '#E98AA8', None, None)
    return a.image()

# ---------- Macaron Coast ----------
def palm():
    a = Art(64, 96)
    foot_shadow(a, 29, 94.5, 13)
    pts = [(27 + 11 * (1 - (1 - t) ** 2), 95 - 60 * t) for t in [i / 9 for i in range(10)]]
    for i in range(len(pts) - 1):                                   # trunk: stacked wedges, the upper one over the lower
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        w0, w1 = 4.6 - i * .15, 4.9 - i * .15
        a.part(poly([(x0 - w0 + .5, y0), (x0 + w0 + .5, y0), (x1 + w1 + .5, y1 - 1), (x1 - w1 + .5, y1 - 1)]),
               '#E3AD75', '#B27A47', '#F2C9A0', rim=2)
    tx, ty = pts[-1][0] + .5, pts[-1][1] - 1
    fronds = [(-26, 14), (-19, 0), (-6, -9), (9, -9), (21, 0), (27, 14), (-12, 18), (13, 18)]
    for (dx, dy) in fronds:
        n = 16; leaf = set()
        for i in range(n + 1):
            t = i / n; sag = 8 * t * t
            x, y = tx + dx * t, ty + dy * t + sag
            w = 3.2 * math.sin(math.pi * min(1, t * .95 + .1)) + 1.2
            leaf |= ell(x, y, w, w)
        a.part(leaf, '#8ED07A', '#5FAE5E', '#C2EBA8', rim=1)
    a.part(ell(tx - 3, ty + 4, 3, 3), '#A06A3E', '#7E5230', '#C38A5C'); a.part(ell(tx + 3, ty + 4.5, 3, 3), '#A06A3E', '#7E5230', '#C38A5C')
    a.part(ell(tx, ty, 4.5, 3.2), '#8ED07A', '#5FAE5E', None)
    return a.image()

def beach_hut():
    a = Art(56, 66)
    foot_shadow(a, 28, 64.5, 24)
    a.part(box(8, 56, 12, 65) | box(44, 56, 48, 65), '#D09A63', '#B27A47', None, rim=1)
    a.part(box(4, 54, 52, 58), '#E3AD75', '#B27A47', '#F2C9A0', rim=1)
    W = box(8, 26, 48, 55)
    a.part(W, '#FFF6EE', '#EADFD5', None)
    for (x, y) in W:
        if a.px.get((x, y)) != K and ((x - 8) // 5) % 2 == 0: a.px[(x, y)] = '#F7B9CB' if x < 43 else '#E98AA8'
    a.part(rbox(22, 36, 34, 55, 1), '#C3E8D2', '#9CCFB4', '#E6F6EC')
    a.part(pheart(28, 43), '#FFFBF6', None, None)
    a.dots([(31, 48)], K)
    a.part(poly([(28, 6), (54, 28), (2, 28)]), '#FFE6A1', '#F2C46B', '#FFF6D6')
    for x in range(6, 52, 4): a.dots([(x, 29), (x + 1, 29), (x + 1, 30)], '#F2C46B')
    a.part(box(27, 0, 29, 8), K, None, None, line=False)
    a.part(poly([(29, 0), (37, 2.5), (29, 5)]), '#F06C9B', None, None)
    return a.image()

def parasol():
    a = Art(48, 56)
    foot_shadow(a, 24, 54.5, 10)
    a.part(box(23, 14, 26, 55), '#FFFBF6', '#EADFD5', None, rim=1)
    can = {p for p in ell(24, 22, 22, 16) if p[1] <= 22}
    for x in range(3, 46, 7): can |= ell(x + 3.5, 21.5, 3.8, 3.2)
    a.part(can, '#C3E8D2', '#9CCFB4', '#E6F6EC')
    for (x, y) in can:
        if a.px.get((x, y)) != K and int((math.atan2(y - 26, x - 24) + math.pi) / (math.pi / 6)) % 2 == 0:
            a.px[(x, y)] = '#FFFBF6' if a.px[(x, y)] != '#9CCFB4' else '#EADFD5'
    a.part(ell(24.5, 6, 2.2, 2.2), '#F06C9B', None, None)
    return a.image()

def lighthouse():
    a = Art(40, 96)
    foot_shadow(a, 20, 94.5, 15)
    glow(a, lambda r: ell(20, 20, 7 + r, 7 + r), ((6, 40), (3.5, 65)))
    T = poly([(11, 95), (29, 95), (26, 30), (14, 30)])
    a.part(T, '#FFFBF6', '#EADFD5', '#FFFFFF')
    for (x, y) in T:
        if a.px.get((x, y)) != K and ((y - 30) // 11) % 2 == 1: a.px[(x, y)] = '#F7B9CB' if a.px[(x, y)] != '#EADFD5' else '#E98AA8'
    a.part(rbox(17, 80, 23, 95, 1), '#C3E8D2', '#9CCFB4', None)
    a.part(rbox(17, 52, 23, 60, 1), '#C7E3F7', '#8FBCE3', None)
    a.part(box(9, 26, 31, 31), '#CBB4EE', '#A58BD3', None, rim=1)
    a.part(box(14, 14, 26, 27), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.dots([(x, y) for x in (17, 22) for y in range(15, 26)], '#CBB4EE')
    a.part(poly([(20, 3), (29, 14), (11, 14)]), '#CBB4EE', '#A58BD3', '#E7DCF8')
    a.part(ell(20.5, 3, 2, 2), '#F06C9B', None, None)
    return a.image()

def macaron_tower():
    a = Art(40, 64)
    foot_shadow(a, 20, 62.5, 11)
    a.part(box(18, 46, 22, 62), '#FFFBF6', '#EADFD5', None, rim=1)
    a.part(ell(20, 61, 9, 2.5), '#FFFBF6', '#EADFD5', None)
    a.part(ell(20, 46, 17, 3), '#FFFBF6', '#EADFD5', '#FFFFFF')
    for y, (c, sh) in zip((38, 26, 14), (('#C3E8D2', '#9CCFB4'), ('#F7B9CB', '#E98AA8'), ('#FFE6A1', '#F2C46B'))):
        a.part(ell(20, y + 3.5, 14, 4.4), c, sh, None)
        a.part(box(7, y - 1, 34, y + 2), '#FFF6EE', '#EADFD5', None, rim=1)
        a.part(ell(20, y - 2.5, 14, 4.4), c, sh, mix(c, '#FFFFFF', .55))
    a.part(heart(20, 4.5, 4), '#F06C9B', '#C94E7C', '#FF9AB8')
    return a.image()

# ---------- Rainbow Bridge ----------
RAINBOW = ['#F7B9CB', '#FFC9A8', '#FFE6A1', '#C3E8D2', '#C7E3F7', '#CBB4EE']
def rainbow_arch(W=64, H=40, band=3.2, clouds=True):
    a = Art(W, H); cx, cy = W / 2, H - 4
    R = min(W / 2 - 4, H - 6); U = set()
    for i, c in enumerate(RAINBOW):
        ro, ri = R - i * band, R - (i + 1) * band
        m = {p for p in ell(cx, cy, ro, ro) - ell(cx, cy, ri, ri) if p[1] < cy}
        a.fill(m, c); U |= m
        a.dots([p for p in m if (p[0], p[1] - 1) not in m and p[0] < cx - 2], mix(c, '#FFFFFF', .55))
    a.outline(U)
    if clouds:
        s = max(1, band / 3.2) ** .6
        for x in (cx - R + band * 3, cx + R - band * 3):
            puffs(a, [ell(x - 5 * s, cy - 1, 5 * s, 4 * s), ell(x + 5 * s, cy - 1, 5 * s, 4 * s), ell(x, cy - 4 * s, 6 * s, 5 * s)], '#FFFFFF', '#E3DAF2', None)
    return a.image()

def cloud_puff(W=56, H=32):
    a = Art(W, H)
    puffs(a, [ell(14, 21, 11, 8), ell(42, 21, 11, 8), ell(26, 14, 13, 11), ell(38, 16, 9, 8), ell(28, 24, 18, 6)], '#FFFFFF', '#E3DAF2', None, rim=2)
    a.dots([(18, 9), (19, 9), (17, 10)], '#FFFFFF')
    return a.image()

def heart_balloons():
    a = Art(36, 66)
    puffs(a, [ell(12, 59, 8, 5), ell(24, 59, 8, 5), ell(18, 55, 8, 6)], '#FFFFFF', '#E3DAF2', None)
    for (x, y, c, sh) in ((9, 14, '#F7B9CB', '#E98AA8'), (27, 12, '#CBB4EE', '#A58BD3'), (18, 27, '#FFE6A1', '#F2C46B')):
        a.dots(list(thick_line(x, y + 8, 18, 53, 1)), K)
        a.part(heart(x, y, 7.5), c, sh, '#FFFFFF')
        a.dots([(x - 4, y - 3), (x - 4, y - 2)], '#FFFFFF')
    return a.image()

def star_post(night=False):
    post = ('#7E6BB0', '#5A4A8A', '#9A89C8') if night else ('#FFFBF6', '#EADFD5', None)
    a = Art(30, 66)
    foot_shadow(a, 15, 64.5, 6)
    if night: glow(a, lambda r: star(15, 13, 11 + r, (11 + r) * .55), ((4, 60), (2.2, 100)), NIGHT_GLOW)
    a.part(box(13, 22, 17, 65), *post, rim=1)
    a.part(ell(10, 30, 3.4, 2.6) | ell(20, 30, 3.4, 2.6), '#F7B9CB', '#E98AA8', None)
    a.part(box(13, 29, 17, 32), '#E98AA8', None, None)
    a.part(star(15, 13, 11, 5.8), '#FFE6A1', '#F2C46B', '#FFFFFF')
    a.dots([(12, 13), (18, 13)], K); a.dots([(14, 16), (15, 16), (16, 16)], K)
    a.dots([(10, 15), (20, 15)], '#F49AB8')
    return a.image()

# ---------- Starry Skyway ----------
def lantern(a, x, y, c=('#F7B9CB', '#E98AA8', '#FFE3EC')):
    glow(a, lambda r: ell(x, y, 6 + r, 5.4 + r), ((5, 60), (2.8, 100)), NIGHT_GLOW)
    a.part(ell(x, y, 6, 5.4), *c)
    a.dots([(math.floor(x) - 2, math.floor(y) + dy) for dy in (-2, -1, 0, 1, 2)] + [(math.floor(x) + 2, math.floor(y) + dy) for dy in (-2, -1, 0, 1, 2)], c[1])
    a.part(box(x - 3, y - 7, x + 3, y - 4.5), '#8E6CC4', None, None, line=False)
    a.part(box(x - 3, y + 4.5, x + 3, y + 7), '#8E6CC4', None, None, line=False)
    a.dots([(math.floor(x), math.floor(y + 7) + i) for i in range(3)], '#FFD86A')

def lantern_post():
    a = Art(40, 80)
    foot_shadow(a, 12, 78.5, 6)
    a.part(rbox(6, 72, 18, 79, 1), '#7E6BB0', '#5A4A8A', '#9A89C8', rim=1)
    a.part(box(10, 8, 14, 73), '#7E6BB0', '#5A4A8A', '#9A89C8', rim=1)
    a.part(box(10, 8, 33, 12), '#7E6BB0', '#5A4A8A', '#9A89C8', rim=1)
    a.part(ell(12, 6, 3, 3), '#FFD86A', '#F2B740', None)
    a.dots([(29, y) for y in range(12, 17)], K)
    lantern(a, 29.5, 24)
    return a.image()

def moon_lamp():
    a = Art(34, 76)
    foot_shadow(a, 17, 74.5, 6)
    glow(a, lambda r: ell(17, 14, 10 + r, 10 + r), ((5, 60), (2.8, 100)), NIGHT_GLOW)
    a.part(rbox(11, 68, 23, 75, 1), '#7E6BB0', '#5A4A8A', '#9A89C8', rim=1)
    a.part(box(15, 24, 19, 69), '#7E6BB0', '#5A4A8A', '#9A89C8', rim=1)
    a.part(ell(17, 14, 10, 10) - ell(22, 11, 8, 8), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.dots([(11, 14), (13, 15)], K); a.dots([(12, 17)], '#F49AB8')
    return a.image()

def fairy_tree():
    a = Art(52, 76)
    foot_shadow(a, 26, 74.5, 12)
    a.part(poly([(23, 75), (29, 75), (28, 50), (24, 50)]), '#6E4FA8', '#4C3D7A', '#8E6CC4', rim=1)
    U = puffs(a, [ell(26, 30, 20, 18), ell(14, 38, 11, 9), ell(38, 38, 11, 9), ell(20, 18, 12, 11), ell(32, 18, 12, 11), ell(26, 10, 10, 8)], '#7E6BB0', '#5A4A8A', '#9A89C8')
    rnd = random.Random(3); pts = sorted(U)
    for i in range(40):
        x, y = rnd.choice(pts)
        if all(a.px.get((x + dx, y + dy)) not in (K, None) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
            a.dots([(x, y)], ['#FFE6A1', '#FFF1B8', '#F7B9CB'][i % 3])
    return a.image()

def sky_lantern():
    a = Art(22, 30)
    glow(a, lambda r: ell(11, 13, 6 + r, 9 + r), ((4.5, 60), (2.4, 100)), NIGHT_GLOW)
    a.part(poly([(4, 4), (18, 4), (16, 21), (6, 21)]), '#FFC9A8', '#F2A07A', '#FFE6D6')
    a.part(pheart(11, 12, 'm'), '#F06C9B', None, None, line=False)
    a.part(box(6, 20, 16, 22), '#C97A55', None, None, line=False)
    a.dots([(11, 23), (11, 24)], '#FFE6A1')
    return a.image()

def _sign(board, arrow, post, right=False): return lambda: chevron_sign(board, arrow, post, right)
CREAMB = ('#FFFBF6', '#EADFD5', '#FFFFFF')
PROPS = {
    'sakura': [('cherry_tree', cherry_tree, 'side'), ('cherry_tree_small', lambda: cherry_tree(False), 'side'), ('heart_lamp', heart_lamp, 'side'),
               ('blossom_bush', blossom_bush, 'side'),
               ('sign_left', _sign(CREAMB, ('#F49AB8', '#E06C92', None), ('#B9A0E0', '#8E6CC4', '#DCCBF2')), 'side'),
               ('sign_right', _sign(CREAMB, ('#F49AB8', '#E06C92', None), ('#B9A0E0', '#8E6CC4', '#DCCBF2'), True), 'side'),
               ('gate', sakura_gate, 'overhead')],
    'macaron': [('palm', palm, 'side'), ('beach_hut', beach_hut, 'side'), ('parasol', parasol, 'side'), ('lighthouse', lighthouse, 'side'),
                ('macaron_tower', macaron_tower, 'side'),
                ('sign_left', _sign(CREAMB, ('#9ED9BE', '#6FBF98', None), ('#FFE6A1', '#F2C46B', None)), 'side'),
                ('sign_right', _sign(CREAMB, ('#9ED9BE', '#6FBF98', None), ('#FFE6A1', '#F2C46B', None), True), 'side')],
    'rainbow': [('rainbow_arch', rainbow_arch, 'side'), ('cloud', cloud_puff, 'side'), ('heart_balloons', heart_balloons, 'side'), ('star_post', star_post, 'side'),
                ('sign_left', _sign(CREAMB, ('#B9A0E0', '#8E6CC4', None), ('#FFFBF6', '#EADFD5', None)), 'side'),
                ('sign_right', _sign(CREAMB, ('#B9A0E0', '#8E6CC4', None), ('#FFFBF6', '#EADFD5', None), True), 'side'),
                ('rainbow_gate', lambda: rainbow_arch(192, 100, 6.5), 'overhead')],
    'starry': [('lantern_post', lantern_post, 'side'), ('moon_lamp', moon_lamp, 'side'), ('fairy_tree', fairy_tree, 'side'),
               ('star_post', lambda: star_post(True), 'side'), ('sky_lantern', sky_lantern, 'float'),
               ('sign_left', _sign(('#46558F', '#2E3A6B', '#7A8AC4'), ('#FFE6A1', '#F2C46B', None), ('#7E6BB0', '#5A4A8A', None)), 'side'),
               ('sign_right', _sign(('#46558F', '#2E3A6B', '#7A8AC4'), ('#FFE6A1', '#F2C46B', None), ('#7E6BB0', '#5A4A8A', None), True), 'side')],
}
