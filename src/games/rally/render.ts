// The pseudo-3D road (ported from the mockup renderer in games/rally/gen_rally_mocks.py, made into segments so it has
// hills): every segment ahead of the camera is projected, and its band of rows is painted near to far — ground, rumble
// strips, road, lane marks — each row its own crisp 1 px strip. A road rising in front hides what's behind it (clip). Then
// the sprites (props, gift boxes, bows, karts) are drawn far to near, shrunk with distance. Art px; the canvas is shown at 2×.
import { type Frame, type ItemSprite, trackSkin, type TrackInfo } from './data';
import { drawSprite, type Img, type ItemArt, type KartArt, type TrackArt } from './sprites';
import { BOX_X } from './sim';
import { CURVE_K, heightAt, RW, SEG, type Track } from './track';

/** Where things sit on the canvas (art px): horizon row, the row your kart stands on, and the road's half-width there. */
export type View = { W: number; H: number; HY: number; kartY: number; kartHw: number };
export const ZP = 463; // world distance from the camera to your kart
const NEAR = 40, MAX_SEGS = 1200;

/** The race view for a canvas of W × H art px (W = 195): horizon at ~36 %, your kart above the controls. */
export function raceView(W: number, H: number): View {
  const kartY = H - 56, HY = Math.round(H * 0.355);
  return { W, H, HY, kartY, kartHw: 81 * (W / 195) };
}

export type DrawKart = { d: number; x: number; frame: Frame; art: KartArt; shield: boolean; boost: boolean; spin: boolean; charge: number };
export type DrawState = {
  camD: number; camX: number; skyX: number; t: number; // t: seconds, for little animations
  karts: DrawKart[]; // other karts
  me: DrawKart | null; // drawn at the fixed spot above the controls
  peels: { d: number; x: number }[];
  boxes: number[][] | null; time: number; // gift boxes (time each one is back) and the race clock
  speedLines: boolean;
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
const mixHex = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const HAZE = [0, 0.18, 0.35, 0.55];

type Palette = { road: string[][]; rumble: string[][]; ground: string[][]; lane: string[]; roadFar: string[][]; rumbleFar: string[]; groundFar: string[]; dots: string; check: string[] };
function palette(info: TrackInfo): Palette {
  const hz = (c: string) => HAZE.map((t) => mix(c, info.haze, t));
  return {
    road: info.road.map(hz), rumble: info.rumble.map(hz), ground: info.ground.map(hz), lane: hz(info.lane),
    roadFar: info.roadCycles ? info.road.map(hz) : [hz(mixHex(info.road[0], info.road[1], 0.5))],
    rumbleFar: hz(mixHex(info.rumble[0], info.rumble[1], 0.5)), groundFar: hz(mixHex(info.ground[0], info.ground[1], 0.5)),
    dots: info.dots, check: hz('#5A3A57'),
  };
}

type Spr = { z: number; img: Img | null; kart: DrawKart | null; x: number; y: number; s: number; clip: number; lift: number };

export function makeRenderer(track: Track, art: TrackArt, items: ItemArt, view: View) {
  const info = trackSkin(track.id), pal = palette(info), N = track.n;
  const { W, H, HY, kartY, kartHw } = view;
  const R = kartHw / RW; // px per world unit at the kart's row
  const P = R * ZP; // projection: px = world · P / z
  const CH = (kartY - HY) / R; // camera height
  const spriteK = kartHw / 81;
  const bz = new Float32Array(MAX_SEGS + 2), bx = new Float32Array(MAX_SEGS + 2), by = new Float32Array(MAX_SEGS + 2), clip = new Float32Array(MAX_SEGS + 2);
  const pool: Spr[] = Array.from({ length: 600 }, () => ({ z: 0, img: null, kart: null, x: 0, y: 0, s: 0, clip: 0, lift: 0 }));
  const order: Spr[] = [];
  const byZ = (a: Spr, b: Spr) => b.z - a.z;
  const skyFill = (() => { const c = document.createElement('canvas'); c.width = 1; c.height = 1; const g = c.getContext('2d')!; g.drawImage(art.sky, 0, 0, 1, 1, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; })();

  function draw(g: CanvasRenderingContext2D, st: DrawState) {
    g.imageSmoothingEnabled = false;
    const L = track.length;
    const camZ = ((((st.camD - ZP) % L) + L) % L);
    const base = Math.floor(camZ / SEG), basePct = camZ / SEG - base;
    const camY = heightAt(track, st.camD) + CH;

    // sky: its bottom edge on the horizon, scrolled sideways with the bends
    const sky = art.sky, sy0 = HY + 1 - sky.height;
    if (sy0 > 0) { g.fillStyle = skyFill; g.fillRect(0, 0, W, sy0); }
    const sx0 = -((((st.skyX % sky.width) + sky.width) % sky.width));
    for (let k = 0; k < 2; k++) g.drawImage(sky, Math.round(sx0 + k * sky.width), sy0);

    // project the boundaries of the segments ahead
    let X = 0, dX = -track.curve[base] * CURVE_K * SEG * SEG * basePct;
    let count = 0;
    for (let n = 0; n <= MAX_SEGS; n++) {
      const idx = (base + n) % N;
      const z = (base + n) * SEG - camZ;
      bz[n] = z; bx[n] = X;
      by[n] = z < NEAR ? 1e9 : HY + (camY - track.y[idx]) * (P / z);
      X += dX; dX += track.curve[idx] * CURVE_K * SEG * SEG;
      count = n;
    }

    // the road, near to far
    let maxy = H, last = 0;
    for (let n = 0; n < count; n++) {
      clip[n] = maxy;
      last = n;
      const z1 = bz[n], z2 = bz[n + 1];
      if (z2 < NEAR) continue;
      const y1 = by[n] > 1e8 ? H + 400 : by[n], y2 = by[n + 1];
      if (y2 >= maxy) continue;
      const top = Math.max(0, Math.ceil(y2)), bot = Math.min(maxy, Math.ceil(y1));
      maxy = top;
      if (bot <= top) { if (maxy <= 0) break; continue; }
      const zz1 = Math.max(NEAR, z1), s1 = P / zz1, s2 = P / z2;
      const cx1 = W / 2 + (bx[n] - st.camX) * s1, cx2 = W / 2 + (bx[n + 1] - st.camX) * s2;
      const hw1 = RW * s1, hw2 = RW * s2;
      const idx = (base + n) % N, stripe = idx >> 1;
      const dyFlat = (CH * P) / Math.max(NEAR, z1);
      const hz = dyFlat <= 4 ? 3 : dyFlat <= 9 ? 2 : dyFlat <= 16 ? 1 : 0;
      const far = y1 - y2 < 0.8;
      // ground
      g.fillStyle = far ? pal.groundFar[hz] : pal.ground[stripe % 2][hz];
      g.fillRect(0, top, W, bot - top);
      const span = y1 - y2 || 1;
      const rumble = far ? pal.rumbleFar[hz] : pal.rumble[stripe % pal.rumble.length][hz];
      const road = far ? pal.roadFar[info.roadCycles ? stripe % pal.roadFar.length : 0][hz] : pal.road[stripe % pal.road.length][hz];
      g.fillStyle = rumble;
      for (let r = top; r < bot; r++) {
        const t = Math.min(1, Math.max(0, (y1 - (r + 0.5)) / span)), cx = cx1 + (cx2 - cx1) * t, hw = (hw1 + (hw2 - hw1) * t) * 1.12;
        const a = Math.round(cx - hw), b = Math.round(cx + hw);
        if (b > a) g.fillRect(a, r, b - a, 1);
      }
      g.fillStyle = road;
      for (let r = top; r < bot; r++) {
        const t = Math.min(1, Math.max(0, (y1 - (r + 0.5)) / span)), cx = cx1 + (cx2 - cx1) * t, hw = hw1 + (hw2 - hw1) * t;
        const a = Math.round(cx - hw), b = Math.round(cx + hw);
        if (b > a) g.fillRect(a, r, b - a, 1);
      }
      if (idx < 2 && !far) { // the start line: a pink-and-ink chequer
        g.fillStyle = pal.check[hz];
        for (let r = top; r < bot; r++) {
          const t = Math.min(1, Math.max(0, (y1 - (r + 0.5)) / span)), cx = cx1 + (cx2 - cx1) * t, hw = hw1 + (hw2 - hw1) * t, bw = hw / 4;
          for (let k = (idx + (r - top < (bot - top) / 2 ? 0 : 1)) % 2; k < 8; k += 2) g.fillRect(Math.round(cx - hw + k * bw), r, Math.max(1, Math.round(bw)), 1);
        }
      } else if (!far && stripe % 2 === 0) { // lane marks
        g.fillStyle = pal.lane[hz];
        for (let r = top; r < bot; r++) {
          const t = Math.min(1, Math.max(0, (y1 - (r + 0.5)) / span)), cx = cx1 + (cx2 - cx1) * t, hw = hw1 + (hw2 - hw1) * t;
          const lw = Math.max(1, Math.round(hw * 0.035));
          g.fillRect(Math.round(cx - hw / 3 - lw / 2), r, lw, 1);
          g.fillRect(Math.round(cx + hw / 3 - lw / 2), r, lw, 1);
        }
      }
      // little flecks on the ground (petals, shells, sparkles), fixed in the world
      if (!far && hz < 2) {
        const h = ((idx * 2654435761) >>> 0) / 4294967296;
        if (h < 0.7) {
          const sideK = h < 0.35 ? -1 : 1, xw = sideK * RW * (1.3 + ((h * 7.31) % 1) * 4.5);
          const dx = Math.round(cx1 + xw * s1), dy = bot - 1;
          if (dx >= 0 && dx < W - 1) {
            g.fillStyle = pal.dots;
            const sz = dyFlat > 170 ? 2 : 1;
            g.fillRect(dx, dy - sz + 1, sz + (dyFlat > 110 ? 1 : 0), sz);
          }
        }
      }
      if (maxy <= 0) break;
    }
    if (maxy > HY + 1) { g.fillStyle = pal.groundFar[3]; g.fillRect(0, HY + 1, W, maxy - HY - 1); }

    // sprites, far to near
    let ns = 0;
    const put = (n: number, pct: number, xw: number, img: Img | null, kart: DrawKart | null, s: number, lift = 0) => {
      if (ns >= pool.length) return;
      // a kart level with you (the shared starting line, or a rival alongside) sits just in front of the camera instead
      // of being dropped, so the whole grid shows at the start
      let z = bz[n] + pct * SEG;
      if (z < NEAR) { if (!kart || z < NEAR - 60) return; z = NEAR; }
      const sc = P / z, X0 = bx[n] + (bx[n + 1] - bx[n]) * pct, y0 = by[n] > 1e8 ? by[n + 1] : by[n] + (by[n + 1] - by[n]) * pct;
      const o = pool[ns++];
      o.z = z; o.img = img; o.kart = kart; o.x = W / 2 + (X0 + xw - st.camX) * sc; o.y = y0; o.clip = clip[n]; o.lift = lift;
      o.s = s < 0 ? (-s * RW * sc) / (img ? img.width : 1) : (spriteK * ZP) / z * s;
    };
    const at = (pos: number) => { const p = ((pos % L) + L) % L, s = Math.floor(p / SEG); return { n: (s - base + N) % N, pct: p / SEG - s }; };
    for (let n = 0; n < last; n++) {
      const idx = (base + n) % N, ps = track.props[idx];
      if (ps) for (const p of ps) {
        const img = art.props[p.name];
        if (!img) continue;
        if (p.kind === 'overhead') put(n, 0, 0, img, null, -2.5);
        else put(n, 0, p.x, img, null, 1, p.kind === 'float' ? p.lift + Math.sin(st.t * 1.3 + idx) * 4 : 0);
      }
      if (idx === 0) put(n, 0, 0, items.finish_gate, null, -2.5);
    }
    if (st.boxes) {
      const boxImg = Math.floor(st.t * 3) % 2 ? items.box_1 : items.box_0;
      track.boxRows.forEach((seg, row) => {
        const n = (seg - base + N) % N;
        if (n >= last) return;
        BOX_X.forEach((xw, i) => { if (st.boxes![row][i] <= st.time) put(n, 0, xw, boxImg, null, 1, Math.round(Math.sin(st.t * 4 + i) * 1.5)); });
      });
    }
    for (const p of st.peels) { const a = at(p.d); if (a.n < last) put(a.n, a.pct, p.x, items.bow_on_road, null, 1); }
    for (const k of st.karts) { const a = at(k.d); if (a.n < last) put(a.n, a.pct, k.x, null, k, 1); }

    order.length = 0;
    for (let i = 0; i < ns; i++) order.push(pool[i]);
    order.sort(byZ);
    let meDrawn = !st.me;
    for (const o of order) {
      if (!meDrawn && o.z < ZP) { drawMe(g, st); meDrawn = true; }
      if (o.kart) { drawKart(g, o.kart, o.x, o.y, o.s, o.clip, st.t); continue; }
      if (!o.img || o.s * o.img.height < 3) continue;
      drawSprite(g, o.img, o.x, o.y - o.lift * o.s, o.s, o.lift ? 1e9 : o.clip);
    }
    if (!meDrawn) drawMe(g, st);
    if (st.speedLines) speedLines(g, st.t);
  }

  function drawKart(g: CanvasRenderingContext2D, k: DrawKart, x: number, y: number, s: number, clipY: number, t: number) {
    if (s * 48 < 3) return;
    const shake = k.spin ? Math.round(Math.sin(t * 60) * 2 * s) : 0;
    if (s >= 0.55) drawSprite(g, k.art.big[k.frame], x + shake, y, s, clipY);
    else drawSprite(g, k.art.small[k.frame === 3 ? 1 : k.frame === 4 ? 2 : k.frame], x + shake, y, s * 2, clipY);
    if (k.boost && s > 0.3) drawSprite(g, Math.floor(t * 12) % 2 ? items.boost_puff_1 : items.boost_puff_0, x, y + 2 * s, s, clipY);
    if (k.shield) drawSprite(g, items.bubble_shield, x, y + 4 * s, s, clipY);
  }

  function drawMe(g: CanvasRenderingContext2D, st: DrawState) {
    const k = st.me!;
    const x = W / 2, y = kartY + (k.spin ? 0 : Math.floor(st.t * 10) % 7 === 0 ? -1 : 0);
    if (k.boost) {
      const p = Math.floor(st.t * 14) % 2 ? items.boost_puff_1 : items.boost_puff_0;
      drawSprite(g, p, x - 18 * spriteK, y + 4, spriteK);
      drawSprite(g, p, x + 18 * spriteK, y + 4, spriteK);
    }
    drawKart(g, k, x, y, spriteK, 1e9, st.t);
    if (k.charge > 0.45 && k.frame >= 3) { // charged drift: sparkles at the back wheels (gold when it's a big one)
      const sp: ItemSprite[] = ['sparkle_0', 'sparkle_1', 'sparkle_2', 'sparkle_3'];
      const f = Math.floor(st.t * 16) % 4, big = k.charge > 1.4;
      for (const dx of [-24, 24]) drawSprite(g, items[sp[(f + (dx > 0 ? 2 : 0)) % 4]], x + dx * spriteK + (big ? Math.sin(st.t * 40) * 2 : 0), y + 2, spriteK * (big ? 1.2 : 0.9));
    }
  }

  function speedLines(g: CanvasRenderingContext2D, t: number) {
    const lines: [number, number, ItemSprite][] = [[12, 0.0, 'speed_line_0'], [30, 0.4, 'speed_line_1'], [W - 14, 0.2, 'speed_line_0'], [W - 32, 0.7, 'speed_line_2'], [48, 0.85, 'speed_line_2'], [W - 50, 0.55, 'speed_line_1']];
    for (const [x, ph, k] of lines) {
      const f = (t * 2.6 + ph) % 1, y = HY + 20 + f * (H - HY);
      g.globalAlpha = 0.85;
      g.drawImage(items[k], Math.round(x + (x < W / 2 ? -1 : 1) * f * 14), Math.round(y));
      g.globalAlpha = 1;
    }
  }

  return { draw, view };
}
export type Renderer = ReturnType<typeof makeRenderer>;
