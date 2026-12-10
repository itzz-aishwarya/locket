"""Design canvas page for the two arcade games (decision 79): Petal Dash (a sideways platformer) and Sweet Rally (a kart
race). Each mockup was drawn by games/dash/gen_dash_mocks.py and games/rally/gen_rally_mocks.py and uploaded to the
canvas as a blob; this writes one board per mockup and adds them to canvas.json on their own page.
Run: python design/v2/gen_arcade_boards.py"""
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'canvas', 'project')
ASSETS = os.path.join(HERE, 'assets')
BLOB = {
    'dash_mock_play_candy': '3e2e600f59a1b6c19a4550a1c8f49e7c', 'dash_mock_play_berry': '23ecc6401ef88027c1841700f02e4c83',
    'dash_mock_play_moon': '1767659579f95e929c78942b477c8bd8', 'dash_mock_map': '7d3a0d89b254c381d3042eb885da9aae',
    'dash_mock_boss': 'dbd9f1e81f073de06b2d40aa6dc10287', 'dash_mock_clear': '167dca0ed0045f20626b79874c817957',
    'dash_poster': 'a1aebaada8fdcdd1edf577b44038b8bc', 'dash_hero_ref': 'fe4524b5260fa64cf6973d9df79bc16a',
    'dash_sheet_tiles': '0783ad50b554384d138fef3b6d8b78ca',
    'rally_mock_race_sakura': '02d2b3447050135402fedcb1b8abdc43', 'rally_mock_race_rainbow': '6bf8a6ef2628055f309079e96b67c702',
    'rally_mock_race_macaron': '312e73bae16e8df328a1a81408364b47', 'rally_mock_race_starry': '43aca99f4f7a6679e4ccfdce811a1109',
    'rally_mock_select': 'c587c01110d0cb3759e4d3315d327ea0', 'rally_mock_lobby': '1aa9e70f7394241b398e69b50ad3b43a',
    'rally_mock_results': '644e28d690f2af95c548bc22daddeca7', 'rally_poster': '9a3f6cf63f4efecb58ef04669cd80d26',
    'rally_sheet_karts': '8abf6749f4113138df994ea42f3e552b',
}
# (file stem, board title) in reading order, one row per game
ROWS = [
    [('dash_mock_play_candy', 'Petal Dash · 01 · Candy Clouds (play)'), ('dash_mock_play_berry', 'Petal Dash · 02 · Strawberry Fields'),
     ('dash_mock_play_moon', 'Petal Dash · 03 · Moonlit Garden')],
    [('dash_mock_map', 'Petal Dash · 04 · World map'), ('dash_mock_boss', 'Petal Dash · 05 · Boss: the cranky storm cloud'),
     ('dash_mock_clear', 'Petal Dash · 06 · Level clear')],
    [('dash_poster', 'Petal Dash · Games card poster'), ('dash_hero_ref', 'Petal Dash · your avatar: run, jump, fall, float'),
     ('dash_sheet_tiles', 'Petal Dash · tiles for the 4 worlds')],
    [('rally_mock_race_sakura', 'Sweet Rally · 01 · Sakura Boulevard'), ('rally_mock_race_rainbow', 'Sweet Rally · 02 · Rainbow Bridge'),
     ('rally_mock_race_macaron', 'Sweet Rally · 03 · Macaron Coast'), ('rally_mock_race_starry', 'Sweet Rally · 04 · Starry Skyway')],
    [('rally_mock_select', 'Sweet Rally · 05 · Kart & track'), ('rally_mock_lobby', 'Sweet Rally · 06 · Live race lobby'),
     ('rally_mock_results', 'Sweet Rally · 07 · Results'), ('rally_poster', 'Sweet Rally · Games card poster'),
     ('rally_sheet_karts', 'Sweet Rally · the 4 karts')],
]

def board(stem, title, w, h):
    open(os.path.join(OUT, f'AR-{stem}.dc.html'), 'w', encoding='utf-8').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>body{{margin:0}}</style>
</helmet>
<img src="/_blob/{BLOB[stem]}" alt="{title}" style="display: block; width: {w}px; height: {h}px; image-rendering: pixelated;">
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''')

if __name__ == '__main__':
    p = os.path.join(OUT, 'canvas.json')
    c = json.load(open(p, encoding='utf-8'))
    if not any(pg['id'] == 'arcade' for pg in c['pages']): c['pages'].append({'id': 'arcade', 'name': 'Petal Dash & Sweet Rally'})
    y = 0
    for row in ROWS:
        x, tallest = 0, 0
        for stem, title in row:
            w, h = Image.open(os.path.join(ASSETS, stem + '.png')).size
            if w > 900: w, h = 900, round(h * 900 / w)   # big sheets shown at a readable size
            board(stem, title, w, h)
            f = f'AR-{stem}.dc.html'
            c['boards'][f] = {'x': x, 'y': y, 'w': w, 'h': h, 'title': title, 'radius': 16, 'page': 'arcade'}
            if f not in c['order']: c['order'].append(f)
            x += w + 80; tallest = max(tallest, h)
        y += tallest + 120
    json.dump(c, open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('boards', sum(len(r) for r in ROWS))
