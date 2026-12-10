"""Petal Dash decorations, per world: 8 small (16 x 16), 4 tall (16 x 32), 1 big (32 x 32), plus a signpost, a fence
and a bush. Everything stands on the bottom edge of its cell (place it in the cell above the ground)."""
import math
from PIL import Image
from dash_lib import *
from dash_tiles import P

GREEN = ('#8ED07A', '#6DBE6A', '#B6E6A4')
GREEN2 = ('#6DBE6A', '#4E9E4E', '#8ED07A')

def stem(a, x, y0, y1, c=GREEN2):
    for y in range(y0, y1):
        a.px[(x, y)] = c[0]; a.px[(x + 1, y)] = c[1]
def leaf(a, cx, cy, rx=2.6, ry=1.5, c=GREEN):
    """A leaf; it gets a dark-green edge instead of the ink so small ones stay light."""
    a.part(ell(cx, cy, max(rx, 2.4), max(ry, 1.6)), c[0], c[1], c[2], line_col=mix(c[1], INK, .45))
def flower(a, cx, cy, petal, centre='#FFD86A', r=2.2, n=5):
    m = set()
    for i in range(n):
        ang = math.radians(-90 + i * 360 / n)
        m |= ell(cx + math.cos(ang) * r, cy + math.sin(ang) * r, 1.9, 1.9)
    a.part(m, petal, mix(petal, INK, .18), lite(petal, .5))
    a.part(ell(cx, cy, 1.3, 1.3), centre, None, None, line=False)
def glow(im, mask_im, c=(255, 241, 184), a=70, r=2):
    """A soft halo around everything drawn on mask_im (for the night world)."""
    al = mask_im.getchannel('A')
    pts = {(x, y) for y in range(mask_im.height) for x in range(mask_im.width) if al.getpixel((x, y)) > 0}
    halo = grow(pts, r) - pts
    for (x, y) in halo:
        if 0 <= x < im.width and 0 <= y < im.height: put(im, x, y, c + (a,))
def flat_bottom(m, y=15): return {(x, yy) for (x, yy) in m if yy <= y}
def sparkle(a, x, y, c='#FFFFFF', arm='#FFF1B8'):
    a.px[(x, y)] = c
    for dx, dy in N4: a.px[(x + dx, y + dy)] = arm


# ---------- shared ----------
def tuft(world):
    a = Art(16, 16); cap = P[world]['cap']
    if world in ('candy', 'tea'):   # a cream dollop with a cherry
        a.part(flat_bottom(ell(8, 14, 5.5, 3) | ell(8, 11.5, 3.8, 2.6) | ell(8, 9.5, 2.2, 1.8)), '#FFFFFF', '#F2D3E0', '#FFFFFF')
        a.part(ell(8.5, 6.5, 2, 2), '#E0495E', '#B8323F', '#FF9AA8'); a.dots([(9, 3), (10, 3)], K)
    else:
        c = GREEN if world == 'berry' else ('#9FD9D0', '#78BDB6', '#C8F0E8')
        for pts in ([(3, 15), (5, 8), (7, 15)], [(6, 15), (8.5, 5), (11, 15)], [(9, 15), (12, 9), (14, 15)]):
            a.part(poly(pts), c[0], c[1], c[2])
    return a.image()

def small_flower(world, k):
    a = Art(16, 16)
    petal = {'candy': ('#F49AB8', '#CBB4EE'), 'berry': ('#FFFFFF', '#F7B9CB'), 'tea': ('#F7B9CB', '#FFE6A1'), 'moon': ('#C7E3F7', '#E3CCF7')}[world][k]
    stem(a, 7, 8, 16); leaf(a, 5, 12, 2.4, 1.3); leaf(a, 11, 11, 2.4, 1.3)
    flower(a, 8, 6, petal, '#FFD86A' if petal != '#FFE6A1' else '#F49AB8')
    return a.image()

def signpost(world):
    a = Art(16, 32)
    wood = ('#EBC79E', '#D4A675', '#F7DEC0') if world != 'moon' else ('#D9C6E6', '#B9A0D2', '#EEE4F6')
    a.part(box(7, 18, 10, 32), *wood)
    a.part(rbox(1, 9, 15, 19, 1), *wood)
    a.part(heart(8, 14, 2), '#F06C9B', '#C94F7E', '#FFC2D6')
    for (x, y) in ((12, 13), (12, 14), (12, 15), (13, 14)): a.px[(x, y)] = INK   # a little arrow tip
    a.px[(11, 14)] = INK
    flower(a, 3, 9, '#FFFFFF' if world != 'candy' else '#C3E8D2')
    return a.image()

def fence(world):
    a = Art(16, 16)
    c = ('#FFFFFF', '#E6DDE8', '#FFFFFF') if world in ('candy', 'tea') else (('#EBC79E', '#D4A675', '#F7DEC0') if world == 'berry' else ('#D9C6E6', '#B9A0D2', '#EEE4F6'))
    a.part(box(0, 7, 16, 10), *c)
    for x in (2, 10):
        a.part(poly([(x, 16), (x, 5), (x + 2, 3), (x + 4, 5), (x + 4, 16)]), *c)
    a.part(box(0, 12, 16, 14) - box(2, 12, 6, 14) - box(10, 12, 14, 14), *c)
    return a.image()

def bush(world):
    a = Art(16, 16)
    c = {'candy': ('#F7B9CB', '#E98AA8', '#FFE3EC'), 'berry': GREEN, 'tea': ('#C3E8D2', '#9CCFB4', '#E3F5EA'), 'moon': ('#7FA8C9', '#5E86AA', '#A6C8E3')}[world]
    a.part(flat_bottom(ell(8, 12, 7.5, 4.5) | ell(5, 9, 4, 4) | ell(10.5, 8, 4.5, 4.5)), *c)
    berry = {'candy': '#FFFFFF', 'berry': '#F0566E', 'tea': '#F7B9CB', 'moon': '#FFF1B8'}[world]
    for (x, y) in ((5, 9), (10, 7), (12, 12), (7, 12)): a.px[(x, y)] = berry; a.px[(x + 1, y)] = mix(berry, INK, .2)
    return a.image()


# ---------- Candy Clouds ----------
def gumdrop(c):
    a = Art(16, 16)
    a.part(flat_bottom(ell(8, 13, 6, 6.5)), c, mix(c, INK, .2), lite(c, .55), band=2)
    a.dots([(6, 9), (9, 8), (11, 11), (5, 12), (8, 12)], '#FFFFFF')
    return a.image()
def wrapped_candy():
    a = Art(16, 16)
    a.part(poly([(0, 7), (4, 10), (0, 14)]), '#CBB4EE', '#B49ADE', '#E3D6F7')
    a.part(poly([(16, 7), (12, 10), (16, 14)]), '#CBB4EE', '#B49ADE', '#E3D6F7')
    a.part(ell(8, 10.5, 5, 4.5), None, '#F2B740', '#FFF1B8', fill=lambda x, y: '#F49AB8' if (x + y) % 4 < 2 else '#FFE6A1')
    return a.image()
def mini_cupcake():
    a = Art(16, 16)
    a.part(poly([(3, 10), (13, 10), (11.5, 16), (4.5, 16)]), '#C7E3F7', '#9FC8EA', '#E3F1FB')
    a.dots([(x, y) for x in (6, 8, 10) for y in (12, 13, 14)], '#9FC8EA')
    a.part(ell(8, 9, 6, 3.2) | ell(8, 6.5, 4, 2.6), '#FFE3EC', '#F4B6CB', '#FFFFFF')
    a.part(ell(8.5, 3.5, 2, 2), '#E0495E', '#B8323F', '#FF9AA8')
    a.dots([(5, 8), (10, 7), (7, 6)], '#9ED9BE'); a.dots([(9, 9), (4, 10)], '#FFD86A')
    return a.image()
def heart_cookie():
    a = Art(16, 16)
    a.part(heart(8, 9, 5), '#F4CC8C', '#DDA866', '#FCE3B4')
    a.part(heart(8, 9, 3), '#F7B9CB', '#E98AA8', '#FFE3EC', line=False)
    a.dots([(6, 8), (10, 10), (8, 12)], '#FFFFFF')
    return a.image()
def lollipop():
    a = Art(16, 32)
    a.part(box(7, 13, 9, 32), '#FFFFFF', '#E6DDE8', None)
    def swirl(x, y):
        dx, dy = x + .5 - 8, y + .5 - 8
        r, t = math.hypot(dx, dy), math.atan2(dy, dx)
        return '#F49AB8' if (r * 1.1 + t * 1.6) % 4.4 < 2.2 else '#FFFFFF'
    a.part(ell(8, 8, 7, 7), None, None, None, fill=swirl)
    for (x, y) in ell(8, 8, 7, 7):   # light from the top left: a soft shine, shade on the bottom right
        if (x + .5 - 6) ** 2 + (y + .5 - 6) ** 2 < 3 and a.px[(x, y)] != K: a.px[(x, y)] = '#FFFFFF'
    a.part(poly([(5, 13), (11, 13), (13, 16), (3, 16)]) - box(0, 0, 16, 13), '#CBB4EE', '#B49ADE', '#E3D6F7')   # a bow
    return a.image()
def candy_cane():
    a = Art(16, 32)
    m = box(9, 6, 13, 32)
    ring = {(x, y) for (x, y) in ell(7, 7, 6, 6) if y <= 7} - ell(7, 7, 2.2, 2.2)
    m |= ring | box(1, 7, 5, 11)
    a.part(m, None, None, None, fill=lambda x, y: '#F06C9B' if (x + y) % 6 < 2 else '#FFFFFF')
    for (x, y) in m:
        if a.px[(x, y)] != K and ((x + 1, y) not in m or (x + 2, y) not in m) and a.px[(x, y)] == '#FFFFFF': a.px[(x, y)] = '#EADCE6'
    return a.image()
def ice_cream():
    a = Art(16, 32)
    cone = poly([(2.5, 17), (13.5, 17), (8, 32)])
    a.part(cone, '#F4CC8C', '#DDA866', '#FCE3B4')
    a.dots([(x, y) for (x, y) in cone if (x + y) % 4 == 0 and (x - y) % 4 == 0 and a.px[(x, y)] != K], '#DDA866')
    a.part(ell(8, 15, 6.5, 3.5), '#C3E8D2', '#9CCFB4', '#FFFFFF')
    a.part(ell(8, 10, 5.5, 4.5), '#F7B9CB', '#E98AA8', '#FFE3EC')
    a.part(ell(8.5, 4.5, 2.2, 2.2), '#E0495E', '#B8323F', '#FF9AA8')
    a.dots([(6, 8), (10, 11), (4, 15), (11, 15)], '#FFFFFF'); a.dots([(8, 12), (6, 14)], '#FFD86A')
    return a.image()
def cotton_candy():
    a = Art(16, 32)
    a.part(box(7, 14, 9, 32), '#FFFFFF', '#E6DDE8')
    a.part(ell(8, 8, 6.5, 6) | ell(4.5, 11, 3.5, 3) | ell(11.5, 11, 3.5, 3) | ell(8, 3, 4, 3), '#E3CCF7', '#C9AEEA', '#F4EAFF')
    a.part(ell(6, 6, 3.5, 3) | ell(9, 4, 3, 2.5), '#FCD3E1', '#F4B6CB', '#FFFFFF')
    return a.image()
def candy_tree():
    a = Art(32, 32)
    a.part(box(14, 16, 18, 32), None, None, None, fill=lambda x, y: '#F06C9B' if (x + y) % 6 < 2 else '#FFFFFF')
    crown = ell(16, 12, 12, 8) | ell(8, 14, 7, 6) | ell(24, 14, 7, 6) | ell(12, 6, 7, 5.5) | ell(21, 6, 7, 5.5)
    crown = {(x, y) for (x, y) in crown if 0 <= x < 32 and 0 <= y < 32}
    a.part(crown, '#FCD3E1', '#F4B6CB', '#FFFFFF', band=2)
    a.part(ell(10, 8, 4, 3) | ell(16, 5, 4, 3), '#FFE3EC', None, None, line=False)
    for (x, y) in ((8, 13), (22, 10), (15, 15), (25, 16), (13, 9)): a.px[(x, y)] = '#FFFFFF'
    for (x, y, c) in ((19, 11, '#9ED9BE'), (6, 17, '#FFD86A'), (12, 18, '#CBB4EE'), (26, 12, '#FFD86A')): a.px[(x, y)] = c; a.px[(x + 1, y)] = c
    return a.image()


# ---------- Strawberry Fields ----------
def strawberry(a, cx, cy, s=1.0):
    m = poly([(cx - 3.5 * s, cy - 2 * s), (cx + 3.5 * s, cy - 2 * s), (cx + 3 * s, cy + 1 * s), (cx, cy + 4 * s), (cx - 3 * s, cy + 1 * s)]) | ell(cx, cy - 1 * s, 3.6 * s, 2.4 * s)
    a.part(m, '#F0566E', '#C93D55', '#FF95A6')
    for (dx, dy) in ((-1.5, -1), (1.5, -1), (0, 1), (-2, 0.5), (2, 0.5)):
        p = (round(cx + dx * s - .5), round(cy + dy * s - .5))
        if a.px.get(p) not in (K, None): a.px[p] = '#FFE3A0'
    lv = {(round(cx - .5) + dx, round(cy - 3 * s - .5) + dy) for dx, dy in ((-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (0, -1), (-1, 1), (1, 1))}
    a.part(lv, '#6DBE6A', None, None, line=False)
def berry_plant():
    a = Art(16, 16)
    leaf(a, 4, 11, 3.5, 2); leaf(a, 12, 10, 3.5, 2); leaf(a, 8, 8, 2.5, 3)
    strawberry(a, 5, 13, .8); strawberry(a, 11.5, 13, .7)
    return a.image()
def big_strawberry():
    a = Art(16, 16)
    strawberry(a, 8, 10, 1.45)
    return a.image()
def daisy():
    a = Art(16, 16); stem(a, 7, 9, 16); leaf(a, 11, 12, 2.6, 1.4)
    flower(a, 8, 6, '#FFFFFF', '#FFD86A', r=2.8, n=6)
    return a.image()
def tulip():
    a = Art(16, 16); stem(a, 7, 8, 16); leaf(a, 4.5, 12, 2.8, 1.4); leaf(a, 11.5, 13, 2.8, 1.4)
    a.part(poly([(4, 2), (6, 4), (8, 1), (10, 4), (12, 2), (12, 7), (10, 9), (6, 9), (4, 7)]), '#F7B9CB', '#E98AA8', '#FFE3EC')
    return a.image()
def red_mushroom():
    a = Art(16, 16)
    a.part(box(6, 10, 10, 16), '#FFF6EE', '#EADFD5', '#FFFFFF')
    a.part(flat_bottom(ell(8, 10, 7, 6), 10), '#F0566E', '#C93D55', '#FF95A6')
    a.dots([(5, 7), (6, 7), (10, 6), (11, 6), (8, 9), (12, 9)], '#FFFFFF')
    return a.image()
def clover():
    a = Art(16, 16); stem(a, 7, 9, 16)
    for (cx, cy) in ((5.5, 6.5), (10.5, 6.5), (8, 3.5)): a.part(heart(round(cx), round(cy), 2), '#8ED07A', '#6DBE6A', '#B6E6A4')
    return a.image()
def sunflower():
    a = Art(16, 32); stem(a, 7, 10, 32); leaf(a, 4, 20, 3.5, 1.8); leaf(a, 12, 25, 3.5, 1.8)
    m = set()
    for i in range(10):
        ang = math.radians(i * 36)
        m |= ell(8 + math.cos(ang) * 4, 7 + math.sin(ang) * 4, 2.2, 2.2)
    a.part(m, '#FFD86A', '#F2B740', '#FFF1B8')
    a.part(ell(8, 7, 3, 3), '#B5835A', '#8E6040', '#D19C70')
    a.dots([(7, 6), (9, 8)], '#D19C70')
    return a.image()
def heart_balloon():
    a = Art(16, 32)
    for y in range(13, 32): a.px[(8 + (1 if (y // 4) % 2 else 0), y)] = '#B9A0D2'
    leaf(a, 5, 29, 3, 1.6); leaf(a, 12, 30, 3, 1.6)
    a.part(heart(8, 7, 5), '#F06C9B', '#C94F7E', '#FFC2D6', band=2)
    a.dots([(5, 4), (5, 5), (6, 4)], '#FFFFFF')
    a.part({(7, 13), (8, 13), (9, 13), (8, 14)}, '#C94F7E', None, None, line=False)
    return a.image()
def berry_stalk():
    a = Art(16, 32); stem(a, 7, 4, 32)
    for (cx, cy) in ((4, 9), (12, 14), (4, 21), (11, 25)): leaf(a, cx, cy, 3.4, 1.8)
    strawberry(a, 11, 8, .75); strawberry(a, 4.5, 15, .75); strawberry(a, 12, 20, .7)
    flower(a, 8, 3, '#FFFFFF', '#FFD86A', r=1.8)
    return a.image()
def berry_bush():
    a = Art(32, 32)
    crown = ell(16, 20, 15, 11) | ell(9, 16, 8, 8) | ell(22, 14, 9, 9) | ell(15, 10, 8, 7)
    crown = {(x, y) for (x, y) in crown if 0 <= x < 32 and y < 32}
    a.part(crown, *GREEN, band=2)
    for (x, y) in ((8, 20), (14, 14), (24, 22), (20, 9), (11, 27), (27, 15)):
        for (dx, dy) in ((0, 0), (1, 0), (0, 1)): a.px[(x + dx, y + dy)] = '#6DBE6A'
    for (cx, cy) in ((10, 15), (22, 13), (16, 24), (26, 22), (6, 24)): strawberry(a, cx, cy, .7)
    flower(a, 16, 9, '#FFFFFF', '#FFD86A', r=1.6)
    return a.image()


# ---------- Teacup Town ----------
def teacup():
    a = Art(16, 16)
    a.part(ell(8, 14.5, 7, 1.8), '#FFFFFF', '#E6DDE8')
    a.part(ell(13, 9.5, 2.6, 2.4) - ell(13, 9.5, 1, 1), '#F7B9CB', '#E98AA8')
    a.part(flat_bottom(ell(7.5, 8, 6, 6), 13) - box(0, 0, 16, 7), '#F7B9CB', '#E98AA8', '#FFE3EC')
    a.part(ell(7.5, 7.5, 5.5, 1.4), '#C98F6B', None, None)
    a.dots([(5, 10), (9, 11), (7, 12)], '#FFFFFF')
    return a.image()
def sugar_stack():
    a = Art(16, 16)
    for (x, y) in ((2, 10), (8, 10), (5, 4)):
        a.part(rbox(x, y, x + 7, y + 6, 1), '#FFFFFF', '#E6DDE8', '#FFFFFF')
        a.px[(x + 2, y + 2)] = '#EEE6F0'
    return a.image()
def macaron_stack():
    a = Art(16, 16)
    for y, (c, s) in zip((9, 2), (('#C3E8D2', '#9CCFB4'), ('#F7B9CB', '#E98AA8'))):
        a.part(ell(8, y + 4.5, 6.5, 2.5), c, s)
        a.part(box(2, y + 2, 14, y + 4), '#FFF6EE', '#EADFD5', None)
        a.part(ell(8, y + 1.5, 6.5, 2.5), c, s, '#FFFFFF')
    return a.image()
def teapot():
    a = Art(16, 16)
    a.part(poly([(12, 9), (15, 6), (16, 6), (14, 12)]), '#C7E3F7', '#9FC8EA')
    a.part(ell(2.5, 10.5, 2.4, 2.6) - ell(2.5, 10.5, 1, 1.2), '#C7E3F7', '#9FC8EA')
    a.part(flat_bottom(ell(8, 10.5, 6, 5.5)), '#C7E3F7', '#9FC8EA', '#E3F1FB', band=2)
    a.part(ell(8, 5.5, 3.5, 1.6), '#C7E3F7', '#9FC8EA')
    a.part(ell(8, 3.5, 1.5, 1.5), '#F7B9CB', '#E98AA8')
    a.part(heart(8, 11, 1), '#F7B9CB', None, None, line=False)
    return a.image()
def jam_cookie():
    a = Art(16, 16)
    a.part(flat_bottom(ell(8, 9.5, 6.5, 6.5)), '#F4CC8C', '#DDA866', '#FCE3B4', band=2)
    a.part(heart(8, 9, 2), '#F0566E', '#C93D55', '#FF95A6')
    return a.image()
def rose():
    a = Art(16, 16); stem(a, 7, 9, 16); leaf(a, 4.5, 12, 2.8, 1.5); leaf(a, 11.5, 11, 2.8, 1.5)
    a.part(ell(8, 6, 4.5, 4), '#F49AB8', '#E0789E', '#FFC2D6')
    a.dots([(7, 5), (8, 5), (9, 6), (8, 7), (6, 6)], '#E0789E'); a.dots([(8, 6)], '#FFC2D6')
    return a.image()
def lamp_post():
    a = Art(16, 32)
    a.part(box(7, 10, 9, 30), '#F7B9CB', '#E98AA8')
    a.part(rbox(4, 29, 12, 32, 1), '#F7B9CB', '#E98AA8', '#FFE3EC')
    a.part(ell(8, 6, 4, 4.5), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.part(poly([(3, 3), (13, 3), (11, 0.5), (5, 0.5)]), '#F7B9CB', '#E98AA8', '#FFE3EC')
    a.part(box(6, 10, 10, 12), '#F7B9CB', '#E98AA8')
    a.part(ell(4, 16, 2.5, 2) | ell(12, 16, 2.5, 2), '#C3E8D2', '#9CCFB4')
    return a.image()
def cup_tower():
    a = Art(16, 32)
    for i, (y, c) in enumerate(((25, '#C7E3F7'), (17, '#F7B9CB'), (9, '#FFE6A1'))):
        a.part(ell(8, y + 6, 7, 1.6), '#FFFFFF', '#E6DDE8')
        a.part(flat_bottom(ell(8, y, 5.5, 6), y + 5) - box(0, 0, 16, y), c, mix(c, INK, .2), lite(c, .6))
        a.part(ell(8, y + .5, 5, 1.2), '#C98F6B' if i < 2 else '#F7B9CB', None, None)
    a.part(heart(8, 4, 2), '#F06C9B', '#C94F7E', '#FFC2D6')
    return a.image()
def cake_stand():
    a = Art(16, 32)
    a.part(box(7, 6, 9, 32), '#FFE6A1', '#F2B740')
    a.part(rbox(4, 30, 12, 32, 1), '#FFE6A1', '#F2B740')
    for (x0, y0, c, w) in ((1, 19, '#F7B9CB', 7), (9, 19, '#C3E8D2', 7), (4, 8, '#E3CCF7', 9)):
        a.part(rbox(x0, y0, x0 + w - 1, y0 + 6, 1), c, mix(c, INK, .2), lite(c, .55))
        a.part(box(x0, y0, x0 + w - 1, y0 + 2) | {(x0 + 1, y0 + 2), (x0 + w - 3, y0 + 2)}, '#FFFFFF', '#F2E6EE', None)
    for y, w in ((25, 7.5), (14, 6)):
        a.part(ell(8, y, w, 1.6), '#FFFFFF', '#E6DDE8')
    a.part(ell(8, 5, 2.2, 2.2), '#E0495E', '#B8323F', '#FF9AA8')
    return a.image()
def spoon():
    a = Art(16, 32)
    a.part(box(7, 12, 9, 32), '#DAD3E4', '#B9B0C9', '#F2EEF7')
    a.part(ell(8, 7, 4.5, 6.5), '#DAD3E4', '#B9B0C9', '#F2EEF7', band=2)
    a.part(heart(8, 16, 1), '#F7B9CB', None, None)
    return a.image()
def teapot_house():
    a = Art(32, 32)
    a.part(poly([(25, 18), (31, 10), (32, 10), (28, 24)]), '#F7B9CB', '#E98AA8')
    a.part(ell(4, 21, 4, 5) - ell(4, 21, 1.6, 2.6), '#F7B9CB', '#E98AA8')
    body = flat_bottom(ell(16, 21, 12, 11), 31)
    a.part(body, '#F7B9CB', '#E98AA8', '#FFE3EC', band=2)
    a.part(ell(16, 11, 8, 2.6), '#FFFFFF', '#E6DDE8', '#FFFFFF')
    a.part(ell(16, 7.5, 2.5, 2.5), '#FFE6A1', '#F2B740', '#FFF6D0')
    a.part(rbox(13, 22, 19, 32, 2), '#C98F6B', '#A9735A', '#E0AE8B')
    a.part(ell(16, 22, 3, 3) - box(0, 22, 32, 32), '#C98F6B', '#A9735A', '#E0AE8B')
    a.px[(17, 27)] = '#FFD86A'
    for (cx, cy) in ((9, 19), (23, 19)):
        a.part(rbox(cx - 2, cy - 2, cx + 2, cy + 2, 1), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.dots([(x, 14) for x in range(7, 26) if x % 3 == 0], '#FFFFFF')
    return a.image()


# ---------- Moonlit Garden ----------
MOONLIGHT = (255, 241, 184)
def glow_mush():
    a = Art(16, 16)
    a.part(box(6, 9, 10, 16), '#FFF6EE', '#E8DCEB', '#FFFFFF')
    a.part(flat_bottom(ell(8, 9, 7, 6), 9), '#9FD9D0', '#78BDB6', '#C8F0E8')
    a.dots([(5, 6), (6, 6), (10, 5), (11, 7), (8, 8)], '#FFF1B8')
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im, MOONLIGHT, 60); out.alpha_composite(im); return out
def moonflower():
    a = Art(16, 16); stem(a, 7, 9, 16, ('#78BDB6', '#4E7F8E', '#9FD9D0')); leaf(a, 11, 12, 2.6, 1.4, ('#9FD9D0', '#78BDB6', '#C8F0E8'))
    flower(a, 8, 6, '#FFFFFF', '#FFE6A1', r=2.8, n=6)
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im.crop((0, 0, 16, 10)), MOONLIGHT, 60); out.alpha_composite(im); return out
def firefly_jar():
    a = Art(16, 16)
    a.part(rbox(3, 5, 13, 16, 2), '#D6E8F7', '#A9C6E3', '#F2F8FE')
    a.part(box(4, 2, 12, 5), '#B5835A', '#8E6040', '#D19C70')
    for (x, y) in ((6, 9), (10, 12), (8, 13), (9, 8)): a.px[(x, y)] = '#FFF1B8'; a.px[(x + 1, y)] = '#FFD86A'
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im, MOONLIGHT, 50); out.alpha_composite(im); return out
def crystals():
    a = Art(16, 16)
    a.part(poly([(1, 16), (3, 8), (6, 16)]), '#E3CCF7', '#B9A0E0', '#FFFFFF')
    a.part(poly([(9, 16), (13, 6), (15.5, 16)]), '#C7E3F7', '#8FBCE3', '#FFFFFF')
    a.part(poly([(4, 16), (7.5, 2), (11, 16)]), '#C7E3F7', '#8FBCE3', '#FFFFFF')
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im, (199, 227, 247), 60); out.alpha_composite(im); return out
def bluebell():
    a = Art(16, 16)
    stem(a, 11, 5, 16, ('#78BDB6', '#4E7F8E', '#9FD9D0'))
    for (x, y) in ((10, 4), (9, 3), (8, 3), (7, 3), (6, 3), (5, 4), (4, 4)): a.px[(x, y)] = '#78BDB6'
    for (cx, cy) in ((4, 7), (8.5, 6.5)):
        bell = ell(cx, cy, 2.4, 2.4) | box(round(cx - 3), round(cy + 1), round(cx + 3), round(cy + 3))
        a.part(bell, '#A6B6EA', '#7F8FCF', '#D4DCF7')
    leaf(a, 13, 13, 2.6, 1.6, ('#9FD9D0', '#78BDB6', '#C8F0E8'))
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im.crop((0, 0, 11, 11)), (199, 227, 247), 50); out.alpha_composite(im); return out
def star_stone():
    a = Art(16, 16)
    a.part(flat_bottom(ell(8, 12, 7, 5)), '#9C8BD0', '#7E6BB0', '#B9AAE6', band=2)
    a.part(star(8, 11.5, 3.5, 1.6), '#FFE6A1', '#F2C46B', '#FFF6D0')
    return a.image()
def lantern_pole():
    a = Art(16, 32)
    a.part(box(3, 4, 5, 32), '#D9C6E6', '#B9A0D2')
    a.part(box(3, 4, 13, 6), '#D9C6E6', '#B9A0D2')
    a.px[(11, 6)] = K; a.px[(11, 7)] = K
    lan = ell(11.5, 13, 4.2, 5)
    a.part(lan, '#F7B9CB', '#E98AA8', '#FFE3EC', band=1)
    a.dots([(x, 11) for x in range(8, 15) if (x, 11) in lan and a.px[(x, 11)] != K] + [(x, 15) for x in range(8, 15) if (x, 15) in lan and a.px[(x, 15)] != K], '#E98AA8')
    a.part(box(10, 7, 13, 9), '#FFE6A1', '#F2C46B'); a.part(box(10, 17, 13, 19), '#FFE6A1', '#F2C46B')
    a.dots([(11, 12), (12, 13), (11, 14)], '#FFF1B8')
    im = a.image()
    g = Image.new('RGBA', im.size)
    for (x, y) in grow(lan, 2) - lan:
        if 0 <= x < 16: put(g, x, y, MOONLIGHT + (70,))
    g.alpha_composite(im); return g
def tall_mush():
    a = Art(16, 32)
    a.part(box(6, 12, 10, 32), '#FFF6EE', '#E8DCEB', '#FFFFFF')
    a.part(ell(8, 26, 2.5, 1.6), '#E8DCEB', None, None, line=False)
    a.part(flat_bottom(ell(8, 11, 8, 9), 12) | box(0, 11, 16, 13), '#C9A6E8', '#A784CE', '#E3CCF7', band=2)
    a.dots([(4, 7), (5, 7), (10, 5), (11, 5), (8, 9), (12, 10), (3, 11)], '#FFFFFF')
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im.crop((0, 0, 16, 14)), (227, 204, 247), 60); out.alpha_composite(im); return out
def moon_lily():
    a = Art(16, 32); stem(a, 7, 8, 32, ('#78BDB6', '#4E7F8E', '#9FD9D0'))
    for (cx, cy) in ((4, 18), (12, 23), (4, 28)): leaf(a, cx, cy, 3.4, 1.7, ('#9FD9D0', '#78BDB6', '#C8F0E8'))
    a.part(poly([(2, 3), (5, 6), (8, 1), (11, 6), (14, 3), (13, 9), (8, 11), (3, 9)]), '#FFFFFF', '#E3DFF2', '#FFFFFF')
    a.dots([(7, 7), (8, 7), (8, 8), (9, 7)], '#FFE6A1')
    im = a.image(); out = Image.new('RGBA', im.size); glow(out, im.crop((0, 0, 16, 12)), MOONLIGHT, 70); out.alpha_composite(im); return out
def moon_lamp():
    a = Art(16, 32)
    a.part(box(7, 12, 9, 30), '#9C8BD0', '#7E6BB0')
    a.part(rbox(4, 29, 12, 32, 1), '#9C8BD0', '#7E6BB0', '#B9AAE6')
    a.part(ell(8, 7, 5, 5), '#FFF1B8', '#FFD86A', '#FFFFFF')
    a.part(ell(10, 5.5, 3.4, 3.6), '#FFF8DC', None, None, line=False)
    a.part(ell(8, 7, 5, 5) - ell(5.5, 7, 4.5, 4.8) | {(8, 2)}, '#FFE6A1', '#F2C46B', None, line=False)
    for (x, y) in edge(ell(8, 7, 5, 5)): a.px[(x, y)] = K
    a.part(box(5, 12, 11, 14), '#9C8BD0', '#7E6BB0')
    im = a.image(); out = Image.new('RGBA', im.size)
    for (x, y) in grow(ell(8, 7, 5, 5), 3) - ell(8, 7, 5, 5):
        put(out, x, y, MOONLIGHT + (60,))
    out.alpha_composite(im); return out
def big_mush():
    a = Art(32, 32)
    a.part(poly([(12, 32), (13, 14), (19, 14), (21, 32)]), '#FFF6EE', '#E8DCEB', '#FFFFFF')
    a.part(ell(16, 26, 4, 2), '#E8DCEB', None, None, line=False)
    a.part(rbox(14, 22, 18, 30, 1), '#B9A0E0', '#9C8BD0')   # a tiny door
    a.px[(17, 26)] = '#FFD86A'
    cap = flat_bottom(ell(16, 14, 15.5, 12.5), 15) | box(2, 14, 30, 16)
    a.part(cap, '#9FD9D0', '#78BDB6', '#C8F0E8', band=2)
    for (x, y, r) in ((9, 7, 1.8), (17, 4, 1.6), (23, 9, 2), (13, 12, 1.4), (26, 13, 1.2), (5, 12, 1.2)):
        a.part(ell(x, y, r, r), '#FFF1B8', None, None, line=False)
    im = a.image(); out = Image.new('RGBA', im.size)
    for (x, y) in grow(cap, 2) - cap:
        if y < 18: put(out, x, y, (200, 240, 232, 70))
    out.alpha_composite(im); return out


DECOR = {
    'candy': dict(small=[lambda: gumdrop('#F7B9CB'), lambda: gumdrop('#C3E8D2'), wrapped_candy, mini_cupcake, heart_cookie, lambda: gumdrop('#E3CCF7')],
                  tall=[lollipop, candy_cane, ice_cream, cotton_candy], big=candy_tree),
    'berry': dict(small=[berry_plant, big_strawberry, daisy, tulip, red_mushroom, clover],
                  tall=[sunflower, heart_balloon, berry_stalk, lambda: sunflower_alt()], big=berry_bush),
    'tea': dict(small=[teacup, sugar_stack, macaron_stack, teapot, jam_cookie, rose],
                tall=[lamp_post, cup_tower, cake_stand, spoon], big=teapot_house),
    'moon': dict(small=[glow_mush, moonflower, firefly_jar, crystals, bluebell, star_stone],
                 tall=[lantern_pole, tall_mush, moon_lily, moon_lamp], big=big_mush),
}
def sunflower_alt():
    """A tall pink hollyhock for the strawberry fields."""
    a = Art(16, 32); stem(a, 7, 4, 32)
    for (cx, cy) in ((4, 22), (12, 27)): leaf(a, cx, cy, 3.4, 1.8)
    for (cx, cy, c) in ((8, 4, '#FFE3EC'), (5, 9, '#F7B9CB'), (11, 11, '#F7B9CB'), (6, 15, '#F49AB8'), (10, 18, '#F49AB8')):
        flower(a, cx, cy, c, '#FFD86A', r=1.7)
    return a.image()
