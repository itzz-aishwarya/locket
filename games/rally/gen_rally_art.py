"""Sweet Rally game art (design stage): karts, roadside props, items, skies and each track's road colours.

Style as games/shove: flat pastel parts, a 1 px #3A2230 outline, highlight inside the top-left edge, shade on the
bottom-right, light from the top left. Art px are drawn at 2 screen px in the game (the race renders at 195 x 422).
Writes:
  public/assets/rally_karts.png (+ games/rally/rally_karts.json)   4 karts from behind, 2 layers per frame (see json)
  public/assets/rally_props_<track>.png (+ rally_props.json)       roadside sprites, scaled by distance in game
  public/assets/rally_items.png (+ rally_items.json)              item box, items, effects, banner, countdown
  public/assets/rally_sky_<track>.png                             600 x 200 horizon backgrounds (tile sideways)
  games/rally/rally_tracks.json                                   road colour spec per track
  design/v2/assets/rally_sheet_*.png                              enlarged previews of the sheets for the canvas
Run: python games/rally/gen_rally_art.py   (then gen_rally_mocks.py for the mockup screens)"""
import json, math, os, re, random
from PIL import Image
from pix import *

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PUB = os.path.join(ROOT, 'public', 'assets')
DES = os.path.join(ROOT, 'design', 'v2', 'assets')
TRACKS = ['sakura', 'macaron', 'rainbow', 'starry']
SHADOW = (90, 58, 87, 70)

# =====================================================================================================
# the driver: the player's own avatar seen from behind (rasterised from the 34 x 50 avatar paths)
# =====================================================================================================
def avatar(svg):
    im = Image.new('RGBA', (34, 50))
    for f, d in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', svg):
        for x, y, w, h in re.findall(r'M(\d+) (\d+)h(\d+)v(\d+)', d):
            for yy in range(int(h)):
                for xx in range(int(w)): im.putpixel((int(x) + xx, int(y) + yy), hx(f))
    return im

def load_avatars():
    a = json.loads(json.load(open(os.path.join(ROOT, 'design', 'v2', 'avatars.json'), encoding='utf-8')))
    return {k: avatar(v) for k, v in a.items()}

DRIVER_W, DRIVER_H = 34, 30
def back_of_head(av):
    """The avatar's head and shoulders from behind: the hair's silhouette kept (pigtails, buns, crowns), the face
    filled with hair, a parting and a soft shine added; shoulders in the outfit colour. 34 x 30, same grid as the avatar."""
    src = av.crop((0, 0, DRIVER_W, DRIVER_H)); p = src.load()
    count = {}
    for y in range(2, 8):
        for x in range(4, 30):
            c = p[x, y]
            if c[3] == 255: count[c] = count.get(c, 0) + 1
    ink = hx(INK)
    hair = [c for c, _ in sorted(count.items(), key=lambda kv: -kv[1]) if c[:3] != ink[:3] and c[:3] != hx(K)[:3]]
    base = hair[0]
    keep = set(hair[:4]) | {ink, hx(K)}
    # skin = the most common colour on the cheeks
    cheek = {}
    for y in range(17, 22):
        for x in range(11, 23):
            c = p[x, y]; cheek[c] = cheek.get(c, 0) + 1
    skin = max(cheek, key=cheek.get)
    out = Image.new('RGBA', (DRIVER_W, DRIVER_H)); q = out.load()
    outfit = {}
    for y in range(26, 30):
        for x in range(8, 26):
            c = av.getpixel((x, y + 4))
            if c[3] == 255 and c != skin and c[:3] != ink[:3]: outfit[c] = outfit.get(c, 0) + 1
    ofc = max(outfit, key=outfit.get) if outfit else hx(PINK)
    opaque = lambda x, y: 0 <= x < DRIVER_W and 0 <= y < DRIVER_H and p[x, y][3] > 0
    for y in range(DRIVER_H):
        for x in range(DRIVER_W):
            c = p[x, y]
            if c[3] == 0: continue
            rim = any(not opaque(x + dx, y + dy) for dx, dy in N4)
            if c[:3] in (ink[:3], hx(K)[:3]): q[x, y] = c if rim else (base if y < 25 else ofc)
            elif y < 25:
                face = 9 <= x <= 25 and 8 <= y
                q[x, y] = c if (c in keep or (not face and c != skin)) else base     # bows, crowns and the hair stay
            else:
                q[x, y] = base if c in keep else ofc
    # a shine on the crown (light from the top left) and a few strands
    dark = hx(mix('#%02x%02x%02x' % base[:3], INK, .25)); lite = hx(mix('#%02x%02x%02x' % base[:3], '#FFFFFF', .5))
    top = {x: next((y for y in range(DRIVER_H) if q[x, y][3] and q[x, y][:3] not in (ink[:3],)), 99) for x in range(DRIVER_W)}
    for x in range(10, 17):
        y = top[x] + 2 + (1 if x in (10, 16) else 0)
        if y < 25 and q[x, y] == base: q[x, y] = lite
    for x, y0 in ((12, 15), (16, 13), (20, 14), (23, 16)):
        for y in range(y0, min(y0 + 6, 25)):
            if q[x, y] == base: q[x, y] = dark
    return out

def half(im):
    """Half size, keeping crisp colours (the most common opaque colour of each 2 x 2 block)."""
    out = Image.new('RGBA', (im.width // 2, im.height // 2)); p = im.load()
    for y in range(out.height):
        for x in range(out.width):
            cs = [p[x * 2 + i, y * 2 + j] for i in (0, 1) for j in (0, 1)]
            op = [c for c in cs if c[3] > 0]
            if len(op) >= 2: out.putpixel((x, y), max(op, key=op.count))
    return out

# =====================================================================================================
# karts, seen from behind. Each frame is two layers: UNDER (shadow, front wheels, anything beyond the driver)
# and OVER (rear wheels, body, seat back). The game draws under -> driver -> over.
# =====================================================================================================
KW, KH = 64, 48
TYRE = ('#6A4E6C', '#4E3752', '#8C708E')
TREAD = '#4A3350'

class Pen:
    """Coordinates on the 64 x 48 kart grid, scaled by s; parts at depth d (0 rear .. 1 front) slide sideways by
    the yaw t (negative = turning left) so the kart looks turned."""
    def __init__(self, s=1.0, t=0.0): self.s, self.t = s, t
    def X(self, x, d=0): return x * self.s + self.t * 5 * d * self.s
    def ell(self, cx, cy, rx, ry, d=0): return ell(self.X(cx, d), cy * self.s, rx * self.s, ry * self.s)
    def box(self, x0, y0, x1, y1, d=0): return box(self.X(x0, d), y0 * self.s, self.X(x1, d), y1 * self.s)
    def rbox(self, x0, y0, x1, y1, r=1, d=0): return rbox(self.X(x0, d), y0 * self.s, self.X(x1, d), y1 * self.s, max(1, round(r * self.s)))
    def poly(self, pts, d=0): return poly([(self.X(x, d), y * self.s) for x, y in pts])
    def heart(self, cx, cy, r, d=0): return heart(self.X(cx, d), cy * self.s, r * self.s)
    def line(self, x0, y0, x1, y1, w, d=0, d1=None):
        return thick_line(self.X(x0, d), y0 * self.s, self.X(x1, d if d1 is None else d1), y1 * self.s, max(1, w * self.s))
    def pheart(self, cx, cy, outlined=True, d=0):
        """A hand-drawn little heart (7 x 6 with its outline, 5 x 4 bare) centred on (cx, cy)."""
        rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] if outlined and self.s > .7 else                ['XX.XX', 'XXXXX', '.XXX.', '..X..'] if self.s > .7 else ['X.X', '.X.']
        x0, y0 = round(self.X(cx, d) - len(rows[0]) / 2), round(cy * self.s - len(rows) / 2)
        return {(x0 + i, y0 + j) for j, r in enumerate(rows) for i, c in enumerate(r) if c == 'X'}
    def pt(self, x, y, d=0): return (math.floor(self.X(x, d)), math.floor(y * self.s))
    def flank(self): return round(-self.t * 3.5 * self.s) if self.t else 0

def tyres(u, o, P, rear=(5, 33, 17, 46), front=(9, 26, 17, 33)):
    # front wheels (beyond the body), steered with the yaw
    for side in (0, 1):
        x0, y0, x1, y1 = front if side == 0 else (64 - front[2], front[1], 64 - front[0], front[3])
        u.part(P.rbox(x0, y0, x1, y1, 1, d=1), *TYRE, rim=2)
    # rear wheels: tread from behind, the outer face shows on the side we see when turned
    fx = P.flank()
    for side in (0, 1):
        x0, y0, x1, y1 = rear if side == 0 else (64 - rear[2], rear[1], 64 - rear[0], rear[3])
        m = P.rbox(x0, y0, x1, y1, 2)
        if fx and ((fx > 0) == (side == 1)):
            sm = shift(m, fx); o.part(sm, TYRE[1], None, None)
            cx = (min(x for x, _ in sm) + max(x for x, _ in sm)) / 2 + fx / 2
            o.part(ell(cx + .5, (min(y for _, y in sm) + max(y for _, y in sm)) / 2 + .5, 2.2 * P.s, 3.6 * P.s), PINKL, None, None)
        o.part(m, *TYRE, rim=2)
        ys = sorted({y for _, y in m}); xs = sorted({x for x, _ in m})
        for y in ys[2:-2]:
            if (y - ys[0]) % 3 == 1:
                o.dots([(x, y) for x in xs[2:-2] if (x, y) in m], TREAD)

def shadow(u, P): u.fill(P.ell(32, 45.6, 29, 2.6), SHADOW)

def body(o, P, mask, base, shade, hi, side):
    """The body with its flank showing when turned."""
    fx = P.flank()
    if fx and side: o.part(shift(mask, fx), side, mix(side, INK, .15), None)
    o.part(mask, base, shade, hi)

# ---------- the four karts ----------
def strawberry(P):
    u, o = Art(round(KW * P.s), round(KH * P.s)), Art(round(KW * P.s), round(KH * P.s))
    shadow(u, P); tyres(u, o, P)
    u.part(P.ell(32, 25, 19, 4, d=1), '#F7889F', '#E0667F', None)                       # the hood beyond the seat
    for x in (20, 26, 32, 38, 44):                                                       # its leafy calyx
        u.part(P.poly([(x - 4, 24), (x + 4, 24), (x, 19)], d=1), '#8ED07A', '#5FAE5E', None)
    # seat back
    o.part(P.rbox(20, 18, 44, 29, 3, d=.35), '#FFF6EE', '#EADFD5', '#FFFFFF')
    o.part(P.heart(32, 22.5, 2.6, d=.35), '#F7B9CB', None, None, line=False)
    B = P.rbox(6, 27, 58, 43, 5) | P.ell(32, 29, 25, 4.5)
    body(o, P, B, '#F7889F', '#E0667F', '#FFC4D1', '#D9607A')
    for j, y in enumerate(range(31, 42, 4)):                                             # seeds
        for x in range(9 + (j % 2) * 4, 56, 8):
            a, b = P.pt(x, y), P.pt(x, y + 1)
            if a in o.px and o.px[a] != K and b in B: o.dots([a], '#FFF1B8'); o.dots([b] if b != a else [], '#F2C46B')
    # the leafy collar where the body meets the seat
    L = P.box(8, 25, 57, 28)
    for x in range(9, 57, 6): L |= P.poly([(x - 4, 27), (x + 4, 27), (x, 32)])
    o.part(L, '#8ED07A', '#5FAE5E', '#C2EBA8', rim=1)
    o.part(P.pheart(13, 36), '#FFFBF6', None, None)                                   # heart tail lights
    o.part(P.pheart(51, 36), '#FFFBF6', None, None)
    o.part(P.rbox(26, 36, 38, 42, 1), '#FFFBF6', '#EADFD5', None)                        # a little plate
    o.part(P.heart(32, 38.6, 1.8), '#E98AA8', None, None, line=False)
    return u, o, 18

def cupcake(P):
    u, o = Art(round(KW * P.s), round(KH * P.s)), Art(round(KW * P.s), round(KH * P.s))
    shadow(u, P); tyres(u, o, P)
    u.part(P.ell(32, 24, 18, 4, d=1), '#FFD6E2', '#F4A9C0', None)
    # cherry on a curly stalk, at the back like an antenna
    o.part(P.line(49, 27, 53, 18, 1.6) | P.line(53, 18, 51, 11, 1.6), '#8E5F3E', None, None, line=False)
    o.part(P.ell(51.5, 9, 4, 3.8), '#F0566E', '#C93D55', '#FF9AA8')
    # whipped cream seat
    o.part(P.ell(32, 23, 12, 5.5, d=.35) | P.ell(32, 19.5, 7, 3.5, d=.35), '#FFF6EE', '#EADFD5', '#FFFFFF')
    W = P.poly([(8, 30), (56, 30), (51, 44), (13, 44)])
    body(o, P, W, '#9FD3F0', '#7FBCE0', '#D2ECFA', '#6FA9CF')
    xs = sorted({x for x, _ in W})
    for (x, y) in W:                                                                    # wrapper pleats
        if o.px.get((x, y)) not in (K, None) and (x - xs[0]) % max(2, round(4 * P.s)) == 0 and y > min(yy for _, yy in W) + 1:
            o.px[(x, y)] = '#7FBCE0'
    F = P.ell(32, 28, 26, 4.5)
    for i, x in enumerate((10, 19, 28, 37, 46, 54)): F |= P.ell(x, 31 + (i % 2) * 1.2, 4.6, 3.6 + (i % 2) * 1.2)
    o.part(F, '#FFD6E2', '#F4A9C0', '#FFF4F8')
    spr = [((14, 29), '#9ED9BE'), ((22, 27), '#FFD86A'), ((30, 30), '#CBB4EE'), ((38, 27), '#9ED9BE'), ((45, 30), '#F06C9B'),
           ((52, 28), '#FFD86A'), ((18, 32), '#F06C9B'), ((41, 33), '#CBB4EE')]
    for (x, y), c in spr:
        a, b = P.pt(x, y), P.pt(x + 1, y)
        if o.px.get(a) not in (K, None): o.dots({a, b}, c)
    o.part(P.ell(17, 38, 2.6, 2.6), '#FFE6A1', '#F2C46B', None)                           # candy tail lights
    o.part(P.ell(47, 38, 2.6, 2.6), '#C3E8D2', '#9CCFB4', None)
    return u, o, 18

def swan(P):
    u, o = Art(round(KW * P.s), round(KH * P.s)), Art(round(KW * P.s), round(KH * P.s))
    shadow(u, P); tyres(u, o, P)
    W_, WS, WH = '#FBF8FF', '#D9CFEE', '#FFFFFF'
    # the neck curves up beyond the driver, the head turned in profile with a tiny crown
    u.part(P.line(34, 27, 44, 19, 5, d=1) | P.line(44, 19, 48, 12, 4.4, d=1, d1=1), W_, WS, None)
    u.part(P.ell(48.5, 8.5, 4.6, 4, d=1), W_, WS, WH)
    u.part(P.poly([(52, 7), (57, 9), (52, 10.5)], d=1), '#FFB36B', '#F08A4B', None)
    u.dots([P.pt(50, 7, 1)], K)
    u.part(P.poly([(45, 5.5), (45, 2), (46.6, 3.6), (48, 1.5), (49.4, 3.6), (51, 2), (51, 5.5)], d=1), '#FFD86A', '#F2B740', None)
    # wings raised like a heart around the seat: a broad wing with scalloped feather tips, layered
    for side in (0, 1):
        fl = (lambda x: x) if side == 0 else (lambda x: 64 - x)
        outer = [(19, 37), (8, 37), (3.5, 31), (2, 23), (3, 15), (6, 8), (9.5, 12), (13, 18), (17, 25), (20.5, 31)]
        wing = P.poly([(fl(x), y) for x, y in outer])
        for (x, y) in ((3.2, 30), (2.6, 24), (3.4, 18), (5.6, 11.5)):
            wing |= P.ell(fl(x), y, 2.6, 2.8)
        o.part(wing, W_, WS, WH, rim=2)
        for k, pts in enumerate(([(8, 33), (6.5, 27), (6.5, 21), (8, 15)], [(12.5, 33), (10.5, 27), (10.5, 22)])):
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                o.dots([p for p in P.line(fl(x0), y0, fl(x1), y1, 1) if o.px.get(p) not in (K, None)], WS)
    # the tail fan is the seat back, tied with a pink bow
    for (cx, cy, rx, ry) in ((26.5, 27, 5, 7), (37.5, 27, 5, 7), (32, 25, 5.2, 8)):
        o.part(P.ell(cx, cy, rx, ry, d=.35), W_, WS, WH, rim=2)
    B = P.rbox(9, 30, 55, 43, 5) | P.ell(32, 31, 22, 4)
    body(o, P, B, W_, WS, WH, '#CFC3E8')
    for y in (36, 39):                                                                   # feather scallops
        for x in range(13, 52, 5):
            a, b, c = P.pt(x, y), P.pt(x + 1, y + 1), P.pt(x + 2, y + 1)
            if all(o.px.get(p) not in (K, None) for p in (a, b, c)): o.dots([a, b, c], WS)
    o.part(P.ell(27.5, 31, 3.8, 2.6) | P.ell(36.5, 31, 3.8, 2.6), '#F7B9CB', '#E98AA8', '#FFE3EC')
    o.part(P.box(30.5, 29.5, 33.5, 32.5), '#E98AA8', None, None)
    o.part(P.line(30, 33, 28, 37, 2) | P.line(34, 33, 36, 37, 2), '#E98AA8', None, None)
    o.part(P.pheart(14, 38), '#F7B9CB', None, None)
    o.part(P.pheart(50, 38), '#F7B9CB', None, None)
    return u, o, 21

def teacup(P):
    u, o = Art(round(KW * P.s), round(KH * P.s)), Art(round(KW * P.s), round(KH * P.s))
    shadow(u, P); tyres(u, o, P, rear=(6, 36, 17, 46), front=(12, 35, 19, 41))
    # the far rim and the inside of the cup
    u.part(P.ell(32, 22, 21, 5.4, d=.3), '#FFF6EE', None, None)
    u.part(P.ell(32, 22.6, 18.5, 3.6, d=.3), '#EBD9E4', None, None, line=False)
    u.part({p for p in P.ell(32, 22.6, 18.5, 3.6, d=.3) if p[1] <= 21 * P.s}, '#DCC6D6', None, None, line=False)
    # saucer, cup, handle
    S = P.ell(32, 40, 30, 4.6)
    o.part(S, '#FFF6EE', '#EADFD5', '#FFFFFF')
    C = {p for p in P.ell(32, 22, 21, 5.4) if p[1] >= 22 * P.s} | {p for p in P.ell(32, 22, 21, 19) if p[1] >= 22 * P.s and p[1] <= 40 * P.s}
    hd = P.ell(54, 30, 6.5, 6) - P.ell(54, 30, 3, 2.6)
    o.part({p for p in hd if p[0] >= 50 * P.s}, '#FFF6EE', '#EADFD5', None)
    body(o, P, C, '#FFF6EE', '#EADFD5', '#FFFFFF', None)
    top = min(y for _, y in C)
    for (x, y) in C:                                                                    # gold rim, pink band
        if o.px.get((x, y)) == K: continue
        if (x, y - 1) not in C or (x, y - 2) not in C: o.px[(x, y)] = '#FFD86A'
        elif round(27 * P.s) <= y <= round(29 * P.s): o.px[(x, y)] = '#F7B9CB' if y < round(29 * P.s) else '#E98AA8'
    for (x, y) in ((22, 33), (32, 35), (42, 33)):
        o.part(P.pheart(x, y, False), '#F49AB8', None, None, line=False)
    o.part({p for p in S if p[1] >= 41 * P.s}, '#FFF6EE', '#EADFD5', None)          # saucer's near rim
    o.dots([p for p in S if p[1] == round(42 * P.s) and o.px.get(p) != K], '#F7B9CB')
    # a tea bag tag hanging over the rim
    o.part(P.box(15, 22, 16, 28), K, None, None, line=False)
    o.part(P.pheart(15.5, 30.5), '#E98AA8', None, None)
    return u, o, 22

KARTS = [('strawberry', 'Strawberry convertible', strawberry), ('cupcake', 'Cupcake buggy', cupcake),
         ('swan', 'Swan car', swan), ('teacup', 'Teacup car', teacup)]
import boy as _boy, sys as _sys
KARTS += _boy.karts(_sys.modules[__name__])   # the boy karts (decision 94), on the same sheet so races can mix them

def roll(im, r):
    """Tilt a frame (drift lean): each column slides down by r * (x - centre) / centre."""
    out = Image.new('RGBA', im.size); c = im.width / 2
    for x in range(im.width):
        dy = round(r * (x + .5 - c) / c)
        col = im.crop((x, 0, x + 1, im.height)); out.alpha_composite(col, (x, dy))
    return out

def shear(im, t, amount):
    """Lean a turned frame: the higher a row, the further it slides toward the turn."""
    if not t: return im
    out = Image.new('RGBA', im.size)
    for y in range(im.height):
        dx = round((1 if t > 0 else -1) * amount * (1 - y / im.height) ** 1.2)
        out.alpha_composite(im.crop((0, y, im.width, y + 1)), (dx, y)) if dx >= 0 else out.paste(im.crop((-dx, y, im.width, y + 1)), (0, y))
    return out

def sparks(o, P, side):
    """Little heart sparks and cream puffs out from the rear wheels while drifting."""
    for (x, y, c) in ((4, 40, '#F06C9B'), (60, 40, '#FFD86A'), (3, 32, '#FFD86A'), (61, 31, '#F06C9B')):
        o.part(P.pheart(x, y), c, None, None)
    for (x, y) in ((9, 29), (55, 28), (1, 45), (63, 46)):
        o.dots([(x + dx, y + dy) for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1))], '#FFFFFF')
    for (x, y) in ((11, 46.5), (53, 46.5)):
        o.part(P.ell(x, y, 4, 2.2) | P.ell(x + 3, y - .8, 2.6, 2), '#FFFBF6', '#EADFD5', None)

FRAMES = [('straight', 0, 0), ('left', -1, 0), ('right', 1, 0), ('drift_left', -1.4, 1), ('drift_right', 1.4, 1)]
def kart_frames(fn, s=1.0, frames=FRAMES):
    out = []
    for name, t, drift in frames:
        P = Pen(s, t); u, o, seat = fn(P)
        if drift: (_boy.sparks if fn.__module__ == 'boy' else sparks)(o, P, -1 if t < 0 else 1)
        ui, oi = u.image(), o.image()
        sh = (2 if not drift else 3) * s
        ui, oi = shear(ui, t, sh), shear(oi, t, sh)
        dx = round(t * 5 * .35 * s + t * sh * .55)
        anchor = (round((32 - DRIVER_W / 2) * s) + dx, round((seat + 3 - 25) * s))
        out.append((name, ui, oi, anchor))
    return out

def compose(frame, driver):
    name, ui, oi, (ax, ay) = frame
    im = ui.copy()
    tmp = Image.new('RGBA', im.size); tmp.paste(driver, (ax, ay), driver)
    im.alpha_composite(tmp); im.alpha_composite(oi)
    return im

def make_karts(avs):
    big = {k: kart_frames(fn) for k, _, fn in KARTS}
    small = {k: kart_frames(fn, .5, FRAMES[:3]) for k, _, fn in KARTS}
    SW, SH = KW // 2, KH // 2
    n = len(KARTS)
    sheet_im = Image.new('RGBA', (KW * 5, KH * 2 * n + SH * 2 * n))
    meta = {'image': 'rally_karts.png', 'art_px': 'drawn at 2 screen px per art px',
            'draw_order': 'under layer, then the driver (back of the avatar), then the over layer',
            'driver': {'size': [DRIVER_W, DRIVER_H], 'from': 'the avatar 34 x 50 grid, rows 0-29, seen from behind (back_of_head in gen_rally_art.py); small karts use it at half size (17 x 15)'},
            'big': {'cell': [KW, KH], 'frames': [f[0] for f in FRAMES], 'karts': {}},
            'small': {'cell': [SW, SH], 'frames': [f[0] for f in FRAMES[:3]], 'karts': {}}}
    for i, (k, title, _) in enumerate(KARTS):
        rec = {'title': title, 'under_row_y': KH * 2 * i, 'over_row_y': KH * (2 * i + 1), 'driver_anchor': {}}
        for j, (name, ui, oi, anc) in enumerate(big[k]):
            sheet_im.alpha_composite(ui, (j * KW, KH * 2 * i)); sheet_im.alpha_composite(oi, (j * KW, KH * (2 * i + 1)))
            rec['driver_anchor'][name] = list(anc)
        meta['big']['karts'][k] = rec
        y0 = KH * 2 * n
        rec = {'title': title, 'under_row_y': y0 + SH * 2 * i, 'over_row_y': y0 + SH * (2 * i + 1), 'driver_anchor': {}}
        for j, (name, ui, oi, anc) in enumerate(small[k]):
            sheet_im.alpha_composite(ui, (j * SW, y0 + SH * 2 * i)); sheet_im.alpha_composite(oi, (j * SW, y0 + SH * (2 * i + 1)))
            rec['driver_anchor'][name] = list(anc)
        meta['small']['karts'][k] = rec
    meta['note'] = ('Each row holds one layer; columns are the frames in order, x = column * cell width. driver_anchor is '
                    'where the top-left of the driver sprite goes inside the cell (it may be negative: the hair pokes above the cell). '
                    'Drift frames are tilted and carry heart sparks; mirror nothing, both sides are drawn.')
    sheet_im.save(os.path.join(PUB, 'rally_karts.png'))
    json.dump(meta, open(os.path.join(HERE, 'rally_karts.json'), 'w'), indent=1)
    return big, small

def kart_preview(big, small, avs):
    drv = back_of_head(avs['You']); drv_s = half(drv)
    cols = 5; pad = 10
    n = len(KARTS)
    W = cols * (KW + pad) + pad
    im = Image.new('RGBA', (W, n * (KH + 14) + 50 + (n // 4 - 1) * 40), hx('#FCEFF3'))
    for i, (k, _, _) in enumerate(KARTS):
        for j, fr in enumerate(big[k]):
            im.alpha_composite(compose(fr, drv), (pad + j * (KW + pad), 10 + i * (KH + 14)))
    y = 10 + n * (KH + 14)
    for i, (k, _, _) in enumerate(KARTS):
        for j, fr in enumerate(small[k]):
            im.alpha_composite(compose(fr, drv_s), (pad + (i % 4) * 3 * (KW // 2 + 4) + j * (KW // 2 + 4), y + (i // 4) * 40))
    up(im, 4).save(os.path.join(DES, 'rally_sheet_karts.png'))
    return im

# =====================================================================================================
# props sheets
# =====================================================================================================
from props import PROPS

def pack(items, max_w=512, gap=2):
    """Shelf-pack sprites left to right; returns the sheet and {name: [x, y, w, h]}."""
    x = y = row_h = 0; rects = {}
    for name, im in items:
        if x + im.width > max_w: x, y, row_h = 0, y + row_h + gap, 0
        rects[name] = [x, y, im.width, im.height]; x += im.width + gap; row_h = max(row_h, im.height)
    out = Image.new('RGBA', (max_w, y + row_h))
    for name, im in items: out.alpha_composite(im, tuple(rects[name][:2]))
    return out, rects

PREVIEW_BG = {'starry': '#2E3A6B', 'rainbow': '#E9E0FA', 'macaron': '#FFF1DC', 'sakura': '#E9F5E4'}
PREVIEW_BG_BOY = {'starry': '#1A2350', 'rainbow': '#3B3474', 'macaron': '#D3E7F7', 'sakura': '#D3E7F7'}
def make_props():
    meta, sprites = {}, {}
    for tr, lst in PROPS.items():
        items = [(n, fn()) for n, fn, _ in lst]
        im, rects = pack(items)
        im.save(os.path.join(PUB, f'rally_props_{tr}.png'))
        meta[tr] = {'image': f'rally_props_{tr}.png', 'sprites': {n: {'rect': rects[n], 'kind': k} for n, _, k in lst}}
        sprites[tr] = dict(items)
        prev = Image.new('RGBA', (im.width + 8, im.height + 8), hx(PREVIEW_BG[tr]))
        prev.alpha_composite(im, (4, 4)); up(prev, 3).save(os.path.join(DES, f'rally_sheet_props_{tr}.png'))
    for tr, lst in _boy.BOY_PROPS.items():                       # the boy theme's roadside (decision 94)
        items = [(n, fn()) for n, fn, _ in lst]
        im, rects = pack(items)
        im.save(os.path.join(PUB, f'rally_props_{tr}_boy.png'))
        meta[f'{tr}_boy'] = {'image': f'rally_props_{tr}_boy.png', 'sprites': {n: {'rect': rects[n], 'kind': k} for n, _, k in lst}}
        sprites[f'{tr}_boy'] = dict(items)
        prev = Image.new('RGBA', (im.width + 8, im.height + 8), hx(PREVIEW_BG_BOY[tr]))
        prev.alpha_composite(im, (4, 4)); up(prev, 3).save(os.path.join(DES, f'rally_sheet_props_{tr}_boy.png'))
    meta['_note'] = ('rect = [x, y, w, h] in art px; every sprite is anchored at its bottom centre. side: stands beside the road. '
                     'overhead: spans the road, scale its width to about 1.25 x the road width at that distance. '
                     'float: drifts in the air above the roadside.')
    json.dump(meta, open(os.path.join(HERE, 'rally_props.json'), 'w'), indent=1)
    return sprites

# =====================================================================================================
# items, skies, road colours
# =====================================================================================================
from items import items_list
from sky import SKIES

def make_items():
    items = items_list()
    im, rects = pack(items, 400)
    im.save(os.path.join(PUB, 'rally_items.png'))
    meta = {'image': 'rally_items.png', 'sprites': {n: rects[n] for n, _ in items},
            'animations': {'box': ['box_0', 'box_1'], 'sparkle': [f'sparkle_{k}' for k in range(4)], 'boost_puff': ['boost_puff_0', 'boost_puff_1'],
                           'countdown': ['count_3', 'count_2', 'count_1', 'count_go']},
            '_note': ('rect = [x, y, w, h] in art px. box_*: the floating item box on the road (its shadow is inside the sprite, '
                      'anchor bottom centre). *_icon / heart_boost: 24 x 24 item-slot icons. bubble_shield: drawn centred over a '
                      'kart while shielded. bow_on_road: the dropped bow (anchor bottom centre). speed_line_*: white streaks drawn '
                      'radiating from the screen centre while boosting. finish_gate: overhead, like the props.')}
    json.dump(meta, open(os.path.join(HERE, 'rally_items.json'), 'w'), indent=1)
    prev = Image.new('RGBA', (im.width + 8, im.height + 8), hx('#B9A7CF')); prev.alpha_composite(im, (4, 4))
    up(prev, 3).save(os.path.join(DES, 'rally_sheet_items.png'))
    # the boy sheet (decision 94): the same names and sizes, so the game only swaps the image
    bitems = _boy.items_list(items)
    bim, brects = pack(bitems, 400)
    assert brects == rects, 'the boy item sheet must pack to the same rects'
    bim.save(os.path.join(PUB, 'rally_items_boy.png'))
    prev = Image.new('RGBA', (bim.width + 8, bim.height + 8), hx('#A9B8CC')); prev.alpha_composite(bim, (4, 4))
    up(prev, 3).save(os.path.join(DES, 'rally_sheet_items_boy.png'))
    return dict(items)

def make_skies():
    out = {}
    for tr, fn in SKIES.items():
        im = fn(); im.save(os.path.join(PUB, f'rally_sky_{tr}.png')); out[tr] = im
    prev = Image.new('RGBA', (600, 200 * 4 + 12), hx(CREAM))
    for i, tr in enumerate(TRACKS): prev.alpha_composite(out[tr], (0, i * 204))
    up(prev, 2).save(os.path.join(DES, 'rally_sheet_skies.png'))
    for tr, fn in _boy.BOY_SKIES.items():
        im = fn(); im.save(os.path.join(PUB, f'rally_sky_{tr}_boy.png')); out[f'{tr}_boy'] = im
    prev = Image.new('RGBA', (600, 200 * 4 + 12), hx(CREAM))
    for i, tr in enumerate(TRACKS): prev.alpha_composite(out[f'{tr}_boy'], (0, i * 204))
    up(prev, 2).save(os.path.join(DES, 'rally_sheet_skies_boy.png'))
    return out

# the road, as the pseudo-3D renderer paints it: each road segment alternates between colour a and b (every
# `stripe` segments) for road, rumble and ground; the rumble cycles through its list; lane marks every other stripe.
TRACK_SPEC = {
    'sakura': {'title': 'Sakura Boulevard', 'sky': 'rally_sky_sakura.png', 'props': 'rally_props_sakura.png',
               'road': ['#DCCFE3', '#D5C7DD'], 'rumble': ['#F7B9CB', '#FFFBF6'], 'lane': '#FFFBF6',
               'ground': ['#C3E8B5', '#B7E0A8'], 'ground_dots': '#F7B9CB',
               'roadside': ['cherry_tree', 'cherry_tree_small', 'heart_lamp', 'blossom_bush', 'sign_left', 'sign_right', 'gate']},
    'macaron': {'title': 'Macaron Coast', 'sky': 'rally_sky_macaron.png', 'props': 'rally_props_macaron.png',
                'road': ['#E2D5DA', '#DACCD2'], 'rumble': ['#F7B9CB', '#C3E8D2', '#FFE6A1', '#CBB4EE'], 'lane': '#FFFBF6',
                'ground': ['#FFEBCB', '#FCE2BC'], 'ground_dots': '#FFFBF6',
                'roadside': ['palm', 'beach_hut', 'parasol', 'lighthouse', 'macaron_tower', 'sign_left', 'sign_right']},
    'rainbow': {'title': 'Rainbow Bridge', 'sky': 'rally_sky_rainbow.png', 'props': 'rally_props_rainbow.png',
                'road': ['#F7B9CB', '#FFC9A8', '#FFE6A1', '#C3E8D2', '#BFDDF5', '#CBB4EE'], 'road_cycles': True,
                'rumble': ['#FFFFFF', '#F7B9CB'], 'lane': '#FFFFFF', 'ground': ['#E4D7F6', '#DCCEF2'], 'ground_dots': '#FFFFFF',
                'roadside': ['rainbow_arch', 'cloud', 'heart_balloons', 'star_post', 'sign_left', 'sign_right', 'rainbow_gate']},
    'starry': {'title': 'Starry Skyway', 'sky': 'rally_sky_starry.png', 'props': 'rally_props_starry.png',
               'road': ['#4B4F88', '#454980'], 'rumble': ['#FFE6A1', '#9A89C8'], 'lane': '#FFF1B8',
               'ground': ['#3E3672', '#393069'], 'ground_dots': '#FFF1B8',
               'roadside': ['lantern_post', 'moon_lamp', 'fairy_tree', 'star_post', 'sky_lantern', 'sign_left', 'sign_right']},
}
def make_tracks():
    spec = {'_note': ('Colours per track for the pseudo-3D road. road / ground / rumble swap colour every `stripe` road '
                      'segments (rumble cycles its whole list; on Rainbow Bridge the road itself cycles the rainbow). '
                      'Road half-width at the camera = 1.0; rumble = 0.12 of it outside the road edge; lane marks are '
                      '0.035 wide at +-1/3, drawn on every other stripe. ground_dots: little flecks scattered on the ground. '
                      'The sky image sits with its bottom edge on the horizon and scrolls sideways with the curve.'),
            'stripe': 3, 'segment_length': 200, 'rumble_width': .12, 'lane_width': .035, 'lanes': [-1 / 3, 1 / 3], **TRACK_SPEC}
    for tr, b in _boy.BOY_TRACKS.items():
        spec[f'{tr}_boy'] = {**b, 'sky': f'rally_sky_{tr}_boy.png', 'props': f'rally_props_{tr}_boy.png', 'roadside': [n for n, _, _ in _boy.BOY_PROPS[tr]]}
    json.dump(spec, open(os.path.join(HERE, 'rally_tracks.json'), 'w'), indent=1)
    return spec

if __name__ == '__main__':
    avs = load_avatars()
    big, small = make_karts(avs)
    kart_preview(big, small, avs)
    print('karts ok')
    make_props(); print('props ok')
    make_items(); print('items ok')
    make_skies(); print('skies ok')
    make_tracks(); print('tracks ok')
