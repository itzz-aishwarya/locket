// Color Blast's characters in Locket's pixel style (decision 107), drawn in code: the Gloom's critters (inky, glowing-
// eyed, and they take on colour as your paint hits them), the six Gloom giants, paint-can pods and the letter badges
// they drop, ink blobs, paint bursts, your paint blaster in eight directions, and a crouch made from your avatar.
import type { HeroFrames } from '../dash/hero';
import { FH, FW } from '../dash/hero';
import type { FoeKind, Weapon } from './engine';
import { BOSS_H, BOSS_W, FOE_SIZE } from './engine';
import type { Place } from './scenery';

export const INK = '#3A2C4A';
const GL = '#4A3D5E', GL_D = '#33293F', GL_L = '#6A5A82', EYE = '#FFE38A';
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cache = new Map<string, HTMLCanvasElement>();
const once = (k: string, make: () => HTMLCanvasElement) => { let c = cache.get(k); if (!c) { c = make(); cache.set(k, c); } return c; };
const grid = (g: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, ox = 0, oy = 0) =>
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(ox + x, oy + y, 1, 1); } }));
const fromGrid = (rows: string[], pal: Record<string, string>) => { const c = canvas(Math.max(...rows.map((r) => r.length)), rows.length); grid(c.getContext('2d')!, rows, pal); return c; };
function disc(g: CanvasRenderingContext2D, c: string, cx: number, cy: number, rx: number, ry = rx) {
  g.fillStyle = c;
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
}
const xform = (src: HTMLCanvasElement, flipX: boolean, flipY: boolean, turn: number) => {
  const c = canvas(turn % 2 ? src.height : src.width, turn % 2 ? src.width : src.height), g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2); g.rotate((turn * Math.PI) / 2); g.scale(flipX ? -1 : 1, flipY ? -1 : 1); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
};
/** Mixes a gloom colour toward a paint colour by k (0 = all Gloom). */
function tint(a: string, b: string, k: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) * (1 - k) + p(b, i) * k).toString(16).padStart(2, '0')).join('')}`;
}

// ---------- the paint blaster ----------
const GUN_SIDE = ['.KKKKKKKKKK.', 'KWWPPPPPPPKK', 'KPPPPPPPPPYK', 'KDDKKDDDDDKK', '.KKKDDK.....', '....KDDK....', '....KKKK....'];
const GUN_DIAG = ['.......KK', '......KYK', '.....KPPK', '....KPPK.', '...KPPK..', '..KWPK...', '.KKPDK...', 'KDDKK....', 'KDK......', '.K.......'];
export function gunArt(ax: number, ay: number, paint: string) {
  return once(`gun${ax},${ay}${paint}`, () => {
    const pal = { K: INK, P: paint, D: tint(paint, INK, 0.4), W: '#FFFFFF', Y: '#FFFFFF' };
    const side = fromGrid(GUN_SIDE, pal), diag = fromGrid(GUN_DIAG, pal);
    if (ay === 0) return xform(side, ax < 0, false, 0);
    if (ax === 0) return xform(side, false, false, ay < 0 ? 3 : 1);
    return xform(diag, ax < 0, ay > 0, 0);
  });
}

// ---------- the Gloom's critters ----------
/** A critter: `paint` (0..1) is how much colour your hits have splashed on it; `f` its animation frame. */
export function foeArt(kind: FoeKind, f: number, dir: number, paint: number, colour: string, flash: boolean, duck = false) {
  const p = Math.round(paint * 4) / 4;
  return once(`${kind}${f}${dir}${p}${colour}${flash ? 1 : 0}${duck ? 1 : 0}`, () => {
    const [w, h0] = FOE_SIZE[kind], h = duck ? 16 : h0;
    const c = canvas(w + 4, h0 + 4), g = c.getContext('2d')!, oy = h0 - h + 2;
    const body = flash ? '#FFFFFF' : tint(GL, colour, p * 0.8), dark = flash ? '#E6DCE8' : tint(GL_D, colour, p * 0.55), light = flash ? '#FFFFFF' : tint(GL_L, '#FFFFFF', p * 0.4);
    const eye = (ex: number, ey: number) => { g.fillStyle = EYE; g.fillRect(ex, ey, 2, 2); g.fillStyle = INK; g.fillRect(ex + (dir > 0 ? 1 : 0), ey + 1, 1, 1); };
    if (kind === 'gloomling') {
      disc(g, INK, w / 2 + 2, oy + h / 2 + 2, w / 2, h / 2); disc(g, body, w / 2 + 2, oy + h / 2 + 2, w / 2 - 1, h / 2 - 1);
      disc(g, dark, w / 2 + 2, oy + h - 2, w / 2 - 2, 3); g.fillStyle = light; g.fillRect(5, oy + 5, 3, 2);
      eye(w / 2 - 2 + dir * 2, oy + 7); eye(w / 2 + 3 + dir * 2, oy + 7);
      g.fillStyle = INK; for (const x of [4, 8, 12]) g.fillRect(x + (f ? 1 : 0), oy + h + 1, 2, 1); // little drippy feet
    } else if (kind === 'trooper') {
      // a gloom soldier with a helmet and an ink blaster
      g.fillStyle = INK; g.fillRect(3, oy + 1, w - 2, h);
      g.fillStyle = body; g.fillRect(4, oy + 2, w - 4, h - 2);
      g.fillStyle = dark; g.fillRect(3, oy + 1, w - 2, 6); g.fillStyle = light; g.fillRect(5, oy + 2, 4, 1);
      eye(w / 2 - 1 + dir * 2, oy + 8); eye(w / 2 + 3 + dir * 2, oy + 8);
      const gx = dir > 0 ? w - 1 : -3;
      g.fillStyle = INK; g.fillRect(gx + 2, oy + 11, 8, 4); g.fillStyle = dark; g.fillRect(gx + 3, oy + 12, 6, 2);
      if (!duck) { g.fillStyle = dark; g.fillRect(5, oy + h - 5, 3, 4); g.fillRect(w - 4, oy + h - 5, 3, 4); }
    } else if (kind === 'inkbat') {
      disc(g, INK, w / 2 + 2, 8, 5, 5); disc(g, body, w / 2 + 2, 8, 4, 4);
      const wing = f ? [[1, 4], [2, 3], [3, 3], [4, 4]] : [[1, 9], [2, 9], [3, 8], [4, 8]];
      g.fillStyle = INK; for (const [x, y] of wing) { g.fillRect(x, y, 2, 3); g.fillRect(w + 2 - x, y, 2, 3); }
      eye(w / 2, 7); eye(w / 2 + 3, 7);
    } else if (kind === 'spitter') {
      g.fillStyle = INK; g.fillRect(6, oy + h - 9, 4, 9); g.fillStyle = dark; g.fillRect(7, oy + h - 8, 2, 8);
      disc(g, INK, w / 2 + 2, oy + 8, 7, 7); disc(g, body, w / 2 + 2, oy + 8, 6, 6);
      disc(g, INK, w / 2 + 2 + dir * 3, oy + 9, 3, f ? 3 : 2); // its mouth opens to spit
      eye(w / 2 - 1, oy + 4); eye(w / 2 + 4, oy + 4);
    } else if (kind === 'bouncer') {
      const sq = f ? 2 : 0;
      g.fillStyle = INK; g.fillRect(1, oy + 2 + sq, w + 2, h - sq);
      g.fillStyle = body; g.fillRect(2, oy + 3 + sq, w, h - 2 - sq);
      g.fillStyle = light; g.fillRect(3, oy + 4 + sq, 4, 2);
      eye(w / 2 - 1, oy + 7 + sq); eye(w / 2 + 3, oy + 7 + sq);
    } else {
      // the shield-bearer: a big round shield on the side facing you
      g.fillStyle = INK; g.fillRect(4, oy + 2, w - 6, h);
      g.fillStyle = body; g.fillRect(5, oy + 3, w - 8, h - 2);
      eye(w / 2 - 1 + dir, oy + 6); eye(w / 2 + 2 + dir, oy + 6);
      const sx = dir > 0 ? w - 2 : 2;
      disc(g, INK, sx + 2, oy + h / 2 + 2, 5, h / 2 - 1); disc(g, flash ? '#FFFFFF' : tint('#8E7FB0', colour, p), sx + 2, oy + h / 2 + 2, 4, h / 2 - 2);
      g.fillStyle = '#FFFFFF'; g.fillRect(sx + 1, oy + 6, 1, 4);
    }
    return c;
  });
}

// ---------- the Gloom giants: one big inky body, each with its place's crown; colour spreads up it as it weakens ----------
export function bossArt(place: Place, f: number, hurt: number, colour: string, flash: boolean) {
  const h = Math.round(hurt * 8) / 8;
  return once(`boss${place}${f}${h}${colour}${flash ? 1 : 0}`, () => {
    const c = canvas(BOSS_W, BOSS_H + 8), g = c.getContext('2d')!, cx = BOSS_W / 2, cy = 34 + (f ? 1 : 0);
    const body = flash ? '#FFFFFF' : GL, dark = flash ? '#E6DCE8' : GL_D;
    disc(g, INK, cx, cy, 32, 22); disc(g, body, cx, cy, 31, 21); disc(g, dark, cx, cy + 12, 28, 8);
    // drips
    g.fillStyle = INK; for (const x of [14, 24, 40, 52]) g.fillRect(x, cy + 18, 3, 4 + ((x + f * 3) % 5)); g.fillStyle = body; for (const x of [15, 25, 41, 53]) g.fillRect(x, cy + 18, 1, 2 + ((x + f * 3) % 4));
    // colour creeping up from the bottom as it's hurt
    if (h > 0 && !flash) {
      const top = cy + 22 - h * 44;
      const tmp = canvas(BOSS_W, BOSS_H + 8), tg = tmp.getContext('2d')!;
      disc(tg, colour, cx, cy, 31, 21); disc(tg, tint(colour, INK, 0.3), cx, cy + 12, 28, 8);
      g.drawImage(tmp, 0, Math.max(0, top), BOSS_W, BOSS_H + 8, 0, Math.max(0, top), BOSS_W, BOSS_H + 8);
    }
    // eyes and mouth
    for (const ex of [cx - 12, cx + 6]) { disc(g, INK, ex + 3, cy - 4, 6, 5); disc(g, EYE, ex + 3, cy - 4, 5, 4); disc(g, INK, ex + 4, cy - 3, 2, 2); }
    g.fillStyle = INK; g.fillRect(cx - 8, cy + 6, 16, 3); g.fillStyle = '#FFFFFF'; g.fillRect(cx - 6, cy + 6, 2, 2); g.fillRect(cx + 4, cy + 6, 2, 2);
    // its place's crown
    const crown = (rows: string[], pal: Record<string, string>) => grid(g, rows, { K: INK, ...pal }, cx - Math.floor(rows[0].length / 2), cy - 30);
    if (place === 'park') crown(['..KK....KK..KK..', '.KGGK..KGGKKGGK.', 'KGGGGKKGGGGGGGGK', '.KKKKKKKKKKKKKK.'], { G: '#5DAE6C' });
    else if (place === 'city') crown(['......KK......', '.....KYYK.....', 'KKKKKKKKKKKKKK', 'KRRRRRRRRRRRRK', 'KKKKKKKKKKKKKK'], { Y: '#FFE38A', R: '#C64B5C' });
    else if (place === 'factory') crown(['...KKKKKKKK...', '..KGGGGGGGGK..', '.KGKGGKKGGKGK.', 'KKKKKKKKKKKKKK'], { G: '#A8ABB8' });
    else if (place === 'caves') crown(['..K....K....K..', '.KCK..KCK..KCK.', 'KCCCKKCCCKKCCCK', 'KKKKKKKKKKKKKKK'], { C: '#7FE0E0' });
    else if (place === 'harbor') crown(['....KKKKKK....', '..KKNNNNNNKK..', '.KNNNNWWNNNNK.', 'KKKKKKKKKKKKKK'], { N: '#3E4F7A', W: '#FFFFFF' });
    else crown(['K..K..K..K..K', 'KYKKYKKYKKYKK', 'KYYYYYYYYYYYK', 'KKKKKKKKKKKKK'], { Y: '#FFD86A' });
    return c;
  });
}

// ---------- paint-can pods (shoot them) and the letter badges they drop ----------
const LETTERS: Record<string, string[]> = { S: ['KKK', 'K..', 'KKK', '..K', 'KKK'], R: ['KK.', 'K.K', 'KK.', 'K.K', 'K.K'], B: ['KK.', 'K.K', 'KK.', 'K.K', 'KK.'], P: ['KK.', 'K.K', 'KK.', 'K..', 'K..'] };
const LETTER_OF: Record<Weapon, string> = { basic: 'P', spread: 'S', rapid: 'R', beam: 'B' };
export const WEAPON_COLOUR: Record<Weapon, string> = { basic: '#E6DCE8', spread: '#FFD23F', rapid: '#4FC3F7', beam: '#6EE07A' };
export const letterGrid = (w: Weapon) => LETTERS[LETTER_OF[w]];
export function podArt(w: Weapon, f: number) {
  return once(`can${w}${f}`, () => {
    const c = canvas(20, 18), g = c.getContext('2d')!, col = WEAPON_COLOUR[w];
    g.fillStyle = INK; g.fillRect(4, 4, 12, 14); g.fillStyle = '#E6DCE8'; g.fillRect(5, 5, 10, 12);
    g.fillStyle = col; g.fillRect(5, 9, 10, 8); g.fillStyle = INK; g.fillRect(4, 8, 12, 1);
    g.fillStyle = INK; g.fillRect(6, 1 + f, 8, 1); g.fillRect(5, 2 + f, 1, 2); g.fillRect(14, 2 + f, 1, 2); // the handle swings
    g.fillStyle = col; g.fillRect(5, 4, 3, 1); g.fillRect(6, 3, 1, 1); // a drip over the rim
    grid(g, LETTERS[LETTER_OF[w]], { K: INK }, 9, 11);
    return c;
  });
}
export function badgeArt(w: Weapon) {
  return once(`badge${w}`, () => {
    const c = canvas(12, 12), g = c.getContext('2d')!;
    g.fillStyle = INK; g.fillRect(1, 0, 10, 12); g.fillRect(0, 1, 12, 10);
    g.fillStyle = WEAPON_COLOUR[w]; g.fillRect(1, 1, 10, 10);
    g.fillStyle = '#FFFFFF'; g.fillRect(2, 2, 2, 1);
    grid(g, LETTERS[LETTER_OF[w]], { K: INK }, 5, 4);
    return c;
  });
}

// ---------- shots ----------
export const inkArt = () => once('ink', () => fromGrid(['.KKK.', 'KGGGK', 'KGWGK', 'KGGGK', '.KKK.'], { K: INK, G: '#5A3F7A', W: '#B9A0E0' }));
export const paintBlob = (c: string) => once(`blob${c}`, () => fromGrid(['.KKK.', 'KPPPK', 'KPWPK', 'KPPPK', '.KKK.'], { K: INK, P: c, W: '#FFFFFF' }));
export function drawBeam(g: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number, c: string) {
  const n = Math.hypot(vx, vy) || 1, ux = vx / n, uy = vy / n;
  for (let k = -7; k <= 7; k++) { g.fillStyle = Math.abs(k) > 5 ? INK : c; g.fillRect(Math.round(x + ux * k) - 1, Math.round(y + uy * k) - 1, 3, 3); }
  for (let k = -5; k <= 5; k++) { g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(x + ux * k), Math.round(y + uy * k), 1, 1); }
}
/** A paint burst: a ring of droplets that spreads and fades. */
export function burstArt(c: string, f: number) {
  return once(`burst${c}${f}`, () => {
    const cv = canvas(28, 28), g = cv.getContext('2d')!, k = 3 + f * 3;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + f * 0.3; const x = 14 + Math.cos(a) * k, y = 14 + Math.sin(a) * k; disc(g, INK, x, y, f < 2 ? 3 : 2); disc(g, c, x, y, f < 2 ? 2 : 1); }
    if (f < 2) { disc(g, INK, 14, 14, 5 - f * 2); disc(g, '#FFFFFF', 14, 14, 4 - f * 2); }
    return cv;
  });
}

// ---------- crouching: your avatar with the upper body lowered and the legs folded ----------
const crouches = new WeakMap<HeroFrames, HTMLCanvasElement>();
export function crouchFrame(hf: HeroFrames) {
  let made = crouches.get(hf);
  if (!made) {
    made = canvas(FW, FH);
    const g = made.getContext('2d')!, src = hf.idle[0];
    g.drawImage(src, 0, 0, FW, 44, 0, 10, FW, 44);
    g.drawImage(src, 0, 44, FW, FH - 44, 0, FH - 5, FW, 5);
    crouches.set(hf, made);
  }
  return made;
}
