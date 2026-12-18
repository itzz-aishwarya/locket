// Blast Run's pieces in Locket's pixel style (decision 106), drawn in code: your blaster (three angles, mirrored and
// turned for all eight), turrets whose barrels follow you, winged weapon pods and the letter badges they drop,
// enemy pellets, explosions, and a crouching pose made from your own avatar's frames.
import type { HeroFrames } from '../dash/hero';
import { FH, FW } from '../dash/hero';
import type { Weapon } from './engine';

export const INK = '#5A3A57';
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cache = new Map<string, HTMLCanvasElement>();
const once = (k: string, make: () => HTMLCanvasElement) => { let c = cache.get(k); if (!c) { c = make(); cache.set(k, c); } return c; };
const grid = (g: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, ox = 0, oy = 0) =>
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(ox + x, oy + y, 1, 1); } }));
const fromGrid = (rows: string[], pal: Record<string, string>) => { const c = canvas(Math.max(...rows.map((r) => r.length)), rows.length); grid(c.getContext('2d')!, rows, pal); return c; };
const xform = (src: HTMLCanvasElement, flipX: boolean, flipY: boolean, turn: number) => {
  const c = canvas(turn % 2 ? src.height : src.width, turn % 2 ? src.width : src.height), g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2); g.rotate((turn * Math.PI) / 2); g.scale(flipX ? -1 : 1, flipY ? -1 : 1); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
};

// ---------- the blaster ----------
const GUN_PAL = { K: INK, G: '#A9B4D6', D: '#7F89B0', W: '#FFFFFF', Y: '#FFD86A' };
const GUN_SIDE = ['.KKKKKKKKK..', 'KWWGGGGGGGKK', 'KGGGGGGGGGYK', 'KDDKKDDDDDKK', '.KKKDDK.....', '....KDDK....', '....KKKK....'];
const GUN_DIAG = ['.......KK', '......KYK', '.....KGGK', '....KGGK.', '...KGGK..', '..KWGK...', '.KKGDK...', 'KDDKK....', 'KDK......', '.K.......'];
/** The blaster pointing (ax, ay) (each -1, 0 or 1), with its grip at the sprite's centre. */
export function gunArt(ax: number, ay: number) {
  return once(`gun${ax},${ay}`, () => {
    const side = fromGrid(GUN_SIDE, GUN_PAL), diag = fromGrid(GUN_DIAG, GUN_PAL);
    if (ay === 0) return xform(side, ax < 0, false, 0);
    if (ax === 0) return xform(side, false, false, ay < 0 ? 3 : 1); // straight up / down
    return xform(diag, ax < 0, ay > 0, 0); // the diagonal points up-right; mirror for the others
  });
}

// ---------- turrets: a dome set in its block, the barrel turned toward you ----------
export function turretArt(ax: number, ay: number, hurt: boolean) {
  return once(`tur${ax},${ay}${hurt ? 1 : 0}`, () => {
    const c = canvas(16, 16), g = c.getContext('2d')!;
    g.fillStyle = INK; g.fillRect(0, 0, 16, 16);
    g.fillStyle = hurt ? '#F7B9CB' : '#B9A9C7'; g.fillRect(1, 1, 14, 14);
    g.fillStyle = '#8F7FA6'; g.fillRect(1, 12, 14, 3); g.fillRect(12, 1, 3, 14);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); if (d <= 5) { g.fillStyle = d > 4 ? INK : '#E8536A'; g.fillRect(x, y, 1, 1); } }
    g.fillStyle = '#FFFFFF'; g.fillRect(6, 6, 2, 1);
    // the barrel
    for (let k = 3; k <= 8; k++) { const x = Math.round(8 + ax * k - 1), y = Math.round(8 + ay * k - 1); g.fillStyle = INK; g.fillRect(x - 1, y - 1, 4, 4); }
    for (let k = 3; k <= 7; k++) { const x = Math.round(8 + ax * k - 1), y = Math.round(8 + ay * k - 1); g.fillStyle = '#E6DCE8'; g.fillRect(x, y, 2, 2); }
    return c;
  });
}

// ---------- weapon pods (16 × 12, flap their wings) and the letters they drop ----------
const LETTERS: Record<string, string[]> = { S: ['KKK', 'K..', 'KKK', '..K', 'KKK'], R: ['KK.', 'K.K', 'KK.', 'K.K', 'K.K'], L: ['K..', 'K..', 'K..', 'K..', 'KKK'], B: ['KK.', 'K.K', 'KK.', 'K.K', 'KK.'] };
const LETTER_OF: Record<Weapon, string> = { basic: 'B', spread: 'S', rapid: 'R', laser: 'L' };
export const WEAPON_COLOUR: Record<Weapon, string> = { basic: '#E6DCE8', spread: '#FFD86A', rapid: '#8FC8EE', laser: '#9FDDB8' };
export function podArt(w: Weapon, f: number) {
  return once(`pod${w}${f}`, () => {
    const c = canvas(22, 14), g = c.getContext('2d')!;
    // wings
    const wing = f ? ['KK..', 'KWK.', '.KWK', '..KK'] : ['..KK', '.KWK', 'KWK.', 'KK..'];
    grid(g, wing, { K: INK, W: '#FFFFFF' }, 0, 4); grid(g, wing.map((r) => [...r].reverse().join('')), { K: INK, W: '#FFFFFF' }, 18, 4);
    for (let y = 0; y < 14; y++) for (let x = 3; x < 19; x++) { const e = Math.hypot((x + 0.5 - 11) / 8, (y + 0.5 - 7) / 7); if (e <= 1) { g.fillStyle = e > 0.82 ? INK : WEAPON_COLOUR[w]; g.fillRect(x, y, 1, 1); } }
    g.fillStyle = '#FFFFFF'; g.fillRect(7, 3, 2, 1);
    grid(g, LETTERS[LETTER_OF[w]], { K: INK }, 10, 5);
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
export const letterGrid = (w: Weapon) => LETTERS[LETTER_OF[w]];

// ---------- shots ----------
export const pelletArt = () => once('pellet', () => fromGrid(['.KKK.', 'KRRRK', 'KRWRK', 'KRRRK', '.KKK.'], { K: INK, R: '#E8536A', W: '#FFE3EC' }));
/** A laser bolt: a short bright beam along its direction. */
export function drawBeam(g: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number) {
  const n = Math.hypot(vx, vy) || 1, ux = vx / n, uy = vy / n;
  for (let k = -7; k <= 7; k++) { g.fillStyle = Math.abs(k) > 5 ? INK : '#9FDDB8'; g.fillRect(Math.round(x + ux * k) - 1, Math.round(y + uy * k) - 1, 3, 3); }
  for (let k = -5; k <= 5; k++) { g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(x + ux * k), Math.round(y + uy * k), 1, 1); }
}

// ---------- explosions ----------
export function boomArt(f: number) {
  return once(`boom${f}`, () => {
    const c = canvas(24, 24), g = c.getContext('2d')!, r = 4 + f * 3;
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const d = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
      if (d > r) continue;
      g.fillStyle = d > r - 1.2 ? INK : f >= 2 && d < r - 3 ? '#FFFFFF' : d < r * 0.5 ? '#FFF1B8' : '#FFB36B';
      if (f >= 3 && d < r - 2.5) continue; // the last frame is a ring
      g.fillRect(x, y, 1, 1);
    }
    return c;
  });
}

// ---------- crouching: your avatar with the upper body lowered and the legs folded ----------
const crouches = new WeakMap<HeroFrames, HTMLCanvasElement>();
export function crouchFrame(hf: HeroFrames) {
  let made = crouches.get(hf);
  if (!made) { made = makeCrouch(hf); crouches.set(hf, made); }
  return made;
}
function makeCrouch(hf: HeroFrames) {
  return ((): HTMLCanvasElement => {
    const c = canvas(FW, FH), g = c.getContext('2d')!, src = hf.idle[0];
    g.drawImage(src, 0, 0, FW, 44, 0, 10, FW, 44);       // head and body, 10 px lower (the bottom clips)
    g.drawImage(src, 0, 44, FW, FH - 44, 0, FH - 5, FW, 5); // the legs, folded under
    return c;
  })();
}
