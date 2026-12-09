import Phaser from 'phaser';
import { PLOTS, START_POS, WORLD_H, WORLD_W, WORLD_ZOOM } from '../constants';

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;

export class GardenScene extends Phaser.Scene {
  constructor() {
    super('garden');
  }

  preload() {
    this.load.image('ground', asset('world_ground.png'));
    this.load.spritesheet('sway', asset('world_sway.png'), { frameWidth: 640, frameHeight: 360 });
    this.load.image('clouds', asset('world_clouds.png'));
    this.load.image('bed-open', asset('bed_open.png'));
    this.load.image('bed-locked', asset('bed_locked.png'));
    this.load.image('lock-sign', asset('lock_sign.png'));
  }

  create() {
    this.add.image(0, 0, 'ground').setOrigin(0).setScale(WORLD_ZOOM);

    // Wind gust every 8 s: still → lean → full lean → lean → recoil → still (animation plan, wind physics).
    this.anims.create({
      key: 'gust',
      frames: [
        { key: 'sway', frame: 0, duration: 5600 },
        { key: 'sway', frame: 1, duration: 320 },
        { key: 'sway', frame: 2, duration: 640 },
        { key: 'sway', frame: 1, duration: 320 },
        { key: 'sway', frame: 3, duration: 320 },
        { key: 'sway', frame: 0, duration: 800 },
      ],
      repeat: -1,
    });
    this.add.sprite(0, 0, 'sway').setOrigin(0).setScale(WORLD_ZOOM).play('gust');

    PLOTS.forEach((p, i) => {
      const open = i < 2;
      this.add.image(p.x, p.y, open ? 'bed-open' : 'bed-locked').setOrigin(0).setScale(WORLD_ZOOM);
      if (!open) this.add.image(p.x + 56, p.y + 48, 'lock-sign').setScale(WORLD_ZOOM);
    });

    // Cloud shadows drift slowly with the wind and wrap around.
    const clouds = this.add.image(-WORLD_W, 0, 'clouds').setOrigin(0).setScale(WORLD_ZOOM).setDepth(10);
    this.tweens.add({ targets: clouds, x: 0, duration: 220000, repeat: -1 });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.centerOn(START_POS.x, START_POS.y);

    // M0 only: drag to look around the garden (walking arrives in M2).
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (!ptr.isDown) return;
      cam.scrollX -= (ptr.x - ptr.prevPosition.x) / cam.zoom;
      cam.scrollY -= (ptr.y - ptr.prevPosition.y) / cam.zoom;
    });
  }
}
