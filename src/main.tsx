import Phaser from 'phaser';
import { render } from 'preact';
import { STAGE_H, STAGE_W } from './constants';
import { createGame } from './game/createGame';
import { watchForUpdates } from './lib/update';
import { App } from './ui/App';
import './ui/styles.css';
import './ui/pixel.css';

// The game fits the screen. While a text field has focus the phone keyboard shrinks the window,
// so the size is frozen until typing ends (otherwise the whole game would shrink above the keyboard).
const host = document.getElementById('game')!;
const typing = () => document.activeElement instanceof HTMLInputElement;
function sizeHost() {
  if (typing()) return;
  host.style.width = `${window.innerWidth}px`;
  host.style.height = `${window.innerHeight}px`;
}
sizeHost();

const game = createGame('game');

// Keep the HTML layer exactly over the scaled game canvas.
const ui = document.getElementById('ui')!;
function syncUi() {
  const rect = game.canvas?.getBoundingClientRect();
  if (!rect || !rect.width) return;
  ui.style.left = `${rect.left + window.scrollX}px`;
  ui.style.top = `${rect.top + window.scrollY}px`;
  ui.style.transform = `scale(${rect.width / STAGE_W}, ${rect.height / STAGE_H})`;
}
function onResize() {
  if (typing()) return;
  sizeHost();
  game.scale.refresh();
  requestAnimationFrame(syncUi);
}
game.scale.on(Phaser.Scale.Events.RESIZE, syncUi);
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 300));
document.addEventListener('focusout', () => setTimeout(onResize, 300)); // keyboard closed: catch up on any size change
game.events.once(Phaser.Core.Events.READY, syncUi);

render(<App />, ui);
watchForUpdates();
