// Sweet Rally's fixed data: the sprite sheets' layout (from games/rally/*.json), the four karts and their stats, the four
// tracks (road colours from rally_tracks.json and the shape of each lap), and the computer racers.
import type { Look } from '../../avatar/catalog';

export const BASE = `${import.meta.env.BASE_URL}assets/`;
export const LAPS = 3;

// ---------- the colours of the app's pixel UI ----------
// the screens' colours follow the app theme (CSS variables, decision 93); K is a sprite outline and stays
export const INK = 'var(--ink)', K = '#3A2230', CREAM = 'var(--cream)', PINK = 'var(--pink)', PINKD = 'var(--pink-dark)', PINKL = 'var(--pink-light)';
export const INK2 = 'var(--ink-2)', MINT = '#C3E8D2', BUTTER = '#FFE6A1', HOT = 'var(--pink-hot)', BG = 'var(--bg)';

// ---------- karts (rally_karts.png, see games/rally/rally_karts.json) ----------
export type KartId = 'strawberry' | 'cupcake' | 'swan' | 'teacup';
export const KART_IDS: KartId[] = ['strawberry', 'cupcake', 'swan', 'teacup'];
export const FRAMES = ['straight', 'left', 'right', 'drift_left', 'drift_right'] as const;
export type Frame = 0 | 1 | 2 | 3 | 4; // index into FRAMES
export const KW = 64, KH = 48, SKW = 32, SKH = 24;
export type KartInfo = {
  id: KartId; title: string; short: string;
  under: number; over: number; anchor: [number, number][]; // big frames: sheet rows and the driver's top-left per frame
  sUnder: number; sOver: number; sAnchor: [number, number][]; // small frames (straight, left, right)
  speed: number; grip: number; boost: number; // hearts out of 5
};
const A = (dy: number): [number, number][] => [[15, dy], [12, dy], [18, dy], [10, dy], [20, dy]];
const SA = (dy: number): [number, number][] => [[8, dy], [7, dy], [9, dy]];
export const KARTS: Record<KartId, KartInfo> = {
  strawberry: { id: 'strawberry', title: 'Strawberry convertible', short: 'Strawberry', under: 0, over: 48, anchor: A(-4), sUnder: 384, sOver: 408, sAnchor: SA(-2), speed: 3, grip: 4, boost: 3 },
  cupcake: { id: 'cupcake', title: 'Cupcake buggy', short: 'Cupcake', under: 96, over: 144, anchor: A(-4), sUnder: 432, sOver: 456, sAnchor: SA(-2), speed: 4, grip: 2, boost: 4 },
  swan: { id: 'swan', title: 'Swan car', short: 'Swan', under: 192, over: 240, anchor: A(-1), sUnder: 480, sOver: 504, sAnchor: SA(0), speed: 5, grip: 3, boost: 2 },
  teacup: { id: 'teacup', title: 'Teacup car', short: 'Teacup', under: 288, over: 336, anchor: A(0), sUnder: 528, sOver: 552, sAnchor: SA(0), speed: 2, grip: 5, boost: 5 },
};
export const isKart = (k: unknown): k is KartId => typeof k === 'string' && k in KARTS;

// ---------- items (rally_items.png) ----------
export const ITEM_RECTS = {
  box_0: [0, 0, 32, 40], box_1: [34, 0, 32, 40], heart_boost: [68, 0, 24, 24], bubble_icon: [94, 0, 24, 24], bow_icon: [120, 0, 24, 24],
  bow_on_road: [146, 0, 28, 16], bubble_shield: [176, 0, 72, 60], sparkle_0: [250, 0, 11, 11], sparkle_1: [263, 0, 11, 11],
  sparkle_2: [276, 0, 11, 11], sparkle_3: [289, 0, 11, 11], speed_line_0: [302, 0, 3, 40], speed_line_1: [307, 0, 2, 28],
  speed_line_2: [311, 0, 2, 20], boost_puff_0: [315, 0, 14, 12], boost_puff_1: [331, 0, 14, 12], count_3: [347, 0, 33, 45],
  count_2: [0, 62, 33, 45], count_1: [35, 62, 33, 45], count_go: [70, 62, 78, 45], finish_gate: [150, 62, 192, 96],
} as const;
export type ItemSprite = keyof typeof ITEM_RECTS;
export const ITEMS_SHEET = [400, 158] as const;

/** What you can hold in the item slot. */
export type Item = 'heart' | 'bubble' | 'bow';
export const ITEM_ICON: Record<Item, ItemSprite> = { heart: 'heart_boost', bubble: 'bubble_icon', bow: 'bow_icon' };
export const ITEM_NAME: Record<Item, string> = { heart: 'Heart boost', bubble: 'Bubble shield', bow: 'Bow peel' };

// ---------- tracks ----------
export type TrackId = 'sakura' | 'macaron' | 'rainbow' | 'starry';
export const TRACK_IDS: TrackId[] = ['sakura', 'macaron', 'rainbow', 'starry'];
export const isTrack = (t: unknown): t is TrackId => typeof t === 'string' && (TRACK_IDS as string[]).includes(t);
type PropKind = 'side' | 'overhead' | 'float';
export type PropInfo = { rect: [number, number, number, number]; kind: PropKind };
/** A lap: sections of [segments, curve, climb]. curve 1 ≈ the mockups' bend; climb in world units (camera is ~1000 up). */
export type Section = [number, number, number];
export type TrackInfo = {
  id: TrackId; title: string; stars: number;
  road: string[]; roadCycles: boolean; rumble: string[]; lane: string; ground: string[]; dots: string; haze: string;
  props: Record<string, PropInfo>;
  plan: string[]; // roadside props, in turn down both sides
  overhead: string | null; // an arch over the road, twice a lap
  floaters: string | null; // drifting lanterns
  sections: Section[];
};
const side = (x: number, w: number, h: number): PropInfo => ({ rect: [x, 0, w, h], kind: 'side' });
export const TRACKS: Record<TrackId, TrackInfo> = {
  sakura: {
    id: 'sakura', title: 'Sakura Boulevard', stars: 1,
    road: ['#DCCFE3', '#D5C7DD'], roadCycles: false, rumble: ['#F7B9CB', '#FFFBF6'], lane: '#FFFBF6', ground: ['#C3E8B5', '#B7E0A8'], dots: '#F7B9CB', haze: '#CBEBC3',
    props: {
      cherry_tree: side(0, 64, 88), cherry_tree_small: side(66, 48, 64), heart_lamp: side(116, 28, 72), blossom_bush: side(146, 44, 28),
      sign_left: side(192, 40, 44), sign_right: side(234, 40, 44), gate: { rect: [276, 0, 192, 96], kind: 'overhead' },
    },
    plan: ['cherry_tree', 'heart_lamp', 'cherry_tree_small', 'blossom_bush', 'cherry_tree', 'cherry_tree_small'], overhead: 'gate', floaters: null,
    sections: [[100, 0, 0], [150, 0.8, 0], [80, 0, 200], [200, -0.6, 0], [120, 0, -200], [180, 1.0, 300], [100, 0, -300], [220, -0.9, 0], [140, 0.5, 150], [120, 0, -150], [200, 0.7, 0], [90, 0, 0]],
  },
  macaron: {
    id: 'macaron', title: 'Macaron Coast', stars: 2,
    road: ['#E2D5DA', '#DACCD2'], roadCycles: false, rumble: ['#F7B9CB', '#C3E8D2', '#FFE6A1', '#CBB4EE'], lane: '#FFFBF6', ground: ['#FFEBCB', '#FCE2BC'], dots: '#FFFBF6', haze: '#BDE7F3',
    props: {
      palm: side(0, 64, 96), beach_hut: side(66, 56, 66), parasol: side(124, 48, 56), lighthouse: side(174, 40, 96), macaron_tower: side(216, 40, 64),
      sign_left: side(258, 40, 44), sign_right: side(300, 40, 44),
    },
    plan: ['palm', 'parasol', 'beach_hut', 'palm', 'macaron_tower', 'parasol', 'palm', 'lighthouse'], overhead: null, floaters: null,
    sections: [[100, 0, 0], [240, -0.7, 0], [120, 0, 400], [140, 1.2, -400], [160, 0, 0], [200, -1.1, 250], [160, 0.6, -250], [120, 0, 0], [220, 1.3, 0], [100, 0, 300], [140, -0.8, -300]],
  },
  rainbow: {
    id: 'rainbow', title: 'Rainbow Bridge', stars: 3,
    road: ['#F7B9CB', '#FFC9A8', '#FFE6A1', '#C3E8D2', '#BFDDF5', '#CBB4EE'], roadCycles: true, rumble: ['#FFFFFF', '#F7B9CB'], lane: '#FFFFFF', ground: ['#E4D7F6', '#DCCEF2'], dots: '#FFFFFF', haze: '#FFFFFF',
    props: {
      rainbow_arch: side(0, 64, 40), cloud: side(66, 56, 32), heart_balloons: side(124, 36, 66), star_post: side(162, 30, 66),
      sign_left: side(194, 40, 44), sign_right: side(236, 40, 44), rainbow_gate: { rect: [278, 0, 192, 100], kind: 'overhead' },
    },
    plan: ['heart_balloons', 'star_post', 'cloud', 'rainbow_arch', 'star_post', 'cloud'], overhead: 'rainbow_gate', floaters: null,
    sections: [[100, 0, 0], [160, 0, 700], [160, 0, -700], [120, 1.2, 0], [120, -1.2, 0], [140, 0, 500], [100, 1.4, 0], [140, 0, -500], [160, -1.0, 0], [100, 1.1, 0], [140, 0, 800], [140, 0, -800], [120, 0, 0]],
  },
  starry: {
    id: 'starry', title: 'Starry Skyway', stars: 3,
    road: ['#4B4F88', '#454980'], roadCycles: false, rumble: ['#FFE6A1', '#9A89C8'], lane: '#FFF1B8', ground: ['#3E3672', '#393069'], dots: '#FFF1B8', haze: '#3B3470',
    props: {
      lantern_post: side(0, 40, 80), moon_lamp: side(42, 34, 76), fairy_tree: side(78, 52, 76), star_post: side(132, 30, 66),
      sky_lantern: { rect: [164, 0, 22, 30], kind: 'float' }, sign_left: side(188, 40, 44), sign_right: side(230, 40, 44),
    },
    plan: ['lantern_post', 'fairy_tree', 'moon_lamp', 'star_post', 'lantern_post', 'fairy_tree'], overhead: null, floaters: 'sky_lantern',
    sections: [[100, 0, 0], [140, 1.4, 200], [80, 0, 0], [140, -1.4, -200], [120, 1.1, 400], [120, -0.9, -400], [100, 0, 0], [180, 1.5, 0], [100, 0, 300], [120, -1.3, -300], [160, 0.8, 0], [140, -1.2, 250], [100, 0, -250]],
  },
};

// ---------- computer racers ----------
export type Bot = { name: string; look: Look; kart: KartId; skill: number };
const look = (skin: number, hs: number, hc: number, es: number, ec: number, os: number, oc: number): Look =>
  ({ skin: { color: skin }, hair: { style: hs, color: hc }, eyes: { style: es, color: ec }, outfit: { style: os, color: oc } });
export const BOTS: Bot[] = [
  { name: 'Mochi', look: look(1, 5, 11, 3, 4, 6, 8), kart: 'teacup', skill: 0.97 },
  { name: 'Suki', look: look(6, 3, 3, 1, 3, 1, 0), kart: 'cupcake', skill: 0.95 },
  { name: 'Bonbon', look: look(9, 6, 0, 5, 1, 3, 6), kart: 'swan', skill: 0.96 },
  { name: 'Pudding', look: look(3, 7, 4, 0, 4, 4, 3), kart: 'strawberry', skill: 0.94 },
  { name: 'Lulu', look: look(4, 0, 8, 1, 6, 2, 4), kart: 'teacup', skill: 0.95 },
];

/** Bots for a race: `n` of them, preferring karts other than the ones taken. Deterministic for a seed. */
export function pickBots(n: number, taken: KartId[], seed: number): Bot[] {
  const order = BOTS.map((b, i) => ({ b, k: ((i + 1) * 7919 * (seed + 13)) % 101 })).sort((a, b) => a.k - b.k).map((x) => x.b);
  const out: Bot[] = [];
  const used = new Set(taken);
  for (const b of order) {
    if (out.length >= n) break;
    const kart = used.has(b.kart) ? KART_IDS.find((k) => !used.has(k)) ?? b.kart : b.kart;
    used.add(kart);
    out.push({ ...b, kart });
  }
  return out;
}

export const ordinal = (n: number) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
/** 83456 → "1:23.4" (or with hundredths). */
export function fmtTime(ms: number, hundredths = false) {
  const unit = hundredths ? 10 : 100, per = 60000 / unit, n = Math.floor(Math.max(0, ms) / unit);
  const m = Math.floor(n / per), s = ((n % per) * unit) / 1000;
  return `${m}:${s.toFixed(hundredths ? 2 : 1).padStart(hundredths ? 5 : 4, '0')}`;
}
