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
export type KartId = 'strawberry' | 'cupcake' | 'swan' | 'teacup' | 'rocket' | 'monster' | 'formula' | 'dino';
export const KART_IDS: KartId[] = ['strawberry', 'cupcake', 'swan', 'teacup', 'rocket', 'monster', 'formula', 'dino'];
export const kartIdsFor = (): KartId[] => KART_IDS;
export const defaultKart = (): KartId => 'strawberry';
export const gameName = () => 'Kart Rally';
export const FRAMES = ['straight', 'left', 'right', 'drift_left', 'drift_right'] as const;
export type Frame = 0 | 1 | 2 | 3 | 4; // index into FRAMES
export const KW = 64, KH = 48, SKW = 32, SKH = 24;
export type KartInfo = {
  id: KartId; set: 'girl' | 'boy'; title: string; short: string;
  under: number; over: number; anchor: [number, number][]; // big frames: sheet rows and the driver's top-left per frame
  sUnder: number; sOver: number; sAnchor: [number, number][]; // small frames (straight, left, right)
  speed: number; grip: number; boost: number; // hearts out of 5
};
export const KARTS: Record<KartId, KartInfo> = {
  strawberry: { id: 'strawberry', set: 'girl', title: 'Strawberry convertible', short: 'Strawberry', under: 0, over: 48, anchor: [[15, -4], [12, -4], [18, -4], [10, -4], [20, -4]], sUnder: 768, sOver: 792, sAnchor: [[8, -2], [7, -2], [9, -2]], speed: 3, grip: 4, boost: 3 },
  cupcake: { id: 'cupcake', set: 'girl', title: 'Cupcake buggy', short: 'Cupcake', under: 96, over: 144, anchor: [[15, -4], [12, -4], [18, -4], [10, -4], [20, -4]], sUnder: 816, sOver: 840, sAnchor: [[8, -2], [7, -2], [9, -2]], speed: 4, grip: 2, boost: 4 },
  swan: { id: 'swan', set: 'girl', title: 'Swan car', short: 'Swan', under: 192, over: 240, anchor: [[15, -1], [12, -1], [18, -1], [10, -1], [20, -1]], sUnder: 864, sOver: 888, sAnchor: [[8, 0], [7, 0], [9, 0]], speed: 5, grip: 3, boost: 2 },
  teacup: { id: 'teacup', set: 'girl', title: 'Teacup car', short: 'Teacup', under: 288, over: 336, anchor: [[15, 0], [12, 0], [18, 0], [10, 0], [20, 0]], sUnder: 912, sOver: 936, sAnchor: [[8, 0], [7, 0], [9, 0]], speed: 2, grip: 5, boost: 5 },
  rocket: { id: 'rocket', set: 'boy', title: 'Rocket racer', short: 'Rocket', under: 384, over: 432, anchor: [[15, -4], [12, -4], [18, -4], [10, -4], [20, -4]], sUnder: 960, sOver: 984, sAnchor: [[8, -2], [7, -2], [9, -2]], speed: 5, grip: 2, boost: 4 },
  monster: { id: 'monster', set: 'boy', title: 'Monster truck', short: 'Monster', under: 480, over: 528, anchor: [[15, -7], [12, -7], [18, -7], [10, -7], [20, -7]], sUnder: 1008, sOver: 1032, sAnchor: [[8, -4], [7, -4], [9, -4]], speed: 3, grip: 5, boost: 2 },
  formula: { id: 'formula', set: 'boy', title: 'Formula racer', short: 'Formula', under: 576, over: 624, anchor: [[15, -3], [12, -3], [18, -3], [10, -3], [20, -3]], sUnder: 1056, sOver: 1080, sAnchor: [[8, -2], [7, -2], [9, -2]], speed: 4, grip: 3, boost: 3 },
  dino: { id: 'dino', set: 'boy', title: 'Dino buggy', short: 'Dino', under: 672, over: 720, anchor: [[15, -4], [12, -4], [18, -4], [10, -4], [20, -4]], sUnder: 1104, sOver: 1128, sAnchor: [[8, -2], [7, -2], [9, -2]], speed: 2, grip: 4, boost: 5 },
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
const ITEM_NAME_CRATE: Record<Item, string> = { heart: 'Turbo bolt', bubble: 'Force field', bow: 'Oil slick' };
/** The item's name on a track: gift-box tracks hand out hearts, bubbles and bows; crate tracks bolts, fields and oil. */
export const itemName = (t: TrackId, i: Item) => (TRACKS[t].art.items === 'crate' ? ITEM_NAME_CRATE : ITEM_NAME)[i];

// ---------- tracks ----------
export type TrackId = 'sakura' | 'macaron' | 'rainbow' | 'starry' | 'pine' | 'harbour' | 'neon' | 'comet';
export const TRACK_IDS: TrackId[] = ['sakura', 'macaron', 'rainbow', 'starry', 'pine', 'harbour', 'neon', 'comet'];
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
  art: { sky: string; props: string; items: 'gift' | 'crate' }; // the sheets this track draws with (decision 97)
};
const side = (x: number, w: number, h: number): PropInfo => ({ rect: [x, 0, w, h], kind: 'side' });
export const TRACKS: Record<TrackId, TrackInfo> = {
  sakura: {
    art: { sky: 'rally_sky_sakura.png', props: 'rally_props_sakura.png', items: 'gift' },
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
    art: { sky: 'rally_sky_macaron.png', props: 'rally_props_macaron.png', items: 'gift' },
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
    art: { sky: 'rally_sky_rainbow.png', props: 'rally_props_rainbow.png', items: 'gift' },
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
    art: { sky: 'rally_sky_starry.png', props: 'rally_props_starry.png', items: 'gift' },
    id: 'starry', title: 'Starry Skyway', stars: 3,
    road: ['#4B4F88', '#454980'], roadCycles: false, rumble: ['#FFE6A1', '#9A89C8'], lane: '#FFF1B8', ground: ['#3E3672', '#393069'], dots: '#FFF1B8', haze: '#3B3470',
    props: {
      lantern_post: side(0, 40, 80), moon_lamp: side(42, 34, 76), fairy_tree: side(78, 52, 76), star_post: side(132, 30, 66),
      sky_lantern: { rect: [164, 0, 22, 30], kind: 'float' }, sign_left: side(188, 40, 44), sign_right: side(230, 40, 44),
    },
    plan: ['lantern_post', 'fairy_tree', 'moon_lamp', 'star_post', 'lantern_post', 'fairy_tree'], overhead: null, floaters: 'sky_lantern',
    sections: [[100, 0, 0], [140, 1.4, 200], [80, 0, 0], [140, -1.4, -200], [120, 1.1, 400], [120, -0.9, -400], [100, 0, 0], [180, 1.5, 0], [100, 0, 300], [120, -1.3, -300], [160, 0.8, 0], [140, -1.2, 250], [100, 0, -250]],
  },
  pine: {
    id: 'pine', stars: 2, art: { sky: 'rally_sky_sakura_boy.png', props: 'rally_props_sakura_boy.png', items: 'crate' },
    title: 'Pine Canyon', road: ['#B9BFC9', '#AEB4BF'], roadCycles: false, rumble: ['#3F7FD0', '#FBFDFF'], lane: '#FBFDFF', ground: ['#9ED98A', '#8FCB7C'], dots: '#5FAE5E', haze: '#CFE6F5',
    props: { pine_tree: { rect: [0, 0, 56, 88], kind: 'side' }, pine_small: { rect: [58, 0, 40, 64], kind: 'side' }, camp_lamp: { rect: [100, 0, 28, 72], kind: 'side' }, boulder: { rect: [130, 0, 44, 28], kind: 'side' }, sign_left: { rect: [176, 0, 40, 44], kind: 'side' }, sign_right: { rect: [218, 0, 40, 44], kind: 'side' }, gate: { rect: [260, 0, 192, 96], kind: 'overhead' } },
    plan: ['pine_tree', 'camp_lamp', 'pine_small', 'boulder', 'pine_tree', 'pine_small'], overhead: 'gate', floaters: null,
    sections: [[100, 0, 0], [180, 0.9, 100], [120, 0, 300], [200, -1.1, 0], [100, 0, -400], [160, 0.7, 200], [140, -0.8, -200], [120, 0, 0], [220, 1.2, 0], [100, 0, 250], [160, -0.9, -250], [100, 0, 0]],
  },
  harbour: {
    id: 'harbour', stars: 2, art: { sky: 'rally_sky_macaron_boy.png', props: 'rally_props_macaron_boy.png', items: 'crate' },
    title: 'Harbour Run', road: ['#C9CDD6', '#BFC3CD'], roadCycles: false, rumble: ['#FFB36B', '#FBFDFF', '#E8536A', '#FBFDFF'], lane: '#FBFDFF', ground: ['#F2DDB0', '#E9D2A0'], dots: '#FBFDFF', haze: '#BDE7F3',
    props: { palm: { rect: [0, 0, 64, 96], kind: 'side' }, crane: { rect: [66, 0, 56, 96], kind: 'side' }, containers: { rect: [124, 0, 56, 40], kind: 'side' }, lighthouse: { rect: [182, 0, 40, 96], kind: 'side' }, boat: { rect: [224, 0, 64, 56], kind: 'side' }, buoy: { rect: [290, 0, 24, 36], kind: 'side' }, sign_left: { rect: [316, 0, 40, 44], kind: 'side' }, sign_right: { rect: [358, 0, 40, 44], kind: 'side' } },
    plan: ['palm', 'containers', 'crane', 'buoy', 'boat', 'palm', 'lighthouse', 'containers'], overhead: null, floaters: null,
    sections: [[100, 0, 0], [200, -0.8, 0], [140, 0, 0], [160, 1.0, 300], [120, 0, -300], [220, -1.2, 0], [100, 0, 400], [140, 0.9, -400], [160, 0, 0], [180, 1.3, 0], [120, -0.7, 0], [100, 0, 0]],
  },
  neon: {
    id: 'neon', stars: 3, art: { sky: 'rally_sky_rainbow_boy.png', props: 'rally_props_rainbow_boy.png', items: 'crate' },
    title: 'Neon Circuit', road: ['#3A3F6E', '#343962'], roadCycles: false, rumble: ['#2EE6D6', '#FF4FA3'], lane: '#FFE6A1', ground: ['#2A2F55', '#262A4E'], dots: '#2EE6D6', haze: '#3B3474',
    props: { neon_arch: { rect: [0, 0, 64, 40], kind: 'side' }, billboard: { rect: [66, 0, 56, 66], kind: 'side' }, tyre_wall: { rect: [124, 0, 44, 28], kind: 'side' }, light_tower: { rect: [170, 0, 30, 66], kind: 'side' }, cone: { rect: [202, 0, 20, 28], kind: 'side' }, sign_left: { rect: [224, 0, 40, 44], kind: 'side' }, sign_right: { rect: [266, 0, 40, 44], kind: 'side' }, neon_gate: { rect: [308, 0, 192, 100], kind: 'overhead' } },
    plan: ['billboard', 'light_tower', 'tyre_wall', 'neon_arch', 'cone', 'light_tower'], overhead: 'neon_gate', floaters: null,
    sections: [[100, 0, 0], [120, 1.3, 0], [120, -1.3, 0], [160, 0, 600], [140, 1.1, 0], [160, 0, -600], [120, -1.4, 0], [100, 0, 0], [180, 1.5, 300], [120, 0, -300], [140, -1.0, 0], [160, 0, 700], [160, 0, -700], [100, 0, 0]],
  },
  comet: {
    id: 'comet', stars: 3, art: { sky: 'rally_sky_starry_boy.png', props: 'rally_props_starry_boy.png', items: 'crate' },
    title: 'Comet Skyway', road: ['#4B4F88', '#454980'], roadCycles: false, rumble: ['#FFE6A1', '#5E9AD6'], lane: '#FFF1B8', ground: ['#3E3672', '#393069'], dots: '#9FC8EE', haze: '#3B3470',
    props: { rocket_post: { rect: [0, 0, 40, 80], kind: 'side' }, dish: { rect: [42, 0, 48, 60], kind: 'side' }, planet_lamp: { rect: [92, 0, 34, 76], kind: 'side' }, antenna: { rect: [128, 0, 30, 66], kind: 'side' }, comet: { rect: [160, 0, 22, 30], kind: 'float' }, sign_left: { rect: [184, 0, 40, 44], kind: 'side' }, sign_right: { rect: [226, 0, 40, 44], kind: 'side' } },
    plan: ['rocket_post', 'dish', 'planet_lamp', 'antenna', 'rocket_post', 'dish'], overhead: null, floaters: 'comet',
    sections: [[100, 0, 0], [140, -1.4, 200], [100, 0, 0], [140, 1.4, -200], [160, 0, 500], [120, -1.2, 0], [120, 1.0, -500], [100, 0, 0], [200, -1.5, 0], [120, 0, 300], [140, 1.3, -300], [120, -0.9, 0], [160, 0, 0]],
  },
};


// ---------- computer racers ----------
export type Bot = { name: string; look: Look; kart: KartId; skill: number };
const look = (skin: number, hs: number, hc: number, es: number, ec: number, os: number, oc: number, body?: 'boy'): Look =>
  ({ ...(body ? { body } : {}), skin: { color: skin }, hair: { style: hs, color: hc }, eyes: { style: es, color: ec }, outfit: { style: os, color: oc } });
export const BOTS: Bot[] = [
  { name: 'Mochi', look: look(1, 5, 11, 3, 4, 6, 8), kart: 'teacup', skill: 0.97 },
  { name: 'Suki', look: look(6, 3, 3, 1, 3, 1, 0), kart: 'cupcake', skill: 0.95 },
  { name: 'Bonbon', look: look(9, 6, 0, 5, 1, 3, 6), kart: 'swan', skill: 0.96 },
  { name: 'Pudding', look: look(3, 7, 4, 0, 4, 4, 3), kart: 'strawberry', skill: 0.94 },
  { name: 'Lulu', look: look(4, 0, 8, 1, 6, 2, 4), kart: 'teacup', skill: 0.95 },
  // the boys of the circle race too, on their own karts (decision 94)
  { name: 'Max', look: look(2, 1, 0, 0, 1, 1, 7, 'boy'), kart: 'rocket', skill: 0.96 },
  { name: 'Leo', look: look(7, 3, 2, 3, 0, 0, 4, 'boy'), kart: 'monster', skill: 0.95 },
  { name: 'Kai', look: look(5, 2, 1, 1, 4, 3, 1, 'boy'), kart: 'formula', skill: 0.97 },
  { name: 'Rio', look: look(10, 0, 0, 4, 1, 2, 5, 'boy'), kart: 'dino', skill: 0.94 },
  { name: 'Zane', look: look(0, 5, 3, 0, 5, 5, 11, 'boy'), kart: 'rocket', skill: 0.95 },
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
