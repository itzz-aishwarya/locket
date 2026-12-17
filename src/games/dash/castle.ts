// The finish's art (decision 103), drawn in code at art resolution: the tall flagpole and its flag, the castle at the
// end of every level (each world in its own colours; the door and windows light up when you go in), the Star Shot
// power-up and the little stars it throws, and the big heart when your prince or princess comes out to meet you.
import { isStarWorld, type World } from './assets';
import { CASTLE_H, CASTLE_W } from './engine';

const INK = '#5A3A57';
type Pal = { wall: string; shade: string; roof: string; roofD: string; flag: string };
const PAL: Record<World, Pal> = {
  candy: { wall: '#FFF2F6', shade: '#F2C9D9', roof: '#F7A8C4', roofD: '#E07FA3', flag: '#F06C9B' },
  berry: { wall: '#FFF5EE', shade: '#F2CFC8', roof: '#E8536A', roofD: '#C23F55', flag: '#E8536A' },
  tea: { wall: '#FFF6E6', shade: '#EAD6B6', roof: '#9FCB95', roofD: '#76A86C', flag: '#76A86C' },
  moon: { wall: '#EEE8F8', shade: '#CDC1E6', roof: '#9B7BD6', roofD: '#7A5BB8', flag: '#9B7BD6' },
  sky: { wall: '#EEF2F7', shade: '#C3CCDA', roof: '#5C86C4', roofD: '#3F67A3', flag: '#5C86C4' },
  jungle: { wall: '#F1ECDA', shade: '#D1C7A4', roof: '#6FBF92', roofD: '#4E9A6F', flag: '#4E9A6F' },
  cove: { wall: '#F5EAD7', shade: '#D8C3A1', roof: '#C25E43', roofD: '#97432E', flag: '#C25E43' },
  forest: { wall: '#E2DEEC', shade: '#B6AECB', roof: '#55658A', roofD: '#3C4868', flag: '#7FA3D1' },
};
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const grid = (g: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, ox: number, oy: number, s = 1) =>
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(ox + x * s, oy + y * s, s, s); } }));

// ---------- the castle ----------
const castles = new Map<string, HTMLCanvasElement>();
/** The castle (CASTLE_W × CASTLE_H, standing on its bottom edge); `lit` when you've gone in. */
export function castleArt(world: World, lit: boolean): HTMLCanvasElement {
  const key = `${world}${lit ? 1 : 0}`;
  const hit = castles.get(key);
  if (hit) return hit;
  const P = PAL[world], c = canvas(CASTLE_W, CASTLE_H), g = c.getContext('2d')!;
  const H = CASTLE_H;
  const box = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); };
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const bricks = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = P.shade;
    for (let i = 0; i < (w * h) / 70; i++) { const bx = x + 2 + Math.floor(rnd() * (w - 8)), by = y + 2 + Math.floor(rnd() * (h - 5)); g.fillRect(bx, by, 5, 2); }
    g.fillRect(x + w - 2, y, 2, h); // the shaded right side
  };
  const cone = (cx: number, tip: number, base: number, half: number) => {
    for (let y = tip; y < base; y++) {
      const hw = Math.max(1, Math.round(((y - tip + 1) / (base - tip)) * half));
      g.fillStyle = INK; g.fillRect(cx - hw - 1, y, hw * 2 + 2, 1);
      g.fillStyle = P.roof; g.fillRect(cx - hw, y, hw, 1);
      g.fillStyle = P.roofD; g.fillRect(cx, y, hw, 1);
      if ((y - tip) % 4 === 3 && hw > 2) { g.fillStyle = P.roofD; g.fillRect(cx - hw + 1, y, hw - 1, 1); }
    }
    g.fillStyle = INK; g.fillRect(cx - half - 1, base, half * 2 + 2, 1);
    // a little pennant on the tip
    g.fillStyle = INK; g.fillRect(cx, tip - 7, 1, 7);
    g.fillStyle = P.flag; g.fillRect(cx + 1, tip - 7, 4, 2); g.fillRect(cx + 1, tip - 5, 2, 1);
  };
  const window_ = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = INK; g.fillRect(x - 1, y, w + 2, h + 1); g.fillRect(x, y - 1, w, 1);
    g.fillStyle = lit ? '#FFE6A1' : '#6E5A8A'; g.fillRect(x, y, w, h);
    if (lit) { g.fillStyle = '#FFFFFF'; g.fillRect(x, y, 1, 2); }
  };
  // the middle tower, behind
  box(31, 26, 18, 30, P.wall); bricks(31, 26, 18, 30); cone(40, 10, 26, 12);
  window_(38, 33, 4, 6);
  // the keep with its battlements
  box(12, 46, 56, H - 47, P.wall); bricks(12, 46, 56, H - 47);
  for (let k = 0; k < 6; k++) box(12 + k * 10, 40, 6, 6, P.wall);
  // the side towers
  for (const tx of [0, 60]) { box(tx + 1, 34, 18, H - 35, P.wall); bricks(tx + 1, 34, 18, H - 35); }
  cone(10, 16, 34, 12); cone(70, 16, 34, 12);
  window_(7, 46, 5, 8); window_(68, 46, 5, 8); window_(7, 66, 5, 8); window_(68, 66, 5, 8);
  window_(21, 58, 4, 6); window_(55, 58, 4, 6);
  // the door: an arch in a stone frame, glowing warm once you're inside
  const dx = 32, dw = 16, dy = H - 24;
  g.fillStyle = P.shade; g.fillRect(dx - 3, dy - 3, dw + 6, H - dy + 3);
  g.fillStyle = INK; g.fillRect(dx - 1, dy + 2, dw + 2, H - dy - 2); g.fillRect(dx + 1, dy, dw - 2, 2); g.fillRect(dx + 3, dy - 1, dw - 6, 1);
  g.fillStyle = lit ? '#FFE6A1' : '#3B2640';
  g.fillRect(dx, dy + 3, dw, H - dy - 3); g.fillRect(dx + 2, dy + 1, dw - 4, 2); g.fillRect(dx + 4, dy, dw - 8, 1);
  if (lit) { g.fillStyle = '#FFF6D8'; g.fillRect(dx + 4, dy + 4, dw - 8, H - dy - 4); }
  else { g.fillStyle = '#5A3A57'; g.fillRect(dx + dw / 2, dy + 2, 1, H - dy - 2); g.fillStyle = '#FFD86A'; g.fillRect(dx + dw / 2 - 3, dy + 13, 2, 2); g.fillRect(dx + dw / 2 + 2, dy + 13, 2, 2); }
  // a heart (or a star) banner over the door
  const emblem = isStarWorld(world) ? STAR5 : HEART5;
  box(dx + 4, dy - 12, 8, 8, P.flag);
  grid(g, emblem, { W: '#FFFFFF' }, dx + 5, dy - 11);
  castles.set(key, c);
  return c;
}

// ---------- the flagpole ----------
const HEART5 = ['.W.W..', 'WWWWW.', 'WWWWW.', '.WWW..', '..W...'];
const STAR5 = ['..W...', 'WWWWW.', '.WWW..', '.W.W..', 'W...W.'];
const BALL = ['..KKKK..', '.KYYWYK.', 'KYYYYWYK', 'KYYYYYYK', 'KYYYYYYK', 'KOYYYYOK', '.KOOOOK.', '..KKKK..'];

/** The pole (x is its left edge in canvas px) from `top` down to `ground`, with its gold ball and a little plinth. */
export function drawPole(g: CanvasRenderingContext2D, x: number, top: number, ground: number) {
  g.fillStyle = INK; g.fillRect(x, top, 4, ground - top);
  g.fillStyle = '#FFFFFF'; g.fillRect(x + 1, top, 2, ground - top);
  g.fillStyle = '#DCCFE0'; g.fillRect(x + 2, top, 1, ground - top);
  grid(g, BALL, { K: INK, Y: '#FFD86A', W: '#FFFFFF', O: '#E7B443' }, x - 2, top - 7);
  g.fillStyle = INK; g.fillRect(x - 4, ground - 5, 12, 5);
  g.fillStyle = '#E6DCE8'; g.fillRect(x - 3, ground - 4, 10, 4);
}

/** The flag hanging from the pole's left side (y is its top), waving between two frames. */
export function drawFlag(g: CanvasRenderingContext2D, world: World, poleX: number, y: number, frame: number) {
  const P = PAL[world], w = 20, h = 14;
  for (let i = 0; i < h; i++) {
    const len = Math.round(w - Math.abs(i - (h - 1) / 2) * 2.6) - (frame && i % 4 < 2 ? 1 : 0);
    g.fillStyle = INK; g.fillRect(poleX - len - 1, y + i, len + 1, 1);
    g.fillStyle = i < 2 || i > h - 3 ? INK : P.flag; g.fillRect(poleX - len + (i < 2 || i > h - 3 ? 0 : 1), y + i, len - 1, 1);
  }
  g.fillStyle = INK; g.fillRect(poleX - w - 1, y + h / 2 - 1, 2, 2);
  grid(g, isStarWorld(world) ? STAR5 : HEART5, { W: '#FFFFFF' }, poleX - 10, y + 4);
}

// ---------- Star Shot ----------
const STAR_ITEM = ['......K......', '.....KYK.....', '.....KYK.....', '....KYWYK....', 'KKKKKYWYKKKKK', 'KYYYYYYYYYYYK', '.KYYYYYYYYYK.', '..KYYYYYYYK..', '...KYYYYYK...', '..KYYYKYYYK..', '..KYYK.KYYK..', '.KYK.....KYK.', '.KK.......KK.'];
const SHOT = [
  ['..KKK..', '.KYYYK.', 'KYYWYYK', 'KYWWWYK', 'KYYWYYK', '.KYYYK.', '..KKK..'],
  ['...K...', '..KYK..', '.KYWYK.', 'KYWWWYK', '.KYWYK.', '..KYK..', '...K...'],
];
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(key: string, rows: string[], pal: Record<string, string>) {
  let c = sprites.get(key);
  if (c) return c;
  c = canvas(Math.max(...rows.map((r) => r.length)), rows.length);
  grid(c.getContext('2d')!, rows, pal, 0, 0);
  sprites.set(key, c);
  return c;
}
/** The Star Shot power-up (13 × 13), as it pops out of its block and sits bobbing. */
export const starItem = () => sprite('item', STAR_ITEM, { K: INK, Y: '#FFD86A', W: '#FFFFFF' });
/** A thrown star (7 × 7, two frames): pink in the heart worlds, gold in the star worlds. */
export const shotArt = (world: World, f: number) => {
  const pink = !isStarWorld(world);
  return sprite(`shot${pink ? 'p' : 'g'}${f}`, SHOT[f % 2], { K: INK, Y: pink ? '#F38BB0' : '#FFD86A', W: '#FFFFFF' });
};

// ---------- the big heart when you meet ----------
const LOVE = ['.KKK.KKK.', 'KHHHKHWHK', 'KHHHHHHWK', 'KHHHHHHHK', '.KHHHHHK.', '..KHHHK..', '...KHK...', '....K....'];
export const loveArt = () => sprite('love', LOVE, { K: INK, H: '#F06C9B', W: '#FFFFFF' });

export { CASTLE_H, CASTLE_W };
