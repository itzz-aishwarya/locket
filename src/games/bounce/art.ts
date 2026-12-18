// Bounce's pieces in Locket's pixel style (decision 105), drawn in code at art resolution (16 px a tile; the original's
// 12-px tiles scale by 4/3): your ball in your outfit colour with eyes that look where you roll, gold hoops that grey
// out once passed, pumps, deflators, crystals, power-ups, the exit door, the spiked critters, rubber and slopes.
import { isStarWorld, type World } from '../dash/assets';

export const INK = '#5A3A57';
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cache = new Map<string, HTMLCanvasElement>();
const once = (key: string, make: () => HTMLCanvasElement) => { let c = cache.get(key); if (!c) { c = make(); cache.set(key, c); } return c; };
const grid = (g: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, ox = 0, oy = 0) =>
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(ox + x, oy + y, 1, 1); } }));
const fromGrid = (rows: string[], pal: Record<string, string>) => { const c = canvas(rows[0].length, rows.length); grid(c.getContext('2d')!, rows, pal); return c; };

/** Mixes two #rrggbb colours (t = share of b). */
export function mix(a: string, b: string, t: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** A turned copy (quarter turns clockwise). */
export function turned(src: HTMLCanvasElement, q: number) {
  if (!q) return src;
  const c = canvas(q % 2 ? src.height : src.width, q % 2 ? src.width : src.height), g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2); g.rotate((q * Math.PI) / 2); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

// ---------- the ball ----------
/** The ball (d = 16 small, 21 big) in `colour`, looking `look` (-1 left, 0 ahead, 1 right); `blink` shuts its eyes. */
export function ballArt(d: number, colour: string, look: number, blink: boolean) {
  return once(`ball${d}${colour}${look}${blink ? 1 : 0}`, () => {
    const c = canvas(d, d), g = c.getContext('2d')!, r = d / 2, shade = mix(colour, INK, 0.28), light = mix(colour, '#FFFFFF', 0.45);
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      const dx = x + 0.5 - r, dy = y + 0.5 - r, dist = Math.hypot(dx, dy);
      if (dist > r) continue;
      g.fillStyle = dist > r - 1.15 ? INK : dx * 0.6 + dy * 0.8 > r * 0.45 ? shade : colour;
      g.fillRect(x, y, 1, 1);
    }
    // a shine, top left
    g.fillStyle = light; g.fillRect(Math.round(r * 0.45), Math.round(r * 0.4), 3, 2); g.fillRect(Math.round(r * 0.45), Math.round(r * 0.4) + 2, 1, 1);
    g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(r * 0.45), Math.round(r * 0.4), 1, 1);
    // eyes
    const ey = Math.round(r - 2), gap = d > 18 ? 6 : 4, ex = Math.round(r - gap / 2 - 1 + look * (d > 18 ? 3 : 2));
    for (const x of [ex, ex + gap]) {
      if (blink) { g.fillStyle = INK; g.fillRect(x, ey + 2, 2, 1); continue; }
      g.fillStyle = INK; g.fillRect(x, ey, 2, 3);
      g.fillStyle = '#FFFFFF'; g.fillRect(x, ey, 1, 1);
    }
    // a little blush
    g.fillStyle = mix(colour, '#F06C9B', 0.5); g.fillRect(ex - 2, ey + 3, 2, 1); g.fillRect(ex + gap + 2, ey + 3, 2, 1);
    return c;
  });
}
/** The pop: a burst where the ball was. */
export function popArt(f: number) {
  return once(`pop${f}`, () => {
    const c = canvas(24, 24), g = c.getContext('2d')!, k = 3 + f * 3;
    g.fillStyle = INK;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillRect(Math.round(11 + Math.cos(a) * k), Math.round(11 + Math.sin(a) * k), 3, 3); }
    g.fillStyle = '#FFFFFF';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillRect(Math.round(12 + Math.cos(a) * k), Math.round(12 + Math.sin(a) * k), 1, 1); }
    return c;
  });
}

// ---------- hoops ----------
const GOLD = '#FFD86A', GOLD_D = '#E7B443', DONE = '#D9CCE0', DONE_D = '#B9A9C7';
/** One half of a hoop (vertical: 2 tiles tall; horizontal: 2 tiles wide). Back halves go behind the ball, fronts in front. */
export function hoopHalf(vertical: boolean, big: boolean, done: boolean, front: boolean) {
  return once(`hoop${vertical ? 'v' : 'h'}${big ? 'b' : 's'}${done ? 1 : 0}${front ? 1 : 0}`, () => {
    const L = 32, S = 16, c = canvas(vertical ? S : L, vertical ? L : S), g = c.getContext('2d')!;
    const rx = vertical ? (big ? 6.5 : 4.5) : 15.5, ry = vertical ? 15.5 : big ? 6.5 : 4.5, cx = c.width / 2, cy = c.height / 2;
    const fill = done ? DONE : GOLD, dark = done ? DONE_D : GOLD_D;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (vertical ? (front ? dx < 0 : dx >= 0) : (front ? dy < 0 : dy >= 0)) continue;
      const e = Math.hypot(dx / rx, dy / ry), e2 = Math.hypot(dx / (rx - 2.4), dy / (ry - 2.4));
      if (e > 1 || e2 < 1) continue;
      const edge = e > 0.93 || e2 < 1.12;
      g.fillStyle = edge ? INK : (vertical ? dx > 0 : dy > 0) ? dark : fill;
      g.fillRect(x, y, 1, 1);
    }
    if (!done && front) { g.fillStyle = '#FFFFFF'; if (vertical) g.fillRect(Math.round(cx) - 2, 6, 1, 3); else g.fillRect(6, Math.round(cy) - 2, 3, 1); }
    return c;
  });
}

// ---------- items ----------
const CRYSTAL = ['....K....', '...KWK...', '..KWCCK..', '.KWCCCCK.', 'KWCCCCDDK', '.KCCCCDK.', '..KCCDK..', '...KDK...', '....K....'];
export const crystalArt = (active: boolean) => once(`cry${active ? 1 : 0}`, () => fromGrid(CRYSTAL, { K: INK, W: '#FFFFFF', C: active ? '#8FD8F0' : '#D9CCE0', D: active ? '#5FA6D6' : '#B9A9C7' }));
const HEART = ['.KK...KK.', 'KHHK.KHHK', 'KHWHKHHHK', 'KHHHHHHHK', '.KHHHHHK.', '..KHHHK..', '...KHK...', '....K....'];
export const lifeArt = () => once('life', () => fromGrid(HEART, { K: INK, H: '#F06C9B', W: '#FFFFFF' }));
// a bubble with a symbol: the timed power-ups
const BUBBLE = (inner: string[], col: string) => {
  const c = canvas(14, 14), g = c.getContext('2d')!;
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const d = Math.hypot(x + 0.5 - 7, y + 0.5 - 7); if (d > 7) continue; g.fillStyle = d > 5.9 ? INK : col; g.fillRect(x, y, 1, 1); }
  g.fillStyle = '#FFFFFF'; g.fillRect(4, 3, 2, 1); g.fillRect(3, 4, 1, 2);
  grid(g, inner, { K: INK, Y: '#FFD86A', W: '#FFFFFF' }, 7 - Math.floor(inner[0].length / 2), 7 - Math.floor(inner.length / 2));
  return c;
};
export const speedArt = () => once('speed', () => BUBBLE(['..KK', '.KY.', 'KYYK', '..YK', '.KY.', 'KK..'], '#FFE6A1'));
export const gravityArt = (q: number) => once(`grav${q}`, () => turned(BUBBLE(['..K..', '.KWK.', 'KWWWK', '..W..', '..W..'], '#DCCBF2'), q));
export const jumpArt = (q: number) => once(`jump${q}`, () => turned(BUBBLE(['KKKKK', '..K..', '.K...', '..K..', '.K...', 'KKKKK'], '#C3E8D2'), q));
// pump (blows you up) and deflator (shrinks you), each pointing the way the map says (q quarter turns from "up")
const PUMP = ['......KK......', '.....KWWK.....', '.....KWWK.....', '....KKWWKK....', '...KBBBBBBK...', '..KBWBBBBBBK..', '..KBBBKKBBBK..', '..KBBKKKKBBK..', '..KBBBKKBBBK..', '..KBBBBBBBBK..', '.KKKKKKKKKKKK.', 'KGGGGGGGGGGGGK', 'KDDDDDDDDDDDDK', 'KKKKKKKKKKKKKK'];
const PIN = ['......K.......', '......K.......', '.....KWK......', '.....KWK......', '.....KWK......', '....KKWKK.....', '...KRRRRRK....', '..KRWRRRRRK...', '..KRRKKKRRK...', '..KRRRRRRRK...', '.KKKKKKKKKKK..', 'KGGGGGGGGGGGK.', 'KDDDDDDDDDDDK.', 'KKKKKKKKKKKKK.'];
export const pumpArt = (q: number) => once(`pump${q}`, () => turned(fromGrid(PUMP, { K: INK, W: '#FFFFFF', B: '#8FC8EE', G: '#E6DCE8', D: '#C9BBD4' }), q));
export const deflateArt = (q: number) => once(`pin${q}`, () => turned(fromGrid(PIN, { K: INK, W: '#FFFFFF', R: '#F38BB0', G: '#E6DCE8', D: '#C9BBD4' }), q));

// ---------- the moving spiked critter (24 original px = 32 here) ----------
export function spikerArt(f: number) {
  return once(`spk${f}`, () => {
    const c = canvas(32, 32), g = c.getContext('2d')!, body = '#8E6CC4', dark = '#6E4FA6';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (f ? Math.PI / 8 : 0);
      for (let k = 8; k <= 15; k++) {
        const w = k < 12 ? 2 : 1, x = Math.round(16 + Math.cos(a) * k - w / 2), y = Math.round(16 + Math.sin(a) * k - w / 2);
        g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, w + 2);
      }
      for (let k = 8; k <= 14; k++) { const w = k < 12 ? 2 : 1; g.fillStyle = '#E6DCE8'; g.fillRect(Math.round(16 + Math.cos(a) * k - w / 2), Math.round(16 + Math.sin(a) * k - w / 2), w, w); }
    }
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 16);
      if (d > 9) continue;
      g.fillStyle = d > 8 ? INK : x + y > 34 ? dark : body; g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = '#FFFFFF'; g.fillRect(11, 13, 4, 4); g.fillRect(17, 13, 4, 4);
    g.fillStyle = INK; g.fillRect(13, 14, 2, 3); g.fillRect(19, 14, 2, 3);
    g.fillRect(13, 20, 6, 1); g.fillStyle = '#FFFFFF'; g.fillRect(14, 21, 1, 1); g.fillRect(17, 21, 1, 1);
    return c;
  });
}

// ---------- the exit (2 × 2 tiles): an arched door whose panel slides up once every hoop is through ----------
const DOOR_COL: Record<World, string> = { candy: '#F38BB0', berry: '#E8536A', tea: '#76A86C', moon: '#9B7BD6', sky: '#5C86C4', jungle: '#4E9A6F', cove: '#C25E43', forest: '#7FA3D1' };
export function doorFrame(world: World) {
  return once(`door${world}`, () => {
    const c = canvas(32, 32), g = c.getContext('2d')!;
    g.fillStyle = INK; g.fillRect(0, 6, 32, 26); g.fillRect(3, 2, 26, 4); g.fillRect(7, 0, 18, 2);
    g.fillStyle = '#E6DCE8'; g.fillRect(1, 7, 30, 25); g.fillRect(4, 3, 24, 4); g.fillRect(8, 1, 16, 2);
    g.fillStyle = '#C9BBD4'; g.fillRect(29, 7, 2, 25);
    g.fillStyle = INK; g.fillRect(5, 9, 22, 23); g.fillRect(8, 6, 16, 3);
    g.fillStyle = '#FFF6D8'; g.fillRect(6, 10, 20, 22); g.fillRect(9, 7, 14, 3);
    const emblem = isStarWorld(world) ? ['..W..', 'WWWWW', '.WWW.', '.W.W.'] : ['.W.W.', 'WWWWW', '.WWW.', '..W..'];
    g.fillStyle = DOOR_COL[world]; g.fillRect(12, 0, 8, 6);
    grid(g, emblem, { W: '#FFFFFF' }, 13, 1);
    return c;
  });
}
export function doorPanel(world: World) {
  return once(`panel${world}`, () => {
    const c = canvas(20, 25), g = c.getContext('2d')!, col = DOOR_COL[world], d = mix(col, INK, 0.3);
    g.fillStyle = col; g.fillRect(0, 0, 20, 25);
    g.fillStyle = d; for (const x of [4, 9, 14]) g.fillRect(x, 0, 2, 25);
    g.fillStyle = INK; g.fillRect(0, 24, 20, 1); g.fillRect(0, 8, 20, 1); g.fillRect(0, 16, 20, 1);
    return c;
  });
}

// ---------- rubber and slopes ----------
const RUBBER = '#7FD1B9', RUBBER_D = '#56AE95', RUBBER_L = '#C3F0E2';
export function rubberArt() {
  return once('rubber', () => {
    const c = canvas(16, 16), g = c.getContext('2d')!;
    g.fillStyle = INK; g.fillRect(0, 0, 16, 16);
    g.fillStyle = RUBBER; g.fillRect(1, 1, 14, 14);
    g.fillStyle = RUBBER_L; g.fillRect(2, 2, 12, 2);
    g.fillStyle = RUBBER_D; g.fillRect(2, 12, 12, 2); g.fillRect(13, 4, 1, 8);
    g.fillStyle = RUBBER_D; for (const [x, y] of [[4, 6], [9, 8], [6, 10], [11, 5]]) g.fillRect(x, y, 2, 1);
    return c;
  });
}
/** Which corner of the cell is solid: 30/34 top-left, 31/35 top-right, 32/36 bottom-right, 33/37 bottom-left. */
export const slopeCorner = (id: number) => (['tl', 'tr', 'br', 'bl'] as const)[(id - 30) % 4];
/** Fills the solid half of a slope cell with `paint` (a 16 × 16 fill), and inks its diagonal. */
export function drawSlope(g: CanvasRenderingContext2D, x: number, y: number, corner: 'tl' | 'tr' | 'br' | 'bl', paint: (g: CanvasRenderingContext2D) => void, top?: (g: CanvasRenderingContext2D, i: number, yy: number) => void) {
  g.save();
  g.beginPath();
  const pts = { tl: [[0, 0], [16, 0], [0, 16]], tr: [[0, 0], [16, 0], [16, 16]], br: [[16, 0], [16, 16], [0, 16]], bl: [[0, 0], [16, 16], [0, 16]] }[corner];
  g.moveTo(x + pts[0][0], y + pts[0][1]); g.lineTo(x + pts[1][0], y + pts[1][1]); g.lineTo(x + pts[2][0], y + pts[2][1]); g.closePath(); g.clip();
  g.translate(x, y); paint(g);
  g.restore();
  // the diagonal edge, stepped like pixel art
  for (let i = 0; i < 16; i++) {
    const yy = corner === 'br' || corner === 'tl' ? 15 - i : i; // the diagonal's row at column i
    if (top && (corner === 'br' || corner === 'bl')) top(g, i, yy);
    g.fillStyle = INK; g.fillRect(x + i, y + yy, 1, 1);
  }
}
export const rubberFill = (g: CanvasRenderingContext2D) => { g.fillStyle = RUBBER; g.fillRect(0, 0, 16, 16); g.fillStyle = RUBBER_D; g.fillRect(0, 12, 16, 4); };
