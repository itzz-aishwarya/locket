// Version 1 plants and economy (decisions 42–44, 58): one packet plants a whole plot of 9; a full plot sells for ~5× the packet.
// No plant takes longer than 15 minutes to grow (decision 58).
export type CropKey = 'strawberry' | 'rose' | 'tomato' | 'onion' | 'blueberry' | 'grapes' | 'apple' | 'sunflower' | 'golden' | 'tulip' | 'moon';

export type Crop = {
  name: string;
  row: number; // row in plants_sheet.png / column in packets.png
  fy: number; // where the produce sits in the ready frame (art px), for icons
  sell: number; // coins per crop
  ms: number; // grow time
  time: string; // grow time in pixel-digit form
  pack?: number; // seed packet price
  unlock?: number; // one-time unlock (0 = open from the start)
  gift?: boolean; // only from the Day 7 gift
};

export const CROPS: Record<CropKey, Crop> = {
  strawberry: { name: 'Strawberries', row: 0, fy: 22, pack: 30, sell: 17, unlock: 0, ms: 60_000, time: '1m' },
  rose: { name: 'Roses', row: 1, fy: 10, pack: 60, sell: 33, unlock: 0, ms: 120_000, time: '2m' },
  tomato: { name: 'Tomatoes', row: 2, fy: 20, pack: 90, sell: 50, unlock: 200, ms: 180_000, time: '3m' },
  onion: { name: 'Onions', row: 3, fy: 23, pack: 120, sell: 67, unlock: 400, ms: 300_000, time: '5m' },
  blueberry: { name: 'Blueberries', row: 4, fy: 19, pack: 180, sell: 100, unlock: 800, ms: 420_000, time: '7m' },
  grapes: { name: 'Grapes', row: 5, fy: 14, pack: 270, sell: 150, unlock: 1500, ms: 600_000, time: '10m' },
  apple: { name: 'Apples', row: 6, fy: 13, pack: 400, sell: 222, unlock: 2500, ms: 720_000, time: '12m' },
  sunflower: { name: 'Sunflowers', row: 7, fy: 9, pack: 600, sell: 333, unlock: 4000, ms: 900_000, time: '15m' },
  golden: { name: 'Golden roses', row: 8, fy: 10, sell: 150, ms: 300_000, time: '5m', gift: true },
  tulip: { name: 'Rainbow tulips', row: 9, fy: 11, sell: 200, ms: 480_000, time: '8m', gift: true },
  moon: { name: 'Moon daisies', row: 10, fy: 12, sell: 350, ms: 900_000, time: '15m', gift: true },
};
export const CROP_KEYS = Object.keys(CROPS) as CropKey[];
export const SHOP_KEYS = CROP_KEYS.filter((k) => !CROPS[k].gift);

/** 0 seeds planted · 1 sprouting · 2 growing · 3 ready. Stages follow the real-time countdown. */
export function stageAt(crop: CropKey, readyAt: number, now: number) {
  const frac = 1 - (readyAt - now) / CROPS[crop].ms;
  return frac >= 1 ? 3 : Math.max(0, Math.min(2, Math.floor(frac * 3)));
}
export const STAGE_NAMES = ['seeds planted', 'sprouting', 'growing', 'ready'];

/** 0:42 · 12:05 · 1h29m */
export function clock(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  if (sec >= 3600) { const m = Math.floor((sec % 3600) / 60); return `${Math.floor(sec / 3600)}h${m < 10 ? '0' : ''}${m}m`; }
  const s = sec % 60;
  return `${Math.floor(sec / 60)}:${s < 10 ? '0' : ''}${s}`;
}
