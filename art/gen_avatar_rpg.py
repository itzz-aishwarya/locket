"""Chibi RPG sprite style for the whole app and game (owner's reference, 2026-12-10): about 48 x 64 art px,
a big head with lots of hair volume, a small body, a bold dark outline, 2-3 shades per colour plus a highlight.
This pass draws the default look (pink pigtails, brown eyes, mint frock, skin tone 4), front view.
Run: python art/gen_avatar_rpg.py -> art/avatar_rpg_sample.png"""
import math, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 48, 64
OUTLINE = '#3A2230'

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def tones(base, shadow):  # highlight, light, base, shade, line (inner line art)
    return [mix(base, '#FFFFFF', .6), mix(base, '#FFFFFF', .28), base, mix(base, shadow, .32), mix(base, shadow, .62)]
def inside(x, y): return 0 <= x < W and 0 <= y < H
def ell(cx, cy, rx, ry): return {(x, y) for y in range(H) for x in range(W) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def poly(pts):
    out = set()
    for y in range(H):
        for x in range(W):
            px_, py_, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py_) != (y2 > py_) and px_ < (x2 - x1) * (py_ - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def mirror(m): return {(W - 1 - x, y) for (x, y) in m}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
def edge(mask): return {(x, y) for (x, y) in mask if any((x + dx, y + dy) not in mask for dx, dy in N4)}

px, figure = {}, set()
def shade(mask, t, line=True):
    """Base fill, light on the top-left inner edge, shade on the bottom-right inner edge, inner line art."""
    for (x, y) in mask:
        c = t[2]
        if (x + 1, y) not in mask or (x, y + 1) not in mask or (x + 1, y + 1) not in mask: c = t[3]
        elif (x - 1, y) not in mask or (x, y - 1) not in mask: c = t[1]
        px[(x, y)] = c
    if line:
        for c in edge(mask): px[c] = t[4]
    figure.update(mask)

SKIN = tones('#EDBE9C', '#B85F64')
HAIR = tones('#F59BBE', '#9B3F78')
MINT = tones('#B9E4CC', '#3F7F86')
CREAM = tones('#FFF6EC', '#9E8AA6')
ROSE = tones('#E9668F', '#8E2F5E')
EYE = '#7A4A30'

# Pigtails (behind): big soft bunches on each side that flare out and curl, with strand lines.
for s in (-1, 1):
    tail = ell(24 + s * 16, 29, 5, 7.5) | ell(24 + s * 18, 38, 4.6, 7) | ell(24 + s * 17, 45.5, 3.6, 4.6) | ell(24 + s * 15, 50, 2.4, 2.4)
    shade(tail, HAIR)
    for y in range(26, 50):                                  # one strand line down the bunch
        x = round(24 + s * (17 + 1.5 * math.sin((y - 24) / 6)))
        if (x, y) in tail and (x, y) not in edge(tail) and y % 7 != 0: px[(x, y)] = HAIR[3]
    for y in range(25, 33):
        x = round(24 + s * 13.5)
        if (x, y) in tail and (x, y) not in edge(tail): px[(x, y)] = HAIR[1]
back = ell(24, 21, 15, 14)
shade(back, [HAIR[3]] * 4 + [HAIR[4]])

# Legs, socks, shoes.
legs = poly([(19.5, 52), (23, 52), (22.8, 59), (19.8, 59)]) | poly([(25, 52), (28.5, 52), (28.2, 59), (25.2, 59)])
shade(legs, SKIN)
for (x, y) in legs:
    if y >= 56: px[(x, y)] = CREAM[2] if (x, y) not in edge(legs) else CREAM[4]
shoes = ell(21, 60.5, 2.8, 1.9) | ell(27, 60.5, 2.8, 1.9)
shade(shoes, ROSE)
px[(20, 60)] = '#FFFFFF'; px[(26, 60)] = '#FFFFFF'

# Arms, hands, the frock (puff sleeves, collar, bow), lace hem.
arms = poly([(13.5, 40), (16.5, 40), (15.5, 48), (13, 48)]) | mirror(poly([(13.5, 40), (16.5, 40), (15.5, 48), (13, 48)]))
shade(arms, SKIN)
hands = ell(14, 49, 1.8, 1.7) | ell(34, 49, 1.8, 1.7)
shade(hands, SKIN)
skirt = poly([(17, 45), (31, 45), (36, 53), (12, 53)])
shade(skirt, MINT)
for x0 in (18, 22, 26, 30):                                   # pleats
    for y in range(47, 53):
        x = round(24 + (x0 - 24) * (1 + (y - 45) / 14))
        if (x, y) in skirt and (x, y) not in edge(skirt): px[(x, y)] = MINT[3]
for x in range(12, 37):                                        # lace hem
    if (x, 53) in skirt or 12 <= x <= 36: px[(x, 53)] = CREAM[2] if x % 2 else CREAM[1]
    if x % 2 == 0 and 13 <= x <= 35: px[(x, 54)] = CREAM[3]
figure |= {(x, 53) for x in range(12, 37)} | {(x, 54) for x in range(13, 36, 2)}
body = poly([(17.5, 36), (30.5, 36), (31, 46), (17, 46)])
shade(body, MINT)
for s in (-1, 1):                                              # puff sleeves with cream cuffs
    sl = ell(24 + s * 8.5, 39, 4, 3.4)
    shade(sl, MINT)
    for x in range(int(24 + s * 8.5 - 3), int(24 + s * 8.5 + 4)):
        if (x, 42) in sl: px[(x, 42)] = CREAM[2]
collar = ell(21.5, 36.5, 3.4, 1.8) | ell(26.5, 36.5, 3.4, 1.8)
shade(collar, CREAM)
bow = {(22, 38), (23, 38), (23, 39), (22, 40), (24, 39), (25, 38), (26, 38), (25, 39), (26, 40)}
for c in bow: px[c] = ROSE[2]
px[(24, 39)] = ROSE[4]; px[(22, 38)] = ROSE[1]; px[(25, 38)] = ROSE[1]
px[(23, 41)] = ROSE[3]; px[(25, 41)] = ROSE[3]
figure |= bow

# Head: neck, face, eyes, blush, mouth.
neck = {(x, y) for x in range(22, 26) for y in range(33, 37)}
shade(neck, SKIN, line=False)
for x in range(22, 26): px[(x, 34)] = SKIN[3]
face = ell(24, 23, 11, 10.5) | poly([(15, 25), (33, 25), (30, 32), (24, 34.5), (18, 32)])
shade(face, SKIN)
def eye(x0, flip):
    rows = ['KKKKK',
            'KDDDD',
            'KWDPD',
            'KWIPI',
            'KIIII',
            'KILLI',
            '.KKKK']
    pal = {'K': '#3A2230', 'D': mix(EYE, '#2A1418', .45), 'I': EYE, 'L': mix(EYE, '#FFE0B0', .45), 'P': mix(EYE, '#1A0C0C', .6), 'W': '#FFFFFF'}
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': px[(x0 + (4 - i if flip else i), 23 + j)] = pal[ch]
    px[(x0 + (-1 if not flip else 5), 23)] = '#3A2230'          # outer lash flick
eye(17, False); eye(27, True)
for x in (16, 17, 30, 31): px[(x, 30)] = mix(SKIN[2], '#F2708F', .55)
px[(23, 31)] = mix(SKIN[2], '#B5485F', .7); px[(24, 31)] = mix(SKIN[2], '#B5485F', .7)

# Front hair: a full fringe with strand tips, side locks over the cheeks, shine, ribbons.
cap = ell(24, 19, 14, 12.5)
def fringe_edge(x):
    tips = [(13, 26), (17, 22), (21, 23), (24, 21), (27, 23), (31, 22), (35, 26)]
    return max(16, *[ty - abs(x + .5 - tx) * 1.7 for tx, ty in tips])
front = {(x, y) for (x, y) in cap if y < fringe_edge(x)}
locks = poly([(10, 20), (15, 21), (15, 30), (12.5, 34), (10.5, 30)]) | mirror(poly([(10, 20), (15, 21), (15, 30), (12.5, 34), (10.5, 30)]))
front |= locks
shade(front, HAIR)
for x0 in (17, 24, 31):                                     # strands
    for y in range(11, 26):
        x = round(x0 + (x0 - 24) * (y - 11) / 22)
        if (x, y) in front and (x, y) not in edge(front) and 14 < y < 24: px[(x, y)] = HAIR[3]
for x in range(15, 34):                                     # shine band
    y = round(13 - 3 * math.sin((x - 15) / 19 * math.pi))
    if (x, y) in front and x % 3: px[(x, y)] = HAIR[0]
for s in (-1, 1):                                           # ribbons where the pigtails tie
    cx = round(24 + s * 13.5)
    rib = {(cx - 2, 17), (cx - 1, 17), (cx + 1, 17), (cx + 2, 17), (cx - 2, 18), (cx, 18), (cx + 2, 18), (cx - 1, 19), (cx + 1, 19)}
    for c in rib: px[c] = ROSE[2]
    px[(cx, 18)] = ROSE[4]; px[(cx - 2, 17)] = ROSE[1]
    figure |= rib

# Bold dark outline around the whole figure.
for (x, y) in list(figure):
    for dx, dy in N4:
        c = (x + dx, y + dy)
        if c not in figure and inside(*c): px[c] = OUTLINE

im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for (x, y), c in px.items():
    if inside(x, y): im.putpixel((x, y), hx(c) + (255,))
im.save(os.path.join(HERE, 'avatar_rpg_sample.png'))
print('ok')

# ---------- a front walk cycle (4 frames): feet step, the body bobs, the hair bounces a beat later ----------
base = im
LEG_TOP = 52
def frame(step):
    f = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bob = 1 if step in (1, 3) else 0
    upper = base.crop((0, 0, W, LEG_TOP)); lower = base.crop((0, LEG_TOP, W, H))
    f.alpha_composite(lower, (0, LEG_TOP))
    if step in (1, 3):                      # lift one foot: move that leg's pixels up 1
        side = (0, 24) if step == 1 else (24, 48)
        leg = base.crop((side[0], LEG_TOP, side[1], H))
        clear = Image.new('RGBA', (side[1] - side[0], H - LEG_TOP), (0, 0, 0, 0))
        f.paste(clear, (side[0], LEG_TOP)); f.alpha_composite(leg, (side[0], LEG_TOP - 1))
    f.alpha_composite(upper, (0, -bob))
    return f
sheet = Image.new('RGBA', (W * 4, H), (0, 0, 0, 0))
for i in range(4): sheet.alpha_composite(frame(i), (i * W, 0))
sheet.save(os.path.join(HERE, 'avatar_rpg_walk.png'))
print('walk ok')
