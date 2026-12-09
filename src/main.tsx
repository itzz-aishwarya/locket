import Phaser from 'phaser';
import { render } from 'preact';
import { STAGE_W } from './constants';
import { createGame } from './game/createGame';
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
function syncUi() {
  const canvas = game.canvas;
  if (!canvas || !canvas.clientWidth) return;
  ui.style.left = `${canvas.offsetLeft}px`;
  ui.style.top = `${canvas.offsetTop}px`;
  ui.style.transform = `scale(${canvas.clientWidth / STAGE_W})`;
}
function onResize() {
  if (typing()) return;
  layoutRoot(root);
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

// Development only: ?debug writes the measured sizes into the page title (for headless checks).
if (import.meta.env.DEV && location.search.includes('debug')) {
  setInterval(() => {
    const c = game.canvas;
    document.title = JSON.stringify({ iw: innerWidth, ih: innerHeight, root: [root.clientWidth, root.clientHeight], game: [document.getElementById('game')!.clientWidth, document.getElementById('game')!.clientHeight], canvas: [c.clientWidth, c.clientHeight, c.offsetLeft, c.offsetTop], parentSize: [game.scale.parentSize.width, game.scale.parentSize.height], dpr: devicePixelRatio });
  }, 300);
}
