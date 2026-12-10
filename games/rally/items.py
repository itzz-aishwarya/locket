"""Sweet Rally items and effects: the floating gift box, heart boost, bubble shield, bow peel, sparkles, speed lines,
the finish gate and the 3-2-1-GO countdown in a chunky block font."""
import math
from PIL import Image
from pix import *

SHADOW = (90, 58, 87, 70)
Q = ['XXX.', '...X', '..X.', '.X..', '....', '.X..']          # a chunky question mark

def gift_box(frame):
    """32 x 40: the mystery box floats (frame 1 is 2 px higher) over its shadow, sparkles twinkle."""
    a = Art(32, 40); dy = -2 if frame else 0
    a.fill(ell(16, 37.5, 10 - frame, 2.2), SHADOW)
    body = '#F7B9CB'; sh = '#E98AA8'; hi = '#FFE3EC'
    a.part(box(5, 15 + dy, 27, 32 + dy), body, sh, hi, rim=3)
    a.part(box(3, 10 + dy, 29, 16 + dy), body, sh, hi, rim=2)
    a.part(box(14, 10 + dy, 18, 32 + dy), '#FFFBF6', '#EADFD5', None, rim=1)       # the ribbon
    for cx in (11, 21):                                                              # bow loops
        a.part(ell(cx, 7 + dy, 5, 3.6), '#FFFBF6', '#EADFD5', '#FFFFFF', rim=1)
    a.part(box(14, 5 + dy, 18, 10 + dy), '#FFFBF6', '#EADFD5', None, rim=1)
    a.dots([(x + 7, y + 19 + dy) for y, r in enumerate(Q) for x, c in enumerate(r) if c == 'X'], '#FFFBF6')
    a.dots([(x + 20, y + 19 + dy) for y, r in enumerate(Q) for x, c in enumerate(r) if c == 'X'], '#FFFBF6')
    for (x, y) in (((1, 4), (29, 22)) if frame == 0 else ((30, 3), (2, 24))):
        a.dots([(x + i, y + j) for i, j in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1))], '#FFFFFF')
    return a.image()

def heart_boost():
    a = Art(24, 24)
    for y, x0, x1 in ((9, 1, 6), (13, 0, 5), (17, 2, 7)):
        a.part(box(x0, y, x1, y + 2), '#FFFBF6', None, None, line=True)
    a.part(heart(14, 12, 9), '#F06C9B', '#C94E7C', '#FF9AB8')
    a.dots([(10, 8), (11, 8), (10, 9)], '#FFFFFF')
    return a.image()

def bubble_icon():
    a = Art(24, 24)
    m = ell(12, 12, 10.5, 10.5)
    a.fill(m, (199, 227, 247, 170)); a.outline(m, '#8FBCE3')
    a.fill(ell(12, 12, 10.5, 10.5) - ell(12, 12, 9.5, 9.5), '#8FBCE3')
    a.part(pheart(12, 13), '#F7B9CB', None, None)
    a.dots([(6, 7), (7, 6), (8, 5), (9, 5), (6, 8), (5, 9)], '#FFFFFF')
    a.dots([(17, 17), (18, 16)], '#FFFFFF')
    return a.image()

def bubble_shield():
    """Drawn over a kart (72 x 60): a clear bubble with a soft rainbow sheen and two shine arcs."""
    a = Art(72, 60); cx, cy = 36, 30
    m = ell(cx, cy, 35, 29)
    a.fill(m, (199, 227, 247, 70))
    a.fill(m - ell(cx, cy, 33.5, 27.5), (143, 188, 227, 200))
    for i, c in enumerate(('#F7B9CB', '#FFE6A1', '#C3E8D2')):
        arc = {(x, y) for (x, y) in ell(cx, cy, 33 - i, 27 - i) - ell(cx, cy, 32 - i, 26 - i) if x > cx + 8 and y > cy + 4}
        a.fill(arc, hx(c, 170))
    shine = {(x, y) for (x, y) in ell(cx, cy, 30, 24) - ell(cx, cy, 28.5, 22.5) if x < cx - 10 and y < cy - 6}
    a.fill(shine, (255, 255, 255, 230))
    a.fill(ell(17, 13, 2, 1.5), (255, 255, 255, 230))
    return a.image()

def bow(a, cx, cy, s=1.0, c=('#F06C9B', '#C94E7C', '#FF9AB8')):
    a.part(poly([(cx - 1, cy), (cx - 9 * s, cy - 6 * s), (cx - 10 * s, cy + 5 * s)]), *c, rim=2)
    a.part(poly([(cx + 1, cy), (cx + 9 * s, cy - 6 * s), (cx + 10 * s, cy + 5 * s)]), *c, rim=2)
    a.part(poly([(cx - 2, cy + 1), (cx - 6 * s, cy + 10 * s), (cx - 2 * s, cy + 9 * s)]), *c, rim=1)
    a.part(poly([(cx + 2, cy + 1), (cx + 6 * s, cy + 10 * s), (cx + 2 * s, cy + 9 * s)]), *c, rim=1)
    a.part(rbox(cx - 2.5, cy - 2.5, cx + 3.5, cy + 3.5, 1), c[0], c[1], None, rim=1)

def bow_icon():
    a = Art(24, 24); bow(a, 12, 10); return a.image()

def bow_on_road():
    """The dropped bow lying on the road (squashed flat), 28 x 16."""
    a = Art(24, 24); bow(a, 12, 10)
    im = a.image().resize((28, 14), Image.NEAREST)
    out = Image.new('RGBA', (28, 16))
    sh = Art(28, 16); sh.fill(ell(14, 13.5, 12, 2.2), SHADOW); out.alpha_composite(sh.image())
    out.alpha_composite(im, (0, 0))
    return out

def sparkle(k):
    """4 frames, 11 x 11: a twinkle that grows and fades."""
    a = Art(11, 11); c = 5
    r = [1, 3, 5, 2][k]
    col = ['#FFF1B8', '#FFFFFF', '#FFFFFF', '#FFE6A1'][k]
    a.dots([(c, c + i) for i in range(-r, r + 1)] + [(c + i, c) for i in range(-r, r + 1)], col)
    if r >= 3: a.dots([(c - 1, c - 1), (c + 1, c - 1), (c - 1, c + 1), (c + 1, c + 1)], '#FFE6A1')
    return a.image()

def speed_line(n):
    """Thin white streaks, drawn radiating out from the centre while boosting."""
    L = [40, 28, 20][n]; w = [3, 2, 2][n]
    a = Art(w, L)
    for y in range(L):
        al = int(230 * min(1, (y + 1) / (L * .4)))
        for x in range(w): a.px[(x, y)] = (255, 255, 255, al)
    return a.image()

def boost_puff(k):
    """Heart puffs from the exhaust while boosting, 2 frames, 14 x 12."""
    a = Art(14, 12)
    a.part(heart(7, 6, 5.2 - k * 1.2), '#FFE6A1' if k else '#F7B9CB', '#F2C46B' if k else '#E98AA8', '#FFFFFF')
    return a.image()

def finish_gate():
    """Overhead finish line: lilac posts and a checked pink banner with FINISH."""
    a = Art(192, 96)
    for x in (10, 182):
        a.fill(ell(x, 94.5, 9, 1.8), SHADOW)
        a.part(box(x - 4, 14, x + 4, 95), '#CBB4EE', '#A58BD3', '#E7DCF8')
        a.part(ell(x + .5, 11, 5, 5), '#FFE6A1', '#F2C46B', '#FFFFFF')
    B = box(6, 18, 186, 44)
    a.part(B, '#FFFBF6', '#EADFD5', None)
    for (x, y) in B:
        if a.px.get((x, y)) != K and ((x - 6) // 6 + (y - 18) // 6) % 2 == 0 and not (62 <= x < 130):
            a.px[(x, y)] = '#F7B9CB' if a.px[(x, y)] != '#EADFD5' else '#E98AA8'
    a.part(rbox(60, 15, 132, 47, 2), '#F06C9B', '#C94E7C', '#FF9AB8')
    m, w, _ = text_mask('FINISH', bold=True)
    a.dots([(96 - w // 2 + x, 27 + y) for (x, y) in m], '#FFFBF6')
    for hx_ in (66, 125):
        a.part(pheart(hx_, 31, 'm'), '#FFFBF6', None, None, line=False)
    return a.image()

COUNT_COL = {'3': ('#F7B9CB', '#E98AA8', '#FFE3EC'), '2': ('#FFE6A1', '#F2C46B', '#FFF6D6'),
             '1': ('#C3E8D2', '#8FCDAB', '#E6F6EC'), 'GO!': ('#CBB4EE', '#A58BD3', '#EEE4FB')}
def countdown(word, b=5):
    widths = [len(BIG[ch][0]) for ch in word]
    W = sum(widths) * b + (len(word) - 1) * b + 8; H = 7 * b + 10
    a = Art(W, H); m = set(); x = 3
    for ch, w in zip(word, widths):
        m |= big_mask(ch, b, x, 3); x += (w + 1) * b
    base, sh, hi = COUNT_COL[word]
    a.fill(shift(grow(m, 2), 0, 3), INK)                      # chunky drop shadow
    a.fill(grow(m, 2) - m, K)
    a.part(m, base, sh, hi, line=False, rim=3)
    for (x, y) in m:                                           # a glossy band across the top
        if (x, y - 1) in m and (x, y - 3) not in m and (x - 1, y) in m and a.px[(x, y)] == base: a.px[(x, y)] = hi
    return a.image()

def items_list():
    return ([('box_0', gift_box(0)), ('box_1', gift_box(1)), ('heart_boost', heart_boost()), ('bubble_icon', bubble_icon()),
             ('bow_icon', bow_icon()), ('bow_on_road', bow_on_road()), ('bubble_shield', bubble_shield())]
            + [(f'sparkle_{k}', sparkle(k)) for k in range(4)] + [(f'speed_line_{n}', speed_line(n)) for n in range(3)]
            + [(f'boost_puff_{k}', boost_puff(k)) for k in range(2)]
            + [('count_3', countdown('3')), ('count_2', countdown('2')), ('count_1', countdown('1')), ('count_go', countdown('GO!'))]
            + [('finish_gate', finish_gate())])
