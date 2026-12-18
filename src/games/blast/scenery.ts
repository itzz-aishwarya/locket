// Color Blast's six places (decision 107), all drawn in code so they look like nothing else in Locket: a park, a
// subway city, a toy factory, crystal caves, a cloud harbour and the Gloom's castle. Each has a palette, its own
// ground / ledge / block tiles, three props and two parallax layers over a sky. Everything is drawn in full colour;
// gloom() makes the drained, grey copy that your paint washes back off.

export type Place = 'park' | 'city' | 'factory' | 'caves' | 'harbor' | 'castle';
export type Pal = {
  sky: [string, string]; far: string; farD: string; near: string; nearD: string; light: string;
  top: string; topL: string; fill: string; fillD: string; speck: string; plat: string; platD: string; block: string; blockD: string;
  paint: string[]; // the paint colours your shots splash
};
export const PAL: Record<Place, Pal> = {
  park: { sky: ['#8FD3F7', '#E3F6FF'], far: '#A8DCA0', farD: '#86C688', near: '#5DAE6C', nearD: '#3F8C55', light: '#FFF6C8', top: '#78C95C', topL: '#A8E58A', fill: '#B8834F', fillD: '#92653D', speck: '#D9A36B', plat: '#C9955E', platD: '#94683F', block: '#E9B86C', blockD: '#B98A45', paint: ['#FF6FA8', '#FFD23F', '#4FC3F7', '#6EE07A', '#B388FF', '#FF8A50'] },
  city: { sky: ['#4B3F8F', '#F29FBF'], far: '#6B5BA6', farD: '#55498A', near: '#3E3570', nearD: '#2E2856', light: '#FFE38A', top: '#B7BED0', topL: '#E3E7F0', fill: '#6F7790', fillD: '#565D74', speck: '#848CA6', plat: '#C64B5C', platD: '#8E2F42', block: '#B86B4F', blockD: '#8C4E38', paint: ['#FF4FA3', '#3FF0FF', '#FFE14F', '#9F6BFF', '#5CFF9B', '#FF8F4F'] },
  factory: { sky: ['#F4D8AE', '#FFF3DE'], far: '#E0BD8E', farD: '#C49C6C', near: '#9A7B5B', nearD: '#7A5E43', light: '#FFF0A8', top: '#F4C53A', topL: '#FFE27A', fill: '#7E8190', fillD: '#5F6270', speck: '#9A9DAA', plat: '#555A6B', platD: '#3B3F4D', block: '#D9954E', blockD: '#A86C34', paint: ['#EF3B36', '#2E86EB', '#F7C628', '#2FC46A', '#F2762A', '#9B55D9'] },
  caves: { sky: ['#1A2440', '#2E3B5E'], far: '#2B3A5C', farD: '#223051', near: '#1F2B47', nearD: '#162039', light: '#7FF2E8', top: '#6E8DB6', topL: '#9CB8DC', fill: '#3B4B6E', fillD: '#2C3956', speck: '#7FE0E0', plat: '#5FB8D6', platD: '#3D8AA8', block: '#5A6A92', blockD: '#41507A', paint: ['#5FF2E8', '#C97BFF', '#FF7FD0', '#7FFFAE', '#FFE57F', '#7FA8FF'] },
  harbor: { sky: ['#FFB79A', '#FFF0E0'], far: '#FFE2D2', farD: '#F5C9B8', near: '#B98AC9', nearD: '#946AA8', light: '#FFFFFF', top: '#FFFFFF', topL: '#FFFFFF', fill: '#E7DDF5', fillD: '#CBBCE6', speck: '#F3EEFB', plat: '#B5835A', platD: '#87603F', block: '#DCA26C', blockD: '#AE7944', paint: ['#FF8A7A', '#4FC4C4', '#FFD04F', '#9C88F0', '#FF9EC4', '#7FD39A'] },
  castle: { sky: ['#24183F', '#5E4285'], far: '#3B2A63', farD: '#2E2050', near: '#4B3878', nearD: '#392A5E', light: '#FFD86A', top: '#C5B8D8', topL: '#E6DDF2', fill: '#7A6A96', fillD: '#5E4F7A', speck: '#9585B0', plat: '#A99BC4', platD: '#7E6FA0', block: '#8E7FB0', blockD: '#6B5C8E', paint: ['#FFD23F', '#C27BFF', '#FF7FA8', '#7FE3FF', '#FFB04F', '#8FF0B0'] },
};
export const INK = '#3A2C4A';
export const T = 16;

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rand = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rect = (g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(g: CanvasRenderingContext2D, c: string, cx: number, cy: number, r: number) {
  g.fillStyle = c;
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
}
function tri(g: CanvasRenderingContext2D, c: string, x0: number, x1: number, tipX: number, baseY: number, tipY: number) {
  g.fillStyle = c;
  const h = Math.abs(baseY - tipY), dir = tipY < baseY ? -1 : 1;
  for (let i = 0; i <= h; i++) { const k = i / h, l = x0 + (tipX - x0) * k, r = x1 + (tipX - x1) * k; g.fillRect(Math.round(l), baseY + dir * i, Math.max(1, Math.round(r - l)), 1); }
}

// ---------- tiles ----------
/** A ground tile; `up`, `left`, `right` say which sides are open (so get a top edge or a side edge). */
export function groundTile(place: Place, x: number, y: number, up: boolean, left: boolean, right: boolean): HTMLCanvasElement {
  const P = PAL[place], c = canvas(T, T), g = c.getContext('2d')!, rnd = rand(x * 73 + y * 31 + 7);
  rect(g, P.fill, 0, 0, T, T);
  for (let i = 0; i < 5; i++) rect(g, rnd() < 0.5 ? P.fillD : P.speck, Math.floor(rnd() * 14), Math.floor(rnd() * 14), 2, place === 'city' || place === 'castle' ? 1 : 2);
  if (place === 'castle' || place === 'city') { // bricks / slabs
    rect(g, P.fillD, 0, 7, T, 1); rect(g, P.fillD, 0, 15, T, 1); rect(g, P.fillD, (y % 2) * 8, 0, 1, 7); rect(g, P.fillD, ((y + 1) % 2) * 8 + 4, 8, 1, 7);
  }
  if (place === 'factory') { rect(g, P.fillD, 0, 0, T, 1); rect(g, P.fillD, 0, 0, 1, T); for (const [a, b] of [[3, 3], [12, 3], [3, 12], [12, 12]]) rect(g, P.speck, a, b, 1, 1); }
  if (left) rect(g, P.fillD, 0, 0, 2, T);
  if (right) rect(g, P.fillD, T - 2, 0, 2, T);
  if (up) {
    if (place === 'park') { rect(g, P.top, 0, 0, T, 5); rect(g, P.topL, 0, 0, T, 2); for (let i = 0; i < 4; i++) rect(g, P.top, Math.floor(rnd() * 15), 5, 1, 1 + Math.floor(rnd() * 2)); }
    else if (place === 'city') { rect(g, P.top, 0, 0, T, 4); rect(g, P.topL, 0, 0, T, 1); rect(g, P.fillD, 0, 4, T, 1); }
    else if (place === 'factory') { rect(g, '#2B2B33', 0, 0, T, 4); for (let i = -4; i < T; i += 6) for (let k = 0; k < 4; k++) rect(g, P.top, i + k, k, 3, 1); }
    else if (place === 'caves') { rect(g, P.top, 0, 0, T, 4); rect(g, P.topL, 0, 0, T, 1); if (rnd() < 0.4) { const cx = 3 + Math.floor(rnd() * 10); tri(g, P.speck, cx - 2, cx + 2, cx, 1, -3); } }
    else if (place === 'harbor') { disc(g, P.top, 4, 3, 4); disc(g, P.top, 11, 2, 5); rect(g, P.top, 0, 2, T, 4); rect(g, P.fillD, 0, 6, T, 1); }
    else { rect(g, P.top, 0, 0, T, 4); rect(g, P.topL, 0, 0, T, 1); rect(g, P.fillD, 7, 0, 1, 4); }
    rect(g, INK, 0, 0, T, 1);
  }
  return c;
}
export function ledgeTile(place: Place, leftEnd: boolean, rightEnd: boolean): HTMLCanvasElement {
  const P = PAL[place], c = canvas(T, T), g = c.getContext('2d')!;
  rect(g, INK, 0, 0, T, 7);
  rect(g, P.plat, 0, 1, T, 4); rect(g, P.platD, 0, 5, T, 1);
  if (place === 'city') { for (let x = 1; x < T; x += 5) { rect(g, P.platD, x, 1, 1, 4); } }
  if (place === 'factory') { for (let x = 2; x < T; x += 5) disc(g, '#8C90A0', x, 3, 1); }
  if (place === 'park' || place === 'harbor') rect(g, P.platD, 0, 3, T, 1);
  if (leftEnd) rect(g, INK, 0, 0, 1, 7);
  if (rightEnd) rect(g, INK, T - 1, 0, 1, 7);
  return c;
}
export function blockTile(place: Place): HTMLCanvasElement {
  const P = PAL[place], c = canvas(T, T), g = c.getContext('2d')!;
  rect(g, INK, 0, 0, T, T); rect(g, P.block, 1, 1, 14, 14); rect(g, P.blockD, 1, 12, 14, 3); rect(g, P.blockD, 12, 1, 3, 14);
  if (place === 'park' || place === 'factory' || place === 'harbor') { rect(g, P.blockD, 2, 2, 12, 1); rect(g, P.blockD, 7, 2, 2, 11); } // a crate
  else if (place === 'caves') { tri(g, P.speck, 4, 10, 7, 12, 3); }
  else { rect(g, P.blockD, 1, 7, 14, 1); }
  rect(g, '#FFFFFF', 2, 2, 2, 1);
  return c;
}
/** The Gloom's goo (deadly), two frames. */
export function gooTile(top: boolean, f: number): HTMLCanvasElement {
  const c = canvas(T, T), g = c.getContext('2d')!;
  rect(g, '#3B2550', 0, 0, T, T);
  for (let x = 0; x < T; x += 4) rect(g, '#4E3268', (x + f * 2) % T, 6 + ((x / 4 + f) % 2) * 4, 2, 2);
  if (top) { rect(g, '#6A4A8A', 0, 0, T, 3); for (let x = 0; x < T; x += 4) rect(g, '#8A68AA', (x + f * 2) % T, 0, 2, 1); }
  return c;
}
export function spikeTile(): HTMLCanvasElement {
  const c = canvas(T, T), g = c.getContext('2d')!;
  for (const x of [0, 5, 10]) { tri(g, INK, x, x + 6, x + 3, 16, 4); tri(g, '#7A6A96', x + 1, x + 5, x + 3, 15, 6); }
  return c;
}

// ---------- props (a small, c medium, e tall), drawn standing on (x, ground) ----------
export function drawProp(g: CanvasRenderingContext2D, place: Place, kind: 'a' | 'c' | 'e', x: number, ground: number, seed: number) {
  const P = PAL[place], rnd = rand(seed + 3);
  const p = P.paint[seed % P.paint.length];
  if (place === 'park') {
    if (kind === 'a') { disc(g, INK, x + 8, ground - 5, 6); disc(g, P.near, x + 8, ground - 5, 5); for (let i = 0; i < 3; i++) disc(g, p, x + 4 + i * 4, ground - 7 + (i % 2) * 3, 1); }
    else if (kind === 'c') { rect(g, INK, x, ground - 12, 24, 3); rect(g, P.plat, x + 1, ground - 11, 22, 1); rect(g, INK, x + 2, ground - 9, 2, 9); rect(g, INK, x + 20, ground - 9, 2, 9); rect(g, INK, x, ground - 18, 24, 2); rect(g, P.plat, x + 1, ground - 17, 22, 1); }
    else { rect(g, INK, x + 6, ground - 26, 6, 26); rect(g, P.fill, x + 7, ground - 26, 4, 26); disc(g, INK, x + 9, ground - 34, 14); disc(g, P.near, x + 9, ground - 34, 13); disc(g, P.far, x + 4, ground - 38, 5); for (let i = 0; i < 4; i++) disc(g, p, x + rnd() * 20 - 1, ground - 40 + rnd() * 14, 1); }
  } else if (place === 'city') {
    if (kind === 'a') { rect(g, INK, x + 2, ground - 10, 12, 10); rect(g, '#9AA3B8', x + 3, ground - 9, 10, 9); for (let i = 0; i < 4; i++) rect(g, INK, x + 4, ground - 8 + i * 2, 8, 1); }
    else if (kind === 'c') { rect(g, INK, x, ground - 16, 18, 16); rect(g, '#C3CCDA', x + 1, ground - 15, 16, 15); disc(g, INK, x + 9, ground - 8, 5); disc(g, '#8C95AA', x + 9, ground - 8, 4); rect(g, INK, x + 5, ground - 8, 8, 1); }
    else { rect(g, INK, x + 7, ground - 48, 2, 48); rect(g, INK, x + 2, ground - 50, 12, 6); rect(g, p, x + 3, ground - 49, 10, 4); rect(g, '#FFFFFF', x + 4, ground - 48, 3, 1); }
  } else if (place === 'factory') {
    if (kind === 'a') { rect(g, INK, x + 2, ground - 14, 12, 14); rect(g, p, x + 3, ground - 13, 10, 13); rect(g, INK, x + 2, ground - 10, 12, 1); rect(g, INK, x + 2, ground - 5, 12, 1); }
    else if (kind === 'c') { for (const [ox, oy] of [[0, 0], [12, 0], [6, 12]]) { rect(g, INK, x + ox, ground - 12 - oy, 12, 12); rect(g, P.block, x + ox + 1, ground - 11 - oy, 10, 10); rect(g, P.blockD, x + ox + 5, ground - 11 - oy, 2, 10); } }
    else { rect(g, INK, x + 4, ground - 52, 10, 52); rect(g, '#A8ABB8', x + 5, ground - 52, 8, 52); for (let y = ground - 48; y < ground; y += 10) rect(g, '#7E8190', x + 5, y, 8, 2); rect(g, INK, x + 2, ground - 54, 14, 3); disc(g, '#E9E3F0', x + 10, ground - 60, 4); disc(g, '#FFFFFF', x + 6, ground - 64, 3); }
  } else if (place === 'caves') {
    if (kind === 'a') { for (const [ox, h] of [[2, 8], [6, 12], [10, 7]]) { tri(g, INK, x + ox - 1, x + ox + 5, x + ox + 2, ground, ground - h - 1); tri(g, p, x + ox, x + ox + 4, x + ox + 2, ground - 1, ground - h); } }
    else if (kind === 'c') { rect(g, INK, x + 6, ground - 10, 4, 10); rect(g, '#E9E3F0', x + 7, ground - 10, 2, 10); disc(g, INK, x + 8, ground - 13, 7); disc(g, p, x + 8, ground - 13, 6); for (let i = 0; i < 3; i++) rect(g, '#FFFFFF', x + 4 + i * 4, ground - 15 + (i % 2) * 2, 1, 1); }
    else { tri(g, INK, x, x + 14, x + 7, ground, ground - 42); tri(g, p, x + 2, x + 12, x + 7, ground - 1, ground - 39); tri(g, '#FFFFFF', x + 5, x + 7, x + 6, ground - 6, ground - 34); }
  } else if (place === 'harbor') {
    if (kind === 'a') { disc(g, INK, x + 8, ground - 4, 6); disc(g, P.plat, x + 8, ground - 4, 5); disc(g, P.platD, x + 8, ground - 4, 2); }
    else if (kind === 'c') { rect(g, INK, x + 7, ground - 22, 2, 22); rect(g, INK, x + 3, ground - 30, 10, 9); rect(g, P.light, x + 4, ground - 29, 8, 7); rect(g, '#FFE38A', x + 6, ground - 27, 4, 3); }
    else { rect(g, INK, x + 7, ground - 30, 1, 30); disc(g, INK, x + 8, ground - 42, 9); disc(g, p, x + 8, ground - 42, 8); rect(g, '#FFFFFF', x + 4, ground - 46, 2, 2); tri(g, INK, x + 6, x + 10, x + 8, ground - 33, ground - 30); }
  } else {
    if (kind === 'a') { rect(g, INK, x + 5, ground - 10, 6, 10); rect(g, '#F3EEE2', x + 6, ground - 9, 4, 9); disc(g, '#FFD86A', x + 8, ground - 13, 2); }
    else if (kind === 'c') { rect(g, INK, x + 2, ground - 16, 12, 16); rect(g, p, x + 3, ground - 15, 10, 12); tri(g, p, x + 3, x + 13, x + 8, ground - 3, ground + 1); rect(g, '#FFD86A', x + 7, ground - 12, 2, 6); }
    else { rect(g, INK, x + 2, ground - 48, 2, 48); rect(g, INK, x + 4, ground - 46, 12, 20); rect(g, p, x + 5, ground - 45, 10, 18); tri(g, INK, x + 4, x + 16, x + 10, ground - 26, ground - 20); tri(g, p, x + 5, x + 15, x + 10, ground - 27, ground - 22); disc(g, '#FFD86A', x + 3, ground - 50, 2); }
  }
}

// ---------- the sky and two parallax layers (LAYER_W wide, seamless; 195 tall) ----------
export const LAYER_W = 512, LAYER_H = 195;
export function skyArt(place: Place): HTMLCanvasElement {
  const P = PAL[place], c = canvas(1, LAYER_H), g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, LAYER_H); gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 1, LAYER_H);
  return c;
}
export function layerArt(place: Place, depth: 0 | 1): HTMLCanvasElement {
  const P = PAL[place], c = canvas(LAYER_W, LAYER_H), g = c.getContext('2d')!, rnd = rand(depth * 97 + place.length * 13 + 5);
  const W = LAYER_W, base = depth ? 150 : 128, col = depth ? P.near : P.far, colD = depth ? P.nearD : P.farD;
  const wrap = (draw: (dx: number) => void) => { draw(0); draw(W); draw(-W); };
  if (place === 'park') {
    if (!depth) { for (let x = 0; x < W; x += 4) { const h = 22 + Math.sin(x / 60) * 10 + Math.sin(x / 23) * 4; rect(g, col, x, base - h, 4, LAYER_H - base + h); } for (let i = 0; i < 9; i++) { const x = rnd() * W; wrap((dx) => { disc(g, colD, x + dx, base - 30 - rnd() * 6, 9 + rnd() * 5); }); } }
    else { for (let i = 0; i < 7; i++) { const x = i * 74 + rnd() * 20, r = 14 + rnd() * 8; wrap((dx) => { rect(g, P.fillD, x + dx - 2, base - 24, 5, 30); disc(g, colD, x + dx, base - 30 - r, r + 1); disc(g, col, x + dx, base - 30 - r, r); }); } rect(g, col, 0, base, W, LAYER_H - base); for (let x = 0; x < W; x += 10) { rect(g, '#FFFFFF', x, base - 8, 2, 10); } rect(g, '#FFFFFF', 0, base - 6, W, 1); }
  } else if (place === 'city') {
    for (let x = 0; x < W;) {
      const w = 26 + Math.floor(rnd() * (depth ? 40 : 30)), h = (depth ? 40 : 60) + Math.floor(rnd() * (depth ? 50 : 70));
      rect(g, col, x, base - h, w, LAYER_H - base + h); rect(g, colD, x + w - 3, base - h, 3, LAYER_H - base + h);
      for (let wy = base - h + 6; wy < base - 4; wy += 9) for (let wx = x + 4; wx < x + w - 6; wx += 7) if (rnd() < 0.55) rect(g, P.light, wx, wy, 3, 4);
      if (depth && rnd() < 0.5) { const sc = P.paint[Math.floor(rnd() * 6)]; rect(g, INK, x + 4, base - h - 10, Math.min(24, w - 6), 9); rect(g, sc, x + 5, base - h - 9, Math.min(22, w - 8), 7); }
      x += w + (depth ? 6 : 2);
    }
  } else if (place === 'factory') {
    rect(g, col, 0, base - (depth ? 30 : 90), W, LAYER_H);
    if (!depth) for (let i = 0; i < 5; i++) { const x = i * 104 + 30, r = 18 + rnd() * 10; wrap((dx) => { disc(g, colD, x + dx, base - 50, r); disc(g, col, x + dx, base - 50, r - 6); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; rect(g, colD, x + dx + Math.cos(a) * (r + 2) - 3, base - 50 + Math.sin(a) * (r + 2) - 3, 6, 6); } }); }
    else { for (let x = 0; x < W; x += 64) { rect(g, colD, x, base - 60, 10, 60); rect(g, colD, x - 6, base - 64, 22, 6); } rect(g, colD, 0, base - 36, W, 4); for (let x = 0; x < W; x += 16) rect(g, '#F4C53A', x, base - 32, 8, 3); }
  } else if (place === 'caves') {
    for (let x = 0; x < W; x += 6) { const h = 30 + Math.sin(x / 40 + depth) * 14 + rnd() * 10; rect(g, col, x, 0, 6, h * (depth ? 0.9 : 0.6)); rect(g, col, x, base - h * 0.5, 6, LAYER_H); }
    for (let i = 0; i < (depth ? 6 : 10); i++) { const x = rnd() * W, y = base - 20 - rnd() * 60, s = depth ? 10 : 6; tri(g, colD, x - s, x + s, x, y + s * 2, y - s * 2); tri(g, P.paint[i % 6] + '', x - s + 2, x + s - 2, x, y + s * 2 - 2, y - s * 2 + 3); }
  } else if (place === 'harbor') {
    if (!depth) { for (let i = 0; i < 9; i++) { const x = rnd() * W, y = 40 + rnd() * 70; wrap((dx) => { disc(g, col, x + dx, y, 12 + rnd() * 6); disc(g, col, x + dx + 14, y + 4, 9); disc(g, col, x + dx - 14, y + 5, 8); }); } const ax = 300; rect(g, colD, ax, 58, 70, 18); disc(g, colD, ax, 67, 9); disc(g, colD, ax + 70, 67, 9); rect(g, colD, ax + 25, 76, 20, 8); }
    else { for (let x = 0; x < W; x += 48) { rect(g, col, x, base - 40, 6, 60); rect(g, colD, x - 2, base - 44, 10, 4); } rect(g, col, 0, base - 10, W, 30); for (let i = 0; i < 6; i++) { const x = rnd() * W; wrap((dx) => { rect(g, INK, x + dx, base - 70, 1, 30); disc(g, P.paint[i % 6], x + dx, base - 76, 6); }); } }
  } else {
    if (!depth) { disc(g, P.light, 420, 40, 14); for (let x = 0; x < W; x += 70) { const h = 70 + rnd() * 40; rect(g, col, x, base - h, 30, LAYER_H); tri(g, col, x - 4, x + 34, x + 15, base - h, base - h - 24); } }
    else { rect(g, col, 0, base - 26, W, LAYER_H); for (let x = 0; x < W; x += 16) rect(g, col, x, base - 34, 9, 8); for (let x = 20; x < W; x += 96) { rect(g, INK, x, base - 70, 2, 44); rect(g, P.paint[(x / 96) % 6 | 0], x + 2, base - 68, 14, 22); } }
  }
  return c;
}

/** The Gloom's version of a picture: drained of colour and dimmed (your paint washes this off). */
export function gloom(src: HTMLCanvasElement, dim = 0.62): HTMLCanvasElement {
  const c = canvas(src.width, src.height), g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * dim;
    d[i] = l * 0.92 + 14; d[i + 1] = l * 0.88 + 10; d[i + 2] = l * 1.02 + 22; // a cool, violet-grey cast
  }
  g.putImageData(img, 0, 0);
  return c;
}
