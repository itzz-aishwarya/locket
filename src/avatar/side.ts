// Your avatar seen side-on, for the games (decision 108): drawn from your look (hair style and colour, skin, eye colour,
// outfit style and colour) facing right, posed like a platformer hero: a six-frame walk with swinging arms and a bob,
// a tucked jump, a fall with arms up, a crouch, a breathing idle and a blink. The games mirror it to face left.
// Every frame is FW × FH with the feet on row FEET; an ink outline is traced round the whole figure.
import { COLOURS, type Look } from './catalog';

export const SW = 34, SH = 52, FEET = 49;
const INK = '#3A2C4A';

type Pal = { skin: string; skinD: string; hair: string; hairD: string; hairL: string; eye: string; top: string; topD: string; topL: string; low: string; lowD: string; shoe: string };
function mix(a: string, b: string, t: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0')).join('')}`;
}

// ---------- what each style looks like from the side ----------
type HairShape = 'long' | 'pigtails' | 'lowtails' | 'curls' | 'buns' | 'pony' | 'bob' | 'braids' | 'crown' | 'wavy' | 'pixie' | 'halfup' | 'topbun' | 'hime' | 'curlybob' | 'short' | 'spiky' | 'sidepart' | 'curlytop' | 'mop' | 'cap';
const GIRL_HAIR: HairShape[] = ['long', 'pigtails', 'curls', 'buns', 'pony', 'bob', 'braids', 'crown', 'pony', 'wavy', 'pixie', 'halfup', 'topbun', 'hime', 'lowtails', 'curlybob'];
const BOY_HAIR: HairShape[] = ['short', 'spiky', 'sidepart', 'curlytop', 'mop', 'cap'];
type Outfit = 'dress' | 'gown' | 'tutu' | 'topskirt' | 'pyjamas' | 'coat' | 'teeshorts' | 'hoodie' | 'overalls' | 'stripes' | 'polo' | 'jacket';
const GIRL_OUTFIT: Outfit[] = ['dress', 'dress', 'dress', 'topskirt', 'gown', 'dress', 'tutu', 'dress', 'dress', 'dress', 'gown', 'hoodie', 'topskirt', 'dress', 'dress', 'coat', 'topskirt', 'pyjamas'];
const BOY_OUTFIT: Outfit[] = ['teeshorts', 'hoodie', 'overalls', 'stripes', 'polo', 'jacket'];

export type Pose = { by: number; legs: [number, number, number, number][]; arm: [number, number]; crouch?: boolean; blink?: boolean; tuck?: boolean };

/** One frame of the side view. legs: [hip dx, foot dx, foot y, knee out] for the back leg then the front one. */
function frame(look: Look, pose: Pose): HTMLCanvasElement {
  const boy = look.body === 'boy';
  const skin = COLOURS.skin[look.skin.color]?.hex ?? '#F7D3B8', hair = COLOURS.hair[look.hair.color]?.hex ?? '#5C3B2E', eye = COLOURS.eyes[look.eyes.color]?.hex ?? '#6B4632', top = COLOURS.outfit[look.outfit.color]?.hex ?? '#C3E8D2';
  const outfit = (boy ? BOY_OUTFIT : GIRL_OUTFIT)[look.outfit.style] ?? 'dress', hs = (boy ? BOY_HAIR : GIRL_HAIR)[look.hair.style] ?? 'short';
  const pants = outfit === 'teeshorts' || outfit === 'polo' || outfit === 'stripes' ? '#7F8FB5' : outfit === 'pyjamas' ? top : '#55658A';
  const P: Pal = { skin, skinD: mix(skin, '#8A4A3A', 0.25), hair, hairD: mix(hair, INK, 0.3), hairL: mix(hair, '#FFFFFF', 0.35), eye, top, topD: mix(top, INK, 0.22), topL: mix(top, '#FFFFFF', 0.4), low: pants, lowD: mix(pants, INK, 0.25), shoe: boy ? '#5A3A2E' : mix(top, INK, 0.45) };
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const ell = (cx: number, cy: number, rx: number, ry: number, col: string) => { g.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, col: string) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n - Math.floor(w / 2), y0 + ((y1 - y0) * i) / n, col, w, 1); };

  const down = pose.crouch ? 8 : 0, by = pose.by + down;
  const hx = 17, headY = 13 + by, bodyTop = 25 + by; // a big chibi head, like your avatar's
  const longSkirt = outfit === 'gown' || outfit === 'coat';
  const skirt = outfit === 'dress' || outfit === 'gown' || outfit === 'tutu' || outfit === 'topskirt' || outfit === 'coat';
  const hemY = outfit === 'tutu' ? 36 + by : longSkirt ? 42 + by : 39 + by;
  const hipY = (skirt ? 35 : 34) + by;

  // --- the back hair (behind everything)
  const back = () => {
    if (hs === 'long' || hs === 'crown' || hs === 'hime' || hs === 'wavy' || hs === 'curls') {
      const len = hs === 'curls' ? 34 : 38, w = hs === 'curls' ? 7 : 6;
      for (let y = 8; y <= len + by - 4; y++) { const wob = hs === 'wavy' || hs === 'curls' ? Math.round(Math.sin(y / 2.2)) : 0; px(hx - 11 + wob - (y > 22 ? 1 : 0), y, P.hair, w + 2 + (hs === 'curls' ? 2 : 0), 1); }
      for (let y = 24; y <= len + by - 4; y += 3) px(hx - 10, y, P.hairD, 2, 1);
    } else if (hs === 'pigtails' || hs === 'lowtails') {
      const ty = hs === 'pigtails' ? 9 : 16;
      px(hx - 13, ty + by, P.hairD, 3, 3); // the tie
      for (let y = ty + 2; y < ty + 15; y++) px(hx - 15 - Math.round((y - ty) / 6), y + by, P.hair, 4, 1);
    } else if (hs === 'pony' || hs === 'halfup') {
      px(hx - 12, 7 + by, P.hairD, 3, 3);
      for (let y = 8; y < (hs === 'pony' ? 28 : 24); y++) px(hx - 15 + Math.round(Math.sin(y / 3)), y + by, P.hair, 4, 1);
    } else if (hs === 'braids') {
      for (let y = 16; y < 36; y += 3) { px(hx - 12, y + by, P.hair, 4, 2); px(hx - 11, y + 2 + by, P.hairD, 2, 1); }
      px(hx - 12, 36 + by, P.hairD, 4, 2);
    } else if (hs === 'bob' || hs === 'curlybob' || hs === 'mop') {
      for (let y = 8; y < 23; y++) px(hx - 11 - (hs === 'curlybob' && y % 3 === 0 ? 1 : 0), y + by, P.hair, 7, 1);
    }
  };

  // --- legs (back leg first, darker), from the hip to the foot, with a knee
  const legs = () => {
    pose.legs.forEach(([hdx, fdx, fy, knee], i) => {
      const hipX = hx - 1 + hdx, footX = hx - 1 + fdx, footY = fy;
      const kx = (hipX + footX) / 2 + knee, ky = (hipY + footY) / 2 - Math.abs(knee) * 0.4;
      const legCol = skirt ? (i === 0 ? P.skinD : P.skin) : i === 0 ? P.lowD : P.low;
      line(hipX, hipY, kx, ky, 4, legCol); line(kx, ky, footX, footY - 2, 4, legCol);
      if (!skirt && (outfit === 'teeshorts' || outfit === 'polo' || outfit === 'stripes')) { line(kx, ky + 1, footX, footY - 2, 3, i === 0 ? P.skinD : P.skin); } // shorts: bare shins
      if (outfit === 'pyjamas') px(footX - 2, footY - 3, P.topL, 4, 1);
      px(footX - 2, footY - 2, i === 0 ? mix(P.shoe, INK, 0.25) : P.shoe, 6, 2); // a shoe, toe forward
      px(footX + 2, footY - 3, i === 0 ? mix(P.shoe, INK, 0.25) : P.shoe, 2, 1);
    });
  };

  // --- body and outfit
  const body = () => {
    // torso
    for (let y = bodyTop; y <= hipY; y++) px(hx - 5, y, P.top, 10, 1);
    px(hx - 5, bodyTop, P.topD, 10, 1); px(hx + 4, bodyTop + 1, P.topL, 1, hipY - bodyTop - 2); // a light edge at the front
    if (skirt) {
      for (let y = hipY - 3; y <= hemY; y++) { const k = (y - (hipY - 3)) / Math.max(1, hemY - hipY + 3), flare = outfit === 'tutu' ? 6 : longSkirt ? 6 : 5; const w = Math.round(10 + k * flare * 2); px(hx - w / 2, y, y === hemY ? P.topD : P.top, w, 1); }
      if (outfit === 'tutu') for (let x = hx - 10; x < hx + 10; x += 3) px(x, hemY - 1, P.topL, 2, 1);
      if (outfit === 'topskirt') { px(hx - 5, hipY - 4, mix(P.top, '#FFFFFF', 0.6), 10, 2); } // the blouse's hem
      if (outfit === 'dress') { px(hx - 4, bodyTop + 3, P.topL, 2, 1); px(hx + 1, bodyTop + 6, P.topL, 2, 1); }
      if (outfit === 'gown') { px(hx - 6, hipY - 2, P.topL, 12, 1); }
    } else {
      px(hx - 5, hipY, P.lowD, 10, 2);
      if (outfit === 'stripes') for (let y = bodyTop + 2; y < hipY; y += 3) px(hx - 5, y, P.topL, 10, 1);
      if (outfit === 'overalls') { px(hx - 4, bodyTop + 5, P.low, 8, hipY - bodyTop - 5); px(hx - 3, bodyTop, P.low, 2, 6); px(hx + 1, bodyTop, P.low, 2, 6); px(hx - 1, bodyTop + 8, '#FFD86A', 2, 2); }
      if (outfit === 'hoodie') { px(hx - 7, bodyTop - 1, P.topD, 4, 6); px(hx - 1, bodyTop + 6, P.topD, 6, 1); }
      if (outfit === 'polo') { px(hx, bodyTop, '#FFFFFF', 4, 2); }
      if (outfit === 'jacket') { px(hx + 2, bodyTop, P.topL, 1, hipY - bodyTop); px(hx + 3, bodyTop + 3, '#FFD86A', 1, 1); px(hx + 3, bodyTop + 7, '#FFD86A', 1, 1); }
    }
    if (outfit === 'coat') { px(hx + 3, bodyTop + 2, '#FFFFFF', 1, 1); px(hx + 3, bodyTop + 6, '#FFFFFF', 1, 1); }
    // neck
    px(hx - 1, bodyTop - 2, P.skinD, 3, 2);
  };

  // --- the head, in profile facing right
  const head = () => {
    ell(hx, headY, 11, 11, P.hair);                        // the back of the head is hair
    ell(hx + 2, headY + 1, 9, 9, P.skin);                  // the face
    px(hx + 11, headY + 2, P.skin, 1, 3);                  // the nose
    px(hx + 8, headY + 8, P.skinD, 3, 1);                  // the chin's shade
    // fringe / top of the hair over the forehead
    for (let x = hx - 8; x <= hx + 10; x++) { const yy = headY - 11 + Math.round(Math.abs(x - hx) / 4); px(x, yy, P.hair, 1, 5 + (x > hx + 4 ? (x % 2) : 1)); }
    px(hx - 5, headY - 8, P.hairL, 5, 1); px(hx - 6, headY - 7, P.hairL, 2, 1); // a shine
    // the ear, and hair in front of it
    px(hx - 2, headY + 1, P.skin, 3, 4); px(hx - 1, headY + 2, P.skinD, 1, 2);
    px(hx - 4, headY - 3, P.hair, 2, 7);
    // eye (looking ahead), lashes, blush, mouth
    const ex = hx + 6, ey = headY - 2;
    if (pose.blink) px(ex - 1, ey + 3, INK, 4, 1);
    else { px(ex, ey, INK, 3, 5); px(ex + 1, ey + 1, P.eye, 2, 3); px(ex + 1, ey + 1, '#FFFFFF', 1, 1); px(ex + 2, ey + 3, mix(P.eye, '#FFFFFF', 0.4), 1, 1); if (!boy) { px(ex + 3, ey - 1, INK, 1, 1); px(ex + 2, ey - 1, INK, 1, 1); } }
    px(ex - 2, ey + 6, mix(P.skin, '#F06C9B', 0.45), 3, 1);
    px(ex + 3, headY + 6, mix(P.skinD, INK, 0.3), 2, 1);
    // style details on top
    if (hs === 'spiky') { for (const [x, h] of [[hx - 7, 4], [hx - 3, 5], [hx + 1, 4], [hx + 5, 3]]) for (let k = 0; k < h; k++) px(x + Math.floor(k / 2), headY - 11 - k, P.hair, Math.max(1, 3 - k), 1); }
    if (hs === 'buns' || hs === 'topbun') { ell(hs === 'topbun' ? hx - 1 : hx - 7, headY - 12, 4, 3, P.hair); px(hs === 'topbun' ? hx - 3 : hx - 9, headY - 13, P.hairL, 2, 1); }
    if (hs === 'curlytop' || hs === 'curls' || hs === 'curlybob') for (let x = hx - 8; x <= hx + 6; x += 3) ell(x, headY - 11, 2, 2, P.hair);
    if (hs === 'sidepart') { px(hx + 1, headY - 12, P.hair, 7, 2); px(hx + 7, headY - 10, P.hair, 4, 3); }
    if (hs === 'mop') { px(hx - 9, headY - 11, P.hair, 18, 3); px(hx + 5, headY - 8, P.hair, 6, 5); }
    if (hs === 'hime') px(hx + 4, headY - 7, P.hair, 7, 3);
    if (hs === 'crown') for (const [x, col] of [[hx - 6, '#F7B9CB'], [hx - 2, '#FFE6A1'], [hx + 2, '#C3E8D2']] as const) { ell(x, headY - 11, 1, 1, col); }
    if (hs === 'cap') { px(hx - 9, headY - 12, P.top, 18, 6); px(hx + 6, headY - 7, P.topD, 8, 2); px(hx - 5, headY - 11, P.topL, 3, 1); }
    if (hs === 'pixie' || hs === 'short') px(hx - 11, headY - 2, P.hairD, 2, 6);
  };

  // --- the front arm, swinging
  const arm = () => {
    const sx = hx + 1, sy = bodyTop + 2, [ax, ay] = pose.arm;
    const hxp = sx + ax, hyp = sy + 8 + ay;
    const sleeve = outfit === 'teeshorts' || outfit === 'polo' || outfit === 'stripes' || outfit === 'dress' || outfit === 'tutu';
    const mx = (sx + hxp) / 2, my = (sy + hyp) / 2;
    line(sx, sy - 1, mx, my, 5, INK); line(mx, my, hxp, hyp, 5, INK); px(hxp - 2, hyp - 1, INK, 5, 4); // outlined, so it reads against the body
    line(sx, sy, mx, my, 3, P.topD);
    line(mx, my, hxp, hyp, 3, sleeve ? P.skin : P.topD);
    px(hxp - 1, hyp, P.skin, 3, 2); // the hand
  };

  back();
  legs();
  body();
  arm();
  head();
  // trace an ink outline round the whole figure
  const img = g.getImageData(0, 0, SW, SH), d = img.data, out = new Uint8Array(SW * SH);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < SW && y < SH && d[(y * SW + x) * 4 + 3] > 0;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) out[y * SW + x] = 1;
  g.fillStyle = INK;
  for (let i = 0; i < out.length; i++) if (out[i]) g.fillRect(i % SW, Math.floor(i / SW), 1, 1);
  return c;
}

// ---------- the poses ----------
const WALK: Pose[] = Array.from({ length: 6 }, (_, i) => {
  const ph = (i / 6) * Math.PI * 2;
  const leg = (o: number): [number, number, number, number] => { const s = Math.sin(ph + o), lift = Math.max(0, Math.cos(ph + o)) * 3; return [s * 1, s * 5, FEET - lift, lift > 1 ? 2 : 0]; };
  return { by: Math.abs(Math.sin(ph)) > 0.7 ? 0 : 1, legs: [leg(Math.PI), leg(0)], arm: [-Math.sin(ph) * 4, -Math.abs(Math.sin(ph))] };
});
const IDLE: Pose[] = [0, 1].map((b) => ({ by: b, legs: [[-1, -2, FEET, 0], [1, 1, FEET, 0]], arm: [-1, b] }));
const JUMP: Pose = { by: -1, legs: [[-1, -4, FEET - 5, -3], [1, 4, FEET - 7, 3]], arm: [3, -10] };
const FALL: Pose = { by: 0, legs: [[-1, -3, FEET, 0], [1, 3, FEET - 1, 0]], arm: [5, -12] };
const CROUCH: Pose = { by: 0, crouch: true, legs: [[-1, -4, FEET, -2], [1, 2, FEET, 6]], arm: [5, -3] };

export type SideFrames = { idle: HTMLCanvasElement[]; blink: HTMLCanvasElement; run: HTMLCanvasElement[]; jump: HTMLCanvasElement; fall: HTMLCanvasElement; crouch: HTMLCanvasElement };
/** All the side-view frames for a look (facing right). */
export function sideFrames(look: Look): SideFrames {
  return {
    idle: IDLE.map((p) => frame(look, p)), blink: frame(look, { ...IDLE[0], blink: true }),
    run: WALK.map((p) => frame(look, p)), jump: frame(look, JUMP), fall: frame(look, FALL), crouch: frame(look, CROUCH),
  };
}
