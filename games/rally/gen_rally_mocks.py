"""Sweet Rally mockup screens for the owner to approve (design stage, not game code), built from the real sprite
sheets in gen_rally_art.py. The race view is a small pseudo-3D renderer: the road is drawn row by row below the
horizon (alternating stripes, rumble strips, lane marks, a curve), sprites are scaled by distance and painted far to
near. Art px are doubled to the 390 x 844 screen; the HUD is drawn on top at screen resolution in the app's UI style
(cream panels, 4 px notched ink rings, chunky ink drop shadows, pink for primary).
Writes design/v2/assets/rally_mock_race_<track>.png, rally_mock_select.png, rally_mock_lobby.png,
rally_mock_results.png and rally_poster.png. Run after gen_rally_art.py: python games/rally/gen_rally_mocks.py"""
import json, math, os, random
from PIL import Image, ImageDraw
from pix import *
from gen_rally_art import (KARTS, KW, KH, kart_frames, compose, back_of_head, half, load_avatars, PUB, DES, HERE, TRACKS,
                           DRIVER_W, DRIVER_H)
from props import PROPS
from items import items_list

SW, SH = 390, 844
SPEC = json.load(open(os.path.join(HERE, 'rally_tracks.json')))
AVS = load_avatars()
ITEMS = dict(items_list())
SKY = {t: Image.open(os.path.join(PUB, f'rally_sky_{t}.png')).convert('RGBA') for t in TRACKS}
# the boy theme's tracks (decision 94)
from boy_world import BOY_PROPS
PROPS.update({f'{t}_boy': v for t, v in BOY_PROPS.items()})
for _t in TRACKS: SKY[f'{_t}_boy'] = Image.open(os.path.join(PUB, f'rally_sky_{_t}_boy.png')).convert('RGBA')
_props_cache = {}
def prop(track, name):
    if (track, name) not in _props_cache:
        fn = {n: f for n, f, _ in PROPS[track]}[name]; _props_cache[(track, name)] = fn()
    return _props_cache[(track, name)]

# ---------- sprites scaled by distance ----------
def shrink(im, s):
    """Scale a sprite: nearest when growing; when shrinking, each new pixel takes the most common colour of the
    pixels it covers and the silhouette gets a fresh 1 px ink outline, so small sprites stay clean."""
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    if s >= .999: return im.resize((w, h), Image.NEAREST)
    src = im.load(); out = Image.new('RGBA', (w, h)); dst = out.load()
    k = hx(K)
    for y in range(h):
        for x in range(w):
            x0, x1 = int(x / s), max(int(x / s) + 1, int((x + 1) / s)); y0, y1 = int(y / s), max(int(y / s) + 1, int((y + 1) / s))
            cs = [src[i, j] for i in range(x0, min(x1, im.width)) for j in range(y0, min(y1, im.height))]
            op = [c for c in cs if c[3] > 40]
            if len(op) * 2 < len(cs): continue
            body = [c for c in op if c[:3] != k[:3]] or op
            dst[x, y] = max(set(body), key=body.count)
    mask = {(x, y) for y in range(h) for x in range(w) if dst[x, y][3] > 0}
    for (x, y) in edge(mask):
        if dst[x, y][3] == 255: dst[x, y] = k
    return out

# ---------- the pseudo-3D road ----------
class Road:
    """Camera at z = 0. A row dy px below the horizon sees depth z = DEPTH / dy; world x scales by dy / CAM_H."""
    DEPTH, CAM_H, RW, STRIPE = 100000, 1000, 375, 43
    def __init__(self, track, W=195, H=422, HY=150, curve=1.7e-4, curve_from=500, cam_x=0, phase=0, kart_dy=216, sky_x=0,
                 depth=None, cam_h=None, wscale=None):
        self.t, self.spec = track, SPEC[track]
        if depth: self.DEPTH = depth
        if cam_h: self.CAM_H = cam_h
        self.ws = wscale if wscale is not None else W / 195
        self.W, self.H, self.HY, self.curve, self.cz, self.cam_x, self.phase = W, H, HY, curve, curve_from, cam_x, phase
        self.kdy, self.sky_x = kart_dy, sky_x
        self.img = Image.new('RGBA', (W, H)); self.sprites = []

    def off(self, z): return self.curve * max(0, z - self.cz) ** 2
    def screen_x(self, xw, z, dy): return self.W / 2 + (xw - self.cam_x + self.off(z)) * dy / self.CAM_H * self.ws
    def scale(self, dy): return dy / self.kdy * self.ws

    def draw_ground(self):
        sp = self.spec; d = self.img.load(); W = self.W
        sky = getattr(self, 'sky_img', None) or SKY[self.t]
        # sky: bottom edge on the horizon, scrolled sideways with the curve
        sy = self.HY + 1 - sky.height
        x0 = -(self.sky_x % sky.width)
        for k in range(3):
            self.img.paste(sky, (int(x0 + k * sky.width), sy))
        haze = sky.getpixel((0, sky.height - 1))
        road, rum, gr = sp['road'], sp['rumble'], sp['ground']
        for y in range(self.HY + 1, self.H):
            dy = y - self.HY; z = self.DEPTH / dy
            rows = self.STRIPE * dy * dy / self.DEPTH                   # rows per stripe at this depth
            idx = math.floor((z + self.phase) / self.STRIPE)
            far = rows < 1.6
            def pick(cols, cyc=False):
                if far and not cyc: return mix(cols[0], cols[1], .5)
                return cols[idx % len(cols)]
            cg = pick(gr); cr = pick(road, sp.get('road_cycles')); cu = rum[idx % len(rum)] if not far else mix(rum[0], rum[1 % len(rum)], .5)
            if sp.get('road_cycles') and far: cr = road[idx % len(road)]
            hz = 3 if dy <= 4 else 2 if dy <= 9 else 1 if dy <= 16 else 0       # three steps of haze toward the horizon
            if hz:
                t = (.55, .35, .18)[3 - hz]
                hcol = '#%02x%02x%02x' % haze[:3]
                cg, cr, cu = mix(cg, hcol, t), mix(cr, hcol, t), mix(cu, hcol, t)
            cx = self.screen_x(0, z, dy); hw = self.RW * dy / self.CAM_H * self.ws
            rw = hw * SPEC['rumble_width'] * 1.0
            lane_on = (idx % 2 == 0) and not far
            lw = max(1, hw * SPEC['lane_width'])
            G, R, U, L = hx(cg), hx(cr), hx(cu), hx(sp['lane'])
            for x in range(W):
                dx = x + .5 - cx; a = abs(dx)
                if a <= hw:
                    c = R
                    if lane_on and any(abs(dx - l * hw) <= lw / 2 + .01 for l in SPEC['lanes']): c = L
                elif a <= hw + rw: c = U
                else: c = G
                d[x, y] = c
        # little flecks on the ground (petals, shells, sparkles), placed in the world so they recede properly
        rnd = random.Random(self.t)
        for i in range(260):
            z = rnd.uniform(self.DEPTH / (self.H - self.HY), self.DEPTH / 40)
            side = rnd.choice((-1, 1)); xw = side * rnd.uniform(self.RW * 1.25, self.RW * 6)
            dy = self.DEPTH / z; y = self.HY + dy
            x = self.screen_x(xw, z, dy)
            if 0 <= x < W - 1 and y < self.H - 1:
                c = hx(sp['ground_dots'])
                d[int(x), int(y)] = c
                if dy > 110: d[int(x) + 1, int(y)] = c
                if dy > 170: d[int(x), int(y) + 1] = c; d[int(x) + 1, int(y) + 1] = c

    def add(self, im_at_1, xw, z, scale_k=1.0, lift=0, overhead=False):
        """Queue a sprite (art at the kart scale) standing on the road at world (xw, z)."""
        self.sprites.append((z, im_at_1, xw, scale_k, lift, overhead))

    def add_kart(self, kart, who, xw, z, t=0.0, extra=None):
        dy = self.DEPTH / z; s = self.scale(dy)
        fn = dict((k, f) for k, _, f in KARTS)[kart]
        fr = kart_frames(fn, s, [('f', t, 0)])[0]
        drv = back_of_head(AVS[who]); drv = shrink(drv, s) if s < .999 else drv
        im = compose(fr, drv)
        if extra:
            ex = shrink(extra, s) if s < .999 else extra
            big = Image.new('RGBA', (max(im.width, ex.width), max(im.height, ex.height) + 2))
            big.alpha_composite(im, ((big.width - im.width) // 2, big.height - im.height))
            big.alpha_composite(ex, ((big.width - ex.width) // 2, big.height - ex.height - max(0, round(2 * s))))
            im = big
        self.sprites.append((z, im, xw, None, 0, False))

    def draw_sprites(self):
        for (z, im, xw, k, lift, overhead) in sorted(self.sprites, key=lambda s: -s[0]):
            dy = self.DEPTH / z; y = self.HY + dy
            if k is None: spr = im
            else:
                s = self.scale(dy) * k
                if overhead: s = (self.RW * 2.5 * dy / self.CAM_H * self.ws) / im.width
                if s * im.height < 3: continue
                spr = shrink(im, s)
            x = self.screen_x(xw, z, dy)
            self.img.alpha_composite(spr, (round(x - spr.width / 2), round(y - spr.height - lift * self.scale(dy))))

    def render(self):
        self.draw_ground(); self.draw_sprites(); return self.img

def place_props(road, plan, z_from, z_to, step, seed=1, x_in=1.2, jitter=.6):
    """Alternate props down both sides of the road."""
    rnd = random.Random(seed); z = z_from; i = 0
    while z < z_to:
        for side in (-1, 1):
            name = plan[(i + (side > 0)) % len(plan)]
            im = prop(road.t, name)
            xw = side * (road.RW * x_in + im.width * 2.2 + rnd.uniform(0, road.RW * jitter))
            road.add(im, xw, z + rnd.uniform(-step * .2, step * .2))
            i += 1
        z += step * (1 + z / 1800)

# ---------- the HUD kit (screen px) ----------
def rect(d, x0, y0, x1, y1, c): d.rectangle((x0, y0, x1 - 1, y1 - 1), fill=hx(c) if isinstance(c, str) else c)

def panel(img, x, y, w, h, fill=CREAM, ring=4, drop=6, primary=False, drop_col=INK):
    """The app's box: a notched ink ring (no corners), a chunky ink shadow under it, pink with inner light/dark bands."""
    d = ImageDraw.Draw(img)
    if drop: rect(d, x, y + h, x + w, y + h + drop, drop_col)
    rect(d, x, y - ring, x + w, y, INK); rect(d, x, y + h, x + w, y + h + ring, INK)
    rect(d, x - ring, y, x, y + h, INK); rect(d, x + w, y, x + w + ring, y + h, INK)
    rect(d, x, y, x + w, y + h, PINK if primary else fill)
    if primary:
        rect(d, x, y, x + w, y + 4, PINKL); rect(d, x, y + h - 4, x + w, y + h, PINKD)

def text(img, s, x, y, scale=2, c=INK, bold=True, outline=None, align='left', shadow=None):
    m, w, _ = text_mask(s, bold)
    if align == 'center': x -= w * scale // 2
    elif align == 'right': x -= w * scale
    d = ImageDraw.Draw(img)
    def put(mask, col, ox=0, oy=0):
        for (px_, py_) in mask: rect(d, x + (px_ + ox) * scale, y + (py_ + oy) * scale, x + (px_ + ox + 1) * scale, y + (py_ + oy + 1) * scale, col)
    if shadow: put(m, shadow, 0, 1)
    if outline: put(grow(m, 1) - m, outline)
    put(m, c)
    return w * scale

def icon(img, rows, x, y, scale, cols):
    d = ImageDraw.Draw(img)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in cols: rect(d, x + i * scale, y + j * scale, x + (i + 1) * scale, y + (j + 1) * scale, cols[ch])

ARROW_L = ['...XX', '..XXX', '.XXXX', 'XXXXX', '.XXXX', '..XXX', '...XX']
ARROW_R = [r[::-1] for r in ARROW_L]
GIFT = ['XXXXXXX', 'XPPXPPX', 'XXXXXXX', '.XCXCX.', '.XCXCX.', '.XXXXX.']
HEART = ['.XX.XX.', 'XPPXPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...']
HEART_EMPTY = ['.XX.XX.', 'XCCXCCX', 'XCCCCCX', '.XCCCX.', '..XCX..', '...X...']
FLAG = ['XXXXXX', 'XCPCPX', 'XPCPCX', 'XXXXXX', 'X.....', 'X.....', 'X.....']
BACK = ['...XX', '..XX.', '.XX..', 'XX...', '.XX..', '..XX.', '...XX']
CROWN = ['X..X..X', 'XX.X.XX', 'XXXXXXX', 'XYYYYYX', 'XXXXXXX']
TROPHY = ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.']
STAR = ['...X...', '..XYX..', 'XXXYXXX', '.XYYYX.', '.XYXYX.', 'XX...XX']
LOCK = ['..XXX..', '.X...X.', '.X...X.', 'XXXXXXX', 'XCCXCCX', 'XCCXCCX', 'XXXXXXX']
ICOL = {'X': INK, 'P': PINKD, 'C': CREAM, 'Y': '#FFD86A'}

def face(img, who, x, y, size, ring=2, bg=PINKL):
    """The avatar's head-and-shoulders crop (as the app's profile pictures), size = 22 * k."""
    k = size // 22
    crop = AVS[who].crop((6, 3, 28, 25)).resize((22 * k, 22 * k), Image.NEAREST)
    d = ImageDraw.Draw(img)
    rect(d, x, y, x + 22 * k, y + 22 * k, bg)
    img.alpha_composite(crop, (x, y))
    if ring:
        rect(d, x, y - ring, x + 22 * k, y, INK); rect(d, x, y + 22 * k, x + 22 * k, y + 22 * k + ring, INK)
        rect(d, x - ring, y, x, y + 22 * k, INK); rect(d, x + 22 * k, y, x + 22 * k + ring, y + 22 * k, INK)

def ordinal(n): return {1: 'st', 2: 'nd', 3: 'rd'}.get(n, 'th')

def hud(img, pos=2, lap=2, time='1:23.4', item='heart_boost', racers=(('You', .58), ('Ana', .66), ('Bea', .71), ('Cleo', .41))):
    # position (pink, primary) / lap / time
    panel(img, 16, 16, 92, 44, primary=True, drop=6)
    w = text(img, str(pos), 26, 22, 4, INK)
    text(img, ordinal(pos), 26 + w + 2, 22, 2, INK)
    text(img, '/4', 26 + w + 2, 40, 2, INK)
    panel(img, 124, 16, 76, 44, drop=6)
    text(img, 'LAP', 162, 21, 2, '#A58BA3', align='center')
    text(img, f'{lap}/3', 162, 37, 2, INK, align='center')
    panel(img, 216, 16, 82, 44, drop=6)
    text(img, 'TIME', 257, 21, 2, '#A58BA3', align='center')
    text(img, time, 257, 37, 2, INK, align='center')
    # the item slot
    panel(img, 314, 12, 60, 60, drop=6)
    d = ImageDraw.Draw(img)
    rect(d, 320, 18, 368, 66, '#FCEFF3')
    if item:
        ic = ITEMS[item]; ic2 = ic.resize((ic.width * 2, ic.height * 2), Image.NEAREST)
        img.alpha_composite(ic2, (344 - ic2.width // 2, 42 - ic2.height // 2))
    # progress along the lap, with racer faces
    y = 92
    panel(img, 22, y, 314, 10, ring=2, drop=0)
    me = dict(racers)['You']
    rect(d, 22, y, 22 + int(314 * me), y + 10, PINK)
    rect(d, 22, y, 22 + int(314 * me), y + 2, PINKL)
    icon(img, FLAG, 344, y - 8, 3, ICOL)
    for who, p in sorted(racers, key=lambda r: r[0] == 'You'):
        x = 22 + int(314 * p) - 11
        face(img, who, x, y - 30 + (0 if who == 'You' else 2), 22, 2, PINK if who == 'You' else PINKL)
        if who == 'You': icon(img, ['XXXXX', '.XXX.', '..X..'], x + 6, y - 6, 2, {'X': INK})

def controls(img, drift_on=False):
    y = 752
    panel(img, 18, y, 72, 64, drop=8)
    icon(img, ARROW_L, 54 - 10, y + 32 - 14, 4, {'X': INK})
    panel(img, 106, y, 72, 64, drop=8)
    icon(img, ARROW_R, 142 - 10, y + 32 - 14, 4, {'X': INK})
    panel(img, 206, y, 80, 64, drop=8, fill=PINKL if drift_on else CREAM)
    text(img, 'DRIFT', 246, y + 34, 2, INK, align='center')
    icon(img, ['X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X'], 246 - 5, y + 12, 2, {'X': '#E98AA8'})
    panel(img, 302, y, 72, 64, drop=8, primary=True)
    icon(img, GIFT, 338 - 14, y + 10, 4, {'X': INK, 'P': '#F06C9B', 'C': CREAM})
    text(img, 'ITEM', 338, y + 40, 2, INK, align='center')

def screen_from_art(art):
    return art.resize((art.width * 2, art.height * 2), Image.NEAREST)

# ---------- race frames ----------
def race_sakura(full=True):
    r = Road('sakura', curve=1.9e-4, curve_from=650, cam_x=-40, phase=17, sky_x=150)
    place_props(r, ['cherry_tree', 'heart_lamp', 'cherry_tree_small', 'blossom_bush', 'cherry_tree', 'sign_left'], 330, 9000, 230, seed=3)
    r.add(prop('sakura', 'gate'), 0, 2600, overhead=True)
    for i, xw in enumerate((-230, -80, 70, 220)): r.add(ITEMS['box_%d' % (i % 2)], xw, 1000, 1.0)
    r.add_kart('teacup', 'Ana', 120, 1500, .6)
    r.add_kart('swan', 'Bea', -110, 640, .3)
    art = r.render()
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['strawberry'], 1.0, [('right', 1, 0)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (195 // 2 - 32, 366 - 48))
    if not full: return art
    img = screen_from_art(art)
    hud(img, 3, 2, '1:23.4', 'heart_boost', (('You', .50), ('Ana', .72), ('Bea', .60), ('Cleo', .31)))
    controls(img)
    img.save(os.path.join(DES, 'rally_mock_race_sakura.png'))

def race_rainbow(full=True):
    r = Road('rainbow', curve=-1.7e-4, curve_from=560, cam_x=30, phase=5, sky_x=330)
    place_props(r, ['heart_balloons', 'star_post', 'cloud', 'rainbow_arch', 'star_post', 'sign_right'], 330, 9000, 240, seed=5)
    r.add(prop('rainbow', 'rainbow_gate'), 0, 1900, overhead=True)
    r.add(ITEMS['box_0'], 0, 820, 1.0)
    r.add(ITEMS['bow_on_road'], 150, 690, 1.0)
    r.add_kart('cupcake', 'Bea', -60, 1300, -.6)
    r.add_kart('teacup', 'Ana', -235, 600, -.4, extra=ITEMS['bubble_shield'])
    art = r.render()
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['strawberry'], 1.0, [('drift_left', -1.4, 1)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (195 // 2 - 32, 366 - 48))
    if not full: return art
    img = screen_from_art(art)
    hud(img, 2, 1, '0:48.9', 'bubble_icon', (('You', .38), ('Ana', .30), ('Bea', .47), ('Cleo', .20)))
    controls(img, drift_on=True)
    img.save(os.path.join(DES, 'rally_mock_race_rainbow.png'))

def race_macaron(full=True):
    r = Road('macaron', curve=1.3e-4, curve_from=900, cam_x=-30, phase=30, sky_x=40)
    place_props(r, ['palm', 'parasol', 'beach_hut', 'palm', 'macaron_tower', 'lighthouse', 'sign_left'], 330, 9000, 240, seed=8)
    r.add(ITEMS['box_1'], -100, 900, 1.0); r.add(ITEMS['box_0'], 80, 920, 1.0)
    r.add_kart('swan', 'Cleo', 60, 1000, .3)
    r.add_kart('teacup', 'Ana', -150, 700, .2)
    art = r.render()
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['cupcake'], 1.0, [('straight', 0, 0)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (195 // 2 - 32, 366 - 48))
    if not full: return art
    img = screen_from_art(art)
    hud(img, 3, 3, '2:51.0', 'bow_icon', (('You', .66), ('Ana', .88), ('Cleo', .76), ('Bea', .52)))
    controls(img)
    img.save(os.path.join(DES, 'rally_mock_race_macaron.png'))

def race_starry(full=True):
    r = Road('starry', curve=-1.5e-4, curve_from=700, cam_x=20, phase=11, sky_x=230)
    place_props(r, ['lantern_post', 'fairy_tree', 'moon_lamp', 'star_post', 'lantern_post', 'sign_right'], 330, 9000, 230, seed=9)
    for (xw, z, lift) in ((-700, 1500, 60), (520, 1100, 70), (-420, 2600, 90), (900, 2200, 80)):
        r.add(prop('starry', 'sky_lantern'), xw, z, 1.0, lift)
    r.add(ITEMS['box_0'], 60, 800, 1.0)
    r.add_kart('swan', 'Esha', -60, 900, -.4)
    r.add_kart('cupcake', 'Dani', 160, 1400, -.5)
    art = r.render()
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['swan'], 1.0, [('left', -1, 0)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (195 // 2 - 32, 366 - 48))
    if not full: return art
    img = screen_from_art(art)
    hud(img, 3, 2, '1:37.2', 'heart_boost', (('You', .50), ('Esha', .60), ('Dani', .72), ('Ana', .32)))
    controls(img)
    img.save(os.path.join(DES, 'rally_mock_race_starry.png'))

# ---------- menu screens ----------
BG, INK2 = '#FCEFF3', '#8A6A87'
def wallpaper(W=SW, H=SH):
    img = Image.new('RGBA', (W, H), hx(BG)); d = ImageDraw.Draw(img)
    for j, y in enumerate(range(10, H, 44)):
        for x in range(12 + (j % 2) * 26, W, 52):
            for (px_, py_) in pheart(0, 0, 'l'): rect(d, x + px_ * 2, y + py_ * 2, x + px_ * 2 + 2, y + py_ * 2 + 2, '#F9E3EB')
    return img

def button(img, label, x, y, w, h, primary=False, scale=2, ic=None):
    panel(img, x, y, w, h, primary=primary, drop=6)
    tw = text_width(label, scale)
    if ic:
        rows, k, cols = ic; iw = len(rows[0]) * k
        x0 = x + (w - (iw + 8 + tw)) // 2
        icon(img, rows, x0, y + (h - len(rows) * k) // 2, k, cols)
        text(img, label, x0 + iw + 8, y + (h - 7 * scale) // 2, scale)
    else:
        text(img, label, x + w // 2, y + (h - 7 * scale) // 2, scale, align='center')

def top_bar(img, title, right=None):
    panel(img, 18, 18, 40, 40, ring=2, drop=4)
    icon(img, BACK, 38 - 5, 38 - 7, 2, {'X': INK})
    text(img, title, 74, 25, 3)

def kart_img(kart, who='You', frame='straight', s=1.0):
    fn = dict((k, f) for k, _, f in KARTS)[kart]
    t = {'straight': 0, 'left': -1, 'right': 1}[frame]
    fr = kart_frames(fn, s, [(frame, t, 0)])[0]
    drv = back_of_head(AVS[who]); drv = half(drv) if s == .5 else drv
    return compose(fr, drv)

_scene = {}
def scene(track):
    """The race view of a track without HUD, at screen size (cached)."""
    if track not in _scene: _scene[track] = screen_from_art(globals()['race_' + track](False))
    return _scene[track]

def mini(track, i, W=60, H=30, HY=12, curve=8.7e-4, kdy=40, depth=5200, cam_h=356, step=170, kart=None):
    """A small race view for cards (art W x H, shown at 2x)."""
    r = Road(track, W=W, H=H, HY=HY, curve=(curve if i % 2 == 0 else -curve), curve_from=300, cam_x=0, phase=3, sky_x=SKYX[track],
             kart_dy=kdy, depth=depth, cam_h=cam_h, wscale=1.0)
    if kart: r.add_kart(*kart)
    full = SKY[track]; r.sky_img = full.crop((0, full.height - HY - 1, 600, full.height))
    plan = {'sakura': ['cherry_tree', 'cherry_tree_small'], 'macaron': ['palm', 'beach_hut', 'parasol'],
            'rainbow': ['rainbow_arch', 'cloud', 'heart_balloons'], 'starry': ['fairy_tree', 'moon_lamp']}[track]
    place_props(r, plan, 300, 3000 * depth / 5200, step * depth / 5200, seed=4, x_in=1.05, jitter=.2)
    return screen_from_art(r.render())
SKYX = {'sakura': 120, 'macaron': 90, 'rainbow': 200, 'starry': 40}
THUMB = {'sakura': (150, 262, 270, 322), 'macaron': (150, 250, 270, 310), 'rainbow': (60, 296, 180, 356), 'starry': (20, 250, 140, 310)}
def star_icon(img, x, y, filled, k=2):
    a = Art(11, 11); a.part(star(5.5, 6, 5.6, 2.9), '#FFD86A' if filled else CREAM, '#F2C46B' if filled else '#EADFD5', None, rim=1)
    img.alpha_composite(a.image().resize((22 * k // 2, 22 * k // 2), Image.NEAREST), (x, y))

def stat_hearts(img, x, y, n, of=5, k=2):
    for i in range(of):
        icon(img, HEART if i < n else HEART_EMPTY, x + i * (7 * k + 4), y, k, {'X': INK, 'P': '#F06C9B', 'C': CREAM})

def screen_select():
    img = wallpaper(); d = ImageDraw.Draw(img)
    top_bar(img, 'Sweet Rally')
    text(img, 'Pick your kart', 20, 76, 2, INK2)
    # the kart card: the chosen kart big on a little stage, its neighbours peeking in
    panel(img, 16, 100, 358, 274, drop=6)
    stage = Image.new('RGBA', (358, 160), hx('#FDF3F6')); sd = ImageDraw.Draw(stage)
    for i in range(0, 358, 20): rect(sd, i, 0, i + 10, 160, '#FBE8EF')
    img.alpha_composite(stage, (16, 100))
    for (kart, x, a) in (('cupcake', -20, 120), ('swan', 290, 120)):
        im = kart_img(kart, 'You', 'straight').resize((128, 96), Image.NEAREST)
        fade = Image.new('RGBA', im.size, hx('#FDF3F6', a)); fade.putalpha(Image.eval(im.getchannel('A'), lambda v: a if v else 0))
        im.alpha_composite(fade)
        clip = Image.new('RGBA', (358, 160)); clip.alpha_composite(im, (x, 50))
        img.alpha_composite(clip, (16, 100))
    rect(d, 16, 260, 374, 262, '#F3D3DF')
    sh = Art(200, 20); sh.fill(ell(100, 10, 86, 7), (233, 138, 168, 90)); img.alpha_composite(sh.image(), (95, 236))
    big = kart_img('strawberry', 'You', 'straight').resize((192, 144), Image.NEAREST)
    img.alpha_composite(big, (195 - 96, 104))
    for (x, rows) in ((28, ARROW_L), (330, ARROW_R)):
        panel(img, x, 166, 32, 36, ring=2, drop=4)
        icon(img, rows, x + 16 - 5, 166 + 18 - 7, 2, {'X': INK})
    text(img, 'Strawberry convertible', 195, 272, 2, INK, align='center')
    for i, (lab, n) in enumerate((('SPEED', 3), ('GRIP', 4), ('BOOST', 3))):
        y = 300 + i * 22
        text(img, lab, 92, y, 2, INK2)
        stat_hearts(img, 186, y - 1, n)
    for i in range(4):
        rect(d, 167 + i * 16, 360, 167 + i * 16 + 8, 368, '#F06C9B' if i == 0 else '#E9D3DD')
    # tracks
    text(img, 'Pick a track', 20, 394, 2, INK2)
    tracks = [('sakura', 'Sakura Boulevard', 1), ('macaron', 'Macaron Coast', 2), ('rainbow', 'Rainbow Bridge', 3), ('starry', 'Starry Skyway', 4)]
    for i, (tr, name, diff) in enumerate(tracks):
        y = 418 + i * 76
        sel = i == 0
        panel(img, 16, y, 358, 60, primary=sel, drop=6)
        img.alpha_composite(mini(tr, i), (16, y))
        rect(d, 136, y, 138, y + 60, INK)
        text(img, name, 152, y + 12, 2, INK)
        text(img, '3 laps', 152, y + 34, 2, INK2 if not sel else '#9A5A78', bold=False)
        for k in range(3): star_icon(img, 236 + k * 24, y + 31, k < diff)
    button(img, 'Practice', 16, 736, 150, 56)
    button(img, 'Race friends', 186, 736, 188, 56, primary=True)
    img.save(os.path.join(DES, 'rally_mock_select.png'))

def pill(img, label, x, y, fill, scale=2):
    w = text_width(label, scale) + 16
    panel(img, x - w, y, w, 22, fill=fill, ring=2, drop=0)
    text(img, label, x - w + 8, y + 4, scale)

def screen_lobby():
    img = wallpaper(); d = ImageDraw.Draw(img)
    top_bar(img, 'Race lobby')
    panel(img, 290, 22, 82, 30, fill='#F06C9B', ring=2, drop=4)
    rect(d, 300, 33, 308, 41, CREAM)
    text(img, 'LIVE', 316, 30, 2, CREAM)
    # the track
    panel(img, 16, 80, 358, 150, drop=6)
    img.alpha_composite(mini('sakura', 0, 179, 75, 30, 2.5e-4, 80, 14500, 280, 150, ('teacup', 'Ana', 60, 900, .4)), (16, 80))
    panel(img, 28, 190, 236, 28, ring=2, drop=0)
    text(img, 'Sakura Boulevard', 38, 197, 2)
    panel(img, 284, 190, 78, 28, ring=2, drop=0, fill=PINKL)
    text(img, '3 laps', 323, 197, 2, align='center', bold=False)
    text(img, 'Racers', 20, 252, 2, INK2)
    text(img, '3 of 4 ready', 372, 252, 2, INK2, align='right', bold=False)
    rows = [('You', 'Mira', 'strawberry', 'Strawberry', ('Ready', MINT), True),
            ('Ana', 'Ana', 'teacup', 'Teacup', ('Ready', MINT), False),
            ('Bea', 'Bea', 'cupcake', 'Cupcake', ('Ready', MINT), False),
            ('Cleo', 'Cleo', None, 'Picking a kart', ('Joining', BUTTER), False)]
    for i, (who, name, kart, kname, (st, sc), host) in enumerate(rows):
        y = 276 + i * 84
        panel(img, 16, y, 358, 66, drop=6, fill=PINKL if who == 'You' else CREAM)
        face(img, who, 28, y + 11, 44, 2, PINK if who == 'You' else '#FCEFF3')
        text(img, name, 86, y + 14, 2)
        text(img, kname, 86, y + 38, 2, INK2, bold=False)
        if kart:
            ki = kart_img(kart, who, 'straight', .5)
            img.alpha_composite(ki.resize((64, 48), Image.NEAREST), (210, y + 8))
        else:
            for k in range(3): rect(d, 232 + k * 10, y + 32, 238 + k * 10, y + 38, '#C9B3C6')
        pill(img, st, 362, y + 22, sc)
        if host: icon(img, CROWN, 64, y + 2, 2, {'X': INK, 'Y': '#FFD86A'})
    text(img, 'Empty spots get a computer racer', 195, 620, 2, INK2, align='center', bold=False)
    # quick reactions, the same four as the chat
    REACT = [(['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...'], {'1': '#E98AA8', '2': '#FFFFFF'}),
             (['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], {'1': '#F2C46B', '2': '#FFFFFF'}),
             (['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], {'1': '#FFD86A', '2': INK, '3': '#E98AA8'}),
             (['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], {'1': '#F49AB8', '2': '#FFD86A', '3': '#8ED07A'})]
    for i, (rows_, cols) in enumerate(REACT):
        x = 60 + i * 72
        panel(img, x, 650, 54, 40, ring=2, drop=4)
        icon(img, rows_, x + 27 - len(rows_[0]) * 3 // 2, 670 - len(rows_) * 3 // 2, 3, cols)
    button(img, 'Start race', 16, 726, 358, 60, primary=True, scale=3)
    img.save(os.path.join(DES, 'rally_mock_lobby.png'))

def petals(img, n, seed, area, cols=('#F7B9CB', '#FFFFFF', '#E98AA8', '#FFE6A1')):
    d = ImageDraw.Draw(img); rnd = random.Random(seed)
    x0, y0, x1, y1 = area
    for i in range(n):
        x, y = rnd.randrange(x0, x1) // 2 * 2, rnd.randrange(y0, y1) // 2 * 2
        c = cols[i % len(cols)]
        if i % 3 == 0:
            for (px_, py_) in pheart(0, 0, 'm'): rect(d, x + px_ * 2, y + py_ * 2, x + px_ * 2 + 2, y + py_ * 2 + 2, c)
        else:
            rect(d, x, y, x + 4, y + 4, c); rect(d, x + 4, y + 2, x + 6, y + 4, c)

def screen_results():
    img = wallpaper(); d = ImageDraw.Draw(img)
    sky = SKY['sakura'].crop((60, 0, 255, 200)).resize((390, 400), Image.NEAREST)
    img.alpha_composite(sky, (0, 0))
    rect(d, 0, 400, 390, 404, INK)
    petals(img, 34, 4, (0, 70, 390, 390))
    # banner
    panel(img, 50, 24, 290, 56, primary=True, drop=8)
    text(img, 'You came 2nd!', 195, 38, 3, INK, align='center')
    # podium
    ped = [(2, 'You', 36, 300, PINK, PINKD), (1, 'Ana', 140, 262, BUTTER, '#F2C46B'), (3, 'Bea', 244, 322, MINT, '#9CCFB4')]
    for (n, who, x, top, c, cd) in ped:
        av = AVS[who].resize((68 * 1, 100), Image.NEAREST)
        img.alpha_composite(av, (x + 55 - 34, top - 96))
        panel(img, x, top, 110, 400 - top, fill=c, ring=4, drop=0)
        rect(d, x, top, x + 110, top + 4, mix(c, '#FFFFFF', .5)); rect(d, x + 102, top, x + 110, 400, cd)
        text(img, str(n), x + 55, top + 16, 5, INK, align='center')
        text(img, ordinal(n), x + 55 + text_width(str(n), 5) // 2 + 2, top + 16, 2, INK)
    icon(img, CROWN, 195 - 14, 262 - 128, 4, {'X': INK, 'Y': '#FFD86A'})
    # times
    rows = [(1, 'Ana', '1:42.18', '+40'), (2, 'You', '1:43.05', '+30'), (3, 'Bea', '1:45.77', '+20'), (4, 'Cleo', '1:49.02', '+10')]
    for i, (n, who, t, pts) in enumerate(rows):
        y = 424 + i * 62
        me = who == 'You'
        panel(img, 16, y, 358, 48, drop=4, ring=2 if not me else 4, fill=PINKL if me else CREAM)
        text(img, f'{n}{ordinal(n)}', 30, y + 17, 2, INK)
        face(img, who, 76, y + 2, 44, 0, PINK if me else '#FCEFF3')
        text(img, 'Mira' if me else who, 132, y + 17, 2)
        text(img, t, 280, y + 17, 2, INK, align='right', bold=False)
        icon(img, HEART, 300, y + 18, 2, {'X': INK, 'P': '#F06C9B'})
        text(img, pts, 318, y + 17, 2, '#C94E7C')
    text(img, 'Best lap 0:33.9 on lap 3', 195, 676, 2, INK2, align='center', bold=False)
    button(img, 'Done', 16, 730, 140, 58)
    button(img, 'Race again', 176, 730, 198, 58, primary=True)
    img.save(os.path.join(DES, 'rally_mock_results.png'))

def screen_poster():
    """The Games-tab poster, 350 x 200: your kart drifting down a blossom road after a friend. The top-left
    200 x 40 stays plain sky for the title."""
    r = Road('sakura', W=175, H=100, HY=52, curve=5.4e-4, curve_from=330, cam_x=-190, phase=8, sky_x=250, kart_dy=48,
             depth=14500, cam_h=240, wscale=1.0)
    full = SKY['sakura']; ps = Image.new('RGBA', (600, 53))
    ps.paste(full.crop((0, 4, 600, 22)), (0, 0)); ps.paste(full.crop((0, 165, 600, 200)), (0, 18))
    r.sky_img = ps
    place_props(r, ['cherry_tree', 'cherry_tree_small', 'heart_lamp', 'cherry_tree', 'blossom_bush', 'cherry_tree_small'], 250, 4000, 120, seed=12, x_in=1.15, jitter=.4)
    r.add_kart('teacup', 'Ana', -130, 760, .8)
    r.add(ITEMS['box_0'], -60, 900, 1.0); r.add(ITEMS['box_1'], 90, 920, 1.0)
    art = r.render()
    # the app draws your own kart (drift_right frame, 2x at (196, 102)) and the speed streaks over this background
    bg = art.resize((350, 200), Image.NEAREST)
    petals(bg, 16, 9, (210, 6, 340, 110))
    bg.save(os.path.join(PUB, 'rally_poster_bg.png'))
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['strawberry'], 1.0, [('drift_right', 1.4, 1)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (98, 100 - 49))
    for (x, y, n) in ((88, 86, 1), (82, 93, 0), (168, 84, 1)):      # speed streaks
        art.alpha_composite(ITEMS['speed_line_%d' % n].rotate(90, expand=True), (x - 30 if x < 120 else x, y))
    img = art.resize((350, 200), Image.NEAREST)
    petals(img, 16, 9, (210, 6, 340, 110))
    img.save(os.path.join(DES, 'rally_poster.png'))

def screen_poster_boy():
    """The boy poster: your kart drifting down Pine Canyon after a friend's monster truck."""
    r = Road('sakura_boy', W=175, H=100, HY=52, curve=5.4e-4, curve_from=330, cam_x=-190, phase=8, sky_x=250, kart_dy=48,
             depth=14500, cam_h=240, wscale=1.0)
    full = SKY['sakura_boy']; ps = Image.new('RGBA', (600, 53))
    ps.paste(full.crop((0, 4, 600, 22)), (0, 0)); ps.paste(full.crop((0, 165, 600, 200)), (0, 18))
    r.sky_img = ps
    place_props(r, ['pine_tree', 'pine_small', 'camp_lamp', 'pine_tree', 'boulder', 'pine_small'], 250, 4000, 120, seed=12, x_in=1.15, jitter=.4)
    r.add_kart('monster', 'Ana', -130, 760, .8)
    import boy as _b
    bitems = dict(_b.items_list(items_list()))
    r.add(bitems['box_0'], -60, 900, 1.0); r.add(bitems['box_1'], 90, 920, 1.0)
    art = r.render()
    bg = art.resize((350, 200), Image.NEAREST)
    bg.save(os.path.join(PUB, 'rally_poster_bg_boy.png'))
    me = kart_frames(dict((k, f) for k, _, f in KARTS)['rocket'], 1.0, [('drift_right', 1.4, 1)])[0]
    art.alpha_composite(compose(me, back_of_head(AVS['You'])), (98, 100 - 49))
    img = art.resize((350, 200), Image.NEAREST)
    img.save(os.path.join(DES, 'rally_poster_boy.png'))

if __name__ == '__main__':
    import sys
    which = sys.argv[1:] or ['sakura', 'rainbow', 'macaron', 'starry', 'select', 'lobby', 'results', 'poster']
    for w in which:
        globals().get('race_' + w, globals().get('screen_' + w, lambda: None))()
        print(w, 'ok')
