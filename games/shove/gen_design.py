"""Design canvas boards for the gift-pushing game ("Wrap It Up!"), on its own page of the V2 canvas.
Static screens (390 x 844) for solo play and the multiplayer flows, plus one wide board explaining how levels are built.
Board art comes from gen_art.py (uploaded to the canvas as blobs). Run: python games/shove/gen_design.py"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'design', 'v2', 'canvas', 'project')
LEVELS = json.load(open(os.path.join(HERE, 'levels.json'), encoding='utf-8'))

BLOB = {
    'tiles': '/_blob/2e760de506ee1907c23bfd2a7a6cef7a', 'play': '/_blob/f4af80ca519654858fc31217d85c7ebb',
    'done': '/_blob/b08903aee95f0769b7bef8fb1fb9b636', 'race': '/_blob/dce73bbd76f11629c262e75fcc886eea',
    'daily': '/_blob/40ec7927fb6e19287f016132231f99eb', 'poster': '/_blob/76f0088d0ee3b075acc67d9afc4e083f',
    'gardenP': '/_blob/0badec2e0768bffb634788933806f7a2',
}
INK, INK2, CREAM, PINK, PINKD, PINKL, LILAC, BG, MINT = '#5A3A57', '#765473', '#FFFBF6', '#F7B9CB', '#E98AA8', '#FCDCE6', '#CBB4EE', '#FCEFF3', '#C3E8D2'
R4 = f'0 -4px 0 0 {INK}, 0 4px 0 0 {INK}, -4px 0 0 0 {INK}, 4px 0 0 0 {INK}'
R2 = f'0 -2px 0 0 {INK}, 0 2px 0 0 {INK}, -2px 0 0 0 {INK}, 2px 0 0 0 {INK}'
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&amp;display=swap">'

def icon(rows, colours, size, extra=''):
    paths = {}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.': paths.setdefault(ch, []).append(f'M{x} {y}h1v1H{x}z')
    w, h = len(rows[0]), len(rows)
    body = ''.join(f'<path fill="{colours[k]}" d="{"".join(v)}"></path>' for k, v in paths.items())
    return f'<svg width="{size * w}" height="{size * h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" aria-hidden="true" style="display: block; flex: none;{extra}">{body}</svg>'
STAR = ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.']
BACK = ['...XX', '..XX.', '.XX..', 'XX...', '.XX..', '..XX.', '...XX']
UNDO = ['..X....', '.XX....', 'XXXXXX.', '.XX...X', '..X...X', '......X', '..XXXX.']
RESTART = ['..XXXX.', '.X....X', 'X......', 'X.....X', 'X....XX', '.X..XXX', '..XX...']
LOCK = ['..XXX..', '.X...X.', '.X...X.', 'XXXXXXX', 'XCCXCCX', 'XCCXCCX', 'XXXXXXX']
ARROW = ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '..XXX..', '..XXX..', '..XXX..']
GIFT = ['XXXXXXX', 'XPPXPPX', 'XXXXXXX', '.XCXCX.', '.XCXCX.', '.XXXXX.']
TROPHY = ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.']
ic = lambda rows, size=3, c=None, extra='': icon(rows, {'X': INK, 'P': PINKD, 'C': CREAM, 'Y': '#FFD86A', **(c or {})}, size, extra)
def star(on=True, s=3): return icon(STAR, {'1': '#F2C46B' if on else '#E2D2DF', '2': '#FFFFFF' if on else '#E2D2DF'}, s)
def stars(n, s=3, gap=4): return f'<span style="display: flex; gap: {gap}px;">{"".join(star(i < n, s) for i in range(3))}</span>'

def face(who, size, extra=''):
    return f'<div style="width: {size}px; height: {size}px; flex: none; overflow: hidden; background: {PINKL}; box-shadow: {R2};{extra}"><dc-import name="V2-Avatar" who="{who}" vb="6 3 22 22" w="{size}" h="{size}" hint-size="{size}px,{size}px"></dc-import></div>'
def btn(label, bg=CREAM, w=None, inner='', big=False):
    h = 52 if big else 44
    return f'<div style="{f"width: {w}px; " if w else ""}height: {h}px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 16px; box-sizing: border-box; background: {bg}; box-shadow: {R4}, 0 6px 0 0 {INK}; font-size: {20 if big else 17}px; font-weight: 700;">{inner}{label}</div>'
def card(inner, pad='14px', extra=''):
    return f'<div style="background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; padding: {pad}; box-sizing: border-box;{extra}">{inner}</div>'
def chip(text, bg=PINKL):
    return f'<span style="padding: 2px 8px; background: {bg}; box-shadow: {R2}; font-size: 13px; line-height: 18px; font-weight: 700;">{text}</span>'

STATUS = f'<div style="position: absolute; left: 0; top: 0; width: 390px; height: 44px; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; box-sizing: border-box; font-size: 14px; font-weight: 700;"><span>9:41</span><span style="display: flex; gap: 6px; align-items: center;"><span style="width: 18px; height: 10px; box-shadow: {R2};"></span><span style="width: 4px; height: 6px; background: {INK};"></span></span></div>'
HOME_BAR = f'<div style="position: absolute; left: 128px; bottom: 8px; width: 134px; height: 5px; background: {INK}; opacity: .7;"></div>'
def header(title, sub='', right=''):
    return f'''<div style="position: absolute; left: 0; top: 44px; width: 390px; height: 64px; display: flex; align-items: center; gap: 12px; padding: 0 20px; box-sizing: border-box;">
<div style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK};">{ic(BACK)}</div>
<div style="flex: 1 1 auto; display: flex; flex-direction: column;"><b style="font-size: 24px; line-height: 28px;">{title}</b>{f'<span style="font-size: 13px; line-height: 16px; font-weight: 600; color: {INK2};">{sub}</span>' if sub else ''}</div>{right}</div>'''

def board(fname, title, body, w=390, h=844, bg=BG):
    open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>body{{margin:0}} img{{image-rendering: pixelated;}}</style>
</helmet>
<div style="position: relative; width: {w}px; height: {h}px; overflow: hidden; background: {bg}; font-family: 'Pixelify Sans', sans-serif; color: {INK};">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''')

def tabbar(active='games'):
    items = [('heartbeat', 'Heartbeat'), ('chat', 'Chat'), ('games', 'Games')]
    cells = ''.join(f'<div style="flex: 1 1 0; height: 52px; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; background: {PINK if k == active else CREAM}; box-shadow: {R2};">{t}</div>' for k, t in items)
    return f'<div style="position: absolute; left: 20px; right: 20px; bottom: 30px; display: flex; gap: 8px;">{cells}</div>'

BOARDS = []   # (file, title, w, h)
def add(fname, title, body, w=390, h=844, bg=BG):
    board(fname, title, body, w, h, bg); BOARDS.append((fname, title, w, h))

NAME = 'Wrap It Up!'

# ---------- 01 · Games library with the new poster ----------
garden_card = f'''<div style="position: relative; width: 350px; height: 200px; overflow: hidden; box-shadow: {R4}, 0 6px 0 0 {INK};">
<img src="{BLOB['gardenP']}" alt="" style="position: absolute; left: 0; top: -250px; width: 390px;">
<span style="position: absolute; left: 14px; top: 8px; font-size: 30px; line-height: 34px; font-weight: 700; color: #FFFFFF; text-shadow: 2px 2px 0 {INK}, -2px 2px 0 {INK}, 2px -2px 0 {INK}, -2px -2px 0 {INK};">Gardenville</span></div>'''
def poster(w=350):
    return f'''<div style="position: relative; width: {w}px; height: 200px; overflow: hidden; box-shadow: {R4}, 0 6px 0 0 {INK};">
<img src="{BLOB['poster']}" alt="You pushing a gift box towards a heart in a pink gift shop" style="position: absolute; left: 0; top: 0; width: 350px; height: 200px;">
<span style="position: absolute; left: 14px; top: 8px; font-size: 30px; line-height: 34px; font-weight: 700; color: #FFFFFF; text-shadow: 2px 2px 0 {INK}, -2px 2px 0 {INK}, 2px -2px 0 {INK}, -2px -2px 0 {INK};">{NAME}</span>
<span style="position: absolute; left: 14px; top: 44px; font-size: 14px; line-height: 18px; font-weight: 700; color: {INK};">Push every gift onto a heart</span>
<span style="position: absolute; right: 10px; top: 10px;">{chip('NEW', '#FFD86A')}</span></div>'''
add('SH-01-Games.dc.html', 'Wrap It Up · 01 · Games library', f'''{STATUS}
<div style="position: absolute; left: 20px; top: 52px; font-size: 26px; line-height: 32px; font-weight: 700;">Games</div>
<div style="position: absolute; left: 20px; top: 108px; display: flex; flex-direction: column; gap: 22px;">
{poster()}
{garden_card}
<div style="width: 350px; height: 64px; display: flex; align-items: center; justify-content: center; background: {PINKL}; box-shadow: {R2}; font-size: 15px; font-weight: 700; color: {INK2};">More games coming soon</div>
</div>
{tabbar()}{HOME_BAR}''')

# ---------- 02 · game home: solo levels ----------
def level_btn(i, st, locked=False, current=False):
    if locked:
        return f'<div style="width: 56px; height: 66px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background: #EFE3EA; box-shadow: {R2};">{ic(LOCK, 3, {"C": "#EFE3EA"})}</div>'
    return f'''<div style="width: 56px; height: 66px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background: {PINK if current else CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK};">
<b style="font-size: 22px; line-height: 24px;">{i}</b>{stars(st, 2, 1)}</div>'''
progress = [3, 3, 2, 3, 1, 0]
grid = ''.join(level_btn(i + 1, progress[i] if i < 5 else 0, locked=i > 5, current=i == 5) for i in range(10))
worlds = [('Bakery', 'Cupcake boxes, oven corners', '#FFE6A1'), ('Flower shop', 'Pots that only slide one way', MINT),
          ('Toy room', 'Two of you · co-op puzzles', '#C7E3F7'), ('Moon garden', 'Glowing gifts at night', LILAC)]
world_rows = ''.join(f'''<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: {bg}; box-shadow: {R2};">
{ic(LOCK, 3, {"C": bg})}<div style="flex: 1 1 auto; display: flex; flex-direction: column;"><b style="font-size: 16px; line-height: 20px;">World {n + 2} · {t}</b><span style="font-size: 13px; line-height: 16px; font-weight: 600; color: {INK2};">{d}</span></div>
<span style="font-size: 13px; font-weight: 700;">{(n + 1) * 20} {icon(STAR, {"1": "#F2C46B", "2": "#FFFFFF"}, 2, " display: inline-block;")}</span></div>''' for n, (t, d, bg) in enumerate(worlds))
seg = lambda a: f'''<div style="display: flex; gap: 8px;">{"".join(f'<div style="flex: 1 1 0; height: 44px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 700; background: {PINK if k == a else CREAM}; box-shadow: {R4};">{t}</div>' for k, t in (("solo", "Solo"), ("friends", "With friends")))}</div>'''
add('SH-02-Levels.dc.html', 'Wrap It Up · 02 · Solo · pick a level', f'''{STATUS}{header(NAME, '15 of 150 stars', f'<span style="display: flex; align-items: center; gap: 6px; font-size: 16px; font-weight: 700;">{star(True, 3)}15</span>')}
<div style="position: absolute; left: 20px; top: 124px; width: 350px; display: flex; flex-direction: column; gap: 18px;">
{seg('solo')}
{card(f"""<div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px;"><b style="font-size: 20px; line-height: 24px;">World 1 · Gift shop</b><span style="font-size: 13px; font-weight: 700; color: {INK2};">5 / 10</span></div>
<div style="display: grid; grid-template-columns: repeat(5, 56px); justify-content: space-between; row-gap: 16px;">{grid}</div>
<div style="margin-top: 14px; font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">Finish a level to open the next. Stars come from how few moves you use.</div>""")}
<div style="display: flex; flex-direction: column; gap: 10px;">{world_rows}</div>
</div>{HOME_BAR}''')

# ---------- 03 · playing ----------
def dpad():
    a = lambda rot, label: f'<div aria-label="{label}" style="width: 60px; height: 52px; display: flex; align-items: center; justify-content: center; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK};">{ic(ARROW, 3, None, f" transform: rotate({rot}deg);")}</div>'
    return f'''<div style="display: grid; grid-template-columns: 60px 60px 60px; grid-template-rows: 52px 52px; gap: 10px 8px;">
<span></span>{a(0, 'Up')}<span></span>{a(-90, 'Left')}{a(180, 'Down')}{a(90, 'Right')}</div>'''
def side_btn(label, rows):
    return f'<div style="width: 76px; display: flex; flex-direction: column; align-items: center; gap: 6px;"><div style="width: 60px; height: 52px; display: flex; align-items: center; justify-content: center; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK};">{ic(rows)}</div><span style="font-size: 13px; font-weight: 700;">{label}</span></div>'
stat = lambda k, v: f'<div style="flex: 1 1 0; display: flex; flex-direction: column; align-items: center; padding: 6px 0; background: {CREAM}; box-shadow: {R2};"><span style="font-size: 12px; line-height: 14px; font-weight: 700; color: {INK2};">{k}</span><b style="font-size: 20px; line-height: 24px;">{v}</b></div>'
play_body = lambda img, moves, gifts, extra='': f'''{STATUS}{header('1-8 · Ribbon hall', 'World 1 · Gift shop')}
<div style="position: absolute; left: 20px; top: 116px; width: 350px; display: flex; gap: 8px;">{stat('MOVES', moves)}{stat('3 STARS AT', '34')}{stat('WRAPPED', gifts)}</div>
<div style="position: absolute; left: 19px; top: 184px; width: 352px; height: 408px; background: transparent;"><img src="{img}" alt="The puzzle board" style="display: block; width: 352px; height: 408px;"></div>
<div style="position: absolute; left: 20px; top: 618px; width: 350px; display: flex; align-items: flex-end; justify-content: space-between;">{side_btn('Undo', UNDO)}{dpad()}{side_btn('Restart', RESTART)}</div>
{extra}{HOME_BAR}'''
add('SH-03-Play.dc.html', 'Wrap It Up · 03 · Playing a level', play_body(BLOB['play'], '14', '3 / 7',
    f'<div style="position: absolute; left: 0; right: 0; top: 750px; text-align: center; font-size: 13px; font-weight: 700; color: {INK2};">Swipe on the board or tap the arrows</div>'))

# ---------- 04 · level complete ----------
done_sheet = f'''<div style="position: absolute; inset: 0; background: rgba(90,58,87,.45);"></div>
<div style="position: absolute; left: 20px; top: 250px; width: 350px; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 22px 20px; box-sizing: border-box; background: {CREAM}; box-shadow: {R4}, 0 8px 0 0 {INK};">
<b style="font-size: 32px; line-height: 36px;">All wrapped!</b>
{stars(3, 7, 10)}
<span style="font-size: 16px; line-height: 20px; font-weight: 700; color: {INK2};">34 moves · 3 stars at 34 · new best</span>
<div style="width: 100%; display: flex; flex-direction: column; gap: 14px; margin-top: 6px;">
{btn('Next level', PINK, big=True)}
<div style="display: flex; gap: 12px;">{btn('Replay', CREAM, 145)}{btn('Challenge', '#FFE6A1', 145, ic(GIFT))}</div>
</div>
<span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2}; text-align: center;">Challenge sends this level to a friend in Chat: "Beat my 34 moves"</span>
</div>'''
add('SH-04-Wrapped.dc.html', 'Wrap It Up · 04 · Level complete (stars)', play_body(BLOB['done'], '34', '7 / 7', done_sheet))

# ---------- 05 · with friends hub ----------
rank = lambda n, who, name, val, me=False: f'<div style="display: flex; align-items: center; gap: 10px; padding: 6px 8px; background: {PINKL if me else "transparent"};"><b style="width: 16px; font-size: 16px;">{n}</b>{face(who, 30)}<span style="flex: 1 1 auto; font-size: 15px; font-weight: 700;">{name}</span><span style="font-size: 14px; font-weight: 700; color: {INK2};">{val}</span></div>'
daily = card(f'''<div style="display: flex; gap: 12px;">
<div style="width: 112px; height: 116px; flex: none; overflow: hidden; background: {PINKL}; box-shadow: {R2}; display: flex; align-items: center; justify-content: center;"><img src="{BLOB['daily']}" alt="Today's puzzle" style="width: 108px; image-rendering: auto;"></div>
<div style="display: flex; flex-direction: column; gap: 6px;"><b style="font-size: 20px; line-height: 24px;">Daily gift</b>
<span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">One new puzzle a day, the same for the whole circle. Fewest moves wins. New one at midnight.</span>
{btn('Play today', PINK)}</div></div>
<div style="margin-top: 12px; display: flex; flex-direction: column;">{rank(1, 'Ana', 'Pavithra', '25 moves')}{rank(2, 'Cleo', 'Cleo', '29 moves')}{rank(3, 'Mira', 'You', 'not yet', True)}</div>''')
race = card(f'''<div style="display: flex; align-items: center; gap: 12px;"><div style="display: flex; flex-direction: column; gap: 4px; flex: 1 1 auto;"><b style="font-size: 20px; line-height: 24px;">Live race</b>
<span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">2 to 4 of you, the same puzzle at the same time. First to wrap every gift wins.</span></div></div>
<div style="display: flex; align-items: center; gap: 10px; margin-top: 12px;"><span style="display: flex; gap: 6px;">{face('Ana', 30)}{face('Bea', 30)}</span><span style="flex: 1 1 auto; font-size: 13px; font-weight: 700; color: {INK2};">2 friends online</span>{btn('Start a race', '#FFE6A1')}</div>''')
chal = card(f'''<b style="font-size: 18px; line-height: 22px;">Challenges for you</b>
<div style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">{face('Ana', 36)}<div style="flex: 1 1 auto; display: flex; flex-direction: column;"><b style="font-size: 15px; line-height: 19px;">Pavithra: beat my 16 moves</b><span style="font-size: 13px; font-weight: 600; color: {INK2};">1-6 · Tidy row</span></div>{btn('Play', PINK)}</div>''')
add('SH-05-Friends.dc.html', 'Wrap It Up · 05 · With friends (daily, race, challenges)', f'''{STATUS}{header(NAME, 'Play with your circle')}
<div style="position: absolute; left: 20px; top: 124px; width: 350px; display: flex; flex-direction: column; gap: 22px;">{seg('friends')}{daily}{race}{chal}</div>{HOME_BAR}''')

# ---------- 06 · race lobby ----------
racer = lambda who, name, state, ok: f'''<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: {CREAM}; box-shadow: {R4};">{face(who, 44)}<b style="flex: 1 1 auto; font-size: 17px;">{name}</b>{chip(state, MINT if ok else '#EFE3EA')}</div>'''
add('SH-06-RaceLobby.dc.html', 'Wrap It Up · 06 · Race lobby', f'''{STATUS}{header('Live race', 'Waiting for friends')}
<div style="position: absolute; left: 20px; top: 124px; width: 350px; display: flex; flex-direction: column; gap: 14px;">
{card(f"""<div style="display: flex; gap: 12px; align-items: center;"><div style="width: 72px; height: 72px; overflow: hidden; background: {PINKL}; box-shadow: {R2}; display: flex; align-items: center; justify-content: center;"><img src="{BLOB['race']}" alt="" style="width: 70px; image-rendering: auto;"></div>
<div style="display: flex; flex-direction: column; gap: 4px; flex: 1 1 auto;"><b style="font-size: 18px; line-height: 22px;">1-6 · Tidy row</b><span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">The host picks a level everyone has opened, or Surprise me</span></div>
<span style="font-size: 13px; font-weight: 700; text-decoration: underline;">Change</span></div>""")}
<b style="font-size: 17px; margin-top: 6px;">Racers (3 of 4)</b>
{racer('Mira', 'You (host)', 'Ready', True)}{racer('Ana', 'Pavithra', 'Ready', True)}{racer('Bea', 'Bea', 'Invited…', False)}
<div style="display: flex; align-items: center; justify-content: center; height: 56px; box-shadow: {R2}; font-size: 16px; font-weight: 700; color: {INK2};">+ Invite from your circle</div>
<span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">Invites arrive as a card in the group chat. You can start as soon as 2 racers are ready.</span>
</div>
<div style="position: absolute; left: 20px; bottom: 44px; width: 350px;">{btn('Start race', PINK, big=True)}</div>{HOME_BAR}''')

# ---------- 07 · racing ----------
bar = lambda who, name, wrapped, total, moves, me=False: f'''<div style="display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: {PINKL if me else CREAM}; box-shadow: {R2};">{face(who, 28)}<b style="width: 64px; font-size: 14px;">{name}</b>
<div style="flex: 1 1 auto; height: 12px; background: #EFE3EA; box-shadow: {R2};"><div style="width: {100 * wrapped // total}%; height: 100%; background: {PINKD};"></div></div>
<span style="width: 70px; text-align: right; font-size: 13px; font-weight: 700;">{wrapped}/{total} · {moves}</span></div>'''
add('SH-07-Racing.dc.html', 'Wrap It Up · 07 · Racing (live progress)', f'''{STATUS}
<div style="position: absolute; left: 20px; top: 50px; width: 350px; display: flex; justify-content: space-between; align-items: center;"><b style="font-size: 22px;">Race · Tidy row</b>{chip('0:42', '#FFE6A1')}</div>
<div style="position: absolute; left: 20px; top: 92px; width: 350px; display: flex; flex-direction: column; gap: 8px;">
{bar('Ana', 'Pavithra', 2, 3, 11)}{bar('Mira', 'You', 1, 3, 7, True)}{bar('Bea', 'Bea', 0, 3, 3)}</div>
<div style="position: absolute; left: 19px; top: 236px;"><img src="{BLOB['race']}" alt="Your board" style="display: block; width: 352px; height: 276px;"></div>
<div style="position: absolute; left: 50px; top: 528px; width: 290px; padding: 8px 10px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; background: {CREAM}; box-shadow: {R2}; font-size: 13px; font-weight: 700;">{face('Ana', 24)}Pavithra wrapped a gift!</div>
<div style="position: absolute; left: 20px; top: 618px; width: 350px; display: flex; align-items: flex-end; justify-content: space-between;">{side_btn('Undo', UNDO)}{dpad()}{side_btn('Restart', RESTART)}</div>
{HOME_BAR}''')

# ---------- 08 · race results ----------
def podium(who, name, place, h, val, bg):
    return f'''<div style="width: 104px; display: flex; flex-direction: column; align-items: center; gap: 6px;">{face(who, 56)}<b style="font-size: 15px;">{name}</b><span style="font-size: 12px; font-weight: 700; color: {INK2};">{val}</span>
<div style="width: 104px; height: {h}px; display: flex; align-items: flex-start; justify-content: center; padding-top: 8px; box-sizing: border-box; background: {bg}; box-shadow: {R4}; font-size: 28px; font-weight: 700;">{place}</div></div>'''
add('SH-08-RaceResults.dc.html', 'Wrap It Up · 08 · Race results', f'''{STATUS}{header('Race over!', 'Tidy row · 3 racers')}
<div style="position: absolute; left: 20px; top: 140px; width: 350px; display: flex; justify-content: center; align-items: center; gap: 10px;">{ic(TROPHY, 6)}<b style="font-size: 26px;">Pavithra wins!</b></div>
<div style="position: absolute; left: 20px; top: 210px; width: 350px; height: 330px; display: flex; align-items: flex-end; justify-content: space-between;">
{podium('Mira', 'You', '2', 110, '18 moves · 1:12', PINKL)}{podium('Ana', 'Pavithra', '1', 160, '16 moves · 0:58', '#FFE6A1')}{podium('Bea', 'Bea', '3', 70, 'still wrapping', '#EFE3EA')}</div>
<div style="position: absolute; left: 20px; top: 570px; width: 350px; font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2}; text-align: center;">Placing is who finishes first. Moves are shown for bragging, and the result is posted in the group chat.</div>
<div style="position: absolute; left: 20px; bottom: 44px; width: 350px; display: flex; flex-direction: column; gap: 16px;">{btn('Rematch', PINK, big=True)}{btn('Back to the game', CREAM)}</div>{HOME_BAR}''')

# ---------- 09 · the game in the group chat ----------
def bubble(who, name, inner, me=False):
    return f'''<div style="display: flex; gap: 8px; align-items: flex-end; {'flex-direction: row-reverse;' if me else ''}">{'' if me else face(who, 32)}
<div style="max-width: 270px; display: flex; flex-direction: column; gap: 4px;">{'' if me else f'<span style="font-size: 12px; font-weight: 700; color: {INK2};">{name}</span>'}{inner}</div></div>'''
game_card = lambda title, sub, action, bg: f'''<div style="width: 260px; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK};">
<div style="height: 70px; overflow: hidden; background: {PINKL};"><img src="{BLOB['poster']}" alt="" style="width: 260px; margin-top: -40px;"></div>
<div style="padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;"><b style="font-size: 16px; line-height: 20px;">{title}</b><span style="font-size: 13px; line-height: 17px; font-weight: 600; color: {INK2};">{sub}</span>{btn(action, bg)}</div></div>'''
text = lambda t, me=False: f'<div style="padding: 8px 12px; background: {PINK if me else CREAM}; box-shadow: {R2}; font-size: 15px; line-height: 19px; font-weight: 600;">{t}</div>'
add('SH-09-ChatCards.dc.html', 'Wrap It Up · 09 · Invites and challenges in Chat', f'''{STATUS}{header('Circle chat', '5 friends')}
<div style="position: absolute; left: 16px; top: 120px; width: 358px; display: flex; flex-direction: column; gap: 16px;">
{bubble('Ana', 'Pavithra', game_card('Race me! · Tidy row', '2 of 4 racers ready', 'Join race', PINK))}
{bubble('Mira', 'You', game_card('Beat my 34 moves', '1-8 · Ribbon hall · 3 stars', 'Try it', '#FFE6A1'), True)}
{bubble('Cleo', 'Cleo', text('Daily gift done in 29 moves ✨ (Locket posts this for you)'))}
</div>
<div style="position: absolute; left: 16px; bottom: 40px; width: 358px; height: 48px; display: flex; align-items: center; padding: 0 14px; box-sizing: border-box; background: {CREAM}; box-shadow: {R4}; font-size: 15px; font-weight: 600; color: {INK2};">Say something…</div>{HOME_BAR}''')

# ---------- 10 · how levels are built (wide spec board) ----------
TEACH = ['Push a gift onto a heart', 'Turning a corner: get behind the gift', 'Two gifts, two hearts', 'You can push, never pull',
         'Walk round to push from the other side', 'Order matters: fill the far heart first', 'Corners are traps: a gift there is stuck',
         'Long hall: plan the whole route', 'Clear a path before you push', 'The big tidy-up: everything at once']
rows = ''.join(f'''<tr><td style="padding: 5px 8px;"><b>1-{i + 1}</b></td><td style="padding: 5px 8px;">{lv["name"]}</td><td style="padding: 5px 8px;">{max(len(r) for r in lv["rows"])}×{len(lv["rows"])}</td>
<td style="padding: 5px 8px;">{sum(r.count("$") + r.count("*") for r in lv["rows"])}</td><td style="padding: 5px 8px;"><b>{lv["par"]}</b></td><td style="padding: 5px 8px;">{lv["pushes"]}</td><td style="padding: 5px 8px;">{TEACH[i]}</td></tr>''' for i, lv in enumerate(LEVELS))
tile_names = ['Floor', 'Floor', 'Heart spot', 'Wall', 'Wall (front)', 'Mint gift', 'Butter gift', 'Sky gift', 'Peach gift', 'Wrapped', 'Wrapped', 'Wrapped', 'Wrapped']
spec = f'''<div style="padding: 28px 32px; display: flex; flex-direction: column; gap: 18px;">
<div><h1 style="margin: 0; font-size: 30px; line-height: 36px;">{NAME} · how it works</h1>
<p style="margin: 4px 0 0; font-size: 15px; line-height: 20px; font-weight: 500; color: {INK2};">A girly Shove It (Sokoban): walk round a little gift shop and push every gift box onto a heart. You can only push, never pull, and only one gift at a time.</p></div>
<div>{card(f"""<img src="{BLOB['tiles']}" alt="The tile set" style="display: block; width: 676px; height: 52px; image-rendering: pixelated;">
<div style="display: grid; grid-template-columns: repeat(13, 52px); margin-top: 6px; font-size: 11px; line-height: 13px; font-weight: 700; color: {INK2}; text-align: center;">{"".join(f"<span>{t}</span>" for t in tile_names)}</div>""", '12px')}</div>
<div style="display: flex; gap: 18px;">
{card(f"""<b style="font-size: 18px;">Rules</b><ul style="margin: 8px 0 0; padding-left: 18px; font-size: 14px; line-height: 20px; font-weight: 600;">
<li>Swipe or tap an arrow to step one cell</li><li>Walk into a gift to push it, if the cell behind it is free</li><li>Undo as many times as you like; Restart starts over</li><li>Every gift on a heart = level done</li></ul>""", '14px', ' flex: 1 1 0;')}
{card(f"""<b style="font-size: 18px;">Stars</b><ul style="margin: 8px 0 0; padding-left: 18px; font-size: 14px; line-height: 20px; font-weight: 600;">
<li style=\"display: flex; gap: 6px; align-items: center;\">{stars(1, 2, 2)} solve it</li><li style=\"display: flex; gap: 6px; align-items: center;\">{stars(2, 2, 2)} within par + 50%</li><li style=\"display: flex; gap: 6px; align-items: center;\">{stars(3, 2, 2)} in par moves (the solver's best)</li><li>Undone moves don't count</li></ul>""", '14px', ' flex: 1 1 0;')}
</div>
{card(f"""<b style="font-size: 18px;">World 1 · Gift shop: each level teaches one idea (all checked by the solver)</b>
<table style="margin-top: 8px; border-collapse: collapse; font-size: 13px; line-height: 16px; font-weight: 600;"><tr style="background: {PINKL}; text-align: left;"><th style="padding: 5px 8px;">#</th><th style="padding: 5px 8px;">Name</th><th style="padding: 5px 8px;">Size</th><th style="padding: 5px 8px;">Gifts</th><th style="padding: 5px 8px;">Par</th><th style="padding: 5px 8px;">Pushes</th><th style="padding: 5px 8px;">What it teaches</th></tr>{rows}</table>""", '14px')}
{card(f"""<b style="font-size: 18px;">How we build a level</b><ol style="margin: 8px 0 0; padding-left: 20px; font-size: 14px; line-height: 20px; font-weight: 600;">
<li>Pick the one new idea it teaches (see the table) and draw it small: at most 8 wide and 9 tall so it fits a phone held upright</li>
<li>Write it in the standard Sokoban text format in levels.txt</li>
<li>The solver (solve.py) proves it can be solved and finds the fewest moves; that becomes par for 3 stars</li>
<li>Difficulty climbs by gifts, pushes and how much you must plan ahead; every 10th level is a "tidy-up" mixing the world's ideas</li>
<li>Daily gifts are drawn from a separate pool so solo progress isn't spoiled</li></ol>""", '14px')}
</div>'''
add('SH-10-HowItWorks.dc.html', 'Wrap It Up · 10 · Rules, stars and how levels are built', spec, 844, 1100)

json.dump(BOARDS, open(os.path.join(HERE, 'boards.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('boards', len(BOARDS))
