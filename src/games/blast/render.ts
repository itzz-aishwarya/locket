// Draws a Color Blast frame (decision 107). Each place is pre-rendered twice: in full colour, and drained by the Gloom
// (scenery.gloom). Every paint splash cuts a blob into a mask; the colour version shows through the mask, so the world
// returns wherever your paint lands. The sky and the far scenery regain their colour as your painted share rises.
import { blit, FW, type HeroFrames } from '../dash/hero';
import { badgeArt, bossArt, burstArt, crouchFrame, drawBeam, foeArt, gunArt, inkArt, paintBlob, podArt } from './art';
import { BLOCK, BOSS_H, BOSS_W, fh, FOE_SIZE, GOO, GROUND, LEDGE, LIFT_W, paintPct, pH, PW, ROWS, type Run, type Splat, type Stage, T, THORN } from './engine';
import { blockTile, drawProp, gloom, gooTile, groundTile, INK, LAYER_H, LAYER_W, layerArt, ledgeTile, PAL, type Place, skyArt, spikeTile } from './scenery';

export const VIEW_H = 195, OY = 3;
export type Scene = {
  place: Place; level: HTMLCanvasElement; levelG: HTMLCanvasElement; mask: HTMLCanvasElement; paint: HTMLCanvasElement; tmp: HTMLCanvasElement;
  sky: HTMLCanvasElement; skyG: HTMLCanvasElement; far: HTMLCanvasElement; farG: HTMLCanvasElement; near: HTMLCanvasElement; nearG: HTMLCanvasElement;
  ledge: HTMLCanvasElement; hero: HeroFrames | null; tint: number;
};

export function prerender(st: Stage, hero: HeroFrames | null): Scene {
  const place = st.def.place, W = st.cols * T, H = ROWS * T;
  const level = document.createElement('canvas'); level.width = W; level.height = H;
  const g = level.getContext('2d')!; g.imageSmoothingEnabled = false;
  const at = (c: number, r: number) => (c < 0 || c >= st.cols ? GROUND : r < 0 ? 0 : r >= ROWS ? GROUND : st.tiles[r * st.cols + c]);
  const isG = (c: number, r: number) => at(c, r) === GROUND;
  // props behind everything
  st.props.forEach((p, i) => drawProp(g, place, p.kind, p.col * T, (p.row + 1) * T, i * 7 + p.col));
  const block = blockTile(place), spike = spikeTile();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < st.cols; c++) {
    const k = st.tiles[r * st.cols + c], x = c * T, y = r * T;
    if (k === GROUND) g.drawImage(groundTile(place, c, r, !isG(c, r - 1), !isG(c - 1, r) && at(c - 1, r) !== BLOCK, !isG(c + 1, r) && at(c + 1, r) !== BLOCK), x, y);
    else if (k === LEDGE) g.drawImage(ledgeTile(place, at(c - 1, r) !== LEDGE, at(c + 1, r) !== LEDGE), x, y);
    else if (k === BLOCK) g.drawImage(block, x, y);
    else if (k === THORN) g.drawImage(spike, x, y);
  }
  const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
  const paint = document.createElement('canvas'); paint.width = W; paint.height = H;
  const tmp = document.createElement('canvas');
  const sky = skyArt(place), far = layerArt(place, 0), near = layerArt(place, 1);
  return { place, level, levelG: gloom(level), mask, paint, tmp, sky, skyG: gloom(sky, 0.7), far, farG: gloom(far, 0.7), near, nearG: gloom(near, 0.66), ledge: ledgeTile(place, true, true), hero, tint: 0 };
}

/** A splash's shape: a blob with a few droplets around it. */
function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  const seed = Math.floor(x * 7 + y * 13);
  for (let i = 0; i < 5; i++) {
    const a = ((seed + i * 97) % 360) * (Math.PI / 180), d = r * (0.9 + ((seed >> i) % 5) / 10);
    g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(2, r * 0.32), 0, Math.PI * 2); g.fill();
  }
}
const splashTmp = document.createElement('canvas');
/** Paints splashes: the mask lets the true colours through there, and the paint itself is left on the surfaces it hit. */
export function applySplats(sc: Scene, splats: Splat[]) {
  if (!splats.length) return;
  const g = sc.mask.getContext('2d')!, pg = sc.paint.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  for (const s of splats) {
    blob(g, s.x, s.y, s.r);
    if (!s.c) continue;
    // the paint's own colour, only where there's something to land on (clipped to the scenery's shapes)
    const R = Math.ceil(s.r * 1.6) + 2, size = R * 2;
    if (splashTmp.width !== size) { splashTmp.width = size; splashTmp.height = size; }
    const tg = splashTmp.getContext('2d')!;
    tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, size, size);
    tg.fillStyle = s.c; blob(tg, R, R, s.r * 0.8);
    tg.globalCompositeOperation = 'destination-in';
    tg.drawImage(sc.level, s.x - R, s.y - R, size, size, 0, 0, size, size);
    tg.globalCompositeOperation = 'source-over';
    pg.globalAlpha = 0.5; pg.drawImage(splashTmp, Math.round(s.x - R), Math.round(s.y - R)); pg.globalAlpha = 1;
  }
}

export function draw(g: CanvasRenderingContext2D, r: Run, sc: Scene, vw: number, vh: number) {
  const clock = r.clock, P = PAL[sc.place], cam = Math.round(r.camX);
  g.imageSmoothingEnabled = false;
  const top = vh - VIEW_H, oy = top + OY;
  // the sky and scenery come back as you paint (eased, so it glows in rather than jumps)
  sc.tint += (Math.min(1, paintPct(r) / 55 + (r.cleared ? 1 : 0)) - sc.tint) * 0.05;
  const layer = (grey: HTMLCanvasElement, col: HTMLCanvasElement, speed: number, y: number) => {
    const off = -(Math.floor(cam * speed) % LAYER_W);
    for (let x = off; x < vw; x += LAYER_W) {
      g.drawImage(grey, x, y);
      if (sc.tint > 0.01) { g.globalAlpha = sc.tint; g.drawImage(col, x, y); g.globalAlpha = 1; }
    }
  };
  g.drawImage(sc.skyG, 0, 0, 1, LAYER_H, 0, top, vw, LAYER_H);
  if (sc.tint > 0.01) { g.globalAlpha = sc.tint; g.drawImage(sc.sky, 0, 0, 1, LAYER_H, 0, top, vw, LAYER_H); g.globalAlpha = 1; }
  if (top > 0) { g.fillStyle = sc.tint > 0.5 ? P.sky[0] : '#2A2236'; g.fillRect(0, 0, vw, top); }
  layer(sc.farG, sc.far, 0.2, top);
  layer(sc.nearG, sc.near, 0.5, top);
  // the level: the Gloom's grey, with your paint showing the colour through
  const w = Math.min(vw, sc.level.width - cam);
  g.drawImage(sc.levelG, cam, 0, w, ROWS * T, 0, oy, w, ROWS * T);
  if (sc.tmp.width !== vw || sc.tmp.height !== ROWS * T) { sc.tmp.width = vw; sc.tmp.height = ROWS * T; }
  const tg = sc.tmp.getContext('2d')!;
  tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, vw, ROWS * T);
  tg.drawImage(sc.level, cam, 0, w, ROWS * T, 0, 0, w, ROWS * T);
  tg.globalCompositeOperation = 'destination-in';
  tg.drawImage(sc.mask, cam, 0, w, ROWS * T, 0, 0, w, ROWS * T);
  tg.globalCompositeOperation = 'source-over';
  g.drawImage(sc.tmp, 0, oy);
  g.drawImage(sc.paint, cam, 0, w, ROWS * T, 0, oy, w, ROWS * T);
  // the goo, always the Gloom's
  const c0 = Math.max(0, Math.floor(cam / T)), c1 = Math.min(r.st.cols - 1, Math.ceil((cam + vw) / T)), f2 = Math.floor(clock / 0.35) % 2;
  for (let row = 0; row < ROWS; row++) for (let c = c0; c <= c1; c++) if (r.tiles[row * r.st.cols + c] === GOO) g.drawImage(gooTile(row === 0 || r.tiles[(row - 1) * r.st.cols + c] !== GOO, f2), c * T - cam, row * T + oy);
  const vis = (x: number, ww = 16) => x + ww >= cam - 8 && x <= cam + vw + 8;
  for (const l of r.lifts) if (vis(l.x, LIFT_W)) { for (let i = 0; i < 3; i++) g.drawImage(sc.ledge, l.x + i * T - cam, Math.round(l.y) + oy); g.fillStyle = INK; g.fillRect(l.x + LIFT_W / 2 - cam - 1, Math.round(l.y) + 7 + oy, 2, 6); }
  const paints = P.paint;
  for (const q of r.pods) if (q.alive && vis(q.x, 20)) g.drawImage(podArt(q.weapon, Math.floor(clock * 4) % 2), Math.round(q.x) - cam, Math.round(q.y) + oy);
  for (const k of r.pickups) if (!k.got && vis(k.x)) g.drawImage(badgeArt(k.weapon), Math.round(k.x) - cam, Math.round(k.y) + oy + (k.rest ? Math.round(Math.sin(clock * 4)) : 0));
  r.foes.forEach((f, i) => {
    if (!f.alive || !f.awake || !vis(f.x)) return;
    const [fw, h0] = FOE_SIZE[f.kind], frame = f.kind === 'bouncer' ? (f.onGround ? 1 : 0) : f.kind === 'spitter' ? (f.cool < 0.3 ? 1 : 0) : Math.floor(clock * 6 + i) % 2;
    const im = foeArt(f.kind, frame, f.dir, f.paint, paints[i % paints.length], f.flash > 0, f.kind === 'trooper' && fh(f) < h0);
    g.drawImage(im, Math.round(f.x) - 2 - cam, Math.round(f.y) - 2 + oy);
    void fw;
  });
  const b = r.boss;
  if (b && b.state !== 'wait' && b.state !== 'gone') {
    if (b.state === 'down') g.globalAlpha = Math.max(0, 1 - b.st / 2.2);
    g.drawImage(bossArt(sc.place, Math.floor(b.t * 3) % 2, b.state === 'down' ? 1 : 1 - b.hp / b.max, paints[0], b.flash > 0), Math.round(b.x) - cam, Math.round(b.y) + oy);
    g.globalAlpha = 1;
  }
  for (const q of r.pellets) if (q.alive) g.drawImage(inkArt(), Math.round(q.x) - cam, Math.round(q.y) + oy);
  for (const s of r.shots) {
    if (!s.alive) continue;
    if (s.beam) drawBeam(g, s.x - cam, s.y + oy, s.vx, s.vy, s.c);
    else g.drawImage(paintBlob(s.c), Math.round(s.x) - 2 - cam, Math.round(s.y) - 2 + oy);
  }
  drawPlayer(g, r, sc, cam, oy, paints);
  for (const f of r.fx) {
    const k = f.t / f.life, x = Math.round(f.x) - cam, y = Math.round(f.y) + oy;
    if (f.kind === 'boom') g.drawImage(burstArt(f.c, Math.min(3, Math.floor(k * 4))), x - 14, y - 14);
    else if (f.kind === 'drop') { g.fillStyle = f.c; g.globalAlpha = 1 - k; g.fillRect(x - 2, y, 4, 2); g.fillRect(x - 4, y - 1, 2, 1); g.fillRect(x + 2, y - 1, 2, 1); g.globalAlpha = 1; }
  }
  // RAINBOW: bands of colour sweeping out from you
  if (r.rainbowT > 0) {
    const k = 1 - r.rainbowT, cx = r.p.x + PW / 2 - cam, cy = r.p.y + 16 + oy, R = k * vw * 1.3;
    g.globalAlpha = Math.min(1, r.rainbowT * 2);
    paints.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, Math.max(1, R - i * 7), 0, Math.PI * 2); g.stroke(); });
    g.globalAlpha = 1;
  }
}

function drawPlayer(g: CanvasRenderingContext2D, r: Run, sc: Scene, cam: number, oy: number, paints: string[]) {
  const p = r.p, hf = sc.hero;
  if (!hf || p.dead > 0 || r.over > 0) return;
  if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) return;
  const h = pH(p);
  let fr: HTMLCanvasElement;
  if (p.crouch) fr = hf.crouch ?? crouchFrame(hf);
  else if (!p.onGround) fr = p.vy < 0 ? hf.jump : hf.fall;
  else if (Math.abs(p.vx) > 8) fr = hf.run[Math.floor(p.run / 8) % hf.run.length];
  else fr = r.clock % 3.2 < 0.12 ? hf.blink : hf.idle[Math.floor(r.clock * 1.6) % 2];
  const x = Math.round(p.x + PW / 2 - FW / 2) - cam, y = Math.round(p.y + h - hf.feet - 1) + oy;
  if (p.onGround) { g.fillStyle = 'rgba(30,20,40,0.25)'; g.fillRect(x + 10, y + hf.feet + 1, 14, 1); }
  const facing = p.aim[0] !== 0 ? p.aim[0] : p.face;
  blit(g, fr, x, y, facing < 0);
  const gun = gunArt(p.aim[0], p.aim[1], paints[Math.floor(r.clock * 2) % paints.length]);
  const hx = Math.round(p.x + PW / 2 + facing * 9) - cam, hy = Math.round(p.y + h * 0.55 + p.aim[1] * 6) + oy;
  g.drawImage(gun, hx - Math.floor(gun.width / 2), hy - Math.floor(gun.height / 2));
}
export { BOSS_H, BOSS_W };
