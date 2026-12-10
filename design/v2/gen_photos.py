# Pixel "photos" for the sample polaroids: 48 x 48 art px, saved at 4x (192 x 192).
import math, os
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)
def new(bg): return Image.new("RGBA", (48, 48), hx(bg))
def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= x < 48 and 0 <= y < 48: im.putpixel((x, y), hx(c))
def disc(im, cx, cy, r, c):
    for y in range(48):
        for x in range(48):
            if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r: im.putpixel((x, y), hx(c))
def save(im, n): im.resize((192, 192), Image.NEAREST).save(os.path.join(OUT, n))

# 1 sunset over the sea
im = new("#F7B9CB")
for y, c in enumerate(["#CBB4EE"] * 6 + ["#E2C4EE"] * 6 + ["#F7B9CB"] * 8 + ["#FFD3B0"] * 8):
    rect(im, 0, y, 47, y, c)
disc(im, 24, 28, 8, "#FFE7A8")
rect(im, 0, 28, 47, 47, "#8FB8E8")
for y in range(29, 47, 3):
    for x in range((y * 7) % 9, 47, 9): rect(im, x, y, x + 3, y, "#C7E3F7")
for x in range(19, 30): rect(im, x, 30 + (x % 2), x, 30 + (x % 2), "#FFE7A8")
save(im, "photo_sunset.png")

# 2 latte on a cafe table
im = new("#FFF4EA")
rect(im, 0, 30, 47, 47, "#C99A7A"); rect(im, 0, 30, 47, 31, "#B5845F")
disc(im, 24, 30, 14, "#FFFBF6"); disc(im, 24, 30, 11, "#E6C7A6"); disc(im, 24, 30, 9, "#C99A7A")
for (x, y) in [(23, 26), (25, 26), (22, 27), (26, 27), (22, 28), (26, 28), (23, 29), (25, 29), (24, 30), (24, 31)]: rect(im, x, y, x, y, "#FFF4EA")
rect(im, 38, 27, 41, 32, "#FFFBF6"); rect(im, 39, 28, 40, 31, "#FFF4EA")
for i, x in enumerate([18, 24, 30]): rect(im, x, 8 + i, x, 14 + i, "#E2D2DF")
save(im, "photo_latte.png")

# 3 a sleepy kitty on the windowsill
im = new("#C7E3F7")
rect(im, 0, 0, 47, 3, "#FFF3E8"); rect(im, 0, 0, 3, 47, "#FFF3E8"); rect(im, 44, 0, 47, 47, "#FFF3E8"); rect(im, 22, 0, 25, 30, "#FFF3E8")
rect(im, 0, 31, 47, 47, "#F7B9CB"); rect(im, 0, 31, 47, 33, "#FFF3E8")
disc(im, 24, 32, 10, "#FFD68A"); disc(im, 16, 28, 6, "#FFD68A")
rect(im, 12, 21, 13, 23, "#FFD68A"); rect(im, 19, 21, 20, 23, "#FFD68A")
rect(im, 13, 28, 15, 28, "#5A3A57"); rect(im, 18, 28, 20, 28, "#5A3A57"); rect(im, 16, 30, 16, 30, "#E98AA8")
for x in range(26, 36): rect(im, x, 26 + (x % 3 == 0), x, 26 + (x % 3 == 0), "#F2B46B")
rect(im, 33, 38, 40, 39, "#FFD68A")
disc(im, 36, 9, 3, "#FFFFFF"); disc(im, 10, 12, 2.5, "#FFFFFF")
save(im, "photo_kitty.png")

# 4 birthday cake
im = new("#EDE2F7")
for x in range(0, 48, 6): rect(im, x, 0, x + 2, 47, "#E4D6F2")
rect(im, 0, 38, 47, 47, "#FFF4EA")
rect(im, 10, 24, 37, 37, "#F7B9CB"); rect(im, 10, 24, 37, 26, "#FFFBF6")
for x in range(10, 38, 4): rect(im, x, 27, x + 1, 28, "#FFFBF6")
rect(im, 10, 31, 37, 32, "#E98AA8")
for x in (16, 23, 30):
    rect(im, x, 17, x + 1, 23, "#C7E3F7"); rect(im, x, 14, x + 1, 16, "#FFD68A"); rect(im, x, 13, x, 13, "#F2B46B")
for x, y in [(6, 8), (40, 6), (42, 18), (4, 20)]: rect(im, x, y, x, y, "#F2C46B")
save(im, "photo_cake.png")

# 5 night sky with the moon
im = new("#3B2A57")
for y in range(30): rect(im, 0, y, 47, y, "#3B2A57" if y < 15 else "#4C3670")
disc(im, 34, 12, 6, "#FFF3CF"); disc(im, 31, 10, 5, "#3B2A57")
for x, y in [(6, 6), (14, 3), (20, 10), (9, 16), (42, 24), (25, 20), (3, 26), (40, 4)]: rect(im, x, y, x, y, "#FFFFFF")
rect(im, 0, 34, 47, 47, "#2E5A4A")
for x in range(0, 48, 5): rect(im, x, 30 + (x % 3), x + 3, 34, "#2E5A4A")
rect(im, 12, 26, 13, 34, "#5A3A57"); disc(im, 12.5, 25, 3, "#FFD68A")
save(im, "photo_night.png")
print("ok")
