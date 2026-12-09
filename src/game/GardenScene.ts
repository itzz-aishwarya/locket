import Phaser from 'phaser';
import { PLOTS, START_POS, WORLD_H, WORLD_W, WORLD_ZOOM } from '../constants';
import { getProfile, onProfile } from '../state/profile';
import type { Look } from '../avatar/catalog';
import { setAvatarStatus } from '../debug';
import { buildAvatarTexture, FRAME } from './avatarTextures';
import { findPath } from './nav';

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const GUST_MS = 8000; // one wind gust every 8 s (animation plan)
const GUST_START = 5600; // the ground sway leans at this point of each cycle
const WALK_SPEED = 200; // world px per second
const TAP_SLOP = 10; // a press that moves further than this is not a tap

export class GardenScene extends Phaser.Scene {
  private me?: Phaser.GameObjects.Sprite;
  private shadow?: Phaser.GameObjects.Ellipse;
  private walking = false;
  private face = 1; // 1 = facing right, -1 = facing left
  private walkTween?: Phaser.Tweens.TweenChain;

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

    // Wind gust every 8 s: still → lean → full lean → lean → recoil → still.
    this.anims.create({
      key: 'gust',
      frames: [
        { key: 'sway', frame: 0, duration: GUST_START },
        { key: 'sway', frame: 1, duration: 320 },
        { key: 'sway', frame: 2, duration: 640 },
        { key: 'sway', frame: 1, duration: 320 },
        { key: 'sway', frame: 3, duration: 320 },
        { key: 'sway', frame: 0, duration: GUST_MS - GUST_START - 1600 },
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

    // Tap anywhere to walk there (decision 14).
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.me || Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) > TAP_SLOP) return;
      this.walkTo(p.worldX, p.worldY);
    });

    const show = () => { const prof = getProfile(); if (prof) this.showMe(prof.look); else setAvatarStatus('no profile'); };
    show();
    const off = onProfile(show);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  }

  private showMe(look: Look) {
    try {
      const key = buildAvatarTexture(this, look);
      if (!this.me) {
        this.shadow = this.add.ellipse(START_POS.x, START_POS.y, 32, 6, 0x5a3a57, 0.22).setDepth(4);
        this.me = this.add.sprite(START_POS.x, START_POS.y, key, FRAME.still).setOrigin(0.5, 0.96).setScale(WORLD_ZOOM).setDepth(5);
        this.cameras.main.startFollow(this.me, true);
      } else {
        const old = this.me.texture.key;
        this.me.setTexture(key, FRAME.still);
        this.textures.remove(old); // only after the sprite has moved to the new texture
      }
      setAvatarStatus(`ready at ${Math.round(this.me.x)},${Math.round(this.me.y)}`);
    } catch (e) {
      setAvatarStatus(`failed: ${(e as Error).message}`);
    }
  }

  walkTo(x: number, y: number) {
    if (!this.me) return;
    const path = findPath(this.me.x, this.me.y, x, y);
    this.walkTween?.stop();
    if (!path.length) return;
    let from = { x: this.me.x, y: this.me.y };
    const steps = path.map(([px, py]) => {
      const dist = Phaser.Math.Distance.Between(from.x, from.y, px, py);
      const dx = px - from.x;
      from = { x: px, y: py };
      return {
        x: px, y: py, duration: Math.max(50, (dist / WALK_SPEED) * 1000), ease: 'Linear',
        onStart: () => { if (Math.abs(dx) > 2) this.face = dx > 0 ? 1 : -1; },
      };
    });
    this.walking = true;
    this.walkTween = this.tweens.chain({
      targets: this.me,
      tweens: steps,
      onComplete: () => { this.walking = false; },
      onStop: () => { this.walking = false; },
    });
  }

  update(time: number) {
    if (!this.me || !this.shadow) return;
    this.shadow.setPosition(this.me.x, this.me.y);
    // Blink every few seconds; loose hair and hems flutter in step with the gust (the ground leans at GUST_START).
    const b = (((time - 1200) % 4800) + 4800) % 4800 / 4800;
    const blink = b >= 0.94 && b < 0.97;
    if (this.walking) {
      this.me.setFrame(blink ? FRAME.turnedBlink : FRAME.turned);
      this.me.setFlipX(this.face < 0);
      // Gentle step bob: 2 art px up every other step.
      this.me.setDisplayOrigin(17, Math.floor(time / 160) % 2 ? 48 + 2 : 48);
      return;
    }
    const g = time % GUST_MS;
    const windy = (g >= GUST_START && g < GUST_START + 320) || (g >= GUST_START + 640 && g < GUST_START + 1120) || (g >= GUST_START + 1360 && g < GUST_START + 1760);
    this.me.setFrame(windy ? (blink ? FRAME.windyBlink : FRAME.windy) : blink ? FRAME.blink : FRAME.still);
    this.me.setFlipX(false);
    this.me.setDisplayOrigin(17, 48);
  }
}
