import Phaser from 'phaser';
import { render } from 'preact';
import { STAGE_H, STAGE_W } from './constants';
import { createGame } from './game/createGame';
import { App } from './ui/App';
import './ui/styles.css';
import './ui/pixel.css';

const game = createGame('game');

// Keep the HTML layer exactly over the scaled game canvas.
const ui = document.getElementById('ui')!;
function syncUi() {
  const rect = game.canvas?.getBoundingClientRect();
  if (!rect || !rect.width) return;
  ui.style.left = `${rect.left}px`;
  ui.style.top = `${rect.top}px`;
  ui.style.transform = `scale(${rect.width / STAGE_W}, ${rect.height / STAGE_H})`;
}
game.scale.on(Phaser.Scale.Events.RESIZE, syncUi);
window.addEventListener('resize', () => requestAnimationFrame(syncUi));
game.events.once(Phaser.Core.Events.READY, syncUi);

render(<App />, ui);
