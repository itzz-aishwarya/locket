// The app's look follows your avatar (decision 93): a girl gets the pink hideout, a boy a sky-blue and navy one.
// The palette lives in CSS variables (styles.css); this sets <html data-theme> and the status-bar colour, and
// hands canvas code the few colours it needs as real hex values.
import type { Look } from '../avatar/catalog';

export type Theme = 'girl' | 'boy';
export const themeOf = (look?: Look | null): Theme => (look?.body === 'boy' ? 'boy' : 'girl');

const BG: Record<Theme, string> = { girl: '#FCEFF3', boy: '#E9F2FA' };
let current: Theme = 'girl';

export function applyTheme(t: Theme) {
  if (typeof document === 'undefined') return;
  current = t;
  const root = document.documentElement;
  if (root.dataset.theme !== t) root.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[t]);
}
export const isBoy = () => current === 'boy';

/** A palette colour as hex, for canvas drawing (the CSS variables only work in styles and SVG). */
export function themeHex(name: 'ink' | 'ink-2' | 'cream' | 'pink' | 'pink-light' | 'pink-dark' | 'bg'): string {
  if (typeof document === 'undefined') return '#5A3A57';
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || '#5A3A57';
}
