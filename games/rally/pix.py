"""Shared pixel-art helpers for Sweet Rally, in the app's established style (games/shove/gen_items.py):
every part is a mask filled flat, shaded on its bottom-right, highlighted just inside its top-left edge and
outlined in the sprite ink #3A2230. Light comes from the top left. No noise, no dither.
Also: two bitmap fonts (a 5x7 UI font with lowercase, and a chunky block font for big numbers)."""
import math
from PIL import Image

K = '#3A2230'                                  # outline ink of every sprite
INK, CREAM, PINK, PINKD, PINKL = '#5A3A57', '#FFFBF6', '#F7B9CB', '#E98AA8', '#FCDCE6'
LILAC, MINT, BUTTER, SKY = '#CBB4EE', '#C3E8D2', '#FFE6A1', '#C7E3F7'
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def hx(h, a=255):
    if isinstance(h, tuple): return h if len(h) == 4 else h + (a,)
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)

def mix(a, b, t):
    a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def tones(base, dark=.2, lite=.5, toward=INK):
    """base, shade, highlight of one colour."""
    return base, mix(base, toward, dark), mix(base, '#FFFFFF', lite)


# ---------- masks: sets of (x, y) ----------
def ell(cx, cy, rx, ry):
    out = set()
    for y in range(math.floor(cy - ry) - 1, math.ceil(cy + ry) + 1):
        for x in range(math.floor(cx - rx) - 1, math.ceil(cx + rx) + 1):
            if rx > 0 and ry > 0 and ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1: out.add((x, y))
    return out

def box(x0, y0, x1, y1):
    return {(x, y) for y in range(round(y0), round(y1)) for x in range(round(x0), round(x1))}

def rbox(x0, y0, x1, y1, r=1):
    """A box with its corners nipped (r px)."""
    m = box(x0, y0, x1, y1); x0, y0, x1, y1 = round(x0), round(y0), round(x1), round(y1)
    for i in range(r):
        for j in range(r - i):
            m -= {(x0 + i, y0 + j), (x1 - 1 - i, y0 + j), (x0 + i, y1 - 1 - j), (x1 - 1 - i, y1 - 1 - j)}
    return m

def poly(pts):
    out = set()
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    for y in range(math.floor(min(ys)) - 1, math.ceil(max(ys)) + 1):
        for x in range(math.floor(min(xs)) - 1, math.ceil(max(xs)) + 1):
            px_, py_, ins = x + .5, y + .5, False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                if (y1 > py_) != (y2 > py_) and px_ < (x2 - x1) * (py_ - y1) / (y2 - y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out

def heart(cx, cy, s):
    """A heart about 2s wide, centred near (cx, cy)."""
    out = set()
    for y in range(math.floor(cy - s) - 2, math.ceil(cy + s) + 3):
        for x in range(math.floor(cx - s) - 3, math.ceil(cx + s) + 3):
            u, v = (x + .5 - cx) / s * 1.15, -(y + .5 - cy) / s * 1.15 + .25
            if (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0: out.add((x, y))
    return out

def star(cx, cy, r, ri=None, n=5, rot=-90):
    ri = ri or r * .48
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n); rr = r if i % 2 == 0 else ri
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return poly(pts)

def thick_line(x0, y0, x1, y1, w):
    out = set(); n = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) * 2))
    for i in range(n + 1):
        t = i / n; out |= ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, w / 2)
    return out

def shift(m, dx, dy=0): return {(x + dx, y + dy) for (x, y) in m}
def flipx(m, w): return {(w - 1 - x, y) for (x, y) in m}
def edge(m): return {(x, y) for (x, y) in m if any((x + dx, y + dy) not in m for dx, dy in N4)}
def grow(m, r=1): return {(x + dx, y + dy) for (x, y) in m for dx in range(-r, r + 1) for dy in range(-r, r + 1) if abs(dx) + abs(dy) <= r}


class Art:
    """A drawing: pixel colours by (x, y), drawn part over part."""
    def __init__(self, w, h):
        self.w, self.h, self.px, self.solid = w, h, {}, set()

    def part(self, mask, base, shade=None, hi=None, line=True, rim=3, band=None, lc=K):
        """base colour, shade along its bottom-right inner rim (rim px), a highlight just inside its top-left edge,
        and the ink outline. band=(u, v): also shade the right u / bottom v fraction like gen_items."""
        if not mask: return set()
        xs = [x for x, _ in mask]; ys = [y for _, y in mask]
        x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
        for (x, y) in mask:
            c = base
            if shade:
                if any((x + k, y + k) not in mask or (x + k, y) not in mask or (x, y + k) not in mask for k in range(1, rim + 1)): c = shade
                if band:
                    u, v = (x + .5 - x0) / (x1 - x0), (y + .5 - y0) / (y1 - y0)
                    if u > band[0] or v > band[1]: c = shade
            if hi and (x - 1, y - 1) in mask and ((x - 2, y - 2) not in mask or (x - 2, y) not in mask or (x, y - 2) not in mask) \
                    and (x + 1, y + 1) in mask and (x + 2, y + 2) in mask:
                u, v = (x + .5 - x0) / (x1 - x0), (y + .5 - y0) / (y1 - y0)
                if u < .62 and v < .62: c = hi
            self.px[(x, y)] = c
        if line:
            for p in edge(mask): self.px[p] = lc
        self.solid |= mask
        return mask

    def fill(self, mask, c):
        for p in mask: self.px[p] = c
        self.solid |= mask

    def blend(self, mask, rgba):
        """Mix a translucent colour into what is already drawn (opaque result)."""
        r, g, b, al = rgba; t = al / 255
        for p in mask:
            old = self.px.get(p)
            if old is None: self.px[p] = rgba; continue
            o = hx(old) if isinstance(old, str) else old
            self.px[p] = '#%02x%02x%02x' % tuple(round(o[i] + ((r, g, b)[i] - o[i]) * t) for i in range(3))

    def dots(self, pts, c):
        for p in pts: self.px[p] = c

    def outline(self, mask, lc=K):
        for p in edge(mask): self.px[p] = lc

    def ring(self, mask, lc=K):
        """An outline just outside a mask (for unions of parts drawn without their own lines)."""
        for p in grow(mask) - mask: self.px[p] = lc
        self.solid |= grow(mask)

    def clip(self, mask):
        """Keep only pixels inside mask."""
        self.px = {p: c for p, c in self.px.items() if p in mask}

    def image(self):
        im = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        for (x, y), c in self.px.items():
            if 0 <= x < self.w and 0 <= y < self.h:
                col = hx(c) if isinstance(c, str) else c
                if len(col) == 4 and col[3] < 255:
                    im.alpha_composite(Image.new('RGBA', (1, 1), col), (x, y))
                else: im.putpixel((x, y), col)
        return im


def sheet(cells, cols, cw, ch, pad=0):
    """Lay images out in a grid of cw x ch cells."""
    rows = (len(cells) + cols - 1) // cols
    out = Image.new('RGBA', (cols * cw, rows * ch))
    for i, im in enumerate(cells):
        if im is not None: out.alpha_composite(im, ((i % cols) * cw + (cw - im.width) // 2 * 0, (i // cols) * ch))
    return out

def up(im, k): return im.resize((im.width * k, im.height * k), Image.NEAREST)


# ---------- the UI font: 5 x 7 caps, lowercase with descenders (rows 0-8, baseline under row 6) ----------
_G = {
 'A': ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
 'B': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
 'C': ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
 'D': ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
 'E': ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
 'F': ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
 'G': ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX'],
 'H': ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
 'I': ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
 'J': ['..XXX', '...X.', '...X.', '...X.', 'X..X.', 'X..X.', '.XX..'],
 'K': ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
 'L': ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
 'M': ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
 'N': ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X', 'X...X'],
 'O': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
 'P': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
 'Q': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
 'R': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
 'S': ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
 'T': ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
 'U': ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
 'V': ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
 'W': ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
 'X': ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
 'Y': ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
 'Z': ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
 '0': ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
 '1': ['.X.', 'XX.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
 '2': ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX'],
 '3': ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
 '4': ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
 '5': ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
 '6': ['.XXX.', 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'],
 '7': ['XXXXX', '....X', '...X.', '..X..', '..X..', '..X..', '..X..'],
 '8': ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
 '9': ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
 ':': ['.', 'X', 'X', '.', 'X', 'X', '.'],
 '.': ['.', '.', '.', '.', '.', 'X', 'X'],
 ',': ['..', '..', '..', '..', '..', '.X', '.X', 'X.'],
 '!': ['X', 'X', 'X', 'X', 'X', '.', 'X'],
 '?': ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.....', '..X..'],
 '/': ['....X', '...X.', '...X.', '..X..', '.X...', '.X...', 'X....'],
 '-': ['...', '...', '...', 'XXX', '...', '...', '...'],
 '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
 "'": ['X', 'X', '.', '.', '.', '.', '.'],
 '(': ['.X', 'X.', 'X.', 'X.', 'X.', 'X.', '.X'],
 ')': ['X.', '.X', '.X', '.X', '.X', '.X', 'X.'],
 '#': ['.X.X.', '.X.X.', 'XXXXX', '.X.X.', 'XXXXX', '.X.X.', '.X.X.'],
 '<': ['...X', '..X.', '.X..', 'X...', '.X..', '..X.', '...X'],
 '>': ['X...', '.X..', '..X.', '...X', '..X.', '.X..', 'X...'],
 '*': ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...', '.......'],   # a heart
 '~': ['...X...', '...X...', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'X.....X'],  # a star
 'a': ['.....', '.....', '.XXX.', '....X', '.XXXX', 'X...X', '.XXXX'],
 'b': ['X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'XXXX.'],
 'c': ['....', '....', '.XXX', 'X...', 'X...', 'X...', '.XXX'],
 'd': ['....X', '....X', '.XXXX', 'X...X', 'X...X', 'X...X', '.XXXX'],
 'e': ['.....', '.....', '.XXX.', 'X...X', 'XXXXX', 'X....', '.XXX.'],
 'f': ['..XX', '.X..', 'XXXX', '.X..', '.X..', '.X..', '.X..'],
 'g': ['.....', '.....', '.XXXX', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
 'h': ['X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X'],
 'i': ['X', '.', 'X', 'X', 'X', 'X', 'X'],
 'j': ['..X', '...', '..X', '..X', '..X', '..X', '..X', 'X.X', '.X.'],
 'k': ['X...', 'X...', 'X..X', 'X.X.', 'XX..', 'X.X.', 'X..X'],
 'l': ['XX', '.X', '.X', '.X', '.X', '.X', '.X'],
 'm': ['.......', '.......', 'XXX.XX.', 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X'],
 'n': ['.....', '.....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X'],
 'o': ['.....', '.....', '.XXX.', 'X...X', 'X...X', 'X...X', '.XXX.'],
 'p': ['.....', '.....', 'XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
 'q': ['.....', '.....', '.XXXX', 'X...X', 'X...X', '.XXXX', '....X', '....X', '....X'],
 'r': ['....', '....', 'X.XX', 'XX..', 'X...', 'X...', 'X...'],
 's': ['....', '....', '.XXX', 'X...', '.XX.', '...X', 'XXX.'],
 't': ['.X..', '.X..', 'XXXX', '.X..', '.X..', '.X..', '..XX'],
 'u': ['.....', '.....', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX'],
 'v': ['.....', '.....', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
 'w': ['.......', '.......', 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X', '.XX.XX.'],
 'x': ['.....', '.....', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
 'y': ['.....', '.....', 'X...X', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
 'z': ['.....', '.....', 'XXXXX', '...X.', '..X..', '.X...', 'XXXXX'],
}

def text_mask(s, bold=True, gap=1, space=3):
    """Pixels of a string at 1 px per font pixel; bold doubles each stroke sideways. Returns (mask, width, height)."""
    m, x = set(), 0
    for ch in s:
        if ch == ' ': x += space + (1 if bold else 0); continue
        g = _G.get(ch) or _G.get(ch.upper()) or _G['?']
        w = len(g[0])
        for y, row in enumerate(g):
            for i, c in enumerate(row):
                if c == 'X':
                    m.add((x + i, y))
                    if bold: m.add((x + i + 1, y))
        x += w + gap + (1 if bold else 0)
    return m, max(0, x - gap), 9

def text_width(s, scale=2, bold=True): return text_mask(s, bold)[1] * scale


# ---------- the big chunky block font (countdown, titles) on a 5 x 7 grid of blocks ----------
BIG = {
 '3': ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
 '2': ['.XXX.', 'X...X', '....X', '.XXX.', 'X....', 'X....', 'XXXXX'],
 '1': ['.XX..', 'XXX..', '.XX..', '.XX..', '.XX..', '.XX..', 'XXXX.'],
 'G': ['.XXXX', 'X....', 'X....', 'X..XX', 'X...X', 'X...X', '.XXX.'],
 'O': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
 '!': ['XX', 'XX', 'XX', 'XX', 'XX', '..', 'XX'],
}

def big_mask(ch, b=5, ox=0, oy=0):
    """Blocks of b x b art px; where two blocks meet only at a corner the gap is filled with a diagonal, so strokes
    read as one smooth chunky line with chamfered corners."""
    g = BIG[ch]; m = set()
    on = lambda x, y: 0 <= y < len(g) and 0 <= x < len(g[0]) and g[y][x] == 'X'
    for y, row in enumerate(g):
        for x, c in enumerate(row):
            if c == 'X': m |= box(ox + x * b, oy + y * b, ox + (x + 1) * b, oy + (y + 1) * b)
    for y in range(len(g)):
        for x in range(len(g[0])):
            if on(x, y): continue
            for (sx, sy) in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
                if on(x + sx, y) and on(x, y + sy):
                    for ly in range(b):
                        for lx in range(b):
                            u = lx if sx < 0 else b - 1 - lx          # distance from the filled side
                            v = b - 1 - ly if sy > 0 else ly          # distance from the filled side
                            if u + v <= b - 1: m.add((ox + x * b + lx, oy + y * b + ly))
    return m

HEART_PAT = {'l': ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
             'm': ['XX.XX', 'XXXXX', '.XXX.', '..X..'], 's': ['X.X', '.X.']}
def pheart(cx, cy, size='l'):
    """A hand-drawn little heart pattern centred on (cx, cy)."""
    rows = HEART_PAT[size]; x0, y0 = round(cx - len(rows[0]) / 2), round(cy - len(rows) / 2)
    return {(x0 + i, y0 + j) for j, r in enumerate(rows) for i, c in enumerate(r) if c == 'X'}
