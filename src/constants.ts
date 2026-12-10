// Design stage (decision 65): every screen is laid out upright on a 390×844 stage, scaled to fit the phone.
// Other shapes (iPad, computers) show the same stage with the background filling around it.
export const STAGE_W = 390;
export let STAGE_H = 844;
export let STAGE_PAD = 0;
/** Kept for the resize handling in main.tsx; the portrait stage has a fixed size. */
export function measureStage() {
  document.documentElement.style.setProperty('--stage-h', `${STAGE_H}px`);
  document.documentElement.style.setProperty('--stage-pad', `${STAGE_PAD}px`);
  return false;
}
measureStage();

// The garden world is drawn at 2 screen px per art px (decision 35). In portrait the whole garden fits the
// screen (art/world_portrait.png); the top 104 px sit under the top bar.
export const WORLD_ZOOM = 2;
export const WORLD_W = 390;
export const WORLD_H = 844;

// Nine 3×3 plots filling the width; two open at the start, the rest unlock in order (decision 36).
export const PLOT_PRICES = [0, 0, 250, 500, 750, 1000, 1500, 2000, 3000];
export const PLOTS = PLOT_PRICES.map((price, i) => ({
  x: 10 + (i % 3) * 128,
  y: 272 + Math.floor(i / 3) * 136,
  price,
}));

// Where the avatar first stands in the garden.
export const START_POS = { x: 240, y: 252 }; // on the path in front of the cottage
