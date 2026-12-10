"""Petal Dash tile props: gift blocks, floating and one-way platforms, solid blocks, hazards, liquids.
All drawn on 16 x 16 art px cells in the games/shove style."""
from PIL import Image
from dash_lib import *
from dash_tiles import ground


# ---------- hand-drawn small pieces: char grids (one char per pixel, '.' = clear) ----------
def grid(rows, pal):
    im = Image.new('RGBA', (len(rows[0]), len(rows)))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: put(im, x, y, pal[ch])
    return im

GIFT = [
    ".KKKKKKKKKKKKKK.",
    "KLLLLLLWWLLLLLLK",
    "KLPPPPPWwPPPPPSK",
    "KLPPPPPWwPPPPPSK",
    "KLPPPKKWwKKPPPSK",
    "KLPPKhRKKRRKPPSK",
    "KLPPKhRRRRRKPPSK",
    "KWWWKRRRRRrKWWWK",
    "KwwwwKRRRrKwwwwK",
    "KLPPPPKRrKPPPPSK",
    "KLPPPPPKKPPPPPSK",
    "KLPPPPPWwPPPPPSK",
    "KLPPPPPWwPPPPPSK",
    "KLPPPPPWwPPPPPSK",
    "KSSSSSSWwSSSSSSK",
    ".KKKKKKKKKKKKKK.",
]
GIFT_PAL = {'K': K, 'P': '#F7B9CB', 'L': '#FFE3EC', 'S': '#E98AA8', 'W': '#FFFFFF', 'w': '#F4DCE6',
            'R': '#F06C9B', 'r': '#C94F7E', 'h': '#FFC2D6'}
def sparkle_at(im, x, y, c='#FFFFFF', arm='#FFF1B8'):
    put(im, x, y, c)
    for dx, dy in N4: put(im, x + dx, y + dy, arm)

def gift(frame=0):
    im = grid(GIFT, GIFT_PAL)
    if frame == 1:   # a twinkle: the heart shines and two sparkles pop on the box
        for p in ((5, 5), (5, 6), (6, 5)): put(im, *p, '#FFFFFF')
        sparkle_at(im, 3, 2); sparkle_at(im, 12, 12)
    return im
def gift_empty():
    pal = dict(GIFT_PAL, P='#EADFEA', L='#F7F1F6', S='#D0C0D4', W='#EADFEA', w='#EADFEA', R='#E2D5E3', r='#E2D5E3', h='#E2D5E3')
    im = grid(GIFT, pal)
    for y in range(4, 11):   # the heart becomes a soft dent: its outline turns to shade
        for x in range(4, 12):
            if GIFT[y][x] == 'K': put(im, x, y, '#C6B3CA')
    return im


# ---------- platforms: a strip is drawn as one piece, then cut into left / middle / right (+ a single) ----------
def strip_cut(fn):
    s3, s1 = fn(48), fn(16)
    return [s3.crop((0, 0, 16, 16)), s3.crop((16, 0, 32, 16)), s3.crop((32, 0, 48, 16)), s1]

def float_strip(world, W):
    a = Art(W, 16)
    if world == 'candy':      # a fluffy cloud
        m = box(3, 4, W - 3, 11)
        for k in range(0, W, 8):
            if 4 <= k + 4 <= W - 4: m |= ell(k + 4, 5.5, 4.6, 4.6) | ell(k + 4, 10.5, 4.2, 2.6)
        m |= ell(4.5, 7.5, 4.5, 5) | ell(W - 4.5, 7.5, 4.5, 5)
        m = {(x, y) for (x, y) in m if 0 <= x < W and 0 <= y < 16}
        a.part(m, '#FFF8FB', '#F2D3E0', '#FFFFFF', band=2)
    elif world == 'berry':    # a strawberry shortcake slab
        m = rbox(0, 0, W, 13, 2)
        def f(x, y):
            if y <= 3: return '#FFFFFF' if y > 1 else '#FFF6EE'
            if y == 4 and x % 8 in (3, 4): return '#FFFFFF'
            if 4 <= y <= 6: return '#F0566E' if x % 8 not in (0, 7) else '#FFF6EE'
            if y == 7: return '#FFF6EE'
            if y == 8: return '#FDE4AE'
            return '#FBD58C'
        a.part(m, None, '#E8B866', None, fill=f)
        for (x, y) in list(a.px):
            if y == 5 and x % 8 in (2, 5) and a.px[(x, y)] == '#F0566E': a.px[(x, y)] = '#FFE3A0'   # seeds
    elif world == 'tea':      # a scalloped shortbread biscuit
        m = rbox(0, 0, W, 11, 2)
        a.part(m, '#F4CC8C', '#DDA866', '#FCE3B4', band=2)
        a.dots([(x, y) for x in range(W) for y in (4, 5) if x % 8 == 4 and 2 < x < W - 2], '#C9934E')
        a.dots([(x, 3) for x in range(W) if x % 8 == 4 and 2 < x < W - 2], '#DDA866')
        a.dots([(x, 8) for x in range(2, W - 2) if x % 2 == 0], '#E9B878')
    else:                     # a shelf mushroom cap
        m = set()
        for x in range(W):
            for y in range(2, 9): m.add((x, y))
            if x % 8 in (2, 3, 4, 5): m.add((x, 1))
        m -= {(0, 2), (0, 3), (W - 1, 2), (W - 1, 3), (0, 8), (W - 1, 8)}
        g = {(x, y) for x in range(2, W - 2) for y in range(8, 12) if not (y == 11 and x % 3 == 0)}
        a.part(g, '#FFF1D6', '#E8D2B0', None)
        a.dots([(x, 9) for x in range(3, W - 3) if x % 3 == 0] + [(x, 10) for x in range(3, W - 3) if x % 3 == 0], '#E8D2B0')
        a.part(m, '#C9A6E8', '#A784CE', '#E3CCF7')
        a.dots([(x, y) for x in range(W) for y in (4, 5) if x % 8 in (3, 4) and 1 < x < W - 2], '#FFFFFF')
    return a.image()

def oneway_strip(world, W):
    a = Art(W, 16)
    m = rbox(0, 0, W, 6, 2)
    if world == 'candy':      # a peppermint stick
        a.part(m, None, None, None, fill=lambda x, y: '#F49AB8' if (x + y) % 8 < 3 else '#FFFFFF')
    elif world == 'berry':    # a wooden plank, with leaves trailing under it
        a.part(m, '#EBC79E', '#D4A675', '#F7DEC0')
        a.dots([(x, 3) for x in range(2, W - 2) if x % 16 in range(3, 9)], '#D4A675')
        for k in range(0, W, 16):
            for (x, y, c) in ((k + 10, 6, '#6DBE6A'), (k + 10, 7, '#6DBE6A'), (k + 9, 8, '#8ED07A'), (k + 11, 8, '#8ED07A'), (k + 10, 8, '#6DBE6A')):
                if 0 <= x < W: a.px[(x, y)] = c
    elif world == 'tea':      # a pink wafer
        a.part(m, None, '#E98AA8', None, fill=lambda x, y: '#FFF6EE' if y == 3 else ('#F7B9CB' if x % 4 else '#EFA4BE'))
    else:                     # a pale branch with mint leaves
        a.part(m, '#D9C6E6', '#B9A0D2', '#EEE4F6')
        a.dots([(x, 3) for x in range(2, W - 2) if x % 8 in (2, 3, 4)], '#B9A0D2')
        for k in range(0, W, 16):
            for (x, y, c) in ((k + 5, 6, '#9FD9D0'), (k + 6, 6, '#9FD9D0'), (k + 6, 7, '#78BDB6'), (k + 12, 6, '#9FD9D0'), (k + 12, 7, '#9FD9D0'), (k + 13, 8, '#78BDB6')):
                if 0 <= x < W: a.px[(x, y)] = c
    return a.image()

def block(world):
    a = Art(16, 16)
    m = rbox(0, 0, 16, 16, 1)
    if world == 'candy':      # a pink sugar cube
        a.part(m, '#F9C6D6', '#EFA4BE', '#FFE3EC', band=2)
        a.part(rbox(4, 4, 12, 12, 1), '#FCDCE6', None, None, line=False)
        a.dots([(5, 6), (10, 9), (8, 5)], '#FFFFFF')
    elif world == 'berry':    # a little wooden crate with a heart
        a.part(m, '#EBC79E', '#D4A675', '#F7DEC0')
        a.dots([(x, y) for x in range(1, 15) for y in (3, 12)], '#D4A675')
        a.dots([(x, y) for x in (3, 12) for y in range(1, 15)], '#D4A675')
        a.part(heart(8, 8, 2), '#F06C9B', '#C94F7E', '#FFC2D6')
    elif world == 'tea':      # a white sugar cube
        a.part(m, '#FFFFFF', '#E6DDE8', '#FFFFFF', band=2)
        a.dots([(4, 4), (9, 3), (12, 7), (6, 9), (10, 11), (3, 11)], '#EEE6F0')
    else:                     # a moonstone with a star
        a.part(m, '#9C8BD0', '#7E6BB0', '#B9AAE6', band=2)
        a.part(star(8, 8.5, 5.5, 2.6), '#FFE6A1', '#F2C46B', '#FFF6D0')
    return a.image()

def mid_alt(world, k):
    im = ground(world, '')
    a = Art(16, 16)
    if world == 'candy':
        if k == 0: a.part(heart(7, 5, 2), '#F06C9B', '#C94F7E', '#FFC2D6')
        else: a.part(ell(9, 5, 3, 2.5), '#C3E8D2', '#9CCFB4', '#FFFFFF')
    elif world == 'berry':
        if k == 0: a.part(ell(6, 8, 3.5, 2.6), '#D9C6BF', '#B8A29A', '#F0E4DF'); a.part(ell(11.5, 4, 2, 1.6), '#D9C6BF', '#B8A29A')
        else: a.part(ell(8, 7, 2.6, 2), '#F3E9DC', '#D9C6BF'); a.dots([(6, 7), (7, 7)], '#D9C6BF')
    elif world == 'tea':
        if k == 0: a.part(rbox(4, 3, 10, 9), '#FFFFFF', '#E6DDE8')
        else: a.part(ell(8, 6, 3.5, 3), '#B5835A', '#8E6040', '#D19C70')
    else:
        if k == 0: a.part(poly([(3.5, 12), (7, 2.5), (10.5, 12)]), '#C7E3F7', '#8FBCE3', '#FFFFFF'); a.part(poly([(9, 12), (12, 5.5), (15, 12)]), '#E3CCF7', '#B9A0E0', '#FFFFFF')
        else: a.part(ell(8, 6, 2.5, 2.5), '#FFF1B8', '#F2C46B', '#FFFFFF')
    im.alpha_composite(a.image())
    return im


# ---------- hazards (bottom-aligned; the dangerous points read first) ----------
def thorn(a, x, y, c='#FFFFFF'):
    """A bigger thorn: tip at (x, y), 4 rows tall."""
    for (px_, py_) in ((x, y), (x - 1, y + 1), (x + 1, y + 1), (x - 1, y + 2), (x + 1, y + 2), (x - 2, y + 3), (x + 2, y + 3)): a.px[(px_, py_)] = K
    a.px[(x, y + 1)] = c; a.px[(x, y + 2)] = c; a.px[(x - 1, y + 3)] = c; a.px[(x, y + 3)] = c; a.px[(x + 1, y + 3)] = mix(c, INK, .2)
def spike(a, x, y, c='#FFFFFF'):
    """A small sharp thorn pointing up: tip at (x, y), 3 rows tall, ink outlined."""
    for (px_, py_) in ((x, y), (x - 1, y + 1), (x + 1, y + 1), (x - 2, y + 2), (x + 2, y + 2)): a.px[(px_, py_)] = K
    a.px[(x, y + 1)] = c; a.px[(x - 1, y + 2)] = c; a.px[(x, y + 2)] = c; a.px[(x + 1, y + 2)] = mix(c, INK, .2)

def hazard(world):
    a = Art(16, 16)
    if world == 'candy':      # sharp rock-candy crystals on a sugar base
        for (pts, c) in (([(0.5, 15), (3.5, 5), (6.5, 15)], ('#E3CCF7', '#B9A0E0', '#FFFFFF')), ([(9.5, 15), (12.5, 4), (15.5, 15)], ('#C3E8D2', '#8FCFB0', '#FFFFFF')),
                         ([(4, 15), (8, 1), (12, 15)], ('#FBC4D6', '#E98AA8', '#FFFFFF'))):
            a.part(poly(pts), *c)
        a.part(box(0, 13, 16, 16), '#FFFFFF', '#E6DDE8')
    elif world == 'berry':    # a thorny bramble with a rose
        for (x, y) in ((3, 3), (8, 1), (13, 3)): thorn(a, x, y, '#F7DEC0')
        bush = {(x, y) for (x, y) in ell(8, 11.5, 7.8, 5.2) if 0 <= y < 16 and 0 <= x < 16}
        a.part(bush, '#7FC277', '#5E9E5E', '#A8DE9A')
        a.dots([(9, 13), (12, 11), (6, 14)], '#5E9E5E')
        for (x, y) in ((8, 10), (12, 13)): a.px[(x, y)] = K; a.px[(x, y - 1)] = '#F7DEC0'
        a.part(ell(4.5, 10, 2.6, 2.4), '#F0566E', '#C93D55', '#FF95A6')
    elif world == 'tea':      # a prickly cactus in a teacup
        cac = ell(8, 8, 3.6, 6) | ell(3.5, 8, 1.8, 2.5) | box(3, 9, 6, 11) | ell(12.5, 6, 1.8, 2.5) | box(10, 7, 13, 9)
        a.part(cac, '#8ED07A', '#6DBE6A', '#B6E6A4')
        thorn(a, 8, 0, '#FFFFFF'); thorn(a, 3, 3, '#FFFFFF'); thorn(a, 13, 1, '#FFFFFF')
        for (x, y) in ((11, 10), (5, 6)): a.px[(x, y)] = K; a.px[(x, y - 1)] = '#FFFFFF'
        a.part(ell(7.5, 8.5, 1.4, 1.4), '#F49AB8', None, None, line=False)
        cup = {(x, y) for (x, y) in ell(8, 11, 6.5, 5) if y >= 11} | box(1, 11, 15, 12)
        a.part(cup, '#F7B9CB', '#E98AA8', '#FFE3EC')
        a.dots([(5, 13), (8, 14), (11, 13)], '#FFFFFF')
    else:                     # a purple bramble with pale thorns
        for (x, y) in ((3, 3), (8, 1), (13, 3)): thorn(a, x, y, '#FFFFFF')
        bush = {(x, y) for (x, y) in ell(8, 11.5, 7.8, 5.2) if 0 <= y < 16}
        a.part(bush, '#B9A0E0', '#9A84CC', '#D8C8F4')
        for (x, y) in ((5, 10), (11, 12)): a.px[(x, y)] = K; a.px[(x, y - 1)] = '#FFFFFF'
        a.dots([(5, 11), (11, 13), (8, 14)], '#B9A0E0')
    return a.image()

LIQ = {'candy': ('#F7A8C2', '#FCD3E1', '#E98AA8'), 'berry': ('#E9637C', '#F79AAE', '#C9455F'),
       'tea': ('#D9A57A', '#EFCBA8', '#BC8558'), 'moon': ('#6F7FC4', '#A6B6EA', '#56639F')}
def liquid(world, kind):
    """kind: 'top0' / 'top1' (the surface, two wave frames) or 'body'."""
    base, hi_, sh = LIQ[world]
    im = Image.new('RGBA', (16, 16))
    ph = 4 if kind == 'top1' else 0
    for y in range(16):
        for x in range(16):
            c = base
            if kind != 'body':
                top = 4 - [0, 0, 1, 1, 1, 1, 0, 0][(x + ph) % 8]
                if y < top: continue
                if y == top: c = mix(base, K, .5)
                elif y == top + 1: c = hi_
                elif y == top + 2 and (x + ph) % 8 in (2, 3): c = hi_
            put(im, x, y, c)
    marks = {'candy': [(4, 10), (5, 10), (12, 13)], 'berry': [(3, 11), (10, 9), (13, 14)], 'tea': [(5, 12), (12, 10)], 'moon': [(4, 12), (11, 9)]}[world]
    for (x, y) in marks:
        if kind == 'body': y = (y + 5) % 16
        if world == 'moon': put(im, x, y, '#FFF1B8'); put(im, x - 1, y, hi_); put(im, x + 1, y, hi_)
        elif world == 'berry': put(im, x, y, '#FFE3A0')
        else: put(im, x, y, hi_)
    return im
