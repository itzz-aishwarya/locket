// Turns a look into a Phaser texture with the avatar's frames, drawn from the same composer as the menus.
import Phaser from 'phaser';
import { type Look, SLOTS } from '../avatar/catalog';
import { compose, type Composed } from '../avatar/compose';

export const AV_W = 34;
export const AV_H = 50;

/** Frame order in the texture. */
export const FRAME = { still: 0, windy: 1, blink: 2, windyBlink: 3, turned: 4, turnedBlink: 5 } as const;

function svgOf(av: Composed, blink: boolean) {
  const paths = SLOTS.map((k) => (av.d[k] ? `<path fill="${av.c[k]}" d="${av.d[k]}"/>` : '')).join('');
  const lids = blink ? `<path fill="${av.c.s2}" d="${av.bk.s}"/><path fill="#5A3A57" d="${av.bk.k}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${AV_W}" height="${AV_H}" viewBox="0 0 ${AV_W} ${AV_H}" shape-rendering="crispEdges">${paths}${lids}</svg>`;
}

function loadSvg(svg: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/** (Re)builds texture `key` for this look. Resolves once Phaser can use it. */
export async function buildAvatarTexture(scene: Phaser.Scene, key: string, look: Look) {
  const still = compose(look), windy = compose(look, { breath: true }), turned = compose(look, { turn: true });
  const svgs = [svgOf(still, false), svgOf(windy, false), svgOf(still, true), svgOf(windy, true), svgOf(turned, false), svgOf(turned, true)];
  const imgs = await Promise.all(svgs.map(loadSvg));

  const canvas = document.createElement('canvas');
  canvas.width = AV_W * imgs.length;
  canvas.height = AV_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  imgs.forEach((img, i) => ctx.drawImage(img, i * AV_W, 0));

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas)!;
  imgs.forEach((_, i) => tex.add(i, 0, i * AV_W, 0, AV_W, AV_H));
  return tex;
}
