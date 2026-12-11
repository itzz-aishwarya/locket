"""Petal Dash's creatures per world (decision 90). Every world keeps the same three roles so the levels play the same —
a flier that patrols at jump height (2 frames, ~80 ms), a walker (2 frames, ~200 ms) and a hopper (3 frames: sit,
crouch, hop) — and its own boss (80 x 67, 3 frames: two idle, one hurt) with its own projectiles (a 6 x 8 'drop' that
rains down and a 10 x 16 'bolt' aimed at you). Candy Clouds keeps the bee, lemon, frog and storm cloud in dash_sprites.
All art faces left / front, 16 x 16 unless said."""
import math
from PIL import Image
from dash_lib import *
from dash_decor import leaf

def angry_eye(a, x, y, brow_dir=1):
    a.px[(x, y)] = K; a.px[(x, y + 1)] = K; a.px[(x + 1, y)] = K; a.px[(x + 1, y + 1)] = K; a.px[(x, y)] = '#FFFFFF'
    if brow_dir > 0: a.px[(x - 1, y - 2)] = K; a.px[(x, y - 2)] = K; a.px[(x + 1, y - 1)] = K; a.px[(x + 2, y - 1)] = K
    else: a.px[(x - 1, y - 1)] = K; a.px[(x, y - 1)] = K; a.px[(x + 1, y - 2)] = K; a.px[(x + 2, y - 2)] = K

def sleepy_eye(a, x, y):
    """A closed, cross lid: a short line with a slant."""
    a.px[(x, y)] = K; a.px[(x + 1, y)] = K; a.px[(x + 2, y)] = K; a.px[(x - 1, y - 1)] = K

def x_eye(a, cx, cy, r=2, t=1):
    for i in range(-r, r + 1):
        for k in range(t):
            a.px[(cx + i + k, cy + i)] = K; a.px[(cx + i + k, cy - i)] = K

def hline(a, x0, x1, y, c=K, t=1):
    for x in range(x0, x1):
        for k in range(t): a.px[(x, y + k)] = c

BLUSH = '#F49AB8'


# ======================= Strawberry Fields =======================
FLY = ('#9BB0C4', '#71899F', '#CAD8E4')
def fly_frames():
    """A housefly: dumpy grey body, big red eyes, wings flicking up / flat."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = f
        if f == 0:
            a.part(ell(9.5, 4.5, 3.2, 2.4), '#F2F8FE', '#C7E3F7', '#FFFFFF', line_col='#8FA9C9')
            a.part(ell(13, 6, 2.4, 1.8), '#F2F8FE', '#C7E3F7', '#FFFFFF', line_col='#8FA9C9')
        else:
            a.part(ell(11, 7, 4.2, 1.7), '#F2F8FE', '#C7E3F7', '#FFFFFF', line_col='#8FA9C9')
        a.part(ell(9, 10 + dy, 5.6, 4.2), *FLY, band=1)
        a.part(ell(4, 9 + dy, 3.2, 3.2), *FLY)
        a.part(ell(3, 8 + dy, 1.6, 1.6), '#E26A6A', '#B84A4A', '#FFB3B3', line=False)   # the big red eye
        a.px[(2, 7 + dy)] = '#FFFFFF'
        a.px[(1, 6 + dy)] = K; a.px[(2, 6 + dy)] = K; a.px[(3, 5 + dy)] = K                      # a cross brow
        a.dots([(4, 12 + dy), (5, 12 + dy)], K)
        a.dots([(6, 14 + dy), (9, 14 + dy), (12, 14 + dy), (6, 15 + dy), (9, 15 + dy), (12, 15 + dy)], K)   # legs
        out.append(a.image())
    return out

CAT = ('#B9E58A', '#8CC95C', '#E1F5C4')
def caterpillar_frames():
    """A caterpillar inching along: three round segments and a cross head; frame 1 arches the middle."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        segs = [(13, 12.5), (9.5, 12.5 if f == 0 else 10.5), (6, 12.5)]
        for (cx, cy) in segs: a.part(ell(cx, cy, 2.9, 2.9), *CAT)
        a.part(ell(3.6, 11.5, 3.4, 3.4), *CAT)
        for (cx, cy) in segs[:2]: a.px[(round(cx), round(cy) - 2)] = CAT[2]
        a.dots([(2, 6), (1, 5), (5, 6), (6, 5)], K); a.dots([(1, 4), (6, 4)], BLUSH)       # antennae with pink tips
        angry_eye(a, 2, 11, -1)
        a.dots([(1, 14), (2, 14)], K)                                                # a pout
        a.dots([(4, 14)], BLUSH)
        a.dots([(5, 15), (8, 15), (11, 15), (14, 15)], K)                            # little feet
        out.append(a.image())
    return out

HOPPER = ('#9ED96B', '#6FB548', '#D2F0B3')
def grasshopper_frames():
    """sit, crouch, hop: a long green body, a folded back leg that kicks out."""
    out = []
    for f in range(3):
        a = Art(16, 16)
        top = (6, 8, 3)[f]
        if f == 2:
            a.part(poly([(12, 9), (16, 14), (14, 16), (10, 11)]), *HOPPER)
            a.part(poly([(2, 11), (0, 16), (3, 16), (5, 12)]), *HOPPER)
        else:
            a.part(poly([(9, top + 4), (15, top + 1), (16, top + 3), (11, top + 7), (14, 15), (12, 15)]), *HOPPER)   # folded back leg
            a.dots([(4, 15), (5, 15), (7, 15), (8, 15)], K)
        a.part(ell(8.5, top + 5, 6.5, 3.2 if f != 1 else 2.6), *HOPPER, band=1)
        a.part(ell(3.5, top + 3.5, 3, 3), *HOPPER)
        a.dots([(2, top - 1), (1, top - 2), (4, top - 1), (5, top - 2)], K)        # antennae
        angry_eye(a, 2, top + 3, -1)
        a.dots([(1, top + 6)], BLUSH)
        a.px[(round(8), top + 3)] = HOPPER[2]
        out.append(a.image())
    return out

FROG_KING = ('#A8DE9A', '#7FC277', '#CFF0C0')
GOLD = ('#FFD86A', '#F2B740', '#FFF1B8')
def boss_frog_frames():
    """The grumpy frog king: a wide green frog with a golden crown; frame 1 puffs its throat; hurt goes pale."""
    out = []
    for f in range(3):
        a = Art(80, 67)
        hurt = f == 2
        body = FROG_KING if not hurt else ('#E3F5DD', '#C6E6BD', '#FFFFFF')
        puff = 1 if f == 1 else 0
        a.part(ell(14, 60, 9, 5), *body); a.part(ell(66, 60, 9, 5), *body)                 # feet
        a.part(ell(40, 42 + puff, 30, 19 + puff), *body, band=3)
        a.part(ell(40, 51 + puff, 16 + 2 * puff, 9 + 2 * puff), '#FFF6EE', '#F2E3D8', None, line=False)   # throat / belly
        for ex in (22, 58):
            a.part(ell(ex, 23, 9.5, 9.5), *body, band=2)
            a.part(ell(ex, 24, 5.5, 5.5), '#FFFFFF', '#E6DDE8', None)
            if not hurt:
                d = 1 if ex < 40 else -1
                a.part(box(ex - 2 + d, 22, ex + 2 + d, 28), K, None, None, line=False)
                a.px[(ex - 2 + d, 22)] = '#FFFFFF'
                for i in range(8):   # heavy royal brows sloping to the middle
                    y = 14 + (i if d > 0 else 7 - i) // 2
                    for k in range(3): a.px[(ex - 4 + i, y + k)] = K
            else:
                x_eye(a, ex, 24, 3, 2)
        if not hurt:
            hline(a, 24, 57, 47 + puff, K, 2)
            a.px[(23, 46 + puff)] = K; a.px[(23, 45 + puff)] = K; a.px[(57, 46 + puff)] = K; a.px[(57, 45 + puff)] = K   # a grumpy down-turned mouth
        else:
            a.part(ell(40, 48, 4, 3), '#C94F7E', None, None)
            a.dots([(26, 36), (27, 37)], '#8FC8EE')
        a.part(ell(12, 40, 3, 1.6), BLUSH, None, None, line=False); a.part(ell(68, 40, 3, 1.6), BLUSH, None, None, line=False)
        # the crown, tipped when hurt
        dx = 4 if hurt else 0
        crown = poly([(28 + dx, 14), (28 + dx, 2), (34 + dx, 9), (40 + dx, 0), (46 + dx, 9), (52 + dx, 2), (52 + dx, 14)])
        a.part(crown, *GOLD, band=1)
        a.part(ell(40 + dx, 10, 2.4, 2.4), '#F06C9B', '#C94F7E', '#FFC2D6')
        a.dots([(30 + dx, 3), (50 + dx, 3)], '#FFFFFF')
        out.append(a.image())
    return out

def seed():
    a = Art(6, 8)
    a.part(ell(3, 4, 2.4, 3.4), '#A66B3F', '#7A4A2A', '#D9A77A')
    return a.image()
def berry_shot():
    a = Art(10, 16)
    a.part(poly([(1, 6), (5, 16), (9, 6)]) | ell(5, 7, 4.4, 3.4), '#F06C9B', '#C94F7E', '#FFB3C8', band=1)
    a.dots([(3, 8), (6, 9), (4, 12), (7, 7)], '#FFE6A1')
    leaf(a, 3, 3, 2.6, 1.6); leaf(a, 7, 3, 2.6, 1.6)
    return a.image()


# ======================= Teacup Town =======================
STEAM = ('#F4EEF8', '#D8CCE6', '#FFFFFF')
def steam_frames():
    """A puff of steam with a cross little face; the wisp at its tail flicks."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = f
        m = ell(7, 9 + dy, 5.5, 4.4) | ell(4, 7 + dy, 3, 3) | ell(10, 6 + dy, 3.2, 3) | ell(12, 10 + dy, 2.6, 2.4)
        a.part(m, *STEAM, line_col='#B9A8CC', band=1)
        wisp = [(14, 13), (15, 12), (15, 11)] if f == 0 else [(14, 12), (15, 13), (15, 14)]
        a.part(set(wisp), STEAM[0], None, None, line_col='#B9A8CC')
        sleepy_eye(a, 3, 9 + dy); sleepy_eye(a, 8, 9 + dy)
        a.dots([(5, 12 + dy), (6, 12 + dy), (7, 12 + dy)], K)
        a.dots([(2, 11 + dy), (10, 11 + dy)], BLUSH)
        out.append(a.image())
    return out

CUP = ('#FFD6E3', '#F4A7C0', '#FFF0F5')
def teacup_frames():
    """A runaway teacup on its saucer, waddling left: frame 1 lifts and tips the handle."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = -1 if f == 1 else 0
        a.part(poly([(0, 13), (16, 13), (13, 16), (3, 16)]), '#FFFFFF', '#E6DDE8', None)                       # saucer
        a.part(poly([(2, 5 + dy), (13, 5 + dy), (11, 13 + dy), (4, 13 + dy)]), *CUP, band=1)
        a.part(box(2, 4 + dy, 13, 6 + dy), '#FFFFFF', '#E6DDE8', None)                                        # rim with tea inside
        a.dots([(4, 5 + dy), (5, 5 + dy), (6, 5 + dy), (7, 5 + dy), (8, 5 + dy), (9, 5 + dy), (10, 5 + dy)], '#D9A066')
        handle = (ell(14, 9 + dy, 2.4, 2.8) - ell(14, 9 + dy, 1.2, 1.6)) if f == 0 else (ell(14, 8 + dy, 2.6, 2.6) - ell(14, 8 + dy, 1.3, 1.3))
        a.part(handle - box(11, 0, 13, 16), *CUP)
        angry_eye(a, 4, 8 + dy, -1); angry_eye(a, 8, 8 + dy, 1)
        a.dots([(5, 11 + dy), (6, 11 + dy), (7, 11 + dy)], K)
        a.dots([(3, 11 + dy), (10, 11 + dy)], BLUSH)
        out.append(a.image())
    return out

SUGAR = ('#FFFFFF', '#E4DDF0', '#FFFFFF')
def sugar_frames():
    """A bouncing sugar cube: sit, squash, stretch."""
    out = []
    for f in range(3):
        a = Art(16, 16)
        bx = ((3, 6, 13, 16), (2, 9, 14, 16), (4, 2, 12, 14))[f]
        a.part(rbox(*bx), *SUGAR, line_col='#B9A8CC', band=1)
        for (x, y) in ((bx[0] + 2, bx[1] + 2), (bx[2] - 4, bx[1] + 3), (bx[0] + 4, bx[3] - 3)): a.px[(x, y)] = '#F4EEF8'   # sugar grains
        ey = bx[1] + (3 if f != 1 else 2)
        angry_eye(a, bx[0] + 2, ey, -1); angry_eye(a, bx[2] - 5, ey, 1)
        my = ey + 3
        a.dots([(bx[0] + 4, my), (bx[0] + 5, my), (bx[0] + 6, my)], K)
        a.dots([(bx[0] + 1, my - 1), (bx[2] - 2, my - 1)], BLUSH)
        out.append(a.image())
    return out

POT = ('#FFD6E3', '#F4A7C0', '#FFF0F5')
def boss_teapot_frames():
    """A big steaming teapot: pink pot, cream lid, spout to the left, loop handle to the right; the steam shifts between
    the idle frames; hurt pops the lid and goes pale."""
    out = []
    for f in range(3):
        a = Art(80, 67)
        hurt = f == 2
        body = POT if not hurt else ('#FFF0F5', '#FFD6E3', '#FFFFFF')
        lid_dy = -6 if hurt else 0
        # steam
        o = 2 if f == 1 else 0
        for (cx, cy, r) in ((8, 20 - o, 4.5), (5, 11 + o, 3.5), (12, 6 - o, 3)):
            a.part(ell(cx, cy, r, r * .85), '#F4EEF8', '#E0D4EC', '#FFFFFF', line_col='#C7B9D6')
        a.part(poly([(18, 48), (6, 30), (2, 24), (10, 22), (14, 28), (24, 36)]), *body, band=2)                    # spout
        a.part(ell(69, 42, 10, 11) - ell(69, 42, 5, 6), *body)                                                    # handle
        a.part(box(10, 64, 70, 67), '#E6DDE8', None, None)                                                         # base shadow
        a.part(ell(40, 44, 28, 20), *body, band=3)
        a.part(ell(40, 24 + lid_dy, 18, 5), '#FFFBF6', '#E6DDE8', '#FFFFFF', band=1)                             # lid
        a.part(ell(40, 17 + lid_dy, 4.5, 3.5), '#FFFBF6', '#E6DDE8', '#FFFFFF')                                 # knob
        a.part(ell(40, 17 + lid_dy, 1.8, 1.4), '#F06C9B', None, None, line=False)
        # a ribbon band
        a.part(box(14, 50, 66, 54) & ell(40, 44, 28, 20), '#FFFFFF', None, None, line=False)
        for x in range(16, 66, 6): a.px[(x, 52)] = BLUSH
        if not hurt:
            for ex, d in ((30, 1), (50, -1)):
                a.part(ell(ex, 38, 4.5, 4.5), '#FFFFFF', '#E6DDE8', None)
                a.part(box(ex - 1 + d, 36, ex + 2 + d, 41), K, None, None, line=False)
                a.px[(ex - 1 + d, 36)] = '#FFFFFF'
                for i in range(7):
                    y = 30 + (i if d > 0 else 6 - i) // 2
                    for k in range(2): a.px[(ex - 3 + i, y + k)] = K
            hline(a, 33, 48, 47, K, 2); a.px[(32, 46)] = K; a.px[(32, 45)] = K; a.px[(48, 46)] = K; a.px[(48, 45)] = K
        else:
            x_eye(a, 30, 38, 3, 2); x_eye(a, 50, 38, 3, 2)
            a.part(ell(40, 48, 4, 3), '#C94F7E', None, None)
        a.part(ell(21, 44, 3, 1.6), BLUSH, None, None, line=False); a.part(ell(59, 44, 3, 1.6), BLUSH, None, None, line=False)
        out.append(a.image())
    return out

def teadrop():
    a = Art(6, 8)
    a.part(ell(3, 5, 2.5, 2.5) | {(2, 1), (3, 1), (2, 2), (3, 2), (2, 0)}, '#D9A066', '#B9783F', '#F2CDA0')
    return a.image()
def sugar_shot():
    a = Art(10, 16)
    a.part(rbox(0, 3, 10, 13), *SUGAR, line_col='#B9A8CC', band=1)
    a.dots([(2, 5), (6, 6), (4, 9)], '#F4EEF8')
    return a.image()


# ======================= Moonlit Garden =======================
BAT = ('#8E6A9E', '#6F4F80', '#B494C4')
def bat_frames():
    """A little bat, wings up then down; yellow eyes and two fangs."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        dy = f
        if f == 0:
            a.part(poly([(5, 9), (0, 3), (1, 1), (6, 6)]), *BAT); a.part(poly([(11, 9), (16, 3), (15, 1), (10, 6)]), *BAT)
        else:
            a.part(poly([(5, 10), (0, 14), (0, 11), (6, 8)]), *BAT); a.part(poly([(11, 10), (16, 14), (16, 11), (10, 8)]), *BAT)
        a.part(ell(8, 9.5 + dy, 3.6, 4), *BAT, band=1)
        a.dots([(5, 5 + dy), (6, 6 + dy), (10, 5 + dy), (11, 6 + dy)], K); a.dots([(6, 5 + dy), (10, 6 + dy)], BAT[2])   # ears
        a.dots([(6, 9 + dy), (10, 9 + dy)], '#FFE98A'); a.dots([(6, 8 + dy), (10, 8 + dy), (5, 8 + dy), (11, 8 + dy)], K)   # cross eyes
        a.dots([(7, 12 + dy), (9, 12 + dy)], '#FFFFFF'); a.dots([(8, 12 + dy)], K)   # fangs
        out.append(a.image())
    return out

SHELL = ('#C9B6E3', '#A58BC8', '#E6DCF3')
SNAIL = ('#F0D9B5', '#D9B98A', '#FFF1DC')
def snail_frames():
    """A snail: pale body, lavender spiral shell; frame 1 slides the shell back and sways the eye stalks."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        sx = f
        a.part(poly([(0, 15), (1, 11), (4, 10), (14, 12), (15, 15)]), *SNAIL, band=1)
        a.part(ell(10 + sx, 9, 4.6, 4.6), *SHELL, band=1)
        for (x, y) in ((10, 9), (11, 8), (12, 9), (11, 10), (9, 9), (12, 11)): a.px[(x + sx, y)] = SHELL[1]   # the spiral
        for (x, y) in ((2, 9), (2, 8), (2 + f, 7), (5, 9), (5, 8), (5 + f, 7)): a.px[(x, y)] = SNAIL[1]   # two stalks
        for ex in (2 + f, 5 + f):   # a 2 x 2 eye on each, glint top-left
            a.dots([(ex - 1, 5), (ex, 5), (ex - 1, 6), (ex, 6)], K); a.px[(ex - 1, 5)] = '#FFFFFF'
        a.dots([(2, 13), (3, 13)], K)
        a.dots([(1, 12)], BLUSH)
        out.append(a.image())
    return out

FIRE = ('#5C4A6E', '#3F3150', '#7F6A94')
def firefly_frames():
    """A firefly that hops: dark bug, glowing tail (brightest mid-hop)."""
    out = []
    for f in range(3):
        a = Art(16, 16)
        top = (6, 8, 3)[f]
        if f == 2:
            a.dots([(2, 13), (1, 14), (0, 15), (14, 13), (15, 14)], K)
        else:
            a.dots([(4, 15), (6, 15), (9, 15), (11, 15)], K)
        glowc = ('#FFE98A', '#F2C84B', '#FFFFFF') if f == 2 else ('#F7DC78', '#E0B94A', '#FFF6C4')
        a.part(ell(11.5, top + 5.5, 3.6, 3), *glowc, band=1)
        a.part(ell(6.5, top + 5, 4.6, 3.6), *FIRE, band=1)
        a.part(ell(8, top + 2, 2.8, 1.5), '#B9A8CC', '#8E6A9E', '#E6DCF3', line_col='#6F4F80')   # wing
        a.part(ell(3, top + 4.5, 2.8, 2.8), *FIRE)
        a.dots([(2, top + 3)], '#FFFFFF'); a.dots([(2, top + 4), (1, top + 4), (3, top + 4)], K); a.dots([(1, top + 2), (0, top + 1)], K)
        a.dots([(4, top + 6)], BLUSH)
        im = a.image()
        for (x, y) in ((14, top + 2), (15, top + 5), (14, top + 9), (10, top + 9), (10, top + 1)) if f == 2 else ((15, top + 5),):
            put(im, x, y, (255, 241, 184, 160))
        out.append(im)
    return out

MOON = ('#FFE98A', '#F2C84B', '#FFF6C4')
def boss_moon_frames():
    """The sleepy moon: a big round face in a nightcap, dozing; frame 1 floats up with a 'z'; hurt wakes with a start."""
    out = []
    for f in range(3):
        a = Art(80, 67)
        hurt = f == 2
        body = MOON if not hurt else ('#FFF6C4', '#FFE98A', '#FFFFFF')
        o = 1 if f == 1 else 0
        a.part(ell(40, 38 - o, 27, 27), *body, band=3)
        for (cx, cy, r) in ((20, 30, 3), (58, 50, 2.5), (30, 56, 2), (54, 28, 1.8)):   # craters
            a.part(ell(cx, cy - o, r, r * .8), body[1], None, None, line=False)
        cap = poly([(16, 20 - o), (40, 12 - o), (66, 2 - o), (70, 8 - o), (56, 18 - o), (64, 18 - o)]) | ell(32, 18 - o, 18, 7)
        a.part(cap, '#C9B6E3', '#A58BC8', '#E6DCF3', band=2)
        a.part(poly([(14, 22 - o), (56, 16 - o), (66, 18 - o), (16, 26 - o)]), '#FFFFFF', '#E6DDE8', None)       # the cap's brim
        a.part(ell(72, 6 - o, 5, 5), '#F7B9CB', '#E98AA8', '#FFE3EC')                                              # pompom
        if not hurt:
            for ex in (28, 52):   # closed, happy-sleepy eyes
                for i in range(9):
                    y = 40 - o + (abs(i - 4) + 1) // 2
                    a.px[(ex - 4 + i, y)] = K; a.px[(ex - 4 + i, y + 1)] = K
            a.part(ell(40, 50 - o, 2.6, 3), '#C94F7E', None, None)                                                   # a little yawn
            if f == 1:
                for (x, y) in ((66, 30), (67, 30), (68, 30), (67, 31), (66, 32), (67, 32), (68, 32)): a.px[(x, y)] = K   # z
                for (x, y) in ((70, 24), (71, 24), (72, 24), (73, 24), (71, 26), (70, 27), (71, 27), (72, 27), (73, 27), (72, 25)): a.px[(x, y)] = K
        else:
            x_eye(a, 28, 40, 3, 2); x_eye(a, 52, 40, 3, 2)
            a.part(ell(40, 50, 4, 3), '#C94F7E', None, None)
            a.dots([(20, 44), (21, 45), (60, 44), (59, 45)], '#8FC8EE')
        a.part(ell(18, 46 - o, 3, 1.6), BLUSH, None, None, line=False); a.part(ell(62, 46 - o, 3, 1.6), BLUSH, None, None, line=False)
        out.append(a.image())
    return out

def star_shot():
    a = Art(6, 8)   # a four-point twinkle, drawn by hand (a 5-point star vanishes this small)
    a.dots([(2, 0), (3, 0), (2, 7), (3, 7), (0, 3), (0, 4), (5, 3), (5, 4)], '#F2C84B')
    a.dots([(2, 1), (3, 1), (2, 6), (3, 6), (1, 3), (1, 4), (4, 3), (4, 4), (1, 2), (4, 2), (1, 5), (4, 5)], '#FFE98A')
    a.dots([(2, 2), (3, 2), (2, 5), (3, 5), (2, 3), (3, 3), (2, 4), (3, 4)], '#FFF6C4'); a.dots([(2, 3), (3, 4)], '#FFFFFF')
    return a.image()
def moonbeam():
    a = Art(10, 16)
    a.part(poly([(5, 0), (9, 10), (5, 16), (1, 10)]), '#FFF6C4', '#F2C84B', '#FFFFFF', line_col='#E0B94A')
    a.dots([(5, 6)], '#FFFFFF')
    return a.image()


def add_to(S):
    """Registers every world creature in dash_sprites' sprite table."""
    S['fly'] = (16, 16, fly_frames(), 'Strawberry Fields flier: housefly, wings 2 frames ~80 ms')
    S['caterpillar'] = (16, 16, caterpillar_frames(), 'Strawberry Fields walker: caterpillar, inch 2 frames ~200 ms')
    S['grasshopper'] = (16, 16, grasshopper_frames(), 'Strawberry Fields hopper: 0 sit, 1 crouch, 2 hop')
    S['boss_frog'] = (80, 67, boss_frog_frames(), 'Strawberry Fields boss: the grumpy frog king, 0-1 idle, 2 hurt')
    S['seed'] = (6, 8, [seed()], 'frog king rain')
    S['berry'] = (10, 16, [berry_shot()], 'frog king aimed shot')
    S['steam'] = (16, 16, steam_frames(), 'Teacup Town flier: steam puff, 2 frames ~80 ms')
    S['teacup'] = (16, 16, teacup_frames(), 'Teacup Town walker: runaway teacup, waddle 2 frames ~200 ms')
    S['sugar'] = (16, 16, sugar_frames(), 'Teacup Town hopper: sugar cube, 0 sit, 1 squash, 2 stretch')
    S['boss_teapot'] = (80, 67, boss_teapot_frames(), 'Teacup Town boss: the steaming teapot, 0-1 idle, 2 hurt')
    S['teadrop'] = (6, 8, [teadrop()], 'teapot rain')
    S['sugar_shot'] = (10, 16, [sugar_shot()], 'teapot aimed shot')
    S['bat'] = (16, 16, bat_frames(), 'Moonlit Garden flier: bat, wings 2 frames ~80 ms')
    S['snail'] = (16, 16, snail_frames(), 'Moonlit Garden walker: snail, 2 frames ~200 ms')
    S['firefly'] = (16, 16, firefly_frames(), 'Moonlit Garden hopper: firefly, 0 sit, 1 crouch, 2 hop')
    S['boss_moon'] = (80, 67, boss_moon_frames(), 'Moonlit Garden boss: the sleepy moon, 0-1 idle, 2 hurt')
    S['star'] = (6, 8, [star_shot()], 'sleepy moon rain')
    S['moonbeam'] = (10, 16, [moonbeam()], 'sleepy moon aimed shot')
