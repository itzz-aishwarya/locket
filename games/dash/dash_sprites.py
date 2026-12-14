"""Petal Dash sprites (every frame drawn in the games/shove style) and the hero's poses built from the avatar.
SPRITES maps a name to (frame width, frame height, [frame images]); pack() lays them out into one sheet + rects."""
import math
from PIL import Image
from dash_lib import *
from dash_decor import flower, leaf, glow

HOT = ('#F4729F', '#D9507F', '#FFC2D6')       # collectible heart: base, shade, highlight


def heart_sx(cx, cy, s, sx):
    """A heart squashed horizontally to sx (1 = full, ~0 = edge on)."""
    out = set()
    for y in range(-s - 1, s + 2):
        for x in range(-s - 3, s + 3):
            u, v = (x + .5) / s * 1.15 / max(sx, .05), -(y + .5) / s * 1.15 + .25
            if (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0: out.add((cx + x, cy + y))
    return out


# ---------- collectibles ----------
def heart_frames():
    out = []
    for i, sx in enumerate((1, .68, .25, .68)):
        a = Art(12, 12)
        m = heart_sx(6, 5, 4, sx)
        if i == 2: m = rbox(4, 1, 8, 10, 1) | {(5, 10), (6, 10)}
        back = i == 3
        a.part(m, HOT[1] if back else HOT[0], mix(HOT[1], INK, .2) if back else HOT[1], None if back else HOT[2])
        if i == 0: a.dots([(3, 3), (3, 4), (4, 3)], '#FFFFFF')
        if i == 1: a.dots([(5, 3), (5, 4)], '#FFFFFF')
        out.append(a.image())
    return out

def locket_base(a, empty=False):
    a.part(edge(ell(8, 2.5, 2.2, 2.2)) | {(8, 0)}, GOLD[1], None, None, line=False)
    for p in edge(ell(8, 2.5, 2.2, 2.2)): a.px[p] = K
    m = heart(8, 9, 5)
    if empty:
        a.part(m, '#EADFEA', '#D0C0D4', '#F7F1F6')
        return m
    a.part(m, GOLD[0], GOLD[1], GOLD[2], band=1)
    inner = edge(heart(8, 9, 3))
    a.dots([p for p in inner if p[1] > 6], GOLD[3])
    a.dots([p for p in inner if p[1] <= 6], GOLD[1])
    a.part(ell(8, 8.5, 1.2, 1.2), '#F06C9B', None, None, line=False)
    return m

def locket_frames():
    out = []
    for f in range(4):
        a = Art(16, 16); m = locket_base(a)
        if f in (1, 2):   # a shine band sweeps across from the top left
            for (x, y) in m:
                if a.px.get((x, y)) != K and (x + y) in ((8, 9) if f == 1 else (14, 15)): a.px[(x, y)] = '#FFFFFF'
        im = a.image()
        if f == 3:
            put(im, 13, 4, '#FFFFFF'); put(im, 12, 4, '#FFF1B8'); put(im, 14, 4, '#FFF1B8'); put(im, 13, 3, '#FFF1B8'); put(im, 13, 5, '#FFF1B8')
            put(im, 3, 13, '#FFFFFF')
        out.append(im)
    return out

def locket_empty():
    a = Art(16, 16); locket_base(a, True)
    return a.image()


# ---------- enemies (all face left; the game mirrors them) ----------
def angry_eye(a, x, y, brow_dir=1):
    """A grumpy eye: a dark pupil with a white glint, a slanted brow above it."""
    a.px[(x, y)] = K; a.px[(x, y + 1)] = K; a.px[(x + 1, y)] = K; a.px[(x + 1, y + 1)] = K; a.px[(x, y)] = '#FFFFFF'
    if brow_dir > 0: a.px[(x - 1, y - 2)] = K; a.px[(x, y - 2)] = K; a.px[(x + 1, y - 1)] = K; a.px[(x + 2, y - 1)] = K
    else: a.px[(x - 1, y - 1)] = K; a.px[(x, y - 1)] = K; a.px[(x + 1, y - 2)] = K; a.px[(x + 2, y - 2)] = K

def bee_frames():
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = 0 if f == 0 else 1
        wing = ell(10, 3.5, 2.8, 2.8) if f == 0 else ell(11.5, 5, 3.4, 1.8)
        a.part(wing, '#F2F8FE', '#C7E3F7', '#FFFFFF', line_col='#8FA9C9')
        a.part({(14, 9 + dy), (15, 10 + dy), (14, 10 + dy), (14, 11 + dy)}, K, None, None, line=False)   # stinger
        body = ell(8.5, 9.5 + dy, 6, 4.8)
        def stripes(x, y): return '#8E6A9E' if x in (9, 10, 13) else '#FFD86A'
        a.part(body, None, '#F2B740', '#FFF1B8', fill=stripes)
        for (x, y) in body:
            if a.px[(x, y)] == '#F2B740' and x in (9, 10, 13): a.px[(x, y)] = '#6F4F80'
        angry_eye(a, 4, 8 + dy, -1)
        a.dots([(3, 11 + dy), (4, 11 + dy)], '#F49AB8')
        a.dots([(5, 12 + dy), (6, 12 + dy)], K)                      # a pout
        a.dots([(6, 4 + dy), (5, 3 + dy), (4, 3 + dy)], K)            # antenna
        a.px[(3, 2 + dy)] = '#F49AB8'
        out.append(a.image())
    return out

def lemon_frames():
    out = []
    for f in range(2):
        a = Art(16, 16)
        for (x, y) in (((4, 14), (5, 14), (5, 15), (6, 15)) if f == 0 else ((10, 14), (11, 14), (10, 15), (11, 15))):
            a.px[(x, y)] = '#E0A36A'
        for (x, y) in (((10, 14), (11, 14), (11, 15), (12, 15)) if f == 0 else ((4, 14), (5, 14), (4, 15), (5, 15))):
            a.px[(x, y)] = '#C98A50'
        body = ell(8, 8.5, 6.4, 5.4) | {(1, 8), (1, 9), (0, 8), (15, 8), (15, 9), (14, 7)}
        dy = 0 if f == 0 else -1
        body = shift(body, 0, dy)
        a.part(body, '#FFE27A', '#F2C84B', '#FFF6C4', band=1)
        leaf(a, 10, 2.5 + dy, 2.6, 1.6)
        a.px[(8, 3 + dy)] = '#6DBE6A'
        # a sour face: squeezed eyes and a wobbly frown
        for (x, y) in ((4, 7), (5, 8), (4, 9)): a.px[(x, y + dy)] = K
        for (x, y) in ((9, 7), (8, 8), (9, 9)): a.px[(x, y + dy)] = K
        for (x, y) in ((5, 12), (6, 11), (7, 11), (8, 12)): a.px[(x, y + dy)] = K
        a.dots([(3, 11 + dy), (10, 11 + dy)], '#F49AB8')
        a.dots([(11, 6 + dy), (12, 7 + dy)], '#FFF6C4')
        out.append(a.image())
    return out

FROG = ('#A8DE9A', '#7FC277', '#CFF0C0')
def frog_frames():
    """sit, crouch (about to hop), hop (legs out)."""
    out = []
    for f in range(3):
        a = Art(16, 16)
        top = (5, 7, 2)[f]
        if f == 2:
            a.part(poly([(2, 10), (0, 15), (3, 15), (5, 11)]), *FROG)
            a.part(poly([(14, 10), (16, 15), (13, 15), (11, 11)]), *FROG)
        else:
            a.part(ell(3, 14.2, 2.8, 1.8), *FROG); a.part(ell(13, 14.2, 2.8, 1.8), *FROG)
        h = 15 - top
        body = ell(8, top + h * .55, 6.5 if f != 1 else 7.2, h * .48)
        a.part(body, *FROG, band=1)
        a.part(ell(8, top + h * .7, 3.5, h * .25), '#FFF6EE', None, None, line=False)
        for ex in (4.5, 11.5):
            a.part(ell(ex, top + .5, 2.4, 2.3), *FROG)
            cx = round(ex - .5)
            a.px[(cx, top)] = '#FFFFFF'; a.px[(cx, top + 1)] = K; a.px[(cx - 1, top + 1)] = K; a.px[(cx + 1, top + 1)] = K   # sleepy grumpy lids
            a.px[(cx - 1, top - 1 if ex < 8 else top - 1)] = FROG[1]
        a.dots([(3, top + 4), (13, top + 4)], '#F49AB8')
        a.dots([(6, top + 4), (7, top + 4), (8, top + 4), (9, top + 4)], K)
        out.append(a.image())
    return out

def puff_frames():
    out = []
    for f in range(3):
        a = Art(16, 16)
        if f == 0:
            a.part(ell(8, 9, 5, 4.5) | ell(4.5, 7, 3, 3) | ell(11.5, 7, 3, 3) | ell(8, 5, 3.5, 3), '#FFFFFF', '#E6DDE8', '#FFFFFF', line_col='#CDBBD3')
            a.dots([(1, 2), (14, 3), (2, 13), (14, 13)], '#FFD86A')
        elif f == 1:
            a.part(ell(8, 9, 6, 5) | ell(3.5, 7, 3, 3) | ell(12.5, 7, 3, 3), '#FFFFFF', '#E6DDE8', '#FFFFFF', line_col='#CDBBD3')
            flower(a, 8, 8, '#F49AB8', '#FFD86A', r=2.6)
        else:
            flower(a, 8, 8, '#F49AB8', '#FFD86A', r=2.8, n=5)
            for (x, y, c) in ((2, 3, '#F7B9CB'), (13, 2, '#FFFFFF'), (14, 12, '#F7B9CB'), (1, 12, '#FFFFFF')):
                a.px[(x, y)] = c; a.px[(x + 1, y)] = c
        out.append(a.image())
    return out


# ---------- power-ups ----------
def wand_frames():
    out = []
    for f in range(2):
        a = Art(16, 16)
        stick = set()
        for i in range(9): stick |= {(2 + i, 14 - i), (3 + i, 14 - i)}
        a.part(stick, '#FFFFFF', '#E3CCF7', None)
        a.dots([(4, 12), (5, 12), (6, 10), (7, 10)], '#F49AB8')
        a.part(star(10.5, 5.5, 5.4, 2.4), GOLD[0], GOLD[1], GOLD[2])
        a.dots([(10, 5)], '#FFFFFF')
        im = a.image()
        for (x, y) in (((2, 3), (14, 11)) if f == 0 else ((3, 7), (14, 1))):
            put(im, x, y, '#FFFFFF'); [put(im, x + dx, y + dy, '#FFF1B8') for dx, dy in N4]
        out.append(im)
    return out

def umbrella_canopy(a, cx, top, w, c=('#F7B9CB', '#E98AA8', '#FFE3EC')):
    r = w / 2
    dome = {(x, y) for (x, y) in ell(cx, top + r * .62, r, r * .62) if y <= top + r * .62}
    scal = set()
    n = max(2, round(w / 6))
    for i in range(n):
        sx = cx - r + (i + .5) * w / n
        scal |= ell(sx, top + r * .62, w / n / 2, 1.8)
    m = dome | {(x, y) for (x, y) in scal if y >= top + r * .62 - 1}
    a.part(m, *c, band=1)
    for i in range(1, n):   # rib lines
        x = round(cx - r + i * w / n - .5)
        for y in range(top + 3, round(top + r * .62) + 1):
            if (x, y) in m and a.px.get((x, y)) != K: a.px[(x, y)] = c[1]
    a.part(ell(cx, top, 1.3, 1.3), '#FFFFFF', None, None)
    return m

def umbrella_frames():
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = 0 if f == 0 else -1
        for y in range(7 + dy, 13 + dy): a.px[(8, y)] = K; a.px[(7, y)] = '#B5835A'
        a.px[(9, 13 + dy)] = '#B5835A'; a.px[(10, 13 + dy)] = '#B5835A'; a.px[(10, 12 + dy)] = '#B5835A'
        for (x, y) in ((7, 13 + dy), (8, 14 + dy), (9, 14 + dy), (10, 14 + dy), (11, 13 + dy), (11, 12 + dy), (10, 11 + dy), (9, 12 + dy), (6, 12 + dy)): a.px.setdefault((x, y), K)
        umbrella_canopy(a, 8, 1 + dy, 15)
        out.append(a.image())
    return out

def umbrella_open():
    """The hero's open umbrella while floating: canopy + a short handle; the handle's bottom (18, 21) is where
    her hands hold it, right on top of her hair."""
    a = Art(36, 22)
    for y in range(9, 22): a.px[(18, y)] = '#B5835A'; a.px[(17, y)] = K; a.px[(19, y)] = K
    umbrella_canopy(a, 18, 1, 35)
    a.dots([(8, 7), (9, 7), (27, 7), (28, 7)], '#FFFFFF')
    return a.image()


# ---------- level pieces ----------
def goal_frames():
    out = []
    for f in range(2):
        a = Art(32, 48)
        a.part(rbox(1, 42, 13, 48, 2), '#F7B9CB', '#E98AA8', '#FFE3EC')
        a.part(box(6, 8, 9, 43), '#FFFFFF', '#E6DDE8', None)
        for y in range(10, 42, 4): a.px[(7, y)] = '#F7B9CB'; a.px[(7, y + 1)] = '#F7B9CB'
        a.part(heart(8, 4, 3), GOLD[0], GOLD[1], GOLD[2])
        ph = f * math.pi
        top = lambda x: 9 + 1.6 * math.sin((x - 9) / 3.2 + ph)
        pts = [(9, 9)] + [(x, top(x)) for x in range(10, 31, 2)] + [(31, top(31) + 5), (26, top(28) + 6.5), (31, top(31) + 13)]
        pts += [(x, top(x) + 13 - (x - 9) * .1) for x in range(30, 9, -2)] + [(9, 23)]
        rib = poly(pts)
        a.part(rib, '#F49AB8', '#E0789E', '#FFC2D6', band=1)
        for (x, y) in rib:   # a white stripe along the ribbon
            if a.px.get((x, y)) not in (K,) and round(top(x) + 2) == y: a.px[(x, y)] = '#FFE3EC'
        hm = shift(heart(0, 0, 3), 18, round(top(18) + 6.5))
        a.part(hm, '#FFFFFF', '#F4DCE6', None)
        out.append(a.image())
    return out

def checkpoint_frames():
    out = []
    for on in (0, 1):
        a = Art(16, 32)
        c = ('#F49AB8', '#E0789E', '#FFC2D6') if on else ('#E2D5E3', '#C6B3CA', '#F3ECF3')
        a.part(rbox(3, 28, 13, 32, 1), '#FFFFFF', '#E6DDE8')
        a.part(box(6, 10, 10, 29), '#FFFFFF', '#E6DDE8')
        a.part(ell(4, 7, 3.6, 3) | poly([(4, 6), (8, 8), (4, 10)]), *c)
        a.part(ell(12, 7, 3.6, 3), *c)
        a.part(poly([(7, 8), (4, 15), (6.5, 14)]) | poly([(9, 8), (12, 15), (9.5, 14)]), *c)
        a.part(rbox(6, 5, 10, 10, 1), c[1], None, None)
        a.dots([(7, 6)], c[2])
        im = a.image()
        if on:
            for (x, y) in ((1, 1), (14, 2), (14, 13)):
                put(im, x, y, '#FFFFFF'); [put(im, x + dx, y + dy, '#FFF1B8') for dx, dy in N4]
        out.append(im)
    return out

def sparkle_frames():
    out = []
    for f in range(4):
        im = Image.new('RGBA', (8, 8))
        if f == 0: put(im, 4, 4, '#FFFFFF'); [put(im, 4 + dx, 4 + dy, '#FFF1B8') for dx, dy in N4]
        if f in (1, 3):
            r = 2 if f == 1 else 3
            for i in range(-r, r + 1): put(im, 4 + i, 4, '#FFF1B8'); put(im, 4, 4 + i, '#FFF1B8')
            put(im, 4, 4, '#FFFFFF')
            if f == 3: [put(im, 4 + dx, 4 + dy, '#FFFFFF') for dx, dy in N4]
        if f == 2:
            for i in range(-3, 4): put(im, 4 + i, 4, '#FFD86A' if abs(i) > 1 else '#FFFFFF'); put(im, 4, 4 + i, '#FFD86A' if abs(i) > 1 else '#FFFFFF')
            for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1)): put(im, 4 + dx, 4 + dy, '#FFF1B8')
        out.append(im)
    return out

def dust_frames():
    out = []
    for f, r in enumerate((3.4, 2.6, 1.6)):
        a = Art(8, 8)
        a.part(ell(4, 4 + f * .5, r, r * .9), '#FFFFFF', '#EEE6F0', None, line_col='#D6C8DA')
        out.append(a.image())
    return out


# ---------- the world boss: a big cranky storm cloud ----------
def boss_frames(s=1.0):
    """The cranky storm cloud. s=1: 48 x 40 (the sheet's 'boss'); s=5/3: 80 x 66 ('boss_big', for a close arena).
    Frames: 0-1 idle (puffs breathe, rain falls), 2 hurt (pale flash, dizzy eyes)."""
    Wb, Hb = round(48 * s), round(40 * s)
    out = []
    for f in range(3):
        a = Art(Wb, Hb)
        hurt = f == 2
        base = ('#B3A6CF', '#8F80B3', '#D2C8E8') if not hurt else ('#E3D9F5', '#C1B3E0', '#FFFFFF')
        o = 1 if f == 1 else 0
        puffs = [(10, 18, 8, 7), (24, 13, 10, 9.5), (37, 18, 8.5, 7.5), (17, 9, 7, 6.5), (31, 8, 7, 6.5), (24, 23, 17, 7)]
        m = set()
        for (cx, cy, rx, ry) in puffs:
            m |= ell((cx + (o if cx < 24 else -o)) * s, (cy + (o if cy < 15 else 0)) * s, rx * s, ry * s)
        a.part(m, *base, band=max(2, round(2 * s)))
        a.part(ell((17 - o) * s, 7 * s, 3.5 * s, 2.5 * s) | ell(27 * s, 5 * s, 3.6 * s, 2.3 * s), lite(base[0], .35), None, None, line=False)
        t = max(2, round(2 * s))
        if not hurt:
            for (ex, d) in ((16, 1), (30, -1)):
                cx, cy = (ex + .5) * s, 18.5 * s
                a.part(ell(cx, cy, 2.7 * s, 2.7 * s), '#FFFFFF', '#E6DDE8', None)
                pw, ph = max(2, round(2 * s)), max(3, round(3 * s))
                px0, py0 = round(cx - pw / 2 + d * .5 * s), round(cy - ph / 2 + .3 * s)
                a.part(box(px0, py0, px0 + pw, py0 + ph), K, None, None, line=False)
                a.px[(px0, py0)] = '#FFFFFF'
                n = round(6 * s)   # angry brows sloping down to the middle
                for i in range(n):
                    y = round(14 * s - 1 + (i / n) * 3 * s * d + (0 if d > 0 else 3 * s))
                    for k in range(t): a.px[(round((ex - 2.5) * s) + i, y + k)] = K
            mw = round(8 * s); mx0 = round(24 * s) - mw // 2; my = round(26 * s)
            for x in range(mx0, mx0 + mw):
                for k in range(t): a.px[(x, my - 1 + k)] = K
            for k in range(t): a.px[(mx0 - 1, my + k)] = K; a.px[(mx0 + mw, my + k)] = K
            for tx in (mx0 + round(2 * s), mx0 + mw - round(2 * s) - 1):   # two little gritted teeth
                a.px[(tx, my)] = '#FFFFFF'
                if s > 1.2: a.px[(tx + 1, my)] = '#FFFFFF'
        else:
            for ex in (16, 30):
                cx, cy = round(ex * s), round(18 * s)
                r = round(2 * s)
                for i in range(-r, r + 1):
                    for k in range(t - 1):
                        a.px[(cx + i + k, cy + i)] = K; a.px[(cx + i + k, cy - i)] = K
            a.part(ell(24 * s, 26.5 * s, 2.6 * s, 2 * s), '#C94F7E', None, None)
            a.dots([(round(13 * s), round(23 * s)), (round(14 * s), round(24 * s))], '#8FC8EE')
        for cx in (11.5, 35.5):   # blush
            a.part(ell(cx * s, 23.5 * s, 1.6 * s, .9 * s), '#F49AB8', None, None, line=False)
        im = a.image()
        if f < 2:   # rain falling from under the cloud
            drops = [(12, 33), (20, 35), (28, 32), (36, 34), (16, 38), (32, 38)] if f == 0 else [(12, 36), (20, 32), (28, 35), (36, 31), (24, 38), (40, 37)]
            L = max(3, round(3 * s))
            for (x, y) in drops:
                x, y = round(x * s), round(y * s)
                if y + L <= Hb:
                    for k in range(L): put(im, x, y + k, '#8FC8EE' if k < L - 1 else '#C7E3F7')
        out.append(im)
    return out

def raindrop():
    a = Art(6, 8)
    a.part(ell(3, 5, 2.5, 2.5) | {(2, 1), (3, 1), (2, 2), (3, 2), (2, 0)}, '#8FC8EE', '#6FA8D8', '#E3F1FB')
    return a.image()
def bolt():
    a = Art(10, 16)
    a.part(poly([(6, 0), (1, 9), (5, 9), (3, 16), (9, 6), (5, 6), (8, 0)]), '#FFE6A1', '#F2C46B', '#FFFFFF')
    return a.image()


SPRITES = {}
def build():
    S = SPRITES
    S['heart'] = (12, 12, heart_frames(), 'spin, ~100 ms/frame; frame 3 is the back')
    S['locket'] = (16, 16, locket_frames(), 'golden locket: hold 0, then 1-2-3 shine every ~1.2 s')
    S['locket_empty'] = (16, 16, [locket_empty()], 'HUD slot for a locket not found yet')
    S['bee'] = (16, 16, bee_frames(), 'grumpy bee, faces left, wings 2 frames ~80 ms')
    S['lemon'] = (16, 16, lemon_frames(), 'sour lemon, faces left, walk 2 frames ~200 ms')
    S['frog'] = (16, 16, frog_frames(), 'puddle frog: 0 sit, 1 crouch, 2 hop')
    S['puff'] = (16, 16, puff_frames(), 'stomped enemy turns into a flower puff, 3 frames ~90 ms')
    S['wand'] = (16, 16, wand_frames(), 'fairy wand power-up (double jump), 2-frame twinkle')
    S['umbrella'] = (16, 16, umbrella_frames(), 'umbrella power-up (float), 2-frame bob')
    S['umbrella_open'] = (36, 22, [umbrella_open()], 'held over the hero while floating; handle bottom (18, 21) sits on top of her hair, hands there')
    S['goal'] = (32, 48, goal_frames(), 'ribbon goal flag, 2-frame wave ~250 ms; pole at x 6-8, base on the ground')
    S['checkpoint'] = (16, 32, checkpoint_frames(), 'checkpoint bow: 0 not reached, 1 reached')
    S['sparkle'] = (8, 8, sparkle_frames(), 'sparkle, 4 frames ~70 ms')
    S['dust'] = (8, 8, dust_frames(), 'dust puff on landing / turning, 3 frames ~60 ms')
    S['boss'] = (48, 40, boss_frames(), 'storm-cloud boss: 0-1 idle with rain (~300 ms), 2 hurt')
    big = boss_frames(5 / 3)
    S['boss_big'] = (big[0].width, big[0].height, big, 'the same boss drawn bigger for the arena (same frames)')
    S['raindrop'] = (6, 8, [raindrop()], 'boss projectile')
    S['bolt'] = (10, 16, [bolt()], 'boss lightning')
    import dash_foes; dash_foes.add_to(S)   # the other three worlds' creatures and bosses
    import dash_boy; dash_boy.add_sprites(S)   # the boy theme's creatures, the Kraken, stars, coins, jetpack, glider
    return S

def pack(width=320):
    """Shelf-pack every sprite strip (frames side by side) into one sheet; returns (image, rects)."""
    S = SPRITES or build()
    order = sorted(S, key=lambda k: -S[k][1])
    x = y = row_h = 0; place = {}
    for k in order:
        w, h, frames, _ = S[k]
        sw = w * len(frames)
        if x + sw > width: x, y, row_h = 0, y + row_h + 1, 0
        place[k] = (x, y); x += sw + 1; row_h = max(row_h, h)
    sheet = Image.new('RGBA', (width, y + row_h))
    meta = {}
    for k, (px_, py_) in place.items():
        w, h, frames, note = S[k]
        for i, fr in enumerate(frames): sheet.alpha_composite(fr, (px_ + i * w, py_))
        meta[k] = {'x': px_, 'y': py_, 'w': w, 'h': h, 'frames': len(frames), 'note': note}
    return sheet, meta


# ---------- the hero: poses made from the avatar (34 x 50) by moving its parts ----------
LEG_TOP, SPLIT = 42, 17      # legs are rows 42-47; the left leg is x < 17
def hero_pose(av, pose, step=0):
    """idle 0/1 (breathe), run 0-3 (feet step, body bobs), jump (feet tucked, pigtails drag down),
    fall (legs dangle, pigtails fly up). Returns a 34 x 52 frame (2 px of headroom at the top)."""
    W, H = 34, 52
    f = Image.new('RGBA', (W, H))
    up_ = av.crop((0, 0, W, LEG_TOP)); legs = av.crop((0, LEG_TOP, W, 50))
    lL, lR = legs.crop((0, 0, SPLIT, 8)), legs.crop((SPLIT, 0, W, 8))
    if pose == 'idle':
        f.alpha_composite(legs, (0, LEG_TOP + 2))
        if step == 1:   # breathe: the head and body sink 1 px, the legs stay
            f.alpha_composite(up_, (0, 3))
        else: f.alpha_composite(up_, (0, 2))
    elif pose == 'run':
        lift = {0: (0, 0), 1: (1, 0), 2: (0, 0), 3: (0, 1)}[step]
        bob = 1 if step in (1, 3) else 0
        f.alpha_composite(lL, (0 if step != 1 else 1, LEG_TOP + 2 - lift[0] * 2))
        f.alpha_composite(lR, (SPLIT if step != 3 else SPLIT - 1, LEG_TOP + 2 - lift[1] * 2))
        f.alpha_composite(up_, (0, 2 - bob))
    elif pose in ('jump', 'fall'):
        if pose == 'jump':   # knees up: the legs tuck under the skirt
            f.alpha_composite(lL, (1, LEG_TOP - 1)); f.alpha_composite(lR, (SPLIT - 1, LEG_TOP - 1))
        else:                # legs dangle a little apart
            f.alpha_composite(lL, (-1, LEG_TOP + 2)); f.alpha_composite(lR, (SPLIT + 1, LEG_TOP + 2))
        body = up_.copy()
        f.alpha_composite(body, (0, 2))
        # pigtails: outer columns move (down on the way up, up on the way down)
        d = 1 if pose == 'jump' else -2
        for (x0, x1) in ((0, 7), (27, 34)):
            side = up_.crop((x0, 10, x1, LEG_TOP))
            clear = Image.new('RGBA', (x1 - x0, LEG_TOP - 10))
            f.paste(clear, (x0, 12))
            f.alpha_composite(side, (x0, 12 + d))
    return f

def hero_frames(av):
    return {'idle': [hero_pose(av, 'idle', i) for i in range(2)],
            'run': [hero_pose(av, 'run', i) for i in range(4)],
            'jump': [hero_pose(av, 'jump')], 'fall': [hero_pose(av, 'fall')]}

def hero_float(av):
    """Floating with the umbrella held up over her head with both hands (the big chibi head hides the arms):
    a 40 x 68 frame; the hero's own 34 x 52 frame sits at (3, 16)."""
    f = Image.new('RGBA', (40, 68))
    f.alpha_composite(hero_pose(av, 'fall'), (3, 16))
    f.alpha_composite(umbrella_open(), (2, 0))
    for hx_ in (15, 22):   # two little hands on the handle
        m = rbox(hx_, 18, hx_ + 3, 21, 1)
        for (x, y) in m: put(f, x, y, '#EDBE9C' if y < 20 else '#D79E80')
        for (x, y) in grow(m, 1) - m: put(f, x, y, INK)
    for y in range(17, 22): put(f, 20, y, '#B5835A')
    return f
