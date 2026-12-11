"""Sweet Rally's boy tracks (decision 94): a sky, a roadside prop set and road colours for each of the four tracks,
drawn with the same helpers as the girls' (sky.py, props.py). The lap shapes are shared, only the look changes."""
import math, random
from pix import *
from sky import Wide, bands, cloud, hills, sparkle, W as SW_, H as SH_
from props import foot_shadow, glow, chevron_sign, lighthouse, palm

SHADOW = (90, 58, 87, 70)


# ======================= skies: 600 x 200 horizons =======================
def sky_pine():
    """Pine Canyon: a clear blue sky, grey mountains with snow, and a dark pine line on the near hills."""
    a = Wide()
    bands(a, [(0, '#7FB4E6'), (46, '#8FC1EA'), (88, '#A6D0F0'), (120, '#BFDDF5'), (146, '#D3E7F7'), (166, '#E4F0FA')])
    for (x, y, s) in ((90, 40, 1.0), (280, 62, .8), (430, 34, 1.2), (560, 70, .9)): cloud(a, x, y, s, '#FFFFFF', '#DCE6F0', '#B9CBDD')
    for mx, top, half in ((140, 80, 150), (360, 96, 120), (540, 72, 140)):
        M = a.rep(poly([(mx, top), (mx + half, 192), (mx - half, 192)]))
        for (x, y) in M: a.px[(x, y)] = '#9AA9C4' if x < mx + SW_ else '#7F8FB0'
        cap = a.rep({p for p in poly([(mx, top), (mx + half, 192), (mx - half, 192)]) if p[1] < top + 24 + 4 * math.sin(p[0] / 4)})
        for p in cap: a.px[p] = '#FFFFFF' if p[0] < mx + SW_ else '#DCE6F0'
        a.outline(M, '#6F7FA0')
    hills(a, '#6FB561', 174, 12, 3, .6, '#4E9A4E')
    hm = hills(a, '#4E9A4E', 186, 10, 4, 1.9, '#3A7A42')
    rnd = random.Random(21)
    for i in range(34):                                   # pines along the near hills
        x = i * SW_ / 34 + rnd.uniform(-4, 4)
        y = min(yy for (xx, yy) in hm if xx == int(x) + SW_) + 1
        h = rnd.uniform(10, 16)
        T = a.rep(poly([(x, y - h), (x + 4, y + 1), (x - 4, y + 1)]) | poly([(x, y - h * .55), (x + 5.5, y + 2), (x - 5.5, y + 2)]))
        for p in T: a.px[p] = '#2F6B3A'
        a.outline(T, '#235230')
    return a.crop()

def sky_harbour():
    """Harbour Run: a bright sky over the sea, with cranes and a container ship on the far pier."""
    a = Wide()
    bands(a, [(0, '#8FC1EA'), (50, '#A6D0F0'), (92, '#BFDDF5'), (126, '#D3E7F7'), (150, '#E4F0FA')])
    a.fill(a.rep(ell(470, 120, 26, 26)), '#FFF1C9'); a.fill(a.rep(ell(470, 120, 21, 21)), '#FFE6A1')
    for (x, y, s) in ((60, 50, 1.2), (220, 34, .9), (340, 72, 1.0), (560, 40, 1.1)): cloud(a, x, y, s, '#FFFFFF', '#DCE6F0', '#B9CBDD')
    pier = a.rep(box(90, 160, 330, 170))
    for p in pier: a.px[p] = '#93A4BB'
    a.outline(pier, '#55658A')
    for cx in (120, 200, 280):                             # cranes
        C = box(cx - 2, 118, cx + 2, 160) | box(cx - 2, 118, cx + 34, 122) | box(cx + 30, 122, cx + 34, 134)
        for p in a.rep(C): a.px[p] = '#F08A4B'
        a.outline(a.rep(C), '#B85E2E')
    rnd = random.Random(17)
    for i in range(14):                                    # stacked containers
        x = 100 + i * 16; h = rnd.choice((6, 12, 18))
        B = a.rep(box(x, 160 - h, x + 14, 160))
        for p in B: a.px[p] = rnd.choice(('#5E9AD6', '#E8536A', '#FFB36B', '#7CC26B'))
        a.outline(B, '#2F3B5C')
    for y0, y1, c in ((170, 178, '#4F9FD0'), (178, 186, '#63AEDB'), (186, 193, '#7BBDE4'), (193, 200, '#95CCEC')):
        for y in range(y0, y1):
            for x in range(SW_ * 3): a.px[(x, y)] = c
    a.dots(a.rep({(x, 169) for x in range(SW_)}), '#3F7FD0')
    for i in range(40):
        x, y = rnd.randrange(SW_), rnd.randrange(172, 198); L = 2 + (y - 170) // 7
        a.dots(a.rep({(x + k, y) for k in range(L)}), '#FFFFFF')
    S = a.rep(poly([(400, 160), (470, 160), (464, 172), (406, 172)]))      # a cargo ship
    for p in S: a.px[p] = '#2F3B5C'
    a.outline(S, '#1F2A45')
    for p in a.rep(box(440, 148, 456, 160)): a.px[p] = '#FBFDFF'
    a.outline(a.rep(box(440, 148, 456, 160)), '#93A4BB')
    a.dots(a.rep({(448, y) for y in range(143, 148)}), '#55658A')
    for p in a.rep(box(406, 152, 438, 160)): a.px[p] = '#E8536A'
    a.outline(a.rep(box(406, 152, 438, 160)), '#A82E44')
    return a.crop()

def sky_neon():
    """Neon Circuit: a dusk city skyline with lit windows, neon signs and a floodlit stadium."""
    a = Wide()
    bands(a, [(0, '#2B2A5E'), (40, '#3B3474'), (76, '#53418A'), (108, '#7A4E95'), (134, '#A85E8E'), (156, '#D97A7A'), (172, '#F0A06A')])
    rnd = random.Random(31)
    for i in range(40):
        x, y = rnd.randrange(SW_), rnd.randrange(4, 100)
        a.dots(a.rep({(x, y)}), '#FFFFFF' if i % 3 else '#9FC8EE')
    town = set(); x = 0; tops = []
    while x < SW_:
        w = rnd.choice((14, 18, 22, 28)); h = rnd.randrange(30, 90)
        town |= box(x, SH_ - h, x + w, SH_ + 3); tops.append((x, w, h)); x += w + rnd.choice((0, 2, 4))
    T = a.rep(town)
    for p in T: a.px[p] = '#262A4E'
    a.outline(T, '#1A1D3A')
    for (x, w, h) in tops:
        for wy in range(SH_ - h + 4, SH_ - 2, 5):
            for wx in range(x + 3, x + w - 3, 4):
                if rnd.random() < .5: a.dots(a.rep({(wx, wy), (wx + 1, wy), (wx, wy + 1), (wx + 1, wy + 1)}), rnd.choice(('#FFE6A1', '#2EE6D6', '#FF4FA3', '#FFE6A1')))
        if rnd.random() < .35:                             # a neon sign on the roof
            c = rnd.choice(('#2EE6D6', '#FF4FA3', '#FFE6A1')); X, Y = x + w // 2, SH_ - h - 5
            glow(a, lambda r, X=X, Y=Y: a.rep(box(X - 5 - r, Y - 2 - r, X + 5 + r, Y + 2 + r)), ((3, 50), (1.5, 90)), tuple(hx(c)[:3]))
            for p in a.rep(box(X - 5, Y - 2, X + 5, Y + 2)): a.px[p] = c
    sx, sy = 300, 178                                      # a stadium ring with floodlights
    R = a.rep(ell(sx, sy, 60, 14) - ell(sx, sy, 52, 10))
    for p in R: a.px[p] = '#3F3F75'
    a.outline(R, '#1A1D3A')
    for lx in (sx - 50, sx - 17, sx + 17, sx + 50):
        a.dots(a.rep({(lx, y) for y in range(150, 168)}), '#55658A')
        glow(a, lambda r, X=lx: a.rep(ell(X, 148, 4 + r, 2 + r)), ((4, 50), (2, 90)), (255, 241, 184))
        for p in a.rep(box(lx - 4, 146, lx + 4, 150)): a.px[p] = '#FFF1B8'
    return a.crop()

def sky_comet():
    """Comet Skyway: the night sky with a ringed planet, a great comet, a satellite and a launch pad below."""
    a = Wide()
    bands(a, [(0, '#121A3E'), (40, '#1A2350'), (76, '#232D62'), (108, '#2E3A74'), (134, '#3B4686'), (154, '#4A5496'), (170, '#5B63A6')])
    rnd = random.Random(5)
    for i in range(120):
        x, y = rnd.randrange(SW_), rnd.randrange(2, 150)
        c = ['#FFFFFF', '#FFF1B8', '#9FC8EE'][i % 3]
        if i % 11 == 0: sparkle(a, x, y, '#FFF1B8', 2)
        elif i % 5 == 0: sparkle(a, x, y, c, 1)
        else: a.dots(a.rep({(x, y)}), c)
    a.fill(a.rep(ell(430, 52, 26, 26)), '#2E3A74')         # the ringed planet
    a.part(a.rep(ell(430, 52, 16, 16)), '#FFB36B', '#F08A4B', '#FFD6A8')
    a.dots(a.rep({p for p in ell(430, 52, 15, 15) if 48 <= p[1] <= 50 or 56 <= p[1] <= 57}), '#E07A3C')
    ring = a.rep(ell(430, 54, 30, 7) - ell(430, 54, 24, 4))
    for p in ring:
        if p[1] >= 54 or abs(((p[0] - SW_) % SW_) - 430) > 16: a.px[p] = '#D3E7F7'
    for i in range(70):                                    # the comet
        a.dots(a.rep({(120 + i, 60 + i // 3)}), '#9FC8EE' if i > 20 else '#FFFFFF')
        if i % 4 == 0: a.dots(a.rep({(120 + i, 61 + i // 3), (120 + i, 59 + i // 3)}), '#5E9AD6')
    a.part(a.rep(ell(118, 59, 5, 5)), '#FFFFFF', '#D3E7F7', None, line=False)
    sparkle(a, 116, 58, '#FFFFFF', 3)
    a.part(a.rep(box(530, 90, 538, 98)), '#93A4BB', '#55658A', '#C5D3E0')   # a satellite
    for p in a.rep(box(516, 92, 528, 96) | box(540, 92, 552, 96)): a.px[p] = '#3F7FD0'
    a.outline(a.rep(box(516, 92, 528, 96)), '#2F3B5C'); a.outline(a.rep(box(540, 92, 552, 96)), '#2F3B5C')
    low = set(); x = 0                                     # the launch pad skyline
    while x < SW_:
        w = rnd.choice((16, 22, 30)); h = rnd.randrange(8, 24)
        low |= box(x, SH_ - h, x + w, SH_ + 3); x += w + rnd.choice((2, 6))
    L = a.rep(low)
    for p in L: a.px[p] = '#2A2F55'
    a.outline(L, '#1A1D3A')
    for p in a.rep(box(246, 120, 254, 192)): a.px[p] = '#3F3F75'
    a.outline(a.rep(box(246, 120, 254, 192)), '#1A1D3A')
    for p in a.rep(box(258, 128, 272, 192)): a.px[p] = '#D3E7F7'
    a.outline(a.rep(box(258, 128, 272, 192)), '#55658A')
    R = a.rep(poly([(265, 112), (272, 128), (258, 128)]))
    for p in R: a.px[p] = '#E8536A'
    a.outline(R, '#A82E44')
    a.dots(a.rep({(249, y) for y in range(124, 190, 6)} | {(251, y) for y in range(127, 190, 6)}), '#FFE6A1')
    return a.crop()

BOY_SKIES = {'sakura': sky_pine, 'macaron': sky_harbour, 'rainbow': sky_neon, 'starry': sky_comet}


# ======================= roadside props =======================
STEEL = ('#93A4BB', '#55658A', '#C5D3E0')
WOOD = ('#C99A62', '#A67A47', '#E3BE8E')
PINE = ('#4E9A4E', '#2F6B3A', '#7CC26B')

def pine_tree(big=True):
    W, H = (56, 88) if big else (40, 64)
    a = Art(W, H); k = 1 if big else .72; cx = W / 2
    foot_shadow(a, cx, H - 1.5, 12 * k)
    a.part(poly([(cx - 3 * k, H - 1), (cx + 3 * k, H - 1), (cx + 2 * k, H - 22 * k), (cx - 2 * k, H - 22 * k)]), '#8A5A3A', '#6B4228', '#B68560', rim=2)
    tiers = [(H - 18 * k, 26 * k), (H - 38 * k, 21 * k), (H - 56 * k, 15 * k), (H - 70 * k, 9 * k)]
    for i, (base, hw) in enumerate(tiers):
        top = base - (26 if i < 3 else 18) * k
        T = poly([(cx, top), (cx + hw, base), (cx - hw, base)])
        a.part(T, *PINE, rim=2)
        for x in range(int(cx - hw) + 2, int(cx + hw) - 1, 3):
            if (x, int(base) - 1) in T: a.dots([(x, int(base) - 1)], '#2F6B3A')
    a.dots([(int(cx) - 1, int(tiers[3][0] - 18 * k) + 1), (int(cx), int(tiers[3][0] - 18 * k))], '#FFFFFF')
    return a.image()

def boulder():
    a = Art(44, 28)
    foot_shadow(a, 22, 26.5, 18)
    a.part(ell(22, 16, 19, 10) | ell(14, 12, 9, 8) | ell(30, 13, 8, 7), '#A9B8CC', '#7F8FB0', '#D8E3EE', rim=3)
    a.dots([(12, 9), (13, 9), (12, 10)], '#FFFFFF'); a.dots([(26, 18), (27, 19), (18, 21)], '#7F8FB0')
    return a.image()

def camp_lamp():
    a = Art(28, 72)
    foot_shadow(a, 14, 70.5, 6)
    a.part(box(12, 10, 16, 71), *WOOD, rim=1)
    a.part(rbox(8, 64, 20, 71, 1), *WOOD, rim=1)
    a.part(box(12, 10, 24, 13), *WOOD, rim=1)
    a.dots([(22, y) for y in range(13, 18)], K)
    glow(a, lambda r: ell(22, 24, 5 + r, 6 + r), ((4, 50), (2.2, 90)))
    a.part(poly([(17, 18), (27, 18), (26, 31), (18, 31)]), '#FFE6A1', '#F2C46B', '#FFF6D6')
    a.part(box(17, 17, 27, 19), '#55658A', None, None, line=False); a.part(box(18, 30, 26, 32), '#55658A', None, None, line=False)
    return a.image()

def log_gate():
    """192 x 96 overhead: a timber gate with a carved sign."""
    a = Art(192, 96)
    for x in (10, 182):
        a.fill(ell(x, 94.5, 9, 1.8), SHADOW)
        a.part(box(x - 5, 10, x + 5, 95), *WOOD, rim=2)
        a.part(ell(x + .5, 8, 6, 5), *WOOD)
    a.part(box(4, 14, 188, 24), *WOOD, rim=2)
    a.part(rbox(56, 20, 136, 46, 3), '#4E9A4E', '#2F6B3A', '#7CC26B')
    m, w, _ = text_mask('CANYON', bold=True)
    a.dots([(96 - w // 2 + x, 28 + y) for (x, y) in m], '#FBFDFF')
    for x in (62, 128): a.part(star(x, 33, 4, 1.8), '#FFE6A1', None, None, line=False)
    return a.image()

def crane():
    a = Art(56, 96)
    foot_shadow(a, 20, 94.5, 14)
    a.part(box(10, 84, 30, 95), *STEEL, rim=2)
    a.part(box(17, 10, 23, 85), '#F08A4B', '#B85E2E', '#FFB36B', rim=1)
    for y in range(14, 84, 8): a.dots([(x, y) for x in range(18, 22)], '#B85E2E')
    a.part(box(6, 10, 54, 15), '#F08A4B', '#B85E2E', '#FFB36B', rim=1)
    a.part(box(6, 15, 12, 24), *STEEL, rim=1)
    a.dots([(50, y) for y in range(15, 44)], K)
    a.part(box(44, 44, 56, 54), '#5E9AD6', '#3F7FD0', '#9FC8EE', rim=1)
    return a.image()

def containers():
    a = Art(56, 40)
    foot_shadow(a, 28, 38.5, 24)
    for (x0, y0, x1, y1, c, s) in ((2, 22, 30, 38, '#E8536A', '#A82E44'), (28, 22, 54, 38, '#5E9AD6', '#2F6BB8'), (14, 6, 42, 22, '#7CC26B', '#4E9A4E')):
        B = box(x0, y0, x1, y1)
        a.part(B, c, s, mix(c, '#FFFFFF', .4), rim=2)
        for x in range(x0 + 3, x1 - 2, 4): a.dots([(x, y) for y in range(y0 + 2, y1 - 2) if a.px.get((x, y)) == c], s)
    return a.image()

def boat():
    a = Art(64, 56)
    foot_shadow(a, 32, 54.5, 26)
    a.part(poly([(4, 40), (60, 40), (54, 54), (10, 54)]), '#E8536A', '#A82E44', '#FF9BAE', rim=2)
    a.part(box(8, 44, 56, 46), '#FBFDFF', None, None, line=False)
    a.part(box(31, 4, 34, 41), *WOOD, rim=1)
    a.part(poly([(35, 6), (57, 36), (35, 36)]), '#FBFDFF', '#D8E3EE', '#FFFFFF', rim=2)
    a.part(poly([(30, 10), (12, 36), (30, 36)]), '#5E9AD6', '#3F7FD0', '#9FC8EE', rim=2)
    a.part(poly([(34, 3), (44, 5.5), (34, 8)]), '#FFE6A1', None, None)
    return a.image()

def buoy():
    a = Art(24, 36)
    foot_shadow(a, 12, 34.5, 9)
    a.part(ell(12, 26, 10, 7), '#E8536A', '#A82E44', '#FF9BAE', rim=2)
    a.part(box(4, 24, 20, 27), '#FBFDFF', None, None, line=False)
    a.part(box(10, 6, 14, 20), *STEEL, rim=1)
    glow(a, lambda r: ell(12, 4, 3 + r, 3 + r), ((3, 50), (1.5, 90)))
    a.part(ell(12, 4, 3, 3), '#FFE6A1', '#F2C46B', '#FFFFFF')
    return a.image()

NEON = ['#2EE6D6', '#5E9AD6', '#FF4FA3', '#FFE6A1']
def neon_arch(W=64, H=40, band=3.2):
    a = Art(W, H); cx, cy = W / 2, H - 4
    R = min(W / 2 - 4, H - 6); U = set()
    for i, c in enumerate(NEON):
        ro, ri = R - i * band, R - (i + 1) * band
        m = {p for p in ell(cx, cy, ro, ro) - ell(cx, cy, ri, ri) if p[1] < cy}
        a.fill(m, c); U |= m
        a.dots([p for p in m if (p[0], p[1] - 1) not in m and p[0] < cx - 2], mix(c, '#FFFFFF', .55))
    a.outline(U, '#1A1D3A')
    for x in (cx - R + band * 2, cx + R - band * 2):
        a.part(box(x - 4, cy - 2, x + 4, H), *STEEL, rim=1)
    return a.image()

def billboard():
    a = Art(56, 66)
    foot_shadow(a, 28, 64.5, 14)
    a.part(box(12, 34, 16, 65) | box(40, 34, 44, 65), *STEEL, rim=1)
    a.part(rbox(2, 4, 54, 36, 2), '#2F3B5C', '#1F2A45', '#55658A', rim=2)
    glow(a, lambda r: rbox(6 - r, 8 - r, 50 + r, 32 + r, 2), ((3, 50), (1.5, 90)), (46, 230, 214))
    a.part(rbox(6, 8, 50, 32, 2), '#1A1D3A', None, None, rim=1)
    m, w, _ = text_mask('TURBO', bold=True)
    a.dots([(28 - w // 2 + x, 13 + y) for (x, y) in m], '#2EE6D6')
    a.part(poly([(30, 22), (24, 30), (29, 30), (27, 31), (34, 25), (30, 25), (32, 22)]), '#FFE6A1', None, None, line=False)
    return a.image()

def tyre_wall():
    a = Art(44, 28)
    foot_shadow(a, 22, 26.5, 18)
    for (x, y) in ((8, 20), (22, 20), (36, 20), (15, 10), (29, 10)):
        a.part(ell(x, y, 7, 6.5), '#2F3B5C', '#1F2A45', '#55658A', rim=2)
        a.part(ell(x, y, 2.6, 2.2), '#9FC8EE', None, None, line=False)
    return a.image()

def light_tower():
    a = Art(30, 66)
    foot_shadow(a, 15, 64.5, 6)
    a.part(box(13, 14, 17, 65), *STEEL, rim=1)
    a.part(rbox(9, 58, 21, 65, 1), *STEEL, rim=1)
    glow(a, lambda r: rbox(4 - r, 4 - r, 26 + r, 14 + r, 1), ((4, 50), (2, 90)), (255, 241, 184))
    a.part(rbox(4, 4, 26, 14, 1), '#2F3B5C', '#1F2A45', None, rim=1)
    for x in (8, 14, 20): a.part(box(x - 2, 6, x + 2, 12), '#FFF1B8', None, None, line=False)
    return a.image()

def cone():
    a = Art(20, 28)
    foot_shadow(a, 10, 26.5, 8)
    a.part(box(2, 22, 18, 26), '#F08A4B', '#B85E2E', None, rim=1)
    a.part(poly([(10, 2), (16, 23), (4, 23)]), '#FFB36B', '#F08A4B', '#FFD6A8', rim=2)
    a.part(box(6, 12, 14, 15), '#FBFDFF', None, None, line=False)
    return a.image()

def rocket_post():
    a = Art(40, 80)
    foot_shadow(a, 20, 78.5, 8)
    a.part(rbox(12, 70, 28, 79, 1), *STEEL, rim=1)
    a.part(box(18, 30, 22, 71), *STEEL, rim=1)
    glow(a, lambda r: ell(20, 18, 9 + r, 15 + r), ((5, 50), (2.5, 90)), (159, 200, 238))
    a.part(poly([(20, 2), (28, 20), (28, 34), (12, 34), (12, 20)]), '#FBFDFF', '#D8E3EE', '#FFFFFF', rim=2)
    a.part(poly([(12, 26), (6, 36), (12, 36)]) | poly([(28, 26), (34, 36), (28, 36)]), '#E8536A', '#A82E44', None, rim=1)
    a.part(ell(20, 18, 3.5, 3.5), '#5E9AD6', '#3F7FD0', '#9FC8EE')
    a.part(poly([(14, 35), (26, 35), (20, 44)]), '#FFB36B', '#F08A4B', '#FFE6A1', rim=1)
    return a.image()

def dish():
    a = Art(48, 60)
    foot_shadow(a, 24, 58.5, 12)
    a.part(box(21, 34, 27, 59), *STEEL, rim=1)
    a.part(rbox(14, 52, 34, 59, 1), *STEEL, rim=1)
    D = ell(24, 22, 20, 18) - ell(30, 16, 20, 18)
    a.part(D, '#D8E3EE', '#A9B8CC', '#FFFFFF', rim=2)
    a.dots([(34, y) for y in range(10, 30)], '#55658A')
    glow(a, lambda r: ell(36, 10, 3 + r, 3 + r), ((3, 50), (1.5, 90)), (255, 79, 163))
    a.part(ell(36, 10, 2.6, 2.6), '#FF4FA3', None, None)
    return a.image()

def planet_lamp():
    a = Art(34, 76)
    foot_shadow(a, 17, 74.5, 6)
    glow(a, lambda r: ell(17, 14, 10 + r, 10 + r), ((5, 60), (2.8, 100)), (255, 179, 107))
    a.part(rbox(11, 68, 23, 75, 1), *STEEL, rim=1)
    a.part(box(15, 24, 19, 69), *STEEL, rim=1)
    a.part(ell(17, 14, 10, 10), '#FFB36B', '#F08A4B', '#FFD6A8')
    a.dots([p for p in ell(17, 14, 9, 9) if 12 <= p[1] <= 13], '#E07A3C')
    a.fill(ell(17, 16, 15, 3.5) - ell(17, 16, 11, 2) - ell(17, 12, 10, 8), '#D3E7F7')
    return a.image()

def antenna():
    a = Art(30, 66)
    foot_shadow(a, 15, 64.5, 6)
    a.part(poly([(13, 6), (17, 6), (22, 65), (8, 65)]), *STEEL, rim=1)
    for y in range(14, 60, 10): a.dots([(x, y) for x in range(10, 21)], '#55658A')
    glow(a, lambda r: ell(15, 4, 3 + r, 3 + r), ((3, 50), (1.5, 90)), (255, 79, 163))
    a.part(ell(15, 4, 2.6, 2.6), '#FF4FA3', None, None)
    return a.image()

def comet_float():
    a = Art(22, 30)
    glow(a, lambda r: ell(8, 22, 5 + r, 5 + r), ((4.5, 60), (2.4, 100)), (159, 200, 238))
    for i in range(14): a.dots([(8 + i, 22 - i)], '#9FC8EE' if i > 4 else '#FFFFFF')
    a.part(ell(8, 22, 4.5, 4.5), '#FFFFFF', '#D3E7F7', None)
    return a.image()

def _sign(board, arrow, post, right=False): return lambda: chevron_sign(board, arrow, post, right)
STEELB = ('#D8E3EE', '#A9B8CC', '#FFFFFF')
NAVYB = ('#2F3B5C', '#1F2A45', '#55658A')
BOY_PROPS = {
    'sakura': [('pine_tree', pine_tree, 'side'), ('pine_small', lambda: pine_tree(False), 'side'), ('camp_lamp', camp_lamp, 'side'),
               ('boulder', boulder, 'side'),
               ('sign_left', _sign(STEELB, ('#FFE6A1', '#F2C46B', None), WOOD), 'side'),
               ('sign_right', _sign(STEELB, ('#FFE6A1', '#F2C46B', None), WOOD, True), 'side'),
               ('gate', log_gate, 'overhead')],
    'macaron': [('palm', palm, 'side'), ('crane', crane, 'side'), ('containers', containers, 'side'), ('lighthouse', lighthouse, 'side'),
                ('boat', boat, 'side'), ('buoy', buoy, 'side'),
                ('sign_left', _sign(STEELB, ('#E8536A', '#A82E44', None), STEEL), 'side'),
                ('sign_right', _sign(STEELB, ('#E8536A', '#A82E44', None), STEEL, True), 'side')],
    'rainbow': [('neon_arch', neon_arch, 'side'), ('billboard', billboard, 'side'), ('tyre_wall', tyre_wall, 'side'), ('light_tower', light_tower, 'side'),
                ('cone', cone, 'side'),
                ('sign_left', _sign(NAVYB, ('#2EE6D6', '#1FB8AB', None), STEEL), 'side'),
                ('sign_right', _sign(NAVYB, ('#2EE6D6', '#1FB8AB', None), STEEL, True), 'side'),
                ('neon_gate', lambda: neon_arch(192, 100, 6.5), 'overhead')],
    'starry': [('rocket_post', rocket_post, 'side'), ('dish', dish, 'side'), ('planet_lamp', planet_lamp, 'side'), ('antenna', antenna, 'side'),
               ('comet', comet_float, 'float'),
               ('sign_left', _sign(NAVYB, ('#FFE6A1', '#F2C46B', None), STEEL), 'side'),
               ('sign_right', _sign(NAVYB, ('#FFE6A1', '#F2C46B', None), STEEL, True), 'side')],
}

# the road colours per track in the boy theme (the same fields as the girls' spec; lap shapes are shared)
BOY_TRACKS = {
    'sakura': {'title': 'Pine Canyon', 'road': ['#B9BFC9', '#AEB4BF'], 'rumble': ['#3F7FD0', '#FBFDFF'], 'lane': '#FBFDFF',
               'ground': ['#9ED98A', '#8FCB7C'], 'ground_dots': '#5FAE5E', 'haze': '#CFE6F5',
               'plan': ['pine_tree', 'camp_lamp', 'pine_small', 'boulder', 'pine_tree', 'pine_small'], 'overhead': 'gate', 'floaters': None},
    'macaron': {'title': 'Harbour Run', 'road': ['#C9CDD6', '#BFC3CD'], 'rumble': ['#FFB36B', '#FBFDFF', '#E8536A', '#FBFDFF'], 'lane': '#FBFDFF',
                'ground': ['#F2DDB0', '#E9D2A0'], 'ground_dots': '#FBFDFF', 'haze': '#BDE7F3',
                'plan': ['palm', 'containers', 'crane', 'buoy', 'boat', 'palm', 'lighthouse', 'containers'], 'overhead': None, 'floaters': None},
    'rainbow': {'title': 'Neon Circuit', 'road': ['#3A3F6E', '#343962'], 'rumble': ['#2EE6D6', '#FF4FA3'], 'lane': '#FFE6A1',
                'ground': ['#2A2F55', '#262A4E'], 'ground_dots': '#2EE6D6', 'haze': '#3B3474',
                'plan': ['billboard', 'light_tower', 'tyre_wall', 'neon_arch', 'cone', 'light_tower'], 'overhead': 'neon_gate', 'floaters': None},
    'starry': {'title': 'Comet Skyway', 'road': ['#4B4F88', '#454980'], 'rumble': ['#FFE6A1', '#5E9AD6'], 'lane': '#FFF1B8',
               'ground': ['#3E3672', '#393069'], 'ground_dots': '#9FC8EE', 'haze': '#3B3470',
               'plan': ['rocket_post', 'dish', 'planet_lamp', 'antenna', 'rocket_post', 'dish'], 'overhead': None, 'floaters': 'comet'},
}
