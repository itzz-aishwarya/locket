import Phaser from 'phaser';
import { render } from 'preact';
import { measureStage, STAGE_H, STAGE_W } from './constants';
import { createGame } from './game/createGame';
import { initSound } from './lib/sound';
import { watchForUpdates } from './lib/update';
import { layoutRoot, patchGame } from './orientation';
import { App } from './ui/App';
import './ui/styles.css';
import './ui/pixel.css';

// #root holds the game canvas and the HTML layer. It is sized to the screen in landscape terms and,
// when the phone is upright, drawn turned 90° (see orientation.ts).
// While a text field has focus the keyboard shrinks the window, so the layout is frozen until typing ends.
const root = document.getElementById('root')!;
const typing = () => document.activeElement instanceof HTMLInputElement;
layoutRoot(root);

const game = createGame('game');
patchGame(game);

// Keep the HTML layer exactly over the scaled game canvas (positions are in the root's unturned layout).
const ui = document.getElementById('ui')!;
const safeProbe = document.createElement('div');
safeProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
document.body.appendChild(safeProbe);
function syncUi() {
  const canvas = game.canvas;
  if (!canvas || !canvas.clientWidth) return;
  const scale = canvas.clientWidth / STAGE_W;
  ui.style.left = `${canvas.offsetLeft}px`;
  ui.style.top = `${canvas.offsetTop}px`;
  ui.style.transform = `scale(${scale})`;
  // Top bars sit just below the phone's clock and Dynamic Island (the safe area), in stage px.
  const safeTop = Math.max(0, safeProbe.offsetHeight - canvas.offsetTop) / scale;
  document.documentElement.style.setProperty('--top-shift', `${Math.round(Math.max(8, safeTop + 4) - 48)}px`);
}
function onResize() {
  if (typing()) return;
  layoutRoot(root);
  if (measureStage()) game.scale.setGameSize(STAGE_W, STAGE_H); // the screen's shape changed (rotation, Safari toolbars)
  game.scale.refresh();
  requestAnimationFrame(syncUi);
}
game.scale.on(Phaser.Scale.Events.RESIZE, () => requestAnimationFrame(syncUi));
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 300));
document.addEventListener('focusout', () => setTimeout(onResize, 300)); // keyboard closed: catch up on any size change
game.events.once(Phaser.Core.Events.READY, syncUi);

render(<App />, ui);
watchForUpdates();
initSound();
// The service worker shows plant-ready notifications (and lets the app be installed); it caches nothing.
if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);

// Development only: ?debug writes the measured sizes into the page title (for headless checks).
if (import.meta.env.DEV && location.search.includes('debug')) {
  setInterval(() => {
    const c = game.canvas;
    document.title = JSON.stringify({ iw: innerWidth, ih: innerHeight, root: [root.clientWidth, root.clientHeight], game: [document.getElementById('game')!.clientWidth, document.getElementById('game')!.clientHeight], canvas: [c.clientWidth, c.clientHeight, c.offsetLeft, c.offsetTop], parentSize: [game.scale.parentSize.width, game.scale.parentSize.height], dpr: devicePixelRatio });
  }, 300);
}

// Development only: ?auto=water|bugs|harvest starts that care action on the demo garden (for headless checks).
if (import.meta.env.DEV) {
  const auto = new URLSearchParams(location.search).get('auto');
  const plot = { harvest: 0, water: 1, bugs: 2 }[auto ?? ''] ;
  if (plot !== undefined) {
    const scene = () => game.scene.getScene('garden') as unknown as { care2: (i: number, k: string) => void; me?: { x: number; y: number }; care: unknown; walking: boolean };
    const out = document.createElement('pre');
    out.style.cssText = 'position:fixed;left:0;bottom:0;margin:0;font:10px monospace;background:#fff;z-index:99';
    document.body.appendChild(out);
    setTimeout(() => { try { scene().care2(plot, auto!); out.dataset.called = 'yes'; } catch (e) { out.dataset.called = String(e); } }, 1500);
    setInterval(() => { const s = scene(); const w = (s as unknown as { walkTween?: { isPlaying: () => boolean; state: number; totalData?: number } }).walkTween;
      out.textContent = JSON.stringify({ called: out.dataset.called, me: s?.me && [Math.round(s.me.x), Math.round(s.me.y)], walking: s?.walking, care: s?.care, tween: w && { playing: w.isPlaying(), state: w.state }, path: (window as unknown as { lastPath?: unknown }).lastPath }); }, 250);
  }
}
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
