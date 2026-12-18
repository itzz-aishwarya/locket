// The hero is your own avatar (34 × 50 art px, the same composer as the menus), posed for running and jumping by
// moving its parts — the recipe in games/dash/dash_sprites.py (hero_pose / hero_float): idle ×2 (breathe), run ×4
// (feet step, body bobs), jump (knees tucked, pigtails drag), fall (legs dangle, pigtails fly up), plus a blink.
import type { Look } from '../../avatar/catalog';
import { compose, type Composed } from '../../avatar/compose';
import { SLOTS } from '../../avatar/catalog';
import { FEET, sideFrames } from '../../avatar/side';

export const FW = 34, FH = 52; // a hero frame: the avatar with 2 px of headroom
const LEG_TOP = 42, SPLIT = 17; // legs are rows 42–49; the left leg is x < 17

export type HeroFrames = { idle: HTMLCanvasElement[]; blink: HTMLCanvasElement; run: HTMLCanvasElement[]; jump: HTMLCanvasElement; fall: HTMLCanvasElement; crouch?: HTMLCanvasElement; feet: number; skin: string; skinEdge: string };

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Paints a composed avatar pixel by pixel (paths are runs of "M{x} {y}h{w}v1h-{w}z"). */
function paint(av: Composed, blink: boolean) {
  const c = canvas(34, 50), g = c.getContext('2d')!;
  const fill = (colour: string, d: string) => {
    if (!d) return;
    g.fillStyle = colour;
    for (const m of d.matchAll(/M(-?\d+) (-?\d+)h(\d+)/g)) g.fillRect(+m[1], +m[2], +m[3], 1);
  };
  for (const k of SLOTS) fill(av.c[k], av.d[k]);
  if (blink) { fill(av.c.s2, av.bk.s); fill('#5A3A57', av.bk.k); }
  return c;
}

type Pose = 'idle' | 'run' | 'jump' | 'fall';
function pose(av: HTMLCanvasElement, p: Pose, step = 0) {
  const f = canvas(FW, FH), g = f.getContext('2d')!;
  const upper = (dy: number) => g.drawImage(av, 0, 0, 34, LEG_TOP, 0, dy, 34, LEG_TOP);
  const legL = (x: number, y: number) => g.drawImage(av, 0, LEG_TOP, SPLIT, 8, x, y, SPLIT, 8);
  const legR = (x: number, y: number) => g.drawImage(av, SPLIT, LEG_TOP, 34 - SPLIT, 8, x, y, 34 - SPLIT, 8);
  if (p === 'idle') {
    legL(0, LEG_TOP + 2); legR(SPLIT, LEG_TOP + 2);
    upper(step === 1 ? 3 : 2); // breathe: head and body sink 1 px, the legs stay
  } else if (p === 'run') {
    const lift = [[0, 0], [1, 0], [0, 0], [0, 1]][step], bob = step === 1 || step === 3 ? 1 : 0;
    legL(step === 1 ? 1 : 0, LEG_TOP + 2 - lift[0] * 2);
    legR(step === 3 ? SPLIT - 1 : SPLIT, LEG_TOP + 2 - lift[1] * 2);
    upper(2 - bob);
  } else {
    if (p === 'jump') { legL(1, LEG_TOP - 1); legR(SPLIT - 1, LEG_TOP - 1); } // knees up under the skirt
    else { legL(-1, LEG_TOP + 2); legR(SPLIT + 1, LEG_TOP + 2); } // legs dangle a little apart
    upper(2);
    // pigtails (the outer columns) drag down on the way up and fly up on the way down
    const d = p === 'jump' ? 1 : -2;
    for (const [x0, x1] of [[0, 7], [27, 34]]) {
      g.clearRect(x0, 12, x1 - x0, LEG_TOP - 10);
      g.drawImage(av, x0, 10, x1 - x0, LEG_TOP - 10, x0, 12 + d, x1 - x0, LEG_TOP - 10);
    }
  }
  return f;
}

/** The lowest painted row of a frame (her feet), so the frame can stand on the hero's box. */
function feetRow(c: HTMLCanvasElement) {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  for (let y = c.height - 1; y >= 0; y--) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) return y;
  return c.height - 1;
}

/** The old front-facing hero (your avatar as drawn in the menus, posed by moving its parts). */
export function buildFrontHero(look: Look): HeroFrames {
  const still = compose(look);
  const av = paint(still, false), avBlink = paint(still, true);
  const idle = [pose(av, 'idle', 0), pose(av, 'idle', 1)];
  return {
    idle, blink: pose(avBlink, 'idle', 0),
    run: [0, 1, 2, 3].map((i) => pose(av, 'run', i)),
    jump: pose(av, 'jump'), fall: pose(av, 'fall'),
    feet: feetRow(idle[0]), skin: still.c.s2, skinEdge: still.c.s4,
  };
}

// ---------- your prince or princess (decision 103): a girl's hero is met by a prince, a boy's by a princess ----------
const PRINCE: Look = { body: 'boy', skin: { color: 4 }, hair: { style: 2, color: 1 }, eyes: { style: 1, color: 0 }, outfit: { style: 5, color: 13 } };
const PRINCESS: Look = { body: 'girl', skin: { color: 2 }, hair: { style: 0, color: 4 }, eyes: { style: 5, color: 4 }, outfit: { style: 4, color: 0 } };
const CROWN = ['.K...K...K.', 'KYK.KYK.KYK', 'KYYKYYYKYYK', 'KYRYYWYYRYK', 'KYYYYYYYYYK', 'KKKKKKKKKKK'];
const CROWN_PAL: Record<string, string> = { K: '#5A3A57', Y: '#FFD86A', R: '#E8536A', W: '#FFFFFF' };

/** A gold crown sat on the top of the head in every frame (found by the highest painted row near the middle). */
function crown(f: HTMLCanvasElement) {
  const g = f.getContext('2d')!, d = g.getImageData(0, 0, f.width, f.height).data;
  let top = 0;
  find: for (let y = 0; y < f.height; y++) for (let x = 12; x < 22; x++) if (d[(y * f.width + x) * 4 + 3] > 0) { top = y; break find; }
  const ox = 12, oy = Math.max(0, top - 3);
  CROWN.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = CROWN_PAL[c]; g.fillRect(ox + x, oy + y, 1, 1); } }));
  return f;
}

/** Who comes out of the castle to meet you: a prince for a girl, a princess for a boy, crowned. */
export function buildMate(you: Look): HeroFrames {
  const f = buildHero(you.body === 'boy' ? PRINCESS : PRINCE);
  [...f.idle, f.blink, ...f.run, f.jump, f.fall].forEach(crown);
  return f;
}

/** The games' hero (decision 108): your avatar side-on, facing right (the games mirror it to face left), with a
 * six-frame walk, a tucked jump, a fall, a crouch, a breathing idle and a blink. */
export function buildHero(look: Look): HeroFrames {
  const f = sideFrames(look), still = compose(look);
  return { idle: f.idle, blink: f.blink, run: f.run, jump: f.jump, fall: f.fall, crouch: f.crouch, feet: FEET, skin: still.c.s2, skinEdge: still.c.s4 };
}

/** Draws a frame facing right, or mirrored to face left. */
export function blit(g: CanvasRenderingContext2D, im: CanvasImageSource & { width: number }, x: number, y: number, left: boolean) {
  if (!left) { g.drawImage(im, x, y); return; }
  g.save(); g.translate(x + im.width, y); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore();
}
