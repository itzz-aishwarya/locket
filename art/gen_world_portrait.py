"""The garden map for portrait (decision 65): 195 x 422 art px (390 x 844 world px at 2x), from the landscape
ground's own art. The top 52 art px sit under the top bar. Plots, trees, decorations and avatars are separate sprites.
Writes art/world_portrait.png and art/trees_portrait.png (4 trees, 32 x 40 art px each). Run: python art/gen_world_portrait.py"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
img = lambda n: Image.open(os.path.join(HERE, n)).convert('RGBA')
AW, AH, TOP = 195, 422, 52                     # TOP: where the garden starts below the top bar (art px)
ground = Image.open(os.path.join(HERE, '..', 'public', 'assets', 'world_ground.png')).convert('RGBA')
out = Image.new('RGBA', (AW, AH))

grass = ground.crop((262, 140, 442, 330))               # plain grass with its little flowers
for y in range(0, AH, grass.height):
    for x in range(0, AW, grass.width): out.alpha_composite(grass, (x, y))
fence = ground.crop((40, 0, 235, 9))                    # the picket fence along the top
out.alpha_composite(fence, (0, 0))

d = ImageDraw.Draw(out)
PATH, EDGE = ground.getpixel((205, 250))[:3], ground.getpixel((194, 250))[:3]
def path(x0, y0, x1, y1):
    d.rectangle((x0 - 1, y0 - 1, x1 + 1, y1 + 1), fill=EDGE); d.rectangle((x0, y0, x1, y1), fill=PATH)
path(90, TOP + 58, 99, TOP + 80); path(30, TOP + 58, 180, TOP + 67)
stone = ground.crop((83, 70, 93, 77))
for x in (44, 70, 120, 150): out.alpha_composite(stone, (x, TOP + 60))

pond = ground.crop((500, 32, 622, 108))
pp = pond.load()
for yy in range(pond.height):                          # leave out the old path that ran under the pond
    for xx in range(pond.width):
        r, g, b, _ = pp[xx, yy]
        if ((xx + .5 - 60) / 59) ** 2 + ((yy + .5 - 38) / 38.5) ** 2 > 1: pp[xx, yy] = (0, 0, 0, 0)   # keep only the pond's oval
out.alpha_composite(pond, (128, TOP - 14))
d.rectangle((90, TOP + 68, 99, TOP + 80), fill=PATH); d.line((89, TOP + 68, 89, TOP + 81), fill=EDGE); d.line((100, TOP + 68, 100, TOP + 81), fill=EDGE); d.line((89, TOP + 81, 100, TOP + 81), fill=EDGE)
out.alpha_composite(img('house.png'), (14, TOP + 8))
out.save(os.path.join(HERE, 'world_portrait.png'))

# Trees as their own sprites, so the avatar can walk behind them (depth-sorted in the scene).
trees = Image.new('RGBA', (32 * 4, 40))
for i, (sx, sy, r) in enumerate([(130, 318, 11), (470, 330, 12), (26, 312, 12), (612, 190, 13)]):
    t = ground.crop((sx - 16, sy - r - 6, sx + 16, sy - r + 34))
    tp = t.load()
    for yy in range(t.height):                          # keep the tree, drop the grass around it
        for xx in range(t.width):
            inside = (xx - 16) ** 2 + (yy - r - 6) ** 2 <= (r + 2.5) ** 2 or (abs(xx - 16) <= 3 and r + 6 <= yy <= 2 * r + 10)
            if not inside: tp[xx, yy] = (0, 0, 0, 0)
    trees.alpha_composite(t, (i * 32, 0))
trees.save(os.path.join(HERE, 'trees_portrait.png'))
print('ok')
