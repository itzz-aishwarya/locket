"""Chibi avatar layer data v2, 32x48 art px. Hair and outfit redesign: girly, frocks and fruit/flower details.
Layer chars: '1'-'3' shade of the layer's own material · 'u','v','w' cream 1-3 · 'p','q','r' ribbon 1-3
fixed accents (keep their colour on any outfit colour): 'L' leaf, 'l' dark leaf, 'R' berry red, 'Y' sunny yellow
face codes: K lash, W white, E iris light, F iris base, b blush, m mouth, g gem.
Also emits per-style 'loose' masks: the pixels that flutter 1 px in a wind gust."""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 32, 48

def ell(cx, cy, rx, ry):
    return {(x, y) for y in range(H) for x in range(W) if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1}
def rect(x0, y0, x1, y1):
    return {(x, y) for y in range(max(0, y0), min(H - 1, y1) + 1) for x in range(max(0, x0), min(W - 1, x1) + 1)}
def shade(mask, hl=True):
    out = {}
    for (x, y) in mask:
        s = 2
        if (x + 1, y) not in mask or (x, y + 1) not in mask: s = 3
        elif hl and ((x - 1, y) not in mask or (x, y - 1) not in mask): s = 1
        out[(x, y)] = s
    return out
CODES = {"o": "123", "c": "uvw", "r": "pqr", "h": "123", "s": "123"}
def enc(d, mat): return {k: (CODES[mat][v - 1] if isinstance(v, int) else v) for k, v in d.items()}
def rows(d): return ["".join(d.get((x, y), ".") for x in range(W)) for y in range(H)]
def put(d, cells, code):
    for c in cells: d[c] = code
def bell(y0, y1, w0, k): return {(x, y) for y in range(y0, y1 + 1) for x in range(W) if abs(x + 0.5 - 16) <= w0 + (y - y0) * k}

# ---------------- skin and face (unchanged) ----------------
head = ell(16, 16, 9, 8)
skin = enc(shade(head | rect(14, 23, 17, 25) | rect(8, 28, 10, 32) | rect(21, 28, 23, 32), hl=False), "s")
hands = enc(shade(ell(9.5, 33.5, 1.9, 1.7) | ell(22.5, 33.5, 1.9, 1.7), hl=False), "s")
legs = enc(shade(rect(12, 40, 14, 43) | rect(17, 40, 19, 43), hl=False), "s")
EYE = {"Round": ["KKKK", "FWFF", "FFFF", "FEEF", ".EE."], "Sparkly": ["KKKK", "WWFF", "WFFF", "FEEW", ".EE."],
       "Sleepy": ["....", "....", "KKKK", "FEEF", ".EE."], "Happy": ["....", ".KK.", "K..K", "....", "...."],
       "Dot": ["....", ".KK.", ".KK.", ".KK.", "...."], "Lashes": ["KKKK", "FWFF", "FFFF", "FEEF", ".EE."]}
def face(style):
    d = {}
    for ox in (10, 18):
        for j, r in enumerate(EYE[style]):
            for i, ch in enumerate(r):
                if ch != ".": d[(ox + i, 15 + j)] = ch
    if style in ("Round", "Sparkly", "Lashes"): d[(9, 15)] = "K"; d[(22, 15)] = "K"
    if style == "Lashes": d[(8, 14)] = "K"; d[(23, 14)] = "K"; d[(9, 16)] = "K"; d[(22, 16)] = "K"
    for c in [(9, 20), (10, 20), (21, 20), (22, 20)]: d[c] = "b"
    d[(15, 21)] = "m"; d[(16, 21)] = "m"
    return rows(d)

# ---------------- hair ----------------
cap = ell(16, 14, 11.5, 10.5)
def front_hair(bangs, side_to=21):
    window = {(x, y) for (x, y) in head if y >= bangs.get(x, 99)}
    m = {(x, y) for (x, y) in cap if (x, y) not in window and not (y >= side_to and 10 <= x <= 21)}
    m = {(x, y) for (x, y) in m if not (y >= side_to and (x <= 8 or x >= 23) and (x, y) in head)}
    d = shade(m, hl=False)
    for (x, y) in m:
        arc = round(6.5 + ((x + 0.5 - 16) ** 2) / 14)
        if y == arc and abs(x + 0.5 - 16) < 7.5 and x not in (15, 16): d[(x, y)] = 1
        if y == arc + 1 and abs(x + 0.5 - 16) < 4.5 and x not in (14, 15, 16, 17): d[(x, y)] = 1
        if x in (8, 12, 19, 23) and 7 <= y <= 11 and d[(x, y)] == 2: d[(x, y)] = 3
    return enc(d, "h")
std = {7: 20, 8: 20, 9: 13, 10: 14, 11: 12, 12: 12, 13: 13, 14: 14, 15: 12}
for x in list(std): std[31 - x] = std[x]
swept = {7: 17, 8: 17, 9: 12, 10: 12, 11: 12, 12: 12, 13: 13, 14: 13, 15: 13, 16: 14, 17: 14, 18: 14, 19: 15, 20: 15, 21: 16, 22: 16, 23: 17, 24: 17}
FRONT = {"std": rows(front_hair(std)), "swept": rows(front_hair(swept, side_to=18))}

def back(mask): return enc({k: min(3, v + 1) for k, v in shade(mask, hl=False).items()}, "h")
def hair_shape(mask, hl=True): return enc(shade(mask, hl), "h")
def ribbon(mask): return enc(shade(mask, hl=True), "r")
def bow(x, y):
    g = ["pp.pp", "pqrqp", "qq.qq"]
    return {(x + i, y + j): ch for j, r in enumerate(g) for i, ch in enumerate(r) if ch != "."}
def flower(d, x, y, petal="q", centre="Y"):
    put(d, {(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}, petal); d[(x, y)] = centre
def chain(pts):
    m = set()
    for (cx, cy, r) in pts: m |= ell(cx, cy, r, r)
    return m
def curl(d, cx, cy, r=2.4):                  # a shiny ringlet: shaded ball with a dark spiral line and a highlight
    m = ell(cx, cy, r, r * 1.15)
    d.update(hair_shape(m))
    for (x, y) in m:
        if y == round(cy) and x >= round(cx): d[(x, y)] = "3"
    d[(round(cx - r * .4), round(cy - r * .5))] = "1"
    return m

crown = ell(16, 14, 12, 11)
short_m = ell(16, 14, 11.8, 10.7)
long_m = crown | rect(4, 14, 27, 31)
for x in range(4, 28): long_m |= rect(x, 32, x, 33 if (x // 3) % 2 == 0 else 32)
bob_m = crown | rect(4, 14, 27, 21) | rect(5, 22, 8, 22) | rect(23, 22, 26, 22)
pig_m = crown | ell(3.2, 19, 2.9, 7.5) | ell(28.8, 19, 2.9, 7.5) | rect(3, 10, 6, 12) | rect(25, 10, 28, 12)
for (x, y) in [(2, 27), (3, 27), (1, 25), (28, 27), (29, 27), (30, 25)]: pig_m.add((x, y))

locks = set()
for y in range(20, 32):
    w = 1 if y > 28 else 2
    locks |= rect(6, y, 6 + w, y) | rect(25 - w, y, 25, y)
locks |= {(7, 32), (24, 32)}
band = {(x, round(5.5 + ((x + 0.5 - 16) ** 2) / 16)) for x in range(7, 25)}

HAIR, HLOOSE = {}, {}
def loose_rows(cells): return rows({c: "x" for c in cells})

# Long (kept): straight with face-framing locks and a ribbon band
HAIR["Long"] = {"back": rows(back(long_m)), "front": "std", "extra": rows({**hair_shape(locks), **ribbon(band)})}
HLOOSE["Long"] = loose_rows({c for c in locks if c[1] >= 22})
# Pigtails (kept)
HAIR["Pigtails"] = {"back": rows(back(pig_m)), "front": "std", "extra": rows({**bow(2, 9), **bow(25, 9)})}
HLOOSE["Pigtails"] = loose_rows(set())
# Curls: princess ringlets falling past the shoulders, flower clip
curls_back = crown | {(x, y) for y in range(14, 33) for x in range(W) if abs(x + 0.5 - 16) <= 11.6 + (y - 14) * .13}
ex = {}
rl = set()
for (cx, cy) in ((4.2, 25), (3.6, 29.6), (5.2, 33.6), (27.8, 25), (28.4, 29.6), (26.8, 33.6)): rl |= curl(ex, cx, cy)
for (x, y) in list(locks):
    if y <= 26: ex[(x, y)] = hair_shape(locks)[(x, y)]
flower(ex, 7, 8, "q"); ex[(6, 7)] = "p"; ex[(8, 9)] = "r"
ex[(9, 9)] = "L"; ex[(10, 9)] = "l"
HAIR["Curls"] = {"back": rows(back(curls_back)), "front": "std", "extra": rows(ex)}
HLOOSE["Curls"] = loose_rows({c for c in rl if c[1] >= 27})
# Space buns: shoulder-length hair, two shiny buns wrapped with ribbons and little tails
sb_back = crown | rect(4, 14, 27, 22) | {(x, 23) for x in range(4, 28) if x % 3 != 1}
ex = {}
for cx in (6.4, 25.6):
    m = ell(cx, 4.8, 4.1, 3.7); ex.update(hair_shape(m))
    for (x, y) in m:
        if (y == 5 and x == round(cx)) or (y == 4 and x == round(cx) + 1) or (y == 6 and x == round(cx) - 1): ex[(x, y)] = "3"
    for x in range(round(cx) - 3, round(cx) + 3):
        if (x, 8) in m or abs(x + .5 - cx) <= 2.6: ex[(x, 8)] = "q" if x % 2 else "p"
tails = {(3, 9), (3, 10), (2, 11), (5, 9), (5, 10), (28, 9), (28, 10), (29, 11), (26, 9), (26, 10)}
put(ex, tails, "q")
HAIR["Space buns"] = {"back": rows(back(sb_back)), "front": "std", "extra": rows(ex)}
HLOOSE["Space buns"] = loose_rows({(2, 11), (3, 10), (29, 11), (28, 10)})
# Side pony: high pony on the right, swinging down over the shoulder, with a scrunchie
pony = chain([(25.5, 11, 3.2), (27.4, 15, 3.4), (28, 20, 3.1), (27.4, 25, 2.8), (26.4, 29.5, 2.3), (25.6, 33, 1.6)])
ex = hair_shape(pony)
for (x, y) in pony:
    if (x + y) % 4 == 0 and y > 13 and ex[(x, y)] == "2": ex[(x, y)] = "3"
ex.update(ribbon(ell(24.6, 10, 1.8, 1.8)))
HAIR["Side pony"] = {"back": rows(back(short_m)), "front": "std", "extra": rows(ex)}
HLOOSE["Side pony"] = loose_rows({c for c in pony if c[1] >= 22})
# Bob (kept) with a proper bow
HAIR["Bob"] = {"back": rows(back(bob_m)), "front": "std", "extra": rows(bow(20, 6))}
HLOOSE["Bob"] = loose_rows(set())
# Braids: thick plaits over the shoulders, each with a bow and a tuft
ex = {}
for side, cx in ((0, 6.6), (1, 25.4)):
    for k in range(7):
        m = ell(cx + (0.8 if k % 2 else -0.8), 21.2 + k * 2.3, 2.4, 1.6)
        sm = shade(m)
        for (x, y), v in sm.items():
            # plait twist: the left half lights up on even strands, the right half on odd ones
            if v == 2 and ((x + .5 < cx) == (k % 2 == 0)): v = 1
            ex[(x, y)] = "123"[v - 1]
    by = 37
    put(ex, {(round(cx) + dx, by + dy) for dx, dy in ((-2, 0), (-1, 0), (1, 0), (2, 0), (-2, 1), (2, 1))}, "p")
    ex[(round(cx), by)] = "r"; ex[(round(cx), by + 1)] = "q"
    put(ex, {(round(cx) - 1, by + 2), (round(cx), by + 2), (round(cx) + 1, by + 2), (round(cx), by + 3)}, "2")
HAIR["Braids"] = {"back": rows(back(short_m | rect(5, 14, 26, 21))), "front": "std", "extra": rows(ex)}
HLOOSE["Braids"] = loose_rows({c for c, v in ex.items() if c[1] >= 36})
# Flower crown: soft wavy shoulder hair with a crown of little flowers
fc_back = crown | rect(4, 14, 27, 25) | {(x, 26) for x in range(4, 28) if (x // 2) % 2 == 0}
ex = {}
wl = set()
for y in range(20, 27):
    for x0 in (6, 24):
        x = x0 + (1 if (y // 2) % 2 else 0) * (1 if x0 == 6 else -1); wl |= {(x, y), (x + 1, y)}
ex.update(hair_shape(wl))
for (x, y) in band: ex[(x, y)] = "l"
for i, x in enumerate((7, 11, 16, 21, 25)):
    y = round(5.5 + ((x + 0.5 - 16) ** 2) / 16)
    flower(ex, x, y, "q" if i % 2 == 0 else "u", "Y")
for x in (9, 14, 19, 23):
    ex[(x, round(5.5 + ((x + 0.5 - 16) ** 2) / 16) - 1)] = "L"
HAIR["Flower crown"] = {"back": rows(back(fc_back)), "front": "std", "extra": rows(ex)}
HLOOSE["Flower crown"] = loose_rows({c for c in wl if c[1] >= 22})

# ---------------- outfits ----------------
top = rect(11, 25, 20, 32)
puff = ell(9.5, 27.4, 3, 2.6) | ell(22.5, 27.4, 3, 2.6)
skirt = bell(32, 40, 5, .7)
collar = {(13, 25), (14, 25), (17, 25), (18, 25), (14, 26), (17, 26)}
mary = (rect(11, 43, 14, 45) | rect(17, 43, 20, 45)) - {(11, 43), (20, 43)}
OUT, OLOOSE = {}, {}
def mary_janes(d, mat="o"):
    for (x, y) in mary: d[(x, y)] = ("3" if y > 43 else "2") if mat == "o" else ("r" if y > 43 else "q")
    put(d, {(12, 43), (13, 43), (18, 43), (19, 43)}, "w")
def lace(d, sk, y):
    for (x, yy) in sk:
        if yy == y: d[(x, yy)] = "u" if x % 2 == 0 else "v"
def hem_loose(sk, n=3):
    yb = max(y for _, y in sk); return {c for c in sk if c[1] > yb - n}

# Frock (kept): puff sleeves, side sash bow, lace hem
def frock():
    d = enc(shade(top | puff | skirt), "o")
    for (x, y) in skirt:
        if y >= 35 and x in (12, 19): d[(x, y)] = "3"
        if y >= 36 and x in (13, 18): d[(x, y)] = "1"
    put(d, rect(11, 32, 20, 32), "3")
    put(d, {(19, 31), (20, 31), (19, 33), (20, 33)}, "q")
    put(d, collar, "u"); put(d, {(15, 27), (16, 27), (15, 28), (16, 28)}, "g")
    lace(d, skirt, 40)
    for x in range(6, 27, 2): d[(x, 41)] = "v"
    mary_janes(d); return d
OUT["Frock"] = frock(); OLOOSE["Frock"] = hem_loose(skirt) | {(x, 41) for x in range(6, 27, 2)} | {(19, 33), (20, 33)}

# Berry frock: leaf collar, red ribbon sash, tiny strawberry print
def berry():
    sk = bell(32, 40, 5.4, .75)
    d = enc(shade(top | puff | sk), "o")
    put(d, rect(11, 32, 20, 32), "R"); put(d, {(15, 33), (16, 33), (14, 34), (17, 34)}, "R")
    put(d, {(12, 25), (13, 25), (13, 26), (14, 26), (18, 25), (19, 25), (18, 26), (17, 26)}, "L"); put(d, {(12, 26), (19, 26), (15, 25), (16, 25)}, "l")
    for (x, y) in sk:
        if 34 <= y <= 38 and (x * 3 + y * 5) % 11 == 0 and (x + 1, y + 1) in sk and (x - 1, y) in sk and abs(x + .5 - 16) > 1.5:
            d[(x, y)] = "L"; d[(x, y + 1)] = "R"; d[(x + 1, y + 1)] = "R"; d[(x, y + 2)] = "R" if (x, y + 2) in sk else d.get((x, y + 2))
    for x in range(W):
        if (x, 40) in sk: d[(x, 40)] = "u" if x % 2 == 0 else "v"
        if (x, 41) in sk or (x % 2 == 0 and (x, 40) in sk): d[(x, 41)] = "v"
    put(d, {(15, 27), (16, 27)}, "R"); d[(15, 26)] = "L"
    mary_janes(d); return d, sk
OUT["Berry frock"], _sk = berry(); OLOOSE["Berry frock"] = hem_loose(_sk) | {(x, 41) for x in range(W)}

# Petal dress: two tiers of flower petals, petal sleeves, a flower at the waist
def petal():
    tierB = {(x, y) for (x, y) in bell(35, 41, 7.6, .55) if not (y == 41 and x % 4 in (0, 3)) and not (y == 40 and x % 4 == 0)}
    tierA = {(x, y) for (x, y) in bell(32, 37, 5.6, .55) if not (y == 37 and x % 4 in (1, 2))}
    sleeves = ell(9.6, 26.8, 2.7, 2.1) | ell(22.4, 26.8, 2.7, 2.1)
    d = enc(shade(top | sleeves), "o")
    b = enc(shade(tierB), "o")
    for (x, y) in tierB:
        if x % 4 == 0 and y >= 38: b[(x, y)] = "3"
        if x % 4 in (1, 2) and y in (38, 39): b[(x, y)] = "1"
    d.update(b)
    a = {}
    for (x, y) in tierA:
        a[(x, y)] = "1" if (x // 4) % 2 == 0 or y <= 33 else "2"
        if x % 4 == 0 and y >= 35: a[(x, y)] = "3"
        if (x, y + 1) not in tierA: a[(x, y)] = "3"
    d.update(a)
    for (x, y) in sleeves:
        if y == 28 and x % 2 == 0: d[(x, y)] = "3"
    flower(d, 16, 32, "q", "Y"); d[(14, 33)] = "L"; d[(18, 33)] = "L"
    put(d, collar, "u")
    mary_janes(d); return d, tierA | tierB
OUT["Petal dress"], _sk = petal(); OLOOSE["Petal dress"] = hem_loose(_sk, 2)

# Sailor: cream top with a sailor collar, big bow, pleated skirt with a hem stripe
def sailor():
    sk = bell(32, 40, 5.2, .72)
    d = enc(shade(top | puff), "c")
    col = {(x, y) for y in range(25, 29) for x in range(9, 23) if abs(x + .5 - 16) >= (y - 24) * 1.3 and abs(x + .5 - 16) <= 6.5}
    d.update(enc(shade(col), "o"))
    for (x, y) in col:
        if (x, y + 1) not in col and y >= 26: d[(x, y)] = "u"
    g = ["pp..pp", "pqrrqp", "qq..qq", ".q..q."]
    for j, r in enumerate(g):
        for i, ch in enumerate(r):
            if ch != ".": d[(13 + i, 27 + j)] = ch
    s = enc(shade(sk), "o")
    for (x, y) in sk:
        if y >= 33 and (x - 5) % 3 == 0: s[(x, y)] = "3"
        if y == 38: s[(x, y)] = "u"
    d.update(s)
    put(d, rect(11, 32, 20, 32), "3")
    mary_janes(d); return d, sk
OUT["Sailor"], _sk = sailor(); OLOOSE["Sailor"] = hem_loose(_sk) | {(14, 30), (17, 30)}

# Princess gown: floor length, draped overskirt with pearls, lace neckline and hem
def gown():
    sk = bell(32, 44, 5.4, .56)
    d = enc(shade(top | puff | sk), "o")
    for (x, y) in puff: d[(x, y)] = "1" if (x + y) % 3 else "2"
    for x in range(W):
        ey = 38 + round(1.3 * math.sin((x - 4) / 2.6))
        for y in range(33, ey):
            if (x, y) in sk and d[(x, y)] == "2": d[(x, y)] = "1"
        if (x, ey) in sk: d[(x, ey)] = "3"
        if (x, ey - 1) in sk and x % 5 == 2: d[(x, ey - 1)] = "u"
    for (x, y) in sk:
        if y >= 40 and (x - 6) % 4 == 0: d[(x, y)] = "3"
    put(d, {(13, 25), (14, 25), (17, 25), (18, 25), (14, 26), (15, 26), (16, 26), (17, 26)}, "u"); put(d, {(15, 27), (16, 27)}, "g")
    put(d, rect(11, 32, 20, 32), "q"); d[(15, 32)] = "p"; d[(16, 32)] = "p"
    lace(d, sk, 44)
    return d, sk
OUT["Princess gown"], _sk = gown(); OLOOSE["Princess gown"] = hem_loose(_sk)

# Apron dress: frock with a frilly cream apron and a heart pocket
def apron():
    d = enc(shade(top | puff | skirt), "o")
    lace(d, skirt, 40)
    ap_bib = rect(13, 27, 18, 31)
    ap_sk = {(x, y) for y in range(33, 40) for x in range(W) if abs(x + .5 - 16) <= 3.6 + (y - 33) * .4}
    d.update(enc(shade(ap_bib | ap_sk), "c"))
    for x in range(13, 19): d[(x, 26)] = "v" if x % 2 else "u"
    for (x, y) in ap_sk:
        if (x, y + 1) not in ap_sk: d[(x, y)] = "v"; d[(x, y + 1)] = "u" if x % 2 == 0 else d.get((x, y + 1))
    put(d, rect(11, 32, 20, 32), "c"); put(d, {(12, 25), (19, 25), (12, 26), (19, 26)}, "u")
    put(d, {(14, 35), (15, 35), (17, 35), (18, 35), (14, 36), (15, 36), (16, 36), (17, 36), (18, 36), (15, 37), (16, 37), (17, 37), (16, 38)}, "q")
    d[(14, 35)] = "p"
    put(d, {(20, 32), (21, 32), (21, 33), (20, 34)}, "u")
    mary_janes(d); return d
OUT["Apron dress"] = apron(); OLOOSE["Apron dress"] = hem_loose(skirt) | {(21, 33), (20, 34)}

# Tutu: sweetheart bodice, layered tulle tutu, cream tights, ribbon ballet flats
def tutu():
    bod = rect(11, 26, 20, 31) | {(12, 25), (13, 25), (18, 25), (19, 25)}
    d = enc(shade(bod), "o")
    tt = {(x, y) for (x, y) in bell(31, 37, 6.4, 1.15) if not (y == 37 and x % 2)}
    t = {}
    for (x, y) in tt:
        layer_edge = y in (33, 35) and x % 2 == (y // 2) % 2            # frilled edges of the upper tulle layers
        t[(x, y)] = "3" if layer_edge else "1" if (x + y) % 2 == 0 and y not in (34, 36) else "2"
        if (x, y + 1) not in tt: t[(x, y)] = "3"
        if y in (32, 34) and (x * 7 + y) % 5 == 0: t[(x, y)] = "u"        # little sparkles in the tulle
    for (x, y) in tt:
        if y == 31: t[(x, y)] = "q"
    d.update(t)
    put(d, {(15, 31), (16, 31)}, "p"); put(d, {(14, 30), (17, 30)}, "q")
    tights = rect(12, 38, 14, 42) | rect(17, 38, 19, 42)
    for (x, y) in tights: d[(x, y)] = "v" if x in (14, 19) else "u"
    for (x, y) in mary: d[(x, y)] = "r" if y > 43 else "q"
    put(d, {(13, 41), (12, 42), (14, 42), (18, 41), (17, 42), (19, 42)}, "q")
    return d, tt
OUT["Tutu"], _sk = tutu(); OLOOSE["Tutu"] = hem_loose(_sk, 2)

# Gingham: picnic check frock with a peter-pan collar and a cherry brooch
def gingham():
    sk = bell(32, 40, 5.2, .72)
    m = top | puff | sk
    base = shade(m)
    d = {}
    for (x, y) in m:
        a, b = (x // 2) % 2, (y // 2) % 2
        v = 3 if a and b else 2 if a or b else 1
        if base[(x, y)] == 3: v = 3
        d[(x, y)] = "123"[v - 1]
    put(d, {(12, 25), (13, 25), (14, 25), (17, 25), (18, 25), (19, 25), (13, 26), (14, 26), (17, 26), (18, 26)}, "u")
    put(d, {(15, 28), (17, 28)}, "R"); put(d, {(16, 27), (15, 27)}, "l")
    put(d, rect(11, 32, 20, 32), "q")
    lace(d, sk, 40)
    for x in range(6, 27, 2): d[(x, 41)] = "v"
    mary_janes(d); return d, sk
OUT["Gingham"], _sk = gingham(); OLOOSE["Gingham"] = hem_loose(_sk) | {(x, 41) for x in range(6, 27, 2)}


# a second wave of girl styles (decision 98): art/avatar_more.py runs with this file's helpers and masks
exec(open(os.path.join(HERE, 'avatar_more.py'), encoding='utf-8').read())

# ---------------- boys (decision 92): the same body, short hair styles and boyish outfits ----------------
# A short fringe that shows more forehead, with a jagged edge and short sides.
boy_bangs = {7: 17, 8: 16, 9: 11, 10: 10, 11: 11, 12: 10, 13: 11, 14: 10, 15: 11, 16: 10, 17: 11, 18: 10, 19: 11, 20: 10, 21: 11, 22: 16, 23: 17, 24: 17}
FRONT["boy"] = rows(front_hair(boy_bangs, side_to=17))
boy_back = {(x, y) for (x, y) in short_m if y <= 19 and not (y >= 18 and abs(x + .5 - 16) > 10.5)}
BHAIR, BHLOOSE = {}, {}
# Short: a neat crop
BHAIR["Short"] = {"back": rows(back(boy_back)), "front": "boy", "extra": rows({})}
# Spiky: short spikes standing up all along the crown's edge (each one rooted where the hair's top is at that column)
spikes = set()
top_of = {x: min(y for (xx, y) in boy_back if xx == x) for x in range(W) if any(xx == x for (xx, _) in boy_back)}
for cx in (6, 9, 12, 15, 18, 21, 24, 27):
    base = top_of.get(cx, 99)
    if base > 20: continue
    for k, hw in enumerate((1, 1, 0)):
        spikes |= {(x, base - 1 - k) for x in range(cx - hw, cx + hw + 1) if 0 <= x < W and base - 1 - k >= 0}
BHAIR["Spiky"] = {"back": rows(back(boy_back | spikes)), "front": "boy", "extra": rows(hair_shape(spikes))}
# Side part: the swept fringe on short sides
BHAIR["Side part"] = {"back": rows(back(boy_back)), "front": "swept", "extra": rows({})}
# Curly top: a row of ringlets over the crown
ex = {}
for (cx, cy) in ((7.2, 8.6), (10.2, 5.8), (13.6, 4.4), (17.4, 4.1), (21, 5.3), (24.2, 7.6)): curl(ex, cx, cy, 2.2)
BHAIR["Curly top"] = {"back": rows(back(boy_back)), "front": "boy", "extra": rows(ex)}
# Mop: shaggy, down over the ears with a jagged edge, bangs over the brows
mop = {(x, y) for (x, y) in short_m if y <= 22 and not (y >= 21 and (x + y) % 3 == 0)}
BHAIR["Mop"] = {"back": rows(back(mop)), "front": "std", "extra": rows({})}
# Cap: a short crop under a cap (the accent colour) with a brim to the left
cap_m = {(x, y) for (x, y) in ell(16, 10, 11.2, 7.2) if y <= 10}
brim = rect(2, 10, 12, 11)
ex = ribbon(cap_m | brim)
for (x, y) in brim: ex[(x, y)] = "r" if y == 11 or x <= 3 else "q"
ex[(16, 3)] = "r"; ex[(15, 3)] = "r"
for x in range(5, 28):
    if (x, 10) in cap_m: ex[(x, 10)] = "r"
BHAIR["Cap"] = {"back": rows(back(boy_back)), "front": "boy", "extra": rows(ex)}
for k in BHAIR: BHLOOSE[k] = loose_rows(set())

# boy outfits: tops on the same torso, short or long sleeves, shorts or trousers, sneakers
short_sl = rect(8, 26, 10, 28) | rect(21, 26, 23, 28)
long_sl = rect(8, 26, 10, 32) | rect(21, 26, 23, 32)
shorts_m = rect(11, 33, 20, 40) - {(15, 39), (16, 39), (15, 40), (16, 40)}
trousers_m = rect(11, 33, 20, 43) - {(15, y) for y in range(37, 44)} - {(16, y) for y in range(37, 44)}
def sneakers(d):
    for (x, y) in mary: d[(x, y)] = "u" if y == 44 else "w" if y == 45 else "2"
    put(d, {(12, 43), (13, 43), (18, 43), (19, 43)}, "u")
def legs_in(d, m, mat="o"):
    s = enc(shade(m), mat)
    for (x, y) in m:
        if x in (14, 17) and y >= 37: s[(x, y)] = CODES[mat][2]       # the inner seam of each leg
    d.update(s)
BOUT, BOLOOSE = {}, {}
# Tee & shorts: a ringer tee (cream with coloured sleeves and collar) over coloured shorts
def tee():
    d = enc(shade(top), "c"); d.update(enc(shade(short_sl), "o"))
    for x in range(12, 20): d[(x, 25)] = "2"
    put(d, {(14, 26), (15, 26), (16, 26), (17, 26)}, "3")
    put(d, {(15, 28), (14, 29), (15, 29), (16, 29), (17, 29), (15, 30)}, "Y")   # a little star print
    legs_in(d, shorts_m); sneakers(d); return d
BOUT["Tee & shorts"] = tee(); BOLOOSE["Tee & shorts"] = set()
# Hoodie: long sleeves, a hood folded at the neck, drawstrings, a kangaroo pocket; cream joggers
def hoodie():
    hood = {(x, y) for x in range(9, 23) for y in (24, 25) if not (14 <= x <= 17 and y == 24)}
    d = enc(shade(top | long_sl | hood), "o")
    for (x, y) in hood:
        if y == 25: d[(x, y)] = "3"
    put(d, {(14, 26), (17, 26), (14, 27), (17, 27), (14, 28), (17, 28), (13, 29), (18, 29)}, "p")
    for x in range(12, 20): d[(x, 30)] = "3"
    put(d, {(12, 31), (12, 32), (19, 31), (19, 32)}, "3")
    legs_in(d, trousers_m, "c"); sneakers(d); return d
BOUT["Hoodie"] = hoodie(); BOLOOSE["Hoodie"] = {(13, 29), (18, 29)}
# Overalls: a cream tee under a coloured bib with straps and a pocket, trousers to the ankles
def overalls():
    d = enc(shade(top | short_sl), "c")
    bib = rect(13, 27, 18, 32) | rect(12, 25, 13, 26) | rect(18, 25, 19, 26)
    d.update(enc(shade(bib), "o"))
    put(d, {(14, 29), (15, 29), (16, 29), (17, 29), (14, 30), (17, 30), (14, 31), (15, 31), (16, 31), (17, 31)}, "3")
    put(d, {(13, 27), (18, 27)}, "Y")
    legs_in(d, trousers_m); sneakers(d); return d
BOUT["Overalls"] = overalls(); BOLOOSE["Overalls"] = set()
# Striped tee: cream and colour stripes, coloured shorts
def striped():
    m = top | short_sl
    base = shade(m); d = {}
    for (x, y) in m:
        d[(x, y)] = ("u" if base[(x, y)] != 3 else "v") if y % 2 == 0 else ("2" if base[(x, y)] != 3 else "3")
    for x in range(12, 20): d[(x, 25)] = "3"
    legs_in(d, shorts_m); sneakers(d); return d
BOUT["Striped tee"] = striped(); BOLOOSE["Striped tee"] = set()
# Polo: a coloured polo with a cream collar and placket, cream shorts
def polo():
    d = enc(shade(top | short_sl), "o")
    put(d, {(12, 25), (13, 25), (18, 25), (19, 25), (12, 26), (13, 26), (18, 26), (19, 26), (13, 27), (18, 27)}, "u")
    put(d, {(14, 25), (17, 25)}, "v")
    put(d, {(15, 26), (16, 26), (15, 27), (16, 27), (15, 28), (16, 28)}, "3"); put(d, {(16, 26), (16, 28)}, "u")
    legs_in(d, shorts_m, "c"); sneakers(d); return d
BOUT["Polo"] = polo(); BOLOOSE["Polo"] = set()
# Jacket: an open coloured jacket with lapels over a cream tee, coloured shorts
def jacket():
    d = enc(shade(top | long_sl), "o")
    tee_m = rect(14, 26, 17, 32)
    d.update(enc(shade(tee_m), "c"))
    put(d, {(13, 26), (13, 27), (18, 26), (18, 27), (12, 25), (19, 25)}, "1")
    put(d, {(13, 28), (18, 28)}, "3")
    put(d, {(12, 31), (13, 31), (18, 31), (19, 31)}, "3")        # pocket lines
    put(d, {(15, 27), (15, 29), (15, 31)}, "w")                    # the tee's seam
    legs_in(d, shorts_m); sneakers(d); return d
BOUT["Jacket"] = jacket(); BOLOOSE["Jacket"] = set()

data = {
    "skin": rows(skin), "hands": rows(hands), "legs": rows(legs),
    "front": FRONT, "hair": HAIR, "hloose": HLOOSE,
    "outfit": {k: rows(v) for k, v in OUT.items()},
    "oloose": {k: loose_rows(v) for k, v in OLOOSE.items()},
    "face": {k: face(k) for k in EYE},
    "boyhair": BHAIR, "boyhloose": BHLOOSE,
    "boyoutfit": {k: rows(v) for k, v in BOUT.items()},
    "boyoloose": {k: loose_rows(v) for k, v in BOLOOSE.items()},
}
open(os.path.join(HERE, "avatar_data.js"), "w", encoding="utf-8").write("var AV = " + json.dumps(data, separators=(",", ":")) + ";\n")
# the app reads the same data as JSON
open(os.path.join(HERE, "..", "src", "avatar", "avatarData.json"), "w", encoding="utf-8").write(json.dumps(data, separators=(",", ":")))
print("ok", list(HAIR), list(OUT), list(BHAIR), list(BOUT))
