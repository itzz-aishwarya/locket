// Turns a look into a Phaser texture with the avatar's frames, drawn from the same composer as the menus.
import Phaser from 'phaser';
import { type Look, SLOTS } from '../avatar/catalog';
import { compose, type Composed } from '../avatar/compose';

export const AV_W = 34;
export const AV_H = 50;

/** Frame order in the texture. */
export const FRAME = { still: 0, windy: 1, blink: 2, windyBlink: 3, turned: 4, turnedBlink: 5, reach1: 6, reach2: 7 } as const;

/** Paints one composed avatar straight onto a canvas, pixel by pixel (no SVG decoding, so it works the same on every phone). */
function paint(ctx: CanvasRenderingContext2D, av: Composed, ox: number, blink: boolean) {
  const fill = (colour: string, d: string) => {
    if (!d) return;
    ctx.fillStyle = colour;
    // Paths are runs of "M{x} {y}h{w}v1h-{w}z".
    for (const m of d.matchAll(/M(-?\d+) (-?\d+)h(\d+)/g)) ctx.fillRect(ox + +m[1], +m[2], +m[3], 1);
  };
  for (const k of SLOTS) fill(av.c[k], av.d[k]);
  if (blink) {
    fill(av.c.s2, av.bk.s);
    fill('#5A3A57', av.bk.k);
  }
}

let serial = 0;

/**
 * Builds a fresh texture for this look and returns its key (a new key each time, so a sprite never loses its texture
 * mid-swap) plus the skin colours for the hand drawn over held tools.
 */
export function buildAvatarTexture(scene: Phaser.Scene, look: Look) {
  const still = compose(look), windy = compose(look, { breath: true }), turned = compose(look, { turn: true });
  const frames: [Composed, boolean][] = [
    [still, false], [windy, false], [still, true], [windy, true], [turned, false], [turned, true],
    [compose(look, { turn: true, reach: 1 }), false], [compose(look, { turn: true, reach: 2 }), false],
  ];

  const canvas = document.createElement('canvas');
  canvas.width = AV_W * frames.length;
  canvas.height = AV_H;
  const ctx = canvas.getContext('2d')!;
  frames.forEach(([av, blink], i) => paint(ctx, av, i * AV_W, blink));

  const key = `me-${++serial}`;
  const tex = scene.textures.addCanvas(key, canvas)!;
  frames.forEach((_, i) => tex.add(i, 0, i * AV_W, 0, AV_W, AV_H));
  return { key, skin: still.c.s2, skinEdge: still.c.s4 };
}
