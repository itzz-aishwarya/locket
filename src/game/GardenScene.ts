import Phaser from 'phaser';
import type { Look } from '../avatar/catalog';
import { PLOT_PRICES, PLOTS, STAGE_W, START_POS, WORLD_H, WORLD_W, WORLD_ZOOM } from '../constants';
import { setAvatarStatus } from '../debug';
import { getProfile, onProfile } from '../state/profile';
import {
  addToBag, finishHarvest, type Game, getGame, helped, nextLockedPlot, type Need, onGame, plant, type Plot, tickNeeds,
} from '../state/game';
import { buildAvatarTexture, FRAME } from './avatarTextures';
import { emit, on } from './bridge';
import { clock, CROP_KEYS, CROPS, type CropKey, stageAt } from './crops';
import { DECOR, DECOR_KEYS } from './decor';
import { findPath, isBlocked, type Rect, setSolids, TREES } from './nav';
import { bubbleTexture, countChip, priceChip, starTexture, timerChip } from './paint';

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const GUST_MS = 8000; // one wind gust every 8 s (animation plan)
const GUST_START = 5600; // the ground sway leans at this point of each cycle
const WALK_SPEED = 200; // world px per second
const TAP_SLOP = 10; // a press that moves further than this is not a tap
const STICK_R = 36; // how far the thumbstick knob travels (stage px); drag further and the base follows
// People and decorations are drawn in order of where their feet are: lower on screen = nearer = in front.
// (Between the ground layers at 4 and the tools in your hands at 5.5+.)
const ySort = (y: number) => 5 + y / 2000;
const BUG_SPOTS: [number, number][] = [[22, 22], [66, 40], [34, 70]]; // bug k sits on crop row k

type CareKind = Need | 'harvest';
type PlotView = {
  bed: Phaser.GameObjects.Image;
  hit: Phaser.GameObjects.Zone;
  lock: Phaser.GameObjects.Image;
  price: Phaser.GameObjects.Image;
  cells: Phaser.GameObjects.Sprite[];
  wet: Phaser.GameObjects.Rectangle[];
  timer: Phaser.GameObjects.Image;
  timerText: string;
  stars: Phaser.GameObjects.Image[];
  bugs: Phaser.GameObjects.Sprite[];
  bubble: Phaser.GameObjects.Container | null;
  bubbleKind: string;
};
type Care = { plot: number; kind: CareKind; step: number; acting: boolean; swing: number; crop: CropKey; bonus: boolean };

export class GardenScene extends Phaser.Scene {
  private me?: Phaser.GameObjects.Sprite;
  private shadow?: Phaser.GameObjects.Ellipse;
  private skin = { fill: 0xedbe9c, edge: 0x7a3b3b };
  private walking = false;
  private face = 1; // 1 = facing right, -1 = facing left
  private walkTween?: Phaser.Tweens.TweenChain | Phaser.Tweens.Tween;
  private joy = { x: 0, y: 0 };
  private stick: { id: number; x: number; y: number; active: boolean } | null = null;
  private plots: PlotView[] = [];
  private seedBubbles: Phaser.GameObjects.Container[] = [];
  private seedFor = -2; // which empty plot the seed bubbles are showing for
  private decor = new Map<string, Phaser.GameObjects.Image>();
  private care: Care | null = null;
  // Visiting a friend's garden (decision 16): their plots, look only; they stand by their cottage door.
  private visit: { state: Game; name: string } | null = null;
  private friend?: { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; tag: Phaser.GameObjects.Text };
  private view = (): Game => this.visit?.state ?? getGame();
  private tools!: {
    broom: Phaser.GameObjects.Sprite; can: Phaser.GameObjects.Sprite; basket: Phaser.GameObjects.Image;
    fistEdge: Phaser.GameObjects.Rectangle; fist: Phaser.GameObjects.Rectangle; drips: Phaser.GameObjects.Rectangle[];
  };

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
    this.load.spritesheet('plants', asset('plants_sheet.png'), { frameWidth: 24, frameHeight: 32 });
    this.load.spritesheet('packets', asset('packets.png'), { frameWidth: 18, frameHeight: 22 });
    this.load.spritesheet('bug', asset('bug_sheet.png'), { frameWidth: 12, frameHeight: 12 });
    this.load.image('bug-icon', asset('bug_icon.png'));
    this.load.image('drop', asset('drop.png'));
    this.load.spritesheet('decor', asset('decor.png'), { frameWidth: 32, frameHeight: 32 });
    this.load.image('basket', asset('tool_basket.png'));
    this.load.spritesheet('broom', asset('broom_sheet.png'), { frameWidth: 32, frameHeight: 28 });
    this.load.spritesheet('can', asset('can_sheet.png'), { frameWidth: 24, frameHeight: 24 });
  }

  create() {
    this.add.image(0, 0, 'ground').setOrigin(0).setScale(WORLD_ZOOM);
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
    // Each tree and bush again, cropped from the same swaying layer and sorted by its trunk, so you walk behind them.
    for (const [x, y, r] of TREES) {
      this.add.sprite(0, 0, 'sway').setOrigin(0).setScale(WORLD_ZOOM).play('gust')
        .setCrop(x - r - 4, y - r - 6, r * 2 + 8, r * 2 + 6).setDepth(ySort((y + r) * 2));
    }
    starTexture(this);

    this.plots = PLOTS.map((p, i) => this.makePlot(p, i));
    this.makeTools();

    const clouds = this.add.image(-WORLD_W, 0, 'clouds').setOrigin(0).setScale(WORLD_ZOOM).setDepth(20);
    this.tweens.add({ targets: clouds, x: 0, duration: 220000, repeat: -1 });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.centerOn(START_POS.x, START_POS.y);

    // Tap anywhere to walk there (decision 14). Taps on plots and bubbles are handled by those objects.
    this.input.on('pointerup', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!this.me || this.care || over.length || !isTap(p)) return;
      this.walkTo(p.worldX, p.worldY);
    });

    // Dynamic thumbstick (decision 59), like Roblox: touch anywhere on the left half and the stick appears under
    // your thumb; drag to walk, and past the edge the base follows your thumb. It starts even on a plot or bubble:
    // a press that doesn't drag is still a tap (on the plot, or tap-to-walk), since only drags move the stick.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.me || this.care || this.stick || !onCanvas(p, p.downElement) || p.x > STAGE_W / 2 || p.y < 64) return;
      this.stick = { id: p.id, x: p.x, y: p.y, active: false };
      emit('stick', { x: p.x, y: p.y, kx: 0, ky: 0 });
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const st = this.stick;
      if (!st || p.id !== st.id || !p.isDown) return;
      let dx = p.x - st.x, dy = p.y - st.y;
      const d = Math.hypot(dx, dy);
      if (!st.active && (d <= TAP_SLOP || this.care)) return;
      st.active = true;
      if (d > STICK_R) { // the base trails your thumb
        st.x = p.x - (dx / d) * STICK_R; st.y = p.y - (dy / d) * STICK_R;
        dx = p.x - st.x; dy = p.y - st.y;
      }
      this.joy = { x: dx / STICK_R, y: dy / STICK_R };
      emit('stick', { x: st.x, y: st.y, kx: dx, ky: dy });
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (!this.stick || p.id !== this.stick.id) return;
      this.joy = { x: 0, y: 0 };
      this.stick = null;
      emit('stick', null);
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.input.on('gameout', () => { this.joy = { x: 0, y: 0 }; this.stick = null; emit('stick', null); });

    const show = () => { const prof = getProfile(); if (prof) this.showMe(prof.look); else setAvatarStatus('no profile'); };
    show();
    const offs = [
      onProfile(show),
      onGame(() => { if (!this.visit) this.refreshPlots(getGame()); }),
      on('visit', (v) => this.setVisit(v)),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => offs.forEach((off) => off()));
    this.refreshPlots(getGame());
    this.time.addEvent({ delay: 1000, loop: true, callback: () => { tickNeeds(); this.refreshTimers(this.view()); } });
  }

  // ---------- plots ----------
  private makePlot(p: { x: number; y: number }, i: number): PlotView {
    const bed = this.add.image(p.x, p.y, 'bed-open').setOrigin(0).setScale(WORLD_ZOOM).setDepth(1);
    const hit = this.add.zone(p.x, p.y, 112, 112).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerup', (ptr: Phaser.Input.Pointer) => { if (isTap(ptr)) this.tapPlot(i); });
    const lock = this.add.image(p.x + 56, p.y + 46, 'lock-sign').setScale(WORLD_ZOOM).setDepth(2);
    const price = this.add.image(p.x + 56, p.y + 74, priceChip(this, `price-${i}`, PLOT_PRICES[i])).setOrigin(0.5, 0).setDepth(2);
    const cells: Phaser.GameObjects.Sprite[] = [], wet: Phaser.GameObjects.Rectangle[] = [];
    for (let k = 0; k < 9; k++) {
      const cx = p.x + 8 + (k % 3) * 32, cy = p.y + 8 + Math.floor(k / 3) * 32;
      wet.push(this.add.rectangle(cx + 2, cy + 2, 28, 28, 0x8c5a6a, 0.35).setOrigin(0).setDepth(1.5).setVisible(false));
      // A 24×32 plant sprite stands on its 16×16 spot, spilling up and out (decision 46).
      cells.push(this.add.sprite(cx - 8, cy - 28, 'plants', 0).setOrigin(0).setScale(WORLD_ZOOM).setDepth(2 + cy / 1000).setVisible(false));
    }
    const timer = this.add.image(p.x + 56, p.y + 112, '__DEFAULT').setOrigin(0.5, 0).setDepth(6).setVisible(false);
    const stars = [[10, 4], [74, 18], [40, 50], [88, 70]].map(([dx, dy]) =>
      this.add.image(p.x + dx + 7, p.y + dy + 7, 'star').setDepth(7).setVisible(false));
    const bugs = BUG_SPOTS.map(([dx, dy]) => this.add.sprite(p.x + dx, p.y + dy, 'bug', 0).setOrigin(0).setScale(WORLD_ZOOM).setDepth(3).setVisible(false));
    return { bed, hit, lock, price, cells, wet, timer, timerText: '', stars, bugs, bubble: null, bubbleKind: '' };
  }

  private refreshPlots(g: Game) {
    this.refreshDecor(g);
    const now = Date.now();
    const next = nextLockedPlot(g);
    this.plots.forEach((v, i) => {
      const open = g.unlocked[i], plot = g.plots[i];
      v.bed.setTexture(open ? 'bed-open' : 'bed-locked');
      v.lock.setVisible(!open).setAlpha(i === next ? 1 : 0.55);
      v.price.setVisible(!open).setAlpha(i === next ? 1 : 0.55);
      const caring = this.care?.plot === i ? this.care : null;
      v.cells.forEach((c, k) => {
        const row = Math.floor(k / 3);
        const picked = caring?.kind === 'harvest' && 2 - row <= caring.step;
        if (!plot || picked) { c.setVisible(false); return; }
        const stage = stageAt(plot.crop, plot.readyAt, now);
        const col = plot.need === 'water' && stage < 3 ? 4 : stage; // thirsty frame
        c.setVisible(true).setFrame(CROPS[plot.crop].row * 6 + col);
        v.wet[k].setVisible(plot.wet || (caring?.kind === 'water' && 2 - row <= caring.step));
      });
      if (!plot) v.wet.forEach((w) => w.setVisible(false));
      v.bugs.forEach((b) => b.setVisible(!!plot && plot.need === 'bugs'));
      this.refreshBubble(i, this.visit ? null : plot, now);
    });
    this.refreshTimers(g);
  }

  private refreshTimers(g: Game) {
    const now = Date.now();
    this.plots.forEach((v, i) => {
      const plot = g.plots[i];
      if (!plot) { v.timer.setVisible(false); v.timerText = ''; return; }
      const ready = stageAt(plot.crop, plot.readyAt, now) >= 3;
      const text = `${ready ? 'R' : clock(plot.readyAt - now)}|${plot.bonus}`;
      if (text !== v.timerText) {
        v.timerText = text;
        v.timer.setTexture(timerChip(this, `timer-${i}`, clock(plot.readyAt - now), ready, plot.bonus)).setVisible(true);
      }
      // Crossing into a new stage redraws the crop.
      const stage = stageAt(plot.crop, plot.readyAt, now);
      const shown = Number(v.cells[0].frame.name) % 6;
      if (v.cells[0].visible && shown !== stage && !(plot.need === 'water' && stage < 3)) this.refreshPlots(this.view());
    });
  }

  /** Decorations bought in the shop, each in its own spot (behind the avatar, except the arch you walk under). */
  private refreshDecor(g: Game) {
    const have = new Set(g.decor ?? []);
    const before = this.decor.size;
    for (const k of DECOR_KEYS) {
      const img = this.decor.get(k);
      if (have.has(k) && !img) {
        const d = DECOR[k];
        this.decor.set(k, this.add.image(d.at[0], d.at[1], 'decor', d.frame).setOrigin(0.5, 1).setScale(WORLD_ZOOM).setDepth(ySort(d.at[1])));
      } else if (!have.has(k) && img) {
        img.destroy();
        this.decor.delete(k);
      }
    }
    if (this.decor.size !== before) this.updateSolids();
  }

  private refreshBubble(i: number, plot: Plot | null, now: number) {
    const v = this.plots[i];
    let kind = '';
    if (plot && this.care?.plot !== i) {
      if (plot.need) kind = plot.need;
      else if (stageAt(plot.crop, plot.readyAt, now) >= 3) kind = 'harvest';
    }
    if (kind === v.bubbleKind) return;
    v.bubble?.destroy();
    v.bubble = null;
    v.bubbleKind = kind;
    if (!kind) return;
    const p = PLOTS[i];
    const icon = kind === 'water' ? this.add.image(0, 0, 'drop').setScale(2) : kind === 'bugs' ? this.add.image(0, 0, 'bug-icon').setScale(2) : this.add.image(0, 0, 'basket').setScale(3);
    v.bubble = this.makeBubble(p.x + 56, p.y - 56, 40, 40, icon, () => this.care2(i, kind as CareKind), `${kind}`);
  }

  private makeBubble(cx: number, top: number, w: number, h: number, icon: Phaser.GameObjects.Image, onTap: () => void, _label: string, count?: string) {
    const frame = this.add.image(0, 0, bubbleTexture(this, w, h)).setOrigin(0.5, 0);
    icon.setPosition(0, 2 + h / 2);
    const parts: Phaser.GameObjects.GameObject[] = [frame, icon];
    if (count) parts.push(this.add.image(w / 2 + 2, h - 2, countChip(this, `count-${count}`, count)).setOrigin(0.5, 0));
    const c = this.add.container(cx, top, parts).setDepth(9).setSize(w + 4, h + 14);
    // A container's hit area is measured from its top-left (Phaser adds half the size), so the bubble that hangs
    // below the container's point spans x 0..w+4 and y (h+14)/2..(h+14)*1.5 in hit-area space.
    c.setInteractive(new Phaser.Geom.Rectangle(0, (h + 14) / 2, w + 4, h + 14), Phaser.Geom.Rectangle.Contains);
    c.on('pointerup', (ptr: Phaser.Input.Pointer) => { if (isTap(ptr)) onTap(); });
    this.tweens.add({ targets: c, y: top - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Stepped' });
    return c;
  }

  private tapPlot(i: number) {
    if (this.care || !this.me) return;
    const p = PLOTS[i], g = getGame();
    if (this.visit) { this.walkTo(p.x + 56, p.y + 132); return; } // look only
    if (!g.unlocked[i]) {
      if (i !== nextLockedPlot(g)) { emit('toast', 'Unlock the plots in order: start with the one with the bright sign'); return; }
      this.walkTo(p.x + 56, p.y + 132, () => emit('unlockAsk', i));
      return;
    }
    // Tapping the plot does what its bubble would: water, shoo bugs, harvest, or plant.
    const kind = this.plots[i].bubbleKind;
    if (kind) { this.care2(i, kind as CareKind); return; }
    if (g.plots[i]) { this.walkTo(p.x + 56, p.y + 132); return; } // growing, nothing to do yet
    const own = CROP_KEYS.filter((k) => (g.seeds[k] ?? 0) > 0);
    this.walkTo(p.x + 56, p.y + 132, () => {
      if (!own.length) emit('openShop', 'seeds');
      else if (own.length === 1) { if (plant(i, own[0])) emit('toast', `${CROPS[own[0]].name} planted · they’ll ask when they need you`); }
      else emit('toast', 'Pick a seed packet to plant');
    });
  }

  /** Seed packets you own float over an empty plot while you stand beside it (decision 39/45). */
  private refreshSeedBubbles() {
    if (!this.me) return;
    const g = getGame();
    let near = -1;
    if (!this.walking && !this.care && !this.visit) {
      PLOTS.forEach((p, i) => {
        if (g.unlocked[i] && !g.plots[i] && this.me!.x >= p.x - 28 && this.me!.x <= p.x + 140 && this.me!.y >= p.y - 30 && this.me!.y <= p.y + 160) near = i;
      });
    }
    const own = CROP_KEYS.filter((k) => (g.seeds[k] ?? 0) > 0).slice(0, 3);
    const sig = near < 0 ? -1 : near * 1000 + own.map((k) => (g.seeds[k] ?? 0) + CROP_KEYS.indexOf(k) * 50).reduce((a, b) => a + b, 0);
    if (sig === this.seedFor) return;
    this.seedFor = sig;
    this.seedBubbles.forEach((b) => b.destroy());
    this.seedBubbles = [];
    if (near < 0) return;
    const p = PLOTS[near];
    if (!own.length) {
      this.seedBubbles.push(this.makeBubble(p.x + 56, p.y - 56, 40, 40, this.add.image(0, 0, 'basket').setScale(3), () => emit('openShop', 'seeds'), 'buy seeds'));
      return;
    }
    own.forEach((k, n) => {
      const icon = this.add.image(0, 0, 'packets', CROPS[k].row).setScale(2);
      const x = p.x + 56 + (n - (own.length - 1) / 2) * 56;
      this.seedBubbles.push(this.makeBubble(x, p.y - 64, 40, 48, icon, () => {
        if (plant(near, k)) emit('toast', `${CROPS[k].name} planted · they’ll ask when they need you`);
      }, `plant ${k}`, `×${g.seeds[k]}`));
    });
  }

  // ---------- visiting ----------
  private setVisit(v: { state: Game; look: Look; name: string } | null) {
    this.walkTween?.stop();
    this.walking = false;
    this.visit = v ? { state: v.state, name: v.name } : null;
    this.friend?.sprite.destroy();
    this.friend?.shadow.destroy();
    this.friend?.tag.destroy();
    this.friend = undefined;
    if (v) {
      const { key } = buildAvatarTexture(this, v.look);
      const at = { x: 262, y: 150 }; // by the cottage door
      this.friend = {
        shadow: this.add.ellipse(at.x, at.y, 32, 6, 0x5a3a57, 0.22).setDepth(4),
        sprite: this.add.sprite(at.x, at.y, key, FRAME.still).setOrigin(0.5, 0.96).setScale(WORLD_ZOOM).setDepth(ySort(at.y)),
        tag: this.add.text(at.x, at.y - 118, v.name, { fontFamily: 'Pixelify Sans', fontSize: '12px', color: '#5A3A57', backgroundColor: '#FFFBF6', padding: { x: 6, y: 1 } }).setOrigin(0.5, 0).setDepth(9).setResolution(2),
      };
    }
    this.updateSolids();
    this.me?.setPosition(START_POS.x, START_POS.y + (v ? 60 : 0));
    this.seedFor = -2;
    this.refreshPlots(this.view());
  }

  // ---------- avatar ----------
  private showMe(look: Look) {
    try {
      const { key, skin, skinEdge } = buildAvatarTexture(this, look);
      this.skin = { fill: Phaser.Display.Color.HexStringToColor(skin).color, edge: Phaser.Display.Color.HexStringToColor(skinEdge).color };
      this.tools.fist.setFillStyle(this.skin.fill);
      this.tools.fistEdge.setFillStyle(this.skin.edge);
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

  walkTo(x: number, y: number, then?: () => void) {
    if (!this.me) return;
    const path = findPath(this.me.x, this.me.y, x, y);
    if (import.meta.env.DEV) (window as unknown as { lastPath?: unknown }).lastPath = { from: [this.me.x, this.me.y], to: [x, y], path };
    this.walkTween?.stop();
    if (!path.length) { then?.(); return; }
    let from = { x: this.me.x, y: this.me.y };
    const steps = path.map(([px, py]) => {
      const dist = Phaser.Math.Distance.Between(from.x, from.y, px, py), dx = px - from.x;
      from = { x: px, y: py };
      return { x: px, y: py, duration: Math.max(50, (dist / WALK_SPEED) * 1000), ease: 'Linear', onStart: () => { if (Math.abs(dx) > 2) this.face = dx > 0 ? 1 : -1; } };
    });
    this.walking = true;
    this.walkTween = this.tweens.chain({
      targets: this.me,
      tweens: steps,
      onComplete: () => { this.walking = false; then?.(); },
      onStop: () => { this.walking = false; },
    });
  }

  // ---------- hands-on care (decisions 40, 41, 49) ----------
  private makeTools() {
    const hidden = <T extends Phaser.GameObjects.GameObject & { setVisible: (v: boolean) => T }>(o: T) => o.setVisible(false);
    this.tools = {
      broom: hidden(this.add.sprite(0, 0, 'broom', 1).setOrigin(0).setScale(WORLD_ZOOM).setDepth(5.5)),
      can: hidden(this.add.sprite(0, 0, 'can', 0).setOrigin(0).setScale(WORLD_ZOOM).setDepth(5.5)),
      basket: hidden(this.add.image(0, 0, 'basket').setOrigin(0).setScale(3).setDepth(5.5)),
      fistEdge: hidden(this.add.rectangle(0, 0, 10, 10, this.skin.edge).setOrigin(0).setDepth(5.6)),
      fist: hidden(this.add.rectangle(0, 0, 6, 6, this.skin.fill).setOrigin(0).setDepth(5.7)),
      drips: [0, 1, 2, 3].map(() => hidden(this.add.rectangle(0, 0, 4, 4, 0x8fc8ee).setOrigin(0).setDepth(5.8))),
    };
  }

  /** Walk straight to the nearer side of the plot, face it, and work each row bottom to top. */
  care2(i: number, kind: CareKind) {
    if (!this.me || this.care || this.visit) return;
    const g = getGame(), plot = g.plots[i];
    if (!plot) return;
    const p = PLOTS[i];
    const right = this.me.x > p.x + 56, sx = right ? p.x + 128 : p.x - 16, fc = right ? -1 : 1;
    const rows = [p.y + 88, p.y + 56, p.y + 24];
    this.walkTo(sx, rows[0], () => {
      const now = getGame().plots[i];
      if (!now || this.care) return;
      const ok = kind === 'harvest' ? stageAt(now.crop, now.readyAt, Date.now()) >= 3 && !now.need : now.need === kind;
      if (!ok) return;
      this.face = fc;
      this.care = { plot: i, kind, step: -1, acting: false, swing: 0, crop: now.crop, bonus: now.bonus };
      emit('busy', true);
      this.refreshPlots(getGame());
      const act = (k: number) => {
        this.care!.step = k;
        this.care!.acting = true;
        if (kind === 'harvest') this.pickRow(i, 2 - k);
        if (kind === 'bugs') this.shooBug(i, 2 - k);
        this.refreshPlots(getGame());
        this.time.delayedCall(kind === 'water' ? 1000 : 900, () => {
          this.care!.acting = false;
          if (k === 2) return this.careDone(i, kind);
          this.tweens.add({ targets: this.me, y: rows[k + 1], duration: 160, ease: 'Linear', onComplete: () => act(k + 1) });
        });
      };
      act(0);
    });
  }

  private careDone(i: number, kind: CareKind) {
    const c = this.care!;
    this.care = null;
    emit('busy', false);
    const name = CROPS[c.crop].name.toLowerCase();
    if (kind === 'harvest') {
      finishHarvest(i); // the plot is empty as soon as the last row is picked; the crops are still flying to the basket
      emit('toast', `+${c.bonus ? 10 : 9} ${name}${c.bonus ? ' (+1 for caring)' : ''} ready to sell · tap the Shop`);
    } else {
      helped(i, kind);
      emit('toast', `${kind === 'water' ? 'Watered!' : 'Bugs gone!'} +1 extra crop at harvest for caring`);
    }
    this.refreshPlots(getGame());
  }

  /** The row's crops pop up and fly into the Shop button; the caring bonus crop flies with the last row. */
  private pickRow(i: number, r: number) {
    const c = this.care!, p = PLOTS[i], cam = this.cameras.main;
    const extra = r === 0 && c.bonus;
    const n = extra ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const wx = p.x + 8 + Math.min(k, 2) * 32 + (k === 3 ? 16 : 0), wy = p.y + 8 + r * 32 - (k === 3 ? 24 : 0);
      emit('cropFly', { x: wx - cam.scrollX, y: wy - cam.scrollY, crop: c.crop, delay: k * 0.12 });
    }
    this.time.delayedCall(1350, () => addToBag(c.crop, n));
  }

  private shooBug(i: number, k: number) {
    const b = this.plots[i].bugs[k], d = [[-60, -72], [56, -80], [8, -96]][k];
    this.tweens.add({ targets: b, x: b.x + d[0], y: b.y + d[1], alpha: 0, duration: 900, ease: 'Stepped', onComplete: () => b.setVisible(false).setAlpha(1).setPosition(PLOTS[i].x + BUG_SPOTS[k][0], PLOTS[i].y + BUG_SPOTS[k][1]) });
  }

  // ---------- per frame ----------
  update(time: number, delta: number) {
    if (!this.me || !this.shadow) return;
    this.joystickStep(delta);
    this.shadow.setPosition(this.me.x, this.me.y);
    this.me.setDepth(ySort(this.me.y));
    this.refreshSeedBubbles();

    const b = (((time - 1200) % 4800) + 4800) % 4800 / 4800;
    const blink = b >= 0.94 && b < 0.97;
    const c = this.care;
    if (c?.acting) c.swing = Math.floor(time / (c.kind === 'harvest' ? 220 : 150)) % 4;
    const reach = !c ? 0 : !c.acting ? 1 : c.kind === 'bugs' ? [0, 1, 2, 1][c.swing] : c.kind === 'water' ? 2 : [0, 2, 2, 0][c.swing];

    if (this.walking || c) {
      this.me.setFrame(reach === 2 ? FRAME.reach2 : reach === 1 ? FRAME.reach1 : blink ? FRAME.turnedBlink : FRAME.turned);
      this.me.setFlipX(this.face < 0);
      this.me.setDisplayOrigin(17, this.walking && Math.floor(time / 160) % 2 ? 50 : 48); // gentle step bob
    } else {
      const g = time % GUST_MS;
      const windy = (g >= GUST_START && g < GUST_START + 320) || (g >= GUST_START + 640 && g < GUST_START + 1120) || (g >= GUST_START + 1360 && g < GUST_START + 1760);
      this.me.setFrame(windy ? (blink ? FRAME.windyBlink : FRAME.windy) : blink ? FRAME.blink : FRAME.still);
      this.me.setFlipX(false);
      this.me.setDisplayOrigin(17, 48);
    }
    this.placeTools(time, reach);
    this.animatePlots(time);
  }

  /** Your friend (when visiting) and the decorations are solid: a footprint where they stand, for walking and routes.
   *  The rose arch is a gate: only its two posts are solid, so you walk through the middle. */
  private updateSolids() {
    const r: Rect[] = [];
    const f = this.friend?.sprite;
    if (f) r.push([f.x - 20, f.y - 10, f.x + 20, f.y + 8]);
    for (const [k, img] of this.decor) {
      const { x, y } = img;
      if (k === 'arch') r.push([x - 30, y - 8, x - 18, y + 4], [x + 18, y - 8, x + 30, y + 4]);
      else r.push([x - 26, y - 14, x + 26, y + 6]);
    }
    setSolids(r);
  }

  private joystickStep(delta: number) {
    if (!this.me || this.care) return;
    const { x, y } = this.joy;
    if (Math.hypot(x, y) < 0.15) {
      if (this.walking && !this.walkTween?.isPlaying()) this.walking = false;
      return;
    }
    this.walkTween?.stop();
    const step = (WALK_SPEED * delta) / 1000;
    const nx = this.me.x + x * step, ny = this.me.y + y * step;
    // Slide along obstacles instead of passing through them.
    const stuck = isBlocked(this.me.x, this.me.y); // already overlapping (e.g. a decoration appeared here): let you walk out
    const blocked = (x: number, y: number) => !stuck && isBlocked(x, y);
    if (!blocked(nx, ny)) this.me.setPosition(nx, ny);
    else if (!blocked(nx, this.me.y)) this.me.x = nx;
    else if (!blocked(this.me.x, ny)) this.me.y = ny;
    if (Math.abs(x) > 0.3) this.face = x > 0 ? 1 : -1;
    this.walking = true;
  }

  private placeTools(time: number, reach: number) {
    const t = this.tools, c = this.care, me = this.me!;
    const kind = c?.kind;
    t.broom.setVisible(kind === 'bugs');
    t.can.setVisible(kind === 'water');
    t.basket.setVisible(kind === 'harvest');
    t.fist.setVisible(!!c);
    t.fistEdge.setVisible(!!c);
    const pouring = kind === 'water' && !!c?.acting;
    t.drips.forEach((d) => d.setVisible(pouring));
    if (!c) return;
    const left = this.face < 0, ax = Math.round(me.x), ay = Math.round(me.y);
    const hd = (left ? -2 : 2) * reach; // the hand (and whatever it holds) moves with her arm
    t.broom.setPosition((left ? ax - 70 : ax + 6) + hd, ay - 38).setFlipX(left).setFrame(c.acting ? [0, 1, 2, 1][c.swing] : 1);
    t.can.setPosition((left ? ax - 42 : ax - 6) + hd, ay - 46).setFlipX(left).setFrame(pouring ? 1 : 0);
    t.basket.setPosition((left ? ax - 30 : ax + 2) + hd, ay - 40).setFlipX(left);
    const fx = (left ? ax - 14 : ax + 8) + hd, fy = ay - 40;
    t.fistEdge.setPosition(fx - 2, fy - 2);
    t.fist.setPosition(fx, fy);
    if (pouring) {
      const ox = (left ? ax - 46 : ax + 30) + hd, oy = ay - 10;
      [[0, 0, 0], [6, 2, 150], [2, 6, 300], [10, 4, 220]].forEach(([dx, dy, lag], n) => {
        const f = (((time - lag) % 450) + 450) % 450 / 450;
        t.drips[n].setPosition(ox + (left ? 12 - dx : dx), oy + dy + Math.floor(f * 4) * 4).setAlpha(f < 0.2 ? 0.5 : 1);
      });
    }
  }

  private animatePlots(time: number) {
    const g = this.view(), now = Date.now();
    this.plots.forEach((v, i) => {
      const plot = g.plots[i];
      const ripe = !!plot && !plot.need && stageAt(plot.crop, plot.readyAt, now) >= 3 && this.care?.plot !== i;
      // Ripe: a 1-art-px plump hop rippling across the plot, and four twinkling stars (animation plan).
      v.cells.forEach((cell, k) => {
        const baseY = PLOTS[i].y + 8 + Math.floor(k / 3) * 32 - 28;
        const lag = (k % 3) * 140 + Math.floor(k / 3) * 90 + i * 500;
        cell.y = ripe && ((time + 3600 - lag) % 3600) < 110 ? baseY - 2 : baseY;
      });
      v.stars.forEach((s, n) => {
        if (!ripe) { s.setVisible(false); return; }
        const f = (((time - n * 700 - i * 350) % 2800) + 2800) % 2800 / 2800;
        s.setVisible(f < 0.3).setScale(f < 0.06 || f >= 0.24 ? 0.6 : f < 0.14 ? 1 : 0.6);
      });
      // Bugs crawl slowly over the leaves; their legs walk in 2 frames.
      if (plot?.need === 'bugs') {
        v.bugs.forEach((bug, k) => {
          if (bug.alpha < 1 || this.tweens.isTweening(bug)) return;
          const [dx, dy] = BUG_SPOTS[k], t = time / 1000 + k * 2;
          bug.setFrame(Math.floor(time / 180) % 2);
          bug.setPosition(PLOTS[i].x + dx + Math.round(Math.sin(t * 0.9) * 6) * 2, PLOTS[i].y + dy + Math.round(Math.cos(t * 0.7) * 4) * 2);
        });
      }
    });
  }
}

/** Phaser also hears touches that land on the menus above the canvas (the locket, shop, chat…); only touches
 *  that start and end on the canvas itself count as taps in the garden. */
const onCanvas = (p: Phaser.Input.Pointer, el: EventTarget | null) => el === p.manager.game.canvas;
function isTap(p: Phaser.Input.Pointer) {
  return onCanvas(p, p.downElement) && onCanvas(p, p.upElement) && Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) <= TAP_SLOP;
}
