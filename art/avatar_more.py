# A second wave of girl styles (decision 98): spliced into gen_avatar2.py's HAIR / OUT tables by gen_avatar2 itself
# (exec'd with its globals, so every helper and mask there is available). 8 hair styles, 10 outfits.
import math

# ---------------- hair ----------------
# Ponytail: a chin-length base with a high tail swinging down the right, tied with a scrunchie
pony_tail = chain([(23.5, 8.5, 3.4), (26.5, 13, 3.2), (27.6, 18, 3), (27.4, 23.5, 2.8), (26.6, 29, 2.4), (25.8, 33.5, 1.8)])
HAIR["Ponytail"] = {"back": rows(back(short_m | rect(5, 14, 26, 20) | pony_tail)), "front": "std",
                    "extra": rows({**hair_shape({p for p in pony_tail if p[1] >= 10}), **ribbon(ell(23.5, 9.5, 2.2, 2))})}
HLOOSE["Ponytail"] = loose_rows({c for c in pony_tail if c[1] >= 22})
# Wavy: long hair with soft waves rolling down both sides
wavy = crown | {(x, y) for y in range(14, 36) for x in range(W) if abs(x + .5 - 16) <= 11.4 + 1.6 * math.sin(y / 2.2) and y < 34 + (1 if x % 2 else 0)}
ex = {}
for y in range(16, 34, 1):
    for x0 in (5, 25):
        x = x0 + round(1.6 * math.sin(y / 2.2)) * (1 if x0 < 16 else -1)
        ex[(x, y)] = "1" if (y // 3) % 2 == 0 else "2"
HAIR["Wavy"] = {"back": rows(back(wavy)), "front": "std", "extra": rows(ex)}
HLOOSE["Wavy"] = loose_rows({c for c in wavy if c[1] >= 22})
# Pixie: a short crop with a swept fringe and a little clip
HAIR["Pixie"] = {"back": rows(back({p for p in short_m if p[1] <= 17})), "front": "swept", "extra": rows(ribbon(ell(23, 9, 2, 1.4)))}
HLOOSE["Pixie"] = loose_rows(set())
# Half-up: long hair down the back, the top half gathered into a small bun with a ribbon
HAIR["Half up"] = {"back": rows(back(crown | rect(4, 14, 27, 29))), "front": "std",
                   "extra": rows({**hair_shape(ell(16, 3.6, 4.6, 3.6)), **ribbon(rect(13, 6, 20, 8))})}
HLOOSE["Half up"] = loose_rows({(x, y) for y in range(22, 30) for x in (4, 5, 26, 27)})
# Top bun: a neat bun on top with a spiral line, and two sideburn locks
ex = {}; bun = ell(16, 3.2, 5.8, 4.8); ex.update(hair_shape(bun))
for (x, y) in ((14, 3), (15, 2), (16, 2), (17, 3), (17, 4), (16, 5), (15, 5)): ex[(x, y)] = "3"
ex.update(ribbon(rect(11, 7, 22, 9)))
ex.update(hair_shape(rect(5, 14, 6, 22) | rect(25, 14, 26, 22)))
HAIR["Top bun"] = {"back": rows(back(short_m)), "front": "std", "extra": rows(ex)}
HLOOSE["Top bun"] = loose_rows(set())
# Hime cut: long straight hair with blunt cheek-length sidelocks
ex = hair_shape(rect(4, 14, 7, 24) | rect(24, 14, 27, 24))
for x in list(range(4, 8)) + list(range(24, 28)): ex[(x, 24)] = "3"
HAIR["Hime cut"] = {"back": rows(back(crown | rect(4, 14, 27, 34))), "front": "std", "extra": rows(ex)}
HLOOSE["Hime cut"] = loose_rows({(x, y) for y in range(28, 35) for x in range(4, 28) if x < 7 or x > 24})
# Low pigtails: chin-length hair with two tails hanging from behind the ears, each tied with a bow
tails = chain([(5.5, 24, 3), (4.6, 29, 2.8), (5.4, 34, 2.4)]) | chain([(26.5, 24, 3), (27.4, 29, 2.8), (26.6, 34, 2.4)])
HAIR["Low pigtails"] = {"back": rows(back(crown | rect(5, 14, 26, 20) | tails)), "front": "std",
                        "extra": rows({**bow(2, 19), **bow(25, 19)})}
HLOOSE["Low pigtails"] = loose_rows({c for c in tails if c[1] >= 27})
# Curly bob: the bob with ringlets curling along its hem
ex = {}
for (cx, cy) in ((5.2, 21.5), (9.4, 23.2), (22.6, 23.2), (26.8, 21.5)): curl(ex, cx, cy, 2.2)
HAIR["Curly bob"] = {"back": rows(back(bob_m)), "front": "std", "extra": rows(ex)}
HLOOSE["Curly bob"] = loose_rows(set())

# ---------------- outfits ----------------
long_sl = rect(8, 26, 10, 32) | rect(21, 26, 23, 32)
# Pinafore: a cream blouse with puff sleeves under a coloured pinafore with a heart pocket
def pinafore():
    d = enc(shade(top | puff), "c")
    bib = rect(13, 27, 18, 32) | rect(12, 25, 13, 26) | rect(18, 25, 19, 26)
    d.update(enc(shade(bib | skirt), "o"))
    put(d, rect(11, 32, 20, 32), "3")
    put(d, {(14, 29), (15, 29), (16, 29), (17, 29), (14, 30), (17, 30), (15, 31), (16, 31)}, "3")
    d[(13, 27)] = "u"; d[(18, 27)] = "u"
    lace(d, skirt, 40); mary_janes(d); return d
OUT["Pinafore"] = pinafore(); OLOOSE["Pinafore"] = hem_loose(skirt)
# Sundress: thin straps, a polka-dot skirt and a bow at the waist
def sundress():
    sk = bell(32, 41, 5.6, .8)
    d = enc(shade(rect(11, 26, 20, 32) | sk), "o")
    put(d, {(12, 25), (19, 25)}, "2")
    for (x, y) in sk:
        if (x + y * 2) % 5 == 0 and y >= 34 and d.get((x, y)) == "2": d[(x, y)] = "u"
    put(d, rect(11, 32, 20, 32), "q"); d.update(bow(13, 30))
    mary_janes(d); return d, sk
OUT["Sundress"], _sk = sundress(); OLOOSE["Sundress"] = hem_loose(_sk)
# Kimono: wide sleeves, a crossed collar, a contrasting obi with a bow at the back peeking out
def kimono():
    body = rect(11, 25, 20, 42) | rect(6, 26, 11, 34) | rect(20, 26, 25, 34)
    d = enc(shade(body), "o")
    for i in range(6): d[(12 + i, 25 + i)] = "u"; d[(19 - i, 25 + i)] = "u"
    for i in range(5): d[(13 + i, 26 + i)] = "v"
    put(d, rect(11, 31, 20, 34), "q"); put(d, rect(11, 32, 20, 33), "p")
    put(d, {(21, 30), (22, 30), (21, 31), (22, 31), (21, 33), (22, 34)}, "r")
    for (x, y) in body:
        if y >= 36 and (x * 3 + y) % 7 == 0 and d.get((x, y)) == "2": d[(x, y)] = "1"
    for (x, y) in mary: d[(x, y)] = "r" if y > 43 else "u"
    return d
OUT["Kimono"] = kimono(); OLOOSE["Kimono"] = {(x, 42) for x in range(11, 21)} | {(21, 33), (22, 34)}
# Hoodie dress: a hood folded at the neck, long sleeves, a kangaroo pocket and a short flared hem
def hoodie_dress():
    hood = {(x, y) for x in range(9, 23) for y in (24, 25) if not (14 <= x <= 17 and y == 24)}
    sk = bell(32, 39, 5, .6)
    d = enc(shade(top | long_sl | hood | sk), "o")
    for (x, y) in hood:
        if y == 25: d[(x, y)] = "3"
    put(d, {(14, 26), (17, 26), (14, 27), (17, 27), (14, 28), (17, 28)}, "u")
    for x in range(12, 20): d[(x, 33)] = "3"
    put(d, {(12, 34), (12, 35), (19, 34), (19, 35)}, "3")
    mary_janes(d); return d, sk
OUT["Hoodie dress"], _sk = hoodie_dress(); OLOOSE["Hoodie dress"] = hem_loose(_sk)
# Cardigan & skirt: a buttoned cardigan over a cream top, with a pleated skirt
def cardigan():
    sk = bell(32, 40, 5.2, .72)
    d = enc(shade(top | long_sl), "o"); d.update(enc(shade(rect(14, 26, 17, 32)), "c"))
    put(d, {(13, 26), (13, 27), (18, 26), (18, 27)}, "1"); put(d, {(15, 27), (15, 29), (15, 31)}, "3")
    s = enc(shade(sk), "o")
    for (x, y) in sk:
        if y >= 33 and (x - 5) % 3 == 0: s[(x, y)] = "3"
    d.update(s); put(d, rect(11, 32, 20, 32), "3")
    mary_janes(d); return d, sk
OUT["Cardigan"], _sk = cardigan(); OLOOSE["Cardigan"] = hem_loose(_sk)
# Jumper dress: a chunky knit with a check texture and long sleeves, cream tights
def jumper():
    sk = bell(32, 38, 5, .6)
    m = top | long_sl | sk
    base = shade(m); d = {}
    for (x, y) in m:
        v = 1 if ((x // 2) + (y // 2)) % 2 == 0 else 2
        if base[(x, y)] == 3: v = 3
        d[(x, y)] = "123"[v - 1]
    put(d, collar, "3")
    tights = rect(12, 38, 14, 42) | rect(17, 38, 19, 42)
    for (x, y) in tights: d[(x, y)] = "v" if x in (14, 19) else "u"
    mary_janes(d); return d, sk
OUT["Jumper dress"], _sk = jumper(); OLOOSE["Jumper dress"] = hem_loose(_sk, 2)
# Party dress: a sweetheart bodice, a big full skirt with sparkles, a sash and a bow
def party():
    bod = rect(11, 26, 20, 31) | {(12, 25), (13, 25), (18, 25), (19, 25)}
    sk = bell(31, 42, 6, 1.0)
    d = enc(shade(bod | sk), "o")
    for (x, y) in sk:
        if (x * 5 + y * 3) % 11 == 0 and y >= 34 and d.get((x, y)) == "2": d[(x, y)] = "u"
    put(d, rect(11, 31, 20, 32), "q"); d.update(bow(14, 29))
    lace(d, sk, 42)
    mary_janes(d); return d, sk
OUT["Party dress"], _sk = party(); OLOOSE["Party dress"] = hem_loose(_sk)
# Raincoat: a long coat with big buttons, a hood collar and wellies
def raincoat():
    coat = rect(9, 25, 22, 40) | long_sl
    hood = {(x, y) for x in range(9, 23) for y in (24, 25) if not (14 <= x <= 17 and y == 24)}
    d = enc(shade(coat | hood), "o")
    for (x, y) in hood:
        if y == 25: d[(x, y)] = "3"
    put(d, {(15, 28), (16, 28), (15, 32), (16, 32), (15, 36), (16, 36)}, "u")
    put(d, {(15, 29), (16, 29), (15, 33), (16, 33), (15, 37), (16, 37)}, "3")
    put(d, {(10, 34), (11, 34), (20, 34), (21, 34)}, "3")
    boots = rect(11, 41, 14, 45) | rect(17, 41, 20, 45)
    for (x, y) in boots: d[(x, y)] = "r" if y == 45 or x in (14, 20) else "q"
    put(d, {(12, 41), (13, 41), (18, 41), (19, 41)}, "p")
    return d
OUT["Raincoat"] = raincoat(); OLOOSE["Raincoat"] = {(x, 40) for x in range(9, 23)}
# School uniform: a white shirt, a coloured vest and tie, a pleated skirt and socks
def uniform():
    sk = bell(32, 39, 5.2, .72)
    d = enc(shade(top | puff), "c")
    d.update(enc(shade(rect(12, 27, 19, 32)), "o"))
    put(d, {(13, 25), (14, 25), (17, 25), (18, 25), (14, 26), (17, 26)}, "u")
    put(d, {(15, 26), (16, 26), (15, 27), (16, 27), (15, 28), (16, 28), (15, 29), (16, 29), (15, 30)}, "q"); d[(15, 26)] = "r"; d[(16, 27)] = "p"
    s = enc(shade(sk), "o")
    for (x, y) in sk:
        if y >= 33 and (x - 5) % 3 == 0: s[(x, y)] = "3"
    d.update(s); put(d, rect(11, 32, 20, 32), "3")
    socks = rect(12, 40, 14, 42) | rect(17, 40, 19, 42)
    for (x, y) in socks: d[(x, y)] = "u" if y > 40 else "v"
    mary_janes(d); return d, sk
OUT["Uniform"], _sk = uniform(); OLOOSE["Uniform"] = hem_loose(_sk)
# Pyjamas: a striped top and trousers with soft slippers
def pyjamas():
    trousers = rect(11, 33, 20, 43) - {(15, y) for y in range(37, 44)} - {(16, y) for y in range(37, 44)}
    m = top | long_sl | trousers
    base = shade(m); d = {}
    for (x, y) in m:
        d[(x, y)] = "u" if (x // 2) % 2 == 0 and base[(x, y)] != 3 else ("2" if base[(x, y)] != 3 else "3")
    put(d, collar, "u"); put(d, {(15, 27), (15, 29), (15, 31)}, "q")
    for (x, y) in mary: d[(x, y)] = "v" if y > 43 else "u"
    put(d, {(12, 43), (13, 43), (18, 43), (19, 43)}, "p")
    return d
OUT["Pyjamas"] = pyjamas(); OLOOSE["Pyjamas"] = set()
