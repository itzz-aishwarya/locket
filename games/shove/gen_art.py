"""Pixel art for the gift-pushing game, in the chibi RPG sprite's style (dark 1 px outline, light from the top left).

One board cell is 44 x 44 art px, drawn at 1 art px = 1 screen px, the same scale as the sprite (48 x 52), so the girl
stands on a cell with her head poking into the cell above. A board is at most 8 cells wide (352 px) to fit a phone.
Writes:
  games/shove/art/tiles.png            the game's tile sheet (floor x2, wall top, wall front, heart, 4 gifts, 4 wrapped)
  public/assets/wrap_tiles_N.png       each later world's sheet: its colours and its own things to push (2 Bakery … 5 Moon garden)
  design/v2/assets/shove_*.png         board renders and the poster for the design canvas
Run: python games/shove/gen_art.py"""
import json, math, os, random
from PIL import Image, ImageDraw
from gen_items import items

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ASSETS = os.path.join(ROOT, 'design', 'v2', 'assets')
os.makedirs(os.path.join(HERE, 'art'), exist_ok=True)
T = 44
K = '#3A2230'                       # the sprite's outline colour

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def mix(a, b, t):
    a, b = hx(a), hx(b); return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * t) for i in range(3))

FLOOR = ('#FFF4F7', '#FDE8EF')
FLOOR_LINE = '#F6D9E3'
WALL_TOP, WALL_HI, WALL_FRONT, WALL_BRICK = '#DCCBF2', '#EEE4FB', '#B9A0E0', '#A58BD3'
SPRINKLES = ['#F49AB8', '#9ED9BE', '#FFD86A', '#FFFFFF']
HEART, HEART_LINE, HEART_HI = '#F7B9CB', '#E98AA8', '#FFE3EC'
GIFTS = {  # body, ribbon
    'mint': ('#BDE8D3', '#F06C9B'), 'butter': ('#FFE6A1', '#B48AE0'),
    'sky': ('#C7E3F7', '#F06C9B'), 'peach': ('#FFC9A8', '#7FBF9A'),
}
GOLD = ('#FFD86A', '#F2B740', '#FFF1B8')

def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), hx(c) if isinstance(c, str) else c)
def rect(im, x0, y0, x1, y1, c):   # inclusive-exclusive
    for y in range(y0, y1):
        for x in range(x0, x1): px(im, x, y, c)

# ---------- single tiles (44 x 44, transparent where nothing is drawn) ----------
def floor_tile(alt):
    im = Image.new('RGBA', (T, T)); rect(im, 0, 0, T, T, FLOOR[alt])
    rect(im, 0, T - 1, T, T, FLOOR_LINE); rect(im, T - 1, 0, T, T, FLOOR_LINE)
    for (x, y) in ((10, 12), (32, 30)) if alt else ((30, 10), (12, 32)):   # a tiny faint heart print
        for dx, dy in ((0, 0), (2, 0), (-1, 1), (0, 1), (1, 1), (2, 1), (3, 1), (0, 2), (1, 2), (2, 2), (1, 3)):
            px(im, x + dx, y + dy, mix(FLOOR[alt], HEART, .35))
    return im

def heart_mask(cx, cy, s):
    out = set()
    for y in range(-s, s + 2):
        for x in range(-s - 2, s + 3):
            u, v = (x + .5) / s * 1.15, -(y + .5) / s * 1.15 + .25
            if (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0: out.add((cx + x, cy + y))
    return out

def heart_tile(glow=False):
    im = Image.new('RGBA', (T, T))
    m = heart_mask(22, 22, 12)
    for (x, y) in m: px(im, x, y, HEART)
    for (x, y) in m:
        if any((x + dx, y + dy) not in m for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): px(im, x, y, HEART_LINE)
    for (x, y) in m:   # a highlight on the upper-left lobe
        if (x - 15) ** 2 + (y - 17) ** 2 <= 5 and (x, y) in m: px(im, x, y, HEART_HI)
    return im

def gift_tile(kind, wrapped=False):
    body, ribbon = GIFTS[kind]
    if wrapped: ribbon = GOLD[0]
    lite, shade, deep = mix(body, '#FFFFFF', .5), mix(body, '#5A3A57', .18), mix(body, '#5A3A57', .32)
    r_lite, r_shade = mix(ribbon, '#FFFFFF', .45), mix(ribbon, '#3A2230', .25)
    im = Image.new('RGBA', (T, T))
    # a soft shadow on the floor
    for x in range(6, 39): px(im, x, 41, (90, 58, 87, 60)); px(im, x, 42, (90, 58, 87, 35))
    if wrapped:   # the heart glowing out from under the box
        for x in range(3, 42):
            for y in range(9, 42):
                if not (5 <= x <= 38 and 11 <= y <= 39): px(im, x, y, (247, 185, 203, 170))
    # box body
    x0, x1, y0, y1 = 6, 38, 15, 40
    rect(im, x0, y0, x1, y1, body)
    rect(im, x1 - 6, y0, x1, y1, shade)                 # right side in shade (light from the top left)
    rect(im, x0, y0, x1, y0 + 2, deep)                  # the lid's shadow on the body
    rect(im, x0 + 1, y0 + 2, x0 + 2, y1 - 1, lite)
    # lid
    lx0, lx1, ly0, ly1 = 4, 40, 8, 15
    rect(im, lx0, ly0, lx1, ly1, body); rect(im, lx0, ly0, lx1, ly0 + 1, lite); rect(im, lx1 - 6, ly0, lx1, ly1, shade)
    # ribbon: down the front and across the lid
    rect(im, 19, ly0, 25, y1, ribbon); rect(im, 19, ly0, 20, y1, r_lite); rect(im, 24, ly0, 25, y1, r_shade)
    rect(im, 19, y0, 25, y0 + 2, r_shade)
    # outline
    for (a0, b0, a1, b1) in ((lx0, ly0, lx1, ly1), (x0, ly1, x1, y1)):
        for x in range(a0 - 1, a1 + 1): px(im, x, b0 - 1, K); px(im, x, b1, K)
        for y in range(b0 - 1, b1 + 1): px(im, a0 - 1, y, K); px(im, a1, y, K)
    rect(im, lx0, ly1, lx1, ly1 + 1, K)
    # the bow on top: two loops and a knot
    for cx in (15, 29):
        for y in range(0, 10):
            for x in range(cx - 6, cx + 7):
                d = ((x - cx) / 6.3) ** 2 + ((y - 5) / 4.6) ** 2
                if d <= 1: px(im, x, y, K if d > .62 else (r_lite if y < 4 and x < cx else ribbon))
        for y in range(4, 7):
            for x in range(cx - 2, cx + 3): px(im, x, y, r_shade)
    rect(im, 19, 2, 25, 9, K); rect(im, 20, 3, 24, 8, ribbon); px(im, 21, 4, r_lite)
    if wrapped:   # a little heart tag and sparkles
        tag = heart_mask(31, 31, 4)
        for (x, y) in tag: px(im, x, y, '#F06C9B')
        for (x, y) in tag:
            if any((x + dx, y + dy) not in tag for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): px(im, x, y, K)
        for (sx, sy) in ((2, 4), (40, 2), (41, 26)):
            for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): px(im, sx + dx, sy + dy, '#FFFFFF')
    return im

def wall_tile(front, seed):
    """A lilac block seen from above at 3/4: its top face, plus a front face when the cell below is open."""
    im = Image.new('RGBA', (T, T)); rnd = random.Random(seed)
    top_h = T - 12 if front else T
    rect(im, 0, 0, T, top_h, WALL_TOP)
    rect(im, 2, 2, T - 2, 4, WALL_HI); rect(im, 2, 2, 4, top_h - 2, WALL_HI)
    for _ in range(3):   # sprinkles on top, like a frosted cake
        x, y, c = rnd.randrange(7, T - 8), rnd.randrange(7, top_h - 7), rnd.choice(SPRINKLES)
        if rnd.random() < .5: rect(im, x, y, x + 3, y + 1, c)
        else: rect(im, x, y, x + 1, y + 3, c)
    if front:
        rect(im, 0, top_h, T, T, WALL_FRONT)
        rect(im, 0, top_h, T, top_h + 1, K)
        for y in (top_h + 5,): rect(im, 0, y, T, y + 1, WALL_BRICK)
        for x in (10, 32): rect(im, x, top_h + 1, x + 1, top_h + 5, WALL_BRICK)
        for x in (21,): rect(im, x, top_h + 6, x + 1, T, WALL_BRICK)
        rect(im, 0, T - 1, T, T, K)
    return im

# ---------- boards ----------
DIRS = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}
SPRITE = Image.open(os.path.join(ROOT, 'art', 'avatar_rpg_walk.png')).convert('RGBA').crop((0, 0, 48, 52))

def parse(rows):
    walls, spots, boxes, me = set(), set(), [], None
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '#': walls.add((x, y))
            if ch in '.*+': spots.add((x, y))
            if ch in '$*': boxes.append((x, y))
            if ch in '@+': me = (x, y)
    return walls, spots, boxes, me

def play(rows, moves):
    walls, spots, boxes, me = parse(rows)
    for k in moves:
        dx, dy = DIRS[k]; n = (me[0] + dx, me[1] + dy)
        if n in boxes: boxes[boxes.index(n)] = (n[0] + dx, n[1] + dy)
        me = n
    return walls, spots, boxes, me

def inside_cells(rows, walls, me):
    seen, todo = {me}, [me]
    while todo:
        x, y = todo.pop()
        for dx, dy in DIRS.values():
            n = (x + dx, y + dy)
            if n not in walls and n not in seen and 0 <= n[1] < len(rows) and 0 <= n[0] < len(rows[n[1]]):
                seen.add(n); todo.append(n)
    return seen

KINDS = list(GIFTS)
def render(rows, moves='', sprite=True, pad_top=12):
    walls, spots, boxes, me = play(rows, moves)
    w, h = max(len(r) for r in rows), len(rows)
    inside = inside_cells(rows, walls, me)
    im = Image.new('RGBA', (w * T, h * T + pad_top))
    at = lambda x, y: (x * T, y * T + pad_top)
    for (x, y) in inside: im.alpha_composite(floor_tile((x + y) % 2), at(x, y))
    for (x, y) in inside:   # the wall's shadow on the floor below it
        if (x, y - 1) in walls:
            for yy in range(4): rect(im, x * T, y * T + pad_top + yy, x * T + T, y * T + pad_top + yy + 1, (90, 58, 87, 50 - yy * 12))
    for s in spots: im.alpha_composite(heart_tile(), at(*s))
    # only walls that touch the inside are drawn (no solid lumps outside the room)
    shown = {wl for wl in walls if any((wl[0] + dx, wl[1] + dy) in inside for dx in (-1, 0, 1) for dy in (-1, 0, 1))}
    for y in range(h):
        for x in range(w):
            if (x, y) in shown:
                t = wall_tile((x, y + 1) not in walls or (x, y + 1) not in shown, x * 31 + y * 7)
                im.alpha_composite(t, at(x, y))
                if (x, y - 1) not in shown: rect(im, x * T, y * T + pad_top, x * T + T, y * T + pad_top + 1, K)
                if (x - 1, y) not in shown: rect(im, x * T, y * T + pad_top, x * T + 1, y * T + T + pad_top, K)
                if (x + 1, y) not in shown: rect(im, x * T + T - 1, y * T + pad_top, x * T + T, y * T + T + pad_top, K)
        for i, b in enumerate(boxes):
            if b[1] == y: im.alpha_composite(gift_tile(KINDS[i % 4], b in spots), at(*b))
        if sprite and me[1] == y:
            im.alpha_composite(SPRITE, (me[0] * T - 2, me[1] * T + pad_top + T - 54))
    return im, sum(b in spots for b in boxes), len(boxes)

# ---------- each world's colours: floor a/b and its line, wall top / highlight / front / brick lines, sprinkles ----------
PALETTES = {
    2: (('#FFF8EC', '#FCEBD3'), '#F2DCC0', ('#F7D9A8', '#FCEBCB', '#E2B57A', '#D09F62'), ['#F49AB8', '#FFFFFF', '#B5835A', '#9ED9BE']),   # Bakery
    3: (('#F4FBF2', '#E4F3E0'), '#D3EACD', ('#BFE3C9', '#DDF2E3', '#8FC9A2', '#79B78D'), ['#F49AB8', '#FFD86A', '#FFFFFF', '#CBB4EE']),   # Flower shop
    4: (('#F2F8FE', '#E1EEFB'), '#CFE2F5', ('#C7E3F7', '#E3F1FB', '#8FBCE3', '#7AA8D2'), ['#F49AB8', '#FFD86A', '#9ED9BE', '#FFFFFF']),   # Toy room
    5: (('#E9E4F7', '#DCD4F0'), '#CCC2E6', ('#7E6BB0', '#9A89C8', '#5A4A8A', '#4C3D7A'), ['#FFFFFF', '#FFD86A', '#FFF1B8', '#C7E3F7']),   # Moon garden
}
def sheet_now(world=1):
    tiles = [floor_tile(0), floor_tile(1), heart_tile(), wall_tile(False, 1), wall_tile(True, 2)]
    # what you push: gifts in the Gift shop, each later world its own things (gen_items.py)
    tiles += [gift_tile(k) for k in KINDS] + [gift_tile(k, True) for k in KINDS] if world == 1 else items(world)
    out = Image.new('RGBA', (T * len(tiles), T))
    for i, t in enumerate(tiles): out.alpha_composite(t, (i * T, 0))
    return out

# ---------- write everything ----------
if __name__ == '__main__':
    levels = json.load(open(os.path.join(HERE, 'levels.json'), encoding='utf-8'))
    # the game's tile sheet: floor a, floor b, heart, wall top, wall with front, 4 gifts, 4 wrapped gifts
    sheet = sheet_now()
    sheet.save(os.path.join(HERE, 'art', 'tiles.png'))
    sheet.save(os.path.join(ROOT, 'public', 'assets', 'wrap_tiles.png'))
    base = (FLOOR, FLOOR_LINE, (WALL_TOP, WALL_HI, WALL_FRONT, WALL_BRICK), SPRINKLES)
    for n, (fl, line, walls, spr) in PALETTES.items():
        FLOOR, FLOOR_LINE, (WALL_TOP, WALL_HI, WALL_FRONT, WALL_BRICK), SPRINKLES = fl, line, walls, spr
        sheet_now(n).save(os.path.join(ROOT, 'public', 'assets', f'wrap_tiles_{n}.png'))
    FLOOR, FLOOR_LINE, (WALL_TOP, WALL_HI, WALL_FRONT, WALL_BRICK), SPRINKLES = base
    big = sheet.resize((sheet.width * 2, T * 2), Image.NEAREST); big.save(os.path.join(ASSETS, 'shove_tiles.png'))

    by = {lv['name']: lv for lv in levels}
    lv = by['Ribbon hall']; im, done, n = render(lv['rows'], lv['solution'][:14]); im.save(os.path.join(ASSETS, 'shove_play.png'))
    print('play', im.size, done, n)
    lv = by['Ribbon hall']; im, done, n = render(lv['rows'], lv['solution']); im.save(os.path.join(ASSETS, 'shove_done.png'))
    lv = by['Tidy row']; im, done, n = render(lv['rows'], lv['solution'][:7]); im.save(os.path.join(ASSETS, 'shove_race.png'))
    print('race', im.size, done, n)
    lv = by['Mind the corners']; im, _, _ = render(lv['rows'], ''); im.save(os.path.join(ASSETS, 'shove_daily.png'))
    print('daily', im.size)

    # the poster: everything at 2x, the girl pushing a gift towards a heart in a pink gift shop
    W, H = 350, 200
    p = Image.new('RGBA', (W // 2, H // 2), hx('#FCE3EE'))
    for y in range(H // 2):   # a soft wallpaper: vertical stripes and little hearts
        for x in range(W // 2):
            if (x // 8) % 2 == 0: px(p, x, y, '#FBD9E6')
    for (hx_, hy_) in ((14, 12), (54, 30), (100, 10), (140, 34), (164, 8), (30, 46), (120, 52)):
        for (x, y) in heart_mask(hx_, hy_, 3): px(p, x, y, '#F7B9CB')
    floor_y = 64
    for x in range(0, W // 2, T // 2):
        f = floor_tile((x // 22) % 2).resize((22, 22), Image.NEAREST)
        p.alpha_composite(f, (x, floor_y)); p.alpha_composite(floor_tile(((x // 22) + 1) % 2).resize((22, 22), Image.NEAREST), (x, floor_y + 22))
    p = p.resize((W, H), Image.NEAREST)
    # a stack of wrapped gifts on the right, a heart spot, the gift being pushed and the girl (all 2x)
    g = lambda k, w=False: gift_tile(k, w).resize((88, 88), Image.NEAREST)
    p.alpha_composite(g('butter', True), (262, 48)); p.alpha_composite(g('sky', True), (290, 100))
    # the app's live poster (src/ui/wrap/WrapPoster.tsx) draws the heart, the pushed gift and the girl over this
    p.save(os.path.join(ROOT, 'public', 'assets', 'wrap_poster_bg.png'))
    p.alpha_composite(heart_tile().resize((88, 88), Image.NEAREST), (214, 104))
    p.alpha_composite(g('mint'), (138, 104))
    p.alpha_composite(SPRITE.resize((96, 104), Image.NEAREST), (46, 90))
    p.save(os.path.join(ASSETS, 'shove_poster.png'))
    print('ok')
