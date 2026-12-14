"""Wrap It Up! in the boy theme, "Cargo Crew" (decision 96): the same puzzles with crates pushed onto X marks, in five boy
worlds (Cargo Bay, Pirate Hold, Jungle Camp, Robot Factory, Space Dock). Writes public/assets/wrap_tiles_boy_N.png in the
same 13-tile layout as the girls' sheets (floor a, floor b, target, wall top, wall front, 4 crates, 4 placed crates).
Run: python games/shove/gen_art_boy.py"""
import os
from PIL import Image
import gen_art as G
from gen_art import T, K, hx, mix, px, rect

TARGET, TARGET_LINE, TARGET_HI = '#FFE6A1', '#F2C46B', '#FFF6D6'
WORLDS = {
    1: dict(floor=('#D8E3EE', '#CBD8E6'), line='#A9B8CC', wall=('#93A4BB', '#C5D3E0', '#55658A', '#3F4C70'),
            crates=[('#5E9AD6', '#FFE6A1'), ('#E8536A', '#FFE6A1'), ('#FFB36B', '#2F3B5C'), ('#7CC26B', '#FFE6A1')], rivet='#7F8FB0'),
    2: dict(floor=('#C99A62', '#B98A54'), line='#A67A47', wall=('#8A5A3A', '#B68560', '#6B4228', '#4A2E1C'),
            crates=[('#A67A47', '#2F3B5C'), ('#E8536A', '#FFE6A1'), ('#5E9AD6', '#FFE6A1'), ('#FFD86A', '#2F3B5C')], rivet='#6B4228'),
    3: dict(floor=('#9ED98A', '#8FCB7C'), line='#7CC26B', wall=('#4E9A4E', '#7CC26B', '#2F6B3A', '#1F4A2A'),
            crates=[('#C99A62', '#2F6B3A'), ('#FFB36B', '#2F3B5C'), ('#8FC1EA', '#2F3B5C'), ('#E8536A', '#FFE6A1')], rivet='#4E9A4E'),
    4: dict(floor=('#C5D3E0', '#B9C7D6'), line='#93A4BB', wall=('#55658A', '#7F8FB0', '#3F4C70', '#2F3B5C'),
            crates=[('#93A4BB', '#2EE6D6'), ('#FF4FA3', '#FFE6A1'), ('#2EE6D6', '#2F3B5C'), ('#FFE6A1', '#2F3B5C')], rivet='#55658A'),
    5: dict(floor=('#2E3A74', '#283266'), line='#1F2A5A', wall=('#3F3F75', '#55658A', '#2A2F55', '#1A1D3A'),
            crates=[('#D8E3EE', '#3F7FD0'), ('#5E9AD6', '#FFE6A1'), ('#A58BC8', '#FFE6A1'), ('#FFB36B', '#2F3B5C')], rivet='#1A1D3A'),
}

def floor_tile(alt, p):
    im = Image.new('RGBA', (T, T)); rect(im, 0, 0, T, T, p['floor'][alt])
    rect(im, 0, T - 1, T, T, p['line']); rect(im, T - 1, 0, T, T, p['line'])
    for (x, y) in ((6, 6), (36, 36)) if alt else ((36, 6), (6, 36)):   # rivets / pegs in the corners
        px(im, x, y, p['rivet']); px(im, x + 1, y, p['rivet']); px(im, x, y + 1, p['rivet']); px(im, x + 1, y + 1, mix(p['floor'][alt], '#FFFFFF', .4))
    return im

def target_tile():
    """An X mark in a yellow ring: where a crate goes."""
    im = Image.new('RGBA', (T, T)); cx, cy = 22, 22
    ring = {(x, y) for y in range(T) for x in range(T) if 11 ** 2 <= (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= 14 ** 2}
    for p in ring: px(im, *p, TARGET)
    for (x, y) in ring:
        if any((x + dx, y + dy) not in ring for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): px(im, x, y, TARGET_LINE)
    for i in range(-6, 7):
        for k in (-1, 0, 1):
            px(im, cx + i + k, cy + i, TARGET); px(im, cx + i + k, cy - i, TARGET)
    for i in range(-6, 7):
        px(im, cx + i - 2, cy + i, TARGET_LINE); px(im, cx + i - 2, cy - i, TARGET_LINE)
    px(im, cx - 10, cy - 8, TARGET_HI); px(im, cx - 9, cy - 9, TARGET_HI)
    return im

def crate_tile(body, strap, placed=False):
    lite, shade, deep = mix(body, '#FFFFFF', .45), mix(body, '#2F3B5C', .18), mix(body, '#2F3B5C', .32)
    s_lite, s_shade = mix(strap, '#FFFFFF', .4), mix(strap, '#1F2A45', .25)
    im = Image.new('RGBA', (T, T))
    for x in range(6, 39): px(im, x, 41, (47, 59, 92, 60)); px(im, x, 42, (47, 59, 92, 35))
    if placed:   # a green glow from under the crate
        for x in range(3, 42):
            for y in range(5, 42):
                if not (5 <= x <= 38 and 7 <= y <= 39): px(im, x, y, (124, 194, 107, 150))
    x0, x1, y0, y1 = 6, 38, 8, 40
    rect(im, x0, y0, x1, y1, body)
    rect(im, x1 - 6, y0, x1, y1, shade); rect(im, x0, y1 - 4, x1, y1, deep)
    rect(im, x0, y0, x1, y0 + 2, lite); rect(im, x0, y0, x0 + 2, y1, lite)
    for y in (y0 + 10, y1 - 12):                     # planks
        rect(im, x0 + 2, y, x1 - 2, y + 1, deep)
    for x in (x0 + 10, x1 - 11):                     # the straps
        rect(im, x, y0, x + 4, y1, strap); rect(im, x, y0, x + 1, y1, s_lite); rect(im, x + 3, y0, x + 4, y1, s_shade)
    for (rx, ry) in ((x0 + 3, y0 + 3), (x1 - 5, y0 + 3), (x0 + 3, y1 - 5), (x1 - 5, y1 - 5)):   # corner bolts
        px(im, rx, ry, K); px(im, rx + 1, ry, K); px(im, rx, ry + 1, K); px(im, rx + 1, ry + 1, s_lite)
    for x in range(x0 - 1, x1 + 1): px(im, x, y0 - 1, K); px(im, x, y1, K)
    for y in range(y0 - 1, y1 + 1): px(im, x0 - 1, y, K); px(im, x1, y, K)
    if placed:   # a tick stencil and sparkles
        for i, (dx, dy) in enumerate(((0, 0), (1, 1), (2, 2), (3, 1), (4, 0), (5, -1), (6, -2), (7, -3))):
            for k in range(2): px(im, 17 + dx, 25 + dy + k, '#FBFDFF')
        for (sx, sy) in ((2, 3), (40, 2), (41, 26)):
            for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): px(im, sx + dx, sy + dy, '#FFFFFF')
    return im

def wall_tile(front, seed, p):
    import random
    top, hi, fr, brick = p['wall']
    im = Image.new('RGBA', (T, T)); rnd = random.Random(seed)
    top_h = T - 12 if front else T
    rect(im, 0, 0, T, top_h, top)
    rect(im, 2, 2, T - 2, 4, hi); rect(im, 2, 2, 4, top_h - 2, hi)
    for (x, y) in ((8, 8), (T - 10, 8), (8, top_h - 10), (T - 10, top_h - 10)):   # rivets on the top face
        px(im, x, y, brick); px(im, x + 1, y, brick); px(im, x, y + 1, brick); px(im, x + 1, y + 1, hi)
    if front:
        rect(im, 0, top_h, T, T, fr)
        rect(im, 0, top_h, T, top_h + 1, K)
        rect(im, 0, top_h + 5, T, top_h + 6, brick)
        for x in (10, 32): rect(im, x, top_h + 1, x + 1, top_h + 5, brick)
        rect(im, 21, top_h + 6, 22, T, brick)
        rect(im, 0, T - 1, T, T, K)
    return im

def sheet(n):
    p = WORLDS[n]
    tiles = [floor_tile(0, p), floor_tile(1, p), target_tile(), wall_tile(False, 1, p), wall_tile(True, 2, p)]
    tiles += [crate_tile(b, s) for (b, s) in p['crates']] + [crate_tile(b, s, True) for (b, s) in p['crates']]
    out = Image.new('RGBA', (T * len(tiles), T))
    for i, t in enumerate(tiles): out.alpha_composite(t, (i * T, 0))
    return out

if __name__ == '__main__':
    for n in WORLDS:
        sheet(n).save(os.path.join(G.ROOT, 'public', 'assets', f'wrap_tiles_boy_{n}.png'))
    big = sheet(1).resize((T * 13 * 2, T * 2), Image.NEAREST); big.save(os.path.join(G.ASSETS, 'shove_tiles_boy.png'))
    print('boy sheets ok')
