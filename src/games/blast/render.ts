// Draws a Blast Run frame (decision 106) at art resolution, on Star Dash's backdrop and tiles for the stage's world:
// turrets, pods and badges, the world's own critters and boss (Star Dash's sprites), pellets and your shots, you with
// your blaster aimed, and the explosions.
import { type Art, CELL, drawSprite, skinOf } from '../dash/assets';
import { shotArt } from '../dash/castle';
import { LIQUID_TOP, OY, ROWS, T, VIEW_H } from '../dash/engine';
import { FW, type HeroFrames } from '../dash/hero';
import { prerender as dashStill } from '../dash/render';
import { badgeArt, boomArt, crouchFrame, drawBeam, gunArt, pelletArt, podArt, turretArt } from './art';
import { pH, PW, type Run, type Stage } from './engine';

export type Scene = { art: Art; still: HTMLCanvasElement; hero: HeroFrames | null };
export const prerender = (st: Stage, art: Art) => dashStill(st.lv, art);

export function draw(g: CanvasRenderingContext2D, r: Run, sc: Scene, vw: number, vh: number) {
  const { art } = sc, lv = r.st.lv, world = r.st.def.world, skin = skinOf(world), S = art.sprites, clock = r.clock;
  g.imageSmoothingEnabled = false;
  const top = vh - VIEW_H, cam = Math.round(r.camX);
  g.fillStyle = '#C7E3F7'; g.fillRect(0, 0, vw, vh);
  if (top > 0) g.drawImage(art.bg, 0, 0, 422, 1, 0, 0, vw, top);
  [0.1, 0.3, 0.6].forEach((sp, i) => { const off = -(Math.floor(cam * sp) % 422); for (let x = off; x < vw; x += 422) g.drawImage(art.bg, 0, i * 195, 422, 195, x, top, 422, 195); });
  if (r.arenaLock && r.boss && r.boss.state !== 'gone') { g.fillStyle = skin.arena; g.fillRect(0, top, vw, VIEW_H); }
  const oy = top + OY;
  g.drawImage(sc.still, cam, 0, Math.min(vw, sc.still.width - cam), ROWS * T, 0, oy, Math.min(vw, sc.still.width - cam), ROWS * T);
  // the liquid's surface ripples
  const c0 = Math.max(0, Math.floor(cam / T)), c1 = Math.min(lv.cols - 1, Math.ceil((cam + vw) / T)), wave = Math.floor(clock / 0.4) % 2;
  for (let y = 0; y < ROWS; y++) for (let x = c0; x <= c1; x++) if (r.tiles[y * lv.cols + x] === LIQUID_TOP) g.drawImage(art.tiles, CELL.liquidTop((wave + x) % 2)[0] * T, CELL.liquidTop((wave + x) % 2)[1] * T, T, T, x * T - cam, y * T + oy, T, T);
  const vis = (x: number, w = 16) => x + w >= cam - 8 && x <= cam + vw + 8;

  for (const t of r.turrets) if (t.alive && vis(t.x)) g.drawImage(turretArt(t.aim[0], t.aim[1], t.cool > 1.55), t.x - cam, t.y + oy);
  for (const q of r.pods) if (q.alive && vis(q.x, 22)) g.drawImage(podArt(q.weapon, Math.floor(clock * 6) % 2), Math.round(q.x) - 3 - cam, Math.round(q.y) + oy);
  for (const k of r.pickups) if (!k.got && vis(k.x)) g.drawImage(badgeArt(k.weapon), Math.round(k.x) - cam, Math.round(k.y) + oy + (k.rest ? Math.round(Math.sin(clock * 4)) : 0));
  for (const f of r.foes) {
    if (!f.alive || !f.awake || !vis(f.x)) continue;
    const flip = f.kind === 'flier' ? r.p.x > f.x : f.dir > 0 || f.vx > 0;
    if (f.kind === 'flier') drawSprite(g, S, skin.flier, Math.floor(clock / 0.08) % 2, f.x - 2 - cam, f.y - 2 + oy, flip);
    else if (f.kind === 'walker') drawSprite(g, S, skin.walker, Math.floor(clock / 0.12) % 2, f.x - 2 - cam, f.y - 4 + oy, flip);
    else drawSprite(g, S, skin.hopper, f.onGround ? 0 : 2, f.x - 2 - cam, f.y - 4 + oy, flip);
  }
  const b = r.boss;
  if (b && b.state !== 'wait' && b.state !== 'gone') {
    const blink = b.inv > 0 && Math.floor(clock * 30) % 2 === 0;
    if (!blink) { if (b.state === 'down') g.globalAlpha = Math.max(0, 1 - b.st / 2); drawSprite(g, S, skin.boss, b.inv > 0 || b.state === 'down' ? 2 : Math.floor(b.t / 0.3) % 2, b.x - cam, b.y + oy); g.globalAlpha = 1; }
  }
  for (const q of r.pellets) if (q.alive) g.drawImage(pelletArt(), Math.round(q.x) - cam, Math.round(q.y) + oy);
  for (const s of r.shots) {
    if (!s.alive) continue;
    if (s.laser) drawBeam(g, s.x - cam, s.y + oy, s.vx, s.vy);
    else g.drawImage(shotArt(world, Math.floor(clock / 0.06) % 2), Math.round(s.x) - 3 - cam, Math.round(s.y) - 3 + oy);
  }
  drawPlayer(g, r, sc, cam, oy);
  for (const f of r.fx) {
    const k = f.t / f.life, x = Math.round(f.x) - cam, y = Math.round(f.y) + oy;
    if (f.kind === 'boom') g.drawImage(boomArt(Math.min(3, Math.floor(k * 4))), x - 4, y - 4);
    else if (f.kind === 'spark') { g.fillStyle = f.c ?? '#FFFFFF'; g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillRect(x, y, 2, 2); g.globalAlpha = 1; }
    else drawSprite(g, S, 'puff', Math.min(2, Math.floor(k * 3)), x, y);
  }
}

function drawPlayer(g: CanvasRenderingContext2D, r: Run, sc: Scene, cam: number, oy: number) {
  const p = r.p, hf = sc.hero;
  if (!hf || p.dead > 0 || r.over > 0) return;
  if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) return;
  const h = pH(p);
  let fr: HTMLCanvasElement;
  if (p.crouch) fr = crouchFrame(hf);
  else if (!p.onGround) fr = p.vy < 0 ? hf.jump : hf.fall;
  else if (Math.abs(p.vx) > 8) fr = hf.run[Math.floor(p.run / 9) % 4];
  else fr = r.clock % 3.2 < 0.12 ? hf.blink : hf.idle[Math.floor(r.clock * 1.6) % 2];
  const x = Math.round(p.x + PW / 2 - FW / 2) - cam, y = Math.round(p.y + h - hf.feet - 1) + oy;
  if (p.onGround) { g.fillStyle = 'rgba(58,34,48,0.18)'; g.fillRect(x + 10, y + hf.feet + 1, 14, 1); }
  g.drawImage(fr, x, y);
  // the blaster, held at the hand on the side you face, pointing where you aim
  const gun = gunArt(p.aim[0], p.aim[1]);
  const hx = Math.round(p.x + PW / 2 + (p.aim[0] !== 0 ? p.aim[0] : p.face) * 8) - cam, hy = Math.round(p.y + (p.crouch ? h * 0.45 : h * 0.42) + p.aim[1] * 6) + oy;
  g.drawImage(gun, hx - Math.floor(gun.width / 2), hy - Math.floor(gun.height / 2));
}
