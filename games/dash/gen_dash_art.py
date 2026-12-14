"""Petal Dash game art: tile sheets, parallax backgrounds, sprites and the hero reference.

1 art px = 1 game px; the game draws everything at 2x in its 844 x 390 view, so a 16 x 16 tile is 32 screen px.
Writes:
  public/assets/dash_tiles_<world>.png   128 x 128 sheet per world, 16 x 16 cells (layout in dash_tiles.json)
  public/assets/dash_tiles.json          the cell layout (the same for all four worlds)
  public/assets/dash_bg_<world>.png      3 parallax layers per world, each 422 x 195, stacked top to bottom
                                         (sky: opaque; far and near: transparent above), all seamless left to right
  public/assets/dash_sprites.png/.json   every animated thing, frames packed in rows (rects in the JSON)
  design/v2/assets/dash_hero_ref.png     the hero's poses with the default avatar (idle, run, jump, fall, float)
  design/v2/assets/dash_sheet_*.png      enlarged previews of the sheets for the owner
Worlds: candy (Candy Clouds), berry (Strawberry Fields), tea (Teacup Town), moon (Moonlit Garden).
Modules: dash_lib (helpers, font, UI), dash_tiles (ground autotile), dash_props (platforms, blocks, hazards),
dash_decor (decorations), dash_bg (parallax), dash_sprites (sprites + hero).
Run: python games/dash/gen_dash_art.py"""
import json, os
from PIL import Image
from dash_lib import *
from dash_tiles import ground
from dash_props import gift, gift_empty, strip_cut, float_strip, oneway_strip, block, mid_alt, hazard, liquid
from dash_decor import DECOR, tuft, small_flower, signpost, fence, bush
import dash_sprites as SP
import dash_bg as BG
import dash_boy as BOY   # the boy theme's worlds (decision 95)

T = 16
WORLDS = ['candy', 'berry', 'tea', 'moon']
NAMES = {'candy': 'Candy Clouds', 'berry': 'Strawberry Fields', 'tea': 'Teacup Town', 'moon': 'Moonlit Garden'}

# ---------- the tile sheet: 8 x 8 cells of 16 px ----------
# ground autotile index = sum of the open sides: 1 up, 2 right, 4 down, 8 left (cell = index: row 0-1)
LAYOUT = {
    'ground': {'cells': [[i % 8, i // 8] for i in range(16)],
               'note': 'index = open sides: 1 up + 2 right + 4 down + 8 left; index 0 is the solid middle'},
    'ground_inner': {'cells': [[0, 2], [1, 2], [2, 2], [3, 2]], 'note': 'solid tile whose diagonal tl / tr / bl / br is open'},
    'ground_alt': {'cells': [[4, 2], [5, 2]], 'note': 'middle (index 0) variants with a buried treat, to break repeats'},
    'block': {'cells': [[6, 2]], 'note': 'solid block'},
    'gift_empty': {'cells': [[7, 2]], 'note': 'gift block after it was bumped (solid)'},
    'float': {'cells': [[0, 3], [1, 3], [2, 3], [3, 3]], 'note': 'floating platform left, middle, right, single; solid; art fills the top 10-13 px'},
    'oneway': {'cells': [[4, 3], [5, 3], [6, 3], [7, 3]], 'note': 'jump-through platform left, middle, right, single; collide with the top 6 px only from above'},
    'gift': {'cells': [[0, 4], [1, 4]], 'note': 'gift block, 2-frame twinkle (hold frame 0, flash frame 1 for ~150 ms every ~1.5 s)'},
    'hazard': {'cells': [[2, 4]], 'note': 'hurts on touch; hitbox x 2-14, y 5-16'},
    'liquid_top': {'cells': [[3, 4], [4, 4]], 'note': 'jam / syrup / tea / pond surface, 2-frame wave (~400 ms); hurts below y 6'},
    'liquid': {'cells': [[5, 4]], 'note': 'liquid body'},
    'tuft': {'cells': [[6, 4]], 'note': 'decor'},
    'flower': {'cells': [[7, 4], [6, 5], [7, 5]], 'note': 'decor: small flowers'},
    'decor': {'cells': [[i, 5] for i in range(6)], 'note': 'small decor (16 x 16), stands on the cell bottom'},
    'decor_tall': {'cells': [[i, 6] for i in range(4)], 'size': [16, 32], 'note': 'tall decor (16 x 32): cells (x, 6)-(x, 7)'},
    'decor_big': {'cells': [[4, 6]], 'size': [32, 32], 'note': 'big decor (32 x 32): cells (4, 6)-(5, 7)'},
    'signpost': {'cells': [[6, 6]], 'size': [16, 32], 'note': 'heart signpost, 16 x 32'},
    'fence': {'cells': [[7, 6]], 'note': 'decor'},
    'bush': {'cells': [[7, 7]], 'note': 'decor'},
}

def tile_sheet(w):
    s = Image.new('RGBA', (128, 128))
    at = lambda c, r, im: s.alpha_composite(im, (c * T, r * T))
    for i in range(16):
        exp = ''.join(side for b, side in enumerate('urdl') if i >> b & 1)
        at(i % 8, i // 8, ground(w, exp))
    for k, inner in enumerate(('tl', 'tr', 'bl', 'br')): at(k, 2, ground(w, '', inner))
    at(4, 2, mid_alt(w, 0)); at(5, 2, mid_alt(w, 1)); at(6, 2, block(w)); at(7, 2, gift_empty())
    for k, im in enumerate(strip_cut(lambda W: float_strip(w, W))): at(k, 3, im)
    for k, im in enumerate(strip_cut(lambda W: oneway_strip(w, W))): at(4 + k, 3, im)
    at(0, 4, gift(0)); at(1, 4, gift(1)); at(2, 4, hazard(w))
    at(3, 4, liquid(w, 'top0')); at(4, 4, liquid(w, 'top1')); at(5, 4, liquid(w, 'body'))
    at(6, 4, tuft(w)); at(7, 4, small_flower(w, 0))
    d = DECOR[w]
    for k, f in enumerate(d['small']): at(k, 5, f())
    at(6, 5, small_flower(w, 1)); at(7, 5, small_flower(w, 0).transpose(Image.FLIP_LEFT_RIGHT))
    for k, f in enumerate(d['tall']): at(k, 6, f())
    at(4, 6, d['big']()); at(6, 6, signpost(w)); at(7, 6, fence(w)); at(7, 7, bush(w))
    return s


def preview(im, scale, bg, path, label=None):
    """An enlarged copy on a flat background with a faint cell grid, for the owner."""
    big = Image.new('RGBA', (im.width * scale, im.height * scale), hx(bg))
    big.alpha_composite(up(im, scale))
    big.save(path)


if __name__ == '__main__':
    tiles = {}
    for w in WORLDS:
        tiles[w] = tile_sheet(w)
        tiles[w].save(os.path.join(PUBLIC, f'dash_tiles_{w}.png'))
    for w in BOY.BOY_WORLDS:
        tiles[w] = BOY.tile_sheet(w)
        tiles[w].save(os.path.join(PUBLIC, f'dash_tiles_{w}.png'))
    bsky = {'sky': '#A6D0F0', 'jungle': '#B9E58A', 'cove': '#D3E7F7', 'forest': '#1A2350'}
    pv = Image.new('RGBA', (4 * 128 * 3 + 5 * 12, 128 * 3 + 24), hx('#FFFBF6'))
    for i, w in enumerate(BOY.BOY_WORLDS):
        cell = Image.new('RGBA', (128 * 3, 128 * 3), hx(bsky[w])); cell.alpha_composite(up(tiles[w], 3))
        pv.alpha_composite(cell, (12 + i * (128 * 3 + 12), 12))
    pv.save(os.path.join(MOCKS, 'dash_sheet_tiles_boy.png'))
    json.dump({'tile': 16, 'columns': 8, 'rows': 8, 'worlds': WORLDS, 'names': NAMES, 'layout': LAYOUT},
              open(os.path.join(PUBLIC, 'dash_tiles.json'), 'w', encoding='utf-8'), indent=1)
    # the owner's preview: the 4 sheets side by side at 3x on each world's sky colour
    sky = {'candy': '#FCE3EE', 'berry': '#DDF0FA', 'tea': '#FFF1E0', 'moon': '#4A4A86'}
    pv = Image.new('RGBA', (4 * 128 * 3 + 5 * 12, 128 * 3 + 24), hx('#FFFBF6'))
    for i, w in enumerate(WORLDS):
        cell = Image.new('RGBA', (128 * 3, 128 * 3), hx(sky[w])); cell.alpha_composite(up(tiles[w], 3))
        pv.alpha_composite(cell, (12 + i * (128 * 3 + 12), 12))
    pv.save(os.path.join(MOCKS, 'dash_sheet_tiles.png'))
    if os.environ.get('SCRATCH'):
        for w in WORLDS: preview(tiles[w], 5, sky[w], os.path.join(os.environ['SCRATCH'], f'tiles_{w}.png'))
    print('tiles ok')

    # ---------- parallax backgrounds ----------
    for w in WORLDS + BOY.BOY_WORLDS:
        BG.stacked(w).save(os.path.join(PUBLIC, f'dash_bg_{w}.png'))
    json.dump({'layer': [BG.W, BG.H], 'order': ['sky', 'far', 'near'], 'speed': [0.1, 0.3, 0.6],
               'note': 'each dash_bg_<world>.png holds the 3 layers stacked top to bottom; sky is opaque, far / near are '
                       'transparent above their hills; every layer tiles seamlessly left to right; draw at 2x'},
              open(os.path.join(PUBLIC, 'dash_bg.json'), 'w', encoding='utf-8'), indent=1)
    print('backgrounds ok')

    # ---------- sprites ----------
    SP.build()
    sheet, meta = SP.pack()
    sheet.save(os.path.join(PUBLIC, 'dash_sprites.png'))
    json.dump({'sheet': 'dash_sprites.png', 'note': 'frames sit side by side from (x, y), each w x h; all art faces left / front',
               'sprites': meta}, open(os.path.join(PUBLIC, 'dash_sprites.json'), 'w', encoding='utf-8'), indent=1)
    pv = Image.new('RGBA', (sheet.width * 4 + 24, sheet.height * 4 + 24), hx('#DDF0FA'))
    pv.alpha_composite(up(sheet, 4), (12, 12)); pv.save(os.path.join(MOCKS, 'dash_sheet_sprites.png'))
    print('sprites ok', sheet.size)

    # ---------- the hero reference: every pose with the default avatar, 3x, labelled ----------
    av = avatar()
    fr = SP.hero_frames(av)
    poses = [('IDLE', fr['idle']), ('RUN', fr['run']), ('JUMP', fr['jump']), ('FALL', fr['fall']), ('FLOAT', [SP.hero_float(av)])]
    S3, GAP = 3, 8
    widths = [sum(f.width for f in fs) + GAP * (len(fs) - 1) for _, fs in poses]
    Wd = sum(widths) + 24 * (len(poses) - 1) + 40
    ref = Image.new('RGBA', (Wd, 78 + 30), hx('#FFF4F7'))
    x = 20
    for (name, fs), w in zip(poses, widths):
        text(ref, name, x, 4, INK, bold=True)
        fx = x
        for f in fs:
            floor = 78 + 22 - 2
            fy = floor - f.height - (6 if name in ('JUMP', 'FALL') else 0) - (8 if name == 'FLOAT' else 0)
            rect(ref, fx + 6, floor, fx + f.width - 6, floor + 1, (90, 58, 87, 60))
            ref.alpha_composite(f, (fx, fy)); fx += f.width + GAP
        x += w + 24
    up(ref, S3).save(os.path.join(MOCKS, 'dash_hero_ref.png'))
    print('hero ok', ref.size)
