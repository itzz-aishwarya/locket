"""Shared helpers for Petal Dash's art (gen_dash_art.py) and its mockups (gen_dash_mocks.py).

The style follows games/shove: every part is a mask with a 1-px dark outline (#3A2230), a highlight just inside its
top-left edge and a shade band on its bottom-right (light from the top left); flat pastel fills, no noise or dither.
Also here: the app palette, a 5 x 7 pixel font, the default avatar (design/v2/avatars.json) and the app's UI pieces
(cream panels with the 2-art-px ink ring with notched corners and a chunky shadow = 4 screen px at the game's 2x)."""
import json, math, os, re
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PUBLIC = os.path.join(ROOT, 'public', 'assets')
MOCKS = os.path.join(ROOT, 'design', 'v2', 'assets')

K = '#3A2230'                     # sprite outline
INK, INK2, CREAM = '#5A3A57', '#765473', '#FFFBF6'
PINK, PINKD, PINKL = '#F7B9CB', '#E98AA8', '#FCDCE6'
LILAC, MINT, BUTTER, SKY = '#CBB4EE', '#C3E8D2', '#FFE6A1', '#C7E3F7'
WHITE = '#FFFFFF'
GOLD = ('#FFD86A', '#F2B740', '#FFF1B8', '#C98A2E')   # base, shade, highlight, deep
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))


def hx(h, a=255):
    if isinstance(h, tuple): return h if len(h) == 4 else h + (a,)
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
def mix(a, b, t):
    a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def lite(c, t=.45): return mix(c, WHITE, t)
def dark(c, t=.25): return mix(c, INK, t)


# ---------- masks ----------
def ell(cx, cy, rx, ry):
    return {(x, y) for y in range(math.floor(cy - ry) - 1, math.ceil(cy + ry) + 1)
            for x in range(math.floor(cx - rx) - 1, math.ceil(cx + rx) + 1)
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def box(x0, y0, x1, y1): return {(x, y) for y in range(y0, y1) for x in range(x0, x1)}
def rbox(x0, y0, x1, y1, r=1):
    """A box with its corners clipped (r=1: one pixel, r=2: a 3-pixel notch)."""
    m = box(x0, y0, x1, y1)
    for (cx, cy, sx, sy) in ((x0, y0, 1, 1), (x1 - 1, y0, -1, 1), (x0, y1 - 1, 1, -1), (x1 - 1, y1 - 1, -1, -1)):
        for i in range(r):
            for j in range(r - i): m.discard((cx + sx * i, cy + sy * j))
    return m
def poly(pts):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    out = set()
    for y in range(math.floor(min(ys)) - 1, math.ceil(max(ys)) + 1):
        for x in range(math.floor(min(xs)) - 1, math.ceil(max(xs)) + 1):
            px_, py_, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py_) != (y2 > py_) and px_ < (x2 - x1) * (py_ - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def heart(cx, cy, s):
    """A heart about 2s+3 wide centred on (cx, cy)."""
    out = set()
    for y in range(-s - 1, s + 2):
        for x in range(-s - 2, s + 3):
            u, v = (x + .5) / s * 1.15, -(y + .5) / s * 1.15 + .25
            if (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0: out.add((cx + x, cy + y))
    return out
def shift(m, dx, dy): return {(x + dx, y + dy) for (x, y) in m}
def flipx(m, w): return {(w - 1 - x, y) for (x, y) in m}
def edge(m): return {(x, y) for (x, y) in m if any((x + dx, y + dy) not in m for dx, dy in N4)}
def grow(m, r=1): return {(x + dx, y + dy) for (x, y) in m for dx in range(-r, r + 1) for dy in range(-r, r + 1) if abs(dx) + abs(dy) <= r}
def star(cx, cy, r, ri=None, n=5, rot=-90):
    ri = ri or r * .48
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n); rr = r if i % 2 == 0 else ri
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return poly(pts)


class Art:
    """A sprite built from parts painted back to front. image() crops nothing: pixels outside (w, h) are dropped."""
    def __init__(self, w, h): self.w, self.h, self.px, self.solid = w, h, {}, set()

    def part(self, mask, base, shade=None, hi=None, line=True, band=1, fill=None, line_col=None):
        if not mask: return
        xs = [x for x, _ in mask]; ys = [y for _, y in mask]
        x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
        o = edge(mask) if line else set()
        for (x, y) in mask:
            u, v = (x + .5 - x0) / (x1 - x0), (y + .5 - y0) / (y1 - y0)
            c = fill(x, y) if fill else base
            k = 1 if line else 0
            if shade and any((x + k + d, y) not in mask for d in range(1, band + 1)) or shade and any((x, y + k + d) not in mask for d in range(1, band + 1)):
                c = shade
            elif hi and (((x - k - 1, y) not in mask and v < .65) or ((x, y - k - 1) not in mask and u < .7)):
                c = hi
            self.px[(x, y)] = c
        for p in o: self.px[p] = line_col or K
        self.solid |= mask

    def dots(self, pts, c):
        for p in pts: self.px[p] = c

    def image(self, shadow=False):
        im = Image.new('RGBA', (self.w, self.h))
        for (x, y), c in self.px.items():
            if 0 <= x < self.w and 0 <= y < self.h: im.putpixel((x, y), hx(c))
        return im


def put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        c = hx(c) if isinstance(c, str) else c
        if len(c) == 4 and c[3] < 255:
            b = im.getpixel((x, y)); a = c[3] / 255
            if b[3] == 0: im.putpixel((x, y), c); return
            c = tuple(round(b[i] * (1 - a) + c[i] * a) for i in range(3)) + (255,)
        im.putpixel((x, y), c)
def fill(im, mask, c, dx=0, dy=0):
    for (x, y) in mask: put(im, x + dx, y + dy, c)
def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1): put(im, x, y, c)


# ---------- the default avatar ----------
def avatar(who='You'):
    a = json.loads(json.load(open(os.path.join(ROOT, 'design', 'v2', 'avatars.json'), encoding='utf-8')))
    im = Image.new('RGBA', (34, 50))
    for f, d in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', a[who]):
        for x, y, w in re.findall(r'M(\d+) (\d+)h(\d+)', d):
            for i in range(int(w)): im.putpixel((int(x) + i, int(y)), hx(f))
    return im


# ---------- a 5 x 7 pixel font ----------
GLYPHS = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'C': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    'D': ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    'G': ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
    'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'I': ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    'J': ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
    'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    'N': ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
    'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
    'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'V': ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    'W': ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
    'X': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    'Z': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
    '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
    '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
    '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    ':': ['.', '#', '#', '.', '#', '#', '.'],
    '.': ['.', '.', '.', '.', '.', '#', '#'],
    '!': ['#', '#', '#', '#', '#', '.', '#'],
    '-': ['...', '...', '...', '###', '...', '...', '...'],
    '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
    'x': ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
    "'": ['#', '#', '.', '.', '.', '.', '.'],
    ' ': ['..', '..', '..', '..', '..', '..', '..'],
}
def text_mask(s, x=0, y=0, bold=False, gap=1):
    m, cx = set(), x
    for ch in s:
        g = GLYPHS.get(ch, GLYPHS.get(ch.upper(), GLYPHS['?']))
        for j, row in enumerate(g):
            for i, c in enumerate(row):
                if c == '#':
                    m.add((cx + i, y + j))
                    if bold: m.add((cx + i + 1, y + j))
        cx += len(g[0]) + gap + (1 if bold else 0)
    return m
def text_w(s, bold=False, gap=1):
    return sum(len(GLYPHS.get(ch, GLYPHS.get(ch.upper(), GLYPHS['?']))[0]) + gap + (1 if bold else 0) for ch in s) - gap
def text(im, s, x, y, c=INK, bold=False, outline=None, shadow=None):
    m = text_mask(s, x, y, bold)
    if shadow: fill(im, shift(m, 0, 1) - m, shadow)
    if outline: fill(im, grow(m, 1) - m, outline)
    if shadow and outline: fill(im, shift(grow(m, 1), 0, 1) - grow(m, 1), shadow)
    fill(im, m, c)


# ---------- the app's UI pieces (in art px; the game shows them at 2x) ----------
def ring_box(x0, y0, x1, y1, r=2):
    """The app's ring: r px of ink outside the box on each side, with notched (unfilled) corners."""
    return (box(x0 - r, y0, x1 + r, y1) | box(x0, y0 - r, x1, y1 + r)) - box(x0, y0, x1, y1)
def panel(im, x0, y0, x1, y1, face=CREAM, base=None, ring=INK, r=2, shadow=2, press=False):
    """A cream panel: ink ring with notched corners, a darker band at the bottom (chunky depth) and a soft shadow."""
    base = base or mix(face, INK, .14)
    if shadow: fill(im, shift(ring_box(x0, y0, x1, y1, r) | box(x0, y0, x1, y1), 0, shadow), (58, 34, 48, 70))
    rect(im, x0, y0, x1, y1, face)
    if not press:
        rect(im, x0, y1 - 2, x1, y1, base)
        rect(im, x0, y0, x1 - 1, y0 + 1, lite(face, .6)) if face != CREAM else rect(im, x0, y0, x1, y0 + 1, WHITE)
    fill(im, ring_box(x0, y0, x1, y1, r), ring)
def icon(im, rows, x, y, pal):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in pal: put(im, x + i, y + j, pal[ch])


def up(im, s=2): return im.resize((im.width * s, im.height * s), Image.NEAREST)
