// Design stage: every screen is laid out on an 844×390 landscape stage, scaled to fit the phone.
// Taller screens (iPad, computers) get a taller stage, same width and up to 640 high, so nothing is letterboxed:
// the garden shows more ground, the top bar stays on top, and menus sit in a 390-high band in the middle (STAGE_PAD).
export const STAGE_W = 844;
export let STAGE_H = 390;
export let STAGE_PAD = 0;
/** Re-measures the screen (on load, rotation, split view). Returns true when the stage height changed. */
export function measureStage() {
  const long = Math.max(innerWidth, innerHeight), short = Math.min(innerWidth, innerHeight);
  const h = Math.max(390, Math.min(640, Math.round((STAGE_W * short) / long)));
  if (h === STAGE_H) return false;
  STAGE_H = h;
  STAGE_PAD = (h - 390) / 2;
  document.documentElement.style.setProperty('--stage-h', `${STAGE_H}px`);
  document.documentElement.style.setProperty('--stage-pad', `${STAGE_PAD}px`);
  return true;
}
measureStage();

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
