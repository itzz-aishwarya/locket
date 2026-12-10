"""Locket V2 design canvas screens (decisions 61-67): a portrait hideout app with Heartbeat · Chat · Games.

Writes the artboards for the design canvas into design/v2/canvas/project/:
  V2-Avatar.dc.html  the avatar as a component (real app art, rendered from src/avatar into avatars.json / variants.json)
  V2.dc.html         the interactive prototype (tabs, posting a polaroid, reactions, chats, the avatar editor, the garden)
  V2-NN-*.dc.html    one artboard per screen, each opening the prototype at its own state
Run: python design/v2/gen_v2.py
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'canvas', 'project')
os.makedirs(OUT, exist_ok=True)

# Uploaded to the canvas (design/v2/assets): pixel photos for the sample polaroids, the garden, the locket icon.
BLOB = {
    'sunset': '/_blob/81df6eb30e28e32a78ddd429fa7b45a2',
    'latte': '/_blob/cff93d657a812ef4023101254e40b222',
    'kitty': '/_blob/2ca257481984e7545b094c78e9b3c7a9',
    'cake': '/_blob/1d798251934f69e61b7cdb3a7db57357',
    'night': '/_blob/03875f44ae47da970cde8fe87139ad32',
    'garden': '/_blob/eda6ed9147b618ee3150b7c5c0a26688',
    'gardenP': '/_blob/0badec2e0768bffb634788933806f7a2',   # the garden re-arranged for portrait (gen_garden_portrait.py)
    'locket': '/_blob/55cb8899ee7cd8c6094d764c9ab8c415',
}

INK, INK2, CREAM, PINK, PINKD, PINKL, LILAC, BG = '#5A3A57', '#765473', '#FFFBF6', '#F7B9CB', '#E98AA8', '#FCDCE6', '#CBB4EE', '#FCEFF3'
R4 = f'0 -4px 0 0 {INK}, 0 4px 0 0 {INK}, -4px 0 0 0 {INK}, 4px 0 0 0 {INK}'
R2 = f'0 -2px 0 0 {INK}, 0 2px 0 0 {INK}, -2px 0 0 0 {INK}, 2px 0 0 0 {INK}'
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&amp;display=swap">'


# ---------- pixel icons: one path per colour on a 1-px grid ----------
def icon(rows, colours, size, extra=''):
    paths = {}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                paths.setdefault(ch, []).append(f'M{x} {y}h1v1H{x}z')
    w, h = len(rows[0]), len(rows)
    body = ''.join(f'<path fill="{colours[k]}" d="{"".join(v)}"></path>' for k, v in paths.items())
    return f'<svg width="{size * w}" height="{size * h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" aria-hidden="true" style="display: block; flex: none;{extra}">{body}</svg>'

HEART = ['.XX.XX.', 'XPPXPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...']
CHAT = ['XXXXXXXX', 'XCCCCCCX', 'XCXCXCCX', 'XCCCCCCX', 'XXXXXXXX', '.XX.....', '.X......']
GAME = ['.XXXXXXXX.', 'XCCCCCCCCX', 'XCXCCCCPCX', 'XXXXCCPCPX', 'XCXCCCCPCX', 'XCCCXXCCCX', '.XXX..XXX.']
CAMERA = ['...XXX...', 'XXXXXXXXX', 'XCCCCCCCX', 'XCCXXXCCX', 'XCXPPPXCX', 'XCCXXXCCX', 'XCCCCCCCX', 'XXXXXXXXX']
PLUS = ['..X..', '..X..', 'XXXXX', '..X..', '..X..']
SEND = ['X......', 'XXX....', 'XXXXX..', 'XXXXXXX', 'XXXXX..', 'XXX....', 'X......']
BACK = ['...XX', '..XX.', '.XX..', 'XX...', '.XX..', '..XX.', '...XX']
PEN = ['.....PX', '....PPX', '...PP..', '..PP...', '.PP....', 'XP.....', 'XX.....']
IMAGE = ['XXXXXXXXX', 'XCCCCCCCX', 'XCCCCPPCX', 'XCXCCPPCX', 'XXXXCCCCX', 'XXXXXXCCX', 'XXXXXXXXX']
LOCK = ['..XXX..', '.X...X.', '.X...X.', 'XXXXXXX', 'XCCXCCX', 'XCCXCCX', 'XXXXXXX']
ROTATE = ['..XXXX.', '.X....X', 'X......', 'X.....X', 'X....XX', '.X..XXX', '..XX...']
CROSS = ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X']
GIFT = ['XXXXXXX', 'XPPXPPX', 'XXXXXXX', '.XCXCX.', '.XCXCX.', '.XXXXX.']
BASKET = ['..XXX..', '.X...X.', 'XXXXXXX', 'XWWWWWX', 'XWXWXWX', '.XWWWX.', '..XXX..']
DROP = ['...X...', '..XBX..', '.XBBBX.', 'XBCBBBX', 'XBBBBBX', '.XBBBX.', '..XXX..']
TROPHY = ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.']
COIN = ['..XXX..', '.XYYYX.', 'XYYXYYX', 'XYYXYYX', 'XYYXYYX', '.XYYYX.', '..XXX..']
ic = lambda rows, size=4, c=None, extra='': icon(rows, {'X': INK, 'P': PINKD, 'C': CREAM, 'W': '#E9B87A', 'B': '#8FC8EE', 'Y': '#FFD86A', **(c or {})}, size, extra)

REACT = {  # same reactions as the V1 group chat
    'heart': (['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...', '.......'], ['#E98AA8', '#FFFFFF', '#E98AA8']),
    'star': (['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], ['#F2C46B', '#FFFFFF', '#F2C46B']),
    'laugh': (['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], ['#FFD86A', INK, '#E98AA8']),
    'flower': (['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], ['#F49AB8', '#FFD86A', '#8ED07A']),
}
react_icon = lambda k, s=2: icon(REACT[k][0], {'1': REACT[k][1][0], '2': REACT[k][1][1], '3': REACT[k][1][2]}, s)


# ---------- the avatar component ----------
def paths_of(svg_inner):
    return [{'f': f, 'd': d} for f, d in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', svg_inner)]

avatars = json.loads(json.load(open(os.path.join(HERE, 'avatars.json'), encoding='utf-8')))
variants = json.loads(json.load(open(os.path.join(HERE, 'variants.json'), encoding='utf-8')))
DATA = {k: paths_of(v) for k, v in {**avatars, **variants}.items()}
DATA['Mira'] = DATA.pop('You')
SLOTS = max(len(v) for v in DATA.values())

avatar_dc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Avatar</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>body{{margin:0}}</style>
</helmet>
<svg width="{{{{w}}}}" height="{{{{h}}}}" viewBox="{{{{vb}}}}" shape-rendering="crispEdges" aria-hidden="true" style="display: block;">
{chr(10).join(f'<path fill="{{{{p{i}.f}}}}" d="{{{{p{i}.d}}}}"></path>' for i in range(SLOTS))}
</svg>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"who":{{"editor":"enum","options":["Mira","Ana","Bea","Cleo","Dani","Esha"],"default":"Mira"}},"vb":{{"editor":null,"default":"0 0 34 50"}},"w":{{"editor":null,"default":102}},"h":{{"editor":null,"default":150}},"$preview":{{"width":102,"height":150}}}}'>
var AVATARS = {json.dumps(DATA, separators=(',', ':'))};
class Component extends DCLogic {{
  renderVals() {{
    var list = AVATARS[this.props.who] || AVATARS.Mira, out = {{ w: this.props.w ?? 102, h: this.props.h ?? 150, vb: this.props.vb ?? '0 0 34 50' }};
    for (var i = 0; i < {SLOTS}; i++) out['p' + i] = list[i] || {{ f: 'none', d: '' }};
    return out;
  }}
}}
</script>
</body>
</html>
'''
open(os.path.join(OUT, 'V2-Avatar.dc.html'), 'w', encoding='utf-8').write(avatar_dc)

FACE = '6 3 22 22'   # head-and-shoulders crop used for profile pictures
def face(who_hole, size, extra_style=''):
    return f'<div style="width: {size}px; height: {size}px; flex: none; overflow: hidden; background: {PINKL}; box-shadow: {R2};{extra_style}"><dc-import name="V2-Avatar" who="{who_hole}" vb="{FACE}" w="{size}" h="{size}" hint-size="{size}px,{size}px"></dc-import></div>'


# ---------- the prototype ----------
COL = {
    'skin': ['#FFF0E6', '#FDE3D0', '#F7D3B8', '#EDBE9C', '#E0A781', '#CF9068', '#B97A52', '#9E6442', '#835036', '#6A3F2B', '#523022', '#3D241A'],
    'hair': ['#2E2226', '#5C3B2E', '#8A5A44', '#E0875A', '#F2D08A', '#FFC9A8', '#F7B9CB', '#E98AA8', '#DCCBF2', '#C3E8D2', '#C7E3F7', '#FFF0D6'],
    'eyes': ['#6B4632', '#3E2A22', '#9A7B3E', '#5E9C6A', '#5C86C4', '#7D8592', '#8E6CC4', '#D9799B', '#2E2226', '#C98A2E', '#3E9A9A', '#B85C7A'],
    'outfit': ['#F7B9CB', '#E98AA8', '#FFC9A8', '#FFE6A1', '#C3E8D2', '#A9CBA0', '#C7E3F7', '#7FA3D1', '#DCCBF2', '#B9A0E0', '#FFF0D6', '#A07862'],
}
ITEMS = {'hair': ['Long', 'Pigtails', 'Curls', 'Space buns', 'Side pony', 'Bob', 'Braids', 'Flower crown'],
         'eyes': ['Round', 'Sparkly', 'Sleepy', 'Happy', 'Dot', 'Lashes'],
         'outfit': ['Frock', 'Berry frock', 'Petal dress', 'Sailor', 'Princess gown', 'Apron dress', 'Tutu', 'Gingham']}
THUMB_VB = {'hair': '1 0 32 31', 'eyes': '8 13 18 10', 'outfit': '4 24 26 24'}

SCRIPT = r'''
var BLOB = __BLOB__, COL = __COL__, ITEMS = __ITEMS__, THUMB_VB = __THUMB__;
var POSTS = [
  { who: 'Ana', photo: 'sunset', cap: 'Beach sunset after work', when: '2h', hearts: 4 },
  { who: 'Bea', photo: 'latte', cap: 'New cafe near my place, come with me?', when: '5h', hearts: 2 },
  { who: 'Cleo', photo: 'kitty', cap: 'Mochi found the sunny spot again', when: '1d', hearts: 6 },
  { who: 'Dani', photo: 'cake', cap: 'Happy birthday to me!!', when: '1d', hearts: 5 },
  { who: 'Esha', photo: 'night', cap: 'Late walk, look at the moon', when: '2d', hearts: 3 }
];
var ROT = [-2, 2, 1, -1, -2, 2];
var CHATS = {
  group: [
    { who: 'Ana', t: '9:12', text: 'Morning! My strawberries are almost ready' },
    { who: 'Bea', t: '9:15', text: 'Come see my tomatoes, they are HUGE' },
    { who: 'Cleo', t: '9:20', photo: 'kitty', text: 'Mochi says hi' },
    { who: 'Mira', t: '9:24', text: 'Me!! saving up for the unlock' },
    { who: 'Dani', t: '9:31', text: 'Esha your flower crown is so cute' },
    { who: 'Esha', t: '9:33', text: 'Thank you!! visit my garden later' }
  ],
  Ana: [
    { who: 'Ana', t: '8:50', text: 'Are you free Saturday?' },
    { who: 'Mira', t: '8:52', text: 'Yes!! where should we go?' },
    { who: 'Ana', t: '9:05', photo: 'latte', text: 'This cafe, Bea found it' },
    { who: 'Mira', t: '9:08', text: 'It looks so cozy' },
    { who: 'Ana', t: '9:12', text: 'See you on Saturday!' }
  ],
  Bea: [{ who: 'Bea', t: 'Yesterday', text: 'Did you see my tomatoes' }, { who: 'Mira', t: 'Yesterday', text: 'haha yes' }],
  Cleo: [{ who: 'Cleo', t: 'Yesterday', text: 'Mochi says hi' }],
  Dani: [{ who: 'Mira', t: 'Mon', text: 'Happy birthday Dani!!' }, { who: 'Dani', t: 'Mon', text: 'Thank you!!' }],
  Esha: [{ who: 'Esha', t: 'Sun', photo: 'night', text: '' }]
};
var UNREAD = { group: 2, Ana: 1 };
var FRIENDS = ['Ana', 'Bea', 'Cleo', 'Dani', 'Esha'];
var START = {
  heartbeat: { tab: 'heartbeat' }, post: { tab: 'heartbeat', post: true }, photo: { tab: 'heartbeat', open: 2 },
  chats: { tab: 'chat' }, group: { tab: 'chat', chat: 'group' }, direct: { tab: 'chat', chat: 'Ana' },
  games: { tab: 'games' }, garden: { tab: 'games', game: true }, edit: { tab: 'heartbeat', edit: true, editTab: 'hair' }, me: { tab: 'heartbeat', edit: true, editTab: 'me' }
};
class Component extends DCLogic {
  constructor(props) {
    super(props);
    var s = START[props.start] || START.heartbeat;
    this.state = Object.assign({ tab: 'heartbeat', post: false, open: -1, chat: '', game: false, edit: false, editTab: 'hair',
      posts: POSTS.slice(), mine: {}, react: {}, chats: JSON.parse(JSON.stringify(CHATS)), unread: Object.assign({}, UNREAD),
      draft: '', caption: '', pick: 0, sel: { skin: 3, hair: 1, hairC: 6, eyes: 1, eyesC: 0, outfit: 0, outfitC: 4 },
      opts: { music: true, sounds: true, alerts: true } }, s);
  }
  renderVals() {
    var self = this, s = this.state, set = function (p) { return function () { self.setState(p); }; };
    var tabs = [['heartbeat', 'Heartbeat'], ['chat', 'Chat'], ['games', 'Games']].map(function (t) {
      var on = s.tab === t[0];
      return { label: t[1], isHeart: t[0] === 'heartbeat', isChat: t[0] === 'chat', isGames: t[0] === 'games', pressed: on ? 'true' : 'false',
        bg: on ? '#F7B9CB' : 'transparent', shadow: on ? '__R2__, 0 4px 0 0 #5A3A57' : 'none', fw: on ? 700 : 500,
        badge: t[0] === 'chat' && (s.unread.group || 0) + (s.unread.Ana || 0) > 0, count: (s.unread.group || 0) + (s.unread.Ana || 0),
        pick: set({ tab: t[0], chat: '', open: -1, post: false }) };
    });
    var posts = s.posts.map(function (p, i) {
      var hearted = !!s.mine[i];
      return Object.assign({}, p, { src: BLOB[p.photo], rot: 'rotate(' + ROT[i % ROT.length] + 'deg)', hearts: p.hearts + (hearted ? 1 : 0),
        heartBg: hearted ? '#FCDCE6' : '#FFFBF6', name: p.who === 'Mira' ? 'You' : p.who, ago: p.when === 'now' ? 'just now' : p.when + ' ago', open: set({ open: i }) });
    });
    var openP = s.open >= 0 ? posts[s.open] : null;
    var reacts = ['heart', 'star', 'laugh', 'flower'].map(function (k) {
      var key = s.open + ':' + k, on = !!s.react[key], base = { heart: openP ? openP.hearts : 0, star: 2, laugh: 1, flower: 1 }[k];
      return { k: k, isHeart: k === 'heart', isStar: k === 'star', isLaugh: k === 'laugh', isFlower: k === 'flower', n: base + (on && k !== 'heart' ? 1 : 0),
        bg: (k === 'heart' ? !!s.mine[s.open] : on) ? '#FCDCE6' : '#FFFBF6',
        pick: function () {
          if (k === 'heart') { var m = Object.assign({}, s.mine); m[s.open] = !m[s.open]; self.setState({ mine: m }); return; }
          var r = Object.assign({}, s.react); r[key] = !r[key]; self.setState({ react: r });
        } };
    });
    var last = function (who) { var l = s.chats[who]; var m = l[l.length - 1]; return { text: (m.who === 'Mira' ? 'You: ' : (who === 'group' ? m.who + ': ' : '')) + (m.photo && !m.text ? 'Sent a photo' : m.text), t: m.t }; };
    var rows = ['group'].concat(FRIENDS).map(function (who) {
      var l = last(who), n = s.unread[who] || 0;
      return { who: who, isGroup: who === 'group', single: who !== 'group', title: who === 'group' ? 'Our circle' : who, last: l.text, t: l.t, unread: n > 0, n: n,
        open: function () { var u = Object.assign({}, s.unread); u[who] = 0; self.setState({ chat: who, unread: u, draft: '' }); } };
    });
    var convo = s.chat ? s.chats[s.chat].map(function (m) {
      var mine = m.who === 'Mira';
      return Object.assign({}, m, { mine: mine, theirs: !mine, showName: !mine && s.chat === 'group', hasText: !!m.text, hasPhoto: !!m.photo, src: m.photo ? BLOB[m.photo] : '',
        bubbleBg: mine ? '#F7B9CB' : '#FFFBF6', align: mine ? 'flex-end' : 'flex-start' });
    }) : [];
    var send = function () {
      var t = (s.draft || '').trim(); if (!t || !s.chat) return;
      var c = Object.assign({}, s.chats); c[s.chat] = c[s.chat].concat([{ who: 'Mira', t: 'now', text: t }]);
      self.setState({ chats: c, draft: '' });
    };
    var photos = ['sunset', 'latte', 'kitty', 'cake', 'night'];
    var share = function () {
      var p = [{ who: 'Mira', photo: photos[s.pick], cap: (s.caption || '').trim() || 'A little moment', when: 'now', hearts: 0 }].concat(s.posts);
      self.setState({ posts: p, post: false, caption: '', mine: {} });
    };
    var et = s.editTab, sel = s.sel;
    var editTabs = [['me', 'Me'], ['skin', 'Skin'], ['hair', 'Hair'], ['eyes', 'Eyes'], ['outfit', 'Outfit']].map(function (t) {
      var on = et === t[0];
      return { label: t[1], bg: on ? '#FFFBF6' : '#DCCBF2', fw: on ? 700 : 500, h: on ? '44px' : '38px', pick: set({ editTab: t[0] }) };
    });
    var styles = (ITEMS[et] || []).map(function (label, i) {
      var on = sel[et] === i;
      return { label: label, who: et + i, vb: THUMB_VB[et], bg: on ? '#DCCBF2' : '#FFF4EA', shadow: on ? '__R2__, 0 4px 0 0 #5A3A57' : '0 0 0 2px #E2D2DF',
        pick: function () { var n = Object.assign({}, sel); n[et] = i; self.setState({ sel: n }); } };
    });
    var ck = et === 'skin' ? 'skin' : et + 'C';
    var swatches = et === 'me' ? [] : COL[et].map(function (hex, i) {
      var on = sel[ck] === i;
      return { hex: hex, ring: on ? '#5A3A57' : 'transparent', pick: function () { var n = Object.assign({}, sel); n[ck] = i; self.setState({ sel: n }); } };
    });
    var opts = [['music', 'Music'], ['sounds', 'Sound effects'], ['alerts', 'Tell me when plants are ready']].map(function (o) {
      var on = s.opts[o[0]];
      return { label: o[1], track: on ? '#E98AA8' : '#E4DCE6', knob: on ? '24px' : '4px', pick: function () { var n = Object.assign({}, s.opts); n[o[0]] = !on; self.setState({ opts: n }); } };
    });
    var chatWho = s.chat === 'group' ? 'Ana' : s.chat;
    return {
      shell: !s.chat && !s.game && !s.edit, isHeartbeat: s.tab === 'heartbeat', isChat: s.tab === 'chat', isGames: s.tab === 'games',
      tabs: tabs, posts: posts, rows: rows, convo: convo, inConvo: !!s.chat && !s.game && !s.edit, isGroup: s.chat === 'group', isDirect: !!s.chat && s.chat !== 'group', chatWho: chatWho,
      chatTitle: s.chat === 'group' ? 'Our circle' : s.chat, chatSub: s.chat === 'group' ? '6 friends · group chat' : 'Private chat',
      draft: s.draft, onDraft: function (e) { self.setState({ draft: (e.target.value || '').slice(0, 120) }); }, send: send,
      sendBg: (s.draft || '').trim() ? '#F7B9CB' : '#F1E6EE',
      postOpen: s.post, openPost: set({ post: true, caption: '' }), closePost: set({ post: false }), share: share,
      pickSrc: BLOB[photos[s.pick]], nextPhoto: set({ pick: (s.pick + 1) % photos.length }), caption: s.caption,
      onCaption: function (e) { self.setState({ caption: (e.target.value || '').slice(0, 60) }); },
      photoOpen: !!openP, openP: openP || { src: '', cap: '', name: '', who: 'Ana', ago: '' }, reacts: reacts, closePhoto: set({ open: -1 }),
      backFromChat: set({ chat: '' }), game: s.game, playGarden: set({ game: true }), quitGame: set({ game: false }),
      editing: s.edit, openEdit: set({ edit: true, editTab: 'me' }), closeEdit: set({ edit: false }),
      editTabs: editTabs, isMeTab: et === 'me', isLookTab: et !== 'me', hasStyles: et !== 'me' && et !== 'skin', styles: styles, swatches: swatches, opts: opts,
      editHint: et === 'me' ? 'Your name and options' : et === 'skin' ? 'Pick the tone that feels like you' : (ITEMS[et] ? ITEMS[et][sel[et]] : ''),
      locketSrc: BLOB.locket, gardenSrc: BLOB.garden, gardenPSrc: BLOB.gardenP
    };
  }
}
'''
SCRIPT = (SCRIPT.replace('__BLOB__', json.dumps(BLOB)).replace('__COL__', json.dumps(COL)).replace('__ITEMS__', json.dumps(ITEMS))
          .replace('__THUMB__', json.dumps(THUMB_VB)).replace('__R2__', R2))

STATUS = f'<div style="position: absolute; left: 0; top: 0; width: 390px; height: 44px; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; box-sizing: border-box; font-size: 14px; font-weight: 700; color: {INK};"><span>9:41</span><span style="display: flex; gap: 6px; align-items: center;"><span style="width: 18px; height: 10px; box-shadow: {R2};"></span><span style="width: 4px; height: 6px; background: {INK};"></span></span></div>'
HOME_BAR = f'<div style="position: absolute; left: 128px; bottom: 8px; width: 134px; height: 5px; background: {INK}; opacity: .7;"></div>'

def topbar(title):  # the compact top bar on Chat and Games: your face (tap = edit look) + title + invite
    return f'''<div style="position: absolute; left: 0; top: 44px; width: 390px; height: 60px; display: flex; align-items: center; gap: 12px; padding: 0 20px; box-sizing: border-box;">
<button type="button" aria-label="Your profile: edit your look" onClick="{{{{openEdit}}}}" style="padding: 0; border: 0; background: transparent; cursor: pointer;">{face('Mira', 40, f' box-shadow: {R4}, 0 6px 0 0 {INK};')}</button>
<h1 style="margin: 0; flex: 1 1 auto; font-size: 26px; line-height: 32px; font-weight: 700;">{title}</h1>
<button type="button" aria-label="Invite a friend" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; cursor: pointer;">{ic(GIFT, 3)}</button>
</div>'''

# The garden, upright (V2): the portrait map from gen_garden_portrait.py with the garden's top bar, care bubbles,
# timers and the thumbstick drawn over it.
def _chip(cx, text):
    return f'<span style="position: absolute; left: {cx - 40}px; top: 388px; width: 80px; display: flex; justify-content: center;"><span style="padding: 1px 6px; background: {CREAM}; box-shadow: {R2}; font-size: 11px; line-height: 14px; font-weight: 700;">{text}</span></span>'
def _bubble(cx, inner):
    return f'<span style="position: absolute; left: {cx - 22}px; top: 222px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; background: #FFFFFF; box-shadow: {R2}, 0 4px 0 0 rgba(90,58,87,.35);">{inner}</span>'
def _hbtn(inner, label, bg=CREAM):
    return f'<span aria-label="{label}" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; background: {bg}; box-shadow: {R2}, 0 4px 0 0 {INK};">{inner}</span>'
GARDEN_UP = f'''<sc-if value="{{{{game}}}}" hint-placeholder-val="{{{{ false }}}}">
<div style="position: absolute; left: 0; top: 0; width: 390px; height: 844px; background: #ABDB93;"></div>
<img src="{{{{gardenPSrc}}}}" alt="Your garden, upright" style="position: absolute; left: 0; top: 104px; width: 390px; height: 740px; display: block; image-rendering: pixelated;">
{STATUS}
<div style="position: absolute; left: 0; top: 48px; width: 390px; height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 12px; box-sizing: border-box;">
<button type="button" aria-label="Back to Locket" onClick="{{{{quitGame}}}}" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; cursor: pointer;">{ic(BACK, 3)}</button>
<span style="height: 40px; display: flex; align-items: center; gap: 6px; padding: 0 10px; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-size: 18px; font-weight: 700;">{ic(COIN, 3)}1240</span>
<span style="flex: 1 1 auto;"></span>
{_hbtn(ic(BASKET, 4), 'Shop', '#FFE7A8')}
{_hbtn('<img src="' + BLOB['locket'] + '" alt="" style="width: 30px; height: 30px; image-rendering: pixelated;">', 'Open your locket', PINK)}
{_hbtn(ic(TROPHY, 3), 'Weekly leaderboard')}
</div>
{_bubble(66, ic(BASKET, 4))}
{_bubble(232, ic(DROP, 4))}
{_chip(66, '+1 READY!')}
{_chip(194, '0:21')}
{_chip(322, '4:56')}
<div aria-hidden="true" style="position: absolute; left: 24px; top: 716px; width: 88px; height: 88px; border-radius: 50%; background: rgba(255,251,246,.35); box-shadow: 0 0 0 4px rgba(90,58,87,.35);"><span style="position: absolute; left: 26px; top: 26px; width: 36px; height: 36px; border-radius: 50%; background: rgba(247,185,203,.6); box-shadow: 0 0 0 3px rgba(90,58,87,.35);"></span></div>
<span style="position: absolute; left: 124px; top: 748px; padding: 2px 8px; background: rgba(255,251,246,.8); font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">Touch and drag down here to walk</span>
</sc-if>'''

MAIN = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Locket V2 · prototype</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>body{{margin:0}}</style>
</helmet>
<div style="position: relative; width: 390px; height: 844px; overflow: hidden; background: {BG}; font-family: 'Pixelify Sans', sans-serif; color: {INK};">

<sc-if value="{{{{shell}}}}" hint-placeholder-val="{{{{ true }}}}">

<sc-if value="{{{{isHeartbeat}}}}" hint-placeholder-val="{{{{ true }}}}">
<div style="position: absolute; left: 0; top: 0; width: 390px; height: 300px; background: linear-gradient(#C7E3F7 0%, #E8DDF4 70%, {BG} 100%);"></div>
<div style="position: absolute; left: 34px; top: 120px; width: 44px; height: 14px; background: #FFFFFF; box-shadow: 8px -6px 0 0 #FFFFFF, 18px 0 0 0 #FFFFFF;"></div>
<div style="position: absolute; left: 290px; top: 98px; width: 36px; height: 12px; background: #FFFFFF; box-shadow: 8px -6px 0 0 #FFFFFF, 14px 0 0 0 #FFFFFF;"></div>
{STATUS}
<div style="position: absolute; left: 0; top: 44px; width: 390px; height: 56px; display: flex; align-items: center; gap: 10px; padding: 0 20px; box-sizing: border-box;">
<img src="{{{{locketSrc}}}}" alt="" style="width: 32px; height: 32px; image-rendering: pixelated;">
<h1 style="margin: 0; flex: 1 1 auto; font-size: 26px; line-height: 32px; font-weight: 700;">Locket</h1>
<button type="button" aria-label="Invite a friend" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; cursor: pointer;">{ic(GIFT, 3)}</button>
</div>
<div style="position: absolute; left: 30px; top: 252px; width: 112px; height: 12px; background: rgba(90,58,87,.18);"></div>
<button type="button" aria-label="Edit your look" onClick="{{{{openEdit}}}}" style="position: absolute; left: 36px; top: 108px; padding: 0; border: 0; background: transparent; cursor: pointer;"><dc-import name="V2-Avatar" who="Mira" vb="0 0 34 50" w="102" h="150" hint-size="102px,150px"></dc-import></button>
<div style="position: absolute; left: 160px; top: 116px; width: 210px; display: flex; flex-direction: column; gap: 10px;">
<div style="display: flex; flex-direction: column; gap: 2px;"><span style="font-size: 14px; line-height: 18px; font-weight: 600; color: {INK2};">Welcome home</span><span style="font-size: 24px; line-height: 28px; font-weight: 700;">Hi, Mira!</span></div>
<button type="button" onClick="{{{{openEdit}}}}" style="align-self: flex-start; height: 36px; display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 0; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; font-family: inherit; font-size: 14px; font-weight: 700; color: {INK}; cursor: pointer;">{ic(PEN, 2)}<span>Edit look</span></button>
<div style="display: flex; flex-direction: column; gap: 6px;">
<span style="font-size: 12px; line-height: 16px; font-weight: 700; color: {INK2};">Your circle · 6</span>
<div style="display: flex; gap: 6px;">{''.join(face(n, 28) for n in ['Ana', 'Bea', 'Cleo', 'Dani', 'Esha'])}</div>
</div>
</div>
<div style="position: absolute; left: 20px; top: 300px; width: 350px; display: flex; align-items: center; gap: 10px;">
{ic(HEART, 3)}
<h2 style="margin: 0; flex: 1 1 auto; font-size: 20px; line-height: 24px; font-weight: 700;">Heartbeat</h2>
<span style="font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">Shared with your circle</span>
</div>
<div style="position: absolute; left: 0; top: 336px; width: 390px; height: 424px; overflow-y: auto; scrollbar-width: none;">
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; padding: 10px 22px 96px;">
<sc-for list="{{{{posts}}}}" as="p" hint-placeholder-count="4">
<button type="button" onClick="{{{{p.open}}}}" style="display: flex; flex-direction: column; gap: 6px; padding: 8px 8px 10px; border: 0; background: #FFFFFF; box-shadow: {R2}, 0 6px 0 0 rgba(90,58,87,.35); transform: {{{{p.rot}}}}; font-family: inherit; color: {INK}; text-align: left; cursor: pointer;">
<img src="{{{{p.src}}}}" alt="" style="width: 100%; aspect-ratio: 1 / 1; display: block; image-rendering: pixelated; box-shadow: 0 0 0 2px #EFE4EC;">
<span style="font-size: 12px; line-height: 15px; font-weight: 600; min-height: 30px;">{{{{p.cap}}}}</span>
<span style="display: flex; align-items: center; gap: 6px;">
<span style="width: 20px; height: 20px; overflow: hidden; background: {PINKL}; box-shadow: {R2};"><dc-import name="V2-Avatar" who="{{{{p.who}}}}" vb="{FACE}" w="20" h="20" hint-size="20px,20px"></dc-import></span>
<span style="flex: 1 1 auto; font-size: 11px; line-height: 14px; font-weight: 700; color: {INK2};">{{{{p.name}}}} · {{{{p.when}}}}</span>
<span style="display: flex; align-items: center; gap: 3px; padding: 1px 4px; background: {{{{p.heartBg}}}}; box-shadow: {R2}; font-size: 11px; font-weight: 700;">{react_icon('heart', 1)}{{{{p.hearts}}}}</span>
</span>
</button>
</sc-for>
</div>
</div>
<button type="button" aria-label="New polaroid" onClick="{{{{openPost}}}}" style="position: absolute; right: 22px; bottom: 104px; width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {PINK}; box-shadow: {R4}, 0 8px 0 0 {INK}, inset 0 4px 0 0 {PINKL}, inset 0 -4px 0 0 {PINKD}; cursor: pointer;">{ic(CAMERA, 4)}</button>
</sc-if>

<sc-if value="{{{{isChat}}}}" hint-placeholder-val="{{{{ false }}}}">
{STATUS}
{topbar('Chats')}
<div style="position: absolute; left: 0; top: 112px; width: 390px; height: 648px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 6px 20px 20px; box-sizing: border-box;">
<sc-for list="{{{{rows}}}}" as="r" hint-placeholder-count="6">
<button type="button" onClick="{{{{r.open}}}}" style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 0; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-family: inherit; color: {INK}; text-align: left; cursor: pointer;">
<sc-if value="{{{{r.isGroup}}}}" hint-placeholder-val="{{{{ false }}}}"><span style="position: relative; width: 48px; height: 48px; flex: none;">{face('Ana', 30, ' position: absolute; left: 0; top: 0;')}{face('Esha', 30, ' position: absolute; right: 0; bottom: 0;')}</span></sc-if>
<sc-if value="{{{{r.single}}}}" hint-placeholder-val="{{{{ true }}}}"><span style="width: 48px; height: 48px; flex: none; display: flex; align-items: center; justify-content: center;">{face('{{r.who}}', 44)}</span></sc-if>
<span style="flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px;">
<span style="display: flex; justify-content: space-between; gap: 8px;"><b style="font-size: 16px; line-height: 20px;">{{{{r.title}}}}</b><span style="font-size: 12px; line-height: 20px; font-weight: 600; color: {INK2};">{{{{r.t}}}}</span></span>
<span style="display: flex; align-items: center; gap: 8px;"><span style="flex: 1 1 auto; min-width: 0; font-size: 13px; line-height: 17px; font-weight: 500; color: {INK2}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{{{r.last}}}}</span>
<sc-if value="{{{{r.unread}}}}" hint-placeholder-val="{{{{ false }}}}"><span style="min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: {PINKD}; box-shadow: {R2}; font-size: 12px; font-weight: 700; color: {CREAM};">{{{{r.n}}}}</span></sc-if></span>
</span>
</button>
</sc-for>
</div>
</sc-if>

<sc-if value="{{{{isGames}}}}" hint-placeholder-val="{{{{ false }}}}">
{STATUS}
{topbar('Games')}
<div style="position: absolute; left: 20px; top: 112px; width: 350px; display: flex; flex-direction: column; gap: 18px;">
<span style="font-size: 14px; line-height: 18px; font-weight: 600; color: {INK2};">Play together in your hideout</span>
<div style="display: flex; flex-direction: column; background: {CREAM}; box-shadow: {R4}, 0 8px 0 0 {INK};">
<img src="{{{{gardenSrc}}}}" alt="Your garden" style="width: 350px; height: 162px; display: block; object-fit: cover; image-rendering: pixelated; border-bottom: 4px solid {INK};">
<div style="display: flex; align-items: center; gap: 12px; padding: 12px 14px 14px;">
<div style="flex: 1 1 auto; display: flex; flex-direction: column; gap: 4px;"><b style="font-size: 20px; line-height: 24px;">Garden</b><span style="font-size: 13px; line-height: 17px; font-weight: 500; color: {INK2};">Grow, sell and visit friends' gardens</span>
<span style="font-size: 12px; line-height: 16px; font-weight: 700; color: {INK2};">Plays upright, like the rest of Locket</span></div>
<button type="button" onClick="{{{{playGarden}}}}" style="height: 44px; padding: 0 20px; border: 0; background: {PINK}; box-shadow: {R4}, 0 6px 0 0 {INK}, inset 0 4px 0 0 {PINKL}, inset 0 -4px 0 0 {PINKD}; font-family: inherit; font-size: 18px; font-weight: 700; color: {INK}; cursor: pointer;">Play</button>
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px;">
<div style="height: 132px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: #F1E6EE; box-shadow: {R2};">{ic(LOCK, 4)}<b style="font-size: 14px; line-height: 18px;">New game</b><span style="font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">Coming soon</span></div>
<div style="height: 132px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: #F1E6EE; box-shadow: {R2};">{ic(LOCK, 4)}<b style="font-size: 14px; line-height: 18px;">New game</b><span style="font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">Coming soon</span></div>
</div>
</div>
</sc-if>

<nav aria-label="Sections" style="position: absolute; left: 0; bottom: 0; width: 390px; height: 84px; display: flex; gap: 10px; padding: 10px 16px 22px; box-sizing: border-box; background: {CREAM}; box-shadow: 0 -4px 0 0 {INK};">
<sc-for list="{{{{tabs}}}}" as="t" hint-placeholder-count="3">
<button type="button" aria-pressed="{{{{t.pressed}}}}" onClick="{{{{t.pick}}}}" style="position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 0; border: 0; background: {{{{t.bg}}}}; box-shadow: {{{{t.shadow}}}}; font-family: inherit; font-size: 13px; line-height: 16px; font-weight: {{{{t.fw}}}}; color: {INK}; cursor: pointer;">
<sc-if value="{{{{t.isHeart}}}}" hint-placeholder-val="{{{{ true }}}}">{ic(HEART, 3)}</sc-if>
<sc-if value="{{{{t.isChat}}}}" hint-placeholder-val="{{{{ false }}}}">{ic(CHAT, 3)}</sc-if>
<sc-if value="{{{{t.isGames}}}}" hint-placeholder-val="{{{{ false }}}}">{ic(GAME, 3)}</sc-if>
<span>{{{{t.label}}}}</span>
<sc-if value="{{{{t.badge}}}}" hint-placeholder-val="{{{{ false }}}}"><span style="position: absolute; top: -6px; right: 22px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: {PINKD}; box-shadow: {R2}; font-size: 11px; font-weight: 700; color: {CREAM};">{{{{t.count}}}}</span></sc-if>
</button>
</sc-for>
</nav>
{HOME_BAR}
</sc-if>

<sc-if value="{{{{inConvo}}}}" hint-placeholder-val="{{{{ false }}}}">
{STATUS}
<div style="position: absolute; left: 0; top: 44px; width: 390px; height: 64px; display: flex; align-items: center; gap: 12px; padding: 0 16px; box-sizing: border-box; background: {CREAM}; box-shadow: 0 4px 0 0 {INK};">
<button type="button" aria-label="Back to chats" onClick="{{{{backFromChat}}}}" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: transparent; cursor: pointer;">{ic(BACK, 3)}</button>
<sc-if value="{{{{isGroup}}}}" hint-placeholder-val="{{{{ true }}}}"><span style="position: relative; width: 44px; height: 44px; flex: none;">{face('Ana', 28, ' position: absolute; left: 0; top: 0;')}{face('Esha', 28, ' position: absolute; right: 0; bottom: 0;')}</span></sc-if>
<sc-if value="{{{{isDirect}}}}" hint-placeholder-val="{{{{ false }}}}">{face('{{chatWho}}', 40)}</sc-if>
<span style="flex: 1 1 auto; display: flex; flex-direction: column;"><b style="font-size: 18px; line-height: 22px;">{{{{chatTitle}}}}</b><span style="font-size: 12px; line-height: 16px; font-weight: 600; color: {INK2};">{{{{chatSub}}}}</span></span>
</div>
<div style="position: absolute; left: 0; top: 112px; width: 390px; height: 640px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 20px; box-sizing: border-box; background: #FCEFF3;">
<span style="align-self: center; padding: 2px 10px; background: #F1E6EE; font-size: 11px; line-height: 16px; font-weight: 700; color: {INK2};">Today</span>
<sc-for list="{{{{convo}}}}" as="m" hint-placeholder-count="5">
<div style="display: flex; gap: 8px; align-items: flex-end; justify-content: {{{{m.align}}}};">
<sc-if value="{{{{m.theirs}}}}" hint-placeholder-val="{{{{ true }}}}"><span style="width: 30px; height: 30px; flex: none; overflow: hidden; background: {PINKL}; box-shadow: {R2};"><dc-import name="V2-Avatar" who="{{{{m.who}}}}" vb="{FACE}" w="30" h="30" hint-size="30px,30px"></dc-import></span></sc-if>
<div style="max-width: 250px; display: flex; flex-direction: column; gap: 4px; align-items: {{{{m.align}}}};">
<sc-if value="{{{{m.showName}}}}" hint-placeholder-val="{{{{ false }}}}"><span style="font-size: 11px; line-height: 14px; font-weight: 700; color: {INK2};">{{{{m.who}}}}</span></sc-if>
<sc-if value="{{{{m.hasPhoto}}}}" hint-placeholder-val="{{{{ false }}}}"><img src="{{{{m.src}}}}" alt="Photo" style="width: 160px; height: 160px; display: block; image-rendering: pixelated; border: 6px solid #FFFFFF; box-shadow: {R2};"></sc-if>
<sc-if value="{{{{m.hasText}}}}" hint-placeholder-val="{{{{ true }}}}"><span style="padding: 8px 12px; background: {{{{m.bubbleBg}}}}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-size: 15px; line-height: 19px; font-weight: 500; word-break: break-word;">{{{{m.text}}}}</span></sc-if>
<span style="font-size: 10px; line-height: 12px; font-weight: 600; color: {INK2};">{{{{m.t}}}}</span>
</div>
</div>
</sc-for>
</div>
<div style="position: absolute; left: 0; bottom: 0; width: 390px; height: 92px; display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px 0; box-sizing: border-box; background: {CREAM}; box-shadow: 0 -4px 0 0 {INK};">
<button type="button" aria-label="Send a photo" style="width: 44px; height: 44px; flex: none; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; cursor: pointer;">{ic(IMAGE, 3)}</button>
<input type="text" aria-label="Message" placeholder="Say something nice…" value="{{{{draft}}}}" onChange="{{{{onDraft}}}}" style="flex: 1 1 auto; min-width: 0; height: 44px; box-sizing: border-box; padding: 0 12px; border: 0; outline: none; background: #FFF4EA; box-shadow: {R2}; font-family: inherit; font-size: 15px; font-weight: 500; color: {INK};">
<button type="button" aria-label="Send" onClick="{{{{send}}}}" style="width: 44px; height: 44px; flex: none; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {{{{sendBg}}}}; box-shadow: {R2}, 0 4px 0 0 {INK}; cursor: pointer;">{ic(SEND, 3)}</button>
</div>
{HOME_BAR}
</sc-if>

<sc-if value="{{{{postOpen}}}}" hint-placeholder-val="{{{{ false }}}}">
<div onClick="{{{{closePost}}}}" style="position: absolute; inset: 0; background: rgba(59,31,53,.45);"></div>
<div role="dialog" aria-label="New polaroid" style="position: absolute; left: 0; bottom: 0; width: 390px; height: 560px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 14px 24px 34px; background: {CREAM}; box-shadow: 0 -4px 0 0 {INK};">
<span style="width: 48px; height: 5px; background: #E2D2DF;"></span>
<div style="width: 100%; display: flex; align-items: center; justify-content: space-between;"><b style="font-size: 20px; line-height: 24px;">New polaroid</b><button type="button" aria-label="Close" onClick="{{{{closePost}}}}" style="width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: transparent; cursor: pointer;">{ic(CROSS, 3)}</button></div>
<div style="width: 200px; display: flex; flex-direction: column; gap: 6px; padding: 10px 10px 14px; background: #FFFFFF; box-shadow: {R2}, 0 6px 0 0 rgba(90,58,87,.35); transform: rotate(-2deg);">
<img src="{{{{pickSrc}}}}" alt="Your photo" style="width: 180px; height: 180px; display: block; image-rendering: pixelated;">
<span style="min-height: 18px; font-size: 13px; line-height: 17px; font-weight: 600;">{{{{caption}}}}</span>
</div>
<div style="width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;">
<button type="button" onClick="{{{{nextPhoto}}}}" style="height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0; border: 0; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-family: inherit; font-size: 14px; font-weight: 700; color: {INK}; cursor: pointer;">{ic(CAMERA, 2)}Take photo</button>
<button type="button" onClick="{{{{nextPhoto}}}}" style="height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0; border: 0; background: {CREAM}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-family: inherit; font-size: 14px; font-weight: 700; color: {INK}; cursor: pointer;">{ic(IMAGE, 2)}Choose photo</button>
</div>
<input type="text" aria-label="Caption" placeholder="Add a caption…" value="{{{{caption}}}}" onChange="{{{{onCaption}}}}" style="width: 100%; height: 44px; box-sizing: border-box; padding: 0 12px; border: 0; outline: none; background: #FFF4EA; box-shadow: {R2}; font-family: inherit; font-size: 15px; font-weight: 500; color: {INK};">
<button type="button" onClick="{{{{share}}}}" style="width: 100%; height: 48px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0; border: 0; background: {PINK}; box-shadow: {R4}, 0 8px 0 0 {INK}, inset 0 4px 0 0 {PINKL}, inset 0 -4px 0 0 {PINKD}; font-family: inherit; font-size: 18px; font-weight: 700; color: {INK}; cursor: pointer;">{ic(HEART, 2)}Share with your circle</button>
</div>
</sc-if>

<sc-if value="{{{{photoOpen}}}}" hint-placeholder-val="{{{{ false }}}}">
<div onClick="{{{{closePhoto}}}}" style="position: absolute; inset: 0; background: rgba(59,31,53,.55);"></div>
<div role="dialog" aria-label="Polaroid" style="position: absolute; left: 35px; top: 130px; width: 320px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; padding: 12px 12px 16px; background: #FFFFFF; box-shadow: {R4}, 0 10px 0 0 rgba(59,31,53,.5);">
<img src="{{{{openP.src}}}}" alt="" style="width: 296px; height: 296px; display: block; image-rendering: pixelated;">
<span style="font-size: 17px; line-height: 21px; font-weight: 600;">{{{{openP.cap}}}}</span>
<span style="display: flex; align-items: center; gap: 8px;">
<span style="width: 28px; height: 28px; overflow: hidden; background: {PINKL}; box-shadow: {R2};"><dc-import name="V2-Avatar" who="{{{{openP.who}}}}" vb="{FACE}" w="28" h="28" hint-size="28px,28px"></dc-import></span>
<span style="flex: 1 1 auto; font-size: 13px; line-height: 16px; font-weight: 700; color: {INK2};">{{{{openP.name}}}} · {{{{openP.ago}}}}</span>
</span>
<div style="display: flex; gap: 10px;">
<sc-for list="{{{{reacts}}}}" as="r" hint-placeholder-count="4">
<button type="button" onClick="{{{{r.pick}}}}" style="flex: 1 1 0; height: 40px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0; border: 0; background: {{{{r.bg}}}}; box-shadow: {R2}, 0 4px 0 0 {INK}; font-family: inherit; font-size: 14px; font-weight: 700; color: {INK}; cursor: pointer;">
<sc-if value="{{{{r.isHeart}}}}" hint-placeholder-val="{{{{ true }}}}">{react_icon('heart', 3)}</sc-if>
<sc-if value="{{{{r.isStar}}}}" hint-placeholder-val="{{{{ false }}}}">{react_icon('star', 3)}</sc-if>
<sc-if value="{{{{r.isLaugh}}}}" hint-placeholder-val="{{{{ false }}}}">{react_icon('laugh', 3)}</sc-if>
<sc-if value="{{{{r.isFlower}}}}" hint-placeholder-val="{{{{ false }}}}">{react_icon('flower', 3)}</sc-if>
{{{{r.n}}}}</button>
</sc-for>
</div>
</div>
<button type="button" aria-label="Close" onClick="{{{{closePhoto}}}}" style="position: absolute; left: 167px; top: 620px; width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; cursor: pointer;">{ic(CROSS, 4)}</button>
</sc-if>

<sc-if value="{{{{editing}}}}" hint-placeholder-val="{{{{ false }}}}">
<div style="position: absolute; left: 0; top: 0; width: 390px; height: 400px; background: linear-gradient(#C7E3F7 0%, #E8DDF4 75%, {BG} 100%);"></div>
{STATUS}
<div style="position: absolute; left: 0; top: 44px; width: 390px; height: 56px; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; box-sizing: border-box;">
<button type="button" onClick="{{{{closeEdit}}}}" style="height: 40px; padding: 0 16px; border: 0; background: {CREAM}; box-shadow: {R4}, 0 6px 0 0 {INK}; font-family: inherit; font-size: 16px; font-weight: 700; color: {INK}; cursor: pointer;">Cancel</button>
<b style="font-size: 20px; line-height: 24px;">Your profile</b>
<button type="button" onClick="{{{{closeEdit}}}}" style="height: 40px; padding: 0 16px; border: 0; background: {PINK}; box-shadow: {R4}, 0 6px 0 0 {INK}, inset 0 4px 0 0 {PINKL}, inset 0 -4px 0 0 {PINKD}; font-family: inherit; font-size: 16px; font-weight: 700; color: {INK}; cursor: pointer;">Save</button>
</div>
<div style="position: absolute; left: 127px; top: 330px; width: 136px; height: 14px; background: rgba(90,58,87,.18);"></div>
<div style="position: absolute; left: 127px; top: 120px;"><dc-import name="V2-Avatar" who="Mira" vb="0 0 34 50" w="136" h="200" hint-size="136px,200px"></dc-import></div>
<div role="tablist" aria-label="Profile sections" style="position: absolute; left: 16px; top: 352px; width: 358px; height: 44px; display: flex; align-items: flex-end; gap: 8px;">
<sc-for list="{{{{editTabs}}}}" as="t" hint-placeholder-count="5">
<button type="button" role="tab" onClick="{{{{t.pick}}}}" style="flex: 1 1 0; height: {{{{t.h}}}}; padding: 0; border: 0; background: {{{{t.bg}}}}; box-shadow: 0 -4px 0 0 {INK}, -4px 0 0 0 {INK}, 4px 0 0 0 {INK}; font-family: inherit; font-size: 14px; font-weight: {{{{t.fw}}}}; color: {INK}; cursor: pointer;">{{{{t.label}}}}</button>
</sc-for>
</div>
<div style="position: absolute; left: 16px; top: 400px; width: 358px; height: 410px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; padding: 14px 16px; background: {CREAM}; box-shadow: {R4}, 0 8px 0 0 {INK};">
<span style="font-size: 13px; line-height: 16px; font-weight: 600; color: {INK2};">{{{{editHint}}}}</span>
<sc-if value="{{{{isMeTab}}}}" hint-placeholder-val="{{{{ false }}}}">
<label style="display: flex; flex-direction: column; gap: 6px;"><span style="font-size: 16px; line-height: 16px; font-weight: 700;">Your name <span style="font-size: 12px; font-weight: 500; color: {INK2};">· shown to your circle</span></span>
<span style="height: 44px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 12px; background: #FFFBF6; box-shadow: {R2}, inset 0 4px 0 0 #F1E6EE;"><span style="flex: 1 1 auto; font-size: 16px; font-weight: 600;">Mira</span>{ic(PEN, 2)}</span></label>
<div style="display: flex; flex-direction: column; gap: 10px;"><b style="font-size: 16px; line-height: 16px;">Options</b>
<sc-for list="{{{{opts}}}}" as="o" hint-placeholder-count="3">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 26px;"><span style="font-size: 15px; line-height: 19px; font-weight: 500;">{{{{o.label}}}}</span>
<button type="button" role="switch" aria-label="{{{{o.label}}}}" onClick="{{{{o.pick}}}}" style="position: relative; width: 44px; height: 22px; padding: 0; border: 0; background: {{{{o.track}}}}; box-shadow: {R2}; cursor: pointer;"><span style="position: absolute; left: {{{{o.knob}}}}; top: 3px; width: 16px; height: 16px; background: #FFFBF6; box-shadow: {R2};"></span></button></div>
</sc-for></div>
<span style="margin-top: auto; font-size: 12px; line-height: 16px; font-weight: 700; color: {INK2};">Harvests 24 · Plots 3/9 · Days in the circle 12</span>
</sc-if>
<sc-if value="{{{{hasStyles}}}}" hint-placeholder-val="{{{{ true }}}}">
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;">
<sc-for list="{{{{styles}}}}" as="st" hint-placeholder-count="8">
<button type="button" aria-label="{{{{st.label}}}}" onClick="{{{{st.pick}}}}" style="height: 64px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: {{{{st.bg}}}}; box-shadow: {{{{st.shadow}}}}; cursor: pointer;"><dc-import name="V2-Avatar" who="{{{{st.who}}}}" vb="{{{{st.vb}}}}" w="54" h="52" hint-size="54px,52px"></dc-import></button>
</sc-for>
</div>
</sc-if>
<sc-if value="{{{{isLookTab}}}}" hint-placeholder-val="{{{{ true }}}}">
<b style="font-size: 16px; line-height: 16px;">Colour</b>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px;">
<sc-for list="{{{{swatches}}}}" as="c" hint-placeholder-count="12">
<button type="button" onClick="{{{{c.pick}}}}" style="height: 40px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: transparent; box-shadow: 0 0 0 3px {{{{c.ring}}}}; cursor: pointer;"><span style="width: 26px; height: 26px; background: {{{{c.hex}}}}; box-shadow: {R2};"></span></button>
</sc-for>
</div>
</sc-if>
</div>
{HOME_BAR}
</sc-if>

{GARDEN_UP}

</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"start":{{"editor":"enum","options":["heartbeat","post","photo","chats","group","direct","games","garden","edit","me"],"default":"heartbeat"}},"$preview":{{"width":390,"height":844}}}}'>
{SCRIPT}
</script>
</body>
</html>
'''
open(os.path.join(OUT, 'V2.dc.html'), 'w', encoding='utf-8').write(MAIN)

# ---------- one artboard per screen ----------
SCREENS = [
    ('V2-01-Heartbeat', 'heartbeat', 'Heartbeat · home'),
    ('V2-02-NewPolaroid', 'post', 'New polaroid'),
    ('V2-03-Polaroid', 'photo', 'A polaroid · reactions'),
    ('V2-04-Chats', 'chats', 'Chats'),
    ('V2-05-GroupChat', 'group', 'Group chat'),
    ('V2-06-DirectChat', 'direct', 'Private chat'),
    ('V2-07-Games', 'games', 'Games'),
    ('V2-08-GardenSideways', 'garden', 'Garden (portrait)'),
    ('V2-09-ProfileMe', 'me', 'Your profile · Me'),
    ('V2-10-ProfileLook', 'edit', 'Your profile · look'),
]
for f, start, title in SCREENS:
    open(os.path.join(OUT, f + '.dc.html'), 'w', encoding='utf-8').write(f'''<!doctype html>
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
<style>body{{margin:0}}</style>
</helmet>
<dc-import name="V2" start="{start}" hint-size="390px,844px"></dc-import>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''')
json.dump([f for f, _, _ in SCREENS], open(os.path.join(HERE, 'canvas', 'screens.json'), 'w'))
print('slots', SLOTS, 'main', len(MAIN), 'avatar', len(avatar_dc))
