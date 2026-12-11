// Builds an avatar (34×50 art px) from the layer data: palette-swapped shades, coloured outlines,
// a blink overlay, and optional wind flutter, ¾ turn and working-arm reach. Ported from the approved mockup.
import AV from './avatarData.json';
import { COLOURS, itemsFor, type Look, SLOTS, type Slot } from './catalog';

type Layer = string[];
type AvatarData = {
  skin: Layer; hands: Layer; legs: Layer;
  front: Record<string, Layer>;
  hair: Record<string, { back: Layer; front: string; extra: Layer }>;
  hloose: Record<string, Layer>;
  outfit: Record<string, Layer>;
  oloose: Record<string, Layer>;
  face: Record<string, Layer>;
  boyhair: Record<string, { back: Layer; front: string; extra: Layer }>;
  boyhloose: Record<string, Layer>;
  boyoutfit: Record<string, Layer>;
  boyoloose: Record<string, Layer>;
};
const data = AV as unknown as AvatarData;

export type Composed = {
  c: Record<Slot, string>; // fill colour per slot
  d: Record<Slot, string>; // SVG path per slot
  bk: { s: string; k: string }; // blink overlay: skin cover + closed lash line
};

export type ComposeOptions = {
  breath?: boolean; // wind frame: loose hair and hems shift 1 px
  turn?: boolean; // ¾ turn while walking (mirror the result for facing left)
  reach?: number; // working arm stretch in art px
};

const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
export function mix(hex: string, to: string, t: number) {
  const a = hexToRgb(hex), b = hexToRgb(to);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
/** Shading rule (decision 31): highlight, base, plum-shifted shadow, darker coloured outline. */
export function ramp(base: string, outlineTo = '#3B1F35', outlineT = 0.62) {
  return { 1: mix(base, '#FFFFFF', 0.45), 2: base, 3: mix(base, '#8C3D6E', 0.28), 4: mix(base, outlineTo, outlineT) } as Record<number, string>;
}

type Cell = [string, number];
const CODE: Record<string, Cell> = { u: ['c', 1], v: ['c', 2], w: ['c', 3], p: ['r', 1], q: ['r', 2], r: ['r', 3] };
const RANK: Record<string, number> = { s: 0, c: 1, o: 2, h: 3, r: 4 };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function compose(look: Look, opts: ComposeOptions = {}): Composed {
  const { breath = false, turn = false, reach = 0 } = opts;
  const boy = look.body === 'boy', items = itemsFor(look.body);
  const hs = items.hair[look.hair.style] ?? items.hair[0], es = items.eyes[look.eyes.style] ?? items.eyes[0], os = items.outfit[look.outfit.style] ?? items.outfit[0];
  const hairs = boy ? data.boyhair : data.hair, hloose = boy ? data.boyhloose : data.hloose, outfits = boy ? data.boyoutfit : data.outfit, oloose = boy ? data.boyoloose : data.oloose;
  let g: Record<string, Cell> = {};
  const loose: Record<string, boolean> = {};

  const put = (layer: Layer, mat: string, isLoose: boolean | ((y: number, x: number) => boolean), dx = 0) => {
    const shift = turn ? dx : 0; // ¾ turn: face slides toward the walk direction, back hair away from it
    layer.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        const key = `${x + 1 + shift},${y + 1}`;
        g[key] = '123'.includes(ch) ? [mat, +ch] : CODE[ch] || [ch, 0];
        loose[key] = typeof isLoose === 'function' ? isLoose(y + 1, x + 1) : isLoose;
      }
    });
  };
  // Loose parts catch the wind: hair below the jaw, plus the pixels each style marks (hems, ribbon tails, curls).
  const marked = (m?: Layer) => (y: number, x: number) => !!(m && m[y - 1] && m[y - 1][x - 1] === 'x');
  const hair = hairs[hs];
  put(hair.back, 'h', (y) => y >= 22, -1);
  put(data.skin, 's', false);
  put(data.legs, 's', false);
  put(outfits[os], 'o', marked(oloose[os]));
  put(data.hands, 's', false);
  put(data.face[es], 'f', false, 2);
  put(data.front[hair.front], 'h', false, 1);
  put(hair.extra, 'h', marked(hloose[hs]));

  if (reach) {
    // Working arm: the front arm and hand stretch toward the plot.
    const ng: Record<string, Cell> = {};
    for (const [k, v] of Object.entries(g)) {
      const [x, y] = k.split(',').map(Number);
      const arm = v[0] === 's' && x >= 22 && y >= 29 && y <= 36;
      if (!arm) { if (!ng[k]) ng[k] = v; continue; }
      const dx = y >= 31 ? reach : Math.ceil(reach / 2);
      ng[`${x + dx},${y}`] = v;
      for (let f = 1; f < dx; f++) if (!g[`${x + f},${y}`]) ng[`${x + f},${y}`] = v;
    }
    g = ng;
  }
  if (breath) {
    // Wind frame: loose hair and hems flutter 1 px with the wind (left → right); head and body stay still.
    const ng: Record<string, Cell> = {};
    for (const [k, v] of Object.entries(g)) if (!loose[k]) ng[k] = v;
    for (const [k, v] of Object.entries(g)) if (loose[k]) { const [x, y] = k.split(',').map(Number); ng[`${x + 1},${y}`] = v; }
    g = ng;
  }

  // Selective outlines: a material outlines itself where it meets a lower-ranked one (coloured outline);
  // the outer silhouette is drawn in ink so the avatar reads against any background.
  const at = (x: number, y: number) => g[`${x},${y}`];
  const out: Record<string, Cell> = {};
  for (const [k, c] of Object.entries(g)) {
    const [x, y] = k.split(',').map(Number), m = c[0];
    out[k] = c;
    if (!(m in RANK)) continue;
    const up = at(x, y - 1);
    if (m === 's' && up && up[0] === 'h') out[k] = ['s', 3];
    if (m !== 's' && DIRS.some(([dx, dy]) => { const n = at(x + dx, y + dy); return n && n[0] in RANK && n[0] !== m && RANK[m] >= RANK[n[0]]; })) out[k] = [m, 4];
  }
  for (let y = 0; y < 50; y++) for (let x = 0; x < 34; x++) {
    if (g[`${x},${y}`]) continue;
    let best: string | null = null;
    for (const [dx, dy] of DIRS) { const n = at(x + dx, y + dy); if (n && n[0] in RANK && (!best || RANK[n[0]] > RANK[best])) best = n[0]; }
    if (best) out[`${x},${y}`] = ['K', 0];
  }

  const eye = COLOURS.eyes[look.eyes.color].hex;
  // ribbons contrast with pink hair; a boy's accents (cap, drawstrings) are denim, or butter on a denim outfit
  const ribbon = boy ? (look.outfit.color === 7 || look.outfit.color === 6 ? '#FFE6A1' : '#7FA3D1') : look.hair.color === 6 || look.hair.color === 7 ? '#B9A0E0' : '#F49AB8';
  const ramps: Record<string, Record<number, string>> = {
    h: ramp(COLOURS.hair[look.hair.color].hex),
    s: ramp(COLOURS.skin[look.skin.color].hex, '#7A3B3B', 0.55),
    o: ramp(COLOURS.outfit[look.outfit.color].hex),
    c: ramp('#FFF3E8'),
    r: ramp(ribbon),
  };
  const c = { K: '#5A3A57', W: '#FFFFFF', E: mix(eye, '#FFFFFF', 0.35), F: eye, b: '#F49AB8', m: '#C8607E', g: '#FF8FB1', L: '#8ED07A', l: '#5E9E5E', R: '#F2667E', Y: '#FFD86A' } as Record<Slot, string>;
  for (const m of Object.keys(ramps)) for (let i = 1; i <= 4; i++) c[`${m}${i}` as Slot] = ramps[m][i];

  // One path per slot, as horizontal runs.
  const d = Object.fromEntries(SLOTS.map((k) => [k, ''])) as Record<Slot, string>;
  const slotOf = (v?: Cell) => v && ((v[0] in RANK ? v[0] + v[1] : v[0]) as Slot);
  for (let y = 0; y < 50; y++) {
    let x = 0;
    while (x < 34) {
      const sl = slotOf(out[`${x},${y}`]);
      if (!sl) { x++; continue; }
      let e = x;
      while (e < 34 && slotOf(out[`${e},${y}`]) === sl) e++;
      if (d[sl] !== undefined) d[sl] += `M${x} ${y}h${e - x}v1h-${e - x}z`;
      x = e;
    }
  }

  // Blink overlay: covers the open eyes with skin and draws a closed lash line.
  let bs = '', bk = '';
  const isEye = (v?: Cell) => !!v && 'KWEF'.includes(v[0]);
  for (let by = 15; by <= 20; by++) for (let bx = 9; bx <= 26; bx++) if (isEye(out[`${bx},${by}`])) bs += `M${bx} ${by}h1v1h-1z`;
  const tx = turn ? 2 : 0;
  for (const [a, b] of [[11 + tx, 14 + tx], [19 + tx, 22 + tx]]) bk += `M${a} 19h${b - a + 1}v1h-${b - a + 1}z`;
  bk += `M${10 + tx} 18h1v1h-1zM${23 + tx} 18h1v1h-1z`;

  return { c, d, bk: { s: bs, k: bk } };
}
