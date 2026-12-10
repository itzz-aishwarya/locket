"""Petal Dash tiles: each world's ground autotile and its props (platforms, blocks, gift blocks, hazards, liquids,
decorations), all 16 x 16 art px cells (tall decorations 16 x 32, the big one 32 x 32). sheet(world) lays them out as
dash_tiles.json describes. Drawn in the games/shove style (ink outline, light from the top left, flat pastels)."""
import math
from PIL import Image
from dash_lib import *

T = 16
WORLDS = ['candy', 'berry', 'tea', 'moon']
NAMES = {'candy': 'Candy Clouds', 'berry': 'Strawberry Fields', 'tea': 'Teacup Town', 'moon': 'Moonlit Garden'}

# ---------- each world's ground: cap (frosting / grass / tablecloth / moss) over a body ----------
P = {
    'candy': dict(cap=('#FFFFFF', '#FFF0F5', '#F2D3E0'), capline='#E9A3BC', capshape='drip',
                  body=('#F9C6D6', '#FCE0E9', '#EFA4BE'), fillc=('#FFF6EE', '#F2DCCB'),
                  dots=['#9ED9BE', '#FFD86A', '#B9A0E0', '#FFFFFF']),
    'berry': dict(cap=('#A8DE9A', '#CFF0C0', '#7FC277'), capline='#5E9E5E', capshape='grass',
                  body=('#E7B394', '#F3CDB4', '#CF9478'), fillc=None, dots=['#CF9478', '#F3CDB4']),
    'tea': dict(cap=('#FFFFFF', '#FFFFFF', '#F4DCE6'), capline='#E98AA8', capshape='lace',
                body=('#F5D7A6', '#FCE9C8', '#DDB27A'), fillc=None, dots=['#D9A96A']),
    'moon': dict(cap=('#9FD9D0', '#C8F0E8', '#78BDB6'), capline='#4E7F8E', capshape='moss',
                 body=('#8E7DC6', '#A898DA', '#7362AE'), fillc=None, dots=['#FFF1B8', '#C7E3F7']),
}

def capd(world, x):
    s = P[world]['capshape']
    x %= 16
    if s == 'drip': return [4, 4, 5, 7, 8, 7, 5, 4, 4, 4, 5, 6, 6, 5, 4, 4][x]
    if s == 'grass': return [4, 5, 5, 4, 3, 4, 5, 4, 4, 5, 5, 4, 3, 4, 5, 4][x]
    if s == 'lace': return 5 + (1 if x % 4 in (1, 2) else 0)
    return [4, 4, 5, 5, 4, 3, 4, 5, 5, 4, 4, 5, 4, 3, 4, 4][x]

def body_px(world, x, y, alt=0):
    """The body's pattern at tile-local (x, y): repeats every 16 px both ways."""
    p = P[world]; b = p['body'][0]
    if world == 'candy':                       # layered cake: pink sponge with a cream filling, sprinkles
        if y in (10, 11): return p['fillc'][0] if y == 10 else p['fillc'][1]
        if (x, y) in ((3, 4), (4, 4)): return p['dots'][0]
        if (x, y) in ((11, 2), (11, 3)): return p['dots'][1]
        if (x, y) in ((8, 6), (9, 6)): return p['dots'][2]
        if (x, y) in ((13, 14), (14, 14)): return p['dots'][2]
        if (x, y) in ((5, 14),): return p['dots'][1]
    if world == 'berry':                       # soft soil with little pebbles and seeds
        if (x, y) in ((3, 5), (4, 5), (3, 6), (4, 6)) or (x, y) in ((11, 11), (12, 11), (11, 12)): return p['body'][2]
        if (x, y) in ((3, 4), (11, 10)): return p['body'][1]
        if (x, y) in ((9, 3), (6, 13)): return '#F7D9C6'
    if world == 'tea':                         # shortbread with docking holes
        for (hx_, hy_) in ((4, 4), (12, 4), (8, 11), (0, 11)):
            if (x, y) == (hx_, hy_): return p['dots'][0]
            if (x, y) == (hx_ - 1, hy_ - 1) or (x, y) == (hx_, hy_ - 1) or (x, y) == (hx_ - 1, hy_): return mix(b, p['dots'][0], .35)
    if world == 'moon':                        # night soil with star flecks
        if (x, y) in ((4, 4),): return p['dots'][0]
        if (x, y) in ((12, 10), (11, 10), (13, 10), (12, 9), (12, 11)): return p['dots'][0] if (x, y) == (12, 10) else p['body'][1]
        if (x, y) in ((7, 14), (2, 11)): return p['body'][2]
    return b

def ground(world, exp='', inner=None, alt=0):
    """One ground tile. exp: which sides face open air ('u', 'r', 'd', 'l'); inner: 'tl'/'tr'/'bl'/'br' for a
    solid tile whose diagonal neighbour on that corner is open. Built on a 3 x 3 tile neighbourhood so outlines,
    rounded corners and the cap run on into the next tile."""
    def cell(i, j):
        if (i, j) == (0, 0): return True
        if i == 0: return ('u' if j < 0 else 'd') not in exp
        if j == 0: return ('l' if i < 0 else 'r') not in exp
        corner = ('t' if j < 0 else 'b') + ('l' if i < 0 else 'r')
        return cell(i, 0) and cell(0, j) and inner != corner
    V = {(x, y) for j in (-1, 0, 1) for i in (-1, 0, 1) if cell(i, j) for y in range(j * T, j * T + T) for x in range(i * T, i * T + T)}
    for (a, b, sx, sy) in (('u', 'l', 0, 0), ('u', 'r', 15, 0), ('d', 'l', 0, 15), ('d', 'r', 15, 15)):
        if a in exp and b in exp:   # round the convex corner
            dx, dy = (1 if sx == 0 else -1), (1 if sy == 0 else -1)
            for (i, j) in ((0, 0), (1, 0), (0, 1)): V.discard((sx + dx * i, sy + dy * j))
    inb = lambda x, y: -T <= x < 2 * T and -T <= y < 2 * T
    O = {(x, y) for (x, y) in V if any(inb(x + dx, y + dy) and (x + dx, y + dy) not in V for dx, dy in N4)}
    p = P[world]
    im = Image.new('RGBA', (T, T))
    for y in range(T):
        for x in range(T):
            if (x, y) not in V: continue
            if (x, y) in O: put(im, x, y, K); continue
            d = 0
            while (x, y - d - 1) in V and d < 40: d += 1
            # d: solid pixels above this one (0 = right under the open air, i.e. under the outline at d=0)
            up_open = inb(x, y - d - 1) and (x, y - d - 1) not in V
            c = None
            cd = capd(world, x)
            if up_open and d <= cd:
                c = p['cap'][0]
                if d == 1: c = p['cap'][1]
                if (x + 1, y) in O or (x + 2, y) in O and d > 1: c = p['cap'][2]
                if d == cd: c = p['cap'][2]
                if world == 'tea' and d > 1 and d < cd:   # gingham tablecloth
                    c = '#F9C9D8' if ((x // 2) + (y // 2)) % 2 else '#FFFFFF'
                    if d == cd - 1: c = '#FFFFFF'
            elif up_open and d == cd + 1:
                c = p['capline']
            else:
                c = body_px(world, x, y, alt)
                if (x - 1, y) in O: c = p['body'][1]
                if (x + 1, y) in O or (x + 2, y) in O or (x, y + 1) in O or (x, y + 2) in O: c = p['body'][2]
                if world == 'candy' and y in (10, 11) and c in (p['body'][1], p['body'][2]): c = p['fillc'][1]
            put(im, x, y, c)
    if inner:   # tuck a pixel of outline into the inner corner
        cx, cy = (0 if 'l' in inner else 15), (0 if 't' in inner else 15)
        put(im, cx, cy, K)
    return im

