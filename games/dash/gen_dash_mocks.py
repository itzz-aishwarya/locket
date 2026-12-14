"""Petal Dash mockups for the owner, rendered at the real screen size (844 x 390 = 422 x 195 art px at 2x, nearest
neighbour). Everything is built from the game's own sheets (run gen_dash_art.py first) plus the HUD in the app's UI
style (cream panels, 2-art-px ink ring = 4 screen px, chunky shadow, pink accents, pixel font).
Writes design/v2/assets/: dash_mock_play_<world>.png, dash_mock_map.png, dash_mock_boss.png, dash_mock_clear.png,
dash_poster.png (350 x 200).  Run: python games/dash/gen_dash_mocks.py"""
import json, math, os
from PIL import Image
from dash_lib import *
import dash_bg as BG
import dash_sprites as SP

T, VW, VH = 16, 422, 195
LAY = json.load(open(os.path.join(PUBLIC, 'dash_tiles.json'), encoding='utf-8'))['layout']
SPR = json.load(open(os.path.join(PUBLIC, 'dash_sprites.json'), encoding='utf-8'))['sprites']
SHEET = Image.open(os.path.join(PUBLIC, 'dash_sprites.png')).convert('RGBA')
TILES = {w: Image.open(os.path.join(PUBLIC, f'dash_tiles_{w}.png')).convert('RGBA') for w in ('candy', 'berry', 'tea', 'moon', 'sky', 'jungle', 'cove', 'forest') if os.path.exists(os.path.join(PUBLIC, f'dash_tiles_{w}.png'))}
AV = avatar()
HERO = SP.hero_frames(AV)

def cell(world, name, i=0):
    c, r = LAY[name]['cells'][i]; w, h = LAY[name].get('size', [16, 16])
    return TILES[world].crop((c * T, r * T, c * T + w, r * T + h))
def spr(name, f=0, flip=False):
    m = SPR[name]
    im = SHEET.crop((m['x'] + f * m['w'], m['y'], m['x'] + (f + 1) * m['w'], m['y'] + m['h']))
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
def shadow(im, x, y, w):
    for i in range(w): put(im, x + i, y, (58, 34, 48, 45))


# ---------- a level from a char map ----------
# '#' ground  '~' liquid surface  'w' liquid  '=' floating platform  '-' one-way  'G' gift  'E' bumped gift
# 'B' block  '^' hazard
def level(world, rows, oy):
    im = Image.new('RGBA', (VW, VH))
    R = len(rows); C = max(len(r) for r in rows)
    g = lambda x, y: (y >= R) or (0 <= y < R and (x < 0 and rows[y][0] == '#' or x >= C and rows[y][-1] == '#' or 0 <= x < len(rows[y]) and rows[y][x] == '#'))
    ch = lambda x, y: rows[y][x] if 0 <= y < R and 0 <= x < len(rows[y]) else '.'
    for y in range(R):
        for x in range(len(rows[y])):
            c = rows[y][x]; px_, py_ = x * T, y * T + oy
            t = None
            if c == '#':
                idx = sum(b for b, (dx, dy) in zip((1, 2, 4, 8), ((0, -1), (1, 0), (0, 1), (-1, 0))) if not g(x + dx, y + dy))
                t = cell(world, 'ground', idx)
                if idx == 0:
                    for k, (dx, dy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
                        if not g(x + dx, y + dy): t = cell(world, 'ground_inner', k)
                    if t is not None and (x * 7 + y * 3) % 11 == 0: t = cell(world, 'ground_alt', (x + y) % 2)
            elif c in '=-':
                l, r = ch(x - 1, y) == c, ch(x + 1, y) == c
                t = cell(world, 'float' if c == '=' else 'oneway', 3 if not l and not r else (0 if not l else (2 if not r else 1)))
            elif c == 'G': t = cell(world, 'gift', 0)
            elif c == 'E': t = cell(world, 'gift_empty')
            elif c == 'B': t = cell(world, 'block')
            elif c == '^': t = cell(world, 'hazard')
            elif c == '~': t = cell(world, 'liquid_top', 0)
            elif c == 'w': t = cell(world, 'liquid')
            if t: im.alpha_composite(t, (px_, py_)) if 0 <= px_ < VW and py_ > -T else None
    return im

def place(im, piece, x, y):
    """Paste with clipping (alpha_composite refuses negative offsets)."""
    sx, sy = max(0, -x), max(0, -y)
    if sx >= piece.width or sy >= piece.height: return
    im.alpha_composite(piece.crop((sx, sy, piece.width, piece.height)), (x + sx, y + sy))

def decor(im, world, items, oy):
    """items: (name, index, col, row_of_the_ground_tile) - the decor stands on top of that ground tile."""
    for (name, i, c, r) in items:
        p = cell(world, name, i)
        place(im, p, c * T, r * T + oy - p.height)


# ---------- the HUD, in the app's UI style ----------
CLOCK = ['.KKKKK.', 'KCCKCCK', 'KCCKCCK', 'KCCKKCK', 'KCCCCCK', 'KCCCCCK', '.KKKKK.']
PAUSE = ['KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK']
ARROW_L = ['....KK', '...KKK', '..KKKK', '.KKKKK', 'KKKKKK', '.KKKKK', '..KKKK', '...KKK', '....KK']
UPA = ['....K....', '...KKK...', '..KKKKK..', '.KKKKKKK.', 'KKKKKKKKK', '...KKK...', '...KKK...', '...KKK...']
def hud(im, hearts=23, lockets=(1, 0, 1), time='1:24', buttons=True, boss=None):
    # hearts
    panel(im, 6, 6, 50, 22)
    place(im, spr('heart', 0), 9, 8)
    text(im, 'x' + str(hearts), 23, 10, INK)
    # lockets
    panel(im, 56, 6, 110, 22)
    for i, got in enumerate(lockets):
        place(im, spr('locket', 0) if got else spr('locket_empty'), 57 + i * 17, 6)
    # timer
    panel(im, 116, 6, 154, 22)
    icon(im, CLOCK, 120, 10, {'K': INK, 'C': CREAM})
    text(im, time, 130, 10, INK)
    # pause
    panel(im, VW - 24, 6, VW - 8, 22)
    icon(im, PAUSE, VW - 18, 10, {'K': INK})
    if boss is not None:
        name, hp, mx = boss
        w = text_w(name) + 10 + mx * 9
        x0 = (VW - w) // 2 + 10
        panel(im, x0, 6, x0 + w, 22, face='#EFE6F7')
        text(im, name, x0 + 5, 10, INK)
        for i in range(mx):
            hm = heart(x0 + text_w(name) + 13 + i * 9, 13, 2)
            fill(im, hm, '#F06C9B' if i < hp else '#D9CCE0')
            fill(im, grow(hm, 1) - hm, INK)
    if buttons:
        for i, (bx, rows) in enumerate(((10, ARROW_L), (46, ARROW_L))):
            panel(im, bx, VH - 38, bx + 28, VH - 10, shadow=3)
            r = rows if i == 0 else [row[::-1] for row in rows]
            icon(im, r, bx + 11, VH - 29, {'K': INK})
        # the jump button: bigger, pink
        panel(im, VW - 48, VH - 44, VW - 10, VH - 10, face=PINK, base=PINKD, shadow=3)
        icon(im, UPA, VW - 33, VH - 33, {'K': INK})
        text(im, 'JUMP', VW - 40, VH - 22, INK)


# ---------- play screens ----------
def hero_at(im, frame, x, y):
    im.alpha_composite(frame, (x, y))

PLAY = {
    'candy': dict(
        rows=['..........................',
              '..........................',
              '..........................',
              '..........................',
              '...............G.G.......',
              '..........................',
              '..........................',
              '.....................---..',
              '..........................',
              '.............===..........',
              '##########.......#########',
              '##########~~~~~~~#########',
              '##########wwwwwww#########'],
        decor=[('decor_tall', 0, 2, 10), ('decor', 0, 4, 10), ('flower', 0, 5, 10), ('decor', 3, 7, 10), ('decor_big', 0, 21, 10), ('decor', 4, 24, 10), ('tuft', 0, 18, 10), ('decor_tall', 1, 0, 10), ('flower', 1, 9, 10)],
        hearts=[(150, 106), (164, 94), (178, 88), (192, 92)] + [(244, 46), (258, 46), (272, 46)],
        cam=(30, 140, 60)),
    'berry': dict(
        rows=['..........................',
              '..........................',
              '..........................',
              '..........................',
              '.................GEG......',
              '..........................',
              '..........................',
              '.........---..............',
              '...................====...',
              '..........................',
              '#######......^.....#######',
              '#######~~~~######~~#######',
              '#######wwww######ww#######'],
        decor=[('decor_tall', 0, 1, 10), ('decor', 0, 3, 10), ('flower', 0, 5, 10), ('decor', 2, 6, 10), ('decor', 1, 11, 10), ('decor_big', 0, 21, 10), ('decor', 4, 24, 10), ('fence', 0, 19, 10), ('decor_tall', 1, 15, 10)],
        hearts=[(140, 86), (154, 76), (168, 72), (182, 76)] + [(312, 108), (326, 108), (340, 108)],
        cam=(10, 200, 40)),
    'moon': dict(
        rows=['..........................',
              '..........................',
              '..........................',
              '..........................',
              '...........G..............',
              '..........................',
              '..........................',
              '...................====...',
              '..........................',
              '.......---................',
              '########.....######..#####',
              '########~~~~~######~~#####',
              '########wwwww######ww#####'],
        decor=[('decor_tall', 0, 1, 10), ('decor', 0, 3, 10), ('flower', 0, 5, 10), ('decor', 3, 14, 10), ('decor_big', 0, 15, 10), ('decor_tall', 3, 23, 10), ('decor', 1, 25, 10), ('tuft', 0, 6, 10)],
        hearts=[(130, 100), (144, 88), (158, 82), (172, 86)] + [(306, 92), (320, 92), (334, 92)],
        cam=(160, 60, 300)),
}
OY = VH - 13 * T   # -13: the top tile row is cut; ground (row 10) starts at y 147

def play(world):
    P = PLAY[world]
    im = BG.composite(world, P['cam'])
    lv = level(world, P['rows'], OY)
    # decorations stand behind the level's solid pieces but in front of the backgrounds
    dec = Image.new('RGBA', (VW, VH)); decor(dec, world, P['decor'], OY)
    im.alpha_composite(dec); im.alpha_composite(lv)
    gy = 10 * T + OY   # the ground's top
    for i, (x, y) in enumerate(P['hearts']): im.alpha_composite(spr('heart', 1 if i % 4 == 2 else 0), (x, y))
    if world == 'candy':
        place(im, spr('locket', 1), 342, 7 * T + OY - 18)
        place(im, spr('lemon', 0), 330, gy - 16); shadow(im, 333, gy, 10)
        place(im, spr('bee', 0), 262, 74)
        place(im, spr('sparkle', 2), 200, 86); place(im, spr('sparkle', 0), 208, 98)
        place(im, spr('dust', 0), 96, gy - 8); place(im, spr('dust', 1), 106, gy - 7)
        hero_at(im, HERO['jump'][0], 120, 60)
        place(im, spr('sparkle', 1), 117, 64)
    elif world == 'berry':
        place(im, spr('frog', 2), 90, gy - 22)
        place(im, spr('puff', 1), 150, 7 * T + OY - 16)
        place(im, spr('bee', 1), 360, 62)
        place(im, spr('locket', 2), 296, 8 * T + OY - 34)
        place(im, spr('checkpoint', 1), 360, gy - 32)
        place(im, spr('heart', 0), 270, 4 * T + OY - 30); place(im, spr('sparkle', 2), 278, 4 * T + OY - 22)
        hero_at(im, HERO['fall'][0], 186, 34)
        place(im, spr('sparkle', 1), 218, 40)
        place(im, spr('umbrella', 0), 64, 7 * T + OY - 18)
    else:
        place(im, spr('frog', 0), 330, gy - 16)
        place(im, spr('lemon', 1), 210, gy - 16)
        place(im, spr('locket', 3), 316, 7 * T + OY - 20)
        place(im, spr('wand', 0), 176, 4 * T + OY - 18)
        f = SP.hero_float(AV)
        place(im, f, 236, 34)
        place(im, spr('sparkle', 3), 228, 44)
    hud(im, hearts={'candy': 23, 'berry': 41, 'moon': 67}[world], lockets={'candy': (1, 0, 0), 'berry': (1, 1, 0), 'moon': (1, 1, 1)}[world],
        time={'candy': '0:48', 'berry': '1:12', 'moon': '2:05'}[world])
    return im


# ---------- the world map ----------
WORLD_COL = {'candy': ('#FBDDE9', '#F4C2D8', '#E7B8CB'), 'berry': ('#C9EBC4', '#A8DE9A', '#86C08F'),
             'tea': ('#FCE9D3', '#F5D7A6', '#DDB27A'), 'moon': ('#8C80C4', '#6F64AE', '#56498E'),
             'sky': ('#D8E3EE', '#A9B8CC', '#7F8FB0'), 'jungle': ('#B9E58A', '#7CC26B', '#4E9A4E'), 'cove': ('#F8EBCC', '#F2DDB0', '#D9BE8A'), 'forest': ('#2F6B3A', '#1F4A2A', '#163A20')}
def face_pin(im, cx, bottom):
    """The player's marker: her face (the app's head crop) in a cream circle with the ink ring, pointing down."""
    head = AV.crop((6, 3, 28, 25))
    r = 13; cy = bottom - r - 6
    disc = ell(cx, cy, r, r)
    tip = poly([(cx - 6, cy + 8), (cx + 6, cy + 8), (cx, bottom)])
    fill(im, shift(grow(disc | tip, 2), 0, 2), (58, 34, 48, 70))
    fill(im, disc | tip, PINK); fill(im, grow(disc | tip, 2) - (disc | tip), INK)
    inner = ell(cx, cy, r - 2, r - 2)
    fill(im, inner, PINKL)
    for y in range(22):
        for x in range(22):
            p = head.getpixel((x, y))
            if p[3] and (cx - 11 + x, cy - 11 + y) in inner: put(im, cx - 11 + x, cy - 11 + y, p)

def map_screen():
    im = Image.new('RGBA', (VW, VH), hx('#C7E3F7'))
    for y in range(VH):   # a calm sky-blue sea with soft ripples
        for x in range(VW):
            if (y % 14 == 7) and (x + y * 5) % 46 < 7: put(im, x, y, '#DCEEFA')
    isl = [('candy', 60, 108, 52, 46), ('berry', 160, 116, 50, 44), ('tea', 262, 104, 50, 44), ('moon', 362, 114, 52, 46)]
    lay = BG.Layer(); lay.im = im
    for (w, cx, cy, rx, ry) in isl:
        mk = ell(cx, cy, rx, ry) | ell(cx - rx * .4, cy - ry * .55, rx * .55, ry * .5) | ell(cx + rx * .45, cy - ry * .45, rx * .5, ry * .5)
        cliff = shift(mk, 0, 9) - mk
        lay.shape(cliff, WORLD_COL[w][2], None, None, mix(WORLD_COL[w][2], INK, .4))
        lay.shape(mk, WORLD_COL[w][0], lite(WORLD_COL[w][0], .5), WORLD_COL[w][1], mix(WORLD_COL[w][2], INK, .35))
    props = [('candy', 'decor_big', 0, 40, 90), ('candy', 'decor_tall', 0, 84, 92), ('candy', 'decor_tall', 1, 18, 112), ('candy', 'decor', 0, 96, 130),
             ('berry', 'decor_big', 0, 180, 96), ('berry', 'decor_tall', 0, 136, 98), ('berry', 'decor', 1, 196, 134), ('berry', 'decor', 2, 124, 136),
             ('tea', 'decor_big', 0, 262, 86), ('tea', 'decor_tall', 0, 232, 94), ('tea', 'decor_tall', 1, 294, 92), ('tea', 'decor', 0, 300, 132),
             ('moon', 'decor_big', 0, 364, 92), ('moon', 'decor_tall', 3, 330, 100), ('moon', 'decor', 0, 398, 128), ('moon', 'decor_tall', 0, 400, 100)]
    for (w, name, i, x, yb) in props:
        p = cell(w, name, i); place(im, p, x - p.width // 2, yb - p.height)
    nodes = [(30, 128), (52, 116), (74, 132), (98, 118),
             (130, 118), (150, 134), (172, 122), (196, 114),
             (228, 112), (250, 126), (274, 116), (296, 112),
             (330, 122), (352, 136), (376, 126), (400, 116)]
    def dot(x, y):
        d = rbox(x - 1, y - 1, x + 2, y + 2, 1)
        fill(im, grow(d, 1) - d, INK); fill(im, d, CREAM)
    for (a, b) in zip(nodes, nodes[1:]):
        n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
        for k in range(1, n):
            t = k / n; dot(round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t + math.sin(t * math.pi) * 3))
    done = 6
    for i, (x, y) in enumerate(nodes):
        boss = i % 4 == 3
        face = PINK if i < done else (BUTTER if i == done else '#EFE8F0')
        s = 7 if boss else 6
        mk = ell(x, y, s, s * .85)
        fill(im, shift(grow(mk, 2), 0, 2), (58, 34, 48, 70)); fill(im, mk, face)
        fill(im, {(xx, yy) for (xx, yy) in mk if yy > y + 2}, mix(face, INK, .15)); fill(im, grow(mk, 2) - mk, INK)
        if boss:
            c = shift(BG.cloud_mask(0, 0, 2.2), x, y + 1)
            fill(im, c, '#B3A6CF' if i >= done else '#D2C8E8'); fill(im, edge(c), INK)
        else:
            text(im, str(i % 4 + 1), x - 2, y - 4, INK)
        if i < done:   # stars earned
            for k in range(3):
                st = star(x - 6 + k * 6, y + 10, 2.8, 1.3)
                fill(im, st, GOLD[0] if (i + k) % 5 else '#E9DFEA'); fill(im, grow(st, 1) - st, INK)
    face_pin(im, nodes[done][0], nodes[done][1] - 7)
    for (w, cx, cy, rx, ry) in isl:
        nm = {'candy': 'CANDY CLOUDS', 'berry': 'STRAWBERRY FIELDS', 'tea': 'TEACUP TOWN', 'moon': 'MOONLIT GARDEN'}[w]
        tw = text_w(nm); x0 = cx - tw // 2 - 4; y0 = cy + ry + 14
        x0 = max(4, min(VW - tw - 12, x0))
        panel(im, x0, y0, x0 + tw + 8, y0 + 12, face='#FFFFFF' if w != 'moon' else '#EFE8FA', shadow=2)
        text(im, nm, x0 + 4, y0 + 3, INK)
    # header: back, title, lockets and hearts
    panel(im, 6, 6, 22, 22)
    icon(im, ['...KK', '..KK.', '.KK..', 'KK...', '.KK..', '..KK.', '...KK'], 11, 10, {'K': INK})
    tw = text_w('PETAL DASH', bold=True)
    panel(im, VW // 2 - tw // 2 - 8, 6, VW // 2 + tw // 2 + 8, 22, face=PINK, base=PINKD)
    text(im, 'PETAL DASH', VW // 2 - tw // 2, 10, INK, bold=True)
    panel(im, VW - 62, 6, VW - 8, 22)
    place(im, spr('heart', 0), VW - 59, 8); text(im, 'x248', VW - 45, 10, INK)
    panel(im, VW - 104, 6, VW - 68, 22)
    place(im, spr('locket', 0), VW - 104, 6); text(im, '14', VW - 86, 10, INK)
    # the selected level's card + play button, bottom right
    return im


# ---------- the boss fight ----------
def boss_screen():
    im = BG.composite('candy', (90, 30, 200))
    # a stormy tint over the candy sky
    tint = Image.new('RGBA', (VW, VH), (120, 100, 160, 80)); im.alpha_composite(tint)
    rows = ['..........................',
            '..........................',
            '..........................',
            '..........................',
            '..........................',
            '..........................',
            '...===..............===...',
            '..........................',
            '.........---..---.........',
            '..........................',
            '##########################',
            '##########################',
            '##########################']
    dec = Image.new('RGBA', (VW, VH))
    decor(dec, 'candy', [('decor_tall', 0, 1, 10), ('decor', 1, 7, 10), ('decor', 0, 18, 10), ('decor_tall', 1, 24, 10)], OY)
    im.alpha_composite(dec); im.alpha_composite(level('candy', rows, OY))
    place(im, spr('boss_big', 0), 262, 26)
    place(im, spr('bolt'), 150, 96); place(im, spr('bolt'), 300, 104)
    for (x, y) in ((206, 120), (250, 126), (276, 112), (196, 98), (320, 92)): place(im, spr('raindrop'), x, y)
    gy = 10 * T + OY
    place(im, spr('puff', 2), 120, gy - 16)
    hero_at(im, HERO['jump'][0], 112, 6 * T + OY - 20)
    place(im, spr('dust', 0), 64, 6 * T + OY - 8); place(im, spr('dust', 2), 74, 6 * T + OY - 6)
    for (x, y) in ((40, 140), (60, 132), (340, 136)): place(im, spr('heart', 0), x, y)
    hud(im, hearts=31, lockets=(1, 1, 0), time='3:10', boss=('CRANKY CLOUD', 3, 5))
    return im


# ---------- level clear ----------
def clear_screen():
    im = play('berry')
    dim = Image.new('RGBA', (VW, VH), (90, 58, 87, 120)); im.alpha_composite(dim)
    x0, y0, x1, y1 = 112, 34, 310, 182
    panel(im, x0, y0, x1, y1, shadow=4)
    # the ribbon banner across the top
    bw = 150; bx = (VW - bw) // 2; byy = 22
    for side in (-1, 1):
        tx = bx - 14 if side < 0 else bx + bw + 2
        tail = poly([(tx, byy + 6), (tx + 12, byy + 6), (tx + 12, byy + 20), (tx, byy + 20), (tx + 5, byy + 13)]) if side < 0 else poly([(tx, byy + 6), (tx + 12, byy + 6), (tx + 7, byy + 13), (tx + 12, byy + 20), (tx, byy + 20)])
        fill(im, tail, PINKD); fill(im, edge(tail), INK)
    rb = box(bx, byy, bx + bw, byy + 18)
    fill(im, rb, '#F49AB8'); fill(im, box(bx, byy + 1, bx + bw, byy + 2), '#FFC2D6'); fill(im, box(bx, byy + 15, bx + bw, byy + 17), '#E0789E')
    fill(im, grow(rb, 1) - rb, INK)
    tw = text_w('LEVEL CLEAR!', bold=True)
    text(im, 'LEVEL CLEAR!', VW // 2 - tw // 2, byy + 6, WHITE, bold=True, outline=INK)
    # three big stars
    for k, (sx, sy, r) in enumerate(((VW // 2 - 30, 64, 9), (VW // 2, 58, 11), (VW // 2 + 30, 64, 9))):
        st = star(sx, sy, r, r * .5)
        fill(im, shift(st, 0, 2), (58, 34, 48, 60)); fill(im, st, GOLD[0])
        fill(im, {(x, y) for (x, y) in st if y > sy + r * .2 or x > sx + r * .4}, GOLD[1])
        fill(im, {(x, y) for (x, y) in st if (x - sx + r * .3) ** 2 + (y - sy + r * .3) ** 2 < r * .6}, GOLD[2])
        fill(im, grow(st, 1) - st, INK)
    # the results: hearts, lockets, time
    rows_y = (84, 108, 132)
    for y in rows_y: fill(im, box(x0 + 14, y + 19, x1 - 14, y + 20), '#F2E4EA')
    place(im, up(spr('heart', 0), 1), x0 + 20, rows_y[0] + 3); text(im, 'HEARTS', x0 + 38, rows_y[0] + 5, INK); text(im, '41/50', x1 - 20 - text_w('41/50'), rows_y[0] + 5, PINKD, bold=False)
    text(im, 'LOCKETS', x0 + 38, rows_y[1] + 5, INK)
    for i in range(3): place(im, spr('locket', 0) if i < 2 else spr('locket_empty'), x1 - 66 + i * 16, rows_y[1])
    place(im, spr('locket', 0), x0 + 18, rows_y[1])
    icon(im, CLOCK, x0 + 22, rows_y[2] + 5, {'K': INK, 'C': CREAM}); text(im, 'TIME', x0 + 38, rows_y[2] + 5, INK); text(im, '1:12', x1 - 20 - text_w('1:12'), rows_y[2] + 5, INK)
    text(im, 'BEST!', x1 - 54 - text_w('1:12'), rows_y[2] + 5, PINKD)
    # buttons: replay, map, next
    by = y1 - 22
    panel(im, x0 + 14, by, x0 + 34, by + 14)
    icon(im, ['..KKK.K', '.K...KK', 'K...KKK', 'K......', 'K.....K', '.K...K.', '..KKK..'], x0 + 21, by + 4, {'K': INK})
    panel(im, x0 + 42, by, x0 + 62, by + 14)
    icon(im, ['...K...', '..KKK..', '.KKKKK.', 'KKKKKKK', '.KK.KK.', '.KK.KK.', '.KKKKK.'], x0 + 49, by + 4, {'K': INK})
    tw = text_w('NEXT', bold=True)
    panel(im, x1 - 22 - tw - 16, by, x1 - 14, by + 14, face=PINK, base=PINKD)
    text(im, 'NEXT', x1 - 22 - tw - 8, by + 4, INK, bold=True)
    icon(im, ['K...', 'KK..', 'KKK.', 'KKKK', 'KKK.', 'KK..', 'K...'], x1 - 26, by + 4, {'K': INK})
    # the hero cheering beside the panel, petals and sparkles
    place(im, HERO['jump'][0], 330, 100)
    place(im, spr('goal', 0), 360, 147 - 48 + 1)
    for (x, y, f) in ((100, 50, 2), (322, 40, 1), (92, 150, 0), (318, 170, 3), (60, 90, 2), (380, 70, 1)): place(im, spr('sparkle', f), x, y)
    for (x, y, c) in ((80, 30, '#F7B9CB'), (350, 28, '#FFFFFF'), (40, 120, '#FFE6A1'), (372, 140, '#C3E8D2'), (96, 176, '#F7B9CB')):
        fill(im, {(x, y), (x + 1, y), (x, y + 1)}, c)
    return im


# ---------- the Games-tab poster (350 x 200 = 175 x 100 art px at 2x) ----------
def poster():
    """Hero mid-jump past an arc of hearts over Candy Clouds; the top-left 100 x 20 art px stays calm for the title."""
    PW, PH = 175, 100
    sky, far, near = BG.layers('candy')
    im = Image.new('RGBA', (PW, PH))
    im.alpha_composite(sky.crop((0, 40, PW, 40 + PH)))
    im.alpha_composite(far.crop((230, 60, 230 + PW, 60 + PH)))
    im.alpha_composite(near.crop((120, 76, 120 + PW, 76 + PH)))
    rows = ['.' * 12] * 5 + ['############', '############']
    oy = PH - 7 * T + 12
    gy = 5 * T + oy
    dec = Image.new('RGBA', (PW, PH))
    for (name, i, c, x) in (('decor_tall', 0, 0, 4), ('decor', 3, 0, 26), ('flower', 0, 0, 44), ('decor_big', 0, 0, 128), ('decor', 0, 0, 108), ('flower', 1, 0, 160)):
        p = cell('candy', name, i); place(dec, p, x, gy - p.height)
    im.alpha_composite(dec)
    im.alpha_composite(level('candy', rows, oy).crop((0, 0, PW, PH)))
    for i, (x, y) in enumerate(((96, 36), (110, 27), (124, 23), (138, 27), (152, 36))):
        place(im, spr('heart', 1 if i == 3 else 0), x, y)
    place(im, spr('sparkle', 2), 116, 18); place(im, spr('sparkle', 0), 92, 30); place(im, spr('sparkle', 1), 158, 46)
    place(im, spr('bee', 0), 152, 6)
    place(im, spr('lemon', 0), 86, gy - 16)
    place(im, spr('dust', 0), 30, gy - 8); place(im, spr('dust', 2), 22, gy - 6)
    place(im, HERO['jump'][0], 50, 21)
    return up(im, 2)


if __name__ == '__main__':
    for w in ('candy', 'berry', 'moon'):
        up(play(w)).save(os.path.join(MOCKS, f'dash_mock_play_{w}.png')); print('play', w)
    up(map_screen()).save(os.path.join(MOCKS, 'dash_mock_map.png')); print('map')
    up(boss_screen()).save(os.path.join(MOCKS, 'dash_mock_boss.png')); print('boss')
    up(clear_screen()).save(os.path.join(MOCKS, 'dash_mock_clear.png')); print('clear')
    poster().save(os.path.join(MOCKS, 'dash_poster.png')); print('poster')
