"""The app avatar (decision 68, revised): the same girl and outfit as the garden chibi, re-imagined for the app's
"world" like a character sheet: about 4 heads tall, slim limbs, a small soft face, flowing pigtails with lighter
tips, and a detailed frock. 80 x 160 art px. Soft cel shading (light from the top left) and coloured line art:
each part is outlined in its own darkest tone, never black.
This pass draws the default look (pink pigtails, brown eyes, mint frock, skin tone 4) as the style sample.
Run: python art/gen_avatar_app.py -> art/avatar_app_sample.png"""
import math, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 80, 160

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def tones(base, shadow, line):
    """hi, light, base, shade, line: soft pastel cel tones; the line is the part's own dark colour."""
    return [mix(base, '#FFFDF8', .7), mix(base, '#FFFDF8', .35), base, mix(base, shadow, .3), line]

def inside(x, y): return 0 <= x < W and 0 <= y < H
def ell(cx, cy, rx, ry): return {(x, y) for y in range(H) for x in range(W) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def poly(pts):
    out = set()
    ys = [p[1] for p in pts]
    for y in range(max(0, int(min(ys))), min(H, int(max(ys)) + 1)):
        for x in range(W):
            px, py, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def mirror(m): return {(W - 1 - x, y) for (x, y) in m}
def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return (u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
            u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1])
def stroke(curve, radius, steps=160):
    """A soft tube along a bezier: discs of radius(t). Returns {pixel: t} (t = how far along, for gradients)."""
    out = {}
    for k in range(steps + 1):
        t = k / steps
        cx, cy = bez(*curve, t)
        r = radius(t)
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if inside(x, y) and (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r and (x, y) not in out: out[(x, y)] = t
    return out

px = {}
def paint(mask, colour_of):
    for c in mask:
        if inside(*c): px[c] = colour_of(c)
def lined(mask):
    """Pixels on the inside edge of a shape (its line art)."""
    return {(x, y) for (x, y) in mask if any((x + dx, y + dy) not in mask for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
def cel(mask, t, light_edge=1, shade_edge=2):
    """Base fill, a lit band on the top-left side, a shade band on the bottom-right side, then the line."""
    def colour(c):
        x, y = c
        if all((x + d, y) in mask for d in range(1, shade_edge + 1)) and all((x, y + d) in mask for d in range(1, shade_edge + 1)):
            if any((x - d, y) not in mask or (x, y - d) not in mask for d in range(1, light_edge + 1)): return t[1]
            return t[2]
        return t[3]
    paint(mask, colour)
    paint(lined(mask), lambda c: t[4])

# ---------- the default look ----------
SKIN = tones('#EDBE9C', '#C8707A', '#9A5A55')
HAIR = tones('#F5A9C2', '#B776B8', '#8E4F86')
TIP = '#FFE3EC'                                   # pigtails fade lighter toward the tips
EYE = tones('#6B4632', '#2E1A1A', '#3B2233')
MINT = tones('#BDE6CF', '#6FA3A8', '#4E7D7E')
CREAM = tones('#FFF7EE', '#C9B7C8', '#9C8BA0')
ROSE = tones('#F08DAE', '#B5517E', '#8E3A62')

# 1. Pigtails and the hair behind the head.
TAIL = lambda s: [(40 + s * 15, 16), (40 + s * 33, 30), (40 + s * 17, 92), (40 + s * 29, 134)]
def tail(side):
    s = side
    c = TAIL(s)
    t = stroke(c, lambda u: max(1.8, (7.6 - 4 * u) * (.55 + .45 * math.sin(math.pi * min(1, .15 + u * .95)))), 220)
    e = c[3]
    curl = stroke([e, (e[0] - s * 3, e[1] + 9), (e[0] + s * 7, e[1] + 10), (e[0] + s * 5, e[1] + 2)], lambda u: 1.5, 80)
    for k in curl: t.setdefault(k, 1.0)
    return t
for side in (-1, 1):
    tt = tail(side)
    mask = set(tt)
    def col(c, tt=tt, side=side):
        x, y = c
        u = tt[c]
        edge_light = (x - 1, y) not in mask if side < 0 else (x + 1, y) not in mask  # outer edge catches the light
        base = HAIR[1] if (x - 2, y) not in mask else HAIR[2]
        if (x + 2, y) not in mask: base = HAIR[3]
        return mix(base, TIP, max(0, (u - .45) / .55) * .85)
    paint(mask, col)
    ln = lined(mask)
    for off in (-2.6, 1.8):                              # two long strand lines flowing down the tail
        for j in range(25, 205):
            t = j / 220
            cx, cy = bez(*TAIL(side), t)
            q = (round(cx + off * (1 - t * .7)), round(cy))
            if q in mask and q not in ln and not (60 < j < 70 or 140 < j < 150): px[q] = mix(HAIR[3], TIP, max(0, (t - .5)) * .8)
    paint(lined(mask), lambda c, tt=tt: mix(HAIR[4], '#D98FB0', max(0, tt[c] - .55) * 1.2))
back = ell(40, 30, 19, 19)
cel(back, [HAIR[3], HAIR[3], HAIR[3], HAIR[3], HAIR[4]])

# 2. Legs, socks and shoes.
legs = poly([(33.6, 96), (38.6, 96), (38, 145), (34.4, 145)]) | poly([(41.4, 96), (46.4, 96), (45.6, 145), (42, 145)])
cel(legs, SKIN, shade_edge=1)
socks = {c for c in legs if c[1] >= 132}
paint(socks, lambda c: CREAM[1] if c[0] in (35, 43) else CREAM[2]); paint({c for c in lined(legs) if c[1] >= 132}, lambda c: CREAM[4])
paint({(x, 132) for x in range(34, 46) if (x, 132) in legs}, lambda c: CREAM[3])
shoes = ell(36, 148.4, 4.4, 3) | ell(44, 148.4, 4.4, 3)
cel(shoes, ROSE, shade_edge=1)
paint({(35, 147), (43, 147)}, lambda c: '#FFFFFF')
for bx in (36, 44): paint({(bx - 1, 145), (bx + 1, 145), (bx, 145)}, lambda c: ROSE[3])   # little bows on the straps

# 3. Arms (behind the dress), the frock, sleeves, collar and bows.
for side in (-1, 1):
    arm = stroke([(40 + side * 10, 56), (40 + side * 14, 64), (40 + side * 16, 72), (40 + side * 16, 79)], lambda u: 2.3 - u * .5, 60)
    hand = ell(40 + side * 16, 81, 2.6, 2.8)
    cel(set(arm) | hand, SKIN, shade_edge=1)
skirt = poly([(30, 63), (50, 63), (57, 72), (64, 90), (61, 95), (19, 95), (16, 90), (23, 72)])
cel(skirt, MINT)
for x0 in (26, 31.5, 36.5, 40, 43.5, 48.5, 54):                      # pleats fanning from the waist
    for y in range(70, 94):
        x = round(40 + (x0 - 40) * (y - 58) / 34)
        if (x, y) in skirt and (x, y) not in lined(skirt): px[(x, y)] = MINT[3]
        if (x - 1, y) in skirt and (x - 1, y) not in lined(skirt) and y > 76: px[(x - 1, y)] = MINT[1]
for (x, y) in [(27, 80), (35, 86), (45, 78), (52, 88), (31, 90), (49, 92), (40, 82)]:     # tiny cream flowers
    for c in [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]:
        if c in skirt and c not in lined(skirt): px[c] = CREAM[2]
    px[(x, y)] = '#FFD68A'
petti = set()
for x in range(16, 65):                                               # lace petticoat peeking under the hem
    for y in range(94, 99):
        if 17 + (y - 94) * .6 <= x <= 63 - (y - 94) * .6 and (y < 97 or (x + y) % 3 != 0): petti.add((x, y))
cel(petti, CREAM, shade_edge=1)
paint({(x, 97) for x in range(20, 61) if x % 3 == 0 and (x, 97) in petti}, lambda c: CREAM[3])
bodice = poly([(32, 51), (48, 51), (49, 58), (47, 66), (33, 66), (31, 58)])
cel(bodice, MINT)
paint({(x, 64) for x in range(33, 48)}, lambda c: MINT[3])                       # waist seam
for y in (58, 61): px[(40, y)] = CREAM[1]                                      # buttons
for side in (-1, 1):
    sl = ell(40 + side * 10.5, 54.5, 5.2, 4.4)
    cel(sl, MINT)
    cuff = {(x, y) for (x, y) in sl if y >= 57}
    paint(cuff, lambda c: CREAM[2]); paint({c for c in cuff if c in lined(sl)}, lambda c: CREAM[4])
    for y in (53, 54):                                                         # gathers on the puff
        px[(40 + side * 9, y)] = MINT[3]; px[(40 + side * 12, y)] = MINT[3]
collar = ell(36.5, 51.8, 4.6, 2.4) | ell(43.5, 51.8, 4.6, 2.4)
cel(collar, CREAM, shade_edge=1)
def bow(cx, cy, scale, t):
    loops = poly([(cx, cy), (cx - 5 * scale, cy - 3 * scale), (cx - 6 * scale, cy + 1.5 * scale), (cx - 3 * scale, cy + 2.5 * scale)]) | \
            poly([(cx, cy), (cx + 5 * scale, cy - 3 * scale), (cx + 6 * scale, cy + 1.5 * scale), (cx + 3 * scale, cy + 2.5 * scale)])
    ends = poly([(cx - .5, cy + 1), (cx - 3 * scale, cy + 7 * scale), (cx - 1.2 * scale, cy + 7 * scale)]) | \
           poly([(cx + .5, cy + 1), (cx + 3 * scale, cy + 7 * scale), (cx + 1.2 * scale, cy + 7 * scale)])
    cel(ends, t, shade_edge=1); cel(loops, t, shade_edge=1)
    knot = ell(cx + .5, cy + .7, 1.3 * scale, 1.3 * scale)
    paint(knot, lambda c: t[3]); paint(lined(knot), lambda c: t[4])
bow(40, 55, .8, ROSE)

# 4. Neck and face: a small soft face with a gentle chin.
neck = poly([(37.5, 44), (42.5, 44), (42.2, 52), (37.8, 52)])
cel(neck, SKIN, shade_edge=1); paint({(x, 48) for x in range(38, 43)} | {(x, 49) for x in range(39, 42)}, lambda c: SKIN[3])
face = ell(40, 32, 14, 13.5) | poly([(27.5, 36), (52.5, 36), (47, 44.5), (40, 48), (33, 44.5)])
cel(face, SKIN, shade_edge=1)
paint({c for c in face if c[0] >= 51 and c[1] >= 36 and c not in lined(face)}, lambda c: SKIN[3])   # cheek shadow
def eye(x0, flip):
    rows = ['.KKKKK.',
            'KKKKKKK',
            'KDDDDDK',
            'KWWPPDK',
            'KWIPPIK',
            'KIIIIIK',
            '.KLLLK.',
            '..KKK..']
    pal = {'K': '#3A2420', 'D': EYE[3], 'I': EYE[2], 'L': EYE[1], 'P': mix(EYE[3], '#1E1010', .55), 'W': '#FFFFFF'}
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': px[(x0 + (6 - i if flip else i), 36 + j)] = pal[ch]
    px[(x0 + (-1 if not flip else 7), 36)] = '#3A2420'                   # a little outer lash flick
    px[(x0 + (4 if not flip else 2), 40)] = '#FFF6EE'                    # lower sparkle
eye(29, False); eye(44, True)
for bx in (28, 48):                                                     # blush
    paint({(bx + i, 44) for i in range(4)}, lambda c: mix(SKIN[2], '#F27C9A', .5))
    px[(bx + 1, 44)] = mix(SKIN[1], '#FFFFFF', .5)
paint({(39, 46), (40, 46)}, lambda c: mix(SKIN[2], '#C0607A', .75))                          # a tiny smile

# 5. Front hair: cap, pointed bangs, side locks that frame the face, a shine band, an ahoge, and bows.
cap = ell(40, 27, 19.5, 18)
def bang_edge(x):
    tips = [(28, 35), (33, 34), (39, 32), (45, 34), (51, 35)]
    best = 26
    for tx, ty in tips:
        best = max(best, ty - abs(x + .5 - tx) * 2.6)
    return best if 24 <= x <= 55 else 30
front = {(x, y) for (x, y) in cap if y < bang_edge(x)}
locks = poly([(23, 22), (29, 24), (28, 44), (25.5, 52), (23, 44)]) | mirror(poly([(23, 22), (29, 24), (28, 44), (25.5, 52), (23, 44)]))
front |= locks
ahoge = stroke([(40, 11), (42, 5), (47, 4), (46, 8)], lambda u: 1.1, 40)
front |= set(ahoge)
def hair_colour(c):
    x, y = c
    lit = (x - 2, y) not in front or (x, y - 2) not in front
    dark = (x + 2, y) not in front or y > 33
    return HAIR[3] if dark and not lit else HAIR[1] if lit else HAIR[2]
paint(front, hair_colour)
for x0 in (27, 32, 37, 43, 48, 53):                                  # strand lines toward each bang tip
    for y in range(14, 36):
        x = round(x0 + (x0 - 40) * (y - 14) / 30)
        if (x, y) in front and (x, y) not in lined(front) and y > 15: px[(x, y)] = HAIR[3]
for x in range(25, 55):                                              # shine band
    y = round(19 - 6 * math.sin((x - 25) / 30 * math.pi))
    if (x, y) in front and x % 4: px[(x, y)] = HAIR[0]; px[(x, y + 1)] = HAIR[1]
paint(lined(front), lambda c: HAIR[4])
paint({(x, y) for (x, y) in face if (x, y - 1) in front and (x, y) not in front}, lambda c: SKIN[3])   # bangs cast a soft shadow
for cx in (23, 57):                                                  # bows where the pigtails tie
    bow(cx, 17, 1.0, ROSE)

im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for (x, y), c in px.items(): im.putpixel((x, y), hx(c) + (255,))
im.save(os.path.join(HERE, 'avatar_app_sample.png'))
print('ok')
