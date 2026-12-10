import Phaser from 'phaser';
import { STAGE_H, STAGE_W } from '../constants';
import { GardenScene } from './GardenScene';

export function createGame(parent: string) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: STAGE_W,
    height: STAGE_H,
    backgroundColor: '#ABDB93', // grass, for any space below the garden on very tall phones
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [GardenScene],
  });
}
