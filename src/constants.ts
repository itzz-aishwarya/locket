// Design stage: every screen is laid out on an 844×390 landscape stage, scaled to fit the phone.
export const STAGE_W = 844;
export const STAGE_H = 390;

// The garden world is drawn at 2 screen px per art px (decision 35).
export const WORLD_ZOOM = 2;
export const WORLD_W = 1280;
export const WORLD_H = 720;

// Nine 3×3 plots; two open at the start, the rest unlock in order (decision 36).
export const PLOT_PRICES = [0, 0, 250, 500, 750, 1000, 1500, 2000, 3000];
export const PLOTS = PLOT_PRICES.map((price, i) => ({
  x: 440 + (i % 3) * 144,
  y: 240 + Math.floor(i / 3) * 144,
  price,
}));

// Where the avatar first stands in the garden.
export const START_POS = { x: 180, y: 210 };
