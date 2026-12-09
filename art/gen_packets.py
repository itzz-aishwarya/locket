"""Seed packets: cream paper packet, crimped top, a band in the plant's colour and a window showing the real ripe produce.
18x22 art each (shown at 2x = 36x44), one row of 11 in CROPS order."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return "#" + "".join("%02x" % round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def RAMP(b): return [mix(b, "#FFFFFF", .45), b, mix(b, "#8C3D6E", .28), mix(b, "#3B1F35", .55)]
PAPER = RAMP("#FFF1E0")
PLANTS = [("strawberry", "#F2667E", 22), ("rose", "#F49AB8", 10), ("tomato", "#F5775F", 20), ("onion", "#D7A0D8", 22), ("blueberry", "#8DA6EC", 19),
          ("grapes", "#B48BE0", 14), ("apple", "#F26A78", 13), ("sunflower", "#FFD45E", 9), ("golden", "#FFD068", 10), ("tulip", None, 10), ("moon", "#CFC6F5", 12)]
sheet = Image.open(os.path.join(HERE, "plants_sheet.png")).convert("RGBA")
W, H = 18, 22
out = Image.new("RGBA", (W * len(PLANTS), H), (0, 0, 0, 0))
for n, (k, band, fy) in enumerate(PLANTS):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); P = im.load()
    def put(x, y, c): P[x, y] = hx(c) + (255,)
    body = {(x, y) for x in range(1, 17) for y in range(2, 21)}
    crimp = {(x, 1) for x in range(1, 17) if x % 2 == 1} | {(x, 2) for x in range(1, 17)}
    for (x, y) in body | crimp:
        put(x, y, PAPER[2] if x == 16 or y == 20 else PAPER[0] if x == 1 else PAPER[1])
    stripes = ["#FF9EC4", "#FFE07A", "#9ED8F2"]
    for x in range(1, 17):                                   # colour band under the crimp
        for y in (3, 4):
            c = stripes[x % 3] if band is None else (RAMP(band)[0] if y == 3 else RAMP(band)[1])
            put(x, y, c)
    win = (2, 6, 15, 19)                                      # 14x14 window with the ripe produce
    frame = sheet.crop((3 * 24, n * 32, 4 * 24, (n + 1) * 32))
    crop = frame.crop((12 - 7, fy - 7, 12 + 7, fy + 7))
    for y in range(win[1] - 1, win[3] + 2):
        for x in range(win[0] - 1, win[2] + 2):
            put(x, y, RAMP(band or "#B48BE0")[2] if band else "#B9A0E0")
    for y in range(win[1], win[3] + 1):
        for x in range(win[0], win[2] + 1): put(x, y, "#FFFAF4")
    im.alpha_composite(crop, (win[0], win[1]))
    if k == "golden":
        for (x, y) in ((1, 20), (16, 3)): put(x, y, "#FFFFFF")
    edge = body | crimp
    ol = PAPER[3]
    for (x, y) in list(edge):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            c = (x + dx, y + dy)
            if c not in edge and 0 <= c[0] < W and 0 <= c[1] < H: put(c[0], c[1], ol)
    out.alpha_composite(im, (n * W, 0))
out.save(os.path.join(HERE, "packets.png"))
pv = Image.new("RGBA", (out.width + 4, out.height + 4), (255, 244, 234, 255)); pv.alpha_composite(out, (2, 2))
pv.resize((pv.width * 6, pv.height * 6), Image.NEAREST).save(os.path.join(HERE, "packets_preview.png")); print("ok")
