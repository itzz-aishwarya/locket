"""Petal Dash: the pieces the game draws its own live bits over (run gen_dash_art.py first).
Writes public/assets/:
  dash_map.png         the world map (422 x 195): sea, 4 islands with their props, the dotted path and the island
                       names; the game adds the level nodes, stars, the face pin and the header on top
  dash_poster_bg.png   the Games-card poster (350 x 200) without the hero, the hearts and the bee, which the card animates
Run: python games/dash/gen_dash_extra.py"""
import math, os
from PIL import Image
from dash_lib import *
import dash_bg as BG
from gen_dash_mocks import VW, VH, T, WORLD_COL, cell, place, level, spr

# the level nodes (same places as the approved mockup); the game reads the same list (src/games/dash/map.ts)
NODES = [(30, 128), (52, 116), (74, 132), (98, 118),
         (130, 118), (150, 134), (172, 122), (196, 114),
         (228, 112), (250, 126), (274, 116), (296, 112),
         (330, 122), (352, 136), (376, 126), (400, 116)]


BOY_OF = {'candy': 'sky', 'berry': 'jungle', 'tea': 'cove', 'moon': 'forest'}
BOY_NAMES = {'sky': 'SKY BASE', 'jungle': 'JUNGLE', 'cove': 'PIRATE COVE', 'forest': 'NIGHT FOREST'}

def map_bg(boy=False):
    im = Image.new('RGBA', (VW, VH), hx('#C7E3F7'))
    for y in range(VH):
        for x in range(VW):
            if (y % 14 == 7) and (x + y * 5) % 46 < 7: put(im, x, y, '#DCEEFA')
    isl = [('candy', 60, 108, 52, 46), ('berry', 160, 116, 50, 44), ('tea', 262, 104, 50, 44), ('moon', 362, 114, 52, 46)]
    if boy: isl = [(BOY_OF[w], cx, cy, rx, ry) for (w, cx, cy, rx, ry) in isl]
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
        p = cell(BOY_OF[w] if boy else w, name, i); place(im, p, x - p.width // 2, yb - p.height)

    def dot(x, y):
        d = rbox(x - 1, y - 1, x + 2, y + 2, 1)
        fill(im, grow(d, 1) - d, INK); fill(im, d, CREAM)
    for (a, b) in zip(NODES, NODES[1:]):
        n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
        for k in range(1, n):
            t = k / n; dot(round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t + math.sin(t * math.pi) * 3))
    for (w, cx, cy, rx, ry) in isl:
        nm = {'candy': 'CANDY CLOUDS', 'berry': 'STRAWBERRY FIELDS', 'tea': 'TEACUP TOWN', 'moon': 'MOONLIT GARDEN', **BOY_NAMES}[w]
        tw = text_w(nm); x0 = cx - tw // 2 - 4; y0 = cy + ry + 14
        x0 = max(4, min(VW - tw - 12, x0))
        panel(im, x0, y0, x0 + tw + 8, y0 + 12, face='#FFFFFF' if w not in ('moon', 'forest') else '#EFE8FA', shadow=2)
        text(im, nm, x0 + 4, y0 + 3, INK)
    return im


def poster_bg(boy=False):
    """gen_dash_mocks.poster() without the hero, the heart arc and the bee (the card animates those)."""
    PW, PH = 175, 100
    w = 'sky' if boy else 'candy'
    sky, far, near = BG.layers(w)
    im = Image.new('RGBA', (PW, PH))
    im.alpha_composite(sky.crop((0, 40, PW, 40 + PH)))
    im.alpha_composite(far.crop((230, 60, 230 + PW, 60 + PH)))
    im.alpha_composite(near.crop((120, 76, 120 + PW, 76 + PH)))
    rows = ['.' * 12] * 5 + ['############', '############']
    oy = PH - 7 * T + 12
    gy = 5 * T + oy
    dec = Image.new('RGBA', (PW, PH))
    for (name, i, c, x) in (('decor_tall', 0, 0, 4), ('decor', 3, 0, 26), ('flower', 0, 0, 44), ('decor_big', 0, 0, 128), ('decor', 0, 0, 108), ('flower', 1, 0, 160)):
        p = cell(w, name, i); place(dec, p, x, gy - p.height)
    im.alpha_composite(dec)
    im.alpha_composite(level(w, rows, oy).crop((0, 0, PW, PH)))
    place(im, spr('robot' if boy else 'lemon', 0), 86, gy - 16)
    return up(im, 2)


if __name__ == '__main__':
    import dash_boy  # registers the later worlds' backgrounds
    both = Image.new('RGBA', (VW * 2, VH)); both.alpha_composite(map_bg(), (0, 0)); both.alpha_composite(map_bg(True), (VW, 0))
    both.save(os.path.join(PUBLIC, 'dash_map.png')); print('map ok (two pages)')
    poster_bg().save(os.path.join(PUBLIC, 'dash_poster_bg.png')); print('poster bg ok')
    poster_bg(True).save(os.path.join(PUBLIC, 'dash_poster_bg_boy.png')); print('boy poster bg ok')
