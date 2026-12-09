"""Assembles the first-run flow artboard (Main.dc.html) and one preview artboard per screen."""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
GARDEN_URL = sys.argv[1] if len(sys.argv) > 1 else "GARDEN4"
rd = lambda f: open(os.path.join(HERE, f), encoding="utf-8").read()

R4 = "0 -4px 0 0 #5A3A57, 0 4px 0 0 #5A3A57, -4px 0 0 0 #5A3A57, 4px 0 0 0 #5A3A57"
PEN = '<svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" shape-rendering="crispEdges"><path fill="#E98AA8" d="M3 0h1v1H3zM2 1h1v1H2zM1 2h1v1H1z"></path><path fill="#5A3A57" d="M0 3h1v1H0z"></path></svg>'
def tick(c): return f'<svg width="16" height="12" viewBox="0 0 4 3" aria-hidden="true" shape-rendering="crispEdges"><path fill="{c}" d="M0 1h1v1H0zM1 2h1v1H1zM2 1h1v1H2zM3 0h1v1H3z"></path></svg>'
ARROW_R = '<svg width="12" height="20" viewBox="0 0 3 5" aria-hidden="true" shape-rendering="crispEdges"><path fill="#5A3A57" d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM1 3h1v1H1zM0 4h1v1H0z"></path></svg>'
ARROW_L = '<svg width="12" height="20" viewBox="0 0 3 5" aria-hidden="true" shape-rendering="crispEdges"><path fill="#5A3A57" d="M2 0h1v1H2zM1 1h1v1H1zM0 2h1v1H0zM1 3h1v1H1zM2 4h1v1H2z"></path></svg>'
SLOTS = ['h1', 'h2', 'h3', 'h4', 's1', 's2', 's3', 's4', 'o1', 'o2', 'o3', 'o4', 'c1', 'c2', 'c3', 'c4', 'r1', 'r2', 'r3', 'r4', 'K', 'W', 'E', 'F', 'b', 'm', 'g', 'L', 'l', 'R', 'Y']
def _frame(v, cls):
    return (f'<g class="{cls}">' + "".join(f'<path fill="{{{{{v}.c.{k}}}}}" d="{{{{{v}.d.{k}}}}}"></path>' for k in SLOTS)
            + f'<g class="lk-bk"><path fill="{{{{{v}.c.s2}}}}" d="{{{{{v}.bk.s}}}}"></path><path fill="#5A3A57" d="{{{{{v}.bk.k}}}}"></path></g></g>')
AVATAR_WORLD = ('<svg width="136" height="200" viewBox="0 0 34 50" shape-rendering="crispEdges" role="img" aria-label="{{avLabel}}" style="position: absolute; left: 354px; top: 172px;">' + "".join(f'<path fill="{{{{av0.c.{k}}}}}" d="{{{{av0.d.{k}}}}}"></path>' for k in SLOTS) + '</svg>')
AVATAR = ('<svg width="204" height="300" viewBox="0 0 34 50" shape-rendering="crispEdges" class="lk-av" role="img" aria-label="{{avLabel}}" style="position: absolute; left: 82px; top: 96px;">'
          + _frame("av0", "lk-a0") + _frame("av1", "lk-a1") + '</svg>')
THUMB = ('<svg width="{{thumbW}}" height="{{thumbH}}" viewBox="{{thumbBox}}" shape-rendering="crispEdges" aria-hidden="true">'
         + "".join(f'<path fill="{{{{it.av.c.{k}}}}}" d="{{{{it.av.d.{k}}}}}"></path>' for k in SLOTS) + '</svg>')

NAV_JS = 'var NAV = (function () {\n  var C = 16, GW = 80, GH = 45, blocked = [];\n  var inRect = function (x, y, r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; };\n  var rects = [[0, 0, 1280, 30], [0, 0, 22, 720], [1258, 0, 1280, 720], [0, 694, 1280, 720], [116, 36, 224, 140]];\n  PLOTS.forEach(function (p) { rects.push([p.x - 10, p.y - 10, p.x + 122, p.y + 118]); });\n  [[24, 160, 14], [612, 190, 13], [590, 316, 15], [26, 312, 12], [130, 318, 11], [470, 330, 12], [618, 120, 10]].forEach(function (tr) {\n    rects.push([tr[0] * 2 - 16, (tr[1] + tr[2]) * 2 - 22, tr[0] * 2 + 16, (tr[1] + tr[2]) * 2 + 10]);\n  });\n  var isBlocked = function (x, y) {\n    if (((x - 1120) / 112) * ((x - 1120) / 112) + ((y - 140) / 72) * ((y - 140) / 72) <= 1) return true;   // pond + shore\n    for (var i = 0; i < rects.length; i++) if (inRect(x, y, rects[i])) return true;\n    return false;\n  };\n  for (var j = 0; j < GH; j++) for (var i = 0; i < GW; i++) blocked.push(isBlocked(i * C + C / 2, j * C + C / 2));\n  return { C: C, GW: GW, GH: GH, blocked: blocked, isBlocked: isBlocked };\n})();\nfunction cellOf(x, y) { return [Math.max(0, Math.min(NAV.GW - 1, Math.floor(x / NAV.C))), Math.max(0, Math.min(NAV.GH - 1, Math.floor(y / NAV.C)))]; }\nfunction freeAt(c) { return !NAV.blocked[c[1] * NAV.GW + c[0]]; }\nfunction nearestFree(c) {\n  if (freeAt(c)) return c;\n  for (var r = 1; r < 40; r++) {\n    var best = null, bd = 1e9;\n    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {\n      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;\n      var n = [c[0] + dx, c[1] + dy];\n      if (n[0] < 0 || n[1] < 0 || n[0] >= NAV.GW || n[1] >= NAV.GH || !freeAt(n)) continue;\n      var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = n; }\n    }\n    if (best) return best;\n  }\n  return c;\n}\nfunction lineFree(x0, y0, x1, y1) {\n  var d = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), n = Math.ceil(d / 6);\n  for (var k = 0; k <= n; k++) { var x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (NAV.isBlocked(x, y)) return false; }\n  return true;\n}\nfunction findPath(sx, sy, tx, ty) {   // A* on a 16 px grid (8 directions), then string-pulled to straight runs\n  var s = nearestFree(cellOf(sx, sy)), g = nearestFree(cellOf(tx, ty));\n  var endX = g[0] * NAV.C + NAV.C / 2, endY = g[1] * NAV.C + NAV.C / 2;\n  if (!NAV.isBlocked(tx, ty) && freeAt(cellOf(tx, ty))) { endX = tx; endY = ty; }\n  var key = function (c) { return c[1] * NAV.GW + c[0]; };\n  var open = [s], came = {}, gs = {}, fs = {}, closed = {};\n  gs[key(s)] = 0; fs[key(s)] = 0;\n  var h = function (c) { var dx = Math.abs(c[0] - g[0]), dy = Math.abs(c[1] - g[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };\n  var found = false, guard = 0;\n  while (open.length && guard++ < 6000) {\n    var bi = 0; for (var i = 1; i < open.length; i++) if (fs[key(open[i])] < fs[key(open[bi])]) bi = i;\n    var cur = open.splice(bi, 1)[0], ck = key(cur);\n    if (cur[0] === g[0] && cur[1] === g[1]) { found = true; break; }\n    closed[ck] = 1;\n    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {\n      if (!dx && !dy) continue;\n      var n = [cur[0] + dx, cur[1] + dy], nk = key(n);\n      if (n[0] < 0 || n[1] < 0 || n[0] >= NAV.GW || n[1] >= NAV.GH || !freeAt(n) || closed[nk]) continue;\n      if (dx && dy && (!freeAt([cur[0] + dx, cur[1]]) || !freeAt([cur[0], cur[1] + dy]))) continue;   // no corner cutting\n      var tg = gs[ck] + (dx && dy ? 1.414 : 1);\n      if (gs[nk] === undefined || tg < gs[nk]) { came[nk] = cur; gs[nk] = tg; fs[nk] = tg + h(n); if (open.indexOf(n) < 0) open.push(n); }\n    }\n  }\n  if (!found) return [];\n  var cells = [g]; var k2 = key(g);\n  while (came[k2]) { var p = came[k2]; cells.unshift(p); k2 = key(p); }\n  var pts = cells.map(function (c) { return [c[0] * NAV.C + NAV.C / 2, c[1] * NAV.C + NAV.C / 2]; });\n  pts[pts.length - 1] = [endX, endY];\n  var out = [], ax = sx, ay = sy, i2 = 0;\n  while (i2 < pts.length) {\n    var far = i2;\n    for (var j = pts.length - 1; j > i2; j--) if (lineFree(ax, ay, pts[j][0], pts[j][1])) { far = j; break; }\n    out.push([Math.round(pts[far][0] / 2) * 2, Math.round(pts[far][1] / 2) * 2]); ax = pts[far][0]; ay = pts[far][1]; i2 = far + 1;\n  }\n  return out;\n}\n'
START_JS = "function startState(st) {\n  var w = { garden: 1, visit: 1, home: 1, homeopen: 1, reward: 1, shop: 1, shopseeds: 1, board: 1, boardh: 1, chat: 1, profile: 1 };\n  return { editing: st === 'edit' || st === 'profile', screen: st === 'profile' ? 'me' : st === 'edit' ? 'hair' : st === 'done' ? 'skin' : (w[st] ? (st === 'visit' ? 'visit' : 'garden') : st), dialog: st === 'done',\n    overlay: st === 'home' || st === 'homeopen', locket: st === 'homeopen' ? 'open' : 'closed', visit: 1, reward: st === 'reward' ? 'pending' : 'claimed', coins: st === 'reward' ? 0 : 1000, shopOpen: st === 'shop' || st === 'shopseeds', shopTab: st === 'shopseeds' ? 'seeds' : 'sell', boardOpen: st === 'board' || st === 'boardh', boardTab: st === 'boardh' ? 'harvests' : 'coins', chatOpen: st === 'chat', chatSeen: st === 'chat' };\n}\n"
FRIENDS_JS = "var REACT = {\n  heart: { name: 'heart', g: ['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...', '.......'], c: ['#E98AA8', '#FFFFFF', '#E98AA8'] },\n  star: { name: 'star', g: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], c: ['#F2C46B', '#FFFFFF', '#F2C46B'] },\n  laugh: { name: 'laughing face', g: ['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], c: ['#FFD86A', '#5A3A57', '#E98AA8'] },\n  flower: { name: 'flower', g: ['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], c: ['#F49AB8', '#FFD86A', '#8ED07A'] }\n};\nvar reactIcon = function (k) {   // pixel reaction: one path per colour\n  var r = REACT[k], d = ['', '', ''];\n  r.g.forEach(function (row, y) { for (var x = 0; x < row.length; x++) { var v = +row[x]; if (v) d[v - 1] += 'M' + x + ' ' + y + 'h1v1h-1z'; } });\n  return { d1: d[0], d2: d[1], d3: d[2], c1: r.c[0], c2: r.c[1], c3: r.c[2] };\n};\nvar packetIcon = function (k, z) { var i = Object.keys(CROPS).indexOf(k); z = z || 2; return 'url(/_blob/d0822da7d1401411c8d5f5b2f3940356) ' + (-i * 18 * z) + 'px 0 / ' + (11 * 18 * z) + 'px ' + (22 * z) + 'px no-repeat'; };\nvar GLYPHS = {'0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '.##', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'], '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'], '+': ['...', '.#.', '###', '.#.', '...'], '-': ['...', '...', '###', '...', '...'], '×': ['...', '#.#', '.#.', '#.#', '...'], ':': ['.', '#', '.', '#', '.'], '/': ['..#', '..#', '.#.', '#..', '#..'], 'm': ['.....', '####.', '#.#.#', '#.#.#', '#.#.#'], 'h': ['#..', '#..', '###', '#.#', '#.#']};\nvar num = function (v, z) {   // pixel digits: returns an SVG path on a 5-row grid, z screen px per pixel\n  var s = String(v), d = '', x = 0;\n  for (var i = 0; i < s.length; i++) { var g = GLYPHS[s[i]]; if (!g) { x += 1; continue; }\n    for (var r = 0; r < 5; r++) for (var c = 0; c < g[r].length; c++) if (g[r][c] === '#') d += 'M' + (x + c) + ' ' + r + 'h1v1h-1z';\n    x += g[0].length + 1; }\n  var w = Math.max(1, x - 1);\n  return { d: d, w: w * z + 'px', h: 5 * z + 'px', vb: '0 0 ' + w + ' 5', t: s };\n};\nvar CROPS = { strawberry: { name: 'Strawberries', row: 0, fy: 22, pack: 30, sell: 17, unlock: 0, time: '1m', ms: 60000 }, rose: { name: 'Roses', row: 1, fy: 10, pack: 60, sell: 33, unlock: 0, time: '3m', ms: 180000 }, tomato: { name: 'Tomatoes', row: 2, fy: 20, pack: 90, sell: 50, unlock: 200, time: '10m', ms: 600000 }, onion: { name: 'Onions', row: 3, fy: 23, pack: 120, sell: 67, unlock: 400, time: '20m', ms: 1200000 }, blueberry: { name: 'Blueberries', row: 4, fy: 19, pack: 180, sell: 100, unlock: 800, time: '45m', ms: 2700000 }, grapes: { name: 'Grapes', row: 5, fy: 14, pack: 270, sell: 150, unlock: 1500, time: '1h30', ms: 5400000 }, apple: { name: 'Apples', row: 6, fy: 13, pack: 400, sell: 222, unlock: 2500, time: '2h30', ms: 9000000 }, sunflower: { name: 'Sunflowers', row: 7, fy: 9, pack: 600, sell: 333, unlock: 4000, time: '4h', ms: 14400000 }, golden: { name: 'Golden roses', row: 8, fy: 10, gift: true, sell: 150, time: '30m', ms: 1800000 }, tulip: { name: 'Rainbow tulips', row: 9, fy: 11, gift: true, sell: 200, time: '1h', ms: 3600000 }, moon: { name: 'Moon daisies', row: 10, fy: 12, gift: true, sell: 350, time: '4h', ms: 14400000 } };\nvar cropIcon = function (k) { return 'url(/_blob/bafd5fefbfe0c4c07824f27082b31190) ' + (-144 - 24 + 16) + 'px ' + (-CROPS[k].row * 64 - (CROPS[k].fy * 2 - 16)) + 'px / 288px 704px no-repeat'; };\nvar PLOTS = [{ x: 440, y: 240, price: 0 }, { x: 584, y: 240, price: 0 }, { x: 728, y: 240, price: 250 }, { x: 440, y: 384, price: 500 }, { x: 584, y: 384, price: 750 }, { x: 728, y: 384, price: 1000 }, { x: 440, y: 528, price: 1500 }, { x: 584, y: 528, price: 2000 }, { x: 728, y: 528, price: 3000 }];\nvar WEEK = { Ana: [2450, 14], Bea: [1980, 19], Cleo: [3120, 9], Dani: [860, 6], Esha: [1540, 12], you: [1200, 10] };\nvar FRIENDS = [{ name: 'Ana', h: 4, hc: 0, e: 0, ec: 4, o: 3, oc: 6, sk: 1 }, { name: 'Bea', h: 3, hc: 3, e: 5, ec: 3, o: 6, oc: 0, sk: 6 }, { name: 'Cleo', h: 2, hc: 4, e: 3, ec: 0, o: 4, oc: 8, sk: 9 }, { name: 'Dani', h: 6, hc: 8, e: 2, ec: 6, o: 1, oc: 10, sk: 2 }, { name: 'Esha', h: 7, hc: 1, e: 1, ec: 9, o: 7, oc: 4, sk: 4 }];\n"
RENDER = r'''  constructor(props) {
    super(props);
    var start = props.start || 'loading';
    this.state = Object.assign({ chatSeen: false, draft: '', reactFor: -1, msgs: [{ who: 'Ana', t: '9:12', text: 'Morning! My strawberries are almost ready', r: { heart: 2 } }, { who: 'Bea', t: '9:15', text: 'Come see my tomatoes, they are HUGE', r: { star: 1, laugh: 1 } }, { who: 'Cleo', t: '9:20', text: 'Who is buying sunflower seeds first?', r: {} }, { who: 'you', t: '9:24', text: 'Me!! saving up for the unlock', r: { laugh: 2 } }, { who: 'Dani', t: '9:31', text: 'Esha your flower crown is so cute', r: { flower: 1 } }, { who: 'Esha', t: '9:33', text: 'Thank you!! visit my garden later', r: { heart: 3 } }], care: null, seeds: { strawberry: 2, rose: 1 }, bag: { strawberry: 9, rose: 6 }, owned: { strawberry: true, rose: true }, shopOpen: false, shopTab: 'sell', shopConfirm: '', now: Date.now(), plots: [{ crop: 'rose', stage: 2, need: 'bugs', asked: true, readyAt: Date.now() + 75000 }, { crop: 'strawberry', stage: 1, need: 'water', asked: true, readyAt: Date.now() + 40000 }, null, null, null, null, null, null, null], basket: 0, unlocked: [true, true, false, false, false, false, false, false, false], unlockAsk: -1, justUnlocked: -1, toast: '', ax: 180, ay: 210, walking: false, dur: 0, tool: 0, progress: start === 'loading' ? 0 : 100 }, startState(start), { name: (start === 'loading' || start === 'name') ? '' : 'Mira',
      skin: { color: 3 }, hair: { style: 1, color: 6 }, eyes: { style: 1, color: 0 }, outfit: { style: 0, color: 4 } });
  }
  componentDidUpdate(prev) {
    if (prev.start !== this.props.start && this.props.start) {
      var st = this.props.start;
      this.setState(startState(st));
      if (st === 'loading') this.startLoad();
    }
  }
  componentWillUnmount() { clearTimeout(this.replyTimer); clearInterval(this.swingTimer); clearTimeout(this.seedPopTimer); clearInterval(this.growTimer); clearTimeout(this.hfxTimer); clearTimeout(this.bumpTimer); clearTimeout(this.careTimer); for (var k in (this.needTimers || {})) clearTimeout(this.needTimers[k]); clearTimeout(this.enterTimer); clearInterval(this.loadTimer); clearTimeout(this.openTimer); clearTimeout(this.toastTimer); clearTimeout(this.walkTimer); clearTimeout(this.unlTimer); clearInterval(this.joyTimer); clearTimeout(this.fxTimer); clearInterval(this.countTimer); clearTimeout(this.popTimer); }
  joyRead(e) {   // knob offset (max 28 px) and a unit direction from the pointer position
    var r = e.currentTarget.getBoundingClientRect(), k = 96 / r.width;
    var dx = (e.clientX - (r.left + r.width / 2)) * k, dy = (e.clientY - (r.top + r.height / 2)) * k;
    var m = Math.sqrt(dx * dx + dy * dy), lim = Math.min(m, 28), ux = m ? dx / m : 0, uy = m ? dy / m : 0;
    this.joyDir = m > 6 ? [ux, uy] : [0, 0];
    this.setState({ knob: [Math.round(ux * lim / 4) * 4, Math.round(uy * lim / 4) * 4] });
  }
  joyTick() {   // walk in the stick direction; slide along obstacles instead of passing through them
    if (this.state.care) return;
    var s = this.state, d = this.joyDir || [0, 0];
    if (!d[0] && !d[1]) { if (s.walking) this.setState({ walking: false }); return; }
    var step = 11, nx = s.ax + d[0] * step, ny = s.ay + d[1] * step;
    var ok = function (x, y) { return x > 30 && x < 1250 && y > 40 && y < 690 && !NAV.isBlocked(x, y); };
    if (!ok(nx, ny)) { if (ok(nx, s.ay)) ny = s.ay; else if (ok(s.ax, ny)) nx = s.ax; else { nx = s.ax; ny = s.ay; } }
    this.setState({ ax: Math.round(nx), ay: Math.round(ny), dur: 0.055, walking: nx !== s.ax || ny !== s.ay, face: d[0] > 0.3 ? 1 : d[0] < -0.3 ? -1 : (s.face || 1) });
  }
  care(i, kind) {   // walk straight to the nearer side of the plot, face it, work each row bottom to top
    var self = this, p = PLOTS[i], st = this.state.plots[i];
    if (!st || this.state.care) return;
    if (kind === 'harvest' ? (st.stage < 3 || st.need) : st.need !== kind) return;
    var right = this.state.ax > p.x + 56, sx = right ? p.x + 128 : p.x - 16, fc = right ? -1 : 1;
    var rows = [p.y + 88, p.y + 56, p.y + 24], q = [];
    var move = function (x, y) { q.push(function () {
      var s = self.state, secs = Math.max(0.05, Math.sqrt(Math.pow(x - s.ax, 2) + Math.pow(y - s.ay, 2)) / 200);
      clearInterval(self.swingTimer); self.setState({ ax: x, ay: y, dur: secs, walking: true, face: fc, careAct: false, swing: 0 }); return secs * 1000; }); };
    var act = function (k) { q.push(function () {
      self.setState({ walking: false, face: fc, careStep: k, careAct: true, swing: 0 });
      clearInterval(self.swingTimer); self.swingTimer = setInterval(function () { self.setState({ swing: ((self.state.swing || 0) + 1) % 4 }); }, kind === 'harvest' ? 220 : 150);
      if (kind === 'harvest') self.pickRow(i, 2 - k);
      return kind === 'water' ? 1000 : 900; }); };
    rows.forEach(function (y, k) { if (k) move(sx, y); act(k); });
    var run = function (k) {
      if (k >= q.length) return self.careDone(i, kind, self.state.plots[i] || st);
      var ms = q[k](); clearTimeout(self.careTimer); self.careTimer = setTimeout(function () { run(k + 1); }, ms);
    };
    this.walk(sx, rows[0], function () {   // tools come out once she is beside the plot
      var cur = self.state.plots[i];
      if (!cur || self.state.care || (kind === 'harvest' ? (cur.stage < 3 || cur.need) : cur.need !== kind)) return;
      self.setState({ care: { plot: i, kind: kind }, careStep: -1, careAct: false, face: fc, dur: 0 });
      run(0);
    });
  }
  careDone(i, kind, st) {
    clearInterval(this.swingTimer);
    var self = this, nm = CROPS[st.crop].name;
    this.setState({ care: null, careStep: -1, careAct: false, walking: false });
    if (kind === 'harvest') {
      this.setPlot(i, null); this.setState({ harvests: (this.state.harvests || 0) + 1 });
      this.showToast((st.bonus ? '+10 ' : '+9 ') + nm.toLowerCase() + (st.bonus ? ' (+1 for caring)' : '') + ' ready to sell · tap the Shop');
      clearTimeout(this.hfxTimer); this.hfxTimer = setTimeout(function () { self.setState({ hfx: [] }); }, 1600);
      return;
    }
    var cur = this.state.plots[i] || st;
    this.setPlot(i, Object.assign({}, cur, { need: null, wet: kind === 'water', bonus: true }));   // caring earns +1 crop at harvest
    this.showToast((kind === 'water' ? 'Watered! ' : 'Bugs gone! ') + 'The ' + nm.toLowerCase() + ' are growing again');
  }
  pickRow(i, r) {   // the row's 3 crops pop up (+1) and fly into the basket counter
    var self = this, s = this.state, p = PLOTS[i], st = s.plots[i];
    var camX = -Math.max(0, Math.min(436, s.ax - 422)), camY = -Math.max(0, Math.min(330, s.ay - 230));
    var bg = cropIcon(st.crop);
    var extra = r === 0 && st.bonus;   // the caring bonus crop flies with the last row
    var add = (extra ? [0, 1, 2, 3] : [0, 1, 2]).map(function (c) {
      var x = p.x + 8 + Math.min(c, 2) * 32 + (c === 3 ? 16 : 0) + camX, y = p.y + 8 + r * 32 + camY - (c === 3 ? 24 : 0), d = c * 0.12;   // flies into the Shop button (top right)
      return { x: x + 'px', y: y + 'px', d: d + 's', f: (d + 0.38) + 's', tx: (542 - x) + 'px', ty: (22 - (y - 10)) + 'px', bg: bg };
    });
    this.setState({ hfx: (s.hfx || []).concat(add) });
    setTimeout(function () {
      var bag = Object.assign({}, self.state.bag); bag[st.crop] = (bag[st.crop] || 0) + add.length;
      self.setState({ bag: bag, basketBump: false });
      setTimeout(function () { self.setState({ basketBump: true }); clearTimeout(self.bumpTimer); self.bumpTimer = setTimeout(function () { self.setState({ basketBump: false }); }, 950); }, 30);
    }, 1350);
  }
  plant(i, crop) {
    var seeds = Object.assign({}, this.state.seeds); if (!seeds[crop]) return;
    seeds[crop]--; this.plantN = (this.plantN || 0) + 1;
    this.setState({ seeds: seeds }); this.setPlot(i, { crop: crop, stage: 0, need: null, asked: false, ask: this.plantN % 2 ? 'water' : 'bugs', readyAt: Date.now() + CROPS[crop].ms });
    this.showToast(CROPS[crop].name + ' planted · they’ll ask when they need you');
  }
  sell(keys) {   // sell crops from the basket; the coin burst flies into the counter
    var bag = Object.assign({}, this.state.bag), total = 0;
    keys.forEach(function (k) { total += (bag[k] || 0) * CROPS[k].sell; delete bag[k]; });
    if (!total) return;
    this.setState({ bag: bag, earned: (this.state.earned || 0) + total }); this.addCoins(total);
  }
  buySeed(k) {
    var s = this.state, c = CROPS[k], self = this;
    if (!s.owned[k]) {   // first a one-time unlock, tapped twice to confirm
      if (s.coins < c.unlock) return this.showToast('Not enough coins yet · sell some crops first');
      if (s.shopConfirm !== k) return this.setState({ shopConfirm: k });
      var o = Object.assign({}, s.owned); o[k] = true;
      this.setState({ owned: o, shopConfirm: '' }); this.addCoins(-c.unlock);
      return this.showToast(c.name + ' unlocked! Buy a packet to plant them');
    }
    if (s.coins < c.pack) return this.showToast('Not enough coins yet · sell some crops first');
    var sd = Object.assign({}, s.seeds); sd[k] = (sd[k] || 0) + 1;
    this.setState({ seeds: sd, seedPop: k, shopConfirm: '' }); this.addCoins(-c.pack);
    clearTimeout(this.seedPopTimer); this.seedPopTimer = setTimeout(function () { self.setState({ seedPop: '' }); }, 900);
  }
  react(idx, k) {   // toggle your reaction on a message
    var msgs = this.state.msgs.slice(), m = Object.assign({}, msgs[idx]), my = Object.assign({}, m.my || {}), r = Object.assign({}, m.r);
    my[k] = !my[k]; r[k] = (r[k] || 0) + (my[k] ? 1 : -1);
    m.my = my; m.r = r; msgs[idx] = m; this.setState({ msgs: msgs, reactFor: -1 });
  }
  send() {
    var self = this, text = (this.state.draft || '').trim(); if (!text) return;
    var d = new Date(), t = d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    var msgs = this.state.msgs.concat([{ who: 'you', t: t, text: text, r: {} }]), idx = msgs.length - 1;
    this.setState({ msgs: msgs, draft: '', reactFor: -1 });
    clearTimeout(this.replyTimer); this.replyTimer = setTimeout(function () {   // a friend hearts it a moment later
      var all = self.state.msgs.slice(); if (!all[idx]) return;
      var m = Object.assign({}, all[idx]); m.r = Object.assign({}, m.r); m.r.heart = (m.r.heart || 0) + 1; all[idx] = m; self.setState({ msgs: all });
    }, 1800);
  }
  setPlot(i, v) { var a = this.state.plots.slice(); a[i] = v; this.setState({ plots: a }); }
  startEdit(tab) {   // the profile is the avatar edit view: Me (name, options) plus the look tabs
    var s = this.state, cp = function (o) { return Object.assign({}, o); };
    this.setState({ editing: true, screen: tab, editBackup: { skin: cp(s.skin), hair: cp(s.hair), eyes: cp(s.eyes), outfit: cp(s.outfit), name: s.name, opts: s.opts } });
  }
  endEdit(save) {   // Save keeps everything; Cancel puts look, name and options back
    var b = this.state.editBackup || {};
    if (!save) this.setState({ skin: b.skin, hair: b.hair, eyes: b.eyes, outfit: b.outfit, name: b.name, opts: b.opts });
    else if (!(this.state.name || '').trim()) this.setState({ name: b.name });
    else this.setState({ name: this.state.name.trim() });
    this.setState({ screen: 'garden', editing: false, editBackup: null });
    if (save) this.showToast('Saved! Your circle will see the new you');
  }
  startEntering() {   // Confirm in the creator goes straight to "Opening your locket…" and then into the garden
    var self = this;
    this.setState({ dialog: false, screen: 'entering' });
    clearTimeout(this.enterTimer);
    this.enterTimer = setTimeout(function () { self.setState({ screen: 'garden', overlay: false, locket: 'closed', ax: 180, ay: 210, reward: 'pending', coins: 0 }); }, 2600);
  }
  walk(x, y, then) {
    if (this.state.care) return;   // busy tending a plot   // pathfind around plots, pond, cottage and trees, then walk the waypoints; the camera follows
    var self = this, s = this.state;
    var path = findPath(s.ax, s.ay, x, y);
    clearTimeout(this.walkTimer);
    if (!path.length) { if (then) then(); return; }
    var i = 0, px = s.ax, py = s.ay;
    var step = function () {
      if (i >= path.length) { self.setState({ walking: false }); if (then) then(); return; }
      var p = path[i++], d = Math.sqrt(Math.pow(p[0] - px, 2) + Math.pow(p[1] - py, 2)), secs = Math.max(0.05, d / 200);
      var fc = p[0] > px + 2 ? 1 : p[0] < px - 2 ? -1 : (self.state.face || 1);
      px = p[0]; py = p[1];
      self.setState({ ax: px, ay: py, dur: secs, walking: true, face: fc });
      self.walkTimer = setTimeout(step, secs * 1000);
    };
    step();
  }
  addCoins(n) {   // coins fly into the counter, it bumps, and the number counts up
    var self = this, from = this.state.coins, to = from + n, t0 = 600, steps = 20, k = 0;
    clearTimeout(this.fxTimer); clearInterval(this.countTimer); clearTimeout(this.popTimer);
    this.setState({ coins: to, coinsShown: from, coinFx: true, coinFly: n > 0, coinGain: n, coinPop: false });
    this.popTimer = setTimeout(function () {
      self.setState({ coinPop: true });
      self.countTimer = setInterval(function () {
        k++; self.setState({ coinsShown: k >= steps ? to : Math.round(from + (to - from) * k / steps) });
        if (k >= steps) { clearInterval(self.countTimer); self.setState({ coinsShown: null, coinPop: false }); }
      }, 45);
    }, t0);
    this.fxTimer = setTimeout(function () { self.setState({ coinFx: false }); }, 2100);
  }
  showToast(msg) { var self = this; this.setState({ toast: msg }); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(function () { self.setState({ toast: '' }); }, 2600); }
  componentDidMount() { var self = this; if (this.state.screen === 'loading') this.startLoad(); this.growTimer = setInterval(function () { self.growTick(); }, 1000); }
  growTick() {   // real time; the timer runs either way, whether or not the plant has been helped
    var s = this.state, now = Date.now(), a = s.plots.slice();
    a.forEach(function (st, i) {
      if (!st || st.stage >= 3 || !st.readyAt) return;
      var frac = 1 - (st.readyAt - now) / CROPS[st.crop].ms;
      var stage = Math.max(st.stage, frac >= 1 ? 3 : Math.min(2, Math.floor(frac * 3)));
      if (stage >= 3 && s.care && s.care.plot === i) return;   // let her finish the job first
      if (stage >= 1 && !st.asked) a[i] = Object.assign({}, st, { stage: stage, need: st.ask || 'water', asked: true });
      else if (stage !== st.stage) a[i] = Object.assign({}, st, { stage: stage, wet: false, need: stage >= 3 ? null : st.need });
    });
    this.setState({ plots: a, now: now });
  }
  startLoad() {   // fake load: uneven pixel-chunk steps, about 3 s
    var self = this, tick = 0;
    clearInterval(this.loadTimer);
    this.setState({ progress: 0 });
    this.loadTimer = setInterval(function () {
      tick++;
      var p = Math.min(100, self.state.progress + [3, 5, 2, 6, 4, 1, 5, 3][tick % 8]);
      self.setState({ progress: p });
      if (p >= 100) clearInterval(self.loadTimer);
    }, 90);
  }
  renderVals() {
    var self = this, s = this.state, sc = s.screen;
    var visitIdx = (s.visit || 1);
    var unlockedNow = sc === 'visit' ? PLOTS.map(function (p, i) { return i < [5, 3, 7, 4, 6][(visitIdx - 1) % 5]; }) : s.unlocked;
    var ask = s.unlockAsk >= 0 ? PLOTS[s.unlockAsk] : null;
    var STG = ['empty', 'seed', 'sprout', 'grow', 'berry', 'rose'];
    var STN = { empty: 'Empty soil', seed: 'Seeds planted', sprout: 'Sprout', grow: 'Growing', berry: 'Strawberries ready', rose: 'Roses ready' };
    var whoName = sc === 'visit' ? (FRIENDS[visitIdx - 1] || FRIENDS[0]).name : '';
    var CROP = CROPS;
    var plotState = function (i) {
      if (!unlockedNow[i]) return null;
      if (sc === 'visit') { var crops = ['tomato', 'sunflower', 'grapes', 'strawberry', 'apple', 'onion', 'blueberry', 'rose']; return { crop: crops[(i + visitIdx * 3) % 8], stage: (i * 3 + visitIdx) % 4 }; }
      return s.plots[i] || null;
    };
    var STAGE_NAME = ['seeds planted', 'sprouting', 'growing', 'ready!'];
    var cellsNow = [], sparksNow = [], timersNow = [];
    var clock = function (ms) {   // 0:42 · 12:05 · 1h29m
      var sec = Math.max(0, Math.ceil(ms / 1000));
      if (sec >= 3600) { var m = Math.floor((sec % 3600) / 60); return Math.floor(sec / 3600) + 'h' + (m < 10 ? '0' : '') + m + 'm'; }
      var ss = sec % 60; return Math.floor(sec / 60) + ':' + (ss < 10 ? '0' : '') + ss;
    };
    PLOTS.forEach(function (p, pi) {
      if (!unlockedNow[pi]) return;
      var st = plotState(pi), cr = s.care && s.care.plot === pi ? s.care.kind : '';
      var rowDone = function (r) { return !!cr && 2 - r <= s.careStep; };
      if (st) {
        var ready = st.stage >= 3, left = sc === 'visit' ? ((pi * 7 + visitIdx * 3) % 50 + 3) * 60000 : (st.readyAt || 0) - (s.now || Date.now());
        if (!ready && left <= 0 && sc !== 'visit') ready = true;
        var waiting = false;
        timersNow.push({ x: (p.x + 56) + 'px', y: (p.y + 112) + 'px', ready: ready, counting: !ready, bonus: !!st.bonus && sc === 'garden', tN: num(clock(left), 2),
          bg: ready ? '#D6F0C6' : waiting ? '#F1E6EE' : '#FFFBF6', col: waiting ? '#9C8399' : '#5A3A57',
          aria: CROP[st.crop].name + (ready ? ' ready to harvest' : ', ready in ' + clock(left)) });
      }
      if (st && st.stage >= 3 && !st.need && !cr) [[10, 4], [74, 18], [40, 50], [88, 70]].forEach(function (o, n) {   // ripe: twinkles, one after another
        sparksNow.push({ x: (p.x + o[0]) + 'px', y: (p.y + o[1]) + 'px', d: (n * 0.7 + pi * 0.35).toFixed(2) + 's' });
      });
      for (var k = 0; k < 9; k++) {
        (function (cx, cy, r) {
          var gone = !st || cr === 'harvest' && rowDone(r), wet = st && st.wet || cr === 'water' && rowDone(r);
          var col = !st ? 0 : st.need === 'water' && st.stage < 3 ? 4 : st.stage, ripe = !!st && st.stage >= 3 && !st.need;   // seeds, sprout, growing, ready, thirsty
          cellsNow.push({ x: cx + 'px', y: cy + 'px', px: (-col * 48) + 'px', py: st ? (-CROP[st.crop].row * 64) + 'px' : '0px', op: gone ? '0' : '1',
            cls: ripe && !gone && !cr ? 'lk-ripe' : '', dl: ((k % 3) * 0.14 + Math.floor(k / 3) * 0.09 + pi * 0.5).toFixed(2) + 's', wet: wet ? '0.35' : '0',
            aria: st ? CROP[st.crop].name + ', ' + STAGE_NAME[st.stage] + (st.need === 'water' ? ', thirsty' : st.need === 'bugs' ? ', has bugs' : '') : 'Empty soil',
            pick: function (e) { if (e && e.stopPropagation) e.stopPropagation(); self.walk(p.x + 56, p.y + 132); } });
        })(p.x + 8 + (k % 3) * 32, p.y + 8 + Math.floor(k / 3) * 32, Math.floor(k / 3));
      }
    });
    // which plot is the avatar standing beside?
    var near = -1, bestD = 1e9;
    PLOTS.forEach(function (p, i) {
      if (s.ax >= p.x - 28 && s.ax <= p.x + 140 && s.ay >= p.y - 30 && s.ay <= p.y + 160) {
        var d = Math.abs(s.ax - (p.x + 56)) + Math.abs(s.ay - (p.y + 132)); if (d < bestD) { bestD = d; near = i; }
      }
    });
    var reachNow = !s.care ? 0 : !s.careAct ? 1 : s.care.kind === 'bugs' ? [0, 1, 2, 1][s.swing || 0] : s.care.kind === 'water' ? 2 : [0, 2, 2, 0][s.swing || 0];
    var hd = (s.face < 0 ? -2 : 2) * reachNow;   // the hand (and whatever it holds) moves with her arm
    var boardNow = (function () {   // rank the circle for the open tab
      var col = (s.boardTab || 'coins') === 'coins' ? 0 : 1;
      var people = FRIENDS.map(function (f) { return { name: f.name, you: false, val: WEEK[f.name][col],
        av: function (full) { return self.compose(ITEMS.hair[f.h], ITEMS.eyes[f.e], ITEMS.outfit[f.o], { hair: f.hc, eyes: f.ec, outfit: f.oc, skin: f.sk }, false, 0); } }; });
      people.push({ name: s.name || 'You', you: true, val: WEEK.you[col] + (col === 0 ? (s.earned || 0) : (s.harvests || 0)),
        av: function () { return self.compose(ITEMS.hair[s.hair.style], ITEMS.eyes[s.eyes.style], ITEMS.outfit[s.outfit.style], self.colourIdx(s), false, 0); } });
      people.sort(function (a, b) { return b.val - a.val || (a.name < b.name ? -1 : 1); });
      var top = people[0].val || 1, medal = ['#C4873E', '#8E8AA6', '#B9785A'];
      var rows = people.map(function (q, i) {
        return { name: q.you ? 'You' : q.name, av: q.av(), rankN: num(i + 1, 3), valN: num(q.val, 3), rankCol: i < 3 ? medal[i] : '#765473',
          bar: Math.max(4, Math.round(q.val / top * 100)) + '%', barCol: q.you ? '#E98AA8' : i === 0 ? '#F2C46B' : '#CBB4EE',
          bg: q.you ? '#FCDCE6' : '#FFFBF6', fw: q.you ? 700 : 500, aria: (i + 1) + '. ' + (q.you ? 'You' : q.name) + ', ' + q.val + (col === 0 ? ' coins' : ' harvests') };
      });
      var spots = [{ r: 1, x: 8, h: 54 }, { r: 0, x: 96, h: 78 }, { r: 2, x: 184, h: 38 }];   // 2nd, 1st, 3rd
      var podium = spots.map(function (sp) {
        var q = people[sp.r];
        return { name: q.you ? 'You' : q.name, av: q.av(), rankN: num(sp.r + 1, 4), x: sp.x + 'px', bh: sp.h + 'px', ax: (sp.x + 6) + 'px', ab: (10 + sp.h - 6) + 'px',
          bg: ['#FFE7A8', '#E4E0F0', '#F4D2BF'][sp.r], first: sp.r === 0, cx: (sp.x + 28) + 'px', cb: (10 + sp.h - 6 + 92) + 'px' };
      });
      return { rows: rows, podium: podium };
    })();
    var faceCache = {};
    var faceOf = function (who) {   // avatar head for chat rows
      if (faceCache[who]) return faceCache[who];
      var f = who === 'you' ? null : FRIENDS.filter(function (q) { return q.name === who; })[0];
      faceCache[who] = f ? self.compose(ITEMS.hair[f.h], ITEMS.eyes[f.e], ITEMS.outfit[f.o], { hair: f.hc, eyes: f.ec, outfit: f.oc, skin: f.sk }, false, 0)
        : self.compose(ITEMS.hair[s.hair.style], ITEMS.eyes[s.eyes.style], ITEMS.outfit[s.outfit.style], self.colourIdx(s), false, 0);
      return faceCache[who];
    };
    var bagN = Object.keys(s.bag || {}).reduce(function (a, k) { return a + s.bag[k]; }, 0);
    var bugsNow = [], asksNow = [], careP = s.care ? PLOTS[s.care.plot] : null;
    if (sc === 'garden') PLOTS.forEach(function (p, i) {
      var st = plotState(i), caring = s.care && s.care.plot === i;
      if (!unlockedNow[i] || caring && st && st.need !== 'bugs') return;
      if (st && st.need === 'bugs') [[22, 22], [66, 40], [34, 70]].forEach(function (o, k) {
        bugsNow.push({ x: (p.x + o[0]) + 'px', y: (p.y + o[1]) + 'px', cls: !caring || s.careStep < 2 - k ? 'lk-cr' + (k + 1) : s.careStep === 2 - k && s.careAct ? 'lk-shoo' + (k + 1) : 'lk-gone' });
      });
      if (caring) return;
      var nm = st ? CROP[st.crop].name.toLowerCase() : '';
      var go = function (fn) { return function (e) { if (e && e.stopPropagation) e.stopPropagation(); fn(); }; };
      var at = function (dx, bg, w, h, label, pick, count) { asksNow.push({ x: (p.x + 56 + dx) + 'px', y: (p.y - 56) + 'px', bg: bg, w: w, h: h, label: label, pick: pick, hasCount: count != null, count: count, countN: num(count || '', 2), bw: w === '36px' ? '44px' : '40px', bh: h === '44px' ? '52px' : '40px' }); };
      var img = function (u, w, h) { return 'url(' + u + ') 0 0 / ' + w + ' ' + h + ' no-repeat'; };
      if (st && st.need === 'water') at(-20, img('/_blob/e4dcdf86d23adc54898cee8645544cea', '16px', '18px'), '16px', '18px', 'Water the ' + nm, go(function () { self.care(i, 'water'); }));
      else if (st && st.need === 'bugs') at(-20, img('/_blob/6b37ef638d2b2955094be11a7f7144e7', '24px', '24px'), '24px', '24px', 'Sweep the bugs off the ' + nm, go(function () { self.care(i, 'bugs'); }));
      else if (st && st.stage >= 3) at(-20, img('/_blob/0984951c77a94cb975b496e6457bafad', '28px', '28px'), '28px', '28px', 'Harvest the ' + nm, go(function () { self.care(i, 'harvest'); }));
      else if (!st && near === i && !s.walking) {   // the seed packets you own float above the empty plot
        var own = Object.keys(CROPS).filter(function (k) { return (s.seeds || {})[k] > 0; }).slice(0, 3);
        if (!own.length) at(-20, img('/_blob/0984951c77a94cb975b496e6457bafad', '28px', '28px'), '28px', '28px', 'No seeds left · buy some at the shop', function (e) { if (e && e.stopPropagation) e.stopPropagation(); self.setState({ shopOpen: true, shopTab: 'seeds' }); });
        own.forEach(function (k, n) {
          at(-22 + (n - (own.length - 1) / 2) * 56, packetIcon(k), '36px', '44px', 'Plant ' + CROPS[k].name.toLowerCase() + ', ' + s.seeds[k] + (s.seeds[k] === 1 ? ' packet' : ' packets'), function (e) { if (e && e.stopPropagation) e.stopPropagation(); self.plant(i, k); }, '×' + s.seeds[k]);
        });
      }
    });
    var toolBtn = function (i) {
      var on = s.tool === i;
      return { pressed: on ? 'true' : 'false', bg: on ? '#DCCBF2' : '#FFF4EA',
        shadow: on ? ring(INK, 4) + ', 0 8px 0 0 ' + INK + ', inset 4px 4px 0 0 #EEE6FA' : ring('#C9B3C5', 4) + ', 0 8px 0 0 #C9B3C5',
        pick: function () { self.setState({ tool: i }); } };
    };
    var STEPS = ['skin', 'hair', 'eyes', 'outfit'];
    var TITLES = { skin: 'Pick your skin tone', hair: 'Choose your hair', eyes: 'Choose your eyes', outfit: 'Pick an outfit' };
    var isMe = sc === 'me' && !!s.editing;
    var si = STEPS.indexOf(sc), isStep = si >= 0 || isMe;
    var go = function (to) { return function () { self.setState({ screen: to }); }; };
    var order = ['name'].concat(STEPS, ['done']);
    var oi = order.indexOf(sc);
    var noName = !s.name.trim();
    var t = isStep && !isMe ? sc : 'hair';
    var hasStyles = isStep && !isMe && t !== 'skin';
    var TH = { hair: ['1 0 32 31', 56, 54], eyes: ['8 13 18 10', 54, 30], outfit: ['4 24 26 24', 52, 48] }[t] || ['0 0 1 1', 1, 1];
    var sel = hasStyles ? s[t].style : 0;
    var items = hasStyles ? ITEMS[t].map(function (label, i) {
      var on = i === sel;
      var hs = ITEMS.hair[s.hair.style], es = ITEMS.eyes[s.eyes.style], os = ITEMS.outfit[s.outfit.style];
      if (t === 'hair') hs = label; else if (t === 'eyes') es = label; else os = label;
      return { label: label, selected: on, pressed: on ? 'true' : 'false', av: self.compose(hs, es, os, self.colourIdx(s)),
        bg: on ? '#DCCBF2' : '#FFF4EA',
        shadow: on ? ring(INK, 4) + ', 0 8px 0 0 ' + INK + ', inset 4px 4px 0 0 #EEE6FA' : ring('#E2D2DF', 4),
        pick: function () { var n = {}; n[t] = Object.assign({}, s[t], { style: i }); self.setState(n); } };
    }) : [];
    var list = COLOURS[t], ci = s[t].color;
    var swatches = list.map(function (c, i) {
      var on = i === ci;
      return { hex: c.hex, aria: c.name + (on ? ', selected' : ''), pressed: on ? 'true' : 'false',
        ring: on ? ring(INK, 4) : 'none', ringBg: on ? '#FFF4EA' : 'transparent',
        pick: function () { var n = {}; n[t] = Object.assign({}, s[t], { color: i }); self.setState(n); } };
    });
    var styleName = hasStyles ? ITEMS[t][sel] : '';
    var tabs = (s.editing ? ['me'] : []).concat(STEPS).map(function (id) {   // editing adds a Me tab (name, options)
      var on = id === sc, lbl = id === 'me' ? 'Me' : id.charAt(0).toUpperCase() + id.slice(1);
      return { label: lbl, icon: iconPath(ICONS[id], 'X'), accent: iconPath(ICONS[id], 'P'), pressed: on ? 'true' : 'false',
        h: on ? '48px' : '40px', mb: on ? '-4px' : '0px', bg: on ? '#FFFBF6' : '#DCCBF2', fw: on ? '700' : '500',
        shadow: on ? '0 -4px 0 0 ' + INK + ', -4px 0 0 0 ' + INK + ', 4px 0 0 0 ' + INK : ring(INK, 4) + ', inset 0 4px 0 0 #EEE6FA',
        flex: id === 'me' ? '0 0 64px' : '1 1 0', pick: function () { self.setState({ screen: id }); } };
    });
    var pips = STEPS.map(function (id, i) {
      return { bg: i < si ? '#F7B9CB' : (i === si ? INK : '#FFF4EA'), ring: ring(INK, 4) };
    });
    return {
      bgX: (isStep || sc === 'done') ? '-90px' : '0px', bgY: (isStep || sc === 'done') ? '-162px' : '0px',
      bgW: (isStep || sc === 'done') ? '1266px' : '844px', bgH: (isStep || sc === 'done') ? '588px' : '392px',
      isLoading: sc === 'loading', isName: sc === 'name', isStep: isStep, showAvatar: isStep,
      dialogOpen: isStep && !!s.dialog, isEntering: sc === 'entering', isWorld: sc === 'garden' || sc === 'visit', isOwn: sc === 'garden', isVisit: sc === 'visit', overlay: !!s.overlay,
      startGame: go('name'), restart: function () { self.setState({ screen: 'loading', dialog: false }); self.startLoad(); },
      loadW: Math.round(s.progress / 4) * 4 + '%', loadDone: s.progress >= 100, loading: s.progress < 100,
      loadText: (s.progress >= 100 ? 'Ready!' : s.progress < 30 ? 'Planting seeds…' : s.progress < 60 ? 'Watering the flowers…' : s.progress < 88 ? 'Polishing your locket…' : 'Almost ready…') + ' ' + s.progress + '%',
      closeDialog: function () { self.setState({ dialog: false }); },
      openLocket: function () { self.startEntering(); },
      coinsN: num(s.coinsShown != null ? s.coinsShown : s.coins, 4), coinsS: num(s.coinsShown != null ? s.coinsShown : s.coins, 3),
      coinGainN: num((s.coinGain > 0 ? '+' : '') + (s.coinGain || 0), 4),
      coins: s.coinsShown != null ? s.coinsShown : s.coins, coinFx: !!s.coinFx, coinGain: s.coinGain || 0, coinFly: !!s.coinFly, coinGainText: (s.coinGain > 0 ? '+' : '') + (s.coinGain || 0), coinGainColor: (s.coinGain || 0) < 0 ? '#B95C7C' : '#C4873E', coinPop: s.coinPop ? 'lk-bump' : '',
      rewardOpen: sc === 'garden' && s.reward === 'pending' && !s.overlay,
      claimReward: function () { self.setState({ reward: 'claimed' }); self.addCoins(1000); },
      days: [['1000', '/_blob/6ec3ad2228900a24fcbda9dc2c6ab26b', '1000 coins, your one-time welcome gift'], ['×3', 'pk:rose', '3 packets of rose seeds'], ['150', '/_blob/6ec3ad2228900a24fcbda9dc2c6ab26b', '150 coins'],
             ['×5', 'pk:strawberry', '5 packets of strawberry seeds'], ['Pot', '/_blob/e63fce7eda580d4f5ebd0dcd4005d28d', 'a flower pot decoration'], ['200', '/_blob/6ec3ad2228900a24fcbda9dc2c6ab26b', '200 coins'],
             ['Gold', 'pk:golden', 'a golden rose seed packet']].map(function (d, i) {
        var today = i === 0;
        var pk = d[1].indexOf('pk:') === 0;
        return { label: 'Day ' + (i + 1), dayN: num(i + 1, 2), ibg: pk ? packetIcon(d[1].slice(3)) : 'url(' + d[1] + ') 0 0 / 40px 40px no-repeat', iw: pk ? '36px' : '40px', ih: pk ? '44px' : '40px', amount: d[0], isNum: /^[0-9×+]+$/.test(d[0]), isText: !/^[0-9×+]+$/.test(d[0]), amountN: num(d[0], 2), icon: d[1], aria: 'Day ' + (i + 1) + ': ' + d[2] + (today ? ', ready to claim' : ''),
          bg: today ? '#F7B9CB' : '#FFF4EA', op: today ? '1' : '0.75',
          ring: today ? ring(INK, 4) + ', 0 8px 0 0 ' + INK : ring('#C9B3C5', 4) };
      }),
      locketClosed: s.locket !== 'open', locketOpen: s.locket === 'open', shakeClass: s.locket === 'opening' ? 'lk-shake' : '',
      crackLocket: function () {
        if (s.locket !== 'closed') return;
        self.setState({ locket: 'opening' });
        clearTimeout(self.openTimer);
        self.openTimer = setTimeout(function () { self.setState({ locket: 'open' }); }, 440);
      },
      members: [{ name: s.name || 'You', you: true, h: s.hair.style, hc: s.hair.color, e: s.eyes.style, ec: s.eyes.color, o: s.outfit.style, oc: s.outfit.color, sk: s.skin.color }].concat(FRIENDS).map(function (f, i) {
        return { name: f.name, you: !!f.you, x: (86 + i * 112) + 'px', y: (100 + [24, 8, 0, 0, 8, 24][i]) + 'px', delay: (0.5 + i * 0.1).toFixed(1) + 's',
          here: sc === 'visit' ? (!f.you && (s.visit || 1) === i) : !!f.you,   // the garden you are standing in right now
          frame: (sc === 'visit' ? (!f.you && (s.visit || 1) === i) : !!f.you) ? '#E98AA8' : '#C4873E',
          bg: f.you ? '#FCDCE6' : '#FFF3E8', aria: (f.you ? 'You. Go home to your garden' : 'Visit ' + f.name + "'s garden") + ((sc === 'visit' ? (!f.you && (s.visit || 1) === i) : !!f.you) ? ', you are here' : ''),
          av: self.compose(ITEMS.hair[f.h], ITEMS.eyes[f.e], ITEMS.outfit[f.o], { hair: f.hc, eyes: f.ec, outfit: f.oc, skin: f.sk }, false),
          pick: function () { self.setState({ overlay: false, locket: 'closed', screen: f.you ? 'garden' : 'visit', visit: i, ax: 180, ay: 210, walking: false }); } };
      }),
      hasToast: !!s.toast, toast: s.toast,
      showLocket: function () { self.setState({ overlay: true, locket: 'closed' }); },
      hideLocket: function () { self.setState({ overlay: false, locket: 'closed' }); },
      goHome: function () { self.setState({ screen: 'garden', ax: 180, ay: 210, walking: false }); },
      knobL: (28 + (s.knob ? s.knob[0] : 0)) + 'px', knobT: (28 + (s.knob ? s.knob[1] : 0)) + 'px',
      joyDown: function (e) {
        if (e.currentTarget.setPointerCapture && e.pointerId != null) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} }
        clearTimeout(self.walkTimer); self.joyOn = true; self.joyRead(e);
        clearInterval(self.joyTimer); self.joyTimer = setInterval(function () { self.joyTick(); }, 55);
      },
      joyMove: function (e) { if (self.joyOn) self.joyRead(e); },
      joyUp: function () { self.joyOn = false; self.joyDir = [0, 0]; clearInterval(self.joyTimer); self.setState({ knob: [0, 0], walking: false }); },
      walkTo: function (e) {
        var r = e.currentTarget.getBoundingClientRect();
        self.walk((e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 720 / r.height);
      },
      avLeft: (s.ax - 34) + 'px', avTop: (s.ay - 96) + 'px', shLeft: (s.ax - 16) + 'px', shTop: (s.ay - 4) + 'px',
      camX: -Math.max(0, Math.min(436, s.ax - 422)) + 'px', camY: -Math.max(0, Math.min(330, s.ay - 230)) + 'px',
      beds: PLOTS.map(function (p, i) { var open = unlockedNow[i];
        return { x: p.x + 'px', y: p.y + 'px', img: open ? '/_blob/5105341ec5f06d2673a2c1d4460211ed' : '/_blob/f0187f62063fa28b74c326196e404215', cls: s.justUnlocked === i ? 'lk-unlock' : '' }; }),
      cells: cellsNow,
      locks: PLOTS.map(function (p, i) { return { p: p, i: i }; }).filter(function (o) { return !unlockedNow[o.i]; }).map(function (o) {
        var p = o.p, i = o.i;
        return { x: p.x + 'px', y: p.y + 'px', priced: sc !== 'visit', isText: sc === 'visit', num: num(p.price, 2), label: sc === 'visit' ? 'Locked' : String(p.price),
          aria: sc === 'visit' ? 'Locked plot' : 'Locked plot. Unlock for ' + p.price + ' coins',
          pick: function (e) { if (e && e.stopPropagation) e.stopPropagation();
            if (sc === 'visit') { self.showToast('A locked plot · look only'); return; }
            self.walk(p.x + 56, p.y + 132, function () { self.setState({ unlockAsk: i }); }); } };
      }),
      unlockOpen: sc === 'garden' && s.unlockAsk >= 0,
      closeUnlock: function () { self.setState({ unlockAsk: -1 }); },
      cantAfford: ask ? s.coins < ask.price : false,
      unlockLabel: ask ? (s.coins >= ask.price ? 'Unlock · ' + ask.price : 'Need ' + (ask.price - s.coins) + ' more') : '',
      unlockPre: ask ? (s.coins >= ask.price ? 'Unlock' : 'Need') : '', unlockN: num(ask ? (s.coins >= ask.price ? ask.price : ask.price - s.coins) : 0, 4), unlockMore: !!ask && s.coins < ask.price,
      unlockBg: ask && s.coins >= ask.price ? '#F7B9CB' : '#F1E6EE',
      unlockShadow: ask && s.coins >= ask.price ? ring(INK, 4) + ', 0 8px 0 0 ' + INK + ', inset 0 4px 0 0 #FCDCE6, inset 0 -4px 0 0 #E98AA8' : ring('#C9B3C5', 4),
      unlockColor: ask && s.coins >= ask.price ? INK : '#765473',
      confirmUnlock: function () {
        if (!ask || s.coins < ask.price) return;
        var u = s.unlocked.slice(); u[s.unlockAsk] = true; self.setPlot(s.unlockAsk, null);
        var idx = s.unlockAsk;
        self.setState({ unlocked: u, unlockAsk: -1, justUnlocked: idx });
        self.addCoins(-ask.price);
        clearTimeout(self.unlTimer); self.unlTimer = setTimeout(function () { self.setState({ justUnlocked: -1 }); }, 900);
        self.showToast('Plot unlocked! 9 new spots to grow');
      }, avDur: (s.dur || 0).toFixed(2) + 's', walkClass: s.walking ? 'lk-walk' : '',
      wav: (function () {
        var tn = (s.walking || s.care) && s.face ? 1 : 0;
        var rc = !s.care ? 0 : !s.careAct ? 1 : s.care.kind === 'bugs' ? [0, 1, 2, 1][s.swing || 0] : s.care.kind === 'water' ? 2 : [0, 2, 2, 0][s.swing || 0];
        return self.compose(ITEMS.hair[s.hair.style], ITEMS.eyes[s.eyes.style], ITEMS.outfit[s.outfit.style], self.colourIdx(s), false, tn, rc);   // you always walk as yourself
      })(),
      fwav: (function () { var f = FRIENDS[(s.visit || 1) - 1] || FRIENDS[0]; return self.compose(ITEMS.hair[f.h], ITEMS.eyes[f.e], ITEMS.outfit[f.o], { hair: f.hc, eyes: f.ec, outfit: f.oc, skin: f.sk }, false, 0); })(),
      fwName: (FRIENDS[(s.visit || 1) - 1] || FRIENDS[0]).name, fwX: (262 - 34) + 'px', fwY: (150 - 96) + 'px', fwShX: (262 - 16) + 'px', fwShY: (150 - 4) + 'px',   // the friend stands by her cottage door
      wavFlip: (s.walking || s.care) && s.face < 0 ? 'matrix(-1 0 0 1 34 0)' : '',
      visitTitle: sc === 'visit' ? ((FRIENDS[(s.visit || 1) - 1] || FRIENDS[0]).name + '’s garden') : '',
      houseAlt: sc === 'visit' ? ((FRIENDS[(s.visit || 1) - 1] || FRIENDS[0]).name + '’s cottage') : 'Your cottage',
      plot: (function () {
        var STAGES = ['empty', 'seed', 'sprout', 'grow', 'berry', 'rose'];
        var LAYOUTS = [[5, 4, 3, 2, 1, 4, 0, 3], [4, 4, 5, 5, 3, 2, 3, 1], [5, 0, 2, 4, 3, 5, 1, 0], [2, 3, 4, 3, 5, 1, 4, 2], [3, 5, 5, 0, 4, 2, 1, 3], [1, 2, 3, 4, 5, 4, 3, 2]];
        var lay = LAYOUTS[sc === 'visit' ? (s.visit || 1) : 0];
        var NAMES = { empty: 'Empty soil', seed: 'Seeds planted', sprout: 'Sprout', grow: 'Growing', berry: 'Strawberries ready', rose: 'Roses ready' };
        var who = sc === 'visit' ? (FRIENDS[(s.visit || 1) - 1] || FRIENDS[0]).name : '';
        return lay.map(function (k, i) {
          var st = STAGES[k], ready = st === 'berry' || st === 'rose';
          return { pos: st === 'empty' ? '0px' : (-(k - 1) * 56) + 'px', op: st === 'empty' ? '0' : '1', aria: NAMES[st],
            pick: function () {
              if (sc === 'visit') { self.showToast(who + '’s ' + NAMES[st].toLowerCase() + ' · look only'); return; }
              var tool = s.tool;
              if (st === 'empty') self.showToast(tool === 0 ? 'Planting mini-game (designed next)' : 'Pick Seeds to plant here');
              else if (ready) self.showToast(tool === 2 ? 'Harvest mini-game (designed next)' : 'Ready! Pick the Basket to harvest');
              else self.showToast(tool === 1 ? 'Watering mini-game (designed next)' : 'Growing… pick Water to help it along');
            } };
        });
      })(),
      tool0: toolBtn(0), tool1: toolBtn(1), tool2: toolBtn(2),
      bugs: bugsNow, asks: asksNow, sparkles: sparksNow, timers: timersNow,
      toolFlip: s.face < 0 ? 'scaleX(-1)' : 'none',
      broomPos: (s.care && s.care.kind === 'bugs' && s.careAct ? -[0, 64, 128, 64][s.swing || 0] : -64) + 'px',   // tools mirror with her when she works from the right side
      holdBroom: !!(s.care && s.care.kind === 'bugs'), broomCls: s.careAct ? 'lk-brsw' : '', broomX: (s.face < 0 ? s.ax - 70 : s.ax + 6) + hd + 'px', broomY: (s.ay - 38) + 'px',
      holdCan: !!(s.care && s.care.kind === 'water'), canPos: s.careAct ? '-48px' : '0px', canX: (s.face < 0 ? s.ax - 42 : s.ax - 6) + hd + 'px', canY: (s.ay - 46) + 'px',
      pouring: !!(s.care && s.care.kind === 'water' && s.careAct), dripX: (s.face < 0 ? s.ax - 46 : s.ax + 30) + hd + 'px', dripY: (s.ay - 10) + 'px',
      holdBasket: !!(s.care && s.care.kind === 'harvest'), bkX: (s.face < 0 ? s.ax - 30 : s.ax + 2) + hd + 'px', bkY: (s.ay - 40) + 'px',
      holdAny: !!s.care, fistX: (s.face < 0 ? s.ax - 14 : s.ax + 8) + hd + 'px', fistY: (s.ay - 40) + 'px',
      hfx: s.hfx || [], shopHas: bagN > 0, shopCount: bagN, shopCountN: num(bagN, 2), shopPop: s.basketBump ? 'lk-bump' : '',
      shopLabel: 'Shop' + (bagN > 0 ? ', ' + bagN + ' crops ready to sell' : ''),
      openShop: function () { self.setState({ shopOpen: true, shopTab: bagN > 0 ? 'sell' : 'seeds', shopConfirm: '' }); },
      closeShop: function () { self.setState({ shopOpen: false, shopConfirm: '' }); },
      shopOpen: !!s.shopOpen && sc === 'garden',
      shopTabs: [['sell', 'Sell'], ['seeds', 'Seeds'], ['decor', 'Decor']].map(function (p) {
        var on = s.shopTab === p[0];
        return { label: p[1], sel: on ? 'true' : 'false', bg: on ? '#F7B9CB' : '#FFFBF6', drop: on ? '4px' : '8px', fw: on ? 700 : 500,
          hasN: p[0] === 'sell' && bagN > 0, n: bagN, nN: num(bagN, 2), pick: function () { self.setState({ shopTab: p[0], shopConfirm: '' }); } };
      }),
      tabSell: s.shopTab === 'sell', tabSeeds: s.shopTab === 'seeds', tabDecor: s.shopTab === 'decor',
      sellEmpty: bagN === 0, sellHas: bagN > 0,
      sellRows: Object.keys(CROPS).filter(function (k) { return (s.bag || {})[k] > 0; }).map(function (k) {
        var n = s.bag[k];
        return { name: CROPS[k].name, bg: cropIcon(k), n: n, each: CROPS[k].sell, total: n * CROPS[k].sell, nN: num('×' + n, 3), eachN: num(CROPS[k].sell, 2), totalN: num(n * CROPS[k].sell, 3), aria: 'Sell ' + n + ' ' + CROPS[k].name.toLowerCase() + ' for ' + n * CROPS[k].sell + ' coins',
          sell: function () { self.sell([k]); } };
      }),
      sellTotal: Object.keys(s.bag || {}).reduce(function (a, k) { return a + s.bag[k] * CROPS[k].sell; }, 0),
      sellTotalS: num(Object.keys(s.bag || {}).reduce(function (a, k) { return a + s.bag[k] * CROPS[k].sell; }, 0), 3),
      sellTotalB: num(Object.keys(s.bag || {}).reduce(function (a, k) { return a + s.bag[k] * CROPS[k].sell; }, 0), 3),
      sellAll: function () { self.sell(Object.keys(s.bag || {})); },
      seedCards: Object.keys(CROPS).filter(function (k) { return !CROPS[k].gift; }).map(function (k) {
        var c = CROPS[k], own = !!(s.owned || {})[k], have = (s.seeds || {})[k] || 0, conf = s.shopConfirm === k;
        return { name: c.name, icon: packetIcon(k), sell: c.sell, time: c.time, sellN: num(c.sell, 2), timeN: num(c.time, 2), haveN: num('×' + have, 2), priceN: num(own ? c.pack : c.unlock, 2), op: own ? '1' : '0.45', locked: !own, owned: own && have > 0, have: have,
          pop: s.seedPop === k ? 'lk-bump' : '', bg: own ? '#FFFBF6' : '#F1E6EE',
          verb: !own ? (conf ? 'Sure? Unlock' : 'Unlock') : 'Buy', price: own ? c.pack : c.unlock,
          btnBg: !own ? (conf ? '#F7B9CB' : '#DCCBF2') : '#FFE7A8',
          aria: own ? 'Buy a packet of ' + c.name.toLowerCase() + ' seeds for ' + c.pack + ' coins' : (conf ? 'Tap again to unlock ' : 'Unlock ') + c.name.toLowerCase() + ' for ' + c.unlock + ' coins',
          pick: function () { self.buySeed(k); } };
      }),
      openChat: function () { self.setState({ chatOpen: true, chatSeen: true, reactFor: -1 }); },
      closeChat: function () { self.setState({ chatOpen: false, reactFor: -1 }); },
      chatOpen: !!s.chatOpen && (sc === 'garden' || sc === 'visit'), chatUnread: !s.chatSeen,
      chatLabel: s.chatSeen ? 'Group chat' : 'Group chat, 2 new messages',
      chatWho: 'You, ' + FRIENDS.map(function (f) { return f.name; }).join(', '),
      chatFaces: [{ bg: '#FCDCE6', av: faceOf('you') }].concat(FRIENDS.map(function (f) { return { bg: '#FFF3E8', av: faceOf(f.name) }; })),
      chatRows: (s.msgs || []).map(function (m, idx) {
        var mine = m.who === 'you', my = m.my || {};
        var toggle = function (k) { return function () { self.react(idx, k); }; };
        return { dir: mine ? 'row-reverse' : 'row', align: mine ? 'flex-end' : 'flex-start', av: faceOf(m.who), faceBg: mine ? '#FCDCE6' : '#FFF3E8',
          name: mine ? 'You' : m.who, timeN: num(m.t, 2), text: m.text, bg: mine ? '#F7B9CB' : '#FFFBF6',
          aria: (mine ? 'You' : m.who) + ' at ' + m.t + ': ' + m.text + '. Tap to react',
          pick: function () { self.setState({ reactFor: s.reactFor === idx ? -1 : idx }); },
          hasReacts: Object.keys(m.r).some(function (k) { return m.r[k] > 0; }),
          reacts: Object.keys(m.r).filter(function (k) { return m.r[k] > 0; }).map(function (k) {
            return Object.assign(reactIcon(k), { nN: num(m.r[k], 2), bg: my[k] ? '#FCDCE6' : '#FFFBF6', pressed: my[k] ? 'true' : 'false',
              aria: m.r[k] + ' ' + REACT[k].name + (m.r[k] === 1 ? '' : 's') + (my[k] ? ', including yours' : ''), pick: toggle(k) });
          }),
          picking: s.reactFor === idx,
          picker: Object.keys(REACT).map(function (k) { return Object.assign(reactIcon(k), { bg: my[k] ? '#FCDCE6' : 'transparent', aria: 'React with a ' + REACT[k].name, pick: toggle(k) }); }) };
      }).reverse(),
      draft: s.draft || '', onDraft: function (e) { self.setState({ draft: (e.target.value || '').slice(0, 80) }); },
      sendBg: (s.draft || '').trim() ? '#F7B9CB' : '#F1E6EE',
      sendMsg: function () { self.send(); },
      soonBoard: function () { self.setState({ boardOpen: true, boardTab: 'coins' }); },
      closeBoard: function () { self.setState({ boardOpen: false }); },
      openProfile: function () { self.startEdit('me'); },
      closeProfile: function () { self.setState({ profileOpen: false, name: (s.name || '').trim() ? s.name.trim() : (s.nameBackup || 'Mira') }); },
      meAv: self.compose(ITEMS.hair[s.hair.style], ITEMS.eyes[s.eyes.style], ITEMS.outfit[s.outfit.style], self.colourIdx(s), false, 0),
      meFull: self.compose(ITEMS.hair[s.hair.style], ITEMS.eyes[s.eyes.style], ITEMS.outfit[s.outfit.style], self.colourIdx(s), false, 0),
      options: [['music', 'Music'], ['sounds', 'Sound effects'], ['alerts', 'Tell me when plants are ready']].map(function (o) {
        var opt = s.opts || { music: true, sounds: true, alerts: true }, on = opt[o[0]] !== false;
        return { label: o[1], on: on ? 'true' : 'false', track: on ? '#E98AA8' : '#E4DCE6', knob: on ? '24px' : '4px',
          pick: function () { var n = Object.assign({ music: true, sounds: true, alerts: true }, s.opts); n[o[0]] = !on; self.setState({ opts: n }); } };
      }),
      statH: num(WEEK.you[1] + (s.harvests || 0), 2), statP: num(s.unlocked.filter(Boolean).length + '/9', 2), statD: num(12, 2),
      boardOpen: !!s.boardOpen && sc === 'garden',
      boardTabs: [['coins', 'Coins'], ['harvests', 'Harvests']].map(function (p) {
        var on = (s.boardTab || 'coins') === p[0];
        return { label: p[1], sel: on ? 'true' : 'false', bg: on ? '#F7B9CB' : '#FFFBF6', drop: on ? '4px' : '8px', fw: on ? 700 : 500, pick: function () { self.setState({ boardTab: p[0] }); } };
      }),
      isCoinsBoard: (s.boardTab || 'coins') === 'coins', isHarvestBoard: s.boardTab === 'harvests',
      resetN: num('3d', 2),
      boardNote: (s.boardTab || 'coins') === 'coins' ? 'Coins earned from selling this week · gift coins don’t count · resets every Monday' : 'Plots harvested this week · resets every Monday',
      boardListLabel: (s.boardTab || 'coins') === 'coins' ? 'Coins earned this week' : 'Plots harvested this week',
      boardRows: boardNow.rows, podium: boardNow.podium,
      soonInvite: function () { self.showToast('Invite a friend (designed later)'); },
      next: function () { if (sc === 'name' && noName) return; if (sc === 'name') self.setState({ screen: 'skin' }); else if (s.editing) self.endEdit(true); else self.startEntering(); },
      cancelEdit: function () { self.endEdit(false); },
      editing: !!s.editing, confirmLabel: s.editing ? 'Save' : 'Confirm',
      creatorHi: s.editing ? 'Looking good, ' + (s.name || 'you') + '!' : 'Hi, ' + s.name + '!', creatorTitle: s.editing ? 'Your profile' : 'Make your avatar',
      back: function () { self.setState({ screen: order[Math.max(oi - 1, 0)] }); },
      name: s.name, onName: function (e) { self.setState({ name: (e.target.value || '').slice(0, 14) }); },
      noName: noName,
      nextBg: noName ? '#F1E6EE' : '#F7B9CB',
      nextShadow: noName ? ring('#C9B3C5', 4) : ring(INK, 4) + ', 0 8px 0 0 ' + INK + ', inset 0 4px 0 0 #FCDCE6, inset 0 -4px 0 0 #E98AA8',
      nextColor: noName ? '#765473' : INK, nextCursor: noName ? 'default' : 'pointer',
      stepNo: si + 1, stepTitle: TITLES[t], pips: pips, tabs: tabs,
      isLast: sc === 'outfit', notLast: sc !== 'outfit', nextLabel: sc === 'outfit' ? 'Done' : 'Next',
      isMe: isMe, notMe: !isMe, tabIcon: s.editing ? '20px' : '28px', tabGap: s.editing ? '4px' : '8px', tabRowGap: s.editing ? '8px' : '12px', tabRowPad: s.editing ? '8px' : '16px',
      items: items, swatches: swatches, hasStyles: hasStyles, isSkin: t === 'skin', styleName: styleName,
      thumbBox: TH[0], thumbW: TH[1], thumbH: TH[2],
      colourTitle: hasStyles ? 'Colour' : 'Skin tone',
      colourLabel: hasStyles ? styleName + ' · ' + list[ci].name : list[ci].name,
      av0: this.avatar(s, false), av1: this.avatar(s, true),
      avLabel: 'Avatar preview: ' + ITEMS.hair[s.hair.style] + ' ' + COLOURS.hair[s.hair.color].name.toLowerCase() + ' hair, ' + ITEMS.outfit[s.outfit.style].toLowerCase() + ' in ' + COLOURS.outfit[s.outfit.color].name.toLowerCase()
    };
  }
}
'''

script = rd("script_block.html")
# props: start screen (a tweak lever, also used by the per-screen preview artboards)
script = re.sub(r"data-props='[^']*'", "data-props='{\"start\":{\"editor\":\"enum\",\"options\":[\"loading\",\"name\",\"skin\",\"hair\",\"eyes\",\"outfit\",\"done\",\"entering\",\"garden\",\"reward\",\"home\",\"homeopen\",\"visit\"],\"default\":\"loading\"},\"$preview\":{\"width\":844,\"height\":390}}'", script, count=1)
# characters get a dark ink silhouette so they stand out from the softer-outlined world
script = script.replace("if (best) out[x + ',' + y] = [best, 4];", "if (best) out[x + ',' + y] = ['K', 0];")
a = script.index("  constructor(props) {"); b = script.index("  compose(hs, es, os, ci, breath, turn, reach) {")
c = script.index("  renderVals() {")
script = script[:a] + script[b:c] + RENDER + "</script>"
script = script.replace("/*AVATAR_DATA*/", rd("avatar_data.js") + FRIENDS_JS + NAV_JS + START_JS)
assert "['K', 0]" in script

m = rd("markup.html")
for k, v in [("R4", R4), ("PEN", PEN), ("ARROW_R", ARROW_R), ("ARROW_L", ARROW_L), ("TICK_LIGHT", tick("#FFFBF6")), ("TICK_DARK", tick("#5A3A57")),
             ("AVATAR_WORLD", AVATAR_WORLD), ("AVATAR_SVG", AVATAR), ("THUMB_SVG", THUMB), ("GARDEN4", GARDEN_URL), ("CLOUDS_URL", "/_blob/e7e2a0006857b4f4a9b6eaa498c9e520"), ("<!--EMBLEM-->", rd("emblem.svg.txt")), ("<!--SCRIPT-->", script)]:
    m = m.replace(k, v)
os.makedirs(os.path.join(HERE, "project"), exist_ok=True)
open(os.path.join(HERE, "project", "Main.dc.html"), "w", encoding="utf-8", newline="\n").write(m)

SCREENS = [("Loading", "loading"), ("Name", "name"), ("Skin", "skin"), ("Hair", "hair"), ("Eyes", "eyes"), ("Outfit", "outfit"), ("Entering", "entering"), ("Home", "home"), ("HomeOpen", "homeopen"), ("Garden", "garden"), ("Reward", "reward"), ("Visit", "visit")]
for i, (title, key) in enumerate(SCREENS):
    w = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title} screen</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<dc-import name="Main" start="{key}" hint-size="844px,390px"></dc-import>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":844,"height":390}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
    open(os.path.join(HERE, "project", f"Screen-{i}-{title}.dc.html"), "w", encoding="utf-8", newline="\n").write(w)
print("ok", len(m))
