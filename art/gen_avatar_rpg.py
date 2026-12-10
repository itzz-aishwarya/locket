"""Chibi RPG sprite (owner's reference, 2026-12-10), second pass after a pixel-by-pixel comparison.
Rules taken from the reference:
  1. Proportions: the head (with hair) is ~60% of the sprite; a tiny body and short stubby legs.
  2. Hair is built from pointy clumps (fringe locks with sharp tips, jagged side locks), each clump shaded on
     its own and separated from the next by a darker line, with small puffs high on the head.
  3. A dark 1 px outline around the figure AND between parts (hair/face, sleeves/body, skirt/legs).
  4. Shading comes from one direction (light from the top left): a shade band on the right/bottom of a part and
     under the hair, never a light rim all the way round (no pillow shading).
  5. Eyes are tall: a thick dark top lash, a white sparkle, a darker top iris and a lighter bottom.
  6. Details stay clean and minimal (no checker noise).
Draws the default look (pink pigtails, brown eyes, mint frock, skin tone 4), front view, 40 x 52 art px,
plus a 4-frame walk.  Run: python art/gen_avatar_rpg.py"""
import math, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 40, 52
K = '#3A2230'          # the outline

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def tones(base, shadow):  # highlight, base, shade, deep
    return [mix(base, '#FFFFFF', .45), base, mix(base, shadow, .3), mix(base, shadow, .55)]
PAD = 4   # drawing may spill 4 px past the 40-px body box (puffs); the image is that much wider
def inside(x, y): return -PAD <= x < W + PAD and 0 <= y < H
def ell(cx, cy, rx, ry): return {(x, y) for y in range(H) for x in range(-PAD, W + PAD) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def poly(pts):
    out = set()
    for y in range(H):
        for x in range(-PAD, W + PAD):
            px_, py_, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py_) != (y2 > py_) and px_ < (x2 - x1) * (py_ - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def mirror(m): return {(W - 1 - x, y) for (x, y) in m}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))

REF = os.environ.get('LOOK') == 'ref'   # LOOK=ref: the reference's colours (pale skin, red eyes, rose hair), to compare the drawing
SKIN = tones('#FFE9DC' if REF else '#EDBE9C', '#D08080' if REF else '#B85F64')
HAIR = tones('#F28AA0' if REF else '#F59BBE', '#A0407A')
MINT = tones('#B9E4CC', '#3F7F86')
CREAM = tones('#FFF6EC', '#9E8AA6')
ROSE = tones('#E9668F', '#8E2F5E')
TIE = tones('#FFD25E', '#B5702E')
EYE = '#D8385A' if REF else '#7A4A30'

# Parts are painted back to front into one map: part name per pixel, colour per pixel.
part, col, Z = {}, {}, {}
def put(name, z, mask, colour_of):
    for c in mask:
        if inside(*c):
            part[c] = name; Z[c] = z; col[c] = colour_of(c)

def directional(mask, t, band=1):
    """Base, a shade band on the right and bottom (light comes from the top left)."""
    def f(c):
        x, y = c
        if any((x + d, y) not in mask for d in range(1, band + 1)) or (x, y + 1) not in mask: return t[2]
        return t[1]
    return f

# ---------- back layers ----------
# Side hair falling past the shoulders, ending in jagged points.
side = poly([(4, 13), (11, 13), (12.5, 27), (11.5, 33), (9.5, 30.5), (7.5, 35), (6, 31), (2.5, 33.5), (1.5, 27), (2.5, 19)])
side_r = mirror(side)
back = ell(20, 16, 16.5, 15) | side | side_r
put('hairback', 0, back, lambda c: HAIR[2] if (c[0] < 7 or c[0] > 32 or c[1] > 26) else HAIR[1])
for (x, y) in back:                                    # lock separations in the falling hair
    if y > 19 and (x == round(7 - (y - 19) * .15) or x == round(32 + (y - 19) * .15) or (x in (9, 30) and y > 26)): col[(x, y)] = HAIR[3]

# Small puffs high on the head, with yellow hair ties.
for s in (-1, 1):
    puff = ell(20 + s * 15.5, 7.5, 5.4, 6)
    put('puff', 1, puff, lambda c, s=s: HAIR[2] if (c[0] - (20 + s * 15)) * s > 1 or c[1] > 10 else HAIR[1])
    for y in range(7, 12):
        c = (round(20 + s * 16.5 - (y - 7) * .3 * s), y)
        if c in puff: col[c] = HAIR[3]
    tie = {(round(20 + s * 10.6), y) for y in (6, 7, 8)} | {(round(20 + s * 11.6), y) for y in (6, 7, 8)}
    put('tie', 2, tie, lambda c: TIE[1] if c[1] < 9 else TIE[2])

# ---------- body ----------
legs = {(x, y) for x in (16, 17, 18) for y in range(43, 48)} | {(x, y) for x in (21, 22, 23) for y in range(43, 48)}
put('legs', 3, legs, lambda c: SKIN[2] if c[0] in (18, 23) else SKIN[1])
socks = {(x, y) for x in (16, 17, 18) for y in range(46, 48)} | {(x, y) for x in (21, 22, 23) for y in range(46, 48)}
put('socks', 4, socks, lambda c: CREAM[2] if c[0] in (18, 23) else CREAM[1])
shoes = {(x, y) for x in range(15, 20) for y in (48, 49)} | {(x, y) for x in range(20, 25) for y in (48, 49)}
put('shoe', 5, shoes, lambda c: ROSE[2] if c[1] == 49 or c[0] in (19, 24) else ROSE[1])
col[(16, 48)] = ROSE[0]; col[(21, 48)] = ROSE[0]

arms = {(x, y) for x in (10, 11) for y in range(33, 38)} | {(x, y) for x in (28, 29) for y in range(33, 38)}
put('arms', 6, arms, lambda c: SKIN[2] if c[0] in (11, 29) else SKIN[1])
hands = {(10, 38), (11, 38), (10, 39), (11, 39), (28, 38), (29, 38), (28, 39), (29, 39)}
put('hands', 6, hands, lambda c: SKIN[1] if c[1] == 38 else SKIN[2])

skirt = poly([(13, 36), (27, 36), (30, 43), (10, 43)])
put('skirt', 7, skirt, directional(skirt, MINT))
for (x, y) in skirt:                                   # three soft pleats
    if x in (15, 20, 25) and y > 38: col[(x, y)] = MINT[2]
hem = {(x, 43) for x in range(10, 30)}
put('hem', 8, hem, lambda c: CREAM[1] if c[0] % 3 else CREAM[2])

torso = poly([(13, 29), (27, 29), (27, 37), (13, 37)])
put('torso', 9, torso, directional(torso, MINT))
for s in (-1, 1):
    sleeve = ell(20 + s * 8.2, 31.5, 3.2, 2.9)
    put('sleeve' + str(s), 10, sleeve, lambda c, s=s: MINT[2] if c[1] >= 33 or (c[0] - 20) * s > 9 else MINT[0] if c[1] <= 30 else MINT[1])
collar = {(x, 29) for x in range(15, 25)} | {(x, 30) for x in (16, 17, 18, 21, 22, 23)}
put('collar', 11, collar, lambda c: CREAM[1] if c[1] == 29 else CREAM[2])
bow = {(18, 31), (19, 31), (20, 31), (21, 31), (19, 32), (20, 32), (18, 33), (21, 33)}
put('bow', 12, bow, lambda c: ROSE[1] if c[1] == 31 else ROSE[2])
col[(19, 31)] = ROSE[3]; col[(20, 31)] = ROSE[3]
for y in (34, 36): col[(20, y)] = CREAM[1]

# ---------- head ----------
face = ell(20, 20, 10, 9.2) | poly([(11, 22), (29, 22), (26, 27), (20, 29), (14, 27)])
put('face', 13, face, lambda c: SKIN[2] if c[0] >= 27 or c[1] >= 27 else SKIN[1])

def eye(x0, flip):
    rows = ['KKKKK', 'eWWEe', 'eWEEe', 'EEEEE', 'ElLLE', '.EEE.']
    pal = {'K': K, 'e': mix(EYE, '#1E0E10', .55), 'E': EYE, 'L': mix(EYE, '#FFD9A8', .5), 'l': mix(EYE, '#FFD9A8', .25), 'W': '#FFFFFF'}
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.':
                c = (x0 + (4 - i if flip else i), 18 + j)
                col[c] = pal[ch]; part[c] = 'eye'; Z[c] = 14
    for c in ([(x0 - 1, 17), (x0 - 1, 18)] if not flip else [(x0 + 5, 17), (x0 + 5, 18)]):   # lash flicks at the outer corner
        col[c] = K; part[c] = 'eye'; Z[c] = 14
eye(12, False); eye(23, True)
for c in [(11, 24), (12, 24), (27, 24), (28, 24)]: col[c] = mix(SKIN[1], '#F2708F', .5)
for c in [(18, 25), (21, 25), (19, 26), (20, 26)]: col[c] = '#B5485F'; part[c] = 'mouth'; Z[c] = 14

# Front hair: a cap plus pointed fringe clumps, each shaded on its own with a darker line between clumps.
cap = {(x, y) for (x, y) in ell(20, 13, 15.5, 10.5) if y <= 11}
clumps = []
for tx, ty, w in [(9.5, 22, 3.4), (12.5, 16, 2.8), (15.5, 17, 2.8), (18.5, 15.5, 2.8), (20.5, 19, 1.6), (23, 16, 2.8), (26, 17, 2.8), (28.5, 15.5, 2.6), (31, 22, 3.2)]:
    clumps.append(poly([(tx - w, 8), (tx + w, 8), (tx + .6, ty), (tx - .2, ty)]))
side_locks = [poly([(8, 10), (12.5, 11), (12, 24), (10.5, 29), (9, 24)]), poly([(31.5, 10), (27, 11), (27.5, 24), (29, 29), (30.5, 24)])]
front = set(cap)
for m in clumps + side_locks: front |= m
def hair_colour(c):
    x, y = c
    if y <= 4: return HAIR[0] if 15 <= x <= 22 else HAIR[1]
    if y in (5, 6) and 12 <= x <= 19 and (x + y) % 3: return HAIR[0]   # shine on the lit (top-left) side
    if x >= 27 and y >= 5: return HAIR[2]                               # the right side of the head is in shade
    return HAIR[1]
put('fringe', 15, front, hair_colour)
for m in clumps + side_locks:                                       # each clump: a shaded right side
    for (x, y) in m:
        if y > 8 and (x + 1, y) not in m and (x + 1, y) in front: col[(x, y)] = HAIR[2]
for tx, ty, w in [(12.5, 17, 0), (18.5, 16, 0), (23, 17, 0), (28.5, 16.5, 0)]:   # strands radiating from the crown
    for k in range(10):
        t = k / 10
        c = (round(20 + (tx - 20) * (.35 + t * .55)), round(3 + (ty - 3) * (.35 + t * .55)))
        if c in front and part.get(c) == 'fringe': col[c] = HAIR[2]
for (x, y) in face:                                                 # the fringe casts a shadow on the forehead
    if part.get((x, y)) == 'face' and part.get((x, y - 1)) == 'fringe': col[(x, y)] = SKIN[2]

# ---------- outline: around the figure, and between parts (on the front part's edge) ----------
GROUP = {'legs': 'leg', 'socks': 'leg', 'shoe': 'shoe', 'arms': 'arm', 'hands': 'arm', 'skirt': 'dress', 'hem': 'dress',
         'torso': 'dress', 'sleeve-1': 'sl', 'sleeve1': 'sl2', 'collar': 'dress', 'bow': 'bow', 'face': 'face', 'eye': 'face',
         'mouth': 'face', 'fringe': 'hair', 'hairback': 'hair', 'puff': 'puff', 'tie': 'tie'}
out = dict(col)
for (x, y), p in part.items():
    g = GROUP.get(p, p)
    for dx, dy in N4:
        n = (x + dx, y + dy)
        if n not in part: continue
        gn = GROUP.get(part[n], part[n])
        if gn != g and Z[(x, y)] > Z[n] and g != 'bow' and not (g == 'face' and gn == 'hair' and dy == 1):
            if not (g == 'dress' and gn == 'leg') or dy == 1:
                out[(x, y)] = K
for (x, y) in list(part):
    for dx, dy in N4:
        n = (x + dx, y + dy)
        if n not in part and inside(*n): out[n] = K

im = Image.new('RGBA', (W + 2 * PAD, H), (0, 0, 0, 0))
for (x, y), c in out.items():
    if inside(x, y): im.putpixel((x + PAD, y), hx(c) + (255,))
im.save(os.path.join(HERE, 'avatar_rpg_ref.png' if REF else 'avatar_rpg_sample.png'))

# ---------- a front walk cycle (4 frames): feet step, the body bobs ----------
LEG_TOP = 43
def frame(step):
    WW = W + 2 * PAD
    f = Image.new('RGBA', (WW, H), (0, 0, 0, 0))
    upper, lower = im.crop((0, 0, WW, LEG_TOP)), im.crop((0, LEG_TOP, WW, H))
    f.alpha_composite(lower, (0, LEG_TOP))
    if step in (1, 3):
        x0, x1 = (0, WW // 2) if step == 1 else (WW // 2, WW)
        leg = im.crop((x0, LEG_TOP, x1, H))
        f.paste(Image.new('RGBA', (x1 - x0, H - LEG_TOP), (0, 0, 0, 0)), (x0, LEG_TOP))
        f.alpha_composite(leg, (x0, LEG_TOP - 1))
    f.alpha_composite(upper, (0, -1 if step in (1, 3) else 0))
    return f
sheet = Image.new('RGBA', ((W + 2 * PAD) * 4, H), (0, 0, 0, 0))
for i in range(4): sheet.alpha_composite(frame(i), (i * (W + 2 * PAD), 0))
sheet.save(os.path.join(HERE, 'avatar_rpg_ref_walk.png' if REF else 'avatar_rpg_walk.png'))
print('ok')
