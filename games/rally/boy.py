"""Sweet Rally's boy content (decision 94): four boy karts drawn on the same 64 x 48 grid and frames as the girls' set,
so a race can mix them. Imported by gen_rally_art.py's make_karts (lazily: it needs the Pen and the tyre helpers)."""
from pix import *


def karts(G):
    """Returns [(id, title, draw_fn)] using the kart helpers of gen_rally_art (passed in as G)."""
    Pen, tyres, shadow, body, KW, KH = G.Pen, G.tyres, G.shadow, G.body, G.KW, G.KH
    def new(P): return Art(round(KW * P.s), round(KH * P.s)), Art(round(KW * P.s), round(KH * P.s))

    # ---------- Rocket racer: a sleek blue rocket car, tail fin behind the seat, a flaming nozzle at the back ----------
    def rocket(P):
        u, o = new(P)
        shadow(u, P); tyres(u, o, P, rear=(6, 32, 17, 46), front=(10, 25, 17, 32))
        u.part(P.ell(32, 24, 17, 4, d=1), '#5E9AD6', '#3F7FD0', None)                     # the nose beyond the seat
        u.part(P.poly([(32, 4), (28, 24), (36, 24)], d=.8), '#9FC8EE', '#5E9AD6', '#D3E7F7')   # the tail fin
        o.part(P.rbox(21, 18, 43, 28, 3, d=.35), '#2F3B5C', '#1F2A45', '#55658A')         # seat back
        o.part(P.rbox(24, 20, 40, 24, 1, d=.35), '#5E9AD6', None, None, line=False)
        B = P.rbox(5, 27, 59, 43, 6) | P.ell(32, 29, 26, 4.5)
        body(o, P, B, '#5E9AD6', '#3F7FD0', '#9FC8EE', '#2F6BB8')
        for (x0, x1) in ((8, 56),):                                                        # a cream racing stripe
            o.part(P.box(x0, 31, x1, 33), '#FBFDFF', None, None, line=False)
        # side fins
        o.part(P.poly([(5, 36), (0, 44), (9, 44)]), '#9FC8EE', '#5E9AD6', None)
        o.part(P.poly([(59, 36), (64, 44), (55, 44)]), '#9FC8EE', '#5E9AD6', None)
        # the nozzle with its flame
        o.part(P.ell(32, 38, 7.5, 5.5), '#55658A', '#2F3B5C', '#93A4BB')
        o.part(P.ell(32, 38, 5, 3.4), '#FFB36B', '#F08A4B', None, line=False)
        o.part(P.ell(32, 38, 2.6, 1.8), '#FFE6A1', None, None, line=False)
        o.part(P.ell(18, 36, 2.4, 2.4), '#FFE6A1', '#F2C46B', None)                        # tail lights
        o.part(P.ell(46, 36, 2.4, 2.4), '#FFE6A1', '#F2C46B', None)
        return u, o, 18

    # ---------- Monster truck: a high green cab on huge tyres, a lightning bolt on the tailgate ----------
    def monster(P):
        u, o = new(P)
        shadow(u, P); tyres(u, o, P, rear=(1, 27, 17, 46), front=(6, 20, 16, 29))
        u.part(P.ell(32, 21, 15, 3.6, d=1), '#7CC26B', '#5FAE5E', None)                     # the roof / hood line
        o.part(P.rbox(20, 14, 44, 26, 2, d=.35), '#2F3B5C', '#1F2A45', '#55658A')         # the cab's rear window
        o.part(P.rbox(23, 16, 41, 24, 1, d=.35), '#9FC8EE', '#5E9AD6', '#D3E7F7', line=False)
        o.part(P.box(31, 16, 33, 24, d=.35), '#2F3B5C', None, None, line=False)
        B = P.rbox(10, 25, 54, 40, 2) | P.ell(32, 27, 22, 3.5)
        body(o, P, B, '#7CC26B', '#5FAE5E', '#B9E58A', '#4E9A4E')
        o.part(P.box(12, 36, 52, 41), '#5FAE5E', None, None, line=False)                  # the bumper band
        o.part(P.poly([(34, 27), (29, 33), (32, 33), (30, 38), (36, 31), (33, 31), (35, 27)]), '#FFE6A1', '#F2C46B', None, rim=1)   # bolt
        o.part(P.rbox(12, 41, 52, 44, 1), '#93A4BB', '#55658A', '#C5D3E0')                 # a steel bumper
        o.part(P.ell(16, 32, 2.6, 2.2), '#F06C6C', '#C94E4E', None)                        # tail lights
        o.part(P.ell(48, 32, 2.6, 2.2), '#F06C6C', '#C94E4E', None)
        return u, o, 15

    # ---------- Formula racer: low and red, open wheels, a wide rear wing with the number 7 ----------
    def formula(P):
        u, o = new(P)
        shadow(u, P); tyres(u, o, P, rear=(3, 31, 16, 46), front=(8, 26, 15, 33))
        u.part(P.ell(32, 25, 14, 3.5, d=1), '#E8536A', '#C43A52', None)                     # the engine cover beyond the seat
        o.part(P.rbox(23, 17, 41, 27, 2, d=.35), '#2F3B5C', '#1F2A45', '#55658A')         # headrest / roll hoop
        B = P.rbox(12, 27, 52, 40, 4) | P.ell(32, 29, 20, 4)
        body(o, P, B, '#E8536A', '#C43A52', '#FF9BAE', '#A82E44')
        o.part(P.box(14, 34, 50, 36), '#FBFDFF', None, None, line=False)                  # a white stripe
        # the rear wing on two posts
        o.part(P.box(17, 22, 20, 31), '#2F3B5C', '#1F2A45', None, rim=1)
        o.part(P.box(44, 22, 47, 31), '#2F3B5C', '#1F2A45', None, rim=1)
        W = P.rbox(4, 14, 60, 23, 1)
        o.part(W, '#2F3B5C', '#1F2A45', '#55658A')
        o.part(P.box(6, 16, 58, 18), '#E8536A', None, None, line=False)
        from pix import text_mask
        m, w, _ = text_mask('7', bold=True)
        o.dots([P.pt(32 - w / 2 + x, 15 + y) for (x, y) in m], '#FBFDFF')
        o.part(P.ell(18, 38, 2.2, 2.2), '#FFE6A1', '#F2C46B', None)
        o.part(P.ell(46, 38, 2.2, 2.2), '#FFE6A1', '#F2C46B', None)
        o.part(P.ell(32, 39, 4, 2.4), '#55658A', '#2F3B5C', None)                           # the exhaust
        return u, o, 19

    # ---------- Dino buggy: a green dinosaur-shaped buggy with a spiky tail curling up behind the seat ----------
    def dino(P):
        u, o = new(P)
        shadow(u, P); tyres(u, o, P)
        u.part(P.ell(32, 25, 18, 4, d=1), '#8ED07A', '#5FAE5E', None)                       # the back beyond the seat
        # the tail curls up on the right, with yellow spikes
        u.part(P.line(40, 28, 50, 20, 5, d=1) | P.line(50, 20, 55, 10, 4.2, d=1, d1=1), '#8ED07A', '#5FAE5E', None)
        for (x, y) in ((45, 19), (50, 13), (54, 6)):
            u.part(P.poly([(x - 2.5, y + 4), (x + 2.5, y + 4), (x, y - 1)], d=1), '#FFD86A', '#F2B740', None)
        # spiky seat back
        o.part(P.rbox(20, 18, 44, 29, 3, d=.35), '#8ED07A', '#5FAE5E', '#C2EBA8')
        for x in (24, 32, 40):
            o.part(P.poly([(x - 3, 19), (x + 3, 19), (x, 13)], d=.35), '#FFD86A', '#F2B740', None)
        B = P.rbox(6, 27, 58, 43, 6) | P.ell(32, 29, 25, 4.5)
        body(o, P, B, '#8ED07A', '#5FAE5E', '#C2EBA8', '#4E9A4E')
        o.part(P.ell(32, 38, 15, 4.5), '#FFF6C4', '#F2E3A8', None, line=False)             # the pale belly
        for (x, y) in ((16, 31), (24, 34), (40, 34), (48, 31)):                            # scales
            o.dots([P.pt(x, y), P.pt(x + 1, y), P.pt(x, y + 1)], '#5FAE5E')
        # a toothy grin across the bumper and two eye lights
        o.part(P.box(20, 41, 44, 43), '#2F3B5C', None, None, line=False)
        for x in range(22, 44, 4): o.dots([P.pt(x, 41), P.pt(x + 1, 41)], '#FBFDFF')
        o.part(P.ell(15, 36, 2.8, 2.8), '#FFFFFF', '#D3E7F7', None)
        o.part(P.ell(49, 36, 2.8, 2.8), '#FFFFFF', '#D3E7F7', None)
        o.dots([P.pt(15, 36), P.pt(49, 36)], K)
        return u, o, 18

    return [('rocket', 'Rocket racer', rocket), ('monster', 'Monster truck', monster), ('formula', 'Formula racer', formula), ('dino', 'Dino buggy', dino)]


def sparks(o, P, side):
    """Drift sparks for the boy karts: yellow stars and blue flecks instead of hearts, with smoke puffs."""
    for (x, y, c) in ((4, 40, '#FFE6A1'), (60, 40, '#FFB36B'), (3, 32, '#FFB36B'), (61, 31, '#FFE6A1')):
        o.part(star(P.X(x), y * P.s, 3.2 * P.s, 1.4 * P.s), c, None, None, line=P.s > .7)
    for (x, y) in ((9, 29), (55, 28), (1, 45), (63, 46)):
        o.dots([(round(P.X(x)) + dx, round(y * P.s) + dy) for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1))], '#9FC8EE')
    for (x, y) in ((11, 46.5), (53, 46.5)):
        o.part(P.ell(x, y, 4, 2.2) | P.ell(x + 3, y - .8, 2.6, 2), '#D8E3EE', '#A9B8CC', None)


# ======================= items: the same sheet layout as the girls' (every sprite the same size) =======================
SHADOW = (90, 58, 87, 70)
Q = ['XXX.', '...X', '..X.', '.X..', '....', '.X..']

def crate(frame):
    """32 x 40: a floating wooden supply crate with a '?' stencil."""
    a = Art(32, 40); dy = -2 if frame else 0
    a.fill(ell(16, 37.5, 10 - frame, 2.2), SHADOW)
    a.part(box(4, 10 + dy, 28, 32 + dy), '#C99A62', '#A67A47', '#E3BE8E', rim=2)
    a.part(box(4, 10 + dy, 28, 13 + dy), '#A67A47', None, None, line=False)
    a.part(box(4, 29 + dy, 28, 32 + dy), '#A67A47', None, None, line=False)
    a.part(box(14, 10 + dy, 18, 32 + dy), '#8FC1EA', '#5E9AD6', None, rim=1)             # a blue strap
    a.part(box(4, 20 + dy, 28, 23 + dy), '#8FC1EA', '#5E9AD6', None, rim=1)
    a.dots([(x + 7, y + 14 + dy) for y, r in enumerate(Q) for x, c in enumerate(r) if c == 'X'], '#FBFDFF')
    a.dots([(x + 20, y + 14 + dy) for y, r in enumerate(Q) for x, c in enumerate(r) if c == 'X'], '#FBFDFF')
    for (x, y) in (((1, 4), (29, 22)) if frame == 0 else ((30, 3), (2, 24))):
        a.dots([(x + i, y + j) for i, j in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1))], '#FFFFFF')
    return a.image()

def turbo_icon():
    a = Art(24, 24)
    for y, x0, x1 in ((9, 1, 6), (13, 0, 5), (17, 2, 7)):
        a.part(box(x0, y, x1, y + 2), '#FBFDFF', None, None, line=True)
    a.part(poly([(16, 1), (8, 13), (14, 13), (11, 23), (21, 10), (15, 10), (18, 1)]), '#FFE6A1', '#F2C46B', '#FFFFFF', rim=2)
    return a.image()

def field_icon():
    a = Art(24, 24)
    m = poly([(12, 1), (22, 7), (22, 17), (12, 23), (2, 17), (2, 7)])
    a.fill(m, (143, 193, 234, 170)); a.outline(m, '#3F7FD0')
    a.fill(m - poly([(12, 3), (20, 8), (20, 16), (12, 21), (4, 16), (4, 8)]), '#3F7FD0')
    a.part(star(12, 12, 5, 2.2), '#FBFDFF', None, None, line=False)
    a.dots([(6, 7), (7, 6), (8, 5)], '#FFFFFF')
    return a.image()

def force_field():
    """72 x 60: a hexagonal blue force field drawn over a kart."""
    a = Art(72, 60); cx, cy = 36, 30
    m = ell(cx, cy, 35, 29)
    a.fill(m, (143, 193, 234, 70))
    a.fill(m - ell(cx, cy, 33.5, 27.5), (63, 127, 208, 200))
    for (x, y) in m:                                                                     # a faint hex grid
        if (x // 6 + y // 6) % 2 == 0 and (x % 6 == 0 or y % 6 == 0) and (x, y) in ell(cx, cy, 33, 27): a.px[(x, y)] = (143, 193, 234, 120)
    shine = {(x, y) for (x, y) in ell(cx, cy, 30, 24) - ell(cx, cy, 28.5, 22.5) if x < cx - 10 and y < cy - 6}
    a.fill(shine, (255, 255, 255, 230))
    return a.image()

def oil_icon():
    a = Art(24, 24)
    a.part(ell(12, 15, 10, 6), '#2F3B5C', '#1F2A45', '#55658A', rim=2)
    a.part(ell(9, 13, 2.4, 1.4), '#8FC1EA', None, None, line=False)
    a.part(rbox(9, 1, 15, 9, 1), '#FFB36B', '#F08A4B', '#FFD6A8')                        # an oil can
    a.part(box(15, 3, 20, 5), '#FFB36B', '#F08A4B', None, rim=1)
    return a.image()

def oil_on_road():
    """28 x 16: the slick on the road."""
    a = Art(28, 16)
    a.fill(ell(14, 13.5, 12, 2.2), SHADOW)
    a.part(ell(14, 9, 13, 5) | ell(8, 7, 5, 3.5) | ell(21, 11, 5, 3), '#2F3B5C', '#1F2A45', '#55658A', rim=2)
    a.dots([(9, 7), (10, 7), (9, 8)], '#8FC1EA'); a.dots([(19, 10)], '#9FC8EE')
    return a.image()

def flame_puff(k):
    a = Art(14, 12)
    a.part(ell(7, 7, 6 - k, 4.6 - k) | ell(7, 3.5 + k, 3.2 - k * .6, 3), '#FFB36B' if k else '#FFE6A1', '#F08A4B' if k else '#F2C46B', '#FFFFFF')
    return a.image()

def checkered_gate():
    """192 x 96: steel posts and a black-and-white checkered banner with FINISH."""
    a = Art(192, 96)
    for x in (10, 182):
        a.fill(ell(x, 94.5, 9, 1.8), SHADOW)
        a.part(box(x - 4, 14, x + 4, 95), '#93A4BB', '#55658A', '#C5D3E0')
        a.part(ell(x + .5, 11, 5, 5), '#FFE6A1', '#F2C46B', '#FFFFFF')
    B = box(6, 18, 186, 44)
    a.part(B, '#FBFDFF', '#D8E3EE', None)
    for (x, y) in B:
        if a.px.get((x, y)) != K and ((x - 6) // 6 + (y - 18) // 6) % 2 == 0 and not (62 <= x < 130):
            a.px[(x, y)] = '#2F3B5C' if a.px[(x, y)] != '#D8E3EE' else '#1F2A45'
    a.part(rbox(60, 15, 132, 47, 2), '#3F7FD0', '#2F6BB8', '#8FC1EA')
    m, w, _ = text_mask('FINISH', bold=True)
    a.dots([(96 - w // 2 + x, 27 + y) for (x, y) in m], '#FBFDFF')
    for sx in (66, 125):
        a.part(star(sx, 31, 4, 1.8), '#FFE6A1', None, None, line=False)
    return a.image()

COUNT_COL = {'3': ('#8FC1EA', '#5E9AD6', '#D3E7F7'), '2': ('#FFE6A1', '#F2C46B', '#FFF6D6'),
             '1': ('#9ED9BE', '#6FBF98', '#E6F6EC'), 'GO!': ('#FFB36B', '#F08A4B', '#FFE3C8')}
def countdown(word, b=5):
    widths = [len(BIG[ch][0]) for ch in word]
    W = sum(widths) * b + (len(word) - 1) * b + 8; H = 7 * b + 10
    a = Art(W, H); m = set(); x = 3
    for ch, w in zip(word, widths):
        m |= big_mask(ch, b, x, 3); x += (w + 1) * b
    base, sh, hi = COUNT_COL[word]
    a.fill(shift(grow(m, 2), 0, 3), '#2F3B5C')
    a.fill(grow(m, 2) - m, K)
    a.part(m, base, sh, hi, line=False, rim=3)
    for (x, y) in m:
        if (x, y - 1) in m and (x, y - 3) not in m and (x - 1, y) in m and a.px[(x, y)] == base: a.px[(x, y)] = hi
    return a.image()

def items_list(girl):
    """The boy item sheet in the girls' order and sizes (sparkles and speed lines are shared), so the rects match."""
    G = dict(girl)
    return ([('box_0', crate(0)), ('box_1', crate(1)), ('heart_boost', turbo_icon()), ('bubble_icon', field_icon()),
             ('bow_icon', oil_icon()), ('bow_on_road', oil_on_road()), ('bubble_shield', force_field())]
            + [(f'sparkle_{k}', G[f'sparkle_{k}']) for k in range(4)] + [(f'speed_line_{n}', G[f'speed_line_{n}']) for n in range(3)]
            + [(f'boost_puff_{k}', flame_puff(k)) for k in range(2)]
            + [('count_3', countdown('3')), ('count_2', countdown('2')), ('count_1', countdown('1')), ('count_go', countdown('GO!'))]
            + [('finish_gate', checkered_gate())])


from boy_world import BOY_SKIES, BOY_PROPS, BOY_TRACKS   # the boy tracks (skies, props, road colours)
