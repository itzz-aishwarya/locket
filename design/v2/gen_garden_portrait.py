"""A mockup of the garden re-arranged for portrait (V2), composed from the game's real art.
Out: design/v2/assets/garden_portrait.png at stage px (390 x 740: the world below the top bar), 1 art px = 2 stage px.
The cottage and pond sit at the top, the path runs under them, the 3 x 3 plots fill the width, trees and a
bench at the bottom. Run: python design/v2/gen_garden_portrait.py"""
import json, os, re
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, '..', '..', 'public', 'assets')
img = lambda n: Image.open(os.path.join(A, n)).convert('RGBA')
AW, AH = 195, 370                                    # art px (x2 = 390 x 740 stage px)
out = Image.new('RGBA', (AW, AH))

ground, sway = img('world_ground.png'), img('world_sway.png').crop((0, 0, 640, 360))
grass = ground.crop((262, 140, 442, 330))               # plain grass with its little flowers
for y in range(0, AH, grass.height):
    for x in range(0, AW, grass.width): out.alpha_composite(grass, (x, y))

# Path: under the cottage and down the middle to the plots, in the ground's own path colour and stones.
d = ImageDraw.Draw(out)
PATH, EDGE = ground.getpixel((205, 250))[:3], ground.getpixel((194, 250))[:3]
def path(x0, y0, x1, y1):
    d.rectangle((x0 - 1, y0 - 1, x1 + 1, y1 + 1), fill=EDGE); d.rectangle((x0, y0, x1, y1), fill=PATH)
path(30, 58, 180, 67); path(90, 58, 99, 80)
stone = ground.crop((83, 70, 93, 77))
for x in (44, 70, 120, 150): out.alpha_composite(stone, (x, 60))

# Pond (top right, running off the edge) and the cottage (top left) with its pot.
pond = ground.crop((500, 32, 622, 108))
pp = pond.load()
for yy in range(pond.height):                         # drop the bits of the old path that sit under the pond
    for xx in range(pond.width):
        if yy > 55 and pp[xx, yy][:3] in (PATH, EDGE) or (yy > 60 and abs(pp[xx, yy][0] - PATH[0]) < 14 and abs(pp[xx, yy][1] - PATH[1]) < 14 and abs(pp[xx, yy][2] - PATH[2]) < 14): pp[xx, yy] = (0, 0, 0, 0)
out.alpha_composite(pond, (128, -14))
out.alpha_composite(img('house.png'), (14, 8))
decor = img('decor.png')
out.alpha_composite(decor.crop((0, 0, 32, 32)), (60, 26))

# Plots: 3 x 3 filling the width (56 art px each, 7 px gaps).
PX = [5, 69, 133]; PY = [84, 152, 220]
plants = img('plants_sheet.png')
bed_open, bed_locked, lock = img('bed_open.png'), img('bed_locked.png'), img('lock_sign.png')
def crops(px, py, row, stage):
    f = plants.crop((stage * 24, row * 32, stage * 24 + 24, row * 32 + 32))
    for j in range(3):
        for i in range(3): out.alpha_composite(f, (px + i * 16, py + j * 16 - 14))
for r in range(3):
    for c in range(3):
        k = r * 3 + c
        x, y = PX[c], PY[r]
        if k < 4:
            out.alpha_composite(bed_open, (x, y))
            if k == 0: crops(x, y, 0, 3)            # strawberries, ready
            if k == 1: crops(x, y, 1, 4)            # roses, thirsty
            if k == 2: crops(x, y, 2, 1)            # tomatoes, sprouting
        else:
            out.alpha_composite(bed_locked, (x, y))
            if k == 4: out.alpha_composite(lock, (x + 19, y + 18))
            else:
                l2 = lock.copy(); l2.putalpha(l2.getchannel('A').point(lambda a: a * 55 // 100)); out.alpha_composite(l2, (x + 19, y + 18))

# Trees and bushes at the bottom, a bench.
def tree(sx, sy, r, tx, ty):                          # trees are painted into the ground layer
    t = ground.crop((sx - r - 3, sy - r - 4, sx + r + 4, sy + r + 7))
    tp = t.load()
    for yy in range(t.height):                        # keep the tree, let our own grass show around it
        for xx in range(t.width):
            if (xx - r - 3) ** 2 + (yy - r - 4) ** 2 > (r + 2.5) ** 2 and yy < t.height - 5: tp[xx, yy] = (0, 0, 0, 0)
    out.alpha_composite(t, (tx, ty))
tree(130, 318, 11, 2, 296); tree(470, 330, 12, 158, 290); tree(26, 312, 12, 150, 330); tree(612, 190, 13, -10, 330)
out.alpha_composite(decor.crop((64, 0, 96, 32)), (88, 296))
out.alpha_composite(decor.crop((96, 0, 128, 32)), (40, 286))   # birdbath

# Your avatar beside the strawberries, from the app's avatar art (pixel rects in avatars.json).
av = json.loads(json.load(open(os.path.join(HERE, 'avatars.json'), encoding='utf-8')))['You']
sprite = Image.new('RGBA', (34, 50))
sd = ImageDraw.Draw(sprite)
for fill, dpath in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', av):
    for x, y, w in re.findall(r'M(\d+) (\d+)h(\d+)', dpath): sd.rectangle((int(x), int(y), int(x) + int(w) - 1, int(y)), fill=fill)
d.ellipse((76, 76, 92, 80), fill=(90, 58, 87, 60))
out.alpha_composite(sprite, (67, 31))

out.resize((AW * 2, AH * 2), Image.NEAREST).save(os.path.join(HERE, 'assets', 'garden_portrait.png'))
print('ok')
