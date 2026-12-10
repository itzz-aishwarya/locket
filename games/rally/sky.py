"""Sweet Rally horizon backgrounds: 600 x 200 art px, the bottom edge sits on the horizon, and they tile sideways
(drawn three times wide and cropped, so features crossing the seam wrap cleanly). Far layers get a softer outline."""
import math, random
from PIL import Image
from pix import *
from props import puffs

W, H = 600, 200

class Wide(Art):
    """An Art three tiles wide; every mask is drawn at x, x - W and x + W."""
    def __init__(self): super().__init__(W * 3, H)
    def rep(self, m): return {(x + W + k * W, y) for (x, y) in m for k in (-1, 0, 1)}
    def crop(self): return self.image().crop((W, 0, 2 * W, H))

def bands(a, rows):
    """Flat sky bands: [(y0, colour), ...] top to bottom."""
    for i, (y0, c) in enumerate(rows):
        y1 = rows[i + 1][0] if i + 1 < len(rows) else H
        for y in range(y0, y1):
            for x in range(W * 3): a.px[(x, y)] = c

def soft(c, k=.35): return mix(c, INK, k)

def cloud(a, x, y, s=1.0, base='#FFFFFF', shade='#E8DFF5', line='#D2C3EA'):
    bl = [ell(x - 12 * s, y + 3 * s, 10 * s, 7 * s), ell(x + 12 * s, y + 3 * s, 10 * s, 7 * s), ell(x, y - 2 * s, 13 * s, 10 * s),
          ell(x + 6 * s, y + 5 * s, 16 * s, 5 * s)]
    U = puffs(a, [a.rep(b) for b in bl], base, shade, None, line=False)
    a.outline(U, line)

def hills(a, base, y0, amp, waves, phase, line, shade=None):
    m = set()
    for x in range(W):
        top = y0 - amp * (.5 + .5 * math.sin((x / W) * waves * 2 * math.pi + phase)) - amp * .3 * math.sin((x / W) * waves * 5 * math.pi + phase * 2)
        for y in range(int(top), H + 3): m.add((x, y))
    m = a.rep(m)
    for p in m: a.px[p] = base
    if shade:
        for (x, y) in m:
            if (x, y - 3) not in m and (x - 2, y - 2) in m and (x, y - 1) in m: a.px[(x, y)] = shade
    a.outline(m, line); a.solid |= m
    return m

def sparkle(a, x, y, c='#FFFFFF', r=2):
    a.dots(a.rep({(x + i, y) for i in range(-r, r + 1)} | {(x, y + i) for i in range(-r, r + 1)}), c)

def sakura():
    a = Wide()
    bands(a, [(0, '#BCDCF5'), (52, '#C9E3F8'), (92, '#D7EBFA'), (122, '#E6F1FA'), (146, '#F4ECF5'), (164, '#FCE6EF')])
    for (x, y, s) in ((70, 46, 1.1), (250, 30, .8), (390, 60, 1.3), (530, 38, .9)): cloud(a, x, y, s)
    # a pastel mountain with a snow cap, far away
    for mx, top, half in ((300, 96, 130), (520, 130, 90)):
        M = a.rep(poly([(mx, top), (mx + half, 190), (mx - half, 190)]))
        for (x, y) in M: a.px[(x, y)] = '#D9CCF0' if x < mx + W else '#C9B8E8'
        cap = a.rep({p for p in poly([(mx, top), (mx + half, 190), (mx - half, 190)]) if p[1] < top + 26 + 4 * math.sin(p[0] / 4)})
        for p in cap: a.px[p] = '#FFFFFF' if p[0] < mx + W else '#EEE6FA'
        a.outline(M, '#B3A2D6')
    hills(a, '#E9D9F2', 176, 14, 3, .4, '#CDB8E2')
    hm = hills(a, '#CBEBC3', 186, 10, 4, 1.7, '#9CCB98')
    rnd = random.Random(4)
    for i in range(26):                                     # blossom trees along the near hills
        x = i * W / 26 + rnd.uniform(-6, 6)
        y = min(yy for (xx, yy) in hm if xx == int(x) + W) + 1
        r = rnd.uniform(5, 7.5)
        a.fill(a.rep(box(x - .5, y - r * .6, x + 1.5, y + 2)), '#A57A63')
        t = a.rep(ell(x, y - r * 1.25, r, r * .9))
        U = puffs(a, [t], '#F7B9CB', '#E98AA8', '#FFE3EC', line=False, rim=1)
        a.outline(U, '#D98BA6')
    for (x, y) in ((40, 120), (140, 90), (210, 140), (330, 70), (450, 110), (570, 130), (500, 150)):
        a.dots(a.rep({(x, y), (x + 1, y), (x, y + 1)}), '#F7B9CB')
    return a.crop()

def macaron():
    a = Wide()
    bands(a, [(0, '#A9D8F4'), (50, '#B8E0F7'), (92, '#C8E8F9'), (126, '#D9EFFA'), (150, '#E9F6FB')])
    a.fill(a.rep(ell(470, 120, 26, 26)), '#FFF1C9'); a.fill(a.rep(ell(470, 120, 21, 21)), '#FFE6A1')
    a.dots(a.rep({p for p in ell(470, 120, 21, 21) if p[0] < 462 and p[1] < 112 and (p[0] + p[1]) % 1 == 0 and p in ell(462, 112, 8, 8)}), '#FFF6D6')
    for (x, y, s) in ((60, 50, 1.2), (220, 34, .9), (340, 72, 1.0), (560, 40, 1.1)): cloud(a, x, y, s)
    # far islands with tiny palms
    for (x, w) in ((120, 34), (300, 20), (560, 26)):
        I = a.rep({p for p in ell(x, 170, w, 9) if p[1] < 168})
        for p in I: a.px[p] = '#B9DFAF'
        a.outline(I, '#8FBF8E')
        a.dots(a.rep({(x + 2, y) for y in range(154, 162)}), '#B27A47')
        a.dots(a.rep({(x + 2 + dx, 154 + abs(dx) // 2) for dx in range(-5, 6)}), '#6DBE6A')
    # the sea
    for y0, y1, c in ((168, 176, '#86CBE5'), (176, 184, '#97D4EA'), (184, 192, '#A9DDEF'), (192, 200, '#BDE7F3')):
        for y in range(y0, y1):
            for x in range(W * 3): a.px[(x, y)] = c
    a.dots(a.rep({(x, 167) for x in range(W)}), '#6FB5D3')
    rnd = random.Random(9)
    for i in range(40):
        x, y = rnd.randrange(W), rnd.randrange(170, 196); L = 2 + (y - 168) // 7
        a.dots(a.rep({(x + k, y) for k in range(L)}), '#FFFFFF')
    # a little sailboat
    a.part(a.rep(poly([(398, 152), (398, 164), (388, 164)])), '#F7B9CB', None, None, lc='#C9809A')
    a.part(a.rep(poly([(400, 154), (400, 164), (407, 164)])), '#FFFBF6', None, None, lc='#C9B8D8')
    a.part(a.rep(poly([(386, 165), (409, 165), (405, 169), (390, 169)])), '#FFE6A1', None, None, lc='#C9A86A')
    return a.crop()

RAINBOW = ['#F7B9CB', '#FFC9A8', '#FFE6A1', '#C3E8D2', '#C7E3F7', '#CBB4EE']
def rainbow():
    a = Wide()
    bands(a, [(0, '#D6C6F2'), (44, '#E1CFF5'), (84, '#ECD8F4'), (118, '#F6DEF0'), (144, '#FCE4EA'), (164, '#FFEBE3')])
    for k in (0, 1):
        cx = 150 + k * 300; R = 150
        for i, c in enumerate(RAINBOW):
            m = a.rep({p for p in ell(cx, 230, R - i * 6, R - i * 6) - ell(cx, 230, R - (i + 1) * 6, R - (i + 1) * 6)})
            for p in m:
                if p[1] < H: a.px[p] = mix(c, '#FFFFFF', .25)
    rnd = random.Random(2)
    for i in range(28):
        x, y = rnd.randrange(W), rnd.randrange(6, 140)
        if i % 3 == 0: sparkle(a, x, y, '#FFFFFF', 2)
        else: a.dots(a.rep({(x, y)}), '#FFFFFF')
    for (x, y, s) in ((80, 70, .9), (330, 50, .7), (500, 90, 1.0)): cloud(a, x, y, s)
    # the sea of clouds the bridge runs over
    bl = []
    for i in range(22):
        x = i * W / 22; bl.append(ell(x, 186 + 4 * math.sin(i * 1.7), 18 + 4 * math.sin(i * 2.3), 12))
    bl.append(box(0, 188, W, H + 3))
    U = puffs(a, [a.rep(b) for b in bl], '#FFFFFF', '#EDE4FA', None, line=False, rim=2)
    a.outline(U, '#D9CBEF')
    return a.crop()

def starry():
    a = Wide()
    bands(a, [(0, '#222A55'), (40, '#293262'), (76, '#313A6E'), (108, '#3B4379'), (134, '#494C86'), (154, '#5B5793'), (170, '#6E64A2')])
    rnd = random.Random(5)
    for i in range(110):
        x, y = rnd.randrange(W), rnd.randrange(2, 150)
        c = ['#FFFFFF', '#FFF1B8', '#DCCBF2'][i % 3]
        if i % 11 == 0: sparkle(a, x, y, '#FFF1B8', 2)
        elif i % 5 == 0: sparkle(a, x, y, c, 1)
        else: a.dots(a.rep({(x, y)}), c)
    # the moon with a sleepy face
    a.fill(a.rep(ell(430, 52, 26, 26)), '#3B4379'); a.fill(a.rep(ell(430, 52, 22, 22)), '#4A4E86')
    moon = ell(430, 52, 16, 16) - ell(439, 45, 13, 13)
    a.part(a.rep(moon), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.dots(a.rep({(421, 52), (422, 53), (423, 53), (424, 52)}), K); a.dots(a.rep({(421, 56), (422, 56)}), '#F49AB8')
    # a shooting star
    a.dots(a.rep({(150 + i, 40 + i // 2) for i in range(26)}), '#DCCBF2'); a.dots(a.rep({(150 + i, 40 + i // 2) for i in range(10)}), '#FFFFFF')
    sparkle(a, 148, 39, '#FFFFFF', 2)
    # a far city with lit windows and a ferris wheel
    town = set(); rnd = random.Random(11); x = 0
    tops = []
    while x < W:
        w = rnd.choice((12, 16, 20, 24)); h = rnd.randrange(14, 40)
        town |= box(x, H - h, x + w, H + 3); tops.append((x, w, h)); x += w + rnd.choice((0, 2, 4))
    fx, fy, fr = 250, 162, 24
    wheel = ell(fx, fy, fr, fr) - ell(fx, fy, fr - 2, fr - 2)
    for k in range(8):
        ang = k * math.pi / 4; wheel |= thick_line(fx, fy, fx + fr * math.cos(ang), fy + fr * math.sin(ang), 1)
    wheel |= poly([(fx, fy), (fx - 14, H), (fx - 10, H)]) | poly([(fx, fy), (fx + 14, H), (fx + 10, H)])
    for p in a.rep(wheel): a.px[p] = '#2F2A5E'
    for k in range(8):
        ang = k * math.pi / 4 + .2
        a.dots(a.rep({(round(fx + fr * math.cos(ang)), round(fy + fr * math.sin(ang)))}), ['#F7B9CB', '#FFE6A1'][k % 2])
    T = a.rep(town)
    for p in T: a.px[p] = '#3B3470'
    a.outline(T, '#2A2456')
    for (x, w, h) in tops:
        for wy in range(H - h + 4, H - 2, 5):
            for wx in range(x + 3, x + w - 3, 4):
                if rnd.random() < .45: a.dots(a.rep({(wx, wy), (wx + 1, wy), (wx, wy + 1), (wx + 1, wy + 1)}), rnd.choice(('#FFE6A1', '#FFE6A1', '#F7B9CB')))
        if rnd.random() < .3: a.dots(a.rep({(x + w // 2, H - h - k) for k in range(1, 5)}), '#2A2456'); a.dots(a.rep({(x + w // 2, H - h - 5)}), '#F7B9CB')
    return a.crop()

SKIES = {'sakura': sakura, 'macaron': macaron, 'rainbow': rainbow, 'starry': starry}
