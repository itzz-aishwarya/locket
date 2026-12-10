import { viewSize } from './orientation';
// Design stage (decision 65): screens are designed upright in a 390-wide column. The stage takes the screen's shape:
// - phones (tall screens): 390 wide, as tall as the screen (shorter in Safari with toolbars, taller on long Androids);
// - iPads, computers, phones on their side: 844 tall and as wide as the screen; the column sits in the middle
//   (COL_X from the left edge) and backgrounds (sky, grass, pink) fill the rest.
export const COL_W = 390;
export let STAGE_W = 390;
export let STAGE_H = 844;
export let COL_X = 0;
export const STAGE_PAD = 0;
/** Re-measures the screen (load, rotation, Safari toolbars). Returns true when the stage size changed. */
export function measureStage() {
  const { w: vw, h: vh } = viewSize();
  const ratio = Math.max(1, vh) / Math.max(1, vw);
  const w = ratio >= 1.6 ? COL_W : Math.round(844 / ratio);
  const h = ratio >= 1.6 ? Math.max(640, Math.min(1000, Math.round(COL_W * ratio))) : 844;
  const changed = w !== STAGE_W || h !== STAGE_H;
  STAGE_W = w; STAGE_H = h; COL_X = (w - COL_W) / 2;
  const css = document.documentElement.style;
  css.setProperty('--stage-w', `${STAGE_W}px`);
  css.setProperty('--stage-h', `${STAGE_H}px`);
  css.setProperty('--col-x', `${COL_X}px`);
  css.setProperty('--stage-pad', '0px');
  return changed;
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
