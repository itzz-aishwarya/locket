// Draws a Petal Dash frame at art resolution (1 art px = 1 canvas px; the canvas is scaled up crisp by CSS):
// three parallax layers, the level's still tiles (pre-rendered once per level), then everything that moves.
import { type Art, CELL, drawSprite, piecesOf, skinOf, skyOf } from './assets';
import { castleArt, CASTLE_H, CASTLE_W, drawFlag, drawPole, loveArt, shotArt, starItem } from './castle';
import { BLOCK, bossFrame, FLOAT, GIFT, GIFT_EMPTY, GROUND, HAZARD, heroInside, HH, HW, itemY, type Level, LIQUID, LIQUID_TOP, mateOut, ONEWAY, OY, POLE_TOP, ROWS, type Run, T, VIEW_H } from './engine';
import { blit, FW, type HeroFrames } from './hero';

const tile = (g: CanvasRenderingContext2D, sheet: CanvasImageSource, [c, r]: [number, number], x: number, y: number, w = T, h = T) =>
  g.drawImage(sheet, c * T, r * T, w, h, x, y, w, h);

/** The level's still parts: decorations behind, then ground, platforms, blocks, thorns and the liquid's body. */
export function prerender(lv: Level, art: Art): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = lv.cols * T; c.height = ROWS * T;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const at = (x: number, y: number) => (y >= ROWS ? GROUND : lv.tiles[y * lv.cols + Math.max(0, Math.min(lv.cols - 1, x))]);
  const isG = (x: number, y: number) => y < 0 ? false : at(x, y) === GROUND;
  for (const d of lv.decor) {
    const bx = d.col * T + T / 2, by = (d.row + 1) * T;
    if (d.kind === 'tuft') tile(g, art.tiles, CELL.tuft, d.col * T, d.row * T);
    else if (d.kind === 'flower') tile(g, art.tiles, CELL.flower[d.v % 3], d.col * T, d.row * T);
    else if (d.kind === 'decor') tile(g, art.tiles, CELL.decor(d.v % 6), d.col * T, d.row * T);
    else if (d.kind === 'tall') tile(g, art.tiles, CELL.tall(d.v % 4), d.col * T, by - 32, T, 32);
    else if (d.kind === 'big') tile(g, art.tiles, CELL.big, bx - 16, by - 32, 32, 32);
    else if (d.kind === 'signpost') tile(g, art.tiles, CELL.signpost, d.col * T, by - 32, T, 32);
    else if (d.kind === 'fence') tile(g, art.tiles, CELL.fence, d.col * T, d.row * T);
    else if (d.kind === 'bush') tile(g, art.tiles, CELL.bush, d.col * T, d.row * T);
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < lv.cols; x++) {
    const k = lv.tiles[y * lv.cols + x], px = x * T, py = y * T;
    if (k === GROUND) {
      const idx = (isG(x, y - 1) ? 0 : 1) | (isG(x + 1, y) ? 0 : 2) | (isG(x, y + 1) ? 0 : 4) | (isG(x - 1, y) ? 0 : 8);
      let cell = CELL.ground(idx);
      if (idx === 0) {
        const diag = [[-1, -1], [1, -1], [-1, 1], [1, 1]].findIndex(([dx, dy]) => !isG(x + dx, y + dy));
        if (diag >= 0) cell = CELL.inner(diag);
        else if ((x * 7 + y * 3) % 11 === 0) cell = CELL.alt((x + y) % 2);
      }
      tile(g, art.tiles, cell, px, py);
    } else if (k === FLOAT || k === ONEWAY) {
      const l = lv.tiles[y * lv.cols + x - 1] === k && x > 0, r = lv.tiles[y * lv.cols + x + 1] === k && x < lv.cols - 1;
      const i = !l && !r ? 3 : !l ? 0 : !r ? 2 : 1;
      tile(g, art.tiles, k === FLOAT ? CELL.float(i) : CELL.oneway(i), px, py);
    } else if (k === BLOCK) tile(g, art.tiles, CELL.block, px, py);
    else if (k === HAZARD) tile(g, art.tiles, CELL.hazard, px, py);
    else if (k === LIQUID) tile(g, art.tiles, CELL.liquid, px, py);
  }
  return c;
}

export type Scene = { lv: Level; still: HTMLCanvasElement; art: Art; hero: HeroFrames | null; mate?: HeroFrames | null };

export function draw(g: CanvasRenderingContext2D, r: Run, sc: Scene, vw: number, vh: number, reduced: boolean) {
  const { art, lv } = sc, clock = r.clock, S = art.sprites;
  g.imageSmoothingEnabled = false;
  const top = vh - VIEW_H; // letterbox above the view (taller screens)
  let cam = Math.round(r.camX);
  let shY = 0;
  if (r.shake > 0 && !reduced) { cam += Math.round(Math.sin(clock * 90) * 2); shY = Math.round(Math.cos(clock * 77) * 1.5); }
  const P = piecesOf(lv.def.world);
  if (top > 0) { g.fillStyle = skyOf(lv.def.world); g.fillRect(0, 0, vw, top); }

  // parallax: sky, far hills, near hills (each 422 × 195, seamless left to right)
  [0.1, 0.3, 0.6].forEach((sp, i) => {
    const off = -(Math.floor(cam * sp) % 422);
    for (let x = off; x < vw; x += 422) g.drawImage(art.bg, 0, i * 195, 422, 195, x, top, 422, 195);
  });
  // the boss arena tints the sky in the boss's mood
  const skin = skinOf(lv.def.world);
  if (r.arenaLock && r.boss && r.boss.state !== 'gone') {
    g.fillStyle = skin.arena;
    g.fillRect(0, top, vw, VIEW_H);
  }

  const oy = top + OY + shY; // world y → canvas y
  g.drawImage(sc.still, cam, 0, Math.min(vw, sc.still.width - cam), ROWS * T, 0, oy, Math.min(vw, sc.still.width - cam), ROWS * T);

  const c0 = Math.max(0, Math.floor(cam / T)), c1 = Math.min(lv.cols - 1, Math.ceil((cam + vw) / T));
  const wave = Math.floor(clock / 0.4) % 2;
  for (let y = 0; y < ROWS; y++) for (let x = c0; x <= c1; x++) {
    const i = y * lv.cols + x, k = r.tiles[i];
    if (k === LIQUID_TOP) tile(g, art.tiles, CELL.liquidTop((wave + x) % 2), x * T - cam, y * T + oy);
    else if (k === GIFT || k === GIFT_EMPTY) {
      const b = r.bumped.get(i);
      const lift = b ? Math.round(Math.sin((1 - b / 0.16) * Math.PI) * 4) : 0;
      const flash = (clock + x * 0.37) % 1.5 < 0.15 ? 1 : 0;
      tile(g, art.tiles, k === GIFT ? CELL.gift(flash) : CELL.giftEmpty, x * T - cam, y * T + oy - lift);
    }
  }
  const vis = (x: number, w: number) => x + w >= cam - 4 && x <= cam + vw + 4;

  lv.checkpoints.forEach((c, i) => { if (vis(c.x, 16)) drawSprite(g, S, P.checkpoint, r.checks[i] ? 1 : 0, c.x - cam, c.y - 32 + oy); });
  // the finish (decision 103): the castle, then the tall pole with its flag (slid down with you when you grab it)
  if (r.goalOn) {
    const w = r.win, lit = !!w && w.stage !== 'slide' && w.stage !== 'hop' && w.stage !== 'walk';
    if (vis(lv.castle.x, CASTLE_W)) g.drawImage(castleArt(lv.def.world, lit), lv.castle.x - cam, lv.castle.y - CASTLE_H + oy);
    if (vis(lv.goal.x - 24, 40)) {
      const px = lv.goal.x + 6 - cam;
      drawPole(g, px, POLE_TOP + oy, lv.goal.y + oy);
      drawFlag(g, lv.def.world, px, Math.round(w ? w.flagY : POLE_TOP + 4) + oy, Math.floor(clock / 0.3) % 2);
    }
  }

  for (const p of r.hearts) if (!p.got && vis(p.x, 12)) drawSprite(g, S, P.heart, Math.floor(clock / 0.1 + p.x / 40) % 4, p.x - cam, p.y + oy + (reduced ? 0 : Math.round(Math.sin(clock * 3 + p.x / 30))));
  for (const p of r.lockets) {
    if (p.got || !vis(p.x, 16)) continue;
    const ph = (clock + p.x / 100) % 1.2, f = ph < 0.96 ? 0 : 1 + Math.floor((ph - 0.96) / 0.08);
    drawSprite(g, S, P.locket, f, p.x - cam, p.y + oy + (reduced ? 0 : Math.round(Math.sin(clock * 2.4) * 1.5)));
    if (Math.floor(clock * 3 + p.x) % 4 === 0) drawSprite(g, S, 'sparkle', Math.floor(clock * 14) % 4, p.x + 11 - cam, p.y - 3 + oy);
  }
  for (const it of r.items) {
    if (it.got) continue;
    const y = Math.round(itemY(it)) + oy, x = it.x - cam;
    g.save();
    g.beginPath(); g.rect(x - 2, -100, T + 4, it.y + oy + 100); g.clip(); // rises out of the block
    if (it.kind === 'life') drawSprite(g, S, P.heart, Math.floor(clock / 0.12) % 4, x + 2, y + 2);
    else if (it.kind === 'star') g.drawImage(starItem(), x + 1, y + 1);
    else drawSprite(g, S, it.kind === 'wand' ? P.wand : P.umbrella, Math.floor(clock / 0.3) % 2, x, y);
    g.restore();
  }

  for (const e of r.enemies) {
    if (!e.alive || !vis(e.x, 16)) continue;
    const flip = e.dir > 0;
    if (e.kind === 'bee') drawSprite(g, S, skin.flier, Math.floor(clock / 0.08) % 2, e.x - 2 - cam, e.y - 2 + oy, flip);
    else if (e.kind === 'lemon') drawSprite(g, S, skin.walker, Math.floor(clock / 0.2) % 2, e.x - 2 - cam, e.y - 4 + oy, flip);
    else drawSprite(g, S, skin.hopper, e.onGround ? e.state : 2, e.x - 2 - cam, e.y - 4 + oy, flip);
  }

  const b = r.boss;
  if (b && b.state !== 'wait' && b.state !== 'gone') {
    const blink = b.inv > 0 && Math.floor(clock * 16) % 2 === 0;
    if (!blink) {
      if (b.state === 'down') g.globalAlpha = Math.max(0, 1 - b.st / 1.6);
      drawSprite(g, S, skin.boss, bossFrame(b), b.x - cam, b.y + oy);
      g.globalAlpha = 1;
    }
  }
  for (const s of r.shots) if (s.alive) drawSprite(g, S, s.kind === 'bolt' ? skin.bolt : skin.drop, 0, s.x - cam, s.y + oy);
  for (const s of r.stars) if (s.alive) g.drawImage(shotArt(lv.def.world, Math.floor(clock / 0.08) % 2), Math.round(s.x) - cam, Math.round(s.y) + oy);

  drawHero(g, r, sc, cam, oy);
  drawMate(g, r, sc, cam, oy);

  for (const f of r.fx) {
    const k = f.t / f.life, x = f.x - cam, y = f.y + oy;
    if (f.kind === 'puff') drawSprite(g, S, 'puff', Math.min(2, Math.floor(k * 3)), x, y);
    else if (f.kind === 'sparkle') drawSprite(g, S, 'sparkle', Math.min(3, Math.floor(k * 4)), x, y);
    else if (f.kind === 'dust' || f.kind === 'splash') drawSprite(g, S, 'dust', Math.min(2, Math.floor(k * 3)), x, y);
    else if (f.kind === 'pop') { g.globalAlpha = Math.min(1, (1 - k) * 3); drawSprite(g, S, P.heart, Math.floor(f.t / 0.06) % 4, x, y); g.globalAlpha = 1; }
    else if (f.kind === 'love') { const im = loveArt(), sz = k < 0.15 ? 1 + k / 0.15 : 2; g.globalAlpha = Math.min(1, (1 - k) * 4); g.drawImage(im, Math.round(x + 9 - (im.width * sz) / 2), Math.round(y), Math.round(im.width * sz), Math.round(im.height * sz)); g.globalAlpha = 1; }
    else if (f.kind === 'petal') { g.fillStyle = f.c ?? '#F7B9CB'; g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillRect(Math.round(x), Math.round(y), 2, 2); g.globalAlpha = 1; }
  }
}

function drawHero(g: CanvasRenderingContext2D, r: Run, sc: Scene, cam: number, oy: number) {
  const h = r.hero, hf = sc.hero, S = sc.art.sprites;
  if (!hf || h.dead > 0 || r.over > 0 || heroInside(r)) return;
  if (h.inv > 0 && Math.floor(h.inv * 14) % 2 === 0) return; // flashing while you can't be hurt
  let fr: HTMLCanvasElement;
  const grounded = h.onGround || r.cleared > 0 && h.vy === 0;
  if (grounded && Math.abs(h.vx) > 8) fr = hf.run[Math.floor(h.run / 8) % hf.run.length];
  else if (grounded) fr = r.clock % 3.2 < 0.12 ? hf.blink : hf.idle[Math.floor(r.clock * 1.6) % 2];
  else fr = h.vy < 0 ? hf.jump : hf.fall;
  const x = Math.round(h.x + HW / 2 - FW / 2) - cam, y = Math.round(h.y + HH - hf.feet - 1) + oy;
  // a soft shadow under her feet on the ground
  if (grounded) { g.fillStyle = 'rgba(58,34,48,0.18)'; g.fillRect(x + 10, y + hf.feet + 1, 14, 1); }
  const left = h.face < 0, front = (dx: number, w: number) => (left ? x + FW - dx - w : x + dx); // a spot in front of her, mirrored when she faces left
  if (h.floating) {
    // the umbrella held up over her head
    drawSprite(g, S, piecesOf(r.lv.def.world).umbrella_open, 0, x - 1, y - 16);
    g.fillStyle = '#B5835A'; g.fillRect(front(20, 1), y + 1, 1, 18);
  }
  blit(g, fr, x, y, left);
  if (h.floating) return;
  if (h.power === 'wand') drawSprite(g, S, piecesOf(r.lv.def.world).wand, Math.floor(r.clock / 0.3) % 2, front(21, 16), y + 24, left);
  else if (h.power === 'umbrella') drawSprite(g, S, piecesOf(r.lv.def.world).umbrella, 0, front(-4, 16), y + 26, !left);
  else if (h.power === 'shot') g.drawImage(shotArt(r.lv.def.world, Math.floor(r.clock / 0.25) % 2), front(22, 7), y + 30);
}

/** Your prince or princess, once they've come out of the castle to meet you. */
function drawMate(g: CanvasRenderingContext2D, r: Run, sc: Scene, cam: number, oy: number) {
  const mf = sc.mate, w = r.win;
  if (!mf || !w || !mateOut(r)) return;
  const m = w.mate, ground = r.lv.goal.y;
  const fr = Math.abs(m.vx) > 8 ? mf.run[Math.floor(m.run / 8) % mf.run.length] : r.clock % 2.7 < 0.12 ? mf.blink : mf.idle[Math.floor(r.clock * 1.6 + 0.5) % 2];
  const x = Math.round(m.x + HW / 2 - FW / 2) - cam, y = Math.round(ground - mf.feet - 1) + oy;
  g.fillStyle = 'rgba(58,34,48,0.18)'; g.fillRect(x + 10, y + mf.feet + 1, 14, 1);
  // walking out they face the way they walk; then they turn to you (you stand to their left)
  blit(g, fr, x, y, m.vx < -8 || (Math.abs(m.vx) <= 8 && r.hero.x < m.x));
}

