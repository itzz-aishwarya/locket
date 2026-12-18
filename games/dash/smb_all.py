"""Star Dash's 32 levels after Super Mario Bros. (decision 111). Writes src/games/dash/smb_levels.json: { id: rows }.

Fourteen are converted from TheVGLC's text maps of the original levels (TheVGLC/TheVGLC, Super Mario Bros/Processed/
mario-<w>-<n>.txt: 14 rows; X ground, S brick, Q ?-block, ? power-up block, E enemy, <>[] pipe, o coin, B b cannon);
1-1 stays as games/dash/smb11.py made it (from feresr/super-mario-bros). The other 17 have no public text map and are
designed below in the spirit of the real level (water, bridges, tree tops, overworld runs, castles).
Run: python games/dash/smb_all.py <folder with the mario-*.txt files> [--show id,id]
"""
import json, os, sys

ROWS, FLOOR = 12, 10  # 12 rows; outdoors the floor's top row is 10 (as smb11.json)
SOLID = set('#B=?WU+*')
GIFTS = set('?WU+*')

# ---------------------------------------------------------------------------------------------------------------------
# converting a VGLC map
# ---------------------------------------------------------------------------------------------------------------------

def load(folder, name):
    rows = open(os.path.join(folder, f'mario-{name}.txt')).read().split()
    assert len(rows) == 14, name
    return rows


POWERS = 'W*W+'  # SMB's power-up blocks in turn: the wand (mushroom), Star Shot (fire flower), the wand, an extra life


def convert(src, foes='l'):
    """VGLC rows 3-13 become rows 0-10 and the one floor row is doubled (SMB's floor is two blocks deep), so heights
    match smb11.json: a ?-block 4 above the floor, the high brick rows 8 above. Rows 0-2 are sky; anything in row 2
    (1-2's and 4-2's brick ceiling, a few coins) moves down into row 0 where that is empty. foes: the enemies in turn
    (e.g. 'llf': every third a hopper)."""
    w = len(src[0])
    g = [['.'] * w for _ in range(ROWS)]
    k = e = 0
    for x in range(w):  # column by column, so power-ups and enemy kinds go in order along the level
        for y in range(2, 14):
            c = src[y][x]
            if c == '-': continue
            ch = {'X': '#', '<': '#', '>': '#', '[': '#', ']': '#', 'S': 'B', 'Q': '?', 'o': 'h', 'B': 'B', 'b': 'B'}.get(c)
            if c == '?': ch = POWERS[k % len(POWERS)]; k += 1
            if c == 'E': ch = foes[e % len(foes)]; e += 1
            if y == 2:
                if g[0][x] == '.' and src[3][x] == '-': g[0][x] = ch
            else: g[y - 3][x] = ch
        g[11][x] = '#' if src[13][x] == 'X' else '.'
    return g


# ---------------------------------------------------------------------------------------------------------------------
# helpers on a grid (list of lists of chars)
# ---------------------------------------------------------------------------------------------------------------------

def W(g): return len(g[0])
def inside(g, x, y): return 0 <= y < ROWS and 0 <= x < W(g)
def solid(g, x, y): return inside(g, x, y) and (g[y][x] in SOLID or g[y][x] == '-')
def hard(g, x, y): return inside(g, x, y) and g[y][x] in SOLID  # blocks the head (one-way ledges don't)
def empty(g, x, y): return inside(g, x, y) and g[y][x] in '.tdoTDSFu'


def fill(g, x0, x1, y0, y1, ch):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): g[y][x] = ch


def clear(g, x0, x1, y0=0, y1=ROWS - 1): fill(g, x0, x1, y0, y1, '.')


def floor_at(g, x):
    """The top of the floor in column x (the lowest standable surface counted from the bottom), or None over a pit."""
    for y in range(ROWS - 1, -1, -1):
        if not solid(g, x, y): return y + 1 if y + 1 < ROWS else None
    return 0


def surface(g, x):
    """The row just above the floor in column x (where the hero's feet stand), or None over a pit."""
    y = floor_at(g, x)
    return None if y is None else y - 1


def extend(g, n, fl=FLOOR):
    """Adds n columns of floor (its top at row fl) on the right."""
    for y in range(ROWS): g[y] += ['#' if y >= fl else '.'] * n


def headroom_fix(g, log):
    """Our hero is 2.5 tiles tall, Mario 1: wherever a floor has only 1-2 empty tiles under a ceiling, the ceiling goes
    (bricks, ground) or moves up (a gift block, so it can still be bumped), keeping 3 empty tiles over anything you can
    stand on. The map's top row is left alone (nothing stands right under it)."""
    n = 0
    for x in range(W(g)):
        y = ROWS - 1
        while y > 0:
            if solid(g, x, y) and not solid(g, x, y - 1):
                top, gap, yy = y, 0, y - 1
                while yy >= 0 and not hard(g, x, yy): gap += 1; yy -= 1
                if 0 < gap < 3 and yy >= 1:
                    c, up = g[yy][x], yy - (3 - gap)
                    if c in GIFTS and up >= 0 and all(g[r][x] == '.' for r in range(up, yy)):
                        g[up][x], g[yy][x] = c, '.'
                        log.append(f'  lifted {c} at col {x} row {yy} to row {up}')
                    else:
                        for _ in range(3 - gap):
                            if yy >= 0 and hard(g, x, yy): log.append(f'  opened {g[yy][x]} at col {x} row {yy}'); g[yy][x] = '.'
                            yy -= 1
                    n += 1
                y = top - 1 - gap
            else:
                y -= 1
    return n


def pits(g):
    """(start, width) of every pit (columns with no floor)."""
    out, x = [], 0
    while x < W(g):
        if floor_at(g, x) is None:
            a = x
            while x < W(g) and floor_at(g, x) is None: x += 1
            out.append((a, x - a))
        else: x += 1
    return out


# ---------------------------------------------------------------------------------------------------------------------
# finishing a level: start, lockets, hearts, checkpoint, decor, the flag and castle, the right wall
# ---------------------------------------------------------------------------------------------------------------------

def flat(g, x, w=3):
    """Flat floor from x to x+w-1 with room for the hero (3 empty tiles) above?"""
    if x < 0 or x + w > W(g): return False
    ys = {floor_at(g, c) for c in range(x, x + w)}
    if len(ys) != 1 or None in ys: return False
    y = ys.pop()
    return y >= 4 and all(empty(g, c, r) for c in range(x, x + w) for r in range(y - 3, y))


def pick_lockets(g, x0, x1, n=3):
    """A locket in each third of the level, on top of the highest thing you can stand on there (bricks, pipes, stairs,
    tree tops), else floating up high over the floor (a full jump reaches it)."""
    out = []
    span = (x1 - x0) / n
    for k in range(n):
        a, b = int(x0 + k * span), int(x0 + (k + 1) * span)
        mid, best = (a + b) / 2, None
        for x in range(a + 2, b - 2):
            for y in range(1, 7):
                if hard(g, x, y + 1) and all(empty(g, x, r) for r in range(y - 2, y + 1)) and \
                        not any(g[r][c] == 'L' for r in range(ROWS) for c in range(x - 3, x + 4) if inside(g, c, r)):
                    if best is None or y < best[1] or (y == best[1] and abs(x - mid) < abs(best[0] - mid)): best = (x, y)
                    break
        if best is None or best[1] >= 6:
            for x in sorted(range(a + 2, b - 2), key=lambda c: abs(c - mid)):
                if flat(g, x - 1, 3) and all(empty(g, x, r) for r in range(1, surface(g, x))):
                    best = (x, surface(g, x) - 4); break
        if best: out.append(best)
    return out


def auto_hearts(g, x0, x1, every=24):
    """A trail of hearts: three over each pit (where the jump goes) and three along some flat stretches."""
    out, x, last = [], x0, x0 - 10
    while x < x1:
        if floor_at(g, x) is None:
            a = x
            while x < x1 and floor_at(g, x) is None: x += 1
            fy = surface(g, a - 1)
            if fy is not None and x - a <= 4 and fy >= 4: out.append((a + (x - a) // 2 - 1, fy - 3, 3))
            continue
        if x - last >= every and flat(g, x, 5):
            out.append((x + 1, surface(g, x) - 1, 3)); last = x
        x += 1
    return out


def top(g, x):
    """The lowest surface in column x with room for the hero over it (floor, a bridge, a tree top), or None."""
    for y in range(ROWS - 1, 3, -1):
        if solid(g, x, y) and all(g[r][x] == '.' for r in range(y - 3, y)): return y
    return None


def middle_cp(g, x0, x1):
    mid = (x0 + x1) // 2
    for d in range(0, (x1 - x0) // 2):
        for x in (mid + d, mid - d):
            if top(g, x) is not None and top(g, x) >= 8 and len({top(g, c) for c in range(x - 2, x + 3)}) == 1: return x
    raise AssertionError('no checkpoint spot')


def decorate(g, x0, x1, kinds, every=6):
    k = 0
    for x in range(x0, x1, every):
        x += (k * 5) % 3
        k += 1
        if x >= x1 or not flat(g, x - 1, 3): continue
        y = surface(g, x)
        if all(g[y][c] == '.' for c in (x - 1, x, x + 1)): g[y][x] = kinds[k % len(kinds)]


def finish(g, lockets=None, cp=None, goal=None, hearts=(), drop=(), relock=None, boss=False, auto_h=True, deco='tototdDuTtoud',
           start=3, fl=FLOOR, stairs=False):
    """Start, lockets, hearts, checkpoint and decor; then (not on boss levels: levels.ts adds the arena) the flagpole at
    column goal (its base block goes; with stairs=True a flag staircase is built first), the castle four tiles on,
    a short run and a wall."""
    if not boss and goal is None:
        goal = staircase(g, fl=fl) if stairs else W(g) + 3
    end = W(g) if boss else goal
    g[surface(g, start)][start] = 'P'
    if cp is None: cp = middle_cp(g, start + 10, end - 10)
    g[top(g, cp) - 1][cp] = 'C'
    for x, y in drop: g[y][x] = '.'  # hearts (SMB's coins) out of our hero's reach
    if lockets is None: lockets = pick_lockets(g, start + 10, end - 14)
    for k, xy in (relock or {}).items(): lockets[k] = xy
    for x, y in lockets: g[y][x] = 'L'
    if auto_h: hearts = list(hearts) + auto_hearts(g, start + 6, end - 12)
    for x0, y, n in hearts:
        for k in range(n):
            if inside(g, x0 + k, y) and g[y][x0 + k] == '.' and (x0 + k, y) not in drop: g[y][x0 + k] = 'h'
    if deco: decorate(g, start + 3, end - 2, deco)
    if boss: return g
    need = goal + 4 + 5 + 14 - W(g)
    if need > 0: extend(g, need, fl)
    for x in range(goal - 1, goal + 23):
        fill(g, x, x, fl, ROWS - 1, '#')
        for y in range(fl):
            if g[y][x] in '#B' or (x > goal and g[y][x] in 'lfh'): g[y][x] = '.'
    g[fl - 1][goal], g[fl - 1][goal + 4] = 'G', 'H'
    g[fl - 1][goal + 13], g[fl - 1][goal + 16] = 'd', 'T'
    for y in range(ROWS): g[y] = g[y][:goal + 23]
    for y in range(ROWS): g[y][-1] = '#'
    return g


def staircase(g, h=8, before=3, after=9, fl=FLOOR):
    """SMB's flag staircase: up h steps (and one more column as tall as the top), then a run to the pole."""
    extend(g, before, fl)
    for k in range(h + 1):
        extend(g, 1, fl)
        fill(g, W(g) - 1, W(g) - 1, fl - min(k + 1, h), fl - 1, '#')
    extend(g, after, fl)
    return W(g) - 1


def text(g): return [''.join(r) for r in g]


# ---------------------------------------------------------------------------------------------------------------------
# the designed levels: a builder of pieces
# ---------------------------------------------------------------------------------------------------------------------

class Lv:
    """A level built left to right. f: the floor's top row (10 outdoors as smb11, 9 in castles and over water so the
    liquid gets two rows). c: rows 0..c-1 are stone (castles)."""

    def __init__(self, f=FLOOR, c=0):
        self.f, self.c = f, c
        self.g = [[] for _ in range(ROWS)]

    @property
    def x(self): return len(self.g[0])

    def cols(self, n, floor=True, liquid=False, ceil=None):
        ceil = (self.c if floor else 0) if ceil is None else ceil  # open above the pits: room for the jump
        for y in range(ROWS):
            ch = '.'
            if y < ceil: ch = '#'
            elif floor and y >= self.f: ch = '#'
            elif liquid and not floor and y > self.f: ch = '~'
            self.g[y] += [ch] * n
        return self

    def at(self, x, y, s):
        """Overlays s at row y from column x (' ' leaves a cell alone)."""
        for k, ch in enumerate(s):
            if ch != ' ': self.g[y][x + k] = ch
        return self

    # ---- pieces: each appends columns; marks are (column offset, height above the floor (1 = where you stand), text) ----
    def run(self, n, *marks, ceil=None):
        x0 = self.x
        self.cols(n, ceil=ceil)
        for dx, up, s in marks: self.at(x0 + dx, self.f - up, s)
        return self

    def pit(self, n, liquid=False, *marks):
        x0 = self.x
        self.cols(n, floor=False, liquid=liquid)
        for dx, up, s in marks: self.at(x0 + dx, self.f - up, s)
        return self

    def pool(self, n, *marks): return self.pit(n, True, *marks)

    def pipe(self, h, before=2, after=3, foe=None):
        self.run(before)
        x0 = self.x
        self.run(2)
        fill(self.g, x0, x0 + 1, self.f - h, self.f - 1, '#')
        self.run(after)
        if foe: self.at(x0 + 3, self.f - 1, foe)
        return self

    def stairs(self, h, down=False, top=1, ch='#'):
        steps = list(range(1, h + 1)) + [h] * (top - 1)
        for k in (steps[::-1] if down else steps):
            self.run(1)
            fill(self.g, self.x - 1, self.x - 1, self.f - k, self.f - 1, ch)
        return self

    def pillar(self, h, w=2, liquid=True, ch='#'):
        """A column standing in the liquid (or a pit); its top is h above the floor line (0 = level with the floor)."""
        x0 = self.x
        self.cols(w, floor=False, liquid=liquid)
        fill(self.g, x0, x0 + w - 1, self.f - h, ROWS - 1, ch)
        return self

    def slab(self, up, w, ch='=', liquid=False, *marks):
        """A floating platform w wide, its top up rows above the floor line, nothing under it but the pit."""
        x0 = self.x
        self.cols(w, floor=False, liquid=liquid)
        for k in range(w): self.g[self.f - up][x0 + k] = ch
        for dx, u, s in marks: self.at(x0 + dx, self.f - u, s)
        return self

    def wall(self, h, w=1, ch='#'):
        x0 = self.x
        self.run(w)
        fill(self.g, x0, x0 + w - 1, self.f - h, self.f - 1, ch)
        return self


# ---- overworld (3-2, 5-2, 8-2, 8-3): floor at row 10 ----

def foes(b, n, kind='l', gap=3, lead=3, tail=3):
    return b.run(lead + n * gap + tail, *[(lead + k * gap, 1, kind) for k in range(n)])


def ow_blocks(b, low='B?B?B', high=None, foe='l', n=14):
    marks = [(3, 4, low), (n - 3, 1, foe)] if foe else [(3, 4, low)]
    if high: marks.append((3 + (len(low) - len(high)) // 2, 8, high))
    return b.run(n, *marks)


def ow_double_stairs(b, h=4, gap=0):
    b.stairs(h, top=2)
    if gap: b.pit(gap)
    return b.stairs(h, down=True, top=2)


# ---- castles (x-4): stone floor at row 9, a stone ceiling, liquid pits, thorns; levels.ts adds the boss arena ----

FLY = [0]


def c_lava(b, n=3, lead=6, tail=3):
    """A liquid pit; every other one has a flier leaping over it (SMB's lava bubbles)."""
    b.run(lead)
    b.pool(n)
    FLY[0] += 1
    if FLY[0] % 2: b.at(b.x - n // 2 - 1, b.f - 4, 'b')
    return b.run(tail)


def c_thorn(b, h=2, lead=3, tail=3):
    """SMB's fire bars: a short stone post with thorns on its top (hop over the lot)."""
    b.run(lead)
    b.wall(h)
    b.at(b.x - 1, b.f - h - 1, '^')
    return b.run(tail)


def c_steps(b, h=3, n=6, gift='?B?'):
    b.stairs(h, top=1)
    x0 = b.x
    b.run(n)
    fill(b.g, x0, x0 + n - 1, b.f - h, b.f - 1, '#')
    if gift: b.at(x0 + 1, b.f - h - 4, gift)
    return b.stairs(h, down=True)


def c_low(b, n=12, foe='l'):
    """A low hall (the ceiling comes down to leave 5 rows): walkers inside."""
    b.run(n, (n // 3, 1, foe), (2 * n // 3, 1, foe), ceil=b.c + 3)
    return b


def c_lava_steps(b, k=3, gap=3, h=1, w=2):
    w, gap = max(w, 4), min(gap, 3)  # forgiving (decision 84): wide landings, short gaps
    b.run(5)
    for i in range(k):
        b.pool(gap)
        b.pillar(min(2, h + (i % 2)), w)
    b.pool(gap)
    return b.run(3)


def c_lava_slab(b, up=3, w=3, gap=3, n=2, foe=None):
    w, gap = max(w, 5), min(gap, 2)  # forgiving (decision 84): wide landings, short gaps
    b.run(5)
    for i in range(n):
        b.pool(gap)
        b.slab(min(2, up + (i % 2) - 1), w, '=', True)  # low: the ceiling is near
    b.pool(gap)
    b.run(3)
    return b


def c_tower(b, h=4, w=4, lead=3, tail=3, foe='l'):
    b.run(lead)
    x0 = b.x
    b.run(w)
    fill(b.g, x0, x0 + w - 1, b.f - h, b.f - 1, '#')
    b.run(tail)
    if foe: b.at(x0 + w + 1, b.f - 1, foe)
    return b


def c_thorn_floor(b, n=2, lead=4, tail=4):
    b.run(lead)
    x0 = b.x
    b.run(n)
    b.at(x0, b.f - 1, '^' * n)
    return b.run(tail)


def c_maze(b, n=16, up=4, foe='l'):
    """Two ways through (SMB's castle mazes): a stone shelf up=4 rows over the floor, a corridor under it."""
    x0 = b.x
    b.run(n)
    fill(b.g, x0 + 3, x0 + n - 1, b.f - up, b.f - up, '#')
    b.at(x0 + n // 2, b.f - 1, foe)
    b.at(x0 + n // 2 + 2, b.f - up - 1, 'hhh')
    return b


def castle(rooms, ceil=1):
    b = Lv(9, ceil)
    b.run(12)
    for r in rooms:
        name, *args = r if isinstance(r, tuple) else (r,)
        {'lava': c_lava, 'thorn': c_thorn, 'steps': c_steps, 'low': c_low, 'lavasteps': c_lava_steps,
         'lavaslab': c_lava_slab, 'tower': c_tower, 'thornfloor': c_thorn_floor, 'maze': c_maze,
         'run': lambda b, n=8, *m: b.run(n, *m), 'gifts': lambda b, s='?W?': b.run(10, (3, 4, s))}[name](b, *args)
    b.run(8)
    return b.g


# ---- water (2-2, 7-2): liquid everywhere, coral columns and platforms to hop across, fliers (cheep-cheeps) ----

def w_gap(b, gap):
    """Liquid before the next platform (none extra if the piece before already ended in liquid)."""
    if not (b.g[ROWS - 1][-1] == '~' and all(b.g[y][-1] in '.~b' for y in range(ROWS))): b.pool(gap)


def w_reef(b, hs=(1, 3, 2), gap=3, w=2, fly=()):
    """Coral columns standing in the liquid; a flier (cheep-cheep) over every other one, at about head height."""
    w, gap = max(w, 4), min(gap, 3)  # forgiving (decision 84): wide landings, short gaps
    last = prev_up(b)
    for i, h in enumerate(hs):
        h = last = max(0, min(h, last + 2))  # never more than 2 up from the last landing
        w_gap(b, gap)
        b.pillar(h, w)
        if fly and i % 2: b.at(b.x - w // 2 - 1, b.f - h - 2, 'b')
    b.pool(gap)
    return b


def w_shore(b, n=10, *marks):
    """An island; with gift blocks on it, long enough that a leap from on top of them still lands on it."""
    return b.run(max(n, 15) if marks else n, *marks)


def prev_up(b):
    """How high (above the floor line) the last column's landing is."""
    for y in range(1, ROWS):
        if b.g[y][-1] in SOLID: return b.f - y
    return 0


def w_slabs(b, ups=(2, 4, 3), w=3, gap=3, fly=()):
    w, gap = max(w, 5), min(gap, 2)  # forgiving (decision 84): wide landings, short gaps
    last = prev_up(b)
    for i, up in enumerate(ups):
        up = last = max(0, min(up, last + 2))  # never more than 2 up from the last landing
        w_gap(b, gap)
        b.slab(up, w, '=', True)
        if fly and i % 2: b.at(b.x - w // 2 - 1, b.f - up - 2, 'b')
    b.pool(gap)
    return b


# ---- bridges (2-3, 7-3): long bridges over the water, broken by gaps, fliers leaping across ----

def br_bridge(b, n=12, up=0, fly=(), marks=()):
    """A bridge n wide at floor height (or up rows higher), on the water; never more than 2 up from the last landing."""
    up = min(up, prev_up(b) + 2)
    x0 = b.x
    b.slab(up, n, '=', True)
    # posts under its ends
    fill(b.g, x0, x0, b.f - up + 1, ROWS - 1, '#')
    fill(b.g, x0 + n - 1, x0 + n - 1, b.f - up + 1, ROWS - 1, '#')
    for dx, u in fly: b.at(x0 + dx, b.f - up - u, 'b')
    for dx, u, s in marks: b.at(x0 + dx, b.f - up - u - 1, s)  # gifts high enough not to stand on by accident
    return b


# ---- tree tops (4-3): no floor, platforms at many heights over a drop ----

def tt_tops(b, spec, gap=3):
    """spec: (width, height above the floor line (0..4)) per tree top, with gap columns of drop between."""
    last = prev_up(b)
    for i, (w, up) in enumerate(spec):
        w, up = max(w, 4), min(up, last + 2)
        last = up
        if i: b.pit(gap if isinstance(gap, int) else gap[i % len(gap)])
        b.slab(up, w, '#')
        if i % 2: b.at(b.x - w // 2 - 1, b.f - up - 2, 'hh')  # hearts over every other tree top
    return b


# ---------------------------------------------------------------------------------------------------------------------
# the 32 levels
# ---------------------------------------------------------------------------------------------------------------------

def designed():
    L = {}

    # ---------------- castles ----------------
    L['candy-4'] = castle(['steps', 'lava', 'thorn', ('lava', 4), 'gifts', ('low', 14), 'thorn', ('lavaslab', 3, 3, 3, 1),
                           ('run', 10), 'tower', ('lava', 3), ('thorn', 2), ('lavasteps', 2), ('run', 6, (2, 4, 'B?B')), 'thornfloor',
                           ('lava', 4), ('low', 16), ('lavaslab', 2, 4, 3, 2), ('run', 12, (3, 4, '?+?')), 'thorn', ('lava', 3)])
    L['berry-4'] = castle(['steps', ('lava', 4), ('thorn', 3), ('lavasteps', 3), 'gifts', ('low', 12, 'f'), ('thornfloor', 3),
                           ('lavaslab', 3, 3, 3, 2), ('tower', 4, 5, 3, 3, 'f'), ('lava', 4), ('thorn', 2), ('maze', 18, 4, 'l'),
                           ('lavasteps', 3, 3, 2), ('run', 10, (3, 4, '?*?')), ('thorn', 3), ('lava', 4), ('low', 14, 'f'), ('lava', 3)])
    L['tea-4'] = castle([('steps', 3, 8), ('lava', 4), ('lavaslab', 3, 3, 3, 2), ('thorn', 3), ('maze', 18), 'gifts',
                         ('lavasteps', 3, 3, 1, 1), ('thornfloor', 3), ('tower', 4, 4), ('lava', 4), ('low', 14), ('thorn', 2),
                         ('lavaslab', 2, 3, 3, 3), ('run', 10, (3, 4, 'B+B')), ('thornfloor', 2), ('lavasteps', 2, 3, 2), ('lava', 3)])
    L['moon-4'] = castle([('maze', 18), ('lava', 4), ('thorn', 3), ('maze', 20, 4, 'f'), ('lavasteps', 3, 3, 1, 1), 'gifts',
                          ('thornfloor', 3), ('lavaslab', 3, 3, 4, 2), ('tower', 4, 3), ('maze', 18), ('thorn', 3),
                          ('lavasteps', 2, 4, 2, 2), ('run', 10, (3, 4, '?*?')), ('low', 12, 'f'), ('lava', 4), ('thorn', 2), ('lava', 3)])
    L['sky-4'] = castle([('steps', 4, 6), ('lavasteps', 3, 3, 1, 1), ('thorn', 3), ('lava', 4), 'gifts', ('low', 16),
                         ('lavaslab', 3, 3, 3, 3), ('thornfloor', 3), ('tower', 4, 3), ('thorn', 3), ('maze', 18, 4, 'f'),
                         ('lavasteps', 3, 4, 2, 2), ('run', 10, (3, 4, 'B+B')), ('thorn', 2), ('lava', 4), ('lavaslab', 2, 3, 3, 2), ('lava', 3)])
    L['jungle-4'] = castle([('lava', 4), ('thorn', 3), ('lavaslab', 3, 2, 3, 3), ('maze', 20, 4, 'f'), ('thornfloor', 3), 'gifts',
                            ('lavasteps', 3, 3, 1, 1), ('thorn', 3), ('low', 14, 'f'), ('lava', 4), ('tower', 4, 3),
                            ('lavaslab', 3, 3, 4, 2), ('run', 10, (3, 4, '?*?')), ('thornfloor', 3), ('lava', 4), ('thorn', 2), ('lava', 3)])
    L['cove-4'] = castle([('steps', 4, 5), ('lava', 4), ('maze', 20), ('thorn', 3), ('lavasteps', 4, 3, 1, 1), 'gifts',
                          ('lavaslab', 3, 2, 4, 3), ('thornfloor', 3), ('maze', 18, 4, 'f'), ('tower', 4, 3), ('lava', 4),
                          ('thorn', 3), ('run', 10, (3, 4, 'B+B')), ('lavasteps', 3, 4, 2, 2), ('low', 12), ('lava', 4), ('lava', 3)])
    L['forest-4'] = castle([('maze', 20, 4, 'f'), ('lava', 4), ('thorn', 3), ('lavasteps', 4, 3, 1, 1), ('thornfloor', 3), 'gifts',
                            ('lavaslab', 3, 2, 4, 3), ('maze', 22), ('thorn', 3), ('lava', 4), ('low', 14, 'f'), ('tower', 4, 3),
                            ('lavasteps', 3, 4, 2, 2), ('run', 10, (3, 4, '?*?')), ('thornfloor', 3), ('lavaslab', 2, 3, 4, 3),
                            ('thorn', 3), ('lava', 4)])

    # ---------------- water: 2-2 and 7-2 ----------------
    b = Lv(9)
    w_shore(b, 14)
    w_reef(b, (1, 2, 1), 3, 2, fly=[(6, 5)])
    w_shore(b, 8, (2, 4, '?W?'))
    w_slabs(b, (2, 3, 2), 3, 3, fly=[(8, 6)])
    w_reef(b, (2, 4, 3, 1), 3, 2, fly=[(5, 5), (13, 6)])
    w_shore(b, 10, (2, 4, 'B?B'), (7, 1, 'f'))
    w_slabs(b, (3, 4, 2, 3), 3, 3, fly=[(5, 6), (14, 5)])
    w_shore(b, 12)
    w_reef(b, (2, 3, 4, 2), 2, 3, fly=[(4, 6), (12, 7)])
    w_slabs(b, (2, 4, 3), 4, 3, fly=[(6, 6)])
    w_shore(b, 9, (2, 4, '?*?'))
    w_shore(b, 10, (5, 1, 'f'))
    w_reef(b, (2, 4, 2), 3, 2, fly=[(6, 6)])
    w_shore(b, 6)
    L['berry-2'] = b.g

    b = Lv(9)
    w_shore(b, 12)
    w_slabs(b, (2, 3, 2), 3, 3, fly=[(6, 6)])
    w_reef(b, (2, 4, 1, 3), 3, 2, fly=[(5, 5), (13, 6)])
    w_shore(b, 8, (2, 4, '?W?'), (6, 1, 'l'))
    w_reef(b, (3, 1, 3, 4, 2), 3, 2, fly=[(4, 6), (11, 5), (18, 6)])
    w_slabs(b, (4, 2, 4, 3), 3, 3, fly=[(5, 6), (14, 5)])
    w_shore(b, 10, (3, 4, 'B?B'), (7, 1, 'l'))
    w_reef(b, (2, 4, 2, 3), 3, 2, fly=[(5, 7), (12, 5)])
    w_slabs(b, (3, 2, 4, 2, 3), 3, 3, fly=[(6, 6), (14, 6), (22, 5)])
    w_shore(b, 9, (2, 4, '?*?'))
    w_shore(b, 10, (4, 1, 'l'))
    w_reef(b, (3, 2, 4, 1), 3, 2, fly=[(5, 6), (13, 5)])
    w_shore(b, 6)
    L['cove-2'] = b.g

    # ---------------- bridges: 2-3 and 7-3 ----------------
    b = Lv(9)
    b.run(14)
    br_bridge(b, 16, 0, fly=[(6, 3), (12, 4)], marks=[(5, 4, '?B?')])
    b.pool(3)
    br_bridge(b, 10, 2, fly=[(5, 3)])
    b.pool(3)
    br_bridge(b, 18, 0, fly=[(4, 4), (11, 3), (15, 5)], marks=[(7, 4, 'BWB')])
    b.pool(2)
    b.pillar(min(2, prev_up(b) + 2), 4)
    b.pool(3)
    br_bridge(b, 14, 3, fly=[(5, 3), (10, 4)])
    b.pool(3)
    b.run(8, (3, 1, 'l'))
    b.pool(3)
    br_bridge(b, 20, 0, fly=[(4, 3), (9, 4), (14, 3), (18, 5)], marks=[(9, 4, '???')])
    b.pool(3)
    br_bridge(b, 8, 2)
    b.pool(3)
    br_bridge(b, 8, 4, fly=[(4, 3)])
    b.pool(3)
    br_bridge(b, 16, 1, fly=[(5, 4), (11, 3)], marks=[(6, 4, 'B*B')])
    b.pool(3)
    br_bridge(b, 18, 0, fly=[(4, 3), (9, 5), (14, 3)])
    b.pool(2)
    b.pillar(min(1, prev_up(b) + 2), 4)
    b.pool(2)
    b.pillar(min(3, prev_up(b) + 2), 4)
    b.pool(3)
    br_bridge(b, 14, 0, fly=[(6, 4), (11, 3)])
    b.run(8)
    L['berry-3'] = b.g

    b = Lv(9)
    b.run(12)
    br_bridge(b, 14, 0, fly=[(4, 3), (10, 4)], marks=[(5, 4, '?B?')])
    b.pool(3)
    br_bridge(b, 10, 3, fly=[(5, 3)])
    b.pool(3)
    br_bridge(b, 16, 1, fly=[(3, 4), (8, 3), (13, 5)], marks=[(6, 4, 'BWB')])
    b.pool(3)
    b.pillar(min(3, prev_up(b) + 2), 4)
    b.pool(3)
    br_bridge(b, 12, 0, fly=[(4, 3), (9, 4)])
    b.pool(3)
    b.run(8, (2, 1, 'l'), (5, 1, 'l'))
    b.pool(3)
    br_bridge(b, 18, 0, fly=[(3, 3), (8, 4), (13, 3), (16, 5)], marks=[(8, 4, '?+?')])
    b.pool(3)
    br_bridge(b, 8, 3)
    b.pool(3)
    br_bridge(b, 8, 1, fly=[(4, 4)])
    b.pool(3)
    br_bridge(b, 16, 2, fly=[(4, 4), (10, 3)], marks=[(6, 4, 'B*B')])
    b.pool(3)
    br_bridge(b, 14, 0, fly=[(3, 3), (8, 5), (12, 3)])
    b.pool(3)
    b.pillar(min(2, prev_up(b) + 2), 4)
    b.pool(2)
    b.pillar(min(4, prev_up(b) + 2), 4)
    b.pool(3)
    br_bridge(b, 12, 1, fly=[(4, 4), (9, 3)])
    b.pool(3)
    br_bridge(b, 14, 0, fly=[(5, 3), (10, 4)])
    b.run(8)
    L['cove-3'] = b.g

    # ---------------- tree tops: 4-3 ----------------
    b = Lv(10)
    b.run(14)
    tt_tops(b, [(5, 1), (4, 3), (6, 2), (3, 4), (7, 2), (4, 0), (5, 3), (8, 1)], gap=(3, 2, 3, 3))
    b.pit(3)
    b.run(16, (3, 4, '?W?'), (10, 1, 'l'))
    b.pit(3)
    tt_tops(b, [(6, 3), (4, 1), (4, 4), (6, 2), (3, 0), (5, 3), (7, 1)], gap=(3, 3, 2, 3))
    b.pit(3)
    b.run(12, (4, 1, 'l'), (8, 1, 'l'))
    b.pit(3)
    tt_tops(b, [(4, 2), (5, 4), (3, 2), (6, 3), (4, 1), (5, 4), (6, 2), (4, 0)], gap=(3, 2, 3))
    b.pit(3)
    b.run(6)
    L['moon-3'] = b.g

    # ---------------- overworld runs: 3-2, 5-2, 8-2, 8-3 ----------------
    b = Lv()  # 3-2: groups of walkers on open ground, a few pits and pipes
    b.run(16)
    foes(b, 3)
    b.pit(3)
    ow_blocks(b, 'B?B', None, 'l')
    b.pipe(2, foe='l')
    foes(b, 2, gap=4)
    b.pit(4)
    ow_blocks(b, 'BB*B', 'BBBBBB', 'l', 16)
    foes(b, 3, gap=3)
    b.pipe(3)
    b.pipe(4, after=4, foe='l')
    b.pit(2)
    foes(b, 4, 'l', 3)
    ow_blocks(b, '?B?', 'B?BB', None, 12)
    b.pit(3)
    foes(b, 3, 'f', 4)
    ow_double_stairs(b, 4)
    b.run(6)
    ow_double_stairs(b, 4, 2)
    foes(b, 2, gap=4)
    b.pipe(2, foe='l')
    b.run(8, (3, 4, 'B+B'))
    b.pit(3)
    foes(b, 3, 'l', 3)
    b.pipe(3, after=4)
    L['tea-2'] = b.g

    b = Lv()  # 5-2: brick works, pipes, hammer-throwers on brick shelves
    b.run(14)
    ow_blocks(b, 'B?B?B', None, 'l', 14)
    b.pipe(3, foe='l')
    b.run(16, (3, 4, 'BBBBBB'), (4, 5, 'f'), (11, 1, 'f'))
    b.pit(3)
    b.pipe(2)
    b.pipe(4, foe='l')
    ow_blocks(b, 'BWB', 'BB?BB', 'l', 14)
    b.pit(4)
    foes(b, 3, 'l', 3)
    b.run(18, (3, 4, 'BBBBBBBB'), (5, 5, 'f'), (9, 8, 'B?B'), (13, 1, 'f'))
    b.pipe(3, foe='l')
    b.pit(3)
    ow_double_stairs(b, 4)
    foes(b, 2, 'f', 5)
    b.pit(3)
    b.run(14, (3, 4, 'B*BB?B'), (10, 1, 'l'))
    b.pipe(2)
    b.pipe(3)
    b.pipe(4, foe='l')
    b.pit(4)
    foes(b, 3, 'l', 3)
    b.run(16, (3, 4, '?B+B?'))
    b.pit(3)
    b.run(8)
    L['sky-2'] = b.g

    b = Lv()  # 8-2: long jumps over many pits, fliers overhead, pipes
    b.run(14)
    foes(b, 2, 'l', 4)
    b.pit(3, False, (1, 5, 'b'))
    b.run(6)
    b.pit(4)
    ow_blocks(b, 'B?B', None, 'l', 10)
    b.pit(3, False, (1, 6, 'b'))
    b.pipe(3)
    b.pit(4)
    b.run(8, (3, 1, 'f'))
    b.pit(3)
    ow_double_stairs(b, 3)
    b.pit(3, False, (1, 5, 'b'))
    b.run(17, (3, 4, 'BWB'), (3, 8, 'B?B'), (8, 1, 'l'))
    b.pit(4)
    b.run(5)
    b.pit(4, False, (2, 6, 'b'))
    b.pipe(2)
    b.pipe(4, foe='l')
    b.pit(3)
    foes(b, 3, 'f', 4)
    b.pit(4, False, (2, 5, 'b'))
    b.run(6)
    b.pit(3)
    b.run(16, (3, 4, '?*?'), (8, 1, 'l'))
    b.pit(4)
    b.stairs(4, top=2)
    b.pit(2)
    b.stairs(4, down=True, top=2)
    b.pit(3, False, (1, 6, 'b'))
    foes(b, 3, 'l', 3)
    b.pit(4)
    b.run(15, (3, 4, 'B+B'))
    b.pit(3)
    b.run(8)
    L['forest-2'] = b.g

    b = Lv()  # 8-3: the fortress walls, pipes and hammer-throwers before the last castle
    b.run(14)
    foes(b, 2, 'f', 4)
    b.wall(3, 2, '#')
    b.run(6, (3, 1, 'l'))
    b.wall(4, 2, '#')
    b.pit(3)
    b.pipe(3, foe='l')
    b.run(16, (3, 4, 'BBBBBB'), (4, 5, 'f'), (11, 1, 'f'))
    b.wall(3, 1)
    b.run(4)
    b.wall(4, 2)
    b.pit(4)
    ow_blocks(b, 'B?B?B', 'BBB', 'l', 14)
    b.pipe(4, foe='l')
    b.pit(3)
    b.run(18, (3, 4, 'BBBBBBBB'), (5, 5, 'f'), (9, 8, 'B*B'), (14, 1, 'f'))
    b.wall(3, 2)
    b.run(5, (2, 1, 'l'))
    b.wall(4, 2)
    b.pit(3)
    foes(b, 3, 'f', 4)
    b.pipe(2)
    b.pipe(3, foe='l')
    b.pit(4)
    b.run(14, (3, 4, '?B+B?'), (10, 1, 'f'))
    b.wall(3, 2)
    b.run(4)
    b.wall(4, 3)
    b.pit(3)
    foes(b, 3, 'l', 3)
    b.run(6)
    L['forest-3'] = b.g
    return L


# per converted level: the enemy kinds in turn, the flagpole's column, the cut (underground levels end in a new
# staircase), fixes applied before the headroom pass, and extra fliers (Lakitu's spinies, cheep-cheeps, bullets)
VGLC = {
    'candy-2': dict(src='1-2', foes='lllb', cut=141, stairs=True),
    'candy-3': dict(src='1-3', foes='l', goal=147),
    'berry-1': dict(src='2-1', foes='llf', goal=193),
    'tea-1': dict(src='3-1', foes='l', goal=193),
    'tea-3': dict(src='3-3', foes='l', goal=146),
    'moon-1': dict(src='4-1', foes='lf', goal=219, fly=[(40, 4), (75, 3), (115, 4), (150, 4), (185, 4)]),
    'moon-2': dict(src='4-2', foes='llf', cut=178, stairs=True),
    'sky-1': dict(src='5-1', foes='lll', goal=194),
    'sky-3': dict(src='5-3', foes='lb', goal=147),
    'jungle-1': dict(src='6-1', foes='lf', goal=179, fly=[(30, 4), (60, 4), (95, 3), (125, 4), (155, 4)]),
    'jungle-2': dict(src='6-2', foes='llf', goal=211),
    'jungle-3': dict(src='6-3', foes='l', goal=162, fly=[(30, 5), (58, 4), (92, 5), (112, 5), (138, 7)]),
    'cove-1': dict(src='7-1', foes='llb', goal=172, fly=[(45, 5), (100, 5), (140, 5)]),
    'forest-1': dict(src='8-1', foes='llf', goal=369),
}


def fix(id, g):
    """Hand fixes to particular converted maps (see the notes)."""
    if id == 'berry-1':
        # VGLC's 2-1 ends in a 10-high column no one can climb: an ordinary flag staircase instead
        clear(g, 175, 186, 0, 9)
        for k in range(9): fill(g, 175 + k, 175 + k, 10 - min(k + 1, 8), 9, '#')
    if id == 'sky-1':
        clear(g, 184, 185, 0, 9)  # a floating column at the end
    if id in ('tea-1', 'jungle-3'):
        for x in range(W(g)):
            if g[0][x] in 'lfb': g[0][x] = '.'
    if id == 'moon-1':
        clear(g, 213, 213, 6, 6)
    if id == 'candy-2':
        # 1-2's two little coin cages (bricks round a coin, open at the top): our tall hero gets wedged in them
        clear(g, 39, 47, 4, 5)
    if id == 'candy-2':
        # the brick columns hanging from the ceiling down to a ledge 4 up: the ledges stay (stand on them), the columns
        # above them go, so jumping up there isn't a wall in the face
        for x0, x1 in ((52, 53), (62, 63), (67, 67), (72, 73)): clear(g, x0, x1, 2, 5)
    if id == 'tea-1':
        g[6][73] = g[6][74] = g[6][75] = '='  # 3-1's seven-wide drop after the staircase: a ledge half-way
    if id == 'tea-3':
        g[4][103] = g[4][104] = g[4][105] = '.'  # a tree top right over the next jump (you bump your head and fall)
        g[3][103] = g[3][104] = g[3][105] = '#'
    if id == 'sky-1':
        clear(g, 106, 106, 8, 9)  # a cannon right at the lip of a pit
        clear(g, 151, 152, 0, 6)  # a pipe floating 3 over the floor (no way over it): a pipe standing on the floor
        fill(g, 151, 152, 6, 9, '#')
    if id == 'jungle-3':
        g[4][41] = g[4][42] = '.'  # a tree top right over the next jump (you bump your head and fall)
    if id == 'moon-2':
        fill(g, 15, 16, 10, 11, '#')  # 4-2's opening stepping stones: one wider stone
        clear(g, 20, 29, 2, 2)  # the brick ceiling's second layer over the first brick shelf: room to jump up onto it
        clear(g, 54, 56, 0, 0)  # and the ceiling's end over the first wide pit: room to leap it
    if id == 'jungle-2':
        clear(g, 27, 29, 2, 5)  # 6-2's first pipe floats on a block 4 over the floor (no way over it): it stands on the floor
        fill(g, 27, 28, 6, 9, '#')
        # 4-2's brick mass under the brick shelf: Mario breaks through; here it goes, leaving a tunnel 3 tall under the shelf
        clear(g, 30, 47, 7, 9)
    if id == 'jungle-3':
        # 6-3's lifts (VGLC leaves them out): two still ones where the gaps are too wide without them
        g[8][123] = g[8][124] = '='
        g[5][148] = g[5][149] = '='


def narrow_pits(g, log, id):
    """SMB's running jump is longer than ours: a bare pit (nothing in it at all) wider than 4 gets floor added on its
    left until it is 4 wide."""
    for a, w in pits(g):
        if w > 4 and all(not solid(g, x, y) for x in range(a, a + w) for y in range(3, ROWS)):
            fill(g, a, a + w - 5, FLOOR, ROWS - 1, '#')
            log.append(f'{id}: a {w}-wide pit at col {a} narrowed to 4')


def converted(folder, id, cfg, log):
    g = convert(load(folder, cfg['src']), cfg['foes'])
    if 'cut' in cfg:
        for y in range(ROWS): g[y] = g[y][:cfg['cut']]
    fix(id, g)
    narrow_pits(g, log, id)
    for x, y in cfg.get('fly', []):
        if g[y][x] == '.': g[y][x] = 'b'
    n = headroom_fix(g, log)
    if n: log.append(f'{id}: {n} headroom spots opened')
    return g


WORLDS = ['candy', 'berry', 'tea', 'moon', 'sky', 'jungle', 'cove', 'forest']
DECOR = {'castle': 'TtdT', 'water': 'touo', 'out': 'tototdDuTtoud'}


def build(folder):
    log, out = [], {}
    des = designed()
    for wi, world in enumerate(WORLDS):
        for n in (1, 2, 3, 4):
            id = f'{world}-{n}'
            if id == 'candy-1': continue
            if id in VGLC:
                cfg = VGLC[id]
                g = converted(folder, id, cfg, log)
                g = finish(g, goal=cfg.get('goal'), stairs=cfg.get('stairs', False), **OVERRIDE.get(id, {}))
            else:
                g = des[id]
                if n == 4: g = finish(g, boss=True, deco=DECOR['castle'], **OVERRIDE.get(id, {}))
                elif id in ('berry-2', 'cove-2', 'berry-3', 'cove-3'): g = finish(g, fl=9, deco=DECOR['water'], **OVERRIDE.get(id, {}))
                else: g = finish(g, stairs=True, **OVERRIDE.get(id, {}))
            rows = text(g)
            assert len(rows) == ROWS and len({len(r) for r in rows}) == 1, id
            for a, w in pits(g):
                if w > 4: log.append(f'{id}: a {w}-wide drop at col {a}')
            out[id] = rows
    return out, log


# per-level overrides of the automatic lockets, checkpoint and hearts (after check2 runs)
OVERRIDE = {
    'candy-2': dict(lockets=[(12, 3), (70, 4), (136, 5)], drop=[(84, 2), (85, 2), (86, 2), (87, 2), (88, 2), (89, 2)]),
    'moon-2': dict(relock={2: (165, 5)}),
    'jungle-3': dict(drop=[(140, 4), (141, 4)]),
}


if __name__ == '__main__':
    out, log = build(sys.argv[1])
    print('\n'.join(log))
    show = sys.argv[sys.argv.index('--show') + 1].split(',') if '--show' in sys.argv else []
    for id, rows in out.items():
        print(f'{id:9} {len(rows[0])} cols  lockets {sum(r.count("L") for r in rows)}  hearts {sum(r.count("h") for r in rows)}  '
              f'foes {sum(r.count(c) for r in rows for c in "lfb")}')
        if id in show or 'all' in show:
            for s in range(0, len(rows[0]), 160):
                print('     ' + ''.join(str((x // 10) % 10) if x % 10 == 0 else ' ' for x in range(s, min(len(rows[0]), s + 160))))
                for y, r in enumerate(rows): print(f'{y:2}   {r[s:s + 160]}')
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'games', 'dash', 'smb_levels.json')
    json.dump(out, open(dst, 'w'), indent=0)
