"""Converts World 1-1 from feresr/super-mario-bros (assets/world1-1: a uint16 width and height, then per tile, column by
column, three 32-bit numbers: texture, editor texture, properties) into a Star Dash map (decision 109): 12 rows, the
same layout in Star Dash's tiles. Writes src/games/dash/smb11.json. Run: python games/dash/smb11.py <path to world1-1>"""
import json, os, struct, sys

TEX = ('EMPTY MARIO_STAND MARIO_RUN_1 MARIO_RUN_2 MARIO_RUN_3 MARIO_JUMP MARIO_DRIFT MARIO_DEAD MARIO_GROWING SUPER_MARIO_STAND '
       'SUPER_MARIO_RUN_1 SUPER_MARIO_RUN_2 SUPER_MARIO_RUN_3 SUPER_MARIO_JUMP SUPER_MARIO_DRIFT SUPER_MARIO_DUCK GOOMBA GOOMBA_CRUSHED '
       'QUESTION_BLOCK_1 QUESTION_BLOCK_2 QUESTION_BLOCK_3 QUESTION_BLOCK_OFF MUSHROOM FLOOR TUBE_TOP_LEFT TUBE_TOP_RIGHT TUBE_RIGHT '
       'TUBE_LEFT CLOUD BRICK BLOCK BUSH_RIGHT BUSH_CENTER BUSH_LEFT BACKGROUND_CLOUD_TOP_LEFT BACKGROUND_CLOUD_TOP_CENTER '
       'BACKGROUND_CLOUD_TOP_RIGHT BACKGROUND_CLOUD_BOTTOM_LEFT BACKGROUND_CLOUD_BOTTOM_CENTER BACKGROUND_CLOUD_BOTTOM_RIGHT '
       'BRICK_DEBRIS_1 BRICK_DEBRIS_2 BRICK_DEBRIS_3 BRICK_DEBRIS_4 BACKGROUND_MOUNTAIN_1 BACKGROUND_MOUNTAIN_2 BACKGROUND_MOUNTAIN_3 '
       'BACKGROUND_MOUNTAIN_4 BACKGROUND_MOUNTAIN_5 COIN_1 COIN_2 COIN_3 COIN_4 TURTLE_1 TURTLE_2 TURTLE_SHELL_1 TURTLE_SHELL_2 '
       'FLAG_TOP FLAG_RIGHT FLAG_LEFT FLAG_POLE CASTLE_1 CASTLE_2 CASTLE_3 CASTLE_4 CASTLE_5 CASTLE_6 CASTLE_DOOR CASTLE_8 '
       'COIN_SMALL_1 COIN_SMALL_2 COIN_SMALL_3 ONE_UP ONE_UP_LABEL ONEHUNDRED TWOHUNDRED THOUSAND MARIO_FLAG_1 MARIO_FLAG_2').split()

b = open(sys.argv[1], 'rb').read()
W, H = struct.unpack('<HH', b[:4])
cell = [[None] * W for _ in range(H)]
for i in range((len(b) - 4) // 12):
    t, e, p = struct.unpack('<iiI', b[4 + i * 12:16 + i * 12])
    x, y = i // H, i % H
    name = lambda v: TEX[v] if 0 <= v < len(TEX) else 'EMPTY'
    cell[y][x] = (name(t), name(e))

TOP = H - 12  # keep the bottom 12 rows (the top two are empty sky)
out = [['.'] * W for _ in range(12)]
pole_x = castle_x = None
for y in range(TOP, H):
    for x in range(W):
        t, e = cell[y][x]
        ch = '.'
        if t in ('FLOOR', 'TUBE_LEFT', 'TUBE_RIGHT', 'TUBE_TOP_LEFT', 'TUBE_TOP_RIGHT'): ch = '#'   # pipes become pillars of ground
        elif t in ('BLOCK', 'BRICK'): ch = 'B'
        elif t == 'QUESTION_BLOCK_1': ch = {'MUSHROOM': 'W', 'ONE_UP': '+'}.get(e, '?')
        elif t in ('GOOMBA', 'TURTLE_1'): ch = 'l'
        elif t == 'BUSH_CENTER': ch = 'u'
        elif t == 'BACKGROUND_MOUNTAIN_2' and y == H - 3: ch = 'D'
        elif t == 'FLAG_POLE' and pole_x is None: pole_x = x
        elif t.startswith('CASTLE'): castle_x = x if castle_x is None else min(castle_x, x)
        out[y - TOP][x] = ch
ground = 12 - 2  # the floor's top row after the crop
# the flagpole: our tall pole stands where SMB's does (its base block goes; the pole rises from the floor)
for y in range(12):
    if out[y][pole_x] == 'B': out[y][pole_x] = '.'
out[ground - 1][pole_x] = 'G'
out[ground - 1][castle_x] = 'H'
# you start where Mario does; three lockets (the stars) in SMB's well-known spots, a checkpoint at the half-way point
out[ground - 1][3] = 'P'
def put(x, y, ch):
    assert out[y][x] == '.', (x, y, out[y][x]); out[y][x] = ch
put(64, ground - 6, 'L')   # up by the hidden 1-up block
put(85, 0, 'L')            # high above the long brick row
put(pole_x - 11, ground - 9, 'L')  # over the top of the last staircase
put(112, ground - 1, 'C')
# a trail of hearts along the way (the ?-blocks hold more)
for x0, y, n in [(14, ground - 4, 3), (32, ground - 6, 3), (45, ground - 7, 2), (57, ground - 8, 3), (70, ground - 3, 4), (94, ground - 7, 3), (120, ground - 3, 4), (150, ground - 6, 3), (166, ground - 3, 4), (184, ground - 3, 3)]:
    for k in range(n):
        if out[y][x0 + k] == '.': out[y][x0 + k] = 'h'
rows = [''.join(r) for r in out]
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'games', 'dash', 'smb11.json')
json.dump(rows, open(dst, 'w'), indent=0)
print('\n'.join(rows)); print('pole', pole_x, 'castle', castle_x, 'width', W)
