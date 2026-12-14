"""Petal Dash in the boy theme, "Rocket Dash" (decision 95): the same levels, drawn as four boy worlds.
  candy → sky     Sky Base        steel plates, hovering platforms, drones and robots, the storm cloud
  berry → jungle  Jungle          deep grass over dark soil, logs and vines, the jungle creatures and the frog king
  tea   → cove    Pirate Cove     planks over sand, rafts and rope bridges, gulls, crabs and fish, the Kraken
  moon  → forest  Night Forest    moss over night soil, stone ledges and branches, bats, snails, fireflies, the moon
Collectibles become stars and gold coins; the wand a jetpack, the umbrella a glider; the gift block a '?' crate.
Everything here plugs into the existing generators: tile palettes (dash_tiles), props, decor, backgrounds (dash_bg)
and sprites (dash_sprites), under the boy world ids, so the game only loads other sheets."""
import math, random
from PIL import Image
from dash_lib import *
import dash_tiles as DT
import dash_props as DP
import dash_decor as DD
import dash_bg as BGm
from dash_bg import Layer, bands, wave, under, cloud_mask, twinkle, rnd_pts, W as BW, H as BH

BOY_OF = {'candy': 'sky', 'berry': 'jungle', 'tea': 'cove', 'moon': 'forest'}
BOY_WORLDS = ['sky', 'jungle', 'cove', 'forest']
BOY_NAMES = {'sky': 'Sky Base', 'jungle': 'Jungle', 'cove': 'Pirate Cove', 'forest': 'Night Forest'}
STEEL = ('#93A4BB', '#55658A', '#C5D3E0')
NAVY = ('#55658A', '#3F4C70', '#7F8FB0')
WOOD = ('#C99A62', '#A67A47', '#E3BE8E')
DARKWOOD = ('#8A5A3A', '#6B4228', '#B68560')
JGREEN = ('#7CC26B', '#4E9A4E', '#B9E58A')
DGREEN = ('#4E9A4E', '#2F6B3A', '#7CC26B')
STONE = ('#A9B8CC', '#7F8FB0', '#D8E3EE')
GOLD = ('#FFD86A', '#F2B740', '#FFF1B8')

# ======================= ground tiles: palettes and body patterns =======================
DT.P.update({
    'sky': dict(cap=('#D8E3EE', '#F2F7FC', '#A9B8CC'), capline='#55658A', capshape='plate',
                body=('#55658A', '#6F80A5', '#3F4C70'), fillc=None, dots=['#C5D3E0', '#3F4C70', '#8FC1EA']),
    'jungle': dict(cap=('#7CC26B', '#B9E58A', '#4E9A4E'), capline='#2F6B3A', capshape='grass',
                   body=('#8A5A3A', '#A67A47', '#6B4228'), fillc=None, dots=['#6B4228', '#B68560']),
    'cove': dict(cap=('#C99A62', '#E3BE8E', '#A67A47'), capline='#6B4228', capshape='plank',
                 body=('#F2DDB0', '#F8EBCC', '#D9BE8A'), fillc=None, dots=['#FFFFFF', '#E8536A', '#D9BE8A']),
    'forest': dict(cap=('#4E9A4E', '#7CC26B', '#2F6B3A'), capline='#1F4A2A', capshape='moss',
                   body=('#3B3F6E', '#4F5587', '#2A2F55'), fillc=None, dots=['#9FC8EE', '#2A2F55']),
})
DT.NAMES.update(BOY_NAMES)
_capd = DT.capd
def capd(world, x):
    s = DT.P[world]['capshape']; x %= 16
    if s == 'plate': return 4
    if s == 'plank': return 5
    return _capd(world, x)
DT.capd = capd
_body_px = DT.body_px
def body_px(world, x, y, alt=0):
    p = DT.P[world]; b = p['body'][0]
    if world == 'sky':        # riveted panels: a seam every 8 px with rivets, a blue light
        if y % 8 == 3: return p['body'][2]
        if (x, y) in ((2, 1), (10, 1), (6, 9), (14, 9)): return p['dots'][0]
        if (x, y) in ((12, 13), (13, 13)): return p['dots'][2]
        return b
    if world == 'jungle':     # dark soil with roots and pebbles
        if (x, y) in ((3, 5), (4, 5), (3, 6), (11, 11), (12, 11), (11, 12)): return p['body'][2]
        if (x, y) in ((8, 2), (9, 3), (10, 3), (11, 4), (1, 12), (2, 13), (3, 13)): return p['dots'][0]
        if (x, y) in ((6, 9), (13, 2)): return p['dots'][1]
        return b
    if world == 'cove':       # sand with shells
        if (x, y) in ((4, 4), (5, 4), (4, 5)): return p['dots'][0]
        if (x, y) in ((12, 10), (13, 10), (12, 11), (13, 11)): return p['dots'][1] if (x, y) != (13, 11) else p['body'][2]
        if (x, y) in ((8, 13), (2, 10), (14, 3)): return p['body'][2]
        return b
    if world == 'forest':     # night soil with roots and pale flecks
        if (x, y) in ((4, 4), (12, 9)): return p['dots'][0]
        if (x, y) in ((7, 1), (8, 2), (9, 2), (10, 3), (2, 12), (3, 13), (4, 13), (13, 14)): return p['dots'][1]
        if (x, y) in ((6, 8), (11, 5)): return p['body'][1]
        return b
    return _body_px(world, x, y, alt)
DT.body_px = body_px


# ======================= props =======================
CRATE = [
    ".KKKKKKKKKKKKKK.",
    "KLLLLLLLLLLLLLSK",
    "KLPPPPPPPPPPPPSK",
    "KLPSSPPPPPPSSPSK",
    "KLPPPPPKKKPPPPSK",
    "KLPPPPKWWWKPPPSK",
    "KLPPPPKPPWKPPPSK",
    "KLPPPPPPKWKPPPSK",
    "KLPPPPPKWKPPPPSK",
    "KLPPPPPKWKPPPPSK",
    "KLPPPPPPPPPPPPSK",
    "KLPPPPPKWKPPPPSK",
    "KLPSSPPPPPPSSPSK",
    "KLPPPPPPPPPPPPSK",
    "KSSSSSSSSSSSSSSK",
    ".KKKKKKKKKKKKKK.",
]
CRATE_PAL = {'K': K, 'P': '#C99A62', 'L': '#E3BE8E', 'S': '#A67A47', 'W': '#FBFDFF'}
def crate(frame=0):
    im = DP.grid(CRATE, CRATE_PAL)
    for x in range(1, 15): put(im, x, 1, '#E3BE8E'); put(im, x, 14, '#A67A47')
    if frame == 1:
        DP.sparkle_at(im, 3, 2, '#FFFFFF', '#FFE6A1'); DP.sparkle_at(im, 12, 12, '#FFFFFF', '#FFE6A1')
    return im
def crate_empty():
    pal = dict(CRATE_PAL, P='#C9C3BE', L='#E3DED9', S='#A8A29D', W='#C9C3BE')
    return DP.grid(CRATE, pal)

def float_strip(world, W):
    a = Art(W, 16)
    if world == 'sky':         # a hovering steel platform with blue running lights and thrusters under it
        m = rbox(0, 1, W, 10, 2)
        a.part(m, *STEEL, band=2)
        a.dots([(x, 3) for x in range(2, W - 2) if x % 8 == 4], '#8FC1EA'); a.dots([(x, 3) for x in range(2, W - 2) if x % 8 == 5], '#D3E7F7')
        a.dots([(x, 7) for x in range(1, W - 1, 2)], '#55658A')
        for k in range(0, W, 16):
            a.part(ell(k + 8, 12.5, 3, 2.2), '#8FC1EA', '#5E9AD6', '#D3E7F7', line=False)
            a.dots([(k + 7, 15), (k + 8, 15), (k + 9, 15)], (143, 193, 234, 140))
    elif world == 'jungle':    # a mossy log
        m = rbox(0, 2, W, 12, 3)
        a.part(m, *DARKWOOD, band=2)
        a.dots([(x, y) for x in range(2, W - 2) for y in (5, 8) if (x + y) % 5 == 0], '#6B4228')
        moss = {(x, y) for x in range(W) for y in (1, 2, 3) if (x // 3) % 2 == 0 and 1 <= x < W - 1}
        a.part(moss, *JGREEN, line=False)
        a.dots([(1, 7), (W - 2, 7)], '#B68560')
    elif world == 'cove':      # a raft of lashed planks on barrels
        m = rbox(0, 2, W, 9, 1)
        a.part(m, *WOOD, band=1)
        a.dots([(x, y) for x in range(W) for y in range(3, 9) if x % 5 == 4], '#A67A47')
        for k in range(0, W, 16):
            a.part(ell(k + 4, 12, 3.4, 3), '#8A5A3A', '#6B4228', '#B68560'); a.part(ell(k + 12, 12, 3.4, 3), '#8A5A3A', '#6B4228', '#B68560')
            a.dots([(k + 4, 12), (k + 12, 12)], '#D9BE8A')
        a.dots([(x, 1) for x in range(1, W - 1) if x % 8 in (3, 4)], '#E3BE8E')
    else:                      # a stone ledge with moss and a glow
        m = rbox(0, 3, W, 13, 3)
        a.part(m, '#5F6A8C', '#3F4C70', '#8A94B5', band=2)
        moss = {(x, y) for x in range(1, W - 1) for y in (2, 3, 4) if (x // 4) % 2 == 0}
        a.part(moss, *DGREEN, line=False)
        a.dots([(x, 9) for x in range(3, W - 3) if x % 8 == 3], '#9FC8EE'); a.dots([(x, 11) for x in range(3, W - 3) if x % 8 == 6], '#2A2F55')
    return a.image()

def oneway_strip(world, W):
    a = Art(W, 16); m = rbox(0, 0, W, 6, 2)
    if world == 'sky':         # steel grating
        a.part(m, None, '#55658A', None, fill=lambda x, y: '#93A4BB' if (x % 4 in (0, 1)) != (y % 4 in (0, 1)) else '#C5D3E0')
    elif world == 'jungle':    # a thick vine with leaves hanging under it
        a.part(m, '#6DBE6A', '#4E9E4E', '#8ED07A')
        a.dots([(x, 2) for x in range(1, W - 1) if x % 6 in (1, 2)], '#4E9E4E')
        for k in range(0, W, 16):
            for (x, y, c) in ((k + 4, 6, '#4E9E4E'), (k + 4, 7, '#6DBE6A'), (k + 3, 8, '#8ED07A'), (k + 5, 8, '#8ED07A'), (k + 12, 6, '#4E9E4E'), (k + 12, 7, '#6DBE6A'), (k + 12, 8, '#6DBE6A'), (k + 11, 9, '#8ED07A')):
                if 0 <= x < W: a.px[(x, y)] = c
    elif world == 'cove':      # a rope bridge: planks on two ropes
        a.part(m, None, '#A67A47', None, fill=lambda x, y: '#C99A62' if x % 5 else '#A67A47')
        a.dots([(x, 0) for x in range(W)] + [(x, 5) for x in range(W)], '#E3BE8E')
        for k in range(0, W, 16):
            for (x, y) in ((k + 2, 6), (k + 2, 7), (k + 3, 8), (k + 13, 6), (k + 13, 7), (k + 12, 8)):
                if 0 <= x < W: a.px[(x, y)] = '#E3BE8E'
    else:                      # a dark branch with leaves
        a.part(m, '#5A3A57', '#3B2A44', '#7A5A77')
        a.dots([(x, 3) for x in range(2, W - 2) if x % 8 in (2, 3, 4)], '#3B2A44')
        for k in range(0, W, 16):
            for (x, y, c) in ((k + 5, 6, '#4E9A4E'), (k + 6, 6, '#4E9A4E'), (k + 6, 7, '#2F6B3A'), (k + 12, 6, '#4E9A4E'), (k + 12, 7, '#4E9A4E'), (k + 13, 8, '#2F6B3A')):
                if 0 <= x < W: a.px[(x, y)] = c
    return a.image()

def block(world):
    a = Art(16, 16); m = rbox(0, 0, 16, 16, 1)
    if world == 'sky':         # a riveted steel block
        a.part(m, *STEEL, band=2)
        a.dots([(2, 2), (13, 2), (2, 13), (13, 13)], '#55658A'); a.dots([(3, 2), (14, 2), (3, 13), (14, 13)], '#D8E3EE')
        a.part(rbox(5, 5, 11, 11, 1), '#55658A', None, None, line=False); a.dots([(7, 7), (8, 7)], '#8FC1EA')
    elif world == 'jungle':    # a wooden crate with a star
        a.part(m, *WOOD)
        a.dots([(x, y) for x in range(1, 15) for y in (3, 12)], '#A67A47'); a.dots([(x, y) for x in (3, 12) for y in range(1, 15)], '#A67A47')
        a.part(star(8, 8.5, 4, 1.8), *GOLD)
    elif world == 'cove':      # a barrel
        a.part(m, '#8A5A3A', '#6B4228', '#B68560', band=2)
        a.dots([(x, y) for x in range(1, 15) for y in (3, 11)], '#55658A'); a.dots([(x, y) for x in range(1, 15) for y in (4, 12)], '#93A4BB')
        a.dots([(x, y) for x in (5, 10) for y in range(1, 15) if y not in (3, 4, 11, 12)], '#6B4228')
    else:                      # a rune stone
        a.part(m, '#5F6A8C', '#3F4C70', '#8A94B5', band=2)
        a.dots([(8, 4), (8, 5), (7, 6), (9, 6), (8, 7), (8, 8), (6, 9), (10, 9), (8, 10), (8, 11)], '#9FC8EE')
    return a.image()

def mid_alt(world, k):
    im = DT.ground(world, ''); a = Art(16, 16)
    if world == 'sky':
        if k == 0: a.part(rbox(4, 4, 12, 8, 1), '#3F4C70', None, None); a.dots([(6, 5), (6, 6), (9, 5), (9, 6)], '#8FC1EA')
        else: a.part(ell(8, 6, 3, 3), '#E8536A', '#A82E44', '#FF9BAE')
    elif world == 'jungle':
        if k == 0: a.part(ell(7, 7, 3.5, 2.4), '#D8E3EE', '#A9B8CC', '#FFFFFF'); a.dots([(5, 7), (9, 7)], '#A9B8CC')   # a bone
        else: a.part(ell(8, 7, 2.6, 2), '#B68560', '#8A5A3A')
    elif world == 'cove':
        if k == 0: a.part(ell(8, 7, 3.5, 2.8), '#FFFFFF', '#D9BE8A', None); a.dots([(7, 6), (8, 7), (9, 6)], '#D9BE8A')   # a shell
        else: a.part(star(8, 7, 3.5, 1.5), '#FFB36B', '#F08A4B', '#FFD6A8')                                                # a starfish
    else:
        if k == 0: a.part(poly([(4, 12), (7, 3), (10, 12)]), '#9FC8EE', '#5E9AD6', '#FFFFFF'); a.part(poly([(9, 12), (12, 6), (15, 12)]), '#C9B6E3', '#A58BC8', '#FFFFFF')
        else: a.part(ell(8, 6, 2.5, 2.5), '#9FC8EE', '#5E9AD6', '#FFFFFF')
    im.alpha_composite(a.image()); return im

def hazard(world):
    a = Art(16, 16)
    if world == 'sky':         # steel spikes with blue sparks
        for (x, y) in ((3, 2), (8, 0), (13, 2)): DP.thorn(a, x, y, '#D8E3EE')
        a.part(box(0, 12, 16, 16), *STEEL)
        a.dots([(1, 5), (14, 7), (6, 9)], '#8FC1EA'); a.dots([(2, 4), (15, 6)], '#FFFFFF')
    elif world == 'jungle':    # a thorny vine tangle
        for (x, y) in ((3, 3), (8, 1), (13, 3)): DP.thorn(a, x, y, '#E3BE8E')
        bush = {(x, y) for (x, y) in ell(8, 11.5, 7.8, 5.2) if 0 <= y < 16 and 0 <= x < 16}
        a.part(bush, '#4E9A4E', '#2F6B3A', '#7CC26B')
        for (x, y) in ((8, 10), (12, 13), (4, 12)): a.px[(x, y)] = K; a.px[(x, y - 1)] = '#E3BE8E'
    elif world == 'cove':      # sea urchins on a rock
        rock = {(x, y) for (x, y) in ell(8, 13, 8, 4) if y < 16}
        a.part(rock, *STONE)
        for (cx, cy) in ((4.5, 8), (11.5, 7)):
            u = ell(cx, cy, 3.2, 3)
            a.part(u, '#2F3B5C', '#1F2A45', '#55658A')
            for (dx, dy) in ((0, -5), (-4, -3), (4, -3), (-5, 0), (5, 0), (-3, 3), (3, 3)):
                x, y = round(cx + dx * .9), round(cy + dy * .9)
                a.px[(x, y)] = K; a.px[(round(cx + dx * .55), round(cy + dy * .55))] = '#55658A'
        a.dots([(4, 7), (11, 6)], '#9FC8EE')
    else:                      # a dark bramble with pale thorns (as the moon's, greener)
        for (x, y) in ((3, 3), (8, 1), (13, 3)): DP.thorn(a, x, y, '#FFFFFF')
        bush = {(x, y) for (x, y) in ell(8, 11.5, 7.8, 5.2) if 0 <= y < 16}
        a.part(bush, '#2F6B3A', '#1F4A2A', '#4E9A4E')
        for (x, y) in ((5, 10), (11, 12)): a.px[(x, y)] = K; a.px[(x, y - 1)] = '#FFFFFF'
        a.dots([(5, 11), (11, 13), (8, 14)], '#2F6B3A')
    return a.image()

DP.LIQ.update({'sky': ('#5E9AD6', '#9FC8EE', '#3F7FD0'), 'jungle': ('#5E9A4E', '#8FC66B', '#3E7A3A'),
               'cove': ('#4F9FD0', '#8FD0EE', '#2F7FB0'), 'forest': ('#2F6B7A', '#5FA3B0', '#1F4A55')})
_liquid = DP.liquid
def liquid(world, kind):
    if world not in BOY_WORLDS: return _liquid(world, kind)
    base, hi_, sh = DP.LIQ[world]
    im = Image.new('RGBA', (16, 16)); ph = 4 if kind == 'top1' else 0
    for y in range(16):
        for x in range(16):
            c = base
            if kind != 'body':
                top = 4 - [0, 0, 1, 1, 1, 1, 0, 0][(x + ph) % 8]
                if y < top: continue
                if y == top: c = mix(base, K, .5)
                elif y == top + 1: c = hi_
                elif y == top + 2 and (x + ph) % 8 in (2, 3): c = hi_
            put(im, x, y, c)
    marks = {'sky': [(4, 10), (12, 13)], 'jungle': [(3, 11), (10, 9), (13, 14)], 'cove': [(5, 12), (12, 10)], 'forest': [(4, 12), (11, 9)]}[world]
    for (x, y) in marks:
        if kind == 'body': y = (y + 5) % 16
        put(im, x, y, '#FFFFFF' if world != 'jungle' else '#B9E58A')
    return im


# ======================= decor =======================
def tuft(world):
    a = Art(16, 16)
    if world == 'sky':         # a little blue bollard light
        a.part(box(6, 9, 10, 16), *STEEL); a.part(ell(8, 7, 2.4, 2.4), '#8FC1EA', '#5E9AD6', '#D3E7F7'); a.dots([(7, 6)], '#FFFFFF')
    elif world == 'cove':      # sea grass
        for pts in ([(3, 15), (4, 7), (6, 15)], [(6, 15), (8, 4), (10, 15)], [(10, 15), (12, 8), (14, 15)]): a.part(poly(pts), '#6DBE6A', '#4E9E4E', '#8ED07A')
    else:
        c = JGREEN if world == 'jungle' else DGREEN
        for pts in ([(3, 15), (5, 8), (7, 15)], [(6, 15), (8.5, 5), (11, 15)], [(9, 15), (12, 9), (14, 15)]): a.part(poly(pts), c[0], c[1], c[2])
    return a.image()

def small_flower(world, k):
    a = Art(16, 16)
    if world == 'sky':         # a warning light on a stalk
        a.part(box(7, 8, 10, 16), *STEEL); a.part(ell(8.5, 6, 3, 3), *(('#FFE6A1', '#F2C46B', '#FFF6D6') if k == 0 else ('#E8536A', '#A82E44', '#FF9BAE')))
        a.dots([(7, 5)], '#FFFFFF'); return a.image()
    if world == 'cove':        # a starfish / a shell on the sand
        if k == 0: a.part(star(8, 10, 5, 2.2), '#FFB36B', '#F08A4B', '#FFD6A8')
        else: a.part(ell(8, 11, 5, 3.5), '#FFFFFF', '#D9BE8A', None); a.dots([(6, 10), (8, 9), (10, 10), (8, 11)], '#D9BE8A')
        return a.image()
    petal = {'jungle': ('#E8536A', '#FFB36B'), 'forest': ('#9FC8EE', '#C9B6E3')}[world][k]
    DD.stem(a, 7, 8, 16); DD.leaf(a, 5, 12, 2.4, 1.3); DD.leaf(a, 11, 11, 2.4, 1.3)
    DD.flower(a, 8, 6, petal, '#FFD86A')
    return a.image()

def signpost(world):
    a = Art(16, 32)
    wood = STEEL if world == 'sky' else (DARKWOOD if world == 'forest' else WOOD)
    a.part(box(7, 18, 10, 32), *wood)
    a.part(poly([(1, 9), (12, 9), (15, 14), (12, 19), (1, 19)]), *wood)
    a.part(star(6, 14, 3, 1.4), *GOLD)
    a.dots([(10, 13), (11, 14), (10, 15)], K)
    return a.image()

def fence(world):
    a = Art(16, 16)
    c = STEEL if world == 'sky' else (WOOD if world == 'cove' else DARKWOOD)
    if world == 'cove':        # rope between posts
        for x in (2, 10): a.part(box(x, 4, x + 4, 16), *c)
        for y in (7, 12): a.dots([(x, y + (1 if x % 4 in (1, 2) else 0)) for x in range(0, 16)], '#E3BE8E')
        return a.image()
    a.part(box(0, 7, 16, 10), *c)
    for x in (2, 10): a.part(poly([(x, 16), (x, 5), (x + 2, 3), (x + 4, 5), (x + 4, 16)]), *c)
    a.part(box(0, 12, 16, 14) - box(2, 12, 6, 14) - box(10, 12, 14, 14), *c)
    return a.image()

def bush(world):
    a = Art(16, 16)
    if world == 'sky':         # a boulder of scrap: a grey rock
        a.part(DD.flat_bottom(ell(8, 12, 7.5, 4.5) | ell(5, 9, 4, 4) | ell(10.5, 8, 4.5, 4.5)), *STONE)
        a.dots([(4, 8), (10, 6)], '#FFFFFF'); return a.image()
    c = {'jungle': JGREEN, 'cove': ('#6DBE6A', '#4E9E4E', '#8ED07A'), 'forest': ('#2F6B3A', '#1F4A2A', '#4E9A4E')}[world]
    a.part(DD.flat_bottom(ell(8, 12, 7.5, 4.5) | ell(5, 9, 4, 4) | ell(10.5, 8, 4.5, 4.5)), *c)
    berry = {'jungle': '#E8536A', 'cove': '#FFB36B', 'forest': '#9FC8EE'}[world]
    for (x, y) in ((5, 9), (10, 7), (12, 12), (7, 12)): a.px[(x, y)] = berry; a.px[(x + 1, y)] = mix(berry, INK, .2)
    return a.image()

# --- Sky Base pieces ---
def gear():
    a = Art(16, 16); m = ell(8, 10, 5, 5) - ell(8, 10, 2, 2)
    for k in range(8):
        ang = k * math.pi / 4; m |= box(round(8 + 5.5 * math.cos(ang)) - 1, round(10 + 5.5 * math.sin(ang)) - 1, round(8 + 5.5 * math.cos(ang)) + 1, round(10 + 5.5 * math.sin(ang)) + 1)
    a.part(DD.flat_bottom(m), *STEEL); return a.image()
def bolt_box():
    a = Art(16, 16); a.part(rbox(2, 6, 14, 16, 1), '#FFE6A1', '#F2C46B', '#FFF6D6'); a.part(poly([(9, 7), (6, 11), (8, 11), (7, 15), (11, 10), (9, 10), (10, 7)]), '#2F3B5C', None, None, line=False); return a.image()
def beacon():
    a = Art(16, 16); a.part(box(6, 8, 10, 16), *STEEL); a.part(box(4, 14, 12, 16), *STEEL)
    im0 = a.image(); b = Art(16, 16); b.part(ell(8, 5, 3.5, 3.5), '#E8536A', '#A82E44', '#FF9BAE'); im1 = b.image()
    out = Image.new('RGBA', (16, 16)); DD.glow(out, im1, (255, 155, 174), 70, 2); out.alpha_composite(im0); out.alpha_composite(im1); return out
def crate_small():
    a = Art(16, 16); a.part(rbox(2, 5, 14, 16, 1), *WOOD); a.dots([(x, 10) for x in range(3, 13)], '#A67A47'); a.dots([(7, y) for y in range(6, 15)], '#A67A47'); return a.image()
def dish_small():
    a = Art(16, 16); a.part(box(7, 10, 10, 16), *STEEL); a.part(ell(8, 6, 6, 4.5) - ell(10, 4, 6, 4.5), '#D8E3EE', '#A9B8CC', '#FFFFFF'); a.dots([(11, 3)], '#E8536A'); return a.image()
def blue_lamp():
    a = Art(16, 16); a.part(box(7, 7, 10, 16), *STEEL); a.part(ell(8.5, 4.5, 3, 3), '#8FC1EA', '#5E9AD6', '#D3E7F7'); a.dots([(7, 3)], '#FFFFFF'); return a.image()
def antenna():
    a = Art(16, 32); a.part(poly([(7, 6), (9, 6), (11, 32), (5, 32)]), *STEEL)
    for y in range(10, 30, 6): a.dots([(x, y) for x in range(6, 11)], '#55658A')
    a.part(ell(8, 4, 2.4, 2.4), '#E8536A', '#A82E44', '#FF9BAE'); return a.image()
def rocket_small():
    a = Art(16, 32); a.part(poly([(8, 2), (13, 12), (13, 24), (3, 24), (3, 12)]), '#FBFDFF', '#D8E3EE', '#FFFFFF')
    a.part(poly([(3, 18), (0, 26), (3, 26)]) | poly([(13, 18), (16, 26), (13, 26)]), '#E8536A', '#A82E44', None)
    a.part(ell(8, 11, 2.4, 2.4), '#5E9AD6', '#3F7FD0', '#9FC8EE'); a.part(poly([(5, 25), (11, 25), (8, 31)]), '#FFB36B', '#F08A4B', '#FFE6A1'); return a.image()
def radar():
    a = Art(16, 32); a.part(box(6, 16, 10, 32), *STEEL); a.part(box(3, 28, 13, 32), *STEEL)
    a.part(ell(8, 10, 7, 6) - ell(11, 7, 7, 6), '#D8E3EE', '#A9B8CC', '#FFFFFF'); a.dots([(12, y) for y in range(4, 12)], '#55658A'); a.dots([(12, 3)], '#8FC1EA'); return a.image()
def light_pole():
    a = Art(16, 32); a.part(box(7, 8, 10, 32), *STEEL); a.part(box(4, 29, 12, 32), *STEEL)
    im0 = a.image(); b = Art(16, 16); b.part(rbox(3, 2, 13, 8, 1), '#FFE6A1', '#F2C46B', '#FFF6D6'); im1 = b.image()
    out = Image.new('RGBA', (16, 32)); DD.glow(out, Image.new('RGBA', (16, 32)).copy(), (255, 241, 184), 0, 1); out.alpha_composite(im0); out.alpha_composite(im1); return out
def rocket_pad():
    a = Art(32, 32); a.part(rbox(2, 26, 30, 32, 1), *STEEL); a.part(box(6, 10, 9, 27), *STEEL)
    a.part(poly([(20, 1), (27, 12), (27, 24), (13, 24), (13, 12)]), '#FBFDFF', '#D8E3EE', '#FFFFFF')
    a.part(poly([(13, 18), (9, 27), (13, 27)]) | poly([(27, 18), (31, 27), (27, 27)]), '#E8536A', '#A82E44', None)
    a.part(ell(20, 12, 3, 3), '#5E9AD6', '#3F7FD0', '#9FC8EE'); a.dots([(7, y) for y in range(12, 26, 4)], '#FFE6A1'); return a.image()

# --- Jungle pieces ---
def fern():
    a = Art(16, 16)
    for (x0, y0, x1, y1) in ((8, 15, 2, 6), (8, 15, 8, 3), (8, 15, 14, 6)):
        for t in range(0, 10):
            x = round(x0 + (x1 - x0) * t / 10); y = round(y0 + (y1 - y0) * t / 10)
            a.px[(x, y)] = '#4E9A4E'; a.px[(x - 1, y)] = '#7CC26B'; a.px[(x + 1, y)] = '#7CC26B'
    return a.image()
def totem_small():
    a = Art(16, 16); a.part(rbox(4, 3, 12, 16, 1), *DARKWOOD); a.dots([(6, 6), (9, 6)], '#FFE6A1'); a.dots([(6, 9), (7, 9), (8, 9), (9, 9)], K); a.dots([(5, 12), (10, 12)], '#E8536A'); return a.image()
def stone():
    a = Art(16, 16); a.part(DD.flat_bottom(ell(8, 12, 6.5, 4.5) | ell(6, 9, 4, 3.5)), *STONE); a.dots([(4, 8)], '#FFFFFF'); return a.image()
def vine_pole():
    a = Art(16, 32); a.part(box(7, 2, 10, 32), *DARKWOOD)
    for (x, y) in ((5, 6), (11, 11), (5, 16), (11, 21), (5, 26)): DD.leaf(a, x, y, 2.6, 1.5)
    a.dots([(x, y) for y in range(3, 32, 2) for x in (6, 10)], '#4E9A4E'); return a.image()
def torch():
    a = Art(16, 32); a.part(box(7, 14, 10, 32), *DARKWOOD); a.part(box(5, 12, 12, 16), '#55658A', '#3F4C70', None)
    im0 = a.image(); b = Art(16, 16); b.part(ell(8.5, 7, 3.5, 5) | ell(8.5, 3, 2, 2.4), '#FFB36B', '#F08A4B', '#FFE6A1'); b.dots([(8, 8), (9, 8), (8, 9)], '#FFE6A1'); im1 = b.image()
    out = Image.new('RGBA', (16, 32)); DD.glow(out, im1, (255, 179, 107), 60, 2); out.alpha_composite(im0); out.alpha_composite(im1); return out
def bamboo():
    a = Art(16, 32); a.part(box(5, 0, 8, 32), '#B9E58A', '#7CC26B', '#DFF5C4'); a.part(box(10, 6, 13, 32), '#7CC26B', '#4E9A4E', '#B9E58A')
    a.dots([(x, y) for x in (5, 6, 7) for y in (8, 16, 24)] + [(x, y) for x in (10, 11, 12) for y in (12, 20, 28)], '#4E9A4E'); DD.leaf(a, 3, 10, 2.6, 1.4); DD.leaf(a, 14, 16, 2.4, 1.3); return a.image()
def jungle_tree():
    a = Art(32, 32); a.part(poly([(13, 32), (19, 32), (18, 14), (14, 14)]), *DARKWOOD)
    U = DD.flat_bottom(ell(16, 12, 15, 10) | ell(8, 16, 8, 6) | ell(24, 16, 8, 6) | ell(16, 5, 9, 5), 22)
    a.part(U, *JGREEN); a.dots([(6, 12), (20, 6), (26, 14), (12, 18)], '#E8536A'); a.dots([(10, 8), (22, 10)], '#DFF5C4'); return a.image()

# --- Pirate Cove pieces ---
def shell():
    a = Art(16, 16); a.part(DD.flat_bottom(ell(8, 11, 5.5, 4.5)), '#FFFFFF', '#D9BE8A', None); a.dots([(6, 9), (8, 8), (10, 9), (7, 11), (9, 11)], '#D9BE8A'); return a.image()
def starfish():
    a = Art(16, 16); a.part(star(8, 9.5, 6, 2.6), '#FFB36B', '#F08A4B', '#FFD6A8'); a.dots([(8, 9), (6, 8), (10, 8)], '#FFE6A1'); return a.image()
def barrel_small():
    a = Art(16, 16); a.part(rbox(3, 4, 13, 16, 2), '#8A5A3A', '#6B4228', '#B68560'); a.dots([(x, y) for x in range(4, 12) for y in (6, 13)], '#93A4BB'); return a.image()
def coin_pile():
    a = Art(16, 16)
    for (x, y) in ((4, 12), (8, 13), (12, 12), (6, 9), (10, 9), (8, 6)): a.part(ell(x, y, 2.6, 1.8), *GOLD)
    return a.image()
def bottle():
    a = Art(16, 16); a.part(rbox(5, 6, 11, 16, 1) | box(7, 2, 9, 7), '#9ED9BE', '#6FBF98', '#E6F6EC'); a.dots([(7, 3)], '#FFFFFF'); a.part(box(7, 0, 9, 2), '#A67A47', None, None); return a.image()
def skull():
    a = Art(16, 16); a.part(DD.flat_bottom(ell(8, 9, 5.5, 5.5)), '#FBFDFF', '#D8E3EE', '#FFFFFF'); a.dots([(5, 8), (6, 8), (5, 9), (6, 9), (10, 8), (11, 8), (10, 9), (11, 9)], K); a.dots([(7, 12), (9, 12)], K); return a.image()
def palm_tall():
    a = Art(16, 32); a.part(poly([(7, 32), (10, 32), (11, 10), (8, 10)]), '#E3AD75', '#B27A47', '#F2C9A0')
    for (dx, dy) in ((-7, 2), (-5, -4), (0, -6), (5, -4), (7, 2)):
        a.part(ell(9 + dx, 9 + dy, 3.2, 2), '#8ED07A', '#5FAE5E', '#C2EBA8', line_col='#4E9A4E')
    a.part(ell(9, 10, 2.5, 2), '#A06A3E', '#7E5230', None); return a.image()
def anchor():
    a = Art(16, 32); a.part(box(7, 6, 10, 26), *STEEL); a.part(ell(8.5, 4, 2.4, 2.4) - ell(8.5, 4, 1, 1), *STEEL); a.part(box(3, 11, 14, 13), *STEEL)
    a.part(ell(8.5, 24, 7, 5) - ell(8.5, 22, 5, 4), *STEEL); a.part(poly([(1, 22), (4, 26), (4, 20)]) | poly([(16, 22), (13, 26), (13, 20)]), *STEEL); return a.image()
def mast_flag():
    a = Art(16, 32); a.part(box(3, 2, 5, 32), *DARKWOOD); a.part(poly([(5, 3), (15, 7), (5, 12)]), '#2F3B5C', '#1F2A45', None); a.dots([(8, 6), (9, 6), (8, 8), (9, 8), (8, 7)], '#FBFDFF'); return a.image()
def chest():
    a = Art(32, 32); a.part(rbox(2, 14, 30, 32, 1), '#8A5A3A', '#6B4228', '#B68560', band=1)
    a.part(DD.flat_bottom(ell(16, 14, 14, 9), 15), '#A67A47', '#6B4228', '#C99A62')
    a.dots([(x, y) for x in range(3, 29) for y in (20, 28)], '#93A4BB'); a.part(rbox(13, 17, 19, 23, 1), *GOLD)
    for (x, y) in ((8, 11), (14, 9), (20, 11), (24, 13), (11, 13)): a.part(ell(x, y, 2.4, 1.7), *GOLD)
    a.dots([(16, 19), (16, 20)], K); return a.image()

# --- Night Forest pieces ---
def log_piece():
    a = Art(16, 16); a.part(rbox(1, 8, 15, 16, 2), *DARKWOOD); a.part(ell(13, 12, 2.4, 3), '#E3BE8E', '#C99A62', None); a.dots([(13, 12)], '#A67A47'); a.part({(x, y) for x in range(2, 9) for y in (7, 8) if (x // 2) % 2 == 0}, *DGREEN, line=False); return a.image()
def blue_flower():
    a = Art(16, 16); DD.stem(a, 7, 8, 16, DGREEN); DD.leaf(a, 5, 12, 2.4, 1.3, DGREEN); DD.flower(a, 8, 6, '#9FC8EE', '#FFF1B8'); return a.image()
def owl_stump():
    a = Art(16, 16); a.part(rbox(3, 8, 13, 16, 1), *DARKWOOD); a.part(ell(8, 6, 4, 3.5), '#8A5A3A', '#6B4228', '#B68560')
    a.dots([(6, 5), (10, 5)], '#FFE6A1'); a.dots([(6, 6), (10, 6)], K); a.dots([(8, 7)], '#FFB36B'); return a.image()
def pine_tall():
    a = Art(16, 32); a.part(box(7, 24, 10, 32), *DARKWOOD)
    for (base, hw, top) in ((26, 8, 16), (19, 6.5, 9), (12, 5, 2)): a.part(poly([(8.5, top), (8.5 + hw, base), (8.5 - hw, base)]), *DGREEN)
    a.dots([(8, 3)], '#FFFFFF'); return a.image()
def totem_tall():
    a = Art(16, 32); a.part(rbox(4, 2, 12, 32, 1), *DARKWOOD)
    for y in (6, 16, 26): a.dots([(6, y), (9, y)], '#9FC8EE'); a.dots([(6, y + 3), (7, y + 3), (8, y + 3), (9, y + 3)], K)
    return a.image()
def big_pine():
    a = Art(32, 32); a.part(box(14, 26, 19, 32), *DARKWOOD)
    for (base, hw, top) in ((28, 15, 14), (20, 11, 6), (12, 7, 0)): a.part(poly([(16.5, top), (16.5 + hw, base), (16.5 - hw, base)]), *DGREEN)
    a.dots([(10, 20), (22, 24), (16, 14), (26, 27)], '#9FC8EE'); return a.image()

DECOR = {
    'sky': dict(small=[gear, bolt_box, beacon, crate_small, dish_small, blue_lamp], tall=[antenna, rocket_small, radar, light_pole], big=rocket_pad),
    'jungle': dict(small=[fern, DD.red_mushroom, DD.clover, totem_small, stone, DD.daisy], tall=[vine_pole, torch, bamboo, DD.sunflower], big=jungle_tree),
    'cove': dict(small=[shell, starfish, barrel_small, coin_pile, bottle, skull], tall=[palm_tall, anchor, mast_flag, torch], big=chest),
    'forest': dict(small=[DD.glow_mush, log_piece, DD.crystals, blue_flower, owl_stump, stone], tall=[DD.lantern_pole, pine_tall, totem_tall, DD.tall_mush], big=big_pine),
}

def tile_sheet(w):
    """The boy world's tile sheet, in the same layout as the girls' (gen_dash_art.LAYOUT)."""
    T = 16
    s = Image.new('RGBA', (128, 128))
    at = lambda c, r, im: s.alpha_composite(im, (c * T, r * T))
    for i in range(16):
        exp = ''.join(side for b, side in enumerate('urdl') if i >> b & 1)
        at(i % 8, i // 8, DT.ground(w, exp))
    for k, inner in enumerate(('tl', 'tr', 'bl', 'br')): at(k, 2, DT.ground(w, '', inner))
    at(4, 2, mid_alt(w, 0)); at(5, 2, mid_alt(w, 1)); at(6, 2, block(w)); at(7, 2, crate_empty())
    for k, im in enumerate(DP.strip_cut(lambda W: float_strip(w, W))): at(k, 3, im)
    for k, im in enumerate(DP.strip_cut(lambda W: oneway_strip(w, W))): at(4 + k, 3, im)
    at(0, 4, crate(0)); at(1, 4, crate(1)); at(2, 4, hazard(w))
    at(3, 4, liquid(w, 'top0')); at(4, 4, liquid(w, 'top1')); at(5, 4, liquid(w, 'body'))
    at(6, 4, tuft(w)); at(7, 4, small_flower(w, 0))
    d = DECOR[w]
    for k, f in enumerate(d['small']): at(k, 5, f())
    at(6, 5, small_flower(w, 1)); at(7, 5, small_flower(w, 0).transpose(Image.FLIP_LEFT_RIGHT))
    for k, f in enumerate(d['tall']): at(k, 6, f())
    at(4, 6, d['big']()); at(6, 6, signpost(w)); at(7, 6, fence(w)); at(7, 7, bush(w))
    return s


# ======================= backgrounds =======================
def bg_sky():
    """Sky Base: high blue sky, a floating station far away, cloud banks near."""
    sky = Layer(); bands(sky, [(0, '#5E9AD6'), (34, '#74ADE3'), (70, '#8FC1EA'), (106, '#A6D0F0'), (140, '#BFDDF5'), (170, '#D3E7F7')])
    for (x, y) in rnd_pts(3, 14, 0, BW, 6, 60, 20): twinkle(sky, x, y, '#FFFFFF')
    for (x, y, s) in ((60, 96, 6), (240, 70, 5), (360, 110, 7)): sky.shape(cloud_mask(x, y, s), '#FFFFFF', None, '#DCE6F0', '#B9CBDD', sh_rows=1)
    far = Layer()
    # a floating station: a disc on a tower, antenna, blinking lights
    far.shape(ell(300, 120, 34, 7), '#93A4BB', '#C5D3E0', '#55658A', '#3F4C70')
    far.shape(box(296, 120, 304, 160), '#93A4BB', None, '#55658A', '#3F4C70')
    far.shape(box(286, 104, 314, 118), '#A9B8CC', '#D8E3EE', '#7F8FB0', '#3F4C70')
    for x in range(290, 312, 6): far.put(x, 110, '#FFE6A1'); far.put(x + 1, 110, '#FFE6A1')
    far.shape(box(299, 88, 301, 104), '#55658A'); far.put(300, 86, '#E8536A')
    h1 = lambda x: wave(x, 150, [(2, 10, .7), (6, 5, 1.9)])
    far.shape(under(h1), '#9AA9C4', '#C5D3E0', '#7F8FB0', '#6F7FA0')
    cap = {(x, y) for (x, y) in under(h1) if y < h1(x) + 7}
    for p in cap: far.im.putpixel(p, hx('#FFFFFF'))
    near = Layer()
    bl = set()
    for i in range(14):
        x = i * BW / 14; bl |= cloud_mask(x, 180 + 4 * math.sin(i * 1.7), 9 + 2 * math.sin(i * 2.3))
    bl |= box(0, 184, BW, BH + 3)
    near.shape(bl, '#FFFFFF', None, '#DCE6F0', '#B9CBDD', sh_rows=2)
    for (x, y) in rnd_pts(8, 6, 0, BW, 150, 170, 40): near.shape(ell(x, y, 4, 2), '#93A4BB', None, None, '#55658A'); near.put(x, y - 1, '#8FC1EA')   # drones far off
    return [sky.im, far.im, near.im]

def bg_jungle():
    """Jungle: misty green layers of trees, vines, a waterfall far away."""
    sky = Layer(); bands(sky, [(0, '#CFEFD9'), (40, '#B9E58A'), (90, '#A6DB9A'), (130, '#8FCB7C'), (165, '#7CC26B')])
    for (x, y) in rnd_pts(5, 10, 0, BW, 10, 60, 24): sky.shape(ell(x, y, 10, 4), '#DFF5C4', None, None, None)
    far = Layer()
    h1 = lambda x: wave(x, 110, [(3, 12, .4), (7, 6, 2.2), (13, 3, .9)])
    far.shape(under(h1), '#4E9A4E', '#7CC26B', '#2F6B3A', '#2F6B3A')
    for tx in range(10, BW, 36):   # round jungle crowns
        ty = int(h1(tx)); far.shape(ell(tx, ty - 6, 16, 10) | ell(tx - 8, ty - 1, 10, 7) | ell(tx + 9, ty, 10, 7), '#4E9A4E', '#7CC26B', '#2F6B3A', '#2F6B3A')
    far.shape(box(200, 96, 214, 150), '#D3E7F7', '#FFFFFF', '#9FC8EE', '#74ADE3')   # a waterfall
    for (x, y) in rnd_pts(12, 20, 0, BW, 120, 160, 12): far.put(x, y, '#B9E58A')
    near = Layer()
    h3 = lambda x: wave(x, 160, [(4, 6, .9), (9, 3, 2.6)])
    hedge = under(h3)
    for k in range(20): bx = k * BW / 20; hedge |= ell(bx, h3(bx) + 2, 12, 9)
    near.shape(hedge, '#2F6B3A', '#4E9A4E', '#1F4A2A', '#1F4A2A')
    for x in range(0, BW, 60):     # vines hanging in front
        for y in range(0, 60 + (x // 60 % 3) * 20, 1): near.put(x + 20 + (y // 10) % 2, y, '#4E9A4E')
        near.put(x + 19, 58 + (x // 60 % 3) * 20, '#7CC26B'); near.put(x + 22, 58 + (x // 60 % 3) * 20, '#7CC26B')
    for (x, y) in rnd_pts(31, 18, 0, BW, 150, 190, 14):
        if (x % BW, y) in hedge: near.put(x, y, '#E8536A'); near.put(x + 1, y, '#A82E44')
    return [sky.im, far.im, near.im]

def bg_cove():
    """Pirate Cove: a bright sea with a pirate ship on the horizon, cliffs and palms near."""
    sky = Layer(); bands(sky, [(0, '#8FC1EA'), (40, '#A6D0F0'), (80, '#BFDDF5'), (112, '#D3E7F7'), (136, '#E4F0FA')])
    sky.shape(ell(340, 60, 16, 16), '#FFE6A1', '#FFF6D6', None, '#F2C46B')
    for (x, y, s) in ((80, 50, 5), (220, 36, 4), (400, 70, 6)): sky.shape(cloud_mask(x, y, s), '#FFFFFF', None, '#DCE6F0', '#B9CBDD', sh_rows=1)
    for y0, y1, c in ((140, 152, '#4F9FD0'), (152, 166, '#63AEDB'), (166, 180, '#7BBDE4'), (180, BH, '#95CCEC')):
        for y in range(y0, y1):
            for x in range(BW): sky.put(x, y, c)
    for (x, y) in rnd_pts(9, 36, 0, BW, 142, 192, 10): sky.put(x, y, '#FFFFFF'); sky.put(x + 1, y, '#FFFFFF')
    far = Layer()
    # the pirate ship
    far.shape(poly([(150, 150), (230, 150), (222, 164), (158, 164)]), '#6B4228', '#8A5A3A', '#4A2E1C', '#2A1A10')
    far.shape(box(188, 112, 191, 150), '#4A2E1C'); far.shape(box(166, 124, 169, 150), '#4A2E1C')
    far.shape(poly([(191, 114), (214, 128), (191, 140)]), '#FBFDFF', '#FFFFFF', '#D8E3EE', '#93A4BB')
    far.shape(poly([(166, 126), (148, 138), (166, 146)]), '#FBFDFF', '#FFFFFF', '#D8E3EE', '#93A4BB')
    far.shape(poly([(191, 108), (203, 111), (191, 114)]), '#2F3B5C', None, None, '#1F2A45')
    for (x, w) in ((40, 30), (330, 36)):   # far islands
        I = {p for p in ell(x, 146, w, 8) if p[1] < 145}; far.shape(I, '#B9E58A', None, '#7CC26B', '#4E9A4E')
    near = Layer()
    h3 = lambda x: wave(x, 158, [(3, 8, .6), (8, 4, 2.1)])
    cliff = under(h3)
    near.shape(cliff, '#D9BE8A', '#F2DDB0', '#B5995F', '#8A7148')
    for tx in (30, 150, 290, 390):   # palms on the cliff
        ty = int(h3(tx)); near.shape(box(tx - 1, ty - 22, tx + 2, ty + 2), '#B27A47', None, None, '#7E5230')
        for (dx, dy) in ((-9, -24), (-5, -30), (1, -32), (7, -30), (10, -24)): near.shape(ell(tx + dx, ty + dy, 5, 2.4), '#8ED07A', '#C2EBA8', '#5FAE5E', '#4E9A4E')
    return [sky.im, far.im, near.im]

def bg_forest():
    """Night Forest: a deep night sky with a big moon, black pines in layers, fireflies."""
    sky = Layer(); bands(sky, [(0, '#121A3E'), (30, '#1A2350'), (62, '#232D62'), (96, '#2E3A74'), (130, '#3B4686'), (162, '#4A5496')])
    for r, c in ((34, '#1F2A5A'), (28, '#273265'), (23, '#303B70')): sky.shape(ell(320, 48, r, r), c)
    sky.shape(ell(320, 48, 18, 18), '#FFF6D8', '#FFFFFF', '#F2E4B0', '#E0CC8E')
    for (x, y, r) in ((313, 42, 3), (326, 55, 2.2), (318, 57, 1.5)): sky.shape(ell(x, y, r, r), '#F2E4B0')
    for (x, y) in rnd_pts(9, 44, 0, BW, 4, 130, 14):
        if (x - 320) ** 2 + (y - 48) ** 2 > 40 ** 2:
            if (x * 7 + y) % 5 == 0: twinkle(sky, x, y, '#FFFFFF', '#9FC8EE')
            else: sky.put(x, y, '#FFF1B8' if x % 2 else '#9FC8EE')
    far = Layer()
    h1 = lambda x: wave(x, 126, [(2, 9, .5), (5, 5, 2.0)])
    far.shape(under(h1), '#1F2A5A', '#2E3A74', None, '#121A3E')
    for tx in range(6, BW, 22):   # a ridge of black pines
        ty = int(h1(tx)); far.shape(poly([(tx, ty - 26 - (tx * 7) % 9), (tx + 9, ty + 2), (tx - 9, ty + 2)]), '#121A3E', None, None, '#0C1230')
    near = Layer()
    h3 = lambda x: wave(x, 164, [(4, 5, .9), (9, 3, 2.6)])
    hedge = under(h3)
    for k in range(18): bx = k * BW / 18; hedge |= ell(bx, h3(bx) + 3, 12, 9)
    near.shape(hedge, '#1F4A2A', '#2F6B3A', '#163A20', '#0F2A18')
    for tx in range(20, BW, 70):   # nearer pines, dark green
        ty = int(h3(tx)); near.shape(poly([(tx, ty - 40), (tx + 12, ty + 4), (tx - 12, ty + 4)]), '#163A20', '#2F6B3A', None, '#0F2A18')
    for (x, y) in rnd_pts(8, 16, 0, BW, 100, 160, 20):   # fireflies
        near.put(x, y, '#FFF1B8'); near.put(x + 1, y, (255, 241, 184, 120)); near.put(x - 1, y, (255, 241, 184, 120)); near.put(x, y - 1, (255, 241, 184, 120)); near.put(x, y + 1, (255, 241, 184, 120))
    return [sky.im, far.im, near.im]

BGm.BG.update({'sky': bg_sky, 'jungle': bg_jungle, 'cove': bg_cove, 'forest': bg_forest})


# ======================= sprites: creatures, the Kraken, collectibles and power-ups =======================
from dash_foes import angry_eye, x_eye, hline, BLUSH

DRONE = ('#A9B8CC', '#7F8FB0', '#D8E3EE')
def drone_frames():
    """Sky Base flier: a grey disc with a red eye and two whirring rotors."""
    out = []
    for f in range(2):
        a = Art(16, 16); dy = f
        for cx in (4, 12):
            rot = box(cx - 3, 3 + dy, cx + 4, 4 + dy) if f == 0 else box(cx - 2, 3 + dy, cx + 3, 4 + dy)
            a.part(rot, '#55658A', None, None, line=False)
            a.dots([(cx, 4 + dy), (cx, 5 + dy)], '#3F4C70')
        a.part(ell(8, 9.5 + dy, 6.5, 3.8), *DRONE, band=1)
        a.part(ell(5, 9.5 + dy, 2.2, 2.2), '#E8536A', '#A82E44', '#FF9BAE'); a.dots([(4, 9 + dy)], '#FFFFFF')
        a.dots([(3, 7 + dy), (4, 7 + dy), (5, 6 + dy)], K)                          # a cross brow over the eye
        a.dots([(10, 11 + dy), (12, 11 + dy)], '#8FC1EA')
        a.dots([(6, 14 + dy), (10, 14 + dy)], '#55658A')
        out.append(a.image())
    return out

ROBOT = ('#8FC1EA', '#5E9AD6', '#D3E7F7')
def robot_frames():
    """Sky Base walker: a boxy little robot with a grumpy screen and treads."""
    out = []
    for f in range(2):
        a = Art(16, 16); dy = 0 if f == 0 else -1
        a.part(rbox(2, 12 + dy, 14, 16, 1), '#55658A', '#3F4C70', '#7F8FB0')
        a.dots([(x, 14 + dy) for x in range(3 + f, 14, 2)], '#3F4C70')
        a.part(rbox(3, 4 + dy, 13, 12 + dy, 1), *ROBOT, band=1)
        a.part(box(4, 6 + dy, 10, 10 + dy), '#2F3B5C', None, None, line=False)
        a.dots([(5, 7 + dy), (8, 7 + dy)], '#2EE6D6'); a.dots([(6, 9 + dy), (7, 9 + dy)], '#2EE6D6')   # a cross little face on the screen
        a.dots([(4, 6 + dy), (9, 6 + dy)], '#2EE6D6')
        a.dots([(8, 2 + dy), (8, 3 + dy)], K); a.dots([(8, 1 + dy)], '#E8536A')
        a.dots([(12, 8 + dy)], '#FFE6A1')
        out.append(a.image())
    return out

def springbot_frames():
    """Sky Base hopper: a round bot on a coil spring: sit, squash, stretch."""
    out = []
    for f in range(3):
        a = Art(16, 16); top = (6, 8, 1)[f]
        coil = [(y, 4 if (y // 2) % 2 else 11) for y in range(top + 7, 15)]
        for (y, x) in coil: a.dots([(x, y), (x + 1, y)], '#93A4BB')
        a.dots([(x, 15) for x in range(4, 13)], '#55658A')
        a.part(ell(8, top + 3.5, 5, 3.8 if f != 1 else 3), *ROBOT, band=1)
        a.part(box(5, top + 2, 11, top + 5), '#2F3B5C', None, None, line=False)
        a.dots([(6, top + 3), (9, top + 3)], '#FFE6A1'); a.dots([(7, top + 4), (8, top + 4)], '#FFE6A1')
        a.dots([(8, top - 1), (8, top)], K); a.dots([(8, top - 2)], '#E8536A')
        out.append(a.image())
    return out

GULL = ('#FBFDFF', '#D8E3EE', '#FFFFFF')
def gull_frames():
    """Pirate Cove flier: a seagull with a cross look, wings up / down."""
    out = []
    for f in range(2):
        a = Art(16, 16); dy = f
        if f == 0: a.part(poly([(5, 9), (0, 2), (2, 1), (7, 7)]), *GULL); a.part(poly([(11, 9), (16, 2), (14, 1), (9, 7)]), *GULL)
        else: a.part(poly([(5, 9), (0, 13), (1, 10), (7, 8)]), *GULL); a.part(poly([(11, 9), (16, 13), (15, 10), (9, 8)]), *GULL)
        a.part(ell(8, 9.5 + dy, 5.5, 3.6), *GULL, band=1)
        a.part(ell(4, 7.5 + dy, 2.8, 2.6), *GULL)
        a.part(poly([(1, 7 + dy), (3, 6 + dy), (3, 9 + dy)]), '#FFB36B', '#F08A4B', None)
        a.dots([(3, 6 + dy)], K); a.dots([(2, 5 + dy), (3, 5 + dy)], K)
        a.dots([(6, 13 + dy), (10, 13 + dy)], '#FFB36B')
        out.append(a.image())
    return out

CRAB = ('#E8536A', '#A82E44', '#FF9BAE')
def crab_frames():
    """Pirate Cove walker: a red crab scuttling sideways, claws up."""
    out = []
    for f in range(2):
        a = Art(16, 16); dy = 0 if f == 0 else -1
        for (x0, x1) in ((1, 4), (12, 15)):
            a.dots([(x0 + (1 - f), 13), (x1 - (1 - f), 13), (x0, 15), (x1, 15), (x0 + 1, 14), (x1 - 1, 14)], K)
        a.part(ell(8, 10 + dy, 6, 4), *CRAB, band=1)
        for cx in (2.5, 13.5):
            a.part(ell(cx, 5 + dy, 2.4, 2.2), *CRAB); a.dots([(round(cx) - 1 if cx < 8 else round(cx) + 1, 3 + dy)], K)
        a.dots([(5, 6 + dy), (10, 6 + dy)], K); a.dots([(5, 7 + dy), (10, 7 + dy)], '#FFFFFF'); a.dots([(5, 8 + dy), (10, 8 + dy)], K)
        a.dots([(4, 5 + dy), (11, 5 + dy)], K)
        a.dots([(7, 11 + dy), (8, 11 + dy), (9, 11 + dy)], '#A82E44')
        out.append(a.image())
    return out

FISH = ('#5E9AD6', '#3F7FD0', '#9FC8EE')
def fish_frames():
    """Pirate Cove hopper: a blue fish that leaps: sit (flat), crouch, hop (tail up)."""
    out = []
    for f in range(3):
        a = Art(16, 16); top = (7, 9, 3)[f]
        a.part(poly([(12, top + 4), (16, top), (16, top + 8)]), *FISH)
        a.part(ell(7, top + 4, 6, 3.6 if f != 1 else 3), *FISH, band=1)
        a.part(ell(7, top + 5, 3, 1.6), '#D3E7F7', None, None, line=False)
        a.dots([(3, top + 3)], '#FFFFFF'); a.dots([(3, top + 4), (2, top + 4), (4, top + 4)], K); a.dots([(2, top + 2), (3, top + 2)], K)
        a.dots([(1, top + 5)], K)
        a.dots([(6, top + 1), (7, top), (8, top + 1)], '#3F7FD0')
        out.append(a.image())
    return out

KRAKEN = ('#A58BC8', '#7E6BB0', '#C9B6E3')
def boss_kraken_frames():
    """Pirate Cove boss: a big purple kraken, tentacles curling; frame 1 shifts them; hurt goes pale with X eyes."""
    out = []
    for f in range(3):
        a = Art(80, 67); hurt = f == 2
        body = KRAKEN if not hurt else ('#E6DCF3', '#C9B6E3', '#FFFFFF'); o = 2 if f == 1 else 0
        for i, (x0, y0, x1, y1) in enumerate(((8, 44, 2, 64), (22, 50, 14, 66), (40, 52, 40, 66), (58, 50, 66, 66), (72, 44, 78, 64))):
            dx = o if i % 2 else -o
            m = set()
            for t in range(0, 11):
                tt = t / 10; cx = x0 + (x1 + dx - x0) * tt + 4 * math.sin(tt * math.pi) * (1 if i % 2 else -1); cy = y0 + (y1 - y0) * tt
                m |= ell(cx, cy, 4.5 - tt * 2, 3.5)
            a.part(m, *body, band=2)
            for t in range(1, 10, 2):
                tt = t / 10; cx = x0 + (x1 + dx - x0) * tt + 4 * math.sin(tt * math.pi) * (1 if i % 2 else -1); cy = y0 + (y1 - y0) * tt
                a.dots([(round(cx), round(cy) + 1)], '#F7B9CB' if not hurt else '#FFFFFF')
        a.part(ell(40, 30, 28, 22), *body, band=3)
        a.part(ell(40, 24, 20, 12), body[2], None, None, line=False)
        for ex, d in ((26, 1), (54, -1)):
            a.part(ell(ex, 30, 8, 8), '#FFFFFF', '#E6DDE8', None)
            if not hurt:
                a.part(box(ex - 2 + d, 28, ex + 2 + d, 34), K, None, None, line=False); a.px[(ex - 2 + d, 28)] = '#FFFFFF'
                for i in range(8):
                    y = 20 + (i if d > 0 else 7 - i) // 2
                    for k in range(3): a.px[(ex - 4 + i, y + k)] = K
            else: x_eye(a, ex, 30, 3, 2)
        if not hurt: hline(a, 32, 49, 44, K, 2); a.px[(31, 43)] = K; a.px[(31, 42)] = K; a.px[(49, 43)] = K; a.px[(49, 42)] = K
        else: a.part(ell(40, 45, 4, 3), '#C94F7E', None, None)
        a.part(ell(16, 38, 3, 1.6), BLUSH, None, None, line=False); a.part(ell(64, 38, 3, 1.6), BLUSH, None, None, line=False)
        a.part(poly([(28, 12), (52, 12), (56, 2), (46, 8), (40, 0), (34, 8), (24, 2)]), '#2F3B5C', '#1F2A45', '#55658A')   # a pirate hat
        a.dots([(38, 7), (39, 7), (41, 7), (42, 7), (40, 8), (38, 9), (42, 9), (39, 10), (41, 10)], '#FBFDFF')
        out.append(a.image())
    return out

def ink_drop():
    a = Art(6, 8); a.part(ell(3, 5, 2.5, 2.5) | {(2, 1), (3, 1), (2, 2), (3, 2), (2, 0)}, '#2F3B5C', '#1F2A45', '#55658A'); return a.image()
def ink_blob():
    a = Art(10, 16); a.part(ell(5, 10, 4.4, 5.4) | ell(4, 3, 2.4, 2.6), '#2F3B5C', '#1F2A45', '#55658A', band=1); a.dots([(3, 8), (3, 9)], '#55658A'); return a.image()

def star_frames():
    """A spinning gold star, 12 x 12, 4 frames (edge-on at frame 2)."""
    out = []
    for i, sx in enumerate((1, .62, .18, .62)):
        a = Art(12, 12)
        m = {(x, y) for (x, y) in star(6, 6.2, 5.6, 2.6) if abs(x + .5 - 6) <= 6 * sx + .5}
        m = {(round(6 + (x + .5 - 6) * sx - .5), y) for (x, y) in star(6, 6.2, 5.8, 2.7)}
        if i == 2: m = box(5, 1, 7, 11)
        a.part(m, GOLD[1] if i == 3 else GOLD[0], mix(GOLD[1], INK, .2) if i == 3 else GOLD[1], None if i == 3 else GOLD[2])
        if i == 0: a.dots([(4, 4), (5, 3)], '#FFFFFF')
        out.append(a.image())
    return out

def coin_base(a, empty=False):
    c = ('#D8D4D0', '#B9B3AE', '#F0ECE8') if empty else GOLD
    a.part(ell(8, 8, 6.5, 6.5), *c, band=2); a.part(ell(8, 8, 4.2, 4.2), c[1], None, None, line=False)
    a.part(star(8, 8.4, 3, 1.3), c[2] if not empty else '#F0ECE8', None, None, line=False)
def coin_frames():
    out = []
    for f in range(4):
        a = Art(16, 16); coin_base(a)
        if f == 1: a.dots([(4, 4), (5, 3), (4, 5)], '#FFFFFF')
        if f == 2: a.dots([(x, 3) for x in range(5, 12)] + [(3, 8), (12, 8)], '#FFFFFF')
        if f == 3: a.dots([(11, 4), (12, 5), (10, 3)], '#FFFFFF')
        out.append(a.image())
    return out
def coin_empty():
    a = Art(16, 16); coin_base(a, True); return a.image()

def jetpack_frames():
    """The double-jump power-up: a little jetpack with two flames, 2-frame flicker."""
    out = []
    for f in range(2):
        a = Art(16, 16)
        a.part(rbox(3, 2, 8, 11, 1), *STEEL, band=1); a.part(rbox(8, 2, 13, 11, 1), *STEEL, band=1)
        a.dots([(5, 4), (10, 4)], '#E8536A'); a.dots([(4, 7), (5, 7), (9, 7), (10, 7)], '#55658A')
        for cx in (5.5, 10.5):
            a.part(ell(cx, 13 + f, 1.8, 2.2 + f * .4), '#FFB36B', '#F08A4B', '#FFE6A1', line=False)
            a.dots([(round(cx) - 1, 12 + f)], '#FFE6A1')
        out.append(a.image())
    return out

def glider_canopy(a, cx, top, w, c=('#8FC1EA', '#5E9AD6', '#D3E7F7')):
    m = {(x, y) for (x, y) in ell(cx, top + 6, w / 2, 6) if y <= top + 6}
    a.part(m, *c, band=1)
    for x in range(round(cx - w / 2) + 2, round(cx + w / 2) - 1, 4): a.dots([(x, y) for y in range(top + 1, top + 7) if (x, y) in m], c[1])
def glider_frames():
    """The float power-up: a folded hang glider, 2-frame bob."""
    out = []
    for f in range(2):
        a = Art(16, 16); dy = f
        glider_canopy(a, 8, 3 + dy, 14)
        a.part(box(7, 9 + dy, 9, 15 + dy), *STEEL)
        a.dots([(3, 9 + dy), (12, 9 + dy)], '#55658A')
        out.append(a.image())
    return out
def glider_open():
    a = Art(36, 22)
    glider_canopy(a, 18, 1, 34)
    a.dots([(x, y) for x in range(3, 34) for y in (8,) if (x, y) not in a.px], '#55658A')
    a.part(box(17, 8, 19, 22), *STEEL); a.part(box(9, 8, 10, 16) | box(26, 8, 27, 16), '#55658A', None, None, line=False)
    a.part(box(8, 16, 28, 18), '#55658A', '#3F4C70', None)
    return a.image()

def goal_boy_frames():
    """A checkered finish flag on a steel pole, 2-frame wave."""
    out = []
    for f in range(2):
        a = Art(32, 48)
        a.part(rbox(1, 42, 13, 48, 2), *STEEL); a.part(box(6, 4, 9, 43), '#D8E3EE', '#93A4BB', '#FFFFFF')
        a.part(ell(7.5, 3, 2.6, 2.6), *GOLD)
        ph = f * math.pi; top = lambda x: 7 + 1.4 * math.sin((x - 9) / 3.2 + ph)
        pts = [(9, 7)] + [(x, top(x)) for x in range(10, 31, 2)] + [(31, top(31) + 14)] + [(x, top(x) + 14) for x in range(30, 9, -2)] + [(9, 21)]
        flag = poly(pts)
        a.part(flag, None, '#1F2A45', None, fill=lambda x, y: '#2F3B5C' if ((x - 9) // 4 + (y - round(top(x))) // 4) % 2 == 0 else '#FBFDFF', band=1)
        out.append(a.image())
    return out

def checkpoint_boy_frames():
    """A small pennant on a post: grey until reached, blue after."""
    out = []
    for on in (0, 1):
        a = Art(16, 32)
        c = ('#5E9AD6', '#3F7FD0', '#9FC8EE') if on else ('#C9C3BE', '#A8A29D', '#E3DED9')
        a.part(rbox(3, 28, 13, 32, 1), *STEEL); a.part(box(6, 4, 9, 29), '#D8E3EE', '#93A4BB', '#FFFFFF')
        a.part(poly([(9, 5), (16, 9), (9, 13)]), *c)
        a.part(ell(7.5, 3, 2, 2), *GOLD)
        im = a.image()
        if on:
            for (x, y) in ((1, 1), (14, 2), (14, 15)): put(im, x, y, '#FFFFFF'); [put(im, x + dx, y + dy, '#FFF1B8') for dx, dy in N4]
        out.append(im)
    return out

def add_sprites(S):
    S['drone'] = (16, 16, drone_frames(), 'Sky Base flier: drone, rotors 2 frames ~80 ms')
    S['robot'] = (16, 16, robot_frames(), 'Sky Base walker: robot, 2 frames ~200 ms')
    S['springbot'] = (16, 16, springbot_frames(), 'Sky Base hopper: spring bot, 0 sit, 1 squash, 2 stretch')
    S['gull'] = (16, 16, gull_frames(), 'Pirate Cove flier: seagull, wings 2 frames')
    S['crab'] = (16, 16, crab_frames(), 'Pirate Cove walker: crab, 2 frames')
    S['fish'] = (16, 16, fish_frames(), 'Pirate Cove hopper: leaping fish, 0 sit, 1 crouch, 2 hop')
    S['boss_kraken'] = (80, 67, boss_kraken_frames(), 'Pirate Cove boss: the Kraken, 0-1 idle, 2 hurt')
    S['ink'] = (6, 8, [ink_drop()], 'kraken rain')
    S['ink_blob'] = (10, 16, [ink_blob()], 'kraken aimed shot')
    S['star'] = (12, 12, star_frames(), 'boy collectible: a spinning star (the heart)')
    S['coin'] = (16, 16, coin_frames(), 'boy collectible: a gold coin (the locket), shine 1-2-3 every ~1.2 s')
    S['coin_empty'] = (16, 16, [coin_empty()], 'HUD slot for a coin not found yet')
    S['jetpack'] = (16, 16, jetpack_frames(), 'boy power-up: jetpack (double jump), 2-frame flicker')
    S['glider'] = (16, 16, glider_frames(), 'boy power-up: glider (float), 2-frame bob')
    S['glider_open'] = (36, 22, [glider_open()], 'held over the hero while floating (as umbrella_open)')
    S['goal_boy'] = (32, 48, goal_boy_frames(), 'boy goal: checkered flag, 2-frame wave')
    S['checkpoint_boy'] = (16, 32, checkpoint_boy_frames(), 'boy checkpoint pennant: 0 not reached, 1 reached')
